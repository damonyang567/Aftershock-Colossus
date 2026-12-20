// Distance is integrated on the room's 60 Hz clock. A low impulse
// clears the tube, then the motor lights. The body's nose is always
// the leading point of the swept contact test.
import {length} from './matter.js';
const curve=[13.4,17.5,22.8,29.64,36.93,43.4,49.75,54.7,57.4];
const cruise=58.6;
export function motor(age){return age<curve.length?curve[age]:cruise;}
export const drop=2.78;
export function thrust(b){
 const velocity=motor(b.age);
 b.vx=b.dx*velocity;b.vy=b.dy*velocity-(b.age-(b.foldAge||0))*(1/60)*drop;b.vz=b.dz*velocity;
}
function flightTime(d){
 let n=0;
 for(const v of curve){
  if(d<=v/60)return n/60+d/v;
  d-=v/60;n++;
 }
 return n/60+d/cruise;
}
export function barrel(a){
 const {ox,oy,oz,dx,dy,dz}=a;
 const flat=Math.sqrt(dx*dx+dz*dz)||1;
 const rx=-dz/flat,rz=dx/flat;
 const side=a.alt?0:.229,down=a.alt?.125:.192;
 const px=ox+dx*.845+side*rx-down*rz*(-dy);
 const py=oy+dy*.845-down*flat;
 const pz=oz+dz*.845+side*rz-down*rx*dy;
 const x=a.x-px,y=a.y-py,z=a.z-pz;
 const d=Math.sqrt(x*x+y*y+z*z);
 const near=d<.48||x*dx+y*dy+z*dz<.15;
 if(near)return {x:ox,y:oy,z:oz,dx,dy,dz};
 const t=flightTime(d),rise=drop*.5*t*Math.max(0,t-1/60),k=1/Math.sqrt(x*x+(y+rise)*(y+rise)+z*z);
 return {x:px,y:py,z:pz,dx:x*k,dy:(y+rise)*k,dz:z*k};
}
// Zero a new sighted launch before recording it. The barrel already
// compensates for gravity over the straight range, but an elevated
// bore changes the motor distance and thus the time spent falling.
// Keep the recorded launch compatible with the original flight solver.
export function zeroRocket(a){
 const p=barrel(a),x=a.x-p.x,y=a.y-p.y,z=a.z-p.z;
 const flat=x*x+z*z;
 if(flat+y*y<40*40)return;
 let mark=y;
 for(let i=0;i<4;i++){
  const t=flightTime(Math.sqrt(flat+mark*mark));
  const lift=drop*.5*t*(t-1/60),up=mark+lift;
  const flight=flightTime(Math.sqrt(flat+up*up));
  if(flight>325/60)return;
  mark=y+drop*.5*flight*(flight-1/60)-lift;
 }
 a.y=p.y+mark;
}
export function prime(s,a,test){
 // Keep only the fixed stock ID on the round. Use it for both the
 // initial sweep out of the tube and every subsequent flight segment.
 const p=barrel(a),omit=s.site?.launchSkip?.(a);
 const x=p.x-a.ox,y=p.y-a.oy,z=p.z-a.oz,d=Math.sqrt(x*x+y*y+z*z);
 if(d>.001&&test(s,a.ox,a.oy,a.oz,x/d,y/d,z/d,d,null,omit)){
  // The tube touched a close wall. No shot through its back.
  p.x=a.ox;p.y=a.oy;p.z=a.oz;p.dx=x/d;p.dy=y/d;p.dz=z/d;
 }
 const v=curve[0];
 s.rounds.push({...p,vx:p.dx*v,vy:p.dy*v,vz:p.dz*v,kind:0,owner:a.owner,seed:a.seed,age:0});
 if(omit!=null)s.rounds[s.rounds.length-1].omit=omit;
 // Rocket actions reuse the material byte, preserved by both seat
 // transport and strike history. Ordinary construction materials are < 81.
 if(a.mat===241||a.mat===242||a.mat===243||a.mat===250)s.rounds[s.rounds.length-1].payload=a.mat;
 const e=s.emit(36,p.x,p.y,p.z,1,0,p.dx,p.dy,p.dz);
 if(e){e.owner=a.owner;e.seed=a.seed;}
}

// The cannon moves before each 60 Hz gravity step. Over n full ticks
// and a fraction f, continuous compensation lifts the shot too far by
// g*(n+f*f)/(2*60*60). Zero new sights here, keeping recorded launches
// and the late-join solver on exactly the same ballistic path.
export function zeroCannon(a){
 const x=a.x-(a.ox-.17*a.dz),z=a.z-(a.oz+.17*a.dx),y=a.y-(a.oy-.14);
 const flat=x*x+z*z;
 let offset=0;
 // Adjusting elevation also changes flight time on steep shots.
 for(let i=0;i<3;i++){
  const h=y-offset,ticks=Math.max(.1,Math.sqrt(flat+h*h))*60/113;
  const n=Math.floor(ticks),f=ticks-n;
  offset=9.81*(n+f*f)/7200;
 }
 a.y-=offset;
}
// Shared by a live shot and a delayed non-contact shot. Both paths
// must round the initial velocity and apply gravity in the same order.
export function slugRound(a,gravity){
 const {x,y,z,ox,oy,oz,dx,dz,seed}=a;
 const px=ox-.17*dz,py=oy-.14,pz=oz+.17*dx;
 const range=Math.max(.1,length(x-px,y-py,z-pz));
 const t=range/113;
 return {x:px,y:py,z:pz,vx:(x-px)/t,vy:(y-py)/t+t*gravity*.5,vz:(z-pz)/t,
  kind:1,owner:a.owner,seed,age:0};
}
