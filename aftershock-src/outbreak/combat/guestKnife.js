// A visitor starts the original hand and swish on the input frame. The
// writer still owns the target, hit, damage, cooldown and inventory.
import {drawRequested} from './arsenal.js';
import {combatSound} from './sound.js';
import {peerStroke} from './guestTide.js';

export function peerKnife(a,p,world,now){
 // Last Light's .48 s knife meets the target at .34 s remaining.
 // crewMotion centres the crossing between .052 and .228 s.
 if(!(p.knifeUntil>world.time))return 0;
 const age=Math.max(0,.48-(p.knifeUntil-world.time));
 return peerStroke(a,p.knifeUntil,age,now,.48);
}

export function forgetKnife(s){
 s.zKnifeGesture=null;
 s.zKnifeLeft=s.zKnifePose=null;
}

export function guestKnife(s,crew,w,p,input){
 const g=p?.gear;
 if(!g||p.hp<=0||p.away||w.phase==='lost'||p.id!==crew.id||s.syncing||s.pendingReset){
  forgetKnife(s);return;
 }
 const now=time.now;
 let a=s.zKnifeGesture,left=Math.max(0,(p.knifeUntil||0)-w.time);
 if(a){
  // Match the exact local visit and life. A change of writer alone
  // isn't a new swing. The same hand may now be running the room.
  const age=now-a.at,ack=(((p.knifeCount||0)-a.count)&255)<128;
  if(p.id!==a.id||p.respawn!==a.life||p.seat!==a.seat||crew.owner!==a.seat||
     w.seed!==a.seed||age<0||w.frame<a.frame||g.cycle||g['g'+g.slot]===12||
     ack&&(!left||a.until&&a.until!==p.knifeUntil)){
   a=s.zKnifeGesture=null;
  }else{
   if(ack)a.until=p.knifeUntil;
   // Never rewind the arm on a slow bank, even after the arm has
   // returned to rest. Keep only the tiny receipt, not the world.
   left=Math.max(0,.48-Math.max(.015,age));
  }
 }
 if(input?.knife&&!drawRequested(g,input)&&!crew.solo&&!crew.isHost&&!left&&p.seat===crew.owner&&
    !g.cycle&&!g.draw&&!g.edgeMaskHi&&g['g'+g.slot]!==12&&s.zPendingSwap==null&&
    !s.zExit&&!s.zChartLock&&!s.hidden&&!s.loading&&(!a||a.until||now-a.at>=.7)){
  combatSound(s,'cancelReload',0);
  s.zKnifeGesture={at:now,id:p.id,life:p.respawn,seat:p.seat,seed:w.seed,frame:w.frame,
   count:((crew.knifeCount||0)+1)&255,after:w.event,heard:combatSound(s,'knife',0)!==false};
  left=.465;
 }
 // Host and solo snapshots advance in 50 ms steps. Keep the original
 // 480 ms arm timeline smooth between them, including the launcher.
 if(!a&&left>0){
  const m=s.zKnifePose;
  if(!m||m.until!==p.knifeUntil||m.id!==p.id||m.life!==p.respawn||m.seed!==w.seed||now<m.at)
   s.zKnifePose={at:now,left,until:p.knifeUntil,id:p.id,life:p.respawn,seed:w.seed};
  else left=Math.min(left,Math.max(0,m.left-(now-m.at)));
 }else s.zKnifePose=null;
 s.zKnifeLeft=left;
}

// The hit sound remains tied to a real, confirmed contact. Only absorb
// the local swing matching the new player's counter and attack frame.
export function heardKnife(s,e){
 const a=s.zKnifeGesture;
 return !!(a?.heard&&a.until&&a.id===e.owner&&e.seq>a.after&&
  Math.abs(a.until-e.at-.48)<.01);
}
