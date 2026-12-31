'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));
const engines=process.argv.slice(2);
if(!engines.length)engines.push('chromium','webkit');

function flightDeck(){
  const button=(name,value)=>{
    const query='[data-action="'+name+'"]'+(value==null?'':'[data-value="'+value+'"]');
    const b=[...document.querySelectorAll(query)].find(b=>!b.disabled&&b.getClientRects().length);
    if(!b)throw Error('Missing '+[name,value]+' at '+[mode,page]);
    b.click();
  };
  const key=code=>{
    for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  };
  const frame=()=>{
    nextFrame(last+80);
    if(intro)key('Enter');
  };
  const wait=(fn,n=180)=>{
    while(!fn()&&n-->0)frame();
    if(!fn())throw Error('Timeout '+fn+' at '+[mode,page,s.sector,s.elapsed,s.hull]);
  };
  const read=()=>({
    mode,page,sector:s.sector,kits:s.kits,signals:s.lantern,score:s.score,stage:s.phase,
    credits:p.credits,wing:$('wingStatus').textContent,goal:$('lanternGoal').textContent,
    pips:[...$('lanternPips').children].map(i=>i.className),
    story:(document.querySelector('.rfStory')||panel).textContent,
    pin:s.pinned,zone:s.aimZone,modules:s.modules,route:s.route,wingReload:s.reloadWing
  });
  const point=(target,zone=1)=>{
    const spot=fx.targetParts(target.id).find(p=>p.id===zone);
    const [x,y]=spot?[spot.x,spot.y]:fx.projectTarget(target.x,target.y);
    return {x,y};
  };
  const launch=cargo=>{
    button('plan');button('deploy');button('supply',cargo);
    const random=Math.random;
    try{Math.random=()=>0;button('launch')}finally{Math.random=random}
    key('Enter');wait(()=>mode==='battle');
    key('Enter');wait(()=>!s.quiet);
    for(let i=0;i<7;i++)frame();
    return read();
  };
  const mark=()=>{
    const boss=core.enemies.find(e=>e.kind===4);
    key('Digit1');tapped=aim=point(boss,2);frame();
    return read();
  };
  const fight=stopAtSignal=>{
    const goal=1<<(s.sector-1);
    let raider=0;
    for(let i=0;i<1600&&mode==='battle';i++){
      if(stopAtSignal&&(s.lantern&goal))break;
      if(s.sector!==2&&s.boss&&!s.orbit)key('KeyC');
      if(s.drop<=0)key('KeyR');
      if(s.pulse<=0&&s.shield<s.capacity*.37)key('KeyE');
      if(s.hull<s.armor-170&&s.kits)key('KeyK');
      const range=e=>Math.hypot(e.x-s.x,e.y-s.y);
      const units=core.enemies.filter(e=>e.kind&&e.hp>0&&!e.incoming&&range(e)<=1650).sort((a,b)=>range(a)-range(b));
      const boss=units.find(e=>e.kind===4);
      const marked=units.find(e=>e.id===s.saboteur);
      if(marked)raider=marked.id;
      const target=boss||marked||units.find(e=>e.kind===5)||units[0];
      if(target){
        aim=point(target,s.sector===1&&target===boss&&!(s.lantern&1)?2:1);
        pressed.add('Space');
      }else{
        aim=null;pressed.delete('Space');
      }
      frame();
    }
    pressed.delete('Space');aim=null;
    if(!stopAtSignal)wait(()=>page==='refit'||page==='results');
    return {...read(),raider};
  };
  const save=()=>{
    if(mode==='battle')key('KeyP');
    button('saveHome');
    return JSON.parse(localStorage.getItem('bloodwake-01'));
  };
  const resume=()=>{
    button('profiles');button('pilot',0);
    return read();
  };
  prefs.mute=true;prefs.tutorial=0;
  window.qa={button,key,frame,mark,read,launch,fight,save,resume};
}

