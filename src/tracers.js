function makeTracers(T,scene){
  const {sin,cos,sqrt,min,max,abs,ceil,floor,PI}=Math;
  const count=6144, geometry=new T.InstancedBufferGeometry();
  const tube=new T.CylinderGeometry(1,1,1,12,1,true);
  geometry.setIndex(tube.index);
  geometry.setAttribute('position',tube.attributes.position);
  function attr(name){
    const v=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
    geometry.setAttribute(name,v);v.setUsage(T.DynamicDrawUsage);
    return v;
  }
  const heads=attr('iHead'),ends=attr('iEnd'),colors=attr('iColor');
  geometry.instanceCount=0;
  const material=new T.ShaderMaterial({
    depthWrite:false,depthTest:true,transparent:true,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 iHead;
      attribute vec4 iEnd;
      attribute vec4 iColor;
      varying vec4 vTint;
      varying float vLateral;
      void main(){
        vec3 delta=iEnd.xyz-iHead.xyz;
        float len=max(length(delta),0.00001);
        vec3 axis=delta/len;
        vec3 up=abs(axis.y)>.96 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
        vec3 across=normalize(cross(up,axis));
        vec3 normal=across*position.x+cross(across,axis)*position.z;
        float f=position.y+.5;
        float r=mix(iHead.w,iEnd.w,f);
        float pad=min(.05*len,r*.09);
        vec3 point=iHead.xyz+delta*f+normal*r+axis*position.y*(pad*2.);
        vec2 dir=(viewMatrix*vec4(axis,0.)).xy;
        vec2 tangent=vec2(dir.y,-dir.x)/max(length(dir),.00001);
        vLateral=dot((viewMatrix*vec4(normal,0.)).xy,tangent);
        vTint=iColor;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }
    `,
    fragmentShader:`
      varying vec4 vTint;
      varying float vLateral;
      void main(){
        float d=abs(vLateral);
        float core=1.-smoothstep(.02,.16,d);
        float band=1.-smoothstep(.17,.30,d);
        float halo=pow(max(1.-d,0.),2.7);
        vec3 tint=vTint.rgb*(.57*halo+.71*band)+vec3(1.,.96,.90)*core*.89;
        gl_FragColor=vec4(tint,vTint.a);
      }
    `
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Ordnance light';mesh.frustumCulled=false;mesh.renderOrder=18;
  scene.add(mesh);
  const palette=new Map();
  function color(code){
    let c=palette.get(code);
    if(!c){
      c=new T.Color(code).convertLinearToSRGB();
      palette.set(code,c);
    }
    return c;
  }
  const tones=[null,color('#ff1e0a'),color('#ff842c'),color('#ffd036'),color('#0ac8ff')];
  let n=0;
  function segment(a,b,r1,r2,tint,alpha){
    if(n>=count||alpha<.006||a.distanceToSquared(b)<.0001)return;
    heads.setXYZW(n,a.x,a.y,a.z,r1);
    ends.setXYZW(n,b.x,b.y,b.z,r2);
    colors.setXYZW(n,tint.r,tint.g,tint.b,alpha);
    n++;
  }
  const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
  function ray(r){
    const {from,to,kind,width}=r,f=max(0,min(1,r.t/r.life)),c=color(r.color);
    if(f>=1)return;
    const alpha=sqrt(1-f),size=width*(1-f*.6);
    if(kind===0){
      const lead=min(1,.25+f*2.4);
      b.lerpVectors(from,to,lead);
      a.lerpVectors(from,to,max(0,lead-.33*(1-f)));
      segment(from,b,size*.8,size*1.6,c,alpha*.19);
      segment(a,b,width*.44,width*4.2,c,alpha);
      return;
    }
    v.subVectors(to,from);
    const length=v.length();if(length<.001)return;
    v.normalize();
    if(abs(v.y)<.9)u.set(0,1,0);else u.set(1,0,0);
    u.cross(v).normalize();w.crossVectors(v,u);
    if(kind===2){
      const steps=min(40,max(7,ceil(length/22))),jitter=min(22,length*.046);
      const seed=floor(r.t*44)*3.91+from.z*.16;
      for(let branch=0;branch<2;branch++){
        a.copy(from);
        for(let i=1;i<=steps;i++){
          const s=i/steps, spread=jitter*sin(s*PI),p=seed+branch*71+i;
          b.lerpVectors(from,to,s).addScaledVector(u,spread*(sin(p*5.72)+.5*sin(p*27.8))).addScaledVector(w,spread*sin(p*14.56));
          const radius=(branch?.95:2.42)*size;
          segment(a,b,radius,radius*.98,c,alpha*(branch?.66:1));
          a.copy(b);
        }
      }
      return;
    }
    const radius=size*(kind===3?2.3:2.8);
    segment(from,to,radius,radius*.92,c,alpha*(1+.07*sin(r.t*140)));
    if(width>=9){
      const steps=min(52,max(13,ceil(length/31)));
      for(const side of [-1,1]){
        a.copy(from);
        for(let i=1;i<=steps;i++){
          const f=i/steps,theta=r.t*26+length*f*.026,amp=size*.79*side*sin(f*PI);
          b.lerpVectors(from,to,f).addScaledVector(u,amp*sin(theta)).addScaledVector(w,amp*cos(theta));
          segment(a,b,4.3,4.3,c,alpha*.53);
          a.copy(b);
        }
      }
    }
  }
  const driftGeo=new T.InstancedBufferGeometry();
  const puff=new T.PlaneGeometry(1,1);
  driftGeo.setIndex(puff.index);
  driftGeo.setAttribute('position',puff.attributes.position);
  const limit=1920;
  function trainBuffer(name){
    const data=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
    data.setUsage(T.DynamicDrawUsage);driftGeo.setAttribute(name,data);return data;
  }
  const smokePos=trainBuffer('origin'),smokePhase=trainBuffer('cycle');
  const exhaust=new T.Mesh(driftGeo,new T.ShaderMaterial({
    depthTest:true,depthWrite:false,transparent:true,toneMapped:false,
    uniforms:{atlas:{value:smokeAtlas(T)}},
    vertexShader:`
      attribute vec4 origin;
      attribute vec4 cycle;
      varying vec2 tc;
      varying vec4 tint;
      void main(){
        float t=cycle.x, phase=origin.w;
        float pulse=sin(phase*2.7+t*6.);
        float turn=phase+t*4.8;
        float size=mix(18.,82.,pow(t,.81))*(1.+.21*pulse)*cycle.z;
        vec3 drift=vec3(32.*t+17.*sin(turn),31.+19.*cos(turn),12.*sin(turn*.7)-19.*t)*t;
        vec4 mv=modelViewMatrix*vec4(origin.xyz+drift,1.);
        float a=sin(phase)*.64+t*(cos(phase)+.21);
        vec2 wing=position.xy*vec2(1.+t*.55,.97-t*.1);
        mv.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*wing*size;
        vec2 uv=position.xy*.95+.5;
        tc=(uv+vec2(min(15.,floor(t*16.)),0.))/vec2(16.,3.);
        tint=vec4(t,cycle.y,pulse,cycle.w);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 tc;
      varying vec4 tint;
      void main(){
        float t=tint.x;
        vec4 sampleColor=texture2D(atlas,tc);
        float alpha=sampleColor.a*(1.-smoothstep(.12,1.,t))*tint.w;
        if(alpha<.018)discard;
        vec3 vapor=sampleColor.rgb*mix(vec3(1.,.98,.95),vec3(.46,.87,1.04),tint.y);
        vec3 fire=mix(vec3(1.,.63,.27),vec3(.3,.83,1.),tint.y);
        vapor=mix(fire,vapor,smoothstep(.015,.14,t));
        gl_FragColor=vec4(vapor,alpha);
      }`
  }));
  exhaust.name='Missile exhaust';exhaust.frustumCulled=false;exhaust.renderOrder=3;
  driftGeo.instanceCount=0;scene.add(exhaust);
  const residues=Array.from({length:limit},()=>({x:0,y:0,z:0,t:99,heavy:0,phase:0}));
  let tracks=new WeakMap(),emitted=0,clock=0;
  const echoes=[];
  function ionWake(r){
    const {from,to,width,kind}=r,major=width>=18;
    const t=r.t,hold=major?r.life*.46:r.life*.67;
    const f=max(0,(t-hold)/((major?r.life+1.18:r.life+.36)-hold));
    if(f>=1)return false;
    const fade=(1-f)**1.19, c=r.tint;
    v.subVectors(to,from);
    const len=v.length();if(len<.001)return false;
    v.normalize();
    if(abs(v.y)<.9)u.set(0,1,0);else u.set(1,0,0);
    u.cross(v).normalize();w.crossVectors(v,u);
    if(!major){
      segment(from,to,width*(1.25+.99*f),width*.8,c,fade*.49);
      return true;
    }
    const hot=width>45, waveCount=min(6,max(2,Math.round(len/375)));
    const extent=min(1,t*4.8+.04);
    segment(from,to,width*1.9,width*1.7,c,fade*.37);
    const steps=min(60,max(12,ceil(len/49)));
    for(let side=-1;side<=1;side+=2){
      a.copy(from);
      for(let i=1;i<=steps;i++){
        const s=i/steps,theta=len*s*.012+t*5.1,rad=width*(.59+1.72*f)*side*sin(PI*s);
        const amp=rad*(.86+.14*cos(theta*2.7));
        b.lerpVectors(from,to,s).addScaledVector(u,amp*sin(theta))
          .addScaledVector(w,amp*cos(theta)+f*width*1.37);
        const k=5.2+2.6*cos(theta*2.33);
        segment(a,b,k,k,c,fade*(.64+.39*cos(theta*1.8)));
        a.copy(b);
      }
    }
    for(let j=0;j<waveCount;j++){
      const s=(j+.43)/waveCount,q=t-s*.22;
      if(s>extent||q<0||q>1.33)continue;
      const f=q/1.33,radius=width*(1.02+.3*sin(j*67)+1.39*sqrt(f));
      const glow=(1-f)**1.35;
      const angle=t*1.73+j*5;
      for(let i=0;i<=20;i++){
        const theta=angle+i*PI*.1;
        b.lerpVectors(from,to,s+.032*f).addScaledVector(u,radius*cos(theta)).addScaledVector(w,radius*sin(theta));
        if(i&&i!==5&&i!==15)segment(a,b,5.8,4.7,c,glow*.9);
        a.copy(b);
      }
    }
    for(let i=0;i<58;i++){
      const seed=i*2.399963, s=(i*.61803+t*.16)%1;
      const rad=width*(.49+.9*sin(seed*6.4)**2+f*2);
      a.lerpVectors(from,to,s).addScaledVector(u,rad*cos(seed)).addScaledVector(w,rad*sin(seed));
      b.copy(a).addScaledVector(v,(22+69*cos(seed*7.2)**2)*(1-f*.82));
      segment(a,b,.15,5.7,c,fade*(hot?.72:.63));
    }
    return true;
  }
  function emit(path,heavy){
    const head=path[0];
    let prev=tracks.get(path);
    if(!prev){
      prev={p:path[path.length-1].clone(),debt:0};
      tracks.set(path,prev);
    }
    v.subVectors(head,prev.p);
    const dist=v.length();
    if(dist<.01)return;
    v.multiplyScalar(1/dist);
    const stride=heavy?18:14;
    let d=prev.debt;
    if(dist>550)d=dist-30;
    for(;d<dist;d+=stride){
      const q=residues[emitted++%limit];
      q.x=prev.p.x+v.x*d;q.y=prev.p.y+v.y*d;q.z=prev.p.z+v.z*d;
      q.phase=emitted*2.399963;q.heavy=heavy;q.t=0;
    }
    prev.debt=d-dist;prev.p.copy(head);
  }
  function contrails(dt){
    let size=0;
    for(let i=0;i<min(emitted,limit);i++){
      const p=residues[i];
      if(p.t>1)continue;
      const f=p.t+=dt/(p.heavy?1.15:1.56);
      if(f>=1)continue;
      smokePos.setXYZW(size,p.x,p.y,p.z,p.phase);
      smokePhase.setXYZW(size,f,p.heavy?1:0,p.heavy?1.34:1,p.heavy?.65:.8);
      size++;
    }
    exhaust.visible=size>0;driftGeo.instanceCount=size;
    if(size)for(const buffer of [smokePos,smokePhase]){
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,4*size);buffer.needsUpdate=true;
    }
  }
  const afterglow=Array.from({length:1024},()=>({a:new T.Vector3(),b:new T.Vector3(),end:0}));
  let nextGlow=0;
  function shellMark(path,kind){
    if(path.length<2)return;
    const prev=tracks.get(path)||path[path.length-1],head=path[0];
    if(prev.distanceToSquared(head)<225)return;
    tracks.set(path,head);
    const line=afterglow[nextGlow++%afterglow.length];
    line.a.copy(prev);line.b.copy(head);
    line.kind=kind;line.duration=kind===3?.69:.46;line.end=clock+line.duration;
  }
  function cool(){
    for(let j=0;j<min(nextGlow,afterglow.length);j++){
      const p=afterglow[j];
      if(p.end<=clock)continue;
      const gain=(p.end-clock)/p.duration;
      const r=p.kind===3?6.9:5.4;
      segment(p.a,p.b,r,r,tones[p.kind],gain*.36);
    }
  }
  // Sample the exhaust cones in world space. Rail recoil, steering and camera moves must
  // only affect the next deposit, never the coordinates of an existing wake.
  const wakes=[];
  function wake(ship,air,warm){
    const life=air?3.55:2.92;
    const glow=color(warm?'#ff9344':'#37cfff'),mist=color(air?'#d5efff':warm?'#ffbc74':'#67a9ff');
    if(ship)for(let i=0;i<ship.engines.length;i++){
      const port=ship.engines[i];
      const track=wakes[i]??=[];
      const here=port.localToWorld(v.set(0,0,-62));
      const last=track[track.length-1];
      if(last&&last.p.distanceToSquared(here)>240*240)track.length=0;
      if(last&&track.length&&(clock-last.time<.033||last.p.distanceToSquared(here)<4))continue;
      track.push({p:here.clone(),time:clock});
    }
    for(let j=0;j<wakes.length;j++){
      const line=wakes[j];
      while(line.length&&line[0].time<=clock-life)line.shift();
      for(let i=1;i<line.length;i++){
        const p=line[i-1],q=line[i];
        if(q.time-p.time>.19)continue;
        const f=(clock-q.time)/life,fade=(1-f)**1.47;
        const width=j===1?8:13;
        segment(p.p,q.p,width,width,mist,.43*fade);
        if(f<.46)segment(p.p,q.p,31,31,glow,.24*(1-f/.46)**2);
      }
    }
  }
  function update(rays,shots,dt=1/60,ship=null,air=true,warm=false){
    n=0;clock+=dt;
    for(const r of rays){
      if((r.kind===1||r.kind===2)&&!tracks.has(r)){
        tracks.set(r,true);
        if(echoes.length>31)echoes.shift();
        echoes.push({...r,from:r.from.clone(),to:r.to.clone(),tint:color(r.color)});
      }
      ray(r);
    }
    for(let i=echoes.length-1;i>=0;i--){
      const echo=echoes[i];
      if(!ionWake(echo))echoes.splice(i,1);
      else echo.t+=dt;
    }
    for(const {path,kind} of shots){
      if(!path?.length)continue;
      const last=path.length-1,tone=tones[kind]||tones[3],jet=kind===2||kind===4;
      const radius=kind===1?15:kind===2?18:kind===4?29:13;
      if(jet)emit(path,kind===4);
      else if(kind===3||kind===1)shellMark(path,kind);
      const span=kind===4?220:kind===2?120:kind===1?109:197;
      let d=0;
      for(let i=0;i<last&&n<count&&d<span;i++){
        const head=path[i],tail=path[i+1],dist=head.distanceTo(tail);
        const start=1-d/span,end=max(0,1-(d+dist)/span);
        if(!end)b.lerpVectors(head,tail,min(1,(span-d)/max(dist,.001)));
        segment(head,end?tail:b,radius*start,radius*end,tone,(.14+start*.86)*(kind===1?.87:1));
        d+=dist;
      }
    }
    cool();wake(ship,air,warm);contrails(dt);
    geometry.instanceCount=n;
    mesh.visible=n>0;
    if(n)for(const buffer of [heads,ends,colors]){
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,4*n);buffer.needsUpdate=true;
    }
  }
  function reset(){
    mesh.visible=exhaust.visible=false;
    geometry.instanceCount=driftGeo.instanceCount=echoes.length=emitted=n=clock=nextGlow=wakes.length=0;
    tracks=new WeakMap();
  }
  return {update,reset};
}
