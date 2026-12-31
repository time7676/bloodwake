const missions=[
  {name:'Tokyo',zone:'Tokyo Bay',lon:139.76,lat:35.69,type:'City',objective:'Cover the last ferries. Keep losses below 220 buildings for a 200 CR bonus.',goal:'Destroy the Ash Titan'},
  {name:'Low orbit',zone:'Pacific Arc',lon:176,lat:3,type:'Orbit',objective:'Hold the orbital corridor for 40 seconds. Destroy every remaining attacker.',goal:'Survive the swarm'},
  {name:'The Rift',zone:'Sunda Rift',lon:102,lat:-11,type:'Boss',objective:'Close the breach above the Indian Ocean. Draw out the Devourer and destroy its core.',goal:'Eliminate the Devourer'}
];
const ports=[
  ['Tokyo','Tokyo Bay',139.76,35.69,'JP'],
  ['San Francisco','San Francisco',-122.42,37.78,'US'],
  ['Seoul','Seoul',126.98,37.57,'KR'],
  ['Jakarta','Jakarta',106.85,-6.18,'ID'],
  ['Hong Kong','Hong Kong',114.17,22.32,'HK'],
  ['Singapore','Singapore',103.85,1.29,'SG'],
  ['Mumbai','Mumbai',72.88,19.08,'IN'],
  ['Rio','Rio de Janeiro',-43.18,-22.91,'BR']
];
let portIndex=0,escalation=0;
function setPort(index){
  const [name,zone,lon,lat]=ports[index];
  portIndex=index;Object.assign(missions[0],{name,zone,lon,lat});
}
function atlas(canvas,images,prefs){
  const globe=makeGlobe(images),c=canvas.getContext('2d');
  const sky=Array.from({length:590},()=>[Math.random(),Math.random(),Math.random(),Math.random()*10]);
  let z=1,lon=137,lat=14,selected=0,hits=[],drag=null,tgt=null;
  const ease=v=>Math.max(0,Math.min(1,v))**2*(3-2*Math.max(0,Math.min(1,v)));
  const wrap=v=>((v+180)%360+360)%360-180;
  function select(i,focus=false){
    selected=i;
    const m=missions[i];
    tgt={lon:m.lon,lat:focus?m.lat:m.lat*.55};
  }
  function start(i){
    selected=i;lon=missions[0].lon;lat=missions[0].lat*.44;z=1;tgt=null;drag=null;
  }
  function down(x,y){drag={x,y,lon,lat,moved:false};tgt=null}
  function move(x,y){
    if(!drag)return;
    const dx=x-drag.x,dy=y-drag.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    lon=wrap(drag.lon-dx*.18/z);
    lat=Math.max(-85,Math.min(85,drag.lat+dy*.18/z));
  }
  function up(x,y){
    const i=drag&&!drag.moved?hits.find(h=>h.i>=10?Math.hypot(x-h.x,y-h.y)<12:Math.hypot(x-h.x,y-h.y)<43||(x>h.x&&x<h.x+h.w+42&&Math.abs(y-h.y)<20)):null;
    drag=null;return i?.i??-1;
  }
  function draw(t,progress=0,live=null){
    const m=missions[selected],W=canvas.width,H=canvas.height;
    if(tgt){lon+=wrap(tgt.lon-lon)*.11;lat+=(tgt.lat-lat)*.11}
    const f=ease((progress-.04)/.405),d=ease((progress-.20)/.76);
    const longitude=lon+wrap(m.lon-lon)*f,latitude=lat+(m.lat-lat)*f;
    const unit=H/900,R=(402*z)*unit*Math.pow((selected?3.9:16)/z,d);
    const X=W*(.655-.155*f),Y=H*(.475+.025*f);
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#030816';c.fillRect(0,0,W,H);
    const g=c.createRadialGradient(X,Y,0,X,Y,H*.86);
    g.addColorStop(0,'#333541');g.addColorStop(.56,'#181921');g.addColorStop(1,'#04091700');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    for(const [x,y,k,r] of sky){
      c.globalAlpha=.5+.32*Math.sin(t+r);
      c.fillStyle='#d0eaff';c.fillRect(x*W,y*H,unit*(k*2+.4),unit*(k*2+.4));
    }
    c.globalAlpha=1;
    globe.draw(c,W,H,longitude,latitude,R,X,Y,t);
    c.save();c.scale(unit,unit);
    const project=(lng,lt,off=0)=>{const [x,y,b]=globe.project(lng,lt,longitude,latitude,R+unit*off,X,Y);return [x/unit,y/unit,b]};
    const ring=(x,y,r,color,lw=1)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=lw;c.stroke()};
    if(progress<.44){
      for(let k=0;k<39;k++){
        const a=k*47+t*(k%4+1)*.63, b=Math.sin(a*.032+k)*47;
        const [x,y,v]=project(a,b,8);if(v<=0)continue;
        const [x1,y1]=project(a-1.65,b,8);
        c.strokeStyle=k%3?'#7df7ff':'#ff8669';c.lineWidth=1.9;
        c.beginPath();c.moveTo(x1,y1);c.lineTo(x,y);c.stroke();
      }
    }
    if(progress<.09){
      c.save();c.globalAlpha=1-ease(progress/.09);
      const km=[3000,2000,1000,500,250].find(d=>d*R/unit/6371<218)||250;
      const length=2*R/unit*Math.sin(km/12742);
      const x=W/unit-62-length,y=839;
      c.fillStyle='#040c1ad9';c.fillRect(x-14,y-30,length+28,45);
      c.fillStyle='#d0f5ff';c.textAlign='right';c.font='500 14px Mono';
      c.fillText(km.toLocaleString('en-US')+' KM',W/unit-62,y-8);
      c.fillRect(x,y,length,1.6);
      for(let k=0;k<5;k++)c.fillRect(x+length*k/4,y,k%2?1:2,k%2?4:7);
      c.restore();
    }
    hits=[];
    if(live){
      live((x,y)=>project(m.lon+(x-800)/107,m.lat-(y-450)/118,4),c);
      c.restore();return;
    }
    if(progress<.09)for(const [i,port] of ports.entries()){
      if(i===portIndex)continue;
      const [x,y,v]=project(port[2],port[3]);if(v<.02)continue;
      hits.push({i:10+i,x:x*unit*1600/W,y});
      ring(x,y,5,'#ffb881',1.5);
      c.fillStyle='#ffd7b7';c.fillRect(x-1.6,y-1.6,3.2,3.2);
    }
    missions.forEach((n,i)=>{
      const [x,y,v]=project(n.lon,n.lat);if(v<.02)return;
      const sel=selected===i,q=(t*.68+i*.23)%1,color=sel?'#ff5942':'#b6f4ff';
      if(progress<.095){
        c.save();const alpha=1-ease(progress/.095);c.globalAlpha=alpha;
        const font='700 21px Head';
        c.font=font;c.textAlign='left';
        const label=n.name.toUpperCase(),wid=c.measureText(label).width+27;
        hits.push({i,x:x*unit*1600/W,y,w:wid*unit*1600/W});
        c.fillStyle='#071326e0';c.fillRect(x+19,y-19,wid,38);
        c.fillStyle=color;c.fillRect(x+19,y-19,3,38);c.fillStyle='white';c.fillText(label,x+34,y+7);
        c.fillStyle=sel?'#ff4635':'#75cbea';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();
        ring(x,y,14,'white',1.8);ring(x,y,5,'#fff',2);
        c.globalAlpha=(1-q)*alpha;ring(x,y,19+q*27,color,2);c.restore();
      }else if(sel&&progress<.66){
        c.globalAlpha=1-ease((progress-.39)/.27);
        const r=15+12*Math.sin(progress*9)**2;
        const halo=c.createRadialGradient(x,y,0,x,y,r*3);
        halo.addColorStop(0,'#fffbd2');halo.addColorStop(.15,'#ff7d3cb8');halo.addColorStop(1,'#ff491000');
        c.fillStyle=halo;c.fillRect(x-r*3,y-r*3,r*6,r*6);
        ring(x,y,r,'#ffcb79af',1.5);ring(x,y,r*1.35,'#efb09d62',1);

      }
    });
    c.restore();
  }
  const patch=document.createElement('canvas'),terrain=patch.getContext('2d');
  function descend(t,progress,fx,dt){
    const w=canvas.width,h=canvas.height;
    if(patch.width!==w||patch.height!==h){patch.width=w;patch.height=h}
    const arc=ease((progress-.28)/.72);
    const close=ease((progress-.31)/.42);
    const q=selected?ease((progress-.50)/.37):ease((progress-.33)/.39);
    fx.fight(dt,false,null,null,.76+.24*arc);
    terrain.globalCompositeOperation='copy';
    terrain.drawImage(canvas,0,0);
    if(!selected){
      terrain.globalCompositeOperation='destination-in';
      const veil=ease((progress-.735)/.21);
      terrain.setTransform(w,0,0,h,0,0);
      const mask=terrain.createRadialGradient(.5,.5,.085+.63*veil,.5,.5,.496+.45*veil);
      mask.addColorStop(0,'white');mask.addColorStop(.52,'#ffffffac');mask.addColorStop(1,'#ffffff00');
      terrain.fillStyle=mask;terrain.fillRect(0,0,1,1);
      terrain.resetTransform();
    }
    terrain.globalCompositeOperation='source-over';
    if(progress<.95)draw(t,progress);
    const span=selected?1.32-.32*arc:.018+.982*Math.pow(close,2.4);
    c.save();c.globalAlpha=q;
    c.translate(w/2,h/2);c.rotate(-.22*(1-close));c.scale(span,span*(1.26-.26*close));
    c.drawImage(patch,-w/2,-h/2);
    c.restore();
    const haze=ease((progress-.42)/.24)*(1-ease((progress-.67)/.275));
    if(haze>0){
      c.save();c.globalCompositeOperation='screen';
      c.globalAlpha=haze*(selected?.14:.36);
      c.fillStyle='#afc3d3';c.fillRect(0,0,w,h);
      const a=(progress-.42)/.53;
      for(let k=0;k<3;k++){
        const r=1.06+a*a*(2.4+k*2.1);
        c.globalAlpha=haze*(selected?.21:.59);
        c.drawImage(images.clouds,-w*((.3+.12*k)*r-.3-.12*k),-h*(r-1)*.51,w*r,h*r);
      }
      c.restore();
    }
    c.save();c.scale(w/1600,h/900);
    fx.transition(progress,t);
    c.globalAlpha=Math.sin(Math.PI*progress)**.56;
    const color='#ccffffc0';
    c.strokeStyle=color;c.lineWidth=1.65;
    const outer=34+70*arc;
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      c.beginPath();c.arc(800,450,outer,a-.4,a+.4);c.stroke();
    }
    c.font='500 14px Mono';c.fillStyle='#07121bdd';c.fillRect(617,798,366,36);
    c.fillStyle='#bafff4';c.textAlign='center';
    c.fillText((selected===0?missions[0].name.toUpperCase()+'  /  DESCENT':selected===1?'PACIFIC  /  INTERCEPT':'SUNDA  /  INTERCEPT')+'     '+Math.round(progress*100)+'%',800,822);
    c.fillStyle='#ff894d';c.fillRect(617,834,366*progress,2);c.restore();
  }
  return{start,select,down,up,move,draw,descend,zoom:dz=>{z=Math.max(.6,Math.min(5,z+dz))}};
}
