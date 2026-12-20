import {roundMap,sharedTurns} from './rounds.js';
// A strike is a single immutable room record. The change feed is
// normally immediate. If a notification is folded into another one,
// recover the original record from the room, including its rounded
// coordinates. Only retry an absent record, with the very same key.
import {Receipts} from './receipts.js';
const key=a=>a.tick+"/"+a.owner+"/"+a.tool+"/"+a.seed;
// The history check is a last resort. Allow in-flight notifications
// to land first. Ordinary strike delivery, prompts and steerable shots
// never wait for the history check.
const horizon=720,travel=24;
function tag(a){
 const h=Math.imul(Math.imul(a.owner,0x85ebca77)^a.tick,0xc2b2ae35)^a.seed;
 const v=Math.imul(h^(h>>>16),0x7feb352d);
 return (v^(v>>>15))||1;
}
function copyShield(h){
 const copy={mask:h.mask,seal:h.seal};
 if(h.clock)copy.clock=h.clock;
 return copy;
}
export class Delivery{
 constructor(){
  this.confirmedRows=new WeakSet();
  this.out=new Map();this.buffer=new Map();this.oldest=Infinity;
  this.receipts=new Receipts();this.review=0;this.sharedUntil=0;
  this.sent=0;this.confirmed=0;this.found=0;this.resent=0;this.missed=0;
  this.epoch=-1;this.scanAt=0;this.auditAt=0;this.hadGap=false;this.nextGapCheck=0;
 }
 // A local change can be echoed before the server has the write.
 // Keep the original (never a remote ray) independently of steering
 // and the short signature ring. Covers a full seat lease plus jitter.
 rememberLaunch(a){
  if(a.tool!==0||!a.owner||!sharedTurns(a.v)||a.tick<=this.epoch)return;
  const shots=this.launches??=new Map(),k=key(a);
  if(shots.has(k))return;
  if(shots.size>=24)shots.delete(shots.keys().next().value);
  shots.set(k,{a:{...a},ticket:{},next:0,tries:0});
 }
 // Rows are immutable. Cache just the presence ticket, not another
 // copy of the command, for the lifetime of its room object.
 observed(row,a){
  this.confirmedRows.add(row);
  if(a.tool!==0||!this.launches?.size)return;
  const p=this.launches.get(key(a));
  if(p&&a.v===p.a.v)(this.tickets??=new WeakMap()).set(row,p.ticket);
 }
 // A seat can stop writing while it continues receiving every shot.
 // Compare the same closed interval on both pages, independent of
 // arrival order. The word can only select an already verified copy.
 // It can never create a launch, retire a write, or grant a turn.
 receipt(through,margin=travel){
  let word=0x73686f74;
  const marks=this.rockets;
  if(marks)for(const r of marks.values())
   if(r.tick>through-horizon&&r.tick<=through-margin)word^=r.word;
  return word>>>0;
 }
 writer(through,clock){
  if(!through||through>clock+4)return;
  // Only an actual backwards jump can signal snapshot replacement.
  // Repeated reads of one frozen seat are not new disconnections.
  if(this.published>through+54&&this.launches?.size)this.review=0;
  this.published=through;
 }
 // Each original contributes one word, regardless of arrival order.
 // Recover a single, an unambiguous pair, or a consecutive burst
 // from one shooter. A valid check can only repeat the sender's own
 // recent originals. It cannot reconstruct or admit a new command.
 missingShots(delta,from,until){
  const seen=new Map(),groups=new Map();
  let missing=null,ambiguous=false;
  for(const [k,r]of this.rockets||[]){
   if(r.tick<from||r.tick>until)continue;
   if(r.word===delta){
    if(missing)ambiguous=true;
    missing=[k];
   }
   const other=seen.get(r.word^delta);
   if(other!==undefined){
    if(missing)ambiguous=true;
    missing=[other,k];
   }
   if(seen.has(r.word))ambiguous=true;
   seen.set(r.word,k);
   let rows=groups.get(r.owner);
   if(!rows)groups.set(r.owner,rows=[]);
   rows.push({key:k,t:r.tick,word:r.word});
  }
  if(ambiguous||missing)return ambiguous?null:missing;
  // For an interrupted burst, records immediately before or after
  // the gap may already be present. Compare the intervening range.
  let burst=null;
  for(const rows of groups.values()){
   if(rows.length<3)continue;
   rows.sort((a,b)=>a.t-b.t||a.word-b.word);
   seen.clear();seen.set(0,0);
   let sum=0;
   for(let j=0;j<rows.length;j++){
    sum^=rows[j].word;
    const i=seen.get(sum^delta);
    if(i!==undefined){
     if(burst)return null;
     burst=rows.slice(i,j+1).map(r=>r.key);
    }
    if(seen.has(sum))return null;
    seen.set(sum,j+1);
   }
  }
  return burst;
 }
 copyMissing(keys){
  if(!keys)return;
  for(const k of keys){
   const p=this.launches.get(k);
   if(p&&!p.relayed){p.copy=true;this.recheck=true;}
  }
 }
 checkReceipt(lane,peer,clock){
  const at=peer.through;
  if(!peer.roundCheck||!(at>this.epoch&&at>=clock-30&&at<=clock+4&&at>(lane.seenWord||0)))return;
  lane.seenWord=at;
  const difference=this.receipt(at)^peer.roundCheck;
  // A returning control stream can hide missing launches without
  // a gap in its clock. Require agreement on independent updates.
  if(!difference||lane.difference!==difference||at-lane.firstWord>30){
   lane.difference=difference;lane.firstWord=at;lane.searched=false;return;
  }
  if(at-lane.firstWord<6||lane.searched)return;
  lane.searched=true;
  if(this.receipt(at,12)===peer.roundCheck)return;
  this.copyMissing(this.missingShots(difference,at-horizon+1,at-travel));
 }
 resume(last,clock,peer){
  if(!this.launches?.size||!(last>this.epoch&&last>0&&clock-last>=66))return;
  const from=Math.max(clock-horizon,last-travel);
  let until=clock-12;
  if(peer?.roundCheck&&peer.through>=clock-30&&peer.through<=clock+4){
   const delta=this.receipt(peer.through)^peer.roundCheck;
   if(!delta||this.receipt(peer.through,12)===peer.roundCheck)return;
   until=Math.min(until,peer.through-travel);
   const keys=this.missingShots(delta,from,until);
   if(keys){this.copyMissing(keys);return;}
  }
  // No usable receipt or several senders with an irregular loss.
  // The lease still bounds the only interval eligible for a retry.
  for(const p of this.launches.values())if(!p.relayed&&p.a.tick>=from&&p.a.tick<=until){
   p.copy=true;this.recheck=true;
  }
 }
 posted(a,now,sticky=false){
  if(!roundMap(a.v)||!a.owner||a.tick<=this.epoch)return;
  const k=key(a);
  this.sent++;this.receipts.remember(a);
  this.out.set(k,{a,now,check:now+28,tries:0,sticky});
 }
 // An action being reported by both the ordinary stream and a
 // late lookup is common. It must not invalidate a prepared fall.
 take(a,hint=false,survival=false,cover){
  if(!roundMap(a.v))return true;
  if(a.tool===250){
   if(a.tick>this.epoch){
    this.epoch=a.tick;this.receipts.cut(a.tick);
    if(this.rockets)for(const [k,r]of this.rockets)if(r.tick<=a.tick)this.rockets.delete(k);
    if(this.launches)for(const [k,p]of this.launches)if(p.a.tick<=a.tick)this.launches.delete(k);
    if(this.impacts)for(const [id,b] of this.impacts)if(b.tick<=a.tick)this.impacts.delete(id);
    for(const [k,p]of this.out)if(p.a.tick<=a.tick){this.out.delete(k);this.sent--;}
    for(const [k,t]of this.buffer)if(t<=a.tick)this.buffer.delete(k);
   }
   return true;
  }
  const k=key(a);
  if(a.tool===20){
   // A second traffic start becomes redundant as soon as a peer's
   // start for this same run arrives. Do not keep retrying it.
   for(const [id,p]of this.out)if(id!==k&&p.a.tool===20&&p.a.tick>this.epoch&&a.tick>this.epoch){
    this.out.delete(id);this.sent--;
   }
  }
  // A seat signal can run the agreed input immediately. Keep retrying
  // the room record until the ordinary log has really acknowledged it.
  if(!hint&&this.out.delete(k))this.confirmed++;
  if(a.tick<=this.epoch)return false;
  if(this.buffer.has(k)){
   // A relay can beat the room row with only half of the roster check.
   // Repair the cached evidence without delivering another worker edit.
   if(survival&&!hint&&cover?.seal&&cover.mask){
    const saved=this.impacts?.get(k);
    if(saved&&saved.v===a.v&&!!saved.alt===!!a.alt)
     saved.shield=copyShield(cover);
   }
   return false;
  }
  this.buffer.set(k,a.tick);
  if(a.tool===0&&a.owner&&sharedTurns(a.v)&&!survival){
   const marks=this.rockets??=new Map();
   if(marks.size>=320&&!marks.has(k))marks.delete(marks.keys().next().value);
   marks.set(k,{tick:a.tick,word:tag(a),owner:a.owner});
  }
  if(this.buffer.size===1||a.tick<this.oldest)this.oldest=a.tick;
  // The election may outlive the room row. Keep only the latest volley
  // of full blast rays, separate from the existing deduplication keys.
  if(survival&&(a.v===2||a.v===5||a.v===101)&&(a.tool===71||a.tool===70&&a.mat>=3)){
   const impacts=this.impacts??=new Map();
   if(impacts.size>=80)impacts.delete(impacts.keys().next().value);
   const {v,tick,owner,tool,seed,mat,x,y,z,ox,oy,oz,dx,dy,dz}=a;
   const saved={v,tick,owner,tool,seed,mat,x,y,z,ox,oy,oz,dx,dy,dz};
   if(a.alt||a.shield||cover){
    if(a.alt)saved.alt=true;
    const proof=a.shield||cover;
    if(proof)saved.shield=copyShield(proof);
   }
   impacts.set(k,saved);
  }
  if(this.buffer.size>1536){
   // Long flights write steering updates, but only recent ones can
   // be part of a delivery search. The simulation deduplicates the
   // entire immutable journal independently.
   // A join can deliver whole pages newest first. Skip a sweep only
   // when even the oldest possible record is in range. A reset or FIFO
   // eviction can leave this bound too low, costing at most an extra scan.
   const cut=a.tick-258;
   if(!(this.oldest>=cut)){
    this.oldest=Infinity;
    for(const [v,t] of this.buffer){
     const expiry=t+(t<cut&&v.includes("/0/")?horizon-258:0);
     if(expiry<cut)this.buffer.delete(v);
     else if(expiry<this.oldest)this.oldest=expiry;
    }
   }
   if(this.buffer.size>2048)this.buffer.delete(this.buffer.keys().next().value);
  }
  return true;
 }
 recover(now,clock,checkPeer,list,queue,send,crew=false,relay){
  let due=false;
  if(this.out.size&&now>=this.scanAt){
   for(const p of this.out.values())if(now>=p.check){due=true;break;}
  }
  // A peer may miss both a change notification and the brief
  // interval when the rolling action count exposes the hole. Check
  // the room independently while sharing a run, never per frame.
  if(crew)this.sharedUntil=now+4800;
  const resumed=crew&&this.recheck!=null;
  const inspect=now<this.sharedUntil&&(now>=this.review||resumed);
  const gap=!!(checkPeer||this.receipts.lost.size);
  const routine=inspect||gap&&now>=this.auditAt;
  // A folded notification can leave a confirmed strike in the room
  // just after a healthy audit. Look once when a gap first appears.
  // Preserve the next scheduled search if the strike has yet to arrive.
  const early=gap&&!this.hadGap&&now>=(this.nextGapCheck||0)&&!routine;
  this.hadGap=gap;
  const audit=routine||early;
  if(inspect)this.review=now+367;
  if(!due&&!audit)return;
  if(early)this.nextGapCheck=now+133;
  if(routine)this.auditAt=now+133;
  if(!early||due)this.scanAt=now+21;
  let marker=null;
  // The room can contain thousands of immutable strikes. Revisit
  // the list for missed notifications but do not unpack a record
  // after its authoritative copy has been consumed. Seat hints,
  // future actions and not-yet-visible records cannot enter this set.
  const known=this.confirmedRows||(this.confirmedRows=new WeakSet());
  const verify=inspect&&this.launches?.size;
  const tickets=verify&&this.tickets;
  const pass=verify?{}:null;
  for(const row of list()){
   if(known.has(row)){
    if(tickets){
     const t=tickets.get(row);
     if(t)t.pass=pass;
    }
    continue;
   }
   const a=row.strike;
   if(!a||!roundMap(a.v))continue;
   if(a.tick<=this.epoch){known.add(row);continue;}
   // A reset can reach the room log without waking every page.
   // It remains authoritative after an absence, even when ordinary
   // shots are too old to look up. Only deliver the latest real mark.
   if(a.tool===250){
    if(audit&&a.tick<=clock+42&&(!marker||a.tick>marker.tick))marker=a;
    continue;
   }
   const span=a.tool===0&&crew&&sharedTurns(a.v)?horizon:276;
   const recent=audit&&a.tick>=clock-span&&a.tick<=clock+42;
   if(!recent&&!this.out.size)continue;
   const k=key(a);
   if(this.out.has(k)||recent&&!this.buffer.has(k)){
    this.found++;
    if(a.tool===70&&a.mat>=3||a.tool===71)queue(a,false,row['outbreak/cover']);
    else queue(a);
   }
   if(this.buffer.has(k)&&!this.out.has(k)){
    this.observed(row,a);
    if(verify&&a.tool===0){
     const t=this.tickets?.get(row);
     if(t)t.pass=pass;
    }
   }
  }
  // The session applies the newest reset before that batch's edits,
  // including any later launch already confirmed on this page.
  if(marker){this.found++;queue(marker);}
  // A restored snapshot can remove a locally acknowledged record.
  // Restore missing originals together, before retrying anything else.
  // For a returning peer whose copy alone was lost, give it one short
  // second look at the affected interval. No permanent duplicate log.
  if(verify)for(const [k,p]of this.launches){
   const a=p.a;
   if(a.tick<=this.epoch||a.tick<clock-horizon){this.launches.delete(k);continue;}
   if(this.out.has(k)||!this.buffer.has(k)||a.tick>clock-6)continue;
   if(p.ticket.pass!==pass){
    if(crew&&now>=p.next&&p.tries<2){
     if(!p.tries)this.restored=(this.restored||0)+1;
     p.next=now+1080;p.tries++;p.relayed=true;this.resent++;send({...a});
    }
   }else if(resumed&&relay&&p.copy&&!p.relayed&&a.tick<=clock-12){
    p.relayed=true;this.relayed=(this.relayed||0)+1;relay({...a});
   }
   p.copy=false;
  }
  if(resumed)this.recheck=null;
  if(!due)return;
  for(const [k,p] of this.out){
   if(now<p.check)continue;
   if(p.sticky?now-p.now>6700||clock-p.a.tick>445:now-p.now>1570||clock-p.a.tick>145){
    this.out.delete(k);this.missed++;
   }else if(now-p.now>138&&p.tries<(p.sticky?9:3)){
    p.tries++;this.resent++;p.check=now+106*p.tries;
    send(p.a);
   }else p.check=now+83;
  }
 }
 clear(){
  this.launches?.clear();this.rockets?.clear();this.tickets=null;this.recheck=null;this.published=0;
  this.confirmedRows=new WeakSet();
  this.out.clear();this.buffer.clear();this.impacts?.clear();this.epoch=-1;this.hadGap=false;this.nextGapCheck=this.auditAt=this.scanAt=this.review=this.sharedUntil=0;this.receipts=new Receipts();
 }
}
