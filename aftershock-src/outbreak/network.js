import {serviceNear,serviceOffer,serviceRequest} from './gale.js';
import {powerRequest} from './power.js';
import {remapLamps} from './afterglow.js';
import {acknowledgeFields,pendingGrenade,grenadeReceipts,tossBearing} from './combat/fieldItems.js';
import {valid,rememberVisit,closingStamp} from './control.js';
import {protection,holdBlast,addCopy,contactTime} from './cover.js';
import {Channel} from './codec.js';
import {checkpointState,saveStamp,rememberBank} from './record.js';
import {sightTag,previousShot} from './history.js';
import {recordSight} from './sight.js';
import {impactSeed,mergeFlights,projectile,retireFlight} from './combat/flight.js';
import {advance,newRun,stepSeconds} from './survival.js';
import {shotNumber} from '../games/shifts.js';
import {zombieMap} from '../games/entry.js';
import {Starter} from '../games/starter.js';
import {thrust} from '../solid/rocket.js';
import * as combat from './combat/index.js';

const hand='outbreak/control',record='outbreak/record';
const emptyEvents=Object.freeze([]);
const magazines=['a0','a1','a2'];
function playerById(players,id){
 for(let i=0;i<players.length;i++)if(players[i].id===id)return players[i];
}
function hasSeat(rows,seat){
 for(let i=0;i<rows.length;i++)if(rows[i].seat===seat)return true;
 return false;
}
const byArrival=(a,b)=>a.joined-b.joined||a.seat-b.seat;
const live=(q,tick)=>q.stamp>0&&tick-q.stamp<105&&tick-q.stamp>=-18;
// At the end of a handoff the last sealed payment can arrive for one
// draw between the lease expiring and the next 50 ms election.
const wakeable=(crew,q,tick)=>live(q,tick)||q.sum&&q.stamp>crew.received&&
 q.stamp===crew.pendingAt&&q.owner===crew.pendingOwner;
const same=(a,b)=>a.heat===b.heat&&a.reset===b.reset;
// A checkpoint can beat its own control row to a successor. A delayed
// counter must not undo its acknowledgement and fire again on catch-up.
// Each byte wraps independently. Only compare the short arc while the
// samples are close enough to rule out 128 distinct presses.
function behind(p,h){
 if(!p.handAt)return false;
 if(h.stamp<p.handAt)return true;
 if(h.edges===p.edges||h.stamp-p.handAt>255)return false;
 for(let shift=0;shift<32;shift+=8){
  if(((h.edges>>>shift)-(p.edges>>>shift))&128)return true;
 }
 return false;
}
// A guest edge can arrive immediately after a 50 ms host poll. The
// earliest safe poll may spend one fixed step ahead of the clock. The
// negative remainder is retained, so spamming controls cannot create
// extra shots, shorten a reload or increase the long-term simulation rate.
// Only the elected writer checks current seats. No damage or targets are
// supplied by the sender. The normal roster, sight and cover checks run.
const switches=new WeakMap();
function controlsOf(h){return (h.buttons&14)|((h.aid||0)<<4);}
function pendingControl(c,h,tick,remember=false){
 if(!h||!h.id||!h.seat||h.seat===c.owner||!h.visitor||h.retired||!h.stamp||h.unconfirmed||h.stale||
    h.stamp<h.joined||h.stamp>tick||tick-h.stamp>21||!same(h,c))return false;
 const p=playerById(c.world.players,h.id);
 if(!p||p.away||p.flightOwner||p.seat!==h.seat||p.respawn!==h.respawn||!p.handAt||
    h.joined>p.handAt||behind(p,h)||!valid(h))return false;
 const bits=controlsOf(h),prior=switches.get(p)||0;
 if(remember&&prior!==bits)switches.set(p,bits);
 if(prior!==bits||h.edges!==p.edges)return true;
 if(!(h.buttons&1)&&p.gear.charge>0)return true;
 const knife=((h.knifeCount||0)-(p.knifeCount||0))&255;
 if(knife&&knife<128)return true;
 const before=(p.fields>>>16)&255,after=h.fields||0;
 const slow=(after-before)&15,toss=((after>>>4)-(before>>>4))&15;
 return !!(slow&&slow<8||toss&&toss<8);
}
function wakeWriter(c,tick){
 if(c.solo||!c.isHost||c.source!==c.owner||c.world.players.length<2||
    c.recovery)return false;
 // Usually this stream contains only our own hand. A tap while paying
 // back a prior early step is checked again at the first available poll.
 const rows=c.checkHeld||typeof changed!=='function'?having(hand):changed(hand);
 c.checkHeld=false;
 for(const row of rows){
  const h=row[hand];
  if(!pendingControl(c,h,tick))continue;
  if(c.world.phase==='lost'){if(h.buttons&8)return true;continue;}
  // At 120 Hz an input can arrive on the second draw of the same
  // room tick. Save that wakeup until the next stamp is available.
  if(tick<=c.received||c.clock+1e-8<0){c.checkHeld=true;return false;}
  return true;
 }
 return false;
}
function paused(p){
 return {id:p.id,seat:p.seat,stamp:p.handAt,x:p.x,y:p.y,z:p.z,eye:1.65,
  dx:0,dy:0,dz:0,respawn:p.respawn,edges:p.edges,knifeCount:p.knifeCount,fields:p.fields>>>16&255,slot:0,buttons:0};
}
// Last Ride Out measures Hold from the last received input, not from
// the guest's send clock. Distinguish a delayed stream from one frozen
// row. Never renew a hold by polling that same row, or across lives.
// This writer-local evidence disappears on a checkpoint handoff.
const arrivals=new WeakMap();
function delayedActions(crew,h,tick){
 if(!crew.isHost||crew.solo||!crew.source||h.seat===crew.owner||
    !h.visitor||h.unconfirmed||h.retired)return;
 const p=playerById(crew.world.players,h.id);
 if(!p||p.seat!==h.seat||p.respawn!==h.respawn||p.away||!(p.hp>0)||
    !p.handAt||h.joined>p.handAt||h.stamp<p.handAt)return;
 let a=arrivals.get(p);
 const same=a&&a.seat===h.seat&&a.joined===h.joined&&a.life===h.respawn;
 if(same&&h.stamp===a.stamp){
  if(!(h.buttons&2)||tick-a.tick>21)a.hold=false;
  if(h.stamp===p.handAt)a.stream=false;
  return a;
 }
 if(h.stamp<=p.handAt||tick-h.stamp>=48)return;
 // At 20 Hz allow one missed sample before a new delayed action.
 // An established rescue tolerates the donor's full 360 ms timeout.
 const next=same&&a.stamp===p.handAt&&tick>a.tick;
 const takeover=crew.source!==crew.owner;
 const stream=!takeover&&next&&tick-a.tick<=6&&h.stamp-a.stamp<=6;
 // On a handoff, a newer hold may continue the same helper's rescue
 // from a sealed checkpoint. Never restore a pulse or a throw from it.
 const hold=!!(h.buttons&2)&&(tick-h.stamp<=21||stream||
  takeover&&crew.world.players.some(q=>q.rescuer===p.id&&q.revive>0)||
  next&&a.hold&&tick-a.tick<=21&&h.stamp-a.stamp<=21);
 if(!a)arrivals.set(p,a={});
 a.seat=h.seat;a.joined=h.joined;a.life=h.respawn;
 a.tick=tick;a.stamp=h.stamp;a.hold=hold;a.stream=stream;
 return a;
}
// An irregular poll can put a fresh press just before the weapon is
// ready. Keep that single sight for at most two more 50 ms steps. The
// hand is acknowledged normally, so an election cannot replay it.
function tapRow(rows){
 for(let i=0;i<rows.length;i++)if(!rows[i].p)return rows[i];
 const a={};
 rows.push(a);
 return a;
}
function replayTap(a,h){
 const r=a.replay??={};
 r.id=h.id;r.seat=h.seat;r.stamp=h.stamp;r.respawn=h.respawn;r.edges=h.edges;r.slot=h.slot;
 r.knifeCount=h.knifeCount;r.knifeStart=h.knifeStart;r.fields=h.fields;r.fieldStart=h.fieldStart;
 r.tossAim=h.tossAim;r.aid=h.aid;r.service=h.service;r.buttons=h.buttons|1;
 r.x=h.x;r.y=h.y;r.z=h.z;r.eye=a.eye;r.dx=a.dx;r.dy=a.dy;r.dz=a.dz;
 return r;
}
function triggers(crew,hands,tick,remaining){
 const w=crew.world,held=Array.isArray(crew.onsets)?crew.onsets:null;
 if(remaining>=6&&!held)return hands;
 let sample=hands,queue=held,keep=false;
 for(let i=0;i<hands.length;i++){
  const h=hands[i],a=held&&playerById(held,h.id);
  if(h.stale||h.unconfirmed||h.stamp>tick||h.buttons&2)continue;
  if(a&&h.seat===a.seat&&h.joined===a.joined&&h.respawn===a.respawn&&h.edges===a.edges&&
     h.stamp>=a.stamp&&tick-a.tick<=12&&w.frame-a.frame<=2){
   const p=a.p,g=p.gear;
   if(!w.players.includes(p)||!p.hp||p.away||p.seat!==a.seat||p.respawn!==a.respawn||
      p.edges!==a.edges||g.serial!==a.serial||g.slot!==a.slot||g.reload||g.cycle||
      !g[magazines[g.slot]]||Math.hypot(h.x-a.x,h.y-a.y,h.z-a.z)>.65)continue;
   if(g.cooldown>stepSeconds&&w.frame-a.frame<2){
    a.keep=keep=true;
   }else if(!(h.buttons&1)&&h.stamp>a.stamp){
    // Never turn a released tap toward a later camera. Combat traces
    // from current feet against the current scene, including new cover.
    if(sample===hands){
     sample=crew.tapHands??=[];
     for(let j=0;j<hands.length;j++)sample[j]=hands[j];
     sample.length=hands.length;
    }
    sample[i]=replayTap(a,h);
   }
   continue;
  }
  const age=h.slot>>>4;
  if(remaining>=6||!(h.buttons&1)||!age||tick-h.stamp+age>6||
     remaining>=3&&h.stamp-age+1>tick-remaining)continue;
  const p=playerById(w.players,h.id);
  if(!p||!p.hp||p.away||p.seat!==h.seat||h.respawn!==p.respawn||!p.handAt||
     h.stamp-p.handAt>14||edge(p.edges,0)!==h.edges)continue;
  const g=p.gear;
  if(g.reload||g.cycle||!g[magazines[g.slot]]||g.cooldown<=stepSeconds||g.cooldown>3*stepSeconds)continue;
  if(!queue)queue=crew.tapRows??=[];
  const b=a||tapRow(queue);
  b.p=p;b.id=h.id;b.tick=tick;b.frame=w.frame;b.seat=h.seat;b.joined=h.joined;
  b.stamp=h.stamp;b.respawn=h.respawn;b.edges=h.edges;b.x=h.x;b.y=h.y;b.z=h.z;
  // In solo the transmitted hand may already face away from the tap.
  // Buffer the same sight that intent() used for the first attempt.
  const view=h.view||h;
  b.eye=view.eye;b.dx=view.dx;b.dy=view.dy;b.dz=view.dz;
  b.serial=g.serial;b.slot=g.slot;b.keep=keep=true;
 }
 // Every hand names one unique survivor. Retire unmatched rows only
 // after sampling all seats, so reordering cannot steal a pending tap.
 if(queue)for(let i=0;i<queue.length;i++){
  const a=queue[i];
  if(a.keep)a.keep=false;
  else {a.p=null;a.id=0;}
 }
 crew.onsets=keep?queue:null;
 return sample;
}
// Identity, eye and even the seat can trail the heartbeat. Remember
// its original expiry for landing only, never as a vote or an input.
function observeHand(probe,epoch,q,tick){
 // A departing player can disappear entirely before either save
 // arrives. Their retirement carries the old stamp, never a new one.
 const stamp=q.retired||closingStamp(q,tick)||q.stamp;
 if(!(stamp>0&&tick-stamp>=-18&&tick-stamp<105&&
      (!q.joined||q.joined>=q.heat)&&stamp>=(q.joined||q.heat)))return;
 rememberVisit(probe,q,stamp,tick);
 if(stamp<=(probe.handLease?.stamp||0))return;
 if(q.retired?!!q.seat&&(q.id||q.joined):q.seat||q.visitor&&q.id&&q.joined&&q.eye>=.35&&q.eye<=2.35)
  probe.handLease={heat:epoch.heat,reset:epoch.reset,stamp,seat:q.seat,joined:q.joined};
}
// A successor can publish and leave before either of its banks arrives.
// Only a writer marks a final save. This hint can delay promotion until
// the original deadline, never vote or replace a checked game state.
function closingSave(crew,h,tick){
 const at=closingStamp(h,tick);
 if(tick-at<105&&at>(crew.received||0)&&at>(crew.pendingAt||0)){
  crew.pendingAt=at;crew.pendingOwner=h.seat;
 }
}
// The same radio can return as a follower of a different writer.
// Only a visit already underway at the verified save can reserve it.
// A clean exit names the actual final save, even after a quieter hand.
function observeWriter(crew,q,tick,verified=false){
 if(q.joined>crew.received)return;
 const retired=q.retired||closingStamp(q,tick);
 const stamp=retired||q.stamp;
 if(!stamp||stamp<q.joined||tick-stamp< -18||tick-stamp>=105)return;
 const last=crew.exit;
 if(last?.seat===q.seat&&last.joined>q.joined)return;
 if(retired){
  if(last?.seat!==q.seat||last.joined<q.joined||!last.retired||stamp>last.stamp)
   crew.exit={seat:q.seat,joined:q.joined,stamp,retired:true};
 }else if(stamp>crew.received&&(verified||q.visitor&&q.joined&&valid(q))){
  if(last?.seat!==q.seat||q.joined>last.joined)
   crew.exit={seat:q.seat,joined:q.joined,stamp};
  else if(!last.retired&&stamp>last.stamp)last.stamp=stamp;
 }
}
// Process all row changes before choosing the fast path. Partial hands
// and closing writers still reserve exactly the same leases.
function collectHand(group,epoch,tick,crew,probe,q,one){
 if(!same(q,epoch)||q.joined>tick+18)return;
 if(probe)observeHand(probe,epoch,q,tick);
 // The departing writer's last hand can beat both banks to a new
 // arrival. Give that run the rest of its lease to arrive before
 // creating wave one. A retirement never votes or holds a valid bank.
 if(q.seat&&q.retired>0&&q.retired>=q.joined&&tick-q.retired>=-18&&tick-q.retired<105){
  group.pending=true;
 }
 if(crew&&!crew.isHost&&q.finalSave)closingSave(crew,q,tick);
 if(crew&&!crew.isHost&&q.seat&&q.seat===crew.source){
  if(q.joined>crew.received)group.revisit=true;
  else observeWriter(crew,q,tick);
 }
 // Dormant inventory rows have neither a camera nor a heartbeat.
 // Never reclaim a control whose seat is still on the way. A new
 // page without its first stamp is not a vote or a retirement.
 if(q.seat?!q.stamp&&!q.retired:q.stamp||q.eye){
  if(!q.retired&&(!q.stamp||live(q,tick))){
   if(!group.partialSeats)group.partialSeats=new Set();
   group.partialSeats.add(q.seat||0);
   if(q.stamp)group.pending=true;
  }
  return;
 }
 if(q.seat&&(!q.joined||!valid(q))){
  if(live(q,tick)){
   group.pending=true;
   if(!group.incomplete)group.incomplete=new Set();
   group.incomplete.add(q.seat);
  }
  return;
 }
 if(!q.id)return;
 if(!q.seat&&one)group.dormant.push(one);
 else if(!q.seat)return;
 group.rows[group.count++]=q;
}
// With one live radio per visitor there is nothing to merge or retire.
// Insertion order breaks ties just as it does in the full election.
// A visit change, even on the same radio, still goes through scan().
function directHands(group,tick){
 const {rows,hands}=group;
 if(rows.length>10)return false;
 for(let i=0;i<rows.length;i++){
  const h=rows[i];
  if(!h.visitor||h.id!==h.seat||h.retired||closingStamp(h,tick)||!live(h,tick))return false;
  for(let j=0;j<i;j++)if(rows[j].id===h.id||rows[j].visitor===h.visitor)return false;
  let j=i;
  while(j&&byArrival(hands[j-1],h)>0){hands[j]=hands[j-1];j--;}
  hands[j]=h;
 }
 hands.length=rows.length;
 return true;
}
// Landing probes and retirement checks get their own group. Only a
// synchronous crew poll borrows the arrays until the following scan.
function pollGroup(){
 return {rows:[],dormant:[],hands:[],banks:[]};
}
function roster(epoch,tick,crew,probe){
 const group=crew?(crew.poll??=pollGroup()):pollGroup();
 const {rows,dormant,hands}=group,mine=crew?.control[hand];
 group.count=0;dormant.length=0;
 group.pending=false;group.incomplete=group.partialSeats=group.revisit=undefined;
 group.pendingWriter=group.ownStamp=group.ownPartial=undefined;
 for(const one of having(hand))if(one!==crew?.control)collectHand(group,epoch,tick,crew,probe,one[hand],one);
 if(mine)collectHand(group,epoch,tick,crew,probe,mine);
 rows.length=group.count;
 group.direct=directHands(group,tick);
 if(!group.direct)resolveHands(group,tick,crew,mine);
 else group.ids=group.latest=group.oldest=null;
 // A partial echo of a seat with a complete heartbeat casts no vote.
 if(group.incomplete){
  for(const h of hands)group.incomplete.delete(h.seat);
  if(!group.incomplete.size)group.incomplete=undefined;
 }
 return group;
}
function resolveHands(group,tick,crew,mine){
 const {rows,hands}=group;
 const ids=group.ids=new Map(),latest=group.latest=new Map(),oldest=group.oldest=new Map();
 // Player references and dormant rows can resolve after the first
 // heartbeat. Keep the oldest identity and take only the newest input.
 for(const q of rows)if(q.visitor){
  const first=oldest.get(q.visitor);
  if(!first||byArrival(first,q)>0)oldest.set(q.visitor,q);
 }
 for(const row of rows){
  const id=oldest.get(row.visitor)?.id||row.id;
  let q=row;
  if(id!==row.id){
   if(row===mine){crew.id=id;mine.id=id;}
   else{
    // The owner alone can acknowledge the change on its own row.
    const {seat,joined,stamp,retired,visitor,x,y,z,eye,dx,dy,dz,respawn,edges,startEdges,knifeCount,knifeStart,fields,fieldStart,tossAim,aid,service,slot,buttons}=row;
    q={id,seat,joined,stamp,retired,visitor,x,y,z,eye,dx,dy,dz,respawn,edges,startEdges,knifeCount,knifeStart,fields,fieldStart,tossAim,aid,service,slot,buttons,unconfirmed:true};
   }
  }
  const last=latest.get(id);
  if(!last||byArrival(last,q)<0)latest.set(id,q);
  // A departure can reach us before its zero heartbeat. Keep the
  // visit as a retirement marker, but never count it as a survivor.
  if(!q.seat||q.retired||closingStamp(q,tick)||!live(q,tick))continue;
  const old=ids.get(id);
  if(!old||byArrival(old,q)<0)ids.set(id,q);
 }
 // Retiring a replacement page must not reactivate the dormant page's
 // last position and controls. A menu return can reuse the radio,
 // so compare visits as well as seats until a fresh heartbeat arrives.
 let count=0;
 for(const h of ids.values()){
  const last=latest.get(h.id);
  if(h.seat===last.seat&&h.joined===last.joined||
     h.stamp>Math.max(last.joined,last.retired||last.stamp||0))hands[count++]=h;
 }
 hands.length=count;
 hands.sort(byArrival);
 if(count>10)hands.length=10;
}
const byBank=(a,b)=>b[record].stamp-a[record].stamp||a[record].owner-b[record].owner||
 (b[record].data?.[1]||0)-(a[record].data?.[1]||0);
