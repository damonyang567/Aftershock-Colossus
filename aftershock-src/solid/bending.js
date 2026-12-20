// A clamped steel member. The upper span has a full rigid body, so its
// new position drives cuts, contacts, shadows and the next load. Condense
// the short yielding zone into the section just above the thick socket.
// Until the first load there is no body, joint, mesh or per-tick work.
import {environment} from './conditions.js';
import {S} from './runs.js';
import {wake} from './motion.js';

export const shoulder=p=>p.tube<60?.75:.8875;
const core=.0157,rupture=.235;

// The transverse spring and the torsional spring share an inertia tensor.
// Shift the inertia from the centre of mass to the neutral axis of the
// section, retaining the products of inertia of the eccentric fixtures.
function section(b,n,h){
 const p=n.pole,x=b.cx-p.x,y=b.cy-h,z=b.cz-p.z,m=b.kg;
 const a=b.a+m*(y*y+z*z),d=b.d+m*(x*x+z*z),f=b.f+m*(x*x+y*y);
 const k=p.tube<60?31800:53600;
 return {b,n,p,h,x,y,z,a,d,f,v:b.v-m*x*y,c:b.c-m*x*z,e:b.e-m*y*z,
  k,initial:k,drag:.235*Math.sqrt(k*(a+f)*.5),spin:.66*Math.sqrt(d*k*.22),
  stamp:n.stamp,rx:0,rz:0,spent:0,quiet:0};
}

// Solve for angular velocity in material space about the clamp. Equivalently
// a point reaction cancels all velocity of the pivot without doing work.
// An implicit spring step adds its tangent stiffness on the diagonal.
function solve(t,l,m,r,dt,bend,twist){
 const b=t.b,q=b.r;
 const a=t.a+bend,d=t.d+twist,f=t.f+bend,v=t.v,c=t.c,e=t.e;
 const A=d*f-e*e,B=c*e-v*f,C=v*e-c*d,D=a*f-c*c,E=c*v-a*e,F=a*d-v*v;
 const inv=1/(a*A+v*B+c*C);
 let x=(A*l+B*m+C*r)*inv,y=(B*l+D*m+E*r)*inv,z=(C*l+E*m+F*r)*inv;
 if(!dt){
  // Never turn an impact into more energy than entered the joint.
  const speed=2*t.work/Math.max(.00001,l*x+m*y+r*z);
  const w=Math.min(1,Math.sqrt(speed));
  x*=w;y*=w;z*=w;
 }
 const u=t.y*z-t.z*y,j=t.z*x-t.x*z,w=t.x*y-t.y*x;
 b.wx=q[0]*x+q[3]*y+q[6]*z;b.wy=q[1]*x+q[4]*y+q[7]*z;b.wz=q[2]*x+q[5]*y+q[8]*z;
 b.vx=-q[0]*u-q[3]*j-q[6]*w;b.vy=-q[1]*u-q[4]*j-q[7]*w;b.vz=-q[2]*u-q[5]*j-q[8]*w;
}

