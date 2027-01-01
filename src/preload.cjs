'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const names=['prefs','settings','connect','disconnect','cached','sync','task','reschedule','dismiss-change','notes-list','note-save','note-delete','log-focus','notify','timer-status','open','window'];
const api={};for(const n of names)api[n]=(...args)=>ipcRenderer.invoke(n,...args);
api.onWindowState=callback=>{if(typeof callback==='function')ipcRenderer.on('window-state',(_event,state)=>callback(state))};
api.onTrayCommand=callback=>{if(typeof callback==='function')ipcRenderer.on('tray-command',(_event,state)=>callback(state))};
contextBridge.exposeInMainWorld('clearly',api);
