// A hook belongs to a particular speck of material, not the display ID
// of the body that happened to contain it when the harpoon arrived.
import {trace} from '../solid/tools.js';
import {local,world} from '../solid/motion.js';
import {carve} from '../solid/lattice.js';
import {properties,distance2,U,S} from '../solid/runs.js';
import {length,limit,transparent} from '../solid/matter.js';
import {reconnect,separate} from '../solid/joints.js';

const range=150;
const at=(bounds,p)=>distance2(bounds,p[0],p[1],p[2])<1e-10;
function material(a,runs){
 for(const r of runs)if(r[6]===a.mat&&at(r,a.sample))return r;
 return null;
}
function bind(a,n,b,run){
 a.node=n;a.body=b;a.runs=(b||n).runs;a.run=run;a.stamp=n?.stamp;
 a.pos=b?world(b,...a.p):a.p;
 return true;
}
export function surface(a){
 const n=a.normal,b=a.body;
 if(!b)return n;
 const r=b.r;
 return [n[0]*r[0]+n[1]*r[3]+n[2]*r[6],n[0]*r[1]+n[1]*r[4]+n[2]*r[7],n[0]*r[2]+n[1]*r[5]+n[2]*r[8]];
}
export function shoot(s,e,skip=null,pierce=true,reach=range){
 const {ox,oy,oz,dx,dy,dz}=e,d=length(dx,dy,dz);
 if(!Number.isFinite(ox+oy+oz)||Math.max(Math.abs(ox),Math.abs(oy),Math.abs(oz))>410||!(d>=.97&&d<=1.03))return null;
 const x=dx/d,y=dy/d,z=dz/d;
 let h=trace(s,ox,oy,oz,x,y,z,reach,skip);
 // Only the struck, transparent pane may give way. Recast from the
 // original muzzle so an intervening mullion or shop counter still wins.
 for(let j=0;pierce&&j<2&&h?.owner&&h.a&&transparent(h.m);j++){
  const r=h.a,t=S*(Math.abs(h.nx)*(r[3]-r[0])+Math.abs(h.ny)*(r[4]-r[1])+Math.abs(h.nz)*(r[5]-r[2]));
  if(h.d<.008||t>.28||t>.13&&t*(r[8]??1)>.036)break;
  s.shatter(h.owner,[ox+x*h.d,oy+y*h.d,oz+z*h.d],4.1,(e.seed+j)|0,v=>v===r);
  h=trace(s,ox,oy,oz,x,y,z,reach,skip);
 }
 // Loose grit can stop the dart, but cannot take a tension fitting.
 if(!h||h.d<.008||(!h.body&&!h.owner))return null;
 return fitting(h,[ox+x*h.d,oy+y*h.d,oz+z*h.d]);
}
export function fitting(h,p){
 const b=h.body||null;
 const n=[h.nx,h.ny,h.nz],l=length(...n);if(!(l>0))return null;
 const a={p:b?local(b,...p):p,normal:n.map(t=>t/l),mat:h.m,wear:0};
 // Test a point just inside the skin, including on a 1/640 m sheet.
 a.sample=a.p.map((v,i)=>(v-.00026*a.normal[i])*U);
 const run=h.a||material(a,b.runs);
 if(!run)return null;
 bind(a,h.owner||null,b,run);return a;
}

function recover(s,a){
 const old=a.body,n=a.node,prev=old?world(old,...a.p):a.p;
 // Rebuild only a lost attachment. Splits retain the original modelling
 // coordinates, and uncut spans retain their own object identity too.
 let best=null,span=null,score=Infinity;
 for(const b of s.moves.bodies.values()){
  if(!at(b.bounds,a.sample))continue;
  const r=material(a,b.runs);if(!r)continue;
  const p=world(b,...a.p),d=length(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]);
  const same=r===a.run||r[11]===a.run||a.run[11]&&r[11]===a.run[11];
  // A split between updates may already have integrated one tick.
  if(!same&&d>.095+(length(b.vx,b.vy,b.vz)+b.radius*length(b.wx,b.wy,b.wz))/36)continue;
  const cost=d+(same?0:8);
  if(cost<score){best=b;span=r;score=cost;}
 }
 if(best)return bind(a,null,best,span);
 // A surviving island can also remain fixed on its own bearing.
 if(n){
  const near=new Set();s.field.gather(...a.p,.026,near);
  for(const v of near){
   if(v===n||v.loose||v.frame!==n.frame)continue;
   if(v.shaft!==n&&(!v.broken||v.kind!==n.kind||v.seat!==n.seat))continue;
   const r=material(a,v.runs);if(r)return bind(a,v,null,r);
  }
 }
 return false;
}
export function follow(s,a){
 const b=a.body,n=a.node;
 if(b?s.moves.byID[b.id]===b:!n.loose){
  const runs=(b||n).runs;
  if(a.runs===runs&&(b||a.stamp===n.stamp)){
   if(b)a.pos=world(b,...a.p);
   return true;
  }
  const r=material(a,runs);if(r)return bind(a,n,b,r);
 }
 return recover(s,a);
}

