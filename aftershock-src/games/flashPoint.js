// The fuel car runs on the same wheels in the heist and in open play.
// A port belongs to the steel at a local point on the moving vessel.
// A cut below the liquid line sends a jet down the street. Each parcel
// keeps the velocity of its mouth, including the rotation of the car.
import {world,local,impulse,wake} from '../solid/motion.js';
import {S} from '../solid/runs.js';
import {length,limit} from '../solid/matter.js';
const base=11.135,track=-29.125,radius=1.414;
const live=(s,b)=>b&&s.moves.byID[b.id]===b;
function mouth(b,p){
 const a=world(b,p.u,p.v,p.w),r=b.r;
 const dx=p.ny*r[3]+p.nz*r[6],dy=p.ny*r[4]+p.nz*r[7],dz=p.ny*r[5]+p.nz*r[8];
 const x=a[0]-b.x,y=a[1]-b.y,z=a[2]-b.z;
 p.x=a[0];p.y=a[1];p.z=a[2];p.dx=dx;p.dy=dy;p.dz=dz;
 p.vx=b.vx+b.wy*z-b.wz*y;p.vy=b.vy+b.wz*x-b.wx*z;p.vz=b.vz+b.wx*y-b.wy*x;
}
function light(s,p,idx){
 if(!p||p.spent||p.lit||p.end>=0||p.flow<=0)return;
 p.lit=s.f+1;
 p.front=idx;
 p.first=p.wake[idx]||{x:p.x,y:p.y,z:p.z};
 const {x,y,z}=p.first;
 s.emit(44,x,y,z,.84,1,p.vx,p.vy,p.vz);
}
function puncture(s,b,point,lost,mode,line,r,seed){
 const q=s.site.line,c=q.cars[2];
 if(q.ruptured||c.body!==b&&!b.units.some(n=>n.vehicle===c.name))return;
 // A shot through a bogie, the end ladder or the access cage is
 // not a puncture. Check the metal or liquid actually removed.
 let metal=false,oil=false;
 for(const a of lost){
  if(a[6]===17)oil=true;
  if(a[6]!==54)continue;
  const x=(a[0]+a[3])*.5*S-c.x,y=(a[1]+a[4])*.5*S-base,z=(a[2]+a[5])*.5*S-track;
  if(Math.abs(x)<4.64&&y*y+z*z<2.22&&y*y+z*z>1.42)metal=true;
 }
 if(!oil&&!metal)return;
 const hot=mode===0||mode===3;
 if(q.pipe){if(hot)light(s,q.pipe,q.pipe.wake.length);return;}
 const h=local(b,...point);
 let y=limit(h[1]-base,-1.38,1.38),z=h[2]-track;
 const d=Math.sqrt(y*y+z*z);
 if(d>.07){y/=d;z/=d;}else{y=0;z=1;}
 const p=q.pipe={u:c.x+limit(h[0]-c.x,-4.43,4.43),v:base+radius*y,w:track+radius*z,ny:y,nz:z,
  f:s.f,seed,flow:1,lit:0,front:0,wake:[],end:-1,trigger:0,spent:false,pop:0,
  run:q.fuseOwner||0,head:limit(.62-.56*y,.08,1),age:0,burn:0};
 mouth(b,p);
 if(mode===1&&line&&r<.14&&b.onRail&&h[1]>base-1.41)c.pinhole=true;
 s.emit(43,p.x,p.y,p.z,p.head,0,p.dx,p.dy,p.dz);
 if(hot)light(s,p,0);
}
function heat(s,x,y,z,reach){
 const p=s.site.line.pipe;if(!p||p.lit||p.spent)return;
 const reach2=(reach+.69)**2;
 for(let i=p.wake.length;i>=0;i--){
  const a=p.wake[i]||p;
  if((a.x-x)**2+(a.y-y)**2+(a.z-z)**2<=reach2){light(s,p,i);return;}
 }
}
export function installTank(w){
 const s=w.solver;
 s.openStock=(b,point,lost,m,line,r,seed)=>puncture(s,b,point,lost,m,line,r,seed);
 s.touchFire=(x,y,z,r)=>heat(s,x,y,z,r);
}
// The small factory punch is bolted to the side of the car. It uses
// the ordinary cutter. It cannot start a leak in a missing vessel.
export function tripPort(w,e){
 const s=w.solver,q=s.site.line,c=q.cars[2],b=c.body;
 if(!e.owner||q.ruptured||!q.phase)return;
 if(e.alt){
  const p=q.pipe;
  if(!p||p.lit||p.end>=0)return;
  // The spark rack covers the last half-second of the jet. A slow
  // flame moves one parcel every two ticks. Use the far end on the
  // approach, the near end as the tanker passes the junction. Outside
  // the rack's reach, the blast really does go off early or late.
  let n=8;
  if(live(s,b)&&b.onRail&&b.vx>1){
   const x=world(b,c.x,base,track)[0];
   n=limit(Math.round(((2-x)*60/b.vx-9)*.5),3,13);
  }
  light(s,p,Math.max(0,p.wake.length-n));return;
 }
 if(q.pipe||c.off||!live(s,b)||b.fieldOwner!=null)return;
 const slot=limit(Number(e.x)||0,-1,1);
 const at=world(b,c.x-1.76+slot*1.85,base-.61,track-1.389);
 const dir=[b.r[6],b.r[7],b.r[8]];
 const origin=at.map((v,i)=>v-.13*dir[i]);
 q.fuseOwner=e.owner;
 s.blast(...at,.088,1,e.seed,{origin,dir,depth:1.39});
 q.fuseOwner=0;
}
function place(s,p,b){
 const v=(6.9+5.26*p.head)*p.flow;
 const a={x:p.x,y:p.y,z:p.z,vx:p.vx+p.dx*v,vy:p.vy+p.dy*v,vz:p.vz+p.dz*v,
  resting:false,wet:0,t:s.f,hot:0};
 p.wake.push(a);
 if(p.wake.length>40){p.wake.shift();if(p.lit)p.front--;}
 // Momentum leaves through the actual cut in the shell.
 if(b&&!b.onRail&&b.fieldOwner==null){
  const j=v*3.15*p.flow;
  wake(b);impulse(b,p.x-b.x,p.y-b.y,p.z-b.z,-p.dx*j,-p.dy*j,-p.dz*j);
 }
}
function spit(s,a){
 const d=1/60;
 a.vy-=9.81*d;
 // Droplets separate from the train as they lose momentum in air.
 a.vx*=.968;a.vz*=.968;
 const v=length(a.vx,a.vy,a.vz),u=v*d;
 const h=v>.001?s.field.ray(a.x,a.y,a.z,a.vx/v,a.vy/v,a.vz/v,u+.003):null;
 const t=h?Math.max(0,(h.d-.006)/v):d;
 a.x+=a.vx*t;a.y+=a.vy*t;a.z+=a.vz*t;
 if(h||a.y<-.45){
  a.vx=a.vy=a.vz=0;a.resting=true;
 }
}
function burst(s,q,c,p,b){
 q.ruptured=p.spent=true;p.pop=s.f;p.end=s.f;p.flow=0;
 const [x,y,z]=b?world(b,c.x,base,track):[p.x,p.y,p.z];
 p.bx=x;p.by=y;p.bz=z;p.speed=b?length(b.vx,b.vy,b.vz):0;
 p.startMass=s.detachedKg;p.cars=q.down||0;
 // The downward pressure pulse can hit a deck or vent down an
 // existing hole. Sweep for the actual receiving surface below it.
 const deck=s.field.ray(x,y,z,0,-1,0,4.16);
 if(deck&&deck.d>.32){
  const dy=deck.d;
  s.bombs.push({at:s.f+3,x,y:y-dy-.78,z,r:2.83*limit(3.14/dy,.71,1.07),
   type:0,ignite:true,seed:p.seed^9621});
 }
 const scale=limit(.84+.24*p.head-.00036*p.age,.68,1.08);
 p.power=scale;
 // Gas escaping through a torn side imparts a kick and an off-axis
 // torque to the surviving stock. The wheels can leave the rail.
 if(b&&b.fieldOwner==null){
  c.struck=true;wake(b);
  const push=Math.min(b.kg,32600)*scale;
  impulse(b,p.x-b.x,p.y-b.y,p.z-b.z,-p.dx*push*6.8,(5.2-p.dy*4.5)*push,-p.dz*push*6.8);
 }
 const vx=b?.vx||0,vy=b?.vy||0,vz=b?.vz||0;
 s.emit(45,x,y,z,scale,17,vx,vy,vz);
 // The second charge is attached to a different bulkhead. Resolve
 // its point at ignition, after the first kick has moved the train.
 const u=b?world(b,c.x-2.51,base,track):[x-2.51,y,z];
 s.bombs.push({at:s.f+1,x:u[0],y:u[1],z:u[2],r:3.03*scale,type:0,ignite:true,seed:p.seed^4094});
}
export function followTank(w){
 const s=w.solver,q=s.site.line,p=q.pipe;
 if(!p||p.done)return;
 const c=q.cars[2],b=live(s,c.body)?c.body:null;
 p.age=s.f-p.f;
 if(p.spent){
  const t=s.f-p.pop;
  if(t===6){
   const a=b?world(b,c.x+2.65,base,track):[p.bx+2.65,p.by,p.bz];
   s.bombs.push({at:s.f+1,x:a[0],y:a[1],z:a[2],r:3.38*p.power,type:0,ignite:true,seed:p.seed^25367});
   s.emit(45,...a,.67*p.power,18,p.speed*.5,1.37,0);
  }
  if(t===26||t===54||t===87){
   const a=b?world(b,c.x,base,track):[p.bx,p.by,p.bz];
   s.emit(44,...a,1.23-.006*t,6,.37,4,1.25);
   s.ignite(...a,3.46,p.seed+t);
  }
  if(t<=270)p.fallen=Math.max(p.fallen||0,s.detachedKg-p.startMass);
  if(t>=330)p.done=true;
 }else{
  if(b)mouth(b,p);
  else if(!p.lit)light(s,p,p.wake.length);
  if(p.end<0&&p.age>468&&!p.lit){p.end=s.f;p.flow=0;}
  if(p.end<0){
   p.flow=Math.sqrt(Math.max(.06,1-p.age/498));
   if(!p.lit&&p.age%3===0)place(s,p,b);
   if(p.age%3===0){
    const v=(6.9+5.26*p.head)*p.flow;
    const jet=s.emit(43,p.x,p.y,p.z,p.flow*(.61+.4*p.head),p.lit?2:1,p.dx*v+p.vx,p.dy*v+p.vy,p.dz*v+p.vz);
    if(jet){jet.vx=p.vx;jet.vy=p.vy;jet.vz=p.vz;}
   }
   if(p.lit){
    const life=s.f-p.lit;
    if(life>=0&&life%2===0){
     const a=p.wake[p.front++];
     if(a){a.hot=s.f;s.emit(44,a.x,a.y,a.z,.81,2,a.vx,a.vy,a.vz);s.ignite(a.x,a.y,a.z,1.2,p.seed+p.front);}
     else if(!p.burn){p.burn=s.f;s.emit(44,p.x,p.y,p.z,1.38,3,p.vx+4*p.dx,p.vy,p.vz+4*p.dz);}
    }
    if(p.burn&&s.f-p.burn>=8)burst(s,q,c,p,b);
   }
  }else if(s.f-p.end>131)p.done=true;
 }
 for(const a of p.wake){
  if(!a.resting)spit(s,a);
  if(!a.hot&&p.lit&&s.f>=p.lit&&p.first&&s.f-p.lit>1){
   const age=s.f-p.lit;
   const d=(a.x-p.first.x)**2+(a.y-p.first.y)**2+(a.z-p.first.z)**2;
   if(d<(.46*age)**2)a.hot=s.f;
  }
  if(a.hot&&s.f-a.hot<101&&(s.f-a.t)%13===0){
   s.emit(44,a.x,a.y,a.z,.717-.005*(s.f-a.hot),4,0,1.12,0);
   if(a.resting&&s.f-a.hot<27)s.ignite(a.x,a.y,a.z,1.19,p.seed+a.t);
  }
 }
}
export function tankStatus(s,q){
 const c=q.cars[2],b=live(s,c.body)?c.body:null,p=q.pipe;
 const [x,y,z]=b?world(b,c.x,base,track):p?.pop?[p.bx,p.by,p.bz]:[c.x,base,track];
 const out={x,y,z,off:c.off,ok:!!b&&!c.lost,vx:b?.vx||0,vy:b?.vy||0,vz:b?.vz||0};
 if(p)Object.assign(out,{source:p.run,age:p.age,wet:!!p.flow,pressure:p.flow,lit:!!p.lit,
  fire:p.burn>0,pop:p.pop?s.f-p.pop:-1,ended:p.end>=0&&!p.spent,lost:p.fallen||0,
  at:p.bx,high:p.by,across:p.bz,span:q.pillars.find(a=>a.x===2)?.failed||false,down:Math.max(0,(q.down||0)-(p.cars||0)),ignition:p.lit?s.f-p.lit:-1});
 if(p?.flow&&b){
  // A compact, body-local port descriptor. The presenter follows
  // interpolated train motion between two authoritative snapshots.
  out.spray=[b.id,p.u,p.v,p.w,p.ny,p.nz,p.vx,p.vy,p.vz,(6.9+5.26*p.head)*p.flow];
 }
 return out;
}
