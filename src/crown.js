function makeCrown(T,hostile){
  const {sin,cos,PI,min,max}=Math;
  const ink=0x101320,core=0x2b3040,gun=0x3d4258,plate=0x5d6076,
    edge=0x81869a,pearl=0xb8bac7,claret=0xa12433,red=0xff2c38,hot=0xffb4a0;
  const parts=[],shell=hostile.root.children[0].children.find(o=>o.isMesh&&o.castShadow).material;
  const enamel=shell.clone();
  enamel.color.setHex(0xffffff);
  enamel.onBeforeCompile=shell.onBeforeCompile;
  const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const outline=new T.LineBasicMaterial({color:0x0a0f1a,transparent:true,opacity:.76,depthWrite:false});
  const colors=new Map();
  function group(name,x,y,z,parent=hostile.root){
    const a=new T.Group();
    a.name=name;a.position.set(x,y,z);parent.add(a);return a;
  }
  function skin(obj){
    const mesh=[{p:[],c:[]},{p:[],c:[]}],edges=[],edgeUV=[];
    function face(color,a,b,c,d){
      const batch=mesh[+(color===red||color===hot)];
      if(!colors.has(color))colors.set(color,new T.Color(color).toArray());
      const rgb=colors.get(color);
      batch.p.push(...a,...b,...c);batch.c.push(...rgb,...rgb,...rgb);
      if(d){batch.p.push(...a,...c,...d);batch.c.push(...rgb,...rgb,...rgb)}
      if(batch===mesh[0]){
        if(d)edgeUV.push(0,0,255,0,255,255,0,0,255,255,0,255);
        else edgeUV.push(128,128,128,128,128,128);
      }
    }
    function loft(color,rings,lines=false){
      const first=rings[0],end=rings[rings.length-1],n=first.length;
      for(let j=1;j<n-1;j++){
        face(color,first[0],first[j],first[j+1]);face(color,end[0],end[j+1],end[j]);
      }
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        if(lines)edges.push(...first[i],...first[k],...end[i],...end[k]);
        for(let j=1;j<rings.length;j++){
          const u=rings[j-1],v=rings[j];
          face(color,u[i],v[i],v[k],u[k]);
          if(lines&&(i===1||i===3||i===6))edges.push(...u[i],...v[i]);
        }
      }
    }
    function stud(col,x,y,z,r,h,d=r){
      const ring=(radius,level)=>Array.from({length:12},(_,j)=>{
        const a=j*PI/6;return [x+radius*cos(a),level,z+radius*sin(a)];
      });
      loft(col,[ring(r,y),ring(d,y+h)],r>14);
    }
    function build(){
      for(const [j,b] of mesh.entries()){
        if(!b.p.length)continue;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
        if(!j){
          geo.setAttribute('edgeUV',new T.Uint8BufferAttribute(edgeUV,2));
          geo.computeVertexNormals();
          const normal=geo.attributes.normal.array,uv=[];
          for(let i=0;i<b.p.length;i+=3){
            const u=Math.abs(normal[i]),v=Math.abs(normal[i+1]),w=Math.abs(normal[i+2]);
            uv.push(b.p[i+(u>v&&u>w?2:0)]/129,b.p[i+(v>u&&v>w?2:1)]/129);
          }
          geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        }
        const o=new T.Mesh(geo,j?light:enamel);
        obj.add(o);o.castShadow=o.receiveShadow=!j;
      }
      if(edges.length){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(edges,3));
        obj.add(new T.LineSegments(geo,outline));
      }
    }
    return {loft,stud,build};
  }
  // Independent hinge frames keep plates attached to their local wreck section.
  const slope=1.19,center=46;
  const points=[
    [.112,283,3,5],[.222,310,31,17],[.365,313,57,27],
    [.494,297,67,32],[.627,265,64,32],[.764,240,57,26],[.889,219,37,18]
  ];
  function jaw(s,j){
    const [a,r,w,h]=points[j],[b,R,W,H]=points[j+1];
    const angle=t=>PI*(a+(b-a)*t);
    const radius=t=>r+(R-r)*t;
    const width=t=>w+(W-w)*t;
    const height=t=>h+(H-h)*t;
    const pivot=angle(.62),orbit=radius(.62);
    const x=s*sin(pivot)*orbit,z=center+slope*cos(pivot)*orbit;
    const y=-73-12*sin(pivot);
    const hinge=group('Crescent '+(s<0?'L':'R')+(j+1),x,y,z);
    parts.push({s,j,hinge,x,y,z,angle:pivot});
    const {loft,stud,build}=skin(hinge);
    function at(t,d,v){
      const a=angle(t),q=radius(t)+width(t)*d;
      return [s*sin(a)*q-x,v*height(t)-73-12*sin(a)-y,center+slope*cos(a)*q-z];
    }
    function panel(color,rows,outline=false){
      loft(color,rows.map(([t,l,r,v,h])=>{
        const dx=(r-l)*.17,dy=(h-v)*.27;
        const pts=[[l+dx,v],[r-dx,v],[r,v+dy],[r,h-dy],[r-dx,h],[l+dx,h],[l,h-dy],[l,v+dy]];
        if(s<0)pts.reverse();
        return pts.map(([d,y])=>at(t,d,y));
      }),outline);
    }
    panel(ink,[[0,-.77,.66,-.72,.55],[.39,-.9,.76,-.8,.71],[.74,-.86,.76,-.9,.7],[1,-.76,.65,-.64,.54]],true);
    panel(core,[[.04,-.9,.72,-.41,.27],[.35,-1,.85,-.7,.46],[.75,-1,.85,-.66,.4],[.96,-.93,.7,-.58,.43]],true);
    panel(j===0?plate:gun,[[.006,.02,.77,-.26,.65],[.29,-.26,1,-.5,.93],[.63,-.21,1.07,-.47,.88],[.97,-.1,.95,-.48,.64]],true);
    panel(j===0||j===3?edge:plate,[[.016,-.31,.4,.22,.52],[.25,-.5,.58,.13,1],[.48,-.47,.85,.22,1.1],[.84,-.55,.65,.21,1.03],[.97,-.3,.41,.34,.75]],true);
    panel(j===1||j===4?pearl:edge,[[.03,.36,.66,.44,.72],[.42,.71,1.02,.43,.91],[.67,.69,1.03,.42,.91],[.94,.47,.94,.38,.67]]);
    panel(j===2||j===5?gun:core,[[.02,-.88,-.35,-.43,.48],[.17,-.94,-.45,-.74,.8],[.59,-.95,-.45,-.72,.85],[.87,-1,-.34,-.58,.76],[.98,-.92,-.38,-.51,.47]],true);
    panel(claret,[[.05,-.82,-.66,.31,.6],[.2,-.9,-.61,.5,.8],[.69,-.91,-.7,.63,.89],[.95,-.79,-.63,.45,.55]]);
    panel(red,[[.04,-.99,-.88,-.18,.42],[.29,-1.045,-.93,-.28,.56],[.76,-1.045,-.93,-.19,.58],[.9,-1.03,-.98,-.08,.27]]);
    panel(red,[[.14,.92,.96,.16,.31],[.37,.97,1.05,.16,.31],[.71,1.01,1.085,.16,.31],[.92,.94,.999,.15,.22]]);
    panel(j%2?claret:core,[[.18,-.1,.08,.82,1],[.39,.17,.41,.89,1.14],[.55,.19,.42,.87,1.14],[.87,.01,.11,.85,1.09]]);
    panel(ink,[[.13,.41,.55,.74,.81],[.44,.63,.78,.76,1.03],[.66,.62,.76,.76,1.02],[.88,.45,.59,.67,.91]]);
    panel(j===3||j===0?pearl:claret,[[.23,.58,.65,.8,.94],[.44,.66,.75,.90,1.056],[.66,.63,.73,.87,1.046],[.78,.55,.62,.8,.98]]);
    panel(pearl,[[.24,-.42,-.38,.85,.98],[.44,-.39,-.335,.94,1.14],[.68,-.41,-.39,.91,1.09]]);
    for(let i=0;i<4;i++){
      const t=.41+i*.072;
      panel(i===3?hot:ink,[[t,-.32,-.21,1.03,1.13],[t+.055,-.21,-.07,1.04,1.15]]);
    }
    if(j){
      const [u,v,k]=at(.72,-.6,.8),knot=min(16,width(.72)*.28);
      stud(ink,u,v-5,k,knot,8,knot*.94);
      stud(edge,u,v+3,k,knot*.91,1.5);
      stud(core,u,v+4,k,knot*.78,2);
      stud(red,u,v+6,k,knot*.52,1.5);
      stud(ink,u,v+7.5,k,knot*.32,1);
      panel(ink,[[.16,-.69,-.53,.69,.83],[.33,-.74,-.48,.69,.88],[.52,-.72,-.5,.74,.92]]);
      panel(red,[[.18,-.65,-.6,.81,.86],[.31,-.67,-.58,.8,.91],[.47,-.65,-.61,.83,.94]]);
      panel(ink,[[.986,-.81,.6,-.5,.39],[1.02,-.72,.58,-.47,.38]]);
      panel(red,[[.985,-.24,.36,.32,.52],[1.015,-.28,.37,.31,.53]]);
    }
    // Swept shield blades and luminous one-sided channels fan out with the segmented vanes.
    if(j===1||j===4){
      const tip=-.26;
      const guard=(color,rows,ink=false)=>panel(color,j===1?rows:rows.reverse().map(([u,...p])=>[1-u,...p]),ink);
      guard(ink,[[tip,2.35,2.44,.47,.59],[.32,.41,1.53,-.38,.94],[.62,.17,1.38,-.45,.95],[.93,.27,.76,-.3,.69]],true);
      guard(claret,[[tip,2.35,2.39,.53,.63],[.32,.78,1.54,.04,1],[.61,.54,1.45,.23,.98],[.92,.52,.74,.28,.72]],true);
      guard(edge,[[tip,2.36,2.42,.6,.66],[.32,1.18,1.53,.45,1.12],[.61,1.05,1.4,.33,1.1],[.91,.51,.69,.32,.96]]);
      guard(red,[[tip,2.39,2.45,.49,.61],[.32,1.46,1.59,.18,.53],[.61,1.41,1.49,.19,.58],[.89,.77,.82,.2,.48]]);
    }
    if(j===2||j===3||j===4){
      panel(core,[[.15,-.91,-.66,-.36,.21],[.38,-2.6,-.74,-.36,.3],[.61,-3.01,-.73,-.47,.36],[.88,-1,-.83,-.33,.31]],true);
      panel(plate,[[.2,-1.2,-.89,-.04,.38],[.41,-2.57,-.93,-.02,.45],[.61,-2.84,-.87,-.05,.47],[.78,-1.64,-.94,-.04,.42]],true);
      const hingeX=s*54-x,hingeY=-21-y;
      const stem=(u,v,width,depth)=>[[u-width,v,-depth],[u+width,v,-depth],[u+width,v,depth],[u-width,v,depth]];
      const heel=at(.58,-2.31,0),joint=at(.56,-2.62,.65);
      loft(core,[stem(heel[0],heel[1]-6,31,15),stem(joint[0],joint[1],31,18),stem(hingeX,hingeY,22,20)],true);
      loft(plate,[stem(heel[0],heel[1]-1,30,8),stem(joint[0],joint[1]+6,29,10),stem(hingeX,hingeY+7,21,12)],true);
      for(let k=0;k<3;k++){
        const t=.46+.07*k;
        panel(k?ink:red,[[t,-2.41,-1.1,.41,.52],[t+.022,-2.41,-1.1,.41,.52]]);
      }
    }
    build();
  }
  for(const s of [-1,1])for(let j=0;j<points.length-1;j++)jaw(s,j);
  const turret=hostile.rail.parent.parent;
  const eye=group('Crown reactor',0,27,-7,turret);
  const socket=skin(eye);
  socket.stud(ink,0,-5,0,24,9,22);
  socket.stud(edge,0,4,0,20,3,19);
  socket.stud(red,0,7,0,19,2,18);
  socket.stud(core,0,9,0,17,2,16);
  socket.build();
  const plasma=new T.MeshBasicMaterial({color:red,toneMapped:false});
  const gem=new T.Mesh(new T.IcosahedronGeometry(14,1),plasma);
  gem.position.y=14;eye.add(gem);
  const iris=new T.Mesh(new T.IcosahedronGeometry(8,0),new T.MeshBasicMaterial({color:0xffefe4,toneMapped:false}));
  iris.position.y=23;eye.add(iris);
  const shutters=[];
  for(let i=0;i<6;i++){
    const azimuth=i*PI/3;
    const petal=group('Iris '+i,0,9,0,eye);
    petal.rotation.y=azimuth;
    const top=group('Leaf',0,0,17,petal),cover=skin(top);
    const row=(y,d,w,h)=>[[-w,y,d-h],[w,y,d-h],[w,y,d+h],[-w,y,d+h]];
    cover.loft(gun,[row(0,0,9,3),row(11,-1,8,4),row(22,-8,4,2)],true);
    cover.loft(pearl,[row(6,3,5,1),row(11,3,5,1),row(21,-5,2,1)]);
    cover.build();shutters.push(top);
  }
  function pose(hinge,cruiser,x,y,z,pitch,yaw,roll){
    hinge.position.set(cruiser?-.81*x:x,y,cruiser?-.68*z-94:z);
    hinge.rotation.set(pitch,cruiser?PI+yaw:yaw,roll,'YXZ');
  }
  // Keep each vane directly on the hull so the wreck can separate at both bulkheads.
  hostile.variant=(root,cruiser)=>{
    for(const {hinge,x,y,z} of parts){
      const vane=root.getObjectByName(hinge.name);
      vane.scale.set(cruiser?.81:1,1,cruiser?.68:1);
      pose(vane,cruiser,x,y,z,0,0,0);
    }
    const paints=new Set();
    root.traverse(o=>{
      if(!o.isMesh||!o.material?.userData?.hostile||!o.material.isMeshStandardMaterial||paints.has(o.material))return;
      paints.add(o.material);
      o.material.color.setHex(cruiser?0x9ebde8:0xf48497);
    });
  };
  let charge=0,kick=0,last=-1,escort;
  return function animateCrown(t,dt,windup=0,recoil=0,damage=0,cruiser=hostile.root.scale.x<1){
    if(t<last||last<0){charge=kick=0}
    if(escort!==cruiser){
      escort=cruiser;
      hostile.variant(hostile.root,cruiser);
    }
    last=t;
    const pulse=.5+.5*sin(t*3.7),impact=min(1,max(0,damage));
    charge+=(min(1,max(0,windup))-charge)*(1-Math.exp(-min(.1,max(0,dt))*7.6));
    kick=max(kick*Math.exp(-5.7*dt),min(1,max(0,recoil)));
    for(const {s,j,hinge,x,y,z,angle} of parts){
      const reach=(5-j)/5;
      const unfold=charge*reach,shake=impact*sin(23*t+j)*2;
      const pressure=13*charge+6*kick+4*impact+1.4*sin(1.6*t+j*.51);
      pose(hinge,cruiser,x+s*(pressure*sin(angle)+unfold*42+shake),y+7*unfold+shake-10*kick,z+pressure*cos(angle)-kick*(18+16*reach),
        -.065*unfold,s*(.18*unfold+.06*kick),s*(.13*charge+.035*sin(t+j*.31)));
    }
    for(const o of shutters)o.rotation.x=.21+.94*charge+.42*kick+.04*pulse;
    gem.rotation.y+=dt*(.6+charge*.43);
    gem.scale.setScalar(.88+.09*pulse+.33*charge);
    iris.scale.setScalar(.64+.8*charge+.19*kick);
    plasma.color.setRGB(1,.008+.053*charge,.026+.04*kick);
    light.color.setScalar(.75+.17*pulse+.31*charge+.5*kick);
  };
}
