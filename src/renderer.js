'use strict';
const api=window.clearly,$=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=n=>{const d=new Date();d.setDate(d.getDate()+n);return day(d)};
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const fmt=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
let prefs={name:'USER',project:'',connected:false},tasks=[],projects=[],sections=[],completed=[],localDone=[],completionKnown=true,focusId='',busy=false,mutation=false,lastSync='',offlineData={canWork:false,queue:[],status:'cached'},mode='pomo',focusM=50,breakM=10,phase='focus',timer={left:3000,end:0},sessionSpent=0,focusTotal=0,toastHandle;
function emptyState(){projects=[];sections=[];tasks=[];completed=[];localDone=[];completionKnown=true;focusId='';lastSync='';offlineData={canWork:false,queue:[],status:'cached'};}
const canWork=()=>!!(prefs.connected||prefs.cached||offlineData.canWork);
function notice(msg){$('toast').textContent=String(msg?.message||msg);$('toast').style.display='block';clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').style.display='none',4800)}
function run(fn){return async(...args)=>{try{await fn(...args)}catch(e){notice(e)}}}
function scoped(list){return prefs.project&&canWork()?list.filter(t=>t.project_id===prefs.project):list}
function title(t){const parent=tasks.find(p=>p.id===t.parent_id);return parent?`${parent.content} · ${t.content}`:t.content}
function subject(t){return sections.find(s=>s.id===t.section_id)?.name||projects.find(p=>p.id===t.project_id)?.name||'Inbox'}
function todayTasks(){return scoped(tasks).filter(t=>t.due?.date&&t.due.date.slice(0,10)<=day()).sort((a,b)=>a.due.date.localeCompare(b.due.date))}
function upcoming(){return scoped(tasks).filter(t=>t.due?.date?.slice(0,10)>day()).sort((a,b)=>a.due.date.localeCompare(b.due.date))}
function doneTasks(){return scoped(completed).filter(t=>t.due?.date?.slice(0,10)<=day()||!t.due?.date)}
function setFocus(t){if(timer.end||sessionSpent){notice('Reset or finish the current timer before changing tasks.');return}focusId=t.id;render()}
function taskRow(t,kind='today'){
  const row=make('div','task-row'+(kind==='done'?' completed':''));
  if(kind==='upcoming'){
    const d=new Date(t.due.date.slice(0,10)+'T12:00:00'),date=make('div','date');
    date.append(make('small','',d.toLocaleDateString('en',{month:'short'})),make('b','',d.getDate()));row.append(date);
  }else{
    const check=make('input');check.type='checkbox';check.checked=kind==='done';check.disabled=!!t._pending;
    check.setAttribute('aria-label',(check.checked?'Reopen ':'Complete ')+title(t));
    check.onchange=run(async()=>{check.disabled=true;try{await changeTask(t,kind==='done'?'reopen':'close')}finally{check.disabled=!!t._pending;check.checked=kind==='done'}});row.append(check);
  }
  const label=make('button','task-content'+(focusId===t.id?' chosen':''),title(t));
  if(kind==='upcoming'||kind==='all'||kind==='calendar')label.append(make('small','',subject(t)+(kind==='all'?' · '+(t.due?.date?.slice(0,10)||'No date'):'')));
  else if(t.due?.date?.slice(0,10)<day())label.append(make('small','overdue','Overdue · '+t.due.date.slice(0,10)));
  if(t._pending)label.append(make('small','pending-task',t._pending.state==='confirmed'?'Confirmed · refreshing':'Pending sync'));
  label.onclick=()=>setFocus(t);row.append(label);
  if(kind==='today')row.append(make('span','subject',subject(t)));
  if(kind!=='done'){const edit=make('button','','⋯');edit.title='Reschedule';edit.disabled=!!t._pending;edit.setAttribute('aria-label','Reschedule '+title(t));edit.onclick=()=>openSchedule(t);row.append(edit)}
  return row;
}
function fill(id,items,kind,empty){const el=$(id);el.replaceChildren();if(!items.length)el.append(make('p','empty',empty));else items.forEach(t=>el.append(taskRow(t,kind)))}
function render(){const now=new Date();const greet=now.getHours()<12?'Good morning':now.getHours()<17?'Good afternoon':'Good evening';$('greeting').replaceChildren(document.createTextNode(greet+', '),make('em','',prefs.name||'USER'));$('connection').textContent=prefs.connected?(offlineData.status==='offline'?'Todoist · offline':'Connected to Todoist'):canWork()?'Saved Todoist data':'Not connected';$('bulkSchedule').hidden=!canWork();const todays=todayTasks();if(!tasks.some(t=>t.id===focusId)&&!timer.end&&!sessionSpent)focusId=todays[0]?.id||'';const t=tasks.find(t=>t.id===focusId);$('focusTitle').textContent=t?title(t):'Choose a task';$('focusSub').textContent=t?subject(t):'Select a task from your list';$('focusTitle').title=$('focusTitle').textContent;$('focusSub').title=$('focusSub').textContent;$('scope').textContent=canWork()?(projects.find(p=>p.id===prefs.project)?.name||'All projects'):'Connect Todoist in Settings';fill('taskList',todays,'today','No tasks due today.');doneTasks().forEach(t=>$('taskList').append(taskRow(t,'done')));fill('upcomingList',upcoming().slice(0,6),'upcoming','Nothing scheduled.');const done=completionKnown?doneTasks().length:localDone.length;const total=todays.length+done;const p=total?Math.round(done/total*100):0;$('percent').textContent=p+'%';$('progressRing').style.setProperty('--progress',p*3.6+'deg');$('progressBar').value=p;$('doneText').textContent=`${done} of ${total} tasks completed${completionKnown?'':' (local only)'}`;$('focusLogged').textContent=`${Math.floor(focusTotal/60)} min focused today`;$('syncNote').textContent=lastSync;const selectedProject=$('settingsDialog').open?$('project').value:prefs.project;$('project').replaceChildren(new Option('All projects',''),...projects.map(p=>new Option(p.name,p.id)));$('project').value=projects.some(p=>p.id===selectedProject)?selectedProject:(prefs.project||'');if($('allDialog').open)fill('allList',scoped(tasks),'all','No active tasks');renderQueue();if(currentView==='calendar')renderCalendar();tick();}
function applyData(r){
  if(!r)return;projects=r.projects||[];sections=r.sections||[];tasks=r.tasks||[];completed=r.completed||[];localDone=r.localDone||[];completionKnown=r.completed!==null;
  offlineData={...offlineData,...r};
  const date=r.syncedAt?new Date(r.syncedAt):null;
  const when=date&&!Number.isNaN(date.getTime())?date.toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  if(r.status==='offline'||r.status==='cached'){
    lastSync=r.hasCache?'Saved data · '+(when||'not synced'):'No saved tasks yet';
    if(r.status==='offline')lastSync='Offline · '+lastSync;
    if(r.message)lastSync+=' — '+r.message;
  }else lastSync='Synced '+(when||new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
  render();
}
async function sync(){
  if(!canWork()||busy||mutation)return false;
  busy=true;$('sync').disabled=true;$('queueSync').disabled=true;$('syncNote').textContent='Syncing…';
  try{const r=await api.sync();applyData(r);return !r.status||r.status==='online'}
  catch(e){lastSync='Sync failed — saved tasks retained';$('syncNote').textContent=lastSync;notice(e);return false}
  finally{busy=false;$('sync').disabled=false;$('queueSync').disabled=false}
}
async function changeTask(t,action){
  if(mutation||busy)throw Error('Sync in progress. Try again.');mutation=true;
  try{if(!canWork())throw Error('Connect Todoist first');await api.task({action,id:String(t.id)});if(api.cached)applyData(await api.cached())}
  finally{mutation=false}
  await sync();
}
function openTask(date=day()){$('content').value='';$('due').value=typeof date==='string'?date:day();$('taskDialog').showModal()}
$('saveTask').onclick=run(async()=>{
  const due=$('due').value,content=$('content').value.trim();
  if(!content)throw Error('Enter a task');
  if(mutation||busy)throw Error('Sync in progress');
  mutation=true;
  try{if(!canWork())throw Error('Connect Todoist first');await api.task({action:'add',content,due,project:prefs.project});if(api.cached)applyData(await api.cached());$('taskDialog').close()}finally{mutation=false}
  if(canWork())await sync();
});
let scheduleIds=new Set(),singleSchedule=false,scheduleBusy=false;
function scheduleCandidates(){
  const now=day(),filter=$('scheduleFilter').value||'all',q=String($('scheduleSearch').value||'').trim().toLowerCase();
  return scoped(tasks).filter(t=>{
    if(t._pending)return false;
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
  $('scheduleSummary').textContent=n&&date?'Move '+n+' task'+(n===1?'':'s')+' to '+date+'. Changes sync to Todoist when connected.':'Select tasks and a new due date.';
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
  if(!canWork()){$('settingsBtn').click();return;}
  if(task?._pending){notice('This task has a pending change. Sync first.');return;}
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
  for(const id of [...result.succeeded,...result.uncertain,...(result.queued||[])])scheduleIds.delete(id);
  if(result.queued?.length&&api.cached)applyData(await api.cached());
  const refreshed=await sync();
  const rejected=result.failed.map(x=>(names.get(x.id)||x.id)+': '+x.message);
  const uncertain=result.uncertain.length;
  const text=result.queued?.length?result.queued.length+' changes saved for sync. Review Pending changes for any errors.':result.succeeded.length+' rescheduled'+(result.failed.length?' · '+result.failed.length+' failed':'')+(uncertain?' · '+uncertain+' unconfirmed':'')+'.';
  if(result.failed.length||uncertain||(!refreshed&&!result.queued?.length)){
    $('scheduleResult').textContent=[text,...rejected,uncertain?'Some results were not confirmed. Check the refreshed dates in Todoist before trying again.':'',!refreshed&&!result.queued?.length?'Task refresh failed; use Sync before retrying.':''].filter(Boolean).join('\n');
    if(!refreshed)scheduleIds.clear();
    lockSchedule(false);
  }else{
    lockSchedule(false);$('scheduleDialog').close();notice(text);
  }
};
function left(){return Math.max(0,timer.end?Math.ceil((timer.end-Date.now())/1000):timer.left)}
function length(){return (phase==='focus'?focusM:breakM)*60}
let previousTrayLabel='',finishing=false;function tick(){const remaining=left(),running=!!timer.end;$('timerText').textContent=fmt(remaining).padStart(5,'0');$('timerRing').style.setProperty('--angle',(length()?remaining/length()*360:0)+'deg');$('phaseText').textContent=phase==='focus'?'Focus session':'Break';$('start').textContent=running?'Pause':remaining===length()?(phase==='focus'?'Start focus':'Start break'):'Resume';const label=running?(phase==='focus'?'Focus ':'Break ')+fmt(remaining):'Ready';if(label!==previousTrayLabel){previousTrayLabel=label;api['timer-status']?.({label}).catch(()=>{});}if(running&&remaining===0&&!finishing){finishing=true;timer.end=0;timer.left=0;run(async()=>{try{if(phase==='focus'){sessionSpent=focusM*60;focusTotal=await api['log-focus'](sessionSpent);$('focusLogged').textContent=`${Math.floor(focusTotal/60)} min focused today`;await api.notify('Focus session complete. Time for a break.');phase=breakM?'break':'focus'}else{await api.notify('Break complete. Ready when you are.');phase='focus'}}finally{sessionSpent=0;timer={left:length(),end:0};finishing=false;tick()}})()}}
$('start').onclick=()=>{if(finishing)return;if(timer.end){timer.left=left();timer.end=0;sessionSpent=phase==='focus'?length()-timer.left:0}else{timer.end=Date.now()+timer.left*1000}tick()};
function reset(){if(finishing)return;phase='focus';sessionSpent=0;timer={left:focusM*60,end:0};tick()}
$('reset').onclick=()=>{if(timer.end&&!confirm('Reset this session?'))return;reset()};
function selectMode(m,f,b){if(timer.end&&!confirm('Change mode and reset the current session?'))return;mode=m;focusM=f;breakM=b;all('[data-mode]').forEach(x=>{const selected=x.dataset.mode===m;x.classList.toggle('selected',selected);x.setAttribute('aria-pressed',String(selected))});reset()}
all('[data-mode]').forEach(b=>b.onclick=()=>{const m=b.dataset.mode;if(m==='custom')$('customDialog').showModal();else selectMode(m,m==='pomo'?50:90,m==='pomo'?10:15)});
$('applyCustom').onclick=()=>{const f=Number($('customFocus').value),b=Number($('customBreak').value);if(!Number.isInteger(f)||f<1||f>180||!Number.isInteger(b)||b<0||b>60){notice('Choose valid focus and break times');return}selectMode('custom',f,b);$('customDialog').close()};
$('settingsBtn').onclick=()=>{
  $('name').value=prefs.name;$('top').checked=prefs.top;$('uiScale').value=String(prefs.zoom||100);
  $('trayEnabled').checked=prefs.trayEnabled!==false;$('closeToTray').checked=!!prefs.closeToTray;
  $('closeToTray').disabled=!$('trayEnabled').checked;
  $('settingsNote').textContent=prefs.connected?'Todoist connected':canWork()?'Cached tasks available. Reconnect to sync.':'Not connected';
  $('settingsDialog').showModal();
};
$('trayEnabled').onchange=()=>{$('closeToTray').disabled=!$('trayEnabled').checked;if(!$('trayEnabled').checked)$('closeToTray').checked=false};
$('saveSettings').onclick=run(async()=>{
  prefs=await api.settings({name:$('name').value,top:$('top').checked,project:$('project').value,zoom:Number($('uiScale').value),trayEnabled:$('trayEnabled').checked,closeToTray:$('closeToTray').checked});
  $('settingsDialog').close();applyDashboard();render();await sync();
});
$('connect').onclick=run(async()=>{
  if(busy||mutation)throw Error('Sync in progress. Try again.');
  const b=$('connect');b.disabled=true;mutation=true;
  try{const r=await api.connect($('token').value);$('token').value='';emptyState();prefs=r.prefs;projects=r.projects;reset();
    if(api.cached)applyData(await api.cached());else render();
    $('settingsNote').textContent=r.secure?'Connected. Token encrypted locally.':'Connected for this session only (no secure keyring). Cached tasks remain local.';
  }finally{b.disabled=false;mutation=false}
  await sync();
});
$('disconnect').onclick=run(async()=>{
  if(busy||mutation)throw Error('Sync in progress. Try again.');
  const count=offlineData.queue?.length||0;
  if(!confirm(count?'Disconnect and discard '+count+' queued or unresolved changes? Saved Todoist tasks will be removed from this device.':'Disconnect Todoist and clear saved task data from this device?'))return;
  prefs=await api.disconnect(true);reset();emptyState();render();$('settingsNote').textContent='Disconnected — saved task data cleared. Notes retained.';
});
$('sync').onclick=run(async()=>{if(!canWork()){$('settingsBtn').click();return}await sync()});
$('add').onclick=()=>canWork()?openTask():$('settingsBtn').click();
$('viewAll').onclick=()=>{fill('allList',scoped(tasks),'all','No active tasks');$('allDialog').showModal()};

$('tokenLink').onclick=run(()=>api.open('token'));let currentWindow={fullscreen:false,maximized:false};
function updateWindowState(state){
  if(!state)return;currentWindow=state;
  document.body.classList.toggle('fullscreen',!!state.fullscreen);
  document.body.classList.toggle('maximized',!!state.maximized);
  document.body.classList.toggle('square-corners',!!state.squareCorners);
  document.body.classList.toggle('focus-mode',!!state.focusMode);
  if(state.zoom){prefs.zoom=state.zoom;if($('settingsDialog').open)$('uiScale').value=String(state.zoom);}
  if(state.focusMode){setView('dashboard');document.querySelector('dialog[open]')?.close?.();}
  applyDashboard();
  $('fullscreenBtn').setAttribute('aria-pressed',String(!!state.fullscreen));
  $('fullscreenBtn').setAttribute('aria-label',state.fullscreen?'Exit full screen':'Full screen');
  $('fullscreenBtn').title=state.fullscreen?'Exit full screen (F11 or Esc)':'Full screen (F11)';
  $('maximizeBtn').setAttribute('aria-label',state.maximized?'Restore window':'Maximize');
  $('maximizeBtn').title=state.maximized?'Restore window':'Maximize';
}
all('[data-window]').forEach(b=>b.onclick=run(async()=>updateWindowState(await api.window(b.dataset.window))));
api.onWindowState(updateWindowState);
api.onTrayCommand?.(command=>{if(command==='timer')$('start').onclick()});
$('focusModeBtn').onclick=run(async()=>{if(currentView==='notes'&&noteDirty)await saveNote();updateWindowState(await api.window('focus'))});
$('exitFocus').onclick=run(async()=>updateWindowState(await api.window('exit-fullscreen')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(currentWindow.fullscreen||currentWindow.focusMode)&&!document.querySelector('dialog[open]')){e.preventDefault();run(async()=>updateWindowState(await api.window('exit-fullscreen')))();}});

// Local Todoist service mark.
function logo(cls,svg){all(cls).forEach(e=>{e.innerHTML=svg})}
logo('.todo','<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="currentColor"/><path d="m4 6 5 3 11-6M4 11l5 3 11-6M4 16l5 3 11-6" stroke="white" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>');
function clock(){const d=new Date();$('clock').textContent=d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'  ·  '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
// Dashboard preferences.
const panelNames=['focus','tasks','upcoming','completion'],panelChecks=['showFocus','showTasks','showUpcoming','showCompletion'];
function layout(){return prefs.dashboard||{visible:panelNames,focusSide:'left'}}
function applyDashboard(){
  const visible=layout().visible||panelNames,focus=currentWindow?.focusMode;
  for(const p of all('[data-panel]'))p.hidden=!visible.includes(p.dataset.panel)&&!(focus&&p.dataset.panel==='focus');
  const right=visible.filter(x=>x!=='focus'),showFocus=visible.includes('focus')||focus;
  $('focusColumn').hidden=!showFocus;$('rightColumn').hidden=!!focus||right.length===0;
  $('dashboardView').classList.toggle('only-focus',showFocus&&!right.length);
  $('dashboardView').classList.toggle('only-right',!showFocus);
  $('dashboardView').classList.toggle('focus-right',layout().focusSide==='right');
  $('rightColumn').classList.toggle('customized',right.length!==3);
  $('rightColumn').style.setProperty('--visible-count',String(Math.max(1,right.length)));
}
$('customizeBtn').onclick=()=>{
  const cfg=layout();panelChecks.forEach((id,i)=>$(id).checked=cfg.visible.includes(panelNames[i]));
  $('focusSide').value=cfg.focusSide;$('customizeDialog').showModal();
};
$('resetDashboard').onclick=()=>{panelChecks.forEach(id=>$(id).checked=true);$('focusSide').value='left'};
$('saveDashboard').onclick=run(async()=>{
  const visible=panelNames.filter((_,i)=>$(panelChecks[i]).checked);
  if(!visible.length)throw Error('Keep at least one card visible.');
  prefs=await api.settings({dashboard:{visible,focusSide:$('focusSide').value}});applyDashboard();$('customizeDialog').close();
});

// Month grid and selected date use local calendar dates, never UTC midnight.
let currentView='dashboard',calendarDate=day(),calendarMonth=new Date();
calendarMonth.setDate(1);
function setView(view){
  if(!['dashboard','calendar','notes'].includes(view))return;
  currentView=view;
  for(const key of ['dashboard','calendar','notes'])$(key+'View').hidden=key!==view;
  all('[data-view]').forEach(b=>{const selected=b.dataset.view===view;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
  $('customizeBtn').hidden=view!=='dashboard';
  if(view==='calendar')renderCalendar();
}
all('[data-view]').forEach(b=>b.onclick=run(async()=>{
  if(currentView==='notes'&&noteDirty)await saveNote();
  setView(b.dataset.view);if(currentView==='notes')await loadNotes();
}));
function monthCells(month){
  const first=new Date(month.getFullYear(),month.getMonth(),1,12);
  const monday=(first.getDay()+6)%7;first.setDate(first.getDate()-monday);
  return Array.from({length:42},(_,i)=>{const d=new Date(first);d.setDate(first.getDate()+i);return d});
}
function renderCalendar(){
  const month=calendarMonth,dates=monthCells(month),active=scoped(tasks),done=doneTasks(),grid=$('calendarGrid');
  $('calendarMonth').textContent=month.toLocaleDateString('en',{month:'long',year:'numeric'});grid.replaceChildren();
  const byDate=new Map();for(const t of [...active,...done]){const date=t.due?.date?.slice(0,10);if(date){if(!byDate.has(date))byDate.set(date,[]);byDate.get(date).push(t)}}
  for(const d of dates){
    const date=day(d),items=byDate.get(date)||[];
    const cell=make('button','calendar-cell'+(d.getMonth()!==month.getMonth()?' other-month':'')+(date===calendarDate?' selected-date':'')+(date===day()?' today-date':''));
    cell.setAttribute('aria-label',d.toLocaleDateString('en',{dateStyle:'full'})+', '+items.length+' tasks');cell.setAttribute('aria-pressed',String(date===calendarDate));
    cell.append(make('span','calendar-number',d.getDate()));
    for(const t of items.slice(0,2))cell.append(make('span','calendar-preview',title(t)));
    if(items.length)cell.append(make('span','calendar-more',items.length+' task'+(items.length===1?'':'s')));
    cell.onclick=()=>{calendarDate=date;if(d.getMonth()!==month.getMonth())calendarMonth=new Date(d.getFullYear(),d.getMonth(),1,12);renderCalendar()};grid.append(cell);
  }
  const chosen=new Date(calendarDate+'T12:00:00');
  $('calendarDayTitle').textContent=chosen.toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'});
  const items=active.filter(t=>t.due?.date?.slice(0,10)===calendarDate),completedOnDay=done.filter(t=>t.due?.date?.slice(0,10)===calendarDate);
  fill('calendarTasks',items,'calendar',completedOnDay.length?'No active tasks.':'No tasks scheduled.');
  completedOnDay.forEach(t=>$('calendarTasks').append(taskRow(t,'done')));
  $('calendarCount').textContent=items.length+' active · '+completedOnDay.length+' completed (today’s completion history)';
}
function stepMonth(change){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+change,1,12);calendarDate=day(calendarMonth);renderCalendar()}
$('calendarPrev').onclick=()=>stepMonth(-1);$('calendarNext').onclick=()=>stepMonth(1);
$('calendarToday').onclick=()=>{calendarDate=day();const d=new Date();calendarMonth=new Date(d.getFullYear(),d.getMonth(),1,12);renderCalendar()};
$('calendarAdd').onclick=()=>canWork()?openTask(calendarDate):$('settingsBtn').click();

// A local notes editor. Changes are saved on request or when switching views/notes.
let notes=[],noteId='',noteDirty=false,noteSaving=false,noteSaveTimer;
function renderNotes(){
  const list=$('notesList');list.replaceChildren();
  if(!notes.length)list.append(make('p','empty','No notes yet.'));
  for(const note of notes){
    const b=make('button','note-item'+(note.id===noteId?' selected-note':''));
    b.append(make('strong','',note.title),make('small','',note.body.trim().replace(/\s+/g,' ').slice(0,90)||'Empty note'));
    b.onclick=run(async()=>{if(noteDirty)await saveNote();editNote(note.id)});list.append(b);
  }
}
function editNote(id=''){
  clearTimeout(noteSaveTimer);noteId=id;const n=notes.find(n=>n.id===id);$('noteTitle').value=n?.title||'';$('noteBody').value=n?.body||'';
  noteDirty=false;$('noteStatus').textContent=n?'Saved locally':'New note';$('deleteNote').disabled=!n;renderNotes();
}
async function loadNotes(){
  if(!api['notes-list'])return;
  notes=await api['notes-list']();
  if(!noteDirty&&noteId&&!notes.some(n=>n.id===noteId))editNote();else renderNotes();
}
async function saveNote(){
  if(noteSaving)throw Error('Note save in progress.');
  clearTimeout(noteSaveTimer);noteSaving=true;$('saveNote').disabled=true;
  try{
    const title=$('noteTitle').value,body=$('noteBody').value;
    const saved=await api['note-save']({id:noteId||undefined,title,body});
    notes=[saved,...notes.filter(n=>n.id!==saved.id)];noteId=saved.id;
    noteDirty=$('noteBody').value!==body||$('noteTitle').value!==title;
    if(!noteDirty){$('noteTitle').value=saved.title;$('noteStatus').textContent='Saved locally'}else{$('noteStatus').textContent='Unsaved changes';scheduleNoteSave();}
    $('deleteNote').disabled=false;renderNotes();
  }finally{noteSaving=false;$('saveNote').disabled=false}
}
function scheduleNoteSave(){clearTimeout(noteSaveTimer);noteSaveTimer=setTimeout(()=>{if(noteDirty){if(noteSaving)scheduleNoteSave();else run(saveNote)()}},700)}
for(const id of ['noteTitle','noteBody'])$(id).oninput=()=>{noteDirty=true;$('noteStatus').textContent='Saving…';scheduleNoteSave()};
$('saveNote').onclick=run(saveNote);
$('newNote').onclick=run(async()=>{if(noteDirty)await saveNote();editNote();$('noteTitle').focus?.()});
$('deleteNote').onclick=run(async()=>{if(noteSaving)throw Error('Note save in progress.');if(!noteId||!confirm('Delete this note from this device?'))return;clearTimeout(noteSaveTimer);notes=await api['note-delete'](noteId);editNote()});
document.addEventListener('keydown',e=>{if(currentView==='notes'&&e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();run(saveNote)()}});
if(typeof window.addEventListener==='function')window.addEventListener('beforeunload',e=>{if(noteDirty){e.preventDefault();e.returnValue=false}});

// Offline queue review. Failed or never-sent edits can be deliberately dismissed.
function renderQueue(){
  const queue=offlineData.queue||[],pending=queue.filter(q=>q.state!=='failed').length,failed=queue.length-pending;
  $('queueButton').hidden=!queue.length;$('queueButton').textContent=pending+' pending'+(failed?' · '+failed+' review':'');
  $('workspaceStatus').textContent=offlineData.status==='offline'?'Offline · saved tasks':offlineData.status==='cached'&&canWork()?'Saved tasks':failed?'Changes need review':pending?'Sync pending':canWork()?'Up to date':'';
  $('workspaceStatus').title=lastSync;
  if(!$('queueDialog').open)return;
  const list=$('queueList');list.replaceChildren();
  if(!queue.length)list.append(make('p','empty','No pending changes.'));
  for(const q of queue){
    const row=make('div','queue-row'),text=make('div');text.append(make('b','',q.label),make('small','',q.state+(q.message?' · '+q.message:'')));row.append(text);
    if(q.state==='queued'||q.state==='failed'){
      const b=make('button','',q.state==='queued'?'Cancel':'Dismiss');b.onclick=run(async()=>{
        if(!confirm(q.attempted?'Dismiss this entry after verifying Todoist? It may have already been applied.':'Cancel this saved change?'))return;
        if(busy||mutation)throw Error('Sync in progress. Try again.');mutation=true;try{applyData(await api['dismiss-change'](q.uuid))}finally{mutation=false}
      });row.append(b)
    }list.append(row);
  }
}
$('queueButton').onclick=()=>{$('queueDialog').showModal();renderQueue()};
$('queueSync').onclick=run(async()=>{if(!prefs.connected){$('queueDialog').close();$('settingsBtn').click();return}await sync();renderQueue()});

(async()=>{
  prefs=await api.prefs();
  if(prefs.desktop?.niri){document.body.classList.add('niri');$('floatWindow').hidden=false;document.querySelector('[data-window=min]').hidden=true;$('topSetting').hidden=true;$('niriNote').hidden=false}
  updateWindowState(await api.window('state'));focusTotal=prefs.focusSeconds?.[day()]||0;
  if(api.cached){try{applyData(await api.cached())}catch(e){notice(e)}}else if(!prefs.connected)emptyState();
  applyDashboard();render();clock();await sync();setInterval(()=>{tick();clock()},500);setInterval(sync,45000);
})().catch(notice);
