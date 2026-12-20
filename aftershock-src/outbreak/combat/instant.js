import {shotInterval} from './arsenal.js';
import {tierDelay} from '../vesper.js';
// Capture the submitted bearing, then consume it after the network update.
// Neither the submitted hand nor any room checkpoint is edited here.
let view=null;
export function clearGuestFire(s){
 if(view){view=null;s.zPendingShots=0;}
}
export function guestTrigger(s,crew,p,input,dir,eye,tick){
 const local=crew.isHost;
 if(!p?.gear||p.seat!==crew.owner||p.id!==crew.id||crew.solo&&!local){
  if(view)view.input=null;
  return;
 }
 // The writer only needs a preview between the press and its next step.
 // Continuing automatic fire already has a real report on the firing step.
 if(local&&!view&&!input.pressed)return;
 const now=time.now,q=crew.world,g=p.gear,life=p.respawn||0;
 if(!view||view.seed!==q.seed||view.owner!==p.id||view.life!==life||
    view.crew!==crew||view.local!==local||view.time>now||view.frame>q.frame){
  s.zPendingShots=0;
  view={crew,local,seed:q.seed,owner:p.id,life,frame:q.frame,serial:g.serial,slot:-1,
    next:now,queue:[],seen:[],held:false,shot:null};
 }
 const v=view;
 v.input=input;v.time=now;v.tick=tick;v.frame=q.frame;
 v.gun=g['g'+g.slot];v.tier=g['t'+g.slot];v.hand=g.slot;
 if(input.fire||input.pressed){
  v.dx=dir.dx;v.dy=dir.dy;v.dz=dir.dz;
  v.ox=eye.x;v.oy=eye.y;v.oz=eye.z;
 }
}
function allowed(s,v,q,p,w,i){
 const g=p.gear;
 return i&&(i.fire||i.pressed)&&w&&w.id!==12&&
   (!w.energy||(w.energy==='comet'||w.energy==='rocket')&&g.flights!==255)&&w.ammo>0&&
   q.phase!=='lost'&&!g.reload&&!g.cycle&&!g.edgeMaskHi&&!p.away&&!p.bloomTicks&&p.hp>0&&!(p.knifeUntil>q.time)&&
   !i.reload&&!i.swap&&!(i.slot>=0)&&!i.knife&&!i.grenade&&!i.stasis&&!i.use&&
   s.zPendingSwap==null&&!s.zPendingReload&&!(s.zKnifeLeft>0)&&
   !s.zExit&&!s.zChartLock&&!s.syncing&&!s.loading&&!s.hidden&&!s.cinema&&!s.playing&&
   !s.respawn&&!s.entering&&!s.zNoLanding&&!s.pendingReset&&!s.lobby?.waiting&&
   v.gun===w.id&&v.tier===w.tier&&v.hand===g.slot&&
   Number.isFinite(v.dx+v.dy+v.dz+v.ox+v.oy+v.oz)&&v.dx*v.dx+v.dy*v.dy+v.dz*v.dz>=.000001&&
   (!v.crew.received||v.tick-v.crew.received<48);
}
// The writer increments its weapon serial once per 101. Walk backwards
// from that serial so a wrapped ring, several shots in one bank, or a
// same-frame confirmation cannot shift the match to the next trigger.
// Mark only local copies. Preserve their positions next to real contacts.
export function guestHeard(p,w,serial){
 return view?.owner===p.id&&view.queue.some(r=>r.serial===serial&&r.gun===w.id&&r.tier===w.tier);
}
function receipts(v,p,events){
 const g=p.gear;
 let serial=g.serial,copy=events;
 if(v.queue.length||v.seen.length)for(let i=events.length-1;i>=0;i--){
  const e=events[i];
  if(e.kind!==101||e.owner!==p.id)continue;
  const pick=serial--;
  const match=v.queue.find(r=>r.serial===pick&&r.gun===e.weapon&&r.tier===e.tier)||
    v.seen.find(r=>r.serial===pick&&r.gun===e.weapon&&r.tier===e.tier&&(r.at===undefined||r.at===e.at));
  if(!match)continue;
  if(copy===events)copy=events.slice();
  copy[i]={...e,predicted:true,predictedSerial:pick};
  match.at=e.at;
 }
 while(v.queue.length&&v.queue[0].serial<=g.serial){
  const ack=v.queue.shift();
  // A bank may acknowledge the serial before the sound report.
  // Keep that match too, without fabricating a hit or launch.
  if(v.seen.length===16)v.seen.shift();
  v.seen.push(ack);
 }
 return copy;
}
function preview(v,w,g,now){
 const serial=g.serial+v.queue.length+1,ammo=w.ammo-v.queue.length-1;
 v.queue.push({serial,time:now,tick:v.tick,gun:w.id,tier:w.tier});
 v.shot={serial,gun:{...w,ammo},dir:{dx:v.dx,dy:v.dy,dz:v.dz,ox:v.ox,oy:v.oy,oz:v.oz}};
}
// Outbreak starts the report and hand spring together on the press.
// On our 20 Hz writer a press can fall between two steps. Preview just
// that latched edge, never a held repeat which could still be released.
// A completed step either consumed this serial or rejected the request.
function localPress(s,v,q,p,w,i,now){
 const c=v.crew,g=p.gear;
 const waiting=q.frame===v.frame&&g.serial===v.serial&&c.source===c.owner&&
   !c.recovery&&!c.nav?.soloPaused&&q.phase!=='lost'&&p.hp>0&&!p.away;
 // Combat advances the cooldown before it reads this latched press.
 // A gun in its final step can respond immediately, even on a fast display.
 if(waiting&&!v.queue.length&&i.pressed&&w.energy!=='rocket'&&!g.draw&&
    c.clock>=-.000001&&g.cooldown<=.050001&&((c.edges-p.edges)&255)===1&&
    !((c.edges^p.edges)>>>8)&&allowed(s,v,q,p,w,i)){
  preview(v,w,g,now);
 }
 if(!waiting||!v.queue.length||now-v.queue[0].time>.12){
  v.visual=g.serial;
  clearGuestFire(s);
  return v;
 }
 v.visual=g.serial+1;
 if(!s.zPendingReload&&s.zPendingSwap==null)s.zPendingShots=1;
 return v;
}
// The press tick is exact on this device. For held fire, bound the lead
// by the last accepted hand and the writer's whole 50 ms steps. The
// display clock below already enforces the interval between reports.
function repeatReady(v,p,w){
 const n=v.queue.length,cooldown=Math.max(0,p.gear.cooldown);
 if(!p.handAt||!cooldown&&!n)return true;
 const base=cooldown?p.handAt:v.queue[0].tick;
 // Every complete Loomswift pair contains one short and one long gap.
 // The remaining round uses the parity of the current magazine.
 let left=cooldown+n*v.delay;
 if(w.pairGap&&n){
  const gaps=(w.size-w.ammo)%2?Math.floor(n/2):Math.ceil(n/2);
  left+=gaps*(w.pairGap-v.delay);
 }
 return v.tick>=base+3*Math.ceil(left*20-.00001);
}
// The writer has eight flight slots shared by rockets and pulses. Until a
// new bank arrives, each unconfirmed launch needs one of the free slots.
function flightAvailable(mask,pending){
 let free=255&~mask;
 for(let i=0;i<pending&&free;i++)free&=free-1;
 return !!free;
}
export function resolveGuestFire(s,q,p,w,events){
 const v=view;
 if(!v)return null;
 const now=time.now,i=v.input,g=p?.gear;
 if(!g||!q||q.seed!==v.seed||p.id!==v.owner||(p.respawn||0)!==v.life||
    q.frame<v.frame||g.serial<v.serial||!w){
  clearGuestFire(s);return null;
 }
 v.shot=null;v.events=receipts(v,p,events);
 s.zPendingShots=0;
 if(!i||v.time!==now||v.crew.isHost!==v.local||p.seat!==v.crew.owner){
  v.visual=g.serial;clearGuestFire(s);return v;
 }
 v.input=null;
 if(v.local)return localPress(s,v,q,p,w,i,now);
 const changed=v.slot!==g.slot||v.id!==w.id||v.level!==w.tier;
 if(changed){
  v.slot=g.slot;v.id=w.id;v.level=w.tier;v.held=false;v.queue.length=0;
  // Most maps apply finishShot after combat. Capsize uses the stock
  // interval. Never apply the tier speedup again to an acknowledged timer.
  const map=v.crew.nav?.map??s.game;
  v.delay=shotInterval(w,w.size,w.tier&&map!==5?tierDelay(w):w.delay);
  v.next=now+Math.max(0,g.cooldown-.05);
 }
 // An acknowledged empty input, a replenished hand or a disconnected
 // writer can reject a local guess. Abandon the remainder together:
 // the later serials were all counted from that same assumption.
 const oldest=v.queue[0];
 if(oldest&&(now-oldest.time>1.8||g.reload||g.cycle||
    (!i.fire&&p.handAt>=oldest.tick+6&&g.serial===oldest.serial-1))){
  v.queue.length=0;v.next=now+Math.max(0,g.cooldown-.05);v.held=false;
 }
 const audible=g.serial>v.serial&&v.events.some(e=>e.kind===101&&e.owner===p.id&&
    !e.predicted&&!e.stowed&&e.weapon===w.id&&e.tier===w.tier);
 if(audible)v.next=now+Math.max(0,g.cooldown);
 v.serial=g.serial;
 const allowedNow=allowed(s,v,q,p,w,i);
 if(!audible&&allowedNow&&now+.00001>=v.next&&v.queue.length<Math.min(16,w.ammo)&&
    (!w.energy||flightAvailable(g.flights,v.queue.length))&&
    (!v.held||i.pressed||repeatReady(v,p,w))){
  preview(v,w,g,now);
  const delay=shotInterval(w,v.shot.gun.ammo,v.delay);
  // Preserve fractional intervals while held. Do not pay back a paused
  // frame, a released button or an empty magazine as a burst of shots.
  const carry=v.held&&!i.pressed&&now-v.next<.05;
  v.next=(carry?v.next:now)+delay;
 }
 v.held=!!allowedNow;
 if(!s.zPendingReload&&s.zPendingSwap==null&&!g.cycle&&!g.reload)s.zPendingShots=Math.min(w.ammo,v.queue.length);
 v.visual=g.serial+v.queue.length;
 return v;
}
