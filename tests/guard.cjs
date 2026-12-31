'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));
const engines=process.argv.slice(2);
if(!engines.length)engines.push('chromium','webkit');

// Run the Blood simulation to the third signal. Never write to the save, signal or guard fields.
function rescue(){
  prefs.mute=true;prefs.tutorial=0;
  act('start');current=2;route=2;operation=1;packageIndex=2;
  core.train(1);core.buy(3);core.buy(4);core.start(1);
  const signals=[];
  for(let leg=1;leg<=3;leg++){
    core.supplies(2);core.contract(operation);core.orders(0,0);core.approach(1);
    for(let n=0;n<7200&&s.phase===1;n++){
      const distance=e=>Math.hypot(e.x-s.x,e.y-s.y);
      const units=core.enemies.filter(e=>e.kind&&!e.incoming&&e.hp>0&&distance(e)<1640).sort((a,b)=>distance(a)-distance(b));
      const t=units.find(e=>e.id===s.saboteur)||units.find(e=>e.kind===5)||units.find(e=>e.kind===4)||units[0];
      let keys=n===0?8192:0;
      if(t){
        const zone=leg===1&&t.kind===4&&t.turrets<1?6:1;
        core.sight(t.id,zone===1?t.id:0,zone);keys|=2056;
        if(n%36===0&&s.charge>=1)keys|=4;
        else if(n%6===0)keys|=16|1|32|64;
        if(s.elapsed>=1&&!s.drop)keys|=256;
        if(s.shield<s.capacity*.25&&!s.pulse)keys|=2;
      }else core.sight(0,0);
      if(s.kits&&s.hull<s.armor-165)core.repair(0);
      const before=s.lantern;
      core.tick(0,0,t?.x??s.x+550,t?.y??s.y,keys);
      if(before!==s.lantern)signals.push(s.lantern);
      if(leg===3&&s.lantern===7){
        if(!core.events.slice(0,s.signals).some(e=>e.kind===42))throw Error('Missing core critical');
        activeRun=true;screen('battle');fx.reset();saveReturn();
        return signals;
      }
    }
    core.claim();
    if(!core.next(leg===1?1:0,2))throw Error('Failed sector '+leg);
  }
  throw Error('Missing Lantern Six rescue');
}

function checkpoint(){
  return [s.sector,s.lantern,s.modules,s.hull,s.shield,s.immune,s.pulse,s.kits,s.score,s.elapsed];
}

async function run(engine){
  assert(['chromium','chrome','webkit'].includes(engine),'Use chromium, chrome or webkit');
  const web=engine==='webkit';
  const browser=await (web?webkit:chromium).launch(web?{executablePath:process.env.WEBKIT_PATH}:{channel:engine});
  try{
    const tab=await browser.newPage({viewport:{width:1152,height:648},offline:!web});
    const errors=[];
    tab.on('pageerror',e=>errors.push(e.message));
    await tab.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
    await tab.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='frame'?(window.nextFrame=fn,0):raf(fn);
    });
    const readyPage=()=>tab.waitForFunction(()=>window.nextFrame&&typeof ready!=='undefined'&&ready,null,{timeout:60000});
    const resume=async()=>{
      const before=await tab.evaluate(checkpoint);
      await tab.reload();await readyPage();
      await tab.evaluate(()=>{
        act('continue');
        if(mode!=='battle')throw Error('Failed to resume');
        const onEvent=fx.event;
        window.guards=[];
        fx.event=event=>{
          if(event.kind===46)guards.push([event.a,event.b,event.size]);
          onEvent(event);
        };
        window.advance=()=>{nextFrame(last+80);if(intro)act('skipIntro')};
      });
      assert.deepEqual(await tab.evaluate(checkpoint),before);
    };
    await tab.goto(pathToFileURL(file).href);await readyPage();
    assert.deepEqual(await tab.evaluate(rescue),[1,3,7]);
    await resume();
    const armed=await tab.evaluate(checkpoint);
    assert.equal(armed[2],19,'Two refits plus the guard');
    await tab.evaluate(()=>{advance();advance()});
    assert.equal(await tab.locator('#guardState').isVisible(),true);
    if(process.env.CAPTURE)await tab.screenshot({path:process.env.CAPTURE+'-armed.jpg',quality:94});
    const hits=await tab.evaluate(()=>{
      for(let i=0;i<600&&mode==='battle'&&!guards.length;i++)advance();
      return guards;
    });
    assert.equal(hits.length,1);
    assert(Math.abs(hits[0][0]-2.4)<.001&&hits[0][1]>0&&hits[0][2]===3);
    const spent=await tab.evaluate(checkpoint);
    assert.equal(spent[2],3,'The guard was consumed without removing either refit');
    assert.equal(spent[3],armed[3],'First breach reached hull');
    assert(spent[5]>2.3&&spent[5]<2.401);
    await tab.evaluate(()=>advance());
    assert.equal(await tab.locator('#guardState').isVisible(),false);
    assert.match(await tab.locator('#notice').innerText(),/guard/i);
    if(process.env.CAPTURE)await tab.screenshot({path:process.env.CAPTURE+'-spent.jpg',quality:94});
    await tab.keyboard.press('Escape');
    await tab.locator('[data-action="saveHome"]:visible').first().click();
    await resume();
    const later=await tab.evaluate(()=>{
      const start=s.elapsed;
      for(let i=0;i<150&&mode==='battle'&&s.elapsed-start<3;i++)advance();
      return [s.elapsed-start,s.modules,s.immune,s.lantern,guards.length];
    });
    assert(later[0]>=3);
    assert.deepEqual(later.slice(1),[3,0,7,0],'Guard repeated or persisted after expiry');
    assert.deepEqual(errors,[]);
    console.log(engine,'Lantern 3/3, armed and spent reloads, one guard, prevented',hits[0][1],'hull damage');
  }finally{await browser.close()}
}
(async()=>{for(const engine of engines)await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
