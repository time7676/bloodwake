const engState={slot:0,model:0,yaw:0,cut:false,feedback:''};
const engNames=['Hull & engines','Cannon battery','Missile racks','Torpedo tubes','Arc emitter','Railgun','Fighter bay','Sub guns'];
const engShort=['Hull','Cannon','Missiles','Torpedo','Arc','Railgun','Fighters','Sub guns'];
const engColors=['#8ce8ff','#ffb267','#8fffd1','#df9cff'];
const engModels=['Standard','Siege','Rapid','Ion'];
const engSerial=i=>String(i+1).padStart(2,'0');
const engTone=hp=>hp<35?'#ff7365':hp<85?'#ffb453':'#81eaff';

const fleetPower=(i,fit)=>core.power(i,fit)*(prefs.bus===0?1.10:1);
const fleetShield=i=>core.capacity(i)+(prefs.bus===1?135:0);
function captainPanel(changed=-1){
  const points=core.points(),i=p.selected;
  const tracks=[
    ['target','Gunnery','Weapon power','+4%',p.gunnery,fleetPower(i,p.fit).toFixed(2)+'×','#ffac69','Crossfire','+'+(4+p.turret)+'%', '+4% and +1% per sub gun rank'],
    ['hull','Fortification','Hull integrity','+55',p.fortify,cash(core.armor(i)),'#75e7d4','Bulkhead','+'+(60+20*p.hull),'+60 and +20 per hull rank'],
    ['shield','Field control','Shield capacity','+25',p.flux,cash(fleetShield(i)),'#7acaff','Aegis','+'+(35+8*p.wing),'+35 and +8 per Allies rank'],
    ['wing','Helm','Engine thrust','+4%',p.helm,Math.round(100*core.thrust(i))+'%','#bdadff','Vector',i===0||i===3?'+10%':'+5%','+5%, doubled on Vanguard and Vesper']
  ];
  const branches=tracks.map(([icon,title,effect,gain,value,total,color,perk,bonus,hint],n)=>{
    const nodes=[1,2,3].map(rank=>{
      const done=rank<=value,next=rank===value+1,cap=rank===3;
      const state=done?'online':next?'next':'locked';
      const label=done?'Trained':next?'1 SP':'Locked';
      const tag=next?'button':'div';
      return `<${tag} class="skillNode ${state} ${cap?'capstone':''} ${changed===n&&value===rank?'learned':''}"
        ${next?'data-action="eng-train" data-value="'+n+'" aria-label="Train '+title+' rank '+rank+'" '+(!points?'disabled':''):''}>
        <b>${['I','II','III'][rank-1]}</b><span>${gain} ${cap?' + '+perk:''}</span><em>${done?badge('check'):label}</em>
        ${cap?`<strong>${bonus} extra</strong><small>${hint}</small>`:''}
        </${tag}>`;
    }).join('');
    return `<section class="skillBranch" style="--signal:${color}">
      <header>${badge(icon)}<b>${title}</b><small>${value}/3</small></header>
      <div class="skillStat"><small>${effect}</small>${total}</div>${nodes}
    </section>`;
  }).join('');
  const receipt=changed===4?'All points refunded':changed>=0?tracks[changed][1]+' '+['','I','II','III'][tracks[changed][4]]+
    (tracks[changed][4]===3?' • '+tracks[changed][7]+' active':' trained'):'Skills apply to every ship';
  dialog('engineering','Fleet command  /  '+ships[i][1],'Captain skills',`
    <div class="skillPoints"><b>${points}</b> SP available</div>
    <div class="skillRoot"><span>Level ${p.level}</span><div style="--xp:${p.level>=30?100:(p.xp%500)/5}%"></div><span>${p.level===30?'Max level':(p.xp%500)+' / 500 XP'}</span></div>
    <div class="skillTree ${prefs.motion?'animate':''}">${branches}</div>
    <div class="skillHint">Earn 1 SP per level through level 12. Train down each branch to unlock its bonus at rank III.</div>
    <div class="skillFooter"><button data-action="eng-train" data-value="4" ${points===Math.min(p.level,12)?'disabled':''}>${badge('redo')} Refund all points</button>
    <span aria-live="polite">${receipt}</span>
    <button data-action="back">${badge('back')} Shipyard</button></div>`,'captain');
}
function engRead(){
  const battle=mode==='pause',src=battle?s:p,hull=battle?s.ship:p.selected;
  const health=tiers.map((_,i)=>i?Number(src['hp'+i]??100):battle?Math.min(100,Math.max(0,Math.floor(100*s.hull/s.armor))):100);
  const {slot}=engState;
  const installed=slot>0&&slot<6?(src.fit>>>(slot*2))&3:0;
  const owned=i=>!i||!!(p.parts&(1<<(slot*3+i)));
  return {battle,hull,health,installed,owned};
}

