// Actual Electron runtime test on the Windows CI runner using a disposable profile.
const {app}=require('electron');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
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
const timeout=setTimeout(()=>finish(Error('Window startup timed out')),60000);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn, description){
  for(let i=0;i<40;i++){if(await fn())return;await delay(100)}
  throw Error('Timed out waiting for '+description);
}
// Query only the test app's native HWND, not the rest of the desktop.
function checkNativeRegion(win){
  const handle=win.getNativeWindowHandle().readBigUInt64LE().toString();
  const script=[
    "Add-Type -TypeDefinition @'",
    'using System; using System.Runtime.InteropServices;',
    'public static class ClearlyRegion {',
    '[DllImport("user32.dll")] public static extern int GetWindowRgn(IntPtr hwnd, IntPtr region);',
    '[DllImport("gdi32.dll")] public static extern IntPtr CreateRectRgn(int l,int t,int r,int b);',
    '[DllImport("gdi32.dll")] public static extern bool PtInRegion(IntPtr r,int x,int y);',
    '[DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr o);',
    '}',
    "'@",
    '$region = [ClearlyRegion]::CreateRectRgn(0,0,0,0)',
    'try {',
    '$kind = [ClearlyRegion]::GetWindowRgn([IntPtr]([long]'+handle+'),$region)',
    'if ($kind -eq 0) { throw "Native region missing" }',
    'if ([ClearlyRegion]::PtInRegion($region,0,0)) { throw "Outer corner not clipped" }',
    'if (-not [ClearlyRegion]::PtInRegion($region,100,100)) { throw "Window interior clipped" }',
    'Write-Output "Native rounded region verified"',
    '} finally { [void][ClearlyRegion]::DeleteObject($region) }'
  ].join('\n');
  const result=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',timeout:12000});
  assert.match(result,/Native rounded region verified/);
}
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
        const settings=document.getElementById('settingsDialog').open;
        document.getElementById('settingsDialog').close();
        const surface=getComputedStyle(document.querySelector('.window'));
        const note=await window.clearly['note-save']({title:'CI note',body:'Local smoke test'});
        const notes=await window.clearly['notes-list']();
        await window.clearly['note-delete'](note.id);
        return {initial,running,reset:text('timerText'),settings,notes,background:surface.backgroundColor,radius:surface.borderTopLeftRadius,body:getComputedStyle(document.body).backgroundColor};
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
      assert.equal(result.background,'rgb(16, 16, 16)');
      assert.equal(result.body,'rgba(0, 0, 0, 0)');
      assert.equal(result.radius,'16px');
      checkNativeRegion(win);
      assert.equal(result.notes.length,1);
      assert.equal(result.notes[0].title,'CI note');
      const action=a=>win.webContents.executeJavaScript('window.clearly.window('+JSON.stringify(a)+')');
      const radius=()=>win.webContents.executeJavaScript("getComputedStyle(document.querySelector('.window')).borderTopLeftRadius");
      // Test the app's own maximize/restore controls (not the Windows system menu).
      const old=win.getSize();
      win.setSize(Math.max(360,old[0]-32),Math.max(400,old[1]-24));
      await until(()=>win.getSize()[0]<old[0], 'programmatic resize');
      await action('max');
      await until(()=>win.isMaximized(),'maximize');
      await until(async()=>await radius()==='0px','square maximized corners');
      await action('max');
      await until(()=>!win.isMaximized(),'restore');
      await until(async()=>await radius()==='16px','rounded restored corners');
      await action('focus');
      await until(()=>win.isFullScreen(),'fullscreen focus');
      await until(async()=>await radius()==='0px','square fullscreen corners');
      await action('exit-fullscreen');
      await until(()=>!win.isFullScreen(),'exit fullscreen');
      await until(async()=>await radius()==='16px','rounded normal corners after fullscreen');
      checkNativeRegion(win);

      clearTimeout(timeout);finish();
    }catch(e){clearTimeout(timeout);finish(e);}
  });
});
require('../src/main.cjs');
