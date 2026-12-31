const refitOrder=[1,0,2,3];
function refitDefault(){
  return refitOrder.find(i=>!(s.modules&(1<<i)))??0;
}

function moduleDrawing(id){
  const drawing=[
    '<path d="M10 25l10-9h25l10 9v7H10zM5 32h56v5H5zM19 16l6-5h14l5 5M14 25h14l5 7m3-13 13 12M27 22l-2 4m-2-4-2 4M40 12 88 3l1 4-45 9m4 2 46-7 1 4-43 7M70 7l1 4m4 3 1 4"/><path d="M61 30h30m-16 4h11" opacity=".45"/>',
    '<path d="M7 17 42 4h27l24 13-19 14H27zM7 17v5l20 15h47l19-15v-5M27 31v6m47-6v6M29 13l13-5h25l14 8-10 8H43zM29 13l-9 4 13 9 10-2m9 0-8-6 18-7 8 4-12 6m-1-11-16 6M11 27l14 11m52 0 13-11"/><path d="M8 9 23 3m63 30 10-8" opacity=".45"/>',
    '<path d="M4 29 16 15 70 4 93 12 78 33 24 39zM4 29v4l20 8 54-5 15-20v-4M24 39l16-15 53-12m-53 12-24-9m12-2 24 8m-11-11 25 8M55 7l25 8M13 22l20 9 53-11M8 26l20 9 54-11M25 19l53-11M28 37l49-6" />',
    '<path d="M4 21 44 4l-5 13 14 6-2 3-21-1-7 9-4 1 1-12-12 1zM15 20l20-10-9 10-5 2m5 0 11-4M49 28 83 11l-4 13 15 6-3 3-22-1-7 8-4 1 1-12-10 1zM55 26l20-10-10 11-4 1m6 0 11-4"/><path d="M28 8 5 16m41 17-17 6" opacity=".45"/>'
  ][id];
  return '<svg class="rfDrawing" viewBox="0 0 100 44" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">'+drawing+'</svg>';
}

function refitOrders(first,fast,part){
  const objective=first?'Hold 40 s · '+(fast?'Faster waves':'Slower waves'):
    fast?'Destroy Devourer + cruiser':'Destroy the Devourer';
  const tactic=[
    first?(fast?'Ship damage rises 25% in orbit and 56.25% in the Rift with Siege.':'Focus the stronger cannon on the gold raider before it jams your wing.'):
      'Aim the boosted railgun at the exposed core.',
    'Use Shield when the barrier runs low to refill it instantly.',
    first?'Scout the gold raider, then aim Missiles at it to fire all 18.':'Fire Missiles at the Devourer between rail shots.',
    first?'Hunt the gold raider while your new fighters fire at nearby ships.':'Aim at the core while your fighters cover the flanks.'
  ][part];
  return `<strong>${missions[s.sector].name} · ${objective}</strong>${tactic}`;
}
function refit(){
  const first=s.sector===1, recommended=refitDefault();
  if(!refitOrder.includes(choice)||s.modules&(1<<choice))choice=recommended;
  if(!first)route=s.route||1;
  if(route!==2)route=1;
  const focus=document.activeElement;
  const focusKey=panel.contains(focus)&&focus.matches('button:focus-visible')?focus.dataset.action:null;
  const selected=(action,value,label,description,icon)=>{
    const item=action==='tile',on=(item?choice:route)===value;
    const advised=(item?recommended:1)===value;
    return `<button class="rfOption ${item?'rfModule':'rfRoute'}" data-action="${action}" data-value="${value}" aria-pressed="${on}">
      ${item?moduleDrawing(value):badge(icon)}
      <span><strong>${label}</strong><small>${description}</small></span>
      ${advised?'<em>Recommended</em>':''}
      <span class="rfCheck" aria-hidden="true">${on?badge('check'):''}</span>
    </button>`;
  };
  const modules=refitOrder.filter(i=>!(s.modules&(1<<i))).map(i=>
    selected('tile',i,mods[i][1],i===2?'12 → 18 missiles. Base reload drops to 6 s.':mods[i][2])).join('');
  const routes=first?`<div class="rfStep" id="rfRoute"><b>02</b>Choose a route <small>Applies to the next two missions</small></div>
    <div class="rfOptions" role="group" aria-labelledby="rfRoute">
      ${selected('route',1,'Convoy','Slower waves. Repair up to 500 hull before the Rift.','repair')}
      ${selected('route',2,'Siege','Faster waves. +25% weapon damage in the Rift.','target')}
    </div>`:'';
  const mission=first?
    `${s.ruins} buildings lost.${s.ruins<220?' +200 CR.':''} ${s.lantern&1?'Mina cleared the harbor. +1 kit in orbit.':'Lantern Six is off the air. Find her signal in orbit.'}`:
    (s.lantern&2?'The raider carried Mina’s call from the Rift. +1 kit at launch.':'The convoy made it. That old tug call is coming from the Rift.');
  const fitted=refitOrder.filter(i=>s.modules&(1<<i)).map(i=>mods[i][1]);
  const upgrade=choice===1?250:0;
  const limit=s.armor+upgrade;
  const recovery=!first&&route===1?500:s.escalation?220:[410,300,220][s.difficulty];
  const hp=Math.ceil(Math.min(limit,s.hull+upgrade+recovery));
  const repaired=hp-Math.ceil(s.hull)-upgrade;
  const shield=s.capacity-(s.cargo===1?150:0)+(choice===1?160:0);
  const kits=s.lantern&(first?1:2)?4:3;
  const benefit=route===1?(repaired?`Convoy · +${repaired} hull repaired`:'Convoy · Hull already full'):
    (choice===0||s.modules&1?'Siege + Hot barrels · +56.25% damage':'Siege · +25% weapon damage');
  const nextMission=missions[s.sector].name;
  dialog('refit',`Mission 0${s.sector} clear${commendation()}${missionBonus()}`,'Field refit',`
    <div class="rfBank">${badge('credit')} +${cash(earnings)} CR <small>Banked · LV. ${p.level}</small><span>Credits buy permanent shipyard upgrades.</span></div>
    <div class="rfStory">${mission}</div>
    <div class="rfStep" id="rfModule"><b>01</b>Choose a free upgrade <small>This campaign only</small></div>
    <div class="rfOptions" role="group" aria-labelledby="rfModule">${modules}</div>
    ${routes}
    ${!first?`<div class="rfApplied">${badge('check')} ${benefit}${fitted.length?' <span>Installed · '+fitted.join(', ')+'</span>':''}</div>`:''}
    ${!first&&(s.lantern&3)===3?`<div class="rfGuard">${badge('shield')} <b>Mina’s Guard</b> Rail or laser the core to block the next hull hit.</div>`:''}
    <div class="rfSummary" aria-live="polite">
      <div class="rfGauge">
        <div>${badge('hull')} Hull after refit <strong>${cash(hp)} / ${cash(limit)}</strong></div>
        <div class="rfMeter" style="--before:${s.hull/limit*100}%;--after:${hp/limit*100}%"></div>
        <div class="rfBase">Before supplies <b>${cash(shield)} shield</b><b>${kits} kits</b></div>
      </div>
      <div class="rfNote">${refitOrders(first,route===2,choice)}</div>
    </div>
    <div class="rfActions">${cmd('saveHome','Save & return','credit')}${cmd('next','Continue to '+nextMission,'go',true)}</div>
  `,'refit',false);
  if(focusKey==='tile'||focusKey==='route')panel.querySelector('[data-action="'+focusKey+'"][aria-pressed="true"]')?.focus({preventScroll:true});
}
