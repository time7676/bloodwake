'use strict';
// Exercise the shipped Blood simulation and save bridge without loading a browser.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {runInNewContext}=require('node:vm');

const html=readFileSync(resolve(process.env.GAME_FILE||__dirname+'/../Bloodwake.html'),'utf8');
const bridgeSource=html.match(/function bridge\(wasm,layout\) \{[\s\S]*?\n\}/);
const args=html.match(/const core=bridge\(Uint8Array.from\(atob\('([^']+)'\),ch=>ch.charCodeAt\(0\)\),(\{[^\n]+\})\);/);
assert(bridgeSource&&args,'Cannot find the bundled Blood bridge and module');
const bridge=runInNewContext('('+bridgeSource[0]+')');
const binary=Buffer.from(args[1],'base64'),layout=JSON.parse(args[2]);
const fresh=()=>bridge(binary,layout);
console.log('Rivals / Blood WASM',createHash('sha256').update(binary).digest('hex').slice(0,12));
const close=(a,b,tolerance=0.001)=>assert(Math.abs(a-b)<tolerance,a+' != '+b);
const signals=c=>c.events.slice(0,c.s.signals);
const hulls=[
  {name:'Tsubame',kind:1,size:104,normal:74,open:3.6,shut:2.5,shots:2,hits:2,damage:25},
  {name:'Tetsu',kind:2,size:172,normal:142,open:0.6,shut:1.3,shots:1,hits:1,damage:48},
  {name:'Horai',kind:3,size:208,normal:159,open:3.7,shut:3.1,shots:1,hits:3,damage:69}
];

function campaign(difficulty,route){
  const c=fresh(),s=c.s;
  assert(c.train(1)&&c.buy(3)&&c.buy(4));
  c.start(difficulty,0);
  const seen=new Set(),actions=new Set(),phases=[];
  let earned=0;
  for(let sector=1;sector<=3;sector++){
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
      for(const e of c.enemies){
        if(!e.kind)continue;
        if(sector!==1)assert.notEqual(e.size,172,'Walker in space');
        if(!e.incoming)seen.add(e.size);
      }
      for(const event of signals(c))actions.add(event.kind);
    }
    phases.push(s.phase);
    assert.equal(s.phase,sector===3?4:2,'Campaign failed in sector '+sector);
    const before=c.p.credits,payout=c.claim();
    assert(payout>0&&c.p.credits===before+payout);
    assert.equal(c.claim(),0);
    earned+=payout;
    if(sector<3)assert(c.next(sector===1?1:0,route));
  }
  for(const hull of hulls)assert(seen.has(hull.size),'Missing '+hull.name);
  for(const kind of [1,5,8,12,14,15,16,17,31,39,42])assert(actions.has(kind),'Missing event '+kind);
  console.log('Campaign',JSON.stringify({difficulty,route,phases,kills:s.kills,score:s.score,earned}));
}

campaign(0,1);
campaign(1,2);

// Run an unmodified opening flight at a rotated 63% view. Read spawn signals
// after tick, by which time each member has taken its first movement step.
function formation(){
  const c=fresh(),s=c.s;
  c.start(1);
  c.approach(0);
  const yaw=.75,zoom=.47*.63;
  let mixed=false,pincer=false;
  for(let i=0;i<2400&&!pincer;i++){
    const x=s.x+80,y=s.y-40;
    c.camera(x,y,yaw,zoom);
    c.tick(0,0,0,0,0);
    if(i<595){
      assert.equal(s.elapsed,0);
      assert(!c.shots.some(p=>p.kind));
      assert.equal(s.wave,0);
    }
    const entries=signals(c).filter(o=>o.kind===31);
    if(!entries.length)continue;
    for(const o of entries){
      const dx=o.x-x,dz=(o.y-y)/.55;
      const u=(Math.cos(yaw)*dx-Math.sin(yaw)*dz)*zoom;
      const v=(Math.sin(yaw)*dx+Math.cos(yaw)*dz)*zoom*.55;
      assert(Math.abs(u)>800||Math.abs(v)>450,'Wave appeared inside the viewport');
      assert(c.enemies.some(e=>e.incoming&&e.kind===o.a&&Math.hypot(e.x-o.x,e.y-o.y)<6));
    }
    if(s.wave===1){
      assert.equal(entries.length,1);
      assert.equal(entries[0].b,2);
      assert(c.enemies.some(e=>e.kind===2&&e.size===172&&e.id!==s.saboteur));
      assert(c.enemies.some(e=>e.kind===2&&e.size===142&&e.id===s.saboteur));
      mixed=true;
    }else if(s.wave===2){
      assert.equal(entries.length,2);
      const [a,b]=entries;
      assert((a.x-x)*(b.x-x)+(a.y-y)*(b.y-y)/(.55*.55)<0,'Pincer must enter from opposite edges');
      assert.equal(c.enemies.filter(e=>e.kind===1&&e.size===104&&e.incoming).length,2);
      pincer=true;
    }
  }
  assert(mixed&&pincer);
  console.log('Opening flight / quiet approach / mixed walker and bomber / two-sided interception');
}

// Isolate one active ship at a time using the same packed checkpoint format
// used by Save & return. Suppress support fire so damage comes from one gun.
function encounter(hull,timer,fire=false){
  const c=fresh();
  c.start(1);
  const data=c.snapshot();
  function assign(group,type,fields){
    const words=Uint32Array.from(data[group]),floats=new Float32Array(words.buffer);
    for(const [name,value] of Object.entries(fields)){
      const i=layout[type].findIndex(field=>field[0]===name);
      assert(i>=0,name);
      (layout[type][i][1]==='f32'?floats:words)[i]=value;
    }
    data[group]=Array.from(words);
  }
  assign(0,'Flagship',{sector:hull.kind===2?1:3,spawn:60,bossSeen:1,boss:1,serial:11,platoon:30,gun:fire?0:30});
  assign(1,'Alien',{id:11,kind:hull.kind,size:hull.size,timer,x:c.s.x+895,y:c.s.y+39,hp:500,armor:500,vx:-66,vy:-15});
  assert(c.loadFlight(data,'battle'));
  return c;
}
function checkHit(hull,timer,weak){
  const c=encounter(hull,timer,true),e=c.enemies[0];
  const {hp,x,y}=e;
  c.sight(e.id,0);
  c.tick(0,0,x,y,0);
  const event=signals(c).find(o=>o.kind===1);
  assert(event&&e.x!==x&&e.y!==y);
  close(event.a,e.x);
  close(event.b,e.y);
  assert.equal(c.exposed(0),weak?1:0);
  close(e.flash,weak?.15:.072);
  assert(e.hp<hp);
  return hp-e.hp;
}
function attacks(hull){
  const c=encounter(hull,0),e=c.enemies[0],times=[];
  let resumed,hits=0;
  for(let i=0;i<194;i++){
    if(i===10){
      resumed=fresh();
      assert(resumed.loadFlight(c.snapshot(),'battle'));
    }
    c.tick(0,0,0,0,0);
    if(resumed){
      resumed.tick(0,0,0,0,0);
      assert.equal(resumed.exposed(0),c.exposed(0));
      assert.equal(resumed.s.signals,c.s.signals);
    }
    const events=signals(c);
    hits+=events.filter(o=>o.kind===4).length;
    const launch=events.find(o=>o.kind===7&&o.a===e.id);
    if(!launch)continue;
    times.push(i);
    const dx=c.s.x-e.x,dy=c.s.y-e.y;
    const scale=e.size*.30/Math.hypot(dx,dy/.55);
    close(launch.x,e.x+dx*scale);
    close(launch.y,e.y+dy*scale);
    const shots=c.shots.filter(p=>p.kind===1&&p.age<.017);
    assert.equal(shots.length,hull.shots);
    for(const p of shots){
      close(p.x-p.vx*p.age,launch.x);
      close(p.y-p.vy*p.age,launch.y);
      assert(p.vx*dx+p.vy*dy>0);
    }
  }
  assert.deepEqual(times,hull.kind===3?[0,20,39]:[0]);
  assert.equal(hits,hull.hits);
  close(c.s.capacity-c.s.shield,hull.damage);
  assert.deepEqual(resumed.snapshot(),c.snapshot(),'Resume changed motion or repeated a shot');
  const normal=checkHit(hull,hull.shut,false);
  const critical=checkHit(hull,hull.open,true);
  close(critical,2.5*normal);
  close(checkHit({...hull,size:hull.normal},hull.open,false),normal);
  console.log(hull.name,'/ fire ticks',times,'/',hits,'hits / 2.5x damage / legacy damage unchanged / replay matched');
}
formation();
hulls.forEach(attacks);
