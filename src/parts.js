function makeParts(T,c,project,prefs){
  const {min,max,hypot,PI}=Math, clamp=(x,a,b)=>min(b,max(a,x));
  const labels=['','CORE','HEAD','LEFT ARM','RIGHT ARM','ENGINES','GUN ARRAY'];
  const mounts=new WeakMap(),reactors=new WeakMap(),choices=new WeakMap(),rigs=new WeakMap();
  const at=(o,x=0,y=0,z=0)=>o.localToWorld(new T.Vector3(x,y,z));
  function bridge(rig){
    if(!reactors.has(rig))reactors.set(rig,rig.root.getObjectByName('Crown reactor'));
    const eye=reactors.get(rig);
    return eye?at(eye,0,17,0):rig.pivot('rail',0);
  }
  function limbs(rig){
    if(!mounts.has(rig)){
      const arms=[1,-1].map(s=>{
        const shoulder=rig.core.parent.children.find(o=>o.isGroup&&o.position.x===s*109);
        const elbow=shoulder.children.find(o=>o.isGroup&&o.position.y===-84);
        const wrist=elbow.children.find(o=>o.isGroup&&o.position.y===-61);
        return {shoulder,elbow,wrist,s};
      });
      mounts.set(rig,arms);
    }
    return mounts.get(rig);
  }
  function zones(m,rig,scale){
    const primary={id:1,name:labels[1],spot:m.spot,x:m.u,y:m.w,r:m.r};
    if(!rig)return [primary];
    rigs.set(rig.root,rig);
    const visible=[primary],size=scale*rig.root.scale.x;
    primary.r=clamp(size*31,13,22);
    const r=clamp(size*29,12,21);
    if(!choices.has(rig))choices.set(rig,[]);
    const previous=choices.get(rig);
    // Foreshortening can hide one fist behind the other. Move to a real joint,
    // with hysteresis, so the drawn target and the projectile endpoint agree.
    function add(id,candidates){
      let best,where=0,score=-Infinity;
      for(let j=0;j<candidates.length;j++){
        const spot=candidates[j](),[x,y]=project(spot);
        let gap=Infinity;
        for(const z of visible)gap=min(gap,hypot(x-z.x,y-z.y)-z.r-r);
        const fit=min(gap,14)-j*.6;
        if(fit>score){best={id,name:labels[id],spot,x,y,r};score=fit;where=j}
        if(gap>12||j===0&&(!previous[id]&&gap>5||gap>9))break;
        if(j===previous[id]&&gap>3){best={id,name:labels[id],spot,x,y,r};where=j;break}
      }
      previous[id]=where;
      visible.push(best);
    }
    if(rig.mouth){
      const head=rig.mouth.parent;
      add(2,[()=>at(head,0,26,45),()=>at(head,0,47,7),()=>at(head,0,13,83)]);
      for(const {shoulder,elbow,wrist,s} of limbs(rig)){
        add(s>0?3:4,[()=>at(elbow,s*23,-33,60),()=>at(wrist,0,-13,24),
          ()=>at(shoulder,s*29,8,31),()=>at(elbow,s*17,-5,5),()=>at(wrist,0,-37,49)]);
      }
    }else{
      add(5,[1,0,2].map(j=>()=>at(rig.engines[j])));
      add(6,[4,9,3,8,0].map(j=>()=>rig.pivot('gun',j)));
    }
    for(const a of visible)for(const b of visible){
      if(a.id<=b.id)continue;
      const trim=(a.r+b.r+4-hypot(a.x-b.x,a.y-b.y))*.5;
      if(trim>0){a.r=max(9,a.r-trim);b.r=max(9,b.r-trim)}
    }
    return visible;
  }
  function pick(m,p){
    let best=null,distance=Infinity;
    if(p&&m?.zones)for(const z of m.zones){
      const d=hypot(p.x-z.x,p.y-z.y);
      if(d<=z.r&&d<distance){distance=d;best=z}
    }
    return best;
  }
  const white='#f6fdff',red='#ff493d',orange='#ffb061',muted='#b5c5cc',dark='#09101c';
  const tau=PI*2,{cos,sin}=Math;
  const ease=t=>t*t*(3-2*t);
  let ui=1,marked;
  const sizeOf=(e,scale)=>clamp(e.size*scale*.34,14,89);
  function line(color,width=1,alpha=1){
    const a=c.globalAlpha;
    c.globalAlpha*=alpha;
    c.strokeStyle='#070914a9';c.lineWidth=width+1.6;c.stroke();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
    c.globalAlpha=a;
  }
  function arc(r,from,to){
    c.moveTo(r*cos(from),r*sin(from));c.arc(0,0,r,from,to);
  }
  function ray(a,r,s){
    c.moveTo(r*cos(a),r*sin(a));c.lineTo(s*cos(a),s*sin(a));
  }
  function diamond(x,y,r,color,active=false){
    c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.closePath();
    line(color,active?1.7:1.15);
    if(active){c.fillStyle=color;c.fillRect(x-1.35,y-1.35,2.7,2.7)}
  }
  function rails(x,y,w,h,color,alpha=1){
    const d=clamp(h*.43,6,13);
    c.beginPath();
    for(const side of [-1,1]){
      const a=x+side*w;
      c.moveTo(a-side*d,y-h);c.lineTo(a-side*2.5,y-h);c.lineTo(a,y-h+2.5);c.lineTo(a,y-h+d);
      c.moveTo(a,y+h-d);c.lineTo(a,y+h-2.5);c.lineTo(a-side*2.5,y+h);c.lineTo(a-side*d,y+h);
      c.moveTo(a-side*2,y);c.lineTo(a+side*3,y);
    }
    line(color,1.6,alpha);
  }
  function ring(x,y,r,color,age,spread=0,locked=false){
    const phase=prefs.motion?age*.3:0;
    c.save();c.translate(x,y);
    c.beginPath();
    for(let i=0;i<4;i++){
      const a=i*PI*.5;
      arc(r,a+.18,a+PI*.5-.18);
      ray(a,r-4,r+5);
    }
    line(color,locked?1.7:1.35);
    c.beginPath();
    for(let i=0;i<4;i++){
      const a=phase+i*PI*.5;
      arc(r+5,a+.31,a+1.26);
      if(!locked)for(let k=-1;k<=1;k++)ray(a+PI/4+k*.13,r+6,r+(k?8:10));
    }
    line(locked?white:color,1.1,locked?.88:.82);
    if(!locked){
      c.beginPath();
      for(const a of [0,PI])arc(r*.48,a+.43,a+PI-.43);
      line(color,1,.9);
      c.beginPath();arc(1.15,0,tau);c.fillStyle=color;c.fill();
    }
    rails(0,0,r+16+spread,r*.82+spread*.28,color);
    c.restore();
  }
  const motion={x:0,y:0,t:-1,travel:0,acquire:0};
  function pointer(p,{age,contact,lock,far,hot,targeting}){
    const dt=age-motion.t;
    const animate=prefs.motion&&dt>0&&dt<.25;
    const speed=animate?clamp(hypot(p.x-motion.x,p.y-motion.y)/dt/920,0,1):0;
    const goal=contact&&!far?1:0;
    motion.travel=animate?motion.travel+(speed-motion.travel)*(1-Math.exp(-dt*13)):0;
    motion.acquire=animate?motion.acquire+(goal-motion.acquire)*(1-Math.exp(-dt*22)):goal;
    motion.x=p.x;motion.y=p.y;motion.t=age;
    if(hot)return;
    const shrink=ease(motion.acquire),color=far?muted:contact?red:white;
    const drift=prefs.motion?1.2*sin(age*2.7):0;
    c.save();c.setTransform(c.canvas.width/1600,0,0,c.canvas.height/900,0,0);
    if(!targeting&&marked&&hypot(p.x-marked.x,p.y-marked.y)<82){
      c.translate(p.x,p.y);c.beginPath();
      for(let k=0;k<4;k++)ray(k*PI/2,4,9);
      line(white,1.35);c.fillStyle=color;c.fillRect(-1.45,-1.45,2.9,2.9);
    }else{
      ring(p.x,p.y,(21-3*shrink)*ui,color,age,drift+motion.travel*18+3*(1-shrink),lock);
    }
    c.restore();
  }
  function autoLock(x,y,r,age,focused){
    const radius=clamp(r*.7,15,29);
    c.save();c.translate(x,y);
    c.beginPath();
    for(let i=0;i<4;i++){
      const a=i*PI*.5+(prefs.motion?.16*age:0);
      arc(radius,a-.21,a+.21);
      ray(a,radius-3,radius+4);
    }
    line(focused?red:white,1.2,.92);
    c.restore();
  }
  const tags=[];
  function watch(units,scale,pinned,under,autoID,show,raidID){
    ui=clamp(1220/(c.canvas.clientWidth||c.canvas.width),1,1.47);
    tags.length=0;marked=null;
    if(!show)return;
    const dots=[];
    for(const m of units.values()){
      const incoming=m.id===raidID;
      if(m.e.kind>3||m.id===pinned||m.id===under||(!incoming&&!m.exposed&&m.id===autoID))continue;
      const {x,y}=m;
      if(x<0||x>1600||y<0||y>900||!incoming&&dots.some(p=>hypot(p.x-x,p.y-y)<34))continue;
      dots.push(m);
      const r=clamp(m.e.size*scale*.45,11,22);
      c.save();c.globalAlpha=incoming?1:.79;
      diamond(x,y,incoming?r+5:r,incoming?"#ffc048":m.exposed?"#ffe19d":white,incoming||m.exposed);
      if(m.exposed&&x>100&&x<1500&&y>102&&y<735)caption(x,y-r-5,'OPEN','×2.5','#ffb147',m.e.hp/max(m.e.armor,1));
      c.restore();
    }
  }

  // The camera is orthographic. Project a local basis once per bone, then rasterize
  // the shaded triangles into a small mask so individual plates have no inner seams.
  const contours=new WeakMap(),directions=new WeakMap();
  let mask,edge;
  function outline(root,color,strength){
    if(!contours.has(root)){
      const meshes=[];
      root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.normal)meshes.push(o)});
      contours.set(root,meshes);
    }
    if(!mask){
      const layer=()=>{const d=document.createElement('canvas');d.width=d.height=512;return d.getContext('2d')};
      mask=layer();edge=layer();
    }
    const path=new Path2D();
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const o of contours.get(root)){
      if(!o.visible)continue;
      const [ox,oy]=project(at(o)),[xx,xy]=project(at(o,1)),[yx,yy]=project(at(o,0,1)),[zx,zy]=project(at(o,0,0,1));
      const dx=xx-ox,ex=yx-ox,fx=zx-ox,dy=xy-oy,ey=yy-oy,fy=zy-oy;
      const v=o.geometry.attributes.position.array;
      for(let k=0;k<v.length;k+=9){
        const ax=ox+v[k]*dx+v[k+1]*ex+v[k+2]*fx,ay=oy+v[k]*dy+v[k+1]*ey+v[k+2]*fy;
        const bx=ox+v[k+3]*dx+v[k+4]*ex+v[k+5]*fx,by=oy+v[k+3]*dy+v[k+4]*ey+v[k+5]*fy;
        const cx=ox+v[k+6]*dx+v[k+7]*ex+v[k+8]*fx,cy=oy+v[k+6]*dy+v[k+7]*ey+v[k+8]*fy;
        if((bx-ax)*(cy-ay)>(by-ay)*(cx-ax))continue;
        left=min(left,ax,bx,cx);top=min(top,ay,by,cy);
        right=max(right,ax,bx,cx);bottom=max(bottom,ay,by,cy);
        path.moveTo(ax,ay);path.lineTo(bx,by);path.lineTo(cx,cy);path.closePath();
      }
    }
    if(right<0||bottom<0||left>1600||top>900)return;
    left=Math.floor(left)-4;top=Math.floor(top)-4;
    const w=Math.ceil(right-left)+4,h=Math.ceil(bottom-top)+4;
    const s=min(512/max(w,h),1.25),mw=w*s,mh=h*s;
    mask.clearRect(0,0,512,512);mask.save();mask.scale(s,s);mask.translate(-left,-top);
    mask.fillStyle=color;mask.fill(path);mask.restore();
    edge.clearRect(0,0,512,512);edge.save();
    const d=max(1,s*1.6);
    for(const [u,v] of [[0,d],[0,-d],[d,0],[-d,0]])edge.drawImage(mask.canvas,0,0,mw,mh,u,v,mw,mh);
    edge.globalCompositeOperation='destination-out';edge.globalAlpha=.9;
    edge.drawImage(mask.canvas,0,0,mw,mh,0,0,mw,mh);edge.restore();
    c.save();c.globalAlpha*=strength;c.drawImage(edge.canvas,0,0,mw,mh,left,top,w,h);c.restore();
  }
  function spot(z,hot,pin,dead,vent,age,snap,hit,far){
    const active=hot||pin;
    const color=dead||far?muted:active?red:z.id===1&&!vent?orange:white;
    const r=clamp(z.r*.61,6,12);
    c.save();c.translate(z.x,z.y);
    if(dead){
      c.beginPath();c.moveTo(-4,-4);c.lineTo(4,4);c.moveTo(4,-4);c.lineTo(-4,4);line(muted,1.5);
    }else if(active){
      const lift=prefs.motion?17*snap:0;
      ring(0,0,max(13,r+5),color,age,lift,pin);
      if(pin){
        c.beginPath();
        for(let j=0;j<4;j++)ray(PI/4+j*PI/2,r+4,r+7+6*hit);
        line(hit>.15?'#fff0ab':white,hit>.15?2.45:1.5);
      }
    }else if(z.id===1){
      diamond(0,0,r,color,true);
    }else{
      c.beginPath();
      for(let j=0;j<4;j++)arc(r,j*PI*.5+.34,(j+1)*PI*.5-.34);
      line(color,1.35);c.fillStyle=color;c.fillRect(-1.15,-1.15,2.3,2.3);
    }
    c.restore();
  }
  function caption(x,y,title,sub,color,amount,maxY=758){
    const k=ui,h=20*k;
    c.save();c.font='600 '+12.6*k+'px Mono';
    const first=c.measureText(title).width;
    const w=Math.ceil(first+(sub?c.measureText(sub).width+13*k:0)+17*k);
    const left=clamp(Math.round(x-w*.5),9,1591-w);
    let top=clamp(Math.round(y-h),65,maxY-h);
    for(const t of tags)if(left<t.x+t.w+4&&left+w>t.x-4&&top<t.y+h+4&&top+h>t.y-4)top=t.y-h-5;
    if(top<64){c.restore();return}
    tags.push({x:left,y:top,w,h});
    c.translate(left,top);c.textBaseline='middle';c.textAlign='left';
    c.beginPath();c.moveTo(0,0);c.lineTo(w-5,0);c.lineTo(w,5);c.lineTo(w,h);c.lineTo(0,h);c.closePath();
    c.fillStyle='#0a111eda';c.fill();
    c.fillStyle=color;c.fillRect(0,0,2.7,h);c.fillText(title,8*k,h*.5);
    if(sub){c.fillStyle=white;c.fillText(sub,first+20*k,h*.5)}
    if(amount!=null){
      c.fillStyle='#233344';c.fillRect(0,h,w,2.2);c.fillStyle=color;c.fillRect(0,h,w*clamp(amount,0,1),2.2);
    }
    c.restore();
  }
  function draw(m,{hot=0,lock=0,selected=false,snap=0,far=false,age=0,vent=0,name='',health=[],scale=.47,hovered=false,secondary=false}={}){
    if(!m?.zones?.length)return;
    const {x,y,e}=m,big=!!m.model;
    const focus=m.zones.find(z=>z.id===(hot||lock)),id=focus?.id||0;
    const rig=big&&rigs.get(m.model);
    const tone=far?muted:red;
    const aimFocus=focus||(!big&&selected?m:null);
    if(aimFocus&&!secondary)marked=aimFocus;
    const slide=selected&&prefs.motion?ease(clamp(snap/.32,0,1)):0;
    const status=far?'RANGE':selected?'TGT':'ENEMY';
    const hit=clamp(e.flash/.072,0,1);
    const base=sizeOf(e,scale);
    let x0=x-base,x1=x+base,y0=y-base*.71,y1=y+base*.71;
    if(big){
      x0=y0=Infinity;x1=y1=-Infinity;
      const include=(x,y)=>{x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)};
      for(const z of m.zones){include(z.x-z.r,z.y-z.r);include(z.x+z.r,z.y+z.r)}
      if(rig?.mouth){
        for(const {s,wrist,shoulder} of limbs(rig)){
          include(...project(at(rig.mouth.parent,s*62,117,-112)));
          include(...project(at(shoulder,s*61,85,-50)));
          include(...project(at(wrist,s*39,-61,48)));
        }
        for(const foot of rig.feet)include(...project(at(foot,0,0,24)));
      }else if(rig)for(const s of [-1,1]){
        for(const [a,b,d] of [[132,-6,-249],[107,-80,362],[341,-84,48],[307,-84,214]])include(...project(at(rig.root,s*a,b,d)));
      }
    }
    if(x1<0||x0>1600||y1<0||y0>900)return;
    c.save();c.shadowBlur=0;c.shadowColor='transparent';c.lineJoin='round';
    if(secondary)c.globalAlpha*=.68;
    const cx=.5*(x0+x1),cy=.5*(y0+y1);
    if(big&&rig?.mouth&&id>=2&&id<=4&&!secondary){
      const bone=id===2?rig.mouth.parent:limbs(rig)[id-3].shoulder;
      outline(bone,far||health[id]===0?muted:selected?red:'#ffbb74',.96);
    }
    if(big)rails(cx,cy,(x1-x0)*.5+10+slide*25,(y1-y0)*.5+8+slide*6,tone,secondary?.75:1);
    if(big){
      for(const z of m.zones){
        if((secondary||!hovered)&&z.id!==lock)continue;
        if((hot&&hot!==z.id||secondary)&&lock===z.id){diamond(z.x,z.y,8,tone,true);continue}
        spot(z,hot===z.id,lock===z.id,health[z.id]===0,vent,age,slide,hit,far);
      }
    }else if(secondary)diamond(m.u,m.w,13,tone,true);
    else if(focus||selected){
      ring(m.u,m.w,clamp(base*.86,18,31),tone,age,slide*17,selected);
    }
    const hp=e.hp/max(1,e.armor);
    const labelY=y0-(big?20:30)-slide*6;
    const label=m.exposed?name+'  ×2.5':name;
    if(!secondary&&cx>10&&cx<1590)caption(cx,labelY<92?y1+46:labelY,status,label,far?muted:orange,e.kind===4?null:hp);
    if(id&&big&&!secondary&&focus.x>0&&focus.x<1600&&focus.y>0&&focus.y<900){
      const dead=health[id]===0;
      if(!directions.has(rig))directions.set(rig,[]);
      const sides=directions.get(rig);
      if(!sides[id]||Math.abs(focus.x-cx)>18)sides[id]=focus.x<cx-9?-1:1;
      const side=sides[id];
      const dir=side>0&&focus.x>1380?-1:side<0&&focus.x<230?1:side;
      const extent=dir>0?x1:x0,arm=id===3||id===4;
      const lx=clamp(focus.x+dir*max(121*ui,min(227,Math.abs(extent-focus.x)+76*ui)),108,1492);
      const ly=clamp(focus.y+(arm&&focus.y>=cy-12?37:-31),99,738);
      c.beginPath();c.moveTo(focus.x+dir*17,focus.y+(ly>focus.y?12:-12));c.lineTo(focus.x+dir*36,ly);c.lineTo(lx,ly);line(far?muted:orange,1);
      const role=['','CRIT','BREATH','SLAM','SLAM','THRUST','VOLLEY'][id];
      const hint=dead?'OFFLINE':id===1&&vent?'COOLING':id===1||(!selected&&health[id]===1)?role:Math.ceil(health[id]*100)+'%';
      caption(lx,ly+8,labels[id],hint,dead?muted:orange,id>1?health[id]:null);
    }
    c.restore();
  }
  return {bridge,zones,pick,draw,watch,pointer,autoLock,tags};
}
