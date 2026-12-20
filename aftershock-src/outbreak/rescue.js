// Last Ride Out measures both rescue holds in 1.6 seconds. Use complete
// 20 Hz increments, including across a change of writer.
const holdSteps=32;
function rise(w,p){
 p.hp=65;p.downUntil=p.revive=p.rescuer=0;p.guardUntil=w.time+3;
 p.respawn++;p.rescueAt=0;
}
// Last Ride Out teamMatch.remove: if the last standing player left,
// save one teammate. Do this only on the departure itself, before
// combat, so an actual wipe can never turn into an extra team life.
export function rescueDeparture(w,active,nav,combat,commit){
 if(active.some(([p])=>p.hp>0))return;
 // The roster follows arrival order. Prefer a still-bleeding player,
 // then the next leader. A destroyed landing has no down deadline.
 const p=w.players.find(q=>!q.away&&!q.flightOwner&&q.downUntil&&
  Math.round(q.downUntil*20)>=w.frame)||active[0][0];
 if(!p.downUntil||p.bloomTicks)return;
 if(!nav.supported(p)&&!nav.inPool?.(p)){
  const at=nav.rescue(p,[],w.enemies);
  if(!at)return;
  p.x=at.x;p.y=at.y;p.z=at.z;
 }
 combat.cancelSwing(p.gear);p.knifeUntil=0;
 rise(w,p);
 // teamMatch.rescue clears the hold. Keep the counters acknowledged
 // by intent(), but discard the input sampled before this respawn.
 for(const row of active)if(row[0]===p)row[1]={};
 commit?.();
}
// Use a 3D clearance check on the ship. An ally on another floor must
// never steal the revive or redirect a purchase through a bulkhead.
export function rescueTarget(w,p,nav,stepping=false){
 if(!p.hp||p.away)return null;
 let best=null,range=2.6;
 for(const other of w.players){
  if(other===p||other.away||other.hp>0||!other.downUntil||other.bloomTicks||
     Math.round(other.downUntil*20)<w.frame+(stepping?0:1))continue;
  const d=Math.hypot(p.x-other.x,p.y-other.y,p.z-other.z);
  if(d<range&&(!nav||nav.clear(p,other))){best=other;range=d;}
 }
 return best;
}
export function claim(w,p,input,nav,assisted){
 if(!input.use)return false;
 const ally=rescueTarget(w,p,nav,true);
 if(!ally)return false;
 // If a second helper joins, preserve the uninterrupted hold of the
 // first one regardless of which of their control rows arrived first.
 if(!assisted.has(ally)||ally.rescuer===p.id)assisted.set(ally,p);
 return true;
}
export function rescueStep(w,p,helper,commit){
 if(!helper){p.revive=p.rescuer=0;return;}
 const held=p.rescuer===helper.id?Math.round(p.revive*holdSteps):0;
 p.revive=(held+1)/holdSteps;p.rescuer=helper.id;
 if(p.revive<1)return;
 rise(w,p);
 helper.helpTicks=helper.rescueHelp=140;
 commit?.();
}
// A downed player can crawl at 1.1 m/s. The host advances the actual
// body through the navigation sweep, never trusting a client landing.
export function crawl(p,h,nav){
 if(h.aid!==2||h.stale||h.unconfirmed||!nav.advance)return;
 const length=Math.hypot(h.dx,h.dz);
 if(!(length>.01&&Number.isFinite(length)))return;
 const k=.055/Math.max(1,length);
 nav.advance(p,{x:p.x+h.dx*k,y:p.y,z:p.z+h.dz*k},.055);
}
export function lastChance(w,nav,active,combat,commit){
 if(!nav.solo||active.length!==1||w.players.length!==1||w.phase==='lost')return false;
 const p=active[0][0];
 // Only a lethal hit can spend Bloom. A level with no safe landing
 // must still report the normal cut-off result.
 if(p.away||p.bloomSpent||!(p.downUntil>w.time))return false;
 p.bloomTicks=160;p.downUntil=w.time+8;p.revive=p.rescuer=0;
 combat.cancelSwing(p.gear);p.gear.ads=0;nav.bloomArmed=false;
 commit?.();
 return true;
}
// The wave clock, enemies, gear timers and shots wait during a solo
// self-rescue. The room clock continues to publish the player's hold.
export function bloomStep(w,hands,nav,commit){
 const p=w.players[0];
 if(!p?.bloomTicks)return false;
 const h=hands[0];
 if(!nav.solo||hands.length!==1||w.players.length!==1||h.id!==p.id){
  p.bloomTicks=p.revive=0;p.downUntil=w.time+18;
  return false;
 }
 const fresh=!h.unconfirmed&&!h.stale&&(h.respawn||0)===p.respawn;
 if(fresh){
  if(p.seat!==h.seat)p.revive=0;
  p.seat=h.seat;p.edges=h.edges;p.handAt=h.stamp;
  crawl(p,h,nav);
 }
 p.bloomTicks--;p.downUntil=w.time+p.bloomTicks*.05;
 p.revive=fresh&&h.buttons&2?(Math.round(p.revive*holdSteps)+1)/holdSteps:0;
 if(!p.bloomTicks){
  p.revive=p.downUntil=0;w.phase='lost';w.lostAt=w.time;commit?.();
 }else if(p.revive>=1){
  rise(w,p);p.bloomSpent=1;p.bloomTicks=0;
  nav.bloom={id:p.id,seed:w.seed,until:w.frame+24,x:p.x,z:p.z,caught:new Map()};
  commit?.();
 }
 return true;
}
// Last Ride Out bloomRun and repel. Match the source's 190 ms ease and
// .75 pace multiplier, splitting the resulting sweep into safe footfalls.
function pushAside(e,k,nav){
 if(k.left<=0||e.falling||e.vx||e.vz||e.iceTicks>0)return;
 const before=k.left;
 k.left=Math.max(0,before-.05/.19);
 const d=(before*before-k.left*k.left)*.75*k.force;
 const steps=Math.ceil(d/.145);
 for(let i=0;i<steps;i++)if(!nav.advance(e,{x:e.x+k.x,y:e.y,z:e.z+k.z},d/steps)){
  k.left=0;break;
 }
}
// Move promptly after using Bloom to push through a small crowd. Move
// each walker with the existing short, collision-checked foot sweeps.
export function openLane(w,p,nav){
 const a=nav.bloom;
 if(!a||a.id!==p.id)return;
 if(a.seed!==w.seed||w.phase!=='playing'||!p.hp||!nav.solo||!nav.advance){nav.bloom=null;return;}
 for(const [e,k] of a.caught){
  if(k.until<w.frame||e.hp<=0||!w.enemies.includes(e)){a.caught.delete(e);continue;}
  pushAside(e,k,nav);
 }
 if(w.frame>a.until||a.total===5||!(p.guardUntil>w.time)){
  if(!a.caught.size)nav.bloom=null;
  return;
 }
 const dx=a.dx??p.x-a.x,dz=a.dz??p.z-a.z,length=Math.hypot(dx,dz);
 a.x=p.x;a.z=p.z;
 if(length<(a.dx==null?.002:.24))return;
 const x=dx/length,z=dz/length;
 if(a.u===undefined){a.u=x;a.v=z;a.until=w.frame+33;a.total=0;}
 if(x*a.u+z*a.v<.7){a.until=w.frame-1;return;}
 for(const e of w.enemies){
  if(a.total===5)break;
  if(e.hp<=0||e.kind>1||e.action||e.falling||e.vx||e.vz||e.iceTicks>0||a.seen?.has(e))continue;
  const ax=e.x-p.x,az=e.z-p.z,along=ax*x+az*z,side=ax*z-az*x;
  if(along<0||along>1.6||Math.abs(side)>.86||Math.abs(e.y-p.y)>1||!nav.clear(p,e))continue;
  const sign=Math.sign(side)||(a.total%2?1:-1);
  // A low roof has the same short clearance as the original house.
  const covered=nav.grid?.ray?.(e.x,e.y+1.35,e.z,0,1,0,2.65,false);
  const k={x:z*sign,z:-x*sign,force:covered?.48:1.18,left:1,until:w.frame+14};
  a.caught.set(e,k);pushAside(e,k,nav);
  if(!a.total)nav.rainSound={cue:'bloom',at:w.frame};
  (a.seen??=new Set()).add(e);a.total++;e.windup=0;e.stuck=0;
 }
}
