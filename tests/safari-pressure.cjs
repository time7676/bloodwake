'use strict';
// Isolated native Safari check. No campaign, city assets, HUD or saved games are loaded.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {resolve}=require('node:path');
const {setTimeout:wait}=require('node:timers/promises');
const html=readFileSync(resolve(process.env.GAME_FILE||__dirname+'/../Bloodwake.html'),'utf8');
const build=createHash('sha256').update(html).digest('hex').slice(0,12);

function between(source,begin,end){
  const i=source.indexOf(begin),j=source.indexOf(end,i+begin.length);
  assert(i>=0&&j>i,'Cannot isolate '+begin+' ... '+end);
  return source.slice(i,j);
}
const three=between(html,'var THREE=','\n\nconst sfx =');
const theater=between(html,'function makeTheater(','\n}');
const wreck=between(html,'function makeWreck(','\n}');
const section=(name)=>between(html,'function '+name+'(','\n}')+'\n}';
// Use the actual bundled call sites with inert sound, smoke and rubble callbacks.
const source=`
${three}
${between(html,'const clamp=(n,a,b)=>','\n')}
${section('makeRelay')}
${section('makeOptics')}
function rig(T,scene){
  const prefs={motion:true},s={sector:1},noop=()=>{};
  ${between(theater,'const {sin,cos,PI,max,min,random','\n')}
  ${between(theater,'const camera=new T.OrthographicCamera','\n')}
  ${between(theater,'const v=(x,y,z)=>','const lerp=')}
  const ripples=[],scale=BASE*.63,cx=800,cy=450,angle=0,altitude=DECK,dive=1;
  ${between(theater,'const center=pos(cx,cy,altitude);','world.heading(')}
  ${between(theater,'const yaw=angle+PI/4;','orbitLayer.update(')}
  ${between(theater,'const pressure={count:','function chargeGuide(')}
  const relay=makeRelay(T,scene,{s},null,project,pos,null,noop,noop,wave,noop);
  const fx={wave,blast:noop,shake:noop,ink:{hit:noop},sound:noop,collapse:noop,fire:()=>({})};
  function breakup(index){
    ${between(wreck,'const {min,max,exp','// Intersect hull')}
    ${between(wreck,'function point(w,x,y,z)','function advance(dt)')}
    const parts=sections.map(()=>({hull:{matrixWorld:new T.Matrix4().makeTranslation(center.x,center.y,center.z)}}));
    detonate({index,parts,city:s.sector===1,size:1,primary:true,burn:[]});
  }
  return {s,camera,center,scale,relay,wave,pressureFrame,breakup,ripples};
}`;

async function exercise(T,rig,draw){
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const scene=new T.Scene(),{s,camera,center,scale,relay,wave,pressureFrame,breakup,ripples}=rig(T,scene);
  const sample=draw?.(T,scene,camera,center,scale);
  const results=[];
  let frames=0,baseline;
  async function step(label,dt,expected){
    const front=pressureFrame(dt);
    check(front.count===expected&&ripples.length===expected,label+' expected '+expected+' front(s)');
    check(front.values.every(Number.isFinite),label+' nonfinite front');
    if(!sample)return;
    const {pixels,width,height,sigma}=await sample(front,s.sector);
    frames++;
    check(sigma>25,label+' flat image, sigma '+sigma);
    if(!baseline){baseline=pixels;return}
    let changed=0,outside=0;
    const [cx,cy,radius,strength]=front.values;
    for(let i=0;i<pixels.length;i+=4){
      if(Math.abs(pixels[i]-baseline[i])<=4)continue;
      changed++;
      const x=(i/4%width+.5)*1600/width-cx,y=(Math.floor(i/4/width)+.5)*900/height-cy;
      if(Math.hypot(x,y/(strength<0?.59:1))>radius+Math.max(9,8+.086*radius)*1.65+2)outside++;
    }
    if(expected){
      check(changed>8&&outside===0,label+' expected localized refraction, changed '+changed+', outside '+outside);
    }else check(changed===0,label+' frame did not return to baseline, changed '+changed);
    return changed;
  }
  await step('baseline',0,0);
  wave(center,198,'#ffccaa',.92,true);
  wave(center,172,'#fff',.82);
  wave(center,129,NaN);
  wave(center,Infinity,.74);
  wave(new T.Vector3(0,0,NaN),129,.74);
  check(!ripples.length,'Invalid or legacy argument queued');
  await step('invalid arguments',.05,0);
  for(const sector of [1,2,3]){
    s.sector=sector;
    for(const kind of [38,39,10,...(sector===1?[7]:[])]){
      const label='Sector '+sector+' '+(kind>30?'event '+kind:kind===7?'wreck ground':'wreck core');
      if(kind>30)relay.event({kind,x:905,y:390,size:sector,b:120});
      else breakup(kind);
      const w=ripples[0],flat=kind===7||kind===38&&sector===1;
      const duration=kind===39?.74:kind===10?1.57:flat?.92:.82;
      check(ripples.length===1&&w.duration===duration&&w.flat===flat,label+' invalid wave signature');
      const first=await step(label,duration*.2,1);
      const second=await step(label,duration*.24,1);
      await step(label+' settled',duration*.58,0);
      await step(label+' +13s',13,0);
      results.push({label,first,second});
    }
  }
  return {frames,results};
}

