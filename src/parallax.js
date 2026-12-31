function makeOrbit(T,scene){
  const {PI,cos,sin,abs,floor,ceil,min,max,SQRT1_2:A}=Math;
  const group=new T.Group();
  group.name='Orbital landmarks';group.visible=false;scene.add(group);
  const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10);
  const ring=new T.TorusGeometry(1,.033,5,48),rock=new T.IcosahedronGeometry(1,0);
  const pieces=[],frame=new T.Object3D(),normal=new T.Matrix3();
  const vec=new T.Vector3(),local=new T.Vector3(),lamp=new T.Vector3(),rgb=new T.Color();
  const metal=new T.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      varying vec3 pigment;
      void main(){
        vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        vec4 point=modelViewMatrix*instanceMatrix*vec4(position,1.);
        float facing=dot(n,vec3(.50,.83,-.24));
        float key=smoothstep(.17,.28,facing)*.71+smoothstep(.65,.74,facing)*.45;
        vec3 cool=vec3(.087,.132,.219)+vec3(.16,.19,.24)*smoothstep(.57,.6,-n.x);
        vec3 base=color*(cool+vec3(1.17,1.11,.99)*key);
        float rim=pow(1.-abs(n.z),5.)*smoothstep(.18,.35,facing);
        base+=vec3(.36,.52,.65)*rim;
        if(color.b>.88&&color.g>.71&&color.r<.32)base=vec3(.26,.9,1.35);
        pigment=mix(base+vec3(.003,.005,.013),vec3(.085,.124,.18),.42*smoothstep(3210.,4950.,-point.z));
        gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`
      varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <colorspace_fragment>
      }`
  });
  const night=0x192841,blue=0x284166,edge=0x839db7,silver=0xc0c9c6;
  const amber=0xc17a28,white=0xe5e3cf,glass=0x4999cb,carbon=0x122039;
  function model(name,capacity,build){
    const vertices=[],normals=[],colors=[],lights=[];
    function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      frame.position.set(x,y,z);frame.rotation.set(rx,ry,rz);frame.scale.set(w,h,d);
      frame.updateMatrix();normal.getNormalMatrix(frame.matrix);rgb.set(color);
      const p=geo.attributes.position,n=geo.attributes.normal,idx=geo.index;
      for(let i=0;i<(idx?idx.count:p.count);i++){
        const j=idx?idx.getX(i):i;
        vec.fromBufferAttribute(p,j).applyMatrix4(frame.matrix);
        vertices.push(vec.x,vec.y,vec.z);
        vec.fromBufferAttribute(n,j).applyNormalMatrix(normal);
        normals.push(vec.x,vec.y,vec.z);colors.push(rgb.r,rgb.g,rgb.b);
      }
    }
    const plate=(...v)=>add(box,...v),pod=(...v)=>add(tube,...v);
    function panel(x,y,z,w,h,damaged=false){
      plate(night,x,y,z,w+4,4,h+4);
      plate(damaged?0x473458:0x1c325a,x,y+2,z,w,2,h);
      plate(edge,x,y+3,z,2,2,h);
      for(let i=-2;i<=2;i++)plate(0x7289a7,x+w*i/5,y+3,z,1.12,1.8,h);
      for(const side of [-1,1])plate(blue,x,y+3,z+side*h*.22,w,1.9,1);
      for(const s of [-1,1]){
        plate(edge,x,y+2,z+s*h*.5,w+4,3,1.4);
        plate(silver,x+w*.5*s,y+2,z,2,2,h);
      }
      plate(edge,x,y-2,z,w+8,3,4);
    }
    build(plate,pod,panel,(...v)=>lights.push(v),add);
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    shape.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.InstancedMesh(shape,metal,capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.name=name;mesh.count=0;group.add(mesh);
    const data={mesh,lights};pieces.push(data);return data;
  }
  const array=model('Solar relay',42,(b,d,p,light)=>{
    b(night,0,0,0,163,4,6);
    for(const s of [-1,1]){
      p(58*s,0,0,70,39);
      b(amber,19*s,0,0,9,7,10);
      b(edge,0,0,s*19,15,16,7);
    }
    d(edge,0,0,0,26,36,26,PI/2);b(white,0,7,0,23,13,21);
    d(blue,0,13,0,16,9,16);d(silver,0,20,0,26,5,26,0,0,.34);
    b(amber,0,27,0,2,17,2);light(0,36,0,9,0);
  });
  const station=model('Equatorial terminal',12,(b,d,p,light)=>{
    b(night,0,0,0,66,20,306);
    for(const s of [-1,1]){
      b(silver,s*25,13,0,9,8,309);
      for(const h of [-1,1]){
        b(edge,111*h,0,s*92,198,8,8);
        p(127*h,0,s*92,139,61);
        b(amber,49*h,0,s*92,24,13,16);
        for(let i=0;i<7;i++){
          b(i===3?white:edge,(65+i*19)*h,5,s*92,1.4,3,58);
          b(blue,(65+i*19)*h,1,s*123,2.2,5,4);
        }
        b(silver,h*111,0,s*128,187,4,4);
        b(night,h*103,0,s*134,159,3,4);
        b(edge,32*h,6,s*75,5,6,89,.0,-.39*h*s);
        d(night,51*h,0,s*92,19,29,19,0,0,PI/2);
        d(silver,51*h,0,s*92,21,21,21,0,0,PI/2);
        d(amber,51*h,0,s*92,22,7,22,0,0,PI/2);
        b(night,201*h,0,s*92,6,10,72);
        light(202*h,6,s*119,8,1);
      }
      d(blue,s*34,0,0,32,119,32,PI/2);
      d(night,s*34,0,0,22,146,22,PI/2);
      for(let i=0;i<4;i++){
        b(night,s*28,19,s*(62+25*i),16,13,23);
        b(i%2?edge:silver,s*28,25,s*(62+25*i),17,5,21);
        b(blue,s*24,29,s*(62+25*i),3,4,18);
        b(silver,s*43,12,s*(62+25*i),5,8,17);
        light(s*38,22,s*(62+25*i),7,0);
      }
      d(edge,s*40,0,0,21,305,21,PI/2);
      d(white,s*40,0,s*100,24,73,24,PI/2);
      d(amber,s*40,0,s*107,25,13,25,PI/2);
      d(silver,s*34,0,0,35,83,35,PI/2);
      d(amber,s*34,0,s*23,36,11,36,PI/2);
      for(let j=-3;j<=3;j++)b(edge,s*29,5,j*40,18,10,10);
      d(night,0,0,s*145,58,28,58,PI/2);
      d(edge,0,0,s*161,47,11,47,PI/2);
      d(blue,0,0,s*167,29,7,29,PI/2);
      light(0,0,s*173,12,0);
    }
    d(edge,0,0,0,58,250,58,PI/2);
    for(let i=-3;i<=3;i++)d(i%2?blue:amber,0,0,i*36,60,7,60,PI/2);
    b(night,0,28,0,54,19,66);
    b(silver,0,43,0,47,14,49);b(blue,0,51,0,40,7,36);
    b(glass,0,54,0,36,4,33);
    d(white,0,60,0,23,8,23);
    b(night,0,79,0,5,52,5);d(silver,0,98,0,27,11,27);
    b(edge,0,117,0,2,35,2);light(0,138,0,14,0);
    for(const s of [-1,1]){
      b(edge,0,59,s*35,4,79,6);b(amber,0,92,s*35,6,10,6);
      b(blue,0,69,s*35,36,6,19);light(0,97,s*35,13,1);
    }
    for(const s of [-1,1]){
      b(edge,s*18,55,7,3,45,3);light(s*18,79,7,10,1);
    }
  });
  function wheel(ruin){
    return model(ruin?'Broken refinery':'Rotary dock',12,(b,d,p,light,add)=>{
      const body=ruin?0x554c57:silver,trim=ruin?0xc85425:amber;
      for(const side of [-1,1]){
        if(!ruin)add(ring,edge,0,side*11,0,119,119,119,PI/2);
        d(night,0,side*65,0,52,35,52);d(body,0,side*76,0,44,13,44);
        d(trim,0,side*58,0,54,7,54);
        light(0,side*85,0,14,ruin?1:0);
      }
      d(blue,0,0,0,34,125,34);
      d(body,0,0,0,71,27,71);
      for(let i=0;i<24;i++){
        if(ruin&&(i===3||i===4||i===5||i===17||i===18))continue;
        const a=i*PI/12,dx=sin(a),dz=cos(a);
        b(night,116*dx,0,116*dz,32,21,30,0,a);
        b(i%4===0?trim:body,119*dx,8,119*dz,26,12,22,0,a);
        b(ruin?trim:blue,125*dx,15,125*dz,21,4,7,0,a);
        if(i%3===0){
          b(edge,67*dx,0,67*dz,9,7,92,0,a);
          b(night,58*dx,4,58*dz,3,7,92,0,a);
          light(130*dx,17,130*dz,11,ruin?1:0);
        }
      }
      if(!ruin){
        for(const side of [-1,1]){
          b(blue,side*155,0,0,72,7,7);p(side*183,0,0,53,62);
        }
      }
    });
  }
  const port=wheel(false),wreck=wheel(true);
  const dock=model('Bifrost habitat',5,(b,d,p,light,add)=>{
    const hull=0x8894a1, active=0x87edff;
    for(const s of [-1,1]){
      add(ring,night,0,s*8,0,133,133,133,PI/2);
      add(ring,hull,0,s*9,0,126,126,126,PI/2);
      d(blue,0,s*40,0,34,88,34);d(edge,0,s*45,0,38,21,38);
      d(night,0,s*76,0,54,34,54);d(silver,0,s*82,0,57,15,57);
      d(amber,0,s*82,0,58,5,58);
      d(night,0,s*100,0,30,31,30);
      d(hull,0,s*114,0,23,19,23);d(white,0,s*124,0,30,4,30);
      b(edge,0,s*151,0,3,54,3);light(0,s*178,0,14,1);
      for(let j=0;j<4;j++){
        const a=j*PI/2,x=sin(a)*25,z=cos(a)*25;
        b(edge,x,s*112,z,7,44,9,0,a);b(amber,x,s*131,z,8,6,10,0,a);
        b(silver,x,s*141,z,2,24,2);light(x,s*154,z,9,0);
      }
    }
    d(night,0,0,0,80,37,80);d(silver,0,8,0,82,12,82);
    d(active,0,9,0,83,3,83);d(white,0,22,0,57,15,57);
    for(let j=0;j<12;j++){
      const a=j*PI/6,x=sin(a),z=cos(a);
      for(const s of [-1,1]){
        b(blue,x*29,s*77,z*29,9,31,6,0,a);
        b(j%3?silver:amber,x*30,s*80,z*30,7,17,6,0,a);
        b(edge,x*22,s*42,z*22,4,40,4,0,a);
        b(night,x*18,s*106,z*18,6,26,4,0,a);
        b(active,x*20,s*107,z*20,3,14,2,0,a);
      }
    }
    for(let j=0;j<48;j++){
      const a=j*PI/24,x=sin(a),z=cos(a);
      const block=(col,r,h,w,H,D,extra=0)=>b(col,x*r,h,z*r,w,H,D,0,a+extra);
      block(carbon,146,0,20,25,25);
      block(j%8===3?amber:j%3?edge:hull,144,12,17,15,30);
      block(j%6?white:0xcf472c,136,20,16,3,9);
      block(blue,149,20,16,4,8);
      block(carbon,147,21,12,3,5);
      block(night,157,3,18,14,9);block(active,162,6,15,2,2);
      block(night,127,6,16,9,6);block(active,123,6,12,2,3);
      block(silver,146,23,11,1,1);block(blue,154,23,4,3,3);
      if(j%4===2){
        block(night,161,14,8,18,10);
        block(amber,165,20,7,6,15);
        block(edge,173,19,5,4,11);light(178*x,20,178*z,8,1);
      }
      block(j%3?silver:hull,153,-8,17,7,17);
      if(j%2===0){
        block(silver,138,21,4,3,9);light(162*x,8,162*z,9,0);
      }
      if(j%8===0){
        block(night,85,0,9,8,94);block(edge,85,5,7,4,94);
        for(const s of [-1,1]){
          frame.rotation.set(.42*s,a,0,'YXZ');frame.rotation.reorder('XYZ');
          b(edge,x*81,22*s,z*81,3,4,105,frame.rotation.x,frame.rotation.y,frame.rotation.z);
          block(silver,86,6,4,6,96,s*.14);
          block(blue,176,0,14,12,44);
        }
        block(night,163,4,34,32,39);block(hull,167,13,24,22,38);
        block(amber,173,24,24,3,8);block(white,164,30,14,12,18);
        block(carbon,163,38,12,5,16);block(active,163,41,9,1,12);
        block(edge,160,44,3,43,4);light(x*160,66,z*160,15,1);
        block(white,185,0,14,13,39);block(0xc04627,193,1,15,14,6);
        block(blue,210,0,10,10,18);light(x*220,0,z*220,9,0);
      }
    }
  });
  const antenna=model('Navigation relay',64,(b,d,p,light)=>{
    d(blue,0,0,0,18,47,18);d(amber,0,1,0,22,11,22);d(edge,0,26,0,13,9,13);
    b(white,0,33,0,2,19,2);
    for(const s of [-1,1])b(silver,11*s,-9,0,5,25,5,0,0,s*.31);
    light(0,44,0,14,0);
  });
  const scrap=model('Tumbling armor',400,(b,d,p,light,add)=>{
    b(0x25334b,0,0,0,15,7,26);b(edge,0,4,-1,14,2,17);b(amber,-4,5,3,5,2,5);
    b(blue,0,0,15,8,4,11,.34,.24);
  });
  const stone=model('Fractured rock',340,(b,d,p,light,add)=>{
    add(rock,0x3c3944,0,0,0,15,12,17,.27,.32,.77);
    add(rock,0x635366,6,6,-6,7,10,10,.4,.61,0);
  });
  const count=1950;
  const points=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const glow=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  points.setAttribute('position',pos);points.setAttribute('light',glow);
  const lamps=new T.Points(points,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,
    vertexShader:`
      attribute vec3 light;
      varying vec3 tint;
      varying float intensity;
      void main(){
        tint=light.y<.5 ? vec3(.23,.76,1.) : light.y<1.5 ? vec3(1.,.48,.15) : vec3(.64,.85,1.);
        intensity=light.z;
        gl_PointSize=light.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float intensity;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float glow=max(.0,1.-r);
        float flare=exp(-abs(p.x*p.y)*65.)*glow*glow;
        gl_FragColor=vec4(tint+exp(-42.*r)*.84,intensity*(flare*.42+glow*glow*.25+exp(-19.*r)));
      }`
  }));
  lamps.name='Orbital glints';lamps.frustumCulled=false;group.add(lamps);
  const dust=new T.BufferGeometry();
  const drift=new T.BufferAttribute(new Float32Array(6*240),3).setUsage(T.DynamicDrawUsage);
  const tint=new T.BufferAttribute(new Float32Array(8*240),4);
  for(let i=0;i<240;i++){
    tint.setXYZW(2*i,.51,.8,1.,.45);
    tint.setXYZW(2*i+1,.25,.52,1.,0);
  }
  dust.setAttribute('position',drift);dust.setAttribute('color',tint);
  const streaks=new T.LineSegments(dust,new T.LineBasicMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexColors:true
  }));
  streaks.frustumCulled=false;streaks.name='Ice motes';group.add(streaks);
  let n=0,lastX=0,lastY=0,lastT=-1,speedX=0,speedY=0;
  function light(p,size,tone,k){
    if(n>=count)return;
    pos.setXYZ(n,p.x,p.y,p.z);glow.setXYZ(n,size,tone,k);n++;
  }
  function rnd(i){
    i=Math.imul(i^i>>>16,0x7feb352d);
    i=Math.imul(i^i>>>15,0x846ca68b);
    return ((i^i>>>16)>>>0)/4294967296;
  }
  function update(center,camera,age,sector,angle,scale){
    group.visible=sector>1;
    if(!group.visible)return;
    n=0;
    const rift=sector===3,x=(center.x-center.z)*A,y=(center.x+center.z)*A;
    const inv=1/max(.28,scale);
    for(const {mesh} of pieces)mesh.count=0;
    function put(item,east,south,h,k,yaw,tilt,roll,seed){
      const {mesh,lights}=item;
      if(mesh.count>=mesh.instanceMatrix.count)return;
      frame.position.set((east+south)*A,h,(south-east)*A);
      local.copy(frame.position).project(camera);
      const pad=k*(lights.length>1?313:lights.length?110:28)*scale;
      if(abs(local.x)>1+pad/800||abs(local.y)>1+pad/450||local.z>1||local.z< -1)return;
      frame.rotation.set(tilt,yaw,roll);frame.scale.setScalar(k);
      frame.updateMatrix();mesh.setMatrixAt(mesh.count++,frame.matrix);
      for(const [lx,ly,lz,size,tone] of lights){
        lamp.set(lx,ly,lz).applyMatrix4(frame.matrix);
        const glow=.76+.22*cos(age*3+seed+lx*.1);
        light(lamp,min(18,6+scale*size*k),tone,glow);
      }
    }
    // Orthographic projection needs explicit depth-dependent travel for distant layers.
    function grid(spacing,rate,offset,draw){
      const gx=(x-800)*rate,gy=(y-1300)*rate;
      const ix=floor(gx/spacing),iy=floor(gy/spacing);
      const span=ceil((1260*inv+990)/spacing);
      for(let a=ix-span;a<=ix+span;a++)for(let b=iy-span;b<=iy+span;b++){
        const id=Math.imul(a+117,534781)^Math.imul(b+379,331273)^offset;
        const east=x+a*spacing+(rnd(id)*.8-.4)*spacing-gx;
        const south=y+b*spacing+(rnd(id^9124)*.8-.4)*spacing-gy;
        draw(east,south,id,a,b);
      }
    }
    if(!rift){
      put(dock,2135,1570,-122,2.13,.05+age*.022,.16,.26,4371);
      put(station,-346,260,-47,1.18,1.31,.21,.37,1247);
    }
    grid(3170,.9,53,(u,v,i,a,b)=>{
      if(!rift&&!a&&!b)return;
      const spin=age*.044;
      put(rift?wreck:station,u,v,-182,rift?1.37:1.17,.30+spin*.2,.22,-.19,i);
      put(rift?wreck:port,u+1640,v+950,-125,.84,.55+spin,.37,.14,i+1);
    });
    grid(1120,.61,218,(u,v,i)=>{
      if(rnd(i^4873)>.54)return;
      put(array,u,v,-345,.58+.64*rnd(i^103),rnd(i^85)*6+.038*age,.26,.18*sin(i),i);
    });
    grid(1310,1.26,619,(u,v,i)=>{
      put(antenna,u,v,98,.63+.56*rnd(i^17),i*.037,.26,.54*cos(i),i);
    });
    grid(396,1.48,723,(u,v,i)=>{
      const r=rnd(i^539),k=.18+r*r*(rift?1.5:.96);
      put(rift&&rnd(i^911)>.28?stone:scrap,u,v,7+173*rnd(i^322),k,i+.31*age,.23*age,.56*i-.48*age,i);
      if(!rift||r<.57)return;
      for(let j=0;j<3;j++){
        const dir=i+j*1.8,drift=49+47*j;
        put(stone,u+cos(dir)*drift,v+sin(dir)*drift,20+72*j,k*(.49-.12*j),i+.38*age,dir,.1*age,i);
      }
    });
    const dt=age-lastT;
    if(dt>0&&dt<.2){
      const blend=1-Math.exp(-dt*6);
      speedX+=((x-lastX)/dt-speedX)*blend;
      speedY+=((y-lastY)/dt-speedY)*blend;
    }else if(dt!==0)speedX=speedY=0;
    lastX=x;lastY=y;lastT=age;
    let m=0;
    const duration=min(.099,54/max(1,Math.hypot(speedX,speedY)));
    grid(337,2.26,81,(u,v,i)=>{
      vec.set((u+v)*A,40+175*rnd(i^615),(v-u)*A);
      local.copy(vec).project(camera);
      if(abs(local.x)>1.06||abs(local.y)>1.11||local.z>1||m>=drift.count)return;
      const k=rnd(i^1931), trail=k*k*duration;
      light(vec,1.6+k*2.5,2,.44+.26*sin(age+i));
      drift.setXYZ(m++,vec.x,vec.y,vec.z);
      drift.setXYZ(m++,vec.x+(speedX+speedY)*A*trail,vec.y,vec.z+(speedY-speedX)*A*trail);
    });
    dust.setDrawRange(0,m);
    drift.clearUpdateRanges();drift.addUpdateRange(0,m*3);drift.needsUpdate=true;
    grid(186,.34,951,(u,v,i)=>{
      vec.set((u+v)*A,-430+182*rnd(i^734),(v-u)*A);
      local.copy(vec).project(camera);
      if(abs(local.x)>1.015||abs(local.y)>1.015||local.z>1)return;
      const k=rnd(i^1239);
      light(vec,1.8+k*k*3.9,2,.23+.23*k+.15*sin(age*1.32+i));
    });
    for(const {mesh} of pieces){
      mesh.visible=mesh.count>0;
      if(!mesh.count)continue;
      mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,16*mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
    }
    points.setDrawRange(0,n);
    for(const data of [pos,glow]){
      data.clearUpdateRanges();data.addUpdateRange(0,n*3);data.needsUpdate=true;
    }
  }
  function sunrise(c,sky,t,vx,vy,angle,zoom){
    const offset=Math.tanh(vy/2030), z=Math.tanh((zoom-.47)*2);
    const r=2620+490*z,x=1370-vx*.101+130*sin(angle),y=r+116-159*offset-z*75;
    const sx=x-283+68*cos(angle),sy=y-Math.sqrt(r*r-(x-sx)**2)-5;
    const wash=(v,h,w,stops)=>{
      const g=c.createRadialGradient(v,h,0,v,h,w);
      for(const [k,rgb] of stops)g.addColorStop(k,rgb);
      c.fillStyle=g;c.fillRect(v-w,h-w,w*2,w*2);
    };
    c.save();
    c.fillStyle='#050815ad';c.fillRect(0,0,1600,900);
    wash(x,y,r+268,[[0,'#134581'],[.87,'#134581'],[.91,'#0b4389b8'],[1,'#02164300']]);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<15;i++){
      const u=(2370*rnd(i+81)+1900-vx*.061)%1900-150;
      const v=(625*rnd(i+843)+940-vy*.04)%940;
      const w=(7+12*rnd(i+32))*(1+.16*sin(2*t+i));
      wash(u,v,w,[[0,'#c5edffdd'],[.17,'#77bbff40'],[1,'#619dff00']]);
      c.fillStyle='#cde7ff81';c.fillRect(u-.7,v-w*.69,1.4,w*1.38);c.fillRect(u-w,v-.7,w*2,1.4);
    }
    for(let i=0;i<4;i++){
      const phase=(t*.034+1+i*.291)%1;
      const px=phase*2240-230-vx*.073, py=428*rnd(i+927)-px*.28-vy*.036;
      const length=67+108*rnd(i+93), trail=c.createLinearGradient(px,py,px-length,py);
      trail.addColorStop(0,'#c2ebff94');trail.addColorStop(1,'#699eff00');
      c.beginPath();c.moveTo(px,py);c.lineTo(px-length,py+length*.28);
      c.lineWidth=1.3;c.strokeStyle=trail;c.stroke();
      wash(px,py,7,[[0,'#ffffffe2'],[1,'#7accff00']]);
    }
    c.globalCompositeOperation='source-over';
    sky.draw(c,1600,900,142+t*.13+vx*.007,-11-vy*.005,r,x,y,t);
    const zone=c.createRadialGradient(x,y,r-856,x,y,r+124);
    for(const [k,v] of [[0,'#04122d91'],[.42,'#07173361'],[.71,'#1f407320'],[.82,'#68bafa30'],[.867,'#b2f4ff73'],[.873,'#efffffdf'],[.882,'#55aaff50'],[.91,'#439aff18'],[1,'#0066ff00']])zone.addColorStop(k,v);
    c.fillStyle=zone;c.fillRect(0,0,1600,900);
    c.globalCompositeOperation='lighter';
    c.strokeStyle='#d2efff46';c.lineWidth=1.35;
    for(const k of [16,24,45]){
      c.beginPath();c.arc(x,y,r+k,-2.18+.05*sin(t*.047+k),-1.79+.04*sin(t*.054+k));c.stroke();
    }
    wash(sx,sy,432,[[0,'#ffbc86a0'],[.2,'#ff986640'],[.48,'#f8af9c20'],[1,'#ff8b6100']]);
    wash(sx,sy,64,[[0,'#ffffef'],[.32,'#ffefa27a'],[1,'#ffac6600']]);
    c.translate(sx,sy);
    for(const [a,w,h,col] of [[-.082,590,4,'#fff3bcad'],[0,413,20,'#ffa96038'],[.85,143,2,'#ffb05e44'],[-1.25,204,4,'#ffebcc48']]){
      c.save();c.rotate(a);c.scale(1,h/w);
      wash(0,0,w,[[0,col],[1,'#ffc77800']]);c.restore();
    }
    c.restore();
  }
  function fracture(c,t,vx,vy){
    c.save();c.translate(1260-vx*.099,214-vy*.085);c.rotate(-.38);
    c.globalCompositeOperation='lighter';
    c.save();c.scale(825,164);
    const glow=c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,'#ff733b79');glow.addColorStop(.36,'#ff573526');
    glow.addColorStop(.68,'#a6448a19');glow.addColorStop(1,'#240c4200');
    c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
    const ridge=(u,k)=>sin(u*.019+t*.07+k)*7+sin(u*.05-t*.12+k)*3.5+12*sin(.011*u+k);
    for(let i=0;i<14;i++){
      const k=.36*i,offset=(rnd(i+38)-.5)*107;
      const length=140+rnd(i+32)*460;
      const start=-length*(.26+.76*rnd(i+47));
      c.beginPath();
      for(let j=0;j<=20;j++){
        const u=start+length*j/20;
        c.lineTo(u,ridge(u,k)+offset);
      }
      for(let j=20;j>=0;j--){
        const u=start+length*j/20;
        c.lineTo(u,ridge(u,k)+offset+sin(j*.157)*(.5+rnd(i+74)*4));
      }
      c.fillStyle=i%4?'#ff623c33':'#ffbe9077';c.fill();
    }
    for(let i=0;i<135;i++){
      const u=(rnd(i+1)*1160+t*1.7)%1160-580;
      const y=ridge(u,0)+(rnd(i+43)-.5)*156;
      c.globalAlpha=(1-Math.abs(u)/580)*(.42+.27*sin(t*.81+i*2.5));
      c.fillStyle=i%4?'#ff714a':'#ffd49a';c.fillRect(u,y,2+13*rnd(i+72)**5,1.3);
    }
    c.restore();
  }
  return {update,sunrise,fracture};
}
