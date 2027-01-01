const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

test('renderer initializes and responds to timer and settings controls with only study APIs',async()=>{
  const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
  const source=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
  class Element {
    constructor(){this.children=[];this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}};this.classList={add(){},toggle(){}};}
    append(...items){this.children.push(...items)}
    replaceChildren(...items){this.children=items}
    setAttribute(){}
    addEventListener(){}
    showModal(){this.open=true}
    close(){this.open=false}
  }
  const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const modes=['pomo','deep','custom'].map(mode=>Object.assign(new Element(),{dataset:{mode}}));
  const calls=[];
  let prefs={name:'USER',project:'',opacity:78,connected:false,top:false,focusSeconds:{},desktop:{niri:true}};
  const api={prefs:async()=>prefs,settings:async v=>{calls.push(v);prefs={...prefs,...v};return prefs},sync:async()=>({projects:[],sections:[],tasks:[],completed:[],localDone:[]}),open:async()=>{},window:async()=>({fullscreen:false,maximized:false}),onWindowState:()=>{},notify:async()=>{},'log-focus':async n=>n};
  const document={
    getElementById:id=>elements.get(id)||null,
    createElement:()=>new Element(),createTextNode:text=>text,
    querySelectorAll:s=>s==='[data-mode]'?modes:[],
    querySelector:()=>new Element(),addEventListener(){},body:new Element(),documentElement:new Element()
  };
  let time=Date.now();
  class Clock extends Date{static now(){return time}}
  const intervals=[];
  vm.runInNewContext(source,{window:{clearly:api},document,Date:Clock,Option:class{},confirm:()=>true,
    setInterval:fn=>{intervals.push(fn);return intervals.length},setTimeout:()=>1,clearTimeout:()=>{}});
  await new Promise(resolve=>setImmediate(resolve));
  const get=id=>elements.get(id);
  assert.equal(get('percent').textContent,'0%');
  assert.equal(get('timerText').textContent,'50:00');
  assert.equal(get('taskList').children[0].textContent,'No tasks due today.');
  assert.equal(get('upcomingList').children[0].textContent,'Nothing scheduled.');
  assert.equal(get('floatWindow').hidden,false);
  assert.equal(intervals.length,2);
  get('start').onclick();assert.equal(get('start').textContent,'Pause');
  time+=2000;intervals[0]();
  assert.equal(get('timerText').textContent,'49:58');
  get('start').onclick();assert.equal(get('start').textContent,'Resume');
  get('reset').onclick();assert.equal(get('timerText').textContent,'50:00');
  modes[1].onclick();assert.equal(get('timerText').textContent,'90:00');
  modes[2].onclick();assert.equal(get('customDialog').open,true);
  get('customFocus').value='25';get('customBreak').value='5';get('applyCustom').onclick();
  assert.equal(get('timerText').textContent,'25:00');
  get('settingsBtn').onclick();assert.equal(get('settingsDialog').open,true);
  get('name').value='New name';await get('saveSettings').onclick();
  assert.equal(calls.length,1);assert.deepEqual(Object.keys(calls[0]).sort(),['closeToTray','name','project','top','trayEnabled','zoom']);
  assert.equal(get('settingsDialog').open,false);
  assert.equal(get('greeting').children[1].textContent,'New name');
  assert.equal(get('toast').textContent,'');
});

test('HTML contains all element IDs referenced by renderer',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
  const source=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  for(const [,id] of source.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.has(id),'Missing #'+id);
});

