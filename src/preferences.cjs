'use strict';
const PANELS=['focus','tasks','upcoming','completion'];
function dashboard(value){
  const selected=Array.isArray(value?.visible)?value.visible:[];
  const visible=PANELS.filter(p=>selected.includes(p));
  return {visible:visible.length?visible:[...PANELS],focusSide:value?.focusSide==='right'?'right':'left'};
}
function zoom(value){return [75,85,90,100,110,125,150].includes(Number(value))?Number(value):100}
function defaultConfig(){
  return {name:'USER',schema:4,project:'',opacity:78,top:false,focusSeconds:{},dailyDone:{},dashboard:dashboard(),zoom:100,trayEnabled:true,closeToTray:false};
}
function migrateConfig(old){
  const config=defaultConfig();
  if(!old || typeof old!=='object' || Array.isArray(old))return config;
  for(const key of Object.keys(config)) if(key!=='schema'&&Object.hasOwn(old,key))config[key]=old[key];
  if(![2,3,4].includes(old.schema))config.name='USER';
  config.name=typeof config.name==='string'?config.name.trim().slice(0,50)||'USER':'USER';
  config.dashboard=dashboard(config.dashboard);config.zoom=zoom(config.zoom);
  config.trayEnabled=config.trayEnabled!==false;config.closeToTray=config.trayEnabled&&config.closeToTray===true;
  for(const k of ['focusSeconds','dailyDone'])if(!config[k]||typeof config[k]!=='object'||Array.isArray(config[k]))config[k]={};
  if(typeof old.token==='string' && old.token)config.token=old.token;
  return config;
}
module.exports={defaultConfig,migrateConfig,dashboard,zoom,PANELS};
