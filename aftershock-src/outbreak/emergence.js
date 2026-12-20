import {state} from '../state.js';
import {payment,awardLabels} from './scoreInk.js';
// Local metres, with +Z towards the survivor. The two wardrobes and rewind
// queries sample the same 23-tick action. Nothing is added to the room bank.
export const emergenceSpan=1.15;
// Both climbs use the same hands, hit shapes and cached pose. Only a
// verified recent collapse carries the third argument across checkpoints.
export const freshRubbleArg=3;
export const rubbleBounty=50;
const scramblePose=e=>e.actionArg===2||e.actionArg===freshRubbleArg;
// A moving slab (3) is still support. A true fall (1) or a splash
// (2) takes over immediately, even in a bank from an older authority.
export const emerging=e=>(e?.action===10||e?.action===11)&&e.falling!==1&&e.falling!==2;
export const rubbleClimb=e=>e?.action===10&&e.actionArg===freshRubbleArg&&emerging(e);
export function rubbleWindow(start,at){
 const elapsed=Math.round(at*20)-Math.round(start*20);
 return elapsed>=0&&elapsed<Math.round(emergenceSpan*20);
}
export function entryTime(e,now){
 const start=e.actionAt??0;
 const t=Math.max(0,Math.min(emergenceSpan,(now??start)-start));
 return e.action===11?emergenceSpan-t:t;
}
const point=()=>({x:0,y:0,z:0});
const limb=()=>({shoulder:point(),elbow:point(),palm:point(),hip:point(),knee:point(),heel:point()});
export function newEntry(){
 return {hip:point(),neck:point(),head:point(),sides:[limb(),limb()],w:{},rig:new Float32Array(8),rubble:true};
}
function place(a,x,y,z){a.x=x;a.y=y;a.z=z;}
function ease(t,a,b){
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return x*x*(3-2*x);
}
// Bend a two-link chain towards a pole. Elbows point out and back,
// alternating knees tuck forward. Keep each braced palm fixed in space.
function bend(a,b,c,upper,lower,dx,dy,dz){
 const x=c.x-a.x,y=c.y-a.y,z=c.z-a.z;
 const d2=Math.max(.00001,x*x+y*y+z*z);
 const f=Math.min(.67,Math.max(.26,.5+(upper*upper-lower*lower)/(2*d2)));
 const dot=(x*dx+y*dy+z*dz)/d2;
 dx-=dot*x;dy-=dot*y;dz-=dot*z;
 const h=Math.sqrt(Math.max(0,upper*upper-f*f*d2)/Math.max(.0001,dx*dx+dy*dy+dz*dz));
 place(b,a.x+f*x+dx*h,a.y+f*y+dy*h,a.z+f*z+dz*h);
}
export function entryPose(q,e,t){
 const k=e.kind,hound=k===5,low=k===3||hound||!!e.crawl;
 const lead=(e.id&1)?1:-1;
 // A heap or a broken sill uses the same replicated climb clock. Drag
 // the pelvis out in two pulls, keeping the planted hands ahead of it.
 const scramble=scramblePose(e)||q.scramble;
 const grip=ease(t,0,.27),pull=ease(t,.17,.57),brace=ease(t,.46,.79);
 const rise=ease(t,scramble?.74:.66,1.064),clear=ease(t,.71,1.02);
 const hitch=ease(t,.30,.48)*(1-ease(t,.51,.69));
 const drag=scramble?1-.56*pull-.44*ease(t,.55,.95):0;
 const heave=scramble?brace-rise:0;
 const roll=lead*(.058*(1-pull)-.082*hitch+.032*(brace-rise)+(scramble?.067*(heave-hitch):0));
 const lean=.76+.42*pull-.16*brace-(low?.0:.814)*rise+.11*heave;
 const y=-.89+.429*grip+.647*pull+.228*brace+(low?(hound?.264:.083):.536)*rise-.092*heave;
 const z=-.46+.297*pull-.062*brace+(low?(hound?-.115:.02):.219)*rise-.42*drag;
 const x=.052*lead*(grip-2*pull+brace);
 const offset=low?0:(k===2?.046:k===4?.065:k===6?-.054:0)*rise;
 const dx=lead*(.077*(grip-pull)-.049*hitch+.028*(brace-rise));
 const sy=y+.492*Math.cos(lean)+.56*offset,sz=z+.492*Math.sin(lean)+(hound?.19:0)*clear;
 const hy=y+.718*Math.cos(lean)+offset-(hound?.153:.049)*clear*Number(low);
 const hz=z+.69*Math.sin(lean)+.108+(hound?.226:0)*clear;
 q.time=t;q.lead=lead;q.low=low;q.pitch=lean;
 q.blend=1-ease(t,.923,1.143);
 q.tilt=roll;q.gaze=.48*(1-rise)-.31*hitch-.27*(brace-rise);
 place(q.hip,x,y,z);place(q.neck,x+dx,sy,sz);place(q.head,x+1.23*dx,hy,hz);
 for(let i=0;i<2;i++){
  const a=q.sides[i],side=2*i-1,first=side===lead;
  const beat=t-(first?0:.154);
  const reach=ease(beat,0,.141),plant=ease(beat,.108,.299);
  const free=ease(t,first?.593:.675,first?.907:.975);
  const width=k===2?.251:k===4?.232:.192;
  const px=side*((first?.342:.378)-.092*free);
  // The palm's lowest knuckle is 20 mm below this end joint.
  const py=-.118+.362*reach-.224*plant+.119*free;
  const pz=(first?.177:.103)+.185*reach+(first?.192:.165)*plant-(scramble?(first?.28:.16):0);
  place(a.shoulder,x+dx+side*width,sy+roll*side,sz-.041*side*lead*(grip-brace));
  const handY=low?.078:sy-.493+(first?.10:0);
  const handZ=low?(hound?.26:.43):sz+(first?.404:.276);
  place(a.palm,px,py+(handY-py)*free,pz+(handZ-pz)*free);
  bend(a.shoulder,a.elbow,a.palm,.309,.399,side*.91,.26,-.81);
  place(a.hip,x+side*.102,y,z);
  const tuck=ease(t,first?.355:.516,first?.714:.854);
  const step=ease(t,first?.588:.74,first?.804:1.003);
  const ly=y-.763+(.081-y+.763)*tuck;
  const lz=z-.157+(first?.139:-.148)*tuck;
  const footZ=low?(hound?-.302:-.654):(first?.088:-.074);
  place(a.heel,side*(.14+.045*(tuck-step)),ly,lz+(footZ-lz)*step);
  bend(a.hip,a.knee,a.heel,.438,.437,.37*side,-.62,1);
 }
 return q;
}

