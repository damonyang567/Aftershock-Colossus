import {interrupt} from '../melee.js';
import {levelFor} from './anatomy.js';
// Last Ride Out's two independent 12-second field items. An action is
// acknowledged even when it is on cooldown; holding it through the next
// recharge never spends another item.
import {protection} from '../cover.js';
import {exposed,hurt,cue} from './contacts.js';
import {impactSeed,strikeOffset} from './flight.js';
const charge=240, pulse=138, toss=139, burst=140;
const pickupTicks=7,armorTicks=14;
const grenade={id:2,damage:140,energy:'grenade',tier:0};
// Outbreak v3 items.js, in 20 Hz steps. A field cue's unused material
// word carries the actual catch count, never an extra event per target.
const freezeTicks=50,pulseRadius=8,blastRadius=4.5;
const TAU=Math.PI*2, marker=1<<14;
export function acknowledgeFields(p,bits){
 p.fields=((p.fields&0xff00ffff)|((bits&255)<<16))>>>0;
}
export function readFields(p,h){
 if(h.fields===undefined||h.unconfirmed)return 0;
 const prev=p.seat===h.seat?(p.fields>>>16)&255:(h.fieldStart||0);
 if(p.seat!==h.seat)acknowledgeFields(p,prev);
 const a=(h.fields-prev)&15,b=((h.fields>>>4)-(prev>>>4))&15;
 const low=a>0&&a<8,high=b>0&&b<8;
 if(!low&&!high)return 0;
 acknowledgeFields(p,(low?h.fields:prev)&15|(high?h.fields:prev)&240);
 if(p.away||!(p.hp>0))return 0;
 if(h.stale){
  if(!h.fieldStream)return 0;
  // A delayed throw needs its own tagged bearing. Never fall back to
  // the timed-out camera, even if a simultaneous pulse is valid.
  if((h.tossAim>>>27)!==16+(h.fields>>>4))return +low;
 }
 return +low+2*high;
}
function stasis(w,ctx,p,eye){
 const center={x:p.x,y:p.y+eye-.65,z:p.z};
 const origin=[center.x,center.y,center.z];
 let caught=0;
 for(const e of w.enemies){
  if(!(e.hp>0)||e.dead)continue;
  const dx=e.x-p.x,dy=e.y-p.y,dz=e.z-p.z;
  if(dx*dx+dy*dy+dz*dz>=pulseRadius*pulseRadius)continue;
  const h=levelFor(e,1.06,w.time);
  if(!Number.isFinite(h)||!exposed(ctx,origin,e.x,h,e.z))continue;
  // A refresh extends the hold without claiming another fresh freeze.
  if(!(e.iceTicks>0))caught++;
  e.helpers=(e.helpers||0)|p.mark;
  // A pulse is a claim on the actor caught in it, not every nearby
  // kill. Simultaneous casts that add no freeze time get no new claim.
  if(w.phase==='playing'&&!ctx.tideNav?.solo&&p.mark&&!(e.iceTicks>=freezeTicks)){
   e.stasisMark=(e.stasisMark||0)|p.mark;e.stasisTicks=freezeTicks;
  }
  e.iceTicks=Math.max(e.iceTicks||0,freezeTicks);
  interrupt(e);e.windup=0;
 }
 cue(ctx,p,pulse,grenade,center,caught);
}
// The endpoint and yaw are quantized once, not on every step. Two
// coordinates occupy one word, the other carries the height, heading,
// and number of 20 cm steps. Even an evicted launch in a crowded volley
// can be resumed from the current bank without a new world entity.
export function pendingGrenade(p){return !!(p.fieldY&marker);}
export function grenadePath(p){
 const word=p.fieldY, n=word>>>25;
 const yaw=(word>>>15&1023)*TAU/1024,range=n*.2;
 const u=Math.sin(yaw),v=Math.cos(yaw);
 const x=(p.fieldXZ<<16>>16)/64,z=(p.fieldXZ>>16)/64,y=(word<<18>>18)/32;
 const lift=Math.min((p.fields>>>31)?.72:2.8,.35+.125*range);
 const span=.34+.034*range,age=(charge-(p.fields>>>8&255))*.05;
 const height=((p.fields>>>24&127)-32)/16;
 return {x,y,z,lift,span,age,dx:u*range,dz:v*range,sideX:-.27*v,sideZ:.27*u,height};
}
export function grenadeAt(line,age){
 const f=Math.max(0,Math.min(1,age/line.span)),v=1-f;
 return {x:line.x-v*(line.dx+line.sideX*v),y:line.y+line.height*v+line.lift*4*f*v,z:line.z-v*(line.dz+line.sideZ*v)};
}
// A new camera sample may overtake a tap before the next host poll.
// Keep this one bearing with the toss counter. It has no position,
// victim or contact. The host still sweeps from the current shoulder.
function sight({dx,dy,dz}){
 const norm=Math.hypot(dx,dy,dz);
 if(!(norm>.99&&norm<1.01&&Math.hypot(dx,dz)>.0001))return;
 const range=Math.min(22,Math.max(1.4,12+25*Math.asin(Math.max(-1,Math.min(1,dy/norm)))));
 const heading=Math.round(Math.atan2(dx,dz)*1024/TAU)&1023;
 return {range,heading};
}
export function tossBearing(dir,fields){
 const a=sight(dir);
 return (0x80000000|((fields>>>4)&15)<<27|(a?Math.floor(a.range*5000)<<10|a.heading:0))>>>0;
}
function launch(ctx,p,input,eye){
 const q=input.tossAim;
 let aim=sight(input);
 if(q){
  const range=(q>>>10&131071)/5000,heading=q&1023;
  if(!(range>=1.4&&range<=22))return false;
  // Preserve the unquantized range when the guest did not turn.
  if(!aim||aim.heading!==heading||Math.floor(aim.range*5000)!==(q>>>10&131071))aim={heading,range};
 }
 if(!aim)return false;
 const {range,heading}=aim;
 const angle=heading*TAU/1024,u=Math.sin(angle),v=Math.cos(angle);
 // The donor divides the full range into equal strides of at most
 // 20 cm. Use the live cover ray to find the last whole stride.
 const steps=Math.ceil(range/.2),step=range/steps;
 const through=ctx.trace(p.x,p.y+Math.min(1.06,eye-.1),p.z,u,0,v,range+.13);
 const walked=through?Math.min(steps,Math.max(0,Math.floor(((through.distance??through.d)-.13)/step))):steps;
 const reach=range*walked/steps;
 const x=p.x+u*reach,z=p.z+v*reach;
 // The bank still carries the reach in 20 cm units for flight and replay.
 const n=Math.round(reach*5);
 const floor=ctx.trace(x,p.y+.95,z,0,-1,0,5);
 const roof=ctx.trace(p.x,p.y+eye-.23,p.z,0,1,0,3.1);
 const ty=(floor?p.y+.95-(floor.distance??floor.d):p.y-3.3)+.19;
 if(!(Math.abs(x)<511&&Math.abs(z)<511&&Math.abs(ty)<255))return false;
 const y=Math.round(ty*32),dh=Math.max(0,Math.min(127,32+Math.round((p.y+eye-.23-y/32)*16)));
 p.fieldXZ=((Math.round(x*64)&65535)|(Math.round(z*64)<<16))>>>0;
 p.fieldY=((y&16383)|marker|heading<<15|n<<25)>>>0;
 p.fields=((p.fields&0xff00ff)|(charge<<8)|(dh<<24)|(roof?0x80000000:0))>>>0;
 // Keep the shoulder offset on the camera side of a close corner.
 const line=grenadePath(p),start=grenadeAt(line,0);
 if(!exposed(ctx,[p.x,p.y+eye-.23,p.z],start.x,start.y,start.z)){
  p.fieldXZ=p.fieldY=0;p.fields&=0xff00ff;return false;
 }
 cue(ctx,p,toss,grenade,start);
 return true;
}
// Test the same shoulder and terrain at the guest's submitted feet.
// The copied throw never enters the simulation or reaches a recipient.
export function canToss(nav,h){
 if(!nav?.trace)return false;
 return launch({trace:(...a)=>nav.trace(...a),emit:()=>{}},{id:h.id,x:h.x,y:h.y,z:h.z},h,h.eye);
}
export function useFields(w,ctx,p,input,commit){
 const kit=input.fieldKit;
 if(!kit||!(p.hp>0)||p.gear.cycle||p.away||p.flightOwner||p.rescueAt)return;
 const eye=input.fieldEye;
 if(!(eye>=.35&&eye<=2.35&&Number.isFinite(p.x+p.y+p.z+eye)))return;
 if((kit&1)&&!(p.fields&255)){
  p.fields=(p.fields|charge)>>>0;
  stasis(w,ctx,p,eye);commit?.();
 }
 if((kit&2)&&!(p.fields&65280)&&launch(ctx,p,input,eye))commit?.();
}
function splash(w,ctx,p,where,direction,fraction,proof=null){
 // Only restoreGrenades can pass a seal checked against this wave, contact
 // and these exact actor slots and poses. Never add victims from a newly
 // opened hole or erase a real hit because the blast moved loose cover.
 const mask=proof===null?0xffffff:proof&0xffffff;
 const {x,y,z}=where;
 const {dx,dy,dz}=direction;
 const origin=[x,y,z],town=ctx.tideNav?.map===2;
 // The donor measures reach on the street plane. Keep spatial reach
 // across the ship's decks and check live cover in both environments.
 ctx.shielded=true;ctx.victims=ctx.direct=0;
 let hits=0;
 for(let i=0;i<w.enemies.length;i++){
  const a=w.enemies[i];
  if(!(mask&(1<<i))||!(a.hp>0)||a.dead)continue;
  if(proof===null){
   const rx=a.x-x,ry=town?0:a.y-(y-.19),rz=a.z-z;
   if(rx*rx+ry*ry+rz*rz>=blastRadius*blastRadius)continue;
  }
  const h=levelFor(a,1.06,w.time);
  if(!Number.isFinite(h)||proof===null&&!exposed(ctx,origin,a.x,h,a.z))continue;
  ctx.victims|=1<<i;
  const hp=a.hp;
  hurt(ctx,p,grenade,{enemy:a,x:a.x,y:h,z:a.z,bx:x,bz:z,dx,dz,fraction},grenade.damage,true);
  if(a.hp<hp)hits++;
 }
 return hits;
}
function explode(w,ctx,p,where,direction,fraction,commit){
 const {x,y,z}=where,{dx,dy,dz}=direction;
 const hits=splash(w,ctx,p,where,direction,fraction);
 cue(ctx,p,burst,grenade,where,hits);
 if(ctx.strike){
  const key=impactSeed(p.id,(w.frame^0x6abe2441)>>>0,w.seed);
  const seed=(key^strikeOffset(ctx,key,false))>>>0;
  // The shared journal already transports a short, validated explosive
  // contact. Only the author of this bank changes the map.
  ctx.strike({tool:71,mat:0,owner:p.id,seed,x,y,z,ox:x-.025*dx,oy:y-.025*dy,oz:z-.025*dz,dx,dy,dz});
 }
 p.fieldXZ=p.fieldY=0;p.fields&=0xffffff;commit?.();
}
// The former host may have posted the structural cut before its next
// save. Recover only the victims whose poses still match at contact.
// Keep the existing bounded receipt pool across a second handoff.
const fieldCode=8192;
function restoreGrenades(w,context,commit){
 const list=w.deferred;
 for(let i=0;i<list.length;i++){
  const h=list[i];
  if(h.code!==fieldCode||h.frame>w.frame)continue;
  list.splice(i--,1);commit?.('receipt');
  const p=w.players.find(q=>q.id===h.owner);
  if(!p||h.frame!==w.frame)continue;
  const a={x:h.x,y:h.y,z:h.z,tool:71,mat:0,seed:h.seed,alt:true};
  const proof=protection(w,a,h)||h.seal2&&protection(w,a,{mask:h.mask2,seal:h.seal2});
  if(!proof)continue;
  const ctx=context(p);
  ctx.emit=()=>{};
  splash(w,ctx,p,h,h,h.distance,proof);
 }
 if(!list.length)w.deferred=null;
}
// Rebuild at most 22 steps, and only during an election. The contact
// must lie on its original segment, facing along the original tangent.
// A rocket or a cut from another run is never evidence by key alone.
export function grenadeReceipts(w,map){
 const arcs=new Map(),found=new Map();
 for(const p of w.players)if(pendingGrenade(p)){
  const line=grenadePath(p);
  for(let step=1;step<=22;step++){
   const now=(charge-(p.fields>>>8&255)+step)*.05,frame=w.frame+step;
   const key=impactSeed(p.id,(frame^0x6abe2441)>>>0,w.seed);
   const bucket=key>>>8;
   if(!arcs.has(bucket))arcs.set(bucket,[]);
   arcs.get(bucket).push({p,line,frame,now,key});
   if(now>=line.span-1e-7)break;
  }
 }
 function match(a,shield){
  const {x,y,z,dx,dy,dz,ox,oy,oz,seed}=a;
  if(a.v!==map||a.mat!==0||a.tool!==71||seed!==(seed>>>0)||!arcs.has(seed>>>8)||
     !Number.isFinite(x+y+z+dx+dy+dz+ox+oy+oz)||
     Math.hypot(x-ox-.025*dx,y-oy-.025*dy,z-oz-.025*dz)>.00006)return;
  for(const {p,line,frame,now,key} of arcs.get(seed>>>8)){
   // strikeOffset reserves active motors and same-frame receipts.
   if((key^seed)>127)continue;
   const b=grenadeAt(line,now-.05),end=grenadeAt(line,now);
   const u=end.x-b.x,v=end.y-b.y,r=end.z-b.z,d=Math.sqrt(u*u+v*v+r*r);
   if(!(d>1e-7)||Math.hypot(u/d-dx,v/d-dy,r/d-dz)>.000002)continue;
   const l=(x-b.x)*dx+(y-b.y)*dy+(z-b.z)*dz;
   if(l<-.00004||l>d+.00004||Math.hypot(x-b.x-l*dx,y-b.y-l*dy,z-b.z-l*dz)>.00004)continue;
   const h=found.get(p);
   if(h&&(h.seed!==seed||h.frame!==frame))continue;
   const evidence=a.shield||shield;
   if(!a.alt||!evidence?.seal||evidence.mask>>>24!==32||!(evidence.mask&0xffffff)){
    if(!h)found.set(p,{seed,frame});return;
   }
   const {mask,seal}=evidence;
   if(h?.seal){
    if(!h.seal2&&(seal!==h.seal||mask!==h.mask)){h.seal2=seal;h.mask2=mask;}
    return;
   }
   const distance=now>=line.span-1e-7&&l>d-.00004?Math.max(0,1-(now-line.span)*20):Math.min(1,(Math.max(0,l)+.034)/d);
   found.set(p,{owner:p.flightOwner||p.id,carrier:p.id,seed,frame,code:fieldCode,mask,seal,
    mask3:0x47524e44,x,y,z,dx,dy,dz,distance,age:0,startX:0,startY:0,startZ:0});
   return;
  }
 }
 return {match,finish(){
  for(const p of w.players){
   const h=found.get(p);
   if(!h)continue;
   p.fieldXZ=p.fieldY=0;p.fields&=0xffffff;
   if(h.seal)(w.deferred??=[]).push(h);
  }
 }};
}
// A windfall is claimed after movement, before this tick's hunt. Honor
// only a successful take by the writer, never proximity to an unclaimed
// drop or an old receipt in a restored bank. Longer shields always win.
function guardCatch(w){
 const events=w.events;
 for(let i=(events?.length||0)-1;i>=0;i--){
  const e=events[i];
  if(e.at!==w.time)break;
  if(e.kind!==131)continue;
  for(const p of w.players)if(p.id===e.owner){
   if(p.hp>0&&!p.away&&!p.flightOwner)
    coverUntil(p,w.frame+(p.gear?.armor?armorTicks:pickupTicks));
   break;
  }
 }
}
function coverUntil(p,frame){
 const end=Math.fround(frame*.05);
 if(Number.isFinite(end)&&end>(p.guardUntil||0))p.guardUntil=end;
}
export function tickFields(w,context,commit){
 if(w.gifts&&w.phase==='playing')guardCatch(w);
 if(w.deferred)restoreGrenades(w,context,commit);
 const players=w.players,prior=Math.fround((w.frame-1)*.05);
 for(let i=0;i<players.length;i++){
  const p=players[i];
  // At critical health, armor buys five more steps to dodge a second
  // bite. Date it from the actual wound, once, inside the normal .42 s
  // grace. A Shell block has a negative attacker and never triggers it.
  if(Math.fround(p.hurtAt)===prior&&p.hp<28&&p.hp>0&&p.attacker>0&&p.gear?.armor&&
     !p.away&&!p.flightOwner&&w.phase==='playing')coverUntil(p,w.frame-1+armorTicks);
  const word=p.fields;
  if(!(word&65535))continue;
  p.fields=(word-(word&255?1:0)-(word&65280?256:0))>>>0;
  if(!pendingGrenade(p))continue;
  const line=grenadePath(p),ctx=context(p),now=line.age;
  const start=grenadeAt(line,now-.05),end=grenadeAt(line,now);
  // Packed arcs bound every step. Match the receipt's segment length
  // and only allocate a direction record on the detonation step.
  const u=end.x-start.x,v=end.y-start.y,r=end.z-start.z,d=Math.sqrt(u*u+v*v+r*r);
  const dx=d>1e-7?u/d:0,dy=d>1e-7?v/d:-1,dz=d>1e-7?r/d:0;
  const hit=d>1e-7&&ctx.trace(start.x,start.y,start.z,dx,dy,dz,d);
  const distance=hit&&(hit.distance??hit.d);
  if(hit&&distance<=d){
   const left=Math.max(0,distance-.034);
   const at={x:start.x+dx*left,y:start.y+dy*left,z:start.z+dz*left};
   explode(w,ctx,p,at,{dx,dy,dz},Math.min(1,distance/d),commit);
  }else if(now>=line.span-1e-7)explode(w,ctx,p,end,{dx,dy,dz},Math.max(0,1-(now-line.span)*20),commit);
 }
}
