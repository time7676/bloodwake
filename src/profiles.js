function pilotBook(){
  const key=i=>'bloodwake-0'+(i+1);
  let active=0,writable=true;
  const entries=Array(3).fill(null);
  try{
    const choice=Number(localStorage.getItem('bloodwake-active'));
    active=[0,1,2].includes(choice)?choice:0;
    for(let i=0;i<3;i++){
      const raw=localStorage.getItem(key(i));
      if(!raw)continue;
      try{
        const data=JSON.parse(raw);
        if(!data?.fleet)throw Error();
        const prefs={};
        for(const [key,max] of Object.entries({voice:1,tutorial:1,volume:100,music:100,frame:2,bus:2,difficulty:2,resolution:2,damageNumbers:1})){
          const value=data.prefs?.[key];
          if(Number.isInteger(value)&&value>=0&&value<=max)prefs[key]=value;
        }
        for(const key of ['motion','mute'])if(typeof data.prefs?.[key]==='boolean')prefs[key]=data.prefs[key];
        data.prefs=prefs;
        if(!Number.isInteger(data.port)||data.port<0||data.port>7)data.port=0;
        entries[i]=data;
      }catch{entries[i]={unreadable:true}}
    }
  }catch{writable=false}
  return {
    entries,get active(){return active},get current(){return entries[active]},select(i){active=i},
    write(slot){
      if(entries[active]?.unreadable)return false;
      entries[active]=slot;
      if(!writable)return false;
      try{
        localStorage.setItem(key(active),JSON.stringify(slot));
        localStorage.setItem('bloodwake-active',String(active));
        return true;
      }catch{return false}
    }
  }
}
function pilotGrades(data){
  return Array.from({length:8},(_,n)=>{
    const v=data?.grades?.[n];return Number.isInteger(v)&&v>=0&&v<=4?v:0;
  })
}
let checkpoint=null,checkpointClock=0,playerName='',editingPilot=-1;
const pilotName=(name,id)=>String(name||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,16)||('Pilot 0'+(id+1));
function profileMenu(){
  const cards=book.entries.map((a,i)=>{
    const fresh=!a,active=book.active===i;
    const f=a?.fleet,run=a?.run;
    const label=a?.unreadable?'Unreadable save':fresh?'New player':pilotName(a.name,i);
    const detail=f?'LV. '+f.level+'   /   '+cash(f.credits)+' CR   /   '+(ships[f.selected]?.[1]||'Vanguard'):'';
    const note=run?'Resume  /  Mission 0'+run.stage+'   /   '+(run.kind==='refit'?'Refit':run.kind==='map'?'Briefing':run.stage===1?ports[run.port]?.[1]:missions[run.stage-1]?.zone):f?'High score   '+format(f.best):fresh?'Create a pilot':'Use a different slot';
    return `<div class="pilotCard${active?' current':''}"><button data-action="pilot" data-value="${i}" ${a?.unreadable?'disabled':''}><small>SLOT   0${i+1} ${active?' / ACTIVE':''}</small><b>${label}</b><span>${detail}</span><span>${note}</span></button>${f?'<button class="pilotEdit" data-action="rename" data-value="'+i+'">Rename</button>':''}</div>`;
  }).join('');
  dialog('profiles','Pacific Guard  /  Pilot records','Load game',cards+'<p class="pilotNote">'+(stored?'Local autosave every 5 seconds and at mission changes.':'Storage unavailable. Progress lasts until this window closes.')+'</p>'+cmd('back','Back','back'),'pilots');
}
function pilotEdit(id){
  editingPilot=id;
  const entry=book.entries[id];
  dialog('pilotName','Pacific Guard  /  Slot 0'+(id+1),entry?'Rename pilot':'New player',
    '<label class="pilotLabel" for="callsign">Call sign</label><input id="callsign" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Pilot 0'+(id+1)+'">'+
    (entry?'':'<p>Begin with Vanguard, 600 CR and one captain skill point.</p>')+cmd('create',entry?'Save name':'Create pilot','play',true)+cmd('profiles','Save slots','back')+(entry?cmd('resetPilot','Replace pilot','redo'):''));
  const field=$('callsign');field.value=entry?.name||'';field.focus();field.select();
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();act('create')}};
}
function changePilot(id,name){
  if(id<0||id>2||book.entries[id]?.unreadable)return;
  if(!book.entries[id]&&name===undefined){pilotEdit(id);return}
  book.select(id);
  const data=book.current;
  core.newPlayer();
  if(data)core.restore(data.fleet);
  Object.assign(prefs,initialPrefs,data?.prefs);
  playerName=pilotName(name??data?.name,id);
  checkpoint=data?.run||null;grades=pilotGrades(data);
  activeRun=auto=false;current=operation=escalation=strain=packageIndex=0;
  setPort(data?.port||0);resumePage='';way=null;fx.resetAngle();
  screen('home');resize();save();
}
function saveFlight(kind){
  if(!activeRun)return;
  checkpoint={version:1,kind,stage:s.sector,port:portIndex,operation,escalation,strain,packageIndex,
    auto,battery,choice,route,earnings,sim:core.snapshot(),pose:fx.flightPose(),
    bridge:bridgeSave(),city:kind==='battle'&&s.sector===1?fx.citySave():null};
  checkpointClock=0;save();
}
function continueFlight(){
  const q=checkpoint;
  if(!q||q.version!==1||!ports[q.port]||!['map','battle','refit'].includes(q.kind)||!core.loadFlight(q.sim,q.kind)){
    dialog('lost','Pilot records','Save incompatible','<p>Your pilot and fleet are available. Start another campaign to replace the incomplete flight.</p>'+cmd('back','Back','back'));return;
  }
  setPort(q.port);current=s.sector-1;operation=q.operation;escalation=q.escalation;strain=q.strain;
  packageIndex=q.packageIndex;auto=q.auto;battery=q.battery;choice=q.choice;route=q.route;earnings=q.earnings;
  activeRun=true;checkpointClock=0;accum=0;way=null;alertEnd=0;resumePage='';spacing=0;cycleIndex=0;
  resetBridge(q.bridge);
  if(q.kind==='map'){map(current);return}
  fx.reset();fx.poseLoad(q.pose);if(q.city)fx.cityLoad(q.city);
  screen(q.kind==='refit'?'end':'battle');fx.fight(0,false,null,null);
  if(q.kind==='refit'){endDelay=0;refit();return}
  comms('Flight record restored. You have the bridge.',2.7);refresh();
}
function saveReturn(){
  if(activeRun&&s.phase===1&&['pause','battle','overview'].includes(mode))saveFlight('battle');
  if(activeRun&&page==='refit')saveFlight('refit');
  activeRun=false;resumePage='';screen('home');
}
