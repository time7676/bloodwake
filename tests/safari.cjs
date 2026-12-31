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
function isolated(stage,ci,pace){
  const boot=window.flightBoot={errors:[],graphics:[],images:0};
  let renderer;
  const stop=message=>{
    if(boot.errors.length<4)boot.errors.push(String(message).slice(0,650));
  };
  window.addEventListener('error',e=>{
    if(e.message)stop(e.message+' at '+e.lineno+':'+e.colno);
    else if(e.target instanceof HTMLImageElement)stop('Image load failed: '+e.target.id);
  },true);
  window.addEventListener('unhandledrejection',e=>stop(String(e.reason)+' '+(e.reason?.stack||'')));
  const log=console.error;
  console.error=(...args)=>{stop(args.join(' '));log.apply(console,args)};
  const decode=HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode=function(){
    return decode.call(this).then(()=>{boot.images++},e=>{stop('Image decode failed: '+this.id+' '+e);throw e});
  };
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    const gl=get.call(this,type,...args);
    if(type==='webgl2'&&boot.graphics.length<3){
      if(!gl)stop('WebGL 2 context unavailable for '+JSON.stringify(args[0])+'; verify Metal support on the virtualized host');
      else{
        renderer??=gl;
        if(ci&&pace&&gl===renderer&&!boot.submission){
          // Keep the same draws, shaders and scene thresholds. Bound pending work on a virtual GPU.
          const counts=boot.submission={draws:0,links:0,buffers:0,flushes:0};
          let pending=0;
          for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','linkProgram','bufferData','texImage2D']){
            const call=gl[key];
            gl[key]=function(...args){
              const result=call.apply(this,args);
              const link=key==='linkProgram';
              counts[link?'links':key.startsWith('draw')?'draws':'buffers']++;
              if(++pending>=48||link){
                pending=0;
                gl.flush();
                if(link||++counts.flushes%4===0)gl.finish();
              }
              return result;
            };
          }
        }
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        boot.graphics.push({renderer:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),
          maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),samples:gl.getParameter(gl.MAX_SAMPLES),
          antialias:gl.getContextAttributes()?.antialias});
        this.addEventListener('webglcontextlost',()=>stop('WebGL context lost'));
      }
    }
    return gl;
  };
  window.flightProgress=state=>window.parent.postMessage({stage,progress:state},location.origin);
  if(ci){
    // Hosted Safari queues GPU work in another process. Keep only one frame in flight.
    const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    boot.frames=0;
    window.flightWait=async()=>{
      const gl=renderer,qa=window.visibilityTest;
      if(!gl||gl.isContextLost())throw Error('No live WebGL context at frame '+boot.frames);
      const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(!sync)throw Error('GPU fence creation failed');
      const deadline=performance.now()+30000;
      try{
        gl.flush();
        let state;
        do{
          await nextPaint();
          state=gl.clientWaitSync(sync,0,0);
          if(gl.isContextLost()||state===gl.WAIT_FAILED||performance.now()>deadline)
            throw Error('GPU completion failed at frame '+boot.frames+', state '+state);
        }while(state===gl.TIMEOUT_EXPIRED);
      }finally{gl.deleteSync(sync)}
      if(boot.frames++%60===0)window.flightProgress({label:qa.label,frames:boot.frames,samples:qa.samples,ms:Math.round(performance.now())});
    };
  }
  window.flightProgress('Starting script');
  const memory=new Map();
  Object.defineProperty(window,'localStorage',{value:{
    getItem:key=>memory.get(key)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)
  }});
}
async function replay(stage,run){
  const report=message=>window.parent.postMessage(message,location.origin);
  const boot=window.flightBoot;
  const status=()=>{
    const info={...boot,frame:!!window.nextFrame,decoded:boot?.images+'/'+document.images.length,
      doc:document.readyState,hidden:document.hidden,ms:Math.round(performance.now())};
    try{Object.assign(info,{ready,page,mode,theater:!!fx,atlas:!!orb})}catch(e){info.state=String(e)}
    return info;
  };
  try{
    const end=performance.now()+60000;
    let next=0;
    while(!window.nextFrame||!ready){
      if(!boot||boot.errors.length||!window.visibilityTest)throw Error('Startup failed');
      if(performance.now()>=end)throw Error('Game initialization timed out');
      if(performance.now()>next){window.flightProgress(status());next=performance.now()+5000}
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    if(boot.errors.length)throw Error('Startup failed');
    window.flightProgress({...status(),step:'Rendering'});
    if(window.flightWait)await window.flightWait();
    const result=await run(stage);
    const expected=stage?[11,11,45,46]:[130];
    if(result.results.length!==expected.length||result.results.some((r,i)=>r.samples!==expected[i]||r.flat!==0||!(r.min>=2))
      ||!result.writes||!boot.graphics.length||!canvas.width||!canvas.height)result.errors.push('Incomplete scene evidence');
    result.errors.push(...boot.errors);
    report({stage,...result,resolution:[canvas.width,canvas.height],ua:navigator.userAgent,diagnostics:status()});
  }catch(e){report({stage,errors:[String(e),...(boot?.errors||[]),...(window.visibilityTest?.errors||[])],stack:e.stack?.slice(0,700),diagnostics:status(),results:[]})}
}
function suite(stages,ci){
  const status=document.getElementById('status'),flight=document.getElementById('flight');
  const done=[],failures=[];
  if(ci){
    // Limit framebuffer traffic on hosted VMs while retaining the actual game renderer.
    flight.style.width='640px';flight.style.height='360px';
  }
  function launch(){
    const stage=stages[0];
    status.textContent=['Tokyo combat','City impacts','Orbital impacts','Rift impacts'][stage]+'  /  Testing 3D visibility';
    flight.src='/stage/'+stage;
  }
  window.addEventListener('message',async e=>{
    if(e.origin!==location.origin||e.source!==flight.contentWindow||e.data?.stage!==stages[0])return;
    const o=e.data;
    if(o.progress){
      window.diagnostics=o.progress;
      if(ci)fetch('/progress',{method:'POST',body:JSON.stringify(o)}).catch(()=>{});
      return;
    }
    stages.shift();done.push(...o.results);failures.push(...o.errors);
    try{
      const response=await fetch('/results',{method:'POST',body:JSON.stringify(o)});
      if(!response.ok)throw Error('HTTP '+response.status);
    }catch(e){failures.push(String(e))}
    if(stages.length&&!failures.length)launch();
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
  if(['/results','/progress'].includes(req.url)&&req.method==='POST'){
    let bytes='';
    req.on('data',chunk=>{if(bytes.length<32768)bytes+=chunk});
    req.on('end',()=>{
      try{console.log(JSON.stringify({build,[req.url==='/results'?'report':'progress']:JSON.parse(bytes)}))}catch{res.statusCode=400}
      res.end();
    });
    return;
  }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if(req.url==='/probe')return res.end('<!doctype html><title>Bloodwake graphics check</title>');
  if(req.url==='/')return res.end(`<!doctype html><meta charset="utf-8"><title>Bloodwake • Local Safari check</title>
    <style>body{margin:0;background:#090b15;color:#ffd091}iframe{position:fixed;inset:0;width:100%;height:100%;border:0;pointer-events:none}div{position:fixed;bottom:24%;left:50%;transform:translateX(-50%);background:#071223f7;font:15px monospace;padding:12px}</style>
    <iframe id="flight" title="Isolated test pilot"></iframe><div id="status">Preparing test</div><script>(${suite})(${JSON.stringify(stages)},${process.env.SAFARI_CI==='1'})</script>`);
  const match=req.url.match(/^\/stage\/([0-3])$/);
  if(!match){res.statusCode=404;return res.end()}
  const start='<script>('+isolated+')('+match[1]+','+(process.env.SAFARI_CI==='1')+','+(process.env.PACE_SAFARI_GPU==='true')+');('+instrument+')();</script>';
  const finish='<script>('+replay+')('+match[1]+','+scenario+')</script>';
  res.end(game.replace('<head>',()=>'<head>'+start).replace('</body>',()=>finish+'</body>'));
});
server.listen(port,'127.0.0.1',()=>{
  host='127.0.0.1:'+server.address().port;
  console.log('Open http://'+host+'/ in a new private Safari window. Build '+build+'. Press Ctrl+C to stop.');
});
