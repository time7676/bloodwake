'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=process.env.GAME_FILE?path.resolve(process.env.GAME_FILE):path.resolve(__dirname,'../Bloodwake.html');
const engines=process.argv.slice(2);
if(!engines.length)engines.push('chromium','webkit');
for(const name of engines)assert(['chromium','chrome','webkit'].includes(name),'Use chromium, chrome or webkit');
const url=pathToFileURL(file).href;
function setupPage(){
  const keys='phase sector districtID pattern strain escalation difficulty ship frame bus contract route cargo modules elapsed transit x y vx vy hull armor capacity shield kits hp1 hp2 hp3 hp4 hp5 hp6 hp7 ruins score kills sub orbit boss charge windup mech drop pulse cannon fish arc salvo salvoLeft bomb lost reloadWing'.split(' ');
  const frame=()=>window.nextGameFrame(last+4000/60+1e-8);
  let introductions=0;
  const next=()=>{
    frame();
    if(!intro)return;
    const before=JSON.stringify(core.snapshot());
    frame();
    if(before!==JSON.stringify(core.snapshot()))throw Error('Combat advanced under an enemy introduction');
    if(intro)key('Enter');
    if(intro)throw Error('Enter did not dismiss the introduction');
    introductions++;
  };
  const until=(fn,label,n=950)=>{
    while(!fn()&&n-->0)next();
    if(!fn())throw Error('Timeout '+label+' at '+[mode,page,s.phase,s.elapsed,s.hull]);
  };
  const get=selector=>[...document.querySelectorAll(selector)].find(x=>!x.disabled&&x.getClientRects().length);
  const button=(action,value)=>get('[data-action="'+action+'"]'+(value==null?'':'[data-value="'+value+'"]'));
  const click=(action,value)=>{
    const b=button(action,value);
    if(!b)throw Error('Missing '+[action,value]+' at '+[mode,page]+' '+panel.innerText.slice(0,200));
    b.click();
  };
  const opt=(k,v)=>{
    const b=get('[data-key="'+k+'"][data-value="'+v+'"]');
    if(!b)throw Error('Missing option '+k+' at '+[mode,page]);
    b.click();
  };
  const key=code=>{for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code,key:code.replace('Key','').toLowerCase(),bubbles:true,cancelable:true}))};
  const state=()=>({
    mode,page,activeRun,hasSave:!!checkpoint,slot:book.active,choice,route,battery,auto,current,introductions,bridge:bridgeSave(),
    view:[fx.free(),...fx.screen(800,450).map(v=>Math.round(v*100)),Math.round(fx.angle()*1e5),Math.round(fx.zoom()*1e5)],
    p:{...p},prefs:{...prefs},s:Object.fromEntries(keys.filter(k=>k in s).map(k=>[k,s[k]])),
    ruins:fx.damageSites.map(site=>[...site]),city:fx.citySave(),shots:core.shots.filter(x=>x.kind).map(o=>({...o})),
    enemies:core.enemies.filter(x=>x.kind).map(o=>({...o}))
  });
  const launch=(planned=true)=>{
    if(mode!=='map'||page)throw Error('Launch outside map');
    if(!auto||prefs.difficulty!==0)throw Error('Cadet should start with automatic cannon fire');
    if(planned)click('plan');
    click('deploy');
    if(planned){
      if(page!=='brief')throw Error('No briefing after mission setup');
      click('supply',2);click('launch');
    }
    if(mode!=='dive')throw Error('Deployment failed');
    until(()=>mode==='battle','launch');
    if(s.cargo!==(planned?3:1))throw Error('Wrong mission supplies');
    key('Enter');next();
    until(()=>!s.quiet,'approach');
  };
  const warmup=()=>{
    key('KeyQ');next();key('KeyR');next();
    until(()=>s.ruins&&s.shield<s.capacity&&s.elapsed>4,'battle damage',380);
    if(!auto)key('KeyT');
    const target=core.enemies.find(e=>e.kind===4);
    const xy=target&&fx.corePoint(target.id);
    if(!xy)throw Error('Missing titan');
    key('Digit2');
    tapped=aim={x:xy[0],y:xy[1]};
    next();
    until(()=>s.salvo>0&&core.shots.some(x=>x.kind===2),'guided missiles',100);
    for(let i=0;i<3;i++)next();
  };
  const win=()=>{
    if(!auto)key('KeyT');
    if(!s.orbit)key('KeyC');
    for(let step=0;step<1350&&mode==='battle';step++){
      if(s.drop<=0)key('KeyR');
      if(s.pulse<=0&&s.shield<s.capacity*.35)key('KeyE');
      const boss=core.enemies.find(e=>e.kind===4);
      if(boss){
        const xy=fx.corePoint(boss.id)||fx.projectTarget(boss.x,boss.y);
        aim={x:xy[0],y:xy[1]};pressed.add('Space');
      }
      next();
    }
    until(()=>page==='refit'||page==='results','post-battle');
    if(page!=='refit')throw Error('No refit '+[s.phase,s.boss,s.elapsed]);
  };
  window.qa={next,until,click,opt,key,state,launch,warmup,win};
}
const summary=a=>({mode:a.mode,page:a.page,sector:a.s.sector,elapsed:a.s.elapsed,hull:a.s.hull,shield:a.s.shield,score:a.s.score,ruins:a.s.ruins,sites:a.ruins.length,shots:a.shots.length,hostiles:a.enemies.length,credits:a.p.credits,hasSave:a.hasSave});
async function run(engine){
  const web=engine==='webkit';
  const options={headless:true};
  if(web&&process.env.WEBKIT_PATH)options.executablePath=process.env.WEBKIT_PATH;
  if(!web)options.channel=engine;
  const browser=await (web?webkit:chromium).launch(options);
  const log=(...args)=>console.log(engine,...args);
  const errors=[],external=[],mismatches=[];
  const tab=await browser.newPage({viewport:{width:960,height:540},offline:!web,reducedMotion:'reduce'});
  tab.setDefaultTimeout(60000);
  tab.on('pageerror',e=>errors.push(e.stack||e.message));
  tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,225))});
  await tab.route(/^https?:/,r=>{external.push(r.request().url());return r.abort()});
  await tab.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>{if(fn.name==='frame'){window.nextGameFrame=fn;return 0}return native(fn)};
  });
  async function load(first=false){
    if(first)await tab.goto(url);else await tab.reload();
    await tab.waitForFunction(()=>window.nextGameFrame&&typeof ready!=='undefined'&&ready,null,{polling:50});
    await tab.evaluate(setupPage);
    assert.deepEqual(errors,[]);
  }
  const snap=()=>tab.evaluate(()=>qa.state());
  const click=(action,val)=>tab.evaluate(([a,v])=>qa.click(a,v),[action,val]);
  const saveHome=async()=>{
    await tab.keyboard.press('Escape');
    const a=await snap();assert.equal(a.mode,'pause');
    await click('saveHome');const home=await snap();
    assert.equal(home.mode,'home');assert(home.hasSave);
    assert(await tab.locator('#pilotSwitch.saved').isVisible());
    log('suspended',summary(a));
    return a;
  };
  const pilot=async(i,name)=>{
    await click('profiles');
    assert.equal(await tab.locator('[data-action="pilot"]').count(),3);
    await click('pilot',i);
    if(name){await tab.locator('#callsign').fill(name);await click('create')}
    const a=await snap();assert.equal(a.slot,i);
    return a;
  };
  const resume=async a=>{
    const b=await pilot(a.slot);
    log('resumed',summary(b));
    assert.equal(b.mode,'battle');assert(b.activeRun);
    for(const k of ['s','p','prefs','shots','enemies','ruins','city','auto','battery','view','bridge']){
      if(JSON.stringify(a[k])!==JSON.stringify(b[k])){
        if(typeof a[k]==='object')log('mismatch',k,Object.keys(a[k]).filter(i=>JSON.stringify(a[k][i])!==JSON.stringify(b[k]?.[i])).slice(0,12));
        try{assert.deepEqual(b[k],a[k],k+' changed during reload')}
        catch(e){mismatches.push(k);log('diff',e.message.slice(0,270))}
      }
    }
    await tab.evaluate(()=>qa.next());assert((await snap()).s.elapsed>a.s.elapsed);
  };
  try{
    await load(true);const fresh=await snap();assert.equal(fresh.mode,'home');assert(!fresh.hasSave);
    assert.equal(fresh.prefs.difficulty,0);assert.equal(fresh.prefs.tutorial,1);
    assert.deepEqual(await tab.locator('#menu button:visible').evaluateAll(bs=>bs.map(b=>b.dataset.action)),['start','profiles']);
    log('fresh',summary(fresh));
    await tab.evaluate(()=>{
      qa.click('start');qa.next();qa.click('settings');qa.opt('resolution',0);qa.opt('damageNumbers',0);qa.opt('difficulty',0);qa.click('back');
      qa.click('academy');qa.click('dock');qa.click('eng-captain');qa.click('eng-train',0);qa.key('Escape');
      qa.click('engineer',0);qa.click('eng-rank');qa.key('Escape');qa.key('Escape');qa.key('Escape');
      qa.launch();qa.warmup();
      fx.pan(137,-81);fx.rotate(.137);fx.magnify(.12);qa.next();
    });
    assert(await tab.evaluate(()=>JSON.parse(localStorage.getItem('bloodwake-01')).run.city.sites.length>0),'Missing interval autosave');
    const first=await saveHome();assert(first.p.gunnery>0&&first.s.ruins>0&&first.s.shield<first.s.capacity);
    assert.equal(first.p.hull,1);assert(first.p.credits<fresh.p.credits);
    assert.equal(first.s.difficulty,0);assert.equal(first.s.cargo,3);
    assert.equal(first.introductions,1);assert(first.bridge.seen&16);
    log('first encounter freezes combat until Enter');
    assert(first.shots.length&&first.enemies.length&&first.s.sub===1&&first.s.salvo>0&&first.ruins.length);
    await load();await resume(first);
    if(process.env.CAMERA_ONLY){assert.deepEqual(mismatches,[]);log('camera pass');return}
    await tab.evaluate(()=>{qa.key('KeyH');for(let i=0;i<9;i++)qa.next()});
    const second=await saveHome();
    assert(second.s.elapsed>first.s.elapsed);
    const b=await pilot(1,'Kestrel');
    assert(!b.hasSave);assert.deepEqual(b.p,fresh.p);assert.deepEqual(b.prefs,fresh.prefs);
    await tab.evaluate(()=>{
      qa.click('start');qa.next();qa.click('academy');qa.click('learn-buy',9);
      qa.click('dock');qa.click('sortie');qa.click('unit-select',1);qa.click('unit-equip');qa.opt('bus',2);qa.key('Escape');qa.key('Escape');
      qa.launch(false);qa.key('KeyQ');qa.next();qa.key('KeyQ');qa.next();
    });
    const alt=await saveHome();
    assert.equal(alt.s.cargo,1);assert.equal(alt.s.sub,2);assert.equal(alt.p.fortify,1);
    assert.equal(alt.s.frame,1);assert.equal(alt.s.bus,2);
    const c=await pilot(2,'Nova');
    assert(!c.hasSave);assert.deepEqual(c.p,fresh.p);assert.deepEqual(c.prefs,fresh.prefs);
    await load();assert(!(await snap()).hasSave);
    await click('profiles');
    const titles=await tab.locator('[data-action="pilot"]').allTextContents();
    assert.match(titles[1],/Kestrel/i);assert.match(titles[2],/Nova/i);
    await click('pilot',1);
    await load();await resume(alt);
    const pageHide=await snap();
    await load();await resume(pageHide);await saveHome();
    await load();await resume(second);
    log('independent pilots passed',titles.map(x=>x.trim().slice(0,50)));
    if(!process.env.NO_REFIT){
      await tab.evaluate(()=>qa.win());
      const refit=await snap();log('refit',summary(refit));
      assert.equal(refit.choice,1);assert.equal(refit.route,1);
      await click('tile',0);await click('route',2);
      await load();const restored=await pilot(first.slot);
      assert.equal(restored.page,'refit');assert.deepEqual(restored.p,refit.p);
      assert.equal(restored.s.score,refit.s.score);assert.equal(restored.choice,0);assert.equal(restored.route,2);
      assert(await tab.locator('[data-action="tile"][data-value="0"][aria-pressed="true"]').isVisible());
      await click('tile',1);await click('route',1);await click('next');
      const map=await snap();assert.equal(map.mode,'map');assert.equal(map.s.sector,2);
      assert.equal(map.s.modules,2);assert.equal(map.s.armor,refit.s.armor+250);assert.equal(map.s.route,1);
      await load();const mapAgain=await pilot(first.slot);
      assert.equal(mapAgain.mode,'map');assert.equal(mapAgain.s.sector,2);
      assert.deepEqual(mapAgain.p,map.p);assert.equal(mapAgain.s.modules,map.s.modules);
      log('refit recovery passed',summary(map));
    }
    await tab.evaluate(()=>{
      const slot=JSON.parse(localStorage.getItem('bloodwake-02'));
      slot.run.sim[1].pop();
      slot.fleet.credits=10000001;
      slot.fleet.selected=92;
      localStorage.setItem('bloodwake-02',JSON.stringify(slot));
      localStorage.setItem('bloodwake-active','1');
    });
    await load();
    const bad=await snap();
    assert.equal(bad.p.credits,fresh.p.credits);assert.equal(bad.p.selected,fresh.p.selected);
    if(bad.hasSave){
      const lost=await pilot(bad.slot);assert.equal(lost.page,'lost');assert.equal(lost.mode,'home');
      await click('back');
    }
    await tab.evaluate(()=>{
      const slot=JSON.parse(localStorage.getItem('bloodwake-01'));
      slot.fleet.credits=3219;
      localStorage.setItem('bloodwake-01',JSON.stringify({fleet:slot.fleet,prefs:slot.prefs}));
      localStorage.setItem('bloodwake-03','{bad');
      localStorage.setItem('bloodwake-active','17');
    });
    await load();const legacy=await snap();
    assert.equal(legacy.p.credits,3219);assert(!legacy.hasSave);
    assert.equal(legacy.prefs.resolution,0);assert.equal(legacy.prefs.damageNumbers,0);
    await click('profiles');assert(await tab.locator('[data-action="pilot"][data-value="2"]').isDisabled());
    log('legacy migration, out-of-range profile and corrupt slot isolation passed');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(mismatches,[]);
    log('pass');
  }catch(e){
    log('failure',e.message,'errors',errors,'requests',external);
    log('at',await tab.evaluate(()=>({mode,page,panel:panel.innerText.slice(0,310),storage:Object.keys(localStorage)})).catch(()=>null));
    throw e;
  }finally{await browser.close()}
}
console.log('Build',file,fs.statSync(file).mtime.toISOString());
(async()=>{for(const engine of engines)try{await run(engine)}catch(e){console.error(String(e.stack).slice(0,1200));process.exitCode=1}})();
