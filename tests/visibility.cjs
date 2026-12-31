'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

const file=path.resolve(process.env.GAME_FILE||path.join(__dirname,'../Bloodwake.html'));
const engines=process.argv.slice(2);
if(!engines.length)engines.push('chromium','webkit');

// The HUD and hit flashes keep working when the underlying 3D frame collapses to a single pixel.
function instrument(){
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>{
    if(fn.name==='frame'){window.nextFrame=fn;return 0}
    return raf(fn);
  };
  const reduced=document.createElement('canvas');
  reduced.width=64;reduced.height=36;
  const probe=reduced.getContext('2d',{willReadFrequently:true});
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  const gl=WebGL2RenderingContext.prototype;
  const context=HTMLCanvasElement.prototype.getContext;
  const surfaces=new WeakMap(),fronts=new WeakSet();
  const qa=window.visibilityTest={errors:[],samples:0,check:false,sigma:null,writes:0};
  const fail=message=>{if(!qa.errors.includes(message))qa.errors.push(message)};
  HTMLCanvasElement.prototype.getContext=function(name,...args){
    const gpu=context.call(this,name,...args);
    if(name==='webgl2'&&gpu&&!surfaces.has(this)){
      surfaces.set(this,gpu);
      this.addEventListener('webglcontextlost',()=>fail('Graphics context lost'));
    }
    return gpu;
  };
  const get=gl.getUniformLocation,upload=gl.uniform4fv;
  gl.getUniformLocation=function(program,key){
    const loc=get.call(this,program,key);
    if(loc&&/^fronts(?:\[0\])?$/.test(key))fronts.add(loc);
    return loc;
  };
  gl.uniform4fv=function(loc,values,...args){
    if(fronts.has(loc)){
      qa.writes++;
      if(!values.every(Number.isFinite))fail('Nonfinite refraction input during '+qa.label);
    }
    return upload.call(this,loc,values,...args);
  };
  CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
    draw.call(this,source,...args);
    if(!qa.check||this.canvas.id!=='field'||!surfaces.has(source))return;
    const gpu=surfaces.get(source),error=gpu.getError();
    if(error||gpu.isContextLost())fail('WebGL error '+error+' during '+qa.label);
    draw.call(probe,this.canvas,0,0,64,36);
    const rgba=probe.getImageData(0,0,64,36).data;
    let sum=0,sum2=0;
    for(let i=1;i<rgba.length;i+=4){sum+=rgba[i];sum2+=rgba[i]*rgba[i]}
    const count=rgba.length/4;
    qa.sigma=Number(Math.sqrt(Math.max(0,sum2/count-(sum/count)**2)).toFixed(2));
    qa.samples++;
  };
}

