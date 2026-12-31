function buildDock(T,renderer,vessels){
  const {sin,cos,PI}=Math, scene=new T.Scene(),cam=new T.PerspectiveCamera(36,16/9,2,4800);
  scene.background=new T.Color(0x101b2b);scene.fog=new T.FogExp2(0x304156,.00043);
  const fleet=vessels.map(v=>{
    const g=v.root.clone(true);g.rotation.set(0,0,0);g.scale.setScalar(1);
    g.traverse(o=>{if(o.material?.blending===T.AdditiveBlending)o.visible=false});
    scene.add(g);return g
  });
  const lift=new T.HemisphereLight(0xd8efff,0x845c54,1.75),sun=new T.DirectionalLight(0xffe0c3,2.5);
  sun.position.set(220,525,180);
  const back=new T.DirectionalLight(0x69bcff,2.56);back.position.set(-175,130,60);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-510,right:510,bottom:-435,top:435,near:8,far:1350});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.34;sun.shadow.bias=-.0004;
  scene.add(lift,sun,back);
  const steel=0x485975,dark=0x1b293e,grey=0x8295a6,black=0x101827,hot=0xff6925,yellow=0xe9a835,ice=0x9ffaff,white=0xe4e6db;
  const box=new T.BoxGeometry(),shape=new T.Object3D(),color=new T.Color();
  function pool(lit,cap){
    const b=new T.InstancedMesh(box,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),cap);
    b.castShadow=b.receiveShadow=!lit;b.frustumCulled=false;b.count=0;scene.add(b);return b
  }
  const fixed=[pool(false,3400),pool(true,700)],moving=[pool(false,1250),pool(true,900)];
  let banks=fixed;
  function plate(col,x,y,z,w,h,d,angle=0,lit=0,yaw=0,roll=0){
    const batch=banks[lit],i=batch.count++;
    shape.position.set(x,y,z);shape.rotation.set(angle,yaw,roll);shape.scale.set(w,h,d);shape.updateMatrix();
    batch.setMatrixAt(i,shape.matrix);batch.setColorAt(i,color.setHex(col));
  }
  plate(black,0,-174,0,3000,16,3400);
  for(let i=-14;i<=14;i++){
    const z=i*54;
    for(const side of [-1,1]){
      const x=side*238;
      plate(i%3?0x35475b:0x2d4055,x,-98,z,173,8,53);
      plate(steel,x,-91,z+24,136,6,1);
      plate(black,x,-93,z,22,3,50);
      for(const a of [-1,1])plate(grey,x+a*13,-91,z,1.6,3,54);
      plate(i%3?yellow:dark,x+side*65,-93,z,3,4,42);
      plate(steel,x+side*235,-103,z,290,10,53);
      plate(0x28384d,side*1114,115,z,30,570,53.6);
      plate(steel,side*1096,152,z+19,20,560,4);
      for(let k=0;k<5;k++){
        plate(black,side*1096,-17+k*65,z-6,12,39,40);
        plate(k===0?hot:ice,side*1089,-10+k*65,z-6,3,2,30,0,1);
      }
      if(i%2===0){
        plate(steel,side*178,-60,z,16,102,18);
        plate(yellow,side*178,-36,z,18,5,19);
        plate(black,side*224,-87,z,42,10,30);
        plate(steel,side*208,-60,z,10,83,12,0,0,side*.5);
      }
      if(Math.abs(i)>7)continue;
      plate(steel,side*200,-16,z,71,8,53.5);
      plate(0x111e30,side*201,-12,z,56,1,47);
      for(let n=-3;n<=3;n++)plate(0x596879,side*201,-11,z+n*6.5,55,.8,5);
      plate(yellow,side*176,-10,z,2,1,54);
      plate(white,side*219,-10,z,1,1,54);
      plate(black,side*233,-6,z,3,13,2.5);
      plate(yellow,side*233,1,z,2,1,54);
      plate(i%3===0?hot:ice,side*232,-16,z,3,2.6,38,0,1);
      if(i%3===0){
        plate(dark,side*228,-59,z,42,72,52);
        for(let n=-2;n<=2;n++)plate(n===2?yellow:grey,side*228,-21,z+n*9,40,4,5);
        plate(steel,side*263,-36,z,9,111,12);
        plate(yellow,side*263,15,z,13,9,14);
        plate(ice,side*257,5,z,4,3,12,0,1);
      }
    }
    plate(0x25334a,0,-161,z,311,7,51);
    for(const side of [-1,1])plate(ice,side*136,-157,z,2,3,40,0,1);
  }
  for(const a of [-1,1]){
    const z=a*1120;
    plate(dark,0,181,z,1048,560,21);
    for(let i=-14;i<=14;i++){
      plate(steel,i*36,181,z-a*15,34,550,12);
      for(let j=0;j<5;j++)plate((i+j)%4?ice:yellow,i*36,62+43*j,z-a*22,21,2,4,0,1);
    }
    plate(dark,0,131,z-a*24,284,422,8);
    for(let j=0;j<15;j++)plate(0x253349,0,-60+j*23,z-a*29,272,21,8);
    plate(0xce782c,0,79,z-a*35,4,320,6);
  }
  for(let i=0;i<47;i++){
    const side=i%2?1:-1,x=side*(316+(i%4)*27),z=-396+(i*119)%792;
    for(let k=0;k<=i%3;k++){
      plate([steel,0x883720,0x546a67][(i+k)%3],x,-85+23*k,z,23,22,49);
      for(const b of [-1,1])plate(grey,x,-85+23*k,z+b*19,24,22.5,2);
    }
  }
  banks=moving;
  const arcs=Array.from({length:4},()=>{const l=new T.PointLight(0x62d8ff,0,67);scene.add(l);return l});
  const dummy=new T.Vector3();
  function technician(x,y,z,t,id,walk,side){
    const suit=(id+1)%3?0xf08132:0xc2c6c8,step=walk?sin(t*6.1)*.43:0;
    const lean=walk?.04:.16+.11*sin(t*2+id);
    for(const d of [-1,1]){
      const arm=d*step;
      plate(0x223248,x+d*.82,y+2.4,z+arm*1.7,1.32,4.5,1.64,arm);
      plate(black,x+d*.82,y+.54,z+arm*3+.35,1.58,1.11,2.2);
    }
    plate(suit,x,y+5.94,z,3.53,3.98,2.45,0,0,side*lean);
    plate(white,x,y+6.5,z,3.72,.45,2.6);
    plate(0x24283c,x+side*.68,y+5.25,z-.91,2.8,2.28,1.38);
    plate(ice,x+side*1.52,y+5.5,z-1.66,.77,.4,.45,0,1);
    for(const d of [-1,1]){
      if(!walk&&d<0){
        plate(suit,x-side*2.5,y+6.2,z,3.9,1.12,1.31,0,0,.26*side);
        plate(black,x-side*4.45,y+6.14,z,1.48,1.23,1.58);
      }else plate(suit,x+d*2.05,y+5.4,z-step*d*.97,1.05,3.51,1.48,-d*step);
    }
    const tx=x-side*lean*3.8;
    plate(white,tx,y+8.93,z,2.98,2.71,2.69);
    plate(id%2?yellow:white,tx,y+9.9,z,3.45,.91,3);
    plate(black,tx,y+8.88,z+(walk?1.33:0),walk?2.52:3.12,1.11,walk?.4:2.73);
    plate(ice,tx-side*1.56,y+9.04,z,.18,.31,1.65,0,1);
  }
  const view={yaw:-1.06,pitch:.5,span:498,x:0,y:0,z:0};
  const mounts=fleet.map(hull=>{
    const groups=Array.from({length:8},()=>[]);
    hull.traverse(o=>{
      const m=/^(gun|Launcher|Torpedo tube|Arc emitter|rail|aa)(?: \d+)?$/.exec(o.name);
      if(!m)return;
      const j=yardSlots[['gun','Launcher','Torpedo tube','Arc emitter','rail','aa'].indexOf(m[1])];
      groups[j].push(o);
    });
    return groups;
  });
  function leaders(c,v){
    const points=[];
    const group=mounts[v.id];
    const focus=v.pins.find(pin=>pin.el.matches(':hover,:focus-visible'));
    c.save();c.lineJoin='round';
    for(const pin of v.pins){
      const {slot,el}=pin;
      const lift=slot===1||slot===5||slot===7?13:0;
      let best=-Infinity;
      for(const anchor of group[slot]){
        const q=dummy.set(0,lift,0).applyMatrix4(anchor.matrixWorld).project(cam);
        if(q.z>1||q.z< -1||Math.abs(q.x)>.97||Math.abs(q.y)>.66)continue;
        const x=800+800*q.x,y=450-450*q.y;
        if(focus===pin){
          c.fillStyle='#ffce77';c.fillRect(x-2,y-2,4,4);
        }
        // Prefer the near broadside and keep each leader on the same physical mount while orbiting.
        const bow=slot===1?1:slot===2||slot===7?-1:0;
        const score=-q.z*70000+bow*anchor.position.z*.56+(pin.anchor===anchor?56:0)-Math.max(0,Math.abs(x-800)-465);
        if(score>best){best=score;pin.next=anchor;pin.x=x;pin.y=y}
      }
      const visible=best!==-Infinity;
      if(el.hidden===visible)el.hidden=!visible;
      if(visible){pin.anchor=pin.next;points.push(pin)}
    }
    if(v.empty!==!points.length){
      v.empty=!points.length;
      $('bayReturn').hidden=!v.empty;
    }
    points.sort((a,b)=>a.x-b.x+((a.ax||800)-(b.ax||800))*.012);
    const split=Math.max(points.length-3,Math.min(3,points.filter(p=>p.x<800).length));
    for(const [side,bank] of [[1,points.slice(0,split)],[-1,points.slice(split)]]){
      bank.sort((a,b)=>a.y-b.y+((a.ay||450)-(b.ay||450))*.055);
      bank.forEach((pin,i)=>{
        const {x,y,el}=pin,active=focus===pin;
        const ax=800-500*side,ay=450+(i-(bank.length-1)/2)*210;
        if(pin.ax!==ax||pin.ay!==ay){
          pin.ax=ax;pin.ay=ay;el.style.top=ay/9+'%';el.classList.toggle('starboard',side<0);
        }
        const joint=ax+side*Math.max(10,Math.abs(x-ax)-Math.abs(y-ay));
        c.globalAlpha=focus&&!active?.24:1;
        c.beginPath();c.moveTo(ax,ay);c.lineTo(joint,ay);c.lineTo(x,y);
        c.strokeStyle='#010c1cbb';c.lineWidth=active?5:3.4;c.stroke();
        c.strokeStyle=active?'#ffda83':'#92e7ffdc';c.lineWidth=active?2.6:1.45;c.stroke();
        c.fillStyle='#001323be';c.beginPath();c.arc(x,y,active?12:7,0,2*PI);c.fill();c.stroke();
        c.fillStyle=active?'#ffda83':'#c1f4ff';c.fillRect(x-2,y-2,4,4);
      });
    }
    c.restore();
  }
  function render(canvas,settings,t,dt){
    const {id,goal}=settings;
    const fac=1-Math.exp(-dt*7.4);
    for(const k in view)view[k]+=(goal[k]-view[k])*fac;
    moving.forEach(b=>b.count=0);
    const start=Math.min(1,(t-settings.arrival)/3.25),inertia=(1-start)**3;
    const position=fleet[id].position;
    position.set(0,1.4*sin(t*.81)+68*inertia,-112*inertia);
    fleet.forEach((o,i)=>o.visible=i===id);
    const bright=t<settings.working;
    const near=[153,154,167,151,187,193][id];
    for(let j=0;j<4;j++){
      const side=j%2?1:-1,z=(j<2?-99:93)+9*sin(t*.28+j);
      const pad=side*(near+11);
      plate(dark,pad,-15,z,45,8,40);
      plate(yellow,pad,-10,z,44,2,39);
      plate(steel,pad,-8.8,z,42,1,34);
      plate(grey,side*(near+20),-10.9,z+9,9,1.8,28);
      plate(dark,side*(near+18),-11.5,j<2?-127:188,12,3,128);
      plate(yellow,side*(near+24),-10.2,j<2?-127:188,1,1.3,128);
      technician(pad,-8.3,z,t,j,false,side);
      technician(side*(near+20),-10,z+20,t,j+2,false,side);
      technician(side*(near+18),-10,(j<2?-185:130)+(t*14+j*22)%115,t,j,true,side);
      const ax=side*(near+5),h=-1+sin(t*4+j)*.72;
      const arc=(bright||sin(t*2.07+j*2.4)>-.34)&&start>.34;
      const lamp=arcs[j];lamp.position.set(ax,h+4,z);lamp.intensity=arc?470*(.92+.33*cos(t*58)):0;
      if(arc){
        plate(0xd2ffff,ax,h,z,2.7,2.9,3.3,0,1);
        for(let i=0;i<(bright?52:24);i++){
          const q=(t*1.32+i*.618+j*.38)%1;
          plate(i%3?0xffad36:0xe3ffff,ax+side*q*(7+7*sin(i)),h+q*(7+15*cos(i*2.74))-q*q*23,z+q*(15*sin(i*9.7)),.48,1.11,.41,i*q,1);
        }
      }
      const gx=side*(near+70),lift=28+15*cos(t*.51+j),gz=z-41;
      plate(steel,gx,-24,gz,17,152,15);
      plate(yellow,gx,lift,gz,24,16,21);
      plate(black,gx,lift+5,gz,26,4,22);
      plate(yellow,gx-side*34,lift,gz,68,9,8);
      plate(grey,gx-side*68,lift-7,gz,3,21,3);
      plate(hot,gx-side*68,lift-18,gz,8,4,7,0,1);
      for(let i=-3;i<=3;i++)plate(black,gx-side*(36+i*8),lift,gz+4.3,4,10,1,0,0,.35);
      const tz=((t*39+j*190)%744)-372;
      plate(black,side*238,-88,tz,25,11,43);
      plate(j%2?hot:yellow,side*238,-81,tz,23,6,40);
      plate(ice,side*238,-85,tz+22,20,3,1,0,1);
    }
    moving.forEach(m=>m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true);
    const r=view.span*1.52,d=r*cos(view.pitch);
    cam.position.set(view.x+d*sin(view.yaw),view.y+r*sin(view.pitch),view.z+d*cos(view.yaw));
    cam.lookAt(view.x,view.y,view.z);
    const shadow=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=true;renderer.render(scene,cam);renderer.shadowMap.enabled=shadow;
    const c=canvas.getContext('2d');c.drawImage(renderer.domElement,0,0,1600,900);
    for(const l of arcs){
      if(l.intensity<1)continue;
      const q=dummy.copy(l.position).project(cam);
      const x=800+800*q.x,y=450-450*q.y;
      if(l.position.x*cam.position.x<0)continue;
      const size=Math.min(82,9300/view.span);
      const g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,'#ffffffed');g.addColorStop(.24,'#9dffff79');g.addColorStop(1,'#257cff00');
      c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
    }
    if(settings.labels)leaders(c,settings);
  }
  return render
}
let yardView;
const yardSlots=[1,2,3,4,5,7];
function yardCamera(n){
  const side=[153,154,167,151,187,193][yardView.id];
  const [yaw,pitch,span,x,y,z]=[[-1.11,.61,564,0,0,0],[-.97,.47,74,-side-17,-.5,-95],[-2.42,.42,239,0,1,-220],[-.87,.66,217,0,23,180]][n];
  yardView.goal={yaw,pitch,span,x,y,z};
  for(const b of panel.querySelectorAll('[data-action="bay"]'))b.classList.toggle('chosen',Number(b.dataset.value)===n);
}
function hangar(id=p.selected){
  yardView={id,arrival:elapsed,working:0};
  dialog('hangar','Pacific Guard   /   Yokosuka HQ','Dry dock   /   '+ships[id][1],`
    <canvas id="serviceBay" width="1600" height="900" aria-label="Drag to rotate and scroll to zoom the docked ship"></canvas>
    <div class="bayTop"><button id="bayToggle" aria-pressed="false" aria-controls="bayPins">${badge('target')}Hardpoints</button>${['Hull','Crew','Engines','Bow'].map((label,n)=>'<button data-action="bay" data-value="'+n+'">'+label+'</button>').join('')}</div>
    <div id="bayPins" hidden>
      ${yardSlots.map((i,n)=>`<button class="bayPin" hidden data-action="engineer" data-value="${i}">
        <kbd>${slots[n][0]}</kbd><span>${engNames[i]}<small>${i===7?'3 modes':engModels[(p.fit>>>(i*2))&3]} / LV ${p[tiers[i][2]]}</small></span>${badge(tiers[i][0])}
      </button>`).join('')}
      <button id="bayReturn" data-action="bay" data-value="0" hidden>Show all mounts</button>
    </div>
    <div class="bayBar"><section><div id="yardStatus"></div><span id="yardBill"></span></section>
    <button data-action="yardService"></button>
    <button class="yardExit" data-action="back">${badge('back')}Shipyard</button></div>
    <div class="bayHelp">Drag to rotate &nbsp; / &nbsp; Scroll to zoom</div>`,'hangar');
  yardCamera(0);
  yardView.pins=Array.from(panel.querySelectorAll('.bayPin'),el=>({el,slot:Number(el.dataset.value)}));
  $('bayToggle').onclick=()=>{
    yardView.labels=!yardView.labels;
    $('bayToggle').setAttribute('aria-pressed',yardView.labels);
    $('bayPins').hidden=!yardView.labels;
    sfx.play('select');
  };
  function move(e){
    const v=yardView.goal;
    v.yaw-=(e.clientX-drag.x)*.009;
    v.pitch=clamp(v.pitch+(e.clientY-drag.y)*.006,.13,1.46);
    drag={x:e.clientX,y:e.clientY};
  }
  const el=$('serviceBay');let drag=null;
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY}};
  el.onpointermove=e=>{if(drag)move(e)};
  el.onpointerup=el.onpointercancel=()=>{drag=null};
  el.onwheel=e=>{e.preventDefault();const v=yardView.goal;v.span=clamp(v.span*Math.exp(e.deltaY*.0012),66,730)};
  yardRead();
}
function yardRead(service=false){
  let cost=0,count=0;
  for(let i=1;i<=7;i++){const n=100-p['hp'+i];cost+=n;if(n)count++}
  const item=button('yardService'),id=yardView.id,price=core.price(shipItem(id));
  if(yardView.equipped!==(id===p.selected)){
    yardView.equipped=id===p.selected;
    for(const {el,slot} of yardView.pins){
      el.disabled=!yardView.equipped;
      el.title=el.disabled?'Fleet loadout preview':'Open '+engNames[slot].toLowerCase()+' blueprint';
    }
  }
  if(id!==p.selected){
    textAt('yardStatus',chassis[id][0]+'  /  Dock preview');
    textAt('yardBill',cash(core.armor(id))+' hull  •  '+cash(fleetShield(id))+' shield');
    item.textContent=price?'Buy  /  '+cash(price)+' CR':'Equip';item.disabled=price>p.credits;
    if(price&&p.level<fleetRanks[id]){item.disabled=true;item.textContent='Requires LV. '+fleetRanks[id]}return;
  }
  if(service){
    if(cost<=p.credits)for(let i=1;i<=7;i++)core.service(i);
    save();yardView.working=elapsed+3.5;
    sfx.play('repair');yardRead();return;
  }
  const until=yardView.working-elapsed;
  textAt('yardStatus',until>0?'Service check   /   '+Math.ceil(until)+' s':elapsed-yardView.arrival<2.6?'Docking   /   Berth 04':count?count+' systems need service':yardView.working?'Service complete':'Crew on station');
  textAt('yardBill',cash(p.credits)+' CR  /  '+(count?'Restore all systems':'Hull ready'));
  item.textContent=cost?'Repair  /  '+cost+' CR':'Run check';item.disabled=until>0||cost>p.credits;
}
