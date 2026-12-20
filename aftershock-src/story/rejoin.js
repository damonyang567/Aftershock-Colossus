// A same-district rebuild changes the job but leaves the first invitation
// in the address bar. Keep one hint on this device, not a second save.
// No invitation, player name or campaign identifier is written to storage.
import {storyRoom,mapOf} from './rooms.js';
import {unlocked,firstUnfinished} from './catalogue.js';
import {shift} from './shifts.js';

function tag(text){
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<text.length;i++){
  const k=text.charCodeAt(i);
  a=Math.imul(a^k,16777619);
  b=Math.imul(b+k,0x85ebca6b)^(b>>>13);
 }
 return (a>>>0).toString(36)+'.'+(b>>>0).toString(36);
}
function scope(){
 if(typeof storage==='undefined'||!storage||typeof me==='undefined'||!me)return '';
 const who=me.guest?'guest':me.name?'player.'+me.name:'';
 return who?'aftershock.deadAir.return.v1.'+tag((room.build?'build.':'play.')+who):'';
}
function solo(){
 try{for(const t of having('suit'))if(t.player!==me)return false;}
 catch{return false;}
 return true;
}
function seal(b,data){return tag(b.keyA+':'+b.keyB+':'+data.join(':'));}
const writes=new Map();
async function flush(key,queue){
 try{
  while(queue.next){
   const next=queue.next;queue.next=null;
   if(next.name!==room.name||key!==scope()||!solo())continue;
   try{await storage.write(key,next.value);}catch{}
  }
 }finally{writes.delete(key);}
}
// Called only on a real start, an earned clear or a pending chapter call.
// Serialize writes so a slow start cannot land after the clear it precedes.
export function rememberRoom(q,won=false){
 if(typeof room==='undefined'||!room||typeof storage==='undefined'||!storage)return;
 const key=scope(),name=room.name,entry=storyRoom(name),b=q.profile,id=q.mission.id;
 if(!key||!entry||entry.map!==mapOf(id)||!b.keyA||!b.keyB||!b.tries[id]||!solo())return;
 const t=q.ticket,advance=won&&q.shift&&!q.shiftDone;
 const spent=advance?q.total:t.spent||0,used=advance?q.totalShots:t.used||0;
 // Distinguish a retry of an old clear from a new win that reached the
 // main save just before the browser closed on the second marker write.
 const state=won?1:!t.seed&&!t.mode&&b.wins[id]?2:0;
 const data=[tag(name),id,b.tries[id],state,t.seed||0,t.mode||0,t.leg||0,
  Math.ceil(spent*1000-1e-7),Math.min(511,used),+(!!t.repair||!!(advance&&q.recovered))];
 data.push(seal(b,data));
 const next={name,value:JSON.stringify(data)};
 let queue=writes.get(key);
 if(queue){queue.next=next;return;}
 queue={next};writes.set(key,queue);flush(key,queue);
}
function decode(raw){
 if(typeof ArrayBuffer!=='undefined'&&raw instanceof ArrayBuffer)raw=new Uint8Array(raw);
 if(!raw||raw.length>192)return null;
 if(typeof raw!=='string'){
  if(!Number.isInteger(raw.length)||raw.length<1)return null;
  let text='';
  for(let i=0;i<raw.length;i++){
   const c=raw[i];if(!Number.isInteger(c)||c<32||c>126)return null;
   text+=String.fromCharCode(c);
  }
  raw=text;
 }
 const data=JSON.parse(raw);
 if(!Array.isArray(data)||data.length!==11||data[0]!==tag(room.name))return null;
 for(let i=1;i<10;i++)if(data[i]!==(data[i]>>>0))return null;
 return data;
}
function destination(entry,b,data){
 if(seal(b,data.slice(0,-1))!==data[10])return null;
 const [,id,attempt,state,seed,mode,leg,ms,used,repair]=data;
 if(!attempt||attempt!==b.tries[id]||state>2||entry.map!==mapOf(id)||mode>26||seed&&mode)return null;
 const won=state===1||!state&&!seed&&!mode&&!!b.wins[id];
 if(mode>2){
  const set=shift(mode-2);
  if(!set||!b.wins[set.act*8]||set.legs[leg]?.id!==id||used>511||repair>1)return null;
  const next=leg+won;
  if(next<set.legs.length){
   if((next>0)!==(ms>0)||ms>=set.seconds*1000)return null;
   return {id:set.legs[next].id,seed:0,mode,leg:next,spent:ms/1000,used,repair:!!repair};
  }
  if(!b.shiftWins[set.id])return null;
 }else{
  if(leg||ms||used||repair)return null;
  if(seed?id<=64:!unlocked(b,id)||mode&&!b.wins[id])return null;
  if(!won)return {id,seed,mode};
  if(!seed&&!b.wins[id])return null;
  // The director reopens the unanswered call without charging an attempt.
  if(!mode&&!seed&&id<=64&&id%8===0&&!b.choices[id])return {id,seed:0,mode:0};
 }
 // A marker cannot advance the story. The actual book must independently
 // confirm the first incomplete mission, including all earlier decisions.
 const next=b.current;
 return next===firstUnfinished(b)&&unlocked(b,next)?{id:next,seed:0,mode:0}:null;
}

