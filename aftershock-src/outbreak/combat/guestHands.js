// Start reaching for a magazine or drawing a known gun on the input
// frame, even between two solo world steps. Nothing here is stored on a
// survivor, included in a shot, or used for shop prices or transactions.
import {stats,drawRequested} from './arsenal.js';
import {combatSound} from './sound.js';
import {state} from '../../state.js';
import {peerKnife} from './guestKnife.js';
import {peerTide} from './guestTide.js';
import {peerFlash,finishFlashes} from './guestView.js';

// dressArms chooses the real mesh and its two local pose channels on
// each room step. Sample those channels at display rate, including the
// frames between banks. Never write another player's replicated suit.
const peers=new WeakMap();
function ease(t,lo,hi){
 const u=Math.min(1,Math.max(0,(t-lo)/(hi-lo)));
 return u*u*(3-2*u);
}
function shoulder(a,g,gun,now,dt,mild){
 const aim=Number.isFinite(g.ads)?Math.max(0,Math.min(1,g.ads)):0;
 // Outbreak game.js raises the lighter sidearms at 7/s, rifles at
 // 5.8/s. Follow confirmed ADS only. A discontinuity takes the real pose.
 a.aim=dt<0?aim:a.aim+Math.max(-dt*7,Math.min(aim-a.aim,dt*(gun.frame?7:5.8)));
 if(g.draw){a.aim=a.left=a.progress=0;return 0;}
 if(!g.reload||mild){
  a.left=a.progress=0;
  // coop/avatars.js dates the shoulder impulse from a change of serial.
  // The replicated kick already pitches the barrel. Just tighten the
  // two-handed grip and let it relax independently of the next bank.
  const age=now-a.fired;
  // At the hip the remaining travel is below a millimetre by 130 ms.
  // Close the more expensive sighted branch as soon as it settles.
  if(mild||age<0||age>=(a.aim?.24:.13))return a.aim;
  return a.aim+(.23-.31*a.aim)*Math.exp(-16*age);
 }
 // reload.js release, seat and rack contacts. Apply the lift through
 // the existing two-hand IK, keeping the off hand attached to the grip.
 if(g.reload!==a.left){
  if(!a.left||g.reload>a.left)a.progress=0;
  a.left=g.reload;a.stamp=now;
 }
 const t=a.progress=Math.max(a.progress,Math.min(1,1-(a.left-Math.min(.1,now-a.stamp))/gun.duration));
 const pistol=gun.frame===1,out=pistol?.16:.20,seat=pistol?.57:.62,bolt=pistol?.76:.80;
 const lift=ease(t,.035,out+.016)*(1-ease(t,bolt-.002,.968));
 const rack=ease(t,seat+.026,bolt-.06)*(1-ease(t,bolt+.002,.96));
 const age=(t-seat)*gun.duration;
 const hit=age>0&&age<.20?Math.sin(age*61)*Math.exp(-age*25):0;
 return Math.max(a.aim,lift*(pistol?.56:.49)-rack*(pistol?.19:.09)+.065*hit);
}
function peerFrame(now){
 const s=state,w=s.outbreak,list=s.liveGuests;
 if(!s.zombies||!s.company||!list?.length||!w?.players?.length||w.phase==='lost'||
    s.syncing||s.pendingReset||s.loading||s.hidden||s.playing||s.entering)return;
 const mild=typeof me!=='undefined'&&!!me?.reduceMotion;
 const pressure=typeof detail==='number'&&detail<.8;
 for(let i=0;i<list.length;i++){
  const t=list[i],q=t?.suit;
  if(!q||q.mine||!q.linked||q.mode!==s.game||q.tier===3||q.crouch>.84||q.downPose>.01)continue;
  const radio=q.radioID,held=q.held;
  if(!radio||radio===s.owner||!(held>0&&held<19)||held===3)continue;
  let a=peers.get(t),row=a?.row,p=w.players[row];
  if(!p||(p.seat||p.id)!==radio){
   for(row=0;row<w.players.length;row++){
    const entry=w.players[row];
    if(entry&&(entry.seat||entry.id)===radio)break;
   }
   p=w.players[row];
  }
  const g=p?.gear;
  if(!g||p.away||p.flightOwner||p.id===w.localId||!(p.hp>0)||g.cycle)continue;
  const knife=p.knifeUntil>w.time,id=knife?17:g.slot===0?g.g0:g.g1;
  if(id+1!==held)continue;
  const count=a&&a.id===p.id?g.serial-a.serial:g.serial;
  const fresh=!a||a.id!==p.id||a.seat!==radio||a.seed!==w.seed||a.life!==p.respawn||
   a.frame>w.frame||now<a.last||a.held!==held||a.slot!==g.slot||a.serial>g.serial;
  if(fresh){
   a={id:p.id,seat:radio,seed:w.seed,life:p.respawn,held,slot:g.slot,serial:g.serial,
    last:now,fired:-1,aim:0,left:0,progress:0,charge:0};
   peers.set(t,a);
  }
  const dt=fresh||now-a.last>.4?-1:now-a.last;
  a.row=row;a.frame=w.frame;a.last=now;
  if(knife||id===12){
   a.serial=g.serial;
   const swing=Math.fround(knife?peerKnife(a,p,w,now):peerTide(a,p,w,now,dt,mild));
   if(q.swing!==swing)q.swing=swing;
   continue;
  }
  if(!fresh&&!count&&!g.ads&&!a.aim&&!g.reload&&!a.left&&!q.sight&&now-a.fired>=.13)continue;
  const gun=stats(id,g.slot===0?g.t0:g.t1);
  if(!gun)continue;
  // The rig skips its optic alignment when sight is zero. Preserve
  // that fast path at distance and under the crew's reduced budget.
  const limited=pressure||q.tier>=2;
  if(count>0&&dt>=0&&!limited&&!mild)a.fired=now;
  a.serial=g.serial;
  const sight=Math.fround(shoulder(a,g,gun,now,limited?-1:dt,mild||limited));
  if(q.sight!==sight)q.sight=sight;
  if(!gun.energy&&count>0)peerFlash(a,t,w,gun,count);
 }
 finishFlashes(w);
}
if(typeof on==='function')on('frame',peerFrame);