// The published formats stored one flagship, 48 opponents and 240 rounds as raw 32-bit words.
const widths=[157,21,13],counts=[1,48,240];
function legacy(slot,oldWidths){
  const copy=structuredClone(slot);
  const {run}=copy;
  // Earlier pilots never had the one-use guard in the module word.
  run.sim[0][139]&=15;
  run.sim=run.sim.map((words,i)=>{
    assert.equal(words.length,counts[i]*widths[i]);
    return Array.from({length:counts[i]},(_,j)=>words.slice(j*widths[i],j*widths[i]+oldWidths[i])).flat();
  });
  if(oldWidths[0]===151){
    delete run.bridge;
    delete run.pose.lockedPart;
  }
  if(run.city)run.city.scenery=run.city.scenery.filter(Number.isInteger);
  return copy;
}

async function migration(tab,call,load,fixtures,engine){
  for(const [version,old] of [['1.0.0',[151,16,12]],['1.1.0',[156,21,13]]]){
    const slot=legacy(fixtures.battle,old);
    const sim=structuredClone(slot.run.sim);
    // Distinct weapon contact and entity IDs expose offset drift even in empty slots.
    sim[0][16]=37;
    if(old[0]===156)sim[0][155]=52;
    for(const [i,id] of [[1,7],[2,3]]){
      for(let n=0;n<counts[i];n++)sim[i][n*old[i]+id]=1000+n;
    }
    const target=sim.map((words,i)=>Array.from({length:counts[i]*widths[i]},(_,k)=>{
      const col=k%widths[i];
      return col<old[i]?words[Math.floor(k/widths[i])*old[i]+col]:0;
    }));
    // A pre-parts checkpoint carries railMark over to railContact.
    if(old[0]===151)target[0][155]=37;
    const result=await tab.evaluate(words=>{
      if(!core.loadFlight(words,'battle'))throw Error('Legacy save rejected');
      return core.snapshot();
    },sim);
    assert.deepEqual(result,target);
    for(const fixture of [slot,legacy(fixtures.refit,old)]){
      await tab.evaluate(data=>localStorage.setItem('bloodwake-01',JSON.stringify(data)),fixture);
      await load();
      const restored=await call('resume');
      assert.equal(restored.signals,0);
      assert.equal(restored.credits,fixture.fleet.credits);
      assert.equal(restored.sector,1);
      if(fixture.run.kind==='battle'){
        assert.equal(restored.mode,'battle');
        await call('frame');
        const current=await call('save');
        assert.deepEqual(current.run.sim.map(w=>w.length),widths.map((w,i)=>w*counts[i]));
        assert.equal(current.run.sim[0][156],0);
        for(const key of fixture.run.city.lots)assert(current.run.city.lots.includes(key));
      }else{
        assert.equal(restored.page,'refit');
        assert.doesNotMatch(restored.story,/\+1 kit/);
        await call('button','next');
        const next=await call('read');
        assert.equal(next.mode,'map');
        assert.equal(next.sector,2);assert.equal(next.kits,3);assert.equal(next.signals,0);
      }
    }
    console.log(engine,version,'battle and refit migrated, all rows preserved, no unearned kit');
  }
  // A player who upgraded during the final battle can still win without earlier transmissions.
  const rift=legacy(fixtures.rift,[156,21,13]);
  await tab.evaluate(data=>localStorage.setItem('bloodwake-01',JSON.stringify(data)),rift);
  await load();
  const upgraded=await call('resume');
  assert.equal(upgraded.signals,0);
  assert.equal(upgraded.sector,3);
  const partial=await call('fight',false);
  assert.equal(partial.stage,4);assert.equal(partial.page,'results');
  assert.match(partial.story,/[01]\/3 transmissions/);
  assert.doesNotMatch(partial.story,/rescue bonus/);
  console.log(engine,'optional ending',partial.signals);
  const active=await tab.evaluate(()=>core.snapshot());
  const malformed=structuredClone(fixtures.battle.run.sim);
  malformed[0][156]=8;
  const impossible=structuredClone(fixtures.battle.run.sim);
  impossible[0][139]|=16;
  const unknown=structuredClone(fixtures.battle.run.sim);
  unknown[0][139]|=32;
  const [ship,aliens,shells]=fixtures.battle.run.sim;
  for(const record of [malformed,impossible,unknown,[ship,aliens.slice(1),shells]]){
    assert.equal(await tab.evaluate(words=>core.loadFlight(words,'battle'),record),false);
    assert.deepEqual(await tab.evaluate(()=>core.snapshot()),active);
  }
}

