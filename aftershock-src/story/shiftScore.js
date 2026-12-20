// Scores come from the live clock and strikes. The local best's step times
// are only a coaching aid. They can never award medals or write a save.
import {level,hash} from './catalogue.js';
const tenth=n=>Math.max(0,Math.ceil(n*10-1e-6));
const shotCount=n=>n+(n===1?' shot':' shots');
export const targetLine=m=>m.par+'s par · '+(m.clean==null?'':shotCount(m.clean)+' · ')+'No backup';
export function scoreNow(q){
 const target=q.shift||q.mission,shots=(q.used||0)+q.shots,elapsed=(q.spent||0)+q.elapsed;
 const ds=tenth(elapsed),late=Math.max(0,ds-10*target.par);
 const extra=target.clean==null?0:Math.max(0,shots-target.clean);
 const backup=!!(q.recovered||q.repair);
 return {shots,elapsed,ds,late,extra,backup,ok:!backup&&!extra};
}
export function scoreNote(q,summary=false){
 if(q.assist)return 'Assist · Clear medal only';
 const {shots,late,extra,backup}=scoreNow(q),parts=[];
 const bad=q.calls?.find(c=>c.backup);
 if(backup)parts.push('Backup used'+(bad?' on '+level(bad.id).title:q.repair?' on an earlier call':''));
 if(extra)parts.push(shotCount(extra)+' over');
 if(late)parts.push((late/10).toFixed(1)+'s over par');
 if(summary&&!parts.length)return '';
 if(q.shift&&!summary)parts.unshift(shots+' of '+q.shift.clean+' shots used');
 else if(!extra)parts.unshift(shotCount(shots));
 if(!backup&&!extra)parts.push('Clean');
 return parts.join(' · ');
}
export function callToPractice(q){
 if(!q.shift)return;
 // First show the move that triggered the backup. A fresh invitation
 // may carry only the one-bit fault flag. Never guess the earlier call.
 const calls=q.calls||[],byFault=calls.find(c=>c.backup);
 if(byFault)return byFault;
 if(q.repair)return;
 const over=calls.find(c=>c.over);
 if(over)return over;
 if(q.slowest)return q.slowest;
 // No split history yet. Suggest the most expensive call relative to
 // its own route time. It has the most room to find a faster line.
 return calls.reduce((a,c)=>!a||c.time/level(c.id).par>a.time/level(a.id).par?c:a,null);
}
export function completeCall(q){
 const {shots,elapsed}=scoreNow(q);
 q.total=elapsed;q.totalShots=shots;
 const item={leg:q.leg,id:q.mission.id,time:q.elapsed,shots:q.shots,backup:!!q.recovered,
  over:q.used<=q.shift.clean&&shots>q.shift.clean};
 q.calls=[...(q.ticket?.calls||[]),item];
}

// A per-device pace card fits in a few hundred bytes. It is ignored if
// the route, objective list, time rules or the saved personal best differ.
const cards=new WeakMap();
function keyFor(q){
 const b=q.profile,z=q.shift;
 if(!b.keyA||!b.keyB)return '';
 const identity=hash(b.keyA^hash(b.keyB)).toString(36);
 let rules=z.id+'|'+z.seconds+'|'+z.par+'|'+z.clean;
 for(const cut of z.legs){
  const m=level(cut.id);
  rules+='|'+[cut.id,cut.route,cut.light,cut.weather].join('.')+'|'+
   (cut.route?m.alt:m.steps).map(o=>o.kind+' '+o.label).join('/');
 }
 let h=2166136261;
 for(let i=0;i<rules.length;i++)h=Math.imul(h^rules.charCodeAt(i),16777619);
 return 'aftershock.deadAir.pace.v1.'+identity+'.'+(h>>>0).toString(36);
}
function intact(row,n,best){
 return Number.isInteger(best)&&best>0&&Array.isArray(row)&&row.length===n&&row[n-1]===best&&
  row.every((v,i)=>Number.isInteger(v)&&v>=0&&(!i||v>=row[i-1]));
}
async function readCard(cache,index,card){
 try{
  let text=await storage.read(card.key);
  if(typeof ArrayBuffer!=='undefined'&&text instanceof ArrayBuffer)text=new Uint8Array(text);
  if(text&&typeof text!=='string'&&Number.isInteger(text.length)&&text.length<=1024){
   let raw='';
   for(let i=0;i<text.length;i++){
    const c=text[i];
    if(!Number.isInteger(c)||c<32||c>126)return;
    raw+=String.fromCharCode(c);
   }
   text=raw;
  }
  if(typeof text!=='string'||text.length>1024||cache[index]!==card)return;
  const values=JSON.parse(text);
  if(intact(values,card.length,card.best))card.prior=values;
 }catch{}
}
export function startPace(q){
 if(!q.shift)return;
 if(q.leg){q.pace=q.ticket?.pace;return;}
 const z=q.shift,b=q.profile,key=keyFor(q);
 const length=z.legs.reduce((n,cut)=>{
  const m=level(cut.id);return n+(cut.route?m.alt:m.steps).length;
 },0);
 const best=b.shiftBest?.[z.id]||0;
 let cache=cards.get(b);
 if(!cache)cards.set(b,cache=[]);
 let card=cache[z.id];
 if(!card||card.key!==key||card.best!==best){
  cache[z.id]=card={key,best,length,prior:null};
  if(key&&best&&typeof storage!=='undefined')readCard(cache,z.id,card);
 }
 q.pace={card,values:[],slowest:null};
}
export function stepPace(q){
 const t=q.pace;
 if(!q.shift||!t)return;
 const at=t.values.length,now=tenth(q.spent+q.elapsed),prev=t.values[at-1]||0;
 t.values.push(now);
 const prior=t.card.prior;
 if(!prior||at>=prior.length)return;
 const delta=now-prior[at],lost=now-prev-(prior[at]-(prior[at-1]||0));
 q.split=delta?(Math.abs(delta)/10).toFixed(1)+'s '+(delta>0?'behind':'ahead'):'On pace';
 q.splitUntil=q.activeTime+1.8;
 if(lost>0&&lost>(t.slowest?.lost||0)){
  t.slowest={id:q.mission.id,leg:q.leg,step:q.step,label:q.obj?.label||q.mission.steps[q.step]?.label||q.mission.title,lost};
 }
}
export function finishPace(q){
 const t=q.pace;
 if(!t)return;
 q.slowest=t.slowest;
 if(!q.record||!intact(t.values,t.card.length,q.ds))return;
 const card={...t.card,best:q.ds,prior:t.values.slice()};
 const cache=cards.get(q.profile);
 if(cache)cache[q.shift.id]=card;
 if(card.key&&typeof storage!=='undefined'){
  try{storage.write(card.key,JSON.stringify(card.prior))?.catch?.(()=>{});}catch{}
 }
}