export function clearHands(s){
 s.zGuestHand=null;s.zPendingSwap=null;s.zPendingReload=false;
}
function replying(c){
 return !c.isHost&&Math.floor(time.now*60)+1<=c.feedbackUntil;
}
function allowed(s,c,q,p){
 return (c.isHost?c.source===c.owner:!c.solo&&c.source)&&p?.hp>0&&p.gear&&p.id===c.id&&p.seat===c.owner&&
  !p.away&&!p.gear.cycle&&!p.gear.edgeMaskHi&&!(p.knifeUntil>q.time)&&!(s.zKnifeLeft>0)&&
  !s.syncing&&!s.pendingReset&&!s.loading&&!s.hidden&&!s.zChartLock&&!s.zExit&&q.phase!=='lost'&&
  (c.isHost||Math.floor(time.now*60)+1-c.received<=27||replying(c));
}
function same(m,c,q,p){
 return m.crew===c&&m.writer===c.source&&m.seed===q.seed&&m.owner===p.id&&m.life===p.respawn&&
  q.frame>=m.frame&&time.now>=m.last&&time.now-m.last<=.25&&
  m.gun.id===p.gear['g'+m.slot]&&m.gun.tier===p.gear['t'+m.slot];
}
function notice(s,m){
 s.zPendingSwap=m.swap?m.slot:null;
 s.zPendingReload=!!m.load;
}
// Read the same independent byte counters and Next/absolute selection
// that Crew.submit will send. A second Next can precede the first echo.
export function requestHands(s,c,q,p,input,dt){
 let m=s.zGuestHand;
 if(!m&&!input.swap&&!(input.slot>=0)&&!input.reload)return;
 if(!allowed(s,c,q,p)||input.usePressed||input.grenade||input.stasis||
    input.knife&&!drawRequested(p.gear,input))return clearHands(s);
 // A pending shop can lock or replace this gun before the writer sees
 // Reload or Next. Send the action as usual, but wait for its real pose.
 // Unmodified field actions without a viewed weapon keep normal feedback.
 const choice=c.action>>>5;
 if(((p.edges^c.edges)&65280)&&((c.action&16)||choice===5||
    choice>0&&choice<7&&(c.slot&12)))return clearHands(s);
 if(m&&!same(m,c,q,p)){clearHands(s);m=null;}
 const g=p.gear,now=time.now;
 if(m){
  m.first=m.arrived=m.loaded=false;
  if(!m.swap&&!m.load&&!m.floor){clearHands(s);m=null;}
 }
 const select=input.swap||input.slot>=0;
 if(!select&&!input.reload)return;
 let slot=m?.slot??g.slot;
 if(select){
  const waiting=(p.edges^c.edges)>>>24;
  slot=input.swap?(waiting?((c.slot&3)||g.slot+2)%3:(g.slot+1)%3):input.slot;
  if(slot===m?.slot&&m.swap)m.swap.edge=((c.edges>>>24)+1)&255;
  else if(slot!==(m?.slot??g.slot)){
   clearHands(s);m=null;
  }
 }
 const gun=stats(g['g'+slot],g['t'+slot]);
 if(!gun)return clearHands(s);
 const swap=select&&!m&&(slot!==g.slot||(p.edges^c.edges)>>>24);
 // Repeated Reload taps can be coalesced into one hand. Keep the
 // original contact time but wait for the newest acknowledged byte.
 if(input.reload&&m?.load)m.load.edge=((c.edges>>>16)+1)&255;
 const pending=slot===g.slot?s.zPendingShots||0:0;
 const reload=input.reload&&!m?.load&&!m?.floor&&(!g.reload||swap||m?.swap)&&
  gun.size&&g['r'+slot]>0&&g['a'+slot]-pending<gun.size&&!(p.treat===1&&p.treatTicks>0);
 if(!swap&&!reload)return;
 if(!m){
  m=s.zGuestHand={crew:c,writer:c.source,seed:q.seed,owner:p.id,life:p.respawn,frame:q.frame,
   slot,gun:{...gun},last:now,first:false,arrived:false,loaded:false,floor:0};
 }
 if(swap){
  m.swap={edge:((c.edges>>>24)+1)&255,at:now};
  m.first=true;
  m.drawn=s.sound&&combatSound(s,'draw',gun)!==false;
 }
 if(reload){
  // Start only the reach. The host still owns release, insertion, bolt
  // and refill. A rejected reload cannot play a full reload sequence.
  m.load={edge:((c.edges>>>16)+1)&255,at:now,lead:Math.max(.009,Math.min(.033,dt||0)),
   ammo:Math.max(0,g['a'+slot]-pending)};
  m.reached=s.sound&&combatSound(s,'reach',gun)!==false;
 }
 notice(s,m);
}
// Resolve against the bank that will actually be drawn, including one
// that lands on the same display frame as the button. With no echo the
// preview expires. It cannot cross a writer, visitor, life or gun change.
export function settleHands(s,c,q,p){
 const m=s.zGuestHand;
 if(!m)return;
 if(!allowed(s,c,q,p)||!same(m,c,q,p))return clearHands(s);
 const g=p.gear,now=time.now,i=m.slot,w=m.gun;
 m.last=now;m.frame=q.frame;
 if(m.swap&&p.edges>>>24===m.swap.edge){
  if(g.slot!==i)return clearHands(s);
  m.swap=null;m.arrived=true;
 }
 // Keep one uninterrupted reach or draw through the round trip on a
 // delayed but advancing link. The original timeout handles silence.
 // The last acknowledged hand measures both directions, even when
 // the guest receives updates quickly but their own input takes longer.
 const lag=Math.floor(now*60)+1-p.handAt;
 const wait=replying(c)&&p.handAt?Math.min(1.7,Math.max(.58,(lag+9)/60)):.58;
 if((!m.swap&&g.slot!==i)||(m.swap&&now-m.swap.at>wait))return clearHands(s);
 if(m.load){
  const age=now-m.load.at;
  if(age>wait)return clearHands(s);
  // Let the glove start moving but stop before the first release
  // until the writer approves. Never add a round speculatively.
  m.floor=Math.min(age+m.load.lead,w.duration*.145,.155);
  if(((p.edges>>>16)&255)===m.load.edge){
   m.load=null;m.loaded=g.slot===i&&g.reload>0;
   if(!m.loaded)m.floor=0;
  }
 }
 if(!m.load&&m.floor&&(!g.reload||w.duration-g.reload>=m.floor))m.floor=0;
 if(!m.swap&&!m.arrived&&!m.load&&!m.loaded&&!m.floor)return clearHands(s);
 // The trigger queue no longer advertises bullets once a reload starts.
 // Keep an already-spent local round out of the counter and slide until
 // the writer accepts or rejects the reload, including split receipts.
 w.ammo=m.load?Math.min(m.load.ammo,g['a'+i]):g['a'+i];w.reserve=g['r'+i];
 m.reload=m.load?w.duration-m.floor:m.swap?0:g.reload?Math.min(g.reload,w.duration-m.floor):0;
 notice(s,m);
}
