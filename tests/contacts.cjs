'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));

async function run(browser,engine,touch){
  const viewport=touch?{width:844,height:390}:{width:1280,height:720};
  const t=await browser.newPage({viewport,hasTouch:touch});
  const errors=[];
  t.on('pageerror',e=>errors.push(e.message));
  const press=selector=>touch?t.locator(selector).tap():t.locator(selector).click();
  const frame=()=>t.evaluate(()=>advanceQA());
  const notice=()=>t.locator('#notice').innerText();
  try{
    await t.addInitScript(()=>{
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>{if(fn.name==='frame'){window.nextFrame=fn;return 0}return raf(fn)};
    });
    await t.goto(pathToFileURL(file).href);
    await t.waitForFunction(()=>window.nextFrame&&typeof ready!=='undefined'&&ready);
    t.setDefaultTimeout(4000);
    const advice=await t.evaluate(()=>{
      prefs.mute=true;prefs.tutorial=0;prefs.difficulty=0;prefs.frame=0;
      window.advanceQA=()=>nextFrame(last+80);
      window.untilQA=predicate=>{
        for(let i=0;i<300&&!predicate();i++)advanceQA();
        if(!predicate())throw Error('Unreached condition '+predicate+' at '+[mode,page,s.elapsed]);
      };
      act('start');act('location',{dataset:{value:2}});act('launch');
      skip=1;untilQA(()=>mode==='battle');
      fire|=8192;untilQA(()=>intro);
      const text=$('introIntel').textContent;
      act('skipIntro');
      untilQA(()=>!$('scout').hidden&&s.boss>0);
      return text;
    });
    assert.match(advice,touch?/tap orbit/i:/C to orbit/i);

    async function inspect(label){
      await frame();
      assert.match(await t.locator('#contactMode').innerText(),label);
      const time=await t.evaluate(()=>s.elapsed);
      await press('#recognition');
      await frame();
      assert.deepEqual(await t.evaluate(()=>[mode,page,unitBook[bay.i].name,s.elapsed]),['pause','sortie','Devourer',time]);
      await press('[data-action="back"]:visible');
      assert.equal(await t.evaluate(()=>mode),'battle');
      await frame();
      assert(await t.locator('#recognition').isVisible());
      assert.match(await t.locator('#contactMode').innerText(),label);
    }
    await press('#scout');
    const id=await t.evaluate(()=>{
      untilQA(()=>$('radio').hidden);
      return scoutID;
    });
    assert(id>0,'Scout did not select a contact');
    assert(await t.evaluate(()=>scoutUntil-s.elapsed-s.transit>2.7),'Radio consumed scout time');
    await inspect(/scout/i);
    assert(await t.evaluate(id=>scoutID===id&&scouted.has(id),id),'Lost the scouted contact on resume');
    await press('#follow');
    await t.evaluate(()=>untilQA(()=>s.threat===1));
    await press('#markNext');
    await inspect(/marked/i);
    assert(await t.evaluate(()=>s.pinned!==0));

    await t.evaluate(()=>untilQA(()=>s.threat===1));
    assert.match(await notice(),touch?/tap shield/i:/E to shield/i);
    if(touch)await press('[data-fire="2"]');else await t.keyboard.press('e');
    await frame();
    assert.match(await notice(),/shield active/i);
    assert(await t.locator('#notice.safe').isVisible());
    await t.evaluate(()=>{untilQA(()=>!s.threat);untilQA(()=>s.threat===1)});
    assert.match(await notice(),/leave the ring/i);
    assert(!await t.locator('#notice.safe').isVisible());
    assert.deepEqual(errors,[]);
    console.log(engine,touch?'Touch':'Desktop','inspection, resume, strike and shield prompts passed');
  }finally{await t.close()}
}

(async()=>{
  const engines=process.argv.slice(2);
  for(const engine of engines.length?engines:['chromium','webkit']){
    const web=engine==='webkit',opts={headless:true};
    if(web&&process.env.WEBKIT_PATH)opts.executablePath=process.env.WEBKIT_PATH;
    if(!web)opts.channel=engine;
    const browser=await (web?webkit:chromium).launch(opts);
    try{for(const touch of [false,true])await run(browser,engine,touch)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
