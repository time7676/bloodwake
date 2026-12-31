const {app,BrowserWindow,Menu}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const testing=process.argv.includes('--test-flight');
if(testing){
  const temp=fs.mkdtempSync(path.join(app.getPath('temp'),'bloodwake-smoke-'));
  app.setPath('userData',temp);
  app.setPath('sessionData',temp);
  if(process.platform==='darwin')app.dock.hide();
  app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
  app.commandLine.appendSwitch('mute-audio');
  if(process.env.CI==='true'){
    app.commandLine.appendSwitch('use-angle','swiftshader');
    app.commandLine.appendSwitch('enable-unsafe-swiftshader');
  }
}
const html=path.join(__dirname,app.isPackaged?'': '..','Bloodwake.html');
async function openGame(){
  const win=new BrowserWindow({
    title:'Bloodwake',width:testing?1120:1536,height:testing?630:864,useContentSize:true,
    minWidth:960,minHeight:540,backgroundColor:'#060912',show:false,autoHideMenuBar:true,
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,devTools:!app.isPackaged,
      ...(testing?{partition:'test-flight',backgroundThrottling:false,disableHtmlFullscreenWindowResize:true}:{})}
  });
  const view=win.webContents;
  const permit=(wc,permission)=>wc===view&&permission==='fullscreen';
  view.session.setPermissionCheckHandler(permit);
  view.session.setPermissionRequestHandler((wc,permission,allow)=>allow(permit(wc,permission)));
  view.setWindowOpenHandler(()=>({action:'deny'}));
  view.on('will-navigate',e=>e.preventDefault());
  view.on('before-input-event',(event,key)=>{
    if(key.type==='keyDown'&&key.key==='F11'){event.preventDefault();win.setFullScreen(!win.isFullScreen())}
  });
  const issues=[];
  if(testing){
    view.on('console-message',details=>{if(details.level==='error'){console.error(details.message.slice(0,210));issues.push(details.message.slice(0,210))}else if(details.message.startsWith('Flight: '))console.log(details.message)});
    view.on('render-process-gone',()=>app.exit(1));
    setTimeout(()=>{console.error('Desktop flight time limit exceeded');app.exit(1)},360000).unref();
  }
  if(!testing)win.once('ready-to-show',()=>win.show());
  await win.loadFile(html);
  if(!testing)return;
  if(view.session.isPersistent())throw Error('Flight test session must be isolated');
  const waitFor=`async fn=>{for(let i=0;i<1100;i++){if(fn())return;await new Promise(r=>setTimeout(r,100))}throw Error('Flight check timed out waiting for '+String(fn))}`;
  await view.executeJavaScript(`(${waitFor})(()=>typeof ready!=='undefined'&&ready)`);
  console.log('Flight: bridge ready');
  // Loading on software graphics can outlast transient user activation. Grant it at the actual keypress.
  const ok=await view.executeJavaScript(`(async()=>{
    const wait=${waitFor};
    if(!fx || !document.createElement('canvas').getContext('webgl2'))return false;
    const pressF=()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true}));
    pressF();
    await wait(()=>document.fullscreenElement);
    pressF();
    await wait(()=>!document.fullscreenElement);
    const menu=Array.from(document.querySelectorAll('#menu button'),b=>b.dataset.action);
    if(menu.join(',')!=='start,profiles'||prefs.difficulty!==0)throw Error('Unexpected start menu or Cadet preset');
    act('start');
    await wait(()=>mode==='map');
    if(!auto)throw Error('Cadet cannon is not enabled');
    act('plan');act('deploy');
    await wait(()=>page==='brief');
    console.log('Flight: deploying from orbit');
    const enter=()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));
    enter();
    await wait(()=>mode==='dive'||mode==='battle');
    if(mode==='dive')enter();
    await wait(()=>mode==='battle');
    console.log('Flight: battle active');
    await wait(()=>{
      if(intro){enter();return false}
      if(s.quiet){if(!(fire&8192))enter();return false}
      return mode==='battle'&&s.elapsed>.24;
    });
    return !!s.hull&&!!document.getElementById('field').width;
  })()`,true);
  if(issues.length)console.error(issues);
  const passed=ok&&!issues.length;
  console.log(passed?'Bloodwake desktop flight test passed':'Flight test failed');
  app.exit(passed?0:1);
}
if(!testing&&!app.requestSingleInstanceLock()){
  app.quit();
}else{
  app.on('second-instance',()=>{
    const win=BrowserWindow.getAllWindows()[0];
    if(!win)return;
    if(win.isMinimized())win.restore();
    win.show();win.focus();
  });
  app.whenReady().then(async()=>{
    if(process.platform==='darwin')Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'windowMenu'},{label:'View',submenu:[{role:'togglefullscreen'}]}]));
    else Menu.setApplicationMenu(null);
    app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)openGame().catch(fail)});
    await openGame();
  }).catch(fail);
}
function fail(error){console.error(error);app.exit(1)}
app.on('window-all-closed',()=>app.quit());
