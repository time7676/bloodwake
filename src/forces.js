function makeForces(T,scene,s,enemies,alt,city=.45,elevation=()=>0,defenseRoads=null,gallery=false) {
  const {sin,cos,PI}=Math,origin=Math.SQRT1_2,offset=alt*Math.sqrt(1-.55*.55);
  const dummy=new T.Object3D(),tmp=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color();
  function plating(){
    const g=new T.BufferGeometry(),points=[],faces=[];
    const rim=[[-.37,.5],[.37,.5],[.5,.34],[.5,-.34],[.37,-.5],[-.37,-.5],[-.5,-.34],[-.5,.34]];
    for(const [y,r] of [[-.5,.8],[-.34,1],[.19,1],[.5,.76]]){
      for(const [x,z] of rim)points.push(r*x,y,r*z);
    }
    for(let layer=0;layer<3;layer++)for(let j=0;j<8;j++){
      const i=layer*8+j,k=layer*8+(j+1)%8;
      faces.push(i,k,k+8,i,k+8,i+8);
    }
    for(let j=1;j<7;j++)faces.push(0,j+1,j,24,24+j,25+j);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(faces);g.computeVertexNormals();return g;
  }
  // Faceted hull stations along the flight axis. Preserve hard chines at every scale.
  function hull(stations){
    const g=new T.BufferGeometry(),points=[],faces=[];
    const rim=[[-.34,.5],[-.5,.18],[-.5,-.28],[-.26,-.5],[.26,-.5],[.5,-.28],[.5,.18],[.34,.5]];
    for(const [z,w,h,dy=0] of stations)for(const [x,y] of rim)points.push(x*w,y*h+dy,z);
    const last=8*(stations.length-1);
    for(let i=0;i<last;i++){
      const j=i%8===7?i-7:i+1;
      faces.push(i,j,j+8,i,j+8,i+8);
    }
    for(let j=1;j<7;j++)faces.push(0,j+1,j,last,last+j,last+j+1);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(faces);g.computeVertexNormals();return g;
  }
  const spear=hull([[-.5,.63,.58],[-.31,1,1],[.07,.78,.85],[.49,.08,.13,-.12]]);
  const prow=hull([[-.5,.83,.64],[-.36,1,1],[.22,.9,.88],[.5,.53,.43,.14]]);
  const fin=hull([[-.5,.85,.57],[-.2,1,1],[.26,.53,.71],[.5,.04,.55,-.04]]);
  const palette=[new T.BoxGeometry(),new T.OctahedronGeometry(.65),new T.ConeGeometry(.6,1,6),new T.CylinderGeometry(.5,.5,1,8),plating(),spear,prow,fin,new T.TorusGeometry(.44,.06,5,16)];
  const fleetClock={value:0},armor=new T.MeshStandardMaterial({roughness:.57,flatShading:true});
  armor.customProgramCacheKey=()=>'bloodwake-fleet-cels-3';
  armor.onBeforeCompile=shader=>{
    shader.uniforms.fleetClock=fleetClock;
    shader.fragmentShader='uniform float fleetClock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 paint=diffuseColor.rgb;
      float peak=max3(paint);
      vec3 sunTint=reflectedLight.directDiffuse/max(paint,vec3(.0004));
      float deck=inverseTransformDirection(normal,viewMatrix).y;
      float strength=dot(sunTint,vec3(.33,.51,.16))+.15*deck;
      float lift=smoothstep(.072,.11,strength);
      float key=smoothstep(.22,.273,strength);
      float direct=smoothstep(.507,.564,strength);
      vec3 cel=mix(vec3(.078,.107,.17),vec3(.28,.39,.56),lift);
      cel=mix(cel,vec3(.87,.94,1.04),key);
      cel=mix(cel,vec3(1.36,1.20,1.08),direct);
      vec3 ink=paint*(cel*.90+sunTint*.16);
      ink*=1.-.238*smoothstep(.51,.82,min(paint.r,min(paint.g,paint.b)));
      float facing=abs(dot(normal,geometryViewDir));
      float rim=1.-smoothstep(.136,.274,facing);
      float fill=(1.-smoothstep(.37,.51,facing))*(1.-key);
      float bounce=1.-smoothstep(-.62,-.20,deck);
      float bevel=smoothstep(.32,.55,deck)*(1.-smoothstep(.81,.935,deck));
      float glint=smoothstep(.039,.064,max3(totalSpecular))*(1.-.84*smoothstep(.79,.97,deck));
      vec3 surface=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float sweep=smoothstep(.83,.996,cos(dot(surface,vec3(.009,.011,-.006))+fleetClock*1.64));
      float reflectance=.19+.81*sqrt(min(peak,1.));
      vec3 edge=mix(vec3(.25,.535,.95),vec3(1.,.78,.49),smoothstep(.05,.32,strength));
      vec3 accent=edge*(rim*(.29+.32*key+.24*sweep)+bevel*(.048+.06*direct+.046*sweep))
                 +vec3(.043,.081,.159)*(bounce*.77+fill*.62)+vec3(.28,.35,.445)*glint;
      float grazing=1.-smoothstep(.032,.12,facing);
      float line=smoothstep(.88,.96,sweep)*smoothstep(.48,.87,deck)*smoothstep(.17,.43,peak);
      vec3 enamel=ink+.19*totalSpecular+accent*reflectance;
      enamel+=vec3(.10,.14,.20)*line;
      enamel=mix(enamel,vec3(.006,.009,.019),grazing*.85);
      // Engine cores and signal lamps are authored above unity in linear color.
      outgoingLight=mix(enamel,paint,step(1.001,peak));
      #include <opaque_fragment>
    `);
  };
  const inst=palette.map(geo=>{
    const v=new T.InstancedMesh(geo,armor,gallery?640:geo===palette[4]?8192:palette.indexOf(geo)>4?2048:6800);
    v.frustumCulled=false;v.castShadow=true;v.receiveShadow=true;
    v.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(v);return v;
  });
  const inkEdges=[];
  if(gallery){
    const pen=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute mat4 basis;
        attribute vec3 pigment;
        varying float opacity;
        void main(){
          vec4 p=modelViewMatrix*basis*vec4(position,1.);
          float lit=max(max(pigment.r,pigment.g),pigment.b);
          float span=max(length(basis[0].xyz),max(length(basis[1].xyz),length(basis[2].xyz)));
          opacity=step(lit,1.001)*smoothstep(.012,.09,span*length(modelViewMatrix[0].xyz));
          gl_Position=projectionMatrix*p;
          gl_Position.z-=.000013*gl_Position.w;
        }`,
      fragmentShader:`
        varying float opacity;
        void main(){gl_FragColor=vec4(.014,.021,.049,.71*opacity);}`
    });
    for(const mesh of inst){
      mesh.setColorAt(0,color);
      const edg=new T.EdgesGeometry(mesh.geometry,33),geo=new T.InstancedBufferGeometry();
      geo.setAttribute('position',edg.getAttribute('position'));
      geo.setAttribute('basis',mesh.instanceMatrix);geo.setAttribute('pigment',mesh.instanceColor);
      geo.instanceCount=0;
      const inkLine=new T.LineSegments(geo,pen);inkLine.frustumCulled=false;scene.add(inkLine);
      inkEdges.push(geo);
    }
  }
  function position(x,y,h=alt){
    return new T.Vector3((x+y/.55)*origin,h,(y/.55-x)*origin);
  }
  function xf(x,y,h,yaw,scale=1,roll=0,pitch=0){
    dummy.position.copy(position(x,y,h));
    if(h<alt*.3&&s.sector===1)dummy.position.y+=elevation(dummy.position.x,dummy.position.z);
    dummy.rotation.set(pitch,yaw,roll,'YXZ');
    dummy.scale.setScalar(scale);dummy.updateMatrix();
  }
  function at(x,y,z){return new T.Vector3(x,y,z).applyMatrix4(dummy.matrix)}
  function part(tint,x,y,z,w,h,d,shape=0,rx=0,ry=0,rz=0){
    const batch=inst[shape];
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    const n=batch.count;
    if(n>=batch.instanceMatrix.count)return;
    batch.setMatrixAt(n,matrix.multiplyMatrices(dummy.matrix,tmp.matrix));
    batch.setColorAt(n,color.set(tint));batch.count++;
  }
  const axisY=new T.Vector3(0,1,0),stride=new T.Vector3();
  function brace(tint,x,y,z,X,Y,Z,w,d=w,shape=0){
    const batch=inst[shape],n=batch.count;
    if(n>=batch.instanceMatrix.count)return;
    stride.set(X-x,Y-y,Z-z);const l=stride.length();
    tmp.position.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5);
    tmp.quaternion.setFromUnitVectors(axisY,stride.normalize());
    tmp.scale.set(w,l+.78,d);tmp.updateMatrix();
    batch.setMatrixAt(n,matrix.multiplyMatrices(dummy.matrix,tmp.matrix));
    batch.setColorAt(n,color.set(tint));batch.count++;
  }
  function plate(tint,x,y,z,w,h,d,shape,rx,ry,rz){part(tint,x,y,z,w,h,d,shape||4,rx,ry,rz)}
  const steel=0x243149,white=0x98a6b9,scarlet=0xa13239,jet=0x62fcff;
  const marks=[],foes=[];
  let mechPos=null;
  function fighter(accent=scarlet){
    const sweep=.94;
    part(carbon,0,0,0,15,8,57,5);
    part(white,0,3,4,15,9,53,5);
    part(steel,0,6,8,10,6,28,5);
    part(0x1589bd,0,7,9,8,5,21,5);
    part(iceLight,0,9,9,3,1,12,5);
    part(steel,0,-1,18,3,3,27,6);
    for(const f of [-1,1]){
      part(steel,13*f,0,-5,17,4,34,7,0,f*(PI-sweep));
      part(white,13*f,1,-5,17,3,34,7,0,f*(PI-sweep));
      part(accent,f*18,2,-9,9,2,22,7,0,f*(PI-sweep));
      part(carbon,f*23,1,-11,3,3,15,6);
      part(iceLight,f*23,1,-4,1.5,1.5,3,6);
      part(steel,6*f,1,-6,8,8,30,6);
      part(white,10*f,1,-12,8,3,22,7,0,2.56*f);
      part(white,6*f,4,-4,9,5,27,6);
      part(accent,7*f,5,5,8,3,11,5);
      part(steel,7*f,9,-15,3,9,19,7,-2.25,0,-.39*f);
      part(accent,8*f,10,-15,2,9,18,7,-2.25,0,-.39*f);
      part(white,10*f,2,-16,10,2,22,7,0,2.38*f);
      part(driveLight,6*f,1,-26,6,13,6,2,-PI/2);
      part(iceLight,6*f,1,-23,5,8,5,2,-PI/2);
      if(gallery){
        part(iron,6*f,1,-20,7,3,7,3,PI/2);
        part(steel,f*17,-.5,-4,3,4,9,4);
        part(white,f*17,-2,-4,2,14,2,3,PI/2);
        part(accent,f*17,-2,5,2,6,2,2,PI/2);
        part(black,6*f,2,10,6,3,3,4);
        for(let j=0;j<3;j++)part(steel,6*f,6.6,-2-j*2,5,1,1);
        part(white,8*f,13,-18,2,5,9,7,-2.25,0,-.39*f);
        part(iron,6*f,2,-17,8,12,8,3,PI/2);
        part(black,6*f,2,-22,7,4,7,3,PI/2);
        part(iceLight,6*f,2,-24,5,2,5,3,PI/2);
        part(steel,3*f,7,7,1,3,19,5,.05,-.1*f);
      }
    }
    if(gallery){dock(0,-1,31);muzzle(serve(previous).flash,.39);dock(0,1,-31)}
  }

  // Samples stay in world space. Extrude toward the eye so a banking trail never turns edge-on.
  const samples=22,tracks=new Map(),limit=60+enemies.length*4,span=samples*2*limit;
  const vaporGeo=new T.BufferGeometry(),indices=[];
  const stream=(g,name,size,n,instanced=false)=>{
    const A=instanced?T.InstancedBufferAttribute:T.BufferAttribute;
    const attribute=new A(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,attribute);return attribute;
  };
  const vertices=stream(vaporGeo,'position',3,span),tangents=stream(vaporGeo,'sweep',4,span),colors=stream(vaporGeo,'tone',4,span);
  for(let i=0;i<limit;i++)for(let j=1;j<samples;j++){
    const a=(i*samples+j)*2;
    indices.push(a-2,a-1,a,a-1,a+1,a);
  }
  vaporGeo.setIndex(indices);vaporGeo.setDrawRange(0,0);
  const vapor=new T.Mesh(vaporGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 sweep,tone;
      varying vec4 tint;
      varying float side;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        vec2 v=(modelViewMatrix*vec4(sweep.xyz,0.)).xy;
        q.xy+=vec2(-v.y,v.x)*sweep.w*inversesqrt(max(dot(v,v),.00001));
        tint=tone;
        side=sign(sweep.w);
        gl_Position=projectionMatrix*q;
      }
    `,
    fragmentShader:`
      varying vec4 tint;
      varying float side;
      void main(){
        float d=abs(side);
        vec3 color=mix(tint.rgb,vec3(1.,.95,.9),.52*(1.-smoothstep(.11,.46,d)));
        gl_FragColor=vec4(color,tint.a*(1.-smoothstep(.09,1.,d)));
      }
    `
  }));
  vapor.material.forceSinglePass=true;vapor.frustumCulled=false;scene.add(vapor);
  const mist=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
  const maxPuffs=640;
  mist.setIndex(quad.index);mist.setAttribute('position',quad.attributes.position);
  const sources=stream(mist,'source',4,maxPuffs,true),axes=stream(mist,'axis',4,maxPuffs,true);
  const config=stream(mist,'style',4,maxPuffs,true);
  const jetSheet=new T.Mesh(mist,new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec4 source,axis,style;
      varying vec2 p;
      varying vec4 shape;
      void main(){
        vec4 q=modelViewMatrix*vec4(source.xyz,1.);
        vec2 v=(modelViewMatrix*vec4(axis.xyz,0.)).xy;
        float f=length(v);
        vec2 d=f<.0001?vec2(1.,0.):v/f;
        vec2 x=d*max(axis.w*f,source.w*.47);
        vec2 y=vec2(-d.y,d.x)*source.w;
        q.xy+=position.x*x+position.y*y;
        gl_Position=projectionMatrix*q;
        shape=style;p=position.xy;
      }
    `,
    fragmentShader:`
      varying vec2 p;
      varying vec4 shape;
      float soft(float r,float x){return 1.-smoothstep(r-.065,r+.045,x);}
      void main(){
        float id=shape.x,a=shape.y,t=shape.z,k=shape.w;
        vec3 tone;
        if(id<.5){
          float x=.5+.5*p.x,y=abs(p.y);
          float f=(1.-x)*(1.+.12*sin(x*27.-k)+.07*sin(x*41.+t));
          float cell=.78+.22*sin(x*19.-k*.7);
          float heat=soft(f*.63*cell,y);
          vec3 hot=mix(vec3(1.,.19,.05),vec3(1.,.12,.53),t);
          tone=mix(hot,vec3(1.,.67,.18),heat*.82);
          tone=mix(tone,vec3(1.,1.,.84),soft(f*.28,y)*soft(.71,x));
          float halo=.32*(1.-smoothstep(.37,.98,length(vec2((x-.36)*1.66,y))));
          a*=max(soft(min(.91,f*.96),y)*(.52+.48*heat),halo)*smoothstep(0.,.12,x)*soft(.91,x);
        }else if(id<1.5){
          float y=abs(p.y),x=p.x+.72-y*y*1.57;
          float w=(1.-y)*(.33+.1*sin(k*2.+y*12.));
          float edge=soft(.065,abs(x))+.48*soft(.043,abs(x-.25));
          float fog=soft(.32+w,abs(x-.17));
          a*=min(1.,edge+.21*fog)*soft(.9,y);
          tone=mix(vec3(1.,.74,.67),vec3(.72,.92,1.),t);
        }else if(id<2.5){
          vec2 u=p+vec2(.07*sin(6.*p.y+k),.04*sin(7.*p.x-k));
          float lobe=min(length(u-vec2(-.35,.13))-.41,length(u-vec2(.31,.15))-.39);
          lobe=min(lobe,length(u-vec2(.09,-.3))-.47);
          float d=min(lobe,length(u-vec2(-.06,.04))-.53);
          float light=smoothstep(-.45,.74,u.y+.16*sin(9.*u.x+k))*.65+.16*soft(.09,abs(d));
          vec3 plume=mix(vec3(.38,.58,.72),vec3(.97,.99,1.),light);
          vec3 soot=mix(vec3(.053,.038,.071),vec3(.49,.43,.46),light);
          tone=mix(plume,soot,t);
          a*=soft(.005,d)*(.74+.26*soft(-.07,d));
        }else if(id<3.5){
          tone=mix(vec3(1.,.29,.047),vec3(1.,.97,.62),soft(.31,abs(p.y)));
          a*=soft(.91,abs(p.x)+abs(p.y)*1.25);
        }else{
          float halo=length(p);
          float glow=max(0.,1.-halo);
          float rim=soft(.042,abs(halo-.46-.035*sin(k)));
          float ray=soft(.053,abs(p.x))*.65+soft(.02,abs(p.y));
          tone=mix(vec3(1.,.19,.012),vec3(1.,1.,.68),soft(.39,halo));
          a*=min(1.,glow*glow*1.92+rim*.48+ray*glow);
        }
        if(a<.015)discard;
        gl_FragColor=vec4(tone,a);
      }
    `
  }));
  mist.instanceCount=0;jetSheet.frustumCulled=false;jetSheet.renderOrder=1;scene.add(jetSheet);
  const sat=x=>Math.max(0,Math.min(1,x));
  const sky=[.51,.79,1],ice=[.73,.89,.98],flame=[1,.44,.18],rose=[1,.42,.58],plum=[.88,.53,.92];
  const point=new T.Vector3(),back=new T.Vector3(),puffs=[],pool=[];
  let strips=0,puffCount=0,animate=true;
  function ribbon(id,x,y,z,t,gain,width,life,tone,jet=0,dy=0){
    if(gain<.014||strips>=limit)return;
    let h=tracks.get(id);
    if(!h){
      h={p:Array.from({length:samples},()=>new T.Vector3()),jet:Array.from({length:samples},()=>new T.Vector3()),time:new Float64Array(samples),n:0};
      tracks.set(id,h);
    }
    h.seen=frameNo;
    const p=h.p;
    point.set(x,y,z).applyMatrix4(dummy.matrix);
    if(h.n&&(t-h.time[0]>.17||p[0].distanceToSquared(point)>145*145))h.n=0;
    if(h.n<2||t-h.time[1]>=life/(samples-1)){
      h.n=Math.min(samples,h.n+1);
      for(let j=h.n-1;j>0;j--){p[j].copy(p[j-1]);h.jet[j].copy(h.jet[j-1]);h.time[j]=h.time[j-1]}
    }
    p[0].copy(point);h.time[0]=t;
    if(jet)back.set(0,dy,-1).transformDirection(dummy.matrix).multiplyScalar(jet);
    else back.set(0,0,0);
    h.jet[0].copy(back);
    if(h.n<2)return;
    const base=strips++*samples*2;
    let X=0,Y=0,Z=0;
    for(let j=0;j<samples;j++){
      const n=Math.min(j,h.n-1),a=p[n],q=sat((t-h.time[n])/life),drift=life*q*(1-.3*q);
      const jetAtRelease=h.jet[n];
      const X1=a.x+jetAtRelease.x*drift,Y1=a.y+jetAtRelease.y*drift+q*q*width*1.3,Z1=a.z+jetAtRelease.z*drift;
      const u=base+j*2,w=width*(.83+q*.71);
      if(j===0){X=p[1].x;Y=p[1].y;Z=p[1].z}
      const dir=j?-1:1,dx=(X-X1)*dir,dy=(Y-Y1)*dir,dz=(Z-Z1)*dir;
      const alpha=j<h.n?gain*(1-q)*(1-q*.71):0;
      vertices.setXYZ(u,X1,Y1,Z1);vertices.setXYZ(u+1,X1,Y1,Z1);
      tangents.setXYZW(u,dx,dy,dz,w);tangents.setXYZW(u+1,dx,dy,dz,-w);
      colors.setXYZW(u,...tone,alpha);colors.setXYZW(u+1,...tone,alpha);
      X=X1;Y=Y1;Z=Z1;
    }
  }
  function contrail(id,sign,t,strength){
    ribbon(id,sign*6,1,-25,t,strength,2.29,.55,sky);
  }
  function stamp(p,d,w,length,type,alpha,heat,clock){
    if(puffCount>=maxPuffs||alpha<.025)return;
    const i=puffCount++;
    sources.setXYZW(i,p.x,p.y,p.z,w);axes.setXYZW(i,d.x,d.y,d.z,length);
    config.setXYZW(i,type,Math.min(1,alpha),heat,clock);
  }
  function jetFlame(x,y,z,dy,w,length,t,heat){
    point.set(x,y,z).applyMatrix4(dummy.matrix);
    back.set(0,dy,-1).transformDirection(dummy.matrix);
    stamp(point.addScaledVector(back,length*.48),back,w,length*.54,0,.9,heat,t*24+x);
  }
  function plume(t,type,x,y,z,r,gain,vel,heat,phase,axis){
    if(puffs.length>=410||gain<.04)return;
    const p=pool.pop()||{at:new T.Vector3(),axis:new T.Vector3()};
    const sign=sin(phase);
    p.at.set(x,y,z).applyMatrix4(dummy.matrix);
    if(axis)p.axis.copy(axis);
    else p.axis.set(sign*.28,type===3?.51*cos(phase*4):.06,-1).transformDirection(dummy.matrix);
    p.type=type;p.time=t;p.heat=heat;p.phase=phase;p.w=r;p.speed=vel;p.alpha=gain;
    p.life=type===3?.48:type===1?.51:heat>.58?1.28:.84;
    puffs.push(p);
  }
  function plumeLoop(t){
    for(let i=puffs.length-1;i>=0;i--){
      const p=puffs[i],q=(t-p.time)/p.life;
      if(q>=1||q<0){
        pool.push(p);puffs[i]=puffs[puffs.length-1];puffs.pop();
        continue
      }
      const smoke=p.type===2,arc=p.type===1,d=p.w;
      const fade=sat(q*12)*(1-q*q);
      point.copy(p.at).addScaledVector(p.axis,p.speed*q*(1-.37*q));
      if(smoke){
        point.y+=d*q*(2.68+.64*q);
        point.x+=d*q*(.57+sin(p.phase+q*4)*.35);
        const angle=p.phase+q*1.86,sz=d*(.49+q*1.32);
        back.set(cos(angle)*origin,sin(angle),-cos(angle)*origin);
        stamp(point,back,sz,sz,p.type,p.alpha*fade,p.heat,angle);
      }else{
        if(!arc&&s.sector===1)point.y-=19*q*q;
        stamp(point,p.axis,arc?d*(.87+1.42*q):d,arc?d*(.42+.72*q):d*(3+4*q),p.type,p.alpha*fade,p.heat,p.phase);
      }
    }
  }
  function upload(){
    function send(a,n){
      a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;
    }
    vaporGeo.setDrawRange(0,strips*(samples-1)*6);
    if(strips)for(const a of [vertices,tangents,colors])send(a,strips*2*samples);
    mist.instanceCount=puffCount;
    if(puffCount)for(const a of [sources,axes,config])send(a,puffCount);
    for(const [key,h] of tracks)if(h.seen!==frameNo)tracks.delete(key);
  }
  function flight(i,t,bearing,dt){
    const escort=i>=6,pass=(i%3)*2*PI/3+(i<3?.95:i<6?0:2.2);
    const speed=escort?-.83:i<3?-.54:.65;
    const a=pass+t*speed,wave=a*2.6+i*1.14;
    const r=(escort?506:i<3?820:662)+83*sin(wave);
    const dr=83*2.6*cos(wave)*speed;
    const x=s.x+cos(a)*r+54,y=s.y+.55*sin(a)*r;
    const dx=dr*cos(a)-speed*r*sin(a),dy=dr*sin(a)+speed*r*cos(a);
    const height=alt+(escort?142:i<3?-39:54)+57*sin(a*2+i);
    const dh=114*speed*cos(a*2+i);
    const yaw=Math.atan2(dx+dy,dy-dx);
    const pitch=-Math.atan2(dh,Math.hypot(dx,dy));
    const bank=.39*speed+.19*sin(wave);
    const stripe=escort?0xffaf15:i<3?0x368eff:scarlet;
    for(let j=0;j<3;j++){
      const wing=j===0?0:j===1?-1:1;
      const stagger=wing?60+17*sin(wave+.73*j)+j*9:0;
      const lateral=wing*(54+12*cos(a*1.7+j)+14*sin(t*.72+i));
      const turn=yaw-wing*.065*cos(a*2.2+i);
      const px=x+origin*((cos(yaw)+sin(yaw))*lateral+(cos(yaw)-sin(yaw))*stagger);
      const py=y+.55*origin*((cos(yaw)-sin(yaw))*lateral-(cos(yaw)+sin(yaw))*stagger);
      const h=height+wing*(17+11*sin(a*2+j));
      xf(px,py+offset,h,turn,wing?.72:.79,bank+wing*.12*cos(t*1.7+i),pitch);
      const pose=escort?null:remember(-1-i*3-j,null,dt);
      fighter(stripe);
      const id=i*6+j*2,weight=wing?.36:.54;
      contrail(id,-1,t,weight);contrail(id+1,1,t,weight);
      if(!wing){
        const turret=steer(i,bearing(x,y),5.8,dt);
        marks[i]=pod(10,-5,turret.yaw-turn,steel,0x60ecff);
      }
      if(pose)seal(pose);
    }
  }
  const ring=new T.Matrix4();
  function pod(y,z,turn,shell,light,state,target){
    dock(0,y,z);pointAt(target,turn);
    part(shell,0,-1,0,10,9,11);
    const setback=state?5*state.kick-2*state.charge:0;
    if(state){
      const {charge,kick}=state;
      const spread=4+charge*3+kick;
      part(0x251324,0,4,0,9,3,8);
      part(0xff8131,0,6,0,4,2,5);
      for(const i of [-1,1]){
        part(shell,i*spread,2,3,4,7,12,0,-.18,0,-i*.38*charge);
        part(0xff8f48,i*spread,5,4,2,2,7);
      }
      part(0xb34238,0,2,10-setback,8,8,4);
      if(charge+kick>.04){
        const glow=3+8*charge+6*kick;
        part(new T.Color(6,1+4*charge,.29),0,2,14-setback,glow,glow,glow+kick*9,1);
      }
    }
    part(0x181e2b,0,2,7-setback,5,5,13);
    part(light,0,2,13-setback,4,4,2);
    return at(0,2,14-setback);
  }
  function tank(turret){
    const coat=0x45516b,deck=0x8490a5;
    plate(steel,0,8,0,29,11,40);
    plate(coat,0,13,1,31,6,36);
    plate(deck,0,12,17,31,6,9,0,.47);
    for(const k of [-1,1]){
      plate(black,14*k,6,0,9,11,44);
      plate(coat,14*k,12,0,9,5,46);
      for(let j=-1;j<=1;j++){
        plate(steel,18*k,9,j*13,4,8,13);
        plate(deck,14*k,14,j*14,8,2,11);
      }
      part(heat,k*12,10,-22,5,3,2);
      part(lamp,12*k,14,20,4,3,3);
      for(let j=-2;j<=2;j++){
        part(carbon,19*k,5,8*j,7,2,7,3,0,0,PI*.5);
        part(coat,20*k,5,8*j,5,2,5,3,0,0,PI*.5);
      }
      if(gallery){
        part(black,16*k,1,0,10,2,39,4);
        for(let j=-5;j<=5;j++)part(iron,16*k,1,3.8*j,11,1.5,2.4);
        for(const end of [-1,1])for(let j=1;j<=3;j++)part(iron,15*k,j*3,22*end,9,1.4,1.4);
        for(let j=0;j<4;j++)part(steel,k*9,15,-12-j*2,8,1,1);
        for(let j=-2;j<=2;j++)part(iron,21*k,5,j*8,2,1,2,3,0,0,PI*.5);
        part(pearl,15*k,14,6,8,3,4);
      }
    }
    dummy.matrix.multiply(ring.makeRotationY(turret));
    part(black,0,15,-4,22,7,22,3);
    plate(coat,0,19,-4,24,10,22);
    plate(deck,0,22,-4,18,4,19);
    plate(steel,0,25,-6,11,6,11);
    plate(black,0,26,-1,9,5,3,4);
    part(iceLight,0,26,1,4,4,3,3,PI*.5);
    part(steel,-7,27,-10,1,15,1);
    for(const k of [-1,1]){
      plate(coat,10*k,18,-2,7,10,19,0,0,-k*.12,k*.31);
      plate(black,11*k,19,7,6,6,4);
      part(white,11*k,21,7,6,1,5);
      part(umber,11*k,20,9,3,1,2);
      if(gallery){
        plate(steel,13*k,21,-6,7,7,9);
        for(const i of [-1,1])for(const j of [-1,1])part(black,13*k+i*1.6,21+j*1.6,-1,2.5,3,2.5,3,PI*.5);
        plate(iron,7*k,24,0,2,6,5);
      }
    }
    const shot=gallery?serve(previous):null;
    dock(0,25,37);
    pointAt(null,0,-.192);
    if(shot)dock(0,0,-shot.kick*5);
    plate(steel,0,0,-28,8,7,13);
    part(carbon,0,0,-15,4,30,4,3,PI*.5);
    part(coat,0,0,-22,6,9,6,3,PI*.5);
    part(iron,0,0,-15,5,3,5,3,PI*.5);
    part(steel,0,0,-3,5,6,5,3,PI*.5);
    part(black,0,0,0,4,1,4,3,PI*.5);
    if(shot)muzzle(shot.flash,.53);
    return at(0,0,0);
  }

  // Local batteries are scenery. Keep their shells outside the combat event queue.
  let columns=null;
  const arcs=[];
  function groundColumns(t){
    if(s.sector!==1||s.contract===1||s.phase!==1||!defenseRoads)return;
    const titan=enemies.find(e=>e.kind===4&&e.hp>0);
    if(!titan)return;
    const target=position(titan.x,titan.y+offset,0);
    target.y=elevation(target.x,target.z)+183;
    columns??=defenseRoads(target.x,target.z);
    const size=city*.99;
    for(let i=0;i<columns.length;i++){
      const lane=columns[i];
      const progress=sat(s.elapsed*.35);
      const advance=15*(1-progress)**2;
      for(let n=0;n<4;n++){
        const x=lane.x,z=lane.z+lane.dir*(32-n*21-advance);
        const base=elevation(x,z);
        const dx=target.x-x,dz=target.z-z;
        const range=Math.hypot(dx,dz);
        if(range<95)continue;
        const yaw=lane.dir>0?0:PI;
        const slope=Math.atan((elevation(x,z-6)-elevation(x,z+6))/12)*lane.dir;
        dummy.position.set(x,base+.65,z);
        dummy.rotation.set(slope,yaw,0,'YXZ');dummy.scale.setScalar(size);dummy.updateMatrix();
        part(steel,0,9,0,29,14,42,4);
        part(0x9caabc,0,16,2,31,8,38,4);
        for(const side of [-1,1]){
          part(black,side*14,5,0,7,11,43);
          part(0x4f6584,side*13,13,1,9,6,44,4);
          part(lamp,side*11,13,22,6,4,3);
          part(heat,side*11,12,-21,6,4,3);
        }
        const id=i*4+n,arm=n===0?0xffc457:white;
        const lift=Math.min(102,range*.18);
        const pitch=Math.atan2(target.y-base-22*size+4*lift,range);
        const elapsed=s.elapsed-.46-i*1.19-n*.193;
        const volley=Math.floor(elapsed/5.23),tm=elapsed-volley*5.23;
        const kick=volley>=0?Math.max(0,1-tm/.29):0;
        dummy.rotation.set(0,Math.atan2(dx,dz),0,'YXZ');dummy.updateMatrix();
        part(arm,0,19,0,24,10,25,4);
        part(steel,0,25,-3,13,5,16,4);
        part(jet,0,28,1,8,3,4);
        part(black,-9,30,-6,2,15,2);
        dummy.matrix.multiply(ring.makeTranslation(0,22,3));
        dummy.matrix.multiply(ring.makeRotationX(-pitch));
        part(steel,0,0,13-5*kick,6,6,28);
        part(arm,0,0,26-5*kick,8,8,9,4);
        if(!animate||s.quiet||volley<0||range>1340)continue;
        const life=.47+range/1780;
        if(tm>life+.19)continue;
        let shot=arcs[id];
        if(!shot||shot.volley!==volley){
          shot=arcs[id]={volley,from:at(0,0,31),to:target.clone(),life,lift};
          shot.to.x+=sin(id*11.3)*33;shot.to.y+=cos(id+volley)*33;
        }
        const {from,to}=shot,q=sat(tm/shot.life);
        back.subVectors(to,from);back.y+=4*shot.lift*(1-2*q);back.normalize();
        if(tm<.16)stamp(from,back,24,33,4,1-tm/.16,0,t*9);
        point.lerpVectors(from,to,q);point.y+=4*shot.lift*q*(1-q);
        if(q<1)stamp(point,back,3.8,29,3,.94,0,t*8);
        else stamp(to,back,13,12,4,1-(tm-shot.life)/.18,0,t*8);
      }
    }
  }
  function batteryPost(x,y,index,t,bearing,dt,target){
    const heading=steer(index,bearing(x,y-offset),3.8,dt);
    const peak=index?35:15;
    const navy=0x354158,slate=0x627089,hatch=0xadb9c9,brass=0xf79743;
    xf(x,y,0,0,.71);
    plate(navy,0,peak*.53,0,30,peak,29);
    for(const f of [-1,1]){
      plate(slate,16*f,peak*.47,0,4,peak,30);
      plate(hatch,17*f,peak*.6,0,4,4,29);
      plate(steel,0,peak*.5,15*f,28,peak,4);
      for(const g of [-1,1]){
        plate(brass,17*f,peak+4,g*17,5,7,5);
        plate(navy,19*f,peak*.5,g*19,5,peak+5,5);
      }
    }
    plate(slate,0,peak,0,44,5,44);
    if(gallery)for(const f of [-1,1]){
      for(let j=-2;j<=2;j++){
        plate(iron,f*19,peak*.52,j*6,2,peak*.73,5);
        plate(iron,j*6,peak*.52,f*18,5,peak*.73,2);
      }
      part(steel,f*21,peak+7,0,1,1,43);
      part(steel,0,peak+7,f*21,43,1,1);
      for(let j=-1;j<=1;j++){
        part(steel,f*21,peak+4,j*14,1,6,1);
        part(steel,j*14,peak+4,f*21,1,6,1);
      }
    }
    plate(steel,0,peak+4,0,32,4,33,0,0,PI*.25);
    plate(jet,0,peak+6,0,26,2,24);
    plate(hatch,0,peak+9,0,25,6,24);
    plate(navy,0,peak+21,0,17,22,15);
    plate(slate,0,peak+29,0,21,8,22);
    plate(steel,0,peak+40,0,4,20,4);
    plate(brass,0,peak+51,0,3,3,3);
    plate(hatch,0,peak+46,0,21,6,2,0,0,t*1.85);
    const d=Math.hypot(x-target.x,(y-offset-target.y)/.55);
    const rise=gallery?.24+.09*sin(t*1.27):Math.atan2(alt-.71*(peak+20),d);
    dummy.matrix.multiply(ring.makeTranslation(0,peak+20,0));
    dummy.matrix.multiply(ring.makeRotationY(heading.yaw));
    plate(steel,0,16,0,16,13,17);
    plate(slate,0,20,0,16,8,16);
    plate(black,0,17,8,13,10,4);
    part(iceLight,0,17,10,6,2,6,3,PI*.5);
    dummy.matrix.multiply(ring.makeRotationX(-rise));
    for(const f of [-1,1]){
      plate(navy,f*15,0,-1,11,15,24);
      plate(slate,f*15,3,-1,12,8,20);
      plate(brass,f*15,4,4,13,8,4);
      plate(navy,f*21,0,-1,6,18,22,6,0,-.11*f,-.22*f);
      plate(slate,f*23,2,-1,6,15,19,6,0,-.11*f,-.22*f);
      part(black,f*15,0,20,4,31,4,3,PI*.5);
      part(steel,f*15,0,15,7,12,7,3,PI*.5);
      part(hatch,f*15,0,20,7,2,7,3,PI*.5);
      part(iron,f*15,0,25,5,3,5,3,PI*.5);
      part(navy,f*15,0,33,6,7,6,3,PI*.5);
      part(carbon,f*15,0,37,4,1,4,3,PI*.5);
      for(let j=-1;j<=1;j++)plate(steel,20*f,0,0+j*4,2,11,2);
      if(gallery){dock(f*15,0,37);muzzle(serve(previous).flash,.74);dock(-f*15,0,-37)}
    }
    return at(index?15:-15,0,37);
  }
  function mech(t,frame,shot){
    const heavy=frame===1,winged=frame===2;
    let knee=1;
    const shell=heavy?0x39475e:winged?0xa8c3cd:0xd4d3ce,accent=heavy?0xcb8a35:winged?0x1d9c99:0xa32628;
    const dark=0x111a30,edge=heavy?0x607088:0x788397,trim=heavy?0x273044:0xbbc3d0;
    const core=winged?new T.Color(.2,5,1.56):new T.Color(.39,4.9,7.8),hot=new T.Color(4.8,.21,.064);
    plate(steel,0,0,0,43,64,39);plate(shell,0,19,6,67,42,41,1);
    plate(trim,0,23,6,56,26,33);
    plate(dark,0,17,23,42,15,9);
    plate(accent,0,19,26,38,14,11,1);
    plate(core,0,19,32,9,6,3,1);
    plate(shell,0,11,-11,47,29,19);
    plate(steel,0,38,0,19,11,17);
    const torso=dummy.matrix.clone(),scan=sin(t*.94)*.17*(1-shot.kick);
    dummy.matrix.multiply(ring.makeRotationY(scan));
    plate(shell,0,50,0,24,21,22);
    plate(edge,0,56,0,21,11,25);
    plate(shell,0,60,0,22,6,20);
    plate(trim,0,58,10,25,6,9,0,-.31);
    plate(dark,0,50,12,23,10,7);
    plate(dark,0,51,16,19,7,3);plate(core,0,51,17.5,14,3,2);
    plate(edge,0,46,17,8,7,6,5,-.11);
    plate(dark,0,43,16,7,4,3);
    plate(accent,0,41,16,4,5,4,6);
    plate(trim,0,44,13,11,8,8,0,-.24);
    plate(accent,0,60,-2,6,8,21);plate(dark,0,51,-11,14,6,5);
    plate(core,0,52,-14,10,2,2);
    plate(dark,0,57,14,17,3,5,6);
    plate(accent,0,59,14,6,11,4,5,.34);
    for(const f of [-1,1]){
      plate(shell,8*f,57,15,17,4,5,7,.26,-.53*f,.27*f);
      if(!heavy)brace(winged?accent:trim,2*f,58,14,20*f,71,14,3,3,4);
    }
    dummy.matrix.copy(torso);
    plate(steel,0,-19,0,56,21,25);
    plate(dark,0,-8,0,31,17,31);
    plate(accent,0,-13,-1,43,6,34);
    plate(trim,0,-19,13,31,16,12);
    plate(dark,0,15,-24,37,42,17);
    plate(trim,0,18,-32,20,35,8);
    plate(steel,0,21,-37,15,20,4);
    for(let j=0;j<4;j++)plate(edge,0,14+j*4,-40,12,1.9,4,0,-.2);
    plate(accent,0,3,-36,17,5,4);
    for(const f of [-1,1]){
      dummy.matrix.multiply(ring.makeRotationY(scan));
      plate(steel,13*f,51,0,6,14,15);
      plate(trim,16*f,52,0,5,11,14);
      plate(accent,14*f,62,-3,3,21,3,0,-.22,0,-.23*f);
      plate(edge,11*f,60,-5,2,13,2,0,-.16);
      dummy.matrix.copy(torso);
      plate(accent,19*f,26,20,19,12,12,0,-.37,.21*f,.22*f);
      plate(steel,18*f,26,26,11,6,4);
      if(s.sector!==1){
        const span=winged?76:heavy?94:105;
        const tip=span*f;
        brace(dark,f*17,-13,-6,tip,-18,-61,23,14,4);
        brace(shell,f*17,-10,-8,tip,-15,-60,19,11,4);
        brace(accent,f*61,-10,-39,tip,-15,-63,9,8,4);
        plate(steel,f*23,-16,-52,31,28,92,4);
        plate(shell,f*23,-6,-50,33,17,79,4);
        plate(accent,f*23,4,-68,30,4,12);
        plate(dark,f*23,-17,-96,31,15,31,3,PI*.5);
        plate(core,f*23,-17,-105,24,6,24,3,PI*.5);
        plate(0x26c8ff,f*23,-17,-124,27,53,27,2,-PI*.5);
        if(animate)ribbon(f<0?48:49,f*23,-17,-109,t,.68,6,.63,sky,180);
      }else{
        const stride=f*(heavy?12*sin(t*3.1):10+4*sin(t*1.65));knee=1+stride;
        if(heavy)dock(0,Math.max(0,cos(t*3.1)*f)*6,0);
        plate(shell,22*f,-19,0,16,22,30,0,0,0,.15*f);
        plate(trim,21*f,-39,2+stride*.55,22,29,23,0,-f*.17);
        plate(steel,28*f,-38,stride*.5,9,20,16,0,-f*.17);
        plate(shell,30*f,-36,stride*.5,7,17,14,0,-f*.17);
        plate(dark,22*f,-54,knee,21,22,20);
        plate(edge,22*f,-53,knee+11,19,18,10,0,.12);
        plate(accent,22*f,-54,knee+16,15,8,7,0,.12);
        plate(steel,23*f,-71,knee-9,24,39,25,0,.48);
        plate(shell,23*f,-71,knee-5,26,35,25,0,.45);
        plate(trim,31*f,-70,knee-11,11,34,20,0,.48);
        plate(dark,23*f,-69,knee-22,14,23,6,0,.49);
        plate(edge,23*f,-66,knee-25,9,11,5,0,.49);
        plate(accent,23*f,-81,knee-11,27,6,25,0,.43);
        plate(steel,23*f,-89,knee-12,25,12,31);
        plate(accent,23*f,-91,knee+2,26,10,19,0,.24);
        plate(dark,23*f,-96,knee-7,28,6,39);
        dummy.matrix.copy(torso);
      }
      const rise=sin(1.63*t)*.055;
      dummy.matrix.multiply(ring.makeRotationY(scan));
      plate(dark,16*f,53,10,6,17,14,6,.03,-f*.36);
      plate(trim,7*f,56,15,13,6,8,6,.04,-f*.12,.26*f);
      plate(core,6.4*f,51,16,10,3,5,5,0,0,.23*f);
      plate(trim,12*f,46,11,6,12,12,6,.34,-f*.18);
      dummy.matrix.copy(torso);
      plate(shell,41*f,35,-3,43,25,48,6,.08,0,-f*.21);
      if(!heavy){
        plate(steel,54*f,33,-6,34,23,61,7,.17,.31*f,-f*.41);
        plate(accent,56*f,36,-6,34,23,61,7,.17,.31*f,-f*.41);
        plate(shell,53*f,42,-8,34,23,65,7,.17,.31*f,-f*.41);
        plate(steel,57*f,50,-12,11,4,29,6,.17,.31*f,-f*.41);
        for(let j=0;j<3;j++)plate(edge,58*f,52,-10+6*j,7,4,2,0,.17,.31*f,-f*.41);
        if(s.sector===1){
          plate(dark,33*f,-58,knee-2,9,25,18,6,.19,0,-.19*f);
          plate(trim,34*f,-61,knee-5,9,30,12,6,.19,0,-.19*f);
        }
      }
      plate(trim,38*f,41,1,25,13,41,6,0,0,-f*.25);
      plate(dark,41*f,30,19,32,7,6,4,.12,0,-f*.12);
      plate(accent,41*f,31,21,27,4,6,4,.12,0,-f*.12);
      plate(trim,18*f,33,22,28,13,18,6,-.19,.42*f,.46*f);
      plate(dark,17*f,23,28,18,12,7,4,0,.29*f,.28*f);
      for(let j=-1;j<=1;j++)plate(edge,17*f,23+3*j,31,14,1.4,3,0,-.17,.29*f,.28*f);
      plate(shell,18*f,-24,18,23,28,10,6,-.24,.31*f,-.18*f);
      plate(dark,20*f,-27,23,18,5,4,4,-.19,.31*f,-.18*f);
      if(!heavy){
        brace(trim,f*7,56,6,f*27,86,-9,3,5,4);
        brace(steel,f*8,58,4,f*25,85,-9,4,4,4);
        plate(shell,23*f,63,-35,15,19,107,7,-2.28+rise,0,-.26*f);
        plate(accent,24*f,63,-26,9,19,95,7,-2.28+rise,0,-.26*f);
        plate(trim,24*f,63,-21,5,19,95,7,-2.28+rise,0,-.26*f);
        plate(steel,51*f,-5,23,16,31,35,6,-.11,0,-.16*f);
        plate(shell,52*f,-1,23,14,26,36,6,-.11,0,-.16*f);
      }else{
        plate(steel,42*f,48,18,35,25,31,4);
        plate(accent,42*f,48,33,30,21,6,4);
        plate(dark,42*f,43,36,20,5,3);
        plate(trim,42*f,54,36,16,2,3);
        plate(black,42*f,48,37,25,15,2,4);
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k+=2){
          plate(iron,42*f+j*7,48+k*3.5,38,6,3,6,3,PI*.5);
          plate(shot.flash>.15?hot:dark,42*f+j*7,48+k*3.5,39,4,3,4,3,PI*.5);
        }
        for(let j=0;j<3;j++)plate(black,57*f,48,4+j*5,7,15,2);
        plate(trim,f*32,44,-28,6,54,6);
        plate(black,f*32,71,-28,2,19,2);plate(heat,f*32,80,-28,2,3,2);
        if(s.sector===1){
          dock(0,Math.max(0,cos(t*3.1)*f)*6,0);
          plate(dark,f*33,-84,knee-5,18,20,55,4);
          plate(blueSteel,f*35,-75,knee-6,18,14,49,4);
          for(let j=-2;j<=2;j++){
            plate(steel,42*f,-87,knee-6+j*10,11,5,11,3,0,0,PI/2);
            plate(edgeSteel,44*f,-87,knee-6+j*10,7,3,7,3,0,0,PI/2);
          }
        }
      }
      dummy.matrix.copy(torso);
      plate(steel,41*f,8,0,17,40,19);
      plate(dark,41*f,-8,1,21,19,23);
      if(f===1)dummy.matrix.multiply(ring.makeRotationX(.72+.14*sin(t*2)-.06*shot.kick));
      plate(trim,41*f,-5,16,23,22,32,0,-.18);
      plate(shell,50*f,-2,15,9,16,29,0,-.19);
      plate(accent,41*f,-4,23,25,24,5,0,-.18);
      plate(dark,41*f,0,34,17,18,14);
      plate(steel,41*f,2,41,13,10,8);
      for(let j=-1;j<=1;j++)plate(edge,f*41+j*4,1,45,3,8,4);
      if(f===1)dummy.matrix.multiply(ring.makeRotationX(-.72-.14*sin(t*2)+.06*shot.kick));
      plate(steel,42*f,23,-3,37,25,39);
      plate(steel,42*f,28,-4,32,24,44);
      plate(accent,42*f,38,-3,24,12,36);
      plate(accent,55*f,35,-4,12,17,35,0,0,0,.77*f);
      plate(shell,56*f,27,-4,13,27,36,0,0,0,.24*f);
      plate(steel,62*f,27,-4,4,16,25,0,0,0,.24*f);
      for(let j=-1;j<=1;j++)plate(edge,f*64,27,-4+j*6,3,10,3,0,0,0,.24*f);
      plate(trim,41*f,43,-6,7,3,31);
      plate(dark,44*f,26,-26,23,11,4);
      plate(edge,44*f,30,-28,20,3,3);
      plate(hot,43*f,25,-28,12,2,2);
      plate(dark,44*f,27,21,29,5,6,4,0,0,-f*.19);
      for(let j=0;j<3;j++)plate(trim,(48+j*3)*f,26,24,1.8,4,1,0,0,0,-f*.17);
      const x=f*20;
      plate(steel,x,13,-30,21,40,22,0,.44);
      plate(trim,x,21,-26,21,24,23,0,.44);
      plate(accent,x,12,-32,22,6,24,0,.44);
      plate(dark,x,1,-37,22,16,22,0,.58);
      plate(steel,x,-6,-42,24,10,24,0,.66);
      plate(0x108de5,x,-10,-46,21,7,21,0,.69);
      plate(core,x,-13,-48,17,7,17,0,.69);
      const length=heavy&&s.sector===1?3:42+5*sin(t*17+f);
      plate(0x13aaff,x,-12-length*.36,-47-length*.34,19,length,19,2,-2.38);
      plate(core,x,-12-length*.21,-47-length*.2,21.5,length*.52,21.5,2,-2.38);
      plate(edge,x,33,-23,13,10,17,0,.44);
      plate(dark,x,27,-37,14,10,4,0,.44);
      for(let j=0;j<3;j++)plate(steel,x,23+j*3,-39+j,12,1.5,3,0,.44);
      if(winged){
        const span=sin(t*2.04)*7;
        plate(steel,42*f,33,-30,40,19,17,0,.2,0,.66*f);
        plate(accent,65*f,53,-40,75,11,28,0,.22,.32*f,.65*f);
        for(let j=0;j<3;j++){
          const width=78-j*6;
          const y=62-j*25+span;
          brace(dark,37*f,29-j*15,-33,width*f,y,-51,13,14,4);
          const base=dummy.matrix.clone();dock(width*f,y,-55);
          dummy.matrix.multiply(ring.makeRotationZ(f*(.67-j*.47+sin(t*2+j*.45)*.09)));
          dummy.matrix.multiply(ring.makeRotationY(2.1*f));
          plate(dark,0,0,0,30,14,111,7);
          plate(accent,0,3,0,28,12,112,7);
          plate(trim,0,8,-15,17,8,77,7);
          plate(core,0,10,16,4,3,41,7);
          dummy.matrix.copy(base);
        }
        plate(trim,59*f,4,26,14,67,47,1,-.12,-.38*f);
        plate(accent,64*f,7,27,10,55,39,1,-.12,-.38*f);
        plate(core,67*f,10,27,6,41,19,1,-.12,-.38*f);
      }
      if(heavy){
        plate(steel,43*f,46,-2,36,31,51);
        plate(shell,43*f,59,-2,34,8,49);
        plate(accent,43*f,61,0,11,6,46);
        plate(accent,61*f,47,-13,4,24,7);
        plate(dark,43*f,46,-28,30,26,5);
        plate(dark,43*f,46,24,32,29,4);
        for(let i=0;i<3;i++)for(let j=0;j<3;j++){
          plate(hot,43*f+(i-1)*9,46+(j-1)*9,26,6,7,6);
          plate(0xb4652a,43*f+(i-1)*9,46+(j-1)*8,-31,5,5,3);
        }
      }
    }
    plate(dark,0,20,21,22,24,21,6,-.22);
    plate(accent,0,18,31,16,22,12,6,-.22);
    plate(core,0,26,34,8,3,2);
    const rest=dummy.matrix.clone();
    dock(-39,heavy?25:5,31);
    dock(0,1,0);pointAt(shot.aim,0,-.096+sin(t*2.6)*.032);dock(0,-1,0);
    dock(0,0,-shot.kick*11);
    plate(dark,0,2,13,22,25,58,6);
    plate(steel,0,8,13,24,16,58,6);
    plate(trim,0,12,10,12,8,34,6);
    plate(dark,0,19,12,9,10,23,4);plate(core,0,19,24,6,5,3);
    plate(black,0,1,52,17,43,17,3,PI*.5);
    plate(edgeSteel,0,1,40,19,8,19,3,PI*.5);
    plate(steel,0,1,48,18,13,18,3,PI*.5);
    plate(accent,0,1,60,18,3,18,3,PI*.5);
    for(const f of [-1,1]){
      plate(blueSteel,f*10,3,22,9,17,27,6);
      for(let j=0;j<3;j++)plate(black,14*f,3,24-6*j,3,10,3,0,.31);
      if(winged)plate(core,9*f,0,57,2,3,49);
    }
    const tip=heavy?118:78;
    if(heavy){
      plate(steel,0,1,88,13,61,13,3,PI*.5);
      for(let j=0;j<4;j++)plate(black,0,1,78+j*10,14,2,14,3,PI*.5);
    }
    if(heavy){
      plate(dark,0,1,tip-11,21,18,23,6);
      plate(steel,0,1,tip-9,22,19,20,4);
      plate(accent,0,1,tip-12,23,20,4);
      for(const f of [-1,1]){
        for(let j=0;j<3;j++)plate(black,f*11,1,tip-6+j*4,2,12,2,0,.16);
        plate(iron,7*f,3,83,3,5,35,6);
      }
      plate(black,0,1,tip-.5,16,4,16,3,PI*.5);
      plate(shot.flash>.08?lamp:hot,0,1,tip+2,11,2,11,3,PI*.5);
    }else if(winged){
      for(const f of [-1,1]){
        plate(steel,8*f,1,tip-12,8,13,29,6);
        plate(accent,10*f,3,tip-13,7,13,31,5);
        plate(core,5*f,2,tip-9,2,5,23,6);
      }
      plate(core,0,1,tip-2,6,6,8,1);
    }else{
      // A six-tube cluster sits around the ballistic axis. Its bearings stay fixed.
      const spin=t*2+4*(1-shot.kick);
      plate(black,0,1,tip-12,17,9,17,3,PI*.5);
      for(let j=0;j<6;j++){
        const a=spin+j*PI/3,x=6*cos(a),y=1+6*sin(a);
        plate(iron,x,y,tip-6,5,15,5,3,PI*.5);
        plate(shot.flash>.1?lamp:black,x,y,tip+1,3,2,3,3,PI*.5);
      }
      plate(steel,0,1,tip-3,20,4,20,3,PI*.5);
    }
    dock(0,1,tip+3);muzzle(shot.flash,heavy?2:1);
    sortiePorts[0]=at(0,0,0);dummy.matrix.copy(rest);
  }
  const pearl=0xd1d3d4,blueSteel=0x3f5274,carbon=0x101727,edgeSteel=0x8e99a8,umber=0xc96325;
  const claret=0x642333,shade=0x24202d,navy=0x1e2b45,crimson=0xb13135;
  const iceLight=new T.Color(.32,3.2,5.9),driveLight=new T.Color(.018,.68,2.36);
  // Replace each port every frame so a ray retaining its source never moves with the ship.
  const sortiePorts=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  const salvo=sortiePorts.map(()=>({time:-99,end:null,yaw:0,tilt:0}));
  function clearSalvo(){for(const shot of salvo){shot.end=null;shot.time=-99;shot.yaw=shot.tilt=0;shot.move=undefined}}

  function volley(size=0,end){
    const shot=salvo[size|0];if(!shot)return;
    shot.time=gallery?previous:null;shot.end=end?.isVector3?end.clone():null;
  }
  function serve(t,i=0){
    const event=salvo[i];
    if(event.time===null)event.time=t;
    const age=t-event.time;
    const kick=sat(1-age/.46)**2*sat((age+.04)/.066);
    return {kick,flash:sat(1-age/.17)**2,aim:age<1.75?event.end:null};
  }
  function dock(x,y,z){dummy.matrix.multiply(ring.makeTranslation(x,y,z))}
  function pointAt(end,yaw=0,tilt=0){
    if(end){
      const v=end.clone().applyMatrix4(dummy.matrix.clone().invert());
      yaw=Math.atan2(v.x,v.z);tilt=-Math.atan2(v.y,Math.hypot(v.x,v.z));
    }
    dummy.matrix.multiply(ring.makeRotationY(yaw));
    dummy.matrix.multiply(ring.makeRotationX(tilt));
  }
  function muzzle(flash,r=1){
    if(flash<=.003)return;
    const k=r*flash;
    part(lamp,0,0,k*11,9*k,10*k,41*k,1);
    part(heat,0,0,k*7,k*16,k*12,k*17,1);
    part(lamp,0,0,k*5,k*22,k*22,k*22,8);
    part(0xfffce2,0,0,k*16,k*5,k*5,k*60,1);
  }
  function engine(x,y,z,r,t,key,ally){
    part(carbon,x,y,z+2,r*1.34,r*1.15,r*1.34,3,PI/2);
    part(iron,x,y,z+1,r*1.43,r*.4,r*1.43,3,PI/2);
    part(carbon,x,y,z-1,r*1.22,r*.74,r*1.22,3,PI/2);
    part(ally?driveLight:heat,x,y,z-2,r,r*.62,r,3,PI/2);
    part(ally?iceLight:lamp,x,y,z-3,.64*r,r*.54,.64*r,3,PI/2);
    if(ally||gallery){
      const len=r*(2.2+.27*sin(t*17+x));
      part(ally?driveLight:heat,x,y,z-len*.5-2,r*.86,len,r*.86,2,-PI/2);
      part(ally?iceLight:lamp,x,y,z-len*.27-3,r*.56,len*.72,r*.56,2,-PI/2);
      if(animate&&ally)ribbon(key,x,y,z-3,t,.84,r*.52,.84,sky,178);
    }
  }
  function deckGun(x,y,z,shot,enemy=false){
    const rest=dummy.matrix.clone(),coat=enemy?frameSteel:pearl,trim=enemy?claret:blueSteel;
    dock(x,y,z);
    part(carbon,0,-4,0,32,7,32,3);part(trim,0,-.5,0,28,4,28,3);
    dock(0,6,0);pointAt(shot.aim,shot.turn,shot.pitch??-.055);dock(0,-6,0);
    const setback=shot.kick*8;
    part(carbon,0,4,-1,26,11,26,4);
    part(coat,0,7,-2,25,13,29,6,.04);
    part(black,0,6,11,14,9,7,4);
    part(edgeSteel,0,13,-3,15,2,12,4);
    for(const f of [-1,1]){
      part(trim,f*11,6,-1,6,9,19,4,0,0,-f*.17);
      part(enemy?heat:umber,f*10.5,9,-1,3,5,4);
    }
    dock(0,6,12-setback);
    const twin=enemy?[-1,1]:[0];
    for(const s of twin){
      const x=s*4;
      part(black,x,0,6,7,18,7,3,PI/2);
      part(iron,x,0,14,6,7,6,3,PI/2);
      part(carbon,x,0,26,4.3,26,4.3,3,PI/2);
      part(iron,x,0,37,6,8,6,3,PI/2);
      part(black,x,0,40,5.7,5,5.7,3,PI/2);
      part(shot.flash>.12?lamp:enemy?heat:umber,x,0,42.6,3,.5,3,3,PI/2);
    }
    dock(enemy?4:0,0,43);muzzle(shot.flash);
    const port=at(0,0,0);dummy.matrix.copy(rest);return port;
  }
  function halberd(t,target=null){
    const fire=serve(t),lift=.055*sin(t*1.4);
    // The three gun cradles ride one narrow spine between the two recoil rails.
    part(carbon,0,-2,-21,71,46,255,6);
    part(navy,0,-14,-26,63,43,242,5);
    part(blueSteel,0,-21,-23,41,29,227,5);
    part(black,0,-28,1,28,16,158,5);
    part(blueSteel,0,8,-4,66,24,245,6);
    part(edgeSteel,0,14,4,59,17,221,6);
    part(navy,0,21,2,47,9,214,6);
    part(black,0,21,111,24,9,17,4);
    part(iceLight,0,21,120,17,2,1);
    for(const f of [-1,1]){
      const rail=43*f;
      if(gallery){
        for(let j=0;j<4;j++)part(navy,(40+j)*f,16-j*.11,95-j*4,11,3,2,0,-.13,-.22*f,.19*f);
        for(let j=0;j<3;j++)part(white,22*f,16,84-j*26,3,3,23,4,0,-.05*f);
        for(let j=0;j<5;j++)part(black,37*f,20,-99-j*4,21,2,2,0,.19,.07*f);
        part(umber,90*f,10,-67,18,6,5,4);
      }
      part(steel,rail,-6,2,37,38,224,6,0,-.047*f,.16*f);
      part(umber,rail+f*2,8,76,31,24,8,4,0,-.06*f,.27*f);
      part(umber,rail+f*4,8,-16,36,25,9,4,0,-.06*f,.24*f);
      part(carbon,rail,-4,88,31,32,188,5,0,-.061*f,.18*f);
      part(blueSteel,rail,4,92,32,22,193,5,0,-.061*f,.18*f);
      part(pearl,rail,11,112,26,13,156,5,.053,-.061*f,.27*f);
      part(black,rail,16,124,6,3,94,5,.065,-.061*f,.27*f);
      part(iceLight,rail+f*2,17,110,2.3,3,40,5,.065,-.061*f,.27*f);
      part(steel,rail,-15,91,24,15,175,5,-.058,-.061*f);
      part(black,rail+f*9,-4,78,14,12,144,5,0,-.145*f);
      part(driveLight,rail+f*12,-4,82,6,4,119,5,0,-.145*f);
      for(let i=0;i<3;i++){
        const z=60-i*35;
        part(i===1?navy:edgeSteel,f*(45+i*2),8,z,28,23,34,6,.07,-f*.056,.35*f);
        part(i===1?umber:blueSteel,f*(54+i*2),1,z,16,21,32,6,.07,-f*.056,.3*f);
        part(black,f*(59+i*2),0,z,8,9,24,4);
        for(let j=-1;j<=1;j++)part(iceLight,f*(63+i*2),1,z-3+j*5,1.1,1.4,2.7);
      }
      part(carbon,38*f,1,-87,41,46,107,6);
      part(blueSteel,41*f,8,-92,39,33,98,6);
      part(steel,52*f,3,-91,14,23,81,4);
      for(let i=0;i<6;i++)part(edgeSteel,57*f,6,-65-i*8,8,12,5,4,-.43);
      part(umber,40*f,17,-124,32,9,8);
      for(const j of [0,1])engine((j?40:15)*f,0,-139,j?16:21,t,-101-j*3-f,true);
      part(carbon,35*f,21,-58,22,15,80,4);
      for(let i=0;i<6;i++)for(let j=0;j<2;j++)part(i===5?umber:iron,(31+8*j)*f,29+fire.kick*2,-39-i*8,6,2,6,4);

      // Swept stabilizers carry independent outboard ion drives.
      const cant=.08+lift+.09*fire.kick;
      part(carbon,79*f,-4,-68,63,15,157,7,0,2.31*f,-cant*f);
      part(blueSteel,80*f,1,-68,56,11,155,7,0,2.31*f,-cant*f);
      part(edgeSteel,83*f,5,-61,29,7,142,7,0,2.31*f,-cant*f);
      part(umber,99*f,2,-79,14,7,71,7,0,2.31*f,-cant*f);
      part(steel,71*f,-7,-83,38,9,112,7,0,2.58*f,-cant*f);
      part(navy,89*f,-2,-67,22,22,103,6,0,-.03*f);
      part(black,89*f,2,-73,21,17,100,6);
      part(pearl,89*f,8,-76,20,14,97,5);
      part(blueSteel,90*f,13,-87,11,8,55,5);
      part(iceLight,89*f,-1,-18,11,3,5,4);
      engine(89*f,-2,-119,12,t,-123-f,true);
      part(steel,43*f,33,-108,12,33,86,7,-2.33,0,-.32*f);
      part(blueSteel,46*f,36,-111,11,29,88,7,-2.33,0,-.32*f);
      part(edgeSteel,53*f,52,-120,5,17,50,7,-2.33,0,-.32*f);
      part(umber,54*f,57,-124,6,7,14,7,-2.33,0,-.32*f);
      part(carbon,42*f,-35,-63,11,32,96,7,2.1,0,.23*f);
      part(blueSteel,45*f,-36,-62,9,27,98,7,2.1,0,.23*f);
      part(iceLight,50*f,-57,-71,4,4,28,7,2.1,0,.23*f);
    }
    part(steel,0,32,-71,51,33,75,6,-.18);
    part(carbon,0,47,-77,57,15,54,6,-.14);
    part(blueSteel,0,55,-82,60,14,50,6,-.14);
    part(black,0,49,-53,41,8,9,4);
    for(let i=-4;i<=4;i++)part(iceLight,i*4,50,-48,2.7,2.5,1);
    part(navy,0,63,-89,33,17,42,6,-.24);
    part(edgeSteel,0,68,-94,24,8,40,5,-.21);
    for(const f of [-1,1]){
      part(black,11*f,73,-99,3,28,5,4,-.32);
      part(heat,11*f,86,-103,2,3,2);
    }
    for(let i=0;i<3;i++){
      const shot=serve(t,i);
      shot.turn=gallery?lift-.32:0;shot.aim=shot.aim||target;
      part(navy,0,24+5*i,88-46*i,41,7+10*i,45,4);
      for(const f of [-1,1]){
        part(blueSteel,19*f,24+4*i,88-46*i,8,8+8*i,37,6,.04,0,-.22*f);
        if(gallery)for(let j=-2;j<=2;j++)part(carbon,23*f,26+4*i,88-46*i+j*5,3,6+3*i,2,0,-.36);
      }
      sortiePorts[i]=deckGun(0,32+10*i,88-46*i,shot);
    }
  }

  function petrel(t,target=null){
    const root=dummy.matrix.clone();
    for(let i=0;i<3;i++){
      const f=[0,-1,1][i],shot=serve(t,i);
      dummy.matrix.copy(root);
      dock(f*(79+sin(t*1.53)*7),f*17+sin(t*1.76+i*3)*6,-Math.abs(f)*60+sin(t*1.6+i)*9);
      const aim=shot.aim||target,steering=salvo[i];
      const dt=Math.max(0,Math.min(.1,t-(steering.move??t)));steering.move=t;
      let yaw=.09*f,tilt=-.024*sin(t+i);
      if(aim){
        const dir=aim.clone().applyMatrix4(dummy.matrix.clone().invert());
        const angle=Math.atan2(dir.x,dir.z);
        const pitch=-Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
        const delta=angle-steering.yaw;
        const smooth=1-Math.exp(-5*dt);
        steering.yaw+=Math.atan2(sin(delta),cos(delta))*smooth;
        steering.tilt+=(pitch-steering.tilt)*smooth;
        yaw=steering.yaw;tilt=steering.tilt;
      }
      pointAt(null,yaw,tilt);
      dummy.matrix.multiply(ring.makeRotationZ(-.16*sin(t*1.7+i*2)));
      dock(0,0,-shot.kick*7);
      part(navy,0,0,5,29,14,116,5);
      part(pearl,0,4,8,27,10,114,5);
      part(steel,0,6,21,11,7,53,5);
      part(carbon,0,10,7,14,7,41,5);
      part(iceLight,0,11,12,10,4,30,5);
      part(blueSteel,0,13,3,11,4,25,5);
      for(const side of [-1,1]){
        part(carbon,side*13,0,-13,12,14,56,6);
        part(blueSteel,side*13,3,-10,13,10,65,6);
        part(pearl,side*13,6,-12,13,7,52,5);
        part(navy,side*23,-1,-19,13,4,55,7,0,2.14*side);
        part(pearl,side*24,1,-20,11,2,50,7,0,2.14*side);
        part(driveLight,side*38,1,-29,8,3,18,7,0,2.14*side);
        part(navy,side*12,13,-32,3,16,39,7,-2.33,0,-side*.15);
        part(0x1bc1d9,side*14,19,-40,2.9,12,18,7,-2.33,0,-side*.15);
        part(steel,side*9,-1,17,5,5,41,6);
        part(iceLight,side*9,-1,34,2,2,6);
        part(steel,side*27,1,-18,6,5,32,5,0,-.11*side);
        part(iceLight,side*28,1,-30,4,4,20,7,0,3.02*side);
        if(gallery){
          for(let j=0;j<3;j++)part(steel,side*14,9,-8-j*4,7,2,2,0,.14,.21*side);
          part(navy,side*10,4,17,9,5,28,6,0,-.13*side);
          part(0x1bc1d9,side*10,6,15,5,5,28,5,0,-.13*side);
        }
        engine(side*12,0,-39,9,t,-110-i*3-side,true);
      }
      dock(0,-6,20);
      part(steel,0,1,2,11,7,10,3);
      pointAt(aim);
      part(carbon,0,0,11,5,5,30,6);part(iceLight,0,0,26,3,3,4);
      dock(0,0,28);muzzle(shot.flash,.86);sortiePorts[i]=at(0,0,0);
    }
    dummy.matrix.copy(root);
  }
  const swallow=e=>e.kind===1&&e.size===104,frigate=e=>e.kind===3&&e.size===208;
  function tsubame(e,t,turn,state){
    const {charge,lit}=state,coat=lit?bevel:shade;
    const peel=!e.incoming&&e.timer>2.75&&e.timer<=3.9;
    const lift=(peel?.38:0)+charge*.19+sin(t*3+e.id)*.065;
    part(black,0,0,-4,26,13,84,6);
    part(coat,0,4,-1,22,13,74,5);
    part(black,0,9,3,12,7,34,5);
    part(peel?lamp:heat,0,10,5,9,6,27,5);
    part(lamp,0,11,5,3,6,20,5);
    part(crimson,0,11,-12,3,6,17,6,.25);
    for(const f of [-1,1]){
      part(black,f*9,1,24,11,9,89,5,0,-f*.065);
      part(claret,f*8,4,26,8,6,85,5,0,-f*.055);
      part(lit?lamp:bevel,f*8,6,30,2,2,59,7,0,-f*.055);
      part(coat,f*12,4,-9,11,13,55,6);
      part(iron,f*13,9,-7,9,6,32,5);
      part(black,f*16,3,6,5,8,26,5);
      part(heat,f*17,4,7,4,3,21,5);
      if(gallery)for(let j=0;j<4;j++)part(shade,f*13,12,1-j*4,7,2,2,0,.37,.14*f);
      part(claret,f*13,12,-22,4,16,37,7,-2.58,0,-f*.35);
      part(crimson,f*15,17,-29,3,14,28,7,-2.61,0,-f*.35);
      const rest=dummy.matrix.clone();
      dock(f*13,1,-2);
      dummy.matrix.multiply(ring.makeRotationZ(f*lift));
      part(black,f*21,0,-11,24,6,60,7,0,f*2.08);
      part(crimson,f*20,1,-11,20,5,58,7,0,f*2.08);
      part(coat,f*21,2,-13,14,5,59,7,0,f*2.08);
      part(coat,f*17,-3,-15,12,5,42,7,0,f*2.46);
      part(black,f*37,0,-20,5,8,31,6,0,-.18*f);
      part(claret,f*37,3,-20,5,5,33,6,0,-.18*f);
      part(heat,f*36,0,-6,3,3,9,5,0,-.18*f);
      for(let i=0;i<2;i++)part(peel?lamp:bevel,f*(34+i*4),2,-18-i*2,2,3,11-i*3,4,0,-f*.18);
      dummy.matrix.copy(rest);
      engine(f*10,1,-32,8,t,0,false);
    }
    const core=at(0,11,6),center=at(0,1,1);
    const port=pod(-5,17,turn,coat,heat,state,gallery?null:position(s.x,s.y+offset));
    return [e,center,port,e.id,core];
  }
  function horai(e,t,turn,state){
    const {charge,kick,lit}=state;
    const beat=e.incoming?3:Math.floor((4.5-e.timer+.015)/.32);
    const open=!e.incoming&&e.timer>3.2&&e.timer<=4.5;
    const glow=open?lamp:heat;
    const core=at(0,5,0),center=at(0,1,1);
    const ext=charge*2+kick*4+(open?3:0),coat=lit?bevel:claret;
    part(black,0,-7,0,64,15,64,3);
    part(iron,0,-1,0,51,6,51,3);
    part(black,0,1,0,46,4,46,3);
    part(glow,0,3,0,42,2,42,3);
    part(crimson,0,4,0,28,3,28,3);
    part(black,0,6,0,20,6,20,3);
    part(glow,0,9,0,13,2,13,3);
    part(iron,0,8,0,54,54,51,8,PI/2);
    part(heat,0,9,0,47,47,29,8,PI/2);
    for(let i=0;i<16;i++){
      const a=PI*i/8+t*.23;
      part(shade,24*cos(a),7+ext*.7,24*sin(a),10,12,3,4,0,-a);
      part(coat,(26+ext)*cos(a),12,(26+ext)*sin(a),11,6,9,4,0,-a);
      part(glow,18*cos(a),5,18*sin(a),5,6,2,4,0,-a);
    }
    for(const f of [-1,1]){
      part(black,f*35,0,-5,34,19,88,6);
      part(shade,f*38,6,-9,36,17,79,6);
      part(coat,f*43,11,-11,35,9,72,6);
      for(let j=0;j<6;j++){
        const a=j*.228-.16,x=f*(46+21*sin(a)),z=17-j*11;
        part(shade,x,-1,z,24-j*2,13-j,21,4,0,-a*f*.58);
        part(coat,x,5+j*.65,z,25-j*2,6,19,4,0,-a*f*.58);
        part(black,x+f*(11-j),2,z,3,4,12,4,0,-a*f*.58);
        part(heat,x+f*(12-j),2,z,2,2,7,4,0,-a*f*.58);
      }
      for(let j=0;j<4;j++){
        const x=f*(41+j*6),z=12-j*12;
        part(shade,x,13,z,12,6,10,4,0,-.48*f);
        part(iron,x,16,z,10,1.5,8,4,0,-.48*f);
        for(let k=-1;k<=1;k++)part(black,x,17,z+k*2,8,1.2,1,4,0,-.48*f);
      }
      part(black,f*57,-1,-38,20,10,60,5,0,-f*.27);
      part(claret,f*57,4,-38,19,6,62,5,0,-f*.27);
      part(black,54*f,2,-42,17,12,58,7,0,-f*2.68);
      part(coat,54*f,8,-42,17,8,59,7,0,-f*2.68);
      part(crimson,58*f,11,-42,9,5,59,7,0,-f*2.68);
      part(shade,25*f,0,32,31,16,69,5,0,-.48*f);
      part(coat,f*26,6,31,27,9,70,5,0,-.48*f);
      part(crimson,28*f,7,35,11,8,47,7,0,-.48*f);
      part(shade,29*f,0,47,23,9,60,5,0,.36*f);
      part(coat,29*f,5,47,20,7,60,5,0,.36*f);
      part(black,34*f,9,44,4,2,42,7,0,.36*f);
      part(iron,34*f,10,41,3,2,31,7,0,.36*f);
      part(shade,56*f,16,-34,9,18,58,7,-2.52,0,-.48*f);
      part(coat,58*f,18,-34,8,15,58,7,-2.52,0,-.48*f);
      part(heat,62*f,24,-42,4,4,20,7,-2.52,0,-.48*f);
      for(let j=0;j<3;j++)part(glow,23*f,4,39+j*4,5,3,2,4);

      for(let j=0;j<2;j++)engine(f*(31+j*12),-3,-44,10,t,0,false);
    }
    part(black,0,2,-37,46,22,26,4);
    part(coat,0,10,-38,39,15,19,4);
    part(shade,0,18,-38,28,8,14,4);
    part(heat,0,18,-31,19,2,2);
    for(let i=-1;i<=1;i++)part(black,7*i,24,-39,2,15-i*5,2);
    let port;
    for(let i=0;i<3;i++){
      const active=i===(beat>=0&&beat<3?beat:0);
      const impulse=active?Math.max(kick,beat>=0&&beat<3?sat(1-(4.5-e.timer-.32*beat)/.32):0):0;
      const rest=dummy.matrix.clone();
      dock([0,-39,39][i],i?12:17,i?-2:-37);dummy.matrix.scale(new T.Vector3(.58,.58,.58));
      const dx=s.x-e.x,dy=(s.y-e.y)/.55;
      const side=e.lane<0||(!e.lane&&e.id%2===0)?-1:1;
      const sweep=(i-1)*side*134/Math.max(1,Math.hypot(dx,dy));
      const aim=gallery?null:position(s.x-dy*sweep,s.y+offset+dx*.55*sweep);
      const point=deckGun(0,5,0,{turn,aim,kick:impulse,flash:sat((impulse-.55)*2.2)},true);
      if(active)port=point;
      dummy.matrix.copy(rest);
    }
    return [e,center,port,e.id,core];
  }
  function ibis(e,t,turn,state){
    const {charge,kick,lit}=state,coat=lit?bevel:frameSteel;
    part(black,0,0,0,46,22,83,5);
    part(shade,0,4,5,44,21,81,5);
    part(coat,0,6,6,35,21,72,5);
    part(black,0,11,5,24,11,38,5);
    part(claret,0,14,-8,27,8,13,4);
    for(let i=-2;i<=2;i++)part(i===0?lamp:heat,i*3,10,23-1.6*Math.abs(i),1,6,18,7,.31);
    for(const f of [-1,1]){
      part(black,f*37,0,-2,40,12,72,7,0,1.93*f);
      part(coat,f*38,2,-2,40,14,73,7,0,1.93*f);
      part(claret,f*39,4,-3,38,14,20,4,0,.29*f);
      part(shade,f*18,2,1,24,22,49,6);
      part(iron,f*17,11,4,16,6,37,5);
      part(claret,f*18,15,-21,4,19,36,7,-2.6,0,-f*.33);
      part(black,f*31,-7,3,23,11,27,4);
      part(shade,f*38,8,-3,12,11,39,6,0,-.18*f);
      part(iron,f*38,12,-4,9,7,31,5,0,-.18*f);
      part(heat,f*37,8,13,6,2,6,6);
      part(black,f*59,2,-10,9,8,42,7,0,-.19*f);
      part(claret,f*60,4,-10,8,7,39,7,0,-.19*f);
      if(gallery)for(let j=0;j<5;j++)part(black,f*39,15,3-j*4,5,2,2,0,.26,-f*.18);
      for(let j=-1;j<=1;j++){
        const z=charge*9-kick*12-(j===0?3:0);
        part(steel,f*31+j*7,-10,6+z,6,26,6,3,PI/2);
        part(heat,f*31+j*7,-10,16+z,6,5,6,3,PI/2);
        part(bevel,f*31+j*7,-10,22+z,5,11,5,2,PI/2);
      }
      engine(f*18,1,-39,12,t,0,false);
    }
    const center=at(0,0,0),core=at(0,10,18);
    return [e,center,pod(-9,1,turn,shade,lamp,state),e.id,core];
  }
  const black=0x101421,frameSteel=0x343849,iron=0x666b74,bevel=0xbab8ac,livery=0x79222f,signal=0xd2432a;
  const lamp=new T.Color(5.8,2.9,.48),heat=new T.Color(4.8,.22,.036);
  function launchPod(x,y,z,state){
    const {charge,kick}=state;
    const lid=charge*4-2*kick;
    part(black,x,y,z,14,15,25);
    part(frameSteel,x,y+1,z-1,16,13,22,4);
    part(iron,x,y+7+lid,z-2,15,4,23,4,-.11*lid);
    part(livery,x,y+9+lid,z+4,15,1.6,5);
    part(black,x,y,z+12,13,11,3);
    const plate=x+Math.sign(x)*8;
    part(iron,plate,y,z-3,1.7,9,19);
    for(let j=-1;j<=1;j++)part(black,plate+Math.sign(x),y+3*j,z-4,1.5,1.6,12);
    for(let j=-1;j<=1;j++){
      part(black,x,y+4*j,z-13,10,2.2,3);
      for(let i of [-1,1])part(charge>.48?lamp:j?signal:heat,x+3*i,y+3.3*j,z+13.6,3.6,2.5,2,3,PI*.5);
    }
  }
  function booster(x,y,z,length,slant){
    part(black,x,y+5,z+6,15,23,15,0,.26);
    part(iron,x,y+7,z+3,14,18,15,0,.26);
    part(livery,x,y+11,z-3,12,4,5);
    part(black,x,y,z,14,9,14,3,slant);
    for(const [size,k,tint] of [[11,.11,heat],[9,.36,heat],[7,.23,lamp]]){
      part(tint,x,y-length*k*cos(slant),z-length*k*sin(slant),size,length*k*1.92,size,2,slant-PI);
    }
  }
  const vacuumJets=[null,[10,1,-33,8],[18,1,-39,12],[23,0,-35,14]];
  function orbitalCraft(e,turn,state){
    const dart=e.kind===1;
    const coat=state.lit?0xffe6ad:dart?claret:0x54243c;
    const trim=state.lit?0xffffcf:0xff6c38;
    const pane=state.lit?lamp:0xffb338;
    const [rx,ry,rz,r]=vacuumJets[e.kind];
    const width=dart?14:32,depth=dart?56:59;
    part(black,0,0,-3,width,15,depth,4);
    part(coat,0,5,-4,width+3,11,depth,4);
    part(frameSteel,0,-4,-7,width+6,9,depth-11,4);
    part(black,0,1,19,width*1.28,16,dart?69:50,5);
    part(coat,0,5,20,width*1.16,13,dart?65:45,5);
    part(black,0,10,10,width*.91,11,39,5);
    part(pane,0,13,12,width*.61,7,27,5);
    part(lamp,0,15,13,4,3,7,1);
    for(const sign of [-1,1]){
      const x=sign*rx;
      if(dart){
        const sweep=-23-8*state.charge;
        brace(black,sign*36,0,sweep,sign*4,0,18,16,5,4);
        brace(coat,sign*34,2,sweep,sign*4,2,18,12,4,4);
        part(iron,sign*19,3,-4,21,6,44,7,0,sign*2.4);
        part(coat,sign*19,4,-5,20,6,41,7,0,sign*2.4);
        part(frameSteel,sign*13,2,10,9,7,38,5,0,-sign*.13);
        part(heat,sign*13,4,12,4,3,25,5,0,-sign*.13);
        brace(trim,sign*36,3,sweep,sign*26,3,sweep+11,5,2);
        part(black,sign*35,1,sweep,3,6,17,4);
        part(heat,sign*35,2,sweep+7,3,4,3);
        brace(coat,x,2,-17,sign*18,17,-30,4,11,4);
      }else{
        // Osprey carries a pair of armored missile boxes on a broad lifting body.
        part(black,sign*29,0,-7,42,10,38,4,0,sign*.22);
        part(coat,sign*30,5,-7,41,9,34,4,0,sign*.22);
        part(trim,sign*36,10,-9,4,3,31,4,0,sign*.22);
        part(iron,sign*46,3,-5,10,8,36,4);
        part(scarlet,sign*47,7,1,10,15,29,4);
        part(black,sign*47,7,15,11,13,4,4);
        for(const a of [-1,1])for(const b of [-1,1])part(state.charge>.35?lamp:heat,sign*47+2.4*a,7+3*b,18,3,3,3,3,PI*.5);
        part(trim,sign*47,15,3,9,2,5);
        part(black,sign*47,7,11,14,17,9,6);
        part(frameSteel,sign*47,6,-11,12,18,27,6);
        part(coat,sign*48,11,-11,11,16,32,5);
        part(black,sign*50,-5,-11,6,17,36,7,2.33,0,.31*sign);
        part(shade,sign*31,-3,8,12,12,47,5);
        if(gallery)for(let j=0;j<4;j++)part(black,sign*48,17,-4-j*4,9,4,2,0,.31);
        part(frameSteel,x,3,4,15,18,42,4);
        part(scarlet,x,10,4,16,10,36,4);
        brace(coat,x,4,-16,x+sign*8,23,-28,6,18,4);
        part(lamp,x,11,20,8,3,4);
      }
      if(gallery){
        part(black,x,12,-8,8,3,14,4);
        for(let j=0;j<3;j++)part(iron,x,14,-4-j*4,7,1.5,2,0,.27);
      }
      part(black,x,ry,rz+12,r*1.46,r*1.48,25,4);
      part(coat,x,ry+r*.47,rz+12,r*1.5,r*.78,22,4);
      part(trim,x,ry+r*.83,rz+9,r*1.23,2,4);
      part(iron,x,ry,rz+2,r*1.3,8,r*1.3,3,PI*.5);
      part(black,x,ry,rz,r*1.17,6,r*1.17,3,PI*.5);
      part(heat,x,ry,rz-3,r,5,r,3,PI*.5);
      part(lamp,x,ry,rz-5,r*.62,7,r*.62,3,PI*.5);
    }
    const core=at(0,13,10),center=at(0,1,1);
    const port=pod(dart?11:14,-7,turn,0x641d31,0xffaa39,state);
    return [e,center,port,e.id,core];
  }
  function marauder(e,t,turn,thrust,state){
    const {charge,kick,hit,breath}=state;
    const paint=state.lit?0xffbf79:0x494657,red=state.lit?0xffc38b:livery;
    const flare=10+thrust*27,head=breath+2.8*charge-2*kick;
    plate(black,0,-10,0,32,13,20);
    plate(frameSteel,0,-8,0,34,8,22,4);
    plate(iron,0,-12,9,17,8,8,4,-.36);
    for(const f of [-1,1]){
      const x=10*f,stride=f*sin(e.phase*4.1)*6-9*thrust+charge*8-kick*12;
      const y=-28+Math.max(0,stride)*.4;
      plate(black,x,-13,1,15,13,14,3,0,0,PI/2);
      brace(paint,x,-13,1,x,y,5+stride,14,15,4);
      plate(iron,17*f,-17,1,8,17,15,4,-.31,0,.15*f);
      plate(red,21*f,-16,2,2,6,12,0,-.31);
      plate(black,x,y,stride+4,14,14,14,3,0,0,PI/2);
      plate(red,x,y+2,stride+11,15,13,8,4,-.27);
      plate(bevel,x,y+6,stride+14,9,2,2);
      const ankle=-11+stride*.63,sole=-42+5*thrust+3*f*charge;
      brace(frameSteel,x,y,stride+4,x,sole,ankle,14,15);
      brace(paint,x,y+1,stride+7,x,sole,ankle+5,12,14,4);
      brace(iron,x+7*f,y,stride+3,x+7*f,sole,ankle,4,4,3);
      plate(black,x,sole-3,ankle,16,11,23,4,.33);
      plate(iron,x,sole-3,ankle+8,15,9,13,4,.33);
      plate(heat,x,sole-6,ankle-7,10,2.3,9,0,.33);
      booster(14*f,-6,-22,flare,.98);
    }
    dummy.matrix.multiply(ring.makeRotationY(turn));
    plate(black,0,1,0,31,28,24,3);
    plate(frameSteel,0,6,0,39,21,24,4);
    plate(paint,0,10,6,39,17,24,4,-.26);
    plate(red,0,8,16,23,13,9,4,-.26);
    plate(black,0,9,20,16,6,3,0,-.26);
    plate(charge>.5?lamp:heat,0,9,22,12,3,2,0,-.26);
    plate(black,0,19,1,18,8,18,3);
    plate(black,0,27+head,4,17,14,17,4);
    plate(paint,0,33+head,4,20,9,21,4);
    plate(bevel,0,32+head,14,15,2,3);
    plate(heat,0,28+head,13,14,3,3);
    plate(lamp,-3,28+head,14,5,3,3);
    plate(frameSteel,0,23+head,13,10,6,5,4,-.19);
    plate(red,0,37+head,6,4,2,15);
    for(const f of [-1,1]){
      plate(iron,f*8,26+head,4,6,13,16,4);
      plate(bevel,f*11,36+head,-2,2,18,3,0,-.28,0,-f*.21);
      plate(black,13*f,12,16,8,10,5,0,-.26);
      for(let k=0;k<3;k++)plate(iron,13*f,10+k*3,19,7,1,2);
      const arm=1.11*charge+.15*breath-.35*kick+.24*f*hit;
      const x=f*(23+4*charge+hit*3),y=13+breath;
      plate(black,x,y,0,24,20,24,4);
      plate(red,x,y+5,1,27,17,25,4);
      plate(paint,x,y+12,-2,22,8,20,4,0,0,-.15*f);
      plate(bevel,x,y+14,7,15,2,4);
      plate(iron,x+10*f,y+1,1,8,20,24,4,0,0,.31*f);
      plate(black,x+14*f,y+1,1,4,11,14,0,0,0,.31*f);
      plate(signal,x+16*f,y+3,1,2,3,11,0,0,0,.31*f);
      for(let j=-1;j<=1;j++)plate(black,x+4*j,y+6,13,2,6,2);
      const Y=y-16*cos(arm),Z=16*sin(arm);
      brace(frameSteel,x,y,0,x,Y,Z,12,15);
      plate(black,x,Y,Z,14,13,12,3,0,0,PI/2);
      if(f>0){
        plate(paint,x,Y-3,Z+7,19,18,24,4,-.18);
        plate(red,x,Y-5,Z+15,16,17,4,0,-.18);
        plate(black,x,Y-5,Z+20,13,11,10);
        for(let i=-1;i<=1;i++)plate(iron,x+4*i,Y-6,Z+25,3,8,4);
      }
    }
    launchPod(22,29,-5,state);
    const core=at(0,7,13),slide=-8*kick+5*charge;
    dummy.matrix.multiply(ring.makeTranslation(-24,-2+charge*5+breath,8+slide));
    plate(frameSteel,0,1,-4,19,18,25);
    plate(paint,0,6,-5,21,11,23,4);
    plate(red,0,9,-8,21,6,8);
    for(let i=0;i<4;i++)plate(black,-11,3,-10+i*5,2,9,3);
    plate(black,0,0,8,19,10,19,3,PI/2);
    for(const f of [-1,1]){
      plate(black,9*f,4,14,3,11,18,4);
      plate(red,10*f,7,14,2,5,16,6);
      plate(lamp,10*f,6,21,2,3,3);
    }
    plate(iron,0,0,13,16,3,16,3,PI/2);
    const axle=state.spin;
    plate(black,0,0,26,6,28,6,3,PI/2);
    for(let i=0;i<5;i++){
      const a=axle+i*PI*.4,x=5*cos(a),y=5*sin(a);
      plate(iron,x,y,26,3.2,28,3.2,3,PI/2);
      plate(kick>.25?lamp:heat,x,y,41,2.3,3,2.3,3,PI/2);
    }
    plate(frameSteel,0,0,26,16,5,16,3,PI/2);
    plate(black,0,0,37,17,5,17,3,PI/2);
    if(kick>.03)plate(lamp,0,0,44+kick*8,13*kick,15*kick,34*kick,1);
    return [core,at(0,0,43)];
  }
  function walker(e,t,turn,thrust,state){
    const {charge,kick,breath}=state;
    const armor=state.lit?0xffbf79:0x494753,top=0x807885,ochre=claret;
    const span=7;
    plate(black,0,0,-3,38,17,64);
    plate(frameSteel,0,-6,-3,42,12,59);
    plate(armor,0,8,-5,46,15,57,4);
    plate(top,0,15,-9,32,4,34,4);
    plate(black,0,8,-26,31,20,15);
    plate(livery,0,11,-32,29,9,6);
    for(let j=-2;j<=2;j++)plate(iron,j*5,8,-36,3,14,5);
    for(const f of [-1,1]){
      plate(black,16*f,-6,-26,13,14,17,4);
      plate(black,22*f,4,-3,7,14,46);
      brace(black,7*f,13,-12,23*f,31,-13,13,12,4);
      plate(iron,21*f,24,-11,22,6,28,4);
      plate(ochre,21*f,8,2,7,10,9);
      for(const j of [-1,1]){
        const stride=state.step+(j+f)*.5*PI;
        const lift=Math.max(0,sin(stride))*9*(1-charge);
        const z=18*j,a=(20+3*j)*f;
        const x=f*(41+span-4*Math.abs(j)),y=14+lift*.69+charge*4,k=j*(36+span*.41);
        const u=f*(51+span-4*Math.abs(j)),v=-16+lift;
        const w=j*(45+span*.6)+8*cos(stride)*(1-charge);
        const toe=f*(52+span*1.33),sole=-32+lift;
        plate(black,a,2,z,14,13,16,3,0,0,PI/2);
        brace(frameSteel,a,2,z,x,y,k,12,13);
        brace(armor,a,6,z,x,y+3,k,11,12,4);
        brace(bevel,a,0,z-6,x,y-4,k-6,3,3,3);
        plate(black,x,y,k,14,14,14,3,0,0,PI/2);
        plate(iron,x+5*f,y,k,10,7,10,3,0,0,PI/2);
        plate(livery,x+9*f,y,k,6,3,6,3,0,0,PI/2);
        brace(black,x,y,k,u,v,w,11,13);
        brace(armor,x+3*f,y-3,k,u+3*f,v+6,w,12,15,4);
        brace(top,x+7*f,y-3,k,u+7*f,v+11,w,3,11);
        brace(iron,x-6*f,y-2,k,u-6*f,v,w,3,3,3);
        plate(black,u,v,w,11,11,11,3,0,0,PI/2);
        brace(frameSteel,u,v,w,toe,sole,w+6,8,9);
        brace(bevel,u+3*f,v,w-3,toe+3*f,sole,w+3,2,2,3);
        plate(black,toe,sole,w+7,15,7,22,0,.13);
        brace(armor,x+3*f,y-1,k,u+5*f,v+4,w,16,19,4);
        plate(livery,(x+u)*.5+f*6,(y+v)*.5,(k+w)*.5,17,4,19,4,.03,0,.24*f);
        brace(iron,x-f*6,y-1,k+7,u-f*6,v,w+7,4,4,3);
        plate(frameSteel,toe,sole+5,w+4,13,11,15,4);
        for(let p=0;p<3;p++)plate(top,toe+(p-1)*5,sole,w+17,4,4,8,6);
        plate(armor,toe,sole+1,w+12,14,8,13,4,.22);
        plate(black,toe,sole-2,w+2,11,2,14,4);
      }
    }
    const lead=Math.min(1.23,Math.hypot(s.x-e.x,(s.y-e.y)/.55)/524);
    const target=position(s.x+(s.vx||0)*lead,s.y+offset+(s.vy||0)*lead);
    if(!gallery){
      const dir=target.clone().applyMatrix4(dummy.matrix.clone().invert());
      turn=Math.atan2(dir.x,dir.z);
    }
    dummy.matrix.multiply(ring.makeRotationY(turn));
    plate(black,0,14,0,33,10,33,3);
    plate(ochre,0,19,0,27,3,27,3);
    plate(armor,0,23,0,36,11,30,4);
    plate(top,0,29,-3,28,3,17);
    for(const f of [-1,1]){
      const mount=dummy.matrix.clone();
      dock(23*f,33,-11);dummy.matrix.scale(new T.Vector3(1.45,1.36,1.29));
      launchPod(0,0,0,state);dummy.matrix.copy(mount);
      plate(black,f*8,31,-5,2,15,2);
      plate(lamp,f*8,38,-5,2,2,2);
    }
    plate(black,0,32,-3,4,13,4);
    plate(frameSteel,0,39,-3,24,6,6,0,0,t*1.82);
    plate(armor,0,42,-3,24,2,6,0,0,t*1.82);
    const recoil=charge*5-kick*13;
    dummy.matrix.multiply(ring.makeTranslation(0,16+2*breath,20+recoil));
    pointAt(gallery?null:target,0,-.11);
    plate(black,0,0,0,25,14,25);
    plate(armor,0,5,5,29,13,32,4,.16);
    plate(top,0,12,1,20,3,21,4,.16);
    plate(black,0,3,19,22,6,4);
    plate(heat,0,3,21,17,3,3);
    plate(black,0,3,23,13,6,13,3,PI/2);plate(heat,0,3,26,9,3,9,3,PI/2);plate(lamp,0,3,28,charge>.1?9:5,2,charge>.1?9:5,3,PI/2);
    for(const f of [-1,1]){
      plate(frameSteel,f*8,-4,21,7,8,38);
      plate(top,f*8,-4,27,8,15,8,3,PI/2);
      plate(black,f*8,-4,35,7,5,7,3,PI/2);
      plate(iron,f*8,-4,35,5,34,5,3,PI/2);
      plate(black,f*8,-4,50,8,11,8,3,PI/2);
      plate(livery,f*8,-4,46,9,3,9,3,PI/2);
      plate(charge>.6?lamp:heat,f*8,-4,56,6,2,6,3,PI/2);
      if(kick>.12)plate(lamp,f*8,-4,56+8*kick,10*kick,10*kick,26*kick,1);
    }
    return [at(0,3,28),at(e.id%4===0?-8:8,-4,57)];
  }
  function beast(e,t,state){
    const {charge,kick,hit,breath,lit,focus,release}=state;
    const carapace=lit?0xffad75:0x751c27;
    const bone=0xc6a688,dark=0x241728;
    const large=e.kind===4;
    if(large){
      const voidColor=0x1b102a,shadow=0x3d1230,burgundy=0x741327,ivory=0xffe4b7;
      const ruby=lit?0xffc399:0xd51f2e,coral=lit?0xfff3a9:0xff4c35;
      const pulse=.5+.5*sin(t*5),hot=new T.Color(3.9,2.1,.42),orange=0xff8614;
      const gape=focus*9+release*5+1.3*breath;
      const lunge=release*12-focus*5-hit*4;
      function spine(c,a,b,r){
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);
        part(c,a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,r,l,r,2,Math.atan2(dz,dy),0,-Math.asin(dx/l));
      }
      function shard(c,a,b,h,w){
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);
        part(c,a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,l*.83,h,w,1,0,Math.atan2(-dz,dx),Math.asin(dy/l));
      }
      part(voidColor,0,0,-5,46,42,99,1);
      part(burgundy,0,5,-8,43,42,92,1);
      for(let i=0;i<8;i++){
        const d=i*(8.6+.86*focus),x=sin(t*2.1-.64*i)*i*(.93+hit*.57),y=sin(t*2-.49*i)*i*1.15+focus*i;
        const w=30-i*3;
        part(voidColor,x,y,-21-d,w+3,w,23,1);
        part(i%2?burgundy:carapace,x,y+3,-20-d,w,w-1,21,1);
        part(ruby,x,y+w*.49,-22-d,w*.86,4,14,1);
        spine(i%2?ivory:shadow,[x,y+w*.43,-20-d],[x,y+w*.75+4,-34-d],w*.23);
        for(const k of [-1,1])spine(i%2?shadow:ruby,[x+k*w*.36,y,-20-d],[x+k*w*.8,y+2,-34-d],w*.24);
      }
      part(voidColor,0,2,29+lunge*.7,30,25,38,1);
      part(0x81201d,0,-1,36+lunge,24,19+gape,30,1);
      const diameter=11+focus*13+release*18;
      part(orange,0,0,43+lunge,17+focus*14,14+pulse*2+gape*2,16+gape,1);
      part(hot,0,2,46+lunge,diameter,diameter,diameter,1);
      part(hot,0,2,46+lunge,diameter*.91,diameter*.91,diameter*.91,1,.71,t*1.87,.74);
      part(ivory,0,12+gape*.45,34+lunge,22,12,24,1);
      part(shadow,0,17+gape*.36,27+lunge,13,9,25,1);
      spine(bone,[0,16+gape*.46,32+lunge],[0,33,15],8);
      if(focus>.05){
        for(let i=0;i<15;i++){
          const a=i*2.39996+t*2.34,q=1-(i*.371+t*1.44)%1,r=9+q*32;
          const width=(1.8+focus*2.6)*(1-q*.82);
          part(i%2?hot:orange,r*cos(a),r*sin(a),53+lunge+16*q,width,width,width*2.15,1);
        }
      }
      for(const k of [-1,1]){
        const a=state.flap;
        const wing=(x,z,y=0)=>wingJoint(k,x,z,y,state);
        const tips=[[83,4],[77,-8],[73,-18],[67,-30],[54,-34],[61,-52],[52,-58],[44,-67],[27,-55]];
        for(let i=0;i<tips.length;i++){
          const [span,z]=tips[i],start=17-i*4.35,tip=wing(span,z,1.8);
          shard(voidColor,wing(-6,start),tip,11,26);
          shard(i%2?burgundy:carapace,wing(-2,start,2.3),wing(span-2,z,3.7),10,23);
          shard(i%2?ruby:coral,wing(5,start,5.3),wing(span-10,z,6),5,11);
          shard(shadow,wing(5,start+2,7),wing(span-2,z+3,5.4),3,3.3);
          shard(i%2?bone:ivory,wing(10,start+2,7.6),wing(span-7,z+3.8,6),1.6,1.5);
          spine(i===4||i===8?shadow:bone,wing(span-11,z+6,4.1),wing(span+1,z,2.6),3.9);
        }
        const joints=[wing(-3,20,4),wing(20,29,6),wing(50,23,6),wing(70,17,6),wing(88,2,6)];
        for(let i=0;i<4;i++){
          const p=joints[i],q=joints[i+1];
          shard(shadow,p,q,13-i,14-i);
          shard(ivory,[p[0],p[1]+3,p[2]+1],[q[0],q[1]+3,q[2]+1],9-i,9-i);
          part(burgundy,...p,11-i,12-i,12-i,1);
          spine(bone,p,[p[0]+k*(9+i),p[1]+6,p[2]+9],6);
        }
        for(const [x,z,size] of [[51,0,1],[34,-32,.65]]){
          const spot=(c,dy,w,d)=>part(c,...wing(x,z,8+dy),w*size,2,d*size,1,0,.47*k,k*a);
          spot(shadow,0,21,13);
          spot(orange,1.1,16,9);
          spot(voidColor,2.2,10,7);
          spot(hot,3.1,4,3.5);
        }
        for(let j=0;j<4;j++){
          const z=14-j*9;
          part(shadow,k*17,4,z,25,32,33,1,0,k*.42);
          part(j%2?ruby:carapace,k*18,8,z,23,28,30,1,0,k*.42);
          spine(ivory,[k*13,12,z+5],[k*(31+j),23,z-14],8);
          shard(ivory,[k*6,24,z],[k*24,16,z-9],5,6);
          const sway=sin(t*3+j*.9)*4+6*focus-10*release;
          shard(shadow,[k*13,-2,z],[k*(34+j*2),-17+sway,z+2],12,12);
          spine(bone,[k*(33+j*2),-16+sway,z+2],[k*(29+j*2),-24+sway,z+19],6);
        }
        part(burgundy,k*12,9,25+lunge*.57,17,18,29,1,0,k*.25);
        part(voidColor,k*10,13+gape*.46,34+lunge,13,9,20,1,0,-k*.47);
        part(orange,k*10,15+gape*.46,35+lunge,8,6,14,1,0,-k*.51);
        part(hot,k*9,16+gape*.46,36+lunge,4,4,9,1,0,-k*.54);
        shard(ivory,[k*6,15+gape*.45,40+lunge],[k*24,22,17],8,8);
        shard(bone,[k*12,9,29],[k*25,24,17],12,12);
        spine(ivory,[k*24,22,19],[k*30,37,-3],9);
        spine(bone,[k*11,5,36],[k*27,9,28],7);
        const bite=sin(t*4)*2+gape*.92;
        shard(bone,[k*12,-2,29],[k*(23+bite),-3-gape,46+lunge],12,10);
        spine(ivory,[k*(22+bite),-3-gape,45+lunge],[k*(9+bite),4-gape,60+lunge],7);
        for(let j=0;j<4;j++){
          spine(ivory,[k*(3+j*3),8+gape*.57,45-j*2+lunge],[k*(3+j*2.8),1-j%2*3+gape*.57,49-j*2+lunge],3.9);
          spine(bone,[k*(3+j*3),-7-gape*.68,43-j*2+lunge],[k*(3+j*3),-2-gape*.68,47-j*2+lunge],3.7);
        }
      }
      part(voidColor,0,19,1,29,14,37,1);
      part(orange,0,23,1,23,13,27,1);
      part(hot,0,27,1,13+pulse*3,11,17+pulse*3,1);
      for(let i=0;i<10;i++){
        const x=cos(i*PI*.2),z=sin(i*PI*.2);
        spine(i%2?bone:ruby,[16*x,16,18*z],[10*x,29,11*z],6);
      }
      const mouth=at(0,2,53+lunge);
      if(animate&&focus+release>.05)stamp(mouth,back.set(0,1,0),diameter*3.6,diameter*4.3,4,.87*(focus+release),0,t*11);
      return mouth;
    }
    part(dark,0,0,0,40,38,74,1);
    part(carapace,0,6,0,30,36,65,1);
    part(charge>.68?0xffdf69:0xff6021,0,15+breath,21,19+6*charge,13+2*breath,20,1);
    for(const k of [-1,1]){
      const claw=breath*1.46+charge*7-kick*4;
      part(bone,k*(9+claw),-1-claw*.3,34,7,24,8,2,1.32,0,-k*(.13+.39*charge));
      part(0x210f24,k*11,11,23,13,9,21,1,0,-k*.46);
      part(0xffd545,k*11,14,24,9,7,15,1,0,-k*.46);
      part(bone,k*11,15,12,6,32,6,2,-1.05,0,-k*.36);
      part(0x741627,k*16,7,3,20,21,38,1,0,k*.41);
      part(bone,k*19,13,-3,7,26,6,2,-1,0,-k*.5);
      for(let j=0;j<3;j++){
        const a=Math.sin(6*t+j*.7)*.33;
        const x=22+4*j+claw*.55;
        part(carapace,k*x,4-j*3+breath,-6*j,19,21,37,1,0,k*(.25+j*.35+.28*charge));
        part(bone,k*(x+6),1-j*3+breath,12-7*j+claw,5,26,5,2,1.67,k*a);
      }
      for(let j=0;j<3;j++){
        const z=8-13*j;
        part(dark,k*8,14+breath,z,15,16,22,6,.34,.27*k);
        part(carapace,k*8,18+breath,z,12,11,24,6,.32,.27*k);
        part(heat,k*13,18+breath,z+4,4,3,9,5,.24,.38*k);
        part(bone,k*12,22+breath,z-4,4,5,26,7,2.33,0,-k*.34);
      }
      if(e.kind===1){
        for(let j=0;j<2;j++){
          const a=state.flap+.045*j,sweep=state.sweep;
          const z=10-j*12;
          const base=dummy.matrix.clone();dock(k*14,11,z);
          dummy.matrix.multiply(ring.makeRotationZ(a*k));dummy.matrix.multiply(ring.makeRotationY((.34+sweep)*k));
          for(let i=0;i<4;i++){
            const span=40-4*i;
            part(i%2?dark:carapace,k*(12+i*4),-3,-6-i*7,12,6,span,7,0,k*2.6);
            part(i%2?heat:bone,k*(12+i*4),-1,-6-i*7,3,4,span,7,0,k*2.6);
          }
          dummy.matrix.copy(base);
          part(j%2?carapace:0x9b2034,k*(14+22*cos(a)),11+sin(a)*24,z-19*sweep,52,10,33,1,0,(.34+sweep)*k,k*a);
          part(bone,k*(14+42*cos(a)),16+sin(a)*42,z-41*sweep,22,4,12,1,0,(.39+sweep)*k,k*a);
        }
      }
      if(e.kind===3)for(let j=0;j<7;j++){
        const flex=t*4-j*.69+e.id,reach=1+.24*charge-.29*kick;
        const x=9+(3+j*1.61)*sin(flex)+claw*.31*j;
        const y=(6+j)*cos(flex)+5*hit-.59*j;
        const z=-26-j*7*reach;
        part(j%2?dark:carapace,k*x,y,z,11-j*.66,11-j*.53,17,6);
        part(heat,k*x,y+3,z-1,4,5,6,1);
        if(j%2===0)part(j===6?0xff973e:bone,k*x,y+3,z-3,4,5,12,1,-.31);
      }
    }
  }
  const headings=new Map();
  let previous=-1,sector=-1,platform=-1,frameNo=0,escort=null;
  function reset(){
    clearSalvo();
    previous=-1;escort=mechPos=null;columns=null;arcs.length=0;
    poses.clear();live.clear();wrecks.length=contacts.length=0;
    tracks.clear();while(puffs.length)pool.push(puffs.pop());
    mist.instanceCount=0;
    vaporGeo.setDrawRange(0,0);
    marks.length=foes.length=0;
    headings.clear();
    for(const v of inst)v.count=0;
  }
  function steer(key,angle,limit,dt){
    let track=headings.get(key);
    if(!track){
      track={yaw:angle,velocity:0};
      headings.set(key,track);
    }
    track.seen=frameNo;
    const d=angle-track.yaw, error=Math.atan2(sin(d),cos(d));
    const goal=Math.max(-limit,Math.min(limit,4*error));
    track.velocity+=(goal-track.velocity)*(1-Math.exp(-10*dt));
    track.yaw+=track.velocity*dt;
    return track;
  }
  function advanceMech(dx,dy,dt){
    if(!escort)escort={x:dx,y:dy,vx:0,vy:0};
    const m=escort,omega=s.frame?4.25:5.15;
    const count=Math.max(1,Math.ceil(dt*90)),h=dt/count;
    for(let i=0;i<count;i++){
      const ax=omega*((dx-m.x)*omega-2*m.vx),ay=omega*((dy-m.y)*omega-2*m.vy);
      const damping=h*Math.min(1,1630/Math.max(1,Math.hypot(ax,ay/.55)));
      m.vx+=damping*ax;m.vy+=damping*ay;
      const speed=Math.hypot(m.vx,m.vy/.55),cap=s.frame?370:480;
      if(speed>cap){m.vx*=cap/speed;m.vy*=cap/speed;}
      m.x+=h*m.vx;m.y+=h*m.vy;
    }
    return m;
  }
  function wingJoint(side,x,z,y,state){
    const tip=Math.max(0,x-37),root=x-tip;
    const a=state.flap,b=state.tip;
    return [side*(14+root*cos(a)+tip*cos(b)),10+root*sin(a)+tip*sin(b)+y,z-state.sweep*x];
  }
  const walkerType=e=>s.sector===1&&e.kind===2&&e.size===172;
  function cycle(e,t,state,speed,dt){
    const large=e.kind===4;
    const firing=state.timer!==undefined&&e.timer>state.timer+.83;
    if(firing)state.shot=t;
    if(large&&s.beam>state.beam+2.8&&state.beam<.48)state.exhale=t;
    if(e.hp<state.hp||e.flash>.038&&(state.flash??0)<=.038)state.struck=t;
    state.timer=e.timer;state.beam=s.beam;state.hp=e.hp;state.flash=e.flash;
    const strike=t-(state.struck??-99),blast=t-(state.shot??-99),beam=t-(state.exhale??-99);
    const q=animate?1:.28;
    const aimed=!e.incoming&&Math.hypot(e.x-s.x,(e.y-s.y)/.55)<(large?1650:1450);
    const windup=aimed&&e.timer>0?sat(1-e.timer/(large?.73:walkerType(e)?.94:.56)):0;
    state.charge=Math.max(windup*windup*(3-2*windup),(state.charge||0)*Math.exp(-13*dt));
    state.kick=q*sat((.43-blast)/.39)**2*sat((blast+.019)/.052);
    const wind=large&&s.beam>0&&!e.incoming?sat(1-s.beam/2.2):0;
    state.focus=Math.max(wind,(state.focus||0)*Math.exp(-11*dt));
    state.release=q*sat((.83-beam)/.64)**2*sat((beam+.014)/.16);
    state.hit=q*sat(1-strike/.52)**2*cos(strike*14);
    state.lit=animate&&strike<.074;
    state.breath=.68*sin(t*2.88+e.phase)+.32*sin(t*5.4+e.id);
    state.spin=(state.spin||0)+dt*(.42+q*(13*state.charge+22*state.kick));
    state.step=(state.step??e.phase)+dt*(walkerType(e)?Math.min(8,speed*19):1.6+speed*6.7);
    const flex=q*(.52*state.charge-.54*state.kick-.36*state.hit);
    if(large){
      const beat=t*2.65;
      state.flap=.24+.46*sin(beat)+.48*state.focus-.64*state.release+flex*.24;
      state.tip=.21+.62*sin(beat-.73)+.65*state.focus-.85*state.release+flex*.32;
      state.sweep=.09*sin(beat+.83)+.26*state.focus-.2*state.release;
    }else{
      state.flap=sin(t*9+e.id)*(.55-.19*speed)+flex;
      state.sweep=.04+.21*speed+.38*state.charge-.21*state.kick;
    }
  }
  function wakes(e,t,track,scale,hostile=null){
    const {kind,id}=e,ship=!!hostile,large=kind===4&&!ship;
    const velocity=Math.hypot(e.vx,e.vy/.55),turn=Math.abs(track.velocity);
    const boost=kind===2?Math.max(0,sin(e.age*2.3+e.lane)):0;
    const throttle=sat((velocity-15)/(ship||large?181:254)+boost*.26);
    const load=sat(turn*(ship||large?1.24:.42)+throttle*throttle*.59);
    const damage=sat((.89-e.hp/Math.max(1,e.armor))/.81);
    const hot=e.flash>.043;
    const heat=.5+.5*sin(t*7.8+id*3.8),side=id%2?1:-1;
    const jetPower=sat(.16+.86*throttle+(kind===2?.12*boost:0)+(track.kick||0)*.53);
    if(!animate||!scale)return .4;
    const key=50+8*id;
    const pulse=t>(track.pressure??-1)&&load>.24;
    if(pulse)track.pressure=t+.95-load*.44+.13*heat;
    const intensity=.24+.72*load;
    const air=s.sector===1?ice:plum;
    if(ship){
      for(let j=0;j<hostile.engines.length;j++){
        const engine=hostile.engines[j];
        engine.updateWorldMatrix(true,false);
        dummy.matrix.copy(engine.matrixWorld);
        const surge=jetPower*(.96+.04*sin(t*27+j))*(j===1?1.2:1);
        const length=scale*(103+131*surge),width=scale*(14+11*surge);
        jetFlame(0,0,3,0,width,length,t+j,.11);
        ribbon(key+j,0,0,-65,t,.31+.37*surge,width*.72,.92,flame,210+131*surge);
        if(pulse&&j!==1)plume(t,1,0,0,-105,width*1.41,.6*intensity,97,.12,t+j);
      }
      dummy.matrix.copy(hostile.root.matrixWorld);
      for(const sign of [-1,1]){
        const f=sign===1?3:4;
        ribbon(key+f,105*sign,7,-239,t,.15+.36*jetPower,7*scale,1.03,air,160);
        ribbon(key+2+f,117*sign,9,-169,t,.11+.32*intensity,5.8*scale,1.16,air,139);
        if(pulse)plume(t,1,108*sign,23,39,37*scale,.6*intensity,182,.83,id+sign);
      }
    }else if(large){
      for(const sign of [-1,1]){
        const [x,y,z]=wingJoint(sign,83,4,3,track);
        const power=.54+.39*cos(t*2.65);
        const k=key+(sign===1?2:0);
        ribbon(k,x,y,z,t,.48*power+.27*jetPower,8,.88,rose,127);
        ribbon(k+1,...wingJoint(sign,61,-52,3,track),t,.42*power+.18*jetPower,5,.78,plum,95);
        if(pulse)plume(t,1,.85*x,y,-14,48,.46*intensity,133,.29,t+sign);
      }
    }else for(const sign of [-1,1]){
      const k=key+(sign===1?2:0);
      if(frigate(e)||swallow(e)){
        const engines=frigate(e)?[[31,-3,-44],[43,-3,-44]]:[[10,1,-32]];
        engines.forEach(([u,y,z],i)=>{
          const x=sign*u,r=scale*(frigate(e)?10:8);
          jetFlame(x,y,z-4,0,r,r*(2+4*jetPower),t+sign,.11);
          ribbon(k+i,x,y,z-4,t,.56+.36*jetPower,r*.5,.76,flame,126);
          if(pulse)plume(t,1,x,y,z-6,r*1.4,.5*intensity,55,.23,t+sign);
        });
      }else if(walkerType(e)){
        if(t>(track.hover??-1)){
          track.hover=t+.17;
          for(const side of [-1,1])plume(t,2,side*55,-31,45*sign,13,.39,36,.13,t+side);
        }
      }else if(s.sector!==1){

        const [span,y,z,radius]=vacuumJets[kind],x=sign*span;
        const acceleration=.56+.64*jetPower+.18*load;
        const len=scale*radius*(3.3+3.7*acceleration)*(.92+.08*sin(17*t+id+sign));
        jetFlame(x,y,z-3,0,radius*scale,len,t+sign,.15);
        ribbon(k,x,y,z-5,t,.44+.38*jetPower,.48*radius*scale,.73,flame,153*acceleration);
        ribbon(k+1,x,y,z-6,t,.31+.47*intensity,.23*radius*scale,.42,rose,205*acceleration);
      }else if(kind===2){
        const x=sign*14,z=-22,dy=-.67;
        const len=scale*(17+42*jetPower+6*boost);
        jetFlame(x,-7,z,dy,scale*8.8,len,t+sign,.12);
        ribbon(k,x,-11,z-8,t,.33+.57*jetPower,4.2*scale,.68,flame,92,dy);
        if(pulse)plume(t,1,x,-12,z-11,13*scale,.67*intensity,62,.21,t+sign);
      }else{
        const dart=kind===1,x=dart?9:17,z=dart?-24:-23;
        const flicker=.85+.15*sin(t*16+id+sign);
        const length=scale*(14+jetPower*(dart?46:32))*flicker;
        jetFlame(sign*x,3,z,0,(dart?7.8:9.3)*scale,length,t+sign,dart?.36:.78);
        ribbon(k,sign*x,3,z-12,t,.26+.45*jetPower,scale*(dart?3.5:4.7),.59,dart?rose:plum,74);
        if(dart){
          const y=16+42*sin(track.flap),x=sign*(14+42*cos(track.flap));
          ribbon(k+1,x,y,-2-41*track.sweep,t,.19+.47*intensity,scale*3.7,.61,air,34);
        }
        if(pulse)plume(t,1,sign*x,4,z-11,scale*(dart?15:13),.48*intensity,56,dart?.6:.23,id+sign);
      }
    }
    if(damage>.06||hot){
      const x=side*(ship?57:large?13:11),y=ship?47:large?21:14,z=ship?-151:large?-7:-11;
      const r=scale*(ship?44:large?13:19);
      if(t>=(track.vent??-1)){
        track.vent=t+(ship||large?.141:.211)-.085*damage;
        const burst=hot?.85:.36+damage*.63;
        plume(t,2,x,y,z,r*(.63+.63*damage),burst,ship?65:29,sat(damage*1.34),id+t*3.92);
        if(ship||large)plume(t,2,-x,y+5,z-22,r*.79,.59*burst,51,damage*.6,id*3+t*4.32);
        if(damage>.55||hot){
          for(let j=0;j<2;j++)plume(t,3,x,y+2,z,r*.096,.94,37+r*(.7+j),0,t*12+j*4);
          jetFlame(x,y+3,z,.81,r*.36,r*(1.1+heat),t,0);
        }
      }
    }
    return jetPower;
  }
  // The previous frame's instance buffers contain the exact animated pose until draw resets their counts.
  const poses=new Map(),live=new Set(),wrecks=[],contacts=[];
  const turnQ=new T.Quaternion(),spinQ=new T.Quaternion(),drift=new T.Vector3();
  const ash=new T.Color(0x221c28);
  function drainImpacts(){return contacts.splice(0)}
  function remember(id,e,dt){
    let p=poses.get(id);
    if(!p){
      p={id,kind:e?.kind||0,siege:e&&walkerType(e),squad:Math.floor((-id-1)/3),
        pose:new T.Matrix4(),v:new T.Vector3(),start:[],end:[]};
      p.v.set(0,0,1).transformDirection(dummy.matrix).multiplyScalar(410);
      poses.set(id,p);
    }else if(!e&&dt>0){
      point.setFromMatrixPosition(p.pose);
      p.v.subVectors(dummy.position,point).multiplyScalar(1/dt).clampLength(0,590);
    }
    if(e){
      const dx=e.vx||0,dz=(e.vy||0)/.55;
      p.v.set((dx+dz)*origin,0,(dz-dx)*origin).clampLength(0,455);
    }
    p.pose.copy(dummy.matrix);
    for(let i=0;i<inst.length;i++)p.start[i]=inst[i].count;
    return p;
  }
  function seal(p){
    for(let i=0;i<inst.length;i++)p.end[i]=inst[i].count;
  }
  function section(p,{x,y,z}){
    const side=x<0?-1:1,r=Math.abs(x);
    if(!p.kind)return r>=8?side:z<-9?2:0;
    if(sector!==1&&p.kind<4)return r>33?side*2:r>14?side:z<-16?3:y>12?4:0;
    if(p.siege){
      if(r>26)return (z<-18?1:z>18?3:2)*side;
      return y>18?4*side:0;
    }
    if(p.kind===2)return y<-13?side:r>19?side*2:y>24?3:z>26?4:0;
    if(p.kind===4)return r>27?side*(r>51?2:1):z<-26?z<-55?3:4:z>19?5:y>20?6:0;
    if(z<-23)return side*3;
    return r>18?side:y>17?2:z>28?4:0;
  }
  function fracture(p,t,motion){
    const groups=new Map(),inv=p.pose.clone().invert(),center=new T.Vector3().setFromMatrixPosition(p.pose);
    const huge=p.kind===4,air=sector===1,delay=p.kind?0:(-1-p.id)%3*.12;
    const scale=p.pose.getMaxScaleOnAxis(),sign=p.id%2?1:-1,seed=p.id*5.837;
    const gravity=air?456:0,pace=motion?1:.39;
    const axis=new T.Vector3(.58,.21*sin(seed),sign).transformDirection(p.pose);
    const rate=pace*(huge?.61:p.kind===2?1.67:p.kind?2.49:3.07);
    const v=p.v.multiplyScalar(air?.88:.62);
    v.y=(air?13:-37)+23*sin(seed);
    for(let i=0;i<inst.length;i++){
      const batch=inst[i];
      for(let j=p.start[i];j<p.end[i];j++){
        const m=new T.Matrix4();
        batch.getMatrixAt(j,m);
        point.setFromMatrixPosition(m).applyMatrix4(inv);
        if(i===2&&(p.kind===2||!p.kind&&point.z<0))continue;
        if(huge&&i===1&&point.z>51&&m.getMaxScaleOnAxis()<scale*13)continue;
        const n=section(p,point);
        let g=groups.get(n);
        if(!g){
          g={n,parts:[],pivot:new T.Vector3()};
          groups.set(n,g);
        }
        const tint=new T.Color();
        batch.getColorAt(j,tint);
        if(Math.max(tint.r,tint.g,tint.b)>1)tint.set(0xff7335);
        g.parts.push({m,batch,tint});
        g.pivot.add(point.setFromMatrixPosition(m));
      }
    }
    if(!groups.size)return;
    const first=groups.has(0)?0:groups.keys().next().value;
    const wreck={t:t+delay,groups,center,v,axis,rate,gravity,scale,huge,air};
    for(const [n,g] of groups){
      const core=n===first,a=seed+n*2.398;
      g.core=core;g.a=a;
      g.pivot.divideScalar(g.parts.length);
      for(const {m} of g.parts){
        m.elements[12]-=g.pivot.x;m.elements[13]-=g.pivot.y;m.elements[14]-=g.pivot.z;
      }
      g.pivot.sub(center);
      const release=core?0:(huge?.74:.29)+(huge?.35:.16)*sin(a);
      g.release=release;
      turnQ.setFromAxisAngle(axis,rate*release);
      const arm=g.pivot.clone().applyQuaternion(turnQ);
      g.base=arm.clone().add(center).addScaledVector(v,release+delay);
      g.base.y-=gravity*release*release*.5;
      g.v=v.clone();g.v.y-=gravity*release;
      if(!core){
        const kick=arm.clone().normalize();
        kick.y+=.46+.36*cos(a);
        g.v.addScaledVector(kick,(huge?175:86)*(1+.31*cos(2*a)));
        g.v.addScaledVector(point.crossVectors(axis,arm),rate*.76);
      }
      g.spin=core?axis:new T.Vector3(cos(a),sin(a*2),sin(a)).normalize();
      g.speed=core?rate:(huge?1.46:4.89)*(1+.48*cos(a))*pace;
      g.radius=(core?p.kind?14:6:5)*scale;
      g.fall=air?(g.v.y+Math.sqrt(g.v.y*g.v.y+2*gravity*Math.max(0,g.base.y-g.radius)))/gravity:Infinity;
      g.smoke=g.sparks=0;
      g.life=air?g.fall+(core?4.35:2.15+.61*cos(a)):huge?2.48-.38*sin(a):core?3.19:2.43+.52*cos(a);
    }
    center.addScaledVector(v,delay);
    wrecks.push(wreck);
  }
  function ignite(t,w,g,age,land,fade,motion){
    const {scale,huge,air}=w,core=g.core,phase=g.a+age*17;
    const r=(core?23:9)*scale;
    const burn=fade*(motion?1:.54)*sat(1-land*.7);
    if(burn<.02)return;
    const p=tmp.position;
    const flare=sat(1-Math.abs(age-(huge&&core?.89:.064))/(huge?.24:.116));
    const heat=burn*(.88+.12*sin(phase));
    const size=r*(1+flare*1.38);
    back.copy(drift).multiplyScalar(-1);back.y+=air?108:27;
    back.normalize();
    point.copy(p).addScaledVector(back,size*.91).addScaledVector(axisY,g.radius);
    stamp(point,back,size*.85,size*(1.21+.25*sin(phase*1.7)),0,heat,0,phase);
    point.copy(p).addScaledVector(axisY,g.radius*(core?1.86:1.2));
    stamp(point,axisY,size*1.21,size*1.39,4,heat*(.66+flare),0,phase);
    dummy.matrix.makeTranslation(p.x,p.y,p.z);
    if(t>=g.smoke&&puffs.length<(core?406:286)){
      g.smoke=t+(motion?core?.066:.14:.23);
      plume(t,2,0,g.radius*.44,0,r*((air?1.21:.99)+.18*sin(phase)),(air?.67:.44)*burn,air?13:26,.98,phase,back);
    }
    if(motion&&t>=g.sparks&&puffs.length<(core?384:288)){
      g.sparks=t+(core?.121:.33);
      for(let j=0;j<(flare>.3?huge?13:5:core?2:1);j++){
        const a=phase+j*2.4;
        back.set(cos(a),sin(a*3)+(land?.67:.21),sin(a)).normalize();
        plume(t,3,0,4,0,1.24+scale,heat,scale*(62+39*cos(3*a)),0,a,back);
      }
    }
  }
  function drawLosses(t,motion){
    for(let i=wrecks.length-1;i>=0;i--){
      const w=wrecks[i],{axis,rate,gravity,groups}=w;
      const age=t-w.t;
      for(const [n,g] of groups){
        const a=age-g.release,land=Math.max(0,a-g.fall);
        const impact=g.base;
        if(g.core&&!g.crashed&&a>=g.fall){
          contacts.push(new T.Vector3(impact.x+g.v.x*g.fall,0,impact.z+g.v.z*g.fall));
          g.crashed=true;
        }
        if(a>=g.life){groups.delete(n);continue}
        const fade=sat((g.life-a)/(w.air?.82:1.12));
        const p=tmp.position;
        if(a<0){
          tmp.quaternion.setFromAxisAngle(axis,rate*Math.max(0,age));
          p.copy(g.pivot).applyQuaternion(tmp.quaternion).add(w.center).addScaledVector(w.v,age);
          if(age>0)p.y-=gravity*age*age*.5;
        }else{
          const h=Math.min(a,g.fall),slide=(1-Math.exp(-6*land))*.074;
          p.copy(impact).addScaledVector(g.v,h+slide);
          p.y-=gravity*h*h*.5;
          drift.copy(g.v);drift.y-=gravity*h;
          if(land){
            p.y=g.radius+Math.max(0,-drift.y*.15*land-gravity*.5*land*land);
            drift.set(0,0,0);
            if(!g.core&&land<.13&&motion)stamp(p,axisY,11*w.scale,15*w.scale,4,1-land/.13,0,t*18);
          }
          turnQ.setFromAxisAngle(axis,rate*g.release);
          spinQ.setFromAxisAngle(g.spin,g.speed*(h+slide*2));
          tmp.quaternion.multiplyQuaternions(spinQ,turnQ);
          if(g.core||a<.95||w.huge)ignite(t,w,g,a,land,fade,motion);
        }
        tmp.scale.setScalar(fade*(2-fade));tmp.updateMatrix();
        const soot=.86*sat((age-.24)/(w.huge?1.52:1.16));
        for(const part of g.parts){
          const {m,batch,tint}=part;
          if(batch.count>=batch.instanceMatrix.count)continue;
          batch.setMatrixAt(batch.count,matrix.multiplyMatrices(tmp.matrix,m));
          batch.setColorAt(batch.count++,color.copy(tint).lerp(ash,soot));
        }
      }
      if(!groups.size){wrecks[i]=wrecks[wrecks.length-1];wrecks.pop()}
    }
  }
  function draw(t,hostile,motion=true){
    if(t<previous||sector!==s.sector||platform!==s.ship)reset();
    fleetClock.value=motion?t:0;
    const dt=previous<0?0:Math.min(.12,t-previous);
    previous=t;sector=s.sector;platform=s.ship;frameNo++;
    live.clear();
    for(const e of enemies)if(e.kind)live.add(e.id);
    for(const [id,p] of poses){
      if(id>=0?live.has(id):!(s.lost&(1<<p.squad)))continue;
      fracture(p,t,motion);
      poses.delete(id);
    }
    inst.forEach(v=>v.count=0);strips=puffCount=0;
    animate=motion&&s.phase===1;
    const target=enemies.find(e=>e.kind&&!e.incoming&&e.id===s.pinned&&Math.hypot(e.x-s.x,e.y-s.y)<=1650)||
      enemies.find(e=>e.kind&&e.id===s.lock)||{x:s.x+400,y:s.y-125};
    const bearing=(x,y)=>Math.atan2((target.x-x)+(target.y-y)/.55,(target.y-y)/.55-(target.x-x));
    for(let i=0;i<8;i++){
      if(i>5&&!(s.modules&8)||i<6&&s.lost&(1<<i)){marks[i]=null;continue}
      if(i<3&&s.sector===1){
        if(i!==1){
          const gx=250*(i?1.5:5.5),gz=250*(i?-7.5:.8);
          const x=325+(gx-gz)*origin*city,y=350+(gx+gz)*.55*origin*city;
          marks[i]=batteryPost(x,y,i,t,bearing,dt,target);
          continue;
        }
        const x=440+i*268+cos(t*.125+i)*155;
        const y=350+(x-325)*.55-625*city*.55/origin;
        const heading=steer(i,bearing(x,y-offset),1.36,dt);
        xf(x,y,25.4*city,PI*.5,.74);marks[i]=tank(heading.yaw-PI*.5);
      }else flight(i,t,bearing,dt);
    }
    mechPos=null;
    if(s.mech>0){
      const u=sat((12-s.mech)/.74),v=u*u*(3-2*u),depart=sat(1-s.mech/1.16)**2;
      const grounded=s.frame===1&&s.sector===1;
      // Fly beside the firing line. Keep the escort visible when a target is close or has fallen.
      const tx=target.x-s.x,ty=(target.y-s.y)/.55,distance=Math.hypot(tx,ty);
      const ux=distance>1?tx/distance:1,uy=distance>1?ty/distance:0;
      const span=(s.frame>=3?440:368)+Math.min(5,s.ship||0)*31;
      const ahead=Math.min(548,distance*.42),side=Math.max(span*.55,Math.sqrt(Math.max(0,span*span-ahead*ahead)));
      const m=advanceMech(ux*ahead-uy*side,(uy*ahead+ux*side)*.55,dt);
      const x=s.x+(m.x+24*sin(t*.81))*v*(1-depart);
      const y=s.y+(m.y+14*cos(t*.63))*v*(1-depart);
      const heading=steer(8,bearing(x,y),s.frame?1.75:2.03,dt);
      const shot=serve(t),hover=6+64*sin(PI*v)+8*v*cos(t*1.32);
      const scale=(.03+.97*v*(1-depart))*(s.frame===1?.75:s.frame===3?.84:s.frame===4?.76:.69);
      const ground=grounded?v*(1-depart):0,h=alt+(99*scale-alt)*ground;
      xf(x,y+offset*h/alt,h+hover*(1-ground)+sin(PI*depart)*133,heading.yaw,scale,(.031*sin(t*1.1)-.081*heading.velocity)*(1-ground),-.079*shot.kick-.28*sin(PI*depart));
      if(animate&&(v<1||depart>0)){
        const q=1-v+depart;
        stamp(dummy.position,back,80*q,55*q,4,q*.89,0,t*7);
      }
      const goal=position(target.x,target.y+offset,alt);
      if(s.frame===3)halberd(t,goal);
      else if(s.frame===4)petrel(t,goal);
      else{shot.aim=shot.aim||goal;mech(t,s.frame,shot)}
      mechPos=sortiePorts[0];
    }else if(escort){
      escort=null;clearSalvo();
    }
    foes.length=0;
    for(const e of enemies){
      if(!e.kind)continue;
      if(e.kind===5||e.kind===4&&s.sector===1){
        if(hostile?.root.visible&&hostile.root.scale.x>.4&&(e.kind===5||s.contract===1)){
          const track=steer(9+e.id,hostile.root.rotation.y,.87,dt);
          wakes(e,t,track,hostile.root.scale.x,hostile);
        }
        continue;
      }
      const aim=Math.atan2((s.x-e.x)+(s.y-e.y)/.55,(s.y-e.y)/.55-(s.x-e.x));
      const dx=e.vx||0,dz=(e.vy||0)/.55;
      const yaw=Math.hypot(dx,dz)>18?Math.atan2(dx+dz,dz-dx):aim;
      const heading=steer(9+e.id,yaw,e.kind===4?.92:2.69,dt);
      const scale=e.kind===4?3.9:walkerType(e)?1.32:frigate(e)?1.5:e.kind===2?1.24:e.size/94;
      const speed=sat(Math.hypot(dx,dz)/243),phase=t*1.91+e.phase;
      cycle(e,t,heading,speed,dt);
      const {kick,hit,charge,focus,release,breath}=heading;
      const turn=Math.max(-1,Math.min(1,heading.velocity*.54));
      const siege=walkerType(e),vacuum=s.sector!==1&&e.kind<4;
      const lean=vacuum?(e.kind===1?.94:e.kind===2?.72:.54):(siege?.21:e.kind===2?.43:.34);
      const bank=.09*cos(phase)-(animate?lean*turn:0)+(e.id%2?.29:-.29)*hit;
      const sway=animate?sin(phase)*(8+5*speed)+breath*5-4*turn*turn+9*charge+16*focus-9*hit-7*kick:0;
      const pitch=animate?.083*cos(phase*.91)+(vacuum?-.071:e.kind===2?.19:.057)*speed-.13*charge-.24*focus+.22*release-.21*kick+.17*hit:0;
      const face=heading.yaw+(animate?.11*breath*(1-speed):0);
      if(siege)xf(e.x,e.y+35*scale*offset/alt,35*scale,face,scale,bank*.16,pitch*.1);
      else xf(e.x,e.y+offset,alt+sway,face,scale,bank,pitch);
      const recoil=(kick*6+hit*8-release*9)*Math.min(scale,2);
      dummy.position.x-=sin(aim)*recoil;dummy.position.z-=cos(aim)*recoil;dummy.updateMatrix();
      const thrust=wakes(e,t,heading,scale);
      const gun=steer(-1-e.id,aim,5,dt);
      const pose=remember(e.id,e,dt);
      if(swallow(e)||frigate(e)||vacuum&&e.kind===2){
        const model=swallow(e)?tsubame:frigate(e)?horai:ibis;
        foes.push(model(e,t,gun.yaw-face,heading));seal(pose);continue;
      }
      if(vacuum){
        foes.push(orbitalCraft(e,gun.yaw-face,heading));seal(pose);continue;
      }
      if(e.kind===2){
        const center=at(0,2,1);
        const [core,port]=(siege?walker:marauder)(e,t,gun.yaw-face,thrust,heading);
        seal(pose);
        foes.push([e,center,port,e.id,core]);continue;
      }
      const maw=beast(e,t,heading);
      const core=at(0,16,20);
      const port=pod(e.kind===4?33:20,e.kind===4?3:14,gun.yaw-face,0x731c31,0xff974b,heading);
      seal(pose);
      foes.push([e,core,port,e.id,at(0,1,1),maw]);
    }
    groundColumns(t);plumeLoop(t);drawLosses(t,motion);upload();
    for(const [key,heading] of headings)if(heading.seen!==frameNo)headings.delete(key);
    commit();
  }
  function commit(){
    for(let i=0;i<inkEdges.length;i++)inkEdges[i].instanceCount=inst[i].count;
    for(const v of inst){
      if(!v.count)continue;
      for(const attr of [v.instanceMatrix,v.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,v.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  const frames=['raptor','bastion','kestrel','halberd','petrel'];
  const types={kite:1,ibis:2,marauder:2,walker:2,osprey:3,devourer:4,tsubame:1,horai:3};
  let selection='',lastFire=-99,pressed=false,pose={};
  function preview(id,time,fire=false,space=false){
    const t=Number.isFinite(time)?time:0;
    const key=id+'-'+space;
    const changed=selection!==key;
    if(changed){
      reset();selection=key;pose={};pressed=false;lastFire=-99;
    }
    const dt=previous<0?.016:Math.max(0,Math.min(.1,t-previous));
    fleetClock.value=previous=t;
    if(fire&&(!pressed||t-lastFire>1.2)){
      lastFire=t;
      for(let i=0;i<3;i++)volley(i);
    }
    pressed=fire;
    const age=t-lastFire;
    const hit=serve(t);
    inst.forEach(v=>v.count=0);
    animate=false;
    const frame=frames.indexOf(id),type=id.split('-')[0];
    s.frame=frame;s.sector=(space||id.endsWith('-orbit')||type==='ibis'||type==='devourer')&&type!=='walker'&&type!=='marauder'?2:1;
    xf(0,0,0,0,1,.017*sin(t*1.6),-.048*hit.kick+.025*cos(t*1.9));
    const turn=.18*sin(t*.84);
    if(frame>=0){
      if(frame===3)halberd(t);
      else if(frame===4)petrel(t);
      else mech(t,frame,hit);
    }else if(type==='tank')tank(turn);
    else if(type==='battery')batteryPost(0,0,2,t,()=>turn,dt,{x:780,y:0});
    else if(type==='fighter')fighter();
    else{
      const e={kind:types[type]||1,id:4,x:100,y:0,age:t,lane:0,phase:t,flash:0,hp:1,timer:age<1.2?4.5-age:2};
      cycle(e,t,pose,.3,dt);
      pose.kick=hit.kick;pose.charge=sat(1-age/.75);pose.focus=pose.charge;
      if(type==='walker')walker(e,t,turn,.32,pose);
      else if(type==='horai')horai(e,t,turn,pose);
      else if(type==='tsubame')tsubame(e,t,turn,pose);
      else if(e.kind===2&&s.sector!==1)ibis(e,t,turn,pose);
      else if(s.sector!==1&&e.kind<4)orbitalCraft(e,turn,pose);
      else if(e.kind===2)marauder(e,t,turn,.33,pose);
      else{
        beast(e,t,pose);
        pod(e.kind===4?33:20,e.kind===4?3:14,turn,0x731c31,0xff974b,pose);
      }
    }
    if(changed){
      const box=new T.Box3();
      for(const m of inst)if(m.count){m.computeBoundingBox();box.union(m.boundingBox)}
      const size=box.getSize(new T.Vector3()),scale=2/Math.max(size.x,size.y,size.z);
      scene.scale.setScalar(scale);box.getCenter(scene.position).multiplyScalar(-scale);
    }
    commit();
  }
  return {draw,reset,drainImpacts,marks,foes,sortiePorts,volley,preview,get mech(){return mechPos}};
}
function makeSortiePreview(T,parent){
  const root=new T.Group();parent.add(root);
  const data={sector:1,beam:0,x:0,y:0};
  const rig=makeForces(T,root,data,[],318,.407,()=>0,null,true);
  function dispose(){
    const disposed=new Set();
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.geometry)o.geometry.dispose();
      if(o.material&&!disposed.has(o.material)){disposed.add(o.material);o.material.dispose()}
    });
    parent.remove(root);
  }
  return {show:rig.preview,dispose};
}
