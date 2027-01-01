'use strict';
const assert=require('node:assert/strict');
const fresh=require('./blood-sim.cjs');
const weaponBits=[16,1,32,64,4];
const names=['Cadet','Standard','Veteran'];
function resume(c){
  const clone=fresh();
  clone.restore({...c.p});
  assert(clone.loadFlight(JSON.parse(JSON.stringify(c.snapshot())),'battle'));
  return clone;
}

// Blood ticks at 60 Hz. Approximate the browser's staggered barrage, leaving time
// for each salvo to finish. Only the expert uses exposed cores and shield pulse.
function fly(c,pilot){
  const s=c.s,expert=pilot==='expert',engaged=expert||pilot==='rookie';
  let next=0,slot=0,shadow=null,hits=0;
  for(let i=0;i<12000&&s.phase===1;i++){
    const live=pilot==='idle'?[]:c.enemies.filter(e=>e.kind&&e.hp>0&&!e.incoming&&Math.hypot(e.x-s.x,e.y-s.y)<1640);
    const target=live.find(e=>e.id===s.saboteur)||live.find(e=>e.kind===5)||live.find(e=>e.kind===4)||live[0];
    let keys=i===0&&expert?8192:0;
    if(target){
      keys|=2048|8;
      if(!engaged&&i%120===0)keys|=1;
      if(engaged&&i>=next&&!s.windup&&!s.salvos&&!s.salvoLeft){
        const wait=[s.cannon,s.salvo,s.fish,s.arc,1-s.charge];
        for(let n=0;n<weaponBits.length;n++){
          const w=slot++%weaponBits.length;
          if(wait[w]>0)continue;
          keys|=weaponBits[w];
          next=i+(expert?34:60);
          break;
        }
      }
      if(engaged&&s.elapsed>=1&&!s.drop)keys|=256;
      if(expert&&s.shield<s.capacity*.3&&!s.pulse)keys|=2;
    }
    const repair=engaged&&s.kits&&s.hull<(expert?s.armor-165:s.armor*.45);
    const hp=s.hull+s.shield;
    const dx=engaged?Math.sin(i*.012)*(expert ? .42 : .15):0;
    const dy=engaged?Math.cos(i*.013)*(expert ? .49 : .20):0;
    const x=target?.x??s.x+550,y=target?.y??s.y,id=target?.id??0;
    function tick(sim){
      sim.camera(sim.s.viewX+800,sim.s.viewY+450,0,.47);
      sim.sight(id,expert?id:0,expert&&id?1:0);
      if(repair)sim.repair(0);
      sim.tick(dx,dy,x,y,keys);
    }
    tick(c);
    if(shadow)tick(shadow);
    if(s.sector!==3)continue;
    for(let n=0;n<s.signals;n++){
      const kind=c.events[n].kind;
      if(kind===10&&expert&&!shadow)shadow=resume(c);
      if(kind===11&&hp-s.hull-s.shield>40)hits++;
    }
  }
  if(s.sector===3&&expert){
    assert(shadow,'Expected a beam warning before victory');
    assert.deepEqual(shadow.snapshot(),c.snapshot(),'Restoring during a telegraph changed the outcome');
  }
  return {phase:s.phase,seconds:Math.floor(s.elapsed),hp:Math.floor(s.hull),hits};
}

function finale(difficulty,route,upgraded){
  const c=fresh();
  if(upgraded)c.restore({level:6,hull:3,cannon:3,wing:3,division:7});
  c.start(difficulty);
  for(let sector=1;sector<=3;sector++){
    assert.equal(c.s.sector,sector);
    c.supplies(2);
    assert(c.orders(0,0));
    c.approach(0);
    if(sector===3)return c;
    assert.equal(fly(c,'expert').phase,2,'Failed to reach refit '+sector);
    c.claim();
    assert(c.next(sector===1?1:0,route));
  }
}

const runs=[];
for(const difficulty of [0,1,2])for(const route of [1,2])for(const upgraded of [false,true]){
  const start=finale(difficulty,route,upgraded);
  const label=[names[difficulty],route,upgraded?'fleet':'stock'].join(' ');
  const results={};
  for(const pilot of ['idle','light','rookie','expert'])results[pilot]=fly(resume(start),pilot);
  runs.push({label,difficulty,route,upgraded,...results});
  console.log(label,...Object.entries(results).map(([pilot,r])=>pilot+' '+r.seconds+'s/'+r.hp+'HP'));
}
for(const {label,difficulty,route,upgraded,idle,light,rookie,expert} of runs){
  if(upgraded){
    const stock=runs.find(r=>r.difficulty===difficulty&&r.route===route&&!r.upgraded);
    assert(expert.hp>stock.expert.hp||expert.seconds<stock.expert.seconds,label+' upgrades did not help');
  }
  assert.equal(idle.phase,3,label+' passive defenses should lose');
  assert.equal(light.phase,3,label+' stationary missiles should lose');
  if(difficulty<2){
    assert(idle.hits>=2,label+' stationary pilot missed repeated beam damage');
    assert(light.seconds>=30,label+' lost before an opportunity to recover');
  }
  assert([3,4].includes(expert.phase)&&[3,4].includes(rookie.phase),label+' fight timed out');
  if(difficulty<2||upgraded)assert.equal(expert.phase,4,label+' expert failed');
  if(difficulty===0||(difficulty===1&&upgraded)){
    assert.equal(rookie.phase,4,label+' active rookie failed');
    assert(expert.seconds<rookie.seconds,label+' precision and defenses gave no time advantage');
  }
  if(difficulty===2)assert.equal(rookie.phase,3,label+' Veteran pressure too low');
}
