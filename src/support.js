function makeSupport(T,world,scene,pos){
  const s=world.s,wing=[];
  const v=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3();
  const ferries=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({flatShading:true}),96);
  const skiff=new T.Object3D(),piece=new T.Object3D(),matrix=new T.Matrix4(),paint=new T.Color();
  const lantern=new T.Vector3();
  ferries.name='Lantern Six / harbor shuttle convoy';
  ferries.frustumCulled=false;ferries.count=0;scene.add(ferries);
  function panel(color,x,y,z,w,h,d,yaw=0){
    piece.position.set(x,y,z);piece.rotation.set(0,yaw,0);
    piece.scale.set(w,h,d);piece.updateMatrix();
    const i=ferries.count++;
    ferries.setMatrixAt(i,matrix.multiplyMatrices(skiff.matrix,piece.matrix));
    ferries.setColorAt(i,paint.setHex(color));
  }
  function convoy(t){
    const city=s.sector===1;
    ferries.count=0;
    if(t<0||s.sector===3||s.phase===3)return;
    // Independent route. The evacuation is resolved by the defence and relay objectives.
    const x=city?420-64*t:-570+37*t;
    const y=city?228+7*t:176+6*t;
    for(let i=0;i<3;i++){
      const wing=i===0?0:i===1?-1:1;
      skiff.position.copy(pos(x+(city?-1:1)*i*163,y+wing*99,248+18*wing+3*Math.sin(.78*t+i)));
      skiff.rotation.set(-.028,city?-1.007:2.066,.06*Math.sin(i+t*.42),'YXZ');
      skiff.scale.setScalar(i?.74:.96);
      skiff.updateMatrix();
      if(!i)lantern.copy(skiff.position);
      panel(0x273842,0,0,0,31,12,93);
      panel(0xe2e2d3,0,7,0,24,8,75);
      panel(0xb37f44,0,1,46,21,11,14);
      panel(0x29333f,0,9,34,23,6,16);
      panel(0xfeeab1,0,10,40,20,3,5);
      panel(0xe58831,0,12,-5,6,2,58);
      panel(0x253040,0,1,-24,72,4,14);
      for(const k of [-1,1]){
        panel(0xf3eabb,20*k,0,12,9,6,55,.17*k);
        panel(0x3b474f,29*k,1,-24,11,10,42);
        panel(0xfd9921,29*k,1,-45,10,9,5);
        panel(0xf49838,29*k,10,-34,5,15,15);
        panel(0xffe684,14*k,6,-3,3,3,50);
      }
    }
    ferries.instanceMatrix.needsUpdate=true;
    ferries.instanceColor.needsUpdate=true;
  }
  function labels(c,project,forces,scale,t){
    c.save();c.textAlign='center';c.font='500 14px Mono';
    function tag(p,text,color,amount=1){
      if(!p)return;
      const [x,y]=project(p);
      if(x<80||x>1520||y<105||y>777)return;
      const span=Math.max(14,Math.min(31,scale*44));
      const tip=y-8-span*.5;
      c.fillStyle='#041017ce';c.fillRect(x-span/2-1,tip-1,span+2,4);
      c.fillStyle=color;c.fillRect(x-span/2,tip,span*amount,2);
      if(!text)return;
      c.lineWidth=3;c.strokeStyle='#06121ffe';
      c.strokeText(text,x,tip-6);c.fillText(text,x,tip-6);
    }
    if(ferries.count&&s.quiet&&t<5.85)tag(lantern,'LANTERN  06','#ffda96');
    if(forces.mech&&s.mech>0){
      const ratio=Math.min(1,s.mech/12);
      tag(forces.mech,s.mech>10.5?reserveUnit().name.toUpperCase():'','#9affdc',ratio);
      if(s.frame===4)for(let j=1;j<3;j++)tag(forces.sortiePorts[j],'','#9affdc',ratio);
    }
    for(let i=0;i<6;i++)if(forces.marks[i]&&!(s.lost&(1<<i))){
      tag(forces.marks[i],'',s.disruption>0?'#ff8766':s.pinned?'#98ffce':'#9be0f1');
    }
    for(let i=0;i<wing.length;i++){
      const ship=wing[i];
      if(!ship?.root.visible)continue;
      tag(ship.root.position,s.quiet&&t<3?['SHRIKE','LUMEN','MAUL'][i]:'',s.disruption>0?'#ff8766':'#9affdc');
    }
    c.restore();
  }
  function update(t,dt,hero){
    convoy(t);
    const primary=world.enemies.find(e=>e.kind&&e.id===s.lock);
    for(let i=0;i<3;i++){
      if(!(s.division&(1<<i))){if(wing[i])wing[i].root.visible=false;continue}
      const ship=wing[i]??=buildVessel(T,escortHull[i]);
      const o=ship.root;
      const focus=primary;
      if(!o.parent){fitEscort(T,o,i);scene.add(o);o.scale.setScalar([.195,.213,.258][i])}
      o.visible=s.hull>0||t<2;
      if(!o.visible)continue;
      const theta=hero.rotation.y+Math.PI*.5;
      const a=[-397,387,0][i]+15*Math.sin(t*.62+i),b=[-84,35,-673][i]-s.rating*28+22*Math.sin(t*.34+i);
      axis.set(a*Math.sin(theta)+b*Math.sin(hero.rotation.y),-46+i*37+10*Math.cos(t*1.31+i),a*Math.cos(theta)+b*Math.cos(hero.rotation.y)).add(hero.position);
      if(t<=.06||o.position.distanceTo(axis)>1300)o.position.copy(axis);
      o.position.lerp(axis,1-Math.exp(-dt*2.9));
      const yaw=focus?Math.atan2(target.copy(pos(focus.x,focus.y)).x-o.position.x,target.z-o.position.z):hero.rotation.y;
      o.rotation.y+=Math.atan2(Math.sin(yaw-o.rotation.y),Math.cos(yaw-o.rotation.y))*(1-Math.exp(-dt*1.85));
      o.rotation.z=.083*Math.sin(t*1.3+i);o.rotation.x=.036*Math.cos(t*1.72);

      ship.animate(t,0,0,1,0,dt);
    }
  }
  const gun=[-1,-1,-1];
  function track(dt){
    if(!s.division)return;
    let id=0;
    for(let i=0;i<3;i++){
      const ship=wing[i];
      if(!ship?.root.visible)continue;
      const priority=i===0&&s.saboteur?s.saboteur:s.lock;
      const foe=world.enemies.find(e=>e.kind&&!e.incoming&&e.id===priority&&Math.hypot(e.x-s.x,e.y-s.y)<=1650)||world.enemies.find(e=>e.kind&&e.id===s.lock);
      if(!foe)continue;
      const goal=pos(foe.x,foe.y);
      const ready=ship.aim(goal,[goal],dt,goal);
      if(s.squadTurn%3!==i)continue;
      const port=ready.guns.findIndex((ok,k)=>ok&&ship.clear('gun',k,goal));
      if(port>=0){gun[i]=port;id=foe.id}
    }
    world.escortSight(id);
  }
  function fire(slot,to){
    const ship=wing[slot];
    if(!ship||!ship.root.visible)return null;
    if(gun[slot]>=0){
      const k=gun[slot],tip=ship.muzzle('gun',k);
      ship.kick(k);return tip;
    }
    let pick=0,quality=-Infinity;
    for(let i=0;i<ship.guns.length;i++){
      const from=ship.muzzle('gun',i),dir=v.subVectors(to,from).normalize();
      const n=ship.direction('gun',i).dot(dir)+(ship.clear('gun',i,to)?3:0);
      if(n>quality){quality=n;pick=i}
    }
    const from=ship.muzzle('gun',pick);
    ship.kick(pick);return from;
  }
  return {update,track,fire,labels};
}
function makeReadout(world,c,prefs,project,pos,contact,breachHit){
  const saved=Array.from(world.enemies,()=>({})),pips=[],cores=new Set();
  const digits=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
  let tick=0;
  function before(){
    for(let i=0;i<saved.length;i++){
      const a=world.enemies[i],b=saved[i];
      b.id=a.id;b.hp=a.hp;b.kind=a.kind;
    }
  }
  function after(){
    const s=world.s;
    tick++;
    cores.clear();
    for(let j=0;j<s.signals;j++)if(world.events[j].kind===42)cores.add(world.events[j].a);
    let burst=0;
    for(let i=0;i<saved.length;i++){
      const a=world.enemies[i],b=saved[i];
      if(!b.kind||b.id!==a.id)continue;
      // The slot can already be empty when resolve() reports a kill.
      // Count only hull removed, including the last hit of a salvo.
      const d=b.hp-Math.max(0,a.hp);
      if(!(d>=.01)||!Number.isFinite(d))continue;
      const breach=a.flash>.12,core=cores.has(b.id),kill=a.hp<=0;
      const tag=breach?'2.5× BREACH':core?'CORE HIT':'';
      const spot=contact?.(a)??pos(a.x,a.y);
      const point=spot.clone?.()??spot;
      let prev;
      for(let j=pips.length-1;j>=0;j--){
        if(pips[j].id===a.id){prev=pips[j];break}
      }
      // Fixed simulation ticks keep the grouping identical across frame rates.
      const combine=prev&&prev.tag===tag&&!prev.kill&&tick-prev.start<=(tag?31:13);
      const f=combine?prev:{id:a.id,start:tick,t:0,score:0,tag,breach,
        side:prev?-prev.side:1,
        wide:b.kind===4?76:b.kind===5?58:23};
      f.score+=d;f.point=point;f.kill=kill;f.pulse=f.t;
      f.value=digits.format(Math.max(1,f.score));
      f.big=!!tag||kill||f.score>=295;
      f.life=tag?.96:f.big?.82:.62;
      if(combine)continue;
      if(breach)breachHit?.(point,a);
      if(prefs.motion)f.t=-Math.min(.075,burst++*.025);
      for(let j=pips.length-1;j>=0;j--){
        if(pips[j].id===a.id&&pips[j]!==prev)pips.splice(j,1);
      }
      pips.push(f);
      if(pips.length>28)pips.shift();
    }
  }
  function hit(x,y,a,f,color){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);
    const t=prefs.motion?a/.17:.24;
    const reach=8+t*(f.big?19:11);
    c.globalAlpha*=1-t*t;
    for(let j=0;j<4;j++){
      const length=(f.breach||f.kill?17:10)*(1-.54*t);
      c.rotate(Math.PI/2);
      c.fillStyle='#170c18';c.fillRect(reach-1,-2.5,length+2,5);
      c.fillStyle=color;c.fillRect(reach,-1.4,length,2.8);
      if(f.breach&&prefs.motion){
        c.fillStyle='#fff4cd';
        c.fillRect(reach+length+3+9*t,-1,6*(1-t),2);
        c.fillStyle='#ff762b';c.fillRect(reach+4,-6,7*(1-t),2);
      }
    }
    c.restore();
  }
  function draw(dt,tags=[]){
    if(!pips.length)return;
    c.save();c.lineJoin='round';c.textAlign='center';c.textBaseline='alphabetic';
    for(let i=pips.length-1;i>=0;i--){
      const f=pips[i],a=f.t+=dt;
      if(a>=f.life){pips.splice(i,1);continue}
      if(a<0)continue;
      const t=a/f.life,[x,y]=project(f.point);
      if(!(x>=0&&x<=1600&&y>=0&&y<=900))continue;
      c.globalAlpha=Math.min(1,(1-t)*4);
      const col=f.breach?'#fff09c':f.tag?'#ffdb55':f.big?'#ffaf60':'#fffdf3';
      if(a-f.pulse<.17)hit(x,y,a-f.pulse,f,col);
      if(!prefs.damageNumbers)continue;
      const flight=prefs.motion?1-(1-t)**2:.38;
      const k=prefs.motion?1+(f.big?.21:.11)*Math.sin(Math.min(1,(a-f.pulse)/.15)*Math.PI):1;
      const side=x<175?1:x>1425?-1:f.side;
      const lane=side!==f.side?(f.tag?58:33):0;
      const tx=x+side*(f.wide+(f.tag?53:28)+18*flight);
      const ty=y+(y<165?57+lane+32*flight:-16-lane-57*flight);
      let px=Math.max(71,Math.min(1529,tx)),py=Math.min(867,ty);
      const top=f.tag||f.kill?61:31;
      for(const box of tags){
        if(px+57<box.x||px-57>box.x+box.w||py+6<box.y||py-top>box.y+box.h)continue;
        py=box.y>160?box.y-10:box.y+box.h+top+6;
      }
      c.save();c.translate(px,py);
      c.transform(k,0,-.13,k,0,0);
      c.fillStyle=col;c.strokeStyle='#100b18';c.lineWidth=f.big?5.5:4;
      c.font='700 '+(f.tag?36:f.big?31:23)+'px Head';
      c.strokeText(f.value,0,0);c.fillText(f.value,0,0);
      if(f.tag||f.kill){
        const label=f.tag||'DOWN';
        const tone=f.breach?'#ff9245':f.tag?'#ffdc62':'#ff8054';
        const w=f.breach?54:f.tag?42:29,y0=f.tag?-49:-44;
        c.fillStyle='#130c18';c.fillRect(-w-2,y0-2,2*w+4,22);
        c.fillStyle=tone;c.fillRect(-w,y0,2*w,18);
        c.fillStyle='#180e19';c.font='700 16px Head';c.fillText(label,0,y0+14);
        if(f.kill&&f.tag){
          c.fillStyle='#ff603a';
          c.fillRect(-w-7,y0,4,18);c.fillRect(w+3,y0,4,18);
        }
      }
      c.restore();
    }
    c.restore();
  }
  return {before,after,draw,reset:()=>{pips.length=tick=0;cores.clear()}};
}