test('bulk reschedule uses separate selection, quick dates, and refreshes after confirmed updates',async()=>{
  const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
  const source=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
  class Element {
    constructor(){this.children=[];this.textContent='';this.value='';this.dataset={};this.attributes={};this.style={setProperty(){}};this.classList={add(){},toggle(){}};}
    append(...items){this.children.push(...items)}
    replaceChildren(...items){this.children=items}
    setAttribute(k,v){this.attributes[k]=v}
    addEventListener(){}
    showModal(){this.open=true}
    close(){this.open=false}
  }
  const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const get=id=>elements.get(id);
  const modes=['pomo','deep','custom'].map(mode=>Object.assign(new Element(),{dataset:{mode}}));
  const quick=['0','1','7'].map(dateOffset=>Object.assign(new Element(),{dataset:{dateOffset}}));
  get('fullscreenBtn').dataset.window='fullscreen';get('maximizeBtn').dataset.window='max';
  const today=new Date(),day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const tomorrow=new Date(today);tomorrow.setDate(today.getDate()+1);
  let tasks=[{id:'a',content:'Example one',project_id:'p',due:{date:day(today)}},{id:'b',content:'Example two',project_id:'p',due:null}];
  const prefs={name:'USER',project:'p',connected:true,top:false,focusSeconds:{},desktop:{niri:false}};
  let windowState={fullscreen:false,maximized:false},windowListener;
  const calls=[];
  let partial=false;
  const api={prefs:async()=>prefs,settings:async()=>prefs,sync:async()=>({projects:[{id:'p',name:'Study'}],sections:[],tasks,completed:[],localDone:[]}),
    reschedule:async payload=>{calls.push(JSON.parse(JSON.stringify(payload)));const updated=partial?payload.ids.slice(0,1):payload.ids;tasks=tasks.map(t=>updated.includes(t.id)?{...t,due:{date:payload.date}}:t);return {succeeded:updated,failed:partial?[{id:payload.ids[1],message:'Rejected'}]:[],uncertain:[]}},
    open:async()=>{},window:async action=>{if(action==='fullscreen'){windowState={fullscreen:!windowState.fullscreen,maximized:false};windowListener(windowState);}return windowState},onWindowState:fn=>{windowListener=fn},notify:async()=>{},'log-focus':async n=>n};
  const document={getElementById:id=>get(id)||null,createElement:()=>new Element(),createTextNode:t=>t,
    querySelectorAll:s=>({'[data-mode]':modes,'[data-date-offset]':quick,'[data-window]':[get('fullscreenBtn'),get('maximizeBtn')]}[s]||[]),
    querySelector:()=>null,addEventListener(){},body:new Element()};
  vm.runInNewContext(source,{window:{clearly:api},document,Date,Option:class{},confirm:()=>true,setInterval:()=>1,setTimeout:()=>1,clearTimeout:()=>{}});
  await new Promise(r=>setImmediate(r));
  assert.equal(get('bulkSchedule').hidden,false);
  await get('fullscreenBtn').onclick();
  assert.equal(get('fullscreenBtn').attributes['aria-pressed'],'true');
  await get('fullscreenBtn').onclick();
  assert.equal(get('fullscreenBtn').attributes['aria-pressed'],'false');
  get('bulkSchedule').onclick();
  assert.equal(get('scheduleDialog').open,true);
  get('scheduleFilter').value='undated';get('scheduleFilter').onchange();
  assert.equal(get('scheduleList').children.length,1);
  get('selectVisible').onclick();assert.match(get('selectedCount').textContent,/^1 selected/);
  get('scheduleFilter').value='all';get('scheduleFilter').onchange();
  get('selectVisible').onclick();assert.match(get('selectedCount').textContent,/^2 selected/);
  quick[1].onclick();assert.equal(get('scheduleDate').value,day(tomorrow));
  assert.match(get('scheduleSummary').textContent,/Move 2 tasks/);
  partial=true;await get('applySchedule').onclick();
  assert.deepEqual(new Set(calls[0].ids),new Set(['a','b']));assert.equal(calls[0].date,day(tomorrow));
  assert.equal(get('scheduleDialog').open,true);assert.match(get('scheduleResult').textContent,/1 rescheduled · 1 failed/);
  assert.match(get('selectedCount').textContent,/^1 selected/);
  partial=false;await get('applySchedule').onclick();assert.equal(calls.length,2);
  assert.equal(get('scheduleDialog').open,false);
  assert.equal(get('upcomingList').children.length,2);
  const row=get('upcomingList').children[0];row.children.at(-1).onclick();
  assert.equal(get('scheduleSelection').hidden,true);
  assert.match(get('singleScheduleName').textContent,/Example/);
});
