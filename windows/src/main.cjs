'use strict';
const {app,BrowserWindow,ipcMain,safeStorage,shell,Notification,screen,Tray,Menu}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const {day,pages}=require('./core.cjs');
const {defaultConfig,migrateConfig,dashboard,zoom}=require('./preferences.cjs');
const {OfflineStore}=require('./offline.cjs');
const {Notes,writeJson}=require('./local.cjs');
const {desktopSession,windowSurface,roundedRegion,initialWindow,toggleNiriFloating}=require('./desktop.cjs');
const exec=promisify(execFile);
app.setName('Clearly');
if(process.platform==='linux')app.setDesktopName('clearly.desktop');
if(process.platform==='win32')app.setAppUserModelId('io.github.ducktheburner.clearly');
const {secureStorageAvailable}=require('./storage.cjs');
const desktop=desktopSession(process.env,app.commandLine.getSwitchValue('ozone-platform'),process.platform);
const surface=windowSurface();
let nativeShapeKey=null,shapeUnavailable=false,transitioning=false;
let win,tray,sessionToken='',config=defaultConfig(),offline,notes,offlineError,notesError,quitting=false,focusMode=false,serial=Promise.resolve();
const file=()=>path.join(app.getPath('userData'),'settings.json');
function save(){writeJson(file(),config)}
function secure(){return secureStorageAvailable(safeStorage)}
function token(){if(sessionToken)return sessionToken;if(config.token&&secure()){try{return safeStorage.decryptString(Buffer.from(config.token,'base64'))}catch{}}return ''}
function prefs(){const {token:_,...rest}=config;return {...rest,connected:!!token(),cached:!!offline?.hasAccount(),pending:offline?.count()||0,trayAvailable:!!tray,desktop}}
function register(name,fn){ipcMain.handle(name,async(e,...args)=>{if(e.sender!==win?.webContents||e.senderFrame!==e.sender.mainFrame)throw Error('Invalid sender');return fn(...args)})}
function exclusive(fn){const result=serial.then(fn);serial=result.catch(()=>{});return result}
function store(){if(!offline)throw Error(offlineError||'Offline data unavailable');return offline}
function noteStore(){if(!notes)throw Error(notesError||'Notes unavailable');return notes}
function showWindow(){if(!win||win.isDestroyed())return;if(win.isMinimized())win.restore();win.show();win.focus()}
function send(name,value){if(win&&!win.isDestroyed())win.webContents.send(name,value)}
function windowState(){return {fullscreen:win.isFullScreen(),maximized:win.isMaximized(),focusMode,zoom:config.zoom,squareCorners:surface.squareCorners||shapeUnavailable}}
function applyNativeCorners(forceSquare=false){
  if(!surface.nativeShape||shapeUnavailable||!win||win.isDestroyed())return;
  const expanded=forceSquare||transitioning||win.isMaximized()||win.isFullScreen();
  const [width,height]=win.getSize(),radius=Math.round(16*config.zoom/100);
  const key=expanded?'square':width+':'+height+':'+radius;
  if(nativeShapeKey===key)return;
  // Cache the key before setShape in case Windows sends redundant resize events.
  nativeShapeKey=key;
  try{win.setShape(expanded?[]:roundedRegion(width,height,radius))}
  catch{shapeUnavailable=true;try{win.setShape([])}catch{}}
}
function sendWindowState(){applyNativeCorners();send('window-state',windowState())}
function windowTransition(fn){
  transitioning=true;applyNativeCorners(true);
  try{fn()}finally{transitioning=false;sendWindowState()}
}
function setZoom(value){config.zoom=zoom(value);win.webContents.setZoomFactor(config.zoom/100);save();sendWindowState()}
function exitFullscreen(){focusMode=false;if(win.isFullScreen())windowTransition(()=>win.setFullScreen(false));else sendWindowState()}
function toggleFullscreen(){if(win.isFullScreen()||focusMode)exitFullscreen();else windowTransition(()=>win.setFullScreen(true))}
function enterFocus(){showWindow();focusMode=true;windowTransition(()=>win.setFullScreen(true))}
function refreshTray(){
  if(!config.trayEnabled){if(tray){tray.destroy();tray=null}return}
  if(tray)return;
  try{
    tray=new Tray(path.join(__dirname,'clearly.png'));tray.setToolTip('Clearly');
    tray.setContextMenu(Menu.buildFromTemplate([
      {label:'Open Clearly',click:showWindow},
      {label:'Start / pause timer',click:()=>send('tray-command','timer')},
      {label:'Full-screen focus',click:enterFocus},
      {type:'separator'},{label:'Quit Clearly',click:()=>{quitting=true;app.quit()}}
    ]));tray.on('click',showWindow);
  }catch{try{tray?.destroy()}catch{}tray=null}
}
function confirmed(q){
  if(q.type==='item_close'||q.type==='item_uncomplete'){
    const today=day(),old=config.dailyDone[today]||[];
    config.dailyDone[today]=q.type==='item_close'?[...new Set([...old,q.args.id])]:old.filter(id=>id!==q.args.id);save();
  }
}
if(!app.requestSingleInstanceLock()){app.quit()}
else{
app.on('second-instance',showWindow);app.on('before-quit',()=>{quitting=true});app.on('window-all-closed',()=>app.quit());
app.whenReady().then(()=>{
  try{const old=JSON.parse(fs.readFileSync(file(),'utf8'));config=migrateConfig(old);if(JSON.stringify(config)!==JSON.stringify(old))save()}catch{}
  try{offline=new OfflineStore(path.join(app.getPath('userData'),'offline.json'));if(token())offline.bind(token())}catch(e){offline=undefined;offlineError=e.message}
  try{notes=new Notes(path.join(app.getPath('userData'),'notes.json'))}catch(e){notesError=e.message}
  const size=desktop.niri?initialWindow(screen.getPrimaryDisplay().workAreaSize):{...initialWindow(screen.getPrimaryDisplay().workAreaSize),minWidth:360,minHeight:400};
  win=new BrowserWindow({...size,frame:false,...(process.platform==='win32'?{roundedCorners:false}:{}),transparent:surface.transparent,backgroundColor:surface.backgroundColor,fullscreenable:true,resizable:true,title:'Clearly',icon:path.join(__dirname,'clearly.png'),alwaysOnTop:!desktop.niri&&!!config.top,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('did-finish-load',()=>{win.webContents.setZoomFactor(config.zoom/100);sendWindowState()});
  if(surface.nativeShape){applyNativeCorners();win.on('resize',applyNativeCorners.bind(null,false));win.on('restore',sendWindowState);}
  refreshTray();
  win.on('close',event=>{if(!quitting&&config.closeToTray&&tray){event.preventDefault();exitFullscreen();win.hide()}});
  register('prefs',()=>prefs());
  register('settings',v=>{
    if(typeof v.name==='string')config.name=v.name.trim().slice(0,50)||'USER';
    if(typeof v.project==='string'&&v.project.length<=128)config.project=v.project;
    if(typeof v.top==='boolean'&&!desktop.niri){config.top=v.top;win.setAlwaysOnTop(v.top)}
    if(v.dashboard)config.dashboard=dashboard(v.dashboard);
    if(Object.hasOwn(v,'zoom'))setZoom(v.zoom);
    if(typeof v.trayEnabled==='boolean')config.trayEnabled=v.trayEnabled;
    if(typeof v.closeToTray==='boolean')config.closeToTray=v.closeToTray;
    if(!config.trayEnabled)config.closeToTray=false;
    refreshTray();save();return prefs();
  });
  register('connect',raw=>exclusive(async()=>{
    const t=String(raw).trim();if(!t||t.length>512)throw Error('Enter a valid token.');
    const projects=await pages(t,'projects');store().bind(t);sessionToken=t;
    delete config.token;let encrypted=secure();if(encrypted){try{config.token=safeStorage.encryptString(t).toString('base64')}catch{encrypted=false}}
    if(config.project&&!projects.some(p=>String(p.id)===config.project))config.project='';
    save();return {projects,prefs:prefs(),secure:encrypted};
  }));
  register('disconnect',discard=>exclusive(()=>{
    if(store().count()&&!discard)throw Error('Review or explicitly discard pending changes before disconnecting.');
    store().clear();sessionToken='';delete config.token;config.project='';config.dailyDone={};save();return prefs();
  }));
  const view=r=>({...r,localDone:config.dailyDone[day()]||[]});
  register('cached',()=>exclusive(()=>view(store().view('cached'))));
  register('sync',()=>exclusive(async()=>view(await store().sync(token(),confirmed))));
  register('task',payload=>exclusive(()=>store().task(payload)));
  register('reschedule',({ids,date})=>exclusive(()=>store().reschedule(ids,date)));
  register('dismiss-change',uuid=>exclusive(()=>{store().dismiss(uuid);return view(store().view('cached'))}));
  register('notes-list',()=>noteStore().list());
  register('note-save',value=>noteStore().save(value));
  register('note-delete',id=>noteStore().remove(String(id)));
  register('log-focus',seconds=>{const n=Math.min(14400,Math.max(0,Math.round(Number(seconds)||0)));config.focusSeconds[day()]=(config.focusSeconds[day()]||0)+n;save();return config.focusSeconds[day()]});
  register('notify',message=>{if(Notification.isSupported())new Notification({title:'Clearly',body:String(message).slice(0,120)}).show()});
  register('timer-status',value=>{if(tray&&value&&typeof value.label==='string')tray.setToolTip('Clearly · '+value.label.slice(0,40))});
  register('open',key=>{const urls={todoist:'https://app.todoist.com/app',token:'https://app.todoist.com/app/settings/integrations'};if(Object.hasOwn(urls,key))return shell.openExternal(urls[key])});
  for(const event of ['maximize','unmaximize','enter-full-screen','leave-full-screen'])win.on(event,()=>{if(event==='leave-full-screen')focusMode=false;sendWindowState()});
  win.webContents.on('before-input-event',(event,input)=>{
    if(input.type!=='keyDown'||input.isAutoRepeat)return;
    if(input.key==='F11'){event.preventDefault();toggleFullscreen()}
    if(input.control&&!input.alt&&!input.meta&&['0','=','+','-','_'].includes(input.key)){
      event.preventDefault();const sizes=[75,85,90,100,110,125,150],i=sizes.indexOf(config.zoom);
      setZoom(input.key==='0'?100:sizes[Math.max(0,Math.min(sizes.length-1,i+(['-','_'].includes(input.key)?-1:1)))]);
    }
  });
  register('window',async action=>{
    if(action==='state')return windowState();
    if(action==='fullscreen')toggleFullscreen();
    else if(action==='focus')enterFocus();
    else if(action==='exit-fullscreen')exitFullscreen();
    else if(action==='float'){if(!desktop.niri)throw Error('Niri is not active');await toggleNiriFloating(exec)}
    else if(action==='min'&&!desktop.niri)win.minimize();
    else if(action==='max'){if(win.isFullScreen())exitFullscreen();else windowTransition(()=>win.isMaximized()?win.unmaximize():win.maximize())}
    else if(action==='hide'){if(!tray)throw Error('Enable the system tray in Settings first.');exitFullscreen();win.hide()}
    else if(action==='close'){win.close();return}
    return windowState();
  });
  win.loadFile(path.join(__dirname,'index.html'));
});
}
