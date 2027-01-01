'use strict';
const {randomUUID,createHash}=require('node:crypto');
const {day,pages}=require('./core.cjs');
const {validDate,newDue,MAX_SELECTION}=require('./reschedule.cjs');
const {readJson,writeJson}=require('./local.cjs');
const empty=()=>({account:'',snapshot:null,queue:[]});
const hash=t=>createHash('sha256').update(t).digest('hex');
const taskId=t=>String(t.id);
const dueSignature=t=>JSON.stringify([t?.due?.date||null,t?.due?.datetime||null,t?.due?.timezone||null,t?.due?.is_recurring||false,t?.due?.is_recurring?t.due.string:null]);
const maxRetryAge=13*86400000;
const activeState=q=>q.state==='queued'||q.state==='attempted'||q.state==='confirmed';
function errorText(e){return String(e?.message||e).slice(0,160)}
async function fetchSnapshot(token,fetcher=fetch,now=new Date()){
  const start=new Date(now);start.setHours(0,0,0,0);const end=new Date(start);end.setDate(end.getDate()+1);
  const query=new URLSearchParams({since:start.toISOString(),until:end.toISOString()});
  const [projects,sections,tasks,completed]=await Promise.all([
    pages(token,'projects',fetcher),pages(token,'sections',fetcher),pages(token,'tasks',fetcher),
    pages(token,'tasks/completed/by_completion_date?'+query,fetcher).catch(()=>null)]);
  // Persist only fields the dashboard, calendar and queue actually use.
  const project=p=>({id:String(p.id),name:String(p.name||'')});
  const task=t=>({id:String(t.id),content:String(t.content||''),project_id:String(t.project_id||''),section_id:String(t.section_id||''),parent_id:String(t.parent_id||''),
    due:t.due?{date:t.due.date,datetime:t.due.datetime,timezone:t.due.timezone,lang:t.due.lang,string:t.due.string,is_recurring:!!t.due.is_recurring}:null});
  return {projects:projects.map(project),sections:sections.map(project),tasks:tasks.map(task),completed:completed===null?null:completed.map(task),completedDay:day(now),syncedAt:now.toISOString()};
}
async function sendCommands(token,commands,fetcher=fetch){
  const response=await fetcher('https://api.todoist.com/api/v1/sync',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({commands:JSON.stringify(commands)}).toString(),signal:AbortSignal.timeout(15000)});
  if(!response.ok){
    const e=Error('Todoist HTTP '+response.status);e.status=response.status;throw e;
  }
  return response.json();
}
class OfflineStore{
  constructor(file,{fetcher=fetch,now=()=>new Date()}={}){
    this.file=file;this.fetcher=fetcher;this.now=now;this.state=readJson(file,empty());
    if(!this.state||typeof this.state.account!=='string'||!Array.isArray(this.state.queue))throw Error('Invalid offline data. Keep offline.json for recovery.');
  }
  persist(next=this.state){writeJson(this.file,next);this.state=next}
  bind(token){
    const account=hash(token);
    if(this.state.account&&this.state.account!==account&&this.state.queue.length)throw Error('Offline changes belong to the previous connection. Reconnect it, or explicitly disconnect and discard the changes first.');
    if(this.state.account!==account)this.persist({...empty(),account});
  }
  clear(){this.persist(empty())}
  hasAccount(){return !!this.state.account}
  count(){return this.state.queue.length}
  queueInfo(){return this.state.queue.map(q=>({uuid:q.uuid,label:q.label,state:q.state,message:q.message||'',attempted:!!q.attemptedAt}))}
  view(status='cached',message=''){
    const s=this.state.snapshot,now=day(this.now());
    const tasks=structuredClone(s?.tasks||[]),completed=s?.completedDay===now?(s.completed===null?null:structuredClone(s.completed||[])):null;
    for(const q of this.state.queue.filter(activeState)){
      const pending={state:q.state,label:q.label,action:q.type};
      if(q.type==='item_add'){
        tasks.push({id:q.temp_id,content:q.args.content,project_id:q.args.project_id||'',
          due:q.args.due||null,_pending:pending});
      }else{
        const task=tasks.find(t=>taskId(t)===q.args.id)||(completed||[]).find(t=>taskId(t)===q.args.id);
        if(task){task._pending=pending;if(q.type==='item_update')task.due={...task.due,...q.args.due};}
      }
    }
    return {projects:s?.projects||[],sections:s?.sections||[],tasks,completed,syncedAt:s?.syncedAt||'',
      hasCache:!!s,canWork:this.hasAccount(),status,message,queue:this.queueInfo()};
  }
  assertCanWork(){if(!this.hasAccount())throw Error('Connect Todoist first.')}
  validateId(id){if(typeof id!=='string'||!id.trim()||id.length>128)throw Error('Invalid task ID.');return id}
  findTask(id,complete=false){return (complete?(this.state.snapshot?.completed||[]):(this.state.snapshot?.tasks||[])).find(t=>taskId(t)===id)}
  assertNotPending(id){if(this.state.queue.some(q=>q.args.id===id||q.temp_id===id))throw Error('This task already has a pending change. Sync or review it first.')}
  entry(type,args,label,extra={}){
    return {uuid:randomUUID(),type,args,label:String(label).slice(0,500),createdAt:this.now().toISOString(),state:'queued',...extra};
  }
  append(entries){
    if(this.state.queue.length+entries.length>200)throw Error('Offline queue is full. Sync or review changes first.');
    this.persist({...this.state,queue:[...this.state.queue,...entries]});
  }
  task({action,id,content,due,project}){
    this.assertCanWork();
    if(action==='add'){
      const value=typeof content==='string'?content.trim():'';
      if(!value||value.length>500)throw Error('Enter a task (up to 500 characters).');
      const args={content:value};if(due){if(!validDate(due))throw Error('Choose a valid date.');args.due={date:due}}
      if(project){if(typeof project!=='string'||project.length>128||!this.state.snapshot?.projects.some(p=>String(p.id)===project))throw Error('Unknown project.');args.project_id=project;}
      const q=this.entry('item_add',args,'Add · '+value,{temp_id:randomUUID()});this.append([q]);return {queued:true};
    }
    if(action!=='close'&&action!=='reopen')throw Error('Unknown task action');
    id=this.validateId(id);this.assertNotPending(id);
    const task=this.findTask(id,action==='reopen');
    if(!task)throw Error('Task is not in the current cache. Sync first.');
    const type=action==='reopen'?'item_uncomplete':'item_close';
    const q=this.entry(type,{id},(action==='close'?'Complete · ':'Reopen · ')+task.content,{expectedDue:dueSignature(task),recurring:!!task.due?.is_recurring});
    this.append([q]);return {queued:true};
  }
  reschedule(ids,date){
    this.assertCanWork();if(!validDate(date))throw Error('Choose a valid calendar date.');
    if(!Array.isArray(ids)||ids.length<1||ids.length>MAX_SELECTION)throw Error('Select 1 to 100 active tasks.');
    const entries=[],failed=[],queued=[];
    for(const id of new Set(ids)){
      try{
        this.validateId(id);this.assertNotPending(id);const t=this.findTask(id);
        if(!t)throw Error('Task is no longer active in the cache.');
        const due=newDue(t.due,date);entries.push(this.entry('item_update',{id,due},'Reschedule · '+t.content+' → '+date,{expectedDue:dueSignature(t)}));queued.push(id);
      }catch(e){failed.push({id,message:errorText(e)})}
    }
    this.append(entries);return {queued,succeeded:[],uncertain:[],failed};
  }
  dismiss(uuid){
    const q=this.state.queue.find(q=>q.uuid===uuid);
    if(!q)return;
    if(q.state==='attempted'||q.state==='confirmed')throw Error('This change may have reached Todoist. Sync or review before removing.');
    this.persist({...this.state,queue:this.state.queue.filter(q=>q.uuid!==uuid)});
  }
  async sync(token,onConfirmed=()=>{}){
    if(!token)return this.view('offline','Reconnect Todoist to sync saved tasks.');
    this.bind(token);
    let fresh;
    try{fresh=await fetchSnapshot(token,this.fetcher,this.now())}
    catch(e){return this.view('offline',errorText(e))}
    // A fresh read includes confirmed changes from previous runs.
    this.persist({...this.state,snapshot:fresh,queue:this.state.queue.filter(q=>q.state!=='confirmed')});
    const commands=[],byId=new Map(fresh.tasks.map(t=>[taskId(t),t])),queue=structuredClone(this.state.queue);
    for(const q of queue){
      if(!activeState(q))continue;
      const task=byId.get(q.args.id), attempted=!!q.attemptedAt;
      const fail=m=>{q.state='failed';q.message=m};
      if(attempted&&this.now().getTime()-Date.parse(q.attemptedAt)>=maxRetryAge){fail('Retry window expired. Check Todoist before dismissing.');continue}
      if(q.type!=='item_add'){
        if(q.type==='item_uncomplete'&&task){q.state='confirmed';continue}
        if(q.type!=='item_uncomplete'&&!task){fail(attempted?'Task no longer active; the earlier change may have succeeded. Check Todoist.':'Task is no longer active.');continue}
        if(task&&q.expectedDue!==dueSignature(task)&&(q.type==='item_update'||q.recurring)){
          fail('The task schedule changed on another device or in a previous attempt. Check Todoist before retrying.');continue;
        }
      }else if(q.args.project_id&&!fresh.projects.some(p=>String(p.id)===q.args.project_id)){
        fail('The selected project no longer exists.');continue;
      }
      q.state='attempted';q.attemptedAt=q.attemptedAt||this.now().toISOString();
      const {uuid,type,args,temp_id}=q;commands.push({uuid,type,args,...(temp_id?{temp_id}:{})});
    }
    this.persist({...this.state,queue});
    if(!commands.length){
      this.persist({...this.state,queue:queue.filter(q=>q.state!=='confirmed')});
      return this.view('online');
    }
    let response;
    try{response=await sendCommands(token,commands,this.fetcher)}catch(e){
      if(e.status>=400&&e.status<500&&![401,408,425,429].includes(e.status)){
        for(const q of queue.filter(q=>commands.some(c=>c.uuid===q.uuid))){q.state='failed';q.message=errorText(e);}
        this.persist({...this.state,queue});
        return this.view('online','Some changes need review.');
      }
      return this.view('offline','Changes saved. '+errorText(e));
    }
    for(const q of queue){
      if(!commands.some(c=>c.uuid===q.uuid))continue;
      const status=response?.sync_status?.[q.uuid];
      if(status==='ok'){q.state='confirmed';q.message='Confirmed by Todoist';onConfirmed(q)}
      else if(status&&typeof status==='object'){
        const code=Number(status.http_code||400);
        if(code>=500||[408,425,429].includes(code)){q.message='Temporary server error; will retry.'}
        else{q.state='failed';q.message=String(status.error||status.error_tag||'Todoist rejected the change').slice(0,160)}
      }else q.message='Result not confirmed; will retry safely.';
    }
    this.persist({...this.state,queue});
    try{
      fresh=await fetchSnapshot(token,this.fetcher,this.now());
      this.persist({...this.state,snapshot:fresh,queue:queue.filter(q=>q.state!=='confirmed')});
      return this.view('online');
    }catch(e){return this.view('offline','Changes sent; refresh pending. '+errorText(e))}
  }
}
module.exports={OfflineStore,fetchSnapshot,sendCommands,dueSignature,maxRetryAge};
