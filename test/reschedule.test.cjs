const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validDate,newDue,rescheduleTasks}=require('../src/reschedule.cjs');

test('calendar dates are validated, including leap years',()=>{
  assert.equal(validDate('2028-02-29'),true);
  for(const invalid of ['2026-02-29','2026-04-31','2026-13-01','2026-2-1','0000-01-01',null])assert.equal(validDate(invalid),false);
});
test('all-day and undated tasks receive the chosen date',()=>{
  assert.deepEqual(newDue(null,'2027-01-04'),{date:'2027-01-04'});
  assert.deepEqual(newDue({date:'2026-12-28',string:'today',lang:'en',is_recurring:false},'2027-01-04'),{date:'2027-01-04',lang:'en'});
});
test('preserves recurrence and floating clock times',()=>{
  assert.deepEqual(newDue({date:'2026-12-28',string:'every monday',lang:'en',is_recurring:true},'2027-01-04'),{date:'2027-01-04',lang:'en',string:'every monday'});
  assert.deepEqual(newDue({date:'2026-12-28T09:15:00',string:'every day at 9:15',lang:'en',is_recurring:true},'2027-01-04'),{date:'2027-01-04T09:15:00',lang:'en',string:'every day at 9:15'});
});
test('preserves fixed-zone clock across DST and rejects ambiguous time',()=>{
  assert.deepEqual(newDue({date:'2026-01-05T14:00:00Z',timezone:'America/New_York'},'2026-07-05'),{date:'2026-07-05T13:00:00Z',timezone:'America/New_York'});
  assert.throws(()=>newDue({date:'2026-01-05T07:30:00Z',timezone:'America/New_York'},'2026-03-08'),/ambiguous or unavailable/);
  assert.throws(()=>newDue({date:'2026-12-28T09:00:00Z'},'2027-01-04'),/cannot safely preserve/);
});
test('bulk reschedule validates, deduplicates, reads fresh data, then checks every command',async()=>{
  const seen=[];
  const fetcher=async(url,opts)=>{
    seen.push({url,opts});
    assert.equal(opts.headers.Authorization,'Bearer sample');
    if(opts.method==='GET')return new Response(JSON.stringify({results:[{id:'a',due:null},{id:'b',due:{date:'2026-12-28',is_recurring:true,string:'every monday',lang:'en'}},{id:'c',due:null}],next_cursor:null}));
    const commands=JSON.parse(new URLSearchParams(opts.body).get('commands'));
    assert.equal(commands.length,3);assert.deepEqual(commands[0].args,{id:'a',due:{date:'2027-01-04'}});
    assert.deepEqual(commands[1].args,{id:'b',due:{date:'2027-01-04',lang:'en',string:'every monday'}});
    assert.equal(commands[0].type,'item_update');
    return new Response(JSON.stringify({sync_status:{[commands[0].uuid]:'ok',[commands[1].uuid]:{error:'Rejected'}}}));
  };
  const r=await rescheduleTasks('sample',['a','b','a','c','missing'],'2027-01-04',fetcher);
  assert.deepEqual(r.succeeded,['a']);
  assert.deepEqual(r.failed,[{id:'missing',message:'Task is no longer active.'},{id:'b',message:'Rejected'}]);
  assert.deepEqual(r.uncertain,['c']);assert.equal(seen.length,2);
  await assert.rejects(rescheduleTasks('sample',[],'2027-01-04',fetcher),/Select/);
  await assert.rejects(rescheduleTasks('sample',['a'],'2027-02-31',fetcher),/valid/);
  assert.equal(seen.length,2);
});
test('server error reports unconfirmed write without automatically retrying',async()=>{
  let requests=0;
  const r=await rescheduleTasks('sample',['a'],'2027-01-04',async(_url,opts)=>{
    requests++;
    if(opts.method==='GET')return new Response(JSON.stringify({results:[{id:'a',due:null}],next_cursor:null}));
    return new Response(null,{status:503});
  });
  assert.deepEqual(r,{succeeded:[],failed:[],uncertain:['a']});assert.equal(requests,2);
});
