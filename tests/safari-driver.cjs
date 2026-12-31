'use strict';
const {spawn}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const assert=require('node:assert/strict');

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
    await request(api+'/url',{url:'http://127.0.0.1:51769/'});
    const deadline=Date.now()+8*60*1000;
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
