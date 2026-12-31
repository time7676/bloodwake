'use strict';
const {_electron}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');

async function test(){
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'bloodwake-flight-'));
  let game;
  try{
    const args=['--user-data-dir='+profile,'--mute-audio',...process.argv.slice(3)];
    game=await _electron.launch({executablePath:path.resolve(process.argv[2]),args,timeout:90000});
    const page=await game.firstWindow({timeout:90000});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(90000);
    const win=await game.browserWindow(page);
    await win.evaluate(w=>{w.setContentSize(960,540);w.focus()});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready&&mode==='home');
    assert.deepEqual(await page.locator('#menu button:visible').evaluateAll(bs=>bs.map(b=>b.dataset.action)),['start','profiles']);
    assert.equal(await page.evaluate(()=>prefs.difficulty),0);
    console.log('Bridge ready on Cadet');
    if(process.env.BLOODWAKE_FULLSCREEN==='1'){
      await page.keyboard.press('f');
      await page.waitForFunction(()=>!!document.fullscreenElement);
      await page.waitForTimeout(1800);
      await page.keyboard.press('f');
      await page.waitForFunction(()=>!document.fullscreenElement);
      await page.waitForTimeout(1800);
      console.log('Fullscreen entered and exited');
    }
    const enter=()=>page.keyboard.press('Enter');
    await enter();
    await page.waitForFunction(()=>mode==='map');
    console.log('Earth loaded');
    assert(await page.evaluate(()=>auto));
    await page.locator('[data-action="plan"]').click();
    await enter();
    await page.waitForFunction(()=>window.document.querySelector('[data-action="launch"]')?.offsetWidth>0);
    console.log('Briefing opened');
    await enter();
    // Software rendering may expose the encounter after the approach skip.
    // Watch for each new actionable state rather than waiting out the cinematic.
    let active=false;
    for(let n=0;n<8;n++){
      const result=await page.waitForFunction(()=>{
        if(mode==='dive'&&skip<1)return 'descent';
        if(mode==='pause'&&page==='pause')return 'paused';
        if(mode!=='battle')return false;
        if(s.hull<=0)throw Error('Lost flagship before first contact');
        if(intro)return 'encounter';
        if(s.quiet)return fire&8192?false:'approach';
        return s.elapsed>.25?'combat':false;
      },null,{polling:200,timeout:150000});
      const stage=await result.jsonValue();
      await result.dispose();
      console.log('Flight:',stage);
      if(stage==='combat'){active=true;break}
      if(stage==='paused'){
        await win.evaluate(w=>w.focus());
        await page.keyboard.press('Escape');
      }else await enter();
    }
    assert(active,'Failed to enter live combat');
    assert(await page.evaluate(()=>!!fx&&document.getElementById('field').width>0));
    assert.deepEqual(errors,[]);
    console.log('Mac keyboard flight passed');
  }finally{
    if(game)await game.close();
    fs.rmSync(profile,{recursive:true,force:true});
  }
}
test().catch(error=>{console.error(error);process.exitCode=1});
