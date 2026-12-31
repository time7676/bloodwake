'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const file = path.resolve(process.env.GAME_FILE || path.join(__dirname,'../Bloodwake.html'));
const engines = process.argv.slice(2);
if (!engines.length) engines.push('chromium','webkit');

async function run(engine) {
  const web = engine === 'webkit';
  const options = web ? {executablePath:process.env.WEBKIT_PATH} : {channel:engine};
  const browser = await (web ? webkit : chromium).launch(options);
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        const gl = get.call(this,type,...args);
        if (type === 'webgl2' && gl && args[0]?.powerPreference === 'high-performance') {
          window.fault = gl.getExtension('WEBGL_lose_context');
        }
        return gl;
      };
    });
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(()=>ready);
    await page.evaluate(()=>{
      prefs.mute = true;
      prefs.tutorial = false;
      act('start'); act('deploy'); skip=1;
    });
    await page.waitForFunction(()=>mode==='battle' && s.transit>.25);
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>intro || (mode==='battle' && !s.quiet));
    await page.evaluate(()=>{if(intro)act('skipIntro');fx.magnify(-.1675)});
    await page.mouse.move(850,350);
    await page.keyboard.down('d');
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>!intro && s.elapsed>1.4);
    await page.evaluate(()=>{
      if (!window.fault) throw Error('WEBGL_lose_context unavailable');
      fault.loseContext();
    });
    await page.waitForFunction(()=>graphicsHold && mode==='pause' && !$('graphicsHold').hidden);
    const read = ()=>page.evaluate(()=>[s.sector,s.transit,s.elapsed,s.hull,s.pinned,s.ruins,mode,localStorage.getItem('bloodwake-01')]);
    await page.keyboard.up('d');
    await page.keyboard.up('Space');
    const paused = await read();
    assert.ok(paused[7]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    await page.waitForTimeout(450);
    assert.deepEqual(await read(),paused,'The scene cannot advance during a GPU outage');
    await page.evaluate(()=>fault.restoreContext());
    await page.waitForFunction(()=>!graphicsHold && !fx.graphicsLost() && $('graphicsHold').hidden);
    assert.deepEqual(await read(),paused,'The pilot must explicitly resume');
    await page.locator('[data-action="resume"]').click();
    await page.waitForFunction(t=>mode==='battle' && s.elapsed>t+.22,paused[2]);
    const deviation = await page.evaluate(()=>{
      const probe = document.createElement('canvas').getContext('2d');
      probe.drawImage(canvas,0,0,64,36);
      const pixels = probe.getImageData(0,0,64,36).data.filter((_,i)=>i%4===1);
      const mean = pixels.reduce((sum,x)=>sum+x,0)/pixels.length;
      return Math.sqrt(pixels.reduce((sum,x)=>sum+(x-mean)**2,0)/pixels.length);
    });
    assert.ok(deviation>12,'The restored field should have visible terrain');
    assert.deepEqual(errors,[]);
    console.log(engine,'restored at',paused[2],'s. Paused checkpoint intact. Field deviation',deviation);
  } finally { await browser.close(); }
}
(async()=>{for(const engine of engines)await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
