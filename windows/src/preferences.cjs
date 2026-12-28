'use strict';

function defaultConfig(){
  return {name:'USER',schema:3,project:'',opacity:78,top:false,focusSeconds:{},dailyDone:{}};
}

// Allow-list persisted keys so obsolete integration preferences cannot survive upgrades.
function migrateConfig(old){
  const config=defaultConfig();
  if(!old || typeof old!=='object' || Array.isArray(old))return config;
  for(const key of Object.keys(config)){
    if(key!=='schema' && Object.hasOwn(old,key))config[key]=old[key];
  }
  if(old.schema!==2 && old.schema!==3)config.name='USER';
  if(typeof old.token==='string' && old.token)config.token=old.token;
  return config;
}
module.exports={defaultConfig,migrateConfig};