function engineering(slot=0){
  engState.slot=Number(slot)||0;
  engState.yaw=0;
  engState.cut=mode==='pause';
  engState.model=engRead().installed;
  engState.feedback='';
  engRender();
}

function engSpecs(data,delta=0,model=engState.model){
  const i=engState.slot;
  const {hull,battle,health}=data;
  const modules=battle?s.modules:0;
  const rank=p[tiers[i][2]]+delta, condition=.5+.005*health[i];
  const fit=i>0&&i<6?(p.fit&~(3<<(i*2)))|(model<<(i*2)):p.fit;
  const cross=delta&&i>0&&i<6&&p.cannon+p.rockets+p.torpedo+p.arc+p.rail===2&&health.slice(1,6).every(n=>n>=75);
  const power=battle?s.damage:fleetPower(hull,fit)*(cross?1+8/(100+core.design(fit)):1);
  const gunPower=delta&&i===7&&p.gunnery===3?power*(1+.01/(1.16+.01*p.turret)):power;
  const tuned=(hull===3&&i===5)||(hull===4&&i===1);
  const damage=(tuned?(hull===3?1.28:1.22):1)*condition*(1+rank*(i===6?.18:i===7?.15:.16))*[1,1.35,.86,1][model];
  const cycle=(tuned?(hull===3?.68:.85):1)*[1,1.2,.75,1.15][model]/(battle&&s.cargo===3&&s.elapsed<20?1.3:1);
  const specs=[
    [['Hull capacity',cash(battle?Math.round(s.armor):core.armor(hull)+(p.fortify===3?135:115)*delta)],['Shield',battle?Math.round(s.capacity):fleetShield(hull)]],
    [['Per shell',Math.round(65*damage*power)],['Reload',(3.6*cycle).toFixed(2)+' s']],
    [['Per missile',Math.round(80*damage*power)],['Reload',((modules&4?6:8)*cycle).toFixed(2)+' s']],
    [['Per torpedo',Math.round(485*damage*power)],['Reload',(10*cycle).toFixed(2)+' s']],
    [['Per target',Math.round(168*damage*power)],['Reload',(6*cycle).toFixed(2)+' s']],
    [['Piercing hit',cash(Math.round(1710*damage*power))],['Full charge',(cycle/.068).toFixed(2)+' s']],
    [['Ally strike',Math.round(24*damage*(hull===5?2.15:hull===2?1.8:1)*((battle?s.bus:prefs.bus)===2?1.45:1))],['Reinforce','14 s']],
    [['Gatling hit',Math.round(17*1.46*damage*gunPower)],['Flak blast',Math.round(34*1.46*damage*gunPower)]]
  ];
  const details=[
    ships[hull][2].replace(/^[0-9,]+ hull[.,] */, ''),
    'Three bursts of three shells. T toggles cannon auto fire.',
    (modules&4?18:12)+' missiles. Aim at a ship to lock or mark open space.',
    'Aim to guide three heavy warheads to one target.',
    'Aim first. Chains to six more targets. Deals '+Math.round(386*damage*power)+' damage to bosses.',
    'Pierces every target along the firing line.',
    'Deploy support every '+(hull===5?15:hull===2?18:24)+' seconds. Lost units return after 14 seconds.',
    'Gatling and flak fire automatically. Aim to fire the laser.'
  ];
  if(!battle&&i===0&&p.fortify===3)details[i]+=' Bulkhead adds 20 hull per rank.';
  if(!battle&&i===6&&p.flux===3)details[i]='Aegis adds 8 shield per fighter bay rank. '+details[i];
  if(!battle&&i===7&&p.gunnery===3)details[i]='Crossfire adds 1% weapon power per sub gun rank. '+details[i];
  return {stats:specs[i],description:details[i]};
}