function writer(entries,group,tick){
 // In a race between writers the earliest connected seat wins, even
 // if a different player published a slightly more recent stamp.
 // A long draw followed by a short one can publish two different
 // steps in one room tick. Use frame only as a read-order hint for
 // that writer. The checksum must still confirm every accepted step.
 if(entries.length===2){
  if(byBank(entries[0],entries[1])>0){
   const first=entries[0];entries[0]=entries[1];entries[1]=first;
  }
 }else if(entries.length>2)entries.sort(byBank);
 // The snapshot checksum covers the wave, not the owner field. Until
 // that identity arrives, only a complete bank of the first seated
 // writer can settle the election. A competing loss must not reset it.
 const anonymous=group.pendingWriter?.has(0);
 if(anonymous&&group.incomplete)return;
 // A partial control can only delay contested live checkpoints. Ignore
 // newly attached spectators, duplicate rows and expired writer leases.
 if(group.partialSeats){
  const owners=new Set(group.pendingWriter);
  for(const b of entries)if(live(b[record],tick))owners.add(b[record].owner);
  if(owners.size>1)for(const seat of owners){
   if((group.partialSeats.has(0)||group.partialSeats.has(seat))&&!group.hands.some(h=>h.seat===seat))return;
  }
 }
 // An arrival time still in transit reads as zero. It cannot safely
 // outrank (or concede to) a rival until both seats can be compared.
 if(group.incomplete)for(const seat of group.incomplete){
  if((group.pendingWriter?.has(seat)||entries.some(b=>b[record].owner===seat&&live(b[record],tick)))&&
     entries.some(b=>b[record].owner!==seat&&live(b[record],tick)))return;
 }
 for(let j=0;j<group.hands.length;j++){
  const h=group.hands[j];
  for(let i=0;i<entries.length;i++){
   const q=entries[i][record];
   if(q.owner===h.seat&&live(q,tick))return entries[i];
  }
  // A competing writer can already be showing Play again. Wait for
  // the winning seat's first bank before accepting a conflicting loss.
  if(anonymous||group.pendingWriter?.has(h.seat))return;
 }
 if(!anonymous)return entries[0];
}
function observeSave(probe,q,tick){
 const stamp=saveStamp(q,tick);
 if(stamp>(probe.pendingAt||0)){
  probe.pendingAt=stamp;probe.pendingOwner=q.owner;
 }
}
function checkpoints(epoch,tick,roster,owner,probe){
 const banks=roster.banks;
 let count=0,complete=false;
 for(const one of having(record)){
  const q=one[record];
  if(!same(q,epoch))continue;
  const status=checkpointState(q,tick);
  if(status&&probe){
   observeSave(probe,q,tick);
   if(owner&&(!q.owner||q.owner===owner||probe.bank?.has(one)))
    rememberBank(probe,one,saveStamp(q,tick),q.owner);
  }
  if(!status){
   // An expired stamp with its previous version cannot start a run.
   // Keep its position in an existing recovery search, though. The
   // version can finish arriving between two bounded recovery polls.
   if(q.owner&&q.version>>>31&&tick-q.stamp>=105&&(q.version&0x7fffffff)<q.stamp)banks[count++]=one;
   continue;
  }
  // On a same-radio return, an older bank may be readable before a
  // paid action or loss. Never choose a landing or resume writing from
  // that fallback until both halves arrive or the lease expires.
  if(owner&&(!q.owner||q.owner===owner)){
   const stamp=Math.max(q.stamp,q.version>>>31?q.version&0x7fffffff:0);
   if(stamp>0&&tick-stamp>=-18&&tick-stamp<105){
    // A quick return can see two writes at one tick, then lose
    // sight of the later one. A single older row is not the pair.
    roster.ownStamp=Math.max(roster.ownStamp||0,stamp);
    if(status<0)roster.ownPartial=Math.max(roster.ownPartial||0,stamp);
   }
  }
  if(status===1){complete=true;banks[count++]=one;continue;}
  roster.pending=true;
  if(!roster.pendingWriter)roster.pendingWriter=new Set();
  roster.pendingWriter.add(q.owner);
 }
 banks.length=complete?count:0;
 return banks;
}
// A late checksum, payload or owner can complete a bank we already
// tried. While paging through expired writers, remember only the
// headers that failed. Resume at the first changed row, keeping the
// same per-call limit on array reads for both landing and election.
function pauseRecovery(probe,rows,end){
 probe.next=end;
 probe.checked=rows.slice(0,end).map(one=>{
  const {owner,stamp,version,sum}=one[record];
  return {one,owner,stamp,version,sum};
 });
}
function retained(probe,one){
 const held=probe.held;
 if(!held||one!==held.one)return false;
 const q=one[record],saved=held[record];
 return q.owner===saved.owner&&q.stamp===saved.stamp&&q.sum===saved.sum;
}
// Pixel frames can arrive between the slower landing/election polls.
// Preserve their payload notifications even when no header changed.
export function watchRecovery(probe,tick,landing=false){
 // While waiting to land, a heartbeat can refresh and disappear
 // entirely between two polls. No snapshots or elections needed here.
 if(tick!==undefined)for(const one of having("outbreak/control")){
  const q=one[hand];
  if(same(q,probe))observeHand(probe,probe,q,tick);
 }
 // The three two-bank retries can also cover six single-bank reads.
 // Count the rows that could need decoding, excluding a verified copy
 // that crewArrival reuses. Even a blocked election costs one attempt.
 const spent=probe.wakeReads||0;
 const retry=landing&&probe.forSave&&spent<6&&tick<probe.check;
 let cost=0,wake=false;
 if(landing)for(const one of having(record)){
  const q=one[record];
  if(same(q,probe)){
   observeSave(probe,q,tick);
   rememberBank(probe,one,saveStamp(q,tick),q.owner);
   // A departing writer's last bank may be present for just this draw.
   // A torn payload can finish in pieces with the same header. Do
   // not spend a retry on a row we just read unless it changed.
   if(retry&&!retained(probe,one)){
    if(cost<2)cost++;
    if(!spent&&(!probe.triedSave||typeof changed!=='function')&&
       q.sum&&checkpointState(q,tick)===1)wake=true;
   }
  }
 }
 if((probe.checked||retry&&!wake)&&typeof changed==='function')for(const one of changed('outbreak/record')){
  const header=probe.checked?.find(b=>b.one===one);
  if(header)header.dirty=true;
  if(retry&&!wake){
   const q=one[record];
   if(q?.sum&&same(q,probe)&&!retained(probe,one)&&checkpointState(q,tick)===1)wake=true;
  }
 }
 if(wake&&cost&&spent+cost<=6){probe.wakeReads=spent+cost;probe.check=tick;}
}
function resumeRecovery(probe,rows){
 const checked=probe.checked;
 probe.checked=null;probe.next=0;
 if(!checked||checked.length>=rows.length)return 0;
 for(let i=0;i<checked.length;i++){
  const b=checked[i],one=rows[i],q=one[record];
  if(b.one!==one||b.dirty||q.owner!==b.owner||q.stamp!==b.stamp||
     q.version!==b.version||q.sum!==b.sum)return i;
 }
 return checked.length;
}
// A torn frame word can put a protected payment behind its sibling.
// Compare both verified frames on expiry, within the same read budget.
function sibling(q,row){
 const other=row?.[record];
 return other&&other.owner===q.owner&&other.stamp===q.stamp?other:null;
}
function readSave(channel,q,expired,other,probe){
 const held=probe?.held;
 const w=held&&q===held[record]?held.world:channel.read(q,expired);
 if(!w||!other)return w;
 const copy=held&&other===held[record]?held.world:channel.read(other,expired);
 // A returning writer can win immediately on its old radio. Wait for
 // both live siblings before that page can overwrite an unseen payment.
 if(!copy&&!expired)return null;
 if(!copy||copy.frame<=w.frame)return w;
 if(probe)probe.fromSibling=true;
 return copy;
}
export function crewArrival(heat,reset,tick,probe,owner,observed){
 // Capture one-step payload changes even when a partial writer
 // temporarily prevents us from resuming the previous search.
 if(probe?.checked)watchRecovery(probe);
 const epoch={heat,reset};
 // A cleared heartbeat can precede its retirement marker. Keep the
 // last observed lease for this run. A complete bank wins at once.
 if(probe){
  const lease=probe.handLease;
  if(lease&&(!same(lease,epoch)||!live(lease,tick)))probe.handLease=null;
  if(observed?.start===heat&&observed.reset===reset&&live(observed,tick)){
   if(!probe.visits)probe.visits=observed.visits;
   if(observed.stamp>(probe.handLease?.stamp||0))
    probe.handLease={heat,reset,stamp:observed.stamp,seat:observed.captain,joined:observed.joined};
  }
 }
 // A hand missing its visitor or pose cannot establish a writer. But
 // the previous poll may already have seen that radio's own header.
 // Only retain its date for matching against the eventual verified save.
 const seen=probe?.handLease;
 if(seen&&seen.seat===probe.waitingFor&&seen.joined&&seen.joined<=probe.pendingAt&&
    seen.stamp>probe.pendingAt&&same(probe,epoch))
  rememberVisit(probe,seen,seen.stamp,tick,true);
 const group=roster(epoch,tick,null,probe);
 if(probe){
  if(!same(probe,epoch)){probe.pendingAt=0;probe.bank=probe.held=null;}
  if(tick-probe.pendingAt>=105||probe.pendingAt>tick+18)probe.pendingAt=0;
  probe.heat=heat;probe.reset=reset;
  if(probe.visits)for(const h of probe.visits)if(h.finalSave&&same(h,epoch))closingSave(probe,h,tick);
 }
 const banks=checkpoints(epoch,tick,group,owner,probe),{hands,pending}=group;
 // A safe landing can take longer than the writer's last visit. Keep
 // one verified snapshot in the same election, with its original date.
 // Never retain a mutable payload or give a missing hand a vote.
 const held=probe?.held;
 if(held){
  const i=banks.findIndex(one=>retained(probe,one));
  if(i<0)banks.push(held);else banks[i]=held;
 }
 if(!banks.length){
  if(probe&&pending&&probe.pendingAt)probe.waitingFor=probe.pendingOwner;
  return pending||hands.length||probe?.handLease||probe?.pendingAt?undefined:null;
 }
 const first=writer(banks,group,tick)?.[record];
 if(!first)return undefined;
 const expired=!live(first,tick);
 // A seated friend can let us land from an expired fallback. Carry
 // the newer deadline into Crew.scan before anyone can take over.
 if(probe?.pendingAt>first.stamp&&(expired?!hands.length:first.owner===owner&&
    (!probe.pendingOwner||probe.pendingOwner===owner)))return undefined;
 // A successor's stamp can arrive ahead of its version. When the last
 // seat has gone, its final purchase or loss can also trail its exit.
 // The older bank expires first, so even another radio could start
 // writing before the receipt arrives. A pending header already guards
 // that election. Never extend the last observed heartbeat.
 if(expired&&group.pendingWriter)return undefined;
 const exit=!hands.length&&probe?.handLease;
 if(exit&&exit.stamp>first.stamp&&(expired||exit.seat===first.owner&&!group.pendingWriter)){
  // A final quiet hand may be newer than the bank. Only a clean exit
  // of this exact visit can identify the earlier save as final.
  if(!exit.joined||exit.seat!==first.owner||!probe.visits?.some(h=>same(h,epoch)&&
     h.seat===exit.seat&&h.joined===exit.joined&&h.retired===first.stamp))return undefined;
 }
 const start=expired&&probe?resumeRecovery(probe,banks):0;
 if(!expired&&probe){probe.checked=null;probe.next=0;}
 if(probe?.retain&&probe.reader&&!(probe.reader instanceof Channel))probe.reader=null;
 const channel=probe?.retain?(probe.reader??=new Channel()):new Channel();
 let checks=0;
 for(let i=start;i<banks.length;i++){
  const q=banks[i][record];
  // After A -> B -> A, A's expired bank can predate B's purchases.
  // Wait for a live copy from this term before choosing a landing.
  if(!expired&&(q.owner!==first.owner||!live(q,tick)))continue;
  if(!expired&&q.owner===owner&&group.ownPartial===q.stamp)return undefined;
  const other=(expired||q.owner===owner)&&sibling(q,banks[i+1]);
  if(!expired&&q.owner===owner&&missingBank(probe,q,banks[i]===held?held.one:banks[i],other))return undefined;
  if(checks++>=(other?1:2)){if(probe&&expired)pauseRecovery(probe,banks,i);break;}
  // The last write can be a torn heartbeat just after a protected
  // transaction. Check each expired predecessor within the read budget.
  if(probe){probe.triedSave=true;probe.fromSibling=false;}
  const w=readSave(channel,q,expired,other,probe);
  if(!w&&other&&!expired)return undefined;
  if(!w)continue;
  if(q.owner===owner&&group.ownStamp>q.stamp)return undefined;
  if(probe?.retain&&held?.world!==w){
   // If the other sibling won, retain its identity for the returning
   // writer guard. Only the first two words are used for election order.
   const one=banks[probe.fromSibling?i+1:i];
   const {owner,stamp,version,sum}=one[record];
   probe.held={one,world:w,[record]:{heat,reset,owner,stamp,version,sum,data:[w.seed,w.frame]}};
  }
  return w;
 }
 return undefined;
}
function missingBank(probe,q,one,other){
 if(!probe?.bank)return false;
 for(const [row,b] of probe.bank){
  if(b.writer&&b.writer!==q.owner)continue;
  if(b.stamp>q.stamp||!other&&b.stamp===q.stamp&&row!==one)return true;
 }
 return false;
}
export function crewLanding(heat,reset,tick){
 return crewArrival(heat,reset,tick)?.landing||null;
}
function validPose(h){
 return Number.isFinite(h.x+h.y+h.z+h.eye+h.dx+h.dy+h.dz)&&
  h.eye>=.35&&h.eye<=2.35&&Math.abs(h.x)<=320&&Math.abs(h.y)<=155&&Math.abs(h.z)<=370;
}
export function edge(bits,n){
 const shift=n*8;
 return ((bits&~(255<<shift))|(((bits>>>shift)+1&255)<<shift))>>>0;
}
// Keep the room age of recent steps without redating any weapon event.
// Bit (age in ticks + number of newer steps) marks each step, newest
// first. This also separates two steps that land on the same room tick.
// Two words cover the full 48 ticks at 20 Hz plus a step of clock jitter.
function cueFloor(w,delay){
 if(delay>=48)return w.frame+1;
 if(w.cueLow===undefined)return w.frame-Math.floor((47-delay)/3);
 let floor=w.frame+1,limit=48-delay;
 for(let base=0;base<64;base+=32){
  let bits=base?w.cueHigh:w.cueLow;
  while(bits){
   if(base+31-Math.clz32(bits&-bits)>=limit)return floor;
   bits&=bits-1;floor--;limit++;
  }
 }
 return floor;
}
function ageEffects(w,stamp,previous,frame){
 const steps=w.frame-frame,gap=Math.max(0,stamp-(w.cueStamp??previous));
 w.cueStamp=stamp;
 if(w.cueLow!==undefined||gap!==3*steps){
  const lo=w.cueLow??0x11111111,hi=w.cueHigh??0x11111111;
  const shift=gap+steps;
  let low=shift>=32?0:lo<<shift;
  const high=shift>=64?0:shift>=32?lo<<(shift-32):
   shift?(hi<<shift)|(lo>>>(32-shift)):hi;
  // A catch-up contains at most four steps, ending at this poll.
  for(let i=0;i<steps;i++)low|=1<<(i+Math.min(gap,3*i));
  if((low>>>0)===0x11111111&&(high>>>0)===0x11111111)
   w.cueLow=w.cueHigh=undefined;
  else {w.cueLow=low>>>0;w.cueHigh=high>>>0;}
 }
 w.eventFloor=cueFloor(w,0);
 // Only crossings from before this poll need a room-clock correction.
 // Keep paid kills in the save even after a pause or a frozen defeat.
 const missed=gap-3*steps;
 if(missed)for(const a of w.splashes){
  if(a.spent||Math.round(a.at/stepSeconds)>frame)continue;
  const ticks=Math.round((w.time-a.at)*60)+missed;
  if(ticks>=96)a.spent=true;
  else a.at=w.time-ticks/60;
 }
}
// The control bus is separate from immutable destruction history. Player
// positions and held buttons supersede old ones. Taps have sequence numbers.
// A voluntary departure may hand its final bank to exactly one current
// guest. The proof binds the checksum and stamp to both visits. No part of
// this path applies to a missing wind-up, a dropped connection or a
// partition. Those continue to use the ordinary 105-tick election.
function transferSeal(q,stamp,sum){
 let h=Math.imul(stamp^sum,16777619);
 h=Math.imul(h^q.heat,16777619);h=Math.imul(h^q.reset,16777619);
 h=Math.imul(h^q.seat,16777619);h=Math.imul(h^q.joined,16777619);
 h=Math.imul(h^q.nextSeat,16777619);h=Math.imul(h^q.nextVisit,16777619);
 return h>>>0||1;
}
function seated(w,h){
 return w.players.some(p=>p.seat===h.seat&&p.id===h.id&&!p.away&&!p.flightOwner&&p.handAt>=h.joined);
}
function passSeat(crew,q){
 if(typeof time==='undefined')return;
 const w=crew.world,at=crew.received,tick=Math.floor(time.now*60)+1;
 if(crew.solo||!w||w.phase==='lost'||!crew.seal||!at||tick<at||tick-at>8||
    q.seat!==crew.owner||q.joined!==crew.joined||w.deferred?.length||w.recovered?.length)return;
 const group=roster(crew,tick),first=group.hands[0],next=group.hands[1];
 if(group.incomplete||group.partialSeats||first?.seat!==q.seat||first.joined!==q.joined||
    !next||next.unconfirmed||!next.joined||next.joined>=at||tick-next.stamp>15||
    !seated(w,next))return;
 q.nextSeat=next.seat;q.nextVisit=next.joined;q.nextSeal=transferSeal(q,at,crew.seal);
}
function passedSeat(crew,group,entries,tick){
 if(!crew.source||!crew.world||crew.source===crew.owner||crew.isHost||!crew.exit?.retired||
    tick-crew.received>=105||group.incomplete||group.partialSeats||group.revisit||group.pendingWriter)return;
 const first=group.hands[0];
 if(!first||first.unconfirmed||!first.seat||tick-first.stamp>21||group.hands.some(h=>h.seat===crew.source))return;
 for(const row of group.rows){
  if(row.seat!==crew.source||!row.nextSeal||row.stamp||!row.retired||row.retired<crew.received||
    row.retired!==crew.exit.stamp||row.joined!==crew.exit.joined||
    row.retired>=tick||row.retired<=row.nextVisit)continue;
  for(const one of entries){
   const bank=one[record];
   if(bank.owner!==row.seat||bank.stamp!==row.retired||!bank.sum||
      transferSeal(row,bank.stamp,bank.sum)!==row.nextSeal)continue;
   if(row.nextSeat===first.seat&&row.nextVisit===first.joined)return {seat:first.seat,bank};
   // A named successor can publish and retire between two guest polls.
   // Follow one exact visit as a reader. Never pass its predecessor's
   // authority directly to the first remaining player.
   if(row.nextSeat===crew.owner||row.nextSeat===row.seat||crew.world.phase==='lost')continue;
   const next=group.rows.find(h=>h.seat===row.nextSeat);
   if(!next||next.joined!==row.nextVisit||next.stamp||next.unconfirmed||!next.retired||
      next.retired<=bank.stamp||next.retired>=tick||closingStamp(next,tick)!==next.retired||
      byArrival(row,next)>=0||byArrival(next,first)>=0||
      group.rows.some(h=>h!==next&&h.seat===next.seat))continue;
   const final=entries.find(b=>b[record].owner===next.seat)?.[record];
   if(!final?.sum||final.stamp!==next.retired||
      entries.some(b=>b[record]!==final&&b[record].owner===next.seat&&b[record].stamp===final.stamp))continue;
   // Read a missed launch from the outgoing bank first. Each poll
   // verifies just one payload, even if several terms were missed.
   const via=crew.received===bank.stamp&&crew.seal===bank.sum?final:bank;
   if(via===final&&!seated(crew.world,next))continue;
   return {seat:next.seat,bank,via,next};
  }
 }
}
// A fast transfer can outrun a third player's control. A missing hand
// must not cancel their attack, mark them away or revive someone else.
// Wait for the matching visit or its retirement, at most the old lease.
function accountedFor(p,source,group){
 if(p.away||p.flightOwner||p.seat===source)return true;
 const h=group.hands.find(h=>h.id===p.id);
 if(h)return !h.unconfirmed&&h.visitor&&h.seat===p.seat&&h.joined<=p.handAt&&!behind(p,h);
 return group.rows.some(q=>q.id===p.id&&q.seat===p.seat&&q.joined<=p.handAt&&
  !q.stamp&&q.retired&&q.retired>=p.handAt);
}
// advance consumes these callbacks synchronously. Keep one set per
// writer and clear the borrowed hand/strike references after each batch.
function stepHooks(crew){
 const step={
  commit(kind){
   if(kind==='launch')step.launched=true;
   else if(kind==='receipt')step.reconciled=true;
   else step.paid=true;
  },
  post(e){
   step.struck=true;
   if(Math.round(time.now*60)+1===step.tick+1&&(e.tool===70||e.tool===71))
    (crew.rounded??=new Set()).add(2*(e.seed>>>0)+(e.tool===71?1:0));
   const strike=step.strike;
   strike(e);
  },
  review(p,input){
   return step.struck?null:previousShot(crew,step.sample,step.tick,p,input);
  }
 };
 return step;
}
function criticalChange(players,after,struck){
 for(let i=0;i<players.length;i++){
  const p=players[i];
  if(p.killAt>after||!p.hp&&p.hurtAt>after||struck&&p.hitAt>after)return true;
 }
 return false;
}
export class Crew{
 constructor(heat,reset,owner,visitor,nav,tick){
  this.heat=heat;this.reset=reset;this.owner=owner;this.nav=nav;
  this.data=new Channel();this.clock=0;this.writers=[];this.flip=0;
  this.world=null;this.event=0;this.received=0;this.publishAt=0;this.cleanAt=0;
  this.isHost=false;this.id=owner;
  let previous=null;
  for(const one of having(hand)){
   const q=one[hand];
   if(visitor&&q.visitor===visitor&&q.id&&same(q,this)&&(!previous||byArrival(previous,q)<0))previous=q;
  }
  if(previous)this.id=previous.id;
  this.visitor=visitor;this.joined=tick;
  this.solo=typeof room!=='undefined'&&room.name?.startsWith('.solo-z');
  // An expired page can return with the same owner. Resume its last
  // acknowledged counters even when only a dormant identity survives.
  this.edges=(previous?.seat||previous?.priorSeat)===owner?previous.edges:0;
  this.fields=(previous?.seat||previous?.priorSeat)===owner?previous.fields||0:0;
  this.knifeCount=(previous?.seat||previous?.priorSeat)===owner?previous.knifeCount||0:0;
  this.slot=previous?.seat===owner?previous.slot&15:0;
  this.action=previous?.seat===owner?previous.buttons&240:0;
  this.attach(tick);
 }
 attach(tick){
  // Renewing a suspended page must not make it newer than a replacement.
  const {heat,reset,visitor,id,owner,joined}=this;
  this.retryAt=tick+12;
  this.control=spawn({'outbreak/control':{heat,reset,visitor,id,seat:owner,joined,eye:1.65,dz:-1,
   fields:this.fields||0,fieldStart:this.fields||0,knifeCount:this.knifeCount,knifeStart:this.knifeCount,startEdges:this.edges,edges:this.edges},ends:time.now+180});
 }
 retire(menu=false){
  const q=this.control?.[hand];
  if(!q||q.retired)return;
  // A quiet input can follow the last save, or a press can precede
  // its paid save by up to two ticks. Retire the writer at the bank
  // it published in this visit, independent of that input cadence.
  const wrote=this.isHost&&this.source===this.owner&&this.received>=q.joined;
  // A quiet step between heartbeats can contain an incoming bite, a
  // new teammate or free flight. Seal that completed step on menu exit.
  // Never run another simulation step or renew an old writer's lease.
  const w=this.world,at=w?.cueStamp;
  if(menu&&wrote&&!this.solo&&w?.frame>this.sentFrame&&!w.recovered?.length&&
     at>=this.received&&at<=this.drawTick&&typeof time!=='undefined'&&
     q.seat===this.owner&&q.joined===this.joined&&same(q,this)){
   const tick=Math.floor(time.now*60)+1;
   if(at<=tick&&tick-this.received<=8)this.publish(w,at,false,true);
  }
  // A separate partition can start its own wave one. Only a page
  // that actually resumed another writer can close their succession.
  if(wrote)passSeat(this,q);
  if(wrote&&this.predecessor&&q.seat===this.owner&&q.joined===this.joined)q.finalSave=this.received;
  q.retired=wrote?this.received:q.stamp;
  q.stamp=0;
 }
 submit(tick,feet,eye,dir,input,respawn){
  // A suspended tab can outlive its room input. Preserve the same seat
  // and counters so attaching it again doesn't replay an old purchase.
  if(tick>=this.retryAt&&(!this.control[hand]||this.control.ends<=time.now))this.attach(tick);
  const h=this.control[hand];
  if(!h)return;
  // A suspended seat can outlive its inventory in a full room. Remember
  // the counters before reading the first real press of this visit.
  if(h.stamp&&tick-h.stamp>=105){h.startEdges=this.edges;h.knifeStart=this.knifeCount||0;h.fieldStart=this.fields||0;}
  if(input.stasis||input.grenade){
   // Each low-to-high key transition survives at least one poll.
   const prior=this.fields||0;
   // A short repeat while the guest is waiting for this press must
   // neither replace its aim nor wrap the four-bit action counter.
   const p=!this.isHost&&!this.solo&&this.world&&playerById(this.world.players,this.id);
   const waiting=p&&p.seat===this.owner&&p.respawn===respawn?prior^(p.fields>>>16):0;
   const pulse=input.stasis&&(!(waiting&15)||!(tick-this.pulseAt<=21));
   const toss=input.grenade&&(!(waiting&240)||!(tick-this.tossAt<=21));
   this.fields=((prior+(pulse?1:0))&15)|((prior+(toss?16:0))&240);
   if(pulse)this.pulseAt=tick;
   if(toss&&!this.solo){this.tossAt=tick;h.tossAim=tossBearing(dir,this.fields);}
  }
  if(input.knife)this.knifeCount=((this.knifeCount||0)+1)&255;
  let edges=this.edges;
  if(input.pressed){
   edges=edge(edges,0);this.downAt=tick;
   if(this.solo&&this.isHost)this.quick=null;
   else{
    const q=this.quick=this.pressView??={};
    q.at=tick;q.respawn=respawn;q.dx=dir.dx;q.dy=dir.dy;q.dz=dir.dz;
    q.eye=undefined;q.frame=q.writer=0;q.released=q.quiet=false;
   }
  }
  if(!input.fire&&this.downAt){this.upAt=tick;this.downAt=0;}
  // A co-op press and turn can both arrive before the writer polls.
  // Keep the final held bearing until the press is acknowledged.
  const local=(input.usePressed||input.swap||this.quick||h.aid>2)&&this.world&&playerById(this.world.players,this.id);
  const waiting=local?.seat===this.owner?local.edges^edges:0;
  if(this.quick){
   // A writer can disappear for the whole 105-tick lease. During
   // that silence a released tap is still waiting for its first poll.
   // Keep the original ray for one lease plus the usual input window.
   // The first successor bank can arrive ahead of this hand. Its
   // fresh timestamp alone does not acknowledge the waiting sight.
   if(!this.isHost&&this.source&&tick-this.received>6)this.quick.quiet=true;
   const limit=this.quick.quiet&&this.quick.released?117:this.quick.released?21:12;
   if(!(waiting&255)||!Number.isFinite(this.quick.at)||respawn!==this.quick.respawn||tick-this.quick.at>limit||respawn!==h.respawn||!local.hp||local.gear.cycle||
      !local.gear[magazines[local.gear.slot]]||input.use||input.usePressed||input.knife||input.grenade||input.reload||input.swap||input.slot>=0)this.quick=null;
   else if(input.fire){
    this.quick.dx=dir.dx;this.quick.dy=dir.dy;this.quick.dz=dir.dz;this.quick.eye=eye;
    // The input precedes this frame's update and draw. Only a sight
    // from an actual completed guest draw can name a previous step.
    const d=this.drawn;
    this.quick.frame=d&&d.world===this.world&&d.source===this.source&&!this.isHost&&
     tick>=d.tick&&tick-d.tick<=4?d.frame:0;
    this.quick.writer=this.source;
   }
   else {this.quick.released=true;dir=this.quick;eye=this.quick.eye??eye;}
  }
  // Keep the case and its viewed slot paired with the pending Use
  // counter, even if the guest next presses away from the case.
  const wall=input.choice>7;
  const pendingChoice=this.action>>>5;
  const pendingKeep=!!(this.action&16);
  // Services without a viewed gun (garage, free spin, or perk) are
  // still paid or consumable requests. A later empty tap cannot erase one.
  const pendingCase=pendingKeep||pendingChoice>0&&pendingChoice<7;
  const request=input.usePressed&&!(waiting&65280&&
   (pendingCase||wall||input.choice>0&&input.choice<7||input.powerTarget||h.aid>2));
  if(request)edges=edge(edges,1);
  if(input.reload)edges=edge(edges,2);
  if(input.swap||input.slot>=0){
   // A second Next before acknowledgement must work whether the
   // first choice arrived or both are read together. Send the final
   // absolute slot, retaining relative Next for a single press.
   let select=input.swap?0:input.slot+1;
   if(input.swap&&waiting&0xff000000&&!local.gear.cycle){
    const previous=this.slot&3;
    select=(previous||local.gear.slot+2)%3+1;
   }
   edges=edge(edges,3);this.slot=(this.slot&12)|select;
  }
  this.edges=edges;
  // Keep the transfer choice paired with the use counter even if a tap
  // ends before the host's next sample.
  if(request){
   // An advertised free roll must not become a 500-point purchase
   // if Ticket Twist expires before the writer receives this tap.
   const ticket=input.choice===1&&!input.keep&&input.viewed>=0&&input.viewed<2&&local?.treat===2&&local.treatTicks>0;
   this.action=ticket?80:(input.keep||wall?16:0)|((input.choice&7)<<5);
   // Bind this exact Use counter, even across a release, heartbeat
   // or writer change. A direct non-HUD caller can still supply only
   // its original hand and feet. Never infer a different offer for a tap.
   let offer=input.service;
   if(offer===undefined&&local&&input.choice>=1&&input.choice<=3&&input.viewed>=0&&this.nav&&this.world?.stations)
    offer=serviceOffer(this.world,local,serviceNear(this.world,feet,this.nav),input.choice);
   h.service=serviceRequest(offer,edges,this.action);
   const viewed=ticket?-1:wall&&input.choice>=16?2:input.viewed;
   this.slot=(this.slot&3)|(((viewed+1)&3)<<2);
  }
  // Play again belongs to this lost run. Keep the press through a
  // departed writer’s lease and discard it with the old reset epoch.
  this.again=this.world?.phase==='lost'&&(input.restart||this.again);
  const buttons=(input.fire?1:0)|(input.use?2:0)|(input.aim?4:0)|(this.again?8:0)|this.action;
  // A tap can start and end before the next 20 Hz step. Save the
  // reticle actually used at press, and the latest aim for a held burst,
  // without broadcasting extra heartbeats on high-refresh displays.
  if(this.solo&&this.isHost&&input.fire){
   const view={tick,respawn,edges,x:Math.fround(feet.x),y:Math.fround(feet.y),z:Math.fround(feet.z),
    eye:Math.fround(eye),dx:Math.fround(dir.dx),dy:Math.fround(dir.dy),dz:Math.fround(dir.dz)};
   this.sight=view;
   if(input.pressed)this.tap=view;
  }
  if(input.stasis||input.grenade||respawn!==h.respawn)h.fields=this.fields||0;
  if(input.knife||respawn!==h.respawn)h.knifeCount=this.knifeCount||0;
  // A release must revoke a Ready vote immediately, even between two
  // otherwise identical movement samples.
  // At a panel, the normal vote/crawl byte can identify the displayed
  // switch. A release before the writer polls must retain that same tag.
  const panel=request?powerRequest(input.powerTarget,edges):
   h.aid>2&&respawn===h.respawn&&(waiting&65280)?h.aid:0;
  const aid=input.crawl?2:panel||+!!input.ready;
  const edgeNow=input.stasis||input.grenade||input.knife||respawn!==h.respawn||edges!==h.edges||buttons!==h.buttons||aid!==h.aid;
  // One earlier heartbeat per distinct guest change bounds recovery if
  // its first datagram is lost. It carries the same counters and creates
  // no new entities. Movement and a steady hold retain their 20 Hz rate.
  const repeat=this.repeatHand&&tick>=this.repeatHand;
  if(!edgeNow&&!repeat&&tick-(this.sampled||h.stamp)<3&&h.stamp)return;
  this.repeatHand=edgeNow&&!this.solo&&!this.isHost&&this.source?tick+1:0;
  this.sampled=0;
  h.x=feet.x;h.y=feet.y;h.z=feet.z;h.eye=eye;
  // A released gun tap can overtake its own press on a slow writer.
  // Keep the press time with its saved ray until acknowledged. A blade
  // still dates its release so the last charging step stays intact.
  const tap=this.quick;
  const at=input.fire?this.downAt:tap?.released?tap.at:this.upAt;
  const age=at?Math.min(15,1+Math.max(0,tick-at)):0;
  h.dx=dir.dx;h.dy=dir.dy;h.dz=dir.dz;h.buttons=buttons;h.edges=edges;h.slot=(this.slot&15)|(age<<4);h.respawn=respawn;
  // Zero is the old release clock. One marks a saved press without a
  // drawn runner. Only a full pose tag can enable a previous-step hit.
  h.sight=tap?.frame&&tap.writer===this.source&&!this.isHost&&tick-tap.at<=6?
   (sightTag(h,tap.writer,tap.frame,tick)||1):tap?.released?1:0;
  h.aid=aid;
  h.stamp=tick;
  if(this.control.ends<time.now+120)this.control.ends=time.now+180;
 }
 // Only the original, uncontested solo writer can skip election.
 // A second page, a retired row or a replacement bank immediately
 // returns to the ordinary recovery path, even in a solo-named room.
 soloHand(tick){
  const h=this.control[hand],p=this.world.players[0];
  if(this.world.players.length!==1||!h||!valid(h)||!same(h,this)||h.seat!==this.owner||
     p.id!==h.id||p.seat!==h.seat||!p.handAt||h.joined>p.handAt||!live(h,tick)||
     tick-h.stamp>21||behind(p,h))return;
  for(const one of having(hand))if(one!==this.control)return;
  for(const one of having(record))if(one!==this.writers[0]?.thing&&one!==this.writers[1]?.thing)return;
  const pending=(h.edges-p.edges)&255;
  const view=pending===1?this.tap:(h.buttons&1)&&this.sight;
  if(!view||view.respawn!==h.respawn||((view.edges^h.edges)&255)||
     tick-view.tick>(pending?12:0)||tick<view.tick||!validPose(view))return h;
  if(Math.hypot(view.x-h.x,view.z-h.z)>.65||view.y+view.eye-h.y<.35||view.y+view.eye-h.y>2.35)return h;
  const {id,seat,joined,stamp,x,y,z,eye,dx,dy,dz,respawn,edges,startEdges,knifeCount,knifeStart,fields,fieldStart,tossAim,aid,service,slot,buttons}=h;
  // A short tap may arrive already released when a slow draw owes
  // several steps. Date the local sight by its press, just as a guest
  // would. Keep the wire hand and a blade's release clock untouched.
  const tapped=pending===1&&!(buttons&3)&&view.tick<=stamp&&stamp<=tick&&p.gear['a'+p.gear.slot]>0;
  const clock=tapped?(slot&15)|((stamp-view.tick+1)<<4):slot;
  return {id,seat,joined,stamp,x,y,z,eye,dx,dy,dz,respawn,edges,startEdges,knifeCount,knifeStart,fields,fieldStart,tossAim,aid,service,
   slot:clock,buttons,view,sight:tapped?1:0};
 }
 // Only a verified checkpoint can identify the writer whose visit
 // matters. Never extend the deadline to the time we resumed play.
 resumeVisits(visits,tick){
  for(const h of visits)if(same(h,this)){
   if(h.finalSave)closingSave(this,h,tick);
   if(h.seat===this.source&&(this.source!==this.owner||h.joined<this.joined))
    observeWriter(this,h,tick,true);
  }
 }
 scan(tick,peek=false){
  if(this.arrival){
   const q=this.arrival[record],w=this.arrival.world;
   this.arrival=null;
   this.world=w;this.event=w.event;this.source=q.owner;this.received=q.stamp;
   this.seal=q.sum;
   w.eventFloor=cueFloor(w,Math.max(0,tick-q.stamp));
   if(this.visits)this.resumeVisits(this.visits,tick);
  }
  if(this.recovery)watchRecovery(this.recovery);
  const observed=this.observed;
  if(!peek)this.observed=null;
  if(this.solo&&this.isHost&&this.world){
   const h=this.soloHand(tick);
   if(h)return [h];
  }
  const group=roster(this,tick,this),entries=checkpoints(this,tick,group,this.owner,this.isHost?null:this);
  const {ids,latest,dormant,oldest,rows,hands}=group;
  const best=writer(entries,group,tick);
  let q=best?.[record];
  // Wait here too if the guest was already seated when the new writer
  // appeared. Publishing the old wave would win the next election.
  if(!q&&(entries.length||!this.world&&group.pending)||group.pendingWriter&&(!q||!live(q,tick)))return [];
  // A live bank can always settle this. An older fallback must wait
  // for the final receipt only until the original retirement expires.
  if(!this.isHost&&this.source&&this.visits)this.resumeVisits(this.visits,tick);
  const grant=this.exit?.retired?passedSeat(this,group,entries,tick):null;
  if(grant?.via)q=grant.via;
  const exit=this.exit;
  if(exit&&exit.seat===this.source&&exit.stamp>this.received&&live(exit,tick)&&
     (!q||!live(q,tick)))return [];
  // During a short interruption even the writer's hand and both of its
  // banks can disappear locally. Honor the last verified lease. Otherwise
  // every isolated guest immediately becomes a competing authority.
  if(this.source&&this.source!==this.owner&&tick-this.received<105){
   if(!q||q.owner===this.source&&q.stamp<this.received)return [];
   // Require both leases and both hands before switching a live
   // follower to a rival. A newer stamp alone cannot win a partition.
   const approved=grant&&q.owner===grant.seat&&q.stamp>grant.bank.stamp&&live(q,tick);
   if(!approved&&q.owner!==this.source&&(!live(q,tick)||!hands.some(h=>h.seat===q.owner)||
      !hands.some(h=>h.seat===this.source)||!entries.some(b=>b[record].owner===this.source&&live(b[record],tick))))return [];
  }
  // Alternating banks preserve the previous complete snapshot while a
  // replacement is in transit, including when a host exits mid-transfer.
  const tied=q&&this.world&&this.source===q.owner&&q.stamp===this.received&&
   (q.data?.[1]>this.world.frame||!live(q,tick)&&sibling(q,entries[1]));
  if(q&&(!this.isHost||this.writers[0]?.thing!==best&&this.writers[1]?.thing!==best)&&
     (!this.world||q.stamp>this.received||this.source!==q.owner||tied)){
   // A second writer may leave before either bank arrives intact.
   // After its lease expires a returning page can also be many waves
   // behind the previous writer. Prefer any newer verified predecessor.
   const expired=!live(q,tick);
   const start=expired&&this.recovery?resumeRecovery(this.recovery,entries):0;
   this.recovery=null;
   for(let i=start;i<entries.length;i++){
    const a=entries[i][record];
    if(grant?.via&&a!==q)continue;
    if(expired&&this.world&&a.stamp<this.received)break;
    if(!expired&&a.owner===this.owner&&group.ownPartial===a.stamp)return [];
    const other=(expired||a.owner===this.owner)&&sibling(a,entries[i+1]);
    if(!expired&&a.owner===this.owner&&missingBank(this,a,entries[i],other))return [];
    if(expired&&i-start>=(other?3:4)){
     this.recovery={};pauseRecovery(this.recovery,entries,i);return [];
    }
    if(!expired&&(a.owner!==q.owner||!live(a,tick)))continue;
    const repeat=this.world&&a.owner===this.source&&a.stamp===this.received;
    if(expired&&this.world&&a.stamp===this.received&&!repeat)break;
    if(repeat&&!other&&!(a.data?.[1]>this.world.frame)||
       this.world&&a.owner===this.source&&a.stamp<this.received)continue;
    if(!(this.data instanceof Channel))this.data=new Channel();
    const w=readSave(this.data,a,expired,other);
    if(!w&&other&&!expired)return [];
    if(!w)continue;
    if(grant?.via&&(w.seed!==this.world.seed||w.frame<this.world.frame||!seated(w,grant.next)))return [];
    if(repeat&&w.frame<=this.world.frame)break;
    // Simulation time stops when a writer leaves. Count the transport
    // delay too, so an old muzzle flash cannot kick a returning camera.
    const delay=Math.max(0,tick-a.stamp);
    // A missing local report reconstructed from the weapon spring must
    // obey the same transport expiry as the surviving event ring.
    w.eventFloor=cueFloor(w,delay);
    if(!this.world||delay>=48)this.event=w.event;
    else if((delay||w.cueLow!==undefined)&&w.event>this.event)for(const e of w.events){
     if(Math.round(e.at/stepSeconds)>=w.eventFloor)break;
     this.event=Math.max(this.event,e.seq);
    }
    // A sleeping former leader can miss an entire intervening term.
    // It must reconcile that writer’s flights before it can lead again.
    if(a.owner!==this.owner)this.isHost=false;
    const transfer=this.source!==a.owner;
    // Record two different, verified banks arriving within two 10 Hz
    // heartbeats. A steady delayed downlink can still preview local
    // controls. Duplicate reads and writer changes never renew it.
    this.feedbackUntil=!transfer&&!repeat&&delay<48&&a.stamp-this.received<=12&&
     tick-this.feedbackAt<=12?tick+12:0;
    this.feedbackAt=tick;
    this.world=w;this.source=a.owner;this.received=a.stamp;
    this.seal=a.sum;
    // The last hand can disappear after this very poll. On acquiring
    // a writer, bind even a partial retirement to the verified bank.
    if(transfer||group.revisit){
     if(transfer)this.exit=null;
     // An earlier hand may have disappeared before we could land.
     // Bind it only after the payload identifies the actual writer.
     if(this.visits){
      this.resumeVisits(this.visits,tick);
      this.visits=null;
     }
     if(a.owner!==this.owner)for(const one of having(hand)){
      const h=one[hand];
      if(h.seat===a.owner&&same(h,this))observeWriter(this,h,tick);
     }
     // Another active guest can allow landing on an already expired
     // fallback. Do not publish it during the last writer's grace time.
     if(expired&&this.exit?.stamp>this.received&&live(this.exit,tick))return [];
    }
    break;
   }
  }
  if(peek||grant?.via)return [];
  // Only the chosen visit may publish, and only once the exact terminal
  // payload has actually been read. A torn header is never a transfer.
  const handover=grant&&q&&q.owner===grant.bank.owner&&q.stamp===grant.bank.stamp&&q.sum===grant.bank.sum&&
    this.owner===grant.seat&&this.source===q.owner&&
    this.seal===q.sum&&this.received===q.stamp&&this.world.frame===q.data?.[1]&&
    this.world.players.some(p=>p.id===this.id&&p.seat===this.owner&&!p.away&&!p.flightOwner)&&
    this.world.players.every(p=>accountedFor(p,this.source,group));
  const leader=handover?this.owner:q&&live(q,tick)?q.owner:hands[0]?.seat;
  const elected=leader===this.owner;
  // During the last possible input interval of a writer's lease, retain
  // the neutral counters we actually saw. The control objects themselves
  // are mutable. A pair that predates this sample cannot be replayed.
  if(!elected&&this.world&&this.source===leader&&tick-this.received>=91){
   this.observed={source:leader,received:this.received,hands:new Map()};
   for(const h of hands)if(!h.unconfirmed&&!(h.buttons&3)&&h.stamp<=tick&&tick-h.stamp<=2){
    const {id,seat,joined,stamp,respawn,edges}=h;
    this.observed.hands.set(id,{seat,joined,stamp,respawn,edges});
   }
  }
  if(elected&&!this.isHost){
   // A newer header may have vanished between polls. Do not publish
   // its predecessor until the original 105-tick window has closed.
   if(this.pendingAt>this.received&&tick-this.pendingAt<105&&
      (!q||!live(q,tick)||!this.pendingOwner||this.pendingOwner===this.owner))return [];
   // A return on the writer's radio can win even while its old bank
   // is live. Let friends read that save, but never overwrite it
   // before the previous visit's last purchase or defeat can arrive.
   if(this.source===this.owner&&this.exit?.seat===this.owner&&this.exit.joined<this.joined&&
      this.exit.stamp>this.received&&live(this.exit,tick))return [];
   // A returning writer may only have decoded a rival's loss. Never
   // resume that copy while our own live array is still arriving.
   if(q&&(!this.world||live(q,tick)&&this.source!==q.owner)||group.ownStamp>this.received)return [];
   this.predecessor=this.world&&this.source!==this.owner?this.source:0;
   this.writers=[];this.flip=0;this.publishAt=0;
   if(!this.world)this.world=newRun(shotNumber(this.heat,this.reset+1),this.nav);
   else if(this.source)retirePosted(this.world,this.source,this.received,this.reset,this.nav.map,tick,this.delivery);
  }
  this.isHost=elected;
  // A temporary seat may already have fired while its player reference
  // was unresolved. Preserve its acknowledged counters, points and hit
  // attribution without replacing the returning player's earned gear.
  if(elected&&!group.direct)for(const h of rows){
   if(!h.visitor||!h.seat)continue;
   const id=oldest.get(h.visitor).id;
   if(h.seat===id)continue;
   const w=this.world,extra=w.players.find(p=>p.id===h.seat&&p.seat===h.seat);
   if(!extra)continue;
   const p=w.players.find(p=>p.id===id);
   if(p?.flightOwner)continue;
   mergeFlights(p||{id,gear:extra.gear},extra);
   if(p){
    if(ids.get(id)?.seat===h.seat){
     if(p.seat!==h.seat){combat.cancelSwing(p.gear);p.knifeUntil=0;}
     p.seat=h.seat;p.edges=extra.edges;p.handAt=extra.handAt;
     acknowledgeFields(p,extra.fields>>>16);p.knifeCount=extra.knifeCount||0;extra.knifeUntil=0;
    }
    // Merge unresolved visits once. Do not replay the extra seat's
    // receipt, or count either balance as new income a second time.
    p.earned=p.earned!=null&&extra.earned!=null?p.earned+extra.earned:undefined;
    p.teamPoints=p.teamPoints!=null&&extra.teamPoints!=null?p.teamPoints+extra.teamPoints:undefined;
    p.helpTicks=Math.max(p.helpTicks||0,extra.helpTicks||0);
    p.rescueHelp=Math.max(p.rescueHelp||0,extra.rescueHelp||0);
    const pulse=Math.max(p.fields&255,extra.fields&255);
    if(pulse)p.fields=((p.fields&~255)|pulse)>>>0;
    for(const key of ['points','kills','assists','oceanKills'])p[key]+=extra[key];
    for(const key of ['killAt','hitAt','oceanAt'])p[key]=Math.max(p[key],extra[key]);
    // Two unresolved visits can have more than eight shots in flight.
    // Keep only the surplus on the old row until impact. Its old ID
    // still authenticates those launches, but it can no longer play.
    if(extra.gear.flights||pendingGrenade(extra)){
     extra.flightOwner=id;extra.seat=extra.handAt=extra.edges=0;
     extra.away=w.time||stepSeconds;extra.revive=0;
     extra.points=extra.kills=extra.assists=extra.oceanKills=0;
     extra.earned=extra.teamPoints=extra.awardAmount=extra.awardSerial=extra.awardKind=0;
     extra.helpTicks=extra.rescueHelp=0;
     combat.cancelSwing(extra.gear);
    }else w.players.splice(w.players.indexOf(extra),1);
   }else extra.id=id;
   for(const other of w.players)if(other.flightOwner===h.seat)other.flightOwner=id;
   if(w.recovered)for(const a of w.recovered)if(a.owner===h.seat){
    a.owner=id;
    if(a.held)a.held.owner=id;
   }
   if(w.deferred)for(const a of w.deferred)if(a.owner===h.seat)a.owner=id;
   for(const e of w.enemies){
    if(e.lastOwner===h.seat)e.lastOwner=id;
    if(e.target===h.seat)e.target=id;
    if(p&&e.helpers&extra.mark)e.helpers=(e.helpers&~extra.mark)|p.mark;
    if(p&&e.stasisMark&extra.mark)e.stasisMark=(e.stasisMark&~extra.mark)|p.mark;
   }
   if(p)remapLamps(w,extra.mark,p.mark);
   for(const e of w.events)if(e.owner===h.seat)e.owner=id;
   this.publishAt=0;
  }
  // A temporary radio must not evict its own survivor before either
  // visitor link arrives. Use empty slots now, but defer recycling for
  // at most one lease from that join, not from a renewed heartbeat.
  if(elected&&!group.direct&&this.world.players.length+hands.length>10&&
     rows.some(q=>!q.visitor&&(tick-q.joined<105||
      latest.get(q.id)===q&&!ids.has(q.id)&&this.world.players.some(p=>p.id===q.id&&!p.flightOwner)))){
   const players=this.world.players;
   let free=10-players.length;
   for(let i=0;i<hands.length;i++){
    const h=hands[i];
    if(players.some(p=>p.id===h.id))continue;
    if(free>0){free--;continue;}
    if(tick-h.joined<105)hands.splice(i--,1);
   }
  }
  // A visitor's newer row can briefly vanish on just the writer, even
  // during an election. Keep its last placement and acknowledgements
  // through a short gap. A real retirement is visible immediately.
  if(elected)for(let i=0;i<hands.length;i++){
   const h=hands[i];
   const p=playerById(this.world.players,h.id);
   if(!p||!p.seat)continue;
   if(p.seat===h.seat){
    // A trip through the menu can keep the radio ID but create a new
    // control before the previous row reaches that page. Its starting
    // counters belong to the new visit, including a first real tap.
    if(p.handAt&&h.joined>p.handAt&&h.stamp>=h.joined){
     combat.cancelSwing(p.gear);p.edges=h.startEdges||0;p.handAt=0;
     acknowledgeFields(p,h.fieldStart);p.knifeCount=h.knifeStart||0;p.knifeUntil=0;
    }else if(behind(p,h))hands[i]=paused(p);
    else if(observed&&observed.source===this.source&&observed.received===this.received&&
       !h.unconfirmed&&!p.away&&p.hp>0&&p.handAt&&h.stamp<=tick&&!(h.buttons&3)&&
       h.edges===edge(edge(p.edges,0),0)){
     const prior=observed.hands.get(h.id);
     if(prior&&prior.seat===h.seat&&prior.joined===h.joined&&prior.edges===p.edges&&
        prior.respawn===p.respawn&&h.respawn===p.respawn&&prior.stamp>p.handAt&&
        prior.stamp<h.stamp&&tick-prior.stamp<=14)p.handAt=prior.stamp;
    }
    continue;
   }
   const older=!group.direct&&h.seat!==latest.get(h.id).seat;
   if(!older&&h.joined<p.handAt&&tick-p.handAt<=21&&!hasSeat(rows,p.seat)){
    hands[i]=paused(p);
   }else if(older||h.joined<p.handAt){
    // Returning to a previously active page must not replay its old
    // counters, in either direction. A genuinely new seat uses startEdges.
    combat.cancelSwing(p.gear);p.seat=h.seat;p.edges=h.edges;
    acknowledgeFields(p,h.fields);p.knifeCount=h.knifeCount||0;p.knifeUntil=0;
   }
  }
  // Control leases expire after three minutes. While the crew is still
  // playing, keep the visitor and latest arrival for each away player.
  // Seat zero can neither vote nor send input. Clean up duplicates after
  // an election, and release the reference on return or inventory eviction.
  if(elected&&dormant.length)for(const one of dormant){
   const {id}=one[hand];
   if(ids.get(id)?.unconfirmed)continue;
   if(ids.has(id)||!this.world.players.some(p=>p.id===id))destroy(one);
   else{
    ids.set(id,null);
    if(one.ends<time.now+90)one.ends=time.now+180;
   }
  }
  if(elected&&tick>=this.cleanAt&&this.writers.length===2){
   if(!group.direct)for(const p of this.world.players){
    const q=latest.get(p.id);
    if(!p.flightOwner&&!ids.has(p.id)&&q?.visitor)spawn({'outbreak/control':{
     heat:this.heat,reset:this.reset,id:p.id,visitor:q.visitor,seat:0,priorSeat:p.seat,edges:p.edges,knifeCount:p.knifeCount||0,fields:p.fields>>>16&255,joined:q.joined,stamp:0},ends:time.now+180});
   }
   for(const one of having(record)){
    const old=one[record];
    if(!this.writers.some(b=>b.thing===one)&&old.stamp<tick-150&&old.reset<=this.reset)destroy(one);
   }
   this.cleanAt=tick+240;
  }
  for(let i=0;i<hands.length;i++){
   const h=hands[i],age=tick-h.stamp;
   const recent=(age>15||h.buttons&2)&&delayedActions(this,h,tick);
   if(age<=21)continue;
   // A timed-out hold is not a deliberate blade release. Keep the
   // stale camera out of combat until the next real sight sample.
   const held=h.buttons&1;
   const fieldStream=!!recent?.stream&&age<48;
   // Keep only a numbered breaker tap on an advancing stream. The
   // two held aid codes (vote and crawl) still expire with the sight.
   const aid=fieldStream&&h.aid>2?h.aid:0;
   hands[i]={stale:true,fieldStream,aid,id:h.id,seat:h.seat,stamp:h.stamp,x:h.x,y:h.y,z:h.z,eye:h.eye,
    dx:held?0:h.dx,dy:held?0:h.dy,dz:held?0:h.dz,respawn:h.respawn,edges:h.edges,
    knifeCount:h.knifeCount,knifeStart:h.knifeStart,fields:h.fields,fieldStart:h.fieldStart,tossAim:h.tossAim,startEdges:h.startEdges,service:h.service,slot:h.slot,buttons:h.buttons&(recent?.hold?242:240)};
  }
  return hands;
 }
 update(tick,dt,strike,restart){
  // A retained crew may briefly outlive its local navigation cache.
  // Wait for play to restore it before inspecting banks or spending time.
  if(!this.nav)return;
  this.drawTick=tick;
  this.clock=Math.min(.2,this.clock+dt);
  const early=this.clock+1e-8<stepSeconds&&this.world&&dt>0&&this.isHost&&wakeWriter(this,tick);
  if(!early&&this.clock+1e-8<stepSeconds&&this.world){
   if(this.recovery)watchRecovery(this.recovery);
   // A guest's display and the writer's 50 ms steps need not line up.
   // Wake for a newly stamped bank, leaving the normal scan to check
   // election, epoch and checksum. A torn first delivery can finish
   // between normal scans without changing its writer stamp.
   if(this.isHost||!this.source||!(dt>0))return;
   // Once the last lease ends, a successor can both publish and
   // leave between guest polls. Let the normal election check it.
   const expired=tick-this.received>=105;
   let latest=this.received;
   for(const one of having(record)){
    const q=one[record];
    if(!same(q,this))continue;
    if(!expired&&q.owner&&q.owner!==this.source){
     // A faster clock may already have reached the election. Remember
     // that deadline without switching writers during the old lease.
     if(saveStamp(q,tick)-this.received>=105)observeSave(this,q,tick);
     continue;
    }
    observeSave(this,q,tick);
    if(q.stamp>latest&&wakeable(this,q,tick)&&checkpointState(q,tick)===1)latest=q.stamp;
   }
   // Losing sight of the newest slot must not renew the budget every
   // draw as the two slots alternate. A changed sibling can still wake.
   const tried=this.source===this.triedSource&&latest<=this.tried;
   let wake=latest>this.received&&!tried;
   if(!wake&&(!tried||this.rechecks<2)&&typeof changed==='function'){
    for(const one of changed('outbreak/record')){
     const q=one[record];
     // A torn heartbeat can be ahead of an intact purchase or loss
     // in the other slot. Share the newest stamp's retry budget.
     if(!q?.sum||!expired&&q.owner!==this.source||q.stamp<this.received||!same(q,this)||
        !wakeable(this,q,tick)||checkpointState(q,tick)!==1)continue;
     // Two publications can share a tick. The frame is a hint only.
     if(q.stamp===this.received&&!(q.data?.[1]>this.world.frame))continue;
     wake=true;break;
    }
   }
   if(!wake){
    // A closing page's final hand can survive for just one display
    // frame between polls. Consume only changes for our known writer.
    if(typeof changed==='function')for(const one of changed('outbreak/control')){
     const h=one[hand];
     if(!h||!same(h,this))continue;
     if(h.finalSave)closingSave(this,h,tick);
     if(h.seat===this.source)observeWriter(this,h,tick);
    }
    return;
   }
   this.rechecks=tried?this.rechecks+1:0;
   if(!tried){this.tried=latest;this.triedSource=this.source;}
   // An expired bank is evidence only. A torn copy can still finish
   // before the scheduled step. Never promote or reset the clock here.
   if(latest>this.received&&tick-latest>=105){this.scan(tick,true);return;}
  }
  const leading=this.isHost;
  const hands=this.scan(tick);
  if(!leading||!this.isHost||!hands.length||this.lastSight?.w!==this.world)
   this.priorSight=this.lastSight=null;
  if(!this.isHost||!this.world||!hands.length){
   this.onsets=this.tapRows=this.tapHands=null;
   this.sightA=this.sightB=null;
   this.clock=0;return;
  }
  const w=this.world;
  if(w.phase==='lost'&&hands.some(h=>h.buttons&8)){restart();return;}
  let command=false;
  if(!this.solo&&hands.length>1)for(let i=0;i<hands.length;i++){
   if(pendingControl(this,hands[i],tick,true))command=true;
  }
  // A provisional or stale hand may have woken the host, then lost
  // its seat during the election. It cannot borrow the next step.
  if(early&&!command)return;
  // A takeover publishes a new room stamp. Retain the sequence counter
  // and all gameplay state, but never give prior cosmetic cues a new age.
  if(this.received&&tick-this.received>=48){
   w.events.length=0;w.eventFloor=w.frame+1;
   // A successor gives the bank a new timestamp. Retire expired foam
   // before the step so fresh crossings still get their full lifetime.
   if(tick-this.received>=96)for(const a of w.splashes)a.spent=true;
  }
  const before=w.event,phase=w.phase,began=w.time,frame=w.frame;
  // A rocket hitting scenery can journal a breach without a combat cue.
  // Publish the retired flight in the same step, even between heartbeats.
  // Record actual transactions even if a volley wraps the event ring.
  const step=this.hooks??=stepHooks(this);
  step.struck=step.paid=step.launched=step.reconciled=false;
  step.tick=tick;step.strike=strike;
  // A receipt can name an impact from any substep of this bank, or
  // an earlier update published at the very same room tick. Strike
  // stamps round the clock while the crew floors it. Carry only the
  // keys rounded into the next tick and expire them after that tick.
  const posted=this.posted??=new Set();
  if(this.postedAt!==tick){
   if(posted.size)posted.clear();
   if(this.rounded?.size){
    if(this.postedAt===tick-1)for(const key of this.rounded)posted.add(key);
    this.rounded.clear();
   }
   this.postedAt=tick;
  }
  const taps=this.clock+1e-8>=2*stepSeconds?(step.taps??=new Map()):null;
  this.nav.beginStep?.();
  try{
   const phone=typeof pointer!=='undefined'&&pointer.touch;
   let steps=0;
   while(this.clock+1e-8>=stepSeconds||early&&w.frame===frame){
    // Keep the tolerance in seconds, as in the loop condition. A
    // rounding error must not move the final press one step earlier.
    const remaining=Math.floor((this.clock+1e-8-stepSeconds)*60);
    const sample=step.sample=triggers(this,hands,tick,remaining);
    const review=!taps&&this.priorSight&&!step.struck?step.review:undefined;
    advance(w,sample,this.nav,combat,step.post,step.commit,taps,remaining>=3?tick-remaining:undefined,review,posted);
    this.priorSight=this.lastSight;
    // Nothing inside a catch-up can be reviewed. Only its final pose
    // can anchor the next two independent writer updates.
    this.lastSight=remaining>=3||step.struck?null:recordSight(this,sample,tick);
    if(taps&&this.lastSight)this.lastSight.batch=true;
    if(sample===this.tapHands)sample.fill(null);
    this.clock-=stepSeconds;
    steps++;
    if(early)break;
    // On a phone, running 2-4 catch-up steps in one frame inside walk.js's
    // hand step creates a spiral of death that exceeds the 33 ms budget.
    // Cap to one simulation step per frame and carry at most one step forward.
    if(phone&&steps>=1){if(this.clock>stepSeconds)this.clock=stepSeconds;break;}
   }
  }finally{
   step.sample=step.strike=null;
   if(taps?.size)taps.clear();
   this.nav.endStep?.();
  }
  const {struck,paid,launched,reconciled}=step;
  // A newly seated writer can be elected on its first display frame,
  // before a 50 ms step is due. Never publish a retired slot without
  // the corresponding hit or its deferred proof.
  if(w.recovered&&w.frame===frame&&w.phase!=='lost')return;
  if(this.received)ageEffects(w,tick,this.received,frame);
  // Ocean deaths have a splash but no weapon cue. Publish their score
  // even between heartbeats, before a departing writer can take it away.
  // A journaled blast can put the entire group in flight before any
  // deaths. Preserve its impulse and owner when retiring that rocket.
  const critical=paid||reconciled||phase!==w.phase||criticalChange(w.players,began+.025,struck);
  if(!w.frame)return;
  if(tick<this.publishAt&&!struck&&!critical&&!command&&w.event===before){
   // On a 24 Hz display the second completed step can land a room
   // tick early. Waiting for the next draw skips a whole runner pose.
   // Keep the 10 Hz movement budget in simulation steps for guests.
   if(!(w.frame>=this.sentFrame+2&&tick>this.received&&w.phase==='playing'&&hands.length>1&&
        hands.some(h=>h.seat!==this.owner&&h.visitor&&!h.unconfirmed&&!h.stale)&&
        w.enemies.some(e=>e.kind===1)))return;
  }
  if(!this.publish(w,tick,struck||launched,critical))return;
  // The host can vanish before sending a retirement. A purchase,
  // launch or defeat may follow its press by two ticks. Confirm the bank
  // on that same hand without delaying the next pose or redating a tap.
  if(!this.solo&&(launched||paid||phase!==w.phase&&w.phase==='lost')){
   const h=this.control?.[hand],gap=tick-h?.stamp;
   // A partner can pay while this writer fires. Only refresh a
   // trigger already consumed at this placement. A tagged sight
   // authenticates its original date and must never be restamped.
   if(h?.stamp&&h.seat===this.owner&&h.joined===this.joined&&same(h,this)&&
      !h.retired&&gap>0&&gap<=2&&(!(h.buttons&1)&&!h.sight||
      h.sight<=1&&w.players.some(p=>p.id===this.id&&p.seat===this.owner&&
       p.respawn===h.respawn&&p.handAt===h.stamp&&p.edges===h.edges))){
    this.sampled=this.sampled||h.stamp;
    if(h.slot>>>4)h.slot=(h.slot&15)|(Math.min(15,(h.slot>>>4)+gap)<<4);
    h.stamp=tick;
   }
  }
  // Let the other bank catch up on the next real step after an edge.
  // If the first delivery tears, keep the old receipt for only one step.
  // A steady burst returns to the normal snapshot budget immediately.
  this.publishAt=tick+(w.phase==='lost'?24:command?3:6);
 }
 publish(w,tick,struck,critical){
  const slot=this.flip++%2;
  let bank=this.writers[slot];
  if(!bank?.thing?.[record]){
   const thing=spawn({'outbreak/record':{heat:this.heat,reset:this.reset,owner:this.owner}});
   bank=this.writers[slot]={thing,channel:new Channel()};
  }
  const q=bank.thing[record];
  if(!q?.data)return;
  if(!(bank.channel instanceof Channel))bank.channel=new Channel();
  if(!bank.channel.publish(w,q,tick,struck,critical))return;
  this.source=this.owner;this.received=tick;this.seal=q.sum;
  this.sentFrame=w.frame;
  return true;
 }
 events(){
  const w=this.world;
  if(!w||w.event===this.event)return emptyEvents;
  const fresh=w.events.filter(e=>e.seq>this.event&&Math.round(e.at/stepSeconds)>=(w.eventFloor??w.frame-15));
  this.event=w.event;
  return fresh;
 }
}

