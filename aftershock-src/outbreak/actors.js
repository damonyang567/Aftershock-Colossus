import {stageSuit} from './visual/suitContact.js';
import {prepareFalls,react,resetFalls} from './visual/falls.js';
import {scatter,clearRubble} from './visual/rubble.js';
import {garmentTextures} from './visual/garment.js';
import {renderCast,clearCast} from './cast/dress.js';
import {stageCanine} from './visual/canine.js';
import {castView,pendingView} from './cast/focus.js';
import {beginIce,suitIce,finishIce,hideIce} from './cast/coatMotion.js';
import {placement} from './visual/placement.js';
// Local render proxies. Each actor has independent bounds for Spawn's
// visibility pass. No entities, model fetch or frame hook in a normal room.
import {sinkDepth} from './ocean.js';
import {spray,clearSpray} from './visual/splash.js';
import {send} from '../send.js';
import {actorState,advanceActor,stride} from './visual/motion.js';
import {anatomy} from './combat/contactShapes.js';
import {scaleOf} from './combat/anatomy.js';
import {crowdRadius} from './pursuit.js';
import {bodyCount,farCount,pattern} from './visual/wardrobe.js';
import {skin} from './visual/skin.js';
import {contactSuit,stampContact,suited} from './visual/contactInk.js';
import {markWorld,clearMarks} from './visual/station.js';
import {showSunrise} from './visual/firstLight.js';
export const textures={...garmentTextures,fallenFace:{source:"cdn/value.781438b9145d3f5c604a0340098e65cc47ca5badc935247c1909fd9f9bf2e71f.webp",cell:[320,320]}};
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const bounds=[4.8,4.8,4.8];
export const pipeline={topology:'triangle-strip'};
export const vertexCount=bodyCount;
const maxDraw=36,suitCount=bodyCount+farCount;
// Keep the small, frequently updated rig in its registered buffer.
// Only the static suit needs a separate transfer copy.
const suits=new Float32Array(0),bones=new Float32Array(maxDraw*stride);
export const buffers={outbreakSuit:suits,outbreakBones:bones};
const cast=new Map(),slots=[];
let overflowView;
let last=-1,stamp,seed,settling=0,plateCount=0,drawExtent=0,upTime=0;
// waves.js and strains.js, in the emergency suit's linear colour space.
// Keep the same silhouettes and warnings when the main cast is loading.
function dye(hex){
 return [((hex>>>16)/255)**2.16,((hex>>>8&255)/255)**2.16,((hex&255)/255)**2.16];
}
const cloth=[
 null,null,[dye(0x746269),dye(0x686168)],[dye(0x78c4bd),dye(0x798b91)],
 [dye(0xb2bd64),dye(0x756847)],[dye(0x302931),dye(0x1b1b22)],[dye(0xf6ba32),dye(0x32415b)]
];
const heat=dye(0xff521c),fuse=dye(0x73ff21),lateCoat=dye(0xfa6328);
function warn(g,now){
 const e=g.current,k=g.kind;
 if(!e||!e.hp||k!==2&&k!==4&&k!==6)return;
 const base=cloth[k][0],age=Math.max(0,now-e.actionAt);
 // Use the same elapsed charge and fuse as the hit and audio clock.
 // A paused fuse stays at its exact brightness until the thaw.
 const pulse=k===2?(e.action===3?1:e.action===2?2.1*age:0):
  k===4?(e.action===1?age*1.53:0):+(e.hp<=e.maxHp*.5);
 const glow=k===2?heat:k===4?fuse:lateCoat;
 const t=Math.min(1,pulse)*(k===6?1:.62);
 for(let i=0;i<3;i++)g.palette[i]=base[i]+(glow[i]-base[i])*t;
}
function remove(g){
 if(g.rubble)clearRubble(g);
 if(placement(g.body))destroy(g.body);
 cast.delete(g.id);slots[g.slot]=null;
}
export function clearActors(){
 clearCast();resetFalls();
 for(const g of cast.values()){
  if(g.rubble)clearRubble(g);
  if(placement(g.body))destroy(g.body);
 }
 cast.clear();slots.length=0;last=-1;stamp=undefined;settling=drawExtent=upTime=0;clearMarks();clearSpray();
}
function proxy(g,i){
 if(g.kind===5)return spawn({'outbreak/visual/canine':!g.compact,'outbreak/visual/canineFar':!!g.compact,
  at:[1,g.x,g.y+.9,g.z],size:[1,2,1],color:[.5,.1,i]});
 return spawn({'outbreak/actors':!g.compact,'outbreak/visual/distant':!!g.compact,
  at:[1,g.x,g.y+.9,g.z],size:[1,2,1],color:[.5,.1,i]});
}
function located(e){
 return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.yaw);
}
function offscreen(view,e){
 const x=e.x,y=e.y+1,z=e.z;
 return view.depth(x,y,z,2.35)===-Infinity&&(!view.turn||view.turn.depth(x,y,z,2.35)===-Infinity);
}
function hire(e,live=true,view=null){
 let i=0;
 while(i<maxDraw&&slots[i])i++;
 if(i>=maxDraw){
  let oldest=null;
  for(const g of cast.values())if(!g.current&&(live||g.dead)&&(!oldest||oldest.dead<g.dead))oldest=g;
  // Only an oversized roster can borrow a live slot. Use this frame's
  // confirmed position so a walker entering the view keeps its rig.
  if(!oldest&&view)for(const g of cast.values()){
   if(offscreen(view,g.current)){oldest=g;break;}
  }
  if(!oldest)return null;
  i=oldest.slot;remove(oldest);
 }
 const g=actorState(e);
 const suit=cloth[g.kind];
 if(suit){g.palette.set(suit[0]);g.palette.set(suit[1],4);}
 // The local suit hue indexes a stable rig slot. Recycling one body never
 // changes another's palette, gait phase or GPU offset.
 g.body=null;
 g.slot=i;g.id=e.id;slots[i]=g;cast.set(e.id,g);
 return g;
}
function submerge(a,age){
 let g=cast.get(a.id);
 if(g?.current)return;
 if(!g)g=hire(a,false);
 if(!g)return;
 // Age is measured from the authoritative crossing, including late join.
 const drop=sinkDepth(age);
 const corpse=g.sink||(g.sink={hp:0,maxHp:1,speed:0,falling:2});
 corpse.x=a.x;corpse.y=a.y-drop;corpse.z=a.z;corpse.yaw=a.yaw;
 g.current=corpse;g.waterAge=age;g.dead=0;
}
function retired(id){
 const g=cast.get(id);
 if(g&&!g.current)remove(g);
}
// Use projected size for the main camera, keeping the detailed face
// and hands at striking distance even on small screens. The two thresholds
// prevent a running enemy near the boundary from changing cut every step.
function selectCut(g,x,y,z,near2,far2){
 const dx=g.x-x,dy=g.y+.9-y,dz=g.z-z;
 let compact=dx*dx+dy*dy+dz*dz>(g.compact?near2:far2);
 if(g.kind===5){
  if(compact===!!g.compact&&(compact?g.body['outbreak/visual/canineFar']:g.body['outbreak/visual/canine']))return;
  g.body['outbreak/visual/canine']=!compact;
  g.body['outbreak/visual/canineFar']=compact;
  g.compact=compact;
  return;
 }
 // A local proxy can survive a world refresh even after one of its
 // two drawing properties is lost. Check the active cut before reuse.
 const active=compact?g.body['outbreak/visual/distant']:g.body['outbreak/actors'];
 if(compact===!!g.compact&&active)return;
 // An added property takes effect next step. Keep the surviving cut
 // enabled until the replacement exists, then switch both together.
 if(active==null){
  if((compact?g.body['outbreak/actors']:g.body['outbreak/visual/distant'])==null){
   destroy(g.body);g.compact=compact;g.body=proxy(g,g.slot);
   return;
  }
  compact=!compact;
 }
 g.body['outbreak/actors']=!compact;
 g.body['outbreak/visual/distant']=compact;
 g.compact=compact;
}
// Quiet guests may see only every other 20 Hz step. Fill in that one
// missing step only for a level run with matching pace and bearings.
// A writer, a new source or an interrupted run needs fresh samples.
function level(nav,x,y,z){
 const floor=nav.floor(x,y,z);
 return floor!==null&&Math.fround(floor)===y;
}
function runner(g,e,w,crew,dt,nav,focus){
 const old=g.track;
 if(!nav||e?.kind!==1||
    e.action===10||e.action===11||e.iceTicks>0||e.falling||e.windup||e.stuck||e.vx||e.vy||e.vz||e.speed<3||
    w.time-e.hitAt<.25||w.time-e.attackAt<.5){
  g.track=null;
  return e;
 }
 if(!old||old.source!==crew.source||old.frame!==w.frame||old.stamp!==crew.received){
  // Keep the previous sample intact until the stop/turn correction
  // below has used it. A rejected sample must never inherit a stride.
  const q=g.spareTrack||{};
  g.spareTrack=old;g.track=q;
  q.source=crew.source;q.stamp=crew.received;q.frame=w.frame;q.a=e;
  q.age=q.stride=0;q.start=undefined;q.draw=null;
  q.double=q.short=q.shown=q.stalled=false;
  if(!old||old.source!==q.source||old.stamp>=q.stamp||q.stamp-old.stamp>9||old.age>=.15)return e;
  const steps=w.frame-old.frame,b=old.a;
  // At 15 Hz the first two banks can straddle a double step. Use
  // the longer baseline only at matching pace, still filling at
  // most one missing stride and testing each projected footfall.
  if((steps!==1&&steps!==2&&!(steps===3&&q.stamp-old.stamp>=8))||
     b.y!==e.y||b.target!==e.target||b.speed!==e.speed)return e;
  const dx=(e.x-b.x)/steps,dz=(e.z-b.z)/steps,d=Math.hypot(dx,dz);
  if(!(d<=.334&&Math.abs(d-e.speed*.05)<.002&&
     -dx*Math.sin(e.yaw)-dz*Math.cos(e.yaw)>.995*d&&
     (b.yaw===e.yaw||-dx*Math.sin(b.yaw)-dz*Math.cos(b.yaw)>.995*d)))return e;
  for(const p of w.players)if(!p.away&&p.hp>0&&Math.abs(p.y-e.y)<1.8&&
    (p.x-e.x)**2+(p.z-e.z)**2<1.7**2)return e;
  // Carry only the fraction of the current draw after the writer's
  // step boundary. Never extrapolate from absolute room tick age,
  // which includes transport delay and time the writer was asleep.
  const slip=old.age+dt-steps*.05;
  if(dt<=.045&&slip>1e-7&&slip<dt-1e-7)q.age=slip;
  // At 15 Hz a double step can arrive after four ticks, followed by
  // eight ticks until the next bank. Hold the same checked stride
  // across that gap instead of snapping back on the sixth tick.
  // At 16 Hz the same double step precedes gaps of seven and
  // eight ticks. Keep the checked stride through the second gap
  // only after observing that pair. A lone late bank cannot renew it.
  q.double=steps===2&&q.stamp-old.stamp===4;
  q.short=q.double||steps===2&&old.double&&q.stamp-old.stamp===7;
  // A shot can publish a single step after we already showed it.
  // Keep its substep phase instead of restarting behind the same feet.
  if(steps===1&&old.stride>0)q.start=old.stride-1;
  q.dx=dx;q.dz=dz;q.length=d;
  // Only advanceActor reads this centred sample. Keep its motion fields
  // together without copying the enemy's combat and network history.
  const draw=g.preview??={centered:true};
  q.draw=draw;
  draw.y=e.y;draw.yaw=e.yaw;draw.speed=e.speed;draw.kind=e.kind;
  draw.action=e.action;draw.actionAt=e.actionAt;draw.windup=e.windup;
  draw.crawl=e.crawl;draw.falling=e.falling;draw.hitAt=e.hitAt;
  draw.attackAt=e.attackAt;draw.hp=e.hp;draw.maxHp=e.maxHp;
 }else old.age+=Math.max(0,dt||0);
 const q=g.track;
 if(!q.draw||!(dt>0))return e;
 // A late or lost bank used to snap the runner back to the writer's
 // previous position on every timeout. Freeze only a stride we actually
 // drew, never advance it, and keep checking that its floor is intact.
 const late=q.age>=(q.short?8/60:.1)-1e-7;
 if(late&&!(q.stride>0))return e;
 const step=q.age>=.05-1e-7?1:0;
 // Centre each draw on its step. Limit either side of a step to 40%
 // (at most 14 cm). Slow displays use the whole confirmed stride.
 const phase=dt<=.045?Math.max(-.4,Math.min(.4,(q.age+.5*dt)*20-step-.5)):0;
 const t=late?q.stride:Math.max(q.start??-.4,step+phase);
 q.stalled=late;
 q.stride=0;
 const {x,y,z}=e,{dx,dz,length}=q;
 // Even when a preview fails, use the confirmed feet directly. Blending
 // from the preceding bank could leave a runner behind on a broken deck.
 q.draw.x=x;q.draw.z=z;
 if(!t)return q.draw;
 const X=x+t*dx,Z=z+t*dz;
 // A guest can be a whole stride ahead of the writer. Never spend
 // that preview on crossing the body currently under the sights.
 if(focus&&focus!==e&&Math.abs(focus.y-y)<=.75){
  const gap=crowdRadius(e)+crowdRadius(focus);
  const next=(X-focus.x)**2+(Z-focus.z)**2;
  if(next<gap*gap&&next<(x-focus.x)**2+(z-focus.z)**2)return q.draw;
 }
 // A floor or a plate can change independently of the runner's bank.
 // Check the same 19 cm substeps and forward margin used by navigation.
 const front=Math.max(0,t)+.21/length;
 if(!level(nav,x,y,z)||!level(nav,X,y,Z)||
    t*length>.19&&!level(nav,x+.19*dx/length,y,z+.19*dz/length)||
    t>1&&!level(nav,x+dx,y,z+dz)||
    !nav.clearLoose(t<0?X:x,y+.035,t<0?Z:z,x+front*dx,y+.035,z+front*dz,1.785))return q.draw;
 q.stride=t;q.draw.x=X;q.draw.z=Z;
 return q.draw;
}
// A turn can end a straight preview while still gaining ground along
// its old bearing. Blend only if that shortcut is still on the deck
// and clear of moving panels. Longer corrections already snap the rig.
function clearTurn(nav,g,a){
 if(!nav||g.y!==a.y||a.falling)return false;
 const dx=a.x-g.x,dz=a.z-g.z,d=Math.hypot(dx,dz);
 if(d>1.5)return false;
 const n=Math.ceil(d/.19);
 for(let i=0;i<n;i++)if(!level(nav,g.x+dx*i/n,a.y,g.z+dz*i/n))return false;
 return nav.clearLoose(g.x,a.y+.035,g.z,a.x,a.y+.035,a.z,1.785);
}
function iceCaster(world){
 for(let i=0;i<world.players.length;i++){
  const p=world.players[i];
  if(p.id===world.localId&&p.hp>0&&!p.away&&(p.fields&255)>190)return p;
 }
}
export function showActors(world,dt,crew){
 if(!world){clearActors();return;}
 // The moving parts stay fixed for this draw. Nearby guest runners
 // can share the same short lists as a simulation step, but the next
 // draw can already have a different pose for every loose plate.
 const nav=crew?.source&&!crew.isHost&&world.phase==='playing'&&crew.nav;
 if(!nav?.beginStep||!nav.endStep||!world.enemies.length)
  return drawActors(world,dt,crew,nav);
 nav.beginStep();
 try{drawActors(world,dt,crew,nav);}finally{nav.endStep();}
}
function drawActors(world,dt,crew,nav){
 if(last>=0&&(world.time<last||seed!==world.seed))clearActors();
 const delta=Math.min(.1,Math.max(.0001,dt||0));
 // The results dialog can stay open indefinitely on the same bank.
 // Finish the last slash, collapse and splash, then hold that pose.
 // A corrected election can return to play at this same timestamp.
 const lost=world.phase==='lost';
 if(!lost||last!==world.time)settling=0;
 if(lost){
  if(!settling)clearMarks();
  if(world.victory)showSunrise(world);
  if(settling>=1.8)return;
  settling+=delta;
 }
 // After a gap longer than the splash lifetime even the journal can
 // have moved on. Never restart a collapse from the old standing pose.
 // Compare confirmed samples, since a guest may redraw a frozen bank.
 const stale=last>=0&&(world.time-last>=1.6||crew?.received-stamp>=96);
 // A complete turnover of the splash list can hide the first death,
 // even if the last draw still showed the deck under that walker.
 const full=world.splashes?.length===24&&world.time-last>.075&&
  Math.fround(world.splashes[0].at)>Math.fround(last);
 last=world.time;stamp=crew?.received;seed=world.seed;
 const enemies=world.enemies;
 const camera=typeof mainCamera==='undefined'?null:mainCamera;
 const eye=camera?.at,rotation=camera?.rotation;
 const x=eye?.x,y=eye?.y,z=eye?.z;
 // A page already in a wave may still have bodies made before the
 // near and distant rigs shared a palette. Rebind only those slots.
 for(const g of cast.values()){
  if(!g.profile||!g.palette)remove(g);
  else g.current=null;
 }
 // Resolve survivors first. At simultaneous wave turnover no cosmetic
 // corpse can prevent a newly arrived, damage-dealing actor from drawing.
 // Pick the foremost close silhouette with the same low muzzle and
 // standing capsules as the shot test. No extra world ray or draw pass.
 const aiming=(nav||enemies.length>maxDraw)&&!lost&&enemies.length>1&&
  eye&&rotation&&Number.isFinite(x+y+z+rotation.x+rotation.y);
 const pitch=aiming?Math.cos(rotation.x):0;
 const u=aiming?-Math.sin(rotation.y)*pitch:0,v=aiming?Math.sin(rotation.x):0;
 const f=aiming?-Math.cos(rotation.y)*pitch:0;
 let newcomer=enemies.length,focus=null,depth=6;
 for(let i=0;i<enemies.length;i++){
  let e=enemies[i];
  if(!(e.hp>0)||e.dead)continue;
  const g=cast.get(e.id);
  // A bad sample would poison every subsequent interpolation, including
  // the first good floor after it. Preserve the last finite rig locally.
  if(!located(e)){
   if(!g||g.dead||g.sink)continue;
   e={...e,x:g.x,y:g.y,z:g.z,yaw:g.yaw-Math.PI};
  }
  if(aiming&&(e.kind===5||e.kind<=1)&&!e.crawl&&!e.falling&&!(e.action>=10)){
   const dx=x-e.x,dz=z-e.z;
   if(dx*dx+dz*dz<(depth+1)**2&&Math.abs(dx*f-dz*u)<1){
    const hit=anatomy(e,dx,y-e.y,dz,u,v,f,scaleOf(e),depth,.035,null,world.time);
    if(hit){depth=hit.distance;focus=e;}
   }
  }
  if(g){g.current=e;g.dead=0;g.sink=null;}
  else if(i<newcomer)newcomer=i;
 }
 // A roster larger than the rig budget still has to show the target.
 // Recycle a distant slot only when every slot already holds a survivor.
 const overflow=enemies.length>maxDraw&&newcomer<enemies.length&&
  (overflowView??=castView()).screen()?overflowView:null;
 if(overflow)overflow.turn=pendingView();
 if(focus&&!cast.has(focus.id)&&enemies.length>maxDraw){
  let g=hire(focus,true,overflow);
  if(!g){
   let farthest,range=-1;
   for(const other of cast.values()){
    const d=(other.x-x)**2+(other.y-y)**2+(other.z-z)**2;
    if(d>range){range=d;farthest=other;}
   }
   if(farthest){remove(farthest);g=hire(focus);}
  }
  if(g)g.current=focus;
 }
 // A settled cast needs no second pass. At capacity, a failed hire
 // means every slot belongs to a survivor, including earlier arrivals.
 for(let i=newcomer;i<enemies.length;i++){
  const e=enemies[i];
  if(!(e.hp>0)||e.dead||cast.has(e.id)||!located(e)||overflow&&offscreen(overflow,e))continue;
  const g=hire(e,true,overflow);
  if(!g)break;
  g.current=e;
 }
 const delay=crew?.received&&!crew.isHost?Math.max(0,(crew.drawTick||0)-crew.received):0;
 spray(world,delta,submerge,delay,retired);
 const quality=typeof detail==='number'?detail:1;
 const height=typeof canvas==='undefined'?720:canvas.height;
 // Respond immediately when a device has less drawing time. Wait
 // briefly before upgrading so alternating detail estimates can't change a stationary
 // enemy's silhouette every frame. Optics and actual distance stay live.
 const desired=Math.max(quality<.8?4:6,height*quality*.0125);
 if(!(drawExtent>0)||desired<=drawExtent||(upTime+=delta)>=.12){drawExtent=desired;upTime=0;}
 const range=drawExtent/Math.max(.2,camera?.camera||1);
 let first=maxDraw,n=0,step=0,hounds=false,humans=false;
 for(const g of cast.values()){
  if(!g.current){
   // A collapse already in progress or a matching drop confirms a
   // land kill. Neither can belong to the missing ocean entry.
   if(stale||g.sink||g.dead>=.94||full&&!g.dead&&!world.pickups?.some(a=>a.id===g.id)){
    remove(g);continue;
   }
  }
  const e=g.current;
  const old=g.track;
  const draw=old||nav&&e?.kind===1?runner(g,e,world,crew,dt,nav,focus):e;
  // Do not let smoothing carry an invalidated preview beyond a stop
  // or leave a dead runner hanging over a newly opened hole.
  if(old?.shown&&draw===e){
   const a=e||old.a;
   if(a===old.a||(g.x-a.x)*old.dx+(g.z-a.z)*old.dz>0||!clearTurn(crew?.nav,g,a)){
    g.x=a.x;g.z=a.z;
   }
  }
  if(g.track)g.track.shown=draw!==e;
  if(draw!==e&&g.track){
   // Record the step actually drawn. An obstructed preview left the
   // actor at the bank. Mixed step labels make the draw ambiguous.
   const ahead=g.track.age>=.05-1e-7&&(draw.x!==e.x||draw.z!==e.z);
   const frame=world.frame+Number(ahead);
   // A held preview is not a fresh one-step aim receipt.
   step=g.track.stalled||step&&step!==frame?-1:frame;
  }
  advanceActor(g,draw,world.time,delta,crew);
  if(g.excavation||g.rubble)scatter(g);
  if(g.kind===5)hounds=true;else humans=true;
  first=Math.min(first,g.slot);n=Math.max(n,g.slot+1);
 }
 // A wave's last attacker can still occupy a high slot. Leave its rig in
 // place and send just the occupied span, in a single write.
 // Use only one complete cast per frame. The procedural stand-ins
 // remain available if a device cannot load the original archives.
 const fitted=typeof files!=='undefined'&&renderCast(world,delta,cast,camera,crew?.nav);
 if(fitted){
  for(const g of cast.values())if(g.body){
   if(placement(g.body))destroy(g.body);
   g.body=null;
  }
 }else if(n){
  // Refresh both human cuts together on a live update. A hound-only
  // draw needs neither the human strip nor its contact index.
  if(humans&&(plateCount!==suitCount||!suited())){
   const plate=pattern();contactSuit(plate);stageSuit(plate);
   send(suits,plate,0,plate.length);plateCount=suitCount;
   bones.fill(0);
  }
  if(hounds)stageCanine();
  prepareFalls(world,delta,cast,camera);
  const caster=eye&&world.phase==='playing'&&iceCaster(world);
  const near2=(range*.93)**2,far2=(range*1.07)**2;
  beginIce(world,eye?.space||1);
  for(const g of cast.values()){
   warn(g,world.time);
   const offset=g.slot*stride;
   react(bones,offset,g,world.time,crew?.nav);
   if(caster&&g.current?.iceTicks>0)suitIce(g,bones,offset,caster);
   if(g.kind!==5)stampContact(bones,offset,g,world);
   else if(!bones[offset+15]){remove(g);continue;} // Burned away.
   // Re-entry can retain the animated rig after the local drawing
   // disappeared. Reattach that slot without restarting its motion.
   let p=placement(g.body);
   // Retire a cached human cut on a live update before interpreting
   // the same slot as canine pivots, including without a camera.
   if(p&&g.kind===5&&(g.body['outbreak/actors']||g.body['outbreak/visual/distant'])){
    destroy(g.body);p=null;
   }
   if(!p){g.body=proxy(g,g.slot);p=g.body.at;}
   if(p.space!==1)p.space=1;
   p.x=g.x;p.y=g.y+.9;p.z=g.z;
   if(eye)selectCut(g,x,y,z,near2,far2);
  }
  gpu.writeBuffer(bones,first*stride,(n-first)*stride);
  finishIce();
 }else hideIce();
 if(crew)crew.drawn=step>0&&!crew.isHost?
  {world,source:crew.source,frame:step,tick:crew.drawTick}:null;
 if(!lost)markWorld(world,crew?.nav);
}
export const shader=skin(false);
