import {drawStrikes} from '../visual/contactInk.js';
import {drawBeacons} from '../visual/dropGlow.js';
import {hideEyes} from '../cast/actorView.js';
// Last Ride Out motion.js, hitResponse. A source event can arrive in a
// delayed guest bank. Remember its direction once and run the remainder
// against the later clock. A stalled or corrected bank cannot play it twice.
// The 280 ms damage guard exceeds the 270 ms motion, so they never overlap.
let pulse=null;
const view={target:null};
export let finishPitch=0;
// Last Ride Out motion.js. The impact impulse is separate from recoil,
// and belongs to the shooter only when the target actually fell.
// Let a guest's fresh receipt set the local origin, then advance in
// display time between 20 Hz banks. No controller or aim fields change.
function finishResponse(t,s,q,p,now){
 const stamp=p.killAt,tick=Math.round(stamp*20);
 if(!(stamp>0)||!Number.isFinite(tick)||tick<(q.eventFloor||0)||tick<pulse.finish)return;
 if(tick!==pulse.finish){
  const delta=q.time-stamp;
  if(delta<-.0001)return;
  pulse.impact=null;
  if(delta>.251||Math.round((p.oceanAt||-1)*20)===tick){pulse.finish=tick;return;}
  const m=s.zContact?.finish||s.zContact;
  if(!m||m.owner!==p.id||m.seed!==q.seed||m.kind<104||m.kind>105||
      Math.round(m.at*20)!==tick||!Number.isFinite(m.shown)||!Number.isFinite(m.start))return;
  pulse.finish=tick;
  const elapsed=Math.max(0,now-m.shown,q.time-m.start);
  if(elapsed>=.14)return;
  pulse.impact={at:now-elapsed,start:q.time-elapsed,side:p.kills%2?1:-1,head:m.kind===105};
 }
 const hit=pulse.impact;
 if(!hit)return;
 const age=Math.max(now-hit.at,q.time-hit.start);
 if(!(age>=0&&age<.14)){pulse.impact=null;return;}
 // The first positive lobe lasts only 35 ms. Sample inside it on
 // receipt even on a slow display, without extending the finish clock.
 const phase=Math.max(.008,age),aim=Math.min(1,Math.max(0,s.zoom||0));
 const impulse=Math.sin(89*phase)*Math.exp(-25*phase)*(hit.head?1.25:1);
 finishPitch=.006*impulse*(1-.72*aim);
 t.rotation.x+=finishPitch;
 t.rotation.z+=hit.side*.011*impulse*(1-.48*aim);
}
function unshiftEye(t){
 const a=t.at;
 // Movement normally publishes a fresh eye each frame. Paused frames
 // may retain the preceding result. Never accumulate that displacement.
 if(view.target===t&&a.x===view.tx&&a.y===view.ty&&a.z===view.tz){
  a.x=view.x;a.y=view.y;a.z=view.z;
 }
 view.target=null;
}
// Match injury.js when a bloater has already left the actor bank.
// A different charge or an older explosion cannot supply this bearing.
function source(q,id,tick){
 const actor=q.enemies?.find(e=>e.id===id);
 if(actor)return actor;
 for(let i=(q.events?.length||0)-1;i>=0;i--){
  const e=q.events[i],at=Math.round(e.at*20);
  if(at<tick)break;
  if(at===tick&&e.mat===id&&(e.kind===121||e.kind===122))return e;
 }
}
export function attackResponse(t,s,look,now){
 finishPitch=0;
 if(view.target)unshiftEye(t);
 const q=s.zombies&&s.outbreak;
 // Draw once per displayed frame, including when camera motion is off.
 // Both the local shooter and a peer see the same recorded world point.
 const visible=q&&q.phase!=='lost'&&!s.zExit&&!s.syncing&&!s.loading&&!s.hidden&&
  !s.cinema&&!s.playing&&!s.pendingReset&&!s.entering&&!s.lobby?.waiting&&
  Number.isFinite(q.time)&&Number.isFinite(now);
 drawStrikes(s,q,now,visible);
 drawBeacons(visible?q:null);
 // An empty guest bank can retire the entire cast without a pose pass.
 if(!q?.enemies?.length)hideEyes();
 const p=visible&&q.players?.find(p=>p.id===q.localId);
 if(!p||!(p.hp>0)||p.away||p.flightOwner||s.respawn||s.zNoLanding||me?.reduceMotion){
  pulse=null;return;
 }
 const start=p.hurtAt;
 if(!pulse||pulse.id!==p.id||pulse.seed!==q.seed||pulse.life!==p.respawn||now<pulse.shown){
  // Only a subsequent, unshielded contact may move a new camera.
  pulse={id:p.id,seed:q.seed,life:p.respawn,last:Math.round((start||0)*20),shown:now,
   health:p.hp,active:false,finish:Math.round((p.killAt||0)*20)};
  return;
 }
 pulse.shown=now;
 finishResponse(t,s,q,p,now);
 const tick=Math.round((start||0)*20);
 // A host handoff can round the same clock to float32, or briefly
 // expose an older bank. Keep the high-water mark on the damage tick.
 if(tick>=pulse.last&&start<=q.time+.0001){
  const previous=pulse.health;
  pulse.health=p.hp;
  if(!(p.attacker>0)||!(start>0)||tick<(q.eventFloor||0)){
   pulse.last=tick;pulse.active=false;return;
  }
  if(tick!==pulse.last){
   const age=q.time-start;
   pulse.last=tick;pulse.active=false;
   if(age>=.27)return;
   const a=source(q,p.attacker,tick);
   if(!a)return;
   const dx=a.x-p.x,dz=p.z-a.z,length=Math.hypot(dx,dz);
   if(!Number.isFinite(length))return;
   pulse.x=dx/(length||1);pulse.z=dz/(length||1);
   // Scale once by HP actually lost, after armour and any damage cap.
   const lost=Math.max(0,previous-p.hp);
   pulse.force=.78+Math.min(.54,lost/50);
   pulse.start=start;pulse.time=now-Math.max(0,age);pulse.active=true;
  }
 }
 if(!pulse.active)return;
 const u=(now-pulse.time)/.27;
 if(u>=1||q.time-pulse.start>=.27||!(u>=0)){pulse.active=false;return}
 // A side blow rolls the shoulder without changing the aim vector.
 // At full zoom, leave the eye exactly on its sight line.
 const c=Math.cos(look.turn),sn=Math.sin(look.turn),aim=Math.min(1,Math.max(0,s.zoom||0));
 const focus=aim*aim*(3-2*aim),side=pulse.x*c+pulse.z*sn;
 // Outbreak's 54 ms compression and 68 ms shoulder roll, followed
 // by a softer opposing catch at 180 ms. Both end with zero velocity.
 const v=1-u,tail=u*v*v*v,travel=(3125/256)*tail*v;
 const catchUp=(729/16)*u*u*u*u*v*v;
 const weight=pulse.force*(1-focus);
 const roll=side*((256/27)*tail-.24*catchUp);
 t.rotation.z+=.0145*pulse.force*(1-.86*focus)*roll;
 if(!weight||!travel)return;
 // Keep the return stroke horizontal so it cannot lift the eye into a ceiling.
 const amount=weight*(travel-.13*catchUp);
 const a=t.at,x=a.x,y=a.y,z=a.z;
 a.x=x-.022*pulse.x*amount;
 a.z=z+.022*pulse.z*amount;
 a.y=y-(.021+.006*(1-side*side))*weight*travel;
 view.target=t;view.x=x;view.y=y;view.z=z;view.tx=a.x;view.ty=a.y;view.tz=a.z;
}