function engComparison(stats,baseline){
  return stats.map(([label,value],j)=>{
    const number=v=>parseFloat(String(v).replaceAll(',',''));
    const diff=baseline?number(value)-number(baseline[j][1]):0;
    const delta=Math.round(diff*100)/100;
    const units=String(value).endsWith(' s')?'s':'';
    const better=units?delta<0:delta>0;
    const change=delta?`<em class="${better?'better':'worse'}">${delta>0?'+':''}${delta}${units}</em>`:'';
    return `<div><small>${label}</small><b>${value}</b>${change}</div>`;
  }).join('');
}

function engRender(event=null){
  const data=engRead(),{battle,hull,health,installed,owned}=data;
  const {slot:i,model,cut,feedback}=engState;
  const {stats,description}=engSpecs(data);
  const baseline=model!==installed?engSpecs(data,0,installed).stats:event?.before;
  const hp=health[i],canFit=i>0&&i<6,missing=100-hp;
  const tier=tiers[i],rank=p[tier[2]],cost=core.price(i+3),fitCost=owned(model)?0:model===3?360:240;
  const forecast=core.design((p.fit&~(3<<(i*2)))|(model<<(i*2)));
  const cta=(key,ic,label,value,locked=false,kind='')=>`<button class="engCta ${kind}" data-action="eng-${key}" ${locked?'disabled':''}>${badge(ic)}<span>${label}</span><b>${value}</b></button>`;
  const partButton=(j,isPin=false)=>{
    const hp=health[j];
    return `<button class="${isPin?'engPin':'engCell'}" style="--condition:${engTone(hp)};--pct:${hp}%" data-action="eng-slot" data-value="${j}" aria-pressed="${j===i}" aria-label="${engNames[j]} • ${hp}%" title="${engNames[j]} • ${hp}%">${isPin?engSerial(j):`<span><small>${engSerial(j)}</small>${badge(tiers[j][0])}</span><b>${engShort[j]}</b><em></em><strong>${hp}%</strong>`}</button>`;
  };
  const modelGrid=canFit&&!battle?`
    <div class="engRule"><span>Weapon model</span><small>${model===installed?'Fitted':'Preview'} &nbsp; / &nbsp; +${forecast}% synergy</small></div>
    <div class="engModels">${engModels.map((name,n)=>`<button data-action="eng-model" data-value="${n}" aria-pressed="${model===n}"><b>${name}</b><small>${n===installed?'Fitted':owned(n)?'Owned':n===3?'360 CR':'240 CR'}</small></button>`).join('')}</div>
    <div class="engTrade">${['Standard damage and reload time.','+35% damage, 20% longer reload.','−14% damage, 25% shorter reload.','+18% area burst, +4 shield per hit. Reload +15%.'][model]}</div>
    ${cta('fit',model===installed?'check':'gear',model===installed?'Installed':fitCost?'Buy & install':'Install',model===installed?engModels[model]:fitCost?cash(fitCost)+' CR':'Free',model===installed||fitCost>p.credits,'engInstall')}`:'';
  const preview=!battle&&rank<5?engSpecs(data,1).stats[0][1]:null;
  const rankAction=battle?'':`<div class="engRank">
    <div class="engRule"><span>${rank===5?'Fleet upgrade':stats[0][0]}</span><small>${rank>=5?'Fully upgraded':stats[0][1]+' → '+preview+'  /  '+(!i&&p.fortify===3?'+135 hull':tier[3])}</small></div>
    ${cta('rank','up',rank>=5?'Max rank':'Upgrade to rank '+(rank+1),rank>=5?'5 / 5':cash(cost)+' CR',!cost||cost>p.credits,'engMain')}
  </div>`;
  const damaged=health.map((v,j)=>j).filter(j=>health[j]<100).sort((a,b)=>health[a]-health[b]);
  const queue=damaged.filter(j=>j!==i);
  const statusList=(battle||!canFit)?`<div class="engRule"><span>${queue.length?'Other damage':'Other systems'}</span><small>${queue.length?queue.length+' damaged':'Nominal'}</small></div>
    <div class="engQueue">${queue.length?queue.slice(0,3).map(j=>`<button data-action="eng-slot" data-value="${j}">${badge(tiers[j][0])}${engNames[j]}<strong style="color:${engTone(health[j])}">${health[j]}%</strong>${badge('go')}</button>`).join(''):`<div class="engClear">${badge('check')}All other systems operational</div>`}</div>`:'';
  const repairLabel=i?'Restore to 100%':'Restore '+Math.max(0,Math.min(165,Math.ceil(s.armor-s.hull)))+' hull';
  const repair=battle?cta('repair','repair',!missing?'Fully repaired':!s.kits?'No kits left':repairLabel,missing&&s.kits?'1 kit':'',!missing||!s.kits,'engMain'):
    i&&missing?cta('service','repair','Service to 100%',missing+' CR',p.credits<missing,'engService'):'';
  const type=event?.type;
  const receipt=type==='rank'?'Rank '+rank+' / 5':type==='fit'?engModels[model]+' fitted':type==='repair'||type==='service'?'Restored '+health[i]+'%':model!==installed?engModels[model]+' preview':'';
  const chart=`<div class="engBoard">
    <div class="engTools">
      <div class="engViews"><button data-action="eng-view" data-value="1" aria-pressed="${cut}">${badge('dock')}Cutaway</button><button data-action="eng-view" data-value="0" aria-pressed="${!cut}">${badge('target')}Inspect</button></div>
      <span>${ships[hull][1]} / ${cut?'All systems':engNames[i]}</span>
      <button title="Reset angle" aria-label="Reset angle" data-action="eng-reset">${badge('redo')}</button>
    </div>
    <div class="engMap" id="engMap" tabindex="0" aria-label="Drag or use left and right arrows to rotate">
      <canvas id="engDiagram" width="1100" height="540" aria-label="${cut?'Vessel cutaway':engNames[i]+' blueprint'}"></canvas>
      ${cut?`<svg class="engLinks" viewBox="0 0 1100 540" aria-hidden="true">${tiers.map(()=>'<path/>').join('')}</svg>`+tiers.map((_,j)=>partButton(j,true)).join(''):''}
      ${receipt?`<span class="engReceipt" style="--accent:${type==='rank'?'#ffc265':type==='repair'||type==='service'?'#68ffce':engColors[model]}">${badge(type==='rank'?'up':type==='model'?'gear':'check')}${receipt}</span>`:''}
      <span class="engBearing" id="engBearing"></span>
      <span class="engDrag">Drag to rotate</span>
    </div>
    <div class="engParts">${tiers.map((_,j)=>partButton(j)).join('')}</div>
  </div>`;
  const status=battle?`${badge('repair')} ${s.kits} / ${s.cargo===2?4:3} kits`:`${badge('credit')} ${cash(p.credits)} CR`;
  const card=`<aside class="engReadout" style="--condition:${engTone(hp)}">
    <div class="engTitle"><div><small>System ${engSerial(i)}${canFit&&battle?' / '+engModels[installed]:''}</small><h3>${engNames[i]}</h3></div>
    <div class="engGrade"><span>Rank ${rank} / 5</span><b style="--rank:${rank*20}%"></b></div></div>
    <div class="engCondition"><span>${!i&&battle?'Hull integrity':'Condition'}</span><b>${!i&&battle?cash(Math.ceil(s.hull))+' / '+cash(Math.round(s.armor)):hp+'%'}</b></div>
    <div class="engMeter"><div style="width:${hp}%"></div></div>
    ${!battle?repair:''}
    <div class="engSpecs">${engComparison(stats,baseline)}</div>
    <div class="engDescription">${description}</div>
    ${modelGrid}${statusList}${rankAction}
    ${battle?`<div class="engField"><div class="engNote">One kit restores up to 165 hull or fully repairs one system.</div>${repair}</div>`:''}
  </aside>`;
  dialog('engineering',ships[hull][1]+' / '+(battle?'Combat paused':'Shipyard'),battle?'Damage control':'Engineering',
   `<div class="engHeader"><span aria-live="polite">${feedback}</span><b>${status}</b><button data-action="back">${badge('back')}${battle?(directPanel?'Resume':'Pause menu'):'Shipyard'}</button></div>
    <div class="engLayout">${chart}${card}</div>`,'engineering');
  $('engMap').onkeydown=evt=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(evt.key))return;
    evt.preventDefault();evt.stopPropagation();
    engState.yaw=evt.key==='Home'?0:engState.yaw+(evt.key==='ArrowRight'?.16:-.16);
    engPaint();
  };
  engBindDrag();
  engStart(event);
}

