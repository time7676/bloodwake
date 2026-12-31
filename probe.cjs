const read=require('fs').readFileSync;
const game=Function(read('src/interface.js','utf8')+';return bridge')()(read('core.wasm'),require('./layout.json'));
const {s,enemies}=game;
for(const diff of [0,1,2])for(const strat of ['idle','focus','weapons','all','dodge'])for(const path of [1,2]){
  if(['idle','focus'].includes(strat)&&path==2)continue;
  game.start(diff);
  let log=[];
  for(let zone=1;zone<=3;zone++){
    let t=0,m=0;
    for(;s.phase==1&&t<13800;t++){
      const active=enemies.filter(e=>e.kind&&!e.incoming);
      const aim=active.find(e=>e.kind===4)||active[0]||{x:450,y:s.y};
      let keys=0;
      if(strat=='focus'||strat=='all'||strat=='dodge')keys|=8;
      if(!['idle','focus'].includes(strat)){
        if(active.length)keys|=strat==='weapons'?2165:2429;
        if(s.shield<60 || s.beam<.36&&s.boss>0)keys|=2;
      }
      let dy=strat=='dodge'?Math.sign(Math.cos(t/38)):0;
      game.tick(0,dy,aim.x,aim.y,keys);
      m=Math.max(m,active.length)
    }
    log.push([s.sector,(t/60).toFixed(1),Math.round(s.hull),s.kills,m,s.phase].join('/'));
    if(s.phase!=2)break;
    if(!game.next(zone==1?3:0,path))throw Error('refit');
  }
  console.log(diff,strat,path,log.join('   '),s.score);
}
