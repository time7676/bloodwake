'use strict';
const {spawn}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const assert=require('node:assert/strict');

// A hosted Mac can return a WebGL2 object that is already lost. Read back a real pixel.
function graphicsProbe(attributes){
  const surface=document.createElement('canvas');
  surface.width=surface.height=32;
  const gl=surface.getContext('webgl2',attributes);
  if(!gl)return {ok:false,error:'WebGL 2 unavailable'};
  const config=gl.getContextAttributes();
  if(!config||gl.isContextLost())return {ok:false,error:'Lost on creation',glError:gl.getError()};
  gl.clearColor(.2,.4,.6,1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const pixel=new Uint8Array(4);
  gl.readPixels(12,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
  const error=gl.getError();
  const ok=!error&&!gl.isContextLost()&&pixel.every((value,i)=>Math.abs(value-[51,102,153,255][i])<=1);
  return {ok,renderer,error,antialias:config.antialias,pixel:Array.from(pixel)};
}
async function warmup(js){
  const game={alpha:true,antialias:true,powerPreference:'high-performance'};
  const probe=async options=>{
    const result=await js('return ('+graphicsProbe+')('+JSON.stringify(options)+')');
    console.log('WebGL 2 readback',options,result);
    return result?.ok===true;
  };
  if(await probe(game))return;
  await wait(1500);
  if(await probe(game))return;
  // Alternate attributes are diagnostics only. The renderer must still start with its real settings.
  await probe({});
  await probe({alpha:true,antialias:false,powerPreference:'low-power'});
  await wait(3000);
  assert(await probe(game),'No usable Safari WebGL 2 framebuffer. Check the host GPU or use an Apple Silicon runner.');
}

async function run(){
  const driver=spawn('/usr/bin/safaridriver',['-p','51768'],{stdio:'inherit'});
  const server=spawn(process.execPath,[require.resolve('./safari.cjs')],{env:{...process.env,PORT:51769,SAFARI_CI:'1'},stdio:'inherit'});
  let id;
  const request=async(url,body,method=body?'POST':'GET')=>{
    const response=await fetch('http://127.0.0.1:51768'+url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
    const {value}=await response.json();
    if(!response.ok)throw Error(value.message);
    return value;
  };
  try{
    let ready=false;
    for(let i=0;i<50;i++){
      try{
        if((await request('/status')).ready&&(await fetch('http://127.0.0.1:51769/')).ok){ready=true;break}
      }catch{}
      await wait(300);
    }
    assert(ready,'Local test server or Safari driver did not start');
    const session=await request('/session',{capabilities:{alwaysMatch:{browserName:'safari'}}});
    id=session.sessionId;
    const api='/session/'+id;
    const js=script=>request(api+'/execute/sync',{script,args:[]});
    console.log('Safari',session.capabilities.browserVersion);
    await request(api+'/window/rect',{x:0,y:0,width:1000,height:680});
    await request(api+'/url',{url:'http://127.0.0.1:51769/probe'});
    await warmup(js);
    await request(api+'/url',{url:'http://127.0.0.1:51769/'});
    const deadline=Date.now()+17*60*1000;
    let previous='';
    while(Date.now()<deadline){
      const label=await js("return document.getElementById('status')?.textContent||''");
      if(label!==previous){console.log(label);previous=label}
      if(/PASS|FAIL/.test(label)){
        assert.match(label,/^PASS\s+\/\s+13 scenarios\s+\/\s+0 flat images in 469 samples$/);
        return;
      }
      await wait(1000);
    }
    throw Error('Timed out waiting for the native test to finish');
  } finally {
    if(id)await request('/session/'+id,undefined,'DELETE').catch(console.error);
    server.kill();driver.kill();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
