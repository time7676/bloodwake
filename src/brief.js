let packageIndex=0;
const strainNames=['Ash Titan','Rimeback','Sickle Maw'];

function supply(value){
  const index=Number(value);
  if(page!=='brief'||!Number.isInteger(index)||index<0||index>2)return;
  packageIndex=index;
  for(const item of panel.querySelectorAll('[data-action="supply"]')){
    item.setAttribute('aria-pressed',String(Number(item.dataset.value)===index));
  }
}

const theaterLimits=[
  {city:540,clear:36,breach:210},
  {city:420,clear:26,breach:180},
  {city:340,clear:18,breach:150}
];

function missionHUD(){
  const {city,clear,breach}=theaterLimits[s.difficulty];
  if(s.quiet>0){
    textAt('goal','Scout the sector');textAt('ruins','Standby');
    textAt('distance',Math.ceil(s.quiet)+' SEC');
    bar('progress',s.quiet/(s.transit+s.quiet>11?12:10));
    $('progress').style.background='#87f7da';
    return;
  }
  const tokyo=s.sector===1,orbit=s.sector===2;
  const cleanup=orbit&&s.elapsed>=s.duration;
  const left=orbit?s.duration+(cleanup?clear:0)-s.elapsed:breach-s.elapsed;
  const ratio=tokyo?s.ruins/city:1-left/(orbit?(cleanup?clear:s.duration):breach);
  const danger=tokyo?ratio>=.8:(!orbit||cleanup)&&left<12;
  const cruiser=core.enemies.some(e=>e.kind===5);
  const goal=tokyo?
    (s.contract===1?'Sink Red Crown':s.contract===2&&(!s.warship||cruiser)?s.boss?'Titan + cruiser':'Sink cruiser':'Kill '+strainNames[s.strain]):
    orbit?(cleanup?'Clear hostiles':'Hold corridor'):
    !s.bossSeen?'Hold the Rift':s.boss?'Kill Devourer':cruiser?'Sink cruiser':'Rift sealed';
  textAt('goal',goal);
  textAt('ruins',tokyo?s.ruins+'/'+city+' lost':orbit?core.enemies.filter(e=>e.kind).length+' left':'Breach');
  textAt('distance',tokyo?'LV. '+p.level:Math.max(0,Math.ceil(left))+' SEC');
  bar('progress',orbit&&!cleanup?ratio:1-ratio);
  $('progress').style.background=danger?'#ff4836':orbit&&!cleanup?'#77e9ff':'#ffbc66';
  $('distance').style.color=$('ruins').style.color=danger?'#ff7564':'';
}

function missionBonus(){
  const earned=s.sector===2&&s.phase===2&&s.elapsed<=s.duration+12||
    s.sector===3&&s.phase===4&&s.elapsed<=105;
  return earned?'  /  +3,200 PTS':'';
}

function failureTitle(){
  return s.hull<=0?'Ship lost':['','District lost','Corridor lost','Rift breached'][s.sector];
}
function failureReport(){
  if(s.hull<=0)return 'Hull breached. Visit the shipyard to repair systems and fit upgrades.';
  if(s.sector===1&&s.contract===1)return s.ruins+' buildings fell. Move the fight away from downtown and use missiles to pursue Red Crown.';
  if(s.sector===1)return s.ruins+' buildings fell. Use a railgun hit to interrupt a district strike and keep bombs away from towers.';
  if(s.sector===2)return 'The transit window closed with hostiles in orbit. Switch to flak and aim arc fire at clustered fighters.';
  return 'The breach widened before the fleet could seal it. Aim your railgun through the core and call a mech early.';
}

