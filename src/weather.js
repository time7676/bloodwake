function makeWeather(T,district){
  const N=256, pixels=new Uint8Array(N*N*4), lattice=new Float32Array(N*N);
  let seed=0xc5a35879;
  for(let i=0;i<lattice.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    lattice[i]=(seed>>>0)/4294967296;
  }
  function noise(u,v,n,offset){
    const x=u*n,y=v*n,ix=x|0,iy=y|0,mask=n-1;
    let a=x-ix,b=y-iy;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    const s=ix+offset*31&255,t=((ix+1&mask)+offset*31)&255;
    const r=(iy+offset*49&255)*N,q=(((iy+1&mask)+offset*49)&255)*N;
    return (lattice[r+s]*(1-a)+lattice[r+t]*a)*(1-b)+(lattice[q+s]*(1-a)+lattice[q+t]*a)*b;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=4*(y*N+x),u=x/N,v=y/N;
    pixels[i]=255*(noise(u,v,8,1)*.60+noise(u,v,16,2)*.25+noise(u,v,32,3)*.1+noise(u,v,64,4)*.05);
    pixels[i+1]=255*(noise(u,v,8,5)*.64+noise(u,v,16,6)*.24+noise(u,v,32,7)*.12);
    pixels[i+2]=255*(noise(u,v,32,8)*.51+noise(u,v,64,9)*.33+noise(u,v,128,10)*.16);
  }
  // A small penumbra stored up-sun avoids a second ray march for every view sample.
  function shelter(x,y){
    const i=((x&255)+(y&255)*N)*4;
    return pixels[i]*.23+pixels[i+1]*.77;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    pixels[4*(y*N+x)+3]=.58*shelter(x-3,y+3)+.28*shelter(x-6,y+6)+.14*shelter(x-10,y+10);
  }
  const field=new T.DataTexture(pixels,N,N,T.RGBAFormat,T.UnsignedByteType);
  field.wrapS=field.wrapT=T.RepeatWrapping;
  field.magFilter=T.LinearFilter;
  field.minFilter=T.LinearMipmapLinearFilter;
  field.generateMipmaps=true;field.needsUpdate=true;
  const wind={value:0},coverage={value:1},eye={value:new T.Vector3()};
  const flow={value:new T.Vector2()},strength={value:1};
  const uniforms={field:{value:field},wind,coverage,eye,flow,strength};
  const geo=new T.PlaneGeometry(9984,9984,52,52);
  geo.rotateX(-Math.PI/2);
  function layer(height,low){
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
      uniforms,defines:{LOW:low?1:0},
      vertexShader:`
        uniform float wind;
        varying vec3 location;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          location=p.xyz;
          #if LOW == 1
            p.y=62.+min(96.,p.y*.57)+14.*sin(dot(location.xz,vec2(.004,.005))-wind*.14)
               +8.*cos(dot(location.xz,vec2(.011,-.003))-wind*.29);
          #else
            p.y+=16.;
          #endif
          gl_Position=projectionMatrix*viewMatrix*p;
        }
      `,
      fragmentShader:`
        varying vec3 location;
        uniform sampler2D field;
        uniform float wind,coverage,strength;
        uniform vec2 flow;
        void main(){
          vec2 xy=location.xz-flow;
          #if LOW == 1
            float slope=smoothstep(9.,83.,location.y);
            xy+=vec2(-48.,35.)+flow*.43;
            xy+=vec2(1.,-.43)*min(location.y,109.)*.83;
          #else
            xy+=vec2(-86.,75.);
          #endif
          vec2 p=vec2(.00034,.00044)*xy;
          vec4 billow=texture2D(field,p*.53+vec2(wind*.00071,0.));
          vec2 uv=p+.109*(billow.rg-.5);
          vec4 mass=texture2D(field,uv);
          float body=.44*mass.r+.30*mass.g+.26*billow.g;
          #if LOW == 0
            float a=smoothstep(.36,.68,body)*(.17+.078*strength);
            gl_FragColor=vec4(.03,.071,.125,a);
          #else
            vec2 stream=mat2(.79,1.12,-.37,2.39)*uv;
            vec4 roll=texture2D(field,stream+vec2(wind*.001,-wind*.0014));
            vec4 thread=texture2D(field,2.8*stream+.11*roll.rg+vec2(wind*.0018,.32));
            float shape=body*.38+roll.g*.4+thread.r*.17+thread.b*.05+.064*slope;
            float exposure=smoothstep(.26,.79,.65*roll.r+.35*thread.g);
            vec3 tint=mix(vec3(.193,.295,.40),vec3(.718,.798,.846),exposure);
            float a=.006+smoothstep(.481,.72,shape)*(.18+.085*strength);
            gl_FragColor=vec4(tint,a*coverage);
          #endif
        }
      `
    });
    const m=new T.Mesh(geo,mat);
    m.name=low?'Street mist':'Cloud penumbra';
    m.position.y=height;m.renderOrder=low?-8:-9;m.frustumCulled=false;
    district.add(m);
    return m;
  }
  const layers=[layer(0,false),layer(0,true)];
  let terrain;
  district.traverse(m=>{if(m.userData.weatherSurface)terrain=m});
  if(terrain){
    // The terrain streams new world patches into the same position buffer as the camera moves.
    const ground=terrain.geometry,div=ground.parameters?.widthSegments;
    let relief=ground;
    if(div&&div===ground.parameters.heightSegments&&div%2===0){
      relief=new T.BufferGeometry();
      relief.setAttribute('position',ground.attributes.position);
      const faces=[],row=div+1;
      for(let y=0;y<div;y+=2)for(let x=0;x<div;x+=2){
        const i=y*row+x,j=i+2*row;
        faces.push(i,j,i+2,j,j+2,i+2);
      }
      relief.setIndex(faces);
    }
    terrain.updateWorldMatrix(true,false);
    for(const m of layers){
      m.geometry=relief;m.matrixAutoUpdate=false;
      m.matrix.copy(district.matrixWorld).invert().multiply(terrain.matrixWorld);
    }
    geo.dispose();
  }
  // March the visible chord of each ellipsoid. The slab stays below the flight deck.
  const bank=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec3 local,ray,world;
      varying vec3 radius;
      varying float density;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        radius=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        vec3 forward=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
        ray=normalize(forward/radius);
        local=position;
        world=p.xyz;
        density=instanceColor.r;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 local,ray,world,radius;
      varying float density;
      uniform sampler2D field;
      uniform vec2 flow;
      uniform float wind,coverage,strength;
      void main(){
        float mid=-dot(local,ray);
        vec3 axis=local+ray*mid;
        float chord=sqrt(max(.0,1.-dot(axis,axis)));
        vec2 scale=vec2(.00034,.00044);
        vec2 uv=(world.xz-flow)*scale;
        vec2 front=texture2D(field,.53*uv+vec2(wind*.00071,0.)).rg;
        vec3 turbulence=texture2D(field,uv*2.81+vec2(wind*.0012,.17)).rgb;
        vec2 warp=(front-.5)*.109+(turbulence.rg-.5)*.079;
        vec2 grain=texture2D(field,uv*8.1+warp+vec2(.0029*wind,.47)).rg;
        float detail=(turbulence.b-.5)*.073+(grain.r-.5)*.105+(grain.g-.5)*.057;
        float transmittance=1.;
        float light=0.;
        for(int i=0;i<5;i++){
          float k=mid+chord*((float(i)+.5)*.4-1.);
          vec3 localP=local+ray*k;
          vec3 travel=k*ray*radius;
          vec2 q=(travel.xz+travel.y*vec2(.18,-.12))*scale;
          vec4 sampleP=texture2D(field,uv+q+warp);
          float column=mix(sampleP.r,sampleP.g,.5+.47*localP.y);
          float shape=column*.71+.11*sampleP.b+.18*front.g+detail-dot(localP,localP)*.289;
          float mass=smoothstep(.343,.52,shape);
          float atten=mass*(.315+.065*strength)*chord*density;
          float relief=dot(localP,vec3(-.34,.56,.29));
          float shade=smoothstep(.345,.711,sampleP.a-.12*relief);
          float l=clamp(.546+.56*relief+.48*(.5-shade)+1.15*detail,.0,1.);
          light+=transmittance*atten*l;
          transmittance*=1.-atten;
        }
        float alpha=1.-transmittance;
        float exposure=light/max(.001,alpha);
        vec3 tint=mix(vec3(.189,.246,.336),vec3(.498,.59,.684),smoothstep(.065,.725,exposure));
        tint=mix(tint,vec3(.982,.959,.921),smoothstep(.547,.975,exposure));
        gl_FragColor=vec4(tint,alpha*coverage*.718);
      }`
  }),169);
  bank.name='Rain clouds';bank.frustumCulled=false;bank.renderOrder=-7;
  const matrix=new T.Matrix4(),density=new T.Color();
  bank.setColorAt(0,density);district.add(bank);
  const precipitation=new T.InstancedBufferGeometry(),strip=new T.PlaneGeometry(1,1);
  precipitation.setIndex(strip.index);precipitation.setAttribute('position',strip.attributes.position);
  const drops=3900;
  precipitation.setAttribute('seeds',new T.InstancedBufferAttribute(lattice.slice(0,4*drops),4));
  precipitation.instanceCount=drops;
  const rain=new T.Mesh(precipitation,new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec4 seeds;
      uniform float wind, strength;
      uniform vec3 eye;
      uniform vec2 flow;
      varying float alpha;
      varying vec2 off;
      void main(){
        bool gust=seeds.a<.019;
        float speed=.85+seeds.b*.36;
        float phase=fract(seeds.z+wind*speed*(gust?.57:1.21));
        float height=gust?65.+seeds.b*380.:910.*(1.-phase);
        vec2 drift=flow*(gust?2.:1.);
        drift+=gust?vec2(430.,-184.)*phase:vec2(194.,-91.)*(phase-.5);
        vec2 d=mod(seeds.xy*4300.+drift-eye.xz+2150.,4300.)-2150.;
        vec3 p=vec3(eye.x+d.x,height,eye.z+d.y);
        vec3 dir=gust?vec3(.919,.06*sin(wind+seeds.b*50.),-.39):vec3(.241,-1.,-.113);
        vec3 along=(viewMatrix*vec4(dir,0.)).xyz;
        vec2 perp=normalize(vec2(along.y,-along.x));
        vec4 mv=viewMatrix*vec4(p,1.);
        mv.xyz+=position.y*along*(gust?128.+83.*seeds.b:26.+33.*seeds.a);
        mv.xy+=perp*position.x*(gust?2.54:1.45+seeds.b*.97);
        float fade=smoothstep(0.,.15,phase)*(1.-smoothstep(.84,1.,phase));
        alpha=(1.-smoothstep(1740.,2150.,length(d)))*fade*strength*(gust?.25:.12+.31*seeds.a);
        off=position.xy*2.;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 off;
      void main(){
        float opacity=(1.-abs(off.x))*(1.-abs(off.y));
        gl_FragColor=vec4(.76,.89,1.,alpha*opacity);
      }`
  }));
  rain.name='Wind and rain';rain.frustumCulled=false;rain.renderOrder=12;district.add(rain);
  function update(t,camera,center){
    wind.value=t;
    eye.value.copy(center);
    strength.value=.77+.2*Math.cos(t*.39)+.12*Math.sin(t*.94);
    flow.value.set(t*42+23*Math.sin(t*.65),-t*18+12*Math.cos(t*.44));
    coverage.value=Math.max(.73,Math.min(1.04,1.1-(camera.zoom||.6)*.185));
    const x=192*Math.round(center.x/192),z=192*Math.round(center.z/192);
    if(!terrain)for(const layer of layers){layer.position.x=x;layer.position.z=z;}
    const sx=830,sz=683;
    const cx=Math.round((center.x-flow.value.x)/sx),cz=Math.round((center.z-flow.value.y)/sz);
    const span=Math.min(6,Math.ceil((1630/camera.zoom+500)/sz));
    bank.count=0;
    for(let u=cx-span;u<=cx+span;u++)for(let v=cz-span;v<=cz+span;v++){
      const seed=(u*1597+v*5737)&65535;
      const px=u*sx+(lattice[seed]-.5)*.62*sx+flow.value.x;
      const pz=v*sz+(lattice[seed^453]-.5)*.69*sz+flow.value.y;
      const f=lattice[seed^7171],j=lattice[seed^3234];
      if(f<.22)continue;
      matrix.makeScale(476+f*239,71+j*63,316+j*200);
      matrix.setPosition(px,119+j*61,pz);
      bank.setMatrixAt(bank.count,matrix);
      bank.setColorAt(bank.count++,density.setRGB(.53+f*.51,0,0));
    }
    bank.instanceMatrix.needsUpdate=true;bank.instanceColor.needsUpdate=true;
  }
  return {update};
}
