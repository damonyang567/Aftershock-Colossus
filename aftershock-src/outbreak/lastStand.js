// Last Ride Out, waveTrip/laststand.js. One opt-in encounter per solo
// visit. The room's real queue owns the end of the round. The offer and
// reserve have no vote over it, including after either floor is destroyed.
import {entry} from './entry.js';
import {roundRules,formation} from './encounters.js';
import {shotNumber} from '../games/shifts.js';
import {secondWind,watchSecondWind} from './injury.js';
import {cameraWalk} from './camera/walking.js';
import {knifeStep} from './combat/bladeContact.js';
import {shoulderStep} from './stridePast.js';
import {payment} from './scoreInk.js';
import {Crew} from './network.js';
import {state} from '../state.js';

// Extend only a real, grounded sprint. The mover has already clipped
// this stride, so pushing into a wall cannot generate sideways speed.
// Reuse the planted melee sweep for gates, moving steel and ledges.
function adrenalineStep(w,p,nav,feet,step,lens){
 if(!step.valid||!step.ground||!(step.sprintTarget>0)||step.coast||step.height<1.79||
    step.x!==feet.x||step.y!==feet.y||step.z!==feet.z||!p.gear||p.gear.edgeMaskHi)return;
 const {vx,vz,dt}=step,speed=Math.hypot(vx,vz);
 if(!(dt>0&&dt<=.071&&speed>0&&Number.isFinite(speed)))return;
 const extra=.3*Math.min(speed,step.sprintTarget)*dt,dx=vx/speed,dz=vz/speed;
 if(shoulderStep(w,nav,feet.x,feet.y,feet.z,dx*extra,dz*extra))return;
 const foot=nav.windFoot??={};
 foot.x=feet.x;foot.y=feet.y;foot.z=feet.z;foot.gear=p.gear;
 const moved=knifeStep(nav,foot,dx,dz,extra);
 if(!moved||Math.abs(foot.y-feet.y)>.06)return;
 step.vx+=(foot.x-feet.x)/dt;step.vz+=(foot.z-feet.z)/dt;
 step.speed=Math.hypot(step.vx,step.vz);
 step.x=feet.x=foot.x;step.z=feet.z=foot.z;
 if(lens){lens.x=feet.x;lens.z=feet.z;}
}

// Crew.submit is where the local capsule and the outgoing hand meet.
// Restore the ordinary submit path as soon as this boost expires.
// Never advance another seat, a held menu frame or a blade landing.
function bindSprint(){
 const submit=Crew.prototype.submit;
 if(submit.secondWind)return;
 function send(tick,feet,eye,dir,input,respawn){
  const nav=this.nav,w=this.world;
  const p=nav?.wind&&w&&state.outbreak===w&&state.outbreakNav===nav&&w.players.find(a=>a.id===this.id);
  if(!p||!secondWind(w,p,nav.wind)){
   if(nav)nav.wind=null;
   if(Crew.prototype.submit===send)Crew.prototype.submit=submit;
  }else if(p.respawn===respawn&&!state.zExit&&!nav.soloPaused)
   adrenalineStep(w,p,nav,feet,cameraWalk,state.streetLens?.at);
  return submit.call(this,tick,feet,eye,dir,input,respawn);
 }
 send.secondWind=true;
 Crew.prototype.submit=send;
}