function engBindDrag(){
  const map=$('engMap');
  let pointer=null,origin,initial,job;
  const coord=evt=>turned?evt.clientY:evt.clientX;
  map.onpointerdown=evt=>{
    if(evt.button!==0||pointer!==null||evt.target.closest('button'))return;
    pointer=evt.pointerId;
    map.setPointerCapture(pointer);
    origin=coord(evt);initial=engState.yaw;
    map.classList.add('dragging');
  };
  map.onpointermove=evt=>{
    if(evt.pointerId!==pointer)return;
    engState.yaw=initial-(coord(evt)-origin)*Math.PI*1.5/map.clientWidth;
    if(!job)job=requestAnimationFrame(()=>{job=null;if(map.isConnected)engPaint()});
  };
  map.onpointerup=map.onpointercancel=map.onlostpointercapture=evt=>{
    if(evt.pointerId===pointer){pointer=null;map.classList.remove('dragging')}
  };
}

function engMotion(ms){
  const event=engState.event;
  if(!event||!prefs.motion||ms>=event.duration)return null;
  const t=Math.max(0,ms/event.duration);
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  const preview=event.type==='model',service=event.type==='repair'||event.type==='service';
  const amplitude=preview?.55:service?.71:1;
  const stroke=delay=>{
    const q=t-delay;
    const bounce=q>.535?.1*Math.sin((q-.535)*44)*Math.exp(-15*(q-.535)):0;
    return amplitude*(smooth(q/.19)*(1-smooth((q-.32)/.215))-bounce);
  };
  const spread=amplitude*smooth(t/.17)*(1-smooth((t-.4)/.26));
  const color=service?'#68ffce':preview?engColors[engState.model]:event.type==='rank'?'#ffc265':engColors[engState.model];
  return {t,stroke,spread,preview,service,color};
}