export function flexMast(s,n,a=null){
 const p=n.pole;
 // Flex is reversible. If the shaft cannot be tracked, a light push
 // must leave it standing. The stud check still handles a hard blow.
 if(!p||n.loose||p.broken||n.stamp!==(p.primed||0)||s.moves.availableBodies===0)return;
 const h=shoulder(p),fixed=[],shaft=[];
 for(const r of n.runs){
  if(r[9]===21||r[9]===22&&r[4]*S<=h+.0001)fixed.push(r);
  else shaft.push(r);
 }
 if(!fixed.length||!shaft.length)return;
 const cells=n.data.cells,original=n.runs;
 // These cells still belong to the structure. Only a later rupture can
 // count as detached material. Material is never duplicated or removed.
 s.edit(n,fixed);
 const b=s.add([{kind:'columnLight',runs:shaft,seat:0,bay:-1,object:'Light pole'}]);
 p.broken=true;
 if(!b)return;
 const t=section(b,n,h);
 t.cells=cells-n.data.cells;t.original=original;
 b.bolts=n;p.flexing=true;s.pivots.push(t);
 if(a){
  const height=h-p.y;
  t.work=Math.max(0,Math.min(5000,a.e*.84));
  solve(t,a.l-height*a.w,a.m,a.r+height*a.u,0,0,0);
  s.emit(3,p.x,h,p.z,.26,11);
 }
 return b;
}
function separate(s,t,torn){
 const {p,b}=t;
 p.flexing=false;b.bolts=null;
 if(!torn)return;
 s.fallen+=t.cells;s.detachedKg+=b.kg;
 b.support=null;b.grounded=0;wake(b);
 s.emit(3,p.x,t.h,p.z,.99,11);
 s.emit(7,p.x,t.h,p.z,.15,11);
}
export function bendStep(s,t,dt){
 const {b,n,p,h}=t;
 if(s.moves.byID[b.id]!==b){separate(s,t,false);return false;}
 if(n.loose||n.stamp!==t.stamp){separate(s,t,true);return false;}
 if(b.sleep)return true;
 const q=b.r,x=t.x,y=t.y,z=t.z;
 const X=p.x+q[0]*x+q[3]*y+q[6]*z,Y=h+q[1]*x+q[4]*y+q[7]*z,Z=p.z+q[2]*x+q[5]*y+q[8]*z;
 const dx=b.x-X,dy=b.y-Y,dz=b.z-Z;
 const f=b.qw>0?2:-2;
 let rx=f*b.qx-t.rx,rz=f*b.qz-t.rz;
 // Circular yield surface. Only curvature outside the elastic core
 // becomes permanent. Reversing a hit unloads it before bending it back.
 const angle2=rx*rx+rz*rz;
 if(angle2>core*core){
  const angle=Math.sqrt(angle2),delta=angle-core,k=delta/angle,prior=t.spent;
  t.rx+=rx*k;t.rz+=rz*k;t.spent=prior+delta;
  rx*=1-k;rz*=1-k;
  if(t.spent>=.012&&prior<.012)s.emit(3,p.x,h,p.z,.62,11);
  // Once the tube creases it loses section rapidly. Gravity can finish
  // folding a heavily bent shaft. Only new plastic travel softens it.
  const used=t.spent/rupture,fold=Math.max(0,(used-.4)/.6);
  t.k=t.initial*(1-.38*used-.44*fold*fold);
 }
 if(t.spent>=rupture||q[4]<.946||dx*dx+dy*dy+dz*dz>.0074||Math.abs(b.qy)>.16){
  separate(s,t,true);return false;
 }
 // Recover angular momentum about the attachment after contact, gravity
 // and tool impulses. The original eccentric arm is carried by the
 // installed preload. Once the tube tilts, gravity still amplifies it.
 const u=q[0]*b.wx+q[1]*b.wy+q[2]*b.wz,v=q[3]*b.wx+q[4]*b.wy+q[5]*b.wz,w=q[6]*b.wx+q[7]*b.wy+q[8]*b.wz;
 const U=q[0]*b.vx+q[1]*b.vy+q[2]*b.vz,V=q[3]*b.vx+q[4]*b.vy+q[5]*b.vz,W=q[6]*b.vx+q[7]*b.vy+q[8]*b.vz;
 const m=b.kg,g=m*environment.book.gravity*dt;
 const k=t.k;
 const l=b.a*u+b.v*v+b.c*w+m*(y*W-z*V)-g*z-k*dt*rx;
 const o=b.v*u+b.d*v+b.e*w+m*(z*U-x*W)-.22*k*dt*f*b.qy;
 const r=b.c*u+b.e*v+b.f*w+m*(x*V-y*U)+g*x-k*dt*rz;
 solve(t,l,o,r,dt,dt*(t.drag+k*dt),dt*(t.spin+.22*k*dt));
 b.x=X;b.y=Y;b.z=Z;
 // Retire a quiet member against its real base. A new impact or a base
 // edit wakes the same body at the set angle, never a fresh straight pole.
 const speed=b.wx*b.wx+b.wy*b.wy+b.wz*b.wz;
 t.quiet=speed<.0000016&&b.fieldOwner==null?t.quiet+dt:0;
 if(t.quiet>.21){
  // An unyielded mast has recovered its authored stock, including the
  // lights on its original circuit. Restore it only within 3mm at the tip.
  if(t.spent===0&&b.qx*b.qx+b.qy*b.qy+b.qz*b.qz<3.5e-8){
   separate(s,t,false);s.moves.remove(b);s.edit(n,t.original);
   p.broken=false;p.primed=n.stamp;
   return false;
  }
  if(t.spent===0)return true;
  b.support=n;b.stamp=n.stamp;b.grounded=3;s.moves.footprint(b,0,0);
  b.rest=.31;t.quiet=0;
 }
 return true;
}
