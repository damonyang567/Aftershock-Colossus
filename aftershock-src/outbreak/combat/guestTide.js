// This clock drives only the guest's gloves, blade and charge gauge.
// The crew alone can move the survivor, cut a wall or award a hit.
import {stats} from './arsenal.js';

// Both blades use elapsed seconds in the rig and a deadline in the room.
// Fill the space between 20 Hz steps or 10 Hz guest banks. A late bank
// can catch the blade up, but can't wind it back through the same hit.
export function peerStroke(a,until,elapsed,now,end){
 if(a.until!==until){
  a.until=until;a.start=now-elapsed;a.age=0;a.stop=0;a.event=-1;
 }
 a.start=Math.min(a.start,now-elapsed);
 a.age=Math.min(end,Math.max(a.age,now-a.start));
 return a.age;
}

// The rig reads a negative clock for a charged cut, and 1, 2 or 3
// plus the age for forehand, rising return and flat finisher. During
// charge use only the wind-up, never send the edge across the target.
export function peerTide(a,p,world,now,dt,mild){
 const g=p.gear,heavy=g.combo===0,end=heavy?.43:.32;
 const charge=!mild&&g.charge>0?Math.min(1,g.charge):0;
 a.charge=dt<0?charge:Math.min(charge,a.charge+dt/.56);
 if(g.comboUntil>world.time&&(g.cut||g.cutX||g.cutZ)){
  const elapsed=Math.max(0,world.time+.76-g.comboUntil);
  const age=peerStroke(a,g.comboUntil,elapsed,now,end);
  if(age<end){
   // katana.strike pauses just once, even on a multi-target dash.
   // Freeze this arm only. Recover the pause over the easing-out tail
   // so the next cut can still begin on its original writer step.
   if(!a.stop&&!mild&&world.event!==a.event){
    a.event=world.event;
    const events=world.events;
    for(let i=(events?.length||0)-1;i>=0;i--){
     const e=events[i];
     if(e.at<g.comboUntil-.761||world.time-e.at>.102)break;
     if(e.owner===p.id&&e.weapon===12&&e.kind>=102&&e.kind<=105){
      a.stop=age;break;
     }
    }
   }
   let t=age;
   if(a.stop){
    const hold=Math.min(heavy?.048:.032,age-a.stop);
    const recover=Math.max(a.stop,heavy?.266:.173);
    t-=hold*Math.min(1,(end-age)/(end-recover));
   }
   if(heavy)return -1-Math.max(mild?0:.037,t);
   // The rising return has to wind up across the whole body. Spread
   // the rig's 37 ms reach over one room tick, easing its fastest
   // section. Rejoin the original sweep at the 85 ms strike.
   if(g.combo===2&&t<.085){
    const u=t/.05;
    t=u<1?.037*(u+1.2*u*(1-u)*(.5-u)):.037+(t-.05)*(.048/.035);
   }
   if(g.combo>=1&&g.combo<=3)return g.combo+t;
  }
 }
 return a.charge?-1-.037*a.charge:0;
}

export function prepareTide(s,c,q,p,i,tick){
 const g=p?.gear,now=time.now;
 let a=s.zTideHand;
 if(c.solo||c.isHost||!g||p.id!==c.id||p.seat!==c.owner){
  s.zTideHand=null;return;
 }
 if(a&&(a.crew!==c||a.seed!==q.seed||a.owner!==p.id||a.life!==p.respawn||
    a.seat!==p.seat||a.frame>q.frame||a.serial>g.serial||a.time>now))a=null;
 if(!c.source||!(p.hp>0)||p.away||q.phase==='lost'||g['g'+g.slot]!==12||
    g.cycle||g.draw||g.reload||p.knifeUntil>q.time||s.zKnifeLeft>0||
    s.zPendingSwap!=null||s.zPendingReload||s.syncing||s.pendingReset||
    s.hidden||s.loading||s.zExit||s.zChartLock||s.cinema||s.playing||
    s.respawn||s.entering||s.zNoLanding||s.lobby?.waiting){
  // Stowing the blade ends its gesture immediately, but a late
  // acknowledgement must not play the old swish over the new gun.
  if(a?.queue.length&&now-a.queue[0].at<=1.8){
   a.stowed=true;a.first=false;a.input=null;a.time=now;
   a.charge=a.combo=undefined;
  }else s.zTideHand=null;
  return;
 }
 const tier=g['t'+g.slot];
 if(!a||a.stowed||a.source!==c.source||a.slot!==g.slot||a.tier!==tier||now-a.time>.4){
  a=s.zTideHand={crew:c,source:c.source,seed:q.seed,owner:p.id,life:p.respawn,
   seat:p.seat,slot:g.slot,tier,serial:g.serial,queue:a?.queue||[],charge:0,locked:g.locked===1,tapped:g.locked===2,
   combo:g.combo,end:now+g.comboUntil-q.time,next:now+g.cooldown};
 }
 a.input=i;a.time=now;a.tick=tick;a.frame=q.frame;a.first=false;
}

