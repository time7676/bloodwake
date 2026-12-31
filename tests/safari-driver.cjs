'use strict';
const {spawn}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const assert=require('node:assert/strict');

async function run(){
  const driver=spawn('/usr/bin/safaridriver',['-p','51768'],{stdio:'inherit'});
  const server=spawn(process.execPath,[require.resolve('./safari.cjs')],{env:{...process.env,PORT:51769},stdio:'inherit'});
  let id;
  const request=async(url,body,method=body?'POST':'GET')=>{
    const response=await fetch('http://127.0.0.1:51768'+url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
    const {value}=await response.json();
    if(!response.ok)throw Error(value.message);
    return value;
  };
  try{
    for(let i=0;i<50;i++){
      try{if((await request('/status')).ready)break}catch{}
      await wait(300);
    }
    const session=await request('/session',{capabilities:{alwaysMatch:{browserName:'safari'}}});
    id=session.sessionId;
    const api='/session/'+id;
    const js=script=>request(api+'/execute/sync',{script,args:[]});
    console.log('Safari',session.capabilities.browserVersion);
    await request(api+'/window/rect',{x:0,y:0,width:1440,height:920});
    const gpu=await js("return !!document.createElement('canvas').getContext('webgl2')");
    assert(gpu,'Safari on this host has no WebGL 2. Use a Metal-capable Mac.');
    await request(api+'/url',{url:'http://127.0.0.1:51769/'});
    for(let i=0;i<360;i++){
      const label=await js("return document.getElementById('status')?.textContent||''");
      if(/PASS|FAIL/.test(label)){
        console.log(label);
        assert.match(label,/^PASS\s+\/\s+13 scenarios\s+\/\s+0 flat images/);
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
