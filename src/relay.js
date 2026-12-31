function makeRelay(T,scene,world,c,project,pos,metro,collapse,blast,wave,tip){
  const s=world.s,TAU=Math.PI*2,deckOrigin=pos(0,0,0);
  const groundOffset=(deckOrigin.x+deckOrigin.z)*Math.SQRT1_2*.55;
  const relayHeight=126,amber='#ffca62',red='#ff6956',ice='#70ecff',black='#061424';
  const station=new T.Group();
  let lamps,raider=null,site=null,lastSector=0;
  station.visible=false;scene.add(station);

  // Flatten the comms array into two meshes, separating just its signal lights.
  function buildStation(){
    const hull={p:[],color:[]},lit={p:[],color:[]},color=new T.Color();
    function put(g,x,y,z,tint,glow=false){
      const data=g.getAttribute('position'),idx=g.index,b=glow?lit:hull;
      g.translate(x,y,z);color.setHex(tint);
      for(let i=0;i<(idx?idx.count:data.count);i++){
        const n=idx?idx.getX(i):i;
        b.p.push(data.getX(n),data.getY(n),data.getZ(n));b.color.push(color.r,color.g,color.b);
      }
      g.dispose();
    }
    const box=(x,y,z,w,h,d,color,on=false)=>put(new T.BoxGeometry(w,h,d),x,y,z,color,on);
    const drum=(x,y,z,t,b,h,color,on=false)=>put(new T.CylinderGeometry(t,b,h,10),x,y,z,color,on);
    drum(0,0,0,19,22,38,0xd3c8aa);
    drum(0,7,0,23,24,12,0x35435b);
    drum(0,8,0,24,24,3,0xffffff,true);
    drum(0,-22,0,19,11,13,0x5f7190);
    drum(0,-30,0,10,9,6,0xffffff,true);
    box(0,0,0,144,6,6,0xe8a54b);
    for(const sign of [-1,1]){
      box(sign*28,0,0,9,15,18,0x5c719a);
      box(sign*54,0,0,42,4,51,0xa9c2d1);
      for(let i=0;i<3;i++)for(let j=0;j<4;j++){
        box(sign*(41+i*13),2.5,11.8*(j-1.5),11.6,2,10.7,(i+j)%3?0x184b91:0x226acf);
      }
      box(sign*76,2,0,3,4,54,0xf6b44c);
      box(sign*76,2,sign*24,5,5,5,0xffffff,true);
    }
    drum(0,26,0,6,8,15,0xf0b349);
    drum(0,35,0,30,9,12,0xe5edff);
    drum(0,41,0,26,26,2,0x4f6b91);
    drum(0,47,0,2,3,14,0xcddbf2);
    drum(0,56,0,4,3,6,0xffffff,true);
    for(const b of [hull,lit]){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.color,3));
      g.computeVertexNormals();
      const mat=b===lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true});
      station.add(new T.Mesh(g,mat));if(b===lit)lamps=mat;
    }
  }
  function event({kind,x,y,a,b,size}){
    if(s.sector!==size)return;
    lastSector=s.sector;
    if(kind===37){
      if(a!==s.saboteur)return;
      if(size===1&&world.raidSite){
        const lot=metro.target(x,y+groundOffset,126)||metro.target(x,y+groundOffset,295);
        if(lot)world.raidSite(a,lot[0],lot[1]-groundOffset);
      }
      tip(size===1?'Shoot down the marked bomber':'Protect the relay. Shoot the marked raider.',3.3);
    }else if(kind===38){
      site=size===1?pos(x,y,8):pos(x,y,relayHeight);
      if(size===1){
        collapse(site,112);blast(site,91,true);wave(site,198,'#ff8646',.92,true);
        tip('Bomber struck the city',2.2);
      }else{
        blast(site,38);wave(site,172,'#ff5e75',.82);
        tip('Relay jammed. Fighter guns offline for '+Math.ceil(b)+'s.',3);
      }
    }else if(kind===39){
      wave(pos(x,y),129,ice,.74);
      tip((size===1?'Bomber intercepted':'Relay protected')+'   +'+Math.round(b)+' points',2.2);
    }
  }
  function update(dt,age){
    station.visible=false;raider=null;
    if(lastSector!==s.sector||s.phase!==1||s.quiet>0){site=null;lastSector=s.sector}
    if(s.phase!==1||s.quiet>0)return;
    if(s.saboteur&&s.channel>=0){
      raider=world.enemies.find(e=>e.id===s.saboteur&&e.kind&&e.hp>0);
      site=raider?pos(s.objX,s.objY,s.sector===1?8:relayHeight):null;
    }else if(s.disruption<=0)site=null;
    if(s.sector===1||!site||(!raider&&s.disruption<=0))return;
    if(!lamps)buildStation();
    station.visible=true;
    station.position.copy(site);station.position.y+=Math.sin(age*1.3)*6;
    station.rotation.set(.12,age*.19,Math.sin(age*.73)*.12);
    lamps.color.set(s.disruption>0?red:ice);
    lamps.color.multiplyScalar(s.disruption>0?.52+.48*Math.sin(age*11):1);
  }
  function badge(x,y,text,color){
    c.font='600 15px Mono, monospace';c.textAlign='center';c.textBaseline='middle';
    const w=Math.ceil(c.measureText(text).width/2)+10;
    const u=Math.max(w+8,Math.min(1592-w,x));
    c.fillStyle='#06111feb';c.fillRect(u-w,y-12,w*2,24);
    c.fillStyle=color;c.fillRect(u-w,y-12,3,24);c.fillText(text,u,y+1);
  }
  function draw(age){
    if(!site||s.phase!==1||(!raider&&s.disruption<=0))return;
    const city=s.sector===1,offline=s.disruption>0;
    const [x,y]=project(site),pulse=.5+.5*Math.sin(age*6),scale=s.camZoom||.52;
    const progress=Math.min(1,Math.max(0,s.channel/4));
    const color=offline||progress>.68?red:amber;
    const radius=Math.max(24,Math.min(68,(city?96:81)*scale));
    const label=offline?'JAMMED '+Math.ceil(s.disruption)+'s':city?'BOMB SITE':'RELAY';
    const readout=label+(progress>0&&!offline?' '+(4-s.channel).toFixed(1)+'s':'');
    c.save();c.lineWidth=2;c.lineCap='round';c.lineJoin='round';
    let target;
    if(raider){
      target=project(pos(raider.x,raider.y));
      const [u,v]=target;
      if(s.channel>0&&Math.hypot(u-x,v-y)<246){
        c.save();c.strokeStyle=color;c.lineWidth=2;c.globalAlpha=.74;
        c.setLineDash([5,8]);c.lineDashOffset=-age*54;
        c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke();c.restore();
      }
    }
    const [u,v]=target||[x,y];
    if(u<24||u>1576||v<90||v>776){
      const d=Math.atan2(v-450,u-800),a=Math.cos(d),b=Math.sin(d);
      const distance=Math.min(698/Math.max(.01,Math.abs(a)),268/Math.max(.01,Math.abs(b)));
      const px=800+distance*a,py=450+distance*b;
      c.save();c.translate(px,py);c.rotate(d);c.fillStyle=color;
      c.beginPath();c.moveTo(10,0);c.lineTo(-8,8);c.lineTo(-4,0);c.lineTo(-8,-8);c.fill();c.restore();
      badge(px,py+22,offline?readout:progress>0?(city?'BOMB ':'HACK ')+(4-s.channel).toFixed(1)+'s':'RAIDER',color);
    }
    if(x>-radius&&x<1600+radius&&y>-radius&&y<900+radius){
      c.save();c.translate(x,y);
      if(city)c.scale(1,.55);
      for(let j=0;j<4;j++){
        const t=age*.8+TAU*j*.25;
        c.beginPath();c.arc(0,0,radius,t,t+1.07);
        c.lineWidth=5;c.strokeStyle=black;c.stroke();
        c.lineWidth=2;c.strokeStyle=color;c.stroke();
      }
      if(progress>0||offline){
        c.beginPath();c.arc(0,0,radius+6,-Math.PI/2,-Math.PI/2+TAU*(offline?s.disruption/6:progress));
        c.strokeStyle=color;c.lineWidth=4;c.stroke();
      }
      c.restore();
      badge(x,y+radius*(city?.55:1)+24,readout,color);
    }
    if(raider&&u>=24&&u<=1576&&v>=90&&v<=776){
      const r=Math.min(78,Math.max(30,raider.size*.44*scale))+pulse*3;
      c.save();c.translate(u,v);
      for(let i=0;i<4;i++){
        c.rotate(Math.PI*.5);
        c.beginPath();c.moveTo(-10,-r-6);c.lineTo(0,-r+2);c.lineTo(10,-r-6);
        c.lineWidth=6;c.strokeStyle=black;c.stroke();
        c.lineWidth=3;c.strokeStyle=amber;c.stroke();
      }
      c.restore();
      badge(u,v-r-23,city?'BOMBER':'RAIDER',amber);
    }
    c.restore();
  }
  return {update,draw,event};
}
