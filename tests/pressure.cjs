'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_ROOT||'playwright');
const file=pathToFileURL(resolve(process.env.GAME_FILE||__dirname+'/../Bloodwake.html')).href;
async function test(engine){
  const browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.WEBKIT_PATH}):chromium.launch({channel:engine==='chrome'?'chrome':undefined}));
  try{
    const page=await browser.newPage({viewport:{width:1600,height:900},offline:engine!=='webkit'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|context lost|shader error/i.test(m.text()))errors.push(m.text().slice(0,200))});
    await page.route(/^https?:/,r=>r.abort());
    await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f);
    });
    await page.goto(file);
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:30000});
    const result=await page.evaluate(save=>{
      const T=THREE,w=1600,h=900,canvas=document.createElement('canvas');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
      if(!gl)throw Error('WebGL 2 unavailable');
      const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      renderer.setSize(w,h,false);
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-800,800,450,-450,10,7900);
      camera.position.z=3050;camera.updateMatrixWorld();
      const project=v=>{const q=v.clone().project(camera);return [800*(1+q.x),450*(1-q.y)]};
      // Reuse the delivered scheduler with only its projection, motion flag and zoom supplied by the test.
      const source=makeTheater.toString();
      const start=source.indexOf('const pressure={count:'),end=source.indexOf('function chargeGuide()',start);
      if(start<0||end<0)throw Error('Pressure scheduler source changed');
      const options={motion:true};
      const {wave,pressureFrame}=Function('prefs','project','scale','clamp','let ripples=[];'+source.slice(start,end)+';return {wave,pressureFrame}')(options,project,1,clamp);
      const optics=makeOptics(T,renderer);
      const mat=new T.ShaderMaterial({
        uniforms:{dark:{value:false}},
        vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'uniform bool dark;void main(){float c=mod(floor(gl_FragCoord.x/17.)+floor(gl_FragCoord.y/17.),2.);gl_FragColor=vec4(vec3(dark?0.:.023+.31*c),1.);}'
      });
      scene.add(new T.Mesh(new T.PlaneGeometry(w,h),mat));
      const shots={},startPoint=new T.Vector3(-133.5,98.5,0);
      const frame=(dt,name)=>{
        const pressure=pressureFrame(dt);
        optics(scene,camera,null,dt,1,null,2,null,pressure);
        const rgba=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed');
        if(save&&name)shots[name]=canvas.toDataURL('image/png').split(',')[1];
        return {rgba,count:pressure.count,front:Array.from(pressure.values.slice(0,4))};
      };
      function changed(a,b){
        let n=0;
        for(let i=0;i<a.rgba.length;i+=4)if(a.rgba[i]!==b.rgba[i]||a.rgba[i+1]!==b.rgba[i+1]||a.rgba[i+2]!==b.rgba[i+2]||a.rgba[i+3]!==b.rgba[i+3])n++;
        return n;
      }
      function measure(before,after){
        const [x0,y0,r,strength]=after.front,ratio=strength<0?.59:1,band=Math.min(32,Math.max(9,8+r*.086));
        let pixels=0,leaks=0,sum=0,advance=0,reverse=0,uncolored=0,peak=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x),change=Math.abs(before.rgba[i]-after.rgba[i]);
          if(!change)continue;
          const dx=x+.5-x0,dy=y+.5-y0,dist=Math.hypot(dx,dy/ratio);
          pixels++;sum+=dist;
          if(Math.abs(dist-r)>1.65*band+1)leaks++;
          const col=after.rgba[i];peak=Math.max(peak,col);
          if(col===after.rgba[i+1]&&col===after.rgba[i+2]&&after.rgba[i+3]===255)uncolored++;
          // The crest must move real image detail outward. Sample opposite sides of each changed checker edge.
          if(Math.abs(dist-r)<band*.28&&change>32){
            const sx=Math.round(dx/dist*Math.abs(strength)),sy=Math.round(dy/dist*Math.abs(strength));
            const shift=4*(sx+sy*w);
            const inward=Math.abs(before.rgba[i-shift]-col),outward=Math.abs(before.rgba[i+shift]-col);
            if(inward+24<outward)advance++;
            if(outward+24<inward)reverse++;
          }
        }
        return {r:+r.toFixed(2),measured:+(sum/pixels).toFixed(2),band:+band.toFixed(2),amplitude:+strength.toFixed(2),pixels,leaks,tinted:pixels-uncolored,peak,advance,reverse};
      }
      const before=frame(0,'before');
      wave(startPoint,267,1);
      const early=frame(.14,'early'),middle=frame(.18,'middle'),late=frame(.31,'late'),settled=frame(.41,'after');
      wave(startPoint,267,1,true);
      const ground=frame(.32,'ground');
      options.motion=false;
      const reduced=frame(.05);
      wave(startPoint,267,1);
      const blocked=frame(.32);
      options.motion=true;
      mat.uniforms.dark.value=true;
      const black=frame(.01);
      wave(startPoint,267,1);
      const pressureBlack=frame(.18,'black');
      const cells=[early,middle,late,ground].map(f=>measure(before,f));
      const off=changed(before,settled),motionOff=changed(before,reduced)+changed(before,blocked),light=changed(black,pressureBlack);
      const counts=[before,early,middle,late,settled,ground,reduced,blocked,black,pressureBlack].map(f=>f.count);
      const origin=early.front.slice(0,2);
      renderer.dispose();
      return {origin,counts,cells,off,motionOff,light,shots};
    },process.env.SAVE==='1');
    const {shots,...metrics}=result;
    for(const [name,src]of Object.entries(shots))writeFileSync(resolve('pressure-'+engine+'-'+name+'.png'),Buffer.from(src,'base64'));
    console.log(engine,JSON.stringify(metrics));
    assert.deepEqual(errors,[]);
    assert.deepEqual(metrics.counts,[0,1,1,1,0,1,0,0,0,1]);
    assert.deepEqual(metrics.origin,[666.5,548.5]);
    for(const m of metrics.cells){
      assert(m.pixels>150,'No visible checkerboard movement');
      assert.equal(m.leaks,0,'Pressure leaks outside annulus');
      assert.equal(m.tinted,0,'Color introduced on a neutral checkerboard');
      assert(Math.abs(m.measured-m.r)<m.band,'Displacement in wrong location');
      assert(m.advance>20&&m.reverse<m.advance*.1,'Front did not push image detail outward');
    }
    assert(metrics.cells[0].measured<metrics.cells[1].measured&&metrics.cells[1].measured<metrics.cells[2].measured);
    assert(metrics.cells[3].amplitude<0);
    assert.equal(metrics.off,0,'Residual pixels after ripple expired');
    assert.equal(metrics.motionOff,0,'Reduced motion still displaced pixels');
    assert.equal(metrics.light,0,'Pressure introduced light on black');
  }finally{await browser.close()}
}
(async()=>{for(const e of process.argv.length>2?process.argv.slice(2):['chromium','webkit'])await test(e)})().catch(e=>{console.error(e);process.exitCode=1});