function briefing(){
  fx.prime(current+1,activeRun?s.ship:p.selected,operation);
  const m=missions[current],ship=ships[activeRun?s.ship:p.selected][1];
  const mech=['Raptor','Bastion','Kestrel'][activeRun?s.frame:prefs.frame];
  const {city,clear,breach}=theaterLimits[activeRun?s.difficulty:prefs.difficulty];
  const budget='At '+city+' buildings lost, the city falls.';
  const rescue='+200 CR for fewer than 220 buildings lost';
  const siege=activeRun&&s.route===2;
  const [objective,advice,alert]=[
    [['Hunt the Sounder',['Rail hits stop district strikes. ','Leave the wide quake ring before impact. ','Use rail shots to stop repeated district strikes. '][strain]+budget,rescue],
    ['Sink the Helix flagship','Dodge Red Crown’s marked strikes. '+budget,rescue],
    ['Destroy both threats','Kill the Sounder and the cruiser. '+budget,rescue]][operation],
    ['Hold the corridor for 40 seconds','Clear all attackers within '+clear+' seconds of the last wave or lose the corridor. '+(siege?'Expect extra fighters.':'Use flak against groups.'),'+3,200 points for clearance within 12 seconds'],
    [siege?'Destroy the Rift fleet':'Destroy the Devourer’s core','The Rift breaks open at '+breach+' seconds. '+(siege?'Kill the Devourer and its Helix escort before then.':'Strike the core before its attacks accelerate.'),'+3,200 points for sealing the Rift within 105 seconds']
  ][current];
  const packages=[
    ['shield','Shield reserve','+150 shield capacity, fully charged at launch'],
    ['repair','Repair kit','+1 kit to restore 165 hull or fix one system'],
    ['rail','Overdrive','Full rail charge. Main guns reload 30% faster for 20s.']
  ];
  const coord=(n,pos,neg)=>Math.abs(n).toFixed(2)+'°'+(n<0?neg:pos);
  const cargo=packages.map(([ic,title,effect],i)=>
    `<button class="cargo" data-action="supply" data-value="${i}" aria-pressed="${packageIndex===i}">
      ${badge(ic)}<span>${title}<small>${effect}</small></span>${badge('check')}
    </button>`).join('');
  dialog('brief',`Mission brief &nbsp;/&nbsp; 0${current+1}<span>${friendly[prefs.difficulty]}</span>`,m.zone,`
    ${current===0?`<div class="contracts">${['Kaiju','Helix fleet','Crossfire'].map((name,i)=>`<button class="option ${i===operation?'active':''}" data-action="contract" data-value="${i}">${name}</button>`).join('')}</div>`:''}
    <div class="briefGoal">${badge('target')}${objective}${!current&&operation!==1?'<button type="button" data-action="strain" class="strain" title="Cycle kaiju">'+strainNames[strain]+'  ↻</button>':''}</div>
    <p class="radioLog"><span><b>LT. KUROSE &nbsp; / &nbsp; FLIGHT CONTROL</b>${[operation===1?'Helix wants the gate records. Keep the ferry lane open.':'Harbor control lost the relay. Cover the last ferries out.', 'The ferries need one sunlit pass to recharge. Defend their relay.', 'The pilot’s voice from 2168 is playing under the gate signal. Silence its source.'][current]}</span></p>
    <p class="briefOrders">${advice}</p>
    <div class="briefAlert">${badge(current?'turret':'credit')}${alert}</div>
    <div class="briefFleet">
      <div>${badge('dock')}<span><small>${buses[activeRun?s.bus:prefs.bus]} &nbsp; / &nbsp; +${activeRun?s.kitBonus:core.design(p.fit)}% link</small>${ship}</span></div>
      <div>${badge('mech')}<span><small>Mech</small>${mech}</span></div>
    </div>
    <div class="briefSupply" id="briefSupply">Mission supplies<span>Choose one free</span></div>
    <div class="cargoList" role="group" aria-labelledby="briefSupply">${cargo}</div>
    <div class="briefActions">
      <button data-action="back">${badge('back')}Map</button>
      <button class="cmd primary" data-action="launch">${badge('play')}Launch mission${badge('go')}</button>
    </div>
    <div class="briefCoords">${badge('target')}${coord(m.lat,'N','S')} &nbsp; ${coord(m.lon,'E','W')}</div>`,'brief',false);
}
