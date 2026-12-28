// Actual Electron runtime test on the Windows CI runner using a disposable profile.
const {app}=require('electron');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'clearly-smoke-'));
app.setPath('userData',profile);
app.disableHardwareAcceleration();
let completed=false;
const finish=(error)=>{
  if(completed)return;
  completed=true;
  if(error)console.error(error);
  else console.log('Windows Electron runtime smoke passed');
  app.exit(error?1:0);
};
const timeout=setTimeout(()=>finish(Error('Window startup timed out')),30000);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
app.on('browser-window-created',(_event,win)=>{
  win.webContents.on('render-process-gone',(_e,d)=>finish(Error('Renderer crashed: '+d.reason)));
  win.webContents.on('did-fail-load',(_e,code,desc)=>finish(Error('Load failed: '+code+' '+desc)));
  win.webContents.once('did-finish-load',async()=>{
    try{
      for(let i=0;i<30;i++){
        if(await win.webContents.executeJavaScript("Boolean(document.getElementById('clock')?.textContent)"))break;
        await delay(200);
      }
      const result=await win.webContents.executeJavaScript(`(async()=>{
        const text=id=>document.getElementById(id).textContent;
        const prefs=await window.clearly.prefs();
        const initial={user:prefs.name,connected:prefs.connected,niri:prefs.desktop.niri,clock:text('clock'),percent:text('percent'),timer:text('timerText'),tasks:text('taskList'),upcoming:text('upcomingList')};
        document.getElementById('start').click();
        const running=text('start');
        document.getElementById('start').click();
        document.getElementById('reset').click();
        document.getElementById('settingsBtn').click();
        return {initial,running,reset:text('timerText'),settings:document.getElementById('settingsDialog').open};
      })()`);
      assert.equal(result.initial.user,'USER');
      assert.equal(result.initial.connected,false);
      assert.equal(result.initial.niri,false);
      assert.ok(result.initial.clock);
      assert.equal(result.initial.percent,'0%');
      assert.equal(result.initial.timer,'50:00');
      assert.match(result.initial.tasks,/No tasks due today/);
      assert.match(result.initial.upcoming,/Nothing scheduled/);
      assert.equal(result.running,'Pause');
      assert.equal(result.reset,'50:00');
      assert.equal(result.settings,true);
      assert.equal(win.webContents.getTitle(),'Clearly');
      clearTimeout(timeout);finish();
    }catch(e){clearTimeout(timeout);finish(e);}
  });
});
require('../src/main.cjs');
