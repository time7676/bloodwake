function makeSupport(T,world,scene,pos){
  const s=world.s,wing=[];
  const v=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3();
  function update(t,dt,hero){
    const primary=world.enemies.find(e=>e.kind&&e.id===s.lock);
    for(let i=0;i<3;i++){
      if(!(s.division&(1<<i))){if(wing[i])wing[i].root.visible=false;continue}
      const ship=wing[i]??=buildVessel(T,[3,5,4][i]);
      const o=ship.root;
      const focus=primary;
      if(!o.parent){scene.add(o);o.scale.setScalar([.195,.213,.258][i])}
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
  return {update,track,fire};
}
function makeReadout(world,c,prefs,project,pos){
  const saved=Array.from(world.enemies,()=>({})),pips=[];
  let seq=0;
  function before(){
    for(let i=0;i<saved.length;i++){
      const a=world.enemies[i],b=saved[i];
      b.id=a.id;b.hp=a.hp;b.kind=a.kind;
    }
  }
  function after(){
    const s=world.s;
    let crit=-1;
    for(let j=0;j<s.signals;j++)if(world.events[j].kind===42)crit=world.events[j].a;
    for(let i=0;i<saved.length;i++){
      const a=world.enemies[i],b=saved[i];
      if(!b.kind||b.id!==a.id)continue;
      const d=b.hp-Math.max(0,a.hp);
      if(d<.01)continue;
      const heavy=crit===b.id||d>=295;
      const merge=pips.find(f=>f.id===a.id&&f.t<.145&&f.critical===(a.id===crit));
      if(merge){
        merge.score+=d;merge.t=0;merge.big=merge.big||heavy||merge.score>300;
      }else{
        const side=++seq%2?1:-1;
        pips.push({id:a.id,t:0,point:pos(a.x,a.y),score:d,critical:a.id===crit,big:heavy,side,
          life:heavy?1.03:.73,wide:b.kind===4?82:b.kind===5?64:24,height:seq%3*15});
        if(pips.length>31)pips.shift();
      }
    }
  }
  function draw(dt){
    if(!pips.length)return;
    c.save();c.lineJoin='round';c.textAlign='center';
    for(let i=pips.length-1;i>=0;i--){
      const f=pips[i],a=f.t+=dt;
      if(a>=f.life){pips.splice(i,1);continue}
      const t=a/f.life,[x,y]=project(f.point),n=f.critical||f.big;
      c.globalAlpha=Math.min(1,(1-t)*4);
      const col=f.critical?'#ffe45a':n?'#ffac53':'#ffffef';
      if(a<.155){
        const m=9+17*a/.155;
        c.save();c.translate(x,y);c.rotate(.785);
        for(let j=0;j<4;j++){
          c.rotate(Math.PI/2);c.fillStyle='#140b12';c.fillRect(m-1,-2.8,12,5.6);
          c.fillStyle=col;c.fillRect(m,-1.6,10,3.2)
        }
        c.restore();
      }
      if(!prefs.damageNumbers)continue;
      const flight=prefs.motion?1-Math.pow(1-t,2):.45;
      c.save();c.translate(x+f.side*(f.wide+23+31*flight),y-20-f.height-71*flight);
      const k=prefs.motion?1+.31*Math.sin(Math.min(1,a/.16)*Math.PI):1;
      c.transform(k,0,-.16,k,0,0);
      c.fillStyle=col;c.strokeStyle='#130c18';c.lineWidth=n?6:4;
      c.font='700 '+(f.critical?41:n?33:23)+'px Head';
      const value=Math.max(1,Math.round(f.score)).toLocaleString('en-US');
      c.strokeText(value,0,0);c.fillText(value,0,0);
      if(f.critical){
        c.fillStyle='#180c0d';c.fillRect(-34,-48,68,16);c.fillStyle='#ffda6a';
        c.font='700 14px Head';c.fillText('CORE HIT',0,-35);
      }
      c.restore();
    }
    c.restore();
  }
  return {before,after,draw,reset:()=>{pips.length=seq=0}};
}