async function scenario(stage){
  const present=()=>new Promise(resolve=>setTimeout(resolve,0));
  const qa=window.visibilityTest;
  const key=code=>{
    for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  };
  const results=[];
  let record;
  const start=label=>{
    qa.label=label;
    record={label,samples:0,min:255,flat:0};
    results.push(record);
  };
  const render=async(check=true)=>{
    qa.sigma=null;qa.check=check;
    nextFrame(last+68);
    if(intro)key('Enter');
    if(window.flightWait)await window.flightWait();
    if(!check)return;
    if(qa.sigma===null)throw Error('Missing 3D frame in '+qa.label);
    record.samples++;
    record.min=Math.min(record.min,qa.sigma);
    if(qa.sigma<2)record.flat++;
  };
  prefs.mute=true;prefs.motion=true;prefs.tutorial=0;
  act('start');act('plan');current=Math.max(0,stage-1);act('deploy');
  const random=Math.random;
  try{Math.random=()=>0;act('launch')}finally{Math.random=random}
  key('Enter');
  for(let i=0;i<55&&mode!=='battle';i++)await render(false);
  if(mode!=='battle'||s.sector!==(stage||1))throw Error('Mission did not launch '+[stage,s.sector,mode,page]);
  fx.magnify(-.1675);
  if(!stage){
    // Follow the player report. Move through Tokyo, fire multiple weapons and allow the bomber through.
    start('Tokyo movement and barrage');
    const event=fx.event;
    fx.event=o=>{
      if(o.kind===38)record.impact={seconds:+(s.transit+s.elapsed).toFixed(2),zoom:$('zoomRate').textContent};
      event(o);
    };
    for(let i=0;i<550&&mode==='battle';i++){
      if(i%12===0)await present();
      const time=s.elapsed+s.transit;
      pressed.clear();
      pressed.add(['KeyD','KeyW','KeyA','KeyS'][Math.floor(time/4)%4]);
      if(time>14.5){
        if(s.drop<=0)key('KeyR');
        if(i%97===0)key('KeyE');
        if(i%40===0)key('KeyQ');
        if(i%80===65){
          key('KeyB');
          if(targeting){designate=fx.strikePoint(720,480);fire|=1024;targeting=focus=false}
        }
        const boss=core.enemies.find(e=>e.kind===4);
        const [x,y]=boss?fx.projectTarget(boss.x,boss.y):[830,447];
        aim={x,y};focus=i%67>=59;
        if(!focus)pressed.add('Space');
      }
      await render(i%5===0||time>=30);
      if(record.impact&&time>=record.impact.seconds+2)break;
    }
    if(!record.impact)qa.errors.push('Natural bomber strike not reached');
  }else{
    // Clear old effects before each isolated signal so a persistent bad frame cannot mask another failure.
    for(const kind of [38,39,3]){
      start('Sector '+stage+' '+(kind===3?'cruiser breakup':'signal '+kind));
      fx.reset();fx.magnify(-.1675);
      for(let i=0;i<14;i++)await render(false);
      await render();
      fx.event({kind,x:s.x+80,y:s.y+32,a:0,b:kind===3?5:120,size:kind===3?480:stage});
      for(let i=0;i<(kind===3?87:19);i++){await render(i%2===0);if(i%12===0)await present()}
    }
    start('Sector '+stage+' flagship breakup');
    fx.reset();fx.magnify(-.1675);
    const destroyed=core.snapshot();
    for(const field of ['hull','quiet'])destroyed[0][Object.keys(s).indexOf(field)]=0;
    if(!core.loadFlight(destroyed,'battle'))throw Error('Could not set up flagship loss');
    for(let i=0;i<92;i++){await render(i%2===0);if(i%12===0)await present()}
    if(s.phase!==3||mode!=='end')throw Error('Flagship destruction did not play');
  }
  if(!qa.writes)qa.errors.push('No pressure uniform uploaded');
  for(const rec of results)if(rec.flat)qa.errors.push('Flat field in '+rec.label);
  return {results,writes:qa.writes,errors:qa.errors};
}

async function run(engine){
  const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
  assert(['chromium','chrome','webkit'].includes(engine),'Use chromium, chrome or webkit');
  const web=engine==='webkit',options={headless:true},errors=[];
  if(web&&process.env.WEBKIT_PATH)options.executablePath=process.env.WEBKIT_PATH;
  if(!web)options.channel=engine;
  const browser=await (web?webkit:chromium).launch(options);
  try{
    for(const stage of [0,1,2,3]){
      const tab=await browser.newPage({viewport:{width:1280,height:720},offline:!web});
      tab.on('pageerror',e=>errors.push(e.message));
      tab.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|context lost|shader error/i.test(m.text()))errors.push(m.text().slice(0,220))});
      await tab.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
      await tab.addInitScript(instrument);
      await tab.goto(pathToFileURL(file).href);
      await tab.waitForFunction(()=>window.nextFrame&&typeof ready!=='undefined'&&ready,null,{timeout:60000});
      const report=await tab.evaluate(scenario,stage);
      console.log(engine,JSON.stringify(report));
      errors.push(...report.errors);
      await tab.close();
    }
  }finally{await browser.close()}
  assert.deepEqual(errors,[]);
}
module.exports={instrument,scenario};
if(require.main===module)(async()=>{for(const engine of engines)await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