// A small writer heartbeat can survive a missed movement update. Use
// only its elapsed ticks to finish up to two extra steps of a stationary
// climb. Never preview a retreat, a shove, a new writer or a broken floor.
function climbLimit(q,e,elapsed,crew){
 const h=crew?.exit;
 if(e.action!==10||!h||!crew.source||crew.isHost||h.retired||h.seat!==crew.source||q.writer!==crew.source||
    crew.world?.phase!=='playing'||h.joined>crew.received||!(h.stamp<=crew.drawTick&&h.stamp-crew.received>=6)||
    e.falling||e.vx||e.vy||e.vz||e.hitAt>=e.actionAt)return elapsed+.05;
 const lead=Math.min(.15,(h.stamp-crew.received)/60);
 if(q.age>=elapsed+lead)return q.age;
 const {nav}=crew,{x,y,z}=e,deck=nav?.floor?.(x,y,z);
 if(deck==null||Math.fround(deck)!==y||!nav.clearLoose?.(x,y+.035,z,x,y+.035,z,1.785))return elapsed+.05;
 return elapsed+lead;
}
// A guest's account already includes the bounty. Restore the two local
// receipts only when the signed finish and the victim agree. Otherwise
// let the HUD show the ordinary balance change for a batched update.
function guestClear(q,id,crew){
 const w=crew?.world,old=q.guest;
 if(crew?.isHost||!w||w!==state.outbreak||w.seed!==q.seed||w.localId!==old.id)return;
 const p=w.players.find(a=>a.id===w.localId);
 if(!p||p.respawn!==old.respawn||p.kills!==old.kills+1||!rubbleWindow(q.start,p.killAt)||
    !(p.awardKind>=1&&p.awardKind<=3&&p.awardAmount>0&&p.earned-old.earned>=p.awardAmount+rubbleBounty))return;
 const tick=Math.round(p.killAt*20);
 if(tick<(w.eventFloor||0)||w.frame-tick>15||!w.events.some(h=>h.seq>q.event&&h.owner===p.id&&
    h.victim===id&&(h.kind===104||h.kind===105)&&Math.round(h.at*20)===tick))return;
 payment(w,p,p.awardAmount,awardLabels[p.awardKind]);
 payment(w,p,rubbleBounty,'RUBBLE CLEAR');
}
// Never run farther than a new hand reports or advance a stalled
// animation after a transfer. Hold the last shown pose until caught up.
export function advanceEntry(g,e,now,dt,crew){
 let q=g.excavation;
 if(emerging(e)){
  if(!q){
   g.excavation=q=newEntry();
   q.x=g.x;q.y=g.y;q.z=g.z;
   // One concrete plume and its spatial low rumble through the existing
   // impact pool. A frozen climb, late join or replay cannot restart it.
   const w=crew?.world,start=Math.round(e.actionAt*20);
   if(rubbleClimb(e)&&e.hp>0&&w?.phase==='playing'&&
      w===state.outbreak&&!state.syncing&&!state.pendingReset&&
      w.frame>=start&&w.frame-start<7&&start>=(w.eventFloor||0)&&Number.isFinite(e.x+e.y+e.z))
    state.effects.push({k:4,m:5,p:1.25,x:e.x,y:e.y+.09,z:e.z});
  }
  if(crew?.source&&!crew.isHost&&rubbleClimb(e)){
   const w=crew.world;
   if(w&&w.frame!==q.seen){
    q.seen=w.frame;q.seed=w.seed;q.event=w.event;
    q.guest=w.players?.find(a=>a.id===w.localId);
   }
  }else if(q.guest)q.guest=null;
  const elapsed=Math.max(0,now-(e.actionAt??0));
  // Do not interpolate a frozen hand above its authoritative ledge,
  // even when a guest receives only the writer heartbeat.
  if(e.iceTicks>0)q.age=Math.round(elapsed*20)*.05;
  else if(q.start!==e.actionAt||q.action!==e.action)q.age=elapsed;
  else{
   const upper=q.age+dt>elapsed+.05?climbLimit(q,e,elapsed,crew):elapsed+.05;
   q.age=Math.max(q.age,Math.min(upper,Math.max(elapsed-.05,q.age+dt)));
  }
  q.writer=crew?.source;
  q.start=e.actionAt;q.action=e.action;q.deck=e.actionArg===1;
  q.scramble=scramblePose(e);
  q.deadAt=null;
  const age=Math.min(q.age,emergenceSpan);
  entryPose(q,e,q.action===11?emergenceSpan-age:age);
 }else if(!e&&q){
  // A kill midway through a pull cannot start the normal standing fall.
  // Release the handhold and let the emerging body slump back into cover.
  if(q.deadAt==null){
   if(q.guest){guestClear(q,g.id,crew);q.guest=null;}
   q.deadAt=q.time;
  }
  q.age+=dt;
  entryPose(q,g,q.deadAt*(1-ease(g.dead,0,.45)));
 }else{
  g.excavation=null;
  return;
 }
 const s=g.scale;
 q.w.ground=g.y+.13;
 q.base=q.w.ground+q.blend*((q.hip.y-.885)*s-.13);
 q.rig[1]=q.hip.z*s;q.rig[2]=q.hip.y*s;q.rig[3]=q.pitch;
 q.sway=(q.neck.x-q.hip.x)*q.blend;
}

// One shared profile per stance, species and authority step. Pellet,
// rocket and historical queries never allocate a new skeleton per ray.
const poses=[];
export function entrySample(e,now){
 const step=Math.round(entryTime(e,now)*20);
 const index=step+24*((e.id&1)+2*((e.kind??0)+(e.crawl?7:0)+(scramblePose(e)?14:0)));
 if(!poses[index])poses[index]=entryPose(newEntry(),e,.05*step);
 return poses[index];
}
