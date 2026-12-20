import {board,tracks,inBounds} from './dozer.js';
// King Street. Cars leave their parking constraints once. The same
// body accepts wheel forces, a sling, collisions, heat and tool cuts.
import {dropPier,watchRun,armRun,driveRun,lightRun,stopRun,runStatus,landRun} from './redline.js';
import {environment} from '../solid/conditions.js';
import {car} from '../solid/vehicle.js';
import {wake} from '../solid/motion.js';
import {hash,length,limit,transparent} from '../solid/matter.js';
import {pen} from '../solid/kit.js';
import {properties,mass,box,cell,count,subtract} from '../solid/runs.js';
import {reconnect,separate} from '../solid/joints.js';
import {credit as scoreCut} from './rounds.js';
export function boulevard(s){
 const stock=[];
 for(const [x,z,side,colour,label,top] of [[-12.15,1.386,0,32,'Sport',15.8],[35.81,-1.47,2,31,'Yellow cab',10.6],[-36.52,1.463,0,56,'Patrol',18.63]]){
  const n=car(s,x,z,side,colour,colour===31);
  if(label==='Patrol'){
   const d=pen(x,0,z,side);
   d(-.44,1.402,-.682,-.216,1.474,.682,11);
   // Finish zero is the lens module on this vehicle's pressing.
   // The halves remain independent stock when the bar takes a hit.
   const lamp=2048+32*(s.finishes.length/16-1);
   d(-.435,1.475,-.666,-.228,1.568,-.235,52)[10]=lamp;
   d(-.435,1.475,.235,-.228,1.568,.666,50)[10]=lamp;
   d(-.428,1.475,-.227,-.233,1.555,.231,56);
   // The bonded door inserts belong to the curved door skins. Keep
   // their mass on those sheets, out of the window track and tyres.
   s.patrolSlot=s.finishes.length/16-1;
   const doors=n.runs.filter(a=>a[6]===56&&(a[10]&31)===1&&a[1]>=24&&a[4]<=72&&a[8]<.75);
   const weight=doors.reduce((kg,a)=>kg+mass(a),0);
   // Both liners, belt rails and markings weighed 38.33962 kg.
   const liners=38.33962;
   if(weight>0)for(const a of doors)a[8]*=1+liners/weight;
   for(const a of d.take()){a[8]=.128;n.runs.push(a);}
   n.data=properties(n.runs);n.bounds=n.data.bounds;
  }
  n.tag=label;n.stream=true;
  stock.push({n,slot:s.finishes.length/16-1,name:label,sign:side===0?1:-1,v:top,side,x,z});
 }
 return stock;
}
export function traffic(w){
 const s=w.solver;
 w.state.patrol={queue:s.site.motorcade||[],started:false,moving:0,rides:new Map(),cars:[],incident:null};
}
function drive(s,n){
 if(!n||n.loose||n.data.kg<610||n.stamp>0||s.moves.availableBodies===0)return null;
 s.unpin(n);
 const b=s.add([{runs:n.runs,kind:'vehicle',object:n.tag,seat:0,bay:-1}]);
 if(!b)return null;
 s.detachedKg-=b.kg;s.fallen-=b.cells;
 b.vehicle=true;b.street=true;b.driveSide=n.drive.side;b.y+=.027;
 return {b,n,side:n.drive.side,name:n.tag,bottom:b.y,integrity:b.kg,release:true,drift:0,stopped:false,since:s.f,groundHold:6};
}
function adoptBody(s,b,side=b.driveSide??0){
 return {b,n:null,side,name:b.units?.[0]?.object||'Vehicle',bottom:b.y,integrity:b.kg,release:false,drift:0,stopped:false,since:s.f,groundHold:6};
}
function credit(s,r){
 if(!r.release)return;
 r.release=false;s.fallen+=r.b.cells;s.detachedKg+=r.b.kg;
}
function available(r,s){
 const b=r.b;
 return b&&s.moves.bodies.get(b.id)===b&&b.kg>r.integrity*(r.owner?.62:.766)&&b.fieldOwner==null;
}
function release(w,r){
 const p=w.state.patrol,s=w.solver;
 if(r.owner)p.rides.delete(r.owner);
 if(r.dozer)r.b.crawler=false;
 if(r.guard&&r.b.armour===r.guard)r.b.armour=null;
 r.owner=0;r.stopped=true;r.caution=null;r.braking=false;credit(s,r);
}
function fireup(w,e){
 const q=w.state.patrol,s=w.solver;
 if(q.started)return;
 q.started=true;
 for(const n of q.queue){
  const r=drive(s,n.n);if(!r)continue;
  r.b.vx=n.v*n.sign;
  r.direction=n.sign;r.speed=n.v;r.goal=n.sign===-1?-39:n.name==='Patrol'?37:51;
  r.lane=r.b.z;r.seat=n.slot;q.cars.push(r);
 }
 q.moving=q.cars.length;
}
function enter(w,e){
 const s=w.solver,q=w.state.patrol;
 if(q.rides.has(e.owner)||w.state.bird?.pilot===e.owner)return;
 let pick=null,d=21;
 for(const n of w.state.cars){
  if(n.loose||n.stamp>0||n.stream||n.data.kg<610)continue;
  const y=n.data.y-e.oy;
  if(Math.abs(y)>5.5)continue;
  const x=n.data.x-e.ox,z=n.data.z-e.oz;
  const f=length(x,y,z);
  const score=f*(1.46-.46*limit((x*e.dx+z*e.dz)/Math.max(.01,f),-1,1));
  if(score<d){d=score;pick=n;}
 }
 // At the door of a traffic car, don't take a parked car across
 // the street. Select the actual seat before releasing any constraints.
 let r=null,reach=pick?Math.min(5.75,d):d;
 for(const v of q.cars){
  if(v.owner||v.dozer||!available(v,s))continue;
  const f=length(v.b.x-e.ox,v.b.y-e.oy,v.b.z-e.oz);
  if(f<reach){reach=f;r=v;}
 }
 // Also allow hijacking any moving map traffic vehicle (e.g. Sweet Hollow school bus, garbage/ice cream truck, parcel van).
 let trafficIdx=-1;
 if(w.state.traffic){
  for(let i=0;i<w.state.traffic.length;i++){
   const tr=w.state.traffic[i],b=tr.b;
   if(!b||s.moves.bodies.get(b.id)!==b||b.fieldOwner!=null)continue;
   const f=length(b.x-e.ox,b.y-e.oy,b.z-e.oz);
   if(f<reach){reach=f;r=null;trafficIdx=i;}
  }
 }
 // Also allow entering any loose vehicle body already in the world (e.g. stopped traffic or slung car).
 let looseBody=null;
 for(const b of s.moves.bodies.values()){
  if(!b.vehicle||b.fieldOwner!=null||b.kg<500||b.crawler||b.chopper||b.trainHull||b.onRail)continue;
  if(q.cars.some(v=>v.b===b))continue;
  if(w.state.traffic?.some(tr=>tr.b===b))continue;
  const f=length(b.x-e.ox,b.y-e.oy,b.z-e.oz);
  if(f<reach){reach=f;r=null;trafficIdx=-1;looseBody=b;}
 }
 if(trafficIdx>=0){
  const [tr]=w.state.traffic.splice(trafficIdx,1);
  r=adoptBody(s,tr.b);
  q.cars.push(r);
 }else if(looseBody){
  // A sling can release a parked car without copying its driveSide.
  // The body's rest centre still identifies the original drawing.
  const b=looseBody;
  const source=b.driveSide==null&&w.state.cars.find(n=>n.loose&&
   Math.abs(n.data.x-b.cx)<.4&&Math.abs(n.data.z-b.cz)<.4);
  r=adoptBody(s,b,b.driveSide??source?.drive?.side??(b.hz>b.hx?1:0));
  q.cars.push(r);
 }else if(!r&&pick){
  r=drive(s,pick);
  if(r)q.cars.push(r);
 }
 if(!r)return;
 r.caution=null;r.braking=false;r.owner=e.owner;r.control=null;r.stopped=false;r.last=s.f;r.direction=0;r.slide=0;r.groundHold=6;r.ramp=null;r.landing=false;
 r.struck=r.checked=r.yielded=-100;
 rememberMotion(r);
 // The solver can split a van before roadStep sees the contact. Handle
 // yielding targets here, leaving tool cuts and heavy crashes intact.
 if(!r.b.armour)r.b.armour=r.guard={
  breach(){return false;},
  strike(s,b,h){
   if(h!==b.hit)return false;
   // Loose fittings already exchanged momentum in the solver. Don't
   // split a van on a chair that the broken wall just dislodged.
   if(!h.owner&&h.other<b.kg*.125&&h.speed>=9.8){
    const energy=crashSpeed2(b,h);
    if(energy>=9.8*9.8&&energy<=22*22)return true;
   }
   return carImpact(s,r,h);
  }
 };
 q.rides.set(e.owner,r);
 if(r.b.sleep){wake(r.b);s.moves.awake++;}
}
export function roadAction(w,e){
 const p=w.state.patrol;
 if(e.tool===20){fireup(w,e);return;}
 if(!e.owner)return;
 if(e.tool===46){board(w,e);return;}
 if(e.tool===35){dropPier(w,e);return;}
 if(e.tool===33){
  if(!p.started)fireup(w,e);
  armRun(w,e,drive);return;
 }
 if(e.tool===21){enter(w,e);return;}
 const r=p.rides.get(e.owner);if(!r)return;
 if(e.tool===34){lightRun(w,r);return;}
 if(e.tool===23){if(r.run)stopRun(w,r,'exit');release(w,r);return;}
 if(e.tool===22&&Number.isFinite(e.x+e.y+e.z+e.dx+e.dz)){
  r.control=e;r.last=w.tick;
 }
}
function forward(b,side){
 const r=b.r,i=side===0||side===2?0:6,sign=side===1||side===2?-1:1;
 return [r[i]*sign,r[i+1]*sign,r[i+2]*sign];
}
function rememberMotion(r){
 const b=r.b;
 r.vx=b.vx;r.vy=b.vy;r.vz=b.vz;r.yaw=b.wy;
}
// Match the solver's reduced mass weighting for moving debris.
function crashSpeed2(b,h){
 return h.speed*h.speed*Math.min(1,4/(1+b.kg/(h.other??Infinity)));
}
function infill(n){
 return !n.pinned&&!n.loose&&!n.paving&&!n.ramp&&
  (n.kind==='wall'||n.kind==='sash'||n.kind==='glass'||n.kind==='trim'||n.kind==='patch');
}
// The solver has braked against a fixed face. Only return momentum if
// the obstruction actually moves, breaks or fits beneath the tyres.
function carImpact(s,r,h){
 const b=r.b,n=h.owner;
 if(!n||n.loose||h.speed<7||Math.abs(h.ny)>.25||b.r[4]<.8||r.checked===s.f)return false;
 r.checked=s.f;
 const normal=-(r.vx*h.nx+r.vz*h.nz),speed2=r.vx*r.vx+r.vz*r.vz;
 if(!(normal>7&&normal*normal>.39*speed2&&Number.isFinite(h.x+h.y+h.z+speed2)))return false;
 const [fx,,fz]=forward(b,r.side),speed=Math.sqrt(speed2);
 if(fx*r.vx+fz*r.vz<.8*speed)return false;
 let retain;
 if(n.kind==='road'){
  // A vertical kerb can catch even the trailing wheel. Verify the top
  // of that same piece of road before lifting over a low lip.
  const foot=b.y+b.oy-b.hy;
  if(!b.grounded||b.r[4]<.97||Math.abs(r.vy)>2||Math.abs(h.y-foot)>.22)return false;
  const top=s.field.ray(h.x-h.nx*.04,foot+.24,h.z-h.nz*.04,0,-1,0,.31,false);
  if(top?.owner!==n||top.ny<.9||top.d<.035)return false;
  b.y+=Math.max(0,.26-top.d);
  retain=.97;
 }else if(!n.pinned&&!n.pole&&!n.vessel&&(n.kind==='furniture'||n.kind==='prop')&&n.data.kg<b.kg*.42){
  // Send a light furnishing downrange now. The ordinary crush queue
  // would leave it in the way for one more step.
  const share=1.09*b.kg/(b.kg+n.data.kg);
  s.unpin(n);
  const q=s.add([{runs:n.runs,kind:n.kind,object:n.tag,seat:0,bay:-1}]);
  if(q){q.vx=r.vx*share;q.vz=r.vz*share;q.vy=Math.min(2.8,normal*.12);}
  retain=1-share*n.data.kg/b.kg;
  s.emit(3,h.x,h.y,h.z,Math.min(1.8,normal*.064),h.mat);
 }else{
  if(!infill(n)||environment.book.hardness[h.mat]>1.65)return false;
  retain=ramWall(s,r,h,normal,speed);
  if(!retain)return false;
  r.struck=s.f;
 }
 b.vx=r.vx*retain;b.vz=r.vz*retain;
 b.vy=r.vy+limit(b.vy-r.vy,-.34,.34);
 b.wx*=.14;b.wz*=.14;b.wy=r.yaw+limit(b.wy-r.yaw,-.24,.24);
 r.yielded=s.f;
 return true;
}
// Price the entire opening before committing any edit. Centre the cut
// on the path through the wall, not on the first bumper corner to hit.
function ramWall(s,r,h,normal,speed){
 const b=r.b,n=h.owner;
 const alongX=Math.abs(h.nx)>.5,axis=alongX?0:2,cross=2-axis;
 const t=((b.x-h.x)*h.nx+(b.z-h.z)*h.nz)/normal;
 const x=b.x+r.vx*t,z=b.z+r.vz*t;
 const width=(r.side%2?b.hx:b.hz)*speed/normal+.18;
 const floor=b.y+b.oy-b.hy-.12,top=b.y+b.oy+b.hy+.27;
 const seed=s.f+b.id*31,near=new Set(),cuts=[],edits=[];
 const depth=limit(normal*.021,.32,.64),span=width+.23;
 const region=box(x-span,floor,z-span,x+span,top+.22,z+span,0);
 region[axis]=cell((alongX?x:z)-depth);
 region[axis+3]=cell((alongX?x:z)+depth);
 s.field.gather(x,(floor+top)*.5,z,Math.max(span,b.hy+.45),near);
 // A small stepped edge follows the masonry courses. Never mill the
 // carriageway, columns, reinforcement or a second wall down the street.
 const bands=[];
 for(let y=region[1];y<region[4];y+=18){
  const band=region.slice();
  band[1]=y;band[4]=Math.min(region[4],y+18);
  band[cross]+=Math.floor(16*hash(y,seed,1));
  band[cross+3]-=Math.floor(16*hash(y,seed,2));
  bands.push(band);
 }
 let cells=0,work=0,contact=false;
 for(const p of near){
  if(!infill(p)||s.press.some(c=>c.n===p))continue;
  const keep=[],start=cuts.length;
  for(const a of p.runs){
   if(a[0]>=region[3]||a[3]<=region[0]||a[1]>=region[4]||a[4]<=region[1]||
      a[2]>=region[5]||a[5]<=region[2]||environment.book.hardness[a[6]]>1.65){
    keep.push(a);continue;
   }
   // Preserve the original fired faces for the renderer's brick mask.
   const core=[],stock=a.slice();
   if(!stock[11]&&(a[6]===7||a[6]===25||a[6]===26))stock[11]=a;
   subtract(stock,region,keep,core);
   const q=core[0];
   for(const band of bands){
    if(band[1]>=q[4]||band[4]<=q[1])continue;
    const row=q.slice();row[1]=Math.max(q[1],band[1]);row[4]=Math.min(q[4],band[4]);
    subtract(row,band,keep,cuts);
   }
  }
  if(cuts.length===start)continue;
  if(p===n)contact=true;
  edits.push({p,keep});
 }
 if(!contact)return false;
 for(const a of cuts){
  cells+=count(a);
  work+=mass(a)*environment.book.hardness[a[6]]*32;
 }
 const energy=.5*b.kg*normal*normal;
 if(work>energy*.82)return false;
 const at=[x,h.y,z],before=s.total;
 for(const {p,keep} of edits)s.edit(p,separate(s,p,keep,near,at,seed));
 s.total+=cells;scoreCut(s,r.owner,before);
 reconnect(s,near);
 // Emit the displaced mass from just behind the bumper, downrange.
 s.chips.emit(cuts,x+h.nx*.63,h.y,z+h.nz*.63,Math.min(13,normal*.52),seed,null,64);
 s.emit(transparent(h.mat)?14:3,...at,Math.min(2.6,normal*.085),h.mat,-h.nx,.18,-h.nz);
 return .93*Math.sqrt(1-work/energy);
}
// Smooth the voxel risers under the front axle, without providing a
// second engine. Keep support when braking to a stop or backing down.
function rampUnder(s,v,dx,dz,facing){
 if(!s.ramps?.length||(!v.ramp&&facing<=0&&!(v.control?.x>0)))return null;
 const b=v.b,alongX=v.side===0||v.side===2;
 const nose=(alongX?b.hx:b.hz)+(v.side===0?b.ox:v.side===2?-b.ox:v.side===1?-b.oz:b.oz);
 const lead=Math.max(.5,nose-.49),bottom=b.hy-b.oy;
 const pitch=-(b.r[3]*dx+b.r[5]*dz);
 const reach=lead*b.r[4]+bottom*pitch;
 const x=b.x+dx*reach,z=b.z+dz*reach;
 for(const n of s.ramps){
  const r=n.ramp;
  if(n.loose||!n.count||!r)continue;
  const align=dx*r.fx+dz*r.fz;
  if(align<=.35)continue;
  const u=(x-r.x)*r.fx+(z-r.z)*r.fz,lateral=(x-r.x)*r.rx+(z-r.z)*r.rz;
  // At boost the front axle can cross three risers in one step. Seat
  // it before that sweep, then climb only the part above the toe.
  const travel=(b.vx*r.fx+b.vz*r.fz)/60;
  // At the lip the front wheels can overhang until the centre passes.
  if(u< -Math.max(.2,travel)||u>r.L+reach*align||Math.abs(lateral)>r.W*.5)continue;
  // The centre of mass is measured in the original drawing, which
  // may have been parked above street level. Use the tyre clearance.
  const slope=r.H/r.L,deck=r.y+Math.max(0,u)*slope+bottom*b.r[4]-lead*pitch+.115;
  if(Math.abs(b.y-deck)>.38)continue;
  // A cut or a pre-existing obstacle can leave the nominal ramp empty.
  const probe=limit(u,.28,r.L-.28);
  if(s.field.at(x+(probe-u)*r.fx,r.y+probe*slope-.07,z+(probe-u)*r.fz)?.owner!==n)continue;
  b.y=Math.max(b.y,deck);
  // Pitch and bank towards the actual deck normal as the rear axle
  // follows the front. Rotation already lifts part of the nose.
  const incline=slope/Math.sqrt(1+slope*slope)*limit((u+.2)/(2*lead),0,1);
  b.wx=limit((-r.fz*incline-b.r[5])*12,-1.6,1.6);
  b.wz=limit((r.fx*incline+b.r[3])*12,-1.6,1.6);
  const rise=(b.wz*dx-b.wx*dz)*lead*b.r[4];
  const support=v.ramp?.deck===r?v.ramp:{deck:r};
  support.grade=slope*align;support.rise=rise;support.front=u<=r.L;
  support.contact=u<0&&travel>0?Math.max(0,1+u/travel):1;
  return support;
 }
 return null;
}
function wheels(w,v,speedLimit=0){
 const b=v.b,s=w.solver,c=v.control;
 if(!v.run&&s.f-v.last>169){release(w,v);return;}
 if(b.sleep){if(!c||!c.x)return;wake(b);s.moves.awake++;}
 if(b.r[4]<.42)return;
 // Look one step ahead of the tyres, including a boosted van's longer
 // travel per tick. Spend suspension travel only once, directly above
 // a road. Hitting a roof or falling off the far side stays physical.
 if(v.landing){
  if(b.grounded||b.vy< -17||b.impact>2)v.landing=false;
  else if(b.vy< -5&&b.r[4]>.975){
   const hit=s.field.ray(b.x,b.y,b.z,0,-1,0,b.hy-b.oy+.13-b.vy/60,false);
   if(hit?.owner?.kind==='road'&&hit.ny>.9){
    b.vy=Math.max(-6.45,b.vy*.66);
    b.wx*=.38;b.wz*=.38;
    v.landing=false;
   }
  }
 }
 const axis=v.side%2?6:0,hx=b.r[axis],hz=b.r[axis+2],norm=Math.sqrt(hx*hx+hz*hz);
 if(!(norm>.001))return;
 const sign=(v.side===1||v.side===2?-1:1)/norm,dx=hx*sign,dz=hz*sign;
 const throttle=limit(c?.x||0,-1,1),brake=c?.y>0;
 const facing=b.vx*dx+b.vz*dz;
 const target=brake?0:throttle*(throttle>0?(speedLimit||(c.alt?46:28)):12);
 const grip=brake?.138:.294;
 let slide=-b.vx*dz+b.vz*dx;
 // Coasting carries a run-up across a brief throttle release. The
 // brake and an explicit reversal still bite immediately.
 const coast=!speedLimit&&!throttle&&!brake;
 const drive=speedLimit?.242:c?.alt?.381:.227+.061*limit(1-Math.abs(facing)/14,0,1);
 const delta=coast?limit(-facing,-.058,.058):limit(target-facing,-(brake?.513:.268),brake?.513:drive);
 const previous=v.ramp;
 const ramp=v.ramp=rampUnder(s,v,dx,dz,facing);
 // Roll off the lip ballistically. The road's brief grace over small
 // bumps must not keep accelerating or braking a vehicle in flight.
 if(ramp){v.groundHold=0;v.landing=false;}
 else if(b.grounded)v.groundHold=6;
 else if(v.groundHold>0)v.groundHold--;
 if(!ramp&&!v.groundHold){
  if(previous&&!previous.front&&b.vy>0){
   // Set the angular velocity once at takeoff. The tyres should
   // come back level near the height where the approach started.
   const g=environment.book.gravity;
   const rate=g/(b.vy+Math.sqrt(b.vy*b.vy+2*g*previous.deck.H));
   b.wx=-b.r[5]*rate;b.wz=b.r[3]*rate;
   v.landing=true;
  }
  // Trim yaw in flight without steering the centre of mass. No tyre
  // grip, engine thrust or brake force until there is support again.
  if(v.landing&&!v.run)b.wy+=limit(-.44*limit(c?.z||0,-1,1)-b.wy,-.048,.048);
  v.slide=0;
  return;
 }
 let speed=facing+delta;
 if(ramp){
  // Redirect the approach speed along the incline once. Each step of
  // the climb also spends energy against gravity, including on boost.
  const {grade,front,deck}=ramp,flat=1/Math.sqrt(1+grade*grade);
  // The rear axle can still drive as the front passes the lip.
  const traction=front||delta<0?1:.5;
  speed=(previous?.deck===deck?facing:facing*flat)+delta*flat*traction;
  if(speed>0)speed=Math.max(0,speed-environment.book.gravity/60*grade*flat*flat);
 }
 slide*=1-grip;
 const heavy=b.kg>3500?.82:1;
 const steer=limit(c?.z||0,-1,1)*limit(facing*.24,-1,1)*limit((2.44-Math.abs(facing)*.039)*heavy,.85,2.34);
 b.wy+=limit(-steer-b.wy,-.217,.217);
 b.vx=dx*speed-dz*slide;b.vz=dz*speed+dx*slide;
 if(ramp){
  const r=ramp.deck;
  b.vy=(b.vx*r.fx+b.vz*r.fz)*r.H/r.L*ramp.contact-ramp.rise;
 }
 v.slide=Math.abs(slide);
}
// The driver sees a flash in front of the windscreen. Leave room for
// reaction time, a full stop on wet pavement, and the length of the hood.
// When already alongside the blast it is safer to clear the intersection.
function hazard(s,r){
 const b=r.b,v=r.caution?.speed??r.speed;
 for(let i=s.effectStart;i<s.effects.length;i++){
  const e=s.effects[i];
  if(e.k!==1&&e.k!==21)continue;
  const ahead=(e.x-b.x)*r.direction;
  if(ahead<3.8||ahead>39)continue;
  const cross=(e.z-b.z)**2+(e.y-1.19)**2;
  if(cross>Math.min(16,8+e.p*3.2)**2)continue;
  const delay=13+r.seat%6+Math.ceil(Math.sqrt(ahead*ahead+cross)*60/343);
  if(ahead<3.8+v*(delay/60+v/15.68))continue;
  const begin=s.f+delay;
  if(!r.caution||s.f>=r.caution.until){
   r.caution={speed:v,begin,until:begin+Math.ceil(v*60/7.84)+63+r.seat%13};
  }else r.caution.until=Math.max(r.caution.until,s.f+87);
 }
}
function approach(w,r,cruise){
 const s=w.solver,b=r.b;
 if(s.effects.length>s.effectStart)hazard(s,r);
 // Watch the car ahead too. A follower can be outside the flash's
 // range. It must still see the lead car's brake lamps in its lane.
 if(!r.caution){
  for(const lead of w.state.patrol.cars){
   if(!lead.caution||lead.direction!==r.direction||lead===r||!available(lead,s))continue;
   const gap=(lead.b.x-b.x)*r.direction;
   if(gap>5&&gap<37&&Math.abs(lead.b.z-b.z)<1.9&&s.f>=lead.caution.begin){
    r.caution={speed:cruise,begin:s.f+13,until:lead.caution.until+38};break;
   }
  }
 }
 const c=r.caution;
 if(!c)return cruise;
 if(s.f<c.begin)return Math.min(cruise,c.speed);
 if(s.f<c.until){
  c.speed=Math.max(0,c.speed-7.84/60);r.braking=true;
 }else{
  // Probe only at pull-away, never per frame. A blocked lane leaves
  // the car at rest, still physically present and available to take.
  if(!c.speed){
   for(const y of [.23,.63])for(const offset of [0,-.69,.69,-.36,.36]){
    const hit=w.ray([b.x+2.67*r.direction,y,b.z+offset],[r.direction,0,0],11);
    if(!hit||hit.body===b||hit.body&&hit.body.kg<8)continue;
    if(c.tried){r.stopped=true;r.caution=null;}
    else{c.tried=true;c.until=s.f+92;r.braking=true;}
    return 0;
   }
   if(b.sleep){wake(b);s.moves.awake++;}
  }
  c.speed+=3.12/60;
  if(c.speed>=cruise)r.caution=null;
 }
 return Math.min(cruise,c.speed);
}
export function roadStep(w){
 const q=w.state.patrol,s=w.solver;
 if(q.run?.stop)watchRun(w,q.run);
 if(!q.started&&!q.rides.size)return;
 q.moving=0;
 for(const r of q.cars){
  if(r.stopped)continue;
  const b=r.b;
  if(r.run){
   if(landRun(w,r,!available(r,s))){release(w,r);continue;}
   driveRun(w,r,wheels);continue;
  }
  if(r.dozer){
   if(!available(r,s)||s.f-r.last>169||b.r[4]<.39||!inBounds(b)){release(w,r);continue;}
   const [dx,,dz]=forward(b,r.side);tracks(w,r,dx,dz);continue;
  }
  const area=s.site.playArea;
  const out=area?(b.x<area[0]||b.x>area[3]||b.z<area[2]||b.z>area[5]||b.y<area[1]-4):(Math.abs(b.x)>60||b.z< -61||b.z>101);
  if(!available(r,s)||out){release(w,r);continue;}
  if(r.owner){
   const h=b.hit,n=h?.owner;
   // The general impact callback is rate-limited. A second facade
   // within that interval still gets its own measured contact.
   const yielded=r.yielded===s.f||h&&h.speed>7&&carImpact(s,r,h);
   if(!yielded&&n&&!n.pinned&&!n.loose&&n.kind!=='road'&&n.kind!=='patch'&&h.speed>4.2&&Math.abs(h.ny)<.65){
    const work=.5*h.speed*Math.min(h.pressure||b.kg*h.speed,b.kg*h.speed);
    if(work>3800&&!s.press.some(c=>c.n===n)){
     // A stopped bumper leaves a broad dent. Let the solver price its
     // depth from the actual impulse and the target's bearing strength.
     const radius=Math.min(.62,(r.side%2?b.hx:b.hz)*.46);
     const before=s.total;
     s.blast(h.x,h.y,h.z,radius,4,s.f+b.id*31,null,[-h.nx,-h.ny,-h.nz],{owner:n,size:radius,work});
     scoreCut(s,r.owner,before);
    }
   }
   if(!yielded&&b.impact>22&&h&&n?.kind!=='road'&&n?.kind!=='patch'&&Math.abs(h.ny)<.45&&crashSpeed2(b,h)>22*22){
    q.incident={x:b.x,y:b.y,z:b.z,speed:b.impact,name:r.name,tick:s.f};
    const seed=64331+s.f;
    s.bombs.push({at:s.f+9,seed,x:b.x,y:b.y+.16,z:b.z,r:2.11,type:0,ignite:true});
    release(w,r);continue;
   }
   wheels(w,r);rememberMotion(r);continue;
  }
  if(b.impact>5.17&&b.hit&&(b.hit.owner?.kind!=='road'||Math.abs(b.hit.ny)<.75)){
   q.incident={x:b.x,y:b.y,z:b.z,speed:b.impact,name:r.name,tick:s.f};
   if(b.impact>14.5){
    const seed=64331+s.f;
    s.bombs.push({at:s.f+9,seed,x:b.x,y:b.y+.16,z:b.z,r:2.11,type:0,ignite:true});
   }
   release(w,r);continue;
  }
  if(b.sleep&&!r.caution){r.stopped=true;continue;}
  if(r.direction){
   const left=(r.goal-b.x)*r.direction;
   if(left<.24||Math.abs(b.z-r.lane)>.25||b.y>r.bottom+.29||b.r[4]<.87){
    r.stopped=true;b.vx*=.16;continue;
   }
   const cruise=Math.min(r.speed,Math.sqrt(14*left));
   r.braking=cruise<r.speed;
   b.vx=approach(w,r,cruise)*r.direction;
   if(r.stopped)continue;
   if(b.sleep){q.moving++;continue;}
   b.vz=limit((r.lane-b.z)*4,-.58,.58);
   b.wx*=.51;b.wy*=.51;b.wz*=.51;
   if(Math.abs(b.y-r.bottom)<.09)b.vy=9.81/60+(r.bottom-b.y)*3.6;
   q.moving++;
  }
 }
}
export function trafficStatus(w){
 const p=w.state.patrol,list=[];
 // The queue is stable across playback and late arrivals. Keep each
 // driver on the original vehicle only, never on a reclaimed body ID,
 // a severed shell, a parked car or a seat taken over by a player.
 const seats=[];
 for(let j=0;j<p.queue.length;j++){
  const q=p.queue[j];
  if(q.slot==null||q.slot<0||q.slot>=32)continue;
  if(!p.started){
   if(!q.n.loose&&!q.n.stamp)seats.push(q.slot,0,j);
   continue;
  }
  const r=p.cars.find(v=>v.seat===q.slot);
  if(!r||!r.direction||!r.release||r.owner||r.integrity!==r.b.kg||!available(r,w.solver))continue;
  if(r.b.r[4]>.85)seats.push(q.slot,r.b.id,j);
 }
 let brakes=0;
 for(const r of p.cars){
  if(!r.owner&&r.stopped&&r.name!=='Patrol')continue;
  const b=r.b;
  if(w.solver.moves.bodies.get(b.id)!==b)continue;
  // An occupied Miami convertible uses the original car's inclined
  // steering wheel and seat. Never keep a figure on a parked shell,
  // a detached fragment or a new vehicle that recycled its body id.
  const convertible=!!(r.owner&&r.n?.coach?.model?.open);
  const braking=r.owner?r.control?.y>0:r.braking;
  if(!r.stopped&&b.kg===r.integrity&&(braking||convertible)){
   const slot=r.seat??w.state.parking?.cars.find(c=>c.n===r.n)?.slot;
   if(slot>=0&&slot<32){
    if(braking)brakes|=1<<slot;
    if(convertible&&b.fieldOwner==null)seats.push(slot,b.id,slot%3);
   }
  }
  const [dx,dy,dz]=forward(b,r.side);
  const alongX=r.side===0||r.side===2;
  const halfL=alongX?b.hx:b.hz,halfW=alongX?b.hz:b.hx,halfH=b.hy;
  list.push({id:b.id,name:r.name,...(r.dozer?{dozer:true,armour:b.plating,power:!!r.power,contact:w.tick-(r.struck??-99)<10,ram:Math.max(0,64-w.tick+(r.pulse??-100))}:{}),owner:r.owner||0,x:b.x,y:b.y,z:b.z,dx,dy,dz,vx:b.vx,vy:b.vy,vz:b.vz,
   breach:!r.dozer&&r.struck>0&&w.tick-r.struck<10?r.struck:0,
   halfL,halfW,halfH,roof:b.oy+b.hy,speed:length(b.vx,b.vy,b.vz),slip:r.slide||0,lit:r.name==='Patrol'&&!r.stopped});
 }
 const parks=[];
 for(const r of p.cars){
  if(r.owner||!r.stopped||r.dozer||!available(r,w.solver))continue;
  parks.push(r.b.x,r.b.y,r.b.z);
 }
 if(w.state.cars)for(const n of w.state.cars){
  if(n.loose||n.stamp>0||n.stream||n.data.kg<610)continue;
  parks.push(n.data.x,n.data.y,n.data.z);
 }
 if(w.state.traffic)for(const tr of w.state.traffic){
  const b=tr.b;
  if(!b||w.solver.moves.bodies.get(b.id)!==b||b.fieldOwner!=null)continue;
  parks.push(b.x,b.y,b.z);
 }
 const car=w.solver.site.interceptor;
 return {...(brakes?{brakes:brakes>>>0}:{}),...(seats.length?{seats}:{}),...(parks.length?{parks}:{}),parked:!!(car&&!car.loose&&!car.stamp&&!p.run),...(p.run?{run:runStatus(w)}:{}),started:p.started,vehicles:list,incident:p.incident,moving:p.moving};
}
