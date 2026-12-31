function archive(index=0){
  const hull=ships[p.selected][1],mech=['Raptor','Bastion','Kestrel'][prefs.frame]||'Raptor';
  const routeChart=[{zone:'Tokyo Bay',lon:139.76,lat:35.69},...missions.slice(1)];
  const chapter=[
    ['Situation','The red tide','03 NOV 2186',[
      ['Last transmission','“Captain, this is Mina. Lantern Six has the last kids from the quay. If you hear me twice, only answer the second call.”  —  Rescue channel, 04:12'],
      ['Earthside','A red wake cuts across the Pacific. Wherever it touches a relay, aircraft lose navigation and something enormous stirs beneath the city.'],
      ['Standing orders','Keep your port open. Escort the last orbital ferries through the Pacific Arc. Trace the signal to the Sunda Rift and silence it.']]],
    ['Your command','Captain of the '+hull,'PACIFIC GUARD',[
      ['Call sign  /  '+playerName,'In 2168 your rescue tug heard its own voice six seconds early. Mina was your deckhand. You taught her to steer by the ferry lights when the instruments went dark.'],
      ['Flight deck','Your crew has armed the '+hull+' and cleared the '+mech+' for launch. Ground crews and fighter pilots answer to the bridge.'],
      ['Service record',p.victories?'The fleet has recorded '+p.victories+' successful campaign'+(p.victories===1?'':'s')+'. High score '+cash(p.best)+'. Review captain skills in the shipyard before launch.':'Spend skill points in the shipyard. Your crew keeps its training and purchased equipment when you change ships.']]],
    ['Timeline','Before the blackout','2168 – 2186',[
      ['2168  /  First crossing','Helix engineers fold a radio signal through a Pacific trench. A tug in low orbit hears its pilot call for docking clearance six seconds before she speaks.'],
      ['2181  /  Last ordinary day','The first passenger relay opens in Tokyo Bay. Seven sister ports follow. Ferries cross an ocean in two minutes. The return signal grows louder with every trip.'],
      ['2186  /  The answer','At 04:06 every gate opens at once. Tide gauges register a moving shoreline. Helix dispatches Red Crown to recover its flight records.']]],
    ['Factions','Three claims on the bay','FIELD INTELLIGENCE',[
      ['Pacific Guard  /  Allied','Eight port cities put you in command of the flying defense fleet. Its charter gives civilian ferries right of way, even under fire.'],
      ['Helix Combine  /  Hostile','The gate monopoly has ordered its private navy to seize the relay cores. Red Crown carries the recovery teams and enough guns to break the blockade.'],
      ['The Sounders  /  Unknown','Deep-sea survey crews call the creatures Sounders. They follow the relay pulse, even when it leads them through Helix lines.']]],
    ['Threats','Recognition guide','WATCH OFFICER',[
      ['Sounders','Ash Titan crushes blocks underfoot. Rimeback slams both fists into the street. Sickle Maw hunts relay towers. Hit a charging beast with the railgun to save a district.'],
      ['Helix warships','Shoot the diamond over a gunship with a laser. A rail hit there can split a cruiser. Stop raiders before they jam the relay and silence your fighters.'],
      ['Devourer','Its core pulses faster as the shell fractures. Aim through the core with the railgun and save a shield pulse for its beam.']]],
    ['Tokyo Bay','The ferry lights','01  /  EARTHSIDE',[
      ['Harbor log','Mina’s ferry is last in line. Break a Sounder’s head or a warship’s gun array so she can get the children through the loading gate. She’ll send a repair kit to orbit.'],
      ['Three contracts','Choose a Sounder in your briefing, intercept the Helix flagship or take Crossfire to face a Sounder and an incoming cruiser together.'],
      ['City defense','A district can fall while your hull is intact. Keep losses below 220 buildings to earn the city bonus. Watch where your bombs will land.']]],
    ['Pacific Arc','Forty seconds of daylight','02  /  LOW ORBIT',[
      ['Convoy log','Helix copied the voiceprint of your old tug. Intercept the marked raider before it jams the relay. Mina can send you a spare kit and the true source of the call.'],
      ['Route choice','Convoy brings a repair tender for the last fight. Siege draws extra attackers and supplies armor-piercing rounds for the Rift.'],
      ['Intercept','Hold the corridor for forty seconds, then clear the remaining contacts before the transit window closes. Use flak against tight formations.']]],
    ['Sunda Rift','The first voice','03  /  BREACH',[
      ['Relay log','The carrier wave is still playing the pilot’s docking request from 2168. Underneath it, something is counting the intervals between words.'],
      ['Final approach','A precise rail or laser hit on the Devourer’s core can cut the echo. Recover all three transmissions in one run to hear what Mina says when the channel clears.'],
      ['Return channel',p.victories?'“Bay control to Bloodwake. We can hear the ferry bells again.”  —  Last recording from your successful run.':'The channel is open. Bay control is waiting for your signal.']]]
  ];
  const k=Number.isInteger(index)&&chapter[index]?index:0;
  const num=n=>String(n).padStart(2,'0');
  const [,title,source,entries]=chapter[k];
  const nav=chapter.map(([label],i)=>`<button data-action="archive" data-value="${i}" aria-current="${k===i}"><b>${num(i+1)}</b>${label}</button>`).join('');
  dialog('archive','Pacific Guard &nbsp; / &nbsp; 2186','Fleet archive',`
    <div class="arBoard">
      <nav aria-label="Archive files">${nav}</nav>
      <article>
        <div class="arChart">
          <canvas width="1152" height="278" id="arMap" aria-label="Relay routes across the Pacific"></canvas>
          ${routeChart.map((m,i)=>`<button style="left:${(m.lon-87)/1.26}%;top:${(54-m.lat)/.86}%" data-action="archive" data-value="${i+5}" aria-pressed="${k===i+5}"><i></i>${m.zone}</button>`).join('')}
        </div>
        <div class="arHeading"><h3>${title}</h3><small>${source}</small></div>
        ${entries.map(([a,b])=>`<section><strong>${a}</strong><p>${b}</p></section>`).join('')}
      </article>
    </div>
    <div class="arFoot"><span>${hull} &nbsp; / &nbsp; LV. ${num(p.level)} &nbsp; / &nbsp; ${p.victories} WINS</span>
    <button data-action="archive" data-value="${(k+1)%chapter.length}">${k===7?'First file':'Next file'} ${badge('go')}</button></div>`,'archive');
  const map=$('arMap'),c=map.getContext('2d'),w=map.width,h=map.height;
  const xy=m=>[(m.lon-87)*w/126,(54-m.lat)*h/86];
  c.fillStyle='#0b263c';c.fillRect(0,0,w,h);
  for(const [img,alpha] of [[images.earth,.52],[images.night,.53]]){
    c.globalAlpha=alpha;c.globalCompositeOperation=img===images.night?'screen':'luminosity';
    for(const d of [0,1])c.drawImage(img,w*(360*d-267)/126,-h*36/86,w*360/126,h*180/86);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.fillStyle='#a5e4ff25';
  for(let x=0;x<w;x+=62)c.fillRect(x,0,1,h);
  for(let y=16;y<h;y+=47)c.fillRect(0,y,w,1);
  for(const i of [1,2]){
    const [x,y]=xy(routeChart[i-1]),[u,v]=xy(routeChart[i]);
    c.strokeStyle=k<5||k===i+5?'#f99358':'#b6d9e48c';
    c.setLineDash([11,6]);c.lineWidth=2.4;c.beginPath();
    c.moveTo(x,y);c.quadraticCurveTo((x+u)/2,(y+v)/2+(i===1?-104:103),u,v);c.stroke();
  }
}