function graphics(T,scene,camera,center,scale){
  const surface=document.createElement('canvas');
  const width=480,height=270;
  surface.width=width;surface.height=height;document.body.appendChild(surface);
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gl||gl.isContextLost()||!gl.getContextAttributes())throw Error('No usable WebGL 2 context');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  window.device=gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
  const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true});
  renderer.debug.onShaderError=(_,program,vs,fs)=>{throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' '))};
  const lens=makeOptics(T,renderer);
  // Checkerboard at the focal plane gives even a subpixel bend a measurable high-contrast edge.
  const data=new Uint8Array(160*90*4);
  for(let i=0;i<data.length;i+=4)data.set((i/4+Math.floor(i/640))%2?[211,156,99,255]:[21,54,89,255],i);
  const map=new T.DataTexture(data,160,90);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const plane=new T.Mesh(new T.PlaneGeometry(1600/scale,900/scale),new T.MeshBasicMaterial({map}));
  plane.position.copy(center);plane.quaternion.copy(camera.quaternion);scene.add(plane);
  return async(front,sector)=>{
    await new Promise(requestAnimationFrame);
    lens(scene,camera,center,.05,scale,null,sector,null,front);
    const pixels=new Uint8Array(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const error=gl.getError();
    if(gl.isContextLost()||error)throw Error('WebGL error '+error);
    let sum=0,square=0;
    for(let i=0;i<pixels.length;i+=4){sum+=pixels[i];square+=pixels[i]**2}
    const n=width*height;
    return {pixels,width,height,sigma:Math.sqrt(square/n-(sum/n)**2)};
  };
}

async function main(){
  console.log('Build',build,'pressure subsystem only at 63% zoom. Full game not loaded.');
  const pageScript=source+'\n('+exercise+')(THREE,rig,'+graphics+').then(report=>window.report=report).catch(e=>window.failure=String(e)+" "+e.stack)';
  new Function(pageScript);
  const preflight=await new Function('exercise',source+'\nreturn exercise(THREE,rig)')(exercise);
  assert.equal(preflight.results.length,10);
  console.log('Scheduler and impact call checks passed, including rejection of legacy argument order.');
  if(process.argv.includes('--source-only')){console.log('Source check only. No GPU tested.');return}
  assert.equal(process.platform,'darwin','Requires SafariDriver on macOS');
  const server=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end('<!doctype html><body><script>window.onerror=m=>window.failure=String(m)</script><script>'+pageScript+'</script>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const driver=spawn('/usr/bin/safaridriver',['-p','51771'],{stdio:'inherit'});
  let id;
  const request=async(path,body,method=body?'POST':'GET')=>{
    const response=await fetch('http://127.0.0.1:51771'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
    const {value}=await response.json();
    if(!response.ok)throw Error(value.message);
    return value;
  };
  try{
    let ready=false;
    for(let i=0;i<60;i++){
      try{if((await request('/status')).ready){ready=true;break}}catch{}
      await wait(250);
    }
    assert(ready,'SafariDriver did not start');
    const session=await request('/session',{capabilities:{alwaysMatch:{browserName:'safari'}}});
    id=session.sessionId;
    console.log('Native Safari',session.capabilities.browserVersion);
    const path='/session/'+id;
    await request(path+'/url',{url:'http://127.0.0.1:'+server.address().port+'/'});
    for(let i=0;i<120;i++){
      const state=await request(path+'/execute/sync',{script:'return {report:window.report||null,failure:window.failure||null,device:window.device||null}',args:[]});
      assert(!state.failure,state.device+' '+state.failure);
      if(state.report){
        console.log(state.device,JSON.stringify(state.report));
        assert.equal(state.report.frames,42);
        assert.equal(state.report.results.length,10);
        console.log('PASS / Native Safari pressure subsystem only / 10 impacts / 42 GPU readbacks / 0 flat frames');
        return;
      }
      await wait(500);
    }
    throw Error('Safari pressure test timed out');
  }finally{
    if(id)await request('/session/'+id,undefined,'DELETE').catch(console.error);
    driver.kill();server.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
