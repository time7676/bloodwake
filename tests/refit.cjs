'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const file = path.resolve(process.env.GAME_FILE || path.join(__dirname,'../Bloodwake.html'));
const engines = process.argv.slice(2);
if (!engines.length) engines.push('chromium','webkit');

function compare() {
  prefs.mute=true;
  act('start');
  core.start(1);
  const layout=Object.keys(s).map(k=>[k,['hull','capacity'].includes(k)?'f32':'u32']);
  const template=core.snapshot();
  const idx=k=>layout.findIndex(([name])=>name===k);
  const float32=f=>new Uint32Array(new Float32Array([f]).buffer)[0];
  let n=0;
  for(const sector of [1,2])
  for(const difficulty of [0,1,2])
  for(const path of [1,2])
  for(const part of [0,1,2,3])
  for(const shield of [false,true])
  for(const rescued of [false,true])
  for(const hit of [0,663.6]) {
    const row=template[0].slice();
    const set=(name,value)=>{const i=idx(name);if(i<0)throw Error(name); row[i]=layout[i][1]==='f32'?float32(value):value};
    set('phase',2);set('sector',sector);set('route',path);set('difficulty',difficulty);set('lantern',rescued?(sector===2?3:1):0);
    set('hull',1100-hit);set('cargo',shield?1:3);set('capacity',shield?350:200);
    if(!core.loadFlight([row,...template.slice(1)],'refit'))throw Error('load failed');
    choice=part;route=path;refit();
    const txt=sel=>panel.querySelector(sel).textContent.replaceAll(',','');
    const a=txt('.rfGauge strong'),b=txt('.rfBase'),guard=!!panel.querySelector('.rfGuard');
    if(!core.next(part,path))throw Error('refit failed');
    const values=[Math.ceil(s.hull)+' / '+s.armor,s.capacity+' shield',s.kits+' kits'];
    if(a!==values[0]||!b.includes(values[1])||!b.includes(values[2])||guard!==(sector===2&&rescued))throw Error(JSON.stringify({sector,part,path,a,b,guard,values}));
    n++;
  }
  return n;
}

async function test(engine) {
  const web=engine==='webkit';
  const browser=await (web?webkit:chromium).launch(web?{executablePath:process.env.WEBKIT_PATH}:{channel:engine});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(()=>ready);
    const count=await page.evaluate(compare);
    assert.equal(count,384);
    assert.deepEqual(errors,[]);
    console.log(engine,count,'refit previews matched the next mission');
  } finally { await browser.close(); }
}
(async()=>{for(const engine of engines)await test(engine)})().catch(e=>{console.error(e);process.exitCode=1});
