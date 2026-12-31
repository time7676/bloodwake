import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {extractFile} from '@electron/asar';

const contents=join(process.argv[2],'Contents');
const executable=join(contents,'MacOS/Bloodwake');
const archive=join(contents,'Resources/app.asar');
const game=extractFile(archive,'Bloodwake.html');
assert(game.equals(readFileSync('../Bloodwake.html')),'Embedded game mismatch');
assert(extractFile(archive,'main.cjs').equals(readFileSync('main.cjs')),'Launcher mismatch');
const bridgeSource=readFileSync('../src/interface.js','utf8');
assert(game.includes(bridgeSource),'Simulation interface missing');

function simulate(){
  const assert=require('node:assert/strict');
  const html=require('node:fs').readFileSync(0,'utf8');
  const match=html.match(/const core=bridge\(Uint8Array\.from\(atob\('([^']+)'\),ch=>ch\.charCodeAt\(0\)\),(\{[^\n]+\})\);/);
  assert(match,'Blood module missing');
  const sim=bridge(Buffer.from(match[1],'base64'),JSON.parse(match[2]));
  sim.start(1);
  assert.equal(sim.s.sector,1);
  let contacts=0,shots=0;
  for(let i=0;i<720;i++){
    const aim=sim.enemies.find(e=>e.kind&&!e.incoming);
    if(aim)contacts++;
    sim.tick(0,0,aim?.x??450,aim?.y??sim.s.y,aim?2429:8192);
    if(sim.shots.some(p=>p.kind))shots++;
  }
  assert(contacts>0&&shots>0&&sim.s.elapsed>10&&sim.s.hull>0,'Battle did not advance');
  const checkpoint=sim.snapshot();
  sim.start(1);
  assert(sim.loadFlight(checkpoint,'battle'));
  assert.deepEqual(sim.snapshot(),checkpoint);
  console.log('Packaged Blood simulation passed on',process.arch,contacts,'contact frames,',shots,'projectile frames');
}

// Hosted Intel VMs have no Metal device. Run the packaged executable against its own embedded WASM.
const code=bridgeSource+'\n('+simulate.toString()+')()';
process.stdout.write(execFileSync(executable,['-e',code],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},input:game}));
