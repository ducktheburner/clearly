'use strict';
// Electron's backend inspection is Linux-only; Windows safeStorage uses DPAPI.
function secureStorageAvailable(storage, platform=process.platform){
  try {
    if(!storage.isEncryptionAvailable())return false;
    if(platform==='linux'){
      return typeof storage.getSelectedStorageBackend==='function'&&storage.getSelectedStorageBackend()!=='basic_text';
    }
    return platform==='win32'||platform==='darwin';
  } catch {return false;}
}
module.exports={secureStorageAvailable};
