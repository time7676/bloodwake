'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({console,AbortController,performance,Math,Error});vm.runInContext(fs.readFileSync(__dirname+'/../src/three.min.js','utf8'),ctx);vm.runInContext(fs.readFileSync(__dirname+'/../src/forces.js','utf8'),ctx)
const T=ctx.THREE, group=new T.Group(),alias=['raptor','bastion','kestrel','halberd','petrel','fighter','battery','tank','marauder','walker','tsubame','horai','kite','osprey','devourer','ibis-orbit','kite-orbit','osprey-orbit']
const preview=ctx.makeSortiePreview(T,group);
function check(group,verbose=false){
 let count=0;
 group.traverse(m=>{
 if(!m.isInstancedMesh)return;
 if(verbose)console.log(m.geometry.type,m.count+'/'+m.instanceMatrix.count);
 assert.ok(m.count<m.instanceMatrix.count,'Saturated '+m.geometry.type+' '+m.count)
 if(m.count){
 for(let i=0;i<m.count*16;i++)if(!Number.isFinite(m.instanceMatrix.array[i]))throw Error('Invalid vertex '+m.geometry.type+' '+i)
 for(let i=0;i<m.count*3;i++)if(!Number.isFinite(m.instanceColor.array[i]))throw Error('Invalid tint '+m.geometry.type+' '+i)
 count+=m.count
 }
 });
 return count;
}
let tick=1,checks=0;
for(const v of [false,true])for(const id of alias){
 let n=[];
 for(let j=0;j<21;j++){
  preview.show(id,tick+=1/30,j===3||j===15,v);
  n.push(check(group));checks++;
 }
 if(Math.min(...n)===Math.max(...n))console.log('no count change',id,v,n[0]);
}
preview.dispose();assert.equal(group.children.length,0);
console.log('roster states passed:',checks);
const scene=new T.Scene(),s={sector:1,beam:0,x:300,y:100,mech:0,phase:1,ship:0,frame:0,elapsed:0},es=[]
const rig=ctx.makeForces(T,scene,s,es,318);
function spawn(k,size,i){return {id:i+7,kind:k,vx:438,vy:68,age:0,phase:i/7,timer:3,flash:0,hp:58,armor:62,size,x:i*120,y:i*60,lane:1}}
const variants=[[1,74],[2,142],[3,159],[1,104],[2,172],[3,208]];
for(const [kind,size] of variants){
 rig.reset();es.length=0;for(let i=0;i<48;i++)es.push(spawn(kind,size,i));
 s.mech=3;s.frame=3;
 for(let i=0;i<3;i++)rig.draw(tick+=1/24,null);
 console.log(kind,size,check(scene,!!process.env.VERBOSE))
}
rig.reset();es.length=0;variants.forEach(([k,z],i)=>es.push(spawn(k,z,i)));
for(const sector of [1,2]){
 s.sector=sector;s.elapsed=0;
 for(s.frame=0;s.frame<5;s.frame++){
 const ports=new Set()
 for(let j=0;j<=120;j++){
  s.mech=12-j*.1;s.x+=.1;s.elapsed+=.1;
  if(j%6===2)for(let u=0;u<3;u++)rig.volley(u,new T.Vector3(320+80*u,300,110-u*10));
  for(let e of es){
   e.age+=.1;e.timer-=.1;e.x+=2;e.y+=1
   if(e.timer<0)e.timer=e.size===208?4.5:e.size===172?4.6:3.9;
   e.flash=j%22===4?.19:0
  }
  rig.draw(tick+=.1,null,j%67!==0);
  if(j===120){assert.equal(rig.mech,null);continue}
  assert.equal(rig.foes.length,6);
  for(const [e,c,m,id,core] of rig.foes){
   assert.ok([c,m,core].every(p=>Number.isFinite(p.x+p.y+p.z)));
   if(sector===1&&e.size===172)assert.ok(c.y<80&&c.y>0);
  }
  assert.ok(Number.isFinite(rig.mech.x));
  if(s.frame>2){
    const d=rig.sortiePorts;
    assert.ok(d[0].distanceTo(d[1])>0&&d[0].distanceTo(d[2])>0&&d[2].distanceTo(d[1])>0);
  }
  ports.add(rig.mech.x);
  check(scene)
 }
 assert.equal(ports.size,120);
 }
}
es.length=0;for(let n=0;n<75;n++){rig.draw(tick+=.1,null);check(scene)}
console.log('10 complete sorties and fracture states passed')
s.sector=1;s.mech=11;s.ship=0;s.x=0;s.y=0
const v3=(x,y,z)=>new T.Vector3(x,y,z)
let maxError=0
for(s.frame=0;s.frame<5;s.frame++){
 rig.reset();rig.draw(tick+=.08,null);
 const salvo=[];
 const count=s.frame<3?1:3
 for(let i=0;i<count;i++){const end=v3(335+i*211,285,931-i*333);rig.volley(i,end);salvo.push(end)}
 rig.draw(tick+=.016,null)
 const from=rig.sortiePorts.slice(0,count),snap=from.map(v=>v.clone());
 for(let i=0;i<count;i++){
   const dir=salvo[i].clone().sub(from[i]).normalize();
   let nearest=1000,ang=1;
   scene.traverse(m=>{
    if(!m.isInstancedMesh||m.geometry.type!=='OctahedronGeometry')return
    const xf=new T.Matrix4();
    for(let j=0;j<m.count;j++){
     m.getMatrixAt(j,xf);
     const pos=new T.Vector3().setFromMatrixPosition(xf);
     const dx=pos.clone().sub(from[i]);
     const ray=dx.clone().normalize();
     const d=dx.length();
     if(d<nearest && d>1 && ray.dot(dir)>.985){nearest=d;ang=1-ray.dot(dir)}
    }
   })
   assert.ok(ang<.0002, 'Muzzle flash off target on frame '+s.frame+' #'+i+' '+ang);
   maxError=Math.max(maxError,ang)
 }
 s.x+=140;s.y-=125;rig.draw(tick+=.17,null)
 for(let i=0;i<count;i++){
   assert.ok(snap[i].distanceTo(from[i])<1e-9,'muzzle moved with ship after shot')
   assert.ok(from[i].distanceTo(rig.sortiePorts[i])>1,'muzzle failed to update')
 }
}
console.log('9 fired mounts aligned / retained independent origins; largest angular error',Math.acos(1-maxError)*180/Math.PI,'degrees');
