const academyOrder=[9,0,1,8,2,5,10,7,6,3,11,4];
const academyNames=['Reinforce hull','Cannon battery','Missile racks','Torpedo tubes','Arc emitter','Railgun','Allied fighters','Sub guns','Gunnery','Fortification','Field control','Helm'];
const academyWhy=[
  'A stronger hull gives you more time to escape when your shield breaks.',
  'Your cannon fires nine shells per volley. Each one hits harder.',
  'Hit moving targets harder with every guided missile in the swarm.',
  'Make all three torpedoes hit harder against slow, heavy targets.',
  'Deal more damage at every jump when lightning chains through a group.',
  'Hit harder with every piercing shot. Line up several enemies for one strike.',
  'Your fighters deal more damage while you focus on the flagship.',
  'Your automatic guns hit harder, even while you aim the main battery.',
  'Upgrade every ship weapon at once, from cannon to railgun.',
  'Give every ship more hull to withstand enemy fire.',
  'Absorb more incoming fire before it reaches your hull.',
  'Fly faster to escape marked blast zones.'
];
const academyTracks=['gunnery','fortify','flux','helm'];
const academyRank=i=>p[i<8?tiers[i][2]:academyTracks[i-8]];
function academyNext(){
  const points=core.points();
  let fallback=null;
  for(let rank=1;rank<=5;rank++)for(const id of academyOrder){
    const skill=id>=8;
    if(skill&&rank>3||academyRank(id)!==rank-1)continue;
    const cost=skill?1:core.price(id+3),balance=skill?points:p.credits;
    const item={id,skill,rank,cost,balance,ready:balance>=cost&&cost>0};
    if(item.ready)return item;
    if(!fallback||fallback.skill&&!skill)fallback=item;
  }
  return fallback;
}
function academyComparison({id,rank}){
  const ship=p.selected;
  if(id<8){
    // The shipyard forecast includes equipped variants, wear and fleet bonuses.
    const previous=engState.slot;
    try{
      engState.slot=id;
      const data=engRead();
      const stat=n=>engSpecs(data,n,data.installed).stats[0][1];
      const label=['Hull capacity','Damage per shell','Damage per missile','Damage per torpedo','Damage per jump','Damage per hit','Damage per strike','Damage per Gatling hit'][id];
      return [label,stat(0),stat(1)];
    }finally{engState.slot=previous}
  }
  const cap=rank===3;
  if(id===8)return ['Gunnery bonus',4*(rank-1)+'%',(4*rank+(cap?4+p.turret:0))+'%'];
  if(id===9){
    const n=core.armor(ship);
    return ['Hull capacity',cash(n),cash(n+55+(cap?60+20*p.hull:0))];
  }
  if(id===10){
    const n=fleetShield(ship);
    return ['Shield capacity',cash(n),cash(n+25+(cap?35+8*p.wing:0))];
  }
  const base=core.thrust(ship)/(1+.04*p.helm);
  return ['Engine thrust',Math.round(core.thrust(ship)*100)+'%',Math.round(base*(100+4*rank+(cap?(ship===0||ship===3?10:5):0)))+'%'];
}
function academy(receipt=''){
  if(activeRun)return;
  const item=academyNext(),ship=p.selected;
  const starter=[9,0,1],trained=starter.filter(i=>academyRank(i)>0).length;
  const first=trained<3,points=core.points();
  const status=first?'First flight':item?'Fleet training':'Training complete';
  const tally=first?trained:academyOrder.reduce((n,id)=>n+academyRank(id),0);
  const total=first?3:52;
  const notice=!stored?'Storage unavailable. Changes last this session.':receipt||'Applies to every ship on future launches.';
  let next='';
  if(item){
    const {id,skill,rank,cost,balance,ready}=item;
    const [effect,now,after]=academyComparison(item);
    const ic=skill?['target','shield','pulse','wing'][id-8]:tiers[id][0];
    const costLabel=cash(cost)+(skill?' SP':' CR');
    const tip=ready?skill?(p.level===1?'Your first skill point is free.':'Spend one captain skill point.'):'You’ll have '+cash(balance-cost)+' CR left.'
      :skill?'Earn a skill point at your next level.':'Earn '+cash(cost-balance)+' more CR in battle.';
    const cta=skill?'Train skill':'Upgrade';
    next=`
      <div class="acEyebrow">${skill?'Captain skill':'Ship system'}<span>Next rank ${rank} / ${skill?3:5}</span></div>
      <h3>${badge(ic)}${academyNames[id]}</h3>
      <p>${academyWhy[id]}</p>
      <div class="acStat"><span>${effect}</span><div><b>${now}</b>${badge('go')}<strong>${after}</strong></div></div>
      <button type="button" data-action="learn-buy" data-value="${id}" class="acBuy" ${ready?'':'disabled'} aria-label="${cta} ${academyNames[id]} for ${costLabel}">
        ${ready?badge('up')+cta:'Cost'}<strong>${costLabel}</strong>
      </button>
      <span class="acTip">${tip}</span>`;
  }else{
    next=`<div class="acEyebrow">All ranks earned</div><h3>${badge('trophy')}Fleet complete</h3>
    <p>All captain skills and ship systems are at maximum rank. Visit the shipyard to change weapons or choose a new flagship.</p>
    <button data-action="back" class="acBuy">${badge('check')} Done</button>`;
  }
  const recommended=first?['Fortification','Hull','Cannon'].map((name,j)=>{
    const done=academyRank(starter[j])>0;
    return `<span class="${done?'earned':item?.id===starter[j]?'next':''}"><b>${done?badge('check'):j+1}</b>${name}</span>`;
  }).join(''):`<div class="acProgress"><b style="width:${100*tally/total}%"></b></div>`;
  dialog('academy','Fleet command  /  Level '+p.level,'Permanent upgrades',`
    <div class="acFunds">${badge('up')}${points} SP ${badge('credit')}${cash(p.credits)} CR</div>
    <div class="acBody ${prefs.motion?'acMotion':''} ${receipt?'acSuccess':''}">
      <section class="acHangar">
        <div class="acShip">
          <div class="acEyebrow">Flagship<span>${chassis[ship][0]}</span></div>
          <b>${ships[ship][1]}</b>
          <canvas class="hullPreview" data-value="${ship}" aria-label="${ships[ship][1]}" width="1056" height="410"></canvas>
          <div class="acStamp">${badge('hull')} ${cash(core.armor(ship))} Hull ${badge('shield')} ${cash(fleetShield(ship))} Shield</div>
        </div>
        <div class="acPlan">
          <div class="acEyebrow">${status}<span>${tally} / ${total}</span></div>
          <div class="acSteps">${recommended}</div>
        </div>
      </section>
      <section class="acNext" aria-label="Recommended upgrade">${next}</section>
    </div>
    <div class="acFoot"><button data-action="back">${badge('back')} Back</button>
      <span role="status" class="${receipt&&stored?'acSaved':''}">${receipt&&stored?badge('check'):''}${notice}</span>
      <button data-action="dock">${badge('dock')} Full shipyard</button></div>`,'academy');
  fx.preview();
}
function academyAction(key,v){
  if(key!=='learn-buy')return false;
  if(page!=='academy'||activeRun)return true;
  const item=academyNext();
  if(!item?.ready||item.id!==v)return true;
  if(item.skill?core.train(v-8):core.buy(v+3)){
    save();sfx.play('buy');
    if(mode==='map')pick(current);
    academy((v===0?'Hull':academyNames[v])+' rank '+item.rank+' saved.');
  }
  return true;
}
