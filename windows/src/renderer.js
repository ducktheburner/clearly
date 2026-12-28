'use strict';
const api=window.clearly,$=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const fmt=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
let prefs={name:'USER',project:'',connected:false},tasks=[],projects=[],sections=[],completed=[],localDone=[],completionKnown=true,focusId='',busy=false,mutation=false,lastSync='',mode='pomo',focusM=50,breakM=10,phase='focus',timer={left:3000,end:0},sessionSpent=0,focusTotal=0,toastHandle;
function emptyState(){projects=[];sections=[];tasks=[];completed=[];localDone=[];completionKnown=true;focusId='';lastSync='';}
function notice(msg){$('toast').textContent=String(msg?.message||msg);$('toast').style.display='block';clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').style.display='none',4800)}
function run(fn){return async(...args)=>{try{await fn(...args)}catch(e){notice(e)}}}
function scoped(list){return prefs.project&&prefs.connected?list.filter(t=>t.project_id===prefs.project):list}
function title(t){const parent=tasks.find(p=>p.id===t.parent_id);return parent?`${parent.content} · ${t.content}`:t.content}
function subject(t){return sections.find(s=>s.id===t.section_id)?.name||projects.find(p=>p.id===t.project_id)?.name||'Inbox'}
function todayTasks(){return scoped(tasks).filter(t=>t.due?.date&&t.due.date.slice(0,10)<=day()).sort((a,b)=>a.due.date.localeCompare(b.due.date))}
function upcoming(){return scoped(tasks).filter(t=>t.due?.date?.slice(0,10)>day()).sort((a,b)=>a.due.date.localeCompare(b.due.date))}
function doneTasks(){return scoped(completed).filter(t=>t.due?.date?.slice(0,10)<=day()||!t.due?.date)}
function setFocus(t){if(timer.end||sessionSpent){notice('Reset or finish the current timer before changing tasks.');return}focusId=t.id;render()}
function taskRow(t,kind='today'){const row=make('div','task-row'+(kind==='done'?' completed':''));if(kind==='upcoming'){const d=new Date(t.due.date.slice(0,10)+'T12:00:00');const date=make('div','date');date.append(make('small','',d.toLocaleDateString('en',{month:'short'})),make('b','',d.getDate()));row.append(date)}else{const check=make('input');check.type='checkbox';check.checked=kind==='done';check.setAttribute('aria-label',(check.checked?'Reopen ':'Complete ')+title(t));check.onchange=run(async()=>{check.disabled=true;try{await changeTask(t,kind==='done'?'reopen':'close')}finally{check.disabled=false;check.checked=kind==='done'}});row.append(check)}const label=make('button','task-content'+(focusId===t.id?' chosen':''),title(t));if(kind==='upcoming'||kind==='all')label.append(make('small','',`${subject(t)}${kind==='all'?' · '+(t.due?.date?.slice(0,10)||'No date'):''}`));else if(t.due?.date?.slice(0,10)<day())label.append(make('small','overdue','Overdue · '+t.due.date.slice(0,10)));label.onclick=()=>setFocus(t);row.append(label);if(kind==='today')row.append(make('span','subject',subject(t)));if(kind!=='done'){const edit=make('button','','⋯');edit.title='Reschedule';edit.setAttribute('aria-label','Reschedule '+title(t));edit.onclick=()=>openSchedule(t);row.append(edit)}return row}
function fill(id,items,kind,empty){const el=$(id);el.replaceChildren();if(!items.length)el.append(make('p','empty',empty));else items.forEach(t=>el.append(taskRow(t,kind)))}
function render(){const now=new Date();const greet=now.getHours()<12?'Good morning':now.getHours()<17?'Good afternoon':'Good evening';$('greeting').replaceChildren(document.createTextNode(greet+', '),make('em','',prefs.name||'USER'));$('connection').textContent=prefs.connected?'Connected to Todoist':'Not connected';$('bulkSchedule').hidden=!prefs.connected;const todays=todayTasks();if(!tasks.some(t=>t.id===focusId)&&!timer.end&&!sessionSpent)focusId=todays[0]?.id||'';const t=tasks.find(t=>t.id===focusId);$('focusTitle').textContent=t?title(t):'Choose a task';$('focusSub').textContent=t?subject(t):'Select a task from your list';$('focusTitle').title=$('focusTitle').textContent;$('focusSub').title=$('focusSub').textContent;$('scope').textContent=prefs.connected?(projects.find(p=>p.id===prefs.project)?.name||'All projects'):'Connect Todoist in Settings';fill('taskList',todays,'today','No tasks due today.');doneTasks().forEach(t=>$('taskList').append(taskRow(t,'done')));fill('upcomingList',upcoming().slice(0,6),'upcoming','Nothing scheduled.');const done=completionKnown?doneTasks().length:localDone.length;const total=todays.length+done;const p=total?Math.round(done/total*100):0;$('percent').textContent=p+'%';$('progressRing').style.setProperty('--progress',p*3.6+'deg');$('progressBar').value=p;$('doneText').textContent=`${done} of ${total} tasks completed${completionKnown?'':' (local only)'}`;$('focusLogged').textContent=`${Math.floor(focusTotal/60)} min focused today`;$('syncNote').textContent=lastSync;$('project').replaceChildren(new Option('All projects',''),...projects.map(p=>new Option(p.name,p.id)));$('project').value=prefs.project;if($('allDialog').open)fill('allList',scoped(tasks),'all','No active tasks');tick();}
async function sync(){if(!prefs.connected||busy||mutation)return false;busy=true;$('sync').disabled=true;$('syncNote').textContent='Syncing…';try{const r=await api.sync();projects=r.projects;sections=r.sections;tasks=r.tasks;completed=r.completed||[];localDone=r.localDone;completionKnown=r.completed!==null;lastSync='Synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});render();return true}catch(e){lastSync='Sync failed — displayed tasks may be stale';$('syncNote').textContent=lastSync;notice(e);return false}finally{busy=false;$('sync').disabled=false}}
async function changeTask(t,action){if(mutation||busy)throw Error('Sync in progress. Try again.');mutation=true;try{if(prefs.connected){await api.task({action,id:t.id});}else throw Error('Connect Todoist first')}finally{mutation=false}if(prefs.connected)await sync()}
function openTask(){$('content').value='';$('due').value=day();$('taskDialog').showModal()}
$('saveTask').onclick=run(async()=>{
  const due=$('due').value,content=$('content').value.trim();
  if(!content)throw Error('Enter a task');
  if(mutation||busy)throw Error('Sync in progress');
  mutation=true;
  try{if(!prefs.connected)throw Error('Connect Todoist first');await api.task({action:'add',content,due,project:prefs.project});$('taskDialog').close()}finally{mutation=false}
  if(prefs.connected)await sync();
});
let scheduleIds=new Set(),singleSchedule=false,scheduleBusy=false;
function scheduleCandidates(){
  const now=day(),filter=$('scheduleFilter').value||'all',q=String($('scheduleSearch').value||'').trim().toLowerCase();
  return scoped(tasks).filter(t=>{
    const d=t.due?.date?.slice(0,10)||'';
    if(filter==='today'&&(!d||d>now))return false;
    if(filter==='overdue'&&(!d||d>=now))return false;
    if(filter==='upcoming'&&(!d||d<=now))return false;
    if(filter==='undated'&&d)return false;
    return !q||(title(t)+' '+subject(t)).toLowerCase().includes(q);
  });
}
function updateScheduleSummary(){
  const n=scheduleIds.size,date=$('scheduleDate').value;
  $('selectedCount').textContent=n+' selected (max 100)';
  $('scheduleSummary').textContent=n&&date?'Move '+n+' task'+(n===1?'':'s')+' to '+date+'. This changes the due date in Todoist.':'Select tasks and a new due date.';
  $('applySchedule').disabled=scheduleBusy||n===0||!date;
  $('applySchedule').textContent=scheduleBusy?'Rescheduling…':'Reschedule'+(n?' '+n+' task'+(n===1?'':'s'):'');
}
function renderScheduleList(){
  const list=$('scheduleList');list.replaceChildren();
  const visible=scheduleCandidates();
  if(!visible.length)list.append(make('p','empty','No matching active tasks.'));
  for(const t of visible){
    const row=make('label','schedule-row'),check=make('input'),description=make('span','',title(t));
    check.type='checkbox';check.checked=scheduleIds.has(String(t.id));check.disabled=scheduleBusy;
    check.setAttribute('aria-label','Select '+title(t)+' for rescheduling');
    description.append(make('small','',subject(t)+' · '+(t.due?.date?.slice(0,10)||'No date')+(t.due?.is_recurring?' · Repeating':'')));
    check.onchange=()=>{const id=String(t.id);if(check.checked){if(scheduleIds.size>=100){check.checked=false;return;}scheduleIds.add(id);}else scheduleIds.delete(id);updateScheduleSummary()};
    row.append(check,description);list.append(row);
  }
  updateScheduleSummary();
}
function openSchedule(task){
  if(!prefs.connected){$('settingsBtn').click();return;}
  if(scheduleBusy)return;
  singleSchedule=!!task;scheduleIds=new Set(task?[String(task.id)]:[]);
  $('scheduleTitle').textContent=task?'Reschedule task':'Reschedule tasks';
  $('scheduleSelection').hidden=singleSchedule;$('singleScheduleName').hidden=!singleSchedule;
  $('singleScheduleName').textContent=task?title(task):'';
  $('scheduleFilter').value='all';$('scheduleSearch').value='';
  $('scheduleDate').value=task?.due?.date?.slice(0,10)||day();
  $('scheduleResult').textContent='';
  if(!singleSchedule)renderScheduleList();
  updateScheduleSummary();$('scheduleDialog').showModal();
}
function lockSchedule(locked){
  scheduleBusy=locked;
  for(const id of ['closeSchedule','scheduleFilter','scheduleSearch','selectVisible','clearSelection','scheduleDate'])$(id).disabled=locked;
  all('[data-date-offset]').forEach(b=>b.disabled=locked);
  if(!singleSchedule)renderScheduleList();
  updateScheduleSummary();
}
$('bulkSchedule').onclick=()=>openSchedule();
$('scheduleFilter').onchange=renderScheduleList;$('scheduleSearch').oninput=renderScheduleList;
$('selectVisible').onclick=()=>{for(const t of scheduleCandidates()){if(scheduleIds.size>=100)break;scheduleIds.add(String(t.id));}renderScheduleList()};
$('clearSelection').onclick=()=>{scheduleIds.clear();renderScheduleList()};
all('[data-date-offset]').forEach(b=>b.onclick=()=>{$('scheduleDate').value=shift(Number(b.dataset.dateOffset));updateScheduleSummary()});
$('scheduleDate').oninput=updateScheduleSummary;
$('closeSchedule').onclick=()=>{if(!scheduleBusy)$('scheduleDialog').close()};
$('scheduleDialog').addEventListener('cancel',e=>{if(scheduleBusy)e.preventDefault()});
$('applySchedule').onclick=async()=>{
  if(scheduleBusy)return;
  const ids=[...scheduleIds],date=$('scheduleDate').value;
  if(!ids.length||!date)return;
  if(mutation||busy){$('scheduleResult').textContent='Sync in progress. Try again in a moment.';return;}
  const names=new Map(tasks.map(t=>[String(t.id),title(t)]));
  $('scheduleResult').textContent='Updating Todoist…';mutation=true;lockSchedule(true);
  let result;
  try{result=await api.reschedule({ids,date});}
  catch(e){$('scheduleResult').textContent=String(e?.message||e);return;}
  finally{mutation=false;if(!result)lockSchedule(false);}
  for(const id of [...result.succeeded,...result.uncertain])scheduleIds.delete(id);
  const refreshed=await sync();
  const rejected=result.failed.map(x=>(names.get(x.id)||x.id)+': '+x.message);
  const uncertain=result.uncertain.length;
  const text=result.succeeded.length+' rescheduled'+(result.failed.length?' · '+result.failed.length+' failed':'')+(uncertain?' · '+uncertain+' unconfirmed':'')+'.';
  if(result.failed.length||uncertain||!refreshed){
    $('scheduleResult').textContent=[text,...rejected,uncertain?'Some results were not confirmed. Check the refreshed dates in Todoist before trying again.':'',!refreshed?'Task refresh failed; use Sync before retrying.':''].filter(Boolean).join('\n');
    if(!refreshed)scheduleIds.clear();
    lockSchedule(false);
  }else{
    lockSchedule(false);$('scheduleDialog').close();notice(text);
  }
};
function left(){return Math.max(0,timer.end?Math.ceil((timer.end-Date.now())/1000):timer.left)}
function length(){return (phase==='focus'?focusM:breakM)*60}
let finishing=false;function tick(){const remaining=left(),running=!!timer.end;$('timerText').textContent=fmt(remaining).padStart(5,'0');$('timerRing').style.setProperty('--angle',(length()?remaining/length()*360:0)+'deg');$('phaseText').textContent=phase==='focus'?'Focus session':'Break';$('start').textContent=running?'Pause':remaining===length()?(phase==='focus'?'Start focus':'Start break'):'Resume';if(running&&remaining===0&&!finishing){finishing=true;timer.end=0;timer.left=0;run(async()=>{try{if(phase==='focus'){sessionSpent=focusM*60;focusTotal=await api['log-focus'](sessionSpent);$('focusLogged').textContent=`${Math.floor(focusTotal/60)} min focused today`;await api.notify('Focus session complete. Time for a break.');phase=breakM?'break':'focus'}else{await api.notify('Break complete. Ready when you are.');phase='focus'}}finally{sessionSpent=0;timer={left:length(),end:0};finishing=false;tick()}})()}}
$('start').onclick=()=>{if(finishing)return;if(timer.end){timer.left=left();timer.end=0;sessionSpent=phase==='focus'?length()-timer.left:0}else{timer.end=Date.now()+timer.left*1000}tick()};
function reset(){if(finishing)return;phase='focus';sessionSpent=0;timer={left:focusM*60,end:0};tick()}
$('reset').onclick=()=>{if(timer.end&&!confirm('Reset this session?'))return;reset()};
function selectMode(m,f,b){if(timer.end&&!confirm('Change mode and reset the current session?'))return;mode=m;focusM=f;breakM=b;all('[data-mode]').forEach(x=>x.classList.toggle('selected',x.dataset.mode===m));reset()}
all('[data-mode]').forEach(b=>b.onclick=()=>{const m=b.dataset.mode;if(m==='custom')$('customDialog').showModal();else selectMode(m,m==='pomo'?50:90,m==='pomo'?10:15)});
$('applyCustom').onclick=()=>{const f=Number($('customFocus').value),b=Number($('customBreak').value);if(!Number.isInteger(f)||f<1||f>180||!Number.isInteger(b)||b<0||b>60){notice('Choose valid focus and break times');return}selectMode('custom',f,b);$('customDialog').close()};
$('settingsBtn').onclick=()=>{$('name').value=prefs.name;$('top').checked=prefs.top;$('settingsNote').textContent=prefs.connected?'Todoist connected':'Not connected';$('settingsDialog').showModal()};
$('saveSettings').onclick=run(async()=>{prefs=await api.settings({name:$('name').value,top:$('top').checked,project:$('project').value});$('settingsDialog').close();render();await sync()});
$('connect').onclick=run(async()=>{const b=$('connect');b.disabled=true;try{const r=await api.connect($('token').value);$('token').value='';prefs=r.prefs;projects=r.projects;tasks=[];completed=[];focusId='';reset();render();await sync();$('settingsNote').textContent=r.secure?'Connected. Token encrypted locally.':'Connected for this session only (no secure keyring).'}finally{b.disabled=false}});
$('disconnect').onclick=run(async()=>{prefs=await api.disconnect();reset();emptyState();render();$('settingsNote').textContent='Disconnected — no tasks displayed.'});
$('sync').onclick=run(async()=>{if(!prefs.connected){$('settingsBtn').click();return}await sync()});$('add').onclick=()=>prefs.connected?openTask():$('settingsBtn').click();$('viewAll').onclick=()=>{fill('allList',scoped(tasks),'all','No active tasks');$('allDialog').showModal()};

$('tokenLink').onclick=run(()=>api.open('token'));let currentWindow={fullscreen:false,maximized:false};
function updateWindowState(state){
  if(!state)return;currentWindow=state;
  document.body.classList.toggle('fullscreen',!!state.fullscreen);
  document.body.classList.toggle('maximized',!!state.maximized);
  $('fullscreenBtn').setAttribute('aria-pressed',String(!!state.fullscreen));
  $('fullscreenBtn').setAttribute('aria-label',state.fullscreen?'Exit full screen':'Full screen');
  $('fullscreenBtn').title=state.fullscreen?'Exit full screen (F11 or Esc)':'Full screen (F11)';
  $('maximizeBtn').setAttribute('aria-label',state.maximized?'Restore window':'Maximize');
  $('maximizeBtn').title=state.maximized?'Restore window':'Maximize';
}
all('[data-window]').forEach(b=>b.onclick=run(async()=>updateWindowState(await api.window(b.dataset.window))));
api.onWindowState(updateWindowState);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&currentWindow.fullscreen&&!document.querySelector('dialog[open]')){e.preventDefault();run(async()=>updateWindowState(await api.window('exit-fullscreen')))();}});

// Local Todoist service mark.
function logo(cls,svg){all(cls).forEach(e=>{e.innerHTML=svg})}
logo('.todo','<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="currentColor"/><path d="m4 6 5 3 11-6M4 11l5 3 11-6M4 16l5 3 11-6" stroke="white" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>');
function clock(){const d=new Date();$('clock').textContent=d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'  ·  '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
(async()=>{prefs=await api.prefs();if(prefs.desktop?.niri){document.body.classList.add('niri');$('floatWindow').hidden=false;document.querySelector('[data-window=min]').hidden=true;$('topSetting').hidden=true;$('niriNote').hidden=false;}updateWindowState(await api.window('state'));focusTotal=prefs.focusSeconds?.[day()]||0;if(!prefs.connected)emptyState();render();clock();await sync();setInterval(()=>{tick();clock()},500);setInterval(sync,45000);})().catch(notice);
