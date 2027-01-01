'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));
async function test(browser,engine){
 const p=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
 p.setDefaultTimeout(20000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,140))});
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))errors.push(m.text().slice(0,180))});
 await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='frame'?(window.goFrame=f,0):raf(f);
 });
 const boot=async()=>{
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.goFrame&&ready);
   await p.evaluate(async()=>{await document.fonts.ready;prefs.mute=true;Math.random=()=>.01});
 };
 const tick=(n=1)=>p.evaluate(n=>{while(n-->0)goFrame(last+56)},n);
 const key=k=>p.keyboard.press(k);
 const action=(a,v)=>p.locator('[data-action="'+a+'"]'+(v==null?'':'[data-value="'+v+'"]')+':visible').first().click();
 const snap=async name=>{if(process.env.CAPTURE)await p.screenshot({path:path.join(process.env.CAPTURE,engine+'-'+name+'.jpg'),quality:94})};
 await boot();await tick(2);await action('start');await tick(3);await snap('map');
 await action('sortie');await tick(1);await snap('bay');
 await action('unit-select',3);await snap('frigate');
 await action('unit-view');await tick(4);await snap('gallery');
 await key('ArrowLeft');await tick(1);
 assert.equal(await p.evaluate(()=>bay.i),27);
 await snap('sounder');
 await key('KeyV');await snap('titan');
 await key('ArrowDown');await snap('rime');
 await key('KeyV');await tick(3);await snap('ice');
 await key('ArrowRight');await tick(1);
 assert.equal(await p.evaluate(()=>bay.group),0);
 const count=await p.evaluate(async()=>{
   const seen=new Set();
   for(let g=0;g<bayGroups.length;g++){
     document.querySelector('.bayTabs [data-value="'+g+'"]').click();
     for(const id of bayGroups[g][1]){
       document.querySelector('.bayList [data-value="'+id+'"]').click();
       if(bay.i!==id)throw Error('wrong selection');
       const el=document.getElementById('liveUnit');
       document.querySelector('[data-action="unit-fire"]').click();
       goFrame(last+56);
       const pixels=el.getContext('2d').getImageData(0,0,1280,720).data;
       let covered=0;
       for(let n=3;n<pixels.length;n+=32)if(pixels[n]>80)covered++;
       if(covered<350)throw Error('empty preview '+id+' '+covered);
       if(panel.scrollHeight>panel.clientHeight+1||panel.scrollWidth>panel.clientWidth+1)throw Error('overflow '+id);
       const note=panel.querySelector('.bayNote'),frame=panel.querySelector('.bayPlate');
       if(note.getBoundingClientRect().bottom>frame.getBoundingClientRect().bottom+1)throw Error('note outside frame '+id);
       if(bay.group===1&&!panel.querySelector('.bayScreen small').textContent.includes(registry[id-9]))throw Error('wrong registry '+id);
       seen.add(id);
     }
   }
   return seen.size;
 });
 assert.equal(count,30);console.log(engine,count,'live preview renders');
 await action('unit-view');await action('unit-group',3);await snap('foes');
 await action('unit-group',0);await key('Digit5');await action('unit-equip');
 assert.equal(await p.evaluate(()=>prefs.frame),4);
 await p.reload();await p.waitForFunction(()=>window.goFrame&&ready);
 assert.equal(await p.evaluate(()=>prefs.frame),4);
 await p.evaluate(()=>{prefs.mute=true;Math.random=()=>0});
 await action('start');await tick(3);await action('deploy');await tick(13);
 assert.deepEqual(await p.evaluate(()=>[mode,s.frame,$('districtBar').style.width]),['battle',4,'100%']);
 await key('KeyI');assert.equal(await p.evaluate(()=>s.pinned),0);
 await key('Enter');await tick(22);await key('Escape');if(await p.evaluate(()=>page==='pause'))await action('resume');
 await tick(5);
 await p.evaluate(()=>{if(intro)stopIntro();act('endLesson')});
 await action('markNext');await tick();
 const marked=await p.evaluate(()=>s.pinned);assert.ok(marked,'visible target');
 await key('KeyL');await tick();assert.equal(await p.evaluate(()=>s.pinned),0);
 await action('sortie');const elapsed=await p.evaluate(()=>s.elapsed);await tick(5);
 assert.equal(await p.evaluate(()=>s.elapsed),elapsed);
 await key('Digit4');await key('KeyR');await tick(2);
 assert.ok(await p.evaluate(()=>mode==='battle'&&s.frame===3&&s.mech>0&&s.drop>0&&!$('deployStrip').hidden),'deploy');
 await snap('deploy');await key('KeyU');await key('Digit5');await key('Enter');
 assert.deepEqual(await p.evaluate(()=>[page,s.frame]),['sortie',3]);
 await key('Escape');await tick(56);await snap('battle');
 await key('Escape');await p.locator('#panel [data-action=sortie]').click();await action('back');
 assert.equal(await p.evaluate(()=>page),'pause');
 await action('saveHome');await action('profiles');await action('pilot',0);await tick(2);
 assert.ok(await p.evaluate(()=>s.frame===3&&s.drop>0&&s.mech>0),'active support restored');
 await p.evaluate(()=>{if(mode==='pause')act('resume')});
 await tick(170);
 await key('KeyU');await key('Digit5');await key('Enter');
 assert.ok(await p.evaluate(()=>s.frame===4&&s.drop>0&&s.mech===0),'shared cooldown preserved');
 const health=await p.evaluate(()=>({ruins:s.ruins,percent:parseFloat($('districtBar').style.width),meter:Number($('districtBar').parentNode.getAttribute('aria-valuenow'))}));
 assert.ok(health.ruins>0&&health.percent<100&&Math.abs(health.meter-health.percent)<1.01,'district health declines');
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,'deployment, lock, pause, restoration, shared cooldown, district',health);
}
(async()=>{
 for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium','webkit']){
  const web=engine==='webkit',opts={headless:true};
  if(web&&process.env.WEBKIT_PATH)opts.executablePath=process.env.WEBKIT_PATH;
  if(!web)opts.channel=engine;
  const browser=await (web?webkit:chromium).launch(opts);
  try{await test(browser,engine)}finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
