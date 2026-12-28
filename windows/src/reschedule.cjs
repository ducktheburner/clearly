'use strict';
const {randomUUID}=require('node:crypto');
const {pages}=require('./core.cjs');
const MAX_SELECTION=100;

function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const d=new Date(date+'T12:00:00Z');
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===date&&date.slice(0,4)!=='0000';
}
function zonedParts(instant,zone){
  const values=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(instant).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  return values.year+'-'+values.month+'-'+values.day+'T'+values.hour+':'+values.minute+':'+values.second;
}
function fixedOnDate(previous,newDate,zone){
  // Keep the original clock time in its original zone, including DST changes.
  const original=new Date(previous);
  if(Number.isNaN(original.getTime()))throw Error('Unrecognized scheduled time; reschedule in Todoist.');
  const target=newDate+'T'+zonedParts(original,zone).slice(11);
  const targetMillis=Date.parse(target+'Z');
  const offsets=new Set();
  for(const hours of [-36,-12,0,12,36]){
    const probe=new Date(targetMillis+hours*3600000);
    offsets.add(Date.parse(zonedParts(probe,zone)+'Z')-probe.getTime());
  }
  const matches=[...offsets].map(offset=>new Date(targetMillis-offset)).filter(d=>zonedParts(d,zone)===target);
  if(matches.length!==1)throw Error('That local time is ambiguous or unavailable; choose another date or use Todoist.');
  return matches[0].toISOString().replace('.000Z','Z');
}
function newDue(old,newDate){
  if(!validDate(newDate))throw Error('Choose a valid calendar date.');
  if(!old)return {date:newDate};
  const original=old.datetime||old.date;
  let date;
  if(typeof original==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(original))date=newDate;
  else if(typeof original==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(original)&&!old.timezone)date=newDate+original.slice(10);
  else if(typeof original==='string'&&/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(original)&&typeof old.timezone==='string'&&old.timezone)date=fixedOnDate(original,newDate,old.timezone);
  else throw Error('This task has a time format Clearly cannot safely preserve. Reschedule it in Todoist.');
  const due={date};
  if(old.timezone)due.timezone=old.timezone;
  if(old.lang)due.lang=old.lang;
  if(old.is_recurring){
    if(typeof old.string!=='string'||!old.string.trim())throw Error('Recurring schedule missing; reschedule in Todoist.');
    due.string=old.string;
  }
  return due;
}
async function rescheduleTasks(token,ids,date,fetcher=fetch){
  if(!validDate(date))throw Error('Choose a valid calendar date.');
  if(!Array.isArray(ids)||ids.length<1||ids.length>MAX_SELECTION||ids.some(id=>typeof id!=='string'||!id.trim()||id.length>128))throw Error('Select 1 to 100 active tasks.');
  const unique=[...new Set(ids)];
  const active=await pages(token,'tasks',fetcher);
  const byId=new Map(active.map(t=>[String(t.id),t]));
  const commands=[],succeeded=[],failed=[],uncertain=[];
  for(const id of unique){
    const task=byId.get(id);
    if(!task||task.checked||task.is_deleted){failed.push({id,message:'Task is no longer active.'});continue;}
    try{commands.push({type:'item_update',uuid:randomUUID(),args:{id,due:newDue(task.due,date)}});}
    catch(e){failed.push({id,message:e.message});}
  }
  if(!commands.length)return {succeeded,failed,uncertain};
  let response;
  try{
    const res=await fetcher('https://api.todoist.com/api/v1/sync',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({commands:JSON.stringify(commands)}).toString(),signal:AbortSignal.timeout(15000)
    });
    if(!res.ok){
      if(res.status>=500)throw Error('Server error');
      for(const c of commands)failed.push({id:c.args.id,message:'Todoist HTTP '+res.status});
      return {succeeded,failed,uncertain};
    }
    response=await res.json();
  }catch{
    return {succeeded,failed,uncertain:commands.map(c=>c.args.id)};
  }
  for(const c of commands){
    const status=response?.sync_status?.[c.uuid];
    if(status==='ok')succeeded.push(c.args.id);
    else if(status&&typeof status==='object')failed.push({id:c.args.id,message:String(status.error||status.error_tag||'Todoist rejected update').slice(0,160)});
    else uncertain.push(c.args.id);
  }
  return {succeeded,failed,uncertain};
}
module.exports={validDate,newDue,rescheduleTasks,MAX_SELECTION};
