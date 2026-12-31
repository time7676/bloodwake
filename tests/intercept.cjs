'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const file = path.resolve(process.env.GAME_FILE || path.join(__dirname, '../Bloodwake.html'));
const engines = process.argv.slice(2);
if (!engines.length) engines.push('chromium', 'webkit');

function flyToRaid(sector) {
  prefs.mute = true;
  prefs.tutorial = false;
  window.qaStep = () => {
    nextFrame(last + 68);
    if (intro) act('skipIntro');
  };
  const random = Math.random;
  try {
    Math.random = () => 0;
    act('start');
    act('plan');
    current = sector - 1;
    act('deploy');
    act('launch');
  } finally { Math.random = random; }
  skip = 1;
  for (let i = 0; i < 60 && mode !== 'battle'; i++) qaStep();
  window.qaTarget = () => core.enemies.find(e => e.id === s.saboteur && e.kind && !e.incoming);
  for (let i = 0; i < 510 && mode === 'battle'; i++) {
    qaStep();
    const t = qaTarget();
    if (t && Math.hypot(t.x-s.x, t.y-s.y) < 1460 && !$('intercept').hidden) return t.id;
  }
  throw Error('No active raider in sector ' + sector);
}

async function check(browser, sector) {
  const errors = [];
  const p = await browser.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => {
      if (f.name !== 'frame') return raf(f);
      window.nextFrame = f;
      return 0;
    };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(() => window.nextFrame && ready);
  const id = await p.evaluate(flyToRaid,sector);
  await p.locator('#scout[data-action=scoutRaid]').click();
  const pos = await p.evaluate(() => {
    for (let i = 0; i < 4; i++) qaStep();
    const t = qaTarget();
    return {free:fx.free(),pin:s.pinned,point:fx.projectTarget(t.x,t.y)};
  });
  assert.ok(pos.free && !pos.pin);
  await p.keyboard.press('1');
  await p.mouse.click(pos.point[0]*.8,pos.point[1]*.8);
  assert.equal(await p.evaluate(() => {qaStep();qaStep();return s.pinned}),id);
  const result = await p.evaluate(() => {
    for (let i = 0; i < 180 && s.saboteur; i++) qaStep();
    // Queued events update the text after the impact frame.
    qaStep();
    return {id:s.saboteur,protected:s.immune,emergency:s.pulse,notice:$('notice').textContent};
  });
  assert.equal(result.id,0);
  assert.ok(result.protected > 2.2 && result.protected <= 2.4);
  assert.equal(result.emergency,0);
  assert.match(result.notice,/precision intercept/i);
  assert.deepEqual(errors,[]);
  await p.close();
  return result;
}

(async () => {
  for (const engine of engines) {
    const web = engine === 'webkit';
    const options = web ? {executablePath:process.env.WEBKIT_PATH} : {channel:engine};
    const browser = await (web ? webkit : chromium).launch(options);
    try {
      for (const sector of [1,2]) console.log(engine,sector,await check(browser,sector));
    } finally { await browser.close(); }
  }
})().catch(e => {console.error(e);process.exitCode=1});
