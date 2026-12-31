function makeParts(T,c,project,prefs){
  const {min,max,hypot,PI}=Math, clamp=(x,a,b)=>min(b,max(a,x));
  const labels=['','CORE','HEAD','LEFT ARM','RIGHT ARM','ENGINES','GUN ARRAY'];
  const effect=['','RAIL / LASER CRIT','DISABLE BREATH','WEAKEN SLAM','WEAKEN SLAM','CUT SPEED','STOP VOLLEYS'];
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
  const dark='#06101d',aqua='#73ffec',amber='#ffe17e',white='#f4fcff';
  const icons=[
    null,
    new Path2D('M0 -6L6 0L0 6L-6 0Z M0 -1L1 0L0 1L-1 0Z'),
    new Path2D('M-6 -5L-4 1L-1 5H1L4 1L6 -5L2 -2H-2Z M-2 1L0 2L2 1'),
    new Path2D('M-4 -4L1 -5L4 -1L1 4L-3 5L-5 2L-2 0Z M-1 -4L0 -1'),
    new Path2D('M4 -4L-1 -5L-4 -1L-1 4L3 5L5 2L2 0Z M1 -4L0 -1'),
    new Path2D('M-5 5L0 -1L5 5 M-5 -1L0 -6L5 -1'),
    new Path2D('M-5 4L0 -4 M-1 5L5 -5 M3 5L6 0 M-5 -1L-3 -4')
  ];
  function keyline(color,width=1.6){
    c.strokeStyle=dark;c.lineWidth=width+2.7;c.stroke();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function sight(z,hot,lock,far,health,age,vent){
    const active=hot||lock,dead=health===0,core=z.id===1;
    const tone=dead?'#8b9ba6':far?'#caddea':hot?amber:lock?aqua:core?vent?'#aabac6':'#ff9763':'#ffcf86';
    const r=dead?8:z.r-(active?0:2);
    c.save();c.translate(z.x,z.y);c.lineJoin='round';c.lineCap='round';
    c.beginPath();
    if(core){
      c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath();
    }else{
      for(let k=0;k<4;k++)c.arc(0,0,r,k*PI*.5+.21,(k+1)*PI*.5-.21);
      c.closePath();
    }
    c.fillStyle=active?'#061321db':'#030d18b3';c.fill();keyline(tone,active?2:1.35);
    if(active&&!dead){
      const u=r+4+(prefs.motion?1.25*Math.cos(age*8):0);
      c.beginPath();
      for(let j=0;j<4;j++){
        c.moveTo(-3,-u-4);c.lineTo(0,-u);c.lineTo(3,-u-4);c.closePath();
        c.rotate(PI*.5);
      }
      c.fillStyle=tone;c.strokeStyle=dark;c.lineWidth=2.4;c.stroke();c.fill();
    }
    if(dead){
      c.beginPath();c.moveTo(-3,-3);c.lineTo(3,3);c.moveTo(-3,3);c.lineTo(3,-3);keyline('#c4cfd4',1.5);
    }else{
      const k=clamp(r/14,.91,1.3);
      c.scale(k,k);c.strokeStyle=active?white:tone;c.lineWidth=1.75;c.stroke(icons[z.id]);
      if(health<1&&!core){
        c.beginPath();c.arc(0,0,(r-3)/k,-PI*.5,PI*(2*health-.5));
        keyline(health>.3?white:'#ff755f',1.6);
      }
    }
    c.restore();
  }
  function draw(m,{hot=0,lock=0,selected=false,snap=0,far=false,age=0,vent=0,name='',health=[]}={}){
    if(!m?.model||!m.zones?.length)return false;
    const focus=m.zones.find(z=>z.id===(hot||lock)),id=focus?.id||0;
    const color=far?'#c7d6e4':selected?aqua:hot?amber:'#ffae6f';
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const z of m.zones){
      x0=min(x0,z.x-z.r);x1=max(x1,z.x+z.r);
      y0=min(y0,z.y-z.r);y1=max(y1,z.y+z.r);
    }
    if(x1<0||x0>1600||y1<0||y0>900)return true;
    const rig=rigs.get(m.model);
    function include(o,a,b,d){
      const [x,y]=project(at(o,a,b,d));
      x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);
    }
    if(rig?.mouth){
      for(const {s,wrist,shoulder} of limbs(rig)){
        include(rig.mouth.parent,s*62,117,-112);
        include(shoulder,s*61,85,-50);
        include(wrist,s*39,-61,48);
      }
      for(const foot of rig.feet)include(foot,0,0,24);
    }else if(rig){
      for(const s of [-1,1]){
        include(rig.root,s*132,-6,-249);
        include(rig.root,s*107,-80,362);
        include(rig.root,s*341,-84,48);
        include(rig.root,s*307,-84,214);
      }
    }
    c.save();c.shadowBlur=0;c.shadowColor='transparent';
    const closing=selected&&prefs.motion?Math.pow(clamp(snap/.32,0,1),2)*28:0;
    x0-=closing;x1+=closing;y0-=closing;y1+=closing;
    c.lineJoin='miter';c.beginPath();
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=s<0?x0-12:x1+12,y=t<0?y0-12:y1+12;
      c.moveTo(x-s*14,y);c.lineTo(x-s*5,y);c.lineTo(x,y-t*5);c.lineTo(x,y-t*12);
    }
    keyline(color,1.55);
    for(const z of m.zones)sight(z,hot===z.id,lock===z.id,far,health[z.id],age,vent);
    const target=m.zones.find(z=>z.id===lock);
    if(target&&selected&&!far){
      const hit=clamp(m.e.flash/.072,0,1);
      const x=target.x,y=target.y;
      c.save();c.translate(x,y);
      const radius=target.r+6+closing;
      c.strokeStyle=hit>.05?'#fff9bf':aqua;
      c.lineWidth=hit>.05?2.8:1.6;
      c.shadowColor=hit>.05?'#ff783a':'#41fcff';c.shadowBlur=6;
      c.beginPath();
      for(let k=0;k<4;k++){
        c.moveTo(radius*.66,radius*.66);
        c.lineTo(radius*.66+4+7*hit,radius*.66+4+7*hit);
        c.rotate(PI*.5);
      }
      c.stroke();c.restore();
    }
    const status=far?'RANGE':selected?'LOCK':'SCAN';
    const hint=id?health[id]===0?'OFFLINE':id===1&&vent?'COOLING':effect[id]:'';
    const title=status+'  /  '+name;
    const part=id?labels[id]+'  /  '+hint:'';
    c.font='500 13px Mono';c.textAlign='left';c.textBaseline='alphabetic';
    const ratio=clamp(m.e.hp/m.e.armor,0,1);
    const w=Math.ceil(max(c.measureText(title).width,c.measureText(part).width)+62),h=id?46:25;
    const left=Math.round(clamp((x0+x1-w)*.5,8,1592-w));
    const top=Math.round(clamp(y0-h-19<65?y1+19:y0-h-19,65,763-h));
    c.translate(left,top);
    c.fillStyle='#06101df5';c.beginPath();c.moveTo(0,0);c.lineTo(w-8,0);c.lineTo(w,8);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
    c.fillStyle=color;c.fillRect(0,0,3,22);c.fillText(title,10,16);
    c.textAlign='right';c.fillText(Math.ceil(100*ratio)+'%',w-10,16);
    c.fillStyle='#304456';c.fillRect(0,22,w,3);c.fillStyle=color;
    c.fillRect(0,22,w*ratio,3);
    if(id){
      c.textAlign='left';
      c.fillStyle=white;c.fillText(part,10,40);
      if(id!==1&&health[id]!=null){
        c.fillStyle='#283845';c.fillRect(0,h,w,3);
        c.fillStyle=health[id]>.3?'#faaf5b':'#ff6e50';c.fillRect(0,h,w*health[id],3);
        c.textAlign='right';c.fillText(Math.ceil(100*health[id])+'%',w-10,40);
      }
    }
    c.restore();
    return true;
  }
  return {bridge,zones,pick,draw};
}
