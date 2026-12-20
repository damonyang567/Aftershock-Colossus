// Last Ride Out 2, simulation.js / src/quest.js. The two districts
// become two physical stops on the same intact street or pool deck.
import {offlineEdi,canKnock,knockReach,knockSkip} from './skip.js';
import {buyCalls,collectTarget,tickCollect} from './collect.js';
import {powerNear,powerSite} from './power.js';
// Keep the notes at 32, 22 and 12. Each reply trims three silent
// ticks from the next lead-in: 43 + 40 + 37 = six seconds on beat.
// Quantize the donor's 80 ms anticipation and 120/270 ms grace once.
// The hand is sampled BEFORE the decrement, including on the last beat.
const period=43,first=32,answerFrom=14,grace=3,peerGrace=6;
const sites={
 2:[[44,0,0],[46,0,0],[16,0,30],[14,0,-32],[14,0,-22]],
 5:[[20,44,-35],[18,44,-37],[14,44,33],[14,44,31],[20,44,-29]]
};
const close=(p,t,r)=>(p.x-t.x)**2+(p.z-t.z)**2<=r*r;
const live=(w,p)=>p&&p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&!p.gear?.cycle&&!p.gear?.edgeMaskHi&&
 (w.phase==='playing'||w.phase==='break');
const fresh=(p,h)=>h&&!h.stale&&!h.unconfirmed&&h.id===p.id&&h.seat===p.seat&&(h.respawn||0)===p.respawn;
function place(nav,w){
 const l=w.landing;
 for(const [x,y,z] of sites[nav.map]){
  const a={x,y,z,kind:'lastCall',name:'Line 4',yaw:Math.atan2(l.x-x,l.z-z)};
  if(nav.onFloor(a)&&!nav.inPool?.(a)&&nav.connected(l,a))return a;
 }
 // After a major collapse the shops may have moved. Pick a supported,
 // directly walkable ray from that same new landing, never a lower deck.
 for(const r of [18,11])for(let i=0;i<12;i++){
  const x=l.x+r*Math.cos(i*Math.PI/6),z=l.z+r*Math.sin(i*Math.PI/6),y=nav.floor(x,l.y,z,true);
  if(!Number.isFinite(y)||Math.abs(y-l.y)>.48)continue;
  const a={x,y,z,kind:'lastCall',name:'Line 4',yaw:Math.atan2(l.x-x,l.z-z)};
  if(nav.inPool?.(a)||w.stations.some(s=>close(s,a,6))||!nav.connected(l,a))continue;
  const home=powerSite(nav,w);
  if(!home||!close(home,a,6))return a;
 }
 return null;
}
export function callSite(w,nav){
 if(!w?.powerOn&&!offlineEdi(w,nav)||!sites[nav?.map]||!w.landing||!nav.grid?.ray||!nav.onFloor||!nav.connected)return null;
 const l=w.landing,last=nav.callScan;
 if(!last||last.seed!==w.seed||last.x!==l.x||last.y!==l.y||last.z!==l.z||
    last.rev!==nav.grid.revision||last.frame>w.frame){
  nav.callScan={seed:w.seed,x:l.x,y:l.y,z:l.z,rev:nav.grid.revision,frame:w.frame,site:place(nav,w)};
 }else if(w.frame-last.frame>=20){
  // While a survivor is answering, verify the occupied receiver locally.
  // No need to walk the entire approach again between beats. A grid edit
  // or changed landing always goes through the full survey above.
  const a=last.site;
  if(!a||w.lastCall?.stage!=='record'||!w.lastCall.active||!nav.onFloor(a)||nav.inPool?.(a)||
     !w.players.some(p=>live(w,p)&&inCall(p,a,nav)))last.site=place(nav,w);
  last.frame=w.frame;
 }
 return nav.callScan.site;
}
function ground(nav,p){
 const s=nav.trace?.(p.x,p.y+.06,p.z,0,-1,0,2.8);
 return s&&s.ny>.5?s.y:nav.floor?.(p.x,p.y,p.z);
}
export function inCall(p,a,nav){
 if(!a||Math.abs(a.y-p.y)>1.8||!close(p,a,5)||nav.inPool?.(p)||!nav.clear(a,p))return false;
 const y=ground(nav,p);
 return y!=null&&Math.abs(y-a.y)<.48&&p.y>=y-.06;
}
export function lastChoice(w,p,nav){
 if(!w||!live(w,p)||!w.powerOn&&!canKnock(w,nav)||p.gear?.post||p.knifeUntil>w.time||!sites[nav?.map])return 0;
 const c=w.lastCall;
 if(c&&c.stage!=='done')return c.stage==='tape'&&powerNear(nav,w,p)&&!nav.inPool?.(p)?6:0;
 if(c&&(!nav.solo||w.wave<12))return 0;
 const a=callSite(w,nav);
 if(!a||Math.abs(a.y-p.y)>.45||!close(p,a,2.4)||!nav.onFloor(a)||!inCall(p,a,nav))return 0;
 // inCall checked the shoulder ray. A hole at eye height alone must
 // not operate the lever through a rail or a pile of broken masonry.
 const dx=a.x-p.x,dy=a.y+.72-p.y-1.06,dz=a.z-p.z;
 if(nav.trace(p.x,p.y+1.06,p.z,dx,dy,dz,Math.hypot(dx,dy,dz)))return 0;
 if(!w.powerOn&&!knockReach(w,p,nav))return 0;
 return c&&!collectTarget(w,p,nav,a)?0:2;
}
export function useLastCall(w,p,nav,input){
 if(!input?.usePressed||input.stale||input.unconfirmed||input.knife||input.keep||input.viewed!==-1||input.choice!==2&&input.choice!==6||
    lastChoice(w,p,nav)!==input.choice)return false;
 if(!w.powerOn)return input.choice===2&&knockSkip(w,p,nav,callSite(w,nav),input);
 if(input.knock||input.choice===6&&!nav.supported(p,true))return false;
 if(input.choice===2){
  if(w.lastCall?.stage==='done')return buyCalls(w,p,nav,callSite(w,nav));
  w.lastCall={stage:'record',echoes:0,active:true,ticks:period,tried:0,hit:0,miss:false};
 }else{
  w.lastCall={stage:'done',active:false,echoes:3,age:0};
  for(const q of w.players)if(!q.away&&!q.flightOwner){
   q.points+=1160;if(q.earned!=null)q.earned+=1160;
   q.guardUntil=Math.max(q.guardUntil||0,Math.fround(w.time+14));
  }
 }
 return true;
}
// Read actual feet before survival copies the fresh hand. Never accept a
// held jump, a stale pose, stepping onto a curb, or falling past a deck.
export function callLeap(w,p,h,nav){
 const c=w.lastCall;
 if(c?.stage!=='record'||!c.active||c.ticks>first||c.tried&p.mark||
    !live(w,p)||!fresh(p,h)||
    h.y<=p.y+.002||h.stamp&&p.handAt&&h.stamp<=p.handAt)return false;
 const a=callSite(w,nav);
 if(!a||!close(h,a,5)||Math.abs(h.y-a.y)>1.8||nav.inPool?.(p)||nav.inPool?.(h))return false;
 const before=ground(nav,p),now=ground(nav,h);
 return before!=null&&now!=null&&Math.abs(now-before)<.25&&
  p.y>=before-.06&&p.y-before<=.08001&&h.y-now>.08001;
}
// Line 4's last transmission bridges the quiet gap between the tape and
// the first Guard. This is a local hint, never a vote or an attempt.
function invite(w,nav){
 if(w.phase!=='break'||w.wave>6||w.nextWave-w.time<3||w.rain?.left||nav.bellBlocked)return;
 const seen=nav.ediInvite,p=w.players[0];
 if(seen?.seed===w.seed&&seen.frame<=w.frame||!live(w,p)||p.gear?.post||p.gear?.reload)return;
 nav.ediInvite={seed:w.seed,frame:w.frame};
}
export function tickLastCall(w,nav,active,hands,commit){
 const c=w.lastCall;
 if(!c||w.phase==='lost')return;
 if(c.stage!=='record'){
  if(c.stage==='done'&&nav.solo){
   tickCollect(w,nav,callSite(w,nav));
   if(c.age>=15&&!w.guardPrize)invite(w,nav);
  }
  const end=c.stage==='done'?16:4;
  if(c.age<end)c.age=(Math.round(c.age*20)+1)/20;
  return;
 }
 const a=callSite(w,nav);
 let inside=0;
 if(a)for(let i=0;i<active.length;i++){
  const [p,input]=active[i],h=hands[i]?.id===p.id?hands[i]:hands.find(h=>h.id===p.id);
  if(!live(w,p)||!fresh(p,h)||!inCall(p,a,nav))continue;
  inside|=p.mark;
  if(input.callLeap&&c.ticks<=first&&!(c.tried&p.mark)){
   c.tried|=p.mark;
   if(c.ticks<=answerFrom)c.hit|=p.mark;
  }
 }
 if(!inside){
  c.active=false;c.ticks=period;c.tried=c.hit=0;c.miss=false;return;
 }
 c.active=true;
 if(--c.ticks>0)return;
 const answer=!!(c.hit&inside);
 if(!answer&&c.ticks>-(nav.solo?grace:peerGrace))return;
 if(answer&&++c.echoes===3){
  w.lastCall={stage:'tape',active:false,echoes:3,age:0};commit?.();return;
 }
 // A late peer's grace belongs to the old beat. Never subtract it from
 // the new lead-in or the receiver can skip the first warning note.
 c.miss=!answer;c.ticks=answer?period-3*c.echoes:period+c.ticks;c.tried=c.hit=0;
 if(answer)commit?.();
}