const cargo=new Set(['vehicle','prop','furniture','fixture','awning','barrel','safe','cargo','tank','rim']);
const facade=new Set(['glass','sash','wall','trim','cladding','shutter','shopfront','panel']);
function resistance(n){
 if(!n||n.pinned||n.loose)return Infinity;
 const kg=n.data.kg;
 if(cargo.has(n.kind))return limit(kg*2.3,350,17500);
 if(n.kind==='post'){
  const intact=n.initial?limit(n.area/n.initial,.1,1):1;
  return (149000+Math.min(87000,kg*17))*intact;
 }
 if(facade.has(n.kind)){
  if(n.kind==='glass'||n.kind==='sash')return 41000+Math.min(56000,kg*61);
  return 76500+Math.min(73500,kg*11.5);
 }
 return Infinity;
}
export function strain(a,force){
 if(!a.node)return 0;
 const cap=resistance(a.node);
 if(force<cap){a.wear=Math.max(0,a.wear-.075);return 0;}
 if(cargo.has(a.node.kind))return force/cap;
 a.wear+=limit((force/cap-.8)*.33,.065,.55);
 return a.wear>=1?force/cap:0;
}
// Pull a local plug from a continuous facade. A whole storefront-sized
// node or a support shaft instead comes out with its authored geometry.
export function wrench(s,a,seed){
 const n=a.node;
 if(!n||n.loose||s.moves.slot>=8192&&!s.moves.ids.length)return false;
 const r=n.bounds,p=a.p,near=new Set(),structural=facade.has(n.kind)||n.kind==='post';
 if(structural)s.field.gather(...p,1.88,near);
 const wide=S*Math.max(r[3]-r[0],r[4]-r[1],r[5]-r[2])>6.8;
 let runs=n.runs;
 if(facade.has(n.kind)&&(wide||n.data.kg>9800)){
  const q=carve(runs,p,1.31,seed,1,2);if(!q.cells||!material(a,q.cut))return false;
  const mass=properties(q.cut);
  s.edit(n,separate(s,n,q.keep,near,p,seed));
  s.total+=q.cells;s.fallen+=q.cells;s.detachedKg+=mass.kg;
  s.chips.wake(...p,1.5,1);
  runs=q.cut;
 }else{
  s.unpin(n);
  if(n.vessel)s.detachedKg+=n.vessel.litres;
  if(n.kind==='post'){n.failed=true;n.damage=1;n.area=0;}
 }
 const b=s.add([{runs,kind:n.kind,object:n.tag,seat:n.seat,bay:n.bay,vessel:n.vessel}]);
 if(structural)reconnect(s,near);
 if(!b)return false;
 if(n.kind==='vehicle'){b.vehicle=true;b.street=!!n.drive;}
 const span=material(a,b.runs);if(!span)return false;
 a.wear=0;return bind(a,null,b,span);
}

const glazing=new Set(['sash','glass','trim']);
// A heavy load jammed against a reveal can shear through it before the
// cable gives way. Require a real contact on the loaded body. Limit each
// failure to the struck member and leave adjacent concrete untouched.
export function shear(s,a,other,force,seed){
 const b=a.body,h=b?.hit,n=h?.owner;
 if(!n||n===other.node||n.loose||n.pinned||!glazing.has(n.kind)||b.kg<120)return null;
 if(force<resistance(n)*.84||h.speed<1.35&&force<175000)return null;
 const point=[h.x,h.y,h.z];
 if(!Number.isFinite(h.x+h.y+h.z))return null;
 const radius=limit(.72+force/430000,.82,1.36);
 const q=carve(n.runs,point,radius,seed,1,2);if(!q.cells)return null;
 const near=new Set();s.field.gather(...point,radius+.14,near);
 const mass=properties(q.cut);
 s.edit(n,separate(s,n,q.keep,near,point,seed));
 s.total+=q.cells;s.fallen+=q.cells;s.detachedKg+=mass.kg;
 // The broken lip leaves as one solid. Momentum transferred to it is
 // removed from the striking load rather than supplied by an explosion.
 const plug=s.add([{runs:q.cut,kind:'rubble',seat:0,bay:-1}]);
 if(plug){
  const v=length(b.vx,b.vy,b.vz),k=Math.min(.74,b.kg/(b.kg+plug.kg),5/Math.max(.01,v));
  plug.vx=b.vx*k;plug.vy=b.vy*k;plug.vz=b.vz*k;
  const ratio=plug.kg/b.kg;
  b.vx-=plug.vx*ratio;b.vy-=plug.vy*ratio;b.vz-=plug.vz*ratio;
 }
 const mat=q.cut[0][6];
 s.emit(transparent(mat)?14:4,...point,limit(force/133000,.56,2.2),mat);
 // Do not propagate this local fitting failure into adjacent masonry.
 for(const x of near)if(!glazing.has(x.kind))near.delete(x);
 reconnect(s,near);return point;
}
