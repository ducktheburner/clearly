const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Notes}=require('../src/local.cjs');
test('notes create, edit, reopen, delete and private file permissions',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'clearly-notes-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'notes.json');
  const store=new Notes(file);assert.deepEqual(store.list(),[]);
  const item=store.save({title:'Physics',body:'Review examples'});assert.equal(store.list()[0].body,'Review examples');
  const reopened=new Notes(file);reopened.save({id:item.id,title:'Updated',body:'New text'});assert.equal(reopened.list()[0].title,'Updated');
  if(process.platform!=='win32')assert.equal(fs.statSync(file).mode&0o777,0o600);assert.throws(()=>reopened.save({title:'x',body:'x'.repeat(20001)}),/long/);
  assert.deepEqual(reopened.remove(item.id),[]);assert.deepEqual(new Notes(file).list(),[]);
});