function engWeld(c,m){
  const {t,color,preview,service,joints}=m;
  const sweep=Math.min(1,t/.79),sx=sweep*1440-168;
  const pi=Math.PI;
  c.save();
  c.globalCompositeOperation='source-atop';
  const shine=c.createLinearGradient(sx-140,0,sx+35,0);
  shine.addColorStop(0,color+'00');shine.addColorStop(.75,color+'89');
  shine.addColorStop(.8,'#edffffec');shine.addColorStop(1,color+'00');
  c.fillStyle=shine;c.fillRect(sx-142,0,181,540);
  c.globalCompositeOperation='lighter';
  if(sweep<1){
    c.fillStyle=color+'6c';c.fillRect(sx,22,2,496);
    c.fillStyle=color+'b2';c.fillRect(sx-4,22,10,4);c.fillRect(sx-4,514,10,4);
  }
  const centroid=joints.reduce((a,v)=>[a[0]+v[0]/joints.length,a[1]+v[1]/joints.length],[0,0]);
  const impact=t-.53;
  if(impact>=0){
    c.save();c.translate(...centroid);c.scale(1,.52);
    c.globalAlpha=(preview?.32:.87)*Math.pow(Math.max(0,1-impact*3),2);
    c.strokeStyle=color;c.lineWidth=1+7*Math.max(0,1-impact*4);
    for(let k=0;k<6;k++){
      const a=k*pi/3+impact*1.4;
      c.beginPath();c.arc(0,0,54+1040*impact,a,a+.91);c.stroke();
    }
    c.restore();
  }
  joints.forEach(([x,y],j)=>{
    const q=t-.51-(j%4)*.026;
    c.save();c.translate(x,y);
    if(q<0){
      const hold=Math.max(0,1+q*4);
      c.strokeStyle=color;c.globalAlpha=hold*.92;c.lineWidth=1.8;
      for(let k=0;k<3;k++){
        const a=k*2*pi/3+t*4;
        c.beginPath();c.arc(0,0,9+54*(1-hold),a,a+1.13);c.stroke();
      }
      c.restore();return;
    }
    const u=q*2.75;
    if(u>1){c.restore();return}
    const flash=Math.pow(1-u,7)*(preview?.42:.92);
    const halo=c.createRadialGradient(0,0,0,0,0,106);
    halo.addColorStop(0,'white');halo.addColorStop(.13,color);halo.addColorStop(1,color+'00');
    c.globalAlpha=flash;c.fillStyle=halo;c.fillRect(-106,-106,212,212);
    c.fillStyle='#fffbe0';
    c.beginPath();c.moveTo(-126,0);c.lineTo(-7,-4);c.lineTo(2,-43);c.lineTo(4,-5);
    c.lineTo(153,0);c.lineTo(5,4);c.lineTo(-2,43);c.lineTo(-6,6);c.closePath();c.fill();
    const count=preview?6:service?15:22;
    for(let i=0;i<count;i++){
      const ang=i*2.3999+j*2.5;
      const dx=Math.cos(ang),dy=Math.sin(ang)-.31;
      const length=46+((i*67+j*11)%129),travel=1-Math.pow(1-u,2);
      const px=travel*dx*length,py=travel*dy*length+u*u*117;
      const vx=(1-u)*dx*length*.15,vy=(1-u)*dy*length*.15+u*13;
      c.globalAlpha=(preview?.6:1)*(1-u*u);
      c.fillStyle=i%3?color:'#fffee0';
      c.beginPath();c.moveTo(px+vx,py+vy);c.lineTo(px+dy*2,py-dx*2);
      c.lineTo(px-vx,py-vy);c.lineTo(px-dy*2,py+dx*2);c.closePath();c.fill();
    }
    c.restore();
  });
  c.restore();
}

