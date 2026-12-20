// Air expelled between closing floors. The edge of the failing plate
// carries its own perimeter panels. Their lower lips move and rotate
// with the plate, so each opening emits from its true world position.
import {transmit} from './airways.js';
import {dims,S} from './runs.js';
import {limit} from './matter.js';
import {world} from './motion.js';
export function outlets(b,seat,zone,speed){
 const cx=(zone[0]+zone[3])*.5,cz=(zone[2]+zone[5])*.5;
 const w=zone[3]-zone[0],d=zone[5]-zone[2];
 if(w<100||d<100)return null;
 const edges=[];
 let length=0;
 for(const n of b.units){
  if(n.seat!==seat||n.kind!=='wall')continue;
  const a=dims(n.runs),long=a[3]-a[0]>a[5]-a[2];
  const span=(long?a[3]-a[0]:a[5]-a[2])*S;
  if(span<.85)continue;
  const dx=(a[0]+a[3])*.5-cx,dz=(a[2]+a[5])*.5-cz;
  if(long?Math.abs(dz)<d*.386:Math.abs(dx)<w*.386)continue;
  const side=long?Math.sign(dz):Math.sign(dx);
  const r=b.r,k=long?6:0;
  const nx=side*r[k],ny=side*r[k+1],nz=side*r[k+2];
  if(Math.abs(ny)>.81)continue;
  const z=long?a[side<0?2:5]*S:(a[2]+a[5])*S*.5;
  const x=long?(a[0]+a[3])*S*.5:a[side<0?0:3]*S;
  const y=Math.min(zone[1],a[1])*S-.23;
  const p=world(b,x,y,z);
  const t=long?0:6;
  edges.push({x:p[0],y:p[1],z:p[2],nx,ny,nz,ux:r[t],uy:r[t+1],uz:r[t+2],span});
  length+=span;
 }
 if(!edges.length)return null;
 // Area times approach speed gives the volume flow. Interior openings
 // divert part of the air to adjoining bays. The unsealed gap determines
 // the velocity and changes as the plate closes onto a growing debris bed.
 const area=w*d*S*S,perimeter=(w+d)*S*2;
 const flow=area*limit(speed,0,24);
 const opening=length*1.47+Math.max(0,perimeter-length)*.873;
 const speedOut=Math.min(25.6,flow/Math.max(1,opening));
 return {edges,speed:speedOut,area};
}

// A closing bay starts expelling air before its slab fractures. Its
// sash supplies the position of the outlet and the two decks give
// the swept volume. Lateral travel and a common rotation do not pump.
export function windowEdge(n,head){
 const a=n.bounds,d=head.bounds;
 const wide=a[3]-a[0]>a[5]-a[2],axis=wide?2:0;
 const sign=a[axis]+a[axis+3]>=d[axis]+d[axis+3]?1:-1;
 const span=Math.max(a[3]-a[0],a[5]-a[2])*S;
 const depth=(d[axis+3]-d[axis])*S;
 const height=(a[4]-a[1])*S;
 if(height<.52||span<.73||depth<.8)return null;
 return {x:(a[0]+a[3])*.5*S,y:a[4]*S,z:(a[2]+a[5])*.5*S,
  wide,sign,span,area:span*depth*.63,height,closed:0,prior:0,released:0};
}
export function squeeze(s,link,t){
 const a=link.edge,b=link.body;
 if(!a||a.released>=a.height||!t)return;
 const {x,y,z}=a,lower=b?world(b,x,y,z):[x,y,z],upper=world(t,x,y,z);
 const dx=lower[0]-upper[0],dy=lower[1]-upper[1],dz=lower[2]-upper[2];
 const m=b?.r;
 const h=limit(m?m[3]*dx+m[4]*dy+m[5]*dz:dy,0,a.height);
 const speed=(h-a.prior)*60;a.prior=h;
 if(h<=a.closed)return;
 a.closed=h;
 const step=h-a.released;
 if(step<.142&&h<a.height)return;
 a.released=h;
 if(speed<.255||step<.01)return;
 const volume=step*a.area;
 // Use the unblocked part of the slot and the leakage through doors.
 // As the aperture closes the stream narrows and gains speed.
 const opening=Math.max(.17,a.height-h),u=(a.wide?6:0),k=a.sign;
 const exit=limit((a.area*speed)/(a.span*opening+.287*a.area),.23,23.4);
 const nx=m?m[u]*k:(a.wide?0:k),ny=m?m[u+1]*k:0,nz=m?m[u+2]*k:(a.wide?k:0);
 const drop=.45*opening+h;
 const X=lower[0]+nx*.41-(m?m[3]*drop:0);
 const Y=lower[1]+ny*.41-(m?m[4]*drop:drop);
 const Z=lower[2]+nz*.41-(m?m[5]*drop:0);
 const ev=s.emit(23,X,Y,Z,volume,6,nx*exit,ny*exit,nz*exit);
 if(!ev)return;
 const j=a.wide?0:6;
 ev.slot=[a.span,opening,m?m[j]:a.wide?1:0,m?m[j+1]:0,m?m[j+2]:a.wide?0:1,exit];
 transmit(s,link,ev,exit);
 if(b){
  // Add the velocity of the vent itself, including its rotation.
  ev.dx+=b.vx+b.wy*(Z-b.z)-b.wz*(Y-b.y);
  ev.dy+=b.vy+b.wz*(X-b.x)-b.wx*(Z-b.z);
  ev.dz+=b.vz+b.wx*(Y-b.y)-b.wy*(X-b.x);
 }
}
