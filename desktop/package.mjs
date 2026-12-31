import {packager} from '@electron/packager';
import {readFile,writeFile,mkdtemp,rm,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
const dir=fileURLToPath(new URL('.',import.meta.url));
const pkg=JSON.parse(await readFile(join(dir,'package.json'),'utf8'));
const platform=process.argv[2]||process.platform,arch=process.argv[3]||process.arch;
const temp=await mkdtemp(join(tmpdir(),'bloodwake-'));
try{
  const {name,productName,version,main,description}=pkg;
  await writeFile(join(temp,'package.json'),JSON.stringify({name,productName,version,main,description}));
  await copyFile(join(dir,main),join(temp,main));
  await copyFile(join(dir,'../Bloodwake.html'),join(temp,'Bloodwake.html'));
  const result=await packager({
    name:productName,dir:temp,platform,arch,out:join(dir,'dist'),
    extendInfo:{CFBundleGetInfoString:description},
    appBundleId:'io.github.time7676.bloodwake',appCategoryType:'public.app-category.action-games',
    icon:join(dir,platform==='darwin'?'icon.icns':'icon.ico'),executableName:'Bloodwake',asar:true,prune:false,overwrite:true,
    electronVersion:pkg.devDependencies.electron,
    win32metadata:{ProductName:productName,FileDescription:description,OriginalFilename:'Bloodwake.exe'}
  });
  console.log(result);
}finally{await rm(temp,{recursive:true,force:true})}