// A 101 is the sound and hand gesture only. Preserve the event order
// and all contacts, including a real slice arriving in this same bank.
export function resolveTide(s,q,p,events,dt,combatSound){
 const a=s.zTideHand;
 if(!a||a.time!==time.now||!a.input&&!a.stowed||a.owner!==p?.id||a.seed!==q.seed)return events;
 const i=a.input,g=p.gear,now=a.time;
 a.input=null;
 let serial=g.serial,copy=events,accepted=false;
 for(let j=events.length-1;j>=0;j--){
  const e=events[j];
  if(e.owner!==a.owner||e.kind!==101)continue;
  const n=serial--;
  if(e.weapon!==12)continue;
  const pending=a.queue.find(r=>r.serial===n&&r.tier===e.tier);
  if(!pending){
   if(n>a.serial)accepted=true;
   continue;
  }
  if(copy===events)copy=events.slice();
  copy[j]={...e,predicted:true};
  if(!pending.heard)combatSound(s,e.mat?'heavy':'fire',12,e.tier);
 }
 a.serial=g.serial;
 while(a.queue.length&&a.queue[0].serial<=g.serial)a.queue.shift();
 const oldest=a.queue[0];
 if(accepted||oldest&&(now-oldest.at>1.8||p.handAt>=oldest.tick+6&&!g.charge&&!g.cooldown)){
  a.queue.length=0;a.next=now+g.cooldown;
  a.combo=g.combo;a.end=now+g.comboUntil-q.time;
  a.locked=g.locked===1;a.tapped=g.locked===2;a.charge=0;
 }
 if(accepted&&typeof pointer!=='undefined'&&pointer.touch)s.recoil=Math.max(s.recoil||0,.36);
 if(a.stowed)return copy;
 if(i.swap||i.slot>=0||i.usePressed||i.grenade||i.stasis||a.tick-a.crew.received>48){
  a.charge=0;a.tapped=false;return copy;
 }
 // Same release, combo and recovery rules as the writer. Holding
 // through a full cut cannot create another until the trigger comes up.
 const fire=i.fire,pressed=i.pressed;
 const released=!fire||pressed&&a.charge>0;
 if(!fire||pressed)a.locked=false;
 if(i.knife&&!a.locked)a.tapped=true;
 if(released&&(a.charge||pressed)){a.tapped=true;a.charge=0;}
 if(!released&&!a.locked){
  if(!a.charge)a.start=now-Math.min(.033,Math.max(.009,dt||0));
  a.charge=Math.min(1,(now-a.start)/.56);
 }
 const heavy=a.charge>=1;
 if(accepted||a.locked||now+.00001<a.next||a.queue.length>=6||
    !heavy&&(!released||!a.tapped))return copy;
 a.combo=heavy?0:now>a.end?1:a.combo%3+1;
 a.end=now+.76;a.tapped=false;a.charge=0;a.locked=heavy;a.first=true;
 a.next=now+(heavy?.43:stats(12,a.tier).delay);
 a.queue.push({at:now,tick:a.tick,tier:a.tier,serial:g.serial+a.queue.length+1,
  heard:combatSound(s,heavy?'heavy':'fire',12,a.tier)!==false});
 if(typeof pointer!=='undefined'&&pointer.touch)s.recoil=Math.max(s.recoil||0,.36);
 return copy;
}
