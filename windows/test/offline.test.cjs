'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {OfflineStore}=require('../src/offline.cjs');
function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'clearly-offline-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'offline.json');
  let now=new Date('2027-01-02T12:00:00'),available=true,ambiguous=false,terminal=false,refreshFailure=false;
  let tasks=[{id:'regular',content:'Practice',project_id:'p',due:{date:'2027-01-02'}},{id:'recurring',content:'Review',project_id:'p',due:{date:'2027-01-02',string:'every day',is_recurring:true}},{id:'timed',content:'Read',project_id:'p',due:{date:'2027-01-02T08:00:00'}}],completed=[];
  const commandLog=[],seen=new Set();
  const fetcher=async(url,opts)=>{
    if(!available)throw Error('Network unavailable');assert.equal(opts.headers.Authorization,'Bearer mocktoken');
    if(opts.method==='POST'){
      const commands=JSON.parse(new URLSearchParams(opts.body).get('commands'));commandLog.push(commands);
      const statuses={};
      for(const c of commands){
        if(terminal){statuses[c.uuid]={http_code:400,error:'Rejected'};continue}
        statuses[c.uuid]='ok';if(seen.has(c.uuid))continue;seen.add(c.uuid);
        if(c.type==='item_add')tasks.push({id:'server-'+c.temp_id,content:c.args.content,due:c.args.due||null,project_id:c.args.project_id||'p'});
        if(c.type==='item_update')tasks=tasks.map(t=>t.id===c.args.id?{...t,due:{...t.due,...c.args.due}}:t);
        if(c.type==='item_close'){
          const task=tasks.find(t=>t.id===c.args.id);
          if(task?.due?.is_recurring)task.due.date='2027-01-03';else if(task){completed.push(task);tasks=tasks.filter(t=>t.id!==c.args.id)}
        }
        if(c.type==='item_uncomplete'){const task=completed.find(t=>t.id===c.args.id);if(task){tasks.push(task);completed=completed.filter(t=>t.id!==c.args.id)}}
      }
      if(ambiguous)throw Error('Lost response after server applied commands');
      if(refreshFailure)available=false;
      return new Response(JSON.stringify({sync_status:statuses}));
    }
    const endpoint=url.split('/api/v1/')[1].split('?')[0];
    return new Response(JSON.stringify({results:endpoint==='projects'?[{id:'p',name:'Study'}]:endpoint==='tasks'?tasks:endpoint==='tasks/completed/by_completion_date'?completed:[],next_cursor:null}));
  };
  const open=()=>new OfflineStore(file,{fetcher,now:()=>now});
  const store=open();store.bind('mocktoken');
  return {store,open,file,commandLog,seen,remote:()=>tasks,online:v=>available=v,ambiguous:v=>ambiguous=v,terminal:v=>terminal=v,refreshFailure:v=>refreshFailure=v,advance:ms=>now=new Date(now.getTime()+ms)}
}
test('offline snapshot survives restart; pending add, completion and reschedule are durable and sync on reconnect',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.online(false);
  x.store.task({action:'add',content:'Offline task',due:'2027-01-05',project:'p'});
  x.store.task({action:'close',id:'regular'});x.store.reschedule(['timed'],'2027-01-06');
  const restarted=x.open();const cached=await restarted.sync('mocktoken');
  assert.equal(cached.status,'offline');assert.equal(cached.tasks.length,4);assert.equal(cached.queue.length,3);assert.equal(cached.tasks.find(t=>t.id==='timed').due.date,'2027-01-06T08:00:00');
  assert.ok(cached.tasks.find(t=>t.id==='regular')._pending);
  if(process.platform!=='win32')assert.equal((fs.statSync(x.file).mode&0o777),0o600);assert.ok(!fs.readFileSync(x.file,'utf8').includes('mocktoken'));
  x.online(true);const synced=await restarted.sync('mocktoken');
  assert.equal(synced.status,'online');assert.equal(synced.queue.length,0);assert.equal(synced.completed[0].id,'regular');
  assert.equal(synced.tasks.find(t=>t.content==='Offline task').due.date,'2027-01-05');
  assert.equal(synced.tasks.find(t=>t.id==='timed').due.date,'2027-01-06T08:00:00');
  restarted.task({action:'reopen',id:'regular'});const reopened=await restarted.sync('mocktoken');assert.ok(reopened.tasks.find(t=>t.id==='regular'));
});
test('ambiguous add retries the same UUID after restart and never creates duplicate on idempotent server',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.store.task({action:'add',content:'Only once',due:'2027-01-02'});x.ambiguous(true);
  const uncertain=await x.store.sync('mocktoken');assert.equal(uncertain.queue[0].state,'attempted');
  assert.throws(()=>x.store.dismiss(uncertain.queue[0].uuid),/may have reached/);
  x.ambiguous(false);const result=await x.open().sync('mocktoken');
  assert.equal(x.commandLog[0][0].uuid,x.commandLog[1][0].uuid);assert.equal(x.remote().filter(t=>t.content==='Only once').length,1);assert.equal(result.queue.length,0);
});
test('stale schedule changes are rejected before write and recurring tasks keep their due rule',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.store.reschedule(['recurring'],'2027-01-04');
  x.remote().find(t=>t.id==='recurring').due.date='2027-01-03';
  const result=await x.store.sync('mocktoken');assert.equal(result.queue[0].state,'failed');assert.equal(x.commandLog.length,0);
  x.store.dismiss(result.queue[0].uuid);x.store.reschedule(['recurring'],'2027-01-04');
  await x.store.sync('mocktoken');assert.equal(x.commandLog[0][0].args.due.string,'every day');
});
test('rejected, unattempted and account-switch behavior; completed snapshot resets next day',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.store.task({action:'add',content:'Cancel me'});let q=x.store.queueInfo()[0];
  assert.throws(()=>x.store.bind('different token'),/previous connection/);x.store.dismiss(q.uuid);
  x.store.task({action:'add',content:'Rejected'});x.terminal(true);let result=await x.store.sync('mocktoken');assert.equal(result.queue[0].state,'failed');
  await x.store.sync('mocktoken');assert.equal(x.commandLog.length,1);
  x.store.dismiss(result.queue[0].uuid);x.advance(86400000);assert.equal(x.store.view().completed,null);
  x.store.clear();assert.deepEqual(x.store.view().tasks,[]);assert.equal(x.store.hasAccount(),false);
});
test('confirmed write with failed refresh is retained until next refresh and not replayed',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.store.task({action:'add',content:'Confirmed first'});x.refreshFailure(true);
  let r=await x.store.sync('mocktoken');assert.equal(r.queue[0].state,'confirmed');
  x.refreshFailure(false);x.online(true);r=await x.open().sync('mocktoken');assert.equal(r.queue.length,0);assert.equal(x.commandLog.length,1);
});
test('old attempted commands are not replayed after idempotency window',async t=>{
  const x=setup(t);await x.store.sync('mocktoken');x.store.task({action:'add',content:'Old attempt'});x.ambiguous(true);await x.store.sync('mocktoken');x.ambiguous(false);
  x.advance(14*86400000);const r=await x.store.sync('mocktoken');assert.equal(r.queue[0].state,'failed');assert.equal(x.commandLog.length,1);
});