// Election only. A structural strike can reach the room while the last
// snapshot is still in transit. Do not let its incoming rocket fly through
// the hole it already made. Most transfers have no active flight at all.
export function retirePosted(w,previousOwner,received,reset,map,tick,delivery){
 if(!previousOwner)return;
 const grenades=zombieMap(map)&&w.players.some(pendingGrenade)?grenadeReceipts(w,map):null;
 if(!grenades&&!w.players.some(p=>p.gear.flights))return;
 // A cut already posted by the old writer used the crew in its
 // checkpoint. A takeover can retire more than one seat before contact.
 const crew=w.players.reduce((n,p)=>n+(!p.away&&!p.flightOwner?1:0),0);
 const pending=new Map();
 for(const p of w.players){
  const g=p.gear;
  for(let i=0;i<8;i++)if(g.flights&(1<<i)){
   const b=projectile(g,i);
   // Legacy flights can share a truncated seed across weapon types.
   const key=2*impactSeed(p.id,b.seed,w.seed)+(b.kind?0:1);
   pending.set(key,{p,g,i,b});
  }
 }
 if(!pending.size&&!grenades)return;
 // Flight age counts simulated steps. A terrain resync can pause those
 // steps for seconds while the room clock and the strike journal advance.
 // Bound the receipt by the election clock, as Starter.carried does.
 const latest=tick===undefined?received+324:tick+44;
 // A relay may finish before its optional time. Consult only the exact
 // cached copy, never replay the room to repair a timing check.
 let unfinished;
 function matchingTime(a,blast,h,b,other){
  if(!b)return h;
  if(!other?.clock||other.clock===h.clock||other.mask!==h.mask||other.seal!==h.seal||!!b.alt!==!!a.alt)return h;
  for(const k of ['v','tick','owner','tool','seed','mat','x','y','z','ox','oy','oz','dx','dy','dz'])if(a[k]!==b[k])return h;
  return contactTime(blast,h.seal,other.clock)?other:h;
 }
 function match(a,shield,relay=false){
  if(!a||a.owner!==previousOwner||map&&a.v!==undefined&&a.v!==map||
     !Number.isInteger(a.tick)||a.tick<reset||a.tick<received||a.tick>latest)return;
  if(a.tool!==70&&a.tool!==71)return;
  if(grenades)grenades.match(a,shield);
  const key=2*a.seed+(a.tool===71?1:0),shot=pending.get(key);
  if(!shot){
   // Another pending flight may already require a journal lookup.
   // Accept a missing check on that pass without requesting a new one.
   const prior=shield?.clock&&unfinished?.get(key);
   if(prior){
    const {ray,blast,h}=prior;
    const other=matchingTime(ray,blast,h,a,shield);
    if(other!==h){
     blast.clock=other.clock;
     if(blast.held&&!blast.held.seal3)blast.held.mask3=other.clock;
     unfinished.delete(key);
    }
   }
   return;
  }
  // A complete later bank already retired this slot. Only a surviving
  // airborne round can have a missing blast, and only its own ray can
  // locate that blast. A key by itself can suppress a repeated cut.
  // The runner can enter after launch. A checked positive mask can
  // therefore belong to an empty bank, even just before a new wave.
  let evidence=a.shield||shield;
  if(map&&(shot.b.kind||w.phase==='playing'&&(w.enemies.length||w.left)||(evidence?.mask&0xffffff))){
   const blast=a.v===map&&confirmedBlast(shot,a);
   // A key can outlive the bounded ray cache. Give the full journal a
   // chance to supply that geometry before retiring a key-only round.
   if(!blast){shot.posted=true;return;}
   if(shot.b.kind)blast.crew=crew;
   const timed=map===5&&blast.b.kind&&(evidence?.mask&0xffffff);
   if(relay&&timed&&delivery?.impacts){
    const cached=delivery.impacts.get(a.tick+'/'+a.owner+'/'+a.tool+'/'+a.seed);
    evidence=matchingTime(a,blast,evidence,cached,cached?.shield);
   }
   if(evidence)blast.proof=protection(w,a,evidence);
   if(timed&&blast.proof){
    blast.clock=evidence.clock;blast.seal=evidence.seal;
    if((relay||a.shield)&&pending.size>1&&!contactTime(blast,evidence.seal,evidence.clock))
     (unfinished??=new Map()).set(key,{ray:a,blast,h:evidence});
   }
   // An idle walker can already match the contact pose. Wait anyway:
   // a live sibling must retain its place in the volley and its credit.
   if(evidence&&blast.j>=3)blast.held=holdBlast(w,blast,a,evidence);
   if(!blast.proof){
    // The victim may not have reached the recorded pose yet. Retain
    // independent copies until we can verify them on the contact step.
    if(shot.fallback?.held?.mask){
     addCopy(shot.fallback.held,a,evidence,shot.fallback);return;
    }
    if(blast.held){shot.fallback=blast;return;}
    // The seat copy may beat the visibility words. A changed wall
    // matters only within blast reach. Distant volleys can still skip
    // the durable log, even on a relay from an older writer.
    if(shot.fallback?.blocked)return;
    // A partial or mismatched attachment is not a legacy clear ray.
    // A later intact copy can still supply the verified contact.
    if(a.alt||evidence){
     blast.blocked=true;shot.fallback=blast;return;
    }
    const radius=combat.stats(shot.b.kind?11:2,shot.b.tier).radius;
    // A plain relay can beat a checked room row. Include the distance
    // a runner could cover before this leg, and any due arrivals.
    const steps=Math.floor(blast.j/3);
    const arriving=steps&&w.left&&Math.fround(w.spawnAt)<=Math.fround((w.frame+steps)*stepSeconds);
    if(arriving||w.enemies.some(e=>{
     const reach=radius+steps*stepSeconds*((e.speed||0)+Math.abs(e.vx||0)+Math.abs(e.vz||0));
     return Math.abs(e.x-a.x)<=reach&&Math.abs(e.z-a.z)<=reach;
    })){
     if(!evidence&&blast.j>=3)blast.held=holdBlast(w,blast,a);
     shot.fallback=blast;return;
    }
   }
   (w.recovered??=[]).push(blast);
  }
  retireFlight(shot.g,shot.i);
  pending.delete(key);
 }
 // The worker can already have the checked copy before the room log
 // catches up. Read with the same guard and reset window as the worker.
 // A complete volley avoids scanning a long structural history at all.
 if(zombieMap(map))for(const row of having('outbreak/relay')){
  const q=row['outbreak/relay'];
  if(q.radioID!==previousOwner||q.map!==map||q.reset!==reset)continue;
  const reader=new Starter();
  reader.game=map;reader.zombies=true;
  reader.carried(q,reset-1,tick,a=>match(a,null,true));
  if(!pending.size&&!grenades)return;
 }
 // A confirmed retry can be queued on this page before the seat
 // disappears. Only inspect the bounded, room-local delivery book on
 // takeover, in the same timestamp window as the original journal.
 if(delivery?.buffer)for(const [key,at] of delivery.buffer){
  if(at<received||at<reset||at>latest)continue;
  const saved=delivery.impacts?.get(key);
  if(saved){match(saved);if(!pending.size&&!grenades)return;continue;}
  const parts=key.split('/');
  match({tick:at,owner:+parts[1],tool:+parts[2],seed:+parts[3]});
  if(!pending.size&&!grenades)return;
 }
 for(const row of having('strike')){
  match(row.strike,row['outbreak/cover']);
  if(!pending.size&&!grenades)return;
 }
 grenades?.finish();
 for(const shot of pending.values()){
  // A flagged blast without a matching roster cannot restore damage.
  // A legacy clear ray still receives the ordinary visibility check.
  if(shot.fallback)(w.recovered??=[]).push(shot.fallback);
  if(shot.posted||shot.fallback)retireFlight(shot.g,shot.i);
 }
}

