import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {execFileSync} from 'node:child_process';
const raw=p=>read(p,'utf8');
const layout=Object.fromEntries(Array.from(raw('bloodwake/main.blood').matchAll(/pub struct (\w+) \{([^}]+)\}/g),([_,name,body])=>[name,Array.from(body.matchAll(/(\w+): (f32|u32)/g),([,field,type])=>[field,type])]));
if(process.argv.includes('--probe')) {write('layout.json',JSON.stringify(layout));process.exit(0)}
const blood=process.env.BLOOD || 'blood';
for(const args of [['check'],['lint'],['test'],['build','bloodwake','--target','wasm32-unknown-unknown','--emit','cdylib','-o','../core.wasm']]) execFileSync(blood,args,{cwd:'bloodwake',stdio:'inherit'});
const data=path=>read(path).toString('base64');
const credits=['CREDITS','noto-serif-jp-LICENSE','Blood-LICENSE','Three-LICENSE','barlow-LICENSE','barlow-condensed-LICENSE','ibm-plex-mono-LICENSE'].map(n=>raw('assets/'+n+'.txt')).join('\n\n');
const file=raw('src/shell.html').replace('</body>',()=>'<script type="text/plain" id="credits-and-licenses">'+credits+'</script>\n</body>').replace('/*style*/',()=>['style','engineering','brief','cockpit','archive','console','hangar','profiles','academy','refit','command','battle','sortie'].map(n=>raw('src/'+n+'.css')).join('\n')).replace('/*scripts*/',()=>['three.min','sounds','interface','icons','bombing','impact','ink','tracers','globe','vessels','kaiju','terrain','metro','forces','parallax','weather','schematics','wreck','hangar','relay','crown','support','optics','parts','theater','atlas','brief','engineering','archive','profiles','academy','refit','command','instruments','sortie','game'].map(x=>raw('src/'+x+'.js')).join('\n')).replace('LAYOUT_JSON',JSON.stringify(layout)).replace('WASM_BYTES',data('core.wasm')).replaceAll(/INLINE\(([\w.-]+)\)/g,(_,name)=>data('assets/'+name));
write(process.argv[2]||'Bloodwake.html',file);
