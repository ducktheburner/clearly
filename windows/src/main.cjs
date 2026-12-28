const {app,BrowserWindow,ipcMain,safeStorage,shell,Notification,screen}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const {day,request,pages}=require('./core.cjs'); const {defaultConfig,migrateConfig}=require('./preferences.cjs'); const {validDate,rescheduleTasks}=require('./reschedule.cjs'); const exec=promisify(execFile);
app.setName('Clearly');
if(process.platform==='linux')app.setDesktopName('clearly.desktop');
if(process.platform==='win32')app.setAppUserModelId('io.github.ducktheburner.clearly');
const {secureStorageAvailable}=require('./storage.cjs');
const {desktopSession,initialWindow,toggleNiriFloating}=require('./desktop.cjs');
const desktop=desktopSession(process.env,app.commandLine.getSwitchValue('ozone-platform'),process.platform);
let win,sessionToken='',config=defaultConfig();
const file=()=>path.join(app.getPath('userData'),'settings.json');
function save(){fs.mkdirSync(path.dirname(file()),{recursive:true,mode:0o700});const temp=file()+'.tmp';fs.writeFileSync(temp,JSON.stringify(config),{mode:0o600});fs.renameSync(temp,file());}
function token(){if(sessionToken)return sessionToken;if(config.token && secureStorageAvailable(safeStorage)){try{return safeStorage.decryptString(Buffer.from(config.token,'base64'));}catch{}}return '';}
function prefs(){const {token:_,...rest}=config;return {...rest,connected:!!token(),desktop};}
function register(name,fn){ipcMain.handle(name,async(e,...args)=>{if(e.sender!==win?.webContents || e.senderFrame!==e.sender.mainFrame)throw Error('Invalid sender');return fn(...args);});}
function need(){const t=token();if(!t)throw Error('Connect Todoist in Settings first.');return t;}
app.whenReady().then(()=>{try{const old=JSON.parse(fs.readFileSync(file(),'utf8'));config=migrateConfig(old);if(JSON.stringify(config)!==JSON.stringify(old))save();}catch{};
const size=(desktop.niri||process.platform==='win32')?initialWindow(screen.getPrimaryDisplay().workAreaSize):{width:1360,height:940,minWidth:650,minHeight:560};
win=new BrowserWindow({...size,frame:false,transparent:false,backgroundColor:'#101010',fullscreenable:true,resizable:true,title:'Clearly',icon:path.join(__dirname,'clearly.png'),alwaysOnTop:!desktop.niri&&!!config.top,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
register('prefs',()=>prefs());register('settings',v=>{if(typeof v.name==='string')config.name=v.name.trim().slice(0,50)||'USER';if(typeof v.project==='string')config.project=v.project;if(typeof v.top==='boolean'&&!desktop.niri){config.top=v.top;win.setAlwaysOnTop(v.top);}save();return prefs();});
register('connect',async raw=>{const t=String(raw).trim();if(!t||t.length>512)throw Error('Enter a valid token.');const projects=await pages(t,'projects');sessionToken=t;delete config.token;let secure=secureStorageAvailable(safeStorage);if(secure){try{config.token=safeStorage.encryptString(t).toString('base64');}catch{secure=false;}}save();return {projects,prefs:prefs(),secure};});
register('disconnect',()=>{sessionToken='';delete config.token;config.project='';config.dailyDone={};save();return prefs();});
register('sync',async()=>{const t=need();const today=day();const start=new Date();start.setHours(0,0,0,0);const end=new Date(start);end.setDate(end.getDate()+1);const query=new URLSearchParams({since:start.toISOString(),until:end.toISOString()});const [projects,sections,tasks,completed]=await Promise.all([pages(t,'projects'),pages(t,'sections'),pages(t,'tasks'),pages(t,'tasks/completed/by_completion_date?'+query).catch(()=>null)]);return {projects,sections,tasks,completed,localDone:config.dailyDone[today]||[]};});
register('task',async({action,id,content,due,project})=>{const t=need();const key=encodeURIComponent(String(id||''));if(action==='add'){const b={content:String(content).trim().slice(0,500)};if(!b.content)throw Error('Task cannot be empty');if(due){if(!validDate(due))throw Error('Choose a valid date.');b.due_date=due;}if(project)b.project_id=project;return request(t,'tasks','POST',b);}if(action==='close'||action==='reopen'){await request(t,`tasks/${key}/${action}`,'POST');const today=day();const old=config.dailyDone[today]||[];config.dailyDone[today]=action==='close'?[...new Set([...old,String(id)])]:old.filter(x=>x!==String(id));save();return true;}throw Error('Unknown task action');});
register('reschedule',({ids,date})=>rescheduleTasks(need(),ids,date));
register('log-focus',seconds=>{const n=Math.min(14400,Math.max(0,Math.round(Number(seconds)||0)));config.focusSeconds[day()]=(config.focusSeconds[day()]||0)+n;save();return config.focusSeconds[day()];});
register('notify',message=>{if(Notification.isSupported())new Notification({title:'Clearly',body:String(message).slice(0,120)}).show();});
register('open',key=>{const urls={todoist:'https://app.todoist.com/app',token:'https://app.todoist.com/app/settings/integrations'};if(Object.hasOwn(urls,key))return shell.openExternal(urls[key]);});
const windowState=()=>({fullscreen:win.isFullScreen(),maximized:win.isMaximized()});
function sendWindowState(){if(!win.isDestroyed())win.webContents.send('window-state',windowState());}
for(const event of ['maximize','unmaximize','enter-full-screen','leave-full-screen'])win.on(event,sendWindowState);
function toggleFullscreen(){win.setFullScreen(!win.isFullScreen());}
win.webContents.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&input.key==='F11'&&!input.isAutoRepeat){event.preventDefault();toggleFullscreen();}});
register('window',async action=>{
  if(action==='state')return windowState();
  if(action==='fullscreen'){toggleFullscreen();return windowState();}
  if(action==='exit-fullscreen'){if(win.isFullScreen())win.setFullScreen(false);return windowState();}
  if(action==='float'){if(!desktop.niri)throw Error('Niri is not active');await toggleNiriFloating(exec);return windowState();}
  if(action==='min'&&!desktop.niri)win.minimize();
  if(action==='max'){if(win.isFullScreen())win.setFullScreen(false);else win.isMaximized()?win.unmaximize():win.maximize();}
  if(action==='close'){win.close();return;}
  return windowState();
});
win.loadFile(path.join(__dirname,'index.html'));
});app.on('window-all-closed',()=>app.quit());