// Reconstruct just the motor positions, never the world or a second
// strike. The receipt must name a reachable leg, on its actual heading.
// Only float32 wire rounding can move a point off this segment.
function confirmedBlast({p,b:initial,i},a){
 const {x,y,z,ox,oy,oz,dx,dy,dz}=a;
 if(!(initial.age>=0)||!Number.isFinite(x+y+z+ox+oy+oz+dx+dy+dz)||a.mat!==(initial.kind?3:0))return;
 const b={...initial};
 let startX,startY,startZ;
 const stride=b.kind?3:1,limit=b.kind?96:324;
 for(let j=0;b.age<limit;j+=stride){
  if(j%3===0){startX=b.x;startY=b.y;startZ=b.z;}
  let X=b.x+b.vx*stride/60,Y=b.y+b.vy*stride/60,Z=b.z+b.vz*stride/60;
  if((j+stride)%3===0){X=Math.fround(X);Y=Math.fround(Y);Z=Math.fround(Z);}
  if(Math.hypot(ox-b.x,oy-b.y,oz-b.z)<.00005){
   const u=X-b.x,v=Y-b.y,w=Z-b.z,length=Math.hypot(u,v,w);
   const dir=[u/length,v/length,w/length];
   const distance=Math.hypot(x-ox,y-oy,z-oz);
   if(!(length>0&&distance<=length+.00005)||
      Math.hypot(dx-dir[0],dy-dir[1],dz-dir[2])>.00001||
      Math.hypot(x-ox-dx*distance,y-oy-dy*distance,z-oz-dz*distance)>.00005)return;
   // The logged origin is rounded a second time. Order a recovered
   // hit from the same motor position as the still-flying siblings.
   const elapsed=j+stride*Math.min(1,Math.hypot(x-b.x,y-b.y,z-b.z)/length);
   return {owner:p.flightOwner||p.id,carrier:p.id,i,b,hit:{x,y,z,distance},dir,elapsed,j,stride,length,startX,startY,startZ};
  }
  b.x=X;b.y=Y;b.z=Z;b.age+=stride;
  if(!b.kind)thrust(b);
 }
}
