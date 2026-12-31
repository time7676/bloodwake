function makeWreck(T,scene,prefs,fx){
  const {min,max,exp,cos,sin,PI,abs}=Math;
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const sat=x=>min(1,max(0,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
  const all=new Map(),ash=[],strain=new Map();
  const sections=[-184,6,205],cuts=[-103,118];
  const part=z=>z<cuts[0]?0:z<cuts[1]?1:2;
  const duration=()=>prefs.motion?6.8:4.8;
  const marks=[
    [0,-41,33,-199,50],[.43,35,40,-92,33],[.81,7,41,103,48],[1.12,-45,36,36,34],
    [1.53,32,31,191,55],[1.86,-35,32,-240,45],[2.19,3,64,-122,62],
    [2.56,0,2,285,83],[2.83,-28,24,118,59],[3.14,55,12,-47,74],
    [3.39,0,25,-39,142],[3.57,-34,24,-162,82],[3.89,16,34,168,58],
    [4.34,21,21,-238,44],[4.98,-32,29,17,49],[5.69,24,24,-123,35]
  ];

  // Intersect hull panels at the two bulkheads. Cannons and the bridge remain rigid assemblies.
  function sectionMesh(o,w){
    const g=o.geometry,p=g.attributes.position,n=o.isLineSegments?2:3;
    const ids=[[],[],[]],pairs=[];
    function cross(a,b,at){
      pairs.push([a,b,(at-p.getZ(a))/(p.getZ(b)-p.getZ(a))]);
      return -pairs.length;
    }
    for(let i=0;i<p.count;i+=n){
      const a=part(p.getZ(i)),b=part(p.getZ(i+1)),c=n===3?part(p.getZ(i+2)):b;
      if(a===b&&b===c){
        ids[a].push(i,i+1);if(n===3)ids[a].push(i+2);
        continue
      }
      for(let k=min(a,b,c);k<=max(a,b,c);k++){
        const poly=[],low=cuts[k-1]??-Infinity,high=cuts[k]??Infinity;
        for(let j=0;j<n;j++){
          const u=i+j,v=i+(j+1)%n,z=p.getZ(u),d=p.getZ(v);
          if(z>=low&&z<=high)poly.push(u);
          if(n===2&&j===1)break;
          if(d>z){
            if(z<low&&d>low)poly.push(cross(u,v,low));
            if(z<high&&d>high)poly.push(cross(u,v,high));
          }else if(d<z){
            if(z>high&&d<high)poly.push(cross(u,v,high));
            if(z>low&&d<low)poly.push(cross(u,v,low));
          }
        }
        if(n===2&&poly.length===2)ids[k].push(...poly);
        if(n===3)for(let j=2;j<poly.length;j++)ids[k].push(poly[0],poly[j-1],poly[j]);
      }
    }
    for(let k=0;k<3;k++){
      const list=ids[k],geo=new T.BufferGeometry();
      for(const name in g.attributes){
        const attr=g.attributes[name],arr=attr.array,d=attr.itemSize;
        const values=new Float32Array(list.length*d);
        for(let j=0;j<list.length;j++){
          const v=list[j];
          if(v>=0){
            for(let h=0;h<d;h++)values[j*d+h]=arr[v*d+h];
          }else{
            const [a,b,f]=pairs[-v-1];
            for(let h=0;h<d;h++)values[j*d+h]=arr[a*d+h]*(1-f)+arr[b*d+h]*f;
          }
        }
        geo.setAttribute(name,new T.BufferAttribute(values,d));
      }
      const obj=o.clone(false);obj.geometry=geo;
      w.owned.push(geo);w.parts[k].hull.add(obj);
    }
    o.removeFromParent();
  }
  function seal(w){
    const box=new T.BoxGeometry(),metal=new T.MeshLambertMaterial({color:0x463536});
    const seams=new T.MeshBasicMaterial({color:0xff5d13});
    w.owned.push(box,metal,seams);
    w.seam=seams;
    for(let k=0;k<2;k++)for(let j=0;j<=1;j++){
      const hull=w.parts[k+j].hull;
      const rib=new T.InstancedMesh(box,metal,21),glow=new T.InstancedMesh(box,seams,10),o=new T.Object3D();
      rib.castShadow=rib.receiveShadow=true;
      for(let i=0;i<21;i++){
        const x=i%7-3,y=(i/7|0)-1,s=sin(i*7.44+k);
        o.position.set(x*14,y*15,cuts[k]+(j?1:-1)*(8+s*8));
        o.rotation.set(.26*s,cos(i*3)*.14,.1*s);o.scale.set(15,16,26+11*cos(i*6.8));
        o.updateMatrix();rib.setMatrixAt(i,o.matrix);rib.setColorAt(i,new T.Color(.7+.28*s,.61,.58));
        if(i%2){
          o.position.z+=j?-6:6;
          o.scale.set(2.4,14,33);o.updateMatrix();glow.setMatrixAt(i>>1,o.matrix);
          glow.setColorAt(i>>1,new T.Color(1,.8+s*.19,.55));
        }
      }
      w.owned.push(rib,glow);hull.add(rib,glow);
    }
  }
  function start(ship,velocity,city,primary,cameraYaw){
    if(all.has(ship))return all.get(ship);
    const model=ship.root.clone(true),body=model.children[0],materials=new Map();
    const w={model,city,primary,t:0,index:0,split:false,owned:[],burn:[],jets:[],lamps:[],armor:[],
      origin:model.position.clone(),yaw:model.rotation.y,pitch:model.rotation.x,roll:model.rotation.z,
      size:model.scale.x,parts:[],prepare:[],trail:0,drift:velocity.clone().clampLength(0,200)};
    w.drive=vec(sin(w.yaw),0,cos(w.yaw)).multiplyScalar(max(10,54-w.drift.length()*.49));
    const relative=w.yaw-cameraYaw,offset=Math.atan2(sin(relative),cos(relative));
    w.side=offset>=0?1:-1;
    w.spin=max(-1.32,min(1.32,w.side*PI*.5-offset+.16))/6.8;
    model.rotation.order='YXZ';
    model.traverse(o=>{
      if(!o.material||o.isLineSegments)return;
      if(o.material.blending===T.AdditiveBlending){w.jets.push([o,o.scale.z]);return}
      const original=o.material;
      if(!materials.has(original)){
        const m=original.clone();
        m.onBeforeCompile=original.onBeforeCompile;
        materials.set(original,m);w.owned.push(m);
        (m.isMeshBasicMaterial?w.lamps:w.armor).push([m,m.color.clone()]);
      }
      o.material=materials.get(original);
    });
    w.parts=sections.map(z=>{
      const section=new T.Group(),hull=new T.Group();
      section.position.z=z;hull.position.z=-z;
      section.add(hull);return {section,hull,z};
    });
    for(const o of [...body.children,...model.children.filter(o=>o!==body)]){
      if(o.parent===body&&o.geometry&&!o.geometry.index&&o.position.lengthSq()===0){
        w.prepare.push(o);
      }else w.parts[part(o.position.z)].hull.add(o);
    }
    for(const p of w.parts)model.add(p.section);
    model.visible=true;ship.root.visible=false;
    all.set(ship,w);scene.add(model);
    if(primary)fx.sound('alarm');
    return w;
  }
  function pose(w){
    const {model,city,origin,yaw,t,size}=w;
    const a=t/2.56,q=min(1,a),hit=max(0,t-2.56),drag=city?1.26*(1-exp(-t*.79)):t*.75;
    const slide=city?min(t,2.56)+.83*(1-exp(-hit*1.2)):t;
    model.position.copy(origin).addScaledVector(w.drift,drag).addScaledVector(w.drive,slide);
    let pan=w.spin*t,pitch=w.pitch+.072*t,roll=w.roll+w.side*.247*t;
    if(city){
      const pivot=smooth(hit/.82),bounce=max(0,t-3.38);
      const tip=size*(41+298*sin(.34));
      model.position.y=origin.y+(tip-origin.y)*q*q+(size*30-tip)*pivot+abs(sin(bounce*8.6))*21*exp(-bounce*2.9);
      pan=w.spin*slide*1.7;
      pitch=w.pitch*(1-q)+.34*q**1.54-.323*pivot-.048*sin(bounce*8.6)*exp(-bounce*2.9);
      roll=w.roll*(1-q)+w.side*(.43*smooth(q)+.24*pivot+.22*sin(bounce*6.4)*exp(-bounce*2.5));
    }else model.position.y-=12*t;
    model.rotation.set(pitch,yaw+pan,roll,'YXZ');
    const dying=1-smooth((t-.14)/1.28);
    for(const [o,s] of w.jets){
      o.scale.z=s*max(.001,dying*(.77+.23*cos(t*26.4)));
      o.visible=dying>.01;
    }
    for(const [m,color] of w.lamps)m.color.copy(color).multiplyScalar(dying);
    const char=.96-.64*smooth((t-.95)/3.48);
    for(const [m,color] of w.armor)m.color.copy(color).multiplyScalar(char);
    if(t>=3.14){
      if(!w.split){
        while(w.prepare.length)sectionMesh(w.prepare.pop(),w);
        seal(w);w.split=true;
      }
      const u=t-3.14,d=city?1-exp(-u*2.14):u;
      w.seam.color.setRGB(.34+.65*exp(-u*.6),.07+.16*exp(-u*.72),.006);
      w.parts.forEach(({section,z},k)=>{
        const h=k-1;
        if(city){
          section.position.set(h*d*23*w.side,-h*d*11,z+h*d*46);
          section.rotation.set(.021*h*d,.19*h*d,-.22*h*d*w.side);
        }else{
          section.position.set((k===1?-12:9)*d,h*d*15,z+h*d*63);
          section.rotation.set((k===1?-.13:.19*h)*d,h*d*.087,h*d*.34*w.side);
        }
      });
    }
    model.updateMatrixWorld(true);
  }
  function point(w,x,y,z){
    return vec(x,y,z).applyMatrix4(w.parts[part(z)].hull.matrixWorld);
  }
  function detonate(w){
    const {size,city,index:i}=w,[time,x,y,z,r]=marks[i],core=i===10;
    const floor=city&&(i===7||i===9||i===11);
    const p=point(w,x,y,z),force=r*size;
    if(floor)p.y=9;
    fx.blast(p,force,'wreck');
    fx.ink.hit(p,force*1.2,core?'breakup':floor?'quake':r>51?'bomb':'kill');
    if(core||floor){
      fx.wave(p,force*(floor?2.1:2.58),'#ff9855',core?1.57:.92,floor);
      fx.shake((core?8:4)*(w.primary?1:.6));
      fx.sound(core?'boom':'stomp');
    }else if(i===0||i===4||i===8||i===13){
      fx.sound(i===0?'armorHit':'burst');
    }
    if(i===3&&w.primary)fx.sound('alarm');
    if(floor){
      const sites=i===7?[298,220,146]:i===9?[106,14,-79]:[-145,-230,-273];
      for(const at of sites){
        const v=point(w,0,0,at);
        v.y=7;fx.collapse(v,size*114,false);
      }
    }
    if(core){
      for(let j=0;j<6;j++){
        const v=point(w,cos(2.4*j)*48,14+j*10,-135+48*j);
        fx.blast(v,size*(52+13*sin(j*7)),'wreck');
      }
    }
    if([0,2,4,6,8,10,11].includes(i)){
      const loc=point(w,x,max(y,37),z);
      const emitter=fx.fire(loc,1);
      emitter.attached=true;
      w.burn.push({x,y:max(y,37),z,loc,emitter,r:size*(core?52:29),since:time});
    }
  }
  function advance(dt){
    for(const w of all.values()){
      w.t+=dt*(6.8/duration());
      if(w.prepare.length)sectionMesh(w.prepare.pop(),w);
      pose(w);
      while(w.index<marks.length&&w.t>=marks[w.index][0]){detonate(w);w.index++}
      const trail=w.t>=w.trail&&w.t<4.8;
      if(trail)w.trail=w.t+.063;
      for(let i=0;i<w.burn.length;i++){
        const {x,y,z,loc,emitter,since}=w.burn[i];
        loc.copy(point(w,x,y,z));
        emitter.r=w.burn[i].r*(.24+.76*smooth((w.t-since)/.38));
        if(!w.city)emitter.life=min(emitter.life,max(0,5.5-w.t+since*.44));
        if(trail&&i%2===0&&emitter.life>0){
          ash.push({p:loc.clone(),angle:i*2.34+w.t,w:w.size,life:0});
          if(ash.length>130)ash.shift();
        }
      }
    }
    for(let i=ash.length-1;i>=0;i--){
      const p=ash[i];
      p.life+=dt;
      if(p.life>1.86)ash.splice(i,1);
    }
  }
  function fumes(emit){
    for(const p of ash){
      const q=p.life/1.86,r=(30+53*q)*p.w;
      emit(p.p,54*q*q,48*q+20*sin(p.angle)*q,24*q*cos(p.angle),r,r*.92,12+(q*3|0),abs(p.angle*12|0),.63*(1-q*q));
    }
  }
  function damage(ship,dt,health){
    if(health>.34||health<=0||all.has(ship))return;
    const t=(strain.get(ship)??0)-dt;
    if(t<=0){
      const p=ship.engines[health<.16?0:2].getWorldPosition(vec());
      fx.blast(p,22+9*ship.root.scale.x);
    }
    strain.set(ship,t<=0?.32+health*1.97:t);
  }
  function reset(){
    for(const w of all.values()){
      w.model.removeFromParent();for(const o of w.owned)o.dispose();
    }
    all.clear();strain.clear();ash.length=0;
  }
  return {reset,advance,start,duration,fumes,damage,get:ship=>all.get(ship),has:ship=>all.has(ship)};
}
