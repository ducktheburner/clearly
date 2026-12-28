const {test}=require('node:test');
const assert=require('node:assert/strict');
const {defaultConfig,migrateConfig}=require('../src/preferences.cjs');

test('fresh preferences are empty with a generic username',()=>{
  const config=defaultConfig();
  assert.equal(config.name,'USER');
  assert.equal(config.project,'');
  assert.deepEqual(config.focusSeconds,{});
  assert.deepEqual(config.dailyDone,{});
  assert.ok(!Object.hasOwn(config,'token'));
});

test('upgrade removes obsolete settings without losing Todoist or focus data',()=>{
  const old={name:'Test user',schema:2,project:'example',opacity:67,top:true,
    token:'encrypted-example',focusSeconds:{'2026-12-28':1500},dailyDone:{'2026-12-28':['x']},
    discordEnabled:true,discordId:'123456789012345678',discordAsset:'clearly',spotifyToken:'obsolete'};
  const migrated=migrateConfig(old);
  assert.deepEqual(migrated,{name:old.name,schema:3,project:old.project,opacity:old.opacity,
    top:old.top,token:old.token,focusSeconds:old.focusSeconds,dailyDone:old.dailyDone});
  assert.deepEqual(migrateConfig(migrated),migrated);
});

test('legacy default username migration is retained',()=>{
  assert.equal(migrateConfig({schema:1,name:'Old name',project:'example'}).name,'USER');
  assert.equal(migrateConfig(null).name,'USER');
});
