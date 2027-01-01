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
  return 'The breach widened before the fleet could seal it. Aim your railgun through the core and deploy support early.';
}

function briefing(){
  fx.prime(current+1,activeRun?s.ship:p.selected,operation);
  const m=missions[current],ship=ships[activeRun?s.ship:p.selected][1];
  const mech=reserveUnit().name;
  const difficulty=activeRun?s.difficulty:prefs.difficulty;
  const {city,clear,breach}=theaterLimits[difficulty];
  const budget='Keep losses under '+city+' buildings.';
  const rescue='+200 CR for fewer than 220 buildings lost';
  const siege=activeRun&&s.route===2;
  const [objective,advice,alert]=[
    [['Hunt the Sounder',['Rail hits stop district strikes. ','Leave the wide quake ring before impact. ','Use rail shots to stop repeated district strikes. '][strain]+budget,rescue],
    ['Sink Red Crown','Dodge Red Crown’s marked strikes. '+budget,rescue],
    ['Destroy both threats','Stop '+strainNames[strain]+' and Kagerō. '+budget,rescue]][operation],
    ['Hold the corridor for 40 seconds','Clear survivors within '+clear+' seconds of the last wave. '+(siege?'Expect extra fighters.':'Use flak against groups.'),'+3,200 points for clearance within 12 seconds'],
    [siege?'Destroy the Rift fleet':'Destroy the Devourer’s core','The Rift opens in '+breach+' seconds. '+(siege?'Kill the Devourer and its Helix escort before then.':'Orbit the Devourer. Shield on the red ring and fire at its core.'),'+3,200 points for sealing the Rift within 105 seconds']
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
  dialog('brief',`Mission brief &nbsp;/&nbsp; 0${current+1}<span>${friendly[difficulty]}</span>`,m.zone,`
    ${current===0?`<div class="contracts">${['Kaiju','Helix fleet','Crossfire'].map((name,i)=>`<button class="option ${i===operation?'active':''}" aria-pressed="${i===operation}" data-action="contract" data-value="${i}">${name}</button>`).join('')}</div>`:''}
    <div class="briefGoal">${badge('target')}${objective}${!current&&operation!==1?'<button type="button" data-action="strain" class="strain" title="Cycle kaiju">'+strainNames[strain]+'  ↻</button>':''}</div>
    <p class="radioLog"><span><b>LT. KUROSE &nbsp; / &nbsp; FLIGHT CONTROL</b>${[operation===1?'Helix wants our gate records. Keep the ferry lane open.':'Mina’s ferry is last out. Keep the harbor open.', 'The ferries need one sunlit pass. Defend the relay.', 'That’s your voice from 2168. Silence the source.'][current]}</span></p>
    <p class="briefOrders">${advice}</p>
    <div class="briefAlert">${badge(current?'turret':'credit')}${alert}</div>
    <div class="briefFleet">
      <div>${badge('dock')}<span><small>${buses[activeRun?s.bus:prefs.bus]} &nbsp; / &nbsp; +${activeRun?s.kitBonus:core.design(p.fit)}% link</small>${ship}</span></div>
      <div><button class="bayLink" data-action="sortie">${badge('mech')}<span><small>Fleet bay &nbsp; / &nbsp; U</small>${mech}</span>${badge('go')}</button></div>
    </div>
    <div class="briefSupply" id="briefSupply">Mission supplies<span>Choose one free</span></div>
    <div class="cargoList" role="group" aria-labelledby="briefSupply">${cargo}</div>
    <div class="briefActions">
      <button data-action="back">${badge('back')}Map</button>
      <button class="cmd primary" data-action="launch">${badge('play')}Launch mission${badge('go')}</button>
    </div>
    ${threatIntel(current,operation,strain,siege)}
    <div class="briefCoords">${badge('target')}${coord(m.lat,'N','S')} &nbsp; ${coord(m.lon,'E','W')}</div>`,'brief',false);
}

function threatIntel(current,operation,strain,siege){
  const sector=['Urban airspace','Low orbit','Rift orbit'][current];
  const sounder=current===0&&operation!==1;
  const escort=current===0&&operation===2||current===2&&siege;
  const target=[sounder?strainNames[strain]:'Red Crown','Ibis raider','Devourer'][current];
  const faction=[['The Sounders','Helix Combine','Sounders + Helix'][operation],
    'Helix Combine',escort?'Rift + Helix':'Unknown origin'][current];
  const goal=[['Break the head','Break the gun array','Break the head or gun array'][operation],
    'Intercept the marked raider','Hit Devourer’s core with rail or laser'][current];
  const reward=current<2?' · Extra repair kit next mission':activeRun&&(s.lantern&3)===3?' · +3,200 rescue bonus':'';
  const crest=[
    'M16 1 28 10 25 22 16 31 7 22 4 10ZM3 4 16 13 29 4M9 15 16 21 23 15M16 13V30',
    'M16 2 29 9V23L16 30 3 23V9ZM3 9 16 16 29 9M16 16V30M10 6V20L22 26M22 6V20L10 26',
    'M16 1 30 16 16 31 2 16ZM16 8 24 16 16 24 8 16ZM2 16H30M16 1V31'
  ];
  const mark=i=>`<svg class="intelMark" viewBox="0 0 32 32" aria-hidden="true"><path d="${crest[i]}" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>`;
  const seal=sounder?mark(0):current===2?mark(2):'';
  return `<aside class="targetIntel" aria-label="Target intelligence">
    <div class="intelImage">${threatProfile(sounder,strain,current)}</div>
    <div class="intelData">
      <div class="intelFaction">${seal}${!seal||escort?mark(1):''}${faction}</div>
      <div class="intelTarget">${target}${escort?' + Kagerō':''}</div>
      <div class="intelChallenge">Lantern Six <span>Optional</span></div>
      <div class="intelOrder">${goal}</div>
      <div class="intelPrize">+1,600 pts${reward}</div>
    </div>
    <span class="intelEnv">${sector}</span>
  </aside>`;
}

function threatProfile(sounder,strain,current){
  const path=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
  const profile=(palette,layers)=>layers.map((d,i)=>path(palette[i],d)).join('');
  const accents=['#ff7b31','#64f7ff','#ff4366'];
  const hot=sounder?accents[strain]:'#ff6c39';
  const pale='#fff2cd',dark='#0c101d';
  const metal=[dark,'#354054','#69758a','#b4c7d0','#a33434',hot];
  let art;
  if(sounder){
    const rock=[dark,['#392b49','#304357','#422038'][strain],['#66537a','#758a9e','#924252'][strain],['#b3a5be','#e4f7ff','#ffcca4'][strain],hot];
    const body=profile(rock,[
      'M32 141 58 89 91 35 117 21 111 31 153 12 141 28 188 17 165 36 199 32 173 59 210 56 190 76 213 75 198 96 222 108 213 138Z',
      'M52 128 78 70 136 33 177 25 146 47 189 37 162 63 198 59 156 97 181 91 207 117 194 139 83 132 92 114Z',
      'M103 51 127 34 179 23 149 36ZM117 67 148 48 185 39 141 66ZM166 68 199 60 164 81ZM119 100 161 82 139 104 89 124Z',
      'M120 39 150 17 140 32ZM157 31 182 20 162 34ZM168 47 190 37 173 48ZM137 80 156 68 127 95Z',
      'M70 131 74 102 88 127 98 113 153 85 116 110 107 135ZM166 85 195 69 178 85Z'
    ]);
    const face=profile(rock,[
      'M19 71 50 44 75 34 100 30 135 50 121 73 92 85 78 102 42 113 29 108 28 95 42 100 55 86 36 83 24 88Z',
      'M27 68 54 47 82 44 67 58 40 67 55 70 37 80 26 78ZM45 106 61 93 75 72 113 54 91 81 110 78 80 96Z',
      'M27 64 52 43 89 35 57 55ZM72 68 123 50 89 73 78 91 58 98ZM46 108 77 96 61 106Z',
      'M32 60 53 43 81 36 52 49ZM75 69 108 57 80 69 65 87ZM32 81 38 79 35 90ZM44 79 48 78 46 86ZM51 77 55 75 53 84ZM34 103 34 95 40 103ZM41 101 45 92 47 98Z',
      'M46 64 76 54 61 65ZM24 73 31 68 29 74ZM53 89 68 71 60 89 41 102Z'
    ]);
    const crest=[
      profile(rock,[
        'M60 51 96 24 116 2 113 27 87 50 138 25 111 56 70 66Z',
        'M67 50 106 19 110 24 84 51ZM78 58 126 36 103 56Z',
        'M77 39 117 2 97 34 74 52ZM88 51 138 25 109 48Z',
        'M64 46 85 31 115 4 91 35ZM84 51 138 25 92 51Z'
      ]),
      profile(rock,[
        'M67 37 91 12 95 32 130 3 112 41 167 12 142 41 187 36 129 72 95 62Z',
        'M77 36 99 28 103 52 145 31 118 56 98 61Z',
        'M77 45 91 12 92 32 130 4 114 43 166 12 142 42 180 38 125 64 134 52 97 64 104 43Z',
        'M35 57 98 21 61 51ZM92 35 130 4 109 33 99 55ZM115 43 165 12 129 46ZM136 52 176 37 119 62Z',
        'M106 58 133 39 124 54ZM143 58 171 47 143 63Z'
      ]),
      profile(rock,[
        'M12 97 20 57 58 33 100 26 152 2 122 51 61 63 28 76ZM93 80 163 5 134 77Z',
        'M23 60 65 40 99 34 144 10 113 48 46 60ZM110 77 153 25 131 74Z',
        'M17 83 21 58 66 34 101 27 55 48 91 44 39 63ZM91 34 150 3 121 36ZM104 73 160 9 139 49Z',
        'M14 99 18 59 65 33 94 28 49 44 24 63ZM110 26 149 4 118 26ZM126 44 160 10 135 43ZM65 106 41 115 26 109 23 90 36 105Z',
        'M26 70 46 57 32 68 22 86ZM112 70 138 47 129 61Z'
      ])
    ];
    art=body+face+crest[strain]+path(pale,'M50 64 67 59 56 64Z');
  }else{
    const wing=current===2?profile([dark,'#711f38','#b6383d','#ffdcad',hot],[
      'M12 67 39 40 48 58 58 38 88 33 66 12 125 27 153 9 149 34 177 29 154 48 199 56 177 61 211 66Z',
      'M21 66 62 50 81 40 104 36 75 21 122 31 139 21 125 53 192 63 166 66Z',
      'M39 54 62 36 110 37 57 46ZM103 44 153 8 129 45 172 30 143 50 179 54 137 61 114 53Z',
      'M11 65 30 39 60 34 95 36 47 40ZM78 43 53 50 33 63 46 48ZM127 29 154 7 134 35ZM163 46 181 38 171 48Z',
      'M58 65 86 52 121 54 112 64ZM102 42 141 24 122 43Z'
    ]):current===1?profile(metal,[
      'M19 66 55 53 73 49 37 44 28 30 86 34 162 7 155 21 134 37 174 39 190 54 162 62 177 68Z',
      'M30 63 82 52 42 43 34 33 85 38 155 14 121 40 171 42 184 52 138 55 163 63 112 66Z',
      'M76 41 153 15 112 44ZM64 59 95 49 129 61 87 62ZM112 53 124 43 160 44 174 52Z',
      'M58 55 95 49 77 56ZM129 46 155 45 171 49 151 51ZM48 65 84 60 105 65Z',
      'M41 36 99 43 62 43ZM84 37 160 9 141 22 90 44ZM95 53 123 55 152 63 119 62Z',
      'M53 47 79 46 85 48ZM176 48 190 51 177 54ZM67 65 91 61 97 65Z'
    ]):profile(metal,[
      'M13 66 25 56 53 55 78 45 109 42 81 29 49 33 40 47 16 49 32 22 72 8 117 10 164 30 179 46 195 45 193 57 181 57 185 67Z',
      'M21 63 77 48 117 46 103 34 147 39 119 22 72 14 44 25 33 42 23 42 36 24 80 10 117 12 163 33 176 50 188 51 182 63 89 67Z',
      'M25 44 39 22 82 10 113 12 62 20 39 29ZM86 18 121 17 154 28 143 31ZM137 37 155 33 175 53 153 51ZM30 60 69 54 112 61 90 64Z',
      'M40 22 81 10 55 20ZM111 15 141 22 124 22ZM88 50 125 47 117 54 77 55ZM57 62 88 63 93 65 61 66Z',
      'M23 42 39 25 86 14 58 23 42 32ZM126 20 155 29 132 25ZM41 55 86 50 49 57ZM159 39 182 51 164 49Z',
      'M23 45 32 44 46 29 37 44ZM84 19 108 18 92 21ZM177 49 192 48 190 54 179 54ZM81 58 98 57 91 61Z'
    ]);
    art=`<g transform="rotate(-10 107 66)">${wing}<g transform="translate(0 132) scale(1 -1)">${wing}</g></g>`;
  }
  const aim=sounder?'59 62':current===2?'88 70':current===1?'83 70':'113 51';
  return `<svg viewBox="0 0 216 132" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    ${art}
    <g transform="translate(${aim})" class="${prefs.motion?'intelSight':''}" fill="none" stroke="#fff2d5" stroke-width="1.4">
      <circle r="15" stroke="#f9412c" stroke-width="2.8"/><circle r="18.5"/>
      <path d="M-24 0h10M14 0h10M0-24v10M0 14v10"/>
    </g></svg>`;
}
