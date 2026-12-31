function makeInk(c,prefs={}){
  const {cos,sin,PI,min,max,floor,exp}=Math,TAU=2*PI;
  const colors={
    cannon:['#f5661c','#ffcf68','#fff7de'],
    rail:['#068dff','#54efff','#f4ffff'],
    ion:['#7359ff','#e2a7ff','#fff4ff'],
    beam:['#e52814','#ff8939','#fff5b0'],
    torpedo:['#0960ad','#72f3ff','#fcffff'],
    missile:['#e84313','#ffa53b','#fff7ba'],
    bomb:['#ce3215','#ff903a','#fff3b4'],
    ruin:['#442f2a','#eab478','#ffe5a5'],
    kill:['#cb3518','#ffb33c','#ffeabe'],
    breakup:['#9d201c','#ff9b30','#ffffd4'],
    quake:['#603a2d','#ffc87e','#fff7d8']
  };
  const live=[],muzzles=[];
  let seed=3799,tracks=new WeakMap(),history=[],prior=[];
  const angles={rail:0,beam:0},jets=[];
  const full=()=>prefs.motion!==false;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ash=Array.from({length:62},()=>({
    x:rand()*1770,y:rand()*1020,k:rand()*TAU,depth:.22+rand()**3,spin:rand()*7
  }));
  const smokePaper=smokeTexture(1);
  function billow(row,t,w,h,opacity){
    const frame=min(15,max(0,floor(t*16)));
    c.globalAlpha=min(1,max(0,opacity));
    c.drawImage(smokePaper,144*frame,144*row,144,144,-w/2,-h/2,w,h);
  }
  const shard=new Path2D('M-1 -.1L-.56 -.89L.53 -.72L1 .26L.46 .77L-.66 .53Z');
  const chip=new Path2D('M-1 -.1L-.56 -.89L.53 -.72L.15 -.11L-.61 .12Z');
  function hit(point,radius,kind){
    if(!point?.isVector3||![point.x,point.y,point.z,radius].every(Number.isFinite))return;
    if(kind==='cannon'&&radius>100)kind='torpedo';
    const ruin=kind==='ruin'||kind==='quake',grand=kind==='breakup';
    const r=max(7,min(radius,186)),merge=ruin?76:kind==='cannon'?46:23;
    for(let i=live.length-1;i>=0;i--){
      const f=live[i];
      if(f.t>(ruin?.13:.051))break;
      if(f.kind===kind&&point.distanceToSquared(f.p)<merge*merge){f.r=max(r,f.r);return}
    }
    if(live.length>=36){
      const k=live.findIndex(f=>f.t>.85||f.r<23||f.ruin);
      live.splice(k<0?0:k,1);
    }
    const bits=Array.from({length:grand?16:ruin?10:r<28?4:r<65?7:10},()=>({
      k:rand(),v:.37+rand()*.68,drift:rand()-.5,spread:rand()-.5,roll:rand()*6.28
    }));
    live.push({p:point.clone(),r,kind,ruin,grand,bits,phase:rand()*TAU,t:0,dir:null,
      life:grand?2.77:ruin?1.86:kind==='bomb'?1.57:r<32?.59:1.12});
  }
  const splinter=new Path2D('M0 0Q19 -3 38 -7L31 -4L57 -6L49 -5L101 -8L54 -1L66 1L27 1L8 4L16 1Z M65 -9L88 -10L75 -8Z M39 5L58 2L47 5Z');
  const split=new Path2D('M0 0Q22 -12 59 -16L40 -11Q60 -14 85 -10L69 -11L108 -2Q58 -12 49 -6L60 -6Q23 -8 0 0 M23 -15Q48 -23 76 -16L45 -17Z');
  function imprint(shape,col,opacity=1){
    c.globalAlpha=min(1,max(0,opacity));c.fillStyle=col;c.fill(shape);
  }
  // The force front is supplied by the refraction pass. Paint only material at the wound.
  function light(x,y,r,col,a){
    if(r<.3||a<.01)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fffbde');g.addColorStop(.18,col);g.addColorStop(.55,col+'48');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.globalAlpha=min(1,a);c.fillRect(x-r,y-r,2*r,2*r);
  }
  const lick=new Path2D('M-14 4Q-20 -3 -15 -12Q-14 -5 -9 -7Q-6 -9 -9 -17Q-14 -26 -3 -34Q-9 -22 0 -22C9 -23 8 -41 5 -45C17 -31 6 -17 10 -14Q16 -16 16 -23Q22 -13 13 3Q-2 10 -14 4M-13 -30Q-14 -38 -8 -40Q-10 -33 -13 -30');
  function contact(f,r,detail){
    const {kind,phase,t}=f,q=t/f.life;
    const heavy=kind==='rail'||kind==='beam',fire=!f.ruin&&kind!=='ion';
    const hot=heavy?'#fff3c8':'#ffc257',shade=heavy?'#ffcd68':'#ff731e';
    const strength=1-exp(-q*7);
    if((f.ruin||f.grand||kind==='bomb'||kind==='kill')&&q>.04){
      const count=f.grand?6:f.ruin?5:3;
      for(let i=0;i<count;i+=detail===3?2:1){
        const p=f.bits[i%f.bits.length],side=i%2?-1:1;
        const u=(q-.043*i)/(1-.043*i);
        if(u<0)continue;
        const age=1-exp(-u*13),sweep=u*u*(.68+p.k*.83);
        const w=r*(.59+p.v)*(.33+.83*age+.32*u);
        const low=f.ruin&&i<4;
        const x=r*(side*age*(low?.54+i*.26:.16+.32*i)+sweep);
        const y=r*(p.spread*.48*age-u*(low?.26:.91+p.v*.36));
        const alpha=(f.ruin?.72:.78)*min(1,u*11,(1-u)*2.24);
        c.save();c.translate(x,y);c.rotate(p.spread*.41+side*.63*u);
        c.scale(side,1);
        billow(f.ruin?1:0,u,w*(1+sweep*.47),w*(low?.54:.98)*(1-.14*u),alpha);
        if(detail===1&&i%2===0){
          c.translate(w*.37,w*(u*.21-.23));c.rotate(.3-u);
          billow(f.ruin?1:0,u*.67,w*(.4+.3*age),w*.48,alpha*.58);
        }
        c.restore();
      }
    }
    if(!f.ruin&&t<.19){
      const f0=1-t/.19,span=min(heavy?52:28,max(6,r*(heavy?.82:.55)));
      c.save();c.globalCompositeOperation='lighter';
      light(0,0,span*(.81+.53*strength),shade,f0*.88);
      if(t<.093){
        const a=1-t/.093;
        light(0,0,span*.58,hot,a);
        c.scale(1,.24);light(0,0,span*1.21,hot,a*.67);
      }
      c.restore();
    }
    if(fire&&r>=14&&q<.64&&t>.037){
      const gain=min(1,(t-.037)*15,(.64-q)*3.2);
      const count=f.grand?4:r>=40?2:1;
      c.save();
      for(let j=0;j<count;j++){
        const b=f.bits[j],k=floor(t*22),pulse=sin(k*2.6+phase+j);
        const x=r*.56*b.drift*strength,y=r*.19*b.spread*strength;
        const h=min(43,r*.65)*(.69+b.v*.32)*(.96-.64*q);
        light(x,y-h*.16,h*1.03,'#ff6414',gain*.62);
        c.save();c.translate(x,y);c.rotate(pulse*.24+b.spread*.54);
        c.scale((j%2?-.018:.018)*h,h*.017*(1+.19*pulse));
        imprint(lick,'#cd3510',gain*.93);
        c.scale(.79,.81);imprint(lick,'#ff8e10',gain*.98);
        c.scale(.63,.65);imprint(lick,'#ffed99',gain);c.restore();
      }
      c.restore();
    }
    if(!full())return;
    const solid=f.ruin||f.grand||kind==='bomb';
    const size=min(r,84);
    for(let i=0;i<f.bits.length;i+=detail){
      const b=f.bits[i],u=t/(solid?.52+b.v*.94:.15+b.v*.3);
      if(u>=1)continue;
      const side=i%2?-1:1,theta=f.dir+side*(.17+.71*b.k);
      const vx=solid?b.spread*4.03:cos(theta)*(1.41+b.k);
      const vy=solid?-1.72*b.v:sin(theta)*(.63+b.k);
      const age=1-exp(-2.9*u),x=size*(vx*age+.49*u*u),y=size*(vy*age+(solid?1.99:.51)*u*u);
      const fade=min(1,(1-u)*2.14,t*32);
      if(solid&&i%3!==1){
        if(!f.grand&&y>r*.21)continue;
        const h=size*.077*b.v,rot=b.roll+u*(8+11*b.k);
        c.save();c.translate(x,y);c.rotate(rot);c.scale(h,h*(.39+.53*Math.abs(cos(rot))));
        imprint(shard,'#201f25',fade);imprint(chip,i%2?'#756d63':'#907f72',fade);
        c.restore();
      }else{
        const a=Math.atan2(2.9*vy*(1-age)+u,2.9*vx*(1-age)+u);
        const length=min(12,1.27+size*.23)*(1-u*.82)*b.v;
        dash(x,y,a+PI,length,1.04+.68*b.k,i%3?'#ffcb81':'#fc8131',fade*.87);
      }
    }
  }
  function air(age){
    const breeze=age*45+21*sin(age*.64),gust=.5+.5*sin(age*1.41+.43*sin(age*3.2));
    for(let i=0;i<ash.length;i++){
      const p=ash[i],k=age*p.spin+p.k;
      const hot=i%9===2,size=(hot?1.86:1.04)+p.depth*2.03;
      const x=(p.x+breeze*p.depth+38*sin(k*.35)+gust*24*p.depth+1770)%1770-85;
      const v=hot?-27-13*p.depth:32+25*p.depth;
      const y=((p.y+v*age+18*cos(k*.59))%1020+1020)%1020-60;
      c.globalAlpha=(.3+.35*p.depth)*(.69+.31*cos(k));
      if(hot){
        c.fillStyle='#ff602455';
        c.beginPath();c.moveTo(x-size*(2+gust*2),y+size*1.9);c.lineTo(x+size*.71,y-size*.62);
        c.lineTo(x+size*.37,y+size*.5);c.fill();
      }
      c.fillStyle=hot?'#ffbc62':i%3?'#d7d8d2':'#242433';
      const dx=size*cos(k*.89),dy=size*sin(k*.91);
      c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x+size*.48,y-size*.68);
      c.lineTo(x+dx,y+dy);c.lineTo(x-size*.44,y+size*.34);c.fill();
    }
  }
  const blade=new Path2D('M0 0 Q24 -5 43 -4 L34 -7 Q59 -3 100 0 L42 3 L51 1 Q19 3 0 0');
  const crescent=new Path2D('M-49 31 Q-32 -11 11 -9 Q-11 -8 -23 0 Q9 -10 42 3 Q23 -2 16 0 Q43 6 55 26 Q29 3 6 4 Q-27 2 -49 31');
  const slip=new Path2D('M0 0 Q17 -21 55 -20 L34 -17 Q66 -21 100 -9 Q70 -15 38 -11 L47 -15 Q17 -13 0 0 M28 -6 Q53 -17 91 -8 L66 -8 L76 -7 Q52 -10 28 -6');
  const flashJet=new Path2D('M-4 2 L8 -8 L2 -21 Q24 -3 42 -14 L33 -9 Q56 -6 91 -12 L70 -7 L115 -3 L81 2 L88 5 Q48 4 24 11 L51 18 Q32 17 2 9 Z');
  const saturate=v=>min(1,max(0,v));
  function dash(x,y,heading,length,width,color,alpha){
    if(width<.18||alpha<.016)return;
    c.save();c.translate(x,y);c.rotate(heading);c.scale(length*.01,width*.1);
    c.globalAlpha=min(1,alpha);c.fillStyle=color;c.fill(blade);c.restore();
  }
  function direction(x,y,f){
    if(f.ruin||f.quake||f.kind==='bomb')return -PI/2;
    if(f.kind==='rail'||f.kind==='beam')return angles[f.kind];
    let d=150**2,best=sin(f.phase)*.75;
    for(const layer of [history,prior])for(const p of layer){
      const q=(p.x-x)**2+(p.y-y)**2;
      if(q<d){d=q;best=p.angle}
    }
    return best;
  }
  function bridgeContact(f,x,y,project,scale){
    const kind=f.kind==='missile'?2:f.kind==='torpedo'?4:f.kind==='cannon'?3:0;
    if(!kind||f.t>=.092||!full())return;
    if(!f.t&&!f.tail){
      // The simulation retires a round on entering the collision volume. Carry its last visible
      // trail to the actual impact without stealing a trail from a round still in flight.
      let near=180*180;
      for(const p of prior){
        if(p.kind!==kind||p.used||history.some(o=>o.path===p.path))continue;
        const d=p.head.distanceToSquared(f.p);
        if(d<near){near=d;f.tail=p}
      }
      if(f.tail)f.tail.used=true;
    }
    if(!f.tail)return;
    const [u,v]=project(f.tail.head),dx=x-u,dy=y-v,length=Math.hypot(dx,dy);
    if(length<2.4||length>min(150,183*scale))return;
    f.dir=Math.atan2(dy,dx);
    const fade=(1-f.t/.092)**1.45;
    const width=min(6,max(1.7,(kind===4?10:7)*scale));
    dash(u-x,v-y,f.dir,length,width*1.96,colors[f.kind][1],fade*.84);
    dash(u-x,v-y,f.dir,length,width,colors[f.kind][2],fade);
  }
  function energy(ray,project,scale){
    const {kind,from,to,t,life,width}=ray;
    if(!kind||!from||!to)return;
    const [x,y]=project(from),[X,Y]=project(to);
    const l=Math.hypot(X-x,Y-y),q=saturate(t/life);
    if(l<27||q>=1)return;
    const heading=Math.atan2(Y-y,X-x);
    const heavy=width>=18,arc=kind===2;
    const palette=width>34?colors.beam:arc||ray.color==='#b27bff'?colors.ion:colors.rail;
    if(heavy)angles[width>34?'beam':'rail']=heading;
    else if(arc)history.push({x:X,y:Y,angle:heading});
    c.save();c.translate(x,y);c.rotate(heading);
    const radius=max(1,width*scale),fade=(1-q)**1.26;
    if(arc){
      const frame=floor(t*18);
      for(let j=1;j<=3;j++){
        const a=j*.237*l,w=min(64,l*.19),side=j%2?-1:1;
        c.beginPath();c.moveTo(a,0);c.lineTo(a+w*.37,w*.29*side);
        c.lineTo(a+w*.18,w*.38*side);c.lineTo(a+w,w*side*(.64+.22*cos(j+frame*5)));
        c.strokeStyle=palette[1];c.lineWidth=1.7;c.globalAlpha=fade;c.stroke();
      }
    }else if(heavy){
      const step=floor(t*20);
      const major=width>34;
      const core=major?'#99151c':'#082557';
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        c.translate(0,radius*.1);
        c.scale(min(1.6,radius*.089),min(1.65,radius*.067));
        imprint(jetStroke,core,fade*.89);
        c.scale(.94,.82);imprint(jetStroke,palette[0],fade);
        c.scale(.94,.57);imprint(jetStroke,palette[2],fade);
        c.restore();
        const speed=q*2.19;
        for(let j=0;j<4;j++){
          const u=(speed+j*.25+side*.03+1)%1,k=sin(u*PI);
          const b=(.76+.62*sin(j*31+step*.4))*radius;
          const y=side*b*k;
          c.save();c.translate(u*l,y);c.scale(min(.0031*l,.01*l*(1-u)),side*radius*.084*k);
          const shape=j%2?split:splinter;
          imprint(shape,core,fade*.74);
          c.scale(.96,.78);imprint(shape,palette[1],fade);
          c.scale(.92,.72);imprint(shape,palette[2],fade);
          c.restore();
        }
      }
      c.globalCompositeOperation='lighter';
      for(let i=0;i<13;i++){
        const phase=(i*.61803+q*1.44)%1;
        const u=phase*l,len=min(l-u,64+172*sin(i*12.7)**2);
        const factor=sin(phase*PI)*(i%2?-1:1);
        const v=factor*radius*(1.14+1.88*sin(i*54.12)**2);
        dash(u,v,0,len,1.09+1.73*(1-q),i%4?palette[1]:palette[2],fade*.84);
      }
    }else if(width>=4){
      dash(0,3+radius*.9,0,l*.85,1.6,ray.color,fade*.8);
    }
    c.restore();
  }
  function muzzleFlash(origin,target,kind=0){
    if(!origin?.isVector3||!target?.isVector3||!Number.isFinite(target.x)||!Number.isFinite(target.z))return;
    if(muzzles.some(o=>o.t<.078&&o.kind===kind&&o.p.distanceToSquared(origin)<(kind===3?1444:289)))return;
    if(muzzles.length>=24)muzzles.shift();
    muzzles.push({p:origin.clone(),target:target.clone(),kind,t:0,phase:rand()*TAU});
  }
  const rocket=new Path2D('M1 0L-24 -5L-18 -2L-52 -6L-41 -3L-94 0L-42 2L-60 5L-25 3L-30 6Z');
  const jetStroke=new Path2D('M-2 2Q2 -4 13 -7L9 -11L25 -8Q52 -26 79 -19L53 -11L95 -9Q112 -5 139 0Q103 3 94 6L113 9L78 9Q65 14 41 12L63 21Q29 20 13 8L2 8Z M42 -20L69 -23L54 -19 M108 -6L135 -5L113 -3');
  const blastFan=new Path2D('M1 1Q8 -5 17 -8L10 -29L23 -22Q37 -42 68 -43L46 -33Q70 -35 92 -25Q60 -25 52 -17Q88 -22 108 -8Q66 -17 40 -4L38 -11Q22 2 1 1');
  function launches(dt,project,scale){
    for(let i=muzzles.length-1;i>=0;i--){
      const o=muzzles[i],shell=o.kind===3,rail=o.kind===5,small=o.kind===0||o.kind===1;
      const life=shell?.92:small?.22:.42;
      if(o.t>=life){muzzles.splice(i,1);continue}
      const [x,y]=project(o.p),[u,v]=project(o.target);
      const q=o.t/life,angle=Math.atan2(v-y,u-x);
      const f=o.t/(shell?.195:rail?.18:small?.089:.12),fade=saturate(1-f*f);
      const k=min(1.37,scale)*(shell?1.12:rail?1.44:o.kind===1?.51:o.kind===0?.32:.54);
      const color=rail||o.kind===4?colors.rail:o.kind===1?colors.missile:colors.cannon;
      o.t+=dt;
      c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
      if(fade>0){
        const frame=floor(f*6),shape=frame%2?flashJet:jetStroke;
        const span=1.14+.24*cos(frame*2.4+o.phase)-.44*f;
        c.save();c.scale(span,1.31-f*.74);
        light(12,0,46,color[0],fade*.91);
        imprint(shape,color[0],fade);c.scale(.94,.79);imprint(shape,color[1],fade);
        c.scale(.88,.73);imprint(shape,color[2],fade);
        c.restore();
        if(shell||rail)for(const s of [-1,1]){
          c.save();c.scale(.78-f*.21,s*(.74+.42*f));c.rotate(.06*sin(o.phase+frame));
          imprint(blastFan,color[0],fade*.94);c.scale(.95,.89);imprint(blastFan,color[1],fade*.97);
          c.scale(.88,.84);imprint(blastFan,color[2],fade*.86);c.restore();
        }
      }
      if(shell&&q>.037){
        const open=1-exp(-q*9),opacity=min(1,q*9,(1-q)*1.72);
        for(const side of [-1,1]){
          c.save();c.translate(16+open*31-47*q,side*(17+open*29+q*18));
          c.rotate(side*(.29+.99*q));c.scale(1,side);
          const w=39+open*49+42*q;
          billow(1,q,w,w*.76,opacity*.78);
          c.translate(w*.13,w*.22);
          billow(2,q*.84,w*.81,w*.41,opacity*.22);
          c.restore();
        }
      }
      c.restore();
    }
  }
  function projectile(o,time,project,scale){
    const {path,kind}=o;
    if(!path||path.length<2)return;
    const [x,y]=project(path[0]);
    if(x< -250||y< -250||x>1850||y>1150)return;
    const [u,v]=project(path[min(2,path.length-1)]);
    const heading=Math.atan2(y-v,x-u);
    const missile=kind===2,heavy=kind===4,shell=kind===3;
    let birth=tracks.get(path);
    if(birth===undefined){
      birth=time;tracks.set(path,time);
    }
    // Anchor the exhaust behind the actual warhead. Leave the fins and nose visible.
    c.save();c.translate(x,y);c.rotate(heading);c.scale(scale,scale);
    if(shell){
      c.scale(.91,.61);
      imprint(rocket,'#74202a',.88);c.scale(.95,.75);
      imprint(rocket,'#ff8d18');c.scale(.88,.7);imprint(rocket,'#fff4b5');

    }else if(missile||heavy){
      const shade=heavy?colors.torpedo:colors.missile;
      c.translate(heavy?-23:-14,0);c.scale((heavy?.87:.34)*(1+.14*sin(floor(time*24)*3.7)),heavy?.72:.32);
      imprint(rocket,shade[0],.82);c.scale(.92,.72);imprint(rocket,shade[1]);c.scale(.86,.56);imprint(rocket,shade[2]);
    }else if(kind===1){
      c.scale(.71,.63);
      imprint(rocket,'#fe2716',.95);c.scale(.64,.51);imprint(rocket,'#ffd7a4');
    }
    c.restore();
    if(kind!==1)history.push({x,y,angle:heading,kind,head:path[0],path});
    if(missile||heavy){
      const flash=(time-birth)*6;
      if(flash<1){
        dash(u,v,heading+PI,scale*(heavy?84:30),(heavy?8:4.5)*(1-flash),heavy?'#6aeaff':'#ffcc92',1-flash);
      }
    }
  }
  function flight(dt,age,project,scale,rays,paths,hero){
    if(!full()){muzzles.length=history.length=prior.length=jets.length=0;return}
    const recycle=prior;prior=history;history=recycle;
    history.length=0;
    c.save();
    for(const ray of rays)energy(ray,project,scale);
    for(const shot of paths)projectile(shot,age,project,scale);
    launches(dt,project,scale);
    const center=hero?.root&&project(hero.root.position);
    if(center&&hero.engines)for(let j=0;j<hero.engines.length;j++){
      const e=hero.engines[j],p=e.getWorldPosition(e.position.clone());
      const path=jets[j]??=[];
      if(path.length&&age<path[0].age)path.length=0;
      if(dt>0&&(!path.length||age-path[0].age>=1/30)){
        path.unshift({p,age});
        while(path.length>23||age-path[path.length-1].age>.72)path.pop();
      }
      if(path.length<3)continue;
      const [x,y]=project(p),[u,v]=project(path[path.length-1].p);
      const span=Math.hypot(u-x,v-y);
      if(span<18||span>340||(x-center[0])*(u-x)+(y-center[1])*(v-y)<0)continue;
      const [mx,my]=project(path[floor(path.length/2)].p);
      const w=(1.6+j%2)*scale*2.4,d=(u-x)/span*w,h=(v-y)/span*w;
      c.fillStyle='#d0ecff';c.globalAlpha=min(.39,span*.0041);
      c.beginPath();c.moveTo(x-h,y+d);c.quadraticCurveTo(mx-h*.54,my+d*.54,u,v);
      c.quadraticCurveTo(mx+h*.6,my-d*.6,x+h,y-d);c.fill();
    }
    c.restore();
  }
  function transition(progress,t){
    if(!full()||progress<.29||progress>=1)return;
    const k=(progress-.29)/.71,force=sin(k*PI)**1.4;
    c.save();c.translate(800,450);
    for(let i=0;i<96;i++){
      const a=TAU*i*.61803+.07*sin(i*8.77),q=(k*k*3.28+i*.2137)%1;
      const x=cos(a)*1.53,y=sin(a),dist=137+q*491;
      const width=.91+sin(i*.75)**4*6.8;
      const opacity=force*sin(q*PI)*(.25+width*.065);
      const aim=Math.atan2(y,x),length=106+q*553;
      if(i%3===1){
        dash(x*dist,y*dist,aim,length,width*4.6,'#1c4473',opacity*.38);
        dash(x*dist-7*sin(a),y*dist+7*cos(a),aim,length*.88,width*.48,'#f7faff',opacity*.85);
      }
      dash(x*dist,y*dist,aim,length,width,'#effbff',opacity);
    }
    for(let i=0;i<23;i++){
      const a=TAU*i*.61803+sin(i*14.5)*.21;
      const q=(k*k*2.68+i*.1743)%1,r=190+q*531;
      const x=cos(a)*1.56,y=sin(a);
      c.save();c.translate(x*r,y*r);c.rotate(Math.atan2(y,x)-.1*sin(i));
      const mix=sin(i*14.38)**2;
      c.globalAlpha=.43*force*sin(q*PI);c.fillStyle='#edfaff';
      c.scale(r*(.0063+.004*mix),r*(i%2?-.0018:.0023)*(.69+mix));
      c.fill(slip);
      c.restore();
    }
    c.restore();
  }
  function draw(dt,age,project,scale,city){
    if(!city&&!live.length)return;
    c.save();c.globalCompositeOperation='source-over';
    if(city&&full())air(age);
    for(let i=0;i<live.length;){
      const f=live[i];
      if(f.t>=f.life){live.splice(i,1);continue}
      const [x,y]=project(f.p);
      if(x>-220&&x<1820&&y>-220&&y<1120){
        const r=min(f.grand?136:f.ruin?64:88,f.r*scale);
        const detail=live.length-i>13?3:live.length-i>8?2:1;
        c.save();c.translate(x,y);
        if(f.dir===null)f.dir=direction(x,y,f);
        bridgeContact(f,x,y,project,scale);
        contact(f,r,detail);
        c.restore();
      }
      f.t+=max(0,dt);i++;
    }
    c.restore();
  }
  return {hit,draw,flight,muzzle:muzzleFlash,transition,reset(){
    live.length=muzzles.length=history.length=prior.length=jets.length=angles.rail=angles.beam=0;
    tracks=new WeakMap();
  }};
}
