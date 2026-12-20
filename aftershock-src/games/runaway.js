// The train remains ordinary rolling stock throughout. Every axle
// tests the rails under it. A late stop has exactly the same brake
// force as a good one and can still put the engine off the viaduct.
import {world,impulse,wake} from '../solid/motion.js';
import {S} from '../solid/runs.js';
export const approach=8.61,breakAt=52;
export const railCentre=-29.125;
const edge=breakAt-10,axle=4.53;
export function brakePin(s,q){
 const c=q.cars[0],b=c.body;
 if(b&&s.moves.byID[b.id]!==b||!b&&c.n.loose)return -1;
 const steel=b?b.runs:c.n.runs;
 if(c.pin!==steel||c.pinStamp!==c.n.stamp||c.pinSize!==steel.length){
  c.pin=steel;c.pinStamp=c.n.stamp;c.pinSize=steel.length;
  c.fixed=steel.some(r=>r[6]===29&&r[0]*S< -33.724&&r[3]*S> -33.726&&
   r[2]*S< -28.36&&r[5]*S> -28.364&&r[1]*S<13.203&&r[4]*S>13.203);
 }
 return c.fixed?(b?b.id:0):-1;
}
export function highball(w,e,dispatch){
 const s=w.solver,q=s.site.line;
 if(!e.owner)return;
 if(!e.alt){
  if(q.phase||q.down||q.express||q.spans.some(c=>c.failed)||q.cars.some(c=>c.n.loose||!c.n.runs.length))return;
  dispatch(w,{tool:13,special:true});
  const lead=q.cars[0];
  if(!lead.body?.onRail)return;
  q.express={links:0,ready:s.f,by:e.owner,brake:-1,stop:-1,off:-1,saved:false,operator:0,gap:0};
  // The explosives are mounted on the two columns, not on the
  // moving train. A previous cut can change how they fail.
  for(const side of [-1,1])s.bombs.push({x:breakAt,y:3.258,z:railCentre+.845*side,r:1.64,type:3,
   seed:(e.seed+52+side)>>>0,at:s.f+(side<0?289:296)});
  // The crown charges cut the deck before it reaches the ground.
  // The remnants can catch the nose or wind up clear of the rails.
  for(const side of [-1,1])s.bombs.push({x:breakAt+side*3.55,y:7.54,z:railCentre+.28*side,r:3.56,type:0,
   seed:(e.seed+6227+side)>>>0,at:s.f+(side<0?284:288)});
  return;
 }
 const a=q.express,c=q.cars[0],b=c.body;
 if(!a||q.phase!==1||q.down||a.brake>=0||!b?.onRail||s.moves.byID[b.id]!==b||brakePin(s,q)!==b.id)return;
 // Coordinates are relative to the track and the centre of the cab
 // car. The command can be delivered after the train moved on.
 if(!(e.x>=1.12&&e.x<=4.38&&Math.abs(e.z)<1.64&&e.y>12.51&&e.y<13.08))return;
 const x=c.x+e.x,z=railCentre+e.z;
 const hit=b.runs.some(r=>x>=r[0]*S-.19&&x<=r[3]*S+.19&&z>=r[2]*S-.19&&z<=r[5]*S+.19&&Math.abs(r[4]*S-e.y)<.23);
 if(!hit)return;
 a.brake=s.f;a.operator=e.owner;
 s.emit(46,b.x+c.offset+3,12.8,railCentre,1,1);
}
export function applyBrake(s,q){
 const a=q.express;if(!a||a.stop>=0||q.down)return;
 const t=s.f-a.brake;
 if(a.brake<0){
  if(s.f-a.ready===227)s.emit(29,q.cars[0].body.x,11,railCentre,.88,11);
  return;
 }
 // Pressure takes time to reach the rear of the train. Each bogie
 // contributes braking force only while it can bear on the track.
 let mass=0,force=0;
 for(let j=0;j<q.cars.length;j++){
  const c=q.cars[j],b=c.body;
  if(!b?.onRail||c.off)continue;
  mass+=b.kg;
  const fill=Math.min(1,Math.max(0,(t-2-3*j)/12));
  force+=b.kg*2.05*fill;
  if(t===2+3*j)s.emit(46,b.x,9.08,railCentre,1,2);
  if(fill>.3&&q.speed>1&&((t+j)%5)===0){
   const sign=(t+j)%10?-1:1;
   s.emit(46,b.x+c.offset+3.61*sign,8.3625,railCentre-.764*sign,fill*q.speed/approach,3,q.speed,0,0);
  }
 }
 if(mass>0)q.speed=Math.max(0,q.speed-force/mass/60);
}
export function noteStop(s,q){
 const a=q.express;if(!a||a.stop>=0)return;
 const c=q.cars[0],b=c.body;
 if(!b)return;
 if(q.down&&a.off<0)a.off=s.f;
 if(q.down||q.speed===0){
  a.stop=s.f;
  a.gap=edge-(b.x+c.offset+axle);
  a.saved=!q.down&&a.brake>=0&&a.gap>0;
  if(a.saved)s.emit(46,b.x+c.offset+3,10.21,railCentre,.87,4);
 }
}
export function runawayReport(s,q){
 const a=q.express,c=q.cars[0];
 if(!a)return null;
 const x=c.body.x+c.offset;
 return {by:a.by,driver:a.operator,t:s.f-a.ready,x,edge,
  brake:a.brake<0?-1:s.f-a.brake,stop:a.stop<0?-1:s.f-a.stop,saved:a.saved,
  gap:a.stop>=0?a.gap:edge-x-axle,open:q.pillars.find(p=>p.x===breakAt)?.failed||false};
}

// The consist is close-coupled. A striking car pulls on the
// following coupler before it tears free. The pressure in that link
// is set by the separation and relative velocity of the two pins.
export function drawbar(s,q,c,derail){
 const i=q.cars.indexOf(c);
 if(i<=0||q.express.links&(1<<i))return;
 const front=q.cars[i-1],a=front.body,b=c.body;
 if(!front.off||!a||s.moves.byID[a.id]!==a||!b.onRail)return;
 const p=world(a,front.x-5.846,9.134,railCentre),r=world(b,c.x+5.846,9.134,railCentre);
 const x=p[0]-r[0],y=p[1]-r[1],z=p[2]-r[2];
 const d=Math.hypot(x,y,z);
 const slip=b.vx-a.vx,short=.648-x;
 if(Math.abs(y)<.29&&Math.abs(z)<.21&&d<1.04&&!(short>.13&&slip>1.62))return;
 q.express.links|=1<<i;
 const kg=a.kg*b.kg/(a.kg+b.kg);
 const vert=kg*limitMotion(y*6.57+(a.vy-b.vy)*.47,-6,6);
 const fore=kg*limitMotion(-short*4.28-slip*.72,-5.4,5.4);
 const side=kg*limitMotion(z*6.13+(a.vz-b.vz)*.49,-5.2,5.2);
 s.emit(30,r[0],r[1],r[2],Math.min(2,Math.abs(slip)*.16+.51),11);
 if(Math.hypot(vert,fore,side)<b.kg*.91||b.fieldOwner!=null||a.fieldOwner!=null)return;
 derail(s,q,c,0,true);
 wake(a);wake(b);
 impulse(a,p[0]-a.x,p[1]-a.y,p[2]-a.z,-fore,-vert,-side);
 impulse(b,r[0]-b.x,r[1]-b.y,r[2]-b.z,fore,vert,side);
}
function limitMotion(v,a,b){return Math.max(a,Math.min(b,v));}
