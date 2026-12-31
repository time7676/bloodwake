function createScope(){
  const button=$('scope'),face=$('scopeFace'),g=face.getContext('2d');
  const contacts=[],tau=Math.PI*2,slant=.55;
  let sampleAt=-1,range=3400,previous=0,rewardUntil=0,lastTime=0;
  function ring(r,color,width=1,from=0,to=tau){
    g.beginPath();g.arc(0,0,r,from,to);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function draw(time){
    const {angle,cx,cy}=fx.flightPose(),co=Math.cos(angle),si=Math.sin(angle);
    const local=(x,y)=>[co*(x-s.x)-si*(y-s.y)/slant,si*(x-s.x)+co*(y-s.y)/slant];
    const zoom=fx.zoom();
    range=Math.max(3100,1160/zoom);
    const k=138/range;
    g.setTransform(1,0,0,1,160,160);g.clearRect(-160,-160,320,320);
    g.fillStyle='#041116ee';g.beginPath();g.arc(0,0,153,0,tau);g.fill();
    ring(149,'#5c9f99',2);ring(154,'#ff6834',5,2.5,4.8);ring(154,'#ff985d',5,5.1,5.7);
    ring(154,'#7ef6c7',4,.14,.87);
    g.save();
    g.beginPath();g.arc(0,0,146,0,tau);g.clip();
    const [x,y]=local(cx,cy),w=800*k/zoom,h=450*k/(slant*zoom);
    g.fillStyle='#5dd1bd15';g.fillRect(x*k-w,y*k-h,w*2,h*2);
    g.strokeStyle='#afeed488';g.lineWidth=2;g.strokeRect(x*k-w,y*k-h,w*2,h*2);
    g.strokeStyle='#8dcabc46';g.beginPath();
    for(let i=-120;i<=120;i+=40){g.moveTo(i,-150);g.lineTo(i,150);g.moveTo(-150,i);g.lineTo(150,i)}
    g.stroke();
    ring(58,'#9accc35e',2);ring(109,'#9accc35e',2);
    const sweep=prefs.motion?time*1.32:-.8;
    for(let i=0;i<12;i++)ring(70,'rgba(87,244,199,'+(.159-i*.013)+')',139,sweep-(i+1)*.055,sweep-i*.055);
    for(let j=0;j<60;j++){
      const a=j*tau/60;
      ring(j%5?138:133,j%5?'#93bab584':'#a7eadb',j%5?7:16,a,a+.015);
    }
    contacts.length=0;
    if(!s.quiet||s.transit>=6)for(const e of core.enemies){
      if(!e.kind||e.hp<=0||e.incoming||(e.id===s.gateID&&e.age<1.25))continue;
      const [dx,dy]=local(e.x,e.y),k2=Math.min(k,132/Math.max(1,Math.hypot(dx,dy)));
      const raid=e.id===s.saboteur,big=e.kind===4||e.kind===5,pin=e.id===s.pinned;
      const px=dx*k2,py=dy*k2;
      contacts.push({px,py,x:e.x,y:e.y,id:e.id});
      g.save();g.translate(px,py);
      if(pin)ring(21,'#fff9db',3);
      if(raid)ring(24+(prefs.motion?Math.sin(time*8)*5:0),'#ffc544',3);
      g.fillStyle=raid?'#ffc048':big?'#ff4327':'#ff8873';
      g.strokeStyle='#090b13';g.lineWidth=3;
      const b=big?19:raid?16:10;
      g.rotate(Math.PI*.25);g.fillRect(-b/2,-b/2,b,b);g.strokeRect(-b/2,-b/2,b,b);
      if(big){g.fillStyle='#fff8d7';g.fillRect(-3,-3,6,6)}
      g.restore();
    }
    const vn=Math.hypot(s.vx,s.vy/slant),dir=vn>4?Math.atan2(s.vy/slant,s.vx)+angle+Math.PI/2:0;
    g.rotate(dir);g.beginPath();g.moveTo(0,-18);g.lineTo(11,12);g.lineTo(0,5);g.lineTo(-11,12);g.closePath();
    g.lineWidth=4;g.strokeStyle='#05191a';g.stroke();g.fillStyle='#85ffda';g.fill();
    g.restore();
  }
  button.addEventListener('click',e=>{
    if(mode!=='battle'||intro)return;
    const rect=button.getBoundingClientRect();
    const u=(e.clientX-rect.left)/rect.width-.5,v=(e.clientY-rect.top)/rect.height-.5;
    const x=(turned?v:u)*320,y=(turned?-u:v)*320;
    aim=edge=stick=null;focus=false;tapped=null;
    if(!e.detail||Math.hypot(x,y)<10){fx.follow();tip('Following flagship',1.1);return}
    let nearest=25,hit;
    for(const a of contacts){
      const d=Math.hypot(a.px-x,a.py-y);
      if(d<nearest){hit=a;nearest=d}
    }
    const scale=fx.zoom(),[a,b]=fx.projectTarget(s.x,s.y);
    const [tx,ty]=hit?fx.projectTarget(hit.x,hit.y):[a+x*range*scale/138,b+y*range*scale*slant/138];
    fx.pan(tx-800,ty-450);sfx.play('select');tip('Camera detached   /   H returns to ship',1.55);
  });
  return ()=>{
    const time=s.elapsed+s.transit;
    if(time<lastTime||s.quiet){previous=s.chain;rewardUntil=0}
    if(previous<s.chain&&Math.floor(previous/3)<Math.floor(s.chain/3))rewardUntil=time+1.8;
    previous=s.chain;lastTime=time;
    $('feedRail').hidden=time>=rewardUntil;
    if(time<rewardUntil)textAt('feedRail',s.charge>=1?'Rail ready':'Rail boost');
    const timer=$('combo').nextElementSibling;
    timer.hidden=!s.chain;
    if(s.chain)timer.firstElementChild.style.transform='scaleX('+clamp(s.combo/2.4,0,1)+')';
    if(time<sampleAt||time-sampleAt>=.065){
      draw(time);sampleAt=time;
      const scout=$('scout'),alert=$('intercept'),raid=s.saboteur&&contacts.some(c=>c.id===s.saboteur);
      const pinned=raid&&s.pinned===s.saboteur;
      scout.hidden=!contacts.length;
      const action=raid?'scoutRaid':'scout';
      if(scout.dataset.action!==action){
        scout.dataset.action=action;
        scout.title=raid?'Inspect the raid target. Mark it until destroyed to gain 2.4 seconds of protection.':'Inspect the next contact without firing (J)';
      }
      textAt('scoutText',raid?(s.sector===1?'Bomber':'Raider'):'Scout');
      alert.hidden=!raid;
      if(raid){
        alert.classList.toggle('armed',!!pinned);
        alert.classList.toggle('imminent',s.channel>2.5);
        textAt('interceptText',pinned?'Hold mark for shield':'Mark for 2.4s shield');
        textAt('raidETA',s.channel>0?(4-s.channel).toFixed(1)+'s':'Inbound');
      }
    }
  };
}
let instruments;
function battleInstruments(){(instruments??=createScope())()}
