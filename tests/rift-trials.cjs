'use strict';
const assert=require('node:assert/strict');
const fresh=require('./blood-sim.cjs');

// Fixed response sequences keep the same delays, aim chances and repair habits
// across releases. These are simulation inputs, not measurements of real players.
const profiles={
 learning:{think:78,accuracy:.53,focus:.3,part:.02,heal:.34,repairDelay:3.4,deploy:14,pulse:16,motion:.25,hold:.72},
 typical:{think:46,accuracy:.72,focus:.57,part:.16,heal:.45,repairDelay:2.6,deploy:8,pulse:8,motion:.49,hold:.87},
 skilled:{think:18,accuracy:.92,focus:.8,part:.68,heal:.61,repairDelay:1,deploy:3,pulse:3,motion:.75,hold:.97},
 idle:{think:150,accuracy:0,focus:0,part:0,heal:0,repairDelay:1000,deploy:1000,pulse:1000,motion:0,hold:0}
}
const cooldown=['cannon','salvo','fish','arc','charge'],fire=[16,1,32,64,4]
function fight(c,profile,seed) {
 let rng=seed*21561+86247;
 const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const p={...profiles[profile]},s=c.s;
 let next=0,target,good=false,weak=false,hold=false,x,y,spacing=0,cycle=0,healing=0,deploy=60*p.deploy,pulse=60*p.pulse,sp=rand()*6.28;
 const range=e=>Math.hypot(e.x-s.x,e.y-s.y);
 for(let i=0;i<10800&&s.phase===1;i++){
   c.camera(s.x,s.y,0,.47);
   let key=i===0?8192:0;
   if(i>=next) {
     next=i+Math.round(p.think*(rand()+.5));
     const live=c.enemies.filter(e=>e.kind&&e.hp>0&&!e.incoming&&range(e)<1600).sort((a,b)=>range(a)-range(b));
     target=(rand()<p.focus&&(live.find(e=>e.id===s.saboteur)||live.find(e=>e.kind===5)||live.find(e=>e.kind===4)))||live[0];
     good=rand()<p.accuracy;weak=rand()<p.part;hold=!!target&&rand()<p.hold;
     x=target?target.x+(rand()-.5)*550:s.x+500;y=target?target.y+(rand()-.5)*550:s.y;
     if(target&&i>=deploy&&!s.drop){key|=256;deploy=i+60*(24+rand()*p.deploy)}
     if(target&&i>=pulse&&!s.pulse&&s.shield<s.capacity*.35){key|=2;pulse=i+60*(13+rand()*p.pulse)}
   }
   const locked=good&&target?.kind&&target.hp>0&&!target.incoming&&range(target)<1640;
   if(locked){x=target.x;y=target.y;c.sight(target.id,weak?target.id:0,weak?1:0)}
   else c.sight(0,0,0);
   spacing=Math.max(0,spacing-1);
   if(!spacing&&!s.windup&&!s.salvos&&!s.salvoLeft){
      if(hold){
       for(let j=0;j<5;j++){const n=(cycle+j)%5; if(n===4?s.charge<1:s[cooldown[n]]>0)continue;
         cycle=(n+1)%5;key|=2056|fire[n];spacing=34;break;}
      } else if((s.difficulty===0||s.pinned)&&s.lock&&!s.cannon)key|=16;
   }
   if(s.kits&&s.hull<s.armor*p.heal){
    if(!healing)healing=i+60*p.repairDelay*(.5+rand());
    if(i>=healing){c.repair(0);healing=0;}
   } else healing=0;
   c.tick(Math.sin(i*.013+sp)*p.motion,Math.cos(i*.011+sp)*p.motion,x,y,key);

 }
 return Number(s.phase===4);
}

function campaign(difficulty,route,gear){
  const c=fresh(),s=c.s;
  if(gear)assert(c.train(1)&&c.buy(3)&&c.buy(4));
  c.start(difficulty,0);
  for(let sector=1;sector<=2;sector++){
    assert.equal(s.sector,sector);
    c.supplies(2);
    c.orders(0,0);
    c.approach(0);
    for(let i=0;i<12000&&s.phase===1;i++){
      c.camera(s.viewX+800,s.viewY+450,0,.47);
      const live=c.enemies.filter(e=>e.kind&&e.hp>0&&!e.incoming&&Math.hypot(e.x-s.x,e.y-s.y)<1640);
      const target=live.find(e=>e.id===s.saboteur)||live.find(e=>e.kind===5)||live.find(e=>e.kind===4)||live[0];
      let keys=i===0?8192:0;
      if(target){
        c.sight(target.id,target.id,1);
        keys|=2048|8;
        if(i%36===0&&s.charge>=1)keys|=4;
        else if(i%6===0)keys|=16|1|32|64;
        if(s.elapsed>=1&&!s.drop)keys|=256;
        if(s.shield<s.capacity*.3&&!s.pulse)keys|=2;
      }else c.sight(0,0);
      if(s.kits&&s.hull<s.armor-165)c.repair(0);
      c.tick(Math.sin(i*.012)*.42,Math.cos(i*.013)*.49,target?.x??s.x+550,target?.y??s.y,keys);

    }
    assert.equal(s.phase,2,'Campaign failed in sector '+sector);
    c.claim();
    assert(c.next(sector===1?1:0,route));
  }
  return c;
}
const snapshots={};
function config(d,gear,n){
 const route=(Math.floor(n/3)%2)+1;
 const id=[d,gear,route].join('.');
 if(!snapshots[id]){
   const c=campaign(d,route,gear);
   snapshots[id]={sim:c.snapshot(),p:{...c.p}};
 }
 const c=fresh(); c.restore(snapshots[id].p);assert(c.loadFlight(snapshots[id].sim,'battle'));
 c.supplies(Math.floor(n/6)%3,0);c.contract(0);c.orders(0,0);c.approach(n%3);return c;
}

// Two loadouts × two routes × three supply packages × three approaches × three seeds.
for(const d of [0,1]){
  for(const profile of Object.keys(profiles)){
    let wins=0;
    for(const gear of [0,1])for(let n=0;n<54;n++)wins+=fight(config(d,gear,n),profile,n);
    console.log(d?'Standard':'Cadet',profile,wins+'/108');
    if(profile==='idle')assert.equal(wins,0);
  }
}
