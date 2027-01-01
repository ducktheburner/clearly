const {test}=require('node:test');
const assert=require('node:assert/strict');
const {desktopSession,windowSurface,initialWindow,ownNiriWindow,toggleNiriFloating}=require('../src/desktop.cjs');
test('Niri Wayland detection and explicit XWayland fallback',()=>{
  assert.deepEqual(desktopSession({NIRI_SOCKET:'/tmp/niri.sock'}),{niri:true,wayland:true});
  assert.equal(desktopSession({XDG_CURRENT_DESKTOP:'niri:GNOME'}).niri,true);
  assert.deepEqual(desktopSession({NIRI_SOCKET:'/tmp/niri.sock',CLEARLY_X11:'1'}),{niri:false,wayland:false});
  assert.equal(desktopSession({NIRI_SOCKET:'/tmp/niri.sock'},'x11').niri,false);
  assert.deepEqual(desktopSession({XDG_CURRENT_DESKTOP:'KDE',WAYLAND_DISPLAY:'wayland-0'}),{niri:false,wayland:true});
  assert.deepEqual(desktopSession({XDG_CURRENT_DESKTOP:'Hyprland',WAYLAND_DISPLAY:'wayland-0'}),{niri:false,wayland:true});
  assert.deepEqual(desktopSession({XDG_SESSION_TYPE:'x11'}),{niri:false,wayland:false});
});
test('alpha surface for rounded corners and opaque compositor fallback',()=>{
  assert.deepEqual(windowSurface({}),{squareCorners:false,transparent:true,backgroundColor:'#00000000'});
  assert.deepEqual(windowSurface({CLEARLY_SQUARE_CORNERS:'1'}),{squareCorners:true,transparent:false,backgroundColor:'#101010'});
});
test('adaptive Niri dimensions',()=>{
  assert.deepEqual(initialWindow({width:1920,height:1080}),{width:1360,height:940,minWidth:360,minHeight:400});
  assert.deepEqual(initialWindow({width:800,height:600}),{width:752,height:552,minWidth:360,minHeight:400});
});
test('float/tile targets only the matching Clearly window',async()=>{
  const windows=[{id:8,pid:42,title:'Clearly'},{id:7,pid:99,title:'Clearly'},{id:4,pid:42,title:'Other'}];
  assert.equal(ownNiriWindow(windows,42),8);
  const calls=[];
  await toggleNiriFloating(async(bin,args)=>{calls.push([bin,args]);return {stdout:JSON.stringify(windows)};},42);
  assert.deepEqual(calls,[['niri',['msg','--json','windows']],['niri',['msg','action','toggle-window-floating','--id','8']]]);
  await assert.rejects(toggleNiriFloating(async()=>({stdout:'[]'}),42),/Could not identify/);
  assert.throws(()=>ownNiriWindow([{id:8,pid:42,title:'Clearly'},{id:9,pid:42,title:'Clearly'}],42),/Could not identify/);
});
