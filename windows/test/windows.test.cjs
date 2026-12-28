const {test}=require('node:test');
const assert=require('node:assert/strict');
const {desktopSession,initialWindow}=require('../src/desktop.cjs');
const {secureStorageAvailable}=require('../src/storage.cjs');
test('Windows ignores Linux compositor variables',()=>{
  assert.deepEqual(desktopSession({NIRI_SOCKET:'invalid',WAYLAND_DISPLAY:'wayland-0'},'wayland','win32'),{niri:false,wayland:false});
  const size=initialWindow({width:1366,height:720});
  assert.ok(size.height<=720&&size.width<=1366);
});
test('Windows encryption does not use Linux-only API',()=>{
  const storage={isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=>{throw Error('Linux only');}};
  assert.equal(secureStorageAvailable(storage,'win32'),true);
  assert.equal(secureStorageAvailable({isEncryptionAvailable:()=>false},'win32'),false);
  assert.equal(secureStorageAvailable({isEncryptionAvailable:()=>{throw Error('unavailable');}},'win32'),false);
});
test('plaintext Linux fallback is never accepted',()=>{
  assert.equal(secureStorageAvailable({isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=>'basic_text'},'linux'),false);
  assert.equal(secureStorageAvailable({isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=>'kwallet6'},'linux'),true);
  assert.equal(secureStorageAvailable({isEncryptionAvailable:()=>true},'linux'),false);
});
