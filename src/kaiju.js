function makeKaiju(THREE,form=0) {
  const ice=form===1,blade=form===2;
  const T = THREE, V = T.Vector3, PI = Math.PI, tau = PI*2;
  const root = new T.Group();
  const joint = (parent,x,y,z) => {
    const g = new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  };
  const abyss = ice?0x111529:blade?0x200e24:0x18132d, stone = ice?0x303649:blade?0x422038:0x352746, basalt = ice?0x697e98:blade?0x87474d:0x5b4d78, slate = ice?0xd2e7ed:blade?0xedb092:0x867999,
    bone = 0xffe4b7, tooth = 0xfff5d0, rootBone = 0xcf9e77,
    magma = ice?0x01cbfb:blade?0xf50d4c:0xff3c06, amber = ice?0x85faff:blade?0xff6b88:0xff990e, hot = ice?0xf4ffff:0xfff993, red = ice?0x005fa4:0xb61204;
  const mats = [
    new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    new T.MeshBasicMaterial({color:0x0b081c,side:T.BackSide}),
  ];
  const furnace={value:new V()}, throat={value:new V()}, power={value:new V(1,1,0)};
  const varying = `
    varying vec3 vRock;
    varying vec3 vPoint;
    varying vec2 vFace;
  `;
  // Face-local UVs place a painted rim on the outer edges of each armor panel.
  mats[0].onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{furnace,throat,power});
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPoint = (modelMatrix * vec4(position,1.)).xyz;
      vRock = position;
      vFace = uv;
    `);
    shader.fragmentShader = varying + 'uniform vec3 furnace,throat,power;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 scale = max(fwidth(vFace),vec2(.0001));
      float ridges = 1.-smoothstep(.06,1.05,vFace.x/scale.x);
      float seam = 1.-smoothstep(.05,1.2,vFace.y/scale.y);
      float detail = 1.-smoothstep(.16,.45,max(scale.x,scale.y));
      float tooth = smoothstep(.35,.67,diffuseColor.r);
      float rim = pow(1.-abs(normal.z),3.);
      float wave = sin(dot(vRock,vec3(.27,.51,-.14))) + .6*sin(dot(vRock,vec3(.56,.9,-.38)));
      float grain = fract(52.982 * fract(dot(floor(vRock*1.3),vec3(.06711,.005837,.368))));
      float lightBand = normal.y+.18*normal.x+.17*normal.z;
      float stone = .54+.26*smoothstep(-.06,.02,lightBand)+.34*smoothstep(.43,.49,lightBand);
      outgoingLight *= (stone + .038*wave + .07*(grain-.5)) * (1.-.46*seam*detail);
      outgoingLight += vec3(.23,.17,.32) * (rim*.47+detail*ridges*.42) * (.35+.85*max(0.,normal.y));
      outgoingLight += vec3(.47,.39,.23) * tooth * (.40+.18*normal.y);
      vec3 dc = (vPoint-furnace) / power.z;
      vec3 dm = (vPoint-throat) / power.z;
      float glow = power.x * exp(-dot(dc,dc)*.00021) + power.y * exp(-dot(dm,dm)*.00058);
      outgoingLight += ${ice?'vec3(.0,.53,1.)':blade?'vec3(.98,.012,.12)':'vec3(1.,.113,.016)'} * glow * (.45+.5*rim);
      #include <opaque_fragment>
    `);
  };
  mats[0].customProgramCacheKey=()=> 'chitin'+form;
  mats[1].onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{power});
    shader.vertexShader = 'varying vec3 vRock;\n' + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vRock = position;
    `);
    shader.fragmentShader = 'uniform vec3 power; varying vec3 vRock;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',`
      float spark = sin(dot(vRock,vec3(.58,.96,.22))) * sin(dot(vRock,vec3(-.73,.18,.5)));
      float fleck = fract(52.982 * fract(dot(floor(vRock),vec3(.06711,.005837,.368))));
      outgoingLight += power.x * vec3(.32,.24,.062) * max(0.,.65*spark+.55*fleck);
      #include <opaque_fragment>
    `);
  };
  const chunks = new Map(), colors = new Map();
  function color(id) {
    if (!colors.has(id)) colors.set(id,new T.Color(id));
    return colors.get(id);
  }
  function add(g,index,a,b,c,col,v) {
    if (!chunks.has(g)) chunks.set(g,[]);
    const batch = chunks.get(g);
    if (!batch[index]) batch[index] = {pos:[],rgb:[]};
    const {pos,rgb} = batch[index];
    pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    if (index === 2) return;
    const tint = color(col), r = tint.r*v, green = tint.g*v, blue = tint.b*v;
    rgb.push(r,green,blue,r,green,blue,r,green,blue);
  }
  // Each articulated joint has one shaded mesh, a luminous layer, and an inverted outline.
  function loft(g, path, paint, n=8, ink=1.4, glow=false, twist=0) {
    ink*=1.74;
    const axis = new V(), u = new V(), v = new V();
    const p = path.map(a=>new V(...a));
    const ref = new V(1,0,0);
    if (Math.abs(axis.subVectors(p.at(-1),p[0]).normalize().x)>.8) ref.set(0,0,1);
    const mat = glow ? 1 : 0;
    let prev,prevOut;
    for (let i=0;i<path.length;i++) {
      const ring=[],out=[],r=path[i][3],h=path[i][4]??r;
      axis.subVectors(p[Math.min(path.length-1,i+1)],p[Math.max(0,i-1)]).normalize();
      u.copy(ref).addScaledVector(axis,-ref.dot(axis)).normalize();
      v.crossVectors(axis,u);
      const cap = i===0?-1:i===path.length-1?1:0;
      for (let j=0;j<n;j++) {
        const th = j*tau/n + twist;
        const c=Math.cos(th),s=Math.sin(th);
        const vertex = p[i].clone().addScaledVector(u,c*r).addScaledVector(v,s*h);
        ring.push(vertex);
        if (ink) out.push(vertex.clone().addScaledVector(u,c*ink).addScaledVector(v,s*ink).addScaledVector(axis,cap*ink));
      }
      if (i) {
        const col = Array.isArray(paint) ? paint[Math.min(i-1,paint.length-1)] : paint;
        for (let j=0;j<n;j++) {
          const k=(j+1)%n;
          const value=glow?1:1+Math.sin(j*5+i*3)*.16;
          add(g,mat,prev[j],prev[k],ring[k],col,value);
          add(g,mat,prev[j],ring[k],ring[j],col,value*.95);
          if (ink) {
            add(g,2,prevOut[j],prevOut[k],out[k]);
            add(g,2,prevOut[j],out[k],out[j]);
          }
        }
      }
      if (cap && r>0) {
        const col = Array.isArray(paint)? (cap<0?paint[0]:paint.at(-1)):paint;
        for (let j=1;j<n-1;j++) {
          const a=cap<0?j+1:j,b=cap<0?j:j+1;
          add(g,mat,ring[0],ring[a],ring[b],col,1);
          if (ink) add(g,2,out[0],out[a],out[b]);
        }
      }
      prev=ring;
      prevOut=out;
    }
  }
  function orb(g,x,y,z,w,h,d,col,ink=1.2,emission=false,n=9) {
    const rows = [-1,-.68,-.06,.6,1].map(k=> {
      const a=Math.sqrt(1-k*k);
      return [x,y+k*h,z,w*a,d*a];
    });
    loft(g,rows,col,n,ink,emission);
  }
  function spike(g,a,b,r,col=basalt,ratio=.66) {
    const row=(s,w)=>[a[0]+s*(b[0]-a[0]),a[1]+s*(b[1]-a[1]),a[2]+s*(b[2]-a[2]),r*w,r*w*ratio];
    loft(g,[row(0,.58),row(.27,1),row(.65,.61),row(1,0)],Array.isArray(col)?col:[stone,col,col],5,1.25);
  }
  const horn = (g,rows,n=7)=>loft(g,rows,[rootBone,bone,tooth,tooth],n,1.05);
  const vein = (g,rows,c=magma)=>loft(g,rows,c,5,0,true);
  function scalePlate(g,origin,tip,outward,w,h) {
    const a=new V(...origin), d=new V(...tip).sub(a);
    const cross=d.clone().cross(new V(...outward)).normalize();
    const normal=cross.clone().cross(d).normalize();
    const p=(x,y,z)=>a.clone().addScaledVector(d,y).addScaledVector(cross,x*w).addScaledVector(normal,z*h);
    const border=[p(0,0,0),p(.83,.18,.09),p(.98,.46,.05),p(0,1,0),p(-.89,.57,.12),p(-.93,.28,0)];
    const crown=p(-.15,.39,1), underneath=p(0,.42,-.7);
    const bevel=border.map(v=>v.clone().lerp(crown,.135));
    for (let i=0;i<6;i++) {
      const j=(i+1)%6, c=i===3?0xad98b8:i===2?slate:stone;
      add(g,0,border[i],border[j],bevel[i],c,.76);
      add(g,0,bevel[i],border[j],bevel[j],c,1);
      add(g,0,bevel[i],bevel[j],crown,[abyss,stone,basalt,slate,basalt,stone][i],.91);
      add(g,0,border[j],border[i],underneath,abyss,1);
      add(g,2,border[j].clone().lerp(crown,-.087),border[i].clone().lerp(crown,-.087),underneath);
    }
  }
  const hip=joint(root,0,172,0), spine=joint(hip,0,28,0);
  orb(hip,0,10,0,96,63,71,[abyss,stone,stone,basalt]);
  loft(spine,[[0,-26,0,63,56],[0,8,0,78,66],[0,59,0,108,83],[0,109,0,123,83],[0,148,-5,71,55]], [abyss,stone,abyss,stone],12);
  for (let i=0;i<4;i++) {
    const y=-18+i*23,z=54+i*10,w=47+i*10;
    loft(spine,[[0,y-18,z,4,7],[0,y,z+3,w,19],[0,y+17,z-6,w+5,17]],[stone,basalt],6);
    for(const s of [-1,1]) {
      vein(spine,[[0,y-10,z+15,1],[s*w*.56,y+1,z+16,3.5],[s*w,y+20,z+1,1]],[amber,magma]);
    }
  }
  const core=joint(spine,0,69,110);
  loft(spine,[[0,70,54,38],[0,70,77,56],[0,70,99,48],[0,70,108,38]], [stone,basalt,abyss],12);
  loft(core,[[0,0,-12,39],[0,0,3,38],[0,0,10,32],[0,0,18,23],[0,0,22,12],[0,0,24,0]], [red,magma,0xff7b08,0xffcb26,0xffffca],16,0,true);
  for(let i=0;i<12;i++){
    const a=i*tau/12,r=16+6*Math.cos(i*7.2);
    const point=(angle,rr,width)=>[Math.cos(angle)*rr,Math.sin(angle)*rr,26-.014*rr*rr,width];
    vein(core,[point(a-.24,r-6,.4),point(a,r,1.8),point(a+.21,r-3,.5)],i%3?hot:amber);
  }
  for (let i=0;i<10;i++) {
    const a=tau*i/10,x=Math.cos(a),y=Math.sin(a);
    spike(spine,[x*50,70+y*50,93],[x*30,70+y*30,115],9,[abyss,0x8a3740,0xd95718]);
  }
  for (let i=0;i<4;i++) {
    const y=5+i*36;
    spike(spine,[0,y,-40],[0,y+52,-139+i*5],27,[abyss,basalt,slate],1.1);
  }
  for (const s of [-1,1]) {
    for (let i=0;i<3;i++) {
      const y=14+i*42;
      spike(spine,[s*45,y,42],[s*(102+i*22),y+58,-15],42,[stone,basalt,slate],.73);
      spike(spine,[s*39,y,-41],[s*101,y+52,-119],27,[abyss,stone,basalt],1.2);
      spike(spine,[s*30,48+i*21,88],[s*(109+i*7),68+i*26,45],21,[abyss,basalt,stone],.65);
      vein(spine,[[s*27,47+i*21,111,3],[s*50,50+i*22,98,5],[s*62,62+i*22,92,3],[s*100,70+i*24,64,1]],[amber,magma,red]);
    }
  }
  const neck=joint(spine,0,126,10), head=joint(neck,0,47,53);
  loft(neck,[[0,-27,-7,55],[0,9,12,66],[0,32,41,57],[0,45,63,48]],[abyss,basalt,stone],9);
  const jaw=joint(head,0,-13,16);
  const mouth=joint(head,0,-19,91);
  loft(head,[[0,3,-38,35,31],[0,10,-10,62,48],[0,9,24,54,39],[0,13,48,42,28],[0,8,77,30,19],[0,8,93,20,12]],[stone,basalt,stone,basalt,stone],10,1.5,false,PI*.1);
  orb(head,0,-13,38,32,24,21,[red,magma,amber,hot],0,true);
  loft(jaw,[[0,0,-10,38,20],[0,-10,34,35,19],[0,-11,58,29,15],[0,-5,78,19,11]], [abyss,stone,basalt],7);
  loft(jaw,[[0,4,2,29,11],[0,5,37,28,9],[0,4,67,18,3]], [amber,magma],7,0,true);
  spike(jaw,[0,-11,42],[0,-44,64],14,stone);
  spike(head,[0,30,58],[0,80,-60],19,[stone,basalt,slate],1.1);
  spike(head,[0,25,79],[0,42,52],10,slate);
  scalePlate(head,[0,11,97],[0,47,20],[0,1,.5],14,10);
  scalePlate(head,[0,32,72],[0,63,-8],[0,1,.35],17,13);
  vein(head,[[0,35,76,.5],[0,43,64,2.6],[0,52,48,1]],amber);
  for (const s of [-1,1]) {
    if(!form)horn(head,[[s*33,20,-7,19],[s*52,38,-25,28],[s*73,66,-47,21],[s*79,89,-72,11],[s*62,117,-112,0]],8);
    if(!form)horn(head,[[s*42,12,23,14],[s*64,19,10,18],[s*82,38,-7,8],[s*98,68,-36,0]]);
    horn(head,[[s*40,-11,20,10],[s*61,-12,10,13],[s*88,1,-16,0]]);
    spike(head,[s*12,36,36],[s*40,83,-48],17,[abyss,stone,basalt]);
    spike(head,[s*21,17,66],[s*82,56,-3],15,[abyss,stone,slate],1.3);
    spike(head,[s*27,-3,57],[s*77,4,4],13,[abyss,basalt,stone]);
    scalePlate(head,[s*21,21,69],[s*75,50,9],[s,1,.5],13,11);
    scalePlate(head,[s*11,27,73],[s*44,59,1],[s,1,.45],12,11);
    scalePlate(head,[s*26,7,72],[s*65,13,17],[s,.25,1],12,7);
    scalePlate(jaw,[s*20,-12,68],[s*45,0,-5],[s,-.17,.4],12,7);
    horn(head,[[s*42,-7,36,7],[s*58,-5,25,7],[s*78,3,12,0]]);
    horn(head,[[s*39,-11,38,6],[s*54,-14,27,7],[s*72,-12,12,0]]);
    horn(head,[[s*31,28,53,6],[s*45,42,42,8],[s*60,59,19,0]]);
    vein(head,[[s*17,10,88,1],[s*21,13,80,1.5],[s*25,18,73,.7]],amber);
    loft(head,[[s*25,14,66,3],[s*37,19,58,13],[s*56,30,33,2]],abyss,6,.7);
    vein(head,[[s*28,17,70,1],[s*40,22,61,8],[s*54,31,43,2]],[amber,magma]);
    vein(head,[[s*31,19,73,1],[s*41,23,65,4],[s*50,28,54,1]],hot);
    vein(head,[[s*23,34,33,1],[s*30,44,12,2.5],[s*25,46,-1,1]],magma);
    orb(head,s*14,18,86,5,3,6,abyss,.6,false,6);
    for (let i=0;i<5;i++) {
      const z=89-i*11,x=5.5+i*7.7,h=i===2?25:16-i;
      horn(head,[[s*x,-1,z,6.9],[s*(x+1),-10,z+3,5.8],[s*x,-7-h,z-1,0]],6);
      const m=x*.81;
      horn(jaw,[[s*(m-1),-7,z-18,6],[s*m,4,z-14,5],[s*(m-2),11+(i===1?9:2),z-12,0]],6);
    }
  }
  const legs=[],arms=[],feet=[];
  for (const s of [-1,1]) {
    const thigh=joint(hip,s*62,0,-7), shin=joint(thigh,0,-91,0);
    const foot=joint(shin,0,-90,0);
    feet.push(joint(foot,0,-29,17));
    legs.push({s,thigh,shin,foot});
    loft(thigh,[[0,20,0,35],[0,-16,0,58,63],[0,-59,-1,54,48],[0,-96,0,39,37]], [stone,basalt,stone],8);
    spike(thigh,[s*26,-66,2],[s*73,16,-33],33,[stone,basalt,slate],1.23);
    spike(thigh,[s*37,-43,5],[s*53,16,13],33,[stone,basalt,stone]);
    scalePlate(thigh,[s*2,-79,33],[s*6,-14,62],[s*.08,-.4,1],24,11);
    scalePlate(thigh,[s*37,-57,38],[s*73,6,22],[s*.7,-.1,1],20,17);
    scalePlate(thigh,[s*51,-54,18],[s*92,-7,-8],[s,0,.5],18,14);
    vein(thigh,[[s*17,-83,39,2],[s*34,-52,42,5],[s*29,-34,53,4],[s*51,-10,31,1]]);
    vein(thigh,[[s*30,-35,54,3],[s*12,-29,58,2.7],[s*6,-13,63,1]],[amber,magma]);
    vein(thigh,[[s*42,-60,34,1],[s*63,-37,22,3],[s*79,-17,2,1]],magma);
    loft(shin,[[0,9,0,39,37],[0,-24,0,42,44],[0,-68,-7,30,34],[0,-93,0,36,32]],[basalt,stone,abyss],8);
    orb(shin,0,-1,23,40,38,32,[stone,basalt,slate,basalt]);
    spike(shin,[0,-14,36],[0,41,38],25,[stone,basalt,slate]);
    spike(shin,[s*24,-41,-6],[s*55,3,-30],20,basalt,1.36);
    scalePlate(shin,[0,-23,51],[0,36,47],[0,.3,1],31,13);
    scalePlate(shin,[s*11,-23,39],[s*46,14,22],[s*.65,0,1],13,10);
    scalePlate(shin,[s*12,-73,18],[s*49,-27,12],[s*.75,0,1],20,13);
    vein(shin,[[s*9,-7,55,.3],[s*16,2,53,2.6],[s*23,12,48,2],[s*31,16,36,.3]],magma);
    vein(shin,[[0,-72,27,1],[s*11,-45,39,4],[s*4,-24,45,3],[s*24,-7,50,1]], [red,magma,amber]);
    loft(foot,[[0,-28,16,42,49],[0,-17,16,47,55],[0,5,6,42,47],[0,21,-1,25,28]], [abyss,stone,basalt],9,1.0);
    for (let i=-1.5;i<=1.5;i++) {
      const x=i*21,z=54-Math.abs(i)*7;
      orb(foot,x,-10,z-5,15,17,22,stone);
      scalePlate(foot,[x*.95,1,z+4],[x*.87,15,z-28],[0,1,.3],12,6);
      horn(foot,[[x,-16,z,12],[x*1.08,-12,z+13,13],[x*1.18,-19,z+26,8],[x*1.28,-27,z+34,0]]);
    }
    const shoulder=joint(spine,s*109,103,4), elbow=joint(shoulder,s*42,-84,-5);
    const wrist=joint(elbow,s*36,-61,74), fingers=joint(wrist,0,-10,17);
    arms.push({s,shoulder,elbow,wrist,fingers});
    loft(shoulder,[[0,6,0,51,48],[s*17,-25,3,48,46],[s*34,-66,-5,38,36],[s*42,-86,-5,32]], [basalt,stone,abyss],8);
    orb(shoulder,s*3,5,0,66,53,65,[abyss,stone,basalt,slate]);
    for (let j=0;j<3;j++) {
      const x=13+j*22;
      spike(shoulder,[s*(x-21),19-j*13,-20+j*22],[s*(x+33),104-j*30,-68+j*27],29,[stone,basalt,slate],1.14);
    }
    spike(shoulder,[0,-21,27],[s*83,7,53],26,[stone,basalt,slate]);
    spike(shoulder,[s*23,-10,-21],[s*82,8,-84],31,basalt);
    for(let j=0;j<3;j++){
      const k=j*23;
      scalePlate(shoulder,[s*(k-31),20-j*4,54],[s*(k+30),71-j*8,13],[s*.36,1,1],23,13);
      scalePlate(shoulder,[s*(12+k),26-j*8,-35],[s*(45+k),66-j*10,-71],[s*.55,1,-.3],22,13);
    }
    scalePlate(shoulder,[s*12,-9,58],[s*90,15,45],[s,.35,1],19,9);
    scalePlate(shoulder,[s*13,-23,47],[s*77,-6,45],[s,.2,1],18,10);
    scalePlate(shoulder,[s*25,-38,37],[s*69,-24,20],[s,.15,1],17,11);
    vein(shoulder,[[s*-42,25,39,1],[s*-12,11,61,5],[s*7,18,62,4],[s*25,10,64,3.5],[s*51,17,43,1]], [red,magma,amber,magma]);
    vein(shoulder,[[s*6,18,62,3],[s*1,30,50,4],[s*21,56,22,1]],[magma,red]);
    vein(shoulder,[[s*29,32,39,1],[s*36,37,28,3],[s*53,24,14,4],[s*72,29,-7,1]],[red,magma,amber]);
    vein(shoulder,[[s*53,24,14,3],[s*64,16,6,2],[s*67,0,-18,1]]);
    vein(shoulder,[[s*15,-20,50,1],[s*34,-42,38,4],[s*32,-70,31,2]]);
    loft(elbow,[[0,8,-9,31],[s*14,-19,20,44,47],[s*26,-39,50,40,36],[s*36,-63,75,32,26]], [stone,basalt,stone],8);
    spike(elbow,[s*19,-29,18],[s*42,42,-55],29,[abyss,basalt,slate]);
    spike(elbow,[s*40,-37,46],[s*86,16,18],23,[stone,basalt,slate]);
    scalePlate(elbow,[s*6,-29,77],[s*17,27,17],[s*.2,1,1],24,16);
    scalePlate(elbow,[s*26,-32,75],[s*55,20,24],[s*.4,1,1],21,15);
    scalePlate(elbow,[s*39,-48,68],[s*82,-10,45],[s,.65,1],14,14);
    vein(elbow,[[s*-8,-13,54,2],[s*11,-18,70,4],[s*24,-36,88,3],[s*36,-49,90,1]], [red,magma,amber]);
    vein(elbow,[[s*24,-35,88,1],[s*43,-30,79,3],[s*62,-38,66,4],[s*69,-31,54,1]],[amber,magma,red]);
    orb(wrist,0,-8,13,45,29,39,[abyss,stone,basalt,slate]);
    for(let i=-1;i<=1;i++){
      const x=s*i*27,y=-4-i*2,z=20-i*5;
      loft(fingers,[[x*.76,y,0,15],[x,y+4,z,17],[x*1.32,y-12,z+15,14]], [basalt,stone],6);
      scalePlate(fingers,[x*1.32,y-10,z+25],[x,y+19,z-13],[0,1,1],14,8);
      horn(fingers,[[x*1.32,y-11,z+14,12],[x*1.34,y-21,z+26,13],[x*1.35-s*5,y-48,z+28,8],[x*.94-s*24,y-73,z+19,0]]);
    }
    horn(wrist,[[s*-32,0,9,14],[s*-49,-7,19,17],[s*-65,-25,28,12],[s*-61,-44,34,6],[s*-51,-54,35,0]]);
  }
  const mantles=[];
  if(ice){
    spine.scale.set(1.11,.92,1.18);head.scale.set(.91,.98,.8);
    for(const {s,shoulder,elbow,wrist} of arms){
      elbow.scale.set(1.23,1.21,1.18);
      wrist.scale.set(1.11,1.08,1.1);
      const tuft=joint(spine,s*46,115,11);
      mantles.push({tuft,s});
      for(let i=0;i<3;i++)for(let j=0;j<8;j++){
        const a=(j-2)*.36+i*.08, x=s*Math.cos(a),z=Math.sin(a);
        const paint=i===0?[0x8f9dae,0xeaf2fe,0xc3d9fb]:i===1?[0x58667f,0xf3f4fe,0xc6d6e8]:[0x35465a,0xa8bfd6,0xc9d4ec];
        const k=98+16*i+16*Math.cos(i+9*j);
        spike(tuft,[x*38,8-i*22,z*60],[x*k,69-i*37+32*Math.cos(a*1.8),z*100-26],25-i,paint,1.32);
      }
      for(let j=0;j<4;j++){
        const x=s*(27+7*j),y=-j*12,z=9+j*17;
        spike(elbow,[x,y,z],[x*2.15,88+y*1.21,z-39],18,[0x244a61,0x219cba,0x91fbff],.78);
        vein(elbow,[[x,y,z,2],[x*1.38,y+30,z-13,5],[x*2.15,y+88,z-39,0]],amber);
      }
      orb(wrist,0,-8,10,53,38,44,[abyss,stone,basalt]);
      scalePlate(head,[s*15,19,82],[s*95,66,-13],[s,1,1],26,17);
    }
  }
  if(blade){
    hip.scale.x=.94;head.scale.set(1.1,.95,1.39);
    loft(head,[[0,10,-62,9],[0,44,-14,70,35],[0,37,59,52,28],[0,18,110,37,16],[0,-19,137,0]],[0x722437,0xedac7d,0xffedbc,0xb55736],9,1.8);
    for(const {s,shoulder,elbow,wrist} of arms){
      const tuft=joint(shoulder,s*17,13,0);mantles.push({s,tuft});
      for(let i=0;i<3;i++){
        const x=s*(22+i*26);
        loft(tuft,[[x,-25,39,25,27],[x*1.32,34,5,43,29],[x*1.85,93-32*i,-66,27,12],[x*2.18,174-49*i,-158,0]], [stone,0x9b4951,0xffca94],7,1.8);
        vein(tuft,[[x,0,54,1],[x*1.36,39,34,4],[x*1.82,90-i*32,-54,1]],magma);
      }
      horn(jaw,[[s*21,0,46,12],[s*33,-14,82,15],[s*27,-8,113,9],[s*13,9,127,0]]);
      horn(wrist,[[s*21,7,13,21],[s*48,0,46,40,24],[s*54,-17,111,26,17],[s*32,-45,155,13,8],[-s*14,-68,171,0]]);
      spike(elbow,[s*31,-35,18],[s*88,72,-108],28,[abyss,basalt,slate],.46);
      scalePlate(spine,[s*46,18,74],[s*133,106,-45],[s,.45,.56],44,21);
    }
  }
  const tail=[];
  let prev=hip;
  for (let i=0;i<11;i++) {
    const g=joint(prev,0,i?0:1,i?-38:-34);
    prev=g;
    tail.push(g);
    const w=58-4.45*i;
    loft(g,[[0,0,11,w],[0,0,-12,w*1.07],[0,0,-30,w*.98],[0,0,-48,w*.86]], [stone,basalt,stone],9);
    spike(g,[0,w*.45,-8],[0,w*1.8+7,-67],w*.41,[stone,basalt,slate],1.6);
    for(const s of [-1,1]) {
      spike(g,[s*w*.61,0,-15],[s*w*1.37,w*.6,-58],w*.4,basalt,1.35);
      vein(g,[[s*w*.3,w,-8,1],[s*w*.73,w*.75,-20,3.5],[s*w*.93,w*.39,-17,2.4],[s*w*.98,0,-34,1]]);
    }
  }
  spike(prev,[0,0,-24],[0,8,-110],16,[stone,basalt,slate],1.8);
  for(const [g,layers] of chunks) {
    layers.forEach(({pos,rgb},n)=>{
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if (rgb.length) geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      if (n===0) {
        geom.computeVertexNormals();
        const uv=new Float32Array(pos.length/3*2);
        const panel=[0,0,1,0,1,1,0,0,1,1,0,1];
        for(let j=0;j<uv.length;j++) uv[j]=panel[j%12];
        geom.setAttribute('uv',new T.BufferAttribute(uv,2));
      }
      const mesh=new T.Mesh(geom,mats[n]);
      mesh.castShadow=mesh.receiveShadow=n===0;
      if (n===0) mesh.onBeforeRender=()=>{
        furnace.value.setFromMatrixPosition(core.matrixWorld);
        throat.value.setFromMatrixPosition(mouth.matrixWorld);
        power.value.z=Math.max(.001,root.matrixWorld.getMaxScaleOnAxis());
      };
      g.add(mesh);
    });
  }
  chunks.clear();
  const pitch=new T.Euler(),sole=new V(),target=new T.Quaternion();
  const impulse=new V(),ribLag=new V(),headLag=new V(),armLag=new V(),settle=new V();
  const wake=tail.map(()=>new V());
  const saturate=n=>Math.min(1,Math.max(0,n));
  let previousTime,wind=0,braceFall=0,hitEase=0,smash=0;
  function animate(t=0,step=0,anger=0,charge=0,hit=0,dead=0,side=0,back=0,attack=0,timer=4,condition=null) {
    const live=1-dead, breathe=Math.sin(t*1.65)*live;
    const dt=t-previousTime;
    const reset=!(dt>=0&&dt<.4);
    previousTime=t;
    if(reset){wind=braceFall=hitEase=smash=0}
    const k=reset?0:dt;
    hitEase=Math.max(hitEase*Math.exp(-k*9),hit);
    hit=hitEase;
    wind=charge>wind?charge:wind*Math.exp(-k*5.6);
    if(attack===3)smash=charge;
    else if(smash>.9){braceFall=1;smash=0}
    else smash=0;
    braceFall*=Math.exp(-k*6.1);
    const recoil=saturate((.49-timer)*2.04);
    const snarl=Math.sin(PI*recoil)*live;
    charge=wind;
    const rise=saturate(smash/.81),pound=saturate((smash-.82)/.18);
    const slam=rise*rise*(3-2*rise)-1.46*pound*pound-.46*braceFall;
    const reach=ice?.172:blade?.083:0;
    for(const {tuft,s} of mantles){
      tuft.rotation.x=.06*Math.sin(t*2.35+s*.35)-charge*.29+.19*hit;
      tuft.rotation.z=s*(.026*Math.cos(t*1.74)+charge*.23-.35*dead);
    }
    const distance=Math.hypot(side,back);
    const brace=Math.min(1,36/Math.max(.001,distance))*live;
    const drive=live/Math.max(30,distance);
    impulse.set(side*drive,back*drive,0);
    function follow(point,goal,speed) {
      point.lerp(goal,reset?1:1-Math.exp(-speed*dt));
    }
    follow(ribLag,impulse,29);
    follow(headLag,ribLag,15);
    follow(armLag,headLag,10);
    follow(settle,armLag,6);
    const dx=1.37*ribLag.x-.5*settle.x,dz=1.37*ribLag.y-.5*settle.y;
    const jerkX=1.46*headLag.x-.76*settle.x,jerkZ=1.46*headLag.y-.76*settle.y;
    const swingX=1.48*armLag.x-.81*settle.x,swingZ=1.48*armLag.y-.81*settle.y;
    const kick=hit*live*.048,stagger=Math.min(1.12,Math.hypot(dx,dz));
    const phase=step/tau;
    const impact=phase*2-Math.floor(phase*2);
    const stamp=Math.sin(PI*saturate(impact/.32))**2;
    const load=Math.sin(step-.46)*live;
    const stride=live*(1-.62*charge);
    const pendulum=Math.cos(step-.53)*stride;
    const strideLength=150,stance=.65;
    const depth=5.6*Math.cos(tau*(impact-.61))-5.4*stamp;
    hip.position.set(10.5*load+dx*3,171+depth*live-charge*14-(ice?16:0)-braceFall*29-17*stagger-dead*84,-3*charge-3*dz);
    // Solve to planted sole centers in three dimensions, compensating for hip sway and knockback.
    for (const {s,thigh,shin,foot} of legs) {
      const p=phase+(s<0?.5:0),f=p-Math.floor(p);
      const u=saturate((f-stance)/(1-stance));
      const returnArc=u*u*(3-2*u);
      const front=strideLength*(stance*.5-f+returnArc)*live;
      const lift=live*(34+4*anger)*Math.sin(PI*u)**1.65*(1+.17*Math.sin(2*PI*u));
      const turn=.115*s;
      target.setFromEuler(pitch.set(.0095*lift*Math.cos(PI*u),turn,0,'YXZ'));
      sole.set(0,-29,17).applyQuaternion(target);
      const ankle=lift-sole.y;
      const sideReach=17*Math.sin(turn)-sole.x-hip.position.x-side*brace;
      const forward=front+14+17*Math.cos(turn)-sole.z+back*brace-hip.position.z+26*dead;
      const down=hip.position.y-ankle;
      const vertical=Math.hypot(sideReach,down);
      const len=Math.min(180.999,Math.max(1.001,Math.hypot(vertical,forward)));
      const alpha=Math.acos((91*91+len*len-90*90)/(2*91*len));
      const beta=Math.acos((90*90+len*len-91*91)/(2*90*len));
      thigh.rotation.set(-Math.atan2(forward,vertical)-alpha,0,Math.atan2(sideReach,down),'ZXY');
      shin.rotation.x=alpha+beta;
      foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(target);
    }
    spine.position.y=28+2.1*breathe-3.5*stagger;
    spine.rotation.set(
      .031+.026*breathe+.031*stamp*live-.16*charge-kick-.28*dz+dead*.86+reach+.37*braceFall-.112*slam,
      -.119*pendulum+.12*dx,
      .034*load-.24*dx-.08*dead,'YXZ'
    );
    neck.rotation.set(-.035+.03*live*Math.sin(t*1.65-.46)-.14*charge+.1*dead-.095*jerkZ,
      .087*pendulum+.095*jerkX,-.078*jerkX);
    head.rotation.set(-.086+.038*live*Math.sin(step*2-.4)-.24*charge-1.4*kick-.22*jerkZ+.12*dead,
      .083*Math.sin(t*.94)*live+.185*jerkX,.051*Math.sin(t*1.37)*live-.085*jerkX);
    jaw.rotation.x=.4+.23*snarl+(.07*breathe+.65*charge+.16*anger+.07*Math.cos(step*2-.64)+.24*stagger)*live;
    mouth.position.y=-17-23*charge-8*stagger;
    if(condition?.jaw>=1){
      head.rotation.x+=.23*live;jaw.rotation.x*=.43;
    }
    core.scale.setScalar(1+.027*Math.sin(t*5)+.1*charge+.045*anger);
    for(const {s,shoulder,elbow,wrist,fingers} of arms) {
      const swing=s*pendulum;
      shoulder.rotation.set(.225*swing-1.32*slam+.22*reach-.17*snarl-.32*charge+.33*dead+.25*dz-.46*swingZ,
        .058*s*load+.13*swingX,s*(.035+.17*charge-.22*dead+.13*stagger)-.29*dx+.35*swingX);
      elbow.rotation.set(-.16+reach-.24*slam-.17*s*stride*Math.cos(step-.89)-.34*charge-.46*dead-.22*swingZ,
        s*(.11+.068*breathe)+.14*swingX,s*.08*live+.13*swingX);
      wrist.rotation.set(.15+.14*s*stride*Math.cos(step-1.15)+.15*charge-.15*dead+.16*swingZ,
        s*-.1+.09*swingX,.16*swingX);
      fingers.rotation.x=.13+.15*breathe+.48*charge-.46*dead+.26*stagger;
      if((s>0?condition?.left:condition?.right)>=1){
        shoulder.rotation.x=shoulder.rotation.x*.38+.18*live;
        elbow.rotation.x+=.26*live;wrist.rotation.x-=.41*live;
      }
    }
    tail.forEach((g,i)=>{
      const lag=wake[i];
      follow(lag,i?wake[i-1]:ribLag,17);
      const wave=step-i*.43;
      const yaw=.063*Math.sin(wave)+.036*Math.cos(t*1.42-i*.36);
      g.rotation.y=-(i?.117:.23)+live*(yaw+(i?.058:.2)*lag.x-.044*settle.x);
      g.rotation.x=i===0?-.43+.26*dead+.1*lag.y:
        (.07+.0019*i+.016*Math.cos(2*wave-.5)+.009*Math.sin(t*1.65-i*.49)+.037*lag.y)*live+.012*dead;
    });
    power.value.set((.84+.09*Math.sin(5*t)+.58*charge+.22*anger)*(1-.94*dead),(.24+.92*charge)*(1-.9*dead),1);
    mats[0].emissive.setRGB(.38*hit+.024*anger,.19*hit,.125*hit);
    mats[1].color.setRGB(1,.86+.46*charge+.13*anger,.88+.64*charge).multiplyScalar(1-.86*dead);
  }
  animate();
  return {root,animate,feet,core,mouth};
}
