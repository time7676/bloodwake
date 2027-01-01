let signalTime=-1,repairTime=-1,wingTime=-1,wingPrevious=0;
const lanternOrders=['Break head','Break gun array','Break head or gun array'];
function lanternEnding(){
  const count=(s.lantern&1)+((s.lantern>>1)&1)+((s.lantern>>2)&1);
  const reply=s.lantern===7?
    'You cut the echo. A real voice answers. “Permission to dock?” It’s Mina, your old deckhand, bringing Lantern Six home. This time you get to say yes.':
    'The Rift closes. Harbor control counts the last ferry in. One channel is still playing the docking call from 2168. Your old tug is calling. Who answered it?';
  return reply+'<br><strong>Lantern Six · '+count+'/3 transmissions'+(count===3?' · +3,200 rescue bonus':'')+'</strong>';
}
function receiveLantern(){
  signalTime=s.elapsed+s.transit+3.4;
  const line=['','Lantern Six is clear! Mina sent a repair kit up to the fleet.','Mina got the original signal. One extra kit for the Rift.',s.lantern===7?'Mina’s on the line. She can guard one hull hit!':'The echo stopped. Finish the Devourer!'][s.sector];
  if(s.hull>s.armor*.35){comms(line,3.8);nextCall=signalTime+2}
}
function rescueHUD(){
  const time=s.elapsed+s.transit,bit=1<<(s.sector-1);
  const cleared=!!(s.lantern&bit);
  $('guardState').hidden=!(s.sector===3&&s.lantern===7&&(s.modules&16));
  const line=s.sector===1?lanternOrders[s.contract]:s.sector===2?'Intercept marked raider':'Rail or laser the core';
  textAt('lanternGoal',cleared?(time<signalTime?(s.lantern===7?'+4,800  /  Echo traced':'+1,600  /  Signal found'):s.sector<3?'Next mission  /  +1 kit':'Signal traced'):line);
  $('lanternGoal').classList.toggle('saved',cleared);
  const pips=$('lanternPips').children;
  for(let i=0;i<3;i++)pips[i].className=s.lantern&(1<<i)?'yes':i===s.sector-1?'current':'';
  let pilots=0;
  for(let i=0;i<6;i++)if(!(s.lost&(1<<i)))pilots++;
  if(wingPrevious>0&&s.reloadWing<=0)wingTime=time+1.7;
  wingPrevious=s.reloadWing;
  const state=repairTime>time?'Repaired':s.disruption>0?'Jammed '+Math.ceil(s.disruption)+'s':
    s.reloadWing>0?'Resupply '+Math.ceil(s.reloadWing)+'s':wingTime>time?'Resupplied':
    s.quiet?'Standby':s.pinned&&core.enemies.some(e=>e.id===s.pinned&&e.kind&&!e.incoming&&Math.hypot(s.x-e.x,s.y-e.y)<=1650)?'Focused':'Patrol';
  textAt('wingCrew','Wing '+pilots+'/6');
  textAt('wingStatus',state);
  $('wingStatus').className=s.disruption>0?'jam':repairTime>time||wingTime>time?'saved':'';
}
let planning=false,intro=null;
const registry=['PG-01','PG-08','PG-12','PG-17','PG-24','PG-31'];
function launchPanel(){
  const ship=activeRun?s.ship:p.selected;
  $('mapUI').classList.toggle('simple',!planning);
  button('academy').hidden=activeRun;
  textAt('firstWatch',registry[ship]+'   /   '+ships[ship][1]+'     ·     '+playerName);
  textAt('planText',planning?'Quick launch':'Mission setup');
  textAt('mapObjective',!planning&&!current?
    ['Stop '+strainNames[strain],'Destroy Red Crown','Destroy '+strainNames[strain]+' and the cruiser'][operation]+' before '+theaterLimits[prefs.difficulty].city+' buildings fall. Protect Mina’s ferry, Lantern Six.':missions[current].objective);
  button('deploy').innerHTML=badge('play')+(planning?'Mission briefing':'Launch mission')+badge('go');
  paintIcons(button('deploy'));
  fx.prime(current+1,ship,operation);
}
const voiceStarts=[0,4,7.7,11.54,15.22,18.86,22.65,26.77,30.20,33.68,37.31,41.27,45,48.8,52.27,56,59.9,63.8];
const voiceEnds=[3.2,6.8,10.5,14.2,18.47,22.08,25.86,29.54,32.78,36,39.88,44.1,48.18,51.46,55.26,59.25,63.07,66.35];
let voiceFile,voiceNode,voiceGeneration=0;
function stopRadio(){
  voiceGeneration++;
  if(voiceNode){voiceNode.stop();voiceNode=null}
}
async function radioVoice(i){
  stopRadio();
  const ctx=sfx.context(),token=voiceGeneration;
  if(!prefs.voice||prefs.mute||!prefs.volume||!ctx)return;
  try{
    voiceFile??=ctx.decodeAudioData(Uint8Array.from(atob('INLINE(comms.mp3)'),ch=>ch.charCodeAt(0)).buffer);
    const data=await voiceFile;
    if(token!==voiceGeneration)return;
    const gain=ctx.createGain();
    gain.gain.value=prefs.volume/100;
    gain.connect(ctx.destination);
    const line=ctx.createBufferSource();
    line.buffer=data;line.connect(gain);
    line.onended=()=>{gain.disconnect();if(voiceNode===line)voiceNode=null};
    line.start(0,voiceStarts[i],voiceEnds[i]-voiceStarts[i]);
    voiceNode=line;
  }catch{voiceFile=null}
}
let seen=0,lesson=0,lessonDelay=0,lessonInput=0,alarmAt=0,nextCall=0,readiness=0,warned=false;
function bridgeSave(){return {seen,lesson,warned}}
function resetBridge(data){
  signalTime=repairTime=wingTime=-1;wingPrevious=s.reloadWing;
  seen=data?.seen|0;lesson=data?.lesson|0;warned=!!data?.warned;
  lessonDelay=0;lessonInput=0;alarmAt=0;nextCall=7;readiness=0;
  radioEnd=-1;$('radio').hidden=true;
}
function endLesson(){
  lesson=4;prefs.tutorial=0;$('lesson').hidden=true;save();
}
const scouted=new Set();
let scoutUntil=0;
function scoutContact(raidOnly=false){
  if(mode!=='battle'||page||intro||s.phase!==1)return false;
  if(focus||tapped||paint||targeting||designate||dragMap||pivot||barrageTap||pressed.has('Space')||(fire&117))return false;
  if(s.quiet&&s.transit<6)return false;
  const live=core.enemies.filter(e=>e.kind&&e.hp>0&&!e.incoming&&
    !(e.id===s.gateID&&e.age<1.25)&&(!raidOnly||e.id===s.saboteur));
  if(!live.length){tip(raidOnly?'Raider not in sight':'No contacts on radar',1.2);return false}
  const time=s.elapsed+s.transit;
  if(!fx.free()||time>=scoutUntil||raidOnly||live.every(e=>scouted.has(e.id)))scouted.clear();
  const priority=e=>e.id===s.saboteur?0:e.kind===4?1:e.kind===5?2:3;
  const range=e=>Math.hypot(e.x-s.x,e.y-s.y);
  const target=live.filter(e=>!scouted.has(e.id)).sort((a,b)=>priority(a)-priority(b)||range(a)-range(b))[0];
  scouted.add(target.id);scoutID=target.id;scoutUntil=time+3;
  // Use the pending center so two taps in a single frame don't add both camera offsets.
  const {free,freeX,freeY,cx,cy}=fx.flightPose();
  const [ox,oy]=fx.projectTarget(free?freeX:cx,free?freeY:cy);
  const [x,y]=fx.projectTarget(target.x,target.y);
  edge=null;fx.pan(x-ox,y-oy);
  const raider=s.sector===1?'Gold bomber':'Gold raider';
  const name=target.id===s.saboteur?raider:target.kind===4?$('bossName').textContent:contactTitle(target);
  tip(name+'   /   '+(live.length>1?'J next   ·   ':'')+'H return',1.6);
  return true;
}
const instructions=[
  ['Steer with WASD or arrows. Scroll or pinch to zoom.','Drag on the left to steer your ship.'],
  ['Point at an enemy. Click a marked part to fire.','Tap a contact on the right to aim and fire.'],
  ['Hold Space to fire all ready guns at your cursor.','Tap Aim barrage, then tap the enemy.'],
  ['Press E to block incoming fire for 2.4 seconds.','Tap Shield to block fire for 2.4 seconds.']
];
function bridgeHud(){
  rescueHUD();reserveHUD();
  const city=s.sector===1,limit=theaterLimits[s.difficulty].city;
  $('district').hidden=!city;
  if(city){
    const intact=Math.max(0,limit-s.ruins),percent=Math.ceil(100*intact/limit);
    textAt('districtCount',percent+'%  ·  '+intact+'/'+limit);
    bar('districtBar',intact/limit);
    $('districtBar').parentNode.setAttribute('aria-valuenow',percent);
    $('district').dataset.state=percent<=20?'critical':percent<=50?'warning':'safe';
  }
  const heal=Math.min(165,Math.ceil(s.armor-s.hull));
  const low=s.hull>0&&s.hull<=s.armor*.35&&s.phase===1;
  $('damageAlarm').hidden=!low;
  if(low)textAt('damageAlarm',s.kits?'Hull critical   /   K  •  Use repair kit':'Hull critical   /   No kits left');
  $('kitNow').classList.toggle('urgent',low&&s.kits>0);
  $('kitNow').disabled=!s.kits||heal<=0||mode!=='battle';
  textAt('kitLabel',s.kits&&heal>0?'Repair +'+heal+' hull':'Repair kit');
  textAt('kitStock','× '+s.kits);
  $('lesson').hidden=!(mode==='battle'&&prefs.tutorial&&lesson<4&&!low);
  if(!$('lesson').hidden){
    textAt('lessonCount','Flight 0'+(lesson+1)+' / 04');
    textAt('lessonText',lesson===1&&s.quiet&&s.transit<6?(touch?'Watch for the first contact.':'Shift-drag to pan. Press H to follow your ship.'):instructions[lesson][+touch]);
  }
}
function quickRepair(){
  if(mode!=='battle'||intro||s.phase!==1)return;
  if(!s.kits||s.hull>=s.armor){tip(s.kits?'Hull at full integrity':'No repair kits left');return}
  const before=s.hull;
  core.repair(0);
  if(s.hull<=before)return;
  repairTime=s.elapsed+s.transit+2;
  sfx.play('repair');radioVoice(7);comms('Repair complete. +'+Math.round(s.hull-before)+' hull.');
  nextCall=s.elapsed+s.transit+6;
  if(prefs.motion)$('kitNow').animate([{background:'#baffef',color:'#061426'},{background:'#06443a'}],{duration:660});
  saveFlight('battle');refresh();
}
const contactBook=[
  ['Ash Titan','アッシュタイタン','SOUNDER  /  01','Interrupt district strikes with the railgun.'],
  ['Rimeback','ライムバック','SOUNDER  /  02','Move outside the quake ring before impact.'],
  ['Sickle Maw','シックルモウ','SOUNDER  /  03','Use the railgun to interrupt repeated strikes.'],
  ['Red Crown','レッドクラウン','HELIX  /  FLAGSHIP','Break away from the marked strike zone.'],
  ['Devourer','デヴァウラー','RIFT  /  APEX','Fire through the exposed core.'],
  ['Kagerō','カゲロウ','HELIX  /  CRUISER','Aim for the reactor. Watch the broadside.']
];
function introduce(e){
  const code=e.kind===5?5:s.sector===3?4:s.contract===1?3:s.strain;
  const [name,kana,kind,advice]=contactBook[code];
  seen|=1<<e.kind;
  intro={x:e.x,y:e.y,blend:0,t:0,zoom:code<3?1.25:1.12};
  textAt('introName',name);textAt('introKana',kana);textAt('introClass',kind);textAt('introIntel',code===4?(touch?'Tap Orbit. Shield when the strike locks.':'C to orbit. E to shield when the strike locks.'):advice);
  release();$('encounter').classList.toggle('motion',!!prefs.motion);$('encounter').hidden=false;
  sfx.play('radio');radioVoice(8+code);nextCall=s.elapsed+s.transit+6;
}
function stopIntro(){
  if(!intro)return;
  intro=null;$('encounter').hidden=true;stopRadio();release();
}
function introTick(dt){
  const t=intro.t+=dt;
  const q=clamp(Math.min(t/.86,(3.85-t)/.74),0,1);
  intro.blend=prefs.motion?q*q*(3-2*q):0;
  fx.fight(0,false,null,null);
  if(t>=3.85)stopIntro();
}
function bridgeTick(dt){
  const time=s.elapsed+s.transit;
  if((!s.quiet||s.transit>=6)&&s.phase===1){
    const target=core.enemies.find(e=>{
      if((e.kind!==4&&e.kind!==5)||(seen&(1<<e.kind))||e.hp<=0||e.incoming||(e.id===s.gateID&&e.age<1.25))return false;
      const [x,y]=fx.projectTarget(e.x,e.y);
      return x>65&&x<1535&&y>35&&y<865;
    });
    if(target){introduce(target);return}
  }
  if(prefs.tutorial&&lesson<4){
    lessonDelay+=dt;
    if(s.pulse>0)lessonInput|=8;
    if(!s.quiet&&lesson===0)lessonInput|=1;
    if(lessonDelay>.65&&(lessonInput&(1<<lesson))){
      lessonDelay=0;
      if(++lesson===4)endLesson();
    }
  }
  const now=+(s.cannon<=0)+2*(s.salvo<=0)+4*(s.charge>=1)+8*(s.fish<=0&&s.arc<=0);
  const readyNow=now&~readiness;
  readiness=now;
  if(s.hull<=s.armor*.35){
    if(time>=alarmAt){
      alarmAt=time+14;nextCall=time+7;
      sfx.play('alarm');radioVoice(s.kits?5:6);comms(s.kits?'Hull critical. Press K to repair now.':'Hull critical. Take evasive action!');
    }
    return;
  }
  if(s.quiet&&time>=3.4&&time<4&&time>=radioEnd){
    comms(s.sector===1?'Mina has the last kids on Lantern Six. Clear her route.':s.sector===2?'Lantern Six is climbing. Intercept the relay raider.':'That’s your old tug calling. Cut the echo at its core.',4);
  }
  if(time<nextCall||s.quiet||time<radioEnd)return;
  let line;
  if(!warned&&s.sector===1&&s.ruins>=theaterLimits[s.difficulty].city*.5){
    line=[14,'District health at half. Stop those strikes.'];warned=true;
  }else if(readyNow&&now===15)line=[4,touch?'All guns ready. Tap Aim barrage.':'All guns ready. Aim and hold Space.'];
  else if(readyNow&4)line=[3,'Railgun charged. Select 5 and aim for the core.'];
  else if(readyNow&2)line=[2,'Missiles reloaded. Select 2 to launch.'];
  else if(readyNow&1&&!auto)line=[1,'Cannon ready. Select 1 and fire.'];
  if(line){comms(line[1],3.6);radioVoice(line[0]);nextCall=time+13}
}
