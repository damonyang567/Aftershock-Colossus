// Outbreak v3 game.damage teaches the counter once per brute. This HUD
// runs after the ordinary equipment labels and before score lines draw.
import {brute} from './anatomy.js';
import {dress,write} from '../../games/kept.js';

const strip='position:absolute;bottom:0;left:0;right:0;pointer-events:none;text-align:center;'+
 'font:900 9px/1.25 Arial,sans-serif;white-space:nowrap;color:#08131c;background:';
const frost=strip+'#89efff;',blast=strip+'#ffbe56;';
// Reuse the segmented HP strip. Tint only the actual loss on an armor
// hit. A drop puts a thin guard line above the bar until cover expires.
// Healing and the underlying critical-health warning keep their colors.
const guard='position:absolute;pointer-events:none;background:#89efff;inset:';
function guardFlash(v,q,p,tick,floor){
 if(!v.flash||Math.fround(p.guardUntil)<=Math.fround(q.time))return;
 const chip=v.injuryFrame?.strip;
 if(chip){
  const hurt=Math.round(p.hurtAt*20);
  if(!chip[2]&&p.gear?.armor&&p.attacker>0&&hurt>=floor&&hurt<=tick&&tick-hurt<14)
   dress(v.flash,guard+chip[0]+';');
 }else if(v.plateTip?.caught>=floor&&tick-v.plateTip.caught<14)
  dress(v.flash,guard+'0 0 auto;height:2px;');
}
function fieldReply(v,index,reply,tick){
 if(tick>=reply.end)return null;
 const tag=v.gearTiles?.[index]?.tag;
 // Use the cooling tool's existing number for a short confirmation.
 // The normal cooldown continues underneath, including on touch.
 if(tag){
  write(tag,reply.text);
  dress(tag,index===1?frost:blast);
 }
 return reply;
}
const explosive=e=>e.weapon===2||e.weapon===11||e.weapon===15;
function armored(q,e){
 if(!e.victim||e.kind!==102||explosive(e))return false;
 const enemies=q.enemies;
 for(let i=(enemies?.length||0)-1;i>=0;i--){
  const z=enemies[i];
  if(z.id===e.victim)return !z.dead&&z.hp>0&&brute(z);
 }
 return false;
}
export function armorTip(v,q,p,busy){
 if(!p||p.hp<=0||p.away||q.phase!=='playing'&&q.phase!=='break'){
  v.plateTip=null;return false;
 }
 const events=q.events,tick=Math.round(q.time*20),floor=q.eventFloor||0;
 if(!events?.length&&!v.plateTip){
  if(p.guardUntil>q.time&&q.phase==='playing')guardFlash(v,q,p,tick,floor);
  return false;
 }
 let a=v.plateTip;
 if(!a||a.owner!==p.id||a.life!==p.respawn||a.seed!==q.seed||a.wave!==q.wave||q.time<a.time){
  a=v.plateTip={owner:p.id,life:p.respawn,seed:q.seed,wave:q.wave,until:0,seen:new Set(),seq:-1};
 }
 a.time=q.time;
 const seq=q.event??events?.[events.length-1]?.seq;
 let confirmed=false;
 if(seq>a.seq){
  const previous=a.seq;
  a.seq=seq;
  let shot=null,multiple=false;
  for(let i=(events?.length||0)-1;i>=0;i--){
   const e=events[i];
   if(e.seq<=previous)break;
   const at=Math.round(e.at*20);
   if(at<floor||tick-at>5)break;
   if(!(at<=tick))continue;
   if(a.target&&e.victim===a.target&&(e.kind>=104&&e.kind<=105||
      e.owner===p.id&&(e.kind===103||explosive(e)))){
    // The shooter found the counter or the brute fell. Clear the lesson.
    a.until=0;a.target=0;a.pending=null;
   }
   if(e.owner!==p.id)continue;
   if(e.kind===131)a.caught=at;
   else if(e.kind===138||e.kind===140){
    if(!(Number.isInteger(e.mat)&&e.mat>=0&&e.mat<=24))continue;
    // A refresh can extend a freeze without catching a new enemy.
    if(e.kind===138)a.pulse={end:at+12,text:e.mat?'ICE '+e.mat:'PULSE'};
    else a.burst={end:at+12,text:'HIT '+e.mat};
   }else if(e.kind>=102&&e.kind<=105){
    if(shot)multiple=true;
    else shot=e;
   }
  }
  if(q.phase==='playing'&&shot){
   // Label only a single confirmed hit payment. Never relabel a kill,
   // a grouped volley, a bonus or a teammate's assist.
   const line=v.receipts?.[0];
   const paid=!multiple&&line&&line[0]===q.time&&!line[2]&&line[1]===10*v.factor&&
      Math.round(p.hitAt*20)===Math.round(shot.at*20);
   const teach=shot.kind===102&&q.time>=a.until&&!a.seen.has(shot.victim);
   if((paid||teach)&&armored(q,shot)){
    if(paid)line[2]='ARMOR';
    if(teach){a.target=shot.victim;a.pending=shot;confirmed=true;}
   }else if(paid&&shot.kind===103&&shot.victim&&!explosive(shot)&&shot.weapon!==12&&shot.weapon!==17){
    line[2]='HEADSHOT';
   }
  }
 }
 if(a.pulse)a.pulse=p.fields&255?fieldReply(v,1,a.pulse,tick):null;
 if(a.burst)a.burst=p.fields&65280?fieldReply(v,2,a.burst,tick):null;
 if(q.phase!=='playing')return false;
 if(p.guardUntil>q.time)guardFlash(v,q,p,tick,floor);
 // A brief overlap with another prompt mustn't consume the lesson.
 // Discard it after the same five-tick window as other hit confirmations.
 if(a.pending){
  const at=Math.round(a.pending.at*20);
  if(at<floor||tick-at>5||!busy&&!confirmed&&!armored(q,a.pending))a.pending=null;
  else if(!busy){
   a.seen.add(a.target);a.until=q.time+1.6;a.pending=null;
  }
 }
 return !busy&&q.time<a.until-.00001;
}
