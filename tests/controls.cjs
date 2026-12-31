'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const file = path.resolve(process.env.GAME_FILE || path.join(__dirname, '../Bloodwake.html'));
const engines = process.argv.slice(2);
if (!engines.length) engines.push('chromium', 'webkit');

// Aim at the rendered hostile, without duplicating the radar projection in the test.
function hostileBlip() {
  const face = document.getElementById('scopeFace');
  const { width: w, height: h } = face;
  const buf = face.getContext('2d').getImageData(0, 0, w, h).data;
  let x = 0, y = 0, n = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4;
    if (buf[k] > 215 && buf[k+1] < 110 && buf[k+2] < 96 && Math.hypot(i-w/2, j-h/2) < w*.4) {
      x += i + .5; y += j + .5; n++;
    }
  }
  return n ? [x/(n*w), y/(n*h)] : null;
}

async function check(browser, engine, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const p = await browser.newPage({ viewport, hasTouch: mobile, reducedMotion: 'reduce', offline: engine !== 'webkit' });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on('console', m => {
    if (m.type()==='error' || /GL_INVALID|GL_OUT_OF_MEMORY|context lost|shader error/i.test(m.text())) errors.push(m.text().slice(0,250));
  });
  p.on('pageerror', e => errors.push(e.message));
  await p.route(/^https?:/, route => { errors.push(route.request().url()); return route.abort(); });
  await p.addInitScript(() => {
    const real = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => {
      if (f.name !== 'frame') return real(f);
      window.goFrame = f;
      return 0;
    };
  });
  const step = (n=1, dt=57) => p.evaluate(([n,dt]) => { while (n-- > 0) goFrame(last+dt); }, [n,dt]);
  const state = () => p.evaluate(() => ({ ...fx.flightPose(), mode, page, lesson, pin:s.pinned, quiet:s.quiet,
    transit:s.transit, intro:!!intro, firing:!!fire, aiming:!!aim, barrage }));
  const key = k => p.keyboard.press(k);
  const press = locator => mobile ? locator.tap() : locator.click();
  const action = name => press(p.locator(`[data-action="${name}"]:visible`).first());
  const point = async (u, v, rect) => {
    const {width,height} = p.viewportSize();
    if (height > width) [u, v] = [1-v, u];
    const box = rect || {x:0,y:0,width,height};
    const x = box.x+box.width*u, y = box.y+box.height*v;
    return mobile ? p.touchscreen.tap(x,y) : p.mouse.click(x,y);
  };
  const scope = async (u,v) => point(u,v,await p.locator('#scope').boundingBox());
  const scopeCovered = () => p.evaluate(() => {
    const r = document.getElementById('scope').getBoundingClientRect();
    const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return r.width > 0 && document.getElementById('overlay').contains(hit);
  });
  const checkHelp = async () => {
    await key('Slash'); await step();
    assert.equal((await state()).page, 'help');
    assert.ok(await scopeCovered(), 'battle help must block input at the center of the radar');
    await action('back'); await action('resume'); await step();
    assert.equal((await state()).mode, 'battle');
    await buttons();
  };
  const buttons = async () => {
    const blocked = await p.evaluate(() => Array.from(document.querySelectorAll('#hud button,#tools button')).filter(b => {
      if (!b.offsetWidth || !b.offsetHeight || b.disabled) return false;
      const r = b.getBoundingClientRect();
      return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(b => b.id || b.textContent));
    assert.deepEqual(blocked, [], 'HUD controls must have usable centers');
  };
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(() => window.goFrame && typeof ready !== 'undefined' && ready);
  await p.evaluate(() => { prefs.mute = true; });
  await step(2);
  await action('start');
  await step(3);
  if (!mobile) {
    await key('Shift+Slash');
    assert.equal((await state()).page, 'help');
    await key('Escape');
  }
  await p.evaluate(() => { window.rng = Math.random; Math.random = () => 0; });
  await action('deploy');
  await p.evaluate(() => { Math.random = window.rng; delete window.rng; });
  await step(12);
  assert.ok((await state()).quiet, 'arrive before contact');
  assert.equal(await p.evaluate(hostileBlip), null, 'scope must not reveal approach contacts');
  await key('KeyJ');
  assert.ok(!(await state()).free, 'scout cannot reveal a hidden contact');
  assert.ok(await p.locator('#scout').isHidden());
  await buttons();
  if (!mobile) {
    await key('KeyW');
    await step(13);
    assert.equal((await state()).lesson, 1, 'short key tap between ticks');
    const wheel = opts => p.evaluate(o => !canvas.dispatchEvent(new WheelEvent('wheel', { ...o, cancelable:true, bubbles:true })), opts);
    const gesture = (type,scale) => p.evaluate(([t,s]) => !canvas.dispatchEvent(Object.assign(new Event(t,{cancelable:true,bubbles:true}),{scale:s})),[type,scale]);
    const zoom = (await state()).requested;
    assert.ok(await wheel({ deltaMode:1, deltaY:-3 }));
    assert.ok((await state()).requested > zoom);
    assert.ok(await wheel({ deltaMode:1, deltaY:3 }));
    assert.ok(Math.abs((await state()).requested-zoom) < .0001);
    assert.ok(await wheel({ deltaY:-8, ctrlKey:true }));
    assert.ok((await state()).requested > zoom);
    await key('Digit0');
    assert.ok(await gesture('gesturestart',1));
    assert.ok(await gesture('gesturechange',1.28));
    assert.ok(await gesture('gestureend',1.28));
    assert.ok(Math.abs((await state()).requested-zoom*1.28) < .0001);
    await key('Digit0');
    // Send one pan gesture in the page, independent of automation transport latency.
    assert.ok(await p.evaluate(() => [[45,1],[2,6]].every(([deltaX,deltaY]) =>
      !canvas.dispatchEvent(new WheelEvent('wheel',{deltaX,deltaY,cancelable:true,bubbles:true})))));
    assert.ok((await state()).free);
    assert.equal((await state()).requested, zoom, 'diagonal pan momentum should not zoom');
    await key('KeyH');
    assert.ok(!(await state()).free);
    const drag = async button => {
      await p.mouse.move(530,350); await p.mouse.down({button});
      await p.mouse.move(740,320,{steps:4}); await p.mouse.up({button}); await step(3);
    };
    await p.keyboard.down('Shift'); await drag('left'); await p.keyboard.up('Shift');
    assert.ok((await state()).free);
    await key('KeyH'); await drag('right');
    const after = await state();
    assert.ok(Math.abs(after.angle) > 0 && after.aiming && after.quiet && !after.firing, 'rotate without shooting');
    await key('Digit0');
    assert.equal((await state()).angle, 0);
    await key('Enter');
  } else await point(.49,.51);
  await step(3);
  if ((await state()).intro) await action('skipIntro');
  await step(13);
  assert.ok((await state()).transit > 9.9, 'skip the approach');
  if (!mobile) {
    await p.keyboard.down('KeyZ'); await step(5); await p.keyboard.up('KeyZ'); await step(3);
    assert.ok(Math.abs((await state()).angle) > .01, 'radar must work at a nonzero camera angle');
  }
  const red = await p.evaluate(hostileBlip);
  assert.ok(red, 'hostile contact must appear on scope');
  await scope(...red);
  const view = await state();
  assert.ok(view.free && !view.firing && !view.pin, 'scope pans without firing or pinning');
  const [x,y] = await p.evaluate(() => { const e = core.enemies.find(e => e.kind===4); return [e.x,e.y]; });
  assert.ok(Math.hypot(view.freeX-x,view.freeY-y) < 10, `scope must center target (${x},${y}) vs (${view.freeX},${view.freeY})`);
  await scope(.5,.5);
  assert.ok(!(await state()).free, 'scope center restores follow');
  if (mobile) await action('scout');
  else await key('KeyJ');
  const scout = await state();
  assert.ok(scout.free && !scout.firing && !scout.pin, 'scouting is observation only');
  assert.ok(Math.hypot(scout.freeX-x,scout.freeY-y) < 10, 'scout centers a live boss');
  await key('KeyH');
  assert.ok(!(await state()).free, 'follow leaves scout view');
  if (!mobile) await key('Digit0');
  await step(15);
  const mark = async id => {
    const {x,y} = await p.evaluate(part => fx.targetParts(core.enemies.find(e => e.kind===4).id).find(a => a.id===part), id);
    await point(x/1600,y/900);
    await step(3,17);
    assert.equal((await state()).lockedPart, id, 'lock selected part');
  };
  await mark(2);
  await buttons();
  const marked = await state();
  await key('KeyJ');
  assert.equal((await state()).pin, marked.pin, 'scout preserves a manual mark');
  assert.equal((await state()).lockedPart, 2);
  await key('KeyH');
  await action('clearMark'); await step(2);
  assert.equal((await state()).pin, 0);
  await press(p.locator('#broadside'));
  await key('KeyJ');
  assert.ok(!(await state()).free, 'scout cannot replace a pending barrage target');
  await mark(1);
  assert.ok((await state()).barrage > 0, 'release between ticks must retain barrage order');
  await checkHelp();
  if (mobile) {
    await p.setViewportSize({width:1024,height:768});
    await step(4); await buttons();
    await scope(.2,.5);
    assert.ok((await state()).free, 'tablet scope pans after orientation change');
    await scope(.5,.5);
    assert.ok(!(await state()).free);
    await checkHelp();
  } else {
    await key('KeyL'); await step();
    assert.equal((await state()).pin, 0);
    await key('KeyG'); await step();
    assert.equal((await state()).mode, 'overview');
    await press(p.locator('#radar')); await step();
    assert.ok(await p.evaluate(() => !!way), 'set tactical waypoint');
    await key('KeyG'); await step();
    assert.equal((await state()).mode, 'battle');
    for (let n=0; n<40 && await p.locator('[data-action=scoutRaid]').isHidden(); n++) await step(8,80);
    const raider = await p.evaluate(() => {
      const e = core.enemies.find(a => a.kind && !a.incoming && a.id===s.saboteur);
      return e && [e.x,e.y];
    });
    assert.ok(raider, 'first gold raid arrives');
    await key('KeyJ');
    const raid = await state();
    assert.ok(Math.hypot(raid.freeX-raider[0],raid.freeY-raider[1]) < 10, 'J prioritizes the gold raider');
    await key('KeyJ');
    const next = await state();
    assert.ok(Math.hypot(next.freeX-raid.freeX,next.freeY-raid.freeY) > 10, 'J cycles to another contact');
    await action('scoutRaid');
    const again = await state();
    assert.ok(Math.hypot(again.freeX-raid.freeX,again.freeY-raid.freeY) < 10 && !again.pin && !again.firing, 'raid button returns to the raider without a lock or shot');
  }
  assert.deepEqual(errors, []);
  console.log(`PASS ${engine} ${mobile ? 'portrait touch, tablet' : 'keyboard, pointer, trackpad'} + radar + scout`);
  await p.close();
}

(async () => {
  for (const engine of engines) {
    assert.ok(['chromium','chrome','webkit'].includes(engine));
    const web = engine === 'webkit';
    const options = {headless:true};
    if (web && process.env.WEBKIT_PATH) options.executablePath = process.env.WEBKIT_PATH;
    if (!web) options.channel = engine;
    const browser = await (web ? webkit : chromium).launch(options);
    try { await check(browser,engine,false); await check(browser,engine,true); }
    finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
