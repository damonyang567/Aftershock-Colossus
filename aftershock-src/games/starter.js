import {roundMap,sharedTurns} from './rounds.js';
// Each of these controls has exactly one possible payload. The same
// owner and tick produce the same strike key on either route. Putting
// one integer on the driver's seat lets it arrive with the clock,
// even when an immutable room edit takes longer to reach the view.
import {shotNumber} from './shifts.js';
export function button(a,riding){
 if(a.tool>=33&&a.tool<=38)return a.tool;
 return riding&&a.tool===22&&a.x===1&&!a.y&&!a.z&&!a.alt?22:0;
}
export function stamp(owner,tick,tool){
 return shotNumber(owner,Math.imul(tick,41)+tool);
}
// The nine floats cover the whole strike schema, including steering,
// aircraft and crane controls. Keep traffic starts, fixed buttons and
// reset barriers on their own routes. The room log is always sent.
export function relayable(tool,zombies=false){
 return tool>=0&&tool<=19||tool>=21&&tool<=32||tool>=39&&tool<=46||zombies&&(tool===70||tool===71);
}
// A rocket carries its actual muzzle, launch direction and aimed point.
// Match the room's single precision before either route can see it.
// The check word rejects a mixture of two consecutive seat updates.
const line=new Float32Array(9),words=new Uint32Array(line.buffer);
function check(a){
 line[0]=a.ox;line[1]=a.oy;line[2]=a.oz;
 line[3]=a.dx;line[4]=a.dy;line[5]=a.dz;
 line[6]=a.x;line[7]=a.y;line[8]=a.z;
 let h=Math.imul(Math.imul(a.owner,0x85ebca77)^a.intent,16777619)^a.launch;
 for(let i=0;i<9;i++){
  if(!Number.isFinite(line[i]))return 0;
  h=Math.imul(h^(line[i]===0?0:words[i]),16777619);
 }
 // Keep a rocket readable by the previous protocol. An old page
 // must reject every other seat payload instead of firing a rocket.
 const word=(Math.imul(h^a.payload,16777619)>>>0)||1;
 return a.payload<512?word:((word^0x73656174)>>>0)||2;
}
// A seated driver also has an always-visible player body. Carry a
// single, checked copy of the latest fixed-payload control with that
// body. Each browser window owns a seat, even for the same account.
// Never combine the other window's id with a partial update.
export function transmit(q,owner,tick,tool){
 if(!q||!owner||!tick||!(tool===22||tool>=33&&tool<=38))return;
 q.orderFrom=owner;
 q.orderTick=tick;
 q.orderKey=((stamp(owner,tick,tool)&-64)|tool)>>>0;
}
export class Starter{
 constructor(){this.game=2;this.sent=[];this.bore=null;this.earlier=null;this.seen=new Map();this.position=0;this.racks=new Map();}
 rocket(a,q,suit,copyOnly=false){
  if(!a.owner||!a.tick||!relayable(a.tool,this.zombies)||!roundMap(a.v))return;
  const r={owner:a.owner,launch:a.tick,intent:a.seed,payload:(a.tool<<9)|(a.alt?256:0)|(a.mat&255),
   ox:a.ox??0,oy:a.oy??0,oz:a.oz??0,dx:a.dx??0,dy:a.dy??0,dz:a.dz??0,x:a.x??0,y:a.y??0,z:a.z??0};
  r.guard=check(r);
  if(!r.guard)return;
  // The room log, the seat and the moving player reach a peer on
  // different schedules. Carry four recent inputs with the player.
  // Reuse the exact single-precision words just covered by the guard.
  // Include the owner inside each slot. A changed visitor or an
  // incomplete field update can never provide an aim by itself.
  const continuous=a.tool===11||a.tool===17||a.tool===22||a.tool===31||a.tool===39||a.tool===70||a.tool===71;
  const count=this.zombies&&suit?.rounds?.length===224?16:4;
  const carried=suit?.radioID===a.owner&&suit.rounds?.length===count*14;
  if(carried){
   const slot=this.position++%count*14,mag=suit.rounds;
   mag[slot]=r.owner;mag[slot+1]=r.launch;mag[slot+2]=r.intent;mag[slot+3]=r.payload;
   for(let i=0;i<9;i++)mag[slot+4+i]=words[i];
   // The guard already covers the alt flag. An optional roster seal
   // checks the two extra words only when a protected blast needs it.
   if(count===16&&a.shield&&suit.shields?.length===32){
    const at=slot/7;
    suit.shields[at]=a.shield.mask;suit.shields[at+1]=a.shield.seal;
   }else if(count===16&&suit.shields?.[slot/7])suit.shields[slot/7]=0;
   if(count===16&&suit.clocks?.length===16){
    const clock=a.shield?.clock||0;
    if(suit.clocks[slot/14]!==clock)suit.clocks[slot/14]=clock;
   }
   mag[slot+13]=r.guard;
  }
  if(copyOnly)return;
  // A pilot can steer and fire in one frame. Keep each local input
  // until the simulation reads it, even if the seat already advanced.
  // During a stalled load retain at most one large ring of hints.
  if(this.bore){
   const earlier=this.earlier??=[];
   if(earlier.length===15)earlier.shift();
   earlier.push(this.bore);
  }
  this.bore=r;
  // One redundant route is enough for continuous controls. Retain
  // four changes through a coalesced update without broadcasting
  // another full set of aim coordinates on every seat heartbeat.
  if(continuous&&carried||!q||q.owner!==a.owner)return;
  q.launch=r.launch;q.intent=r.intent;q.payload=r.payload;
  q.ox=r.ox;q.oy=r.oy;q.oz=r.oz;q.dx=r.dx;q.dy=r.dy;q.dz=r.dz;
  q.x=r.x;q.y=r.y;q.z=r.z;q.guard=r.guard;
 }
 // Consume the rolling history from oldest to newest. An older
 // launch can legitimately follow a more recent seat notification.
 // The delivery book still accepts every complete identity only once.
 carried(body,epoch,clock,emit){
  const owner=body.radioID,mag=body.rounds;
  if(!owner||mag?.length!==56&&!(this.zombies&&mag?.length===224))return;
  let rack=this.racks.get(owner),list=null;
  for(let slot=0;slot<mag.length;slot+=14){
   const tick=mag[slot+1];
   if(!tick||tick<=epoch||tick<clock-329||tick>clock+44||mag[slot]!==owner)continue;
   const guard=mag[slot+13],payload=mag[slot+3],tool=payload>>>9;
   if(!guard||!relayable(tool,this.zombies)||payload>65535)continue;
   if(mag.length===224&&tool!==70&&tool!==71)continue;
   const last=rack?.[slot/14];
   if(last&&last.tick===tick&&last.guard===guard&&last.intent===mag[slot+2])continue;
   for(let i=0;i<9;i++)words[i]=mag[slot+4+i];
   const r={owner,launch:tick,intent:mag[slot+2],payload,guard,ox:line[0],oy:line[1],oz:line[2],
    dx:line[3],dy:line[4],dz:line[5],x:line[6],y:line[7],z:line[8]};
   if(check(r)!==guard)continue;
   if(mag.length===224&&body.shields?.length===32&&body.shields[slot/7]){
    const at=slot/7;
    r.shield={mask:body.shields[at],seal:body.shields[at+1]};
    if(body.clocks?.length===16&&body.clocks[slot/14])r.shield.clock=body.clocks[slot/14];
   }
   if(!rack){
    if(this.racks.size>=64)this.racks.delete(this.racks.keys().next().value);
    rack=[];this.racks.set(owner,rack);
   }
   rack[slot/14]={tick,guard,intent:r.intent};
   if(!list)list=[];
   list.push(r);
  }
  if(list){
   list.sort((a,b)=>a.launch-b.launch||a.intent-b.intent);
   for(const r of list)this.flight(r,epoch,clock,emit,true);
  }
 }
 flight(q,epoch,clock,emit,history=false,seat=false){
  const tick=q.launch,owner=q.owner;
  if(!tick||tick<=epoch||!owner||tick<clock-329||tick>clock+44||!Number.isInteger(tick))return;
  const tool=q.payload>>>9;
  if(!relayable(tool,this.zombies))return;
  const key=owner*128+tool;
  const previous=this.seen.get(key)||0;
  // A suit can bring a newer rocket before the seat delivers an
  // older launch. Validate a late seat before remembering it, just
  // as for a requested wall hit. A partial write can still heal.
  const projectile=seat&&tick<previous&&!this.zombies&&sharedTurns(this.game)&&(tool===0||tool===9);
  const retry=projectile||!history&&this.zombies&&(tool===70||tool===71);
  const last=retry&&this.racks.get(owner)?.[16];
  if(last&&last.tick===tick&&last.guard===q.guard&&last.intent===q.intent)return;
  if(!history&&!retry&&tick<=previous||!q.guard||q.guard!==check(q))return;
  if(retry){
   let rack=this.racks.get(owner);
   if(!rack){
    if(this.racks.size>=64)this.racks.delete(this.racks.keys().next().value);
    rack=[];this.racks.set(owner,rack);
   }
   rack[16]={tick,guard:q.guard,intent:q.intent};
  }
  if(tick>previous)this.seen.set(key,tick);
  const strike={v:this.game,tick,owner,tool,seed:q.intent,mat:q.payload&255,alt:!!(q.payload&256),
   ox:line[0],oy:line[1],oz:line[2],dx:line[3],dy:line[4],dz:line[5],x:line[6],y:line[7],z:line[8]};
  if(this.zombies&&q.shield)strike.shield=q.shield;
  emit(strike,true);
 }
 post(owner,tick,tool,seat){
  if(!owner||!tool||!tick)return;
  this.sent.push({owner,tick,tool});
  if(!seat||seat.owner!==owner)return;
  if(tool===33)seat.cockpit=tick;
  if(tool===22)seat.throttle=tick;
  if(tool===34)seat.ignition=tick;
  if(tool===35)seat.relay=tick;
  if(tool===36)seat.crane=tick;
  if(tool===37)seat.swing=tick;
  if(tool===38)seat.charge=tick;
 }
 read(owner,tick,tool,epoch,clock,emit){
  if(!owner||!tick||tick<=epoch||tick<clock-329||tick>clock+44||!Number.isInteger(tick))return;
  const key=owner*128+tool;
  if(tick<=(this.seen.get(key)||0))return;
  this.seen.set(key,tick);
  const seed=stamp(owner,tick,tool);
  emit({v:this.game,tick,owner,seed,tool,x:tool===22?1:0,y:0,z:0,dx:0,dy:0,dz:0,alt:false},true);
 }
 handset(q,epoch,clock,emit){
  const owner=q.orderFrom,tick=q.orderTick,tool=q.orderKey&63;
  if(!owner||!tick||!(tool===22||tool>=33&&tool<=38))return;
  if((q.orderKey>>>6)!==(stamp(owner,tick,tool)>>>6))return;
  this.read(owner,tick,tool,epoch,clock,emit);
 }
 drain(seats,epoch,clock,emit,through=Infinity){
  for(const a of this.sent)this.read(a.owner,a.tick,a.tool,epoch,clock,emit);
  this.sent.length=0;
  if(this.bore){
   const batch=!!this.earlier?.length;
   if(batch){
    for(const r of this.earlier)this.flight(r,epoch,clock,emit,true);
    this.earlier.length=0;
   }
   // A fast handoff can release the throttle on its press tick.
   // Steering and repeat gold pulls have their own seeds even when
   // they reach two local drains on the same simulation tick.
   // Let the delivery book distinguish it from the earlier value.
   const r=this.bore,tool=r.payload>>>9;
   const tied=this.game===2&&!this.zombies&&(tool===15||tool===17||tool===22||tool===31||tool===39)&&
    r.launch===this.seen.get(r.owner*128+tool);
   this.flight(r,epoch,clock,emit,batch||tied);
   this.bore=null;
  }
  for(const row of seats){
   const q=row.seat;
   if(!q?.owner)continue;
   this.read(q.owner,q.cockpit,33,epoch,clock,emit);
   this.read(q.owner,q.throttle,22,epoch,clock,emit);
   this.read(q.owner,q.ignition,34,epoch,clock,emit);
   this.read(q.owner,q.relay,35,epoch,clock,emit);
   this.read(q.owner,q.crane,36,epoch,clock,emit);
   this.read(q.owner,q.swing,37,epoch,clock,emit);
   this.read(q.owner,q.charge,38,epoch,clock,emit);
   this.flight(q,epoch,clock,emit,false,q.launch>through);
  }
  if(this.seen.size>128)for(const [k,t] of this.seen)if(t<=epoch||t<clock-329)this.seen.delete(k);
 }
 clear(){this.sent.length=0;this.bore=this.earlier=null;this.seen.clear();this.racks.clear();this.position=0;}
}