async function run(engine){
  assert(['chromium','chrome','webkit'].includes(engine),'Use chromium, chrome or webkit');
  const web=engine==='webkit',options={headless:true};
  if(web&&process.env.WEBKIT_PATH)options.executablePath=process.env.WEBKIT_PATH;
  if(!web)options.channel=engine;
  const browser=await (web?webkit:chromium).launch(options);
  const tab=await browser.newPage({viewport:{width:1104,height:621},offline:!web});
  const errors=[];
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|context lost|shader error/i.test(m.text()))errors.push(m.text().slice(0,250));
  });
  await tab.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await tab.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>{if(fn.name==='frame'){window.nextFrame=fn;return 0}return raf(fn)};
  });
  const load=async()=>{
    await tab.goto(pathToFileURL(file).href);
    await tab.waitForFunction(()=>window.nextFrame&&typeof ready!=='undefined'&&ready,null,{timeout:60000});
    await tab.evaluate(flightDeck);
  };
  const call=(action,arg)=>tab.evaluate(([name,value])=>qa[name](value),[action,arg]);
  const fixtures={};
  const checkpoint=async expected=>{
    const slot=await call('save'),saved=slot.run;
    if(saved.stage===1&&expected.signals)fixtures[saved.kind]=slot;
    if(saved.stage===3)fixtures.rift=slot;
    await load();
    const after=await call('resume');
    for(const key of ['mode','page','sector','stage','signals','kits','score','credits','pin','modules','route','wingReload']){
      assert.equal(after[key],expected[key],key+' changed on reload');
    }
    if(expected.pin)assert.equal(after.zone,expected.zone);
    assert.deepEqual((await tab.evaluate(()=>core.snapshot())).map(row=>row.length),saved.sim.map(row=>row.length));
    return after;
  };
  try{
    await load();
    await call('button','start');
    for(let leg=1;leg<=3;leg++){
      const start=await call('launch',leg===2?1:2);
      console.log(engine,'launch',leg,start.kits,start.goal,start.signals);
      assert.equal(start.sector,leg);
      assert.equal(start.kits,[0,3,5,4][leg]);
      assert.equal(start.signals,(1<<(leg-1))-1);
      assert.equal(start.pips[leg-1],'current');
      assert.equal(start.goal,['','Break head','Intercept marked raider','Rail or laser the core'][leg]);
      if(leg===1){
        const focus=await call('mark');
        assert(focus.pin);assert.equal(focus.zone,2);assert.equal(focus.wing,'Focused');
        const resumedFocus=await checkpoint(focus);
        assert.equal(resumedFocus.wing,'Focused');
        await call('key','KeyL');await call('frame');
        const released=await call('read');
        assert.equal(released.pin,0);assert.equal(released.wing,'Patrol');
      }
      const found=await call('fight',true);
      console.log(engine,'signal',leg,found.signals,found.goal,found.score,found.raider);
      assert.equal(found.signals,(1<<leg)-1);
      assert.equal(found.pips.filter(x=>x==='yes').length,leg);
      assert.match(found.goal,leg===3?/4,800/:/1,600/);
      if(leg===2)assert(found.raider,'No marked raider in range');
      const resumed=await checkpoint(found);
      assert.deepEqual(resumed.pips,found.pips);
      assert.match(resumed.goal,leg===3?/Signal traced/:/\+1 kit/);
      const end=await call('fight',false);
      assert.equal(end.signals,found.signals);
      console.log(engine,'end',leg,end.page,end.story.slice(0,200));
      if(leg!==3){
        assert.equal(end.page,'refit');assert.match(end.story,/\+1 kit/);
        const resumedRefit=await checkpoint(end);
        assert.equal(resumedRefit.story,end.story);
        await call('button','next');
        const ready=await call('read');
        assert.equal(ready.mode,'map');assert.equal(ready.kits,4);
        assert.equal(ready.sector,leg+1);assert.equal(ready.signals,end.signals);
      }else{
        assert.equal(end.stage,4);assert.equal(end.page,'results');
        assert.match(end.story,/3\/3 transmissions/);assert.match(end.story,/3,200 rescue bonus/);
      }
    }
    await migration(tab,call,load,fixtures,engine);
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(engine,errors,await tab.evaluate(()=>qa.read()).catch(()=>null));
    throw e;
  }finally{await browser.close()}
}
(async()=>{for(const engine of engines)await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
