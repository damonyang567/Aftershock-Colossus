import {settleBodies} from './part.js';
import {credit} from "../games/rounds.js";
import {BayDrafts} from './bayDrafts.js';
import {press} from './press.js';
import {forecastPart} from './forecast.js';
import {resurface} from './reflow.js';
import {repave,surfaceData} from './paving.js';
import {environment} from './conditions.js';
import {prepareWave,preparedWave} from './countdown.js';
import {preflight,prepared,reaction} from './fuse.js';
import {connectRooms,advanceRooms} from './ducts.js';
import {breathe,connectFloors} from './airways.js';
import {recut} from './section.js';
import {locateBrackets,hang,seatBrackets,pullBrackets,bracketLoad} from './brackets.js';
import {checkWindows,damagedPane,exposed,fittings,ownFrame} from './glazing.js';
import {anchors,loadStud,inspectAnchors,breakFittings,waveOnPoles} from './anchors.js';
import {logPositive,powPositive} from './scalar.js';
import {tankImpact} from './cooper.js';
import {detach,recoil,separation} from './breakup.js';
import {panelFailure,buckleCar} from './failure.js';
import {tear} from './rift.js';
import {Abrasion} from './abrasion.js';
import {Reinforcement} from './steel.js';
import {passingLoad} from './folding.js';
import {section,transmit} from './crushing.js';
// The room sends intent, the worker advances a deterministic world in
// metres, kilograms and seconds. No wall-clock timing enters this module.
import {carve,islands} from './lattice.js';
import {U,S,V,count,fine,properties,mass,dims,subtract,distance2,box,merge} from './runs.js';
import {sequence,hash,length,limit,matter,transparent,plant} from './matter.js';
import {Space} from './space.js';
import {Mechanics} from './mechanics.js';
import {world,local,wake} from './motion.js';
import {Chips} from './chips.js';
import {outlets} from './exhaust.js';
import {articulate,respond,exchange,divide,couple,transferred} from './bonds.js';
import {pieces,fracture} from './fracture.js';
import {ligament,spanning} from './band.js';
import {balance} from './remap.js';
import {indent,flakes} from './percussion.js';
import {swarf} from './filings.js';
import {bore} from './bore.js';
import {limbs} from './limbs.js';
import {Water} from './water.js';
import {throat} from './frame.js';
import {Transfer,bearsLoad} from './transfer.js';
import {Refill} from './refill.js';
import {warn,scorch} from './wear.js';
import {seatPost} from './seats.js';
import {retain} from './remnants.js';
import {isolate,rebuild} from './freed.js';
import {separate,reconnect,checkMounts,looseFinish} from './joints.js';
import {act,flight,fieldStep,ignite,burn} from './tools.js';
import {shedding,settled,Core,Chaff} from './spray.js';
// Horizontal overlap needs positive area. A post whose end meets
// the edited face exactly in height must still be checked.
const missesSockets=(b,a)=>b&&(b[0]>=a[3]||b[3]<=a[0]||b[2]>=a[5]||b[5]<=a[2]||b[1]>a[4]||b[4]<a[1]);
const volume=runs=>{let n=0;for(let i=0;i<runs.length;i++)n+=count(runs[i]);return n;};
const runMass=runs=>{let kg=0;for(let i=0;i<runs.length;i++)kg+=mass(runs[i]);return kg;};
// Sort indices so each disconnected span is weighed just once. The
// scratch arrays only hold numbers and retain no fractured geometry.
const spanOrder=[],spanCells=[],rooted=new Refill();
const largerSpan=(a,b)=>spanCells[b]-spanCells[a];
const warmRoom=q=>q.warm;
const pendingFrame=f=>f.dirty||f.pending;
const hasBullion=u=>u.bullion>=0;
const vector=b=>[b.x,b.y,b.z];
const loose=(runs,kind='rubble',seat=0,bay=-1)=>({runs,kind,seat,bay});
// Only a spanning member evaluates a ligament. Even a null result
// belongs to this geometry until the next cut replaces the body.
const spanningBody=b=>b.band!==undefined||spanning(b.units[0]);
// A bent bar can wake one plate on the very tick its other end rests.
// Once both have reached the slower, settled phase of the contact solve,
// let the earlier end wait for its neighbour. Neither sleeps sooner
// than its own contacts allow, and a new load still resets either end.
function alignPlateRest(links,frame){
 for(let i=0;i<links.length;i++){
  const q=links[i],a=q.a,b=q.b;
  if(!q.live||a.sleep||b.sleep||a.age<=3.7||b.age<=3.7||a.rest===b.rest||a.rest<.2||b.rest<.2)continue;
  if(a.stack||b.stack||a.part||b.part||a.seatFrame!==frame||b.seatFrame!==frame)continue;
  a.rest=b.rest=Math.min(a.rest,b.rest);
 }
}
// The support pass has already ordered the heap from the ground up.
// Shorten the wait only for loose fragments with a fresh, broad bearing
// on fixed or sleeping material. Leave one more full contact solve for
// Mechanics to confirm rest, including any new blow or lost support.
function settleRubble(m){
 const {at,n}=m.anchors;
 fragments:for(let i=0;i<n;i++){
  const b=at[i];
  if(b.sleep||b.rest<.1||b.rest>=.28||b.seatFrame!==m.frame||b.hits<3||b.impact>.36)continue;
  if(b.stack||b.part||b.hinge||b.bolts||b.fixings||b.sockets||b.vehicle||b.onRail||b.fieldOwner!=null||
     b.units.length!==1||b.units[0].kind!=='rubble'||m.byID[b.id]!==b)continue;
  const a=b.support;
  if(!a||a.frame||a.loose)continue;
  if(a.r?(!a.sleep||m.byID[a.id]!==a):a.stamp!==b.stamp)continue;
  if(b.footX>0||b.footZ>0||b.heelX<0||b.heelZ<0)continue;
  // Test the outer edge as well as the centre. Position correction
  // can still be moving a trapped piece with almost no velocity.
  const v2=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz,w2=b.wx*b.wx+b.wy*b.wy+b.wz*b.wz;
  if(v2+w2*b.radius*b.radius>.001||
     Math.abs(b.x-b.prevX)+Math.abs(b.y-b.prevY)+Math.abs(b.z-b.prevZ)>.0015)continue;
  // One corner can be on the street while another rides a moving slab.
  const seats=b.seats;
  for(let j=0;j<seats.n;j++){
   const base=seats.rows[j].on;
   if(!base.sleep||m.byID[base.id]!==base)continue fragments;
  }
  b.rest=.28;
 }
}
export class Solver{
 constructor(site,cuts=null){
  this.site=site;this.nodes=site.nodes;this.frames=site.frames;this.shed=[];
  const area=site.playArea;
  const wide=area&&(area[3]-area[0]>512||area[5]-area[2]>512);
  this.field=new Space(true,wide);this.moves=new Mechanics(this.field);this.moves.transfer=new Transfer();this.moves.separation=separation;this.chips=new Chips(this.field,this.moves);
  this.drafts=new BayDrafts();
  this.crewFlights=false;this.lastHitBy=this.lastHitAt=this.volleyEnd=this.crushEnd=0;
  this.barrage=false;this.barrageTicks=0;
  this.poundingEnd=0;this.bedSteps=0;
  this.hinges=[];
  this.onFail=p=>this.fail(p);
  this.onRelease=(ns,j,t,l)=>this.release(ns,j,t,l);
  this.onPunch=(n,b)=>this.punch(n,b);
  this.onWarn=(n,w)=>warn(this,n,w);
  this.onImpact=b=>this.impact(b);
  this.poles=this.nodes.filter(n=>n.pole);this.moves.posts=this.poles.length?this.poles:null;this.studs=new Map();this.pivots=[];this.checkPoles=false;
  this.dust=new Abrasion();this.moves.dust=this.dust;this.chips.dust=this.dust;
  this.steel=new Reinforcement();this.moves.steel=this.steel;
  this.trusses=[];this.bondWork=[];this.moves.joints=this.bondWork;this.windows=fittings(site.frames);
  this.airways=connectFloors(site.frames,this.windows);
  this.rooms=connectRooms(site.frames,this.windows);
  locateBrackets(site.frames);this.fasteners=[];
  this.moves.hardpoint=(n,x,y,z,u,v,w,work)=>loadStud(this,n,x,y,z,u,v,w,work);
  if(cuts)this.slices=cuts;
  this.moves.solveJoints=(dt,k=null)=>{
   if(this.trusses.length)respond(this,dt,true,k);
   else if(this.bondWork.length)this.bondWork.length=0;
   const steel=this.steel;
   if(steel.moved.size||steel.links.length||steel.stressed.length)steel.prepare(dt);
   if(steel.stressed.length)steel.pull();
   if(this.pivots.length)anchors(this,dt);
   if(this.fasteners.length){seatBrackets(this,dt);pullBrackets(this.fasteners);}
  };
  this.moves.couple=couple;this.moves.fasteners=this.fasteners;
  // The contact solver revisits these ties after each sweep, even
  // when the last connected members have already broken apart.
  this.moves.advanceSeats=()=>{
   if(this.bondWork.length)couple(this.bondWork);
   if(this.steel.stressed.length)this.steel.pull();
   if(this.fasteners.length)pullBrackets(this.fasteners);
  };
  this.moves.recordSeats=()=>{
   if(this.bondWork.length)transferred(this);
   if(this.steel.stressed.length)this.steel.transfer(this.moves);
   if(this.fasteners.length)bracketLoad(this);
  };
  this.moves.collapse=(b,h)=>{
   if(b.armour&&b.armour.strike(this,b,{...h,speed:Math.max(9,Math.abs(h.vy-b.vy)),other:Infinity})){
    b.crushed=null;return;
   }
   this.moves.remove(b);this.fractures++;
   const n=Math.min(67,Math.ceil(4+b.kg*.023));
   this.chips.emit(b.runs,h.x,h.y,h.z,Math.min(7,1.6-h.vy*.68),b.id*37+this.f,b,n);
   if(this.loud<9&&b.kg>90){this.emit(3,h.x,h.y,h.z,.91,b.mat);this.loud++;}
  };
  this.moves.crush=(b,p,x,y,z)=>{
   if(p?.window&&ownFrame(p,b))return true;
   if(p?.activeSeat&&p.activeSeat===b.part?.group)return true;
   if(!p||p.pole||p.pinned||p.kind==='road'||p.kind==='slab'||p.kind==='beam'||p.loose)return false;
   const fragile=(p.kind==='tree'&&b.kg>2250)||p.kind==='glass'||p.kind==='sash'||p.kind==='prop'||p.kind==='trim'||p.kind==='wall'||p.kind==='furniture'||p.kind==='stair'||p.kind==='awning';
   // Infill and returns may touch the underside of their own floor,
   // including inside the construction joint. Test the motion of the
   // actual contact, not the absolute overlap of the manufactured parts.
   // A supported building settling by a few millimetres cannot break
   // every wall in its lobby on the first step.
   if(fragile&&p.frame&&p.frame===b.part?.group.frame){
    const X=x-b.x,Y=y-b.y,Z=z-b.z;
    const roll=b.vx+b.wy*Z-b.wz*Y,fall=b.vy+b.wz*X-b.wx*Z,side=b.vz+b.wx*Y-b.wy*X;
    if(roll*roll+fall*fall+side*side<.63*.63){
     const r=b.r;
     const dx=x-b.cx-X*r[0]-Y*r[1]-Z*r[2];
     const dy=y-b.cy-X*r[3]-Y*r[4]-Z*r[5];
     const dz=z-b.cz-X*r[6]-Y*r[7]-Z*r[8];
     if(dx*dx+dy*dy+dz*dz<.031*.031)return true;
    }
   }
   const fail=p.failed||fragile||b.kg*environment.book.gravity>p.area*p.strength*1.3;
   if(!fail)return false;
   if(!this.marked.has(p.id)){
    this.marked.add(p.id);this.press.push({n:p,h:{x,y,z,speed:Math.abs(b.vy)},kg:b.kg});
   }
   return true;
  };
  this.startWave=false;this.wave=null;this.rounds=[];this.f=0;this.jetCount=0;this.effectStart=0;this.effects=[];this.bombs=[];this.charges=[];this.screened=this.planned=null;this.fires=new Map();this.fields=[];this.scars=[];
  this.changes=new Set();this.total=0;this.fallen=0;this.detachedKg=0;this.cutKg=0;this.burnt=0;this.built=0;this.collected=0;this.inventory=new Float64Array(64);
  this.start=0;this.fixed=0;this.awake=false;this.fractures=0;this.strike=0;this.shatters=0;
  this.loud=0;this.budget=0;this.press=[];this.crushQueue=[];this.cuts=[];this.marked=new Set();this.footings=new Set();
  this.lostMounts=new Map();
  for(const n of this.nodes){this.start+=n.data.cells;n.stamp=0;}
  this.field.stand(this.nodes,site.stock);
  if(site.prepareContacts)site.prepareContacts(this.field);
  this.fixed=this.start;this.water=new Water(this);
 }
 stats(){
  // Glazing and tool edits can replace a carrier after the last
  // contact pass. Report only live pieces in this snapshot.
  let moving=0,awake=0;
  for(const b of this.moves.all){moving+=b.cells;if(!b.sleep)awake++;}
  return {barrage:this.barrageTicks,bedSteps:this.bedSteps,base:this.start,standing:this.fixed,moving,grit:this.chips.cells,burnt:this.burnt,built:this.built,
   ...(this.collected?{collected:this.collected}:{}),
   ...(this.nukeOwners?{nukeOwners:[...this.nukeOwners]}:{}),
   diff:this.start+this.built-this.fixed-moving-this.chips.cells-this.burnt-this.collected,
   bodies:this.moves.bodies.size,awake,fragments:this.chips.all.length,resolved:this.fractures,
   water:this.water.expelled,streams:this.water.air.length,fire:this.fires.size,tick:this.f,chunks:this.fallen,removed:this.total,...(this.scores?{scores:{...this.scores}}:{}),kg:this.detachedKg};
 }
 emit(k,x,y,z,p,m=5,dx=0,dy=0,dz=0){
  // Passing a motor through clear air must not displace a sound or
  // dust event from the same step's contact budget.
  if(k===15)this.jetCount++;
  if(this.effects.length-this.effectStart-this.jetCount>160&&k!==15&&k!==36&&k!==1&&k!==17&&k!==4&&k!==22&&k!==42&&k!==45)return;
  const e={k,x,y,z,p,m,dx,dy,dz};this.effects.push(e);return e;
 }
 admit(kind,runs,frame=null,seat=0,opt={}){
  const n=this.site.add(kind,runs,frame,seat,opt);
  n.stamp=0;n.slots=this.field.insert(runs,n);this.fixed+=n.data.cells;
  this.changes.add(n.id);if(frame)frame.edited(n);
  return n;
 }
 hangCapital(post,runs){
  // The head changes storeys, but its surface still owns any hooks
  // and charges planted on it before the shaft was cut.
  const head=this.admit('capital',runs,post.frame,post.seat+1,{bay:post.bay});
  head.shaft=post;
 }
 wakeSeat(n){
  if(!n.activeSeat)return;
  for(const j of n.activeSeat.legs)if(j.post===n&&!j.broken&&j.a.body?.sleep){
   wake(j.a.body);this.moves.awake++;
  }
 }
 flagSupports(n,removed=false){
  this.moves.disturb(n);this.wakeSeat(n);
  // Even a partial shaft cut can leave a new head under a hole
  // from an earlier shot. Check it once the old post has been edited.
  if(n.frame&&(removed||n.kind==='post')){
   let bounds=this.lostMounts.get(n.frame);
   if(!bounds)this.lostMounts.set(n.frame,bounds=[]);
   bounds.push(n.bounds);
  }
  if(n.kind==='post'&&n.socket)this.footings.add(n);
  if(n.kind==='road')this.checkPoles=true;
  if(n.kind!=='road'&&n.kind!=='beam'&&n.kind!=='slab'&&n.kind!=='patch')return;
  const a=n.bounds;
  for(const f of this.frames){
   if(!f.fitted||n.frame&&n.frame!==f||missesSockets(f.sockets,a))continue;
   for(const l of f.levels){
    if(missesSockets(l.sockets,a))continue;
    for(const p of l.posts){
     if(p.failed||p.loose)continue;
     const v=p.socket;
     if(v[0]>=a[3]||v[3]<=a[0]||v[2]>=a[5]||v[5]<=a[2])continue;
     if(v[1]>=a[1]&&v[1]<=a[4]||v[4]>=a[1]&&v[4]<=a[4])this.footings.add(p);
    }
   }
  }
 }
 edit(n,runs,excavated=0,draft=null,known=null){
  this.flagSupports(n,!runs.length);
  if(this.chips.bearings.has(n))this.chips.dirty=true;
  const slots=excavated&&n.paving&&runs.length>28?repave(this.field,n,runs,draft):null;
  const data=slots?surfaceData(n,runs,excavated):known?.runs===runs?known.data:properties(runs);
  if(!slots)n.pavement=null;
  if(n.frontier&&n.frontier.runs!==runs)n.frontier=null;
  // A road's chart and its drafts keep its items.
  const spent=slots||n.paving?null:n.slots;
  if(!slots)this.field.remove(n.slots);
  this.fixed-=n.data.cells;n.runs=runs;n.data=data;n.bounds=data.bounds;
  n.incised=runs.some(fine);
  this.fixed+=n.data.cells;n.slots=slots||this.field.insert(runs,n,excavated>0,spent);
  this.changes.add(n.id);n.stamp++;
  if(n.frame)n.frame.edited(n);
  if(!runs.length){n.loose=true;this.fires.delete(n.id);}
  this.water.damage(n);
 }
 unpin(n){
  if(n.loose)return;
  this.flagSupports(n,true);
  if(n.kind==='slab'&&n.frame?.rooms)n.frame.rooms.warm=90;
  if(this.chips.bearings.has(n))this.chips.dirty=true;
  n.loose=true;this.fixed-=n.data.cells;this.fallen+=n.data.cells;this.detachedKg+=n.data.kg;
  this.field.remove(n.slots);n.slots=[];this.changes.add(n.id);this.water.damage(n);
  this.fires.delete(n.id);
  // Its spans are its bodies' from here on. A post's are asked for as long as
  // it is a joint's.
  if(n.kind!=='post')this.shed.push(n);
  if(n.frame)n.frame.edited(n);
 }
 add(units,parent=null,draft=null){
  const b=this.moves.add(units,parent,draft);
  if(!b)for(const n of units)this.chips.emit(n.runs,0,0,0,0,533+this.f,parent,38);
  return b;
 }
 capacity(b){
  if(b?.stack)section(b);
 }
 // With the table completely full, keep a falling floor together by
 // passing one small resting fragment to the existing granular solver.
 // Never take a support, a moving piece or a piece tied to a structure.
 // Scan only on a release that would otherwise scatter the entire floor.
 floorSpace(){
  const m=this.moves,loaded=new Set();
  for(const b of m.all){
   if(b.support)loaded.add(b.support);
   for(let i=0;i<b.seats.n;i++)loaded.add(b.seats.rows[i].on);
  }
  let piece=null;
  for(const b of m.all){
   if(!b.sleep||b.kg>=90||piece&&b.kg>=piece.kg||b.units.length!==1||
      b.stack||b.part||b.hinge||b.bolts||b.fixings||b.sockets||b.vehicle||
      b.onRail||b.fieldOwner!=null||b.cargo||b.braces?.length||b.support?.r||loaded.has(b))continue;
   const u=b.units[0];
   if((u.kind!=='rubble'&&u.kind!=='trim')||u.vessel||u.stock||u.pier||u.deck||u.window||
      this.steel.owners.has(b)||m.bearings.has(b)||this.chips.bearings.has(b))continue;
   piece=b;
  }
  if(!piece)return;
  // Hand off the exact stock at its last pose, without adding a blast
  // or scoring it again. Normal removal invalidates its collision table.
  this.chips.emit(piece.runs,piece.x,piece.y,piece.z,0,533+this.f,piece,38);
  m.remove(piece);
 }
 release(nodes,level,load,layer=null){
  const elements=[];
  let underside=Infinity;
  for(const n of nodes)if(n.seat===level+1&&n.kind==='slab')underside=Math.min(underside,n.data.bounds[1]*S);
  for(const n of nodes){
   if(n.loose||!n.runs.length)continue;this.unpin(n);
   if(n.shoes){hang(this,n);continue;}
   // A projecting canopy can pull away from a slab. A pair of its
   // slender posts cannot carry the full mass released above them.
   if(underside!==Infinity&&n.seat===level+1&&n.kind!=='post'&&n.kind!=='capital'&&n.data.bounds[1]*S<underside-1.01){
    this.add([loose(n.runs,n.kind,n.seat,n.bay)]);continue;
   }
   const member=loose(n.runs,n.kind,n.seat,n.bay);member.strength=n.strength;member.girder=n.girder;member.frameKg=n.frame?.mass||0;member.x=n.data.x;member.z=n.data.z;
   // This id belongs to the original slab, independent of how often
   // the standing city was packed or opened while the fuse ran.
   if(n.kind==='slab')member.slabID=n.id;
   if(n.kind==='post'&&n.activeSeat)member.pier=n;
   if(n.lintel||n.fasten)member.deck=n;
   if(n.window)member.window=n.window;
   if(n.kind==='fixture'&&(n.tag==='Landing lights'||n.tag==='Pendant lights'||
     n.tag==='Gallery light'||n.tag==='Opal chandelier'))member.lamp=true;
   if(n.vessel){member.vessel=n.vessel;this.detachedKg+=n.vessel.litres;}
   elements.push(member);
  }
  if(!elements.length)return null;
  const group=articulate(this,elements,layer,level);
  if(group){
   const first=group.parts.find(p=>p?.body)?.body;
   if(!first)return null;
   this.emit(4,layer.cx,underside,layer.cz,Math.min(4,.52+logPositive(1+layer.mass)*.199775461675),first.mat);
   return first;
  }
  if(!this.moves.openings&&elements.some(n=>n.kind==='slab'||n.kind==='beam'))this.floorSpace();
  const b=this.add(elements);if(!b)return null;
  // No explosion velocity and no random spin. A structure without any
  // bearing starts at rest. A surviving eccentric support supplies torque.
  if(load&&load.load>0&&(load.dx||load.dz)){
   b.hinge={x:load.dx,z:load.dz,time:0};
   this.hinges.push(b);
  }
  b.stack=elements.some(n=>n.kind==="slab"||n.kind==="beam")||b.kg>1800&&!(elements.length===1&&elements[0].vessel);
  this.capacity(b);
  const h=b.bounds[1]*S;
  this.emit(4,b.x,h,b.z,Math.min(4,.52+logPositive(1+b.kg)*.199775461675),b.mat);
  return b;
 }
 punch(n,zone){
  if(n.loose)return;
  const frame=n.frame,level=frame.levels[n.seat-1];
  const nearby=new Set();this.field.gather(n.data.x,n.data.y,n.data.z,4.8,nearby);
  let x=0,z=0,total=0;
  for(const i of zone.corners){
   const p=level.posts[i],w=p.force;
   x+=p.x*w;z+=p.z*w;total+=w;
  }
  const load=total>0?{load:total,dx:n.data.x-x/total,dz:n.data.z-z/total}:null;
  frame.punched++;
  const b=this.release([n],n.seat-1,load);
  if(b){b.stack=false;b.generation=0;}
  // Anything whose last foot was on this floor is loose too. The
  // adjacent slab keeps its own reactions and can bridge the new gap.
  reconnect(this,nearby);
 }
 fail(p){
  if(p.loose)return;
  const v=p.runs,point=vector(p.data);
  this.unpin(p);const parts=pieces(v,5,p.id+this.f,5);
  for(const a of parts)this.cast(a,point,1.32,p.id+this.f+5);
  this.emit(3,point[0],p.notch||p.low+.1,point[2],1.12,6);
 }
 cast(runs,where,power,seed,parent=null){
  const kg=runMass(runs);
  const size=this.moves.bodies.size;
  const collapse=this.bombs.length>3||this.detachedKg>110000;
  // Loose cast material already has a granular path. In a salvo use it
  // earlier for ejected rubble, never to detach the standing stock.
  const castLimit=this.chips.active.length>3600?2400:1600;
  if(this.barrage&&size>82&&kg<castLimit||
     size>126&&kg<Math.min(7e3,Math.max(0,this.detachedKg-2e6)*.000392)||kg<.68||collapse&&kg<48||size>190&&kg<122||size>325&&kg<248||size>520&&kg<692||size>740&&kg<1560){
   this.chips.emit(runs,...where,power,seed,parent,15);return null;
  }
  const b=this.add([loose(runs)],parent);
  if(!b)return null;
  const x=b.x-where[0],y=b.y-where[1],z=b.z-where[2],d=length(x,y,z);
  const r=sequence(seed);
  const falloff=limit(powPositive(14/Math.max(6,kg),.27),.056,1.17);
  const speed=power*(.54+r()*.71)*falloff,ratio=speed/Math.max(.15,d);
  const scatter=Math.abs(speed)*.36;
  b.vx+=x*ratio+(r()-.5)*scatter;b.vy+=y*ratio+scatter*r();b.vz+=z*ratio+(r()-.5)*scatter;
  const spin=limit(scatter/(.28+b.gyration),0,17);
  b.wx+=(r()-.5)*spin;b.wy+=(r()-.5)*spin;b.wz+=(r()-.5)*spin;
  return b;
 }
 shearFittings(n,result,point,seed,incident,hit,react){
  // Fitting IDs 24 through 26 are the traffic head, street name and arrow.
  // Never join independent brackets or bridge a previous cut.
  let mask=7;
  for(const a of result.keep)if(a[9]>=24&&a[9]<=26)mask&=~(1<<(a[9]-24));
  let free=0;
  for(const a of result.cut){
   if(a[9]>=24&&a[9]<=26&&(mask&(1<<(a[9]-24)))&&!(a[9]===24&&a[10])){
    free|=1<<(a[9]-24);
   }else{
    hit.push(a);if(a[6]===17&&react.length<1)react.push(a);
   }
  }
  // Read the actual stock before the standing edit. Newly released
  // parts are absent from the blast's snapshot of moving objects.
  for(let i=0;i<3;i++)if(free&(1<<i)){
   const stock=n.runs.filter(a=>a[9]===24+i&&(i||!a[10]));
   let k=seed+137*n.id+6829*(i+1);
   for(const piece of islands(stock,0)){
    this.cast(piece,point,incident?14.3:9.8,k);
    k+=371;
   }
  }
 }
 // Debris is partitioned by material and by a displaced fracture grid.
 // The core becomes chips and the outer shell carries coherent shards.
 debris(runs,point,energy,radius,seed,parent=null,small=false,chaff=null){
  if(!runs.length)return;
  const bins=new Map(),fines=shedding();
  const shell=Math.max(19,Math.min(54,Math.floor(radius*14)));
  const src=parent?local(parent,...point):point;
  const core=chaff?chaff.core:new Core(src,radius,small);
  const sx=seed%13,sy=seed%17,sz=seed%19;
  const cap=this.moves.bodies.size>220?3:this.moves.bodies.size>110?8:energy>19?86:26;
  for(const a of runs){
   if(typeof a==='number'){fines.copy(chaff.spray,a);continue;}
   if(a.parts!==undefined){
    const {cut,table,f,parts,count:groups}=a;
    let j=0;
    for(;j<a.fines;j++)fines.push(cut[j]);
    for(let k=parts;k<parts+groups*4;k+=4){
     const id=(table[k]>>>0)+table[k+1]*4294967296;
     let g=bins.get(id);if(!g)bins.set(id,g={runs:[],n:0});
     const last=j+table[k+3];
     while(j<last)g.runs.push(cut[j++]);
     g.n+=f[k+2];
    }
    continue;
   }
   const m=a[6];
   if(core.crushes(m,a[0],a[1],a[2],a[3],a[4],a[5])){fines.push(a);continue;}
   const n=count(a),x=(a[0]+a[3])*.5,y=(a[1]+a[4])*.5,z=(a[2]+a[5])*.5;
   const id=(Math.floor((x+sx)/shell)+3211*Math.floor((z+sz)/shell)+10971346*Math.floor((y+sy)/shell))*64+m;
   let g=bins.get(id);if(!g)bins.set(id,g={runs:[],n:0});g.runs.push(a);g.n+=n;
  }
  const groups=Array.from(bins.values()).sort((a,b)=>b.n-a.n);
  for(let i=0;i<groups.length;i++){
   const g=groups[i];
   if(i>=cap||g.n<1980){
    for(const a of g.runs)fines.push(a);continue;
   }
   const v=g.runs.length>16?merge(g.runs):g.runs;
   if(g.n>195000&&i<4&&v.length<50){
    for(const a of pieces(v,4,seed+i*59,8))this.cast(a,point,energy,seed+31*i+count(a[0]),parent);
   }else this.cast(v,point,energy,seed+389*i,parent);
  }
  this.chips.emit(fines,...point,energy*1.14,seed+974,parent,Math.min(1350,92+radius*(energy>19?410:101)));
  settled(fines);
 }
 shatter(n,point,energy,seed,test=null){
  if(n.loose)return;
  const lost=[],keep=[];
  for(const a of n.runs)(transparent(a[6])&&(!test||test(a))?lost:keep).push(a);
  if(!lost.length)return;
  const p=properties(lost);
  this.edit(n,keep);this.shatters++;this.total+=p.cells;
  this.chips.emit(lost,...point,energy,seed,null,Math.min(62,lost.length*23));
  this.emit(14,p.x,p.y,p.z,Math.min(1.2,energy*.16),p.mat);
 }
 refit(b,units){
  const q=this.add(units,b);if(!q)return;
  q.stack=b.stack;q.generation=b.generation;q.hinge=b.hinge;q.age=b.age;
  if(q.hinge)this.hinges.push(q);
  q.trainHull=b.trainHull;
  this.capacity(q);q.peakFall=b.peakFall;
  q.work=b.work;q.peakWork=b.peakWork;q.crack=b.crack;
  if(q.section&&b.section){q.section.fault=b.section.fault;passingLoad(q,b);}
  exchange(b,q);return q;
 }
 // Openings in free pieces are cut in body-local space. Child centres
 // inherit v + omega cross r and retain the parent orientation exactly.
 cutDynamic(b,point,radius,mode,seed,line=null,dir=null){
  if(b.armour&&b.armour.breach(this,b,point,radius,mode,line))return;
  const u=local(b,...point);
  // Every unit of the carrier shares the same local tool path.
  const o=line?local(b,...line.origin):null,d=line?line.dir:mode===4?dir:null,r=b.r;
  const aim=d?[d[0]*r[0]+d[1]*r[1]+d[2]*r[2],d[0]*r[3]+d[1]*r[4]+d[2]*r[5],d[0]*r[6]+d[1]*r[7]+d[2]*r[8]]:null;
  const live=[],lost=[],looseParts=[];
  let levels=null;
  for(const n of b.units){
   let result;
   if(line){
    result=bore(n.runs,o,aim,line.depth,radius);
   }else if(mode===4){
    result=indent(n.runs,u,aim,radius,seed);
   }else{
    let runs=n.runs;
    if(mode!==1&&(n.kind==='glass'||n.kind==='sash')){
     runs=[];
     for(const a of n.runs){
      if(transparent(a[6])&&exposed(a,u,radius))lost.push(a);
      else runs.push(a);
     }
    }
    result=this.site.sprayCut?.(runs,u,radius,seed,mode,b.count>4000?2:1)||
     carve(runs,u,radius,seed,mode,b.count>4000?2:1);
   }
   if(result.cells){
    // A narrow bore in the sheet above the bolted saddles does not
    // part the underframe, axles, valve cage or enclosed liquid.
    const port=n.saddle&&line&&radius<=.1&&result.cells<.0625*U*U*U&&result.cut.every(a=>a[1]*S>n.saddle);
    if(!port)result.keep=isolate(b,n,result.keep,looseParts);
    if(b.stack&&b.section&&b.section.low<b.section.high&&(n.kind==='post'||n.kind==='slab'||n.kind==='beam')){
     if(!levels)levels=new Set();
     levels.add(n.seat);
     if(n.kind!=='post')levels.add(n.seat-1);
    }
    if(n.edge||n.cap)recut(n,result.keep);
   }
   if(result.keep.length){
    const part={...n,runs:result.keep};
    if(n.pier){
     const p=n.pier;
     if(result.cells){
      // The next bearing pass must intersect the head that survived
      // the cut, even after its carrier has separated from the frame.
      p.runs=result.keep;p.area=Math.min(p.area,throat(result.keep,p.low,p.high).area);
     }
     if(p.area<=.0008)part.pier=null;
    }
    if(n.vessel){part.vessel=n.vessel;if(result.cells)this.water.cut(n.vessel,result.keep);}
    live.push(part);
   }
   for(const a of result.cut)lost.push(a);
  }
  if(!lost.length)return;
  if(b.trainHull&&this.openStock)this.openStock(b,point,lost,mode,line,radius,seed);
  this.moves.remove(b);this.total+=volume(lost);
  rebuild(this,b,live,looseParts,point,seed,levels);
  if(line&&radius<=.1)swarf(this.chips,lost,line,seed,b);
  else if(mode===4)flakes(this.chips,lost,point,dir,seed,b);
  else this.debris(lost,point,mode===1?6:10,radius,seed,b,mode===1);
 }
 upright(n,keep,point,seed,parts=null){
   if(keep.length&&(n.kind==='post'||n.kind==='mast'||n.kind==='tree')&&(keep.length<32768||n.kind==='tree')){
    const groups=parts||(n.kind==='tree'?limbs(keep):islands(keep,0)),stays=[];
    for(const g of groups){
     const extent=dims(g);
     if(extent[1]<=n.bounds[1]+1){
      stays.push(g);
     }else if(n.kind==='post'&&n.frame&&n.frame.levels[n.seat].support&&extent[4]>=n.bounds[4]-1){
      // The severed capital follows the diaphragm above the cut. It
      // cannot remain a fixed collision plane under a falling building.
      this.hangCapital(n,g);
     }else{
      this.fallen+=volume(g);
      const body=this.cast(g,point,2.25,seed+n.id);
      // The original courses still identify an intact signal brace
      // after its shaft tears away from the bolted foot.
      if(body&&n.kind==='mast'&&n.surface?.bands)body.units[0].surface=n.surface;
     }
    }
    rooted.begin();
    for(const g of stays)for(let i=0;i<g.length;i++)rooted.push(g[i]);
    return rooted.take();
   }
  return keep;
 }
 blast(x,y,z,radius,mode=0,seed=1,line=null,incident=null,head=null,charge=null,nuke=false){
  // A bad contact must never broadcast an invalid pressure to the
  // entire active set. In particular NaN fails an ordinary > test.
  if(!Number.isFinite(x+y+z+radius)||radius<=0)return;
  const point=[x,y,z],nodes=new Set();
  if(line){
   const o=line.origin,d=line.dir;
   for(let t=0;t<=line.depth+.45;t+=.45)this.field.gather(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t,radius+.48,nodes);
  }else this.field.gather(x,y,z,radius*1.85+.26,nodes);
  // A surface contact vents through the front face. Deposit the impulse
  // just behind it; fragments on the far side still travel downrange.
  const source=incident?point.map((v,i)=>v+incident[i]*radius*.31):point;
  const big=mode!==1&&mode!==4,rv=radius*U;
  const hit=[],react=[],chaff=line||head?null:new Chaff(source,radius,!big);
  let paint=5,total=0;
  // A direct tool contact only cuts the body it struck. Blasts need
  // a snapshot because cutting the standing stock can add new bodies.
  const struck=!charge?.blade&&head?.body;
  const active=!head&&!charge?.blade&&this.moves.bodies.size?Array.from(this.moves.bodies.values()):null;
  const candidates=Array.from(nodes).sort((a,b)=>a.id-b.id);
  for(const n of candidates){
   if(n.loose||head&&n!==head.owner||charge?.blade&&(n.kind==='road'||n.kind==='vehicle'||n.paving))continue;
   const distance=Math.sqrt(distance2(n.bounds,x*U,y*U,z*U));
   if(!line&&distance>rv*1.84)continue;
   if(big&&(n.kind==='glass'||n.kind==='sash'||n.glazed)&&distance<rv*1.84){
    this.shatter(n,point,6.8,seed+n.id,a=>exposed(a,point,radius));if(n.loose)continue;
   }
   if(!line&&distance>rv*1.22)continue;
   // A thin decorative skin owns a bounded cut and its own fragments.
   if(n.peel&&!head&&!line){
    const cells=n.peel(this,n,point,radius,seed+n.id);
    if(cells){paint=n.data.mat;total+=cells;}
    continue;
   }
   const old=n.data;
   const extra=charge&&mode===0&&!head&&!line?forecastPart(charge,n):null;
   const result=head?.size?press(n,point,incident,head,seed):head?indent(n.runs,point,incident,radius,seed):line?bore(n.runs,line.origin,line.dir,line.depth,radius):
    (!n.paving&&this.site.sprayCut?.(n.runs,point,radius,seed,mode,n.kind!=="vehicle"&&n.runs.length>2700?2:1,n.pole?null:chaff))||
    (charge&&(mode===3&&!incident&&this.slices&&this.slices.accept(this,charge,n)||preparedWave(this,charge,n)||prepared(this.planned,charge,n,mode===0)))||(n.paving?resurface(n,point,radius,seed,mode,extra):extra)||
    carve(n.runs,point,radius,seed,mode,n.kind!=="vehicle"&&n.runs.length>2700?2:1,null,0,mode===3,n.pole?null:chaff);
   if(!result.cells)continue;
   if(n===this.parked&&!head&&mode!==2){
    const b=this.mountStock();
    if(b){this.cutDynamic(b,point,radius,mode,seed,line);continue;}
   }
   total+=result.cells;paint=result.burst?result.burst.paint:chaff?chaff.material(result.cut[0]):result.cut[0][6];
   if(n.pipe)this.water.damage(n,point);
   if(result.burst){
    hit.push(result.burst);
    if(result.burst.react&&!react.length)react.push(result.burst.react);
   }else if(n.pole&&mode===0&&!line&&!head&&radius>.68){
    // The stamped ink and paint leave on the sheet, not as separate
    // flying plates. A signal's glass still comes out of its housing.
    // Leave all partial cuts on the normal fracture path.
    this.shearFittings(n,result,source,seed,incident,hit,react);
   }else for(const a of result.cut){hit.push(a);if(a[6]===17&&react.length<1)react.push(a);}
   let keep=result.keep;
   if(big&&mode!==2){
    const loan=result.borrowed;
    const fittings=!!n.pole&&mode===0&&!line&&!head;
    scorch(loan?loan.keep:result.local||keep,x,y,z,radius*1.082,fittings);
    scorch(loan?loan.cut:result.cut,x,y,z,radius*.93,fittings);
   }
   if(keep.length&&(n.kind==='post'||n.kind==='mast'||n.kind==='tree')){
    keep=this.upright(n,keep,point,seed,result.groups);
   }else if(keep.length&&!n.pinned&&n.kind!=='road'&&n.kind!=='slab'&&n.kind!=='beam'&&n.kind!=='post'){
    const light=old.kg<2600&&(result.cells>old.cells*.3||n.kind==='prop'&&big);
    if(light||n.kind==='vehicle'&&big&&distance<rv*.9){
     this.fallen+=volume(keep);this.detachedKg+=runMass(keep);
     const groups=result.join===0?result.groups:keep.length>1&&(keep.length<32768||n.kind==='vehicle')?islands(keep,n.kind==='vehicle'?1:0):[keep];
     let j=0;
     for(const g of groups){
      const q=this.cast(g,point,n.kind==='vehicle'?12:6.7,seed+n.id+j++*1597);
      if(q&&n.kind==='vehicle')q.vehicle=true;
     }
     keep=[];
    }
   }
   if(keep.length&&n.kind!=='post'&&n.kind!=='mast'&&n.kind!=='tree')keep=separate(this,n,keep,nodes,point,seed,result.groups);
   this.edit(n,keep,!head&&!line?result.cells:0,result.draft,result.bodyData);
  }
  if(total)reconnect(this,nodes);
  this.total+=total;
  if(mode===0&&!head&&!line&&radius>.68&&this.poles.length)waveOnPoles(this,x,y,z,radius);
  if(hit.length){
   if(line&&radius<=.1)swarf(this.chips,hit,line,seed,null);
   else if(head)flakes(this.chips,hit,point,incident,seed,null);
   else this.debris(hit,source,mode===1?7.2:mode===2?3.6:mode===3?8.1:incident?26.5:14.2,radius,seed,null,!big,chaff);
  }
  if(chaff)settled(chaff.spray);
  if(struck&&this.moves.byID[struck.id]===struck)this.cutDynamic(struck,point,radius,mode,seed,null,incident);
  if(active)for(const b of active){
   if(this.moves.byID[b.id]!==b)continue;
   const dx=b.x-x,dy=b.y-y,dz=b.z-z,d=length(dx,dy,dz);
   if(!(d<=b.radius+radius*2.1+(line?line.depth:0)))continue;
   if((line||d<b.radius+radius*.86)&&mode!==2){
    if(b.crawler&&mode===0&&(b.plating>0||this.f-b.strikeAt<14)){
     // Count only blasts which actually reach the chassis, not near
     // misses inside the broad-phase sphere.
     if(this.f-b.strikeAt>=14){
      const p=local(b,x,y,z),rr=(radius*.78*U)**2;
      if(b.runs.some(a=>distance2(a,p[0]*U,p[1]*U,p[2]*U)<rr)){
       b.plating--;b.strikeAt=this.f;this.emit(3,x,y,z,1.32,11);
      }
     }
    }else this.cutDynamic(b,point,line?radius:radius*.78,mode,seed,line);
    if(this.moves.byID[b.id]!==b)continue;
   }
   if(b.sleep)this.moves.awake++;
   wake(b);const pressure=Math.max(0,1-d/(b.radius+radius*2.1));
   const add=Math.min(18,(big?8.6:2)*pressure/powPositive(Math.max(.9,b.kg/27),.43))/Math.max(.1,d);
   b.vx+=dx*add;b.vy+=(dy+.32)*add;b.vz+=dz*add;
  }
  for(const a of react)this.bombs.push(reaction(a,this.f,seed));
  this.chips.wake(x,y,z,radius*1.38,big?2.6:.6);
  if(head){
   if(total||head.body){
    const localPoint=head.body?local(head.body,...point):point;
    this.scars.push({x:localPoint[0],y:localPoint[1],z:localPoint[2],r:-radius*1.63});
    if(this.scars.length>32)this.scars.shift();
   }
  }else if(mode!==2){
   const event=this.emit(mode===3?21:big?1:7,x,y,z,radius,paint,incident?.[0]||0,incident?.[1]||0,incident?.[2]||0);
   if(event&&charge?.nova)event.nova=true;
   if(event&&nuke)event.nuke=true;
   this.scars.push({x,y,z,r:radius});if(this.scars.length>32)this.scars.shift();
  }
  return total;
 }
 fracture(b,hit){
  // Decide whether a single body can split before allocating the
  // groups, fragments and callbacks needed by an actual fracture.
  let band=null;
  if(!b.stack&&b.units.length===1){
   const n=b.units[0];
   if(n.kind==='fixture'){panelFailure(this,b,hit);return;}
   if(spanningBody(b)){
    band=ligament(b);
    if(!band||b.work<band.limit)return;
   }else if((!hit.fatigue||n.kind==='plate')&&b.count>1700)return;
  }
  const shed=shedding();
  this.splitBody(b,hit,band,shed);
  settled(shed);
 }
 splitBody(b,hit,band,shed){
  const energy=hit.speed,where=[hit.x,hit.y,hit.z];
  const seed=(b.id*4759+this.f*907)|0;
  const groups=new Map(),shards=[];
  const nodes=b.units,first=this.chips.all.length;
  let joint=810000;
  if(b.stack){
   const remnants=[];
   // Use the floor that exhausted its capacity. A standing overload
   // still acts on the lower bearing section.
   let bottom=hit.floor??Infinity;
   if(hit.floor==null)for(const n of nodes)bottom=Math.min(bottom,n.seat);
   // Stopping distance of a reinforced floor under a crushing impact.
   // The columns between floors see its dynamic reaction before the
   // floor above has time to stop. Lose their axial load path only when
   // the compressive stress exceeds their capacity.
   let area=0;
   for(const n of nodes)if(n.seat===bottom&&n.kind==='post'){
    for(const a of n.runs)area+=(a[3]-a[0])*(a[5]-a[2])*S*S;
   }
   const buckled=hit.overload||b.kg*energy*energy>.31*area*9.4e6;
   if(b.kg>19500&&energy>1.65&&!hit.staticFailure&&!hit.fatigue){
    // Joules released when a floor loses its vertical momentum. The air
    // between slabs escapes sideways around the actual impact footprint.
    const slab=Math.max(.09*b.kg,b.kg-(b.section?.kg||0));
    const stopped=Math.min(b.kg,slab+Math.max(0,b.vy-hit.vy)*b.kg/Math.max(1,energy));
    const joules=.5*stopped*Math.min(energy,Math.max(2.,-hit.vy)*1.22)**2;
    const run=b.units.find(n=>n.kind==='slab'&&n.seat===bottom);
    const zone=run?dims(run.runs):b.bounds;
    const p=world(b,(zone[0]+zone[3])*.5*S,zone[1]*S,(zone[2]+zone[5])*.5*S);
    const x=run?(zone[3]-zone[0])*S*.5:Math.min(2.15,(b.x1-b.x0)*.5);
    const z=run?(zone[5]-zone[2])*S*.5:Math.min(2.15,(b.z1-b.z0)*.5);
    const event=this.emit(17,p[0],Math.max(.21,Math.min(hit.y+.34,p[1]+.28)),p[2],
     Math.min(2.15,powPositive(joules/1.4e7,.347)),b.mat,x,Math.min(14,energy),z);
    if(run)event.outlets=outlets(b,bottom,zone,Math.min(energy,Math.max(1.85,-hit.vy)*1.21));
   }
   // The force transmitted through a failed storey is limited by the
   // actual supports. A stiff hit racks the window frames above it.
   // Differential displacement, impulse and glass size set the failures.
   const shock=Math.max(0,Math.min(energy,Math.abs(b.vy-hit.vy)+hit.pressure/b.kg));
   let location=0;
   for(const n of nodes){
    if(n.seat<bottom){
     let a=groups.get(-2);if(!a)groups.set(-2,a=[]);a.push(n);continue;
    }
    const base=n.seat===bottom;
    if(!base){
     let next=n;
     if(n.kind==='sash'||n.kind==='glass'){
      const kept=[],lost=[];
      for(const r of n.runs){
       if(!transparent(r[6])){kept.push(r);continue;}
       if(damagedPane(r,b,where,shock))lost.push(r);else kept.push(r);
      }
      if(lost.length){
       const m=properties(lost),at=world(b,m.x,m.y,m.z);
       if(location++<2)this.emit(14,...at,Math.min(1.1,energy*.14),10);
       this.chips.emit(lost,...at,Math.min(3.74,.38*energy),seed+location*271,b,Math.min(61,lost.length*14));
       if(!kept.length)continue;
       next={...n,runs:kept};
      }
     }
     let a=groups.get(-1);if(!a)groups.set(-1,a=[]);a.push(next);continue;
    }
    if(n.vessel){groups.set(joint++,[n]);continue;}
    if(n.kind==='fixture'){groups.set(joint++,[n]);continue;}
    const rest=[];
    for(const a of n.runs)(transparent(a[6])?shards:rest).push(a);
    if(!rest.length)continue;
    if(n.kind==='slab'||buckled&&n.kind!=='post'&&n.kind!=='beam'){
     const add=(runs,tag)=>{
      const body=loose(runs,tag,n.seat,n.bay);
      if(tag==='plate')body.girder=n.girder;
      groups.set(joint++,[body]);
     };
     if(detach(b,n,rest,hit,seed+19*n.bay+joint,shed,add,5.7))continue;
     if(n.kind!=='slab'){add(rest,'rubble');continue;}
    }
    if(buckled&&n.kind==='post'){
     // Concrete cover and a short crush zone disaggregate under
     // compression. Keep the long parts as contacting bodies.
     const broken=pieces(rest,energy>6.5?3:2,n.bay+joint+seed,6,local(b,...where),shed,6.44);
     if(n.strength>=4e6&&n.runs.some(a=>a[6]===6)){
      remnants.push({n,broken});continue;
     }
     let least=Infinity,short=-1;
     for(let i=0;i<broken.length;i++){
      const length=volume(broken[i]);if(length<least){short=i;least=length;}
     }
     for(let i=0;i<broken.length;i++){
      const v=broken[i];
      if(i===short&&broken.length>1&&energy>3.23){for(const a of v)shed.push(a);}
      else groups.set(joint++,[loose(v)]);
     }
     continue;
    }
    const key=n.bay>=0?n.bay:(groups.size+5000);
    let g=groups.get(key);if(!g)groups.set(key,g=[]);g.push(loose(rest,n.kind,n.seat,n.bay));
   }
   // A column footprint may meet a slab enumerated after it.
   for(const {n,broken} of remnants)retain(groups,n,broken,a=>groups.set(joint++,[loose(a)]),shed,energy);
  }else if(band){
   // Follow the weak section left by the previous cuts. A new pair
   // inherits the rotation and velocity field of the original slab.
   const n=nodes[0],finish=Math.min(30,14+Math.round(b.work*.085))<<6;
   const width=2.91+Math.min(3.6,Math.sqrt(b.work)*.218);
   let halves=tear(n.runs,2,seed,null,shed,width,band);
   if(halves.length<2)halves=fracture(n.runs,seed,6,null,shed,width,band);
   if(!halves[0].length||!halves[1].length){b.toughness=Infinity;return;}
   for(const half of halves){
    // Keep only face-connected material. Cracked cover and bars which
    // have pulled completely free must not hover beside a moving plate.
    const spans=islands(half);
    if(spans.length>1){
     spanOrder.length=spans.length;
     for(let i=0;i<spans.length;i++){spanOrder[i]=i;spanCells[i]=volume(spans[i]);}
     spanOrder.sort(largerSpan);
    }
    for(let i=0;i<spans.length;i++){
     const index=spans.length>1?spanOrder[i]:0,runs=spans[index];
     if(i&&spanCells[index]<137000){for(const a of runs)shed.push(a);continue;}
     const unit=loose(runs,'plate',n.seat,n.bay);unit.girder=n.girder;unit.broken=true;
     for(const a of runs)if(a[6]!==11)a[7]=((a[7]|0)&63)|finish;
     groups.set(joint++,[unit]);
    }
   }
   const at=[b.cx,(band.top-band.neutral*U)*S,b.cz];at[band.axis]=band.at*S;
   const q=world(b,...at);where[0]=q[0];where[1]=q[1];where[2]=q[2];
   if(this.loud<11){this.emit(19,...where,Math.min(1.6,.41+band.energy/1840000),6);this.loud++;}
  }else if(nodes.length>=2||hit.fatigue&&nodes[0].kind!=='plate'){
   for(let i=0;i<nodes.length;i++){
    const n=nodes[i],rest=[];
    if(n.vessel){groups.set(joint++,[n]);continue;}
    for(const a of n.runs)(transparent(a[6])?shards:rest).push(a);
    if(!rest.length)continue;
    const add=(runs,tag)=>{
      const body=loose(runs,tag,n.seat,n.bay);
      if(tag==='plate')body.girder=n.girder;
      groups.set(joint++,[body]);
     };
    if(!detach(b,n,rest,hit,seed+i*179,shed,add,5.8))groups.set(i,[loose(rest,n.kind,n.seat,n.bay)]);
   }
  }else{
   const target=b.kg>4600?5:b.kg>165?3:2;
   const split=this.site.fracturePieces||pieces;
   const parts=split(b.runs,target,seed,b.kg>4400?8:5,local(b,...where),shed,4.3);
   if(parts.length<2)return;
   for(let i=0;i<parts.length;i++)groups.set(i,[loose(parts[i])]);
  }
  if(groups.size<=1&&!shards.length&&!shed.n&&!b.stack){b.toughness=Infinity;return;}
  if(shed.n)this.chips.emit(shed,...where,Math.min(5.6,energy*.39),seed+999,b,Math.min(734,64+Math.floor(b.kg*.024)));
  this.moves.remove(b);this.fractures++;
  if(shards.length)this.chips.emit(shards,...where,Math.min(8,energy*.68),seed,b,184);
  const scatter=[];
  let above=null,below=null;
  for(const [id,units] of groups){
   if(this.barrage&&id>=0&&units.length===1&&this.moves.bodies.size>80){
    const u=units[0];
    // Only after an impact has already detached a single light.
    // Its glass and fittings still inherit velocity and retain mass.
    if(b.frameKg&&energy>=3.25&&this.moves.bodies.size>135&&this.chips.active.length>2200&&
       u.lamp&&u.kind==='fixture'&&!u.vessel&&!u.stock&&!u.window&&!u.deck&&
       u.runs.every(a=>a[6]===18||a[6]===54||a[6]===50||a[6]===55)&&runMass(u.runs)<9){
     this.chips.emit(u.runs,...where,energy*.336,seed+id,b,12);continue;
    }
    if(looseFinish(u)&&runMass(u.runs)<90){
     this.chips.emit(u.runs,...where,energy*.336,seed+id,b,8);continue;
    }
   }
   if(id>=0&&units.length===1&&(units[0].kind==='rubble'||units[0].kind==='plate')){
    const runs=units[0].runs,size=this.moves.bodies.size;
    const kg=runMass(runs);
    const old=this.barrage&&size>146?1900:size>500?1750:size>425?1150:size>334?632:size>241?285:12;
    // The floor stays a plate until a fracture cuts it. In a deep,
    // compacting bed, solve the resulting broken masonry as granular
    // packets, retaining mass, velocity and material around the split.
    const pressure=Math.max(0,b.frameKg-2e6);
    const looseLimit=Math.max(old,Math.min(25500,pressure*limit((size-75)*.0000105,.00009,.00256)));
    const packet=units[0].kind!=='plate'?looseLimit:pressure>0?
     Math.min(looseLimit,pressure*.00097,units[0].broken?Math.max(3200,4140+(size-380)*19):Infinity):
     Math.min(3200,Math.max(0,(size-188)*9.4));
    // The blast has already separated this piece. Under sustained
    // crossfire use the same granular contact path for broken masonry
    // earlier. Never change the threshold of a whole floor, the
    // supporting stack or an intact slice of plate.
    const crushed=this.barrage&&size>160&&b.frameKg&&this.chips.active.length>2700&&
     (units[0].kind!=='plate'||units[0].broken);
    // Even a lighter frame can drop hundreds of torn ribs together.
    // Keep the original cap and leave intact spans, bearing stacks
    // and joined pieces on their normal rigid-body path.
    const torn=crushed&&units[0].broken&&size>241&&this.chips.active.length>3350;
    if(kg<packet||crushed&&kg<Math.min(14400,packet*2.4)||torn&&kg<14400){
     this.chips.emit(runs,...where,energy*.336,seed+id,b,Math.min(44,6+Math.floor(kg*.066)));continue;
    }
   }
   const q=this.add(units,b);if(!q)continue;
   q.stack=id<0&&!(units.length===1&&units[0].vessel);
   if(q.stack){
    this.capacity(q);transmit(q,b,hit);
    if(id===-2)below=q;else above=q;
    // inherit() already transferred the post-impact velocity and
    // rotation to this centre of mass. Restoring its pre-impact descent
    // here would add a second impulse without a corresponding reaction.
   }else{
    scatter.push(q);
   }
  }
  if(b.part)divide(b,below,above,hit.floor??b.section?.low??0);
  recoil(scatter,b,hit);
  if(!b.stack&&b.band)balance(b,scatter,this.chips.all,first);
 }
 impact(b){
  if(b.fieldOwner!=null||b.onRail||b.crawler)return;
  // Armoured loads yield at the ties before the individual bars.
  if(b.trainHull&&b.units.some(hasBullion))return;
  const h=b.hit,p=h.owner;
  if(b.armour&&b.armour.strike(this,b,h))return;
  const n=b.kg;
  // Only the kinetic energy carried by the reduced mass is available
  // at the joint. An ejected brick can shatter on a building without
  // shattering that building. Real foundations have infinite mass here.
  const energy=h.speed*Math.sqrt(Math.min(1,4/(1+n/h.other)));
  const heavy=n>3200;
  if(b.units.length===1&&b.units[0].vessel){tankImpact(this,b,h);return;}
  if(b.units.length===1&&b.units[0].kind==='columnLight'){breakFittings(this,b,h);return;}
  // Fatigue stores the work done by earlier impacts. An unbroken
  // reinforced plate at rest cannot emit the same old impact each tick.
  const rib=!b.stack&&b.units.length===1&&spanningBody(b);
  if(rib&&b.toughness<0)b.toughness=separation(b);
  if(h.fatigue&&!b.stack&&(this.budget>=3||!rib&&b.generation>=(heavy?12:4)||!heavy&&this.moves.bodies.size>=600))return;
  if(!h.fatigue&&n>8&&this.loud<11&&energy>1.1){
   const kick=Math.min(3.55,powPositive(n*.00065,.28)*h.speed*.133);
   this.loud++;this.emit(3,h.x,h.y,h.z,Math.max(.19,kick),b.mat);
  }
  if(p?.kind==='vehicle'&&!p.loose)buckleCar(this,p,h,n);
  // Column and slab reactions already enter the fixed frame through
  // their measured load. Mass alone cannot also eject the whole floor.
  else if(p&&!p.pole&&!p.loose&&!p.pinned&&!bearsLoad(p)&&n>Math.max(240,p.data.kg*1.18)&&h.speed>2.2&&this.press.length<4){
   this.press.push({n:p,h:{...h},kg:n});
  }
  const sign=!b.stack&&b.units.length===1&&b.units[0].kind==='fixture';
  if(sign&&energy>2.24&&h.pressure>138){this.fracture(b,h);return;}
  if(b.vehicle&&energy<(b.trainHull?18.52:9.8))return;
  // Once the concrete in a band has cracked, the longitudinal
  // steel still bridges the split. Further separation needs enough
  // impulse to pull it through, even on a very busy contact patch.
  if(rib&&b.work<b.toughness)return;
  // A stack with a resolved column network accumulates real local
  // work in the contact solver. A closing speed alone is insufficient.
  if(b.stack&&b.section?.rows&&!h.overload)return;
  const threshold=b.stack?2.18:environment.book.failure[b.mat]*(b.generation>1?1.18:1);
  if((b.stack||this.budget<3)&&(h.overload||energy>threshold)&&n>8&&(b.stack||rib||b.generation<(heavy?12:4))&&
   (b.stack||this.moves.bodies.size<600||heavy)){
   this.budget++;this.fracture(b,h);
  }
 }
 act(a){act(this,a);}
 ignite(x,y,z,r,seed){ignite(this,x,y,z,r,seed);}
 fieldStep(){fieldStep(this);}
 burn(){burn(this);}
 drainPress(){
  // A crush can itself queue more damage. Keep that work for the
  // next step, exactly as when taking a snapshot of the old queue.
  const crush=this.press;
  this.press=this.crushQueue;this.crushQueue=crush;
  for(let i=0;i<crush.length;i++){
   const c=crush[i],n=c.n,h=c.h;
   if(n.loose)continue;
   if(n.kind==='post'){this.fail(n);continue;}
   const at=[h.x,h.y,h.z],seed=n.id+this.f;
   if(n.kind==='glass'||n.kind==='sash'){
    const radius=.48+Math.min(.76,h.speed*.058);
    this.shatter(n,at,Math.min(8,Math.max(2,h.speed)),seed,a=>exposed(a,at,radius));
    if(n.loose||n.kind==='glass')continue;
   }
   this.unpin(n);
   const power=Math.min(6,h.speed*.46);
   for(const a of pieces(n.runs,Math.min(5,Math.max(1,n.data.kg/500|0)),seed,9))this.cast(a,at,power,seed);
  }
  crush.length=0;
 }
 turnHinges(){
  // Release and refit append in body insertion order. A split can
  // reuse the same id before this pass, so check the body itself.
  const hinges=this.hinges,live=this.moves.byID;
  let kept=0;
  for(let i=0;i<hinges.length;i++){
   const b=hinges[i],h=b.hinge;
   if(!h||live[b.id]!==b)continue;
   // Torque under gravity about the remaining line of support.
   const t=b.kg*environment.book.gravity/60;
   b.wx+=h.z*t*b.xx;b.wz-=h.x*t*b.zz;
   h.time+=1/60;
   if(h.time>.43)b.hinge=null;
   else hinges[kept++]=b;
  }
  if(kept<hinges.length)hinges.length=kept;
 }
 step(encode=true){
  // Motors are exempt from the effects budget. Never move the
  // start of the traffic hazard scan past an earlier explosion.
  this.jetCount=0;this.effectStart=this.effects.length;
  this.f++;
  // Every receiver reads the same impacts and physical load. Never use
  // the local frame rate, roster, arrival order or wall clock. A replay
  // or a newcomer reproduces exactly the same fragments. The short tail
  // stops a pile on the threshold changing mode on every settling step.
  // A volley can stop before its building has landed. Once two
  // owners have damaged the world in quick succession, let actual
  // collapse pressure keep this mode alive until the heap is quiet.
  const loaded=this.moves.awake>110||this.chips.active.length>2050;
  const heat=this.volleyEnd>=this.f||this.volleyEnd>0&&(loaded||this.crushEnd>=this.f);
  if(heat&&loaded)this.crushEnd=this.f+42;
  const crowded=heat&&(this.crushEnd>=this.f||this.moves.awake>80||this.chips.active.length>1536);
  // Only a sustained volley onto an already moving pile can engage
  // the loose floor test. Finish a landing if the shooting stops.
  this.moves.measureBed=!!this.teamCity&&crowded&&this.moves.awake>=96&&
   (this.poundingEnd>=this.f||this.moves.bedding);
  this.chips.barrage=this.barrage=crowded;
  if(crowded)this.barrageTicks++;
  this.budget=this.loud=0;this.field.settle(this.f,crowded);settleBodies(this.moves,this.f,this.field.page.stock);
  if(this.shed.length){
   for(const n of this.shed){n.runs=[];n.pavement=n.frontier=null;}
   this.shed.length=0;
  }
  if(this.rounds.length)flight(this);
  let fired=false;
  for(let i=this.bombs.length-1;i>=0;i--){
   const a=this.bombs[i];if(a.at>this.f)continue;
   if(i+1<this.bombs.length)this.bombs.copyWithin(i,i+1);
   this.bombs.pop();
   const before=this.total;fired=true;this.blast(a.x,a.y,a.z,a.r,a.type,a.seed,null,null,null,a);
   credit(this,a.owner,before);
   if(this.planned?.charge===a)this.planned=null;
   if(this.screened===a)this.screened=null;
   if(a.ignite)this.ignite(a.x,a.y,a.z,a.r*1.32,a.seed);
  }
  if(fired)this.slices?.finish?.(this);
  if(this.marked.size)this.marked.clear();
  if(this.press.length)this.drainPress();
  if(this.lostMounts.size)checkMounts(this,this.lostMounts);
  if(this.footings.size){
   for(const p of this.footings)seatPost(this,p);
   this.footings.clear();
  }
  for(let i=0;i<this.frames.length;i++){
   const f=this.frames[i];
   if(f.dirty||f.pending)f.step(1/60,this.onFail,this.onRelease,this.onPunch,this.onWarn);
  }
  if(this.hinges.length)this.turnHinges();
  if(this.fields.length)this.fieldStep();
  if(this.fires.size&&this.f%6===0)this.burn();
  // Measure completed phases only. No game choice depends on a clock.
  const m=this.workMeter,fall=m?m.clock():0;
  if(m)m.front+=Math.max(0,fall-m.from);
  if(this.moves.bodies.size){
   this.moves.step(1/60,this.onImpact);
   if(this.moves.bedding)this.bedSteps=(this.bedSteps||0)+1;
   if(this.moves.awake&&this.moves.frame%3===0){
    if(this.steel.links.length)alignPlateRest(this.steel.links,this.moves.frame);
    // Keep the full rest interval while impacts fill the fracture budget.
    if(this.budget<3&&this.moves.all.length>96)settleRubble(this.moves);
   }
   if(this.windows.length)checkWindows(this);
   const q=this.moves.loss;
   if(q.work>60)this.emit(22,q.x/q.work,q.y/q.work,q.z/q.work,q.work);
  }
  if(this.airways.queue.length)breathe(this);
  if(this.rooms.length)advanceRooms(this);
  this.moves.transfer.resolve(this.moves,1/60);
  const grit=m?m.clock():0;
  this.chips.step(1/60,encode);
  if(m){
   m.bodies+=Math.max(0,grit-fall);
   m.grains+=Math.max(0,m.clock()-grit);
  }
  this.dust.flush(this.effects);
  if(this.studs.size||this.checkPoles)inspectAnchors(this);
  if(this.water.busy())this.water.step();
  if(this.drafts.pending&&!fired)this.drafts.step(this);
  if(this.wave&&this.f>=this.wave.first+2)this.wave=null;
  if(this.startWave&&this.slices?.start(this,true))this.startWave=false;
  if(this.slices?.warm&&!fired)this.slices.prime(this);
  if(!fired&&this.moves.awake<32&&(this.startWave||this.wave))prepareWave(this,true);
  if((!fired||this.forecast)&&(this.bombs.length||this.screened||this.planned||this.earlyCut))preflight(this,fired);
 }
 busy(){return !!(this.rooms.some(warmRoom)||this.airways.queue.length||this.water.busy()||this.moves.awake||this.chips.active.length||this.chips.flows.n||this.chips.roll||this.chips.dirty||this.chips.exposed.size||this.rounds.length||this.bombs.length||this.fires.size||this.fields.length||this.press.length||this.checkPoles||this.footings.size||this.lostMounts.size||this.frames.some(pendingFrame));}
}
