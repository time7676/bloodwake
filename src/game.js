const $=id=>document.getElementById(id);
const canvas=$('field'),song=$('song'),panel=$('panel'),musicButton=document.querySelector('[data-action="sound"]');
const button=a=>document.querySelector('[data-action="'+a+'"]');
const images=Object.fromEntries([...document.images].map(i=>[i.id,i]));
const core=bridge(Uint8Array.from(atob('WASM_BYTES'),ch=>ch.charCodeAt(0)),LAYOUT_JSON);
const {s,p}=core;
const book=pilotBook(),saved=book.current;
let stored=true;
checkpoint=saved?.run||null;
let grades=pilotGrades(saved);
playerName=pilotName(saved?.name,book.active);
if(saved?.fleet)core.restore(saved.fleet);
if(ports[saved?.port])setPort(saved.port);
const initialPrefs={resolution:1,damageNumbers:1,volume:72,music:38,mute:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,difficulty:0,voice:1,tutorial:1,frame:0,bus:0};
const prefs={...initialPrefs,...saved?.prefs};
const ships=[
  ['iso','Vanguard','1,100 hull. Balanced power and handling.'],
  ['heavy','Ironclad','1,420 hull. +19% damage, −21% speed.'],
  ['carrier','Skylance','880 hull. +22% speed, +80% allied damage. Support reloads in 18s.'],
  ['vesper','Vesper','+28% rail damage. Rail charges in 68% of normal time.'],
  ['citadel','Citadel','+22% cannon damage. 15% shorter reload. Heavy armor.'],
  ['eidolon','Eidolon','Allies deal 115% more damage. Support reloads in 15s.']
];
const chassis=[
  ['Interceptor',7,22,36,[77,82,56]],['Siege carrier',11,22,144,[100,65,56]],['Flight carrier',8,20,36],
  ['Lance frigate',7,22,36],['Linebreaker',11,22,144],['Command carrier',8,20,36]
];
const buses=['Gunnery','Barrier','Command'];
const busText=['+10% gun damage','+135 shield capacity','+45% allied damage'];
let strain=0,operation=0,cycleIndex=0,spacing=0,barrage=0,mark=null,paint=false,dragMap=null,edge=null;
const tiers=[['hull','Hull','hull','+115 hull'],['cannon','Cannon','cannon','+16% damage'],['rocket','Missiles','rockets','+16% damage'],['torpedo','Torpedo','torpedo','+16% damage'],['arc','Arc','arc','+16% damage'],['rail','Railgun','rail','+16% damage'],['wing','Allies','wing','+18% damage'],['turret','Sub guns','turret','+15% damage']];
const slots=[
  ['1','cannon','Cannon',16,'cannon',3.6,'Nine ballistic shells'],
  ['2','rocket','Missiles',1,'salvo',8,'Homing missile swarm'],
  ['3','torpedo','Torpedo',32,'fish',10,'Three guided heavy warheads'],
  ['4','arc','Arc',64,'arc',6,'Chain lightning across nearby enemies'],
  ['5','rail','Railgun',4,'charge',1,'Piercing beam through the target'],
  ['Q','turret','Sub guns',128,'sub',1,'Gatling and flak auto • laser on aimed fire'],
  ['E','pulse','Shield',2,'pulse',13,'Clear shots and block damage for 2.4 seconds'],
  ['R','mech','Support',256,'drop',24,'R to deploy for 12 seconds. U to change unit.']
];
const mods=[['cannon','Hot barrels','+25% damage from ship weapons.'],['shield','Bulwark','+250 hull and +160 shield capacity.'],['rocket','Swarm bay','18 missiles every 6s instead of 12 every 8s.'],['wing','Escort wing','Two extra fighters cover your flanks.']];
const subs=['Gatling','Flak','Laser'];
const friendly=['Cadet','Standard','Veteran'];
const $$=q=>document.querySelectorAll(q);
let mode='home',page='',resumePage='',current=0,choice=0,route=1,activeRun=false;
const touch=matchMedia("(pointer: coarse)").matches;
let targeting=false, designate=null, battery=0, auto=false, tapped=null, directPanel=false;
const selectGun=bit=>{const k=slots.findIndex(s=>s[3]===bit);if(k>=0&&k<5)battery=k};
function damageControl(){
  directPanel=mode==='battle';
  if(directPanel)screen('pause');
  let damaged=0;
  for(let i=1;i<8;i++)if(s['hp'+i]<(damaged?s['hp'+damaged]:100))damaged=i;
  engineering(damaged);
}
let pivot=null,spin=0,way=null,early=null,barrageTap=null;
let gestureScale=0,wheelTime=-Infinity,panScroll=false;
let ready=false,orb,fx,width=0,height=0,turned=false,pressed=new Set(),aim=null,stick=null,focus=false,fire=0,swipe=null;
let last=0,elapsed=0,skip=0,endDelay=0,impact=false,earnings=0,accum=0,alertText='',alertEnd=0;
const format=n=>String(n).padStart(6,'0');
const cash=n=>n.toLocaleString('en-US');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const textAt=(id,x)=>{const el=$(id);if(el.textContent!==String(x))el.textContent=x};
const bar=(id,v)=>$(id).style.width=clamp(v*100,0,100)+'%';
const badge=n=>`<i data-icon="${n}"></i>`;
function save(){
  stored=book.write({fleet:{...p},prefs:{...prefs},run:checkpoint,grades:[...grades],name:playerName,port:portIndex});
  $('pilotSwitch').classList.toggle('saved',!!checkpoint);
  textAt('pilotTitle',stored?(checkpoint?'M0'+checkpoint.stage+' / '+playerName:playerName):'NO SAVE');
  textAt('level','LV. '+String(p.level).padStart(2,'0'));textAt('best',format(p.best));textAt('credits',cash(p.credits)+' CR');
}
function mix(){
  sfx.volume(prefs.mute?0:prefs.volume/100);
  sfx.weather?.(mode==='battle'&&s.sector===1?1:0);
  sfx.engine(mode==='battle'?.37:.11);
  if(prefs.mute)stopRadio();
  song.volume=prefs.mute?0:(prefs.music/100)*(mode==='battle'?.77:mode==='map'?.42:.24);
  musicButton.innerHTML=badge(prefs.mute?'mute':'sound');paintIcons(musicButton);
  musicButton.title=prefs.mute?'Unmute (M)':'Mute (M)';
  musicButton.setAttribute('aria-label',prefs.mute?'Unmute':'Mute');
}
function audioStart(){
  sfx.unlock();sfx.wake();
  if(song.paused&&!prefs.mute&&prefs.music>0)song.play().catch(()=>{});
}
function resize(){
  turned=innerHeight>innerWidth;
  width=turned?innerHeight:innerWidth;height=turned?innerWidth:innerHeight;
  const root=$('stage');
  root.style.width=width+'px';root.style.height=height+'px';
  root.style.transform=turned?'translateX('+height+'px) rotate(90deg)':'none';
  document.documentElement.style.fontSize=Math.min(width/92,height/49)+'px';
  fx?.resize(width,height);
  if(ready&&['pause','end'].includes(mode))fx.fight(0,false,null,null);
  if(ready&&mode==='home'&&!graphicsHold&&!fx.graphicsLost())fx.title(elapsed);
}
const cmd=(action,name,ic='go',primary=false)=>`<button data-action="${action}" class="cmd ${primary?'primary':''}">${name}${badge(ic)}</button>`;
function release(){
  scouted.clear();scoutID=0;
  gestureScale=0;wheelTime=-Infinity;barrageTap=null;
  targeting=paint=false;edge=dragMap=mark=null;barrage=0;canvas.style.cursor=mode==='battle'?'none':'';tapped=null;designate=null;pivot=null;spin=0;pressed.clear();focus=false;aim=stick=swipe=null;fire=0;
}
function screen(state){
  if(state!=='battle')stopIntro();
  if(state!==mode)stopRadio();
  mode=state;release();
  if(mode!=='battle')$('deployStrip').hidden=true;
  $('mapUI').classList.toggle('live',state==='overview');
  button('deploy').innerHTML=badge(state==='overview'?'target':'play')+(state==='overview'?'Back to battle':'Mission briefing')+badge('go');
  paintIcons(button('deploy'));
  $('home').hidden=mode!=='home';$('mapUI').hidden=!['map','overview'].includes(mode);
  $('hud').hidden=!['battle','pause','end'].includes(mode);
  button('pause').hidden=mode!=='battle';
  $('tools').hidden=['home','dive','end','pause'].includes(mode);
  canvas.style.cursor=mode==='battle'?'none':['map','overview','home'].includes(mode)?'grab':'default';
  if(state==='dive'&&prefs.motion){
    $('overlay').style.pointerEvents='none';$('overlay').inert=true;
  }else{
    $('overlay').hidden=true;$('overlay').style.cssText='';$('overlay').inert=false;panel.innerHTML='';
  }
  page='';
  if(mode==='map')launchPanel();
  mix();
}
function dialog(id,tag,heading,body,kind='',close=true){
  page=id;release();
  panel.className=kind;panel.dataset.page=id;
  panel.dataset.status=mode==='end'?(s.phase===4?'win':'loss'):'';
  panel.innerHTML=`<div class="tag">${tag}</div><h2 id="heading">${heading}</h2>${close?' <button class="x" aria-label="Close" data-action="back">'+badge('close')+'</button>':''}${body}`;
  paintIcons(panel);$('overlay').hidden=false;
}
function pause(){
  if(mode!=='battle'&&mode!=='overview')return;
  saveFlight('battle');screen('pause');pauseMenu();
}
function pauseMenu(){
  dialog('pause','Mission 0'+s.sector+'  /  '+missions[s.sector-1].zone,'Paused',
   cmd('resume','Resume','play',true)+cmd('sortie','Fleet bay','mech')+cmd('damage','Damage control','repair')+cmd('help','How to play','book')+cmd('settings','Settings','gear')+cmd('saveHome','Save & return','credit')+cmd('quit','Abandon campaign','back'));
}
function back(){
  sfx.play('back');
  if(page==='sortie'){closeBay();return}
  if(page==='pilotName'||page==='resetPilot'){profileMenu();return}
  if(page==='dock'&&resumePage==='academy'){academy();return}
  if(page==='academy'&&mode==='end'){results();return}
  if(page==='hangar'){dock();return}
  if(page==='engineering'){
    if(mode==='pause'){refresh();if(directPanel)screen('battle');else pauseMenu()}
    else dock();
    return;
  }
  if(page==='pause'){screen('battle');return}
  if(page==='results'||page==='refit')return;
  if(page==='dock'&&resumePage==='results'){resumePage='';results();return}
  if(mode==='pause'){pauseMenu();return}
  screen(mode);
}
function help(){
  const guide=[
    ['wing','Flight',[
      ['WASD','Steer with WASD or arrows. On touch, drag the left side.'],
      ['Zoom','Scroll, pinch or use + and −. Shift-drag or middle-drag to pan.'],
      ['J / H','J cycles contacts. Click a radar blip to inspect it. H follows your ship.'],
      ['Z / X','Rotate the camera or right-drag. Press 0 to reset.'],
      ['C / G','C circles a boss. G opens the tactical map. Click its grid to fly there.']
    ]],
    ['target','Gunnery',[
      ['Click / I','Click to mark and fire. I cycles cannon marks. L clears.'],
      ['1 – 5','Choose a gun. The cannon tracks a mark. Aim the other guns yourself.'],
      ['Parts','Hover to find weak points. Hit the orange core with the railgun or laser.'],
      ['Space','Tap to fire a barrage. Hold to direct each shot with your cursor.'],
      ['Q / T','Q cycles gatling, flak and laser. Hold to fire laser. T toggles auto cannon.']
    ]],
    ['shield','Support',[
      ['E','Block damage for 2.4 seconds. Watch for red strike warnings.'],
      ['U / R','U opens the fleet bay. R deploys selected support for 12s.'],
      ['B','Click a zone to drop five bombs. B cancels. Spare the city.'],
      ['K / V','K repairs up to 165 hull. V opens damage control to fix a system.'],
      ['Raid','Keep the gold target marked until destroyed to gain 2.4 s of protection.']
    ]]
  ];
  const cards=guide.map(([ic,title,rows])=>`<section><h3>${badge(ic)}${title}</h3>${rows.map(([key,copy])=>`<div><kbd>${key}</kbd><span>${copy}</span></div>`).join('')}</section>`).join('');
  dialog('help','Pacific Guard   /   Flight manual','How to play',
    `<div class="flightGuide">${cards}</div><div class="guideFoot"><span>Esc pauses to save · Load Game resumes · Enter skips arrival · ? controls</span>${cmd('back',mode==='pause'?'Back to pause':'Got it','check',true)}</div>`,'wide');
}
function options(key,labels,pos,locked=false){
  return `<div class="options">${labels.map((v,i)=>`<button class="option ${i===pos?'active':''}" data-action="option" data-key="${key}" data-value="${i}" ${locked?'disabled':''}>${v}</button>`).join('')}</div>`;
}
function settings(){
  const slider=(id,label)=>`<div class="row"><label for="${id}">${label}</label><input type="range" id="${id}" min="0" max="100" value="${prefs[id]}"><output>${prefs[id]}%</output></div>`;
  dialog('settings','Bridge controls','Settings',slider('music','Music')+slider('volume','Effects')+
  `<div class="row"><label>Japanese voice</label>${options('voice',['Off','On'],prefs.voice)}</div>
  <div class="row"><label>Flight tutorial</label>${options('tutorial',['Off','On'],prefs.tutorial)}</div>
  <div class="row"><label>Cinematic motion</label>${options('motion',['Off','On'],Number(prefs.motion))}</div>
  <div class="row"><label>Render limit</label>`+options('resolution',['900p','1440p','4K'],prefs.resolution)+`</div>
  <div class="row"><label>Damage numbers</label>${options('damageNumbers',['Off','On'],Number(prefs.damageNumbers))}</div>
  <div class="row"><label>Difficulty</label>${options('difficulty',friendly,prefs.difficulty,activeRun)}</div>
  <p>${activeRun?'Difficulty is locked for this campaign.':stored?'Fleet upgrades and credits save in this browser.':'Storage unavailable. Progress lasts until you close this tab.'}</p>`+cmd('back','Done','check',true));
}
let fleetPage=0;
function escortCards(){
  return [['Shrike','Patrol frigate','Intercepts raiders first. Deals 106 damage per burst.'],['Lumen','Shield tender','Adds 24 shield per pulse and fires a light cannon.'],['Maul','Siege destroyer','Fires a 228 damage blast that hits nearby targets.']].map(([name,role,desc],i)=>{
    const commissioned=p.division&(1<<i),cost=1000+i*850,req=2+i*2,locked=p.hull<i+1||p.level<req;
    return `<article class="card ${commissioned?'equipped':''}"><canvas class="hullPreview squadPreview" width="700" height="252" data-escort="${i}" aria-label="${name}"></canvas><h3>${name}<small>${role}</small></h3><p>${desc}</p>
    <small class="squadReq">LV. ${req}  /  HULL ${i+1}  /  ${cash(cost)} CR</small>
    <button data-action="commission" data-value="${i}" class="minor ${commissioned?'on':'afford'}" ${commissioned||locked||p.credits<cost?'disabled':''}>${commissioned?'In formation':locked?'Locked':'Commission'}</button></article>`;
  }).join('');
}
function theaters(i){
  const el=$('theatres');el.hidden=activeRun||mode==='overview';
  if(el.hidden)return;
  const names=['First watch','Breach II','Breach III','Last light'];
  const k=Math.min(3,escalation+1);
  const hint=escalation===3?'Maximum threat. +75% CR':core.tier(k)?'Higher threat pays 25% more base CR per tier.':'Next tier needs clearance, Hull '+(k*2-1)+(k>1?' and Allies '+(k-1):'')+'.';
  el.innerHTML=`${i===0?'<div class="theatreTitle">Defense zone &nbsp; '+grades.filter(Boolean).length+'/8 cleared'+(grades[portIndex]?'  /  Best '+['','C','B','A','S'][grades[portIndex]]:'')+'</div><div class="portlist">'+ports.map(([n,z,x,y,code],k)=>'<button class="'+(k===portIndex?'active ':'')+(grades[k]?'clearPort':'')+'" data-action="port" title="'+z+(grades[k]?' · '+['','C','B','A','S'][grades[k]]:'')+'" aria-label="'+z+'" data-value="'+k+'">'+code+'</button>').join('')+'</div>':''}
  <div class="cycles">${names.map((n,j)=>'<button title="'+n+'" data-action="tier" '+(core.tier(j)?'':'disabled')+' class="'+(j===escalation?'active':'')+'" data-value="'+j+'">'+['I','II','III','IV'][j]+'</button>').join('')}<strong>${names[escalation]} +${escalation*25}%</strong></div>
  <div class="tierHint">${hint}</div>`;
}