function engStart(event){
  const canvas=$('engDiagram');
  engState.event=event;
  engState.time=performance.now();
  engPaint(0);
  if(!event)return;
  const duration=event.duration;
  if(!prefs.motion){if(event.type!=='model')sfx.play('buy');return}
  const animate=(selector,frames,delay=0,ms=390,fill='backwards')=>{
    const el=panel.querySelector(selector);
    if(el)el.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.2,.8,.3,1)',fill});
  };
  if(event.type==='rank'){
    const rank=p[tiers[engState.slot][2]];
    animate('.engGrade b',[{clipPath:'inset(0 '+(120-20*rank)+'% 0 0)'},{clipPath:'inset(0 0 0 0)'}],duration*.48);
  }
  if(event.hp!==undefined)animate('.engMeter div',[{width:event.hp+'%'},{width:engRead().health[engState.slot]+'%'}],duration*.23,620);
  animate('.engSpecs',[{transform:'translateY(4px)',opacity:.68},{transform:'none',opacity:1}],duration*.47);
  if(event.type!=='model'){
    animate('.engCell[aria-pressed=true]',[{background:'#44757e',color:'#edffff'},{background:'#403322',color:'#ffda92'}],duration*.53,390,'none');
    animate('.engReadout',[{boxShadow:'inset 0 0 2.5rem #7eeeff55'},{boxShadow:'inset 0 0 0 #7eeeff00'}],duration*.51,630,'none');
  }
  let sounded=false;
  function forge(now){
    if(!canvas.isConnected||page!=='engineering'||engState.event!==event)return;
    const ms=Math.max(0,now-engState.time);
    engPaint(ms);
    if(!sounded&&ms>duration*.51){
      sfx.play(event.type==='model'?'select':'buy');
      sounded=true;
    }
    if(ms<duration)requestAnimationFrame(forge);
  }
  requestAnimationFrame(forge);
}

