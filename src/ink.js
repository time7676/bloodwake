function makeInk(c,prefs={}){
  const {cos,sin,PI,min,max,floor,exp}=Math,TAU=2*PI;
  const colors={
    cannon:['#f5661c','#ffcf68','#fff7de'],
    rail:['#068dff','#54efff','#f4ffff'],
    ion:['#7359ff','#e2a7ff','#fff4ff'],
    beam:['#e52814','#ff8939','#fff5b0'],
    missile:['#e84313','#ffa53b','#fff7ba'],
    bomb:['#ce3215','#ff903a','#fff3b4'],
    ruin:['#442f2a','#eab478','#ffe5a5'],
    kill:['#cb3518','#ffb33c','#ffeabe'],
    breakup:['#9d201c','#ff9b30','#ffffd4'],
    quake:['#603a2d','#ffc87e','#fff7d8']
  };
  const live=[],muzzles=[];
  let seed=3799,shockClock=0,tracks=new WeakMap(),history=[],prior=[];
  const angles={rail:0,beam:0},jets=[];
  const full=()=>prefs.motion!==false;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ash=Array.from({length:108},()=>({
    x:rand()*1770,y:rand()*1020,k:rand()*TAU,depth:.22+rand()**3,spin:rand()*7
  }));
  const strata=[
    new Path2D('M-48 5Q-54 -8 -38 -13Q-39 -30 -22 -32Q-6 -51 12 -37Q38 -39 40 -14Q57 -2 45 15Q41 28 27 24Q12 40 -5 31Q-23 34 -26 25Q-45 24 -48 5Z'),
    new Path2D('M-47 -1Q-44 -14 -32 -9Q-39 -24 -20 -31Q-8 -39 3 -32Q16 -30 19 -12Q9 -21 1 -11Q-2 -19 -16 -10Q-28 -13 -27 1Q-38 -9 -47 -1M21 -28Q39 -25 37 -9Q51 -1 43 11Q38 -3 29 0Q34 -19 21 -28'),
    new Path2D('M-43 14Q-30 19 -24 8Q-18 26 -4 20Q3 10 12 16Q3 22 18 26Q10 34 -4 27Q-18 32 -23 21Q-39 23 -43 14M-16 3Q-9 -10 6 -4L-3 -1Q-15 6 -6 12Q-17 12 -16 3')
  ];
  const shard=new Path2D('M-1 -.1L-.56 -.89L.53 -.72L1 .26L.46 .77L-.66 .53Z');
  const chip=new Path2D('M-1 -.1L-.56 -.89L.53 -.72L.15 -.11L-.61 .12Z');
  function hit(point,radius,kind){
    const ruin=kind==='ruin',r=max(8,min(radius,180)),spark=kind==='rail'||kind==='ion';
    const merge=ruin?96:kind==='cannon'?29:18;
    for(let i=live.length-1;i>=0;i--){
      const f=live[i];
      if(f.t>(ruin?.13:.048))break;
      if(f.kind!==kind)continue;
      if((point.x-f.p.x)**2+(point.y-f.p.y)**2+(point.z-f.p.z)**2<merge*merge){
        f.r=max(r,f.r);return;
      }
    }
    if(live.length>=32){
      const k=live.findIndex(o=>o.t>.8||o.r<22||o.ruin);
      if(k<0&&ruin)return;
      live.splice(k<0?0:k,1);
    }
    const phase=TAU*rand();
    const grand=kind==='breakup',quake=kind==='quake';
    const strong=grand||quake||kind==='beam'||kind==='rail'&&r>=68||kind==='ion'&&r>105||kind==='bomb'&&r>80;
    const snap=strong&&(shockClock<=0||grand);
    if(snap)shockClock=grand?1.08:kind==='bomb'?.57:.35;
    const bits=Array.from({length:ruin?15:r<23?6:r<50?9:14},(_,i)=>{
      const a=phase+i*2.399963,rad=.75+rand()*1.68;
      return {x:cos(a)*rad,z:sin(a)*rad,y:.46+rand()*2.84,k:rand(),size:.38+rand()*.62};
    });
    live.push({p:point.clone(),r,kind,ruin,spark,phase,bits,grand,quake,strong,snap,t:0,dir:null,colors:colors[kind]||colors.cannon,
      life:grand?2.42:quake?1.56:kind==='kill'?.91:ruin?1.74:kind==='bomb'?1.38:spark?.69:r<30?.37:.79});
  }
  function flares(f,r){
    const {phase,spark,colors:tint}=f;
    const q=f.t/(spark?.44:.32);
    if(q>=1)return;
    const fade=(1-q)**1.4,frame=floor(q*8),burst=min(1,3*q+.45),small=r<15;
    const cuts=small?6:spark?12:10;
    c.save();
    c.rotate(phase*.36);
    for(let i=0;i<cuts;i++){
      const k=f.bits[i%f.bits.length],long=i%3===0;
      const tip=r*burst*(.9+k.k*.85+(long?.92:0))*(1+.12*cos(frame*8+i*27));
      const root=tip*(q*.72+.13),width=r*(long?.105:.068)*fade*(1+k.k);
      c.rotate(TAU/cuts);
      c.globalAlpha=fade;
      c.fillStyle=tint[0];
      c.beginPath();c.moveTo(root,-width);c.lineTo(tip*.62,-width*.3);
      c.lineTo(tip*.59,-width*.73);c.lineTo(tip,0);c.lineTo(tip*.46,width*.66);
      c.lineTo(root,width);c.closePath();c.fill();
      c.fillStyle=tint[2];c.beginPath();c.moveTo(root,-width*.49);c.lineTo(tip*.9,0);
      c.lineTo(root,width*.44);c.fill();
    }
    c.restore();
    if(small)return;
    c.save();
    c.rotate(sin(phase)*.48);
    c.scale(1,spark?.85:.66);
    c.globalAlpha=fade*.86;
    c.fillStyle=tint[1];
    const reach=r*(.44+1.41*(1-(1-q)**3));
    for(let i=0;i<4;i++){
      const a=phase+i*PI*.5+q*.48;
      c.beginPath();
      c.arc(0,0,reach,a,a+1.17);
      c.quadraticCurveTo(reach*1.14*cos(a+.53),reach*1.14*sin(a+.53),reach*cos(a),reach*sin(a));
      c.fill();
    }
    if(spark){
      c.lineJoin='bevel';c.lineWidth=min(2.2,r*.03);c.strokeStyle=tint[2];
      for(let j=0;j<3;j++){
        c.beginPath();
        for(let i=0;i<=8;i++){
          const a=j*2.094+phase+q*.49+i*.18,d=reach*(.99+.086*sin(8.21*i+frame*13+j));
          c.lineTo(d*cos(a),d*sin(a));
        }
        c.stroke();
      }
    }
    c.restore();
  }
  function dust(f,r){
    const q=f.t/f.life;
    if(q<.035||q>=1)return;
    const pale=f.ruin||f.quake,shape=pale?['#736b68','#cfc8b6','#3d3a41']:['#514349','#d58b64','#292631'];
    const count=f.grand?8:pale?5:f.kind==='bomb'?4:2;
    for(let i=0;i<count;i++){
      const p=f.bits[i],u=(q-.038*i)/(1-.038*i);
      if(u<=0)continue;
      const open=1-exp(-u*9),rise=u*(.82+p.k*.75),w=r*(.28+.45*p.size)*(.18+.74*open+.36*u)/50;
      const x=r*(p.x*.48*open+rise*rise*.48),y=r*(p.z*.23*open-rise*.68);
      c.save();c.translate(x,y);c.rotate(p.k-.5+u*(i%2?-.87:.82));
      c.scale(i%2?-w:w,w*(.68+.28*u));
      c.globalAlpha=(pale?.68:.59)*min(1,u*14)*(1-u*u);
      for(let n=0;n<3;n++){
        c.fillStyle=shape[n];c.fill(strata[n]);
        c.rotate(sin(i*4+u*6.3)*.16);
      }
      if(full()&&pale&&p.k>.39){
        c.globalAlpha=.32*sin(u*PI);
        c.translate(-9,-43);c.rotate(.2*(.5-u));c.scale(.58+u*.46,.57);
        c.fillStyle=shape[1];c.fill(crescent);
      }
      c.restore();
    }
  }
  function fragments(f,r,detail){
    const q=f.t/f.life,solid=f.ruin||f.quake||f.grand||f.kind==='bomb';
    const launch=1-exp(-q*5),fall=q*q,spread=solid?.8:1.14,u=1-q;
    const gravity=solid?4.38:2.56,fade=min(1,u*2.3,f.t*15);
    if(!fade)return;
    for(let i=0;i<f.bits.length;i+=detail){
      const p=f.bits[i],x=r*(p.x*launch*spread+.68*fall);
      const lift=(.22*p.z-.81*p.y)*2.72,y=r*(lift*q+fall*gravity);
      if(solid&&!f.grand&&y>r*.27)continue;
      const size=r*(solid?.14:.054)*p.size*(1-.42*q),a=p.k*12+q*(9+17*p.size);
      c.globalAlpha=fade;
      if(solid&&i%3!==1){
        c.save();c.translate(x,y);c.rotate(a);c.scale(size,size*(.28+.62*Math.abs(sin(a*1.79))));
        c.fillStyle='#24212b';c.fill(shard);c.fillStyle=i%2?'#8a8182':'#c8b9a3';c.fill(chip);c.restore();
      }else{
        const dx=p.x*5*(1-launch)*spread+1.36*q,dy=lift+q*2*gravity;
        const heading=Math.atan2(dy,dx),width=min(4.2,.62+size*.59);
        const length=r*min(.51,Math.hypot(dx,dy)*.055)*(.68+.32*u)+width;
        dash(x,y,heading+PI,length,width*1.5,f.colors[0],fade*.86);
        dash(x,y,heading+PI,length*.79,width*.84,f.colors[i%2?1:2],fade);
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
  const flames=[
    new Path2D('M-33 8 Q-9 -15 14 -33 L5 -20 Q19 -24 26 -42 Q21 -21 10 -12 L25 -15 Q8 6 -18 14 L-8 4 Z'),
    new Path2D('M-32 13 Q-3 5 -14 -21 Q-7 -12 -5 -8 C1 -26 26 -20 13 -47 Q37 -31 10 -18 Q35 -21 31 -35 Q40 -8 7 -6 Q14 -2 27 -3 Q12 11 -4 9 L0 4 Q-21 18 -32 13'),
    new Path2D('M-27 10 Q-6 -5 -9 -14 Q-4 -13 -4 -7 Q17 -20 -2 -41 Q24 -26 9 -7 Q23 -9 31 -28 Q35 -4 12 3 Q13 7 22 4 Q8 15 -8 6 Q-15 14 -27 10 M14 -36 Q23 -42 11 -56 Q32 -42 14 -36')
  ];
  const flashJet=new Path2D('M-4 2 L8 -8 L2 -21 Q24 -3 42 -14 L33 -9 Q56 -6 91 -12 L70 -7 L115 -3 L81 2 L88 5 Q48 4 24 11 L51 18 Q32 17 2 9 Z');
  const soot=new Path2D('M-47 -3 Q-33 6 -36 16 Q-18 12 -14 33 Q7 22 21 30 Q25 16 44 14 Q33 -2 48 -23 Q28 -15 11 -40 Q0 -25 -22 -42 Q-18 -26 -45 -23 Q-33 -16 -47 -3');
  const shear=new Path2D('M-84 4 Q-55 -31 -12 -26 L-31 -24 Q7 -31 42 -13 L31 -16 Q57 -7 71 14 Q36 -21 -3 -19 L5 -22 Q-42 -26 -84 4 M-48 -23 Q-10 -44 32 -22 Q-1 -38 -48 -23 M48 -17 Q76 -5 83 21 Q73 0 48 -17');
  const glint=new Path2D('M-18 0 Q-1 -1 0 -7 Q1 -1 24 0 Q1 1 0 8 Q-1 1 -18 0');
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
  function smash(f,r){
    const duration=f.grand?.45:.29;
    const t=f.t/duration;
    if(t>=1)return;
    const i=floor(t*9),power=(1-t)**1.7,palette=f.colors;
    const reach=(1.22+.72*sin(t*PI))*r;
    c.save();c.rotate(f.dir);
    if(i<2){
      c.save();c.scale(reach*.022,reach*.016);c.rotate(f.phase);
      c.fillStyle=i?'#132142':'#080e1c';c.globalAlpha=i?.49:.78;c.fill(soot);c.restore();
      c.fillStyle=palette[i?1:2];c.globalAlpha=.97;
      c.beginPath();
      for(let j=0;j<34;j++){
        const a=j*PI/17+i*.22;
        const size=reach*(j%2?.31:.59+.36*sin(1.63*j)**2);
        c.lineTo(cos(a)*size,sin(a)*size*.8);
      }
      c.fill();
    }
    for(let j=0;j<24;j++){
      const a=(j%2?PI:0)+sin(j*3.78)*(.12+j*.034);
      const d=r*(.46+t*1.09+(j%3)*.18);
      const span=reach*(.87+1.22*sin(j*15.3)**2)*(1-t*.5);
      const width=power*reach*(j%4?.036:.085);
      const x=cos(a)*d,y=sin(a)*d;
      dash(x,y,a,span,width*1.5,j%4?'#101e35':palette[0],power*.8);
      dash(x,y,a,span*.92,width,palette[2],power);
    }
    c.globalCompositeOperation='lighter';
    dash(-3*reach,0,0,reach*6,5+11*power,palette[1],power);
    dash(-1.68*reach,0,0,reach*3.45,reach*.17,palette[2],power);
    c.restore();
  }
  function pressure(f,r){
    const q=(f.t-.095)/(f.grand?.64:.44);
    if(q<0||q>=1||r<26)return;
    const expand=1-(1-q)**3,reach=r*(.78+1.42*expand);
    const bright=(1-q)**1.48*min(1,q*9);
    c.save();c.rotate(f.dir);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.translate(r*(.23-.71*q),-reach*(side===1?.78:.92));
      c.rotate(.23*sin(f.phase+side)-.43*expand);
      c.scale(reach*.0108,r*.013*(1-q*.77));
      c.globalAlpha=.61*bright;c.fillStyle=f.colors[0];c.fill(shear);
      c.scale(.97,.62);c.translate(3,-12);
      c.globalAlpha=.96*bright;c.fillStyle=f.colors[2];c.fill(shear);
      c.restore();
    }
    c.restore();
  }
  function embers(f,r){
    const q=f.t/f.life;
    if(q<.12||r<22)return;
    const count=f.grand?20:f.kind==='bomb'?12:6;
    for(let i=0;i<count;i++){
      const b=f.bits[i%f.bits.length],phase=f.phase+i*2.4;
      const k=(q-.12-.29*b.k)/(.53+.12*b.size);
      if(k<=0||k>=1)continue;
      const gust=sin(phase+k*5.1),curl=cos(phase+k*5.1);
      const drive=k*(2-k),reach=b.x*(.54+.33*drive);
      const x=r*(reach+gust*.28*k+.94*k*k);
      const y=r*(b.z*.27-.14-b.y*k*.93+curl*.12);
      const angle=Math.atan2(-b.y*.93-.612*gust,b.x*.66*(1-k)+.28*gust+1.428*k*curl+1.88*k);
      const light=min(1,k*8,(1-k)*3)*(.74+.26*cos(phase+f.t*14));
      const size=min(3.7,r*.036)*(.57+b.size*.65);
      dash(x,y,angle+PI,size*(4+3*drive),size*2.6,'#ff641d',light*.7);
      dash(x,y,angle+PI,size*3.7,size*1.5,'#ffe385',light);
      if(i%4===1&&light>.79){
        c.save();c.translate(x,y);c.rotate(.3*gust);
        const w=(light-.79)*size*1.44;
        c.scale(w,w);c.fillStyle='#fff8ca';c.globalAlpha=light;c.fill(glint);c.restore();
      }
    }
  }
  function secondary(f,r){
    const {t,ruin,grand,quake,colors:tint,bits}=f;
    const ground=ruin||quake||f.kind==='bomb';
    if(ground||grand||f.kind==='kill'){
      const life=grand?1.89:f.life*.8;
      const q=t/life;
      if(q>=1)return;
      if(ground&&t<.52){
        const expand=1-exp(-7*t),edge=r*(.69+1.58*expand);
        c.save();c.scale(1,.37);
        for(let j=0;j<4;j++){
          c.rotate(PI*.5);c.save();
          c.translate(0,-edge);c.scale(edge*.012,edge*.012);
          c.fillStyle=ruin?'#ecddc4':tint[2];c.globalAlpha=.68*(1-t/.52);
          c.fill(crescent);c.restore();
        }
        c.restore();
      }
      for(let j=0;j<(grand?11:ruin?6:5);j++){
        const b=bits[j%bits.length],k=(q-b.k*.16)*1.19;
        if(k<=0||k>=1)continue;
        const spread=1-exp(-k*6),lift=1.34*k*k;
        const x=r*(b.x*(grand?.79:.54)*spread+lift*.65),y=r*(b.z*.31*spread-k*b.y*1.18);
        const strength=(1-k)*saturate(k*9);
        if(!ruin&&k<.65){
          const d=r*(.006+.014*b.size)*strength*saturate((.65-k)*8),lick=flames[(j+floor(t*14))%3];
          c.save();c.translate(x*.64,y*.6);c.rotate(.24*b.x-.1+sin(j+t*9)*.27);
          c.scale(j%2?d:-d,d*(1+sin(j+k*12)*.43));
          c.globalAlpha=strength*.9;c.fillStyle=tint[0];c.fill(lick);
          c.scale(.59,.84);c.fillStyle=tint[1];c.fill(lick);
          c.scale(.68,.72);c.fillStyle=tint[2];c.fill(lick);c.restore();
        }
        const a=Math.atan2(-b.y,b.x*.27+lift);
        dash(x,y,a,r*(.08+.3*b.size)*(1-k),r*.068*b.size,'#ff842c',strength);
        dash(x,y,a,r*.15*(1-k),2.2,'#ffe9ad',strength);
        if(j%2===0&&(grand||ruin)){
          const size=(.04+.13*b.size)*r*(1-.6*k);
          c.save();c.translate(x*1.21,y*.8);c.rotate(f.phase+j+t*(6+b.k*6));c.scale(size,size*.53);
          c.globalAlpha=strength;c.fillStyle='#221f31';c.fill(shard);
          c.fillStyle='#b49b7e';c.fill(chip);c.restore();
        }
      }
      return;
    }
    const q=t/(f.spark?.59:.34);
    if(q>=1||r<14)return;
    const fade=(1-q)**1.6;
    c.save();c.rotate(f.dir);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.translate(r*.26,-r*(.53+1.08*q));
      c.rotate(-.44+q*.79);c.scale(r*.019,r*.015);
      c.fillStyle=tint[0];c.globalAlpha=fade;c.fill(crescent);
      c.scale(.9,.54);c.fillStyle=tint[2];c.fill(crescent);
      c.restore();
    }
    c.restore();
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
      c.globalCompositeOperation='lighter';
      for(let i=0;i<24;i++){
        const phase=(i*.61803+q*1.44)%1;
        const u=phase*l,len=min(l-u,64+172*sin(i*12.7)**2);
        const factor=sin(phase*PI)*(i%2?-1:1);
        const v=factor*radius*(1.14+1.88*sin(i*54.12)**2);
        dash(u,v,0,len,1.3+3.1*(1-q),i%4?palette[1]:palette[2],fade*.84);
      }
      const p=saturate(t/.39);
      for(let j=0;j<3;j++){
        const line=radius*(1.16+j*.88);
        c.save();c.translate((.095+j*.17+p*.18)*l,0);
        c.rotate(PI*.5);c.scale(line*.044,line*.027);
        c.fillStyle=palette[1];c.globalAlpha=fade*(1-.17*j);c.fill(crescent);
        c.scale(.84,.58);c.fillStyle=palette[2];c.fill(crescent);c.restore();
      }
      if(t<.28){
        const f=t/.28;
        for(let i=0;i<8;i++){
          const a=(i-3.5)*.31;
          dash(radius*.17,0,a,radius*(2.7+cos(i*11.3))*3.1,radius*.51,palette[1],(1-f)*.73);
        }
      }
    }else if(width>=4){
      dash(0,3+radius*.9,0,l*.85,1.6,ray.color,fade*.8);
    }
    c.restore();
  }
  function muzzleFlash(origin,target,kind){
    if(muzzles.some(o=>o.t<.10&&o.kind===kind&&o.p.distanceToSquared(origin)<1444))return;
    if(muzzles.length===10)muzzles.shift();
    muzzles.push({p:origin,target,kind,t:0});
  }
  function launches(dt,project,scale){
    for(let i=muzzles.length-1;i>=0;i--){
      const o=muzzles[i],shell=o.kind===3,torpedo=o.kind===4,life=shell?.34:.25;
      if(o.t>=life){muzzles.splice(i,1);continue}
      const [x,y]=project(o.p),[u,v]=project(o.target);
      const q=o.t/life,a=Math.atan2(v-y,u-x),fade=(1-q)**1.46;
      const r=min(1.28,scale)*(shell?1:torpedo?.81:.5);
      o.t+=dt;
      c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
      const color=torpedo?colors.rail:colors.cannon;
      if(q<.51){
        c.save();c.scale((1.4-.86*q)*(.89+.11*sin(floor(q*11)*34)),1.19-1.45*q);
        c.globalAlpha=fade;c.fillStyle=color[0];c.fill(flashJet);
        c.scale(.91,-.84);c.fillStyle=color[1];c.fill(flashJet);
        c.scale(.85,.61);c.fillStyle=color[2];c.fill(flashJet);c.restore();
      }
      const spread=1-exp(-4*q);
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        c.translate(21+46*spread,8+spread*27);
        c.rotate(.31-q*.4);c.scale(.76+.55*q,1.11-q);
        c.globalAlpha=fade;c.fillStyle=color[1];c.fill(slip);
        c.scale(.78,.65);c.fillStyle=color[2];c.fill(slip);c.restore();
        if(shell){
          c.save();c.translate(-7+q*24,side*(18+spread*21));c.rotate(side*(.5+.75*spread));
          c.scale(.27+.55*q,.24+.42*q);
          c.globalAlpha=fade*.54;c.fillStyle='#908583';c.fill(strata[0]);
          c.fillStyle='#fce4bd';c.fill(strata[1]);c.restore();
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
      if(kind>1&&path.length<5)muzzleFlash(path[path.length-1],path[0],kind);
    }
    if(kind!==1)history.push({x,y,angle:heading});
    if(missile||heavy){
      const flash=(time-birth)*6;
      if(flash<1){
        dash(u,v,heading+PI,scale*(heavy?84:42),8*(1-flash),heavy?'#6aeaff':'#ffcc92',1-flash);
      }
      if(path.length>=5){
        const phase=floor(time*18),n=path.length,samples=[[x,y]];
        for(let k=2;k<n;k+=3)samples.push(project(path[k]));
        if(n%3!==0)samples.push(project(path[n-1]));
        c.save();
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(x,y);
          for(let k=1;k<samples.length;k++){
            const [px,py]=samples[k],[bx,by]=samples[k-1],p=k/(samples.length-1);
            const w=side*(heavy?16:9)*scale*(1+.17*sin(phase+k*1.7))*sin(PI*(.08+.92*p));
            const a=Math.atan2(by-py,bx-px);
            c.lineTo(px+sin(a)*w,py-cos(a)*w);
          }
          c.strokeStyle=heavy?'#88eeff':'#ffeac7';c.globalAlpha=heavy?.35:.22;
          c.lineWidth=heavy?1.67:1.18;c.stroke();
        }
        c.restore();
      }
      if(heavy){
        c.save();c.translate(x,y);c.rotate(heading+PI*.5);
        c.scale(.32*scale,.28*scale);
        c.globalAlpha=.84;c.fillStyle='#99f7ff';c.fill(crescent);c.restore();
      }
    }else if(shell){
      for(const side of [-1,1]){
        const drift=side*(2+scale*7);
        dash(x+sin(heading)*drift,y-cos(heading)*drift,heading+PI,84*scale,1.64,'#ffc569',.73);
      }
    }else if(kind===1){
      dash(x,y,heading+PI,27*scale,3.2,'#ff6b35',.65);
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
    shockClock-=dt;
    if(!city&&!live.length)return;
    c.save();
    c.globalCompositeOperation='source-over';
    if(city&&full())air(age);
    for(let i=0;i<live.length;){
      const f=live[i];
      if(f.t>=f.life){live.splice(i,1);continue;}
      const [x,y]=project(f.p);
      if(x>-225&&x<1825&&y>-225&&y<1125){
        const r=min(f.grand?141:f.ruin?66:92,f.r*scale);
        const detail=live.length-i>13?3:live.length-i>8?2:1;
        c.save();c.translate(x,y);
        if(f.dir===null)f.dir=direction(x,y,f);
        if(f.ruin||f.quake||f.grand||f.kind==='kill'||f.kind==='bomb'||(f.kind==='missile'&&detail===1&&r>25))dust(f,r);
        if(full()){
          if(detail<3)secondary(f,r);
          if(!f.ruin&&detail<3)flares(f,r);
          if(f.snap){smash(f,r);pressure(f,r)}
          fragments(f,r,detail);
          if(detail===1&&(f.grand||f.kind==='bomb'||f.kind==='kill'))embers(f,r);
        }
        c.restore();
      }
      f.t+=max(0,dt);i++;
    }
    c.restore();
  }
  return {hit,draw,flight,transition,reset(){
    live.length=muzzles.length=history.length=prior.length=jets.length=shockClock=angles.rail=angles.beam=0;
    tracks=new WeakMap();
  }};
}
