function makeForces(T,scene,s,enemies,alt,city=.45,elevation=()=>0,defenseRoads=null) {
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
  const palette=[new T.BoxGeometry(),new T.OctahedronGeometry(.65),new T.ConeGeometry(.6,1,6),new T.CylinderGeometry(.5,.5,1,8),plating()];
  const fleetClock={value:0},armor=new T.MeshStandardMaterial({roughness:.57,flatShading:true});
  armor.customProgramCacheKey=()=>'bloodwake-fleet-cels-1';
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
      vec3 cel=mix(vec3(.18,.207,.32),vec3(.415,.50,.71),lift);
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
      vec3 enamel=ink+.22*totalSpecular+accent*reflectance;
      // Engine cores and signal lamps are authored above unity in linear color.
      outgoingLight=mix(enamel,paint,step(1.001,peak));
      #include <opaque_fragment>
    `);
  };
  const inst=palette.map(geo=>{
    const v=new T.InstancedMesh(geo,armor,6800);
    v.frustumCulled=false;v.castShadow=true;v.receiveShadow=true;
    v.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(v);return v;
  });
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
  const steel=0x2a384d,white=0xfff6dc,scarlet=0xf13221,jet=0x62fcff;
  const marks=[],foes=[];
  let mechPos=null;
  function fighter(accent=scarlet){
    const glow=new T.Color(.28,4.3,7.5);
    part(steel,0,1,-2,14,7,31);
    part(white,0,4,7,16,10,43,1);
    part(white,0,2,17,12,26,9,2,PI/2);
    part(steel,0,8,3,10,5,20,1);
    part(0x36c9fa,0,9,3,8,5,16,1);
    part(accent,0,6,-9,4,2,9);
    for(const f of [-1,1]){
      part(white,11*f,1,-4,25,3,15,0,0,f*.51);
      part(white,9*f,1,1,24,3.6,23,1,0,f*.54);
      part(accent,f*18,1,-8,5,3.65,15,0,0,f*.51);
      part(steel,f*22,1,-9,2,2.5,13);
      part(accent,f*6,3,0,5,3,20);
      part(steel,6*f,1,-13,7,7,15);
      part(white,6*f,5,-10,7,3,12);
      part(accent,7*f,9,-14,2,12,8,0,-.49,0,-.35*f);
      part(white,8*f,12,-15,2.3,2.5,8,0,-.49,0,-.35*f);
      part(white,11*f,1,-16,12,2,8,1,0,.29*f);
      part(glow,6*f,1,-21,5,5,2);
      part(0x06beff,6*f,1,-27,7,14,7,2,-PI/2);
      part(glow,6*f,1,-24,7.5,8,7.5,2,-PI/2);
    }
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
  function pod(y,z,turn,shell,light,state){
    dummy.matrix.multiply(ring.makeTranslation(0,y,z));
    dummy.matrix.multiply(ring.makeRotationY(turn));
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
    const olive=0x86905e,armor=0xadb283;
    part(0x485943,0,8,0,29,11,40);
    part(olive,0,13,1,31,6,36);
    part(armor,0,12,17,31,6,9,0,.47);
    for(const k of [-1,1]){
      part(0x192122,14*k,6,0,8,11,44);
      part(olive,14*k,12,0,8,4,45);
      for(let j=-1;j<=1;j++){
        part(0x626c48,18*k,8,j*13,3,8,11);
        part(armor,14*k,14,j*14,7,2,11);
      }
      part(0xff612f,k*12,10,-22,5,3,2);
      part(0xfff3be,11*k,14,20,4,3,3);
    }
    dummy.matrix.multiply(ring.makeRotationY(turret));
    part(steel,0,14,-4,23,6,22);
    part(olive,0,18,-4,22,10,21);
    part(armor,0,22,-4,18,4,17);
    part(steel,4,24,-7,8,3,7);
    part(jet,4,25,-4,6,2,3);
    part(steel,-7,27,-10,1,15,1);
    for(const k of [-1,1])part(armor,10*k,18,-2,6,9,19,0,0,-k*.12,k*.31);
    part(steel,0,21,18,4,4,37,0,-.18);
    part(olive,0,20,10,7,7,15,0,-.18);
    part(armor,0,22,23,5,5,10,0,-.18);
    part(0x384338,0,24,34,6,6,7,0,-.18);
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
    const navy=0x364665,slate=0x718394,hatch=0xc2cbd1,brass=0xffa845;
    xf(x,y,0,0,.71);
    part(navy,0,peak*.53,0,30,peak,29);
    for(const f of [-1,1]){
      part(slate,16*f,peak*.47,0,4,peak,30);
      part(hatch,17*f,peak*.6,0,4,4,29);
      part(steel,0,peak*.5,15*f,28,peak,4);
      for(const g of [-1,1]){
        part(brass,17*f,peak+4,g*17,5,7,5);
        part(navy,19*f,peak*.5,g*19,5,peak+5,5);
      }
    }
    part(slate,0,peak,0,44,5,44);
    part(steel,0,peak+4,0,32,4,33,0,0,PI*.25);
    part(jet,0,peak+6,0,26,2,24);
    part(hatch,0,peak+9,0,25,6,24);
    part(navy,0,peak+21,0,17,22,15);
    part(slate,0,peak+29,0,21,8,22);
    part(steel,0,peak+40,0,4,20,4);
    part(brass,0,peak+51,0,3,3,3);
    part(hatch,0,peak+46,0,21,6,2,0,0,t*1.85);
    const d=Math.hypot(x-target.x,(y-offset-target.y)/.55);
    const rise=Math.atan2(alt-.71*(peak+20),d);
    dummy.matrix.multiply(ring.makeTranslation(0,peak+20,0));
    dummy.matrix.multiply(ring.makeRotationY(heading.yaw));
    dummy.matrix.multiply(ring.makeRotationX(-rise));
    for(const f of [-1,1]){
      part(navy,f*15,0,-1,11,15,24);
      part(slate,f*15,3,-1,12,8,20);
      part(brass,f*15,4,4,13,8,4);
      part(steel,f*15,0,19,7,7,28);
      part(hatch,f*15,0,22,9,9,12);
      part(navy,f*15,0,33,10,9,5);
      part(jet,f*15,0,36,7,6,2);
    }
    return at(index?15:-15,0,37);
  }
  function mech(t,frame){
    const heavy=frame===1,winged=frame===2;
    const shell=heavy?0x596c8e:winged?0x94e6d5:white,accent=heavy?0xffb426:winged?0x00b392:scarlet;
    const dark=0x111a30,edge=heavy?0xa7b6cd:0xc5c5b8,trim=heavy?0x394668:0xe5dcca;
    const core=winged?new T.Color(.2,5,1.56):new T.Color(.39,4.9,7.8),hot=new T.Color(4.8,.21,.064);
    part(steel,0,0,0,43,64,39);part(shell,0,19,6,67,42,41,1);
    part(trim,0,23,6,56,26,33);
    part(dark,0,17,23,42,15,9);
    part(accent,0,19,26,38,14,11,1);
    part(core,0,19,32,9,6,3,1);
    part(shell,0,11,-11,47,29,19);
    part(steel,0,38,0,19,11,17);
    part(shell,0,50,0,24,21,22);
    part(edge,0,56,0,21,11,25);
    part(shell,0,60,0,22,6,20);
    part(trim,0,58,10,25,6,9,0,-.31);
    part(dark,0,50,12,23,10,7);
    part(core,0,51,16,19,4,3);
    part(trim,0,44,13,11,8,8,0,-.24);
    part(accent,0,60,-2,6,8,21);part(dark,0,51,-11,14,6,5);
    part(core,0,52,-14,10,2,2);
    part(steel,0,-19,0,56,21,25);
    part(dark,0,-8,0,31,17,31);
    part(accent,0,-13,-1,43,6,34);
    part(trim,0,-19,13,31,16,12);
    part(dark,0,15,-24,37,42,17);
    part(trim,0,18,-32,20,35,8);
    part(steel,0,21,-37,15,20,4);
    for(let j=0;j<4;j++)part(edge,0,14+j*4,-40,12,1.9,4,0,-.2);
    part(accent,0,3,-36,17,5,4);
    for(const f of [-1,1]){
      part(steel,13*f,51,0,6,14,15);
      part(trim,16*f,52,0,5,11,14);
      part(accent,14*f,62,-3,3,21,3,0,-.22,0,-.23*f);
      part(edge,11*f,60,-5,2,13,2,0,-.16);
      part(accent,19*f,26,20,19,12,12,0,-.37,.21*f,.22*f);
      part(steel,18*f,26,26,11,6,4);
      if(s.sector!==1){
        const span=winged?76:heavy?94:105;
        const tip=span*f;
        brace(dark,f*17,-13,-6,tip,-18,-61,23,14,4);
        brace(shell,f*17,-10,-8,tip,-15,-60,19,11,4);
        brace(accent,f*61,-10,-39,tip,-15,-63,9,8,4);
        part(steel,f*23,-16,-52,31,28,92,4);
        part(shell,f*23,-6,-50,33,17,79,4);
        part(accent,f*23,4,-68,30,4,12);
        part(dark,f*23,-17,-96,31,15,31,3,PI*.5);
        part(core,f*23,-17,-105,24,6,24,3,PI*.5);
        part(0x26c8ff,f*23,-17,-124,27,53,27,2,-PI*.5);
        if(animate)ribbon(f<0?48:49,f*23,-17,-109,t,.68,6,.63,sky,180);
      }else{
        const stride=f*(7+2*sin(t*1.65)),knee=1+stride;
        part(shell,22*f,-19,0,16,22,30,0,0,0,.15*f);
        part(trim,21*f,-39,2+stride*.55,22,29,23,0,-f*.17);
        part(steel,28*f,-38,stride*.5,9,20,16,0,-f*.17);
        part(shell,30*f,-36,stride*.5,7,17,14,0,-f*.17);
        part(dark,22*f,-54,knee,21,22,20);
        part(edge,22*f,-53,knee+11,19,18,10,0,.12);
        part(accent,22*f,-54,knee+16,15,8,7,0,.12);
        part(steel,23*f,-71,knee-9,24,39,25,0,.48);
        part(shell,23*f,-71,knee-5,26,35,25,0,.45);
        part(trim,31*f,-70,knee-11,11,34,20,0,.48);
        part(dark,23*f,-69,knee-22,14,23,6,0,.49);
        part(edge,23*f,-66,knee-25,9,11,5,0,.49);
        part(accent,23*f,-81,knee-11,27,6,25,0,.43);
        part(steel,23*f,-89,knee-12,25,12,31);
        part(accent,23*f,-91,knee+2,26,10,19,0,.24);
        part(dark,23*f,-96,knee-7,28,6,39);
      }
      part(steel,41*f,8,0,17,40,19);
      part(dark,41*f,-8,1,21,19,23);
      part(trim,41*f,-5,16,23,22,32,0,-.18);
      part(shell,50*f,-2,15,9,16,29,0,-.19);
      part(accent,41*f,-4,23,25,24,5,0,-.18);
      part(dark,41*f,0,34,17,18,14);
      part(steel,41*f,2,41,13,10,8);
      for(let j=-1;j<=1;j++)part(edge,f*41+j*4,1,45,3,8,4);
      part(steel,42*f,23,-3,37,25,39);
      part(accent,42*f,28,-4,32,24,44);
      part(accent,42*f,38,-3,24,12,36);
      part(accent,55*f,35,-4,12,17,35,0,0,0,.77*f);
      part(accent,56*f,27,-4,13,27,36,0,0,0,.24*f);
      part(steel,62*f,27,-4,4,16,25,0,0,0,.24*f);
      for(let j=-1;j<=1;j++)part(edge,f*64,27,-4+j*6,3,10,3,0,0,0,.24*f);
      part(trim,41*f,43,-6,7,3,31);
      part(dark,44*f,26,-26,23,11,4);
      part(edge,44*f,30,-28,20,3,3);
      part(hot,43*f,25,-28,12,2,2);
      const x=f*20;
      part(steel,x,13,-30,21,40,22,0,.44);
      part(trim,x,21,-26,21,24,23,0,.44);
      part(accent,x,12,-32,22,6,24,0,.44);
      part(dark,x,1,-37,22,16,22,0,.58);
      part(steel,x,-6,-42,24,10,24,0,.66);
      part(0x108de5,x,-10,-46,21,7,21,0,.69);
      part(core,x,-13,-48,17,7,17,0,.69);
      const length=51+4*sin(t*17+f);
      part(0x13aaff,x,-12-length*.36,-47-length*.34,19,length,19,2,-2.38);
      part(core,x,-12-length*.21,-47-length*.2,21.5,length*.52,21.5,2,-2.38);
      part(edge,x,33,-23,13,10,17,0,.44);
      part(dark,x,27,-37,14,10,4,0,.44);
      for(let j=0;j<3;j++)part(steel,x,23+j*3,-39+j,12,1.5,3,0,.44);
      if(winged){
        const span=sin(t*2.04)*6;
        part(steel,42*f,33,-30,40,19,17,0,.2,0,.66*f);
        part(accent,65*f,53,-40,75,11,28,0,.22,.32*f,.65*f);
        for(let j=0;j<3;j++){
          const width=91-j*13;
          const y=75-j*31+span;
          part(dark,width*f,y,-54,31,15,97,1,-.58,-.51*f,.32*f);
          part(shell,(width+2)*f,y+2,-55,24,13,93,1,-.58,-.51*f,.32*f);
          part(core,(width+3)*f,y+7,-58,6,6,79,1,-.58,-.51*f,.32*f);
        }
        part(trim,59*f,4,26,14,67,47,1,-.12,-.38*f);
        part(accent,64*f,7,27,10,55,39,1,-.12,-.38*f);
        part(core,67*f,10,27,6,41,19,1,-.12,-.38*f);
      }
      if(heavy){
        part(steel,43*f,46,-2,36,31,51);
        part(shell,43*f,59,-2,34,8,49);
        part(accent,43*f,61,0,11,6,46);
        part(accent,61*f,47,-13,4,24,7);
        part(dark,43*f,46,-28,30,26,5);
        part(dark,43*f,46,24,32,29,4);
        for(let i=0;i<3;i++)for(let j=0;j<3;j++){
          part(hot,43*f+(i-1)*9,46+(j-1)*9,26,6,7,6);
          part(0xb4652a,43*f+(i-1)*9,46+(j-1)*8,-31,5,5,3);
        }
      }
    }
    part(steel,-39,7,61,16,22,83,0,-.17);
    part(shell,-39,24,49,12,6,35,0,-.17);
    part(jet,-39,16,102,9,11,5);
    part(dark,-39,15,95,19,20,14,0,-.17);
    part(edge,-39,11,75,15,18,23,0,-.17);
    part(steel,-39,24,62,10,7,28,0,-.17);
    part(core,-39,26,78,6,4,3);
    for(const s of [-1,1]){
      part(trim,-39+8*s,7,50,3,15,34,0,-.17);
      part(accent,-39+8*s,14,91,4,12,5,0,-.17);
    }
  }
  const black=0x101421,frameSteel=0x343849,iron=0x666b74,bevel=0xbab8ac,livery=0xa33731,signal=0xe46340;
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
    const dart=e.kind===1,heavy=e.kind===2;
    const coat=state.lit?0xffe6ad:dart?0xff4933:heavy?0xd62534:0x862853;
    const trim=state.lit?0xffffcf:heavy?0xffbd62:0xff6c38;
    const pane=state.lit?lamp:0xffb338;
    const [rx,ry,rz,r]=vacuumJets[e.kind];
    const width=dart?14:heavy?26:32,depth=dart?56:heavy?66:59;
    part(black,0,0,-3,width,15,depth,4);
    part(coat,0,5,-4,width+3,11,depth,4);
    part(frameSteel,0,-4,-7,width+6,9,depth-11,4);
    part(black,0,3,21,width*1.21,48,16,2,PI*.5);
    part(coat,0,5,21,width*1.11,51,14,2,PI*.5);
    part(black,0,10,8,width*.94,12,31,1);
    part(pane,0,13,10,width*.69,8,23,1);
    part(lamp,0,15,13,4,3,7,1);
    for(const sign of [-1,1]){
      const x=sign*rx;
      if(dart){
        // Kite's narrow delta and canted rudders distinguish it from the forked Ibis.
        const sweep=-23-8*state.charge;
        brace(black,sign*36,0,sweep,sign*4,0,18,16,5,4);
        brace(coat,sign*34,2,sweep,sign*4,2,18,12,4,4);
        part(coat,sign*19,0,-9,31,47,5,2,PI*.5);
        brace(trim,sign*36,3,sweep,sign*26,3,sweep+11,5,2);
        part(black,sign*35,1,sweep,3,6,17,4);
        part(heat,sign*35,2,sweep+7,3,4,3);
        brace(coat,x,2,-17,sign*18,17,-30,4,11,4);
      }else if(heavy){
        const opening=state.charge*7;
        part(black,x,0,-4,20,19,59,4);
        part(coat,x,6,3,22,14,58,4,-.08);
        part(trim,x,13,16,17,2,6);
        part(scarlet,x,3,31,16,33,12,2,PI*.5);
        part(black,x,2,41,7,7,25,3,PI*.5);
        part(heat,x,2,54,6,3,6,3,PI*.5);
        brace(black,x,1,3,sign*49,4+opening,-32,18,8,4);
        brace(coat,x,4,2,sign*49,7+opening,-32,13,7,4);
        part(trim,sign*46,8+opening,-28,8,9,16,4,0,-sign*.63);
        brace(coat,x,4,-12,x+sign*9,25,-36,6,19,4);
        part(trim,x+sign*8,21,-31,6,5,13,4,0,0,-sign*.4);
        part(black,sign*11,9,-21,8,8,21,4);
        for(let j=0;j<3;j++)part(iron,sign*11,13,-16-j*5,7,2,2);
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
        part(frameSteel,x,3,4,15,18,42,4);
        part(scarlet,x,10,4,16,10,36,4);
        brace(coat,x,4,-16,x+sign*8,23,-28,6,18,4);
        part(lamp,x,11,20,8,3,4);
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
    const paint=state.lit?0xffbf79:0x727682,red=state.lit?0xffc38b:livery;
    const flare=10+thrust*27,head=breath+2.8*charge-2*kick;
    part(black,0,-10,0,32,13,20);
    part(frameSteel,0,-8,0,34,8,22,4);
    part(iron,0,-12,9,17,8,8,4,-.36);
    for(const f of [-1,1]){
      const x=10*f,stride=f*sin(e.phase*4.1)*6-9*thrust+charge*8-kick*12;
      const y=-28+Math.max(0,stride)*.4;
      part(black,x,-13,1,15,13,14,3,0,0,PI/2);
      brace(paint,x,-13,1,x,y,5+stride,14,15,4);
      part(iron,17*f,-17,1,8,17,15,4,-.31,0,.15*f);
      part(red,21*f,-16,2,2,6,12,0,-.31);
      part(black,x,y,stride+4,14,14,14,3,0,0,PI/2);
      part(red,x,y+2,stride+11,15,13,8,4,-.27);
      part(bevel,x,y+6,stride+14,9,2,2);
      const ankle=-11+stride*.63,sole=-42+5*thrust+3*f*charge;
      brace(frameSteel,x,y,stride+4,x,sole,ankle,14,15);
      brace(paint,x,y+1,stride+7,x,sole,ankle+5,12,14,4);
      brace(iron,x+7*f,y,stride+3,x+7*f,sole,ankle,4,4,3);
      part(black,x,sole-3,ankle,16,11,23,4,.33);
      part(iron,x,sole-3,ankle+8,15,9,13,4,.33);
      part(heat,x,sole-6,ankle-7,10,2.3,9,0,.33);
      booster(14*f,-6,-22,flare,.98);
    }
    dummy.matrix.multiply(ring.makeRotationY(turn));
    part(black,0,1,0,31,28,24,3);
    part(frameSteel,0,6,0,39,21,24,4);
    part(paint,0,10,6,39,17,24,4,-.26);
    part(red,0,8,16,23,13,9,4,-.26);
    part(black,0,9,20,16,6,3,0,-.26);
    part(charge>.5?lamp:heat,0,9,22,12,3,2,0,-.26);
    part(black,0,19,1,18,8,18,3);
    part(black,0,27+head,4,17,14,17,4);
    part(paint,0,33+head,4,20,9,21,4);
    part(bevel,0,32+head,14,15,2,3);
    part(heat,0,28+head,13,14,3,3);
    part(lamp,-3,28+head,14,5,3,3);
    part(frameSteel,0,23+head,13,10,6,5,4,-.19);
    part(red,0,37+head,6,4,2,15);
    for(const f of [-1,1]){
      part(iron,f*8,26+head,4,6,13,16,4);
      part(bevel,f*11,36+head,-2,2,18,3,0,-.28,0,-f*.21);
      part(black,13*f,12,16,8,10,5,0,-.26);
      for(let k=0;k<3;k++)part(iron,13*f,10+k*3,19,7,1,2);
      const arm=1.11*charge+.15*breath-.35*kick+.24*f*hit;
      const x=f*(23+4*charge+hit*3),y=13+breath;
      part(black,x,y,0,24,20,24,4);
      part(red,x,y+5,1,27,17,25,4);
      part(paint,x,y+12,-2,22,8,20,4,0,0,-.15*f);
      part(bevel,x,y+14,7,15,2,4);
      part(iron,x+10*f,y+1,1,8,20,24,4,0,0,.31*f);
      part(black,x+14*f,y+1,1,4,11,14,0,0,0,.31*f);
      part(signal,x+16*f,y+3,1,2,3,11,0,0,0,.31*f);
      for(let j=-1;j<=1;j++)part(black,x+4*j,y+6,13,2,6,2);
      const Y=y-16*cos(arm),Z=16*sin(arm);
      brace(frameSteel,x,y,0,x,Y,Z,12,15);
      part(black,x,Y,Z,14,13,12,3,0,0,PI/2);
      if(f>0){
        part(paint,x,Y-3,Z+7,19,18,24,4,-.18);
        part(red,x,Y-5,Z+15,16,17,4,0,-.18);
        part(black,x,Y-5,Z+20,13,11,10);
        for(let i=-1;i<=1;i++)part(iron,x+4*i,Y-6,Z+25,3,8,4);
      }
    }
    launchPod(22,29,-5,state);
    const core=at(0,7,13),slide=-8*kick+5*charge;
    dummy.matrix.multiply(ring.makeTranslation(-24,-2+charge*5+breath,8+slide));
    part(frameSteel,0,1,-4,19,18,25);
    part(paint,0,6,-5,21,11,23,4);
    part(red,0,9,-8,21,6,8);
    for(let i=0;i<4;i++)part(black,-11,3,-10+i*5,2,9,3);
    part(black,0,0,8,19,10,19,3,PI/2);
    part(iron,0,0,13,16,3,16,3,PI/2);
    const axle=state.spin;
    part(black,0,0,26,6,28,6,3,PI/2);
    for(let i=0;i<5;i++){
      const a=axle+i*PI*.4,x=5*cos(a),y=5*sin(a);
      part(iron,x,y,26,3.2,28,3.2,3,PI/2);
      part(kick>.25?lamp:heat,x,y,41,2.3,3,2.3,3,PI/2);
    }
    part(frameSteel,0,0,26,16,5,16,3,PI/2);
    part(black,0,0,37,17,5,17,3,PI/2);
    if(kick>.03)part(lamp,0,0,44+kick*8,13*kick,15*kick,34*kick,1);
    return [core,at(0,0,43)];
  }
  function walker(e,t,turn,thrust,state){
    const {charge,kick,hit,breath,land}=state;
    const armor=state.lit?0xffbf79:0x777768,top=0xa9a999,ochre=0xbd8334;
    const span=land*7,flare=16+23*thrust;
    part(black,0,0,-3,38,17,64);
    part(frameSteel,0,-6,-3,42,12,59);
    part(armor,0,8,-5,46,15,57,4);
    part(top,0,15,-9,32,4,34,4);
    part(black,0,8,-26,31,20,15);
    part(livery,0,11,-32,29,9,6);
    for(let j=-2;j<=2;j++)part(iron,j*5,8,-36,3,14,5);
    for(const f of [-1,1]){
      booster(16*f,-6,-26,flare,1.08-land*.64);
      part(black,22*f,4,-3,7,14,46);
      part(ochre,21*f,8,2,7,10,9);
      for(let j=-1;j<=1;j++){
        const stride=state.step+(j+f*.5)*PI;
        const lift=Math.max(0,sin(stride))*(4+9*land);
        const z=18*j,a=(20+3*j)*f;
        const x=f*(41+span-4*Math.abs(j)),y=17+lift*.69+charge*4-3*land,k=j*(36+span*.41);
        const u=f*(51+span-4*Math.abs(j)),v=-16+lift+6*(1-land);
        const w=j*(45+span*.6)+8*cos(stride)-10*(1-land);
        const toe=f*(52+span*1.33),sole=-32+lift+10*(1-land)+charge*6;
        part(black,a,2,z,14,13,16,3,0,0,PI/2);
        brace(frameSteel,a,2,z,x,y,k,12,13);
        brace(armor,a,6,z,x,y+3,k,11,12,4);
        brace(bevel,a,0,z-6,x,y-4,k-6,3,3,3);
        part(black,x,y,k,14,14,14,3,0,0,PI/2);
        part(iron,x+5*f,y,k,10,7,10,3,0,0,PI/2);
        part(livery,x+9*f,y,k,6,3,6,3,0,0,PI/2);
        brace(black,x,y,k,u,v,w,11,13);
        brace(armor,x+3*f,y-3,k,u+3*f,v+6,w,12,15,4);
        brace(top,x+7*f,y-3,k,u+7*f,v+11,w,3,11);
        brace(iron,x-6*f,y-2,k,u-6*f,v,w,3,3,3);
        part(black,u,v,w,11,11,11,3,0,0,PI/2);
        brace(frameSteel,u,v,w,toe,sole,w+6,8,9);
        brace(bevel,u+3*f,v,w-3,toe+3*f,sole,w+3,2,2,3);
        part(black,toe,sole,w+7,10,6,17,0,.13);
        part(armor,toe,sole+1,w+12,10,5,13,4,.22);
        part(heat,toe,sole-3,w+2,8,2.5,8,3);
      }
    }
    const core=at(0,12,6);
    dummy.matrix.multiply(ring.makeRotationY(turn));
    part(black,0,14,0,33,10,33,3);
    part(ochre,0,19,0,27,3,27,3);
    part(armor,0,23,0,36,11,30,4);
    part(top,0,29,-3,28,3,17);
    for(const f of [-1,1]){
      launchPod(15*f,27,-10,state);
      part(black,f*8,31,-5,2,15,2);
      part(lamp,f*8,38,-5,2,2,2);
    }
    part(black,0,32,-3,4,13,4);
    part(frameSteel,0,39,-3,24,6,6,0,0,t*1.82);
    part(armor,0,42,-3,24,2,6,0,0,t*1.82);
    const recoil=charge*5-kick*13;
    dummy.matrix.multiply(ring.makeTranslation(0,16+2*breath,20+recoil));
    part(black,0,0,0,25,14,25);
    part(armor,0,5,5,29,13,32,4,.16);
    part(top,0,12,1,20,3,21,4,.16);
    part(black,0,3,19,22,6,4);
    part(heat,0,3,21,17,3,3);
    part(lamp,5,3,23,5,3,3);
    for(const f of [-1,1]){
      part(frameSteel,f*8,-4,21,7,8,38);
      part(iron,f*8,-4,35,5,34,5,3,PI/2);
      part(black,f*8,-4,50,8,11,8,3,PI/2);
      part(livery,f*8,-4,46,9,3,9,3,PI/2);
      part(charge>.6?lamp:heat,f*8,-4,56,6,2,6,3,PI/2);
      if(kick>.12)part(lamp,f*8,-4,56+8*kick,10*kick,10*kick,26*kick,1);
    }
    return [core,at(e.id%4===0?-8:8,-4,57)];
  }
  function beast(e,t,state){
    const {charge,kick,hit,breath,lit,focus,release}=state;
    const carapace=lit?0xffad75:0xb32029;
    const bone=0xffd699,dark=0x421e37;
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
      if(e.kind===1){
        for(let j=0;j<2;j++){
          const a=state.flap+.045*j,sweep=state.sweep;
          const z=10-j*12;
          part(j%2?carapace:0x9b2034,k*(14+22*cos(a)),11+sin(a)*24,z-19*sweep,52,10,33,1,0,(.34+sweep)*k,k*a);
          part(bone,k*(14+42*cos(a)),16+sin(a)*42,z-41*sweep,22,4,12,1,0,(.39+sweep)*k,k*a);
        }
      }
      if(e.kind===3)for(let j=0;j<7;j++){
        const flex=t*4-j*.69+e.id,reach=1+.24*charge-.29*kick;
        const x=9+(3+j*1.61)*sin(flex)+claw*.31*j;
        const y=(6+j)*cos(flex)+5*hit-.59*j;
        const z=-26-j*7*reach;
        part(j%2?dark:carapace,k*x,y,z,10-j*.66,10-j*.53,15,1);
        if(j%2===0)part(j===6?0xff973e:bone,k*x,y+3,z-3,4,5,12,1,-.31);
      }
    }
  }
  const headings=new Map();
  let previous=-1,sector=-1,platform=-1,frameNo=0,escort=null;
  function reset(){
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
  const walkerType=e=>s.sector===1&&e.kind===2&&e.id%2===0;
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
    const windup=aimed&&e.timer>0?sat(1-e.timer/(large?.73:.56)):0;
    state.charge=Math.max(windup*windup*(3-2*windup),(state.charge||0)*Math.exp(-13*dt));
    state.kick=q*sat((.43-blast)/.39)**2*sat((blast+.019)/.052);
    const wind=large&&s.beam>0&&!e.incoming?sat(1-s.beam/2.2):0;
    state.focus=Math.max(wind,(state.focus||0)*Math.exp(-11*dt));
    state.release=q*sat((.83-beam)/.64)**2*sat((beam+.014)/.16);
    state.hit=q*sat(1-strike/.52)**2*cos(strike*14);
    state.lit=animate&&strike<.074;
    state.breath=.68*sin(t*2.88+e.phase)+.32*sin(t*5.4+e.id);
    state.spin=(state.spin||0)+dt*(.42+q*(13*state.charge+22*state.kick));
    state.step=(state.step||e.phase)+dt*(1.6+speed*6.7);
    const land=e.incoming?0:sat((.94-speed)*1.4+.18*state.breath+.41*state.charge);
    state.land=(state.land??land)+(land-(state.land??land))*(1-Math.exp(-5*dt));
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
      if(s.sector!==1){
        const [span,y,z,radius]=vacuumJets[kind],x=sign*span;
        const acceleration=.56+.64*jetPower+.18*load;
        const len=scale*radius*(3.3+3.7*acceleration)*(.92+.08*sin(17*t+id+sign));
        jetFlame(x,y,z-3,0,radius*scale,len,t+sign,.15);
        ribbon(k,x,y,z-5,t,.44+.38*jetPower,.48*radius*scale,.73,flame,153*acceleration);
        ribbon(k+1,x,y,z-6,t,.31+.47*intensity,.23*radius*scale,.42,rose,205*acceleration);
      }else if(kind===2){
        const siege=walkerType(e),x=sign*(siege?16:14),z=siege?-26:-22;
        const dy=siege?-.5-1.34*track.land:-.67;
        const len=scale*(17+42*jetPower+6*boost);
        jetFlame(x,-7,z,dy,scale*8.8,len,t+sign,.12);
        ribbon(k,x,-11,z-8,t,.33+.57*jetPower,4.2*scale,.68,flame,92,dy);
        if(pulse)plume(t,1,x,-12,z-11,13*scale,.67*intensity,62,.21,t+sign);
        if(siege&&track.land>.54&&t>(track.hover??-1)){
          track.hover=t+.15;
          for(const side of [-1,1])plume(t,2,side*39,-27,7,10,.39,33,.1,t+side);
        }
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
        xf(x,y,25.4*city,PI*.5,.74);tank(heading.yaw-PI*.5);marks[i]=at(0,25,37);
      }else flight(i,t,bearing,dt);
    }
    mechPos=null;
    if(s.mech>0){
      const u=Math.max(0,Math.min(1,(12-s.mech)/1.45,s.mech/1.25)),v=u*u*(3-2*u);
      const m=advanceMech((target.x-s.x)*.42,(target.y-s.y)*.34,dt);
      const x=s.x+(m.x+38*sin(t*.81))*v;
      const y=s.y+(m.y+113+24*cos(t*.63))*v;
      const heading=steer(8,bearing(x,y),s.frame?1.75:2.03,dt);
      const altitude=alt+6+64*sin(PI*v)+8*v*cos(t*1.32);
      xf(x,y+offset,altitude,heading.yaw,.04+(s.frame===1?.50:.45)*v,.031*sin(t*1.1)-.081*heading.velocity);
      mech(t,s.frame);
      mechPos=at(-39,16,103);
    }else escort=null;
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
      const scale=e.kind===4?3.9:e.kind===2?1.24:e.size/94;
      const speed=sat(Math.hypot(dx,dz)/243),phase=t*1.91+e.phase;
      cycle(e,t,heading,speed,dt);
      const {kick,hit,charge,focus,release,breath}=heading;
      const turn=Math.max(-1,Math.min(1,heading.velocity*.54));
      const siege=walkerType(e),vacuum=s.sector!==1&&e.kind<4;
      const lean=vacuum?(e.kind===1?.94:e.kind===2?.72:.54):(siege?.21:e.kind===2?.43:.34);
      const bank=.09*cos(phase)-(animate?lean*turn:0)+(e.id%2?.29:-.29)*hit;
      const sway=animate?sin(phase)*(8+5*speed)+breath*5-4*turn*turn+9*charge+16*focus-9*hit-7*kick-(siege?18*heading.land:0):0;
      const pitch=animate?.083*cos(phase*.91)+(vacuum?-.071:e.kind===2?.19:.057)*speed-.13*charge-.24*focus+.22*release-.21*kick+.17*hit:0;
      const face=heading.yaw+(animate?.11*breath*(1-speed):0);
      xf(e.x,e.y+offset,alt+sway,face,scale,bank,pitch);
      const recoil=(kick*6+hit*8-release*9)*Math.min(scale,2);
      dummy.position.x-=sin(aim)*recoil;dummy.position.z-=cos(aim)*recoil;dummy.updateMatrix();
      const thrust=wakes(e,t,heading,scale);
      const gun=steer(-1-e.id,aim,5,dt);
      const pose=remember(e.id,e,dt);
      if(vacuum){
        foes.push(orbitalCraft(e,gun.yaw-face,heading));seal(pose);continue;
      }
      if(e.kind===2){
        const [core,port]=(siege?walker:marauder)(e,t,gun.yaw-face,thrust,heading);
        seal(pose);
        foes.push([e,core,port,e.id,at(0,2,1)]);continue;
      }
      const maw=beast(e,t,heading);
      const core=at(0,16,20);
      const port=pod(e.kind===4?33:20,e.kind===4?3:14,gun.yaw-face,0x731c31,0xff974b,heading);
      seal(pose);
      foes.push([e,core,port,e.id,at(0,1,1),maw]);
    }
    groundColumns(t);plumeLoop(t);drawLosses(t,motion);upload();
    for(const [key,heading] of headings)if(heading.seen!==frameNo)headings.delete(key);
    for(const v of inst){
      if(!v.count)continue;
      for(const attr of [v.instanceMatrix,v.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,v.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  return {draw,reset,drainImpacts,marks,foes,get mech(){return mechPos}};
}