const shipItem=i=>i<3?i:i+8;
const fleetRanks=[1,1,1,3,5,7];
function dock(){
  const fleet=ships.slice(fleetPage*3,fleetPage*3+3).map(([id,name,desc],slot)=>{
    const i=slot+fleetPage*3;
    const cost=core.price(shipItem(i)),equipped=i===p.selected,locked=cost>0&&p.level<fleetRanks[i];
    const [role,main,sub,cells]=chassis[i];
    const values=[core.armor(i),Math.round(100*core.thrust(i)),Math.round((i===5?215:i===2?180:100)*(prefs.bus===2?1.45:1))];
    const ratings=values.map((n,j)=>Math.min(100,100*n/[2550,148,312][j]));
    const stats=['Hull','Thrust','Support'].map((label,j)=>`<span>${label}<b style="--v:${ratings[j]}%"></b><strong>${j?values[j]+"%":cash(values[j])}</strong></span>`).join('');
    return `<article class="card ${equipped?'equipped':''}"><canvas class="hullPreview" title="Inspect in HQ dock" data-action="hangar" data-value="${i}" aria-label="${name}" width="700" height="252"></canvas><h3>${name}<small>${role}</small></h3><div class="shipRatings">${stats}</div>
      <div class="ports">${main} MAIN &nbsp; ${sub} SUB &nbsp; ${cells} CELLS</div><p>${desc.replace(/^[0-9,]+ hull[.,] */,"").replace(/^./,c=>c.toUpperCase())} ${cash(fleetShield(i))} shield.</p>
      <button class="minor ${equipped?'on':cost<=p.credits?'afford':''}" data-action="buy" data-value="${i}" ${equipped||locked||cost>p.credits?'disabled':''}>${equipped?'Equipped':locked?'LV. '+fleetRanks[i]+'   /   '+cash(cost)+' CR':cost?'Buy • '+cash(cost)+' CR':'Equip'}</button></article>`;
  }).join('');
  const upgrades=tiers.map(([ic,label,key,info],i)=>{
    const cost=core.price(i+3);
    return `<button class="rank" aria-label="${label} upgrade, ${info}, level ${p[key]} of 5" title="${!i&&p.fortify===3?'+135 hull':info} per upgrade" data-action="engineer" data-value="${i}">${badge(ic)}<span>${label}<em style="--rank:${p[key]*20}%"></em></span><small>${i&&p['hp'+i]<100?'<b>'+p['hp'+i]+'%</b> ':''}${cost?cash(cost):'MAX'}</small></button>`;
  }).join('');
  dialog('dock','Fleet command  /  LV. '+p.level+'   •   '+(p.level===30?'MAX':(p.xp%500)+' / 500 XP'),'Shipyard',
    `<div class="currency"><button class="captainLink hqLink" data-action="hangar" data-value="${p.selected}">${badge('dock')} HQ dock</button><button class="captainLink" data-action="eng-captain">${badge('up')} Captain skills <b>${core.points()} SP</b></button><span>${p.victories} WINS</span>${badge('credit')} ${cash(p.credits)} CR</div><div class="shipTabs">${['Line fleet','Specialists','Escorts'].map((n,j)=>'<button data-action="fleetpage" data-value="'+j+'" class="'+(j===fleetPage?'on':'')+'">'+n+'</button>').join('')}<small>${fleetPage===2?'Allies upgrades boost escort fire':('Hull '+p.hull+' / '+(100+p.hull*5)+'% length')}</small></div><div class="fleet">${fleetPage===2?escortCards():fleet}</div>
    <div class="dockTitle">System blueprints <small>+5% per extra matching custom model &nbsp; / &nbsp; +8% at 3 total main ranks with all guns ≥75%</small></div>
    <div class="ranks">${upgrades}</div>
    <div class="row bus"><label>Power routing</label>${options('bus',buses,prefs.bus)}<span class="fine">${busText[prefs.bus]}</span><b>${fleetPower(p.selected,p.fit).toFixed(2)}× GUNS</b></div>
    <div class="row"><label>Support</label><button class="minor afford" data-action="sortie">Fleet bay &nbsp; / &nbsp; ${reserveUnit().name} &nbsp; ▸</button><span class="fine">${reserveUnit().role} &nbsp; / &nbsp; 12s deployment</span><button class="minor afford" data-action="back">Done</button></div>`,'dock');fx.preview();
}
function commendation(){
  const g=core.grade();
  return '  /  Grade '+['F','C','B','A','S'][g]+(g>=3?'  +'+(g===4?100:50)+' XP':'');
}
function results(){
  const win=s.phase===4;
  dialog('results',win?'Earth secured'+missionBonus()+commendation():'Mission failed  /  '+missions[s.sector-1].name,win?'Victory':failureTitle(),
  `<div class="stats">${[['Score',format(s.score)],['Kills',s.kills],['Credits','+'+cash(earnings)]].map(([a,b])=>`<div class="stat"><span class="tiny">${a}</span><strong>${b}</strong></div>`).join('')}</div>
  <p>${win?lanternEnding():failureReport()}</p>`+
  (win?cmd('start','New campaign','redo',true):cmd('retry','Retry '+missions[current].name,'redo',true))+cmd('academy','Upgrades  •  '+cash(p.credits)+' CR','up')+cmd('home','Main menu','back'),'',false);
}
function pick(index){
  current=index;
  const m=missions[index];
  theaters(index);
  textAt('mapTag','Earth   /   Mission 0'+(index+1)+'   •   '+friendly[prefs.difficulty]);
  textAt('mapName',m.name);textAt('mapObjective',m.objective);
  $('locations').innerHTML=missions.map((a,i)=>`<button class="location ${i===index?'current':''}" data-action="location" data-value="${i}" ${activeRun&&i!==current?'disabled':''}><b>0${i+1}</b>${a.zone}<small>${activeRun&&i<current?'Cleared':a.type}</small></button>`).join('');
  $('locations').querySelectorAll(':disabled').forEach(n=>n.style.opacity=.48);
  button('return').lastChild.textContent=activeRun?'Leave campaign':'Main menu';
  if(mode==='map')launchPanel()
}
function map(index=0){
  planning=false;screen('map');pick(index);orb.start(index);
  if(index)orb.select(index);
}
function deploy(){
  if(!ready)return;
  if(mode==='overview'){screen('battle');return}
  way=mark=null;paint=false;battery=0;cycleIndex=spacing=barrage=0;
  if(!activeRun){core.start(prefs.difficulty,prefs.frame);core.stage(current+1)}
  core.supplies(packageIndex,prefs.bus);core.contract(operation);core.strain(strain);core.orders(escalation,portIndex);core.approach(Math.floor(Math.random()*3));activeRun=true;screen('dive');fx.reset();
  resetBridge();skip=0;impact=false;accum=0;saveFlight('battle');sfx.play('launch');
}
function begin(){
  screen('battle');
  for(let i=0;i<2;i++)step();
  alertEnd=0;
  comms(s.sector===2?'Approaching low orbit. Protect the convoy.':'Kurose here, Captain. Under way. Stay on course.',3.4);
  radioVoice(s.sector===2?16:0);
  if(prefs.motion)$('hud').animate([{opacity:0},{opacity:1}],{duration:670,easing:'ease-out'});
  refresh();
}
let radioEnd=-1;
function comms(message,seconds=3.25){
  radioEnd=s.transit+s.elapsed+seconds;
  textAt('radioText',message);
  $('radio').hidden=false;
  if(prefs.motion)$('radio').animate([{transform:'translateX(-25%)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:210,easing:'ease-out'});
}
function tip(name,duration=2){alertText=name;alertEnd=s.elapsed+s.transit+duration}
function finish(){
  earnings=core.claim();
  if(s.phase===2&&s.sector===1)grades[portIndex]=Math.max(grades[portIndex],core.grade());
  if(s.phase===2){choice=refitDefault();route=s.route||1;saveFlight('refit')}
  else {checkpoint=null;save()}
  screen('end');if(s.phase!==3)radioVoice(15);
  endDelay=fx.lossDuration?.()||(s.sector===2?1.9:s.sector===3?3.85:2.62);
  if(fx.lossDuration?.())$('hud').hidden=true;
  else sfx.play(s.phase===3?'alarm':'victory');
  refresh();
}
function next(){
  if(core.next(choice,route)){map(s.sector-1);saveFlight('map');sfx.play('repair')}
}
function leave(){
  dialog('quit','End this run','Leave campaign?',`<p>Banked credits and fleet upgrades stay in your shipyard. Current mission progress will be lost.</p>`+cmd('cancel','Keep playing','play',true)+cmd('abandon','Abandon campaign','back'),'',false);
}
$('arsenal').innerHTML=slots.map(([key,ic,label,bit,,,info])=>`<button class="weapon" data-fire="${bit}" aria-label="${label}" title="${info}"><kbd>${key}</kbd>${badge(ic)}<span>${label}<em></em></span><u></u></button>`).join('');
const hudSlots=[...$$('.weapon')].map(el=>[el,el.querySelector('em'),el.querySelector('u')]);
function strikeClear(){
  return s.threat===1&&Math.hypot(s.x-s.targetX,(s.y-s.targetY)/.55)>=s.radius;
}
function strikeSafe(){
  return s.threat===1&&(strikeClear()||s.immune>s.beam);
}
function refresh(){
  textAt('bomb',s.bomb>0?'B / Bombs  '+Math.ceil(s.bomb)+'s':targeting?'Cancel run':'B / Bombing run');
  $('bomb').disabled=s.bomb>0;
  $('bomb').classList.toggle('active',targeting);
  missionHUD();bridgeHud();battleInstruments();
  textAt('score',format(s.score));textAt('combo',s.chain>0?s.chain+' CHAIN':'');
  textAt('sector','MISSION 0'+s.sector+' / 03');textAt('place',missions[current].zone);
  bar('hp',s.hull/s.armor);bar('sp',s.shield/s.capacity);
  textAt('life',Math.ceil(s.hull)+' / '+s.armor);textAt('barrier',Math.ceil(s.shield)+' / '+s.capacity);
  $('hp').style.background=s.hull/s.armor<.3?'var(--red)':'#fff4e7';
  $('boss').hidden=s.boss<=0||!!(s.quiet&&s.transit<6);textAt('bossName',s.sector===1?(s.contract===1?'Helix   /   Red Crown':strainNames[s.strain]):'The Devourer');
  bar('bossHp',s.boss);textAt('bossValue',Math.ceil(s.boss*100)+'%');
  $('circle').hidden=!s.bossSeen||!!s.quiet;$('circle').classList.toggle('active',!!s.orbit);
  textAt('circle',s.orbit?'C   /   Orbit on':'C   /   Orbit');
  const broad=core.enemies.find(e=>e.kind===5);
  $('hostile').hidden=!broad;
  if(broad)bar('hostileHp',broad.hp/broad.armor);
  textAt('hullName',registry[s.ship]+'  '+ships[s.ship][1]+'  /  '+buses[s.bus]);
  for(let i=1;i<=7;i++){const hp=s['hp'+i];bar('sys'+i,hp/100);$('sys'+i).style.background=hp<65?'#ff583d':hp<85?'#ffae54':'#7be4df'}
  let count=0;
  const repair=$('damage'),worn=tiers.some((a,i)=>i&&s['hp'+i]<65);
  textAt('damage','V / Systems');
  repair.classList.toggle('worn',worn||s.hull<s.armor*.36);
  textAt('autoguns',fx.hasPin()?'T / Gun lock':auto?'T / Auto gun':'T / Manual');
  textAt('follow',fx.free()?'H / Follow':'H / Ship');
  $('follow').classList.toggle('free',fx.free());
  const speed=Math.round(Math.hypot(s.vx,s.vy/.55));
  textAt('flightdata',(fx.free()?'PAN':'NAV')+'   '+Math.round(s.x)+' '+Math.round(s.y)+'   /   '+speed+' u/s');
  $('clearMark').hidden=!s.pinned;
  $('autoguns').classList.toggle('enabled',!!(auto||fx.hasPin()));
  textAt('zoomRate',Math.round(fx.zoom()/.47*100)+'%');
  slots.forEach(([key,ic,label,bit,stat,base],i)=>{
    const [btn,txt,fill]=hudSlots[i],model=(s.fit>>((i+1)*2))&3;
    const max=stat==='salvo'&&s.modules&4?6:stat==='drop'&&s.ship===2?18:stat==='drop'&&s.ship===5?15:base;
    const duration=i<5?max*(s.ship===4&&i===0?.85:1)*[1,1.2,.75,1.15][model]/(s.cargo===3&&s.elapsed<20?1.3:1):max;
    const v=stat==='charge'?s.charge:stat==='sub'?1:clamp(1-s[stat]/duration,0,1);
    if(i<5&&v===1)count++;
    btn.classList.toggle('wait',v<1);fill.style.width=(v*100)+'%';
    btn.classList.toggle('armed',battery===i);
    btn.classList.toggle('worn',i<5&&s['hp'+(i+1)]<65||i===5&&s.hp7<65);
    const em=stat==='cannon'&&s.salvos?(s.fireDelay>0?'Salvo':'Aiming'):stat==='charge'&&s.windup>0?(s.windup<.002?'Aiming':'Charging'):stat==='sub'?subs[s.sub]:stat==='drop'&&s.mech>0?'Live '+Math.ceil(s.mech)+'s':v===1?'Ready':stat==='charge'?Math.floor(v*100)+'%':Math.ceil(s[stat])+'s';
    if(txt.textContent!==em)txt.textContent=em;
  });
  $('broadside').classList.toggle('disabled',!count);
  const danger=s.boss>0&&s.threat!==0&&s.beam<=2.2&&s.beam>0;
  const clear=strikeClear();
  const strike=clear?'Strike clear  /  Stay outside':s.immune>s.beam?'Strike covered  /  Shield active':
    s.pulse>0?'Strike locked  /  Leave the ring':touch?'Strike locked  /  Tap Shield':'Strike locked  /  E to shield';
  const warning=['',strike,'District targeted  /  Rail hit interrupts','Quake incoming  /  Gain distance'][s.threat];
  $('notice').classList.toggle('alert',danger);
  $('notice').classList.toggle('safe',danger&&strikeSafe());
  textAt('notice',danger?warning:targeting?'Tap the strike zone   /   B cancels':paint?'Aim barrage   /   Click to fire':s.elapsed+s.transit<alertEnd?alertText:s.quiet>0?(touch?'Cruising   /   Tap right to engage':'Cruising   /   Enter to skip'):s.gate>0?'Warp signature    /    '+s.gate.toFixed(1)+'s':s.boss&&!s.lock?'Target out of range   /   C to pursue':s.windup>0&&s.windup<.002?'Aligning railgun':'');
}
function step(){
  let dx=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
  let dy=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));
  if(stick){dx=(stick.x-stick.ox)/60;dy=(stick.y-stick.oy)/60}
  fx.turn(spin||Number(pressed.has('KeyX'))-Number(pressed.has('KeyZ')));
  [dx,dy]=fx.steer(dx,dy);
  if(dx||dy)way=null;
  if(way){
    const d=Math.hypot(way.x-s.x,way.y-s.y);
    if(d<34)way=null;
    else{dx=(way.x-s.x)/Math.max(115,d);dy=(way.y-s.y)/Math.max(115,d)}
  }
  if(fire&512)way=null;
  let direct=!designate&&(tapped||focus&&aim);
  const hold=pressed.has('Space')&&aim&&!targeting&&!designate&&!dragMap;
  const pointAt=targeting||dragMap||designate?null:tapped||barrageTap||aim;
  const solution=fx.sight(pointAt,!!(tapped||focus&&pointAt||hold||((fire&117)===117&&pointAt)),!!direct&&battery===0);
  if((fire&117)===117){
    fire&=~117;
    if(solution){
      mark=solution;barrage=117;paint=false;
    }else if(!designate&&!targeting)paint=!paint;
  }
  if(hold){mark=solution;paint=false}
  spacing=Math.max(0,spacing-1/60);
  let bits=fire|(tapped?4096:0);
  let point=designate;
  if(direct){
    point=solution||fx.screen(direct.x,direct.y);
    bits|=2056|slots[battery][3];
    barrage=0;
  }else if(!designate&&!s.windup&&!s.salvos&&!s.salvoLeft&&!spacing&&mark&&(hold||barrage)){
    for(let i=0;i<5;i++){
      const j=(cycleIndex+i)%5,slot=slots[j],bit=slot[3];
      if(!hold&&!(barrage&bit))continue;
      if(j===4?s.charge<1:s[slot[4]]>0){barrage&=~bit;continue}
      cycleIndex=(j+1)%5;barrage&=~bit;bits|=2056|bit;point=mark;spacing=.56;break;
    }
  }else if(((auto&&!s.quiet)||fx.hasPin())&&!designate&&!spacing&&!s.salvos&&!s.salvoLeft&&!s.windup&&s.lock&&s.cannon<=0&&!barrage&&!hold)bits|=16;
  const [tx,ty]=point||(aim?fx.screen(aim.x,aim.y):[s.x+500,s.y]);
  designate=null;tapped=barrageTap=null;
  if(prefs.tutorial&&lesson<4){
    if(dx||dy)lessonInput|=1;
    if(direct&&s.pinned)lessonInput|=2;
    if((bits&117)&&point&&point===mark)lessonInput|=4;
  }
  const priorLantern=s.lantern;
  fx.fireControl(1/60);fx.beforeDamage();core.tick(dx,dy,tx,ty,bits);fx.afterDamage();fire=0;
  if(bits&128)tip(s.sub===2?'Laser   /   Hold fire over target':subs[s.sub]+'   /   Ballistic defense online');
  for(let j=0;j<s.signals;j++)fx.event(core.events[j]);
  if(s.lantern!==priorLantern)receiveLantern();
  if(s.phase!==1)finish();
}
let graphicsHold=false;
function holdGraphics(){
  if(graphicsHold)return;
  graphicsHold=true;
  if(mode==='battle'||mode==='overview')pause();
  release();
  $('graphicsHold').hidden=false;
}
function resumeGraphics(){
  graphicsHold=false;
  $('graphicsHold').hidden=true;
  if(page==='pause')textAt('heading','Graphics restored · Paused');
  last=performance.now();
}
function frame(now){
  if(graphicsHold||fx.graphicsLost()){
    holdGraphics();last=now;requestAnimationFrame(frame);return;
  }
  try{runFlightFrame(now)}catch(error){
    // The canvas copy can throw before the asynchronous context-loss event.
    if(!fx.graphicsLost())throw error;
    holdGraphics();requestAnimationFrame(frame);
  }
}
function runFlightFrame(now){
  const dt=clamp((now-last)/1000,0,.083);last=now;elapsed+=dt;
  if(mode==='home'&&!page)fx.title(elapsed);
  if(page==='sortie'){renderBay(dt);requestAnimationFrame(frame);return}
  if(page==='hangar'){
    fx.dryDock($('serviceBay'),yardView,elapsed,dt);yardRead();
  }
  if(mode==='map')orb.draw(elapsed);
  if(mode==='overview'){
    accum+=dt*.24;
    while(accum>=1/60&&mode==='overview'){step();if(mode==='overview')fx.tacticalStep(1/60);accum-=1/60}
    if(mode==='overview')drawTactical();
  }
  if(mode==='dive'){
    skip+=dt/(prefs.motion?5.25:.43);
    const v=Math.min(1,skip);
    if(v<.112){
      const q=clamp(v/.112,0,1);
      $('overlay').style.opacity=1-q*q*(3-2*q);
      $('overlay').style.transform='translateX('+(-5*q*q)+'%)';
    }else $('overlay').hidden=true;
    if(v<.26)orb.draw(elapsed,v);
    else orb.descend(elapsed,v,fx,dt);
    if(v>=1)begin();
  }
  if(mode==='battle'){
    if(intro){introTick(dt);requestAnimationFrame(frame);return}
    accum+=dt;
    while(accum>=1/60&&mode==='battle'){step();accum-=1/60}
    if(mode==='battle')bridgeTick(dt);
    if(edge&&!dragMap&&!pivot&&!focus&&!pressed.has('Space'))fx.pan(edge.x*dt,edge.y*dt);
    if(s.elapsed+s.transit>=radioEnd)$('radio').hidden=true;
    refresh();fx.fight(dt,focus,aim,stick,1,targeting);
  }else if(mode==='end'&&endDelay>0){
    endDelay-=dt;fx.fight(dt,false,null,null);
    if(endDelay<=0){
      if(s.phase===2){
        choice=refitDefault();route=s.route||1;
        refit();
      }else {activeRun=false;sfx.play(s.phase===4?'victory':'defeat');results()}
    }
  }
  if((mode==='battle'||mode==='overview')&&(checkpointClock+=dt)>=5)saveFlight('battle');
  requestAnimationFrame(frame);
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else document.documentElement.webkitRequestFullscreen();
  }catch{}
}
function mute(){prefs.mute=!prefs.mute;mix();if(!prefs.mute)audioStart();save()}
function act(key,b){
  if(graphicsHold)return;
  if(!ready){early=[key,b];return}
  audioStart();
  if(key!=='back')sfx.play('select');
  const v=Number(b?.dataset.value);
  if(key==='sortie'){openBay();return}
  if(key==='inspectContact'){openBay(v);return}
  if(key.startsWith('unit-')){unitAction(key,v);return}
  if(key.startsWith('learn-')&&academyAction(key,v))return;
  if(key.startsWith('eng-')&&engineerAction(key,v))return;
  switch(key){
    case 'plan':planning=!planning;launchPanel();break;
    case 'academy':if(!activeRun){resumePage=page;academy()}break;
    case 'endLesson':endLesson();break;
    case 'skipIntro':stopIntro();break;
    case 'quickRepair':quickRepair();break;
    case 'retry':activeRun=false;auto=prefs.difficulty===0;resumePage='';map(current);break;
    case 'profiles':profileMenu();break;
    case 'pilot':changePilot(v);if(!page){if(checkpoint)continueFlight();else act('start')}break;
    case 'rename':pilotEdit(v);break;
    case 'create':changePilot(editingPilot,$('callsign').value);break;
    case 'resetPilot':
      if(page==='pilotName')dialog('resetPilot','Slot 0'+(editingPilot+1),'Replace pilot?', '<p>Erase this pilot’s fleet, progress and active campaign to start fresh. Your other pilots will keep their records.</p>'+cmd('profiles','Cancel','back',true)+cmd('confirmPilot','Erase this pilot','redo'));
      break;
    case 'confirmPilot':
      if(page==='resetPilot'&&editingPilot>=0&&editingPilot<3){
        book.entries[editingPilot]=null;changePilot(editingPilot,'');pilotEdit(editingPilot);
      }break;
    case 'continue':continueFlight();break;
    case 'saveHome':saveReturn();break;
    case 'abandon':checkpoint=null;save();activeRun=false;resumePage='';screen('home');break;
    case 'start':activeRun=false;auto=prefs.difficulty===0;operation=0;strain=0;packageIndex=0;resumePage='';map();break;
    case 'home':activeRun=false;resumePage='';screen('home');break;
    case 'return':if(activeRun)leave();else screen('home');break;
    case 'tactics':openTactical();break;
    case 'bomb':if(mode==='battle'&&!s.bomb){targeting=!targeting;paint=focus=false}break;
    case 'north':edge=null;fx.resetAngle();break;
    case 'markNext':fx.cycleMark();break;
    case 'scout':case 'scoutRaid':scoutContact(key==='scoutRaid');break;
    case 'follow':edge=null;if(fx.free())tip('Following flagship',1.1);fx.follow();break;
    case 'deploy':if(mode==='overview')deploy();else if(mode==='map'){if(planning)briefing();else act('launch')};break;
    case 'launch':
      if(mode==='map'&&(page==='brief'||!page)){
        if(!activeRun&&checkpoint)dialog('replace','Saved campaign','Replace current flight?', '<p>Your saved mission will be replaced. Your fleet, credits and captain rank stay with this pilot.</p>'+cmd('replace','Launch new campaign','play',true)+cmd('continue','Continue saved flight','go'),'',true);
        else deploy();
      }break;
    case 'replace':if(page==='replace')deploy();break;
    case 'strain':strain=(strain+1)%3;briefing();break;
    case 'contract':operation=v;briefing();break;
    case 'supply':supply(v);break;
    case 'engineer':engineering(v);break;
    case 'damage':damageControl();break;
    case 'autoguns':if(fx.hasPin()){fx.clearMark();auto=false;tip('Cannon released');break}auto=!auto;barrage=0;tip(auto?'Ballistic cannon automatic   /   Aim guns 2–5':'Manual cannon   /   Hold to fire');break;
    case 'zoomIn':fx.magnify(.12);break;
    case 'zoomOut':fx.magnify(-.12);break;
    case 'track':orb.select(current,true);break;
    case 'less':orb.zoom(-.2);break;
    case 'more':orb.zoom(.2);break;
    case 'location':if(!activeRun||current===v){pick(v);orb.select(v)}break;
    case 'resume':screen('battle');break;
    case 'pause':pause();break;
    case 'sound':mute();break;
    case 'full':full();break;
    case 'hangar':hangar(v);break;
    case 'bay':yardCamera(v);break;
    case 'yardService':
      if(yardView.id===p.selected)yardRead(true);
      else if(core.buy(shipItem(yardView.id))){sfx.play('buy');save();yardRead()}
      break;
    case 'archive':archive(v||0);break;
    case 'clearMark':fx.clearMark();tip('Target released',.9);break;
    case 'help':if(mode==='battle')pause();help();break;
    case 'settings':if(mode==='battle'||mode==='overview')pause();settings();break;
    case 'dock':resumePage=page;fleetPage=+(p.selected>=3);dock();break;
    case 'back':back();break;
    case 'quit':leave();break;
    case 'cancel':if(mode==='map')screen('map');else pauseMenu();break;
    case 'option':
      if(b.dataset.key==='difficulty'&&!activeRun)auto=v===0;
      if(b.dataset.key==='tutorial'&&v){lesson=0;lessonDelay=0;lessonInput=0}
      if(b.dataset.key==='voice'&&!v)stopRadio();
      prefs[b.dataset.key]=b.dataset.key==='motion'?!!v:v;save();
      if(b.dataset.key==='resolution')resize();
      if(page==='dock')dock();else {settings();if(mode==='map')pick(current)}
      break;
    case 'commission':if(page==='dock'&&core.commission(v)){sfx.play('buy');save();dock()}break;
    case 'port':if(!activeRun&&mode==='map'&&ports[v]){setPort(v);pick(0);orb.select(0,true)}break;
    case 'tier':if(!activeRun&&mode==='map'&&core.tier(v)){escalation=v;pick(current)}break;
    case 'fleetpage':fleetPage=v;dock();break;
    case 'buy':
      if(core.buy(shipItem(v))){sfx.play('buy');save();dock()}
      break;
    case 'tile':choice=v;refit();saveFlight('refit');break;
    case 'route':route=v;refit();saveFlight('refit');break;
    case 'next':next();break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button,.hullPreview');
  if(!b||b.disabled)return;
  if(b.dataset.action)act(b.dataset.action,b);
  if(b.dataset.fire&&mode==='battle'&&!e.detail)arm(Number(b.dataset.fire));
  b.blur();
});
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='mouse'&&e.target.closest('button')&&!e.target.closest('button').contains(e.relatedTarget))sfx.play('hover');
});
document.addEventListener('input',e=>{
  if(e.target.type!=='range')return;
  const el=e.target;prefs[el.id]=Number(el.value);prefs.mute=false;
  el.nextElementSibling.textContent=el.value+'%';audioStart();mix();save();
});
document.addEventListener('change',e=>{if(e.target.id==='volume')sfx.play('select')});
document.addEventListener('fullscreenchange',()=>{
  const f=!!document.fullscreenElement;
  button('full').innerHTML=badge(f?'exitfull':'full');paintIcons(button('full'));
  button('full').title=f?'Exit fullscreen':'Fullscreen (F)';resize();
});
// Ending the approach with a blind shot can strand the ship beyond lock range.
function advanceToContact(){
  if(!s.quiet||s.quiet+s.transit>=11)return false;
  if(core.enemies.some(e=>e.kind&&!e.incoming&&Math.hypot(e.x-s.x,e.y-s.y)<=1650))return false;
  fire|=8192;
  return true;
}
function arm(bit){
  if(bit===256&&s.drop>0){tip(reserveUnit().name+'   /   '+(s.mech>0?'Deployed':'Ready in '+Math.ceil(s.drop)+'s'),1.25);return}
  if(bit===117){paint=!paint;targeting=false;barrage=0;return}
  if(bit&117){
    selectGun(bit);targeting=paint=false;barrage=0;
    tip(slots[battery][2]+'  /  '+(touch?'Tap target':'Aim and click'),1.05);return;
  }
  fire|=bit;
}
document.addEventListener('keydown',e=>{
  if(graphicsHold)return;
  if(intro){if(!e.repeat&&['Escape','Enter','Space'].includes(e.code)){e.preventDefault();stopIntro()}return}
  if(!ready&&e.code==='Enter')early=['start',null];
  if(!ready||e.metaKey||e.ctrlKey||e.altKey)return;
  const key=e.code;
  if(e.target.tagName==='INPUT'&&key!=='Escape')return;
  if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(key)&&mode!=='battle')return;
  if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Enter'].includes(key))e.preventDefault();
  if(e.repeat)return;
  audioStart();
  if(key==='KeyM'){mute();return}
  if(key==='KeyF'){full();return}
  if(key==='Escape'&&(targeting||paint||barrage)){targeting=paint=false;barrage=0;pressed.delete('Space');return}
  if(key==='Escape'||key==='KeyP'){
    if(page==='quit')act('cancel');
    else if(page)back();
    else if(mode==='overview')screen('battle');
    else if(mode==='battle'||mode==='overview')pause();
    else if(mode==='map')act('return');
    return;
  }
  if((key==='Slash'||e.key==='?')&&['battle','pause','map'].includes(mode)){
    if(page==='help')back();
    else if(!page||page==='pause')act('help');
    return;
  }
  if(page==='sortie'){bayKeys(key);return}
  if(key==='KeyU'&&['map','battle','pause'].includes(mode)&&(!page||['brief','dock','pause'].includes(page))){act('sortie');return}
  if(page==='refit'&&key==='Enter'){act('next');return}
  if(page==='brief'&&key==='Enter'){act('launch');return}
  if(page==='engineering'&&mode==='pause'&&key==='KeyV'){back();return}
  if(page)return;
  if(mode==='map'||mode==='overview'){
    const camera={Equal:'more',NumpadAdd:'more',Minus:'less',NumpadSubtract:'less',Digit0:'track'};
    if(camera[key]){act(camera[key]);return}
  }
  if(key==='KeyG'&&(mode==='battle'||mode==='overview')){openTactical();return}
  if(key==='Enter'){
    if(mode==='battle'&&s.quiet){fire|=8192;return}
    if(mode==='home')act('start');else if(mode==='map'||mode==='overview')act('deploy');else if(mode==='dive')skip=1;
    return;
  }
  if(mode==='battle'){
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(key))lessonInput|=1;
    if(key==='KeyI'){if(!focus&&!targeting&&!paint&&!dragMap)fx.cycleMark();return}
    if(key==='KeyK'){quickRepair();return}
    if(key==='KeyJ'){act('scout');return}
    const control={KeyH:'follow',KeyT:'autoguns',KeyV:'damage',Equal:'zoomIn',NumpadAdd:'zoomIn',Minus:'zoomOut',NumpadSubtract:'zoomOut',Digit0:'north'};
    if(control[key]){act(control[key]);return}
    if(key==='KeyL'){act('clearMark');return}
    if(key==='KeyB'){act('bomb');return}
    if(key==='Space'&&!targeting&&advanceToContact())return;
    pressed.add(key);
    const code={Space:117,Digit1:16,Digit2:1,Digit3:32,Digit4:64,Digit5:4,KeyQ:128,KeyE:2,KeyR:256,KeyC:512};
    if(code[key]){
      if(key==='Space')fire|=117;else arm(code[key]);
    }
  }else if(mode==='map'&&!activeRun&&['Digit1','Digit2','Digit3'].includes(key)){
    pick(Number(key[5])-1);orb.select(current);
  }
});
document.addEventListener('keyup',e=>pressed.delete(e.code));
function local(e){return {x:(turned?e.clientY:e.clientX)*1600/width,y:(turned?height-e.clientX:e.clientY)*900/height}}
document.addEventListener('pointerdown',e=>{
  if(graphicsHold)return;
  if(!ready||page)return;
  audioStart();
  const turn=e.target.closest('[data-spin]');
  if(turn){turn.setPointerCapture(e.pointerId);spin=Number(turn.dataset.spin);fx.rotate(.084*spin);return}
  const b=e.target.closest('[data-fire]');
  if(b&&mode==='battle'){
    arm(Number(b.dataset.fire));
    b.setPointerCapture(e.pointerId);return;
  }
  if(e.target.id==='radar'){
    const {x,y}=local(e);
    const r=e.target.getBoundingClientRect();
    const left=(turned?r.top:r.left)*1600/width,top=(turned?height-r.right:r.top)*900/height;
    const dx=(turned?r.height:r.width)*1600/width,dy=(turned?r.width:r.height)*900/height;
    way={x:clamp((x-left)/dx*12700-5550,-5300,6900),y:clamp((y-top)/dy*8400-3750,-3500,4400)};
    sfx.play('select');return;
  }
  if(e.target!==canvas)return;
  canvas.setPointerCapture(e.pointerId);
  const {x,y}=local(e);
  if(mode==='map'||mode==='overview'){orb.down(x,y);return}
  if(mode==='battle'&&(e.button===1||e.shiftKey&&e.button===0)){
    e.preventDefault();edge=aim=null;focus=false;dragMap={x,y,id:e.pointerId};canvas.style.cursor='grabbing';return;
  }
  if(mode==='home'||mode==='battle'&&(e.button===2||e.ctrlKey&&e.button===0)){
    e.preventDefault();pivot={x,id:e.pointerId};edge=aim=null;canvas.style.cursor='grabbing';return;
  }
  if(mode==='battle'){
    if(paint){barrageTap=aim={x,y,id:e.pointerId};fire|=117;paint=focus=false;return}
    if(targeting){designate=fx.strikePoint(x,y);fire|=1024;targeting=false;focus=false;return}
    if(e.pointerType==='touch'&&x<640){stick={x,y,ox:x,oy:y,id:e.pointerId}}
    else if(!advanceToContact()){aim={x,y,id:e.pointerId};tapped=aim;focus=true}
  }
});
canvas.addEventListener('pointermove',e=>{
  const {x,y}=local(e);
  if(dragMap?.id===e.pointerId){
    fx.pan(dragMap.x-x,dragMap.y-y);dragMap.x=x;dragMap.y=y;return;
  }
  if(pivot?.id===e.pointerId){
    if(mode==='home'){$('turnHint').hidden=true;fx.inspect((x-pivot.x)*.006)}else fx.rotate((pivot.x-x)*.006);
    pivot.x=x;return;
  }
  if((mode==='map'||mode==='overview')&&!page)orb.move(x,y);
  if(mode!=='battle')return;
  if(e.pointerType==='mouse'){
    const glide=(n,extent)=>n<18?-425*(1-n/18):n>extent-18?425*(1-(extent-n)/18):0;
    const u=glide(x,1600),v=glide(y,900);
    edge=(u||v)&&!targeting?{x:u,y:v}:null;
  }
  if(stick?.id===e.pointerId){
    const n=Math.max(1,Math.hypot(x-stick.ox,y-stick.oy)/70);
    stick.x=stick.ox+(x-stick.ox)/n;stick.y=stick.oy+(y-stick.oy)/n;
  }else if(aim?.id===e.pointerId||e.pointerType==='mouse')aim={x,y,id:e.pointerId};
});
function lift(e){
  if(dragMap?.id===e.pointerId||pivot?.id===e.pointerId){
    dragMap=pivot=null;
    canvas.style.cursor=mode==='battle'?'none':'grab';
    if(mode==='battle'&&e.type==='pointerup'&&e.pointerType==='mouse')aim={...local(e),id:e.pointerId};
  }
  if(e.target.closest('[data-spin]'))spin=0;
  if(e.pointerId===swipe)swipe=null;
  if(stick?.id===e.pointerId)stick=null;
  if(aim?.id===e.pointerId){focus=false;if(e.pointerType!=='mouse'||e.type==='pointercancel')aim=null}
  if((mode==='map'||mode==='overview')&&e.target===canvas&&!page){
    const {x,y}=local(e),i=orb.up(x,y);
    if(i>=10){act('port',{dataset:{value:i-10}});return}
    if(i>=0&&(!activeRun||current===i)){pick(i);orb.select(i,true);sfx.play('select')}
  }
}
document.addEventListener('pointerup',lift);document.addEventListener('pointercancel',lift);
canvas.addEventListener('pointerleave',()=>{edge=null;if(!focus)aim=null});
function cameraZoom(factor){
  if(mode==='battle'){
    const {requested}=fx.flightPose();
    fx.magnify(requested*(factor-1));
  }else orb.zoom(factor-1);
}
const cameraActive=()=>ready&&!page&&!intro&&['map','overview','battle'].includes(mode);
canvas.addEventListener('wheel',e=>{
  if(!cameraActive())return;
  e.preventDefault();
  if(gestureScale||dragMap||pivot)return;
  const unit=e.deltaMode===1?24:e.deltaMode===2?240:1;
  const x=e.deltaX*unit,y=e.deltaY*unit;
  edge=null;
  if(mode==='battle'&&!e.ctrlKey){
    // Keep one gesture on the same axis as its momentum tails off.
    if(e.shiftKey||e.timeStamp-wheelTime>160)panScroll=e.shiftKey||Math.abs(x)>Math.abs(y)*1.5;
    wheelTime=e.timeStamp;
    if(panScroll){
      if(x||y)fx.pan(x*1600/width,y*900/height);
      return;
    }
  }else wheelTime=-Infinity;
  const gain=e.ctrlKey ? .01 : mode==='battle' ? .0017 : .0015;
  cameraZoom(Math.exp(clamp(-y*gain,-.24,.24)));
},{passive:false});
// Safari sends trackpad magnification as a cumulative scale rather than a wheel delta.
canvas.addEventListener('gesturestart',e=>{
  if(!cameraActive())return;
  e.preventDefault();edge=null;gestureScale=1;wheelTime=-Infinity;
},{passive:false});
canvas.addEventListener('gesturechange',e=>{
  if(!gestureScale||!cameraActive()||!Number.isFinite(e.scale)||e.scale<=0)return;
  e.preventDefault();
  cameraZoom(clamp(e.scale/gestureScale,.65,1.55));
  gestureScale=e.scale;
},{passive:false});
canvas.addEventListener('gestureend',e=>{
  if(gestureScale)e.preventDefault();
  gestureScale=0;
},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',resize);
window.addEventListener('blur',()=>{release();if(mode==='battle'||mode==='overview')pause()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(mode==='battle'||mode==='overview')pause();song.pause();sfx.sleep()}
  else if(ready){sfx.wake();if(!prefs.mute)song.play().catch(()=>{})}
});
window.addEventListener('pagehide',()=>{
  if(activeRun&&['battle','overview','pause'].includes(mode))saveFlight('battle');
  else if(page==='refit')saveFlight('refit');
});
paintIcons();resize();save();mix();
Promise.all(Object.values(images).map(i=>i.decode())).then(()=>{
  fx=makeTheater(THREE,canvas,images,core,prefs);
  if(!fx){
    $('home').hidden=true;$('tools').hidden=true;
    dialog('gpu','Graphics unavailable','WebGL 2 required','<p>Open this file in Chrome, Edge, or Safari with hardware acceleration enabled.</p>','',false);
    return
  }
  orb=atlas(canvas,images,prefs);ready=true;resize();screen('home');if(early)act(...early);requestAnimationFrame(frame);
});
function openTactical(){
  if(mode==='overview'){screen('battle');return}
  if(mode!=='battle')return;
  screen('overview');$('theatres').hidden=true;orb.start(current);orb.select(current,true);orb.zoom(.45);
  textAt('mapTag','Live tactical view   /   ¼ speed');
  textAt('mapName',missions[current].zone);
  textAt('mapObjective','Tap the grid to plot a course. Steering cancels the order. Press G to return.');
  $('locations').innerHTML='<canvas id="radar" width="672" height="440" aria-label="Set flight destination"></canvas><div id="telemetry"><span></span><b></b></div>';
}
function drawTactical(){
  const radar=$('radar'),c=radar.getContext('2d');
  c.clearRect(0,0,672,440);c.lineWidth=1;c.strokeStyle='#5782ad55';
  for(let i=0;i<18;i++){
    c.beginPath();c.moveTo(i*42,0);c.lineTo(i*42,440);c.moveTo(0,i*40);c.lineTo(672,i*40);c.stroke();
  }
  const loc=(x,y)=>[(x+5550)*672/12700,(y+3750)*440/8400,1];
  const dot=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  function plot(project,g){
    const big=g===c;
    const [px,py,v]=project(s.x,s.y);
    if(v<=0)return;
    if(way){
      const [wx,wy]=project(way.x,way.y);
      g.beginPath();g.moveTo(px,py);g.lineTo(wx,wy);g.strokeStyle='#90fff5';g.lineWidth=1.7;g.setLineDash([6,4]);g.stroke();g.setLineDash([]);dot(g,wx,wy,5,'white');
    }
    if(s.sector===1)for(const scar of fx.damageSites){
      const [x,y,k]=project(...scar);if(k>0)dot(g,x,y,big?1.9:1.35,'#ff8a36a6');
    }
    for(const a of core.shots)if(a.kind){
      const [x,y,k]=project(a.x,a.y);if(k<0)continue;
      dot(g,x,y,big?2.5:1.7,a.kind===1?'#ff8361':'#aef7ff');
    }
    for(const e of core.enemies)if(e.kind){
      const [x,y,k]=project(e.x,e.y);if(k<0)continue;
      if(e.kind===4){
        const v=(s.elapsed*1.8)%1;
        g.strokeStyle='rgba(255,103,51,'+(1-v)+')';g.lineWidth=2;
        g.beginPath();g.arc(x,y,12+v*28,0,2*Math.PI);g.stroke();
      }
      dot(g,x,y,e.kind===4?10:4,'#ff4837');
      if(e.flash>0)dot(g,x,y,6,'#fff1af');
    }
    dot(g,px,py,big?10:7,'#061423');dot(g,px,py,big?7:5,'#6feaff');
    if(s.mech>0){
      const [x,y]=project(s.viewX+760,s.viewY+535);dot(g,x,y,4,'#ffe5a2');
    }
  }
  orb.draw(elapsed,0,plot);
  c.strokeStyle='#b3dbf6';c.lineWidth=1.5;c.beginPath();
  for(const [u,v] of [[0,0],[1600,0],[1600,900],[0,900]]){const [a,b]=loc(...fx.screen(u,v));c.lineTo(a,b)}
  c.closePath();c.stroke();
  plot(loc,c);
  const data=$('telemetry');
  data.firstChild.textContent='HULL '+Math.ceil(s.hull)+' / '+s.armor;
  data.lastChild.textContent=s.boss?'BOSS '+Math.ceil(s.boss*100)+'%':core.enemies.filter(e=>e.kind).length+' HOSTILES';
}
