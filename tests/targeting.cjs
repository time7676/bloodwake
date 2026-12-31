'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));
const engines=process.argv.slice(2);
if(!engines.length)engines.push('chromium','webkit');

async function run(engine){
  assert(['chromium','chrome','webkit'].includes(engine),'Use chromium, chrome or webkit');
  const web=engine==='webkit',options={headless:true};
  if(web&&process.env.WEBKIT_PATH)options.executablePath=process.env.WEBKIT_PATH;
  if(!web)options.channel=engine;
  const browser=await (web?webkit:chromium).launch(options);
  try{
    for(const contract of [0,1]){
      const tab=await browser.newPage({viewport:{width:1440,height:810},offline:!web});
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
      await tab.goto(pathToFileURL(file).href);
      await tab.waitForFunction(()=>window.nextFrame&&typeof ready!=='undefined'&&ready,null,{timeout:60000});
      await tab.evaluate(op=>{
        window.advance=(n=1)=>{while(n-->0)nextFrame(last+80)};
        window.bossUnit=()=>core.enemies.find(e=>e.kind===4);
        prefs.mute=true;act('start');operation=op;
        // Fix the approach so the railgun has the same firing arc in each browser.
        const random=Math.random;
        try{Math.random=()=>0;act('deploy')}finally{Math.random=random}
        skip=1;advance(2);
        for(let j=0;j<220&&!intro;j++)advance();
        if(!intro)throw Error('Missing boss introduction');
      },contract);
      await tab.keyboard.press('Enter');
      await tab.evaluate(()=>advance(48));
      const id=contract?5:2;
      const parts=await tab.evaluate(()=>fx.targetParts(bossUnit().id));
      assert.deepEqual(parts.map(p=>p.id).sort(),contract?[1,5,6]:[1,2,3,4]);
      const before=await tab.evaluate(()=>bossUnit().hp);
      await tab.keyboard.press('Digit5');
      const {x,y}=parts.find(p=>p.id===id);
      const b=await tab.locator('#field').boundingBox();
      await tab.mouse.click(b.x+x*b.width/1600,b.y+y*b.height/900);
      const shot=await tab.evaluate(()=>{advance();return {zone:s.aimZone,rail:s.railZone,windup:s.windup}});
      assert.equal(shot.zone,id);assert.equal(shot.rail,id);assert(shot.windup>0);
      const end=await tab.evaluate(()=>{
        advance(44);
        const {hp,jaw,drives,left,right,turrets}=bossUnit();
        return {hp,jaw,drives,left,right,turrets};
      });
      const part=contract?'drives':'jaw';
      assert(end.hp<before);
      assert.equal(end[part],1,JSON.stringify(end));
      assert.equal(end.left+end.right+end.turrets,0,'Unexpected damage to another part');
      await tab.keyboard.press('Digit1');
      const other=contract?6:3;
      const pin=await tab.evaluate(id=>fx.targetParts(bossUnit().id).find(z=>z.id===id),other);
      await tab.mouse.move(b.x+pin.x*b.width/1600,b.y+pin.y*b.height/900);
      await tab.mouse.down();
      const delta=await tab.evaluate(id=>{
        advance(2);
        const original=s.aimZone,first=fx.targetParts(bossUnit().id).find(z=>z.id===id);
        fx.rotate(.72);
        advance(6);
        const now=fx.targetParts(bossUnit().id).find(z=>z.id===id);
        return [original,s.aimZone,Math.hypot(now.x-first.x,now.y-first.y)];
      },other);
      assert.deepEqual(delta.slice(0,2),[other,other],'held cannon must track the same part');
      assert.ok(delta[2]>18,'selected part must have moved out from under the pointer');
      await tab.mouse.move(b.x+b.width*.26,b.y+b.height*.28);
      await tab.evaluate(()=>advance(2));
      await tab.mouse.up();
      assert.equal(await tab.evaluate(()=>s.aimZone),0,'dragging away releases tracking');
      assert.deepEqual(errors,[]);
      console.log(engine,part,'disabled',before,'→',end.hp);
      await tab.close();
    }
  }finally{await browser.close()}
}
(async()=>{for(const engine of engines)await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