let check=null;
async function lookup(request){
 try{request.data=decode(await storage.read(request.key));}catch{}
 request.pending=false;
}
function waiting(s,request){
 s.lobby=request.lobby;
 return true;
}
// Called before creating a run, so a reload never sends a start for the
// stale job. A fresh invitation has a different nonce and always wins.
export function resumeRoom(s,entry,b,wall,join){
 if(typeof room==='undefined'||!room)return false;
 const key=scope(),name=room.name;
 // On a hard reload the previous page's seat lease can survive for
 // thirteen seconds. Only a second real suit makes this shared.
 if(!storyRoom(name)||s.story||s.routing||typeof storage==='undefined'||!storage||
    typeof me==='undefined'||!me)return false;
 if(!check||check.name!==name||check.key&&check.key!==key||check.s!==s){
  if(!solo())return false;
  check={s,name,at:wall,lobby:{story:true,storyTitle:'Dead Air',
   storyGoal:'Checking your last mission',seconds:0,solo:true,waiting:true,open:true,
   remaining:-1,ready:false,names:[],stalled:false}};
 }
 const r=check;
 if(r.done){
  if(r.deadline&&r.deadline===s.joinDeadline&&wall<r.deadline)return waiting(s,r);
  if(r.deadline&&r.deadline===s.joinDeadline)s.joinDeadline=0;
  return false;
 }
 if(!r.key&&key){r.key=key;r.pending=true;lookup(r);}
 if(!key||r.pending||r.data&&(!b.ready||b.temporary)){
  if(wall>=r.at&&wall-r.at<1350)return waiting(s,r);
  r.done=true;return false;
 }
 r.done=true;
 if(!r.data||s.joinDeadline>wall||!solo())return false;
 const t=destination(entry,b,r.data);
 // A verified retry of the original job outranks a title fallback.
 if(t&&entry.home&&t.id===entry.id&&!t.seed&&!t.mode)entry.home=false;
 if(!t||t.id===entry.id&&t.seed===entry.seed&&t.mode===(entry.mode||0)&&
    (t.leg||0)===(entry.leg||0)&&(t.spent||0)===(entry.spent||0)&&
    (t.used||0)===(entry.used||0)&&!!t.repair===!!entry.repair)return false;
 try{
  if(!join(s,t.id,t.seed,wall,t.mode,t))return false;
  r.deadline=s.joinDeadline;
  r.lobby.storyGoal='Returning to your last mission';
  return waiting(s,r);
 }catch{return false;}
}
