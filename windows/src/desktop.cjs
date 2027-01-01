'use strict';

// Keep compositor-specific behavior isolated from the study functionality.
function desktopSession(env=process.env, ozone='',platform='linux'){
  if(platform!=='linux')return {niri:false,wayland:false};
  const desktops=[env.XDG_CURRENT_DESKTOP,env.XDG_SESSION_DESKTOP,env.DESKTOP_SESSION]
    .filter(Boolean).join(':').toLowerCase().split(':');
  const niri=Boolean(env.NIRI_SOCKET)||desktops.includes('niri');
  const x11=ozone==='x11'||env.CLEARLY_X11==='1';
  const wayland=!x11&&(ozone==='wayland'||env.XDG_SESSION_TYPE==='wayland'||Boolean(env.WAYLAND_DISPLAY)||niri);
  return {niri:niri&&wayland,wayland};
}

// Electron 40 needs an alpha-enabled native surface to clip frameless corners.
function windowSurface(env=process.env,platform=process.platform){
  const squareCorners=env.CLEARLY_SQUARE_CORNERS==='1';
  const nativeShape=platform==='win32'&&!squareCorners;
  const transparent=platform!=='win32'&&!squareCorners;
  return {squareCorners,nativeShape,transparent,backgroundColor:transparent?'#00000000':'#101010'};
}
// A rounded native window region made of one-DIP horizontal strips.
// It clips the actual Windows HWND, without creating a transparent BrowserWindow
// that cannot enter fullscreen reliably. Use the CSS radius scaled by page zoom.
function roundedRegion(width,height,radius){
  const w=Math.floor(width),h=Math.floor(height),r=Math.max(0,Math.min(Math.round(radius),Math.floor(w/2),Math.floor(h/2)));
  if(!r)return [];
  const rects=[];
  for(let y=0;y<r;y++){
    const inset=Math.ceil(r-Math.sqrt(r*r-(r-y-.5)**2));
    if(w>2*inset){
      rects.push({x:inset,y,width:w-2*inset,height:1});
      rects.push({x:inset,y:h-y-1,width:w-2*inset,height:1});
    }
  }
  if(h>2*r)rects.push({x:0,y:r,width:w,height:h-2*r});
  return rects;
}

function initialWindow(workArea){
  const width=Math.min(1360,Math.max(360,workArea.width-48));
  const height=Math.min(940,Math.max(400,workArea.height-48));
  return {width,height,minWidth:360,minHeight:400};
}

// Target only our own managed window. Never send a focus-based action to Niri:
 // that could accidentally modify another application after focus switches.
function ownNiriWindow(windows,pid){
  if(!Array.isArray(windows))throw Error('Niri returned an unexpected window list');
  const matches=windows.filter(w=>w.pid===pid && w.title==='Clearly' &&
    Number.isSafeInteger(w.id)&&w.id>0);
  if(matches.length!==1)throw Error('Could not identify Clearly in Niri. Use your compositor\'s float/tile shortcut instead.');
  return matches[0].id;
}
async function toggleNiriFloating(execFile, pid=process.pid){
  const options={timeout:2500,maxBuffer:1024*1024};
  const {stdout}=await execFile('niri',['msg','--json','windows'],options);
  const id=ownNiriWindow(JSON.parse(stdout),pid);
  await execFile('niri',['msg','action','toggle-window-floating','--id',String(id)],options);
}
module.exports={desktopSession,windowSurface,roundedRegion,initialWindow,ownNiriWindow,toggleNiriFloating};
