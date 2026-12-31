function makeOrbit(T,scene){
  const {PI,cos,sin,abs,floor,ceil,min,max,SQRT1_2:A}=Math;
  const group=new T.Group();
  group.name='Orbital landmarks';group.visible=false;scene.add(group);
  const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10);
  const ring=new T.TorusGeometry(1,.033,5,48),rock=new T.IcosahedronGeometry(1,0);
  const pieces=[],frame=new T.Object3D(),normal=new T.Matrix3();
  const vec=new T.Vector3(),local=new T.Vector3(),lamp=new T.Vector3(),rgb=new T.Color();
  const metal=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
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
      plate(damaged?0x473458:0x223e80,x,y+2,z,w,2,h);
      plate(edge,x,y+3,z,2,2,h);
      for(let i=-2;i<=2;i++)plate(0x7289a7,x+w*i/5,y+3,z,1.12,1.8,h);
      for(const side of [-1,1])plate(blue,x,y+3,z+side*h*.22,w,1.9,1);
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
        b(night,201*h,0,s*92,6,10,72);
        light(202*h,6,s*119,8,1);
      }
      d(blue,s*34,0,0,32,119,32,PI/2);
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
        gl_FragColor=vec4(tint+exp(-42.*r)*.84,intensity*(glow*glow*.44+exp(-19.*r)));
      }`
  }));
  lamps.name='Orbital glints';lamps.frustumCulled=false;group.add(lamps);
  let n=0;
  function light(p,size,tone,k){
    if(n>=count)return;
    pos.setXYZ(n,p.x,p.y,p.z);glow.setXYZ(n,size,tone,k);n++;
  }
  const rnd=i=>((Math.imul((i^i>>>15),0x45d9f3b)>>>0)/4294967296);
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
      const pad=k*(lights.length>1?245:lights.length?110:28)*scale;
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
    grid(2260,1,53,(u,v,i,a,b)=>{
      const spin=age*.047;
      put(rift?wreck:station,u-854,v-1480,-182,rift?1.07:.91,.30+spin*.2,.22,-.19,i);
      put(rift?wreck:port,u+498,v+138,-32,.65,.55+spin,.37,.14,i+1);
    });
    grid(896,.77,218,(u,v,i)=>{
      if(rnd(i^4873)>.63)return;
      put(array,u,v,-345,.49+.46*rnd(i^103),rnd(i^85)*6+.038*age,.26,.18*sin(i),i);
    });
    grid(1090,1,619,(u,v,i)=>{
      put(antenna,u,v,98,.63+.56*rnd(i^17),i*.037,.26,.54*cos(i),i);
    });
    grid(419,.96,723,(u,v,i)=>{
      const r=rnd(i^539),k=.18+r*r*(rift?1.5:.75);
      put(rift&&rnd(i^911)>.28?stone:scrap,u,v,7+173*rnd(i^322),k,i+.31*age,.23*age,.56*i-.48*age,i);
      if(!rift||r<.57)return;
      for(let j=0;j<3;j++){
        const dir=i+j*1.8,drift=49+47*j;
        put(stone,u+cos(dir)*drift,v+sin(dir)*drift,20+72*j,k*(.49-.12*j),i+.38*age,dir,.1*age,i);
      }
    });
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
  return {update};
}
