'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
function readJson(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){if(e.code==='ENOENT')return fallback;throw Error('Cannot read local data. Keep the file and check '+path.basename(file)+'.')}}
function writeJson(file,data){
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600,flag:'wx'});fs.renameSync(tmp,file)}finally{try{fs.unlinkSync(tmp)}catch{}}
}
class Notes{
  constructor(file){this.file=file;this.items=readJson(file,[]);if(!Array.isArray(this.items))throw Error('Invalid notes file.')}
  list(){return structuredClone(this.items).sort((a,b)=>b.updated.localeCompare(a.updated))}
  save({id,title,body}){
    if(typeof title!=='string'||typeof body!=='string'||title.length>100||body.length>20000)throw Error('Note is too long.');
    const old=id&&this.items.find(n=>n.id===id);
    if(id&&!old)throw Error('Note not found.');
    if(!old&&this.items.length>=200)throw Error('Maximum 200 notes. Delete an old note first.');
    const note={id:old?.id||randomUUID(),title:title.trim()||'Untitled',body,updated:new Date().toISOString()};
    const next=[...this.items.filter(n=>n.id!==note.id),note];writeJson(this.file,next);this.items=next;return note;
  }
  remove(id){const next=this.items.filter(n=>n.id!==id);writeJson(this.file,next);this.items=next;return this.list()}
}
module.exports={readJson,writeJson,Notes};
