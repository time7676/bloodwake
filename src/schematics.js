function makeSchematics(T,renderer,ships) {
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-550,550,270,-270,.01,5000);
  const V=T.Vector3,pi=Math.PI,unit=new T.Matrix4(),matrix=new T.Matrix4(),normal=new T.Matrix3();
  const p=new V(),n=new V(),rotation=new T.Quaternion(),angle=new T.Euler(),scale=new V();
  const hulls=[],modules=[],shapes=new Map(),edgeCache=new WeakMap();
  const stations=[
    [0,0,-226],[0,25,96],[19,13,10],[-42,-4,-48],[6,24,-87],
    [0,4,179],[-16,4,-155],[-30,25,42]
  ];
  function primitive(name) {
    if(!shapes.has(name)){
      const shape=name==='box'?new T.BoxGeometry():name==='cone'?new T.CylinderGeometry(.045,.5,1,12):
        name==='sphere'?new T.IcosahedronGeometry(.5,1):name==='ring'?new T.TorusGeometry(.45,.05,6,24):
        new T.CylinderGeometry(.5,.5,1,16);
      shapes.set(name,shape);
    }
    return shapes.get(name);
  }
  function builder(){
    const solid=[],light=[],lines=[],bright=[];
    function append(geo,mat,style,exterior=false) {
      const vert=geo.attributes.position,norm=geo.attributes.normal,count=geo.index?.count||vert.count;
      normal.getNormalMatrix(mat);
      for(let i=0;i<count;i++) {
        const idx=geo.index?geo.index.getX(i):i;
        p.fromBufferAttribute(vert,idx).applyMatrix4(mat);
        solid.push(p.x,p.y,p.z);
        if(norm)n.fromBufferAttribute(norm,idx).applyNormalMatrix(normal);else n.set(0,1,0);
        const shade=Math.max(.04,.4+.29*n.y-.15*n.x-.09*n.z);
        let k=[.23,.48,.91,1.4][style];
        if(exterior&&style!==3&&geo.attributes.color)k=.3+.82*geo.attributes.color.getX(idx);
        const f=style===3?1.36:k*shade;
        light.push(f,f,f);
      }
      if(exterior&&style===3)return;
      if(!edgeCache.has(geo)){
        const edge=new T.EdgesGeometry(geo,exterior?31:20);
        edgeCache.set(geo,edge.attributes.position);
        edge.dispose();
      }
      const edge=edgeCache.get(geo),dst=style>=2?bright:lines;
      for(let i=0;i<edge.count;i+=2){
        p.fromBufferAttribute(edge,i).applyMatrix4(mat);
        if(exterior){
          const dx=edge.getX(i)-edge.getX(i+1),dy=edge.getY(i)-edge.getY(i+1),dz=edge.getZ(i)-edge.getZ(i+1);
          if(dx*dx+dy*dy+dz*dz<3.5)continue;
        }
        dst.push(p.x,p.y,p.z);
        p.fromBufferAttribute(edge,i+1).applyMatrix4(mat);
        dst.push(p.x,p.y,p.z);
      }
    }
    function piece(name,i,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
      rotation.setFromEuler(angle.set(rx,ry,rz));
      matrix.compose(p.set(x,y,z),rotation,scale.set(w,h,d));
      append(primitive(name),matrix,i);
    }
    const box=(...args)=>piece('box',...args);
    const tube=(i,x,y,z,d,l,pitch=pi/2,roll=0)=>piece('tube',i,x,y,z,d,l,d,pitch,0,roll);
    const band=(i,x,y,z,d)=>piece('ring',i,x,y,z,d,d,d);
    function finish(){
      const g=new T.Group();
      function geometry(data){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
        return geo;
      }
      const geo=geometry(solid);
      geo.setAttribute('color',new T.Float32BufferAttribute(light,3));

      const fill=new T.MeshBasicMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,toneMapped:false});
      const thin=new T.LineBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});
      const strong=thin.clone();
      const surface=new T.Mesh(geo,fill),wire=new T.LineSegments(geometry(lines),thin);
      const trim=new T.LineSegments(geometry(bright),strong);
      g.add(surface,wire,trim);

      function style(face,stroke,trimColor,strength=1,ghost=false){
        fill.color.set(face);thin.color.set(stroke);strong.color.set(trimColor);
        thin.opacity=strength;strong.opacity=Math.min(1,strength*1.33);
        if(fill.transparent!==ghost){
          fill.transparent=ghost;
          fill.depthWrite=!ghost;
          fill.needsUpdate=true;
        }
        fill.opacity=ghost?.036:1;
        thin.depthTest=strong.depthTest=!ghost;
        surface.renderOrder=ghost?3:0;
        wire.renderOrder=ghost?4:1;
        trim.renderOrder=ghost?5:2;
      }
      return {g,style};
    }
    return {append,piece,box,tube,band,finish};
  }
  function vessel(hull){
    if(hulls[hull])return hulls[hull];
    const kit=builder(),deck=[builder(),builder()];
    function scan(obj,parent,layer) {
      const local=new T.Matrix4().compose(obj.position,obj.quaternion,obj.scale);
      local.premultiply(parent);
      if(obj.isMesh&&obj.geometry.type==='BufferGeometry')
        layer.append(obj.geometry,local,obj.material.isMeshBasicMaterial?3:1,true);
      for(const child of obj.children)scan(child,local,layer);
    }
    for(const body of ships[hull].root.children){
      for(const child of body.children){
        const inset=child.isGroup&&child.position.y>0&&child.position.y<80;
        scan(child,unit,inset?deck[Number(child.position.z>0)]:kit);
      }
    }
    const base=kit.finish(),mounts=deck.map(m=>m.finish());
    for(const battery of mounts)base.g.add(battery.g);
    function style(...args){
      base.style(...args);
      for(const battery of mounts)battery.style(...args);
    }
    function actuate(motion){
      mounts.forEach((battery,i)=>battery.g.position.y=motion?42*motion.stroke(i*.075-.035):0);
    }
    return hulls[hull]={g:base.g,style,actuate};
  }
  function component(id,variant=0) {
    const key=id*4+variant;
    if(modules[key])return modules[key];
    const base=builder(),parts=[];
    let active=base;
    function slide(x,y,z,phase=0){
      active=builder();
      parts.push({mesh:active,offset:new V(x,y,z),phase});
    }
    const box=(...a)=>active.box(...a),tube=(...a)=>active.tube(...a);
    const piece=(...a)=>active.piece(...a),band=(...a)=>active.band(...a);
    const sides=[-1,1];
    const drum=(x,y,z,d,h,i=1)=>tube(i,x,y,z,d,h,0);
    const screw=(x,y,z)=>drum(x,y,z,.94,.46,2);
    function panel(x,y,z,w,d){
      box(1,x,y,z,w,.61,d);
      for(const s of sides)for(const k of sides)screw(x+s*(w/2-1),y+.45,z+k*(d/2-1));
    }
    function casing(w,h,d,y=0,z=0) {
      box(0,0,y,z,w,h,d);
      for(const k of sides) {
        box(1,k*w*.48,y,z,2,h*.86,d-2);
        box(2,k*w*.51,y-h*.31,z,.6,.72,d*.83);
        for(let j=-3;j<=3;j++)box(0,k*(w*.5+1.04),y+1,z+j*d*.096,.67,h*.42,d*.042,.24);
        panel(k*w*.235,y+h*.5+.4,z,w*.4,d*.79);
      }
    }
    function barrel(x,y,z,length,r) {
      slide(x*.67,3,11-Math.abs(x)*.35,x*.004);
      tube(0,x,y,z+length*.45,r*1.44,length*.9);
      tube(1,x,y,z+length*.55,r,length*.91);
      for(let i=0;i<4;i++)tube(i===2?2:1,x,y,z+length*(.08+i*.098),r*1.58,.075*length);
      tube(1,x,y,z+length*.93,r*1.29,.14*length);
      tube(0,x,y,z+length+.1,r*.92,.32);
      band(2,x,y,z+length+.32,r*1.08);
      if(variant===1)for(const q of [.68,.74,.8])tube(2,x,y,z+length*q,r*1.85,length*.055);
      if(variant===2)for(const k of sides)box(3,x+k*r*.73,y,z+length*.64,.36,.95,length*.4);
      if(variant===3)for(let j=0;j<6;j++)band(j%2?3:2,x,y,z+length*(.58+j*.051),r*1.96);
      for(const k of sides)box(2,x+k*r*.67,y,z+length*.55,.42,.55,length*.68);
    }
    function turret(r,count) {
      drum(0,-10,0,r*1.75,5,0);
      drum(0,-7,0,r*2,2.7,1);
      drum(0,-5,0,r*1.8,2,2);
      for(let j=0;j<24;j++) {
        const a=j*pi/12;
        box(j%3?1:2,Math.sin(a)*r*.93,-7,Math.cos(a)*r*.93,1,3,2,0,a);
      }
      slide(0,4.5,0,-.06);
      casing(r*1.57,13,23,2,-1);
      for(const s of sides) {
        box(1,r*.84*s,2,-2,5,13,22,0,0,-s*.39);
        tube(0,r*.92*s,2,1,9,5,0,pi*.5);
        tube(2,(r*.92+2.7)*s,2,1,6,1,0,pi*.5);
        for(let j=0;j<3;j++)box(1,r*.38*s,9,-7+j*4,9,1.1,3.6);
        for(let j=-2;j<=2;j++)box(0,r*.42*s,9.68,j*1.45-3,r*.37,.25,.58);
        for(let j=0;j<10;j++){
          const a=j*pi/5;
          tube(2,s*(r*.92+2.7),2+3.68*Math.cos(a),1+3.68*Math.sin(a),.65,.8,0,pi*.5);
        }
      }
      box(0,0,10,-5,9,3,6);
      box(3,0,10,-1.8,7,1,.4);
      for(let i=0;i<count;i++)barrel((i-(count-1)*.5)*8.35,2,8,count===3?46:26,count===3?4.8:3.8);
    }
    if(id===0){
      for(const k of [-1,0,1]){
        const x=25*k;
        if(k!==0)slide(6*k,0,-4,k*.035);else active=base;
        tube(0,x,0,0,23,47);
        for(let j=0;j<7;j++)tube(j===3?3:1,x,0,-19+5*j,24-j*.4,3);
        tube(2,x,0,-24,21,2);
        tube(0,x,0,-25,17,2);
        band(3,x,0,-26.2,14);
        band(2,x,0,-26.6,9);
        for(const s of sides)box(2,x+s*10,1,0,2,2,47);
      }
    }
    if(id===1)turret(20,3);
    if(id===2){
      casing(36,7,41,-9);
      for(const k of sides){
        slide(k*6,0,0,-.045);
        box(1,k*17,2,-1,2,18,40);
        box(2,k*17,12,-1,2,1,41);
        for(let j=0;j<5;j++)box(2,k*18,1,j*7-15,1,14,1);
      }
      for(let a=-1;a<=1;a++)for(let j=0;j<4;j++){
        const x=a*10,z=(j-1.5)*9;
        active=base;
        drum(x,1,z,8.6,17,0);
        drum(x,10,z,8.9,1.7,2);
        drum(x,11,z,7,1,0);
        const y=j===0&&a===0?14:3;
        if(y===14)slide(0,9,0,.028);
        if(variant===2&&j===3)slide(0,5,0,a*.055);
        if(variant===1)drum(x,12.5,z,8.3,2,2);
        if(variant===3)drum(x,12,z,7.3,1,3);
        drum(x,y+8,z,5.8,y*2+3,1);
        drum(x,y*2+9,z,6,1,3);
        if(y===14){
          for(let j=0;j<3;j++)drum(x,19+j*5,z,6.2,1,j===2?3:2);
          for(let s of sides){
            box(2,x+3.3*s,15,z,2.3,6,.48,0,0,.24*s);
            box(2,x,15,z+3.3*s,.48,6,2.3,-.24*s);
          }
        }
        piece('cone',2,x,y*2+13,z,6,7,6);
      }
    }
    if(id===3){
      casing(31,11,28,0,-12);
      for(const s of sides)for(const k of sides){
        const x=s*7,y=6*k;
        slide(3*s,3.5*k,6,(2*s+k)*.018);
        tube(1,x,y,0,11.5,49);
        for(let j=-2;j<=2;j++)tube(j===1?2:0,x,y,j*10,12.7,2);
        tube(0,x,y,24.6,10,1);
        band(2,x,y,25,10.3);
        if(variant===1)tube(2,x,y,19,14.25,8);
        if(variant===2)for(let j=0;j<4;j++)band(2,x,y,22-j*4,13.6);
        if(variant===3)for(let j=0;j<3;j++)band(3,x,y,24-j*2,12.4);
        piece('sphere',2,x,y,25.1,6.5,6.5,9);
        tube(1,x+s*5.5,y+k*4,-5,1.6,40);
      }
      active=base;
      for(const s of sides)box(2,s*14,0,0,1,4,46);
    }
    if(id===4){
      drum(0,-11,0,35,6,0);
      drum(0,-7,0,31,3,2);
      drum(0,3,0,14,24,1);
      for(let j=0;j<6;j++){
        const a=j*pi/3;
        const x=Math.sin(a),z=Math.cos(a);
        slide(x*5,2,z*5,(j-3)*.015);
        box(0,x*13,2,z*13,4,20,4,0,a);
        box(2,x*14,7,z*14,2,19,3,0,a);
        box(1,x*12,17,z*12,3,5,7,0,a);
        piece('cone',3,x*10.3,21,z*10.3,2.8,8,2.8);
      }
      active=base;
      for(let j=0;j<8;j++)drum(0,-4+2.7*j,0,20,1.6,j%3?1:3);
      slide(0,8,0,.055);
      if(variant===1)drum(0,11,0,24,3,2);
      if(variant===2)for(let j=-1;j<=1;j++)drum(0,13+2*j,0,20,1,2);
      if(variant===3)piece('ring',3,0,21,0,31,31,31,pi*.5);
      piece('sphere',3,0,21,0,12,12,12);
      for(let j=0;j<3;j++)piece('ring',2,0,21,0,22,22,22,0,j*pi/3,.2);
    }
    if(id===5){
      casing(19,12,27,0,-13);
      for(const s of sides){
        slide(s*6,1.5,-4*s,.04*s);
        if(variant===1)box(2,s*8,0,36,5,15,12);
        if(variant===2)for(let j=0;j<5;j++)box(2,s*9,4,1+j*7,6,2,3,0,0,s*.5);
        if(variant===3)for(let j=0;j<6;j++)box(3,s*7,0,8+j*5,10,13,1);
        box(1,6*s,0,15,5,11,62);
        box(3,3.4*s,0,16,.75,3,61);
        box(2,s*5.5,5.6,15,1.2,1,60);
        for(let j=0;j<12;j++){
          const z=-8+j*4.4;
          box(j%3?0:2,8*s,.5,z,4,12,2);
          tube(1,s*7,0,z,2.5,14,0);
        }
        tube(1,s*9,-6,7,3,49);
        box(0,s*7,0,45,6,15,6);
        box(2,s*7,0,48,4,10,.6);
      }
      active=base;
      panel(0,7,-16,16,13);
      for(let j=-4;j<=4;j++)box(j%2?2:0,j*1.41,7.43,-16,.82,.52,7);
      for(const k of sides)for(let j=0;j<4;j++)box(1,k*10.21,j*2.5-3.8,45,.45,1.1,5);
    }
    if(id===6){
      box(0,0,-8,0,52,4,52);
      for(let i=-2;i<=2;i++){
        box(1,i*10,-5,0,9.7,1.7,51);
        box(2,i*10+4,-4,0,.43,.5,48);
      }
      for(const s of sides){
        active=base;
        box(1,s*25,0,0,3,17,53);
        for(let j=-3;j<=3;j++){
          box(0,s*25,1,j*8,6,21,2);
          box(2,s*25,11,j*8,8,1,2);
          box(3,s*23,6,j*8,1,2,5);
        }
        box(1,s*21,11,0,9,2,54);
        for(const z of [-14,9]){
          slide(s*2,z<0?7:11,6,s*.02+z*.002);
          const x=s*10;
          piece('cone',2,x,-.5,z,5,22,5,pi/2);
          for(const k of sides){
            box(1,x+k*4,0,z-2,8,.8,5,0,k*.55);
            tube(1,x+k*2,-.6,z-5,2,10);
            box(2,x+k*2,2,z-7,.6,4,3);
          }
          piece('sphere',3,x,1,z+1,2.3,2.6,6);
        }
      }
      active=base;
      box(1,0,3,-25,46,15,2);
      box(3,0,6,-23,32,1,1);
    }
    if(id===7)turret(13,2);
    const assembly=base.finish();
    for(const part of parts){
      part.mesh=part.mesh.finish();
      assembly.g.add(part.mesh.g);
    }
    function style(...args){
      assembly.style(...args);
      for(const part of parts)part.mesh.style(...args);
    }
    function actuate(motion){
      for(const part of parts){
        const travel=motion?motion.stroke(part.phase):0;
        part.mesh.g.position.copy(part.offset).multiplyScalar(travel);
      }
    }
    return modules[key]={g:assembly.g,style,actuate};
  }
  function framework(){
    const {box,tube,finish}=builder();
    for(let i=0;i<14;i++){
      const z=i*35-230,w=52-Math.max(0,z-10)*.16;
      box(0,0,-21,z,w*2,2,2);
      for(const s of [-1,1]){
        box(0,s*w,-7,z,1.6,28,2);
        box(0,s*(w-3),9,z,1.5,9,1.5,0,0,s*.61);
        box(1,s*(w-5),-20,z,2,2,35,0,z>12?-.16*s:0);
        box(1,s*(w-3),4,z,1.4,1.4,35,0,z>12?-.16*s:0);
      }
    }
    for(const k of [-1,1]){
      tube(1,12*k,-17,-2,3,472);
      tube(2,22*k,-10,-50,1.5,350);
      for(let i=0;i<15;i++)tube(1,12*k,-17,i*32-226,5,5);
    }
    return finish();
  }
  let frame;
  const size=new T.Vector2(),buf=new T.Vector2(),viewport=new T.Vector4(),scissor=new T.Vector4(),clear=new T.Color();
  function paint(canvas){
    const w=canvas.width,h=canvas.height;
    const ratio=renderer.getPixelRatio(),alpha=renderer.getClearAlpha();
    const target=renderer.getRenderTarget(),auto=renderer.autoClear,scissorTest=renderer.getScissorTest();
    renderer.getSize(size);renderer.getDrawingBufferSize(buf);
    renderer.getClearColor(clear);renderer.getViewport(viewport);renderer.getScissor(scissor);
    const resize=buf.x<w||buf.y<h;
    try{
      renderer.setRenderTarget(null);
      if(resize)renderer.setSize(Math.ceil(w/ratio),Math.ceil(h/ratio),false);
      renderer.autoClear=true;
      renderer.setClearColor(0,0);
      renderer.setViewport(0,0,w/ratio,h/ratio);
      renderer.setScissor(0,0,w/ratio,h/ratio);
      renderer.setScissorTest(true);
      renderer.render(scene,camera);
      const ctx=canvas.getContext('2d');
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(renderer.domElement,0,renderer.domElement.height-h,w,h,0,0,w,h);
      ctx.restore();
    } finally {
      if(resize)renderer.setSize(size.x,size.y,false);
      renderer.autoClear=auto;
      renderer.setClearColor(clear,alpha);
      renderer.setViewport(viewport);renderer.setScissor(scissor);
      renderer.setScissorTest(scissorTest);
      renderer.setRenderTarget(target);
    }
  }
  function draw(canvas,hull=0,system=0,health=[],yaw=0,cutaway=true,variant=0,motion=null){
    scene.clear();
    const isShip=cutaway||system===0;
    const accent=[0x72edff,0xffbb61,0x97ffbd,0xe493ff][variant]||0x72edff;
    if(isShip){
      const shell=vessel(ships[hull]?hull:hull%3);
      shell.actuate(!cutaway?motion:null);
      if(cutaway)shell.style(0x20769f,0x73d9ff,0x8cddff,.187,true);
      else shell.style(0x539fba,0x9aeaff,accent,.77);
      scene.add(shell.g);
    }
    if(cutaway){
      frame??=framework();
      frame.style(0x286485,0x58b1d7,0x5dcde8,.51);
      scene.add(frame.g);
    }
    const pins=stations.map(([x,y,z],i)=>{
      if(!cutaway&&(system===0||system!==i))return new V(x,y,z);
      const {g,style,actuate}=component(i,i===system?variant:0);
      actuate(i===system?motion:null);
      if(hull%3===1&&i===3)x=-50;
      if(hull%3===2&&i===6)x=-29;
      if(hull%3===2&&i===5)x=-23;
      g.position.set(x,y,z);
      if(!cutaway)style(0x428db1,0xd8faff,accent,.84);
      else if(i===system)style(0xf59222,0xffdf7d,0xfff3ab,.91);
      else if(health[i]<35)style(0xe43220,0xff553f,0xff9081,.84);
      else if(health[i]<85)style(0xb3550b,0xff963a,0xffc676,.83);
      else style(0x1f739e,0x81edff,0xd1f9ff,.74);
      scene.add(g);
      return new V(x,y,z);
    });
    const heading=(isShip?.39:system===6?-.95:-.52)+yaw;
    const direction=new V(-Math.cos(heading),cutaway?.79:system===6?1.05:.66,-Math.sin(heading)).normalize();
    const right=new V().crossVectors(camera.up,direction).normalize();
    const top=new V().crossVectors(direction,right);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    function measure(g,ox,oy) {
      const points=g.children[0].geometry.attributes.position.array;
      for(let i=0;i<points.length;i+=3){
        const x=points[i]*right.x+points[i+2]*right.z+ox;
        const y=points[i]*top.x+points[i+1]*top.y+points[i+2]*top.z+oy;
        x0=Math.min(x0,x);x1=Math.max(x1,x);
        y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
    }
    for(const g of scene.children) {
      const ox=g.position.dot(right),oy=g.position.dot(top);
      measure(g,ox,oy);
      for(const child of g.children)if(child.isGroup)measure(child,ox,oy);
    }
    const center=right.clone().multiplyScalar((x0+x1)*.5).addScaledVector(top,(y0+y1)*.5);
    camera.position.copy(center).addScaledVector(direction,1200);
    camera.lookAt(center);
    const spread=motion?.spread||0;
    camera.zoom=Math.min(1020/(x1-x0),475/(y1-y0))*(1-spread*(isShip?.055:.233));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    paint(canvas);
    const project=v=>{
      v.project(camera);
      return [(1+v.x)*550,(1-v.y)*270];
    };
    const points=pins.map(v=>project(v.clone()));
    if(motion){
      const origin=pins[system];
      if(isShip&&system===0){
        motion.joints=[-1,1].flatMap(side=>[-155,-36,112].map(z=>project(new V(side*47,21,z))));
      }else{
        const sites=[
          [],[[-8,2,12],[0,2,12],[8,2,12]],[[-16,7,0],[16,7,0],[0,11,-13]],
          [[-7,6,4],[-7,-6,4],[7,6,4],[7,-6,4]],[[0,20,0],[-11,4,0],[11,4,0]],
          [[-6,3,-1],[6,3,-1],[-6,3,40],[6,3,40]],[[-11,0,7],[11,0,7],[-11,0,-12],[11,0,-12]],
          [[-4,2,10],[4,2,10]]
        ];
        motion.joints=sites[system].map(v=>project(new V(...v).add(origin)));
      }
    }
    return points;
  }
  return {draw};
}
