const unitBook=[
  ['raptor','Raptor','Pursuit frame','41 DMG  /  0.21 s','Mark a fast contact. Raptor keeps its rotary cannons on that hull until it falls.'],
  ['bastion','Bastion','Siege walker','109 DMG  /  0.78 s','Pick the center of a formation. The blast reaches 320 m. Bastion uses a flight pack in orbit.'],
  ['kestrel','Kestrel','Recovery frame','52 DMG  /  0.50 s','Each hit feeds 9 points back to your shield. Give Kestrel a durable target while you repair the hull.'],
  ['halberd','Halberd','Artillery frigate','3 × 84 DMG  /  1.40 s','Mark a gun array or engine. All three mounts strike the same part. Without orders Halberd hunts capital ships.'],
  ['petrel','Petrel','Corvette wing','3 × 56 DMG  /  0.90 s','Three ships split fire. Double damage against the gold contact, half against capital ships. Launch when the district is threatened.'],
  ['walker','Tetsu','Assault walker','SURFACE   /   ARTILLERY','Stay inside 360 m to slip under its guns. When the legs brace, hit the exposed hull for 2.5× damage.'],
  ['tsubame','Tsubame','Dive interceptor','AIR + ORBIT   /   TWIN BURST','Dodge sideways through the dive. Fire into the turn just after the second shot for 2.5× damage.'],
  ['horai','Hōrai','Broadside cruiser','AIR + ORBIT   /   TRIPLE SALVO','Cross its line of fire. The gunners leave their side open while they reload. Return fire for 2.5× damage.'],
  ['ibis-orbit','Ibis','Orbital raider','ORBIT   /   SABOTAGE','Watch for the gold marker. Intercept before the relay falls to keep your fighters on station.'],
  ...['Interceptor','Siege carrier','Flight carrier','Lance frigate','Linebreaker','Command carrier'].map((role,i)=>['hull'+i,['Vanguard','Ironclad','Skylance','Vesper','Citadel','Eidolon'][i],role,'FLAGSHIP   /   0'+(i+1),'']),
  ['escort0','Shrike','Patrol frigate','ESCORT   /   VESPER LINE','Shrike hunts raiders first and fires 106 damage per burst. Commission in the shipyard at level 2 with Hull 1.'],
  ['escort1','Lumen','Shield tender','ESCORT   /   EIDOLON LINE','Lumen restores 24 shield per pulse while firing a light cannon. Commission at level 4 with Hull 2.'],
  ['escort2','Maul','Siege destroyer','ESCORT   /   CITADEL LINE','Maul delivers a 228 damage blast that catches nearby ships. Commission at level 6 with Hull 3.'],
  ['red','Red Crown','Siege flagship','SURFACE   /   CAPITAL SHIP','Stop the bombardment. Break its gun array, then bring the railgun to bear on the bridge.'],
  ['kagero','Kagerō','Ambush cruiser','WARP   /   CAPITAL SHIP','Watch for the arrival streak. Turn the camera and pin the engines before it slips past your stern.'],
  ['marauder','Ibis','Urban marauder','SURFACE   /   SABOTAGE','Gold contacts race for the district. Intercept one to buy a brief window of protection.'],
  ['kite','Kite','Skirmisher','AIR + ORBIT   /   LIGHT','Small and quick. Let the ballistic guns track it while you line up a heavier shot.'],
  ['osprey','Osprey','Heavy gunship','AIR + ORBIT   /   HEAVY','These gunships soak up direct fire. Hit a packed group with torpedoes or use the arc to jump between them.'],
  ['devourer','Devourer','Void predator','ORBIT   /   APEX','Orbit with C. When the red ring locks, press E to shield or steer clear. Fire rail or laser into the exposed core.'],
  ['fighter','Falcon','Patrol fighter','AIR + ORBIT   /   SCREEN','Fighters cover the flagship. Protect their relay and mark priority targets to concentrate fire.'],
  ['tank','Badger','District armor','SURFACE   /   GROUND FORCE','The armored column holds the evacuation route. Draw the Titan away from the streets.'],
  ['battery','Palisade','Coastal battery','SURFACE   /   GROUND FORCE','Light supporting fire from shore positions. Watch the tracers for a contact in the smoke.'],
  ['sounder0','Ash Titan','Volcanic brute','CITY   /   THERMAL','Shoot the head to stop its breath attack. Save a rail shot to interrupt the next district strike.'],
  ['sounder1','Rimeback','Glacial brute','CITY   /   SEISMIC','Steer clear of the quake ring. Breaking an arm reduces its reach and strength.'],
  ['sounder2','Sickle Maw','Blade hunter','CITY   /   BREATH','Guard the ferry lane. Watch the district marker and interrupt its repeated strikes with the railgun.']
].map(([id,name,role,stat,note],index)=>({id,name,role,stat,note,index}));
const bayGroups=[['Deploy',[0,1,2,3,4]],['Flagships',[9,10,11,12,13,14]],['Allies',[15,16,17,24,25,26]],['Hostiles',[5,6,7,8,18,19]],['Threats',[20,21,22,23]],['Kaiju',[27,28,29]]];
function reserveUnit(){return unitBook[activeRun?s.frame:prefs.frame]||unitBook[0]}
function contactIndex(e){
  if(e.id===s.saboteur)return s.sector===1?20:8;
  if(e.kind===4)return s.sector===1?s.contract===1?18:27+s.strain:23;
  if(e.kind===1)return e.size===104?6:21;
  if(e.kind===2)return e.size===172?5:s.sector===1?20:8;
  return e.kind===3?e.size===208?7:22:19;
}
function contactTitle(e){
  const i=contactIndex(e);
  return i===20&&e.id===s.saboteur?'Ibis bomber':i===8&&e.id===s.saboteur?'Ibis raider':unitBook[i].name;
}
let scoutID=0;
const zoneLabels=['Hull','Core','Head','Left arm','Right arm','Engines','Gun array'];
function showContact(){
  const card=$('recognition');
  const looking=scoutID&&fx.free()&&s.elapsed+s.transit<scoutUntil;
  if(looking&&!$('radio').hidden)scoutUntil=s.elapsed+s.transit+3;
  const id=looking?scoutID:s.pinned;
  const e=id&&core.enemies.find(e=>e.id===id&&e.kind&&e.hp>0&&!e.incoming);
  card.hidden=!e;
  if(!e)return;
  const i=contactIndex(e);
  if(card.dataset.value!==String(i)){
    card.dataset.value=i;
    $('contactImage').outerHTML=`<span id="contactImage" ${unitArt(i)}></span>`;
    textAt('contactName',unitBook[i].name);
    card.setAttribute('aria-label','Inspect '+unitBook[i].name+' in Fleet Bay');
  }
  const far=Math.hypot(e.x-s.x,e.y-s.y)>1650;
  const percent=Math.ceil(100*e.hp/e.armor);
  textAt('contactMode',(looking?'Scout':far?'Out of range':'Marked')+'  /  '+percent+'%');
  textAt('contactRole',!looking&&s.aimZone?'Aiming at '+zoneLabels[s.aimZone]:unitBook[i].role);
  $('contactMeter').style.width=percent+'%';
}
function unitArt(i){
  if(i>=27)return `class="unitImage sheet3" style="--x:50%;--y:${[.5,50,99.5][i-27]}%"`;
  return 'class="unitImage sheet'+Math.floor(i/9)+'" style="--x:'+([.4,50,99.6][i%3])+'%;--y:'+([.5,50,99.5][Math.floor(i%9/3)])+'%"';
}
let bay=null,launchUntil=0;
function reserveHUD(){
  showContact();
  const u=reserveUnit();
  textAt('reserveName',u.name);
  const label=hudSlots[7][0].querySelector('span')?.firstChild;
  if(label&&label.nodeType===3&&label.data!==u.name)label.data=u.name;
  $('markNext').hidden=!!(s.quiet&&s.transit<6)||!!s.pinned;
  if(s.elapsed+s.transit>launchUntil||!s.mech)$('deployStrip').hidden=true;
}
function announceDeploy(){
  const u=reserveUnit(),el=$('deployStrip');
  $('launchImage').outerHTML='<div id="launchImage" '+unitArt(u.index)+'></div>';
  textAt('unitCall',u.name);textAt('unitRole',u.role);
  launchUntil=s.elapsed+s.transit+1.86;el.hidden=false;
  if(prefs.motion)el.animate([{transform:'translateX(3rem)',opacity:0},{transform:'none',opacity:1,offset:.13},{opacity:1,offset:.83},{opacity:0}],{duration:1830});
}
function openBay(index=reserveUnit().index){
  if(page==='sortie'||bay||!['map','pause','battle'].includes(mode)||intro)return;
  const group=bayGroups.findIndex(([,ids])=>ids.includes(index));
  if(group<0)return;
  bay={from:page,state:mode,scout:scoutID,history:[...scouted],group,i:index,live:false,t:0,yaw:.92,tilt:.43,fire:-1};
  if(mode==='battle'){saveFlight('battle');screen('pause')}
  drawBay();
}
function closeBay(){
  if(!bay)return;
  const {from,state,scout,history}=bay;bay=null;
  if(state==='battle'){
    screen('battle');
    scoutID=scout;
    for(const id of history)scouted.add(id);
    refresh();
  }
  else if(from==='dock')dock();
  else if(from==='brief')briefing();
  else if(state==='pause')pauseMenu();
  else screen('map');
}
function drawBay(){
  const {group,i,live,state}=bay,u=unitBook[i],ids=bayGroups[group][1];
  const active=reserveUnit().index,battle=state==='battle',deployed=activeRun&&s.mech>0&&mode==='pause',wait=mode==='pause'&&s.drop>0;
  const buttonLabel=deployed?reserveUnit().name+' live · '+Math.ceil(s.mech)+'s':battle&&!wait?'Deploy '+u.name+'  [R]':'Equip '+u.name;
  const line=['Reserve','Flagship','Ally','Hostile','Threat','Sounder'][group];
  const faction=group<=2?'Pacific Guard':group===5?'Sounders':group===3?'Helix Combine':'Hostile';
  const ship=activeRun?s.ship:p.selected;
  const inService=v=>v===active?'Equipped':v===9+ship?'In command':'';
  const tag=group===1?'Shipyard':group<=2?'Support':'Countermeasures';
  const code=group===1?registry[i-9]:['RS','','AL','HX','TH','SN'][group]+'-'+String(ids.indexOf(i)+1).padStart(2,'0');
  dialog('sortie','Pacific Guard &nbsp; / &nbsp; Tactical command','Fleet bay',
   `<nav class="bayTabs">${bayGroups.map(([name],g)=>`<button data-action="unit-group" data-value="${g}" aria-pressed="${group===g}">${name}</button>`).join('')}</nav>
    <div class="bayBody" data-foe="${group>=3}" data-group="${group}">
      <div class="bayList">
        ${ids.map((v,j)=>`<button data-action="unit-select" data-value="${v}" aria-pressed="${i===v}"><div ${unitArt(v)}></div><span><small>${group===1?registry[v-9]:'0'+(j+1)} ${inService(v)?' / '+inService(v):''}</small><strong>${unitBook[v].name}</strong>${unitBook[v].role}</span></button>`).join('')}
      </div>
      <article class="bayPlate">
        <div class="bayScreen" data-live="${live}">
          <div class="bayBleed" aria-hidden="true"><div ${unitArt(i)}></div></div>
          <div class="bayGrid"></div>
          ${live?'<canvas width="1280" height="720" id="liveUnit" aria-label="Drag to rotate"></canvas>':`<div ${unitArt(i)}></div>`}
          <small>${code} &nbsp; / &nbsp; ${faction}</small>
          <div class="bayFiducial" aria-hidden="true"></div>
          <div class="bayModes">${live?'<button data-action="unit-fire">'+(group===5?'Roar':'Action')+'</button>':''}<button data-action="unit-view">${live?'View artwork':'Inspect 3D'} ↗</button></div>
          <span>${live?'Drag to rotate':'Illustration'} &nbsp; / &nbsp; ${line}</span>
        </div>
        <div class="baySpecs"><div><b>${u.name}</b><span>${u.role}</span></div><strong>${u.stat}</strong></div>
        <div class="bayNote"><small>${tag}</small>${group===1?ships[i-9][2]:u.note}</div>
      </article>
    </div>
    <footer class="bayFoot"><div><b>${group>=3?'I &nbsp; / &nbsp; Cycle marks':group?'← → &nbsp; / &nbsp; Tabs':'R &nbsp; / &nbsp; Deploy for 12s'}</b><span>${group>=3?'J scouts &nbsp; · &nbsp; L releases mark':group?'↑ ↓ select &nbsp; · &nbsp; V changes view':wait?'Shared cooldown &nbsp; · &nbsp; '+Math.ceil(s.drop)+'s remaining':'All units share one launch timer'}</span></div>
    ${group?'<button data-action="unit-group" data-value="0">Choose support</button>':(battle&&!wait?'<button data-action="unit-equip">Equip only</button>':'')+`<button data-action="${battle&&!wait?'unit-deploy':'unit-equip'}" ${deployed?'disabled':''}>${buttonLabel}</button>`}</footer>`,'sortie');
  if(live){
    const el=$('liveUnit');
    let drag;
    el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
    el.onpointermove=e=>{
      if(!drag||!bay)return;
      const x=e.clientX-drag[0],y=e.clientY-drag[1];
      bay.yaw-=(turned?y:x)*5/el.clientWidth;bay.tilt=clamp(bay.tilt+(turned?-x:y)*3/el.clientWidth,-1.22,1.35);
      drag=[e.clientX,e.clientY];
    };
    el.onlostpointercapture=()=>drag=null;
    renderBay(0);
  }
}
function unitAction(key,v){
  if(!bay)return;
  if(key==='unit-group'){bay.group=v;bay.i=v?bayGroups[v][1][0]:reserveUnit().index}
  else if(key==='unit-select'){bay.i=v}
  else if(key==='unit-view')bay.live=!bay.live;
  else if(key==='unit-fire'){bay.fire=bay.t+.42;sfx.play(bay.group===5?'roar':'gun');return}
  else if(bay.group===0&&(key==='unit-equip'||key==='unit-deploy')){
    const launch=key==='unit-deploy'&&bay.state==='battle'&&s.drop<=0;
    if(activeRun&&!core.support(bay.i))return;
    prefs.frame=bay.i;
    if(activeRun)saveFlight(mode==='pause'?'battle':'map');else save();
    closeBay();if(launch)arm(256);
    return;
  }
  bay.fire=-1;drawBay();
}
function bayKeys(k){
  if(k==='KeyU')return closeBay();
  if(k==='KeyV')return unitAction('unit-view');
  if(k==='ArrowLeft'||k==='ArrowRight')return unitAction('unit-group',(bay.group+(k==='ArrowLeft'?-1:1)+bayGroups.length)%bayGroups.length);
  if((k==='Enter'||k==='KeyR')&&!bay.group)return unitAction(k==='KeyR'?'unit-deploy':'unit-equip');
  const ids=bayGroups[bay.group][1],idx=ids.indexOf(bay.i);
  if(k==='ArrowDown'||k==='ArrowUp')unitAction('unit-select',ids[(idx+(k==='ArrowDown'?1:ids.length-1))%ids.length]);
  if(/^Digit[1-6]$/.test(k)&&ids[+k[5]-1]!=null)unitAction('unit-select',ids[+k[5]-1]);
}
function renderBay(dt){
  if(!bay?.live)return;
  bay.t+=dt;
  fx.unitPreview($('liveUnit'),unitBook[bay.i].id,bay.t,bay.yaw,bay.tilt,bay.fire>bay.t,(activeRun?s.sector:current+1)!==1);
}