function engPaint(ms=performance.now()-engState.time){
  const canvas=$('engDiagram');
  if(!canvas||page!=='engineering')return;
  const {hull,health}=engRead(),{slot,yaw,cut,model}=engState;
  $('engBearing').textContent=String((Math.round(yaw*180/Math.PI)%360+360)%360).padStart(3,'0')+'°';
  const motion=engMotion(ms);
  const points=fx.blueprint(canvas,hull,slot,health,yaw,cut,model,motion);
  if(motion?.joints?.length)engWeld(canvas.getContext('2d'),motion);
  if(!cut||!points)return;
  const labels=panel.querySelectorAll('.engPin'),lines=panel.querySelectorAll('.engLinks path');
  const allocated=[];
  points.forEach(([x,y],j)=>{
    let best,score=-1e9;
    for(const r of [64,90,120,150,185]){
      for(let k=0;k<12;k++){
        const a=k*Math.PI/6,tx=x+r*Math.cos(a),ty=y+r*Math.sin(a);
        if(tx<38||tx>1062||ty<40||ty>500)continue;
        const nearest=Math.min(...allocated.map(([px,py])=>Math.hypot(px-tx,py-ty)));
        const fromPart=Math.min(...points.map(([px,py])=>Math.hypot(px-tx,py-ty)));
        const weight=Math.min(90,nearest)*2+Math.min(70,fromPart)-r*.63+(ty-y)*(y>270?.28:-.28);
        if(weight>score){score=weight;best=[tx,ty]}
      }
    }
    const [px,py]=best||[x,y];
    allocated.push([px,py]);
    labels[j].style.left=px/11+'%';
    labels[j].style.top=py/5.4+'%';
    lines[j].setAttribute('d',`M${x} ${y}L${px} ${py}`);
    lines[j].setAttribute('stroke',j===slot?'#ffcf73':engTone(health[j]));
  });
}

function engineerAction(key,v){
  if(!key?.startsWith('eng-'))return false;
  if(page==='dock'&&key==='eng-captain'){captainPanel();return true}
  if(page!=='engineering')return true;
  if(panel.classList.contains('captain')){
    if(key==='eng-train'&&Number.isInteger(v)&&v>=0&&v<=4&&core.train(v)){save();sfx.play('buy');captainPanel(v)}
    return true;
  }
  const i=engState.slot,n=Number(v),data=engRead();
  let event=null;
  engState.feedback='';
  if(key==='eng-slot'&&tiers[n]){
    engState.slot=n;engState.model=engRead().installed;
  }else if(key==='eng-view'){
    engState.cut=!!n;engState.yaw=0;
  }else if(key==='eng-reset'){
    engState.yaw=0;engPaint();return true;
  }else if(key==='eng-model'&&!data.battle&&engModels[n]){
    if(engState.model!==n||engState.cut)event={type:'model',duration:710};
    engState.model=n;engState.cut=false;
  }else{
    let action,done;
    if(data.battle&&key==='eng-repair'){
      action=()=>core.repair(i);done=engShort[i]+' repaired';
    }else if(!data.battle){
      if(key==='eng-rank'){action=()=>core.buy(i+3);done=engShort[i]+' upgraded'}
      if(key==='eng-fit'){action=()=>core.install(i,engState.model);done=engModels[engState.model]+' installed'}
      if(key==='eng-service'){action=()=>core.service(i);done=engShort[i]+' serviced'}
    }
    if(!action)return true;
    const snapshot=engSpecs(data,0,key==='eng-fit'?data.installed:engState.model).stats;
    const ok=action();
    if(ok)event={type:key.slice(4),hp:data.health[i],before:snapshot,duration:key==='eng-fit'?1190:1320};
    if(ok!==false&&ok!==0){if(data.battle)saveFlight('battle');else save()}
    engState.feedback=ok===false||ok===0?'Action unavailable':done;
  }
  engRender(event);
  return true;
}
