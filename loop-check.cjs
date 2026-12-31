'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const load=name=>fs.readFileSync(path.join(__dirname,name));
const bridge=Function(load('src/interface.js').toString()+';return bridge')();
const wasm=load('core.wasm'),layout=require('./layout.json');
const rank=Number(process.env.RANK||0);
const scout=process.env.APPROACH==='1';
assert.ok(Number.isInteger(rank)&&rank>=0&&rank<=5,'RANK must be 0 through 5');
const plans=[
  {name:'barrage',bits:0,refit:[0,1]},
  {name:'escort',bits:256,refit:[1,0],shield:true,kits:true},
  {name:'orbit',bits:256,refit:[0,1],shield:true,kits:true,orbit:true},
  {name:'strike',bits:256,refit:[0,2],shield:true,kits:true,orbit:true,bombs:true},
  {name:'maneuver',bits:256,refit:[0,1],shield:true,kits:true,bombs:true,steer:true},
];
function simulate(difficulty,route,cargo,plan,series=0,contract=0){
  const game=bridge(wasm,layout),{s,enemies}=game,record=[];
  if(rank){
    const budget=8*(300*rank+110*rank*(rank-1));
    game.restore({credits:budget});
    for(let i=3;i<=10;i++)for(let j=0;j<rank;j++){
      assert.equal(game.price(i),300+j*220);
      assert.equal(game.buy(i),1);
    }
    assert.equal(game.p.credits,0);
    if(rank===5)assert.equal(game.buy(4),0);
  }
  game.start(difficulty);
  for(let sector=1;sector<=3;sector++){
    game.supplies(cargo,0);
    assert.equal(s.cannonRank,rank);assert.equal(s.rocketRank,rank);
    assert.equal(s.armor,1100+115*rank+(s.modules&2?250:0));
    if(sector===1)game.contract(contract);
    if(scout){
      const seed=(series+sector+route+contract+cargo+difficulty)%3;
      game.approach(seed);
      assert.equal(s.pattern,seed+1);
      assert.ok(s.quiet>0);
      const initialHull=s.hull,patrol=enemies.filter(e=>e.kind);
      assert.equal(patrol.length,sector===1?1:3);
      for(let step=0;step<[180,420,715][seed];step++)game.tick(0,0,0,0,0);
      assert.equal(s.hull,initialHull);assert.equal(s.elapsed,0);assert.equal(s.lock,0);
      assert.ok(patrol.every(e=>e.hp===e.armor));
      assert.ok(!game.shots.some(p=>p.kind));
      for(let step=0;step<30&&s.quiet>0;step++)game.tick(0,0,0,0,seed===2?0:8192);
      assert.equal(s.quiet,0);assert.ok(s.elapsed>0);
    }
    let warning=null,warp=false;
    let next=0;
    assert.equal(s.cargo,cargo+1);assert.equal(s.sector,sector);
    let shields=0,kits=0,minHull=s.hull,threats=[0,0,0,0],raids=0,orbits=0,bombs=0,lastThreat=0;
    for(let t=0;t<60*230&&s.phase===1;t++){
      let boss,near,dist=Infinity;
      for(const e of enemies){
        if(!e.kind||e.incoming)continue;
        if(e.kind===4)boss=e;
        const d=(e.x-s.x)**2+(e.y-s.y)**2;
        if(d<dist){dist=d;near=e}
      }
      const aim=boss||near||{x:s.x+500,y:s.y};
      if(sector===1&&contract!==1&&boss&&s.raidTime<=0&&!s.threat&&!process.env.DEFAULT_RAID){
        const dx=s.x-boss.x,dy=s.y-boss.y,distance=Math.hypot(dx,dy/.55);
        const pull=distance>1080?.58:distance>840?.32:.12;
        const angle=2.34+series*1.55+raids*2.4,r=(distance>1080?615:890)*.64;
        game.objective(boss.x+dx*pull+r*Math.cos(angle),boss.y+dy*pull+.55*r*Math.sin(angle));
        raids++;
      }
      if(s.threat!==lastThreat&&s.threat)threats[s.threat]++;
      lastThreat=s.threat;
      let bits=plan.bits,dy=0;
      if(t%30===0&&near&&s.salvoLeft===0&&s.salvos===0&&s.windup===0){
        const ready=[s.cannon<=0,s.salvo<=0,s.fish<=0,s.arc<=0,s.charge>=1];
        for(let i=0;i<5;i++){
          const index=(i+next)%5;
          if(!ready[index])continue;
          bits|=2056|[16,1,32,64,4][index];next=(index+1)%5;break;
        }
      }
      if(plan.orbit&&boss&&!s.orbit){bits|=512;orbits++}
      if(plan.steer)dy=Math.sign(Math.cos(t/103));
      if(t%15===0&&plan.shield&&s.pulse<=0&&
        (s.shield<.27*s.capacity||s.threat===1&&s.beam<.75&&!s.orbit)){
        bits|=2;shields++;
      }
      if(t%30===0&&plan.kits&&s.kits&&s.hull<s.armor-165)kits+=game.repair(0);
      if(t%60===0&&plan.bombs&&near&&s.bomb<=0){bits|=1024;bombs++}
      game.tick(0,dy,aim.x,aim.y,bits);
      if(scout){
        for(let i=0;i<s.signals;i++){
          const event=game.events[i];
          if(event.kind===35){
            assert.equal(warning,null);warning=[t,event.x,event.y];
          }
          if(event.kind===36){
            assert.ok(warning&&t-warning[0]>=149);
            assert.equal(event.x,warning[1]);assert.equal(event.y,warning[2]);
            const ship=enemies.find(e=>e.kind===5&&e.id===s.gateID);
            assert.ok(ship&&ship.timer>2);warp=true;
          }
        }
      }
      minHull=Math.min(minHull,s.hull);
    }
    assert.ok(Number.isFinite(s.hull+s.shield+s.score+s.boss+s.elapsed+s.x+s.y));
    const balance=game.p.credits,xpBefore=game.p.xp;
    const grade=game.grade(),credits=game.claim(),xp=game.p.xp-xpBefore;
    assert.equal(game.p.credits,balance+credits);
    if(s.phase!==1){
      const delta=s.score-s.priorScore;
      const expected=Math.floor(delta/32)+(s.phase===4?600:s.phase===2?250:0)+(sector===1&&s.phase===2&&s.ruins<220?200:0);
      assert.equal(credits,expected);
      assert.equal(xp,Math.floor(delta/60)+(grade===4?100:grade===3?50:0));
      assert.equal(game.p.level,Math.min(30,1+Math.floor(game.p.xp/500)));
      assert.equal(game.points(),Math.min(12,game.p.level));
      assert.equal(game.claim(),0);assert.equal(game.p.xp,xpBefore+xp);assert.equal(game.p.credits,balance+credits);
    }
    if(scout&&s.phase!==3&&s.warship)assert.equal(warp,s.contract===2||s.pattern===3||sector===3&&s.route===2);
    record.push({sector,pattern:s.pattern,scoutSeconds:+s.transit.toFixed(1),warp,seconds:+s.elapsed.toFixed(1),phase:s.phase,hull:Math.round(s.hull),minHull:Math.round(minHull),armor:Math.round(s.armor),kills:s.kills,bossPct:Math.round(s.boss*100),kits,shields,orbits,bombs,threats:threats.slice(1),raids,grade:"FCBAS"[grade],credits,xp,level:game.p.level,score:s.score});
    if(s.phase!==2)break;
    assert.equal(game.next(plan.refit[sector-1],route),1);
  }
  return {rank,contract,difficulty,route,cargo,tactic:plan.name,series,record,won:s.phase===4};
}
const results=[];
const contracts=(process.env.CONTRACTS||'0,1,2').split(',').map(Number);
for(const contract of contracts)for(const plan of plans)for(const diff of [0,1,2])for(const cargo of [0,1,2])for(const route of [1,2]){
  if(process.env.TACTICS&&!process.env.TACTICS.split(',').includes(plan.name))continue;
  for(let rep=0;rep<Number(process.env.REPS||1);rep++)results.push(simulate(diff,route,cargo,plan,rep,contract));
}
if(process.argv.includes('--json'))console.log(JSON.stringify(results,null,2));
else {
  console.log('Sequential 0.50s salvo gate • rank '+rank+' systems • 60Hz • gun bus • ideal turret alignment • '+(process.env.DEFAULT_RAID?'no city targets':'synthetic district targets with pursuit')+' • no 3D fighter losses or city damage');
  for(const contract of contracts)for(const name of new Set(results.map(x=>x.tactic)))for(const diff of [0,1,2]){
    const rows=results.filter(x=>x.contract===contract&&x.difficulty===diff&&x.tactic===name);
    console.log('mode',contract,name.padEnd(9),diff,rows.filter(x=>x.won).length+'/'+rows.length,rows.map(({route,cargo,record:r,won})=>{
      const last=r.at(-1);
      return 'C'+cargo+'R'+route+' '+(won?'W':'L'+last.sector+'@'+last.bossPct+'%')+' '+r.map(x=>x.seconds+'/'+x.hull+'/'+x.grade).join(' ');
    }).join(' | '));
  }
  if(scout){
    const fights=results.flatMap(x=>x.record);
    console.log('Quiet openings:',fights.length,'Warp arrivals:',fights.filter(f=>f.warp).length);
  }
  console.log('Timeouts:',results.filter(x=>x.record.at(-1).phase===1).length);
}
if(results.some(x=>x.record.at(-1).phase===1))process.exitCode=1;
