import {credit} from './rounds.js';
// A field pulls a real part out of the world. Hold it against a spring,
// turn to line up the shot, then spend the stored energy on release.
// The handle belongs to a player's input stream, not to a recycled id.
import {slingFire,slingHit,unclip} from './satchels.js';
import {steady,places,hook,stamp,spread,group} from './salvo.js';
import {deliver} from './freight.js';
import {carve} from '../solid/lattice.js';
import {U,S,properties} from '../solid/runs.js';
import {length,limit} from '../solid/matter.js';
import {trace} from '../solid/tools.js';
import {wake,impulse} from '../solid/motion.js';
import {shoulder,flexMast} from '../solid/bending.js';
import {environment} from '../solid/conditions.js';
import {logPositive,cubeRoot} from '../solid/scalar.js';
import {grasp,lever,turn,cradle} from './fieldPoint.js';
import {reconnect,separate} from '../solid/joints.js';
const whole=new Set(['vehicle','prop','furniture','awning','fixture','tank','rim','trim','cargo','safe','barrel']);
const label={prop:'Street furniture',vehicle:'Car',columnLight:'Light pole',mast:'Light pole',tree:'Tree',tank:'Water tank',wall:'Masonry',post:'Column',beam:'Beam',slab:'Floor',furniture:'Furniture',road:'Pavement',sash:'Window',trim:'Cladding',glass:'Window',awning:'Awning',fixture:'Fixture'};
const position=b=>[b.x,b.y,b.z];
const valid=(s,b)=>s.moves.byID[b.id]===b;
function free(s,n){
 const u={runs:n.runs,kind:n.kind,bay:n.bay,seat:n.seat,vessel:n.vessel,object:n.tag};
 s.unpin(n);
 const b=s.add([u]);if(!b)return;
 b.vehicle=n.kind==='vehicle';
 if(n.vessel)n.vessel.carrier=b;
 return b;
}
function tear(s,n,at,seed){
 const r=n.kind==='road'?1.04:n.kind==='post'?.84:1.24;
 const result=carve(n.runs,at,r,seed,1,2);
 if(!result.cells)return;
 const mass=properties(result.cut);
 const near=new Set();
 s.field.gather(...at,r+.12,near);
 // The largest remnant of a shaft can be above the grab. Keep only
 // its rooted foot fixed and let the head follow the floor it supports.
 let keep=result.keep;
 // A severed head or a fixture left hanging by the cut may need the
 // final slot. In a packed scene make the held part first. Preserve
 // the normal allocation order when every fragment can be tracked.
 const piece=[{runs:result.cut,kind:'rubble',seat:0,bay:-1}];
 const packed=s.moves.availableBodies<=near.size+keep.length;
 const held=packed?s.moves.add(piece):null;
 if(packed&&!held)return;
 if(!n.pinned)keep=n.kind==='post'||n.kind==='mast'||n.kind==='tree'?
  s.upright(n,keep,at,seed):separate(s,n,keep,near,at,seed);
 s.edit(n,keep);s.total+=result.cells;s.fallen+=result.cells;s.detachedKg+=mass.kg;
 s.chips.wake(...at,r,1);
 reconnect(s,near);
 s.emit(3,...at,.61,mass.mat);
 return held||s.add(piece);
}
// Z can fetch a car while the sight stays on the intended landing.
// A wall, a passing lorry, or another player's grip can deny the lift.
// Direct fire still picks exactly the stock under the cursor.
function hail(w,e){
 const {ox,oy,oz,dx,dy,dz}=e,s=w.solver,a=w.state;
 let choice=null,best=Infinity;
 function offer(n,b,name){
  const t=b||n.data;
  if(t.kg>22500||t.kg<220||b&&(b.fieldOwner!=null||!valid(s,b)||b.stack||b.part||b.trainHull))return;
  const x=t.x-ox,y=t.y-oy,z=t.z-oz,d=length(x,y,z);
  if(d<1.14||d>24)return;
  const forward=(dx*x+dy*y+dz*z)/d;
  if(forward<.24)return;
  const score=d*(1.29-.56*forward)+(name==='Yellow cab'?0:2.81);
  if(score>=best)return;
  const h=trace(s,ox,oy,oz,x/d,y/d,z/d,d+1.8);
  if(!h||(b?h.body!==b:h.owner!==n))return;
  best=score;choice=h;
 }
 for(const n of a.cars)if(!n.loose&&!n.drive.truck)offer(n,null,n.tag);
 for(const r of a.patrol?.cars||[])if(!r.owner&&!r.run&&r.b?.vehicle)offer(null,r.b,r.name);
 for(const r of a.traffic||[])if(r.b?.vehicle)offer(null,r.b,r.b.units?.[0]?.object);
 return choice;
}
// Aim assistance only draws from a visible, unoccupied vehicle near
// the cursor. The player can pick up a wall directly between two cars.
function acquire(w,e,wing=false){
 const s=w.solver,a=w.state;
 const {dx,dy,dz,ox,oy,oz,seed}=e;
 const gravity=e.mat===81||e.mat===82;
 const h=e.alt?hail(w,e):trace(s,ox,oy,oz,dx,dy,dz,e.mat===82?24:57);
 if(e.alt&&!h)return;
 let n=h?.owner,body=h?.body,d=gravity?(h?.d??57):(h?.d||57);
 let best=gravity||n?.drive||body?0:.111;
 for(const car of a.cars){
  if(car.loose||best===0)continue;
  const p=car.data,x=p.x-ox,y=p.y-oy,z=p.z-oz,D=length(x,y,z);
  if(D>Math.min(28,d+1.64)||D<1)continue;
  const score=1-(x*dx+y*dy+z*dz)/D;
  if(score<0||score>best)continue;
  const cross=x*dz-z*dx;
  if(Math.abs(cross)>1.86+.041*D||y/D-dy<-.395||y/D-dy>.28)continue;
  const test=s.field.ray(ox,oy,oz,x/D,y/D,z/D,D+.27,false);
  if(test&&test.owner!==car)continue;
  n=car;body=null;best=score;
 }
 let name='Rubble',fuel=false,tag='';
 if(body){
  if(body.vehicle&&a.patrol?.cars?.some(r=>r.b===body&&r.owner))return;
  if(body.stack||body.kg>26500&&!body.onRail&&!body.trainHull||body.part||body.fieldOwner!=null)return;
  name=body.units[0].object||label[body.units[0].kind]||name;
  fuel=body.vehicle&&body.runs.some(r=>r[6]===17);
 }else if(n&&!n.loose){
  // A grab needs a carrier. Without one, leave the stock in the
  // wall and the car on its tires. Loose objects above need no slot.
  if(s.moves.availableBodies===0)return;
  const at=[ox+dx*d,oy+dy*d,oz+dz*d];
  name=n.tag||label[n.kind]||'Masonry';tag=n.prize||'';
  fuel=!!n.drive&&n.runs.some(r=>r[6]===17);
  const wholeKind=whole.has(n.kind)||n.kind==='mast'&&!n.pole&&n.bounds[4]-n.bounds[1]<U*4;
  const take=!n.pinned&&wholeKind&&n.data.kg<22500&&n.bounds[3]-n.bounds[0]<U*10&&n.bounds[5]-n.bounds[2]<U*10;
  if(gravity&&n.pole&&at[1]>shoulder(n.pole)+.07)body=flexMast(s,n);
  if(!body)body=take?free(s,n):tear(s,n,at,seed);
 }
 if(!body)return;
 if(body.sleep){wake(body);s.moves.awake++;}
 body.fieldOwner=e.owner;
 const g={body,name,fuel,tag,seed,gravity,owner:e.owner,grip:e,touched:s.f,start:s.f,throw:null};
 if(gravity&&!e.alt&&h){
  g.point=grasp(body,e,d);
  if(body.bolts?.pole?.flexing)g.anchor=d-(e.x||0);
 }
 if(!wing){
  if(e.alt&&e.mat===27&&body.vehicle){
   g.unit=group(e.owner,s.f);g.slot=0;g.unit.weight=body.kg;
  }
  a.hands.set(e.owner,g);
 }
 s.emit(26,body.x,body.y,body.z,Math.min(2.4,body.radius),body.mat);
 return g;
}
function direction(e){
 const l=length(e.dx,e.dy,e.dz);
 if(l<.98||l>1.02||!Number.isFinite(l))return false;
 return Number.isFinite(e.ox+e.oy+e.oz)&&Math.abs(e.ox)<410&&Math.abs(e.oy)<410&&Math.abs(e.oz)<410;
}
export function magnet(w,e){
 if(!direction(e))return;
 const hands=w.state.hands,g=hands.get(e.owner);
 if(e.tool===10){
  if(!g){
   const picked=acquire(w,e);
   if(picked&&e.mat===82){
    picked.throw=e;picked.punt=true;fire(w,picked);hands.delete(e.owner);
   }
  }
  return;
 }
 if(!g)return;
 g.touched=w.tick;
 if(e.tool===11){g.grip=e;g.revision=-1;return;}
 if(e.alt){releaseRack(g);unclip(w,g);hands.delete(g.owner);g.body.fieldOwner=null;}
 else g.throw=e;
}
function fire(w,g){
 const s=w.solver,b=g.body,e=g.throw;
 const {ox,oy,oz,dx,dy,dz}=e,age=s.f-g.start;
 const h=s.field.ray(ox,oy,oz,dx,dy,dz,130,true),d=h?Math.max(5.6,h.d):95;
 const x=(g.mark?g.mark[0]:ox+dx*d)-b.x,y=(g.mark?g.mark[1]:oy+dy*d)-b.y,z=(g.mark?g.mark[2]:oz+dz*d)-b.z;
 if(g.count){
  g.count.shots++;
  g.count.last=s.f;
 }
 const L=Math.max(.65,length(x,y,z));
 const charge=Math.min(1,age/49);
 const speed=g.gravity?limit((g.punt?48:64+charge*11)-3.1*logPositive(Math.max(1,b.kg/500))/Math.LN2,29,75):limit(38+charge*18-2.1*Math.log2(Math.max(1,b.kg/1200)),22,56);
 if(g.gravity){
  if(g.point){
   lever(g.point,b);
   turn(g.point,b,dx*speed-b.vx,dy*speed-b.vy,dz*speed-b.vz,.21,4.6);
  }
  b.vx=dx*speed;b.vy=dy*speed+(g.punt?3.4:1.35);b.vz=dz*speed;
 }else{
  const inv=speed/L;
  b.vx=x*inv;b.vy=y*inv+Math.min(6,4.905*L/speed);b.vz=z*inv;
  const roll=(g.seed&1?1:-1)*(.9+charge*1.47)/Math.max(.61,b.gyration);
  b.wx=dz*roll;b.wy=.551*roll;b.wz=-dx*roll;
 }
 b.fieldOwner=null;b.sleep=false;
 g.launched=s.f;g.speed=speed;g.socket=[b.x+x,b.y+y,b.z+z];g.at=position(b);g.heading=[x/L,y/L,z/L];g.charge=charge;
 if(g.gravity)g.heading=[dx,dy,dz];
 if(g.pack)slingFire(g,s);
 w.state.shells.push(g);
 s.emit(27,b.x,b.y,b.z,.52+charge*.67,b.mat,dx,dy,dz);
}
function releaseRack(g){
 if(!g.unit)return;
 for(const u of g.unit.waiting)if(u.body.fieldOwner===g.owner)u.body.fieldOwner=null;
 g.unit.waiting.length=0;
}
// A gripped fixture can fight the field. Pull where the ray struck at
// the original distance, so aiming at a lamp does not yank its base out.
// At failure the same body flows into the ordinary carry spring.
function pullMember(g,b,e){
 const p=g.point,d=limit(g.anchor+(e.x||0),.35,60);
 lever(p,b);
 const u=73*(e.ox+e.dx*d-b.x-p.x)-11*(b.vx+b.wy*p.z-b.wz*p.y);
 const v=73*(e.oy+e.dy*d-b.y-p.y)-11*(b.vy+b.wz*p.x-b.wx*p.z);
 const w=73*(e.oz+e.dz*d-b.z-p.z)-11*(b.vz+b.wx*p.y-b.wy*p.x);
 const a=Math.min(1,64/Math.sqrt(.001+u*u+v*v+w*w));
 impulse(b,p.x,p.y,p.z,a*u,a*v,a*w);
}
function lift(s,g,e){
 const b=g.body,age=s.f-g.start;
 if(g.anchor!=null&&b.bolts?.pole?.flexing){pullMember(g,b,e);return;}
 // Single lifts stay a little to the side. With more than one car the
 // springs have individual sockets, including their height and depth.
 const {ox,oy,oz,dx,dy,dz}=e;
 let x,y,z;
 if(g.gravity){
  const d=Math.max(b.radius+2.2,limit(e.x||4,4,11));
  // The field checks static stock. A new aim, a change in the load
  // or any edit under the ray invalidates the previous clearance.
  let aim=g.clearance;
  if(g.revision!==s.field.revision||g.radius!==b.radius){
   const stop=s.field.ray(ox,oy,oz,dx,dy,dz,d+b.radius);
   aim=stop?Math.min(d,Math.max(b.radius+1.1,stop.d-b.radius-.28)):d;
   g.revision=s.field.revision;g.radius=b.radius;g.clearance=aim;
  }
  x=ox+dx*aim-b.x;y=oy+dy*aim+.11-b.y;z=oz+dz*aim-b.z;
  const p=g.point;
  if(p){
   lever(p,b);
   // Split the damped spring between the grasp and the broad field.
   // Keep the original forward clearance on a near-side grab.
   const along=p.x*dx+p.y*dy+p.z*dz;
   x-=.52*(p.x-dx*along);y-=.52*(p.y-dy*along);z-=.52*(p.z-dz*along);
  }
 }else if(g.slot!=null){
  const p=hook(e,g.slot);
  x=p[0]-b.x;y=p[1]-b.y;z=p[2]-b.z;
 }else{
  const side=Math.min(3.8,.72+b.radius*.727)*(g.sideScale??1),d=3.34+b.radius*1.38;
  const inv=1/Math.max(.2,Math.sqrt(dx*dx+dz*dz));
  x=ox+dx*d-dz*side*inv-b.x;y=oy+Math.max(-.18,dy*d)+.407+.22*b.radius-b.y;
  z=oz+dz*d+dx*side*inv-b.z;
 }
 let k=Math.min(g.gravity?13:9.8,(g.gravity?46:32)/Math.max(.1,length(x,y,z)));
 if(age<8)k*=.37+age*.067;
 const t=age/60;
 const boost=g.slot!=null&&age<16?9*(1-age/16):0;
 const lift=g.gravity?0:age<16?Math.min(7,1.55+b.radius*2.38)*(1-age/16):0;
 const vx=b.vx,vy=b.vy,vz=b.vz;
 b.vx=b.vx*.674+x*k*.326;
 // Counter the weight applied this tick. Movement at the grip now
 // comes from changes in the player's aim and the swinging load.
 b.vy=b.vy*.674+(g.gravity?y*k*.326+environment.book.gravity/60:(y*k+lift+boost+.49+.253*Math.sin(t*7))*.326);
 b.vz=b.vz*.674+z*k*.326;
 if(g.gravity){
  b.wx*=.91;b.wy*=.91;b.wz*=.91;
  if(g.point){cradle(g.point,b);turn(g.point,b,b.vx-vx,b.vy-vy,b.vz-vz,.52,2.65);}
 }
 else if(g.slot!=null)steady(g,e,age);
 else{
 b.wx=b.wx*.847+dz*(.31*Math.cos(t*5)+.135)*.141;
 b.wy=b.wy*.887+.026*Math.sin(t*2.8+.76);
 b.wz=b.wz*.847-dx*(.31*Math.cos(t*5)+.135)*.141;
 }
 if(b.sleep){wake(b);s.moves.awake++;}
}
function gather(w,g){
 const u=g.unit,s=w.solver,v=u.waiting;
 for(let i=v.length-1;i>=0;i--){
  const b=v[i].body;
  if(valid(s,b)&&b.fieldOwner===g.owner)continue;
  v.splice(i,1);if(b.fieldOwner===g.owner)b.fieldOwner=null;
 }
 // Each pickup is a fresh sight line. A taxi previously blocking
 // the view can rise off the street and reveal the next one.
 if(!g.throw&&s.f>=u.next&&u.slots<places){
  u.next=s.f+12;
  const peer=acquire(w,{...g.grip,owner:g.owner,alt:true,seed:stamp(g.seed,u.slots)},true);
  if(peer){
   peer.slot=u.slots++;v.push(peer);
  }
 }
 u.weight=g.body.kg;
 for(const h of v){u.weight+=h.body.kg;lift(s,h,g.grip);}
}
function letGo(w,g){
 const u=g.unit,s=w.solver,e=g.throw;
 const h=s.field.ray(e.ox,e.oy,e.oz,e.dx,e.dy,e.dz,130,true);
 const d=h?Math.max(5.6,h.d):95;
 const q={id:g.seed,hits:0,owner:g.owner,shots:0,last:s.f,total:1+u.waiting.length,weight:u.weight,energy:0,hotel:0};
 g.mark=spread(e,d,0);g.count=q;
 let index=0;
 // Clear the high outside lane before firing the car beneath it.
 // A car can still be lost to traffic, stray rockets, or a low arch.
 const order=[0,4,2,1,3];
 for(const r of u.waiting.sort((a,b)=>order[a.slot]-order[b.slot])){
  r.grip=r.throw=e;r.count=q;r.mark=spread(e,d,r.slot);
  r.clear=Math.max(s.f+13*++index,r.start+22);
  w.state.followers.push(r);
 }
 u.waiting.length=0;g.unit=null;
}
export function moveLoad(w){
 const a=w.state,s=w.solver;
 for(let i=0;i<(a.followers?.length||0);){
  const r=a.followers[i],b=r.body;
  if(!valid(s,b)||b.fieldOwner!==r.owner){
   if(b.fieldOwner===r.owner)b.fieldOwner=null;
   a.followers.splice(i,1);continue;
  }
  if(s.f>=r.clear){fire(w,r);a.followers.splice(i,1);}
  else{lift(s,r,r.grip);i++;}
 }
 for(const [id,g] of a.hands){
  const b=g.body,e=g.grip;
  if(!valid(s,b)||s.f-g.touched>95){
   releaseRack(g);unclip(w,g);a.hands.delete(id);b.fieldOwner=null;continue;
  }
  const age=s.f-g.start;
  if(g.unit)gather(w,g);
  if(g.throw&&age>=(g.gravity?1:20)){
   if(g.unit)letGo(w,g);
   fire(w,g);a.hands.delete(id);continue;
  }
  lift(s,g,e);
 }
 for(let i=a.shells.length-1;i>=0;i--){
  const g=a.shells[i],b=g.body,h=b.hit;
  if(g.hoist){
   // A glancing tap against a light fitting is still a live throw.
   if(h&&h.speed>5.4&&s.f>g.launched&&(h.owner||h.other>20)&&
      h.speed*h.pressure>Math.max(840,g.mass*1.46)){
    const d=length(h.x-g.at[0],h.y-g.at[1],h.z-g.at[2]);
    const site=h.owner?.frame?.name||h.owner?.tag||label[h.owner?.kind]||'Impact';
    a.last=deliver(w,g,h,site,d);
    a.shells.splice(i,1);
   }else if(!valid(s,b)||b.fieldOwner!=null||s.f>g.launched+420||b.sleep)a.shells.splice(i,1);
   continue;
  }
  if(h&&h.speed>5.4&&s.f>g.launched){
   // The contact normal reports the speed BEFORE the impulse. A fast
   // cab can shear a light pole and still keep nearly all its speed.
   // Only let breakaway stock and much lighter flying parts pass.
   if((h.owner?.pole||!h.owner&&h.other<b.kg*.22)&&valid(s,b)&&!b.sleep&&
      b.vx*g.heading[0]+b.vy*g.heading[1]+b.vz*g.heading[2]>g.speed*.72)continue;
   const r=limit(.79+.86*(g.gravity?cubeRoot(b.kg/700):Math.cbrt(b.kg/700))*(.72+.46*g.charge)+.28*(+g.fuel),.9,3.25);
   const at=[h.x,h.y,h.z],d=length(h.x-g.at[0],h.y-g.at[1],h.z-g.at[2]);
   const source=h.owner?.frame?.name||h.owner?.tag||label[h.owner?.kind]||'Impact';
   const seed=(g.seed^0x4981ac31)>>>0;
   const before=s.total;
   if(g.pack)slingHit(g,s,h);
   if(!b.strongbox)s.blast(...at,r,0,seed,null,g.heading);
   // Thrown loads hit after the input action has finished. Credit the
   // material removed by this impact, including each car in a salvo.
   credit(s,g.owner,before);
   if(g.fuel)s.ignite(...at,r*1.12,seed);
   s.emit(28,...at,r,b.mat,...g.heading);
   a.hits++;a.last={name:g.name,kg:b.kg,d,speed:h.speed,site:source,at,i:a.hits,owner:g.owner,seed:g.seed};
   if(g.name==='Yellow cab'&&source==='Meridian Hotel')a.cab=true;
   if(g.count){
    const q=g.count;
    q.hits++;q.energy+=b.kg*h.speed*h.speed*.5;
    if(source==='Meridian Hotel')q.hotel++;
    a.last.volley={id:q.id,hits:q.hits,total:q.total,kg:q.weight,energy:q.energy,hotel:q.hotel};
   }
   a.shells.splice(i,1);
  }else if(!valid(s,b)||s.f>g.launched+230)a.shells.splice(i,1);
 }
}
// At the points of highest curvature the ionisation becomes visible.
// Find actual extremal corners of the held stock once, rather than
// wrapping an imaginary sphere around its centre every frame.
function contacts(g){
 const stock=g.body.runs;
 if(g.corners&&g.stock===stock&&g.weight===g.body.kg)return g.corners;
 const points=[];
 for(let i=0;i<8;i++){
  const x=(i&1)?3:0,y=(i&2)?4:1,z=(i&4)?5:2;
  const a=x?.89:-.89,b=y===4?.457:-.457,c=z===5?.714:-.714;
  let mark=-Infinity,best;
  for(const row of stock){
   const n=a*row[x]+b*row[y]+c*row[z];
   if(n>mark){mark=n;best=row;}
  }
  if(best)points.push(best[x]*S,best[y]*S,best[z]*S);
 }
 // Move the nearest existing discharge to the actual grip. Keep the
 // same particle budget and follow the body's interpolated pose.
 if(g.point&&points.length){
  const [x,y,z]=g.point.at;
  let at=0,best=Infinity;
  for(let i=0;i<points.length;i+=3){
   const u=x-points[i],v=y-points[i+1],w=z-points[i+2],d=u*u+v*v+w*w;
   if(d<best){at=i;best=d;}
  }
  points[at]=x;points[at+1]=y;points[at+2]=z;
 }
 g.stock=stock;g.corners=points;g.weight=g.body.kg;
 return points;
}
// Keep the flight tied to the original handle. Body indices can be
// recycled when two loaded objects break apart on the same tick.
export function tows(w){
 const out=[],s=w.solver;
 for(const g of w.state.shells){
  const b=g.body;
  if(g.hoist||!valid(s,b)||b.fieldOwner!=null||b.sleep)continue;
  out.push({id:b.id,owner:g.owner,seed:g.seed,vx:b.vx,vy:b.vy,vz:b.vz,speed:g.speed,socket:g.socket});
 }
 return out;
}
export function held(w){
 const q=w.state,out=[];
 for(const g of q.hands.values())out.push({id:g.body.id,seed:g.seed,name:g.name,kg:g.body.kg,age:w.tick-g.start,owner:g.owner,gravity:g.gravity,tips:contacts(g),
  ...(g.unit?{cars:1+g.unit.waiting.length,payload:g.unit.weight}:{}),...(g.pack?{armed:true}:{})});
 return out;
}