// Only the writer changes HP. Queue a remote sprint receipt until all
// pellets land so it never separates a shot from its contact. The unused
// weapon field carries the age in ticks within a catch-up batch.
const windCue=149;
function earned(w,p,wind){
 const nav=state.outbreakNav;
 if(!nav||state.outbreak!==w)return;
 if(w.localId===p.id||nav.solo){
  nav.wind=wind;bindSprint();
 }else (nav.windCues??=[]).push({kind:windCue,owner:p.id,weapon:0,tier:wind.heal,
   x:p.x,y:p.y,z:p.z,mat:p.respawn,at:w.time});
}
function bindCrew(nav){
 if(nav.windBound||!nav.beginStep)return;
 const begin=nav.beginStep,end=nav.endStep;
 nav.windBound=true;
 nav.beginStep=function(){
  begin.call(this);
  // Actor drawing also uses this batch. A read-only guest can inherit
  // the navigation object when a different seat takes over writing.
  if(nav.voiceGuest)return;
  const w=state.outbreak;
  if(w&&state.outbreakNav===nav)for(const p of w.players)watchSecondWind(w,p,earned);
 };
 nav.endStep=function(){
  end?.call(this);
  const w=state.outbreak;
  if(!nav.windCues?.length)return;
  if(w&&state.outbreakNav===nav)for(const cue of nav.windCues){
   cue.weapon=w.frame-Math.round(cue.at*20);cue.at=w.time;
   cue.seq=++w.event;w.events.push(cue);
   if(w.events.length>32)w.events.shift();
  }
  nav.windCues.length=0;
 };
}
function guestWind(w,p,nav){
 if(nav.windEvent===w.event)return;
 const last=nav.windEvent;
 nav.windEvent=w.event;
 if(last==null)return;
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i];
  if(e.seq<=last)break;
  if(e.kind!==windCue||e.owner!==p.id||e.mat!==p.respawn||!(e.tier>0&&e.tier<=20))continue;
  const frame=Math.round(e.at*20)-e.weapon;
  if(!Number.isSafeInteger(frame)||frame<(w.eventFloor??0)||frame>w.frame||w.frame-frame>=50)continue;
  nav.wind={seed:w.seed,owner:p.id,life:p.respawn,frame,heal:e.tier};
  bindSprint();break;
 }
}
const sites={
 2:{name:'Lyric Theatre',x:-41.5,y:.15,z:44,exits:[[-41.5,42],[-41.5,46],[-43.5,44]]},
 5:{name:'Casino',x:-14.75,y:16,z:13.75,exits:[[-10.75,13.75],[-18.75,13.75],[-14.75,18.75]]},
 101:{name:'Turnaround',x:61,y:0,z:0,exits:[[61,-4],[65,0],[61,4]]}
};
const {member}=roundRules();
// An island reinforcement uses infected() alone. The original ordinary
// wave opener appoints the Guard separately. Carry the unappointed
// heavy's own profile, scale and pace without any Guard command.
const bodies={walker:0,sprinter:1,brute:2,crawler:3,bloater:4,burnt:5,heavy:0};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const tier=wave=>Math.max(3,wave+2);
const count=plan=>Math.min(28,Math.ceil(plan.total*.65));
const exact=(a,y)=>a!=null&&Math.abs(a-y)<.08;
function walk(nav,a,b){
 return nav.connected(a,b)&&(!nav.clearLoose||nav.clearLoose(a.x,a.y+.05,a.z,b.x,b.y+.05,b.z,1.72));
}
function open(nav,site){
 if(!exact(nav.floor(site.x,site.y,site.z,true),site.y)||nav.inPool?.(site))return false;
 // Require a way out. A surviving chip under the ticket is insufficient.
 for(const [x,z] of site.exits){
  const y=nav.floor(x,site.y,z,true);
  if(exact(y,site.y)&&walk(nav,site,{x,y,z}))return true;
 }
 return false;
}
// A stored turn is useful only while both legs still connect. Inspect
// every return step, including loose steel that the grid cannot encode.
function inbound(nav,spot,goal,route){
 let a=spot;
 if(route?.path){
  for(let i=route.path.length-1;i>=0;i--){
   const {x,z}=route.path[i],y=nav.floor(x,a.y,z);
   if(y==null||Math.abs(y-a.y)>.34)return false;
   const b={x,y,z};
   if(!walk(nav,a,b))return false;
   a=b;
  }
 }
 return walk(nav,a,goal);
}
function feet(nav,p){
 let y=nav.floor(p.x,p.y,p.z);
 if(y==null){
  const hit=nav.trace?.(p.x,p.y+.06,p.z,0,-1,0,1.65);
  if(!hit||hit.ny<=.5)return null;
  y=nav.floor(p.x,hit.y,p.z);
 }
 return y==null||Math.abs(p.y-y)>1.45?null:{x:p.x,y,z:p.z};
}
function near(s,p){
 return Math.abs(p.y-s.site.y)<.4&&Math.hypot(p.x-s.site.x,p.y-s.site.y,p.z-s.site.z)<=2.25;
}
export function joinStand(w,p,nav,input){
 const s=w.lastStand;
 if(!s||s.armed||s.done||s.owner!==p.id||!nav.solo||w.players.length!==1||w.phase==='lost'||
    input.choice!==7||input.viewed!==p.gear.slot||input.keep||input.swap||input.slot>=0||!p.hp||p.away||p.bloomTicks||p.gear.cycle||p.gear.post||
    !s.prompt||!near(s,p)||!open(nav,s.site)||!walk(nav,p,s.site))return;
 s.armed=true;s.prompt=false;s.notice=w.frame+52;
}
// Use the same outward walking scan as ordinary arrivals, including the
// hallway turn and return path. Bias the first candidates to the flanks.
// Never create a contact inside eight metres, in water or on another deck.
function entrance(w,p,at,h,nav,s){
 const seed=shotNumber(w.seed,w.roll+1),look=h.dx*h.dx+h.dz*h.dz>.04?Math.atan2(-h.dx,-h.dz):0;
 let best=null,score=-Infinity;
 const occupied=[at];
 for(let i=0;i<4;i++){
  const turn=(i&1?-1:1)*(i<2?1.84:2.7),angle=look+turn*(s.sent%2?-1:1);
  // Continue past short lobby routes until the return walk starts outside the safe radius.
  const q=nav.approach(at,shotNumber(seed,++s.scan),occupied,w.enemies,angle,8);
  // A bounded scan can exhaust its budget in one wing of the lobby.
  // Try the opposite flank before declaring an intact arena sealed.
  if(!q){if(best)break;continue;}
  const d=flat(q,at);
  if(d<8||d>31||Math.abs(q.y-at.y)>.75||nav.inPool?.(q)||
    !exact(nav.floor(q.x,q.y,q.z,true),q.y))continue;
  const bend=nav.routes?.get(q);
  if(!inbound(nav,q,at,bend))continue;
  const facing=(-(q.x-at.x)*Math.sin(look)-(q.z-at.z)*Math.cos(look))/d;
  const side=facing<.48||bend&&!nav.clear(q,p);
  const weight=(side?20:0)+Math.min(d,12)-Math.abs(facing+.16)*3;
  if(weight>score){best=q;score=weight;}
  if(side&&d>=12)break;
 }
 return best;
}
// The run is scoped to the actual solo room, not whichever player shares
// a one-person public lobby. In-flight kills retain ordinary ownership.
export function advanceStand(w,nav,active,place){
 const site=sites[nav.map],p=active[0]?.[0];
 if(nav.solo&&p)watchSecondWind(w,p,earned);
 if(!site||!nav.solo||active.length!==1||w.players.length!==1||!p?.hp||p.away||w.phase==='lost'||
    !nav.grid?.ray||!nav.connected||!nav.approach||!nav.floor){
  if(nav.lastStandSite)nav.lastStandSite=null;
  return;
 }
 let s=w.lastStand;
 if(!s||s.owner!==p.id||s.site!==site){
  // A room can restore its own snapshot on the same visit. Keep the
  // local ticket and actor sizes without adding any multiplayer bytes.
  const old=nav.standVisit;
  if(old?.owner===p.id&&old.seed===w.seed&&old.site===site&&w.frame>1&&old.frame<=w.frame){
   s=old;s.check=0;
   if(s.sizes)for(const e of w.enemies){
    const size=s.sizes.get(e.id);
    if(size){e.scale=size;if(!e.kind)e.standHeavy=true;}
   }
  }else s={seed:w.seed,owner:p.id,site,check:0,armed:false,done:false,pending:0,sent:0,scan:0,next:0};
  nav.standVisit=w.lastStand=s;
 }
 s.frame=w.frame;
 if(s.done){
  if(nav.lastStandSite)nav.lastStandSite=null;
  return;
 }
 if(s.armed&&s.sent&&!s.pending&&!w.enemies.length){
  s.done=true;s.clear=w.wave;s.sizes=null;nav.lastStandSite=null;return;
 }
 const changed=s.rev!==nav.grid.revision;
 if(changed||w.frame>=s.check){
  s.safe=open(nav,site);s.check=w.frame+12;s.rev=nav.grid.revision;
  nav.lastStandSite=s.safe?site:null;
 }
 s.prompt=!s.armed&&s.safe&&near(s,p)&&!p.gear.post&&!p.gear.cycle&&walk(nav,p,site);
 if(!s.armed){
  if(s.prompt&&s.previewWave!==w.wave){
   s.previewWave=w.wave;s.estimate=count(formation(tier(w.wave)));
  }
  return;
 }
 const inRange=s.safe&&Math.abs(p.y-site.y)<2.1&&flat(site,p)<=12;
 if(s.here&&!inRange)s.notice=w.frame+52;
 s.here=!!inRange;
 s.fighting=false;
 if(!inRange||w.phase!=='playing'||w.left||p.bloomTicks||w.enemies.length>2&&s.activeWave!==w.wave)return;
 if(s.sent&&!s.pending){s.fighting=true;return;}
 s.activeWave=w.wave;
 if(!s.plan){
  s.plan=formation(tier(w.wave));
  s.pending=count(s.plan);
  s.notice=w.frame+52;
 }
 s.fighting=true;
 const live=w.enemies.length;
 if(live>=8||live>1&&Math.fround(w.time)<Math.fround(s.next)||live&&w.frame<s.retry)return;
 const ground=feet(nav,p);
 if(!ground||Math.abs(ground.y-site.y)>.75||nav.inPool?.(ground)||!open(nav,site)){
  s.fighting=false;s.retry=w.frame+6;return;
 }
 const lane=entrance(w,p,ground,active[0][1],nav,s);
 const next=shotNumber(w.seed,w.roll+1),spec=member(s.plan,s.sent,next/4294967296);
 // A solo side challenge is allowed to defer a sealed arena. Never
 // override its opt-in lane veto with an ordinary fallback crawl.
 const spot=lane&&entry(w,nav,p,[p],next,lane,bodies[spec.kind],true);
 if(!spot){
  // A severed approach pauses the reserve, never its victims. No
  // invented kills, free points, timeout, teleport or empty-wave lock.
  s.fighting=false;s.retry=w.frame+10;return;
 }
 w.roll++;
 const e=place(w,p,spot,{kind:bodies[spec.kind],hp:spec.hp,speed:spec.speed});
 if(spec.scale){e.scale=spec.scale;(s.sizes??=new Map()).set(e.id,e.scale);}
 if(spec.kind==='heavy')e.standHeavy=true;
 nav.adoptApproach?.(spot,e);
 w.total++;s.sent++;s.pending--;
 s.next=w.time+.52;
 s.retry=0;
}
export function standPrompt(w,p,nav,small,use,phone){
 const s=w.lastStand;
 if(nav&&!nav.solo){
  if(nav.voiceGuest)guestWind(w,p,nav);
  else bindCrew(nav);
 }
 const wind=secondWind(w,p,nav?.wind||p.secondWind);
 if(wind&&w.frame-wind.frame<30){
  // Keep JOIN and the wave-clear/Ready prompt usable on a final kill.
  if(w.phase==='playing'&&!s?.prompt){
   wind.shown=true;
   return {title:'SECOND WIND!',note:'+'+wind.heal+' HP  ·  Sprint boost'};
  }
  if(!wind.shown){
   wind.shown=true;
   payment(w,nav?.interaction?.player||p,wind.heal,'HP · SECOND WIND!');
  }
 }
 if(!nav?.solo||!s||s.owner!==p.id||s.done||!p.hp)return;
 if(s.prompt){
  const n=s.estimate;
  return {title:(phone?'':use+'   ')+'Last Stand',note:small?n+' extra enemies':s.site.name+'  ·  '+n+' stronger enemies  ·  Earn kill points',join:true};
 }
 if(!s.armed||w.phase!=='playing')return;
 if(!s.here){
  if(!s.safe||flat(p,s.site)>28||s.sent&&!s.pending||w.frame>s.notice)return;
  return {title:'Last Stand paused',note:'Return to '+s.site.name};
 }
 if(!s.fighting&&w.frame>s.notice)return;
 if(!s.sent&&!s.fighting)return {title:'Last Stand ready',note:small?'Finish the wave':'Finish the wave here to call reinforcements'};
 if(s.fighting&&w.frame<=s.notice)return {title:'Last Stand',note:(s.pending+s.sent)+' incoming  ·  Wave '+s.plan.wave};
}
