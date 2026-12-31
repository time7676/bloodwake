function bridge(wasm,layout) {
  const binary=new WebAssembly.Module(wasm);
  const api=new WebAssembly.Instance(binary).exports;
  api.__wasm_call_ctors?.();
  function group(type,n) {
    const fields=layout[type], width=fields.length, bytes=width*4*n;
    const ptr=api.blood_alloc(bytes,16);
    if (!ptr) throw Error("Allocation failed for "+type);
    return {ptr,n,fields,width};
  }
  const profile=group('Profile',1),ship=group('Flagship',1), aliens=group('Alien',48), shells=group('Shell',240), signals=group('Signal',96);
  function view(g){
    const u=new Uint32Array(api.memory.buffer,g.ptr,g.n*g.width);
    const f=new Float32Array(api.memory.buffer,g.ptr,g.n*g.width);
    return Array.from({length:g.n},(_,i)=>{
      const obj={};
      g.fields.forEach(([k,t],j)=>{
        const pos=g.width*i+j, mem=t==='u32'?u:f;
        Object.defineProperty(obj,k,{enumerable:true,get:()=>mem[pos]});
      });
      if(g===aliens)Object.defineProperty(obj,'phase',{get:()=>obj.id*1.73+obj.age*.57});
      return obj;
    });
  }
  const loc=[ship.ptr,aliens.ptr,aliens.n,shells.ptr,shells.n];
  api.bw_open(profile.ptr);
  const p=view(profile)[0];
  return {
    newPlayer:()=>api.bw_open(profile.ptr),
    snapshot:()=>[ship,aliens,shells].map(g=>Array.from(new Uint32Array(api.memory.buffer,g.ptr,g.n*g.width))),
    loadFlight(record,kind){
      const groups=[ship,aliens,shells];
      if(!Array.isArray(record)||record.length!==3)return false;
      // Older saves have shorter records. Extend each actor separately to preserve slot boundaries.
      const extra=[6,5,1];
      if(Array.isArray(record[0])&&record[0].length===ship.width-1)record=[record[0].concat(0),record[1],record[2]];
      if(groups.every((g,i)=>Array.isArray(record[i])&&record[i].length===g.n*(g.width-extra[i]))){
        record=groups.map((g,i)=>{
          const width=g.width-extra[i],row=record[i];
          return Array.from({length:g.n},(_,j)=>row.slice(j*width,(j+1)*width).concat(Array(extra[i]).fill(0))).flat();
        });
        const keys=ship.fields.map(([k])=>k);
        record[0][keys.indexOf('railContact')]=record[0][keys.indexOf('railMark')];
      }
      const buffers=groups.map((g,i)=>{
        const row=record[i];
        if(!Array.isArray(row)||row.length!==g.n*g.width||row.some(x=>!Number.isInteger(x)||x<0||x>4294967295))return null;
        const u=Uint32Array.from(row),f=new Float32Array(u.buffer);
        for(let n=0;n<row.length;n++)if(g.fields[n%g.width][1]==='f32'&&(!Number.isFinite(f[n])||Math.abs(f[n])>1e8))return null;
        return u;
      });
      if(buffers.some(v=>!v))return false;
      const get=name=>buffers[0][ship.fields.findIndex(([k])=>k===name)];
      const modules=get('modules');
      if(modules>31||((modules&16)&&(kind!=='battle'||get('sector')!==3||get('lantern')!==7)))return false;
      if(get('lantern')>7||get('phase')!==(kind==='refit'?2:1)||![1,2,3].includes(get('sector'))||get('frame')>4||get('ship')>5||get('difficulty')>2||get('strain')>2||get('districtID')>7)return false;
      groups.forEach((g,i)=>new Uint32Array(api.memory.buffer,g.ptr,g.n*g.width).set(buffers[i]));
      return true;
    },
    p, restore(data) {
      if (!data || typeof data!=='object')return;
      const mem=new Uint32Array(api.memory.buffer,profile.ptr,profile.width);
      profile.fields.forEach(([k],i)=>{
        const limit={division:7,clearances:3,gunnery:3,fortify:3,flux:3,helm:3,credits:1e7,xp:1e7,level:30,fleet:63,selected:5,best:1e8,victories:1e7,fit:4095,parts:524287}[k]??(/^hp[1-7]$/.test(k)?100:5);
        if(Number.isInteger(data[k])&&data[k]>=0&&data[k]<=limit)mem[i]=data[k];
      });
      if(data.clearances==null&&p.victories)mem[profile.fields.findIndex(([k])=>k==='clearances')]=1;
      if(p.gunnery+p.fortify+p.flux+p.helm>p.level)api.bw_train(profile.ptr,4);
    },
    support:id=>api.bw_support(ship.ptr,id),
    exposed:i=>api.bw_exposed(aliens.ptr+i*aliens.width*4),
    points:()=>api.bw_points(profile.ptr),
    train:i=>api.bw_train(profile.ptr,i),
    armor:i=>api.bw_armor(profile.ptr,i),
    capacity:i=>api.bw_shield(profile.ptr,i),
    power:(i,fit)=>api.bw_power(profile.ptr,i,fit),
    thrust:i=>api.bw_thrust(i,p.helm),
    approach:id=>api.bw_approach(ship.ptr,aliens.ptr,aliens.n,id),
    grade:()=>api.bw_grade(ship.ptr),
    camera:(...args)=>api.bw_camera(ship.ptr,...args),
    heading:(x,y)=>api.bw_heading(ship.ptr,x,y),
    ruins:n=>api.bw_ruins(ship.ptr,n),
    install:(slot,model)=>api.bw_parts(profile.ptr,slot,model),
    service:slot=>api.bw_service(profile.ptr,slot),
    repair:slot=>api.bw_repair(ship.ptr,slot),
    supplies:(id,bus=0)=>{api.bw_bus(ship.ptr,bus);api.bw_cargo(ship.ptr,id)},
    interlock:(...args)=>api.bw_align(ship.ptr,...args),
    contract:id=>api.bw_contract(ship.ptr,id),
    escortSight:id=>api.bw_escort_sight(ship.ptr,id),
    tier:k=>api.bw_tier(profile.ptr,k),
    orders:(k,region)=>api.bw_orders(ship.ptr,profile.ptr,k,region),
    commission:i=>api.bw_commission(profile.ptr,i),
    strain:k=>api.bw_strain(ship.ptr,k),
    raidSite:(id,x,y)=>api.bw_site(ship.ptr,id,x,y),
    sight:(id,weak,zone=0)=>{api.bw_sight(ship.ptr,id,weak);api.bw_aim_zone(ship.ptr,zone)},
    objective:(x,y)=>api.bw_objective(ship.ptr,x,y),
    design:fit=>api.bw_design(profile.ptr,fit),
    loss:i=>api.bw_loss(ship.ptr,i),
    price:i=>api.bw_price(profile.ptr,i),
    buy:i=>api.bw_buy(profile.ptr,i),
    claim:()=>api.bw_settle(profile.ptr,ship.ptr),
    s:view(ship)[0], enemies:view(aliens), shots:view(shells), events:view(signals),
    start:(d,frame=0)=>api.bw_launch(...loc,d,profile.ptr,frame),
    stage:i=>api.bw_stage(...loc,i),
    next:(refit,route)=>api.bw_refit(...loc,refit,route),
    tick:(x,y,px,py,bits)=>api.bw_tick(...loc,signals.ptr,signals.n,x,y,px,py,bits)
  };
}
