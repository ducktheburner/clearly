'use strict';
const net = require('node:net');
const path = require('node:path');
const os = require('node:os');
const {randomUUID}=require('node:crypto');
const validId = value => /^\d{17,20}$/.test(String(value||''));
function socketPaths(env=process.env){
  const roots=[env.XDG_RUNTIME_DIR,env.TMPDIR,env.TMP,env.TEMP,`/run/user/${process.getuid?.()}`,os.tmpdir(),'/tmp'].filter(Boolean);
  const dirs=[...new Set(roots.flatMap(r=>[r,path.join(r,'app/com.discordapp.Discord'),path.join(r,'app/com.discordapp.DiscordCanary'),path.join(r,'app/com.discordapp.DiscordPTB')]))];
  return dirs.flatMap(r=>Array.from({length:10},(_,i)=>path.join(r,`discord-ipc-${i}`)));
}
function packet(op,data){const body=Buffer.from(JSON.stringify(data));const head=Buffer.alloc(8);head.writeUInt32LE(op,0);head.writeUInt32LE(body.length,4);return Buffer.concat([head,body]);}
function decode(onFrame){let buffer=Buffer.alloc(0);return data=>{buffer=Buffer.concat([buffer,data]);while(buffer.length>=8){const n=buffer.readUInt32LE(4);if(n>1024*1024)throw Error('Invalid Discord RPC frame');if(buffer.length<8+n)return;const op=buffer.readUInt32LE(0);const body=JSON.parse(buffer.subarray(8,8+n).toString());buffer=buffer.subarray(8+n);onFrame(op,body);}};}
function activityFor(state,asset=''){
  if(!state||!['focus','paused','break'].includes(state.phase))return null;
  const clean=v=>String(v||'').trim().slice(0,128);
  const a={details:state.phase==='break'?'On a study break':state.phase==='paused'?'Study session paused':clean(state.subject?'Studying '+state.subject:'Studying'),instance:false};
  const task=clean(state.task);if(task&&state.phase!=='break')a.state=task;
  if(state.phase!=='paused'&&Number.isFinite(state.start)&&state.start>0)a.timestamps={start:Math.floor(state.start/1000)};
  if(/^[a-z0-9_-]{1,64}$/.test(asset))a.assets={large_image:asset,large_text:'Clearly'};
  return a;
}
class DiscordRPC{
  constructor({paths=socketPaths,connect=p=>net.createConnection(p),timeout=1800}={}){this.paths=paths;this.connect=connect;this.timeout=timeout;this.socket=null;this.ready=false;this.id='';this.error='';this.last='';this.pending=new Map();this.retryAt=0;}
  close(){const s=this.socket;this.socket=null;this.ready=false;this.last='';for(const p of this.pending.values())p.reject(Error('Discord disconnected'));this.pending.clear();if(s)s.destroy();}
  async open(id){if(!validId(id))throw Error('Set a valid Discord Application ID in Settings');if(this.ready&&this.id===id)return;if(this.id!==id){this.close();this.retryAt=0;}this.id=id;if(Date.now()<this.retryAt)throw Error(this.error||'Waiting to reconnect');
    for(const p of this.paths()){
      try{await this.trySocket(p,id);this.error='';return;}catch(e){this.close();if(e.code==='RPC_REJECTED'){this.error=e.message;this.retryAt=Date.now()+10000;throw e;}}
    }this.error='Discord desktop not reachable. Open Discord and check its activity settings.';this.retryAt=Date.now()+10000;throw Error(this.error);
  }
  trySocket(p,id){return new Promise((resolve,reject)=>{const s=this.connect(p);this.socket=s;let settled=false;const finish=(err)=>{if(settled)return;settled=true;clearTimeout(deadline);err?reject(err):resolve();};const deadline=setTimeout(()=>{finish(Error('Discord handshake timed out'));s.destroy();},this.timeout);const fail=e=>{finish(e);if(this.socket===s)this.close();};s.on('error',fail);s.on('close',()=>fail(Error('Discord closed connection')));s.on('connect',()=>s.write(packet(0,{v:1,client_id:id})));const consume=decode((op,m)=>{if(op===3){s.write(packet(4,m));return;}if(op===2){const e=Error(m.message||'Discord rejected the connection');e.code='RPC_REJECTED';fail(e);return;}if(op!==1)return;if(m.evt==='READY'){this.ready=true;finish();return;}if(!this.ready&&m.evt==='ERROR'){const e=Error(m.data?.message||'Discord rejected the application ID');e.code='RPC_REJECTED';fail(e);return;}const pending=this.pending.get(m.nonce);if(pending){this.pending.delete(m.nonce);m.evt==='ERROR'?pending.reject(Error(m.data?.message||'Discord rejected activity')):pending.resolve(m.data);}});s.on('data',b=>{try{consume(b);}catch(e){fail(e);}});});}
  async set(id,activity){if(!activity&&!this.ready)return;await this.open(id);const value=JSON.stringify(activity);if(value===this.last)return;const nonce=randomUUID();await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(nonce);reject(Error('Discord did not acknowledge activity'));},this.timeout*2);this.pending.set(nonce,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});this.socket.write(packet(1,{cmd:'SET_ACTIVITY',args:{pid:process.pid,activity},nonce}),e=>{if(e){const p=this.pending.get(nonce);this.pending.delete(nonce);p?.reject(e);}});});this.last=value;}
}
module.exports={DiscordRPC,activityFor,validId,socketPaths,packet,decode};
