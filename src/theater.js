function makeTheater(T,canvas,images,world,prefs){
  const surface=document.createElement('canvas');
  const gpu=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gpu)return null;
  const renderer=new T.WebGLRenderer({canvas:surface,context:gpu,alpha:true,antialias:true});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000,0);
  const {sin,cos,PI,max,min,random,atan2,hypot}=Math,TAU=PI*2,A=Math.SQRT1_2,P=.55,H=Math.sqrt(1-P*P),DECK=318,CITY=.407,TITAN=1.32,HULL=1.32,BASE=.47;
  const s=world.s, c=canvas.getContext('2d'), scene=new T.Scene();
  // Additive trails need the orbital backdrop in the same framebuffer.
  const backdrop=new T.CanvasTexture(canvas);
  backdrop.colorSpace=T.SRGBColorSpace;
  backdrop.minFilter=T.LinearFilter;backdrop.generateMipmaps=false;
  const camera=new T.OrthographicCamera(-800,800,450,-450,10,6800);
  const sun=new T.DirectionalLight(0xffe1ba,2.14);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-2170,right:2170,bottom:-2170,top:2170,near:10,far:5900});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=1.32;sun.shadow.bias=-.00034;
  const rim=new T.DirectionalLight(0x90bdff,.64);rim.position.set(340,320,-300);
  scene.add(new T.HemisphereLight(0xc5deff,0x756b97,1.30),sun,sun.target,rim);
  const district=new T.Group();scene.add(district);
  const metro=makeMetro(T,district,CITY), beasts=[makeKaiju(T)],ships=[0,1,2,3,4,5].map(i=>buildVessel(T,i));
  let titan=beasts[0];
  function selectBeast(index){
    titan.root.visible=false;
    if(!beasts[index]){beasts[index]=makeKaiju(T,index);scene.add(beasts[index].root)}
    titan=beasts[index];
  }
  scene.add(titan.root,...ships.map(ship=>ship.root));
  const forces=makeForces(T,scene,s,world.enemies,DECK,CITY,metro.elevation),weather=makeWeather(T,district);
  const orbitLayer=makeOrbit(T,scene),ink=makeInk(c,prefs),impacts=makeImpacts(T,scene),tracers=makeTracers(T,scene),snap=new T.Raycaster();
  const zoneFog=new T.Fog(0x526b94,2530,5180);
  const lens=new T.Mesh(new T.SphereGeometry(1,28,16),new T.MeshBasicMaterial({color:0x5adfff,transparent:true,opacity:.19,blending:T.AdditiveBlending,depthWrite:false}));
  const wire=new T.Mesh(new T.SphereGeometry(1,24,14),new T.MeshBasicMaterial({color:0x4bcfff,transparent:true,opacity:.11,wireframe:true,depthWrite:false}));
  lens.scale.set(145*HULL,136*HULL,312*HULL);lens.add(wire);scene.add(lens);
  let yard,engineer,framing=1,requested=BASE,angle=0,zoom=BASE,scale=1,turning=0,roll=0,phase=0,prev=null,fall=0,age=0,death=0;
  let ripples=[],shock=[],pitch=0,sway=0,lossCamera=null;
  let hero=ships[0],recoil=0,flash=0,shake=0,smoke=[],rays=[],pops=[],debris=[],trails=new Map(),queue=[],stamp=-1;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const ground=(x,y,h=0)=>v(A*(x+y/P),h,A*(y/P-x));
  const pos=(x,y,h=DECK)=>ground(x,y+DECK*H,h);
  const groundXY=point=>[(point.x-point.z)*A,(point.x+point.z)*A*P];
  const anchor=o=>o.getWorldPosition(v(0,0,0));
  const project=point=>{const q=point.clone().project(camera);return [(1+q.x)*800,(1-q.y)*450]};
  const lerp=(a,b,n)=>a+(b-a)*n;
  const slew=(a,b,lim)=>a+clamp(atan2(sin(b-a),cos(b-a)),-lim,lim);
  const bearing=(from,to)=>atan2(to.x-from.x,to.z-from.z);
  let cx=800,cy=450,free=false,freeX=0,freeY=0,returning=0;
  const inbound=[];
  function pan(dx,dy){
    if(!free){freeX=cx;freeY=cy;free=true}
    freeX=clamp(freeX+(dx*cos(angle)+dy*sin(angle)/P)/scale,-5550,7150);
    freeY=clamp(freeY+(dy*cos(angle)-dx*P*sin(angle))/scale,-3750,4650);
    returning=0;
  }
  function follow(){if(free){returning=1;free=false}}
  function bearingMarker(x,y,label,color){
    if(x>15&&x<1585&&y>25&&y<860)return;
    const d=atan2(y-450,x-800),r=min(745/max(.001,Math.abs(cos(d))),310/max(.001,Math.abs(sin(d))));
    const u=800+r*cos(d),v=450+r*sin(d);
    c.save();c.translate(u,v);c.rotate(d);c.fillStyle=color;
    c.beginPath();c.moveTo(9,0);c.lineTo(-6,-7);c.lineTo(-3,0);c.lineTo(-6,7);c.fill();c.rotate(-d);
    c.font='500 13px Mono';c.textAlign='center';
    const w=c.measureText(label).width+14;
    c.fillStyle='#040d1dd9';c.fillRect(-w/2,12,w,20);c.fillStyle=color;c.fillText(label,0,27);
    c.restore();
  }
  function screen(x,y){
    const ax=(x-800)/scale,ay=(y-450)/(P*scale);
    return [cx+ax*cos(angle)+ay*sin(angle),cy+P*(-ax*sin(angle)+ay*cos(angle))];
  }
  function steer(dx,dy){
    const wx=dx*cos(angle)+dy*sin(angle),wy=(dy*cos(angle)-dx*sin(angle))*P*144/98;
    return [wx,wy];
  }
  function resize(w,h){
    const resolution=prefs.resolution??1;
    const tw=Math.min([1600,2560,3840][resolution],Math.round(w*Math.max(resolution===2?1.6:1,devicePixelRatio||1)));
    const ratio=tw/w;
    canvas.width=tw;canvas.height=Math.round(h*ratio);c.imageSmoothingQuality="high";
    renderer.setSize(tw,Math.round(tw*9/16),false);
  }
  function setup(){
    heroShock=redShock=redFire=stunTime=0;clearMark();precision.clear();hover=pointerGoal=null;confirm=0;wreck.reset();hostile.reset();cruiseVelocity.set(0,0,0);lossCamera=null;
    free=false;returning=0;inbound.length=0;ink.reset();backstop.clear();shipTrace.clear();subIndex=readyHistory=0;aimInfo=null;forces.reset();framing=1;requested=BASE;angle=0;zoom=BASE;shock=[];ripples=[];sway=pitch=0;turning=0;prev=null;phase=0;age=0;death=0;fall=0;stamp=-1;shake=flash=recoil=0;
    strobes.forEach(l=>l.intensity=0);
    smoke=[];rays=[];pops=[];debris=[];trails.clear();queue=[];impacts.reset();tracers.reset();
    roll=0;damageSites.length=0;metro.region?.(s.districtID);metro.reset();district.visible=s.sector===1;
    selectBeast(s.strain);
    hero=ships[s.ship];hero.reset();ships.forEach(a=>a.root.visible=a===hero);
    const growth=1+.05*s.rating+(s.modules&2?.04:0);
    hero.root.scale.setScalar(HULL*growth);lens.scale.set(174*HULL*growth,144*HULL*growth,361*HULL*growth);
    hitReadout.reset();titan.root.scale.setScalar(TITAN);
    hero.root.rotation.set(0,2.64,0);titan.root.rotation.set(0,-.50,0);
    scene.fog=s.sector===1?zoneFog:null;scene.background=s.sector===1?null:backdrop;
    renderer.shadowMap.enabled=s.sector===1;
    titan.root.visible=s.sector===1&&s.contract!==1;
    hostile.root.visible=s.sector===1&&s.contract===1;
    if(renderer.compileAsync)renderer.compileAsync(scene,camera).catch(()=>{});
  }
  const firelights=Array.from({length:3},()=>{
    const light=new T.PointLight(0xff611e,0,330,1.85);scene.add(light);return light
  });
  const strobes=Array.from({length:2},()=>{
    const l=new T.PointLight(0xffaf58,0,370,1.85);scene.add(l);return l
  });
  function spill(i,origin,color,power){
    const l=strobes[i];l.color.setHex(color);l.position.copy(origin);l.position.y+=34;l.intensity=power;
  }
  const rubble=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x98929a}),240);
  const item=new T.Object3D();rubble.frustumCulled=false;scene.add(rubble);
  function fire(point,r){
    smoke.push({point,r,life:17+random()*19,offset:random()*17});
    if(smoke.length>40)smoke.splice(max(0,smoke.findIndex(f=>!f.attached)),1);
    return smoke[smoke.length-1];
  }
  function blast(point,r,physical=false){
    impacts.strike(point,r,s.sector===1&&point.y<22);
    if(!physical)return;
    for(let i=0;i<11;i++){
      const dir=TAU*random(),u=r*(.5+random()*1.55);
      const plate=physical==='wreck',lift=s.sector===1?75+random()*178:(random()-.5)*u*1.46;
      debris.push({p:point.clone(),v:v(sin(dir)*u,lift,cos(dir)*u),a:0,w:3+random()*(plate?19:12),dir,plate});
    }
    if(debris.length>240)debris.splice(0,debris.length-240);
  }
  const damageSites=[];
  function collapse(point,r,scorch=true){
    if(s.sector!==1)return;
    const [x,y]=groundXY(point);
    const destroyed=metro.destroy(x,y,r)||[];
    if(destroyed.length){
      world.ruins(destroyed.length);
      damageSites.push(...destroyed.map(([u,v])=>[u,v-DECK*H]));
    }
    for(const [u,v,h,size] of destroyed.slice(0,8)){
      const p=ground(u,v,max(7,h*.46));
      ink.hit(p,68,"ruin");blast(p,min(59,12+size*.56),true);fire(ground(u,v,9),min(31,9+size*.35));
    }
    if(scorch)fire(ground(x,y,6),r*.31);
    if(destroyed.length){shake=max(shake,3);sfx.play('burst')}
  }
  function impact(x,y,r){
    const point=s.sector===1?ground(x,y,14):pos(x,y);
    blast(point,r,true);collapse(point,r*.91);
  }
  function debrisLoop(dt){
    debris=debris.filter(d=>{
      d.a+=dt;
      if(d.rest)return d.a<15;
      d.p.addScaledVector(d.v,dt);
      if(s.sector!==1)return d.a<4.4;
      d.v.y-=385*dt;
      if(d.plate&&d.p.y<d.w*.37&&d.v.y<0){
        d.p.y=d.w*.37;
        if(d.v.y< -80){d.v.multiplyScalar(.31);d.v.y*=-.54}
        else d.rest=true;
      }
      return d.plate||d.p.y>1&&d.a<2.5;
    });
    rubble.count=debris.length;
    debris.forEach((d,i)=>{
      item.position.copy(d.p);item.rotation.set(d.rest?0:d.dir+4*d.a,d.rest?d.dir:9*d.a,d.rest?0:2*d.a);
      item.scale.set(d.w,d.w*.73,d.w*(d.plate?2.16:1.43));item.updateMatrix();rubble.setMatrixAt(i,item.matrix);
    });
    rubble.instanceMatrix.needsUpdate=true;
    smoke=smoke.filter(f=>(f.life-=dt)>0);
    for(const l of strobes)l.intensity*=Math.exp(-dt*10.6);
    firelights.forEach((l,i)=>{
      const f=smoke[smoke.length-1-i];l.intensity=f?(11000+5500*sin(age*10+i)):0;
      if(f)l.position.copy(f.point).y+=23;
    });
  }
  const relay=makeRelay(T,scene,world,c,project,pos,metro,collapse,blast,wave,tip);
  const backstop=new Map();
  const deckXY=p=>{const [x,y]=groundXY(p);return [x,y-DECK*H]};
  const skyGoal=(x,y)=>pos(x,y,DECK);
  const shipTrace=new Map();
  let chosenMount=0,subIndex=0,aimInfo=null,readyHistory=0;
  const lensPass=makeOptics(T,renderer);
  let tracked=0,weakTrack=0,hover=null,gunPin=false,pointerGoal=null,confirm=0;
  const cursorRay=new T.Raycaster();
  const precision=new Map();
  function clearMark(){
    tracked=weakTrack=0;gunPin=false;world.sight(0,0);
  }
  function contacts(){
    precision.clear();
    for(const e of world.enemies){
      if(!e.kind||e.incoming||e.hp<=0)continue;
      let model=null,spot,body=pos(e.x,e.y);
      if(e.kind===4&&titan.root.visible){
        model=titan.root;spot=anchor(titan.core);
      }else if(e.kind===5||e.kind===4&&s.sector===1){
        model=hostile.root;spot=hostile.pivot('rail',0);
      }else{
        const f=forces.foes.find(a=>a[3]===e.id);
        spot=f?.[4]||f?.[1]||body;
      }
      const [x,y]=project(body),[u,w]=project(spot);
      const r=clamp(e.size*scale*.135,7,e.kind===4?18:12);
      precision.set(e.id,{id:e.id,e,x,y,u,w,spot,body,r,model});
    }
  }
  function acquire(p){
    if(!p)return null;
    let found=null,score=1e6;
    for(const contact of precision.values()){
      const {e,x,y,u,w,r,model}=contact;
      if(e.id!==contact.id||!e.kind)continue;
      const d=hypot(x-p.x,y-p.y),core=hypot(p.x-u,p.y-w),exact=core<=r;
      const radius=e.size*scale;
      if(!exact&&core>r+9&&d>max(18,radius*(model?1:.56)))continue;
      if(model&&!exact&&d>max(26,radius*.21)&&core>r+9){
        cursorRay.setFromCamera({x:p.x/800-1,y:1-p.y/450},camera);
        if(!cursorRay.intersectObject(model,true).length)continue;
      }
      const weight=exact?core-120:min(d,core);
      if(weight>=score)continue;
      score=weight;found={...contact,exact,range:hypot(e.x-s.x,e.y-s.y)};
    }
    return found;
  }
  function sight(p,commit,cannon){
    hover=acquire(p);
    if(tracked&&!world.enemies.some(e=>e.kind&&e.id===tracked&&e.hp>0))clearMark();
    const inRange=hover&&hover.range<=1650;
    if(commit){
      if(!inRange)clearMark();
      else{
        if(hover.id!==tracked){gunPin=false;confirm=age+.35}
        tracked=hover.id;
        if(cannon)gunPin=true;
      }
    }
    weakTrack=inRange&&hover.id===tracked&&hover.exact?tracked:0;
    world.sight(tracked,weakTrack);
    pointerGoal=p?inRange?hover.body:skyGoal(...screen(p.x,p.y)):null;
    return inRange?[hover.e.x,hover.e.y]:p?screen(p.x,p.y):null;
  }
  function markHUD(){
    const draw=(m,selected,hot)=>{
      if(!m)return;
      const {e,x,y,u,w,r}=m;
      const far=hypot(e.x-s.x,e.y-s.y)>1650;
      const core=hot&&hover?.exact&&!far&&s.vent===0;
      const color=far?'#b6c5d2':core?'#fff7ba':selected?'#70fff1':'#ffb36b';
      const tone=s.vent>0?'#a3b0b4':core?'#ffe23c':'#ff713a';
      const start=clamp((confirm-age)/.35,0,1);
      const width=clamp(e.size*scale*.34,24,89)+start*11;
      const centerY=y+(e.kind===4&&titan.root.visible?11:0);
      if(selected&&e.kind!==4)bearingMarker(x,y,'LOCK','#72fff0');
      c.save();c.lineJoin='round';c.shadowBlur=4;c.shadowColor='#020810';
      const height=width*.74;
      for(const i of [-1,1])for(const j of [-1,1]){
        const a=x+i*width,b=centerY+j*height;
        line(a-i*13,b,a,b,color,2);line(a,b,a,b-j*10,color,2);
      }
      if(hot||s.sub===2||battery===4){
        c.save();c.translate(u,w);c.rotate(PI/4);
        const k=r*.83+(core?2:0);
        c.fillStyle=core?'#fbe3573c':'#ea4d2230';c.fillRect(-k,-k,2*k,2*k);
        c.lineWidth=1.7;c.strokeStyle=tone;c.strokeRect(-k,-k,2*k,2*k);
        circle(0,0,2.6,'#fff4be');c.restore();
      }
      const name=['','SCOUT','MARAUDER','GUNSHIP',s.sector===1?s.contract===1?'RED CROWN':strainNames[s.strain].toUpperCase():'DEVOURER','CRUISER'][e.kind];
      const caption=far?'RANGE':core?'CORE':selected?'LOCK':'SCAN';
      const label=caption+'  /  '+name;
      c.font='500 13px Mono';c.textAlign='center';
      const l=c.measureText(label).width+18;
      const y0=clamp(min(centerY-height-9,w-r-13)-20,65,748),x0=clamp(x,l/2+6,1594-l/2);
      c.fillStyle='#040d16ed';c.fillRect(x0-l*.5,y0,l,24);
      c.fillStyle=color;c.fillText(label,x0,y0+16);
      c.shadowBlur=0;c.fillStyle='#20303d';c.fillRect(x0-l*.5,y0+22,l,2);
      c.fillStyle=color;c.fillRect(x0-l*.5,y0+22,l*clamp(e.hp/e.armor,0,1),2);c.restore();
    };
    const lock=precision.get(tracked);
    if(lock&&lock.id!==hover?.id)draw(lock,true,false);
    if(hover)draw(precision.get(hover.id),tracked===hover.id,true);
  }
  const hitReadout=makeReadout(world,c,prefs,project,pos);
  const support=makeSupport(T,world,scene,pos,ships);
  function fireControl(dt){
    support.track(dt);
    const target=world.enemies.find(e=>e.kind&&e.id===s.lock);
    const boss=world.enemies.find(e=>e.kind===4);
    if(!s.quiet&&s.sector===1&&boss&&s.contract!==1&&s.raidTime<=0&&!s.threat){
      const dx=s.x-boss.x,dy=s.y-boss.y;
      const n=max(1,hypot(dx,dy/P)), pull=n>1080?.58:n>840?.32:.12;
      const gx=boss.x+dx*pull,gy=boss.y+DECK*H+dy*pull;
      const goal=metro.target(gx,gy,n>1080?615:890)||[gx-245,gy+131];
      world.objective(goal[0],goal[1]-DECK*H);
    }
    const autoGoal=target?pos(target.x,target.y):null;
    const primary=s.salvos>0?skyGoal(s.volleyX,s.volleyY):pointerGoal||(s.direct?skyGoal(s.aimX,s.aimY):autoGoal);
    const rail=s.windup?(precision.get(s.railMark)?.spot||skyGoal(s.railX,s.railY)):pointerGoal||(s.direct?skyGoal(s.aimX,s.aimY):null);
    const track=s.sub===2&&s.weak?(precision.get(s.weak)?.spot||autoGoal):target&&target.kind===4&&titan.root.visible?anchor(titan.core):autoGoal;
    const targets=primary?hero.guns.map((_,i)=>{
      const barrel=hero.muzzle('gun',i);
      const [x,y]=deckXY(barrel);
      const [dx,dy]=deckXY(primary);
      const t=max(.24,hypot(dx-x,dy-y)/840);
      const tangent=primary.clone();
      tangent.y+=230*t*t/H;
      return tangent;
    }):null;
    const aaGoal=s.sub===2&&pointerGoal&&!s.weak&&hover?.id!==s.lock?pointerGoal:track;
    const locks=hero.aim(targets,[aaGoal],dt,rail);
    const clear=(type,i,p)=>!hero.clear||hero.clear(type,i,p);
    const n=hero.guns.length;
    let aligned=false,aaReady=0;
    chosenMount=s.turn%n;
    if(s.salvos&&targets)for(let i=0;i<n;i++){
      const k=(i+s.turn)%n;
      if(locks.guns[k]&&clear('gun',k,targets[k])){
        chosenMount=k;aligned=true;break
      }
    }
    if(target&&track&&aaGoal.distanceTo(track)<.5)for(let i=0;i<hero.aa.length;i++){
      const k=(i+subIndex)%hero.aa.length;
      if(locks.aa[k]&&clear('aa',k,track)){aaReady=target.id;subIndex=k;break}
    }
    const gun=hero.muzzle('gun',chosenMount),tip=hero.muzzle('rail');
    const railLock=!!(s.windup&&locks.rail&&clear('rail',0,rail));
    if(s.salvos&&!aligned||s.windup&&!railLock)readyHistory+=dt;
    else readyHistory=0;
    aimInfo={gun,tip,track,rail,primary,aligned,railLock,aaReady};
    world.interlock(aaReady,subIndex,+aligned,chosenMount,...deckXY(gun),+railLock,...deckXY(tip));
  }
  function enqueue(o){
    const e={...o};
    if(o.kind===13){
      const k=o.size>1.8?4:o.size>1.25?3:2;
      for(const [idx,track] of trails){
        if(track.kind!==k)continue;
        const p=world.shots[idx];
        if(!p.kind&&p.x===o.x&&p.y===o.y){
          e.emit=track.line[track.line.length-1];break;
        }
      }
    }
    if(o.kind===43)e.emit=support.fire(o.size,pos(o.a,o.b));
    if([1,21,41].includes(o.kind)){
      e.emit=hero.muzzle('aa',o.size);
      e.dest=aimInfo?.track;subIndex=(o.size+1)%hero.aa.length;
    }
    if(o.kind===15){
      e.emit=hero.muzzle('gun',o.size);
    }
    if(o.kind===7||o.kind===15){
      // Link the simulation slots to their firing event before another tick can recycle them.
      e.slots=[];
      world.shots.forEach((p,i)=>{
        if(p.age>.017)return;
        if(o.kind===15){
          if(p.kind===3&&p.port===o.size)e.slots.push(i);
        }else if(p.kind===1&&hypot(p.x-p.age*p.vx-o.x,p.y-p.age*p.vy-o.y)<.3)e.slots.push(i);
      });
    }
    if(o.kind===7){
      const id=o.a||enemyAt(o.x,o.y,o.size>1);
      e.shooter=id;e.emit=forces.foes.find(f=>f[3]===id)?.[2];
    }
    if(o.kind===17){
      const prev=queue[queue.length-1];
      e.chained=prev?.kind===17&&prev.a===o.x&&prev.b===o.y;
    }
    if(o.kind===8||o.kind===24){
      e.emit=hero.muzzle('rail');
      e.dest=aimInfo?.rail;
    }
    if(o.kind===24&&s.railMark){
      const crit=precision.get(s.railMark);
      if(crit&&hypot(o.x-crit.e.x,o.y-crit.e.y)<20)e.coreHit=crit.spot;
    }
    if(o.kind===42)e.dest=precision.get(o.a)?.spot;
    queue.push(e);
  }
  function enemyAt(x,y,boss){
    let id=0,dist=Infinity;
    for(const e of world.enemies){
      if(!e.kind||e.kind===5||(e.kind===4)!==boss)continue;
      const d=hypot(e.x-(boss?0:e.size*.3)-x,e.y-y);
      if(d<dist){dist=d;id=e.id}
    }
    return id;
  }
  const hostile=buildVessel(T,1);
  hostile.root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m.userData.hostile)continue;
      m.userData.hostile=true;
      if(m.color)m.color.multiply(new T.Color(0xda7798));
    }
  });
  const fins=new T.MeshLambertMaterial({color:0xc32636,flatShading:true});
  const strip=new T.MeshBasicMaterial({color:0xff3921});
  for(const sign of [-1,1]){
    const fin=new T.Mesh(new T.OctahedronGeometry(1),fins);
    fin.scale.set(25,35,180);fin.position.set(sign*99,1,-136);
    fin.rotation.set(.24,-sign*.22,.31);hostile.root.add(fin);
    for(let i=0;i<5;i++){
      const g=new T.Mesh(new T.BoxGeometry(5,9,15),strip);
      g.position.set(sign*(115+i*3),12+3*i,-95-20*i);hostile.root.add(g);
    }
  }
  const crown=makeCrown(T,hostile);
  scene.add(hostile.root);hostile.root.visible=false;
  let heroShock=0,redShock=0,redFire=0,stunTime=0;
  const cruiseVelocity=v(0,0,0);
  const wreck=makeWreck(T,scene,prefs,{blast,fire,wave,ink,collapse,
    sound:key=>sfx.play(key),shake:n=>{shake=max(shake,n)}});
  const cruiserLoss=o=>o.kind===3&&(o.b===5||o.b===4&&s.contract===1&&s.sector===1);
  function lossDuration(){
    if(s.phase===1)return 0;
    if(s.hull<=0||queue.some(cruiserLoss)||s.phase===2&&s.contract===1&&s.sector===1)return wreck.duration();
    const h=wreck.get(hostile);
    return h&&h.t<5.2?max(2.62,(1-h.t/6.8)*wreck.duration()):0;
  }
  function sinkHostile(x,y,b){
    if(wreck.has(hostile))return;
    hostile.root.position.copy(pos(x,y));
    hostile.root.scale.setScalar(b===4?1.22:.88);
    wreck.start(hostile,cruiseVelocity,s.sector===1,s.phase!==1&&s.hull>0,angle+PI/4);
  }
  function losses(dt){
    const signal=queue.find(cruiserLoss);
    if(signal)sinkHostile(signal.x,signal.y,signal.b);
    if(s.phase===3&&s.hull<=0&&!wreck.has(hero)){
      hero.root.position.copy(pos(s.x,s.y));
      wreck.start(hero,ground(s.vx,s.vy),s.sector===1,true,angle+PI/4);
    }
    if(s.phase!==1&&!lossCamera){
      const actor=wreck.get(hero)||wreck.get(hostile);
      if(actor&&actor.t<5.2)lossCamera={actor,cx,cy,angle,zoom:camera.zoom,t:0};
    }
    wreck.advance(dt);
    if(lossCamera)lossCamera.t+=dt;
  }
  function hostileShip(dt){
    if(wreck.has(hostile))return;
    const e=world.enemies.find(e=>e.kind===5||(e.kind===4&&s.contract===1&&s.sector===1));
    hostile.root.visible=!!e;
    if(!e)return;
    const obj=hostile.root;
    cruiseVelocity.copy(ground(e.vx||0,e.vy||0));
    obj.position.copy(pos(e.x,e.y));
    const dx=e.vx||0,dz=(e.vy||0)/P;
    const yaw=hypot(dx,dz)>12?atan2(dx+dz,dz-dx):bearing(obj.position,hero.root.position);
    obj.rotation.y=shipTrace.has(e.id)?slew(obj.rotation.y,yaw,dt*.40):yaw;
    if(e.flash>.04&&stunTime<age){redShock=min(1,.25+redShock);stunTime=age+.32}
    redShock*=Math.exp(-dt*4.7);redFire*=Math.exp(-dt*3.4);
    obj.position.y+=7*sin(age*.85)+2*sin(age*1.9)-redShock*17;
    obj.rotation.order='YXZ';
    obj.rotation.x=.022*cos(age*.8)+.065*redShock-.047*redFire;
    obj.rotation.z=.046*sin(age*.54)+redShock*sin(13*age)*.123;
    const materialize=e.id===s.gateID?clamp(e.age/.8,0,1):1;
    const size=e.kind===4?1.22:.88;
    obj.scale.set(size*materialize,size*materialize,size*(1+.5*(1-materialize)));
    shipTrace.set(e.id,true);
    crown(age,dt,e.kind===4&&s.beam>0?clamp(1-s.beam/2.2,0,1):0,redFire,1-e.hp/e.armor);
    hostile.animate(age,0,0,e.hp/e.armor,0,dt);
    const goal=s.threat===1?pos(s.targetX,s.targetY):hero.root.position;
    hostile.aim(hero.root.position,[hero.root.position],dt,goal);
    if(s.phase===1)wreck.damage(hostile,dt,e.hp/e.armor);
  }
  function actors(dt,dive){
    losses(dt);
    const target=world.enemies.find(e=>e.kind&&e.id===s.lock);
    const boss=world.enemies.find(e=>e.kind===4);
    const aim=s.windup?pos(s.railX,s.railY):s.salvos?pos(s.volleyX,s.volleyY):s.direct?pos(s.aimX,s.aimY):target?pos(target.x,target.y):null;
    const root=hero.root;
    const at=pos(s.x,s.y);
    root.position.copy(at);root.position.y+=4*sin(age*.73);
    const dest=aim?bearing(at,aim):root.rotation.y;
    const speed=hypot(s.vx,s.vy);
    const moving=speed>42;
    const heading=readyHistory>.5&&aim?dest:moving?bearing(at,pos(s.x+s.vx,s.y+s.vy)):s.direct?dest:s.quiet?2.44:boss?bearing(at,pos(boss.x,boss.y)):root.rotation.y;
    root.rotation.order='YXZ';
    root.rotation.y=slew(root.rotation.y,heading,dt*(readyHistory>.5?.44:.325));
    const kick=ground(s.kickX,s.kickY).applyAxisAngle(up,-root.rotation.y);
    roll=lerp(roll,sin(heading-root.rotation.y)*min(.085,speed*.00047)+kick.x*.00053,min(1,dt*2.7));
    pitch=lerp(pitch,kick.z*.00057,min(1,dt*9));
    heroShock*=Math.exp(-dt*4);
    root.position.y+=3.6*sin(age*.91)+heroShock*11*sin(age*15);
    root.rotation.z=-roll+.012*sin(age*.94)+.073*heroShock*cos(age*11);
    root.rotation.x=.016*cos(age*.73)+pitch+.031*recoil-.027*heroShock;
    recoil=max(0,recoil-dt*2.74);
    if(!wreck.has(hero))hero.animate(age,dest-root.rotation.y,recoil,s.hull/s.armor,0,dt);
    if(s.phase===1)wreck.damage(hero,dt,s.hull/s.armor);
    lens.visible=s.immune>0&&s.phase===1;lens.position.copy(root.position);lens.quaternion.copy(root.quaternion);
    titan.root.visible=s.sector===1&&s.contract!==1&&(!!boss||s.bossSeen===1||s.elapsed===0);
    if(titan.root.visible){
      const beast=titan.root;
      if(boss||!prev){
        beast.position.copy(boss?pos(boss.x,boss.y,0):pos(1495,352,0));
        beast.position.y=metro.elevation(beast.position.x,beast.position.z);
        prev=beast.position.clone();
      }
      if(boss)phase=s.odometer*TAU/(150*TITAN);
      const facing=s.quiet?.52:bearing(beast.position,s.raid&&s.threat!==1?pos(s.raidX,s.raidY,0):at);
      beast.rotation.y=slew(beast.rotation.y,facing,dt*(s.threat===1?.81:.38));
      if(!boss&&s.bossSeen)fall=min(1,fall+dt*.44);
      const wind=s.beam>0&&s.beam<2.2?1-s.beam/2.2:0;
      const push=ground(boss?.pushX||0,boss?.pushY||0).applyAxisAngle(up,-beast.rotation.y);
      titan.animate(age*.68,phase,1-s.boss,wind,(boss?.flash||0)*3.5,fall,push.x*.135,-push.z*.135,s.threat,boss?.timer??4);
      if(dt>0&&!s.quiet&&dive===1&&fall===0&&s.phase===1){
        const beat=Math.floor(phase/PI);
        if(stamp!==beat){
          const foot=anchor(titan.feet[beat%2?0:1]);
          foot.y=6+metro.elevation(foot.x,foot.z);collapse(foot,82*TITAN,false);
          if(stamp>=0){
            blast(foot,36,true);shake=max(2.6,shake);sfx.play('stomp',.25);wave(foot,164,'#ffbb84',1.08,true);
          }
          stamp=beat;
        }
        collapse(beast.position,90*TITAN,false);
      }
    }
    hostileShip(dt);forces.draw(age,hostile,prefs.motion);
    support.update(age,dt,hero.root);
    for(const pt of forces.drainImpacts?.()||[]){blast(pt,38,true);wave(pt,82,'#ffb165',.6,true);collapse(pt,35);ink.hit(pt,32,'ruin')}
    const ca=cos(angle),sa=sin(angle);
    const sep=boss?P*sa*(boss.x-s.x)+ca*(boss.y-s.y):0;
    const span=clamp((Math.abs(sep)-287)/334,0,1);
    const adapt=(free?0:span)*clamp(1-(zoom-BASE)*6.8,0,1);
    framing=lerp(framing,1-.151*adapt,1-Math.exp(-dt*5.5));
    scale=max(.38*dive,scale*framing);
    const wx=s.viewX+800-s.x,wy=(s.viewY+450-s.y)/P;
    const u=clamp((ca*wx-sa*wy)*scale,-421,421)/scale;
    let bias=(sa*wx+ca*wy)*P*scale;
    if(boss)bias=lerp(bias,sep*scale*.51+31+adapt*(sep>0?24:-31),.88);
    const w=clamp(bias,-165,224)/(P*scale);
    const followX=s.x+ca*u+sa*w,followY=s.y+P*(ca*w-sa*u);
    returning*=Math.exp(-dt*6.6);
    cx=free?freeX:lerp(followX,freeX,returning);cy=free?freeY:lerp(followY,freeY,returning);
    let altitude=DECK;
    if(lossCamera){
      const f=lossCamera,m=f.actor,p=m.model.position;
      const q=min(1,f.t/(prefs.motion?1.49:1.2)),blend=q*q*(3-2*q);
      const [u,w]=deckXY(p);
      cx=lerp(f.cx,u,blend);cy=lerp(f.cy,w,blend);
      altitude=lerp(DECK,p.y,blend);
      angle=f.angle+(prefs.motion?.22*(1-Math.exp(-f.t*.38)):0);
      const retreat=clamp((m.t-2.82)/3.24,0,1);
      const close=min(1.12,1.31/m.size)*(1-(m.city?.13:.35)*retreat);
      scale=lerp(f.zoom,prefs.motion?close:min(.78,f.zoom),blend);
    }
    world.camera(cx,cy,angle,scale);
    const center=pos(cx,cy,altitude);
    world.heading(sin(root.rotation.y-PI/4),cos(root.rotation.y-PI/4));
    const yaw=angle+PI/4;
    const vertical=P+(1-dive)*1.36, reach=3050*Math.sqrt(1-vertical*vertical);
    camera.position.set(center.x+reach*sin(yaw),center.y+3050*vertical,center.z+reach*cos(yaw));
    camera.lookAt(center);camera.zoom=scale;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    orbitLayer.update(center,camera,age,s.sector,angle,scale);
    sun.target.position.copy(center);sun.position.copy(center).add(v(-1120,1800,980));
    if(titan.root.visible)titan.root.updateMatrixWorld(true);
    if(s.sector===1){
      const [gx,gy]=groundXY(center.clone().addScaledVector(v(sin(yaw),0,cos(yaw)),-DECK*H/P));
      weather.update(age,camera,center);
      metro.update(gx-800,gy-450,age,angle,scale);
      if(dt>0&&boss)for(let i=0;i<3;i++){
        const p=forces.marks[i];
        if(p&&p.distanceTo(titan.root.position)<164){world.loss(i);blast(p,56,true);fire(p,23)}
      }
    }
    for(let j=0;j<6;j++){
      const p=forces.marks[j];if(!p)continue;
      if(world.shots.some(o=>o.kind===1&&pos(o.x,o.y).distanceTo(p)<33)){
        world.loss(j);blast(p,49,true);
      }
    }
    return boss;
  }
  function ray(from,to,color,width=2,life=.14,kind=0){
    // The launch frame owns the pulse, even when its mount or target turns on the next tick.
    rays.push({from:from.clone(),to:to.clone(),color,width,life,t:0,kind});
  }
  function enemyBarrel(target){
    let score=-Infinity,best=0;
    for(let i=0;i<hostile.guns.length;i++){
      const dir=hostile.direction('gun',i);
      const align=target.clone().sub(hostile.muzzle('gun',i)).normalize().dot(dir);
      const quality=align+(hostile.clear('gun',i,target)?3:0);
      if(quality>score){best=i;score=quality}
    }
    return best;
  }
  function pop(point,r,tint='#ff832c',life=.15,label=''){
    pops.push({point:point.clone(),r,tint,t:0,life,label});
  }
  function armorContact(from,to){
    if(!titan.root.visible)return to;
    snap.set(from,to.clone().sub(from).normalize());
    snap.far=from.distanceTo(to)+85;
    const hit=snap.intersectObject(titan.root,true)[0];
    return hit?hit.point.addScaledVector(snap.ray.direction,-6):to;
  }
  function event({kind,x,y,a,b,size,emit,dest:goal,slots=[],shooter,chained,coreHit}){
    if(kind>=37&&kind<=39){
      if(kind===37)comms(s.sector===1?'Bomber over the district. Intercept it!':'Raider heading for our relay. Intercept!');
      if(kind===38)comms(s.sector===1?'We lost that block. Keep the ferries moving.':'Relay down. The fighters have lost guidance.');
      if(kind===39)comms('Interception confirmed. Good shot, Captain.',2.25);
      relay.event({kind,x,y,a,b,size});return}
    const play=name=>sfx.play(name,clamp((x-s.x)/900,-1,1));
    const start=pos(x,y),end=pos(a,b),boss=titan.root.visible;
    if(kind===1||kind===21||kind===41){
      const from=hero.muzzle('aa',size),laser=kind===41;hero.kick(size,'aa');
      const dest=goal&&boss&&goal.distanceTo(titan.root.position)<580?armorContact(from,goal):goal||end;
      const tone=laser?'#35e9ff':'#ff9e40';
      const n=kind===21?5:1;
      for(let i=0;i<n;i++){
        const d=kind===21&&i?86:0;
        ray(from,dest.clone().add(v((random()-.5)*d,(random()-.5)*d,0)),tone,laser?5:2.2,.19+random()*.07,laser?1:0);
      }
      pop(from,22,tone);pop(dest,19,tone);impacts.strike(dest,laser?14:10);play(laser?'laser':kind===21?'flak':'gun');
      return;
    }
    switch(kind){
      case 43:{
        const tip=emit;
        if(!tip)break;
        const col=['#75f7ff','#58ffb9','#ff9644'][size];
        ray(tip,end,col,size===2?6:2,.21,size===2?1:0);pop(tip,18,col,.15);
        ink.hit(end,size===2?45:16,size===2?'cannon':'ion');
        if(size===1)wave(hero.root.position.clone(),206,'#72ffb4',.48);
        if(size===2)play('flak');break;
      }
      case 2:case 18:{
        const port=kind===2?(y>s.y?7:6):x;
        const from=forces.marks[port];
        if(!from)break;
        const tint=kind===2?'#5ad2ff':'#ffe59b';
        ray(from,end,tint,kind===2?2:1.8,.14);
        pop(from,15,tint,.1);break;
      }
      case 3:{
        if(cruiserLoss({kind,b})){
          sinkHostile(x,y,b);
          if(a)pop(start,0,'#ffdf8f',.85,'+'+a);
          break;
        }
        const big=size>400;
        ink.hit(start,big?178:Math.min(70,size*.45),big?'breakup':'kill');
        blast(start,big?167:size*.31,true);
        if(a)pop(start,0,'#ffdf8f',.85,'+'+a);
        if(big){
          collapse(start,208);play('boom');shake=12;wave(start,475,'#ff7d35',1.8);
          for(let i=0;i<10;i++)blast(start.clone().add(v(random()*312-156,random()*230-135,random()*232-116)),70+random()*60);
        }else{play('burst');shake+=1.5}break;
      }
      case 4:heroShock=min(1,heroShock+(a?.8:.32));flash=a>0?.56:.24;shake+=a>0?5:1.5;blast(start,35);play(a?'armorHit':'shield');break;
      case 5:play('missile');break;
      case 6:play('pulse');pop(start,680,'#49dfff',.71);break;
      case 7:{
        const cruiser=size>.8&&size<1||size>1&&s.sector===1&&s.contract===1;
        const mount=cruiser?enemyBarrel(hero.root.position):0;
        const barrel=cruiser?hostile.muzzle('gun',mount):size>1&&boss?anchor(titan.core):
          forces.foes.find(f=>f[3]===shooter)?.[2]||emit;
        if(!barrel)break;
        if(cruiser){hostile.kick(mount);redFire=.64}
        slots.forEach((i,j)=>{
          const port=cruiser?hostile.muzzle('gun',mount,j%3-1):barrel;
          backstop.set(i,{origin:port,kind:1});
        });
        spill(1,barrel,0xff542b,cruiser?42000:7900);
        pop(barrel,38,'#ff4628');play('enemy');break;
      }
      case 8:{
        const from=hero.muzzle('rail'),dir=(goal||end).clone().sub(from).normalize();
        const reach=from.clone().addScaledVector(dir,2370);
        spill(0,from,s.fit>>10===3?0xc582ff:0x69eeff,113000);
        hero.kick(0,'rail');recoil=1;ray(from,reach,s.fit>>10===3?'#b27bff':'#22c9ff',26,.78,1);
        wave(from,148,'#62ddff',.68);pop(from,150,'#34cfff',.4);
        shake=6;sway=12;play('rail');break;
      }
      case 42:{
        const hit=goal||start;
        ink.hit(hit,size>290?100:42,'rail');wave(hit,min(168,size*.7),'#ffda51',.61);
        pop(hit,min(89,size*.72),'#fff3a1',.32);
        tip(b>=1?'Core breached   /   Target destroyed':'Core breached   /   Critical hit',1.2);break;
      }
      case 23:play('railCharge');break;
      case 24:{
        const hit=coreHit||(boss&&size>450?armorContact(emit||hero.muzzle("rail"),goal||anchor(titan.core)):start);
        const radius=size>450?158:68;
        ink.hit(hit,radius,'rail');wave(hit,radius*1.9,'#6ceaff',.96);
        blast(hit,radius*.68,true);pop(hit,radius*1.3,'#71e6ff',.48);
        play('railHit');shake=max(shake,6);break;
      }
      case 25:tip(tiers[a][1]+' damaged   /   V for damage control',3);break;
      case 28:ink.hit(start,76,"ion");wave(start,size,'#ab82ff',.62,true);pop(start,68,'#9d61ff',.37);break;
      case 29:comms('Strike cancelled. The evacuation lane is still open.');tip('Siege interrupted   /   District secured',2.45);play('pulse');break;
      case 31:{
        if(a!==4){
          const e=world.enemies.find(e=>e.kind===a&&e.incoming&&hypot(e.x-x,e.y-y)<55);
          if(e)inbound.push({e,id:e.id,count:b,time:age});
        }
        break;
      }
      case 34:tip('Contact   /   Weapons free',1.35);play(s.sector===1&&s.contract!==1?'roar':'select');break;
      case 35:comms('Warp wake on our flank. Helix cruiser!');play('railCharge');tip('Warp signature   /   Helix incoming',1.6);break;
      case 36:play('boom');shake=max(shake,6);ink.hit(start,170,'ion');wave(start,386,'#e9abff',.87);break;
      case 33:tip((size===5?'Rail':'Cannon')+' obstructed  /  Aim farther out',1.9);break;
      case 30:tip('Helix Combine   /   Enemy cruiser inbound',2.48);play('alarm');break;
      case 9:if(s.sector===3)comms('The Devourer is feeding on the gate. Break its core!');play(s.contract===1?'alarm':'roar');break;
      case 10:if(size===2)comms('District in its sights. Hit it with the railgun!',2.14);else if(size===3)comms('Brace for a ground shock. Clear that ring!',2.14);play('alarm');break;
      case 11:{
        const strike=pos(a,b,size===2||size===3?12:DECK);
        if(size===3){
          ink.hit(strike,142,'quake');
          blast(strike,128,true);wave(strike,s.radius,'#ff8c37',1.13,true);
          for(let i=0;i<10;i++){
            const theta=i*.628;
            shock.push({point:strike.clone().add(v(190*sin(theta),0,190*cos(theta))),delay:.18+i*.033});
          }
          play('stomp');
        }else{
          const cruiser=s.sector===1&&s.contract===1;
          const from=boss?anchor(titan.mouth):cruiser?hostile.muzzle('rail'):
            forces.foes.find(f=>f[0].kind===4)?.[5];
          if(!from)break;
          if(cruiser){hostile.kick(0,'rail');redFire=1}
          ink.hit(strike,165,"beam");ray(from,strike,'#ff2d0b',40,.85,1);
          pop(from,98,'#ff5016',.5);wave(strike,size===2?178:146,'#ff5c25',.95,size===2);
          if(size===2){collapse(strike,171);blast(strike,106,true)}
          else{blast(strike,71);pop(strike,118,'#ff7254',.42)}
        }
        shake=7;play('boom');break;
      }
      case 12:break;
      case 13:{
        const near=boss&&start.distanceTo(titan.root.position)<465;
        const hit=near&&emit?armorContact(emit,start):start;
        ink.hit(hit,54*size,size===1?"missile":"cannon");blast(hit,36*size,size>1.25);
        if(size>1.8){wave(hit,158,'#ff994e',.87);collapse(start,102);play('boom');shake=max(shake,5)}
        else if(size>1.25){wave(hit,74,'#ffc566',.44);shake=max(shake,2.8);play('armorHit')}
        else play('burst');break;}
      case 14:play('deploy');break;
      case 15:{
        const gun=hero.muzzle('gun',size);
        slots.forEach((i,j)=>{
          const origin=hero.muzzle('gun',size,j-1);
          backstop.set(i,{origin,base:emit||gun,kind:3});
          pop(origin,44,'#fff5b5',.11);
        });
        spill(0,gun,0xff984a,59100);
        hero.kick(size);recoil=1;pop(gun,97,'#ff8d2c',.28);
        wave(gun,86,'#ffb555',.41);shake=max(shake,3);sway=max(sway,4.7);play('cannon');break;
      }
      case 16:play('torpedo');break;
      case 17:{
        const from=chained?start:hero.muzzle('arc');
        ray(from,end,'#b570ff',5,.31,2);
        if(!chained){pop(from,76,'#be8cff',.31);play('arc')}
        pop(end,33,'#b570ff');break;
      }
      case 20:play('missile');break;
      case 22:{
        const pt=pos(x,y,s.sector===1?8:DECK);
        ink.hit(pt,162,"bomb");blast(pt,108,true);wave(pt,222,'#ff8d31',1.13,true);collapse(pt,size);shake=5;play('boom');break;
      }
      case 19:if(forces.mech){
        const tint=s.frame===2?'#54ffbd':s.frame?'#ff6234':'#32c9ff';
        ray(forces.mech,end,tint,s.frame?9:4,.22,1);
        pop(forces.mech,26,tint,.13);blast(end,s.frame?54:18);play('laser')
      }break;
    }
  }
  function titanX(){return groundXY(titan.root.position)[0]}
  const flares=new Map();
  function flare(x,y,r,color,a=1){
    if(!flares.has(color)){
      const tex=document.createElement('canvas');tex.width=tex.height=128;
      const g=tex.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
      grad.addColorStop(0,color);grad.addColorStop(.2,color+'98');grad.addColorStop(.66,color+'20');grad.addColorStop(1,color+'00');
      g.fillStyle=grad;g.fillRect(0,0,128,128);flares.set(color,tex)
    }
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(a,0,1);
    c.drawImage(flares.get(color),x-r,y-r,r*2,r*2);c.restore();
  }
  function line(x,y,X,Y,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function circle(x,y,r,col,w=0){
    c.beginPath();c.arc(x,y,r,0,TAU);if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  function drawLock(x,y,r,col){
    c.save();c.translate(x,y);c.rotate(age*.15);circle(0,0,r+5,'#040f2390',1.6);circle(0,0,r+4,'#eaf8fc78',1);
    c.strokeStyle=col;c.lineWidth=2;
    for(let i=0;i<4;i++){
      c.rotate(PI*.5);c.beginPath();c.arc(0,0,r,-.32,.32);c.stroke();line(r-5,0,r+10,0,col,2);
    }
    c.restore()
  }
  function resolveShock(dt){
    shock=shock.filter(o=>{
      if((o.delay-=dt)>0)return true;
      collapse(o.point,93);blast(o.point,81,true);wave(o.point,183,'#ff6031',.94,true);
      if(o.delay<0)shake=max(shake,3.5);
      return false;
    });
  }
  function wave(point,r,color,duration,flat=false){
    ripples.push({point,r,color,duration,flat,t:0});
    if(ripples.length>26)ripples.shift();
  }
  function waves(dt){
    c.save();c.globalCompositeOperation='lighter';
    for(const w of ripples){
      const f=clamp(w.t/w.duration,0,1),radius=w.r*scale,r=radius*(1-(1-f)**3);
      w.t+=dt;
      const [x,y]=project(w.point);
      c.save();c.translate(x,y);c.scale(1,w.flat?P:.87);
      c.globalAlpha=(1-f)**1.6*(w.flat?.58:.87);
      c.strokeStyle=w.color;
      c.lineWidth=1.2+radius*.032*(1-f);
      for(let j=0;j<4;j++){
        const theta=j*PI/2+.28*sin(j*5+w.r)+f*.49;
        c.beginPath();c.arc(0,0,r,theta,theta+1.29);c.stroke();
      }
      if(!w.flat&&f<.53){
        c.scale(1,.86);c.fillStyle=w.color;c.globalAlpha=.86*(1-f/.53);
        for(let i=0;i<13;i++){
          c.rotate(2.4);const k=.72+.38*sin(i*4.6+w.r);
          const a=r*.58,b=(r+radius*.66)*k;
          c.beginPath();c.moveTo(a,-radius*.028);c.lineTo(b,0);c.lineTo(a,radius*.018);c.fill();
        }
        c.scale(1,.10);flare(0,0,2.15*radius,w.color);
      }
      c.restore();
    }
    ripples=ripples.filter(w=>w.t<w.duration);
    if(s.windup>0&&s.phase===1){
      const [x,y]=project(hero.muzzle('rail')),[u,q]=project(pos(s.railX,s.railY));
      const a=1-s.windup/.65;
      c.globalAlpha=.32+.6*a;
      c.setLineDash([8,9]);line(x,y,u,q,'#83dfff',1.6);c.setLineDash([]);
      flare(x,y,38+98*a,'#49cfff');circle(x,y,4+11*a,'#d4feff');
      for(let i=0;i<3;i++)circle(x,y,14+(16+18*i)*(1-a),'#6edfff',2);
    }
    c.restore();
  }
  function visuals(dt){
    for(const z of rays)z.t+=dt;
    for(const o of pops){
      const [x,y]=project(o.point),q=o.t/o.life;
      c.globalAlpha=1-q;
      if(o.label){
        c.textAlign='center';c.font='700 25px Head';c.lineWidth=4;c.strokeStyle='#0a101e';c.strokeText(o.label,x,y-63*q);
        c.fillStyle='#ffe3a3';c.fillText(o.label,x,y-63*q);
      }else if(o.r>390)circle(x,y,o.r*scale*q,o.tint,5);
      else{flare(x,y,o.r,o.tint,.96);circle(x,y,o.r*.19*(1-q),'#fcffe5')}
      o.t+=dt;
    }
    c.globalAlpha=1;rays=rays.filter(r=>r.t<r.life);pops=pops.filter(o=>o.t<o.life);
  }
  const smokeGeo=new T.InstancedBufferGeometry();
  const square=new T.PlaneGeometry(1,1);
  smokeGeo.setIndex(square.index);
  smokeGeo.setAttribute('position',square.attributes.position);
  smokeGeo.setAttribute('uv',square.attributes.uv);
  const centers=new T.InstancedBufferAttribute(new Float32Array(4*1200),4);
  const cells=new T.InstancedBufferAttribute(new Float32Array(4*1200),4);
  smokeGeo.setAttribute('centerOpacity',centers);smokeGeo.setAttribute('tileSize',cells);
  const plumeTex=new T.CanvasTexture(smokeTexture());
  plumeTex.minFilter=T.LinearFilter;plumeTex.generateMipmaps=false;
  const smokeMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{atlas:{value:plumeTex}},
    vertexShader:`
      attribute vec4 centerOpacity;
      attribute vec4 tileSize;
      varying vec2 vTex;
      varying float opacity;
      void main(){
        vec4 mv=modelViewMatrix*vec4(centerOpacity.xyz,1.0);
        mv.xy+=position.xy*tileSize.zw;
        gl_Position=projectionMatrix*mv;
        vTex=(uv*.96+.02+tileSize.xy)/vec2(16.,3.);
        opacity=centerOpacity.w;
      }
    `,
    fragmentShader:`
      varying vec2 vTex;
      varying float opacity;
      uniform sampler2D atlas;
      void main(){
        vec4 smoke=texture2D(atlas,vTex);
        gl_FragColor=vec4(smoke.rgb,smoke.a*opacity);
      }
    `
  });
  const haze=new T.Mesh(smokeGeo,smokeMat);haze.frustumCulled=false;
  scene.add(haze);
  function plumes(){
    let n=0;
    function emit(p,x,y,z,r,h,frame,id,a){
      centers.setXYZW(n,p.x+x,p.y+y,p.z+z,a);
      cells.setXYZW(n,frame,2-(id%3),r,h);n++;
    }
    for(const obj of smoke){
      const r=obj.r,a=min(1,obj.life*.24),p=obj.point;
      for(let i=0;i<8;i++){
        const q=(age*.34+obj.offset+i/8)%1;
        const size=(1.4+1.85*q)*r;
        emit(p,q*q*88+sin(q*9+obj.offset)*7,(.62+5.4*q)*r,-q*q*47,size,size*.9,14+i%2,i,.67*a*(1-q));
      }
      for(let i=0;i<9;i++){
        const q=(age*1.39+obj.offset+i*.376)%1;
        const dx=sin(i*4+age*2)*r*.55,dz=cos(i*2+obj.offset)*r*.55;
        const size=r*(1.1-.43*q);
        emit(p,dx,(.18+1.6*q)*r,dz,size,size*1.74,5+Math.floor(6*q),i,a*(1-q));
        emit(p,dx+q*q*51,2.91*r*q,dz,3,5,3,i,a*(1-q));
      }
    }
    wreck.fumes(emit);
    smokeGeo.instanceCount=n;
    centers.needsUpdate=cells.needsUpdate=true;
  }
  const shotParts=[new T.CylinderGeometry(1,1,1,8),new T.ConeGeometry(1,1,8),new T.BoxGeometry(),new T.IcosahedronGeometry(1,1)].map((geo,i)=>{
    const material=i===3?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.45});
    const batch=new T.InstancedMesh(geo,material,960);
    batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);return batch;
  });
  const up=v(0,1,0),tint=new T.Color();
  function prepareShots(){
    for(const o of shotParts)o.count=0;
    if(s.phase!==1){trails.clear();return}
    world.shots.forEach((p,i)=>{
      const k=p.kind;
      const shot=backstop.get(i);
      if(shot)backstop.delete(i);
      if(!k){trails.delete(i);return}
      let q=pos(p.x,p.y);
      if(k===5){
        const h=s.sector===1?8:DECK;
        q=pos(p.x,p.y,h+1140*(1-(p.age/(p.age+p.life))**1.52));
      }
      const launch=shot?.kind===k&&p.age<.15?shot:null;
      const fresh=launch||!trails.has(i)||trails.get(i).last>p.age||trails.get(i).kind!==k;
      if(fresh){
        let origin=(launch?.origin||q).clone(),axis;
        if(p.age<.15&&!launch){
          if(k===3)origin=hero.muzzle('gun',p.port);
          if(k===2||k===4){
            const type=k===2?'missile':'torpedo',port=k===2?p.port*5+3:p.port;
            origin=hero.muzzle(type,port);axis=hero.direction(type,port);
            pop(origin,k===2?30:48,k===2?'#ff9922':'#65dfff');
          }
        }
        const data={line:[origin],last:-1,kind:k,origin,axis,base:launch?.base};
        if(axis)data.loft=k===2?.53:min(.43,max(.22,(p.age+p.life)*.8));
        if(k===1&&launch){
          // A projected hostile shot starts at its actual mount and crosses its simulated line at intercept.
          const start=pos(p.x-p.age*p.vx,p.y-p.age*p.vy),velocity=ground(p.vx,p.vy);
          data.crossAt=max(.13,hero.root.position.clone().sub(start).dot(velocity)/max(1,velocity.lengthSq()));
          data.offset=origin.clone().sub(start);
        }
        trails.set(i,data);
      }
      const data=trails.get(i),path=data.line;
      data.last=p.age;
      if(k===3){
        const a=max(0,p.age*p.life*230);
        const weight=p.life/max(.01,p.life+p.age);
        const y=lerp(DECK,data.origin.y,weight);
        q=pos(p.x,p.y+a,y+a/H);
        if(data.base){
          q.x+=(data.origin.x-data.base.x)*weight;
          q.z+=(data.origin.z-data.base.z)*weight;
        }
      }else if((k===2||k===4)&&data.axis){
        const h=min(1,p.age/data.loft);
        const e=h*h*(3-2*h),lift=h*(1-h)*(1-h)*(1+2*h);
        q.lerp(data.origin,1-e).addScaledVector(data.axis,(k===2?536:350)*lift);
      }else if(data.offset&&p.age<data.crossAt)q.addScaledVector(data.offset,1-p.age/data.crossAt);
      const dir=q.clone().sub(path[0]);
      if(dir.length()<.01)dir.set(0,1,0);
      dir.normalize();
      if(!path.length||path[0].distanceTo(q)>2)path.unshift(q);
      if(path.length>(k===2?34:k===4?26:32))path.pop();
      item.quaternion.setFromUnitVectors(up,dir);
      const heavy=k===4,f=heavy?1.54:1;
      function part(n,shade,offset,x,y,z){
        const batch=shotParts[n],j=batch.count++;
        item.position.copy(q).addScaledVector(dir,offset*f);item.scale.set(x*f,y*f,z*f);
        item.updateMatrix();batch.setMatrixAt(j,item.matrix);batch.setColorAt(j,tint.set(shade));
      }
      if(k===5){
        part(0,0x1c3043,0,8,32,8);part(1,0xf75128,21,8,13,8);
        part(2,0xdadbd8,-14,29,11,3);part(2,0xdadbd8,-14,3,11,29);
        part(3,0xff9738,-19,5,8,5);
      }else if(k===2||heavy){
        part(0,heavy?0x426d97:0xeef3fc,0,4,19,4);
        part(1,heavy?0x83fff9:0xff461a,13,4,9,4);
        part(2,0x9baabc,-7,16,7,2);
        part(2,0xc0c7dc,-7,2,7,14);
        part(3,heavy?0x57edff:0xffd898,-13,3.5,7,3.5);
      }else if(k===3)part(3,0xffe28d,0,3,9,3);
      else{part(3,0xff3013,0,8,8,8);part(3,0xfff3ae,0,5,10,5)}
    });
    for(const mesh of shotParts){
      if(!mesh.count)continue;
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  function bombReticles(){
    for(const p of world.shots){
      if(p.kind!==5)continue;
      const pt=pos(p.x,p.y,s.sector===1?8:DECK);
      circle(...project(pt),14+p.life*26,'#fff4a2',1.6)
    }
  }
  function warning(){
    if(!s.boss||!s.threat||s.beam<=0||s.beam>2.2)return;
    const target=pos(s.targetX,s.targetY,s.threat===1?DECK:10);
    const [x,y]=project(target),r=scale*s.radius,progress=clamp(1-s.beam/2.2,0,1);
    const col=s.threat===2?'#ffb64a':'#ff573d';
    c.save();c.translate(x,y);c.scale(1,P);
    circle(0,0,r,col+'32');circle(0,0,r,col,2.3);
    c.setLineDash([11,9]);circle(0,0,r*(1.36-.36*progress),'#fff4da',1.45);c.setLineDash([]);
    c.strokeStyle=col;c.lineWidth=6;c.beginPath();c.arc(0,0,r+6,-PI/2,-PI/2+TAU*progress);c.stroke();
    for(let j=0;j<4;j++){c.rotate(PI/2);line(r-11,0,r+16,0,'#ffe5bc',2)}
    c.restore();
    if(s.threat===3){
      const a=pos(s.targetX,s.targetY);
      c.save();c.translate(...project(a));c.scale(1,P);c.setLineDash([8,7]);circle(0,0,r,col,2);c.restore();
    }
    c.save();c.textAlign='center';c.font='500 15px Mono';const ty=y-r*P-24;
    c.fillStyle='#120e17dc';c.fillRect(x-71,ty-15,142,24);c.fillStyle=col;
    c.fillText(['','STRIKE','DISTRICT','QUAKE'][s.threat]+'  '+s.beam.toFixed(1)+'s',x,ty+2);
    c.restore();
  }
  function gateEffect(){
    const transit=s.gateID&&world.enemies.find(e=>e.kind===5&&e.id===s.gateID);
    if(!(s.gate>0)&&(!transit||transit.age>=1.12))return;
    const [x,y]=project(pos(s.gateX,s.gateY));
    const ignition=s.gate>0?1-s.gate/2.5:1;
    const fade=s.gate>0?1:1-transit.age/1.12;
    const r=scale*(68+255*ignition*ignition);
    c.save();c.translate(x,y);c.rotate(-.4);
    c.globalAlpha=fade;
    const glow=c.createRadialGradient(0,0,0,0,0,r*1.36);
    glow.addColorStop(0,'#0d0719ea');glow.addColorStop(.56,'#190f3599');glow.addColorStop(.71,'#dd86ffbd');glow.addColorStop(1,'#984aff00');
    c.scale(1,.53);c.fillStyle=glow;
    if(s.gate>0)c.fillRect(-r*1.36,-r*1.36,2.72*r,2.72*r);
    for(let i=0;i<5;i++){
      const v=age*(i%2?-1:1)*(1+i*.73)+i*2;
      c.strokeStyle=i%2?'#ffe4ff':'#d18bff';c.lineWidth=i===1?4:1.75;
      c.beginPath();c.arc(0,0,r*(1+i*.074),v,v+3.6);c.stroke();
    }
    c.restore();
    flare(x,y,r*(.72+ignition),'#d78aff',fade*.53);
    if(s.gate>0)bearingMarker(x,y,'WARP','#ffc3fc');
  }
  let cached='';
  function prime(sector,ship,contract){
    const id=sector+'-'+ship+'-'+contract+'-'+strain+'-'+portIndex;
    if(id===cached)return;
    cached=id;
    requestAnimationFrame(()=>{
      if(page!=='brief'||mode!=='map'||id!==cached)return;
      const city=sector===1;
      if(city)selectBeast(strain);
      ships.forEach((a,i)=>a.root.visible=i===ship);
      titan.root.visible=city&&contract!==1;hostile.root.visible=city&&contract!==0;
      district.visible=city;scene.fog=city?zoneFog:null;
      scene.background=city?null:backdrop;
      renderer.shadowMap.enabled=city;
      if(city){metro.region?.(portIndex);metro.update(0,0,0,0,.395)}
      if(renderer.compileAsync)renderer.compileAsync(scene,camera).catch(()=>{});
    });
  }
  function strikePoint(x,y){
    return screen(x,y-(s.sector===1?(DECK-8)*H*scale:0));
  }
  function traceOrdnance(dt){
    const paths=[];
    for(const {line,kind} of trails.values())if(kind!==5)paths.push({path:line,kind});
    tracers.update(rays,paths,dt,prefs.motion&&hero.root.visible&&s.hull>0?hero:null,s.sector===1,s.ship===1||s.ship===4);
    return paths;
  }
  function tacticalStep(dt){
    age=s.elapsed+s.transit;scale=zoom;
    actors(dt,1);
    for(const o of queue)event(o);queue.length=0;
    resolveShock(dt);ripples=[];debrisLoop(dt);shake=0;flash=0;sway=0;
    prepareShots();traceOrdnance(dt);
    rays=rays.filter(r=>(r.t+=dt)<r.life);pops=[];impacts.reset();ink.reset();
  }
  function fight(dt,focus,aim,stick,dive=1,targeting=false){
    age=dive<1?(dive-1)*4:s.elapsed+s.transit;angle+=turning*dt*.66;zoom=lerp(zoom,requested,1-Math.exp(-dt*6));scale=zoom*dive;
    if(s.phase!==1){death+=dt;age+=death}
    const boss=actors(dt,dive);
    for(const o of queue)event(o);queue.length=0;
    resolveShock(dt);prepareShots();
    debrisLoop(dt);
    const tr=prefs.motion?min(8,shake):0;
    c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
    c.fillStyle='#060b15';c.fillRect(0,0,1600,900);
    if(prefs.motion){
      const delta=(s.kickX*cos(angle)-s.kickY/P*sin(angle));
      c.translate(.48*cos(age*53)*tr+Math.sign(delta)*sway,.55*sin(age*42)*tr+.19*sway);
    }
    sway*=Math.exp(-dt*6.8);
    if(s.sector!==1){space(age,false);backdrop.needsUpdate=true}
    plumes();
    impacts.update(dt*.70);
    const paths=traceOrdnance(dt);
    relay.update(dt,age);
    contacts();
    const focusPoint=precision.get(hover?.id||tracked)?.spot;
    lensPass(scene,camera,focusPoint,dt,scale,hero,s.sector,sun);
    c.drawImage(surface,0,0,1600,900);
    ink.flight?.(dt,age,project,scale,rays,paths,null);
    if(hero.root.visible&&cos(hero.root.rotation.y-angle-PI/4)<.27)for(const a of hero.engines)flare(...project(anchor(a)),54,s.ship===1?'#ff8d21':'#2dcfff',.94);
    if(titan.root.visible){
      flare(...project(anchor(titan.core)),63,['#ff6409','#42f5ff','#ff2870'][s.strain],.26+.15*sin(age*5));
      if(s.beam>0&&s.beam<2.2)flare(...project(anchor(titan.mouth)),128,['#ff420d','#55eeff','#ff5061'][s.strain],1-s.beam/2.2);
    }
    if(s.phase===1){gateEffect();relay.draw(age)}
    ink.draw(dt,age,project,scale,s.sector===1);
    if(s.phase===1)warning();
    if(s.phase===1)for(const e of world.enemies){
      if(!e.kind)continue;
      const [x,y]=project(pos(e.x,e.y));
      if(!tracked&&!hover&&e.id===s.lock&&(battery===0||auto||s.direct)){
        const pt=e.kind===4&&titan.root.visible?anchor(titan.core):pos(e.x,e.y);
        drawLock(...project(pt),e.kind===4?46:33,focus?'#ffeb9d':'#effbff');
      }
      if(e.kind!==4&&e.hp<e.armor&&e.id!==tracked&&e.id!==hover?.id){
        const top=y-e.size*.45*scale;
        c.fillStyle='#0b0b17';c.fillRect(x-26,top,52,5);c.fillStyle='#ff4a35';c.fillRect(x-26,top,e.hp/e.armor*52,4);
      }
    }
    if(s.phase===1)bombReticles();
    visuals(dt);waves(dt);
    if(dive===1&&s.phase===1){
      if(boss)bearingMarker(...project(pos(boss.x,boss.y)),boss.incoming?'INBOUND':'TARGET','#ff805a');
      if(free||returning>.025)bearingMarker(...project(hero.root.position),'H / SHIP','#84f9ff');
      for(let i=inbound.length-1;i>=0;i--){
        const {e,id,count,time}=inbound[i];
        if(!e.incoming||e.id!==id||!e.kind||age-time>5){inbound.splice(i,1);continue}
        bearingMarker(...project(pos(e.x,e.y)),e.kind===5?'CRUISER':'+'+count,'#ffaf71');
      }
    }
    if(!targeting&&dive===1&&s.phase===1)markHUD();
    hitReadout.draw(dt);
    if(targeting&&aim){
      const [x,y]=strikePoint(aim.x,aim.y);
      c.save();c.setLineDash([8,5]);c.strokeStyle='#ffdaa8';c.lineWidth=2;
      for(let n=-2;n<=2;n++){
        const pt=pos(x+98*n,y+25.48*n,s.sector===1?8:DECK);
        const [u,w]=project(pt);
        c.beginPath();c.ellipse(u,w,142*scale,142*.55*scale,0,0,TAU);c.stroke();
      }
      c.restore()
    }
    if(aim){circle(aim.x,aim.y,17,'#ebfaffd9',1.4);for(const j of [-1,1]){line(aim.x+j*10,aim.y,aim.x+j*23,aim.y,'white',1.5);line(aim.x,aim.y+j*10,aim.x,aim.y+j*23,'white',1.5)}}
    if(stick){circle(stick.ox,stick.oy,66,'#bfe8ff80',2);circle(stick.x,stick.y,28,'#ecf7ffad')}
    if(flash>0){
      const g=c.createRadialGradient(800,450,310,800,450,940);
      g.addColorStop(0,'#ff331100');g.addColorStop(1,'#ff290c');c.globalAlpha=flash;c.fillStyle=g;c.fillRect(0,0,1600,900);c.globalAlpha=1;
    }
    flash=max(0,flash-1.64*dt);shake=max(0,shake-dt*19);
  }
  const sky=makeGlobe(images);
  const stars=Array.from({length:736},()=>[random()*1600,random()*900,random(),random()*6.28]);
  function space(t,front){
    const vx=front?0:cos(angle)*(cx-800)-sin(angle)*(cy-450)/P;
    const vy=front?0:sin(angle)*(cx-800)*P+cos(angle)*(cy-450);
    const g=c.createRadialGradient(1270,260,0,1100,300,1080);
    g.addColorStop(0,'#30313c');g.addColorStop(.5,'#141621');g.addColorStop(1,'#07080d');
    c.fillStyle=g;c.fillRect(0,0,1600,900);
    for(const [x,y,k,r] of stars){
      c.globalAlpha=(.68+.25*sin(r+t*1.5))*k;
      c.fillStyle='#c6e5ff';c.fillRect((x+3200-(t*2+vx*.069)*k)%1600,(y+1800-vy*.075*k)%900,1+k*1.4,1+k*1.4);
    }
    c.globalAlpha=1;
    if(front)sky.draw(c,1600,900,115+t*.12,10,2270,1970,2790,t);
    else{
      const r=s.sector===2?4220:1950;
      sky.draw(c,1600,900,(s.sector===2?158:98)+t*.14+vx*.004,7-vy*.008,r,(s.sector===2?1440:1520)-vx*.036,r+(s.sector===2?-5:147)-vy*.086,t);
      if(s.sector===2){
        const wash=c.createLinearGradient(0,0,240,900);
        wash.addColorStop(0,'#bcc6da48');wash.addColorStop(.47,'#49576e18');wash.addColorStop(1,'#161a320c');
        c.fillStyle=wash;c.fillRect(0,0,1600,900);
      }
      c.fillStyle=s.sector===2?'#0b0e1c40':'#120d1664';c.fillRect(0,0,1600,900);
      if(s.sector===3){
        flare(1289,235,559,'#922341',.73);
        const q=c.createRadialGradient(1289,235,13,1289,235,135);
        q.addColorStop(0,'#0a0411');q.addColorStop(.53,'#0b0312');q.addColorStop(.6,'#ffb27c');q.addColorStop(.73,'#f44d337c');q.addColorStop(1,'#ff4f1100');
        c.fillStyle=q;c.fillRect(1100,33,374,405);
      }
    }
  }
  const showcase=new T.Scene(),photo=new T.PerspectiveCamera(35,16/9,1,3600);
  const soft=new T.HemisphereLight(0xe0efff,0x697da1,1.42),key=new T.DirectionalLight(0xffe7c9,2.32);
  key.position.set(-3,6,3);const kick=new T.DirectionalLight(0xff8e44,2.7);kick.position.set(-4,2,-5);
  const blue=new T.DirectionalLight(0xa6cfef,1.24);blue.position.set(3,2,-4);
  showcase.add(soft,key,kick,blue);
  const catalog=ships.map(a=>a.root.clone(true));catalog.forEach(v=>showcase.add(v));
  const inspect=new T.OrthographicCamera(-409,409,159,-159,1,3500);
  const escortScene=new T.Group();showcase.add(escortScene);
  const escortMat=new T.MeshStandardMaterial({color:0xdce3ef,flatShading:true});
  const burning=new T.MeshBasicMaterial({color:0x57edff});
  for(let i=0;i<6;i++){
    const craft=new T.Group();
    for(const [w,h,d,o] of [[8,6,28,0],[26,2,14,-3],[4,3,12,-12]]){
      const x=new T.Mesh(new T.OctahedronGeometry(1),o<-8?burning:escortMat);
      x.scale.set(w*.5,h*.5,d*.5);x.position.z=o;craft.add(x);
    }
    escortScene.add(craft);
  }
  let inspectYaw=-.82;
  function preview(){
    const thumbs=[...document.querySelectorAll('.hullPreview')];
    if(!thumbs.length)return;
    escortScene.visible=false;
    inspect.position.set(0,480,820);inspect.lookAt(0,0,0);
    for(let j=0;j<thumbs.length;j++){
      const k=Number(thumbs[j].dataset.value);
      catalog.forEach((a,i)=>a.visible=i===k);
      catalog[k].position.set(0,-6,0);catalog[k].rotation.set(0,2.11,0);
      renderer.render(showcase,inspect);
      thumbs[j].getContext('2d').drawImage(surface,0,0,thumbs[j].width,thumbs[j].height);
    }
  }
  function title(t){
    if(!prefs.motion)t=0;
    c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
    space(t,true);
    flare(966,331,276,'#ff7325',.86);
    flare(966,331,112,'#ffd692',.92);
    flare(953,327,59,'#ffedaa');
    c.save();c.translate(956,327);c.scale(4,.17);flare(0,0,137,'#ff935a',.74);c.restore();
    photo.position.set(0,344+9*sin(t*.2),725).multiplyScalar(world.p.selected>=3?1.26:1.235);photo.lookAt(0,0,0);
    photo.setViewOffset(1600,900,-314,3,1600,900);
    const id=world.p.selected,obj=catalog[id];
    catalog.forEach((a,i)=>a.visible=i===id);
    obj.position.set(0,-5+sin(t*.72)*3,0);
    obj.rotation.set(.02,inspectYaw+.037*sin(.29*t),-.066,'YXZ');
    escortScene.visible=true;
    escortScene.children.forEach((g,i)=>{
      const k=i%3;
      g.position.set((i<3?105:-147)+k*41+sin(t*.46)*15,(i<3?-116:72)+k*15+cos(t*.51)*3,(i<3?98:-250)-k*27);
      g.rotation.set(.16,-.81,i<3?.25:-.35);
    });
    renderer.render(showcase,photo);
    c.drawImage(surface,0,0,1600,900);
    const tint=c.createLinearGradient(230,0,895,0);tint.addColorStop(0,'#02071688');tint.addColorStop(1,'#03091700');
    c.fillStyle=tint;c.fillRect(0,0,1600,900);
    for(let i=0;i<91;i++){
      const [x,y,k,r]=stars[i];const a=(x+3*t*k)%1600,b=(y+1800-t*19*k%900)%900;
      if(a<530)continue;
      c.globalAlpha=.47+.37*cos(r+t*1.6);flare(a,b,k*9,'#ff510c',.8);line(a,b,a+k*6,b-k*4,'#ffb85e',k*2)
    }
    c.globalAlpha=1;
    const shade=c.createLinearGradient(0,735,0,900);
    shade.addColorStop(0,'#03061000');shade.addColorStop(1,'#02050dbb');
    c.fillStyle=shade;c.fillRect(0,0,1600,900);
  }
  return {
    flightPose:()=>({yaw:hero.root.rotation.y,heading:titan.root.rotation.y,stamp,angle,requested,roll,pitch,zoom,fall,free,freeX,freeY,returning,framing,cx,cy,gunPin,tracked,weakTrack}),
    poseLoad:data=>{
      if(!data||!Number.isFinite(data.freeX))return;
      hero.root.rotation.y=data.yaw;titan.root.rotation.y=data.heading;
      ({stamp,angle,requested,roll,pitch,zoom,fall,free,freeX,freeY,returning,framing,cx,cy,gunPin,tracked,weakTrack}=data);
      if(tracked)world.sight(tracked,weakTrack);
    },
    citySave:()=>({lots:metro.snapshot(),scenery:metro.scenerySave?.(),sites:damageSites.map(site=>site.slice())}),
    cityLoad:data=>{
      metro.restore(data.lots||data);metro.sceneryLoad?.(data.scenery);
      if(Array.isArray(data.sites))for(const site of data.sites)if(Array.isArray(site)&&site.length===2&&site.every(Number.isFinite))damageSites.push(site);
    },blueprint:(...args)=>(engineer??=makeSchematics(T,renderer,ships)).draw(...args),title,resize,preview,tacticalStep,strikePoint,damageSites,reset:setup,fight,impact,burst:(x,y,r)=>blast(pos(x,y),r,true),screen,steer,
    dryDock:(...args)=>(yard??=buildDock(T,renderer,ships))(...args),prime,lossDuration,transition:(v,t)=>ink.transition?.(v,t),pan,follow,free:()=>free,projectTarget:(x,y)=>project(pos(x,y)),
    beforeDamage:hitReadout.before,afterDamage:hitReadout.after,sight,clearMark,hasPin:()=>gunPin&&tracked&&tracked===s.lock,corePoint:id=>{const m=precision.get(id);return m?[m.u,m.w]:null},
    event:enqueue,fireControl,magnify:v=>requested=clamp(requested+v,.38,1.35),zoom:()=>max(.38,zoom*framing),turn:v=>turning=v,rotate:v=>angle+=v,
    inspect:v=>inspectYaw+=v,resetAngle:()=>{follow();angle=0;requested=BASE;inspectYaw=-.82},angle:()=>angle};
}
