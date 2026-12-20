import {norm} from './scalar.js';
// Damage outside the frame. The elastic metal parts of a vehicle and
// the joints of an illuminated sign have far lower failure energies
// than the same mass of bulk steel.
import {S,U,properties,count,distance2,merge} from './runs.js';
import {limit,hash,transparent} from './matter.js';
import {pieces} from './fracture.js';
import {tear} from './rift.js';
import {flexWork} from './folding.js';
import {local,impulse} from './motion.js';
export function splitFloor(runs,b,h,seed,fines=null,girder=.44){
 const m=properties(runs);
 const absorbed=b.work||0;
 if(m.kg<2100||h.speed<1.8&&absorbed<1.5)return null;
 const v=local(b,h.x,h.y,h.z);
 const dx=v[0]-m.x,dz=v[2]-m.z;
 const arm=Math.min(b.gyration*.67,norm(dx,dz));
 // Specific impact work, modulated by eccentricity and previous damage.
 const fault=b.section?.fault||0;
 const row=b.section?.rows?.find(a=>a.seat===h.floor);
 let release=.5*h.speed*h.speed+Math.min(28,absorbed)*.818;
 if(row&&row.work>0&&row.flex>0){
  // Only the dissipated work at this storey is available. Column
  // shortening consumes its share before the slab can split. Remove
  // the leverage used in the failure test before distributing joules.
  const spent=Math.min(row.work,row.capacity*Math.max(.41,1.-.48*fault));
  const failure=spent*row.flex/row.capacity;
  const excess=row.work-spent;
  const energy=(failure+excess)*(row.absorbed/row.work);
  // A wide room can have more than one slab over the same supports.
  const share=Math.min(1,flexWork(m.kg,girder)/row.flex);
  release=share*energy/m.kg;
 }
 const flex=release*(.64+.32*arm+.55*fault);
 // Bending capacity increases with the section modulus. For a
 // ribbed slab only the portion running below the topping gets
 // this lever arm. A fresh hole can remove ribs without having to
 // consume the entire floor above the damaged support.
 let total=0,web=0;
 if(girder>.44){
  const soffit=m.bounds[4]-.24*U;
  for(const a of runs)if(a[6]===6){
   total+=count(a);
   web+=Math.max(0,Math.min(a[4],soffit)-a[1])*(a[3]-a[0])*(a[5]-a[2]);
  }
 }
 const factor=1+Math.min(1,web/Math.max(1,total))*Math.max(0,(girder/.44)**2-1);
 const vulnerable=(.78+hash(m.bounds[0],m.bounds[2],seed)*.57)*factor;
 if(flex<5.43*vulnerable)return null;
 const sections=flex>21*vulnerable?3:2;
 const width=Math.min(10.5,3.3+Math.sqrt(flex)*.98);
 let groups=tear(runs,sections,seed,v,fines,width);
 if(groups.length<2)groups=pieces(runs,sections,seed,6,v,fines,width);
 for(const g of groups)for(const a of g)if(a[6]!==11){
  a[7]=((a[7]|0)&63)|(Math.min(28,9+Math.round(flex*.52))<<6);
 }
 return groups;
}
export function panelFailure(s,b,h){
 const where=[h.x,h.y,h.z],seed=b.id*781+s.f;
 const localHit=local(b,...where);
 const grille=[],lens=[];
 for(const a of b.runs){
  if(a[6]===18||a[6]===52){
   const d=Math.sqrt(distance2(a,localHit[0]*U,localHit[1]*U,localHit[2]*U))*S;
   if(d<1.73+h.speed*.18||hash(a[0],a[1],seed)<.4){lens.push(a);continue;}
  }
  grille.push(a);
 }
 s.moves.remove(b);s.fractures++;
 if(lens.length)s.chips.emit(lens,...where,Math.min(5,h.speed*.52),seed,b,85);
 const cut=pieces(grille,h.speed>9.2?3:2,seed,3,localHit);
 for(const runs of cut){
  for(const a of runs)if(a[6]!==18&&a[6]!==52)a[7]=((a[7]|0)&63)|(24<<6);
  const q=s.add([{runs,kind:'panel',seat:0,bay:-1}],b);if(!q)continue;
  // The retained end pivots around the crease. The force on the
  // outer sheet points away from the surface that it hit.
  const x=h.x-q.x,y=h.y-q.y,z=h.z-q.z;
  const amount=Math.min(q.kg*h.speed*.143,(h.pressure||0)*.16);
  impulse(q,x,y,z,amount*(h.nx||0),amount*(h.ny||0),amount*(h.nz||0));
 }
 s.emit(19,...where,1.04,11);
 s.emit(14,...where,.67,10);
}
// Stamp the sheet over the point of contact. Keep the original cells
// in narrow strips and bend each strip once, so the change in profile
// costs work but does not erase mass. Tyres and the engine have their
// own load paths and are not stamped along with the doors.
function press(a,p,axis,sign,radius,depth,out){
 if(a[9]||a[6]===37||a[6]===17||distance2(a,p[0],p[1],p[2])>radius*radius){out.push(a);return;}
 const j=(axis+1)%3,k=(axis+2)%3,du=a[j+3]-a[j],dv=a[k+3]-a[k];
 const s=du>=dv?j:k;
 const delta=Math.max(5,Math.ceil((a[s+3]-a[s])/15));
 for(let u=a[s];u<a[s+3];u+=delta){
  const q=a.slice();q[s]=u;q[s+3]=Math.min(a[s+3],u+delta);
  const d=Math.sqrt(distance2(q,p[0],p[1],p[2]))/radius;
  if(d<1){
   const crumple=1.-d*d*(3-2*d);
   // Keep the panel's subcell position through the same eighth-cell
   // packing used by a cut. Whole-cell dents weld adjacent layers.
   let shift=sign*Math.round(8*depth*crumple*(.913+hash(u,a[1],p[2])*.087))*.125;
   if(axis===1)shift=Math.max(shift,13-q[1]);
   q[axis]+=shift;q[axis+3]+=shift;
   if(Math.abs(shift)>1)q[7]=(q[7]&63)|(Math.min(31,Math.round(34*crumple))<<6);
  }
  out.push(q);
 }
}
// A free car may be upside down. Project the impact into the shell
// before choosing the fold axis. The wheels and drivetrain retain
// their sections. Broken glazing inherits the pose of the moving car.
export function crumple(s,b,h,work){
 if(work<2600||b.units.length!==1||!b.vehicle||b.chopper||b.onRail||b.trainHull||b.armour||b.count>13000)return;
 const p=local(b,h.x,h.y,h.z).map(v=>v*U),r=b.r;
 const n=[0,3,6].map(i=>r[i]*h.nx+r[i+1]*h.ny+r[i+2]*h.nz);
 let axis=0;for(let i=1;i<3;i++)if(Math.abs(n[i])>Math.abs(n[axis]))axis=i;
 const sense=n[axis]<0?-1:1;
 const depth=U*limit(Math.sqrt(work/223000),.052,.872),radius=.574*U+depth*1.96;
 const split=radius*1.52,glass=[],rest=[];
 for(const a of b.runs){
  if(transparent(a[6])&&distance2(a,p[0],p[1],p[2])<split*split)glass.push(a);
  else press(a,p,axis,sense,radius,depth,rest);
 }
 if(!rest.length)return;
 const stock=merge(rest),seed=s.f+b.id;
 if(glass.length){
  s.shatters++;s.chips.emit(glass,h.x,h.y,h.z,Math.min(5.6,h.speed*.411),seed,b,116);
  s.emit(14,h.x,h.y,h.z,.987,47);
 }
 s.moves.remove(b);
 const q=s.add([{...b.units[0],runs:stock}],b);
 if(q){
  q.vehicle=true;q.street=b.street;q.age=b.age;q.lastHit=s.moves.frame;
  q.generation=b.generation;q.work=b.work;q.stamp=b.stamp+1;
 }
 return q;
}
export function buckleCar(s,car,h,kg){
 if(car.loose||car.kind!=='vehicle')return false;
 const ke=.5*h.speed*h.speed/(1/kg+1/car.data.kg);
 if(ke<57||s.f-(car.lastDent||-100)<4)return false;
 car.lastDent=s.f;car.dents=(car.dents||0)+1;
 const p=[h.x*U,h.y*U,h.z*U];
 const dominant=Math.max(Math.abs(h.nx||0),Math.abs(h.nz||0));
 const axis=dominant<.5||h.y>1.1?1:Math.abs(h.nx||0)>Math.abs(h.nz||0)?0:2;
 const inward=axis===1?-1:(axis===0?h.nx:h.nz)>0?-1:1;
 const depth=U*limit(Math.sqrt(ke/24630),.018,car.drive?.truck?1.22:.821);
 const radius=U*(.31+depth/U*1.61);
 const glass=[],rest=[];let broken=0;
 for(const a of car.runs){
  if(transparent(a[6])&&distance2(a,p[0],p[1],p[2])<(radius*1.56)**2){broken+=count(a);glass.push(a);continue;}
  if(car.dents<=3&&car.runs.length<9800)press(a,p,axis,inward,radius,depth,rest);
  else rest.push(a);
 }
 if(glass.length){
  s.total+=broken;s.shatters++;s.chips.emit(glass,h.x,h.y,h.z,Math.min(6,h.speed*.9),s.f+car.id,null,82);s.emit(14,h.x,h.y,h.z,.99,47);
 }
 s.edit(car,merge(rest));
 s.emit(3,h.x,h.y,h.z,Math.min(1.9,.56+ke*.00031),11);
 // The parking brake can hold a low-energy impact. A hard strike or
 // a slab pushing the shell wakes a rigid, permanently deformed car.
 if(ke>1280||kg>2800&&h.speed>1.45){
  s.unpin(car);
  const q=s.add([{runs:car.runs,kind:'vehicle',seat:0,bay:-1}]);if(!q)return true;
  q.vehicle=true;
  const push=Math.min(q.kg*5.9,kg*h.speed*.5,h.pressure||1e7);
  impulse(q,h.x-q.x,h.y-q.y,h.z-q.z,-(h.nx||0)*push,-(h.ny||0)*push,-(h.nz||0)*push);
 }
 return true;
}
