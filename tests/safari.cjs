'use strict';
const {instrument,scenario}=require('./visibility.cjs');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');
const game=readFileSync(resolve(process.env.GAME_FILE||__dirname+'/../Bloodwake.html'),'utf8');
const build=createHash('sha256').update(game).digest('hex').slice(0,12);
const stages=process.argv.includes('--tokyo')?[0]:[0,1,2,3];
const port=Number(process.env.PORT||0);
let host;
function isolated(){
  const memory=new Map();
  Object.defineProperty(window,'localStorage',{value:{
    getItem:key=>memory.get(key)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)
  }});
}
async function replay(stage,run){
  const report=message=>window.parent.postMessage(message,location.origin);
  try{
    for(let i=0;i<800&&(!window.nextFrame||!ready);i++)await new Promise(resolve=>setTimeout(resolve,50));
    if(!window.nextFrame||!ready)throw Error('Game did not initialize');
    report({stage,...await run(stage),resolution:[canvas.width,canvas.height],ua:navigator.userAgent});
  }catch(e){report({stage,errors:[String(e)],results:[]})}
}
function suite(stages){
  const status=document.getElementById('status'),flight=document.getElementById('flight');
  const done=[],failures=[];
  function launch(){
    const stage=stages[0];
    status.textContent=['Tokyo combat','City impacts','Orbital impacts','Rift impacts'][stage]+'  /  Testing 3D visibility';
    flight.src='/stage/'+stage;
  }
  window.addEventListener('message',async e=>{
    if(e.origin!==location.origin||e.source!==flight.contentWindow||e.data?.stage!==stages[0])return;
    const o=e.data;
    stages.shift();done.push(...o.results);failures.push(...o.errors);
    await fetch('/results',{method:'POST',body:JSON.stringify(o)});
    if(stages.length)launch();
    else{
      const flat=done.reduce((n,x)=>n+x.flat,0),total=done.reduce((n,x)=>n+x.samples,0);
      status.textContent=(failures.length?'FAIL':'PASS')+'  /  '+done.length+' scenarios  /  '+flat+' flat images in '+total+' samples';
      status.style.color=failures.length?'#ff8555':'#83ffc7';
      flight.remove();
    }
  });
  launch();
}
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
  if(req.url==='/results'&&req.method==='POST'){
    let bytes='';
    req.on('data',chunk=>{if(bytes.length<32768)bytes+=chunk});
    req.on('end',()=>{
      try{console.log(JSON.stringify({build,report:JSON.parse(bytes)}))}catch{res.statusCode=400}
      res.end();
    });
    return;
  }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if(req.url==='/')return res.end(`<!doctype html><meta charset="utf-8"><title>Bloodwake • Local Safari check</title>
    <style>body{margin:0;background:#090b15;color:#ffd091}iframe{position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none}div{position:fixed;bottom:24%;left:50%;transform:translateX(-50%);background:#071223f7;font:15px monospace;padding:12px}</style>
    <iframe id="flight" title="Isolated test pilot"></iframe><div id="status">Preparing test</div><script>(${suite})(${JSON.stringify(stages)})</script>`);
  const match=req.url.match(/^\/stage\/([0-3])$/);
  if(!match){res.statusCode=404;return res.end()}
  const start='<script>('+isolated+')();('+instrument+')();</script>';
  const finish='<script>('+replay+')('+match[1]+','+scenario+')</script>';
  res.end(game.replace('<head>',()=>'<head>'+start).replace('</body>',()=>finish+'</body>'));
});
server.listen(port,'127.0.0.1',()=>{
  host='127.0.0.1:'+server.address().port;
  console.log('Open http://'+host+'/ in a new private Safari window. Build '+build+'. Press Ctrl+C to stop.');
});
