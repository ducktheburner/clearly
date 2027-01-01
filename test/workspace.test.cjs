'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('calendar, notes, layout, queue and focus mode render and interact with simulated DOM',async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8'),source=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
 class El {
   constructor(){this.children=[];this.textContent='';this.value='';this.dataset={};this.attributes={};this.classes=new Set();this.hidden=false;this.style={setProperty() {},display:''};this.classList={add:c=>this.classes.add(c),toggle:(c,v)=>v?this.classes.add(c):this.classes.delete(c)}}
   append(...items){this.children.push(...items)} replaceChildren(...items){this.children=items} setAttribute(k,v){this.attributes[k]=v} addEventListener(){} showModal(){this.open=true} close(){this.open=false} focus(){}
 }
 const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
 const get=id=>elements.get(id);const makeData=(key,vals)=>vals.map(v=>Object.assign(new El(),{dataset:{[key]:v}}));
 const views=makeData('view',['dashboard','calendar','notes']),panels=makeData('panel',['focus','tasks','upcoming','completion']),modes=makeData('mode',['pomo','deep','custom']);
 const today=new Date(),date= today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 let prefs={name:'USER',project:'',connected:true,cached:true,top:false,focusSeconds:{},desktop:{},dashboard:{visible:['focus','tasks','upcoming','completion'],focusSide:'left'},zoom:100},notes=[],queue=[],windowState={fullscreen:false,maximized:false,focusMode:false},savedTask;
 const tasks=[{id:'t',content:'Practice',project_id:'p',due:{date}}];
 const data=()=>({projects:[{id:'p',name:'Study'}],sections:[],tasks,completed:[],localDone:[],status:'online',hasCache:true,canWork:true,queue});
 const api={prefs:async()=>prefs,settings:async v=>(prefs={...prefs,...v}),cached:async()=>data(),sync:async()=>data(),task:async v=>{savedTask=v;queue=[{uuid:'pending',state:'queued',label:'Add'}]},window:async action=>{if(action==='focus')windowState={fullscreen:true,maximized:false,focusMode:true};if(action==='exit-fullscreen')windowState={fullscreen:false,maximized:false,focusMode:false};return windowState},onWindowState(){},onTrayCommand(){},'timer-status':async()=>{},'notes-list':async()=>notes,'note-save':async v=>{const n={...v,id:'n1',updated:new Date().toISOString()};notes=[n];return n},'note-delete':async()=>{notes=[];return notes},notify:async()=>{}};
 const document={body:new El(),getElementById:get,createElement:()=>new El(),createTextNode:t=>t,querySelectorAll:s=>({'[data-view]':views,'[data-panel]':panels,'[data-mode]':modes}[s]||[]),querySelector:()=>null,addEventListener(){}};
 vm.runInNewContext(source,{window:{clearly:api},document,Date,Option:class{},confirm:()=>true,setInterval:()=>1,setTimeout:()=>1,clearTimeout:()=>{}});
 await new Promise(r=>setImmediate(r));
 await views[1].onclick();assert.equal(get('calendarView').hidden,false);assert.equal(get('calendarGrid').children.length,42);assert.equal(get('calendarTasks').children.length,1);
 const month=get('calendarMonth').textContent;get('calendarNext').onclick();assert.notEqual(get('calendarMonth').textContent,month);get('calendarToday').onclick();
 get('calendarAdd').onclick();assert.equal(get('due').value,date);get('content').value='Offline task';await get('saveTask').onclick();assert.equal(savedTask.content,'Offline task');assert.equal(get('queueButton').hidden,false);
 get('queueButton').onclick();assert.equal(get('queueList').children.length,1);get('queueDialog').close();
 await views[2].onclick();get('noteTitle').value='Note';get('noteBody').value='Content';get('noteBody').oninput();await get('saveNote').onclick();assert.equal(notes[0].body,'Content');
 assert.match(get('noteStatus').textContent,/Saved/);assert.equal(get('notesList').children.length,1);await views[0].onclick();
 get('customizeBtn').onclick();get('showUpcoming').checked=false;get('focusSide').value='right';await get('saveDashboard').onclick();
 assert.ok(panels[2].hidden);assert.ok(get('dashboardView').classes.has('focus-right'));assert.ok(!panels[0].hidden);
 get('start').onclick();await get('focusModeBtn').onclick();assert.ok(document.body.classes.has('focus-mode'));assert.equal(get('start').textContent,'Pause');assert.equal(get('rightColumn').hidden,true);
 await get('exitFocus').onclick();assert.ok(!document.body.classes.has('focus-mode'));
 get('settingsBtn').onclick();get('uiScale').value='125';await get('saveSettings').onclick();assert.equal(prefs.zoom,125);
});
