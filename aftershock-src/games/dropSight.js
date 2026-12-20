import {grid} from '../stage.js';
import {state as s} from '../state.js';
import {project} from './contract.js';

// The mission strip reads this result synchronously. Keep one projection
// and one report, including when the worker sends a fresh object per tick.
const at=[0,0,0],report={name:undefined,paid:false,good:false};
const step=.18,segments=34;
// All countdowns fit in the same short, fixed flight window.
function captions(note){
 const labels=[],last=Math.round(step*segments*10);
 for(let i=0;i<=last;i++)labels.push(note+'   '+(i/10).toFixed(1)+' s');
 return labels;
}
const drop=captions('DROP'),paid=captions('PAID'),impact=captions('IMPACT');
const noFee=captions('NO FEE'),light=captions('TOO LIGHT'),close=captions('TOO CLOSE'),slow=captions('TOO SLOW');
// Keep changing doubles in one reusable record. Module-scope number
// assignments can box a fresh position and velocity on every sample.
const trace={x:0,y:0,z:0,vx:0,vy:0,vz:0,revision:-1,hit:false,owner:0,tenths:0,travel2:0,speed2:0};
let pickupName,pickupLabel='PICKUP';

// Trace the free centre against the live street. Cache geometry only:
// a second pilot can earn a fee without changing this load's trajectory.
function predict(b){
 const {x:px,y:py,z:pz,vx,vy,vz}=b;
 if(!b.free||py<2||b.mass<18||!Number.isFinite(px+py+pz+vx+vy+vz+b.mass))return false;
 if(trace.revision===grid.revision&&trace.x===px&&trace.y===py&&trace.z===pz&&
    trace.vx===vx&&trace.vy===vy&&trace.vz===vz)return trace.hit;
 trace.x=px;trace.y=py;trace.z=pz;trace.vx=vx;trace.vy=vy;trace.vz=vz;
 trace.revision=grid.revision;trace.hit=false;
 const u=vx*step,w=vz*step,horizontal2=u*u+w*w;
 let x=px,y=py,z=pz;
 for(let i=1;i<=segments;i++){
  // Gravity is applied before translation at 60 Hz in the solver.
  const t=i*step,Y=py+(vy-4.905*(t+1/60))*t,v=Y-y;
  const d=Math.sqrt(horizontal2+v*v);
  if(d>1e-6){
   const q=grid.ray(x,y,z,u/d,v/d,w/d,d+.0001,true);
   if(q){
    const k=Math.min(1,q.d/d),seconds=(i-1+k)*step;
    if(!(seconds>=.36))return false;
    at[0]=x+u*k;at[1]=y+v*k;at[2]=z+w*k;
    const dx=at[0]-px,dy=at[1]-py,dz=at[2]-pz;
    const normal=q.nx*vx+q.ny*(vy-9.81*seconds)+q.nz*vz;
    trace.travel2=dx*dx+dy*dy+dz*dz;trace.speed2=normal*normal;
    trace.tenths=Math.round(seconds*10);trace.owner=q.owner;trace.hit=true;
    return true;
   }
  }
  if(Y< -2)break;
  x+=u;y=Y;z+=w;
 }
 return false;
}
export function sight(load,compact,phone){
 if(!load){
  const target=s.airTarget;
  if(target&&s.airReady){
   if(pickupName!==target[3]){
    pickupName=target[3];pickupLabel=typeof pickupName==='string'?pickupName.toUpperCase():'PICKUP';
   }
   project(target,s.airQueued?'ARMED':pickupLabel,'#ffd57d',compact,phone);
  }
  return;
 }
 if(!predict(load))return;
 const book=s.addresses,list=s.status?.freight?.stops;
 const name=book?.names?.[book.ids?.[trace.owner]];
 report.name=name;report.paid=!!name&&!!list?.includes(name);
 // A full stop bounds the work in freight.deliver. Spin, moving stock
 // and the solved impulse can still change the actual payment.
 let label=drop;
 if(report.paid)label=paid;
 else if(list?.length>=3)label=impact;
 else if(!name)label=noFee;
 else if(load.mass<85)label=light;
 else if(trace.travel2<=4.5*4.5)label=close;
 else if(trace.speed2<=5.4*5.4||.5*load.mass*trace.speed2<=4300)label=slow;
 report.good=label===drop;
 project(at,label[trace.tenths],report.good?'#96ffd0':'#ffdc8e',compact,phone,true);
 return report;
}
