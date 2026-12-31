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
  const flow={value:new T.Vector2()},strength={value:1},moonlit={value:0};
  const uniforms={field:{value:field},wind,coverage,eye,flow,strength,moonlit};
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
        exposure=mix(exposure,.25*floor(4.*exposure+.5),.44);
        vec3 tint=mix(vec3(.189,.246,.336),vec3(.498,.59,.684),smoothstep(.065,.725,exposure));
        tint=mix(tint,vec3(.982,.959,.921),smoothstep(.547,.975,exposure));
        gl_FragColor=vec4(tint,alpha*coverage*.52);
      }`
  }),289);
  bank.name='Rain clouds';bank.frustumCulled=false;bank.renderOrder=-7;
  const matrix=new T.Matrix4(),density=new T.Color();
  bank.setColorAt(0,density);district.add(bank);
  // Silver edges, soft bases and stepped shadows are painted once. Each bank keeps
  // its own position under the ship as the camera pans and rotates.
  function cloudSheet(){
    const paper=document.createElement('canvas');
    paper.width=1536;paper.height=384;
    const c=paper.getContext('2d');
    const lobe=new Path2D('M-110 36Q-126 3 -99 -10Q-101 -34 -73 -38Q-62 -68 -39 -58Q-15 -92 17 -61Q48 -70 56 -47Q83 -46 81 -21Q115 -16 111 18Q108 39 82 43Q53 58 25 49Q-1 62 -32 49Q-53 59 -71 49Q-93 52 -110 36');
    const top=new Path2D('M-109 15Q-116 -3 -94 -8Q-99 -32 -72 -35Q-58 -66 -35 -50Q-19 -87 16 -57Q45 -69 53 -43Q81 -43 76 -19Q107 -17 106 10Q96 -3 74 2Q56 -19 40 -9Q22 -22 -3 -12Q-25 -33 -54 -15Q-78 -19 -85 0Q-98 -1 -109 15');
    const ice=new Path2D('M-86 -26Q-78 -36 -69 -33Q-62 -59 -40 -51Q-20 -83 12 -59Q43 -68 51 -44Q28 -53 19 -35Q11 -51 -19 -34Q-36 -42 -44 -30Q-55 -39 -69 -25Q-79 -32 -86 -26M62 -38Q85 -30 75 -14Q97 -19 101 -1Q89 -14 67 -8Q74 -24 62 -38');
    const glint=new Path2D('M-58 -45Q-50 -53 -37 -50Q-20 -79 10 -59Q23 -64 35 -58Q23 -60 12 -53Q-13 -68 -30 -52Q-21 -55 -16 -51Q-26 -52 -35 -44Q-43 -49 -58 -45M-89 -17Q-91 -36 -71 -31Q-84 -29 -89 -17');
    const twist=new Path2D('M-88 25Q-66 15 -59 26Q-48 8 -29 16Q-39 6 -55 10Q-41 1 -22 10Q-8 -1 8 5Q26 -10 41 1Q21 -4 13 12Q39 7 48 20Q65 9 82 18Q54 19 48 31Q21 16 -1 29Q-34 19 -47 34Q-73 23 -88 25');
    const stream=new Path2D('M-361 54Q-292 20 -189 31L-243 29Q-163 2 -56 22Q-117 21 -166 38L-139 29Q-284 37 -361 54 M-272 71Q-197 49 -134 56Q-229 60 -272 71 M43 65Q161 29 252 35L220 39Q290 33 366 51Q298 42 216 46L253 40Q151 53 43 65 M144 16Q207 2 258 16Q216 9 144 16');
    for(let k=0;k<2;k++){
      c.save();c.translate(384+768*k,198);
      c.fillStyle='#afbfd3';c.fill(stream);
      const masses=k?[[119,-14,1.47],[-21,-54,1.39],[-140,-10,.96],[-211,20,.79],[37,12,1.07],[235,32,.62]]:[[18,-28,1.86],[153,13,1.08],[-129,9,1.21],[14,32,.87],[-229,31,.68],[226,39,.58]];
      for(const [x,y,d] of masses){
        c.save();c.translate(x,y);c.scale(d,d);
        for(const [p,tint] of [[lobe,'#526781'],[top,'#97afc8'],[ice,'#dbe3ee'],[twist,'#768ca7'],[glint,'#fff8e8']]){
          c.fillStyle=tint;c.fill(p);
        }
        c.restore();
      }
      c.translate(-2,12);c.scale(-.93,.89);c.fillStyle='#eaf4ff';c.fill(stream);
      c.restore();
    }
    c.globalCompositeOperation='destination-in';
    const fade=c.createLinearGradient(0,130,0,298);
    fade.addColorStop(0,'#fff');fade.addColorStop(.71,'#ffffffb8');fade.addColorStop(1,'#ffffff00');
    c.fillStyle=fade;c.fillRect(0,0,1536,384);
    return new T.CanvasTexture(paper);
  }
  // A faster high-altitude layer thins over the focal area and crosses bank tops.
  const wisps=new T.Mesh(new T.PlaneGeometry(15400,15400).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
    vertexShader:`
      varying vec3 place;
      void main(){
        place=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
      }`,
    fragmentShader:`
      varying vec3 place;
      uniform sampler2D field;
      uniform vec2 flow;
      uniform float wind,moonlit;
      void main(){
        vec2 p=(place.xz-1.56*flow)*.00019;
        vec3 wash=texture2D(field,p*.68).rgb;
        vec2 u=mat2(.86,.67,-.28,1.57)*p+.17*(wash.rg-.5);
        vec3 roll=texture2D(field,u+vec2(.003*wind,0.)).rgb;
        float vapor=texture2D(field,2.93*u+.18*roll.rg).b;
        float formation=.53*wash.r+.34*roll.g+.13*vapor;
        float h=smoothstep(.51,.69,formation);
        vec3 tone=mix(vec3(.67,.76,.84),vec3(.25,.34,.49),moonlit);
        gl_FragColor=vec4(tone,.13*h*h*(.87+.37*roll.b));
      }`
  }));
  wisps.frustumCulled=false;wisps.renderOrder=6;district.add(wisps);
  const caps=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    uniforms:{...uniforms,atlas:{value:cloudSheet()}},transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
    vertexShader:`
      varying vec2 tc;
      varying float weight,phase;
      uniform float wind,coverage;
      void main(){
        vec4 mv=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.);
        float spin=instanceColor.b*6.28;phase=spin;
        float pulse=sin(wind*.31+spin);
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        mv.xy+=position.xy*size*vec2(1.+pulse*.038,1.+.09*pulse);
        mv.y+=size.y*(.14+.13*pulse)*position.x*cos(spin*3.);
        float h=uv.y+.052*uv.y*sin(uv.x*9.+spin*6.+wind*.23);
        tc=vec2(((spin>3.14?1.-uv.x:uv.x)+instanceColor.g)*.5,clamp(h,0.,1.));
        weight=coverage*instanceColor.r*(1.+pulse*.15);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 tc;
      varying float weight,phase;
      uniform sampler2D atlas,field;
      uniform float wind,moonlit;
      void main(){
        vec2 base=vec2(tc.x*1.05,tc.y*.31)+vec2(phase,wind*.0035);
        vec3 ridge=texture2D(field,base).rgb;
        vec3 fall=texture2D(field,base*1.47-ridge.rg*.06).rgb;
        vec2 uv=tc+vec2(.045,.115)*((ridge.rg-.5)+(fall.rg-.5)*.49);
        vec4 tint=texture2D(atlas,clamp(uv,vec2(.0,.01),vec2(.99,.99)));
        float shade=.23+.91*smoothstep(.18,.76,.5*ridge.b+.5*fall.g);
        float fade=smoothstep(.1,.42,tc.y)*(1.-smoothstep(.88,1.,tc.y));
        gl_FragColor=vec4(tint.rgb,tint.a*weight*shade*fade*(1.-.32*moonlit));
      }`
  }),289);
  caps.name='Painted cloud crests';caps.frustumCulled=false;caps.renderOrder=-6;
  caps.setColorAt(0,density);district.add(caps);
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
        bool gust=seeds.a<.016;
        float speed=.85+seeds.b*.36;
        float phase=fract(seeds.z+wind*speed*(gust?.57:1.21));
        float height=gust?65.+seeds.b*380.:910.*(1.-phase);
        vec2 drift=flow*(gust?2.:1.);
        drift+=gust?vec2(870.,-371.)*phase:vec2(194.,-91.)*(phase-.5);
        vec2 d=mod(seeds.xy*4300.+drift-eye.xz+2150.,4300.)-2150.;
        vec3 p=vec3(eye.x+d.x,height,eye.z+d.y);
        vec3 dir=gust?vec3(.919,.06*sin(wind+seeds.b*50.),-.39):vec3(.241,-1.,-.113);
        vec3 along=(viewMatrix*vec4(dir,0.)).xyz;
        vec2 perp=normalize(vec2(along.y,-along.x));
        vec4 mv=viewMatrix*vec4(p,1.);
        mv.xyz+=position.y*along*(gust?195.+263.*seeds.b:26.+33.*seeds.a);
        mv.xy+=perp*position.x*(gust?31.:1.45+seeds.b*.97);
        float fade=smoothstep(0.,.15,phase)*(1.-smoothstep(.84,1.,phase));
        alpha=(1.-smoothstep(1740.,2150.,length(d)))*fade*strength*(gust?.35:.12+.31*seeds.a);
        off=position.xy*2.;if(gust)off.y+=4.;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 off;
      void main(){
        float opacity=(1.-abs(off.x))*(1.-abs(off.y));
        if(off.y>2.){
          float t=off.y-4.;
          float k=1.-t*t;
          float d=off.x-.39*k;
          float line=1.-smoothstep(.042*k,.19,abs(d));
          float h=abs(d+.47-.19*t*t);
          float split=(1.-smoothstep(.012,.14,h))*smoothstep(.03,.74,t+.39);
          opacity=(line+.72*split)*k;
        }
        gl_FragColor=vec4(.76,.89,1.,alpha*opacity);
      }`
  }));
  rain.name='Wind and rain';rain.frustumCulled=false;rain.renderOrder=12;district.add(rain);
  function update(t,camera,center){
    wind.value=t;
    moonlit.value=district.userData.night?1:0;
    wisps.position.set(center.x,712,center.z);
    eye.value.copy(center);
    strength.value=.77+.2*Math.cos(t*.39)+.12*Math.sin(t*.94);
    flow.value.set(t*42+23*Math.sin(t*.65),-t*18+12*Math.cos(t*.44));
    coverage.value=Math.max(.73,Math.min(1.04,1.1-(camera.zoom||.6)*.185));
    const x=192*Math.round(center.x/192),z=192*Math.round(center.z/192);
    if(!terrain)for(const layer of layers){layer.position.x=x;layer.position.z=z;}
    const sx=830,sz=683;
    const cx=Math.round((center.x-flow.value.x)/sx),cz=Math.round((center.z-flow.value.y)/sz);
    const span=Math.min(8,Math.ceil((1300/camera.zoom+700)/sz));
    caps.count=bank.count=0;
    for(let u=cx-span;u<=cx+span;u++)for(let v=cz-span;v<=cz+span;v++){
      const seed=(u*1597+v*5737)&65535;
      const px=u*sx+(lattice[seed]-.5)*.62*sx+flow.value.x;
      const pz=v*sz+(lattice[seed^453]-.5)*.69*sz+flow.value.y;
      const f=lattice[seed^7171],j=lattice[seed^3234];
      if(f<.26)continue;
      matrix.makeScale(427+f*333,52+j*46,251+j*235);
      matrix.setPosition(px,119+j*61,pz);
      bank.setMatrixAt(bank.count,matrix);
      bank.setColorAt(bank.count++,density.setRGB(.53+f*.51,0,0));
      if(f>.74){
        const width=489+f*348+484*lattice[seed^389];
        matrix.makeScale(width,width*(.105+j*.19),1);
        matrix.setPosition(px+96*(j-.5),138+91*j,pz);
        caps.setMatrixAt(caps.count,matrix);
        caps.setColorAt(caps.count++,density.setRGB(.18+.43*(f-.69),lattice[seed^151]>.5?1:0,j));
      }
    }
    caps.instanceMatrix.needsUpdate=true;caps.instanceColor.needsUpdate=true;
    bank.instanceMatrix.needsUpdate=true;bank.instanceColor.needsUpdate=true;
  }
  return {update};
}
