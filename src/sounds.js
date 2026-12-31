const sfx = (() => {
  let ctx, master, bus, bed, noise, echoes, paused = false;
  let level = .8, throttle = 0;
  const last = Object.create(null);
  const large = new Set(['cannon','rail','railHit','torpedo','boom','impact','armorHit','roar','stomp']);
  const gap = {
    hover:.05, gun:.105, rail:.47, missile:.12, enemy:.11, burst:.114, gore:.13,
    impact:.15, shield:.16, alarm:.7, radio:.17, cannon:.37, torpedo:.29,
    deploy:.4, arc:.16, laser:.11, roar:1.8, buy:.095, flak:.17,
    railCharge:.72, railHit:.56, stomp:.41, armorHit:.135, breach:.34, boom:.51
  };
  const clamp = (v, min = 0) => Math.min(1, Math.max(min, Number(v) || 0));
  const adjust = (node, v, time) => {
    if (node) node.gain.setTargetAtTime(v, ctx.currentTime, time);
  };
  const volume = v => {
    level = clamp(v);
    adjust(master, level * .85, .015);
  };
  const engine = v => {
    throttle = clamp(v);
    adjust(bed, throttle, .2);
  };

  let downpour, wetness=0;
  const weather = v => {
    wetness=clamp(v);
    adjust(downpour,wetness,wetness?.48:.14);
  };
  function storm(){
    const rate=24000,frames=rate*11,track=ctx.createBuffer(2,frames,rate);
    const hiss=noise.getChannelData(0);
    for(let ch=0;ch<2;ch++){
      const data=track.getChannelData(ch);
      let air=0,drift=0,fine=0,gust=0,sample=ch*25073;
      for(let i=0;i<frames;i++){
        if((i&63)===0){
          const t=i/frames*Math.PI*2;
          gust=.68+.25*Math.sin(t*2+ch*.33)+.14*Math.sin(t*5+.8+ch*.39);
        }
        const n=hiss[sample];
        sample=(sample+65+8*ch)%hiss.length;
        air+=.061*(n-air);drift+=.015*(air-drift);fine+=.45*(n-fine);
        data[i]=gust*(air-drift)*.25+(fine-air)*(.014+.008*gust)+(n-fine)*.004;
      }
      for(let j=0;j<3480;j++){
        const start=Math.floor(Math.random()*frames),angle=.22+Math.random()*1.4;
        const heavy=j<91;
        const amount=heavy?.029+Math.random()*.048:.006+Math.random()*.014;
        const length=heavy?850:193;
        let pressure=amount,older=0,ring=Math.sin(angle),r=2*Math.cos(angle),tap=0;
        let k=start%(hiss.length-length);
        for(let i=0;i<length;i++){
          const noise=hiss[k++];
          tap+=.62*(noise-tap);
          data[(start+i)%frames]+=pressure*(tap+(heavy?.46:.16)*ring);
          const next=r*ring-older;
          older=ring;ring=next;
          pressure*=heavy?.992:.965;
        }
      }
      for(let i=0;i<180;i++){
        data[i]*=i/180;
        data[frames-1-i]*=i/180;
      }
    }
    const rain=ctx.createBufferSource();
    rain.buffer=track;rain.loop=true;
    downpour=ctx.createGain();downpour.gain.value=wetness;
    rain.connect(downpour).connect(bus);rain.start();
  }

  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({latencyHint:'interactive'});
    master = ctx.createGain();
    master.gain.value = level * .85;
    master.connect(ctx.destination);
    bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -11;
    bus.knee.value = 7;
    bus.ratio.value = 9;
    bus.attack.value = .002;
    bus.release.value = .16;
    // A simultaneous broadside can peak before the compressor reacts.
    const limiter = ctx.createWaveShaper();
    limiter.curve = Float32Array.from({length:2049}, (_,i)=>{
      const x=i/1024-1, a=Math.abs(x);
      return a<=.68?x:Math.sign(x)*(.68+.32*Math.tanh((a-.68)/.32));
    });
    bus.connect(limiter).connect(master);
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 3.7), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // One shared stereo return gives distant, uneven reflections off the hull.
    echoes = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.36), ctx.sampleRate);
    for (let ch=0; ch<2; ch++) {
      const samples = impulse.getChannelData(ch);
      let rumble=0;
      for (let i=0; i<samples.length; i++) {
        const t=i/ctx.sampleRate;
        if (t<.038+ch*.006) continue;
        const n=Math.random()*2-1;
        rumble+=.19*(n-rumble);
        samples[i]=(rumble+.055*n)*Math.exp(-4.1*t)*Math.min((t-.038)*29,1);
      }
    }
    echoes.buffer=impulse;
    const wet=ctx.createGain();
    wet.gain.value=.19;
    echoes.connect(wet).connect(bus);

    storm();
    bed = ctx.createGain();
    bed.gain.value = throttle;
    bed.connect(bus);
    const wash = ctx.createBufferSource(), low = ctx.createBiquadFilter();
    wash.buffer = noise;
    wash.loop = true;
    low.type = 'lowpass';
    low.frequency.value = 138;
    low.Q.value = 2;
    wash.connect(low).connect(bed);
    wash.start();
    for (const [freq, gain] of [[43,.041],[44.3,.022],[87.2,.018],[174,.004]]) {
      const rotor = ctx.createOscillator(), amp = ctx.createGain();
      rotor.frequency.value = freq;
      amp.gain.value = gain;
      rotor.connect(amp).connect(bed);
      rotor.start();
    }
  }

  function wake() {
    paused = false;
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function sleep() {
    paused = true;
    if (ctx && ctx.state !== 'suspended') ctx.suspend().catch(() => {});
  }
  function unlock() {
    try {
      if (!ctx) init();
      if (!paused) wake();
    } catch {}
  }

  function play(name, pan = 0) {
    if (!ctx || !level || paused) return;
    const now = ctx.currentTime;
    if (now - last[name] < (gap[name] || .036)) return;
    last[name] = now;
    let out = bus;
    if (ctx.createStereoPanner) {
      out = ctx.createStereoPanner();
      out.pan.value = clamp(pan, -1)*(large.has(name)?.61:.84);
      out.connect(bus);
      if (large.has(name)) out.connect(echoes);
    }

    function layer(src, end, amp, dur, delay, attack) {
      const env = ctx.createGain(), t = now + delay;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(amp, t + attack);
      env.gain.exponentialRampToValueAtTime(.00005, t + dur);
      end.connect(env).connect(out);
      if (src.buffer) src.start(t, Math.random() * 1.1);
      else src.start(t);
      src.stop(t + dur);
    }
    function sweep(a, b, dur, amp, delay = 0, attack = .002, type = 'sine') {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(a, now + delay);
      osc.frequency.exponentialRampToValueAtTime(b, now + delay + dur * .63);
      layer(osc, osc, amp, dur, delay, attack);
    }
    function hiss(a, b, dur, amp, delay = 0, attack = .002, q = .7, type = 'lowpass') {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      src.buffer = noise;
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(a, now + delay);
      filter.frequency.exponentialRampToValueAtTime(b, now + delay + dur * .74);
      src.connect(filter);
      layer(src, filter, amp, dur, delay, attack);
    }

    const j = .92 + Math.random() * .16;
    function shock(power,delay=0,length=1) {
      sweep(155*j,49,.31*length,.265*power,delay,.004);
      sweep(76*j,34,1.16*length,.32*power,delay+.026,.039);
      sweep(127*j,66,.76*length,.146*power,delay+.035,.023,'triangle');
      hiss(680,84,1.55*length,1.18*power,delay+.013,.035);
    }
    function clang(power,delay=0) {
      hiss(6950,1540,.107,.356*power,delay,.001);
      for (const [f,amp,dur] of [[297,.115,.57],[521,.076,.41],[873,.048,.68],[2170,.028,.24]]) {
        sweep(f*j,f*j*.93,dur,amp*power,delay,.001);
      }
    }
    function rumble(power,delay,duration){
      const src=ctx.createBufferSource(), body=ctx.createBiquadFilter(), envelope=ctx.createGain();
      src.buffer=noise;
      body.type='lowpass';
      const t=now+delay;
      body.Q.value=2.4;
      body.frequency.setValueAtTime(365*j,t);
      body.frequency.exponentialRampToValueAtTime(87*j,t+duration);
      envelope.gain.setValueAtTime(0,t);
      envelope.gain.linearRampToValueAtTime(power,t+.064);
      envelope.gain.linearRampToValueAtTime(power*.43,t+duration*.32);
      envelope.gain.linearRampToValueAtTime(power*.54,t+duration*.44);
      envelope.gain.exponentialRampToValueAtTime(.006,t+duration);
      src.connect(body).connect(envelope).connect(out);
      src.start(t,Math.random()*.63);
      src.stop(t+duration);
    }
    switch (name) {
      case 'cannon':
        clang(.78);
        hiss(11730,2700,.105,.24,.014,.001,1.1,'bandpass');
        shock(1.13,.024,1.08);
        for(const offset of [0,.079,.165]){
          const t=.02+offset;
          hiss(8100,860,.152,.43-offset,t,.001);
          hiss(1740,140,.661,.84-offset*2,t+.01,.008);
          sweep(230*j,44,.377,.235-offset*.3,t,.002,'triangle');
        }
        hiss(650,103,1.84,.99,.21,.093);
        hiss(1570,410,.98,.236,.348,.038);
        clang(.41,.415);
        hiss(9510,3210,.143,.21,.51,.003,2.2,'bandpass');
        sweep(691*j,570,.269,.041,.511,.003,'triangle');
        sweep(186,70,.227,.132,.457,.003,'triangle');
        rumble(.85,.099,1.88);
        break;
      case 'railCharge': {
        clang(.54);
        const field=ctx.createOscillator(), amp=ctx.createGain();
        field.type='triangle';
        field.frequency.setValueAtTime(71,now);
        field.frequency.exponentialRampToValueAtTime(297,now+.44);
        field.frequency.exponentialRampToValueAtTime(1430,now+.652);
        amp.gain.setValueAtTime(0,now);
        amp.gain.linearRampToValueAtTime(.115,now+.31);
        amp.gain.linearRampToValueAtTime(.08,now+.636);
        amp.gain.exponentialRampToValueAtTime(.0001,now+.676);
        field.connect(amp).connect(out);
        field.start(now);field.stop(now+.682);
        sweep(38,92,.777,.212,0,.59);
        sweep(41,93,.773,.135,0,.58);
        hiss(450,6330,.78,.331,0,.631,1.7,'bandpass');
        for(const t of [.08,.235,.366,.469,.548,.601]){
          hiss(7350,2520,.071,.11+t*.09,t,.002,2,'bandpass');
        }
        break;
      }
      case 'railHit':
        hiss(10700,390,.247,.52,0,.001);
        hiss(3600,285,.895,.765,.017,.019);
        shock(1.16,.004,1.33);
        sweep(643,69,.481,.122,.017,.005,'sawtooth');
        hiss(935,114,1.71,1.21,.16,.088);
        for (const t of [.25,.429,.687]){
          hiss(1020,112,.947,.88-t*.43,t,.015);
          sweep(116*j,37,.66,.214-t*.14,t,.004);
        }
        hiss(472,93,1.59,1.18,.71,.097);
        rumble(1.14,.093,2.2);
        break;
      case 'stomp':
        sweep(94*j,37,.712,.24,0,.021);
        sweep(163*j,68,.53,.157,.004,.008,'triangle');
        hiss(511,92,1.28,1.34,.02,.023);
        hiss(1720,290,.47,.33,.018,.008);
        rumble(.64,.04,1.25);
        for(const t of [.09,.151,.228,.293]){
          hiss(2470*j,420,.204,.245-t*.52,t,.003,1.6,'bandpass');
        }
        break;
      case 'breach':
        clang(.74);
        sweep(158*j,39,.29,.26,0,.004);
        hiss(3380,640,.145,.41,.008,.002);
        sweep(1100*j,530*j,.19,.08,.032,.002,'triangle');
        sweep(1640*j,815*j,.16,.042,.081,.002,'triangle');
        rumble(.37,.048,1.26);
        break;
      case 'armorHit':
        clang(1);
        sweep(232*j,78,.244,.212,0,.004,'triangle');
        sweep(149*j,77,.87,.12,.03,.047);
        hiss(1850,197,.406,.71,.007,.006);
        hiss(833,149,.798,.87,.102,.031);
        sweep(1630*j,570*j,.188,.053,.069,.002);
        rumble(.57,.066,.821);
        break;
      case 'torpedo':
        hiss(470,2000,.22,.53,0,.04);
        sweep(105*j,27,1.12,.38,.045,.009);
        sweep(185*j,47,.66,.156,.046,.013,'triangle');
        hiss(700,74,1.44,1.87,.046,.022);
        hiss(375,1690,1.11,.59,.085,.197,1.6,'bandpass');
        sweep(433*j,128,1.19,.099,.063,.246);
        sweep(616*j,181,1.21,.036,.088,.271,'triangle');
        break;
      case 'deploy':
        for (const t of [0,.155]) {
          sweep(206,71,.23,.215,t,.002,'triangle');
          hiss(4000,720,.21,.325,t);
          hiss(6100,1600,.44,.36,t+.018,.072,1.2,'bandpass');
        }
        sweep(69,292,.74,.082,.08,.199,'sawtooth');
        sweep(139,38,.79,.31,.302);
        hiss(1560,186,1.2,1.07,.308,.073);
        break;
      case 'arc':
        sweep(2340*j,285,.225,.087,0,.002,'sawtooth');
        for (const t of [0,.029,.077,.134]) {
          hiss(11400,2200,.082,.33,t,.001);
          sweep((730 + 800*Math.random())*j,105,.064,.081,t,.001,'square');
        }
        hiss(1670,174,.52,.62,.058);
        sweep(230,47,.52,.079,.045,.018,'sawtooth');
        hiss(7400,1520,.58,.15,.083,.021,2,'bandpass');
        break;
      case 'laser':
        sweep(1930*j,172,.332,.149,0,.004,'triangle');
        sweep(966*j,111,.412,.103,.018,.008);
        hiss(3800,740,.318,.32,.007,.018,2.4,'bandpass');
        sweep(1290*j,114,.317,.106);
        hiss(8300,720,.168,.17,0,.005,1.6,'bandpass');
        sweep(208*j,108,.213,.112,0,.002);
        break;
      case 'roar': {
        const throat=ctx.createGain(), jaw=throat.gain;
        jaw.setValueAtTime(0,now);
        for(const [at,gain] of [[.13,.24],[.23,.13],[.32,.92],[.63,.72],[.78,.98],[1.32,.67],[1.5,.39],[1.63,.61],[2.13,.23],[2.48,0]]){
          jaw.linearRampToValueAtTime(gain,now+at);
        }
        throat.connect(out);
        for(const [base,f1,f2,q,power] of [[49,196,535,2.1,.67],[81,413,913,1.8,.39],[131,653,1750,3.3,.18]]){
          const pulse=ctx.createOscillator(),formant=ctx.createBiquadFilter(),amp=ctx.createGain();
          pulse.type='sawtooth';
          const pitch=Float32Array.from({length:500},(_,i)=>{
            const t=i*.005;
            const f=.66+.55*Math.min(1,t/.33)+.26*Math.sin(t*6)*Math.exp(-t)-Math.max(0,t-.85)*.43;
            const grit=.093*Math.sin(i*.47+base)+.061*Math.sin(i*.91+t*5)+.12*(Math.random()-.5);
            return Math.max(24,base*j*(f+grit));
          });
          pulse.frequency.setValueCurveAtTime(pitch,now,2.5);
          formant.type='bandpass';formant.Q.value=q;
          formant.frequency.setValueAtTime(f1,now);
          formant.frequency.exponentialRampToValueAtTime(f2,now+.32);
          formant.frequency.exponentialRampToValueAtTime(.78*f2,now+.72);
          formant.frequency.exponentialRampToValueAtTime(.89*f2,now+1.18);
          formant.frequency.exponentialRampToValueAtTime(.62*f1,now+2.42);
          amp.gain.value=power;
          pulse.connect(formant).connect(amp).connect(throat);
          pulse.start(now);pulse.stop(now+2.5);
        }
        const rasp=ctx.createOscillator(),fold=ctx.createOscillator(),depth=ctx.createGain();
        const bite=ctx.createGain(),resonance=ctx.createBiquadFilter();
        rasp.type='triangle';fold.type='sawtooth';
        const cry=Float32Array.from({length:192},(_,i)=>{
          const t=i/96;
          const f=145+390*Math.min(1,t/.32)*Math.exp(-Math.max(0,t-.68)*1.85);
          return j*f*(1+.060*Math.sin(52*t)+.099*Math.sin(13.6*t)+.082*(Math.random()-.5));
        });
        rasp.frequency.setValueCurveAtTime(cry,now+.18,2);
        fold.frequency.setValueAtTime(71,now+.18);
        fold.frequency.exponentialRampToValueAtTime(18,now+2.18);
        depth.gain.value=151;
        fold.connect(depth).connect(rasp.frequency);
        resonance.type='lowpass';resonance.frequency.value=1570;
        bite.gain.setValueAtTime(0,now+.18);
        bite.gain.linearRampToValueAtTime(.24,now+.51);
        bite.gain.linearRampToValueAtTime(.16,now+.93);
        bite.gain.exponentialRampToValueAtTime(.005,now+1.62);
        rasp.connect(resonance).connect(bite).connect(throat);
        for(const source of [rasp,fold]){source.start(now+.18);source.stop(now+2.18)}
        hiss(442,1030,.53,.92,.014,.112,2,'bandpass');
        hiss(2370,332,2.32,.81,.15,.318,1.9,'bandpass');
        hiss(1150,183,1.55,.72,.61,.16,2,'bandpass');
        hiss(335,147,1.5,.82,1.21,.25);
        sweep(52,91,.89,.174,0,.36,'triangle');
        sweep(96,32,2.18,.23,.36,.135,'triangle');
        rumble(.96,.24,2.31);
        break;
      }
      case 'buy':
        hiss(5500,1150,.091,.196);
        sweep(620,1450,.155,.092);
        sweep(1210,2040,.224,.069,.064,.009);
        sweep(183,69,.257,.156,.058);
        break;
      case 'flak':
        for (const t of [0,.04,.083]) {
          hiss(7700,970,.089,.299,t);
          sweep((242 + Math.random()*90)*j,88,.131,.15,t);
        }
        hiss(1710,217,.34,.47,.06);
        break;
      case 'hover':
        hiss(5700,1200,.035,.07);
        sweep(1230,1030,.048,.032);
        break;
      case 'select':
        hiss(4200,700,.09,.18);
        sweep(380,1070,.119,.09);
        sweep(137,60,.19,.105);
        break;
      case 'back':
        hiss(2700,500,.13,.14);
        sweep(860,290,.15,.075);
        break;
      case 'launch':
        hiss(185,3600,1.55,1.18,0,.23);
        sweep(32,193,1.6,.23,0,.23);
        hiss(3500,90,1.58,.91,.23);
        sweep(144,26,1.35,.35,.23);
        break;
      case 'gun':
        hiss(6500,810,.076,.29);
        sweep(1490*j,1058*j,.138,.022,.041,.001,'triangle');
        sweep(213*j,55,.175,.18);
        hiss(1450,145,.23,.39,.005);
        hiss(3800,900,.06,.1,.058);
        break;
      case 'rail':
        hiss(10600,590,.226,.534,0,.001);
        sweep(2090*j,101,.438,.157,0,.001,'triangle');
        sweep(1191,76,.498,.092,.004,.002,'sawtooth');
        hiss(5700,136,.841,.543,.012,.01);
        shock(1.26,.008,1.21);
        hiss(3660,411,.743,.39,.082,.066,2.2,'bandpass');
        sweep(197,39,.648,.18,.105,.026,'triangle');
        hiss(974,166,1.41,.863,.168,.097);
        hiss(7800,1400,.334,.162,.193,.003);
        hiss(2470,220,.65,.198,.294,.027);
        rumble(.715,.061,1.72);
        hiss(2840,390,1.46,.32,.152,.19,4.5,'bandpass');
        sweep(631*j,76,1.3,.068,.14,.123,'triangle');
        sweep(642*j,88,1.37,.062,.14,.135);
        break;
      case 'missile':
        hiss(5900,950,.165,.292);
        sweep(320*j,105,.17,.162,.012,.005,'triangle');
        hiss(630,2920,.72,.56,.022,.13,1.1,'bandpass');
        hiss(1870,340,1.05,.42,.134,.119,1.5,'bandpass');
        hiss(2350*j,180,.73,.62,.015,.09,1.3,'bandpass');
        sweep(233*j,67,.85,.097,.08,.115,'triangle');
        break;
      case 'burst':
        sweep(169*j,46,.416,.238);
        sweep(88*j,44,.791,.154,.048,.039);
        hiss(4800,165,.37,.35);
        hiss(970,119,.74,.892,.023,.016);
        hiss(1660,143,.446,.312,.124,.006);
        hiss(5980,880,.267,.21,.066,.002,1.7,'bandpass');
        break;
      case 'boom':
        shock(1.16,.012,1.37);
        sweep(174,31,1.29,.248);
        hiss(7700,120,.91,.69);
        hiss(930,64,2.5,1.73,.025,.071);
        hiss(463,85,2.31,1.13,.655,.197);
        sweep(76,37,1.51,.228,.694,.121);
        rumble(1.14,.21,2.64);
        for (let i = 0; i < 6; i++) {
          const t = .09 + i * .126 + Math.random() * .079;
          sweep(117 + 42*Math.random(),31,.62,.22,t);
          hiss(2500,140,.65,.4,t);
        }
        break;
      case 'gore':
        hiss(1950,320,.24,.47,0,.016,1.6,'bandpass');
        for (let i = 0; i < 6; i++) {
          const t = i * .028 + Math.random() * .025;
          const f = 260 + Math.random() * 650;
          sweep(f,f*.31,.064,.094,t,.004,'triangle');
          hiss(f*4,f,.085,.29,t,.002,2.4,'bandpass');
        }
        break;
      case 'alarm':
        for (const t of [0,.225]) {
          sweep(480,449,.21,.126,t,.027,'triangle');
          sweep(495,450,.21,.066,t,.025);
        }
        break;
      case 'shield':
        sweep(930*j,210,.375,.1);
        sweep(953*j,245,.405,.071);
        hiss(5450,410,.48,.4,0,.003,3,'bandpass');
        break;
      case 'impact':
        clang(.84);
        sweep(121*j,39,.513,.283);
        sweep(235*j,132,.607,.157,0,.003,'triangle');
        hiss(750,96,1.09,1.28,.011,.008);
        hiss(1784,207,.313,.268,.134,.009);
        sweep(80,45,.59,.16,.105,.034);
        break;
      case 'repair':
        hiss(710,5100,.5,.29,0,.089,2,'bandpass');
        sweep(480,1430,.394,.076,.035,.065);
        hiss(2850,400,.235,.281,.27);
        break;
      case 'pulse':
        sweep(425,29,.932,.318,0,.019);
        hiss(3200,98,1.25,.875,0,.059,1,'bandpass');
        sweep(89,38,1.15,.21,.074,.023);
        break;
      case 'overdrive':
        sweep(51,443,1.11,.177,0,.282,'triangle');
        sweep(61,447,1.14,.125,0,.26);
        hiss(250,5900,.833,.525,0,.237,2.7,'bandpass');
        sweep(194,39,.697,.29,.292);
        hiss(2980,316,.785,.39,.292);
        break;
      case 'radio':
        hiss(5400,2600,.156,.205,0,.003,1.5,'bandpass');
        sweep(1700,1150,.085,.045,.022);
        hiss(2700,2220,.22,.085,.045,.002,2,'bandpass');
        break;
      case 'enemy':
        sweep(693*j,113,.48,.131,0,.003,'triangle');
        sweep(305*j,65,.369,.14,.009,.013);
        hiss(2150,210,.512,.57,.004,.036,1.5,'bandpass');
        hiss(6900,520,.284,.172,0,.012,3.1,'bandpass');
        break;
      case 'victory':
        hiss(290,6500,1.38,.52,0,.256,2,'bandpass');
        sweep(60,344,1.21,.175,0,.195);
        sweep(320,1640,.71,.114,.2,.09);
        hiss(5400,210,1.56,.345,.38);
        sweep(189,32,1.43,.26,.38);
        break;
      case 'defeat':
        hiss(3900,85,1.95,.421,0,.016,1.8,'bandpass');
        sweep(235,28,2.1,.244,0,.046,'triangle');
        sweep(248,26,1.92,.131,0,.049);
        hiss(530,98,2.1,1,.054,.166);
        break;
    }
  }
  return {context:()=>ctx, unlock, volume, play, engine, weather, sleep, wake};
})();
