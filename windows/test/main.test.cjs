'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),Module=require('node:module'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('main process mocked Electron IPC, persistent UI scale, tray background mode, fullscreen and notes',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'clearly-main-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const app=new EventEmitter();let win,tray;const handlers=new Map(),sent=[];
  Object.assign(app,{setName(){},setDesktopName(){},setAppUserModelId(){},getPath:()=>dir,commandLine:{getSwitchValue:()=>''},requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),quit(){this.emit('before-quit');this.quitCalled=true}});
  class BrowserWindow extends EventEmitter{
    constructor(opts){super();win=this;this.opts=opts;this.webContents=new EventEmitter();Object.assign(this.webContents,{mainFrame:{},setWindowOpenHandler(){},setZoomFactor(v){win.scale=v},send(...a){sent.push(a)}});this.fullscreen=false;this.maximized=false;this.visible=true}
    getSize(){return [1200,800]}setShape(rects){this.shape=rects}isDestroyed(){return false}isFullScreen(){return this.fullscreen}isMaximized(){return this.maximized}isMinimized(){return false}setFullScreen(v){this.fullscreen=v;this.emit(v?'enter-full-screen':'leave-full-screen')}setAlwaysOnTop(){}show(){this.visible=true}hide(){this.visible=false}focus(){}loadFile(){this.webContents.emit('did-finish-load')}close(){let cancelled=false;this.emit('close',{preventDefault(){cancelled=true}});if(!cancelled)this.closed=true}
  }
  class Tray extends EventEmitter{constructor(){super();tray=this}setToolTip(v){this.tip=v}setContextMenu(m){this.menu=m}destroy(){this.destroyed=true}}
  const electron={app,BrowserWindow,Tray,Menu:{buildFromTemplate:x=>x},ipcMain:{handle:(n,fn)=>handlers.set(n,fn)},screen:{getPrimaryDisplay:()=>({workAreaSize:{width:1360,height:940}})},safeStorage:{isEncryptionAvailable:()=>false},shell:{},Notification:{isSupported:()=>false}};
  const load=Module._load;Module._load=function(name,...args){return name==='electron'?electron:load.call(this,name,...args)};
  const previousSquare=process.env.CLEARLY_SQUARE_CORNERS;delete process.env.CLEARLY_SQUARE_CORNERS;
  try{require('../src/main.cjs')}finally{Module._load=load;if(previousSquare!==undefined)process.env.CLEARLY_SQUARE_CORNERS=previousSquare}
  await new Promise(r=>setImmediate(r));assert.ok(win);assert.ok(tray);
  const call=(name,...args)=>handlers.get(name)({sender:win.webContents,senderFrame:win.webContents.mainFrame},...args);
  await assert.rejects(handlers.get('prefs')({sender:{}}),/Invalid sender/);
  assert.equal(win.opts.transparent,process.platform!=='win32');assert.equal(win.opts.backgroundColor,process.platform==='win32'?'#101010':'#00000000');if(process.platform==='win32')assert.ok(win.shape.length>0);assert.equal(win.opts.resizable,true);assert.equal((await call('window','state')).squareCorners,false);
  assert.equal((await call('prefs')).zoom,100);assert.equal(win.opts.webPreferences.backgroundThrottling,false);
  await call('settings',{zoom:125,trayEnabled:true,closeToTray:true});assert.equal(win.scale,1.25);assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'settings.json'))).zoom,125);
  let state=await call('window','focus');assert.equal(state.focusMode,true);assert.equal(win.fullscreen,true);
  state=await call('window','exit-fullscreen');assert.equal(state.focusMode,false);
  await call('window','close');assert.equal(win.visible,false);assert.ok(!win.closed);app.emit('second-instance');assert.equal(win.visible,true);
  tray.menu.find(x=>x.label==='Start / pause timer').click();assert.ok(sent.some(x=>x[0]==='tray-command'&&x[1]==='timer'));
  await call('timer-status',{label:'Focus 25:00'});assert.match(tray.tip,/25:00/);
  const n=await call('note-save',{title:'Test',body:'Content'});assert.equal((await call('notes-list'))[0].id,n.id);await call('note-delete',n.id);assert.deepEqual(await call('notes-list'),[]);
  assert.equal((await call('cached')).canWork,false);
  await call('settings',{trayEnabled:false});assert.ok(tray.destroyed);assert.equal((await call('prefs')).closeToTray,false);
  await call('window','close');assert.ok(win.closed);
});
