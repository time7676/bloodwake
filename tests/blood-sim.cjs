'use strict';
// Exercise the shipped Blood simulation and save bridge without loading a browser.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {runInNewContext}=require('node:vm');

const html=readFileSync(resolve(process.env.GAME_FILE||__dirname+'/../Bloodwake.html'),'utf8');
const bridgeSource=html.match(/function bridge\(wasm,layout\) \{[\s\S]*?\n\}/);
const args=html.match(/const core=bridge\(Uint8Array.from\(atob\('([^']+)'\),ch=>ch.charCodeAt\(0\)\),(\{[^\n]+\})\);/);
assert(bridgeSource&&args,'Cannot find the bundled Blood bridge and module');
const bridge=runInNewContext('('+bridgeSource[0]+')');
const binary=Buffer.from(args[1],'base64'),layout=JSON.parse(args[2]);
const fresh=()=>bridge(binary,layout);

console.log('Blood WASM',createHash('sha256').update(binary).digest('hex').slice(0,12));
module.exports=fresh;
