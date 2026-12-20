import {lay,sweep,wireBounds,nearWire} from '../solid/strand.js';
// Closed, owner-scoped winches. The rope can pull but never push.
// Run once after vehicle control so a wheel motor cannot erase a hit.
import {swing} from './freight.js';
import {cast,drum,cargo,releaseLoad} from './skyhook.js';
import {length,limit} from '../solid/matter.js';
import {wake,rhs,impulse} from '../solid/motion.js';
import {shoot,follow,surface,strain,wrench,shear} from './cableAnchors.js';

const dt=1/60,breaking=380000,maxSpan=180,maxLines=32,perOwner=4,maxPins=24;
export function cableStart(w){
 w.state.rig={next:1,seq:0,pins:new Map(),lines:[],events:[]};
 const lines=w.state.rig.lines,s=w.solver;
 s.wires=lines;
 // All contacts use the same game clock. A projectile can clip a wire
 // without detonating in air or losing the rest of its flight.
 const bounds=new Float64Array(6),profile={},hit={};
 s.passWire=(x,y,z,u,v,h,travel,radius,stop=false)=>{
  if(!lines.length||!(travel>0&&travel<=410&&Number.isFinite(x+y+z+u+v+h)&&Math.abs(u*u+v*v+h*h-1)<1e-5&&radius>=0&&radius<=.15))return;
  const X=x+u*travel,Y=y+v*travel,Z=z+h*travel;
  for(let i=lines.length-1;i>=0;i--){
   const c=lines[i];
   wireBounds(c,bounds);
   if(!nearWire(bounds,0,x,y,z,X,Y,Z))continue;
   const A=c.a.pos,B=c.b.pos,a=surface(c.a),b=surface(c.b);
   const ax=A[0]+.149*a[0],ay=A[1]+.149*a[1],az=A[2]+.149*a[2];
   const bx=B[0]+.149*b[0],by=B[1]+.149*b[1],bz=B[2]+.149*b[2];
   if(!lay(profile,ax,ay,az,bx,by,bz,c.slack,c.tension,w.game.id===5||Math.min(az,bz)< -55?-1.18:.038))continue;
   if(!sweep(profile,x,y,z,u,v,h,travel,radius+(c.hook?.0265:.0175),hit,stop))continue;
   cut(w,i,'snap',hit);
  }
 };
}
function cue(w,c,kind,p){
 const r=w.state.rig;
 if(r.events.length===24)r.events.shift();
 const event={seq:++r.seq,id:c.id||0,owner:c.owner,tick:w.tick,kind,x:p[0],y:p[1],z:p[2]};
 r.events.push(event);return event;
}
function middle(c){
 const a=c.a.pos,b=c.b.pos;
 return [(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5];
}
function cut(w,i,kind='cut',hit=null){
 const c=w.state.rig.lines.splice(i,1)[0];
 if(c.hook&&(kind==='drop'||hit))releaseLoad(w,c);
 if(hit){
  // Neither the cut nor its sparks impart an extra kick to the cargo.
  // Both pieces recoil from the actual fraction along the curved line.
  cue(w,c,kind,[hit.x,hit.y,hit.z]).split=hit.arc;
  w.solver.emit(3,hit.x,hit.y,hit.z,.31,11);
 }else if(c.lost){
  // A torn-out fitting sends the whole line back to its surviving end.
  cue(w,c,kind,c.lost.pos).split=c.lost===c.a?0:1;
 }else cue(w,c,kind,middle(c));
}
function lost(c,end){c.lost=end;return false;}
// The flatbed's ratchet takes this pair of hooks out of service.
// Other cables owned by the crew, even ones tied to this truck, stay live.
export function dockCables(w,b,n){
 const r=w.state.rig;
 for(let i=r.lines.length-1;i>=0;i--){
  const c=r.lines[i];
  if(c.a.body===b&&c.b.node===n||c.b.body===b&&c.a.node===n)cut(w,i,'dock');
 }
}
function miss(w,e,p){
 const origin=[e.ox,e.oy,e.oz];
 cue(w,e,'miss',p||origin.map(x=>Number.isFinite(x)?limit(x,-410,410):0));
}
function fire(w,e){
 const r=w.state.rig,s=w.solver,owner=e.owner,old=r.pins.get(owner);
 if(!old&&r.pins.size>=maxPins)return miss(w,e);
 const hook=shoot(s,e);
 if(!hook)return miss(w,e);
 if(!old||!follow(s,old.a)){
  if(old)cue(w,old,'snap',old.a.pos);
  const pin={id:r.next++,owner,a:hook};
  r.pins.set(owner,pin);cue(w,pin,'pin',hook.pos);return;
 }
 const a=old.a,b=hook,x=a.pos,y=b.pos;
 const d=length(x[0]-y[0],x[1]-y[1],x[2]-y[2]);
 if(d<.55||d>maxSpan||a.body&&a.body===b.body||a.node&&!a.node.pinned&&a.node===b.node)return miss(w,e,y);
 let count=0,first=-1;
 for(let i=0;i<r.lines.length;i++)if(!r.lines[i].hook&&r.lines[i].owner===owner){
  if(!count)first=i;
  count++;
 }
 if(count>=perOwner)cut(w,first);
 else if(r.lines.length>=maxLines)return miss(w,e,y);
 r.pins.delete(owner);
 // Never start outside the drum's travel. Otherwise a long cast hits
 // the payout stop and switches off on the first inward turn.
 const slack=Math.min(.18,.016*d,maxSpan-d);
 const c={id:old.id,owner,a,b,rest:d+slack,reel:1,speed:0,force:0,tension:0,slack,over:0,seed:e.seed|0};
 r.lines.push(c);cue(w,c,'link',y);
}
export function cableAction(w,e){
 if(!Number.isSafeInteger(e.owner)||!e.owner)return;
 const r=w.state.rig;
 if(e.tool===28){
  const pilot=w.state.bird;
  if(!pilot||pilot.done||pilot.pilot!==e.owner)return;
  const i=r.lines.findIndex(c=>c.hook);
  if(i>=0){
   if(r.lines[i].owner===e.owner)cut(w,i,'drop');
   return;
  }
  const line=cast(w,e);
  if(!line)return miss(w,e,[pilot.air.x,pilot.air.y,pilot.air.z]);
  r.lines.push(line);cue(w,line,'link',line.b.pos);
  return;
 }
 if(e.tool===24)return fire(w,e);
 if(e.tool!==25&&e.tool!==26)return;
 const pin=r.pins.get(e.owner);
 if(e.tool===25&&pin){
  cue(w,pin,'cut',pin.a.pos);r.pins.delete(e.owner);
  if(!e.alt)return;
 }
 for(let i=r.lines.length-1;i>=0;i--){
  const c=r.lines[i];if(c.hook||c.owner!==e.owner)continue;
  if(e.tool===25){cut(w,i);if(e.alt)continue;}
  else{
   const next=e.alt?-1:1;
   c.reel=c.reel===next?0:next;c.speed=0;
   cue(w,c,c.reel<0?'pay':c.reel?'reel':'hold',middle(c));
  }
  return;
 }
}
function contact(a,nx,ny,nz){
 const b=a.body;
 if(!b)return 0;
 const p=a.pos,x=p[0]-b.x,y=p[1]-b.y,z=p[2]-b.z;
 a.rx=x;a.ry=y;a.rz=z;
 return (b.vx+b.wy*z-b.wz*y)*nx+(b.vy+b.wz*x-b.wx*z)*ny+(b.vz+b.wx*y-b.wy*x)*nz;
}
function pull(s,a,x,y,z){
 const b=a.body;if(!b)return;
 if(b.sleep){wake(b);s.moves.awake++;}
 impulse(b,a.rx,a.ry,a.rz,x,y,z);
}
// Implicit one-dimensional spring, evaluated at the two *surface*
// velocities. The effective mass includes both inverse inertia tensors.
function tension(a,b,nx,ny,nz,stretch,take,k){
 if(!a.body&&!b.body)return Math.max(0,k*stretch);
 const v=contact(b,nx,ny,nz)-contact(a,nx,ny,nz);
 const end=stretch+dt*v;
 if(end<=0)return 0;
 // The drum has already taken in "take" metres. If the line started
 // slack, only the fraction after it went taut can transmit an impulse.
 const start=stretch-take,engaged=start<0?end/(end-start):1;
 const h=engaged*dt;
 const inv=(a.body?rhs(a.body,a.rx,a.ry,a.rz,nx,ny,nz):0)
          +(b.body?rhs(b.body,b.rx,b.ry,b.rz,nx,ny,nz):0);
 if(!inv)return Math.max(0,k*stretch);
 const mass=1/inv,drag=1.24*Math.sqrt(k*Math.min(5500,mass));
 // The clutch limits what the motor can add. An external jolt or
 // existing strain can still overload the wire. Releasing a mount
 // must not insert a second impulse just because it can now move.
 const drive=take?Math.min(drag*(take/dt),Math.max(0,275000-k*stretch)):0;
 const f=engaged*(k*end+drag*v+drive)/(1+h*(drag+h*k)*inv);
 // One tick cannot accelerate a splinter to a greater closing speed
 // than the fast winch plus lash. Equal limits apply at both ends.
 return Math.max(0,Math.min(f,(v+35)*mass/dt));
}
function wind(w,c){
 const s=w.solver,a=c.a,b=c.b;
 if(c.hook&&(w.state.bird?.pilot!==c.owner||a.body!==w.state.bird.air||w.state.bird.done))return false;
 if(c.hook&&b.body)swing(s,c);
 if(!follow(s,a))return lost(c,a);
 if(!follow(s,b))return lost(c,b);
 if(a.body&&a.body===b.body)return false;
 if(c.hook&&a.body!==w.state.bird.air)return lost(c,a);
 const x=b.pos[0]-a.pos[0],y=b.pos[1]-a.pos[1],z=b.pos[2]-a.pos[2],d=length(x,y,z);
 if(!(d<maxSpan+16))return false;
 const prev=c.rest;
 if(c.hook&&c.reel)drum(c,dt);
 else if(c.reel){
  // Brake the drum on the last few metres. A running motor slips
  // near its torque limit, but external loads can still part the wire.
  const speed=Math.min(22,3.4+Math.max(0,d-1.3)*2.9);
  const motor=c.reel<0?-13:speed*limit(1-c.force/374000,0,1);
  c.speed+=limit(motor-c.speed,c.force>255000?-4.25:-1.37,.82);
  c.rest=limit(c.rest-c.speed*dt,.46,maxSpan);
  if(c.rest===.46||c.rest===maxSpan){c.reel=0;c.speed=0;}
 }
 const stretch=d-c.rest;
 c.slack=Math.max(0,-stretch);
 if(d<.001){
  c.force=c.tension=c.over=c.bound=c.stalled=c.overload=0;
  strain(a,0);strain(b,0);return true;
 }
 const nx=x/d,ny=y/d,nz=z/d,take=prev-c.rest,k=235000/(1+d*.009);
 let f=tension(a,b,nx,ny,nz,stretch,take,k);
 // Prolonged tension between two immovable mounts heats the
 // mechanical fuse. Short shocks and released mounts do not count.
 if(!a.body&&!b.body&&f>breaking*.94&&c.reel>0){
  if((c.stalled=(c.stalled||0)+1)>14)return false;
 }else c.stalled=0;
 const fa=strain(a,f),fb=strain(b,f);
 if(fa||fb){
  const end=fa>=fb?a:b,other=end===a?b:a;
  if(!wrench(s,end,c.seed^c.id^s.f))return lost(c,end);
  cue(w,c,'wrench',end.pos);
  if(!follow(s,other))return lost(c,other);
  if(a.body&&a.body===b.body)return false;
  f=tension(a,b,nx,ny,nz,stretch,take,k);
 }
 if(!c.hook&&f>34000&&s.f>=(c.nextShear||0)&&(c.shears||0)<6){
  const seed=(c.seed^c.id^s.f)>>>0;
  const p=shear(s,a,b,f,seed)||shear(s,b,a,f,seed);
  if(p){c.shears=(c.shears||0)+1;c.nextShear=s.f+5;cue(w,c,'wrench',p);}
 }
 if(c.hook){
  // External snags can overload the lifting strop even with the
  // clutch open. An instantaneous impulse is different from a stall.
  c.age++;
  c.overload=f>118000?(c.overload||0)+1:0;
  if(c.overload>3||f>223000)return false;
 }
 if(!(f>=0&&f<breaking*1.62))return false;
 c.over=f>breaking?c.over+1:0;
 if(c.over>=3)return false;
 const load=a.body||b.body;
 c.bound=load&&f>184000&&load.vx*load.vx+load.vy*load.vy+load.vz*load.vz<1.23*1.23?(c.bound||0)+1:0;
 c.force=Math.min(f,breaking);c.tension=Math.min(1,Math.sqrt(c.force/(c.hook?128000:breaking)));
 if(c.force>.1){
  const j=c.force*dt;
  pull(s,a,j*nx,j*ny,j*nz);pull(s,b,-j*nx,-j*ny,-j*nz);
 }
 return true;
}
export function cableStep(w){
 const r=w.state.rig;
 if(!r.lines.length&&!r.pins.size)return;
 for(const [owner,p] of r.pins)if(!follow(w.solver,p.a)){
  r.pins.delete(owner);cue(w,p,'snap',p.a.pos);
 }
 for(let i=0;i<r.lines.length;){
  if(wind(w,r.lines[i]))i++;
  else cut(w,i,'snap');
 }
}
export function cableBusy(w){
 // A split can move a worn fitting onto a free body. Only fixed
 // mounts accumulate (and subsequently shed) anchor fatigue.
 for(const c of w.state.rig.lines)if(c.reel||c.over||c.a.node&&c.a.wear||c.b.node&&c.b.wear)return true;
 return false;
}
export function cableStatus(w){
 const r=w.state.rig,points=[],lines=[];let lift=null;
 for(const p of r.pins.values()){
  const [x,y,z]=p.a.pos,[nx,ny,nz]=surface(p.a);
  points.push({id:p.id,owner:p.owner,body:p.a.body?.id||0,truck:!!p.a.node?.recovery,x,y,z,nx,ny,nz});
 }
 for(const c of r.lines){
  const [ax,ay,az]=c.a.pos,[bx,by,bz]=c.b.pos;
  const [anx,any,anz]=surface(c.a),[bnx,bny,bnz]=surface(c.b);
  const {owner,id,tension,slack,force,reel}=c;
  if(c.hook)lift=cargo(w,c);
  lines.push({...(c.hook?{hook:true}:{}),owner,id,ax,ay,az,bx,by,bz,anx,any,anz,bnx,bny,bnz,tension,slack,force,reel,
   stuck:c.bound>42,first:c.a.body?.id||0,second:c.b.body?.id||0,truck:!!(c.a.node?.recovery||c.b.node?.recovery)});
 }
 return {...(lift?{lift}:{}),points,lines,events:r.events.slice()};
}
