import {trace} from '../solid/tools.js';
import {crawler} from '../solid/crawler.js';
import {limit} from '../solid/matter.js';
import {wake,world} from '../solid/motion.js';
import {credit} from './rounds.js';
import {bays,cityBays,miamiBays} from './loadingBays.js';

// Reserve a whole blade-width of street, including the rear swing.
// A later driver takes a different bay, even on the same input tick.
const ax=[1,0,-1,0],az=[0,-1,0,1];
function space(s,x,z,side){
 const floor=s.field.ray(x,1.2,z,0,-1,0,1.85,false);
 if(!floor||floor.d<.95)return null;
 const y=1.2-floor.d;
 const near=new Set();s.field.gather(x,y+1.65,z,4.6,near);
 const u=x+.34*ax[side],v=z+.34*az[side],width=side%2?2.06:2.82,depth=side%2?2.82:2.06;
 const lo=(u-width)*80,hi=(u+width)*80,front=(v-depth)*80,back=(v+depth)*80;
 for(const n of near){
  if(n.loose)continue;
  for(const a of n.runs)if(a[4]>(y+.19)*80&&a[1]<(y+3.56)*80&&a[0]<hi&&a[3]>lo&&a[2]<back&&a[5]>front)return null;
 }
 for(const b of s.moves.bodies.values()){
  if(b.radius<.18||Math.abs(b.y-y-1.6)>1.8+b.radius)continue;
  if(Math.abs(b.x-u)<width+b.radius&&Math.abs(b.z-v)<depth+b.radius)return null;
 }
 return y+.18;
}
// A machine lost beyond the map must not trap its driver in a loop
// where boarding immediately throws them back out of the cab.
export function inBounds(b){
 const a=b.d21?.area;
 if(a)return b.x>=a[0]&&b.x<=a[3]&&b.z>=a[2]&&b.z<=a[5]&&b.y>=-2.1;
 return Math.abs(b.x)<=62&&b.z>=-157&&b.z<=102&&b.y>=-2.1;
}
export function board(w,e){
 const s=w.solver,p=w.state.patrol;
 if(!e.owner||p.rides.has(e.owner)||w.state.hands.has(e.owner)||w.state.bird?.pilot===e.owner||!Number.isFinite(e.ox+e.oz))return;
 let r=p.cars.find(r=>r.dozer&&!r.owner&&r.reserved===e.owner&&inBounds(r.b)&&s.moves.byID[r.b.id]===r.b&&r.b.kg>=r.integrity*.77&&r.b.r[4]>.5&&r.b.fieldOwner==null);
 if(!r){
  const count=p.cars.filter(r=>r.dozer);
  if(count.length>=20||count.filter(q=>q.reserved===e.owner).length>=3)return;
  let choice=null;
  const rank=a=>(a[0]-e.ox)**2+(a[1]-e.oz)**2+(a[1]===12.5?600:0);
  const local=w.game?.id===102?miamiBays:cityBays;
  for(const site of [...local].sort((a,b)=>rank(a)-rank(b))){
   const y=space(s,...site);if(y==null)continue;
   choice=[...site,y];break;
  }
  if(!choice)return;
  const [x,z,side,y]=choice,unit=crawler(x,y,z,side);
  const b=s.moves.add([unit]);if(!b)return;
  s.built+=b.cells;b.vehicle=true;b.street=true;
  // Sacrificial armour takes two close hits. A single fuel cascade
  // hammers one plate, even if several cylinders burst together.
  b.plating=2;b.strikeAt=-60;
  const bay=bays.findIndex(a=>a[0]===x&&a[1]===z&&a[2]===side);
  // A rigid body keeps its own finish after the operator steps off.
  b.d21={frame:(bay+1)*256+Math.round(y*80)+128,left:0,right:0};
  if(local===miamiBays)b.d21.area=s.site.playArea;
  r={b,dozer:true,side,reserved:e.owner,name:'D-21 Bulldozer',integrity:b.kg,bottom:b.y,
   x0:x,y0:y,z0:z,cutAt:-100,work:0,slide:0};
  p.cars.push(r);
 }
 const b=r.b;
 if(b.sleep){wake(b);s.moves.awake++;}
 b.crawler=true;r.owner=e.owner;r.control=null;r.stopped=false;r.last=w.tick;r.direction=0;r.since=w.tick;
 p.rides.set(e.owner,r);
}
// Wake only the material across the blade. Match the impulse to the
// speed of the tracks and send loose loads up the curl of the blade.
function sweep(s,r,x,y,z,u,v,drive){
 const b=r.b;
 for(const q of s.moves.bodies.values()){
  if(q===b||q.onRail||q.trainHull||q.fieldOwner!=null||q.crawler||q.kg>32000)continue;
  const dx=q.x-x,dz=q.z-z,reach=Math.min(q.radius,2.3);
  const ahead=dx*u+dz*v;
  if(ahead<-.2||ahead>.58+reach||Math.abs(q.y-y)>.87+reach||Math.abs(dx*v-dz*u)>1.95+reach)continue;
  const push=limit(drive-q.vx*u-q.vz*v,0,5.2)*Math.min(1,8500/(q.kg+1));
  if(push<.03)continue;
  if(q.sleep){wake(q);s.moves.awake++;}
  q.vx+=push*u;q.vz+=push*v;q.vy+=Math.min(1.8,push*.23);
 }
}
// Probe the three longitudinal strips in turn. Use the normal fracture
// path for static stock, with no blast wave, fireball or street crater.
function blade(s,r,u,v,high){
 const point=world(r.b,r.x0+ax[r.side]*2.93,r.y0+.87,r.z0+az[r.side]*2.93);
 const [x,y,z]=point;
 sweep(s,r,x,y,z,u,v,high?11.5:6.9);
 if(s.chips.all.length&&s.f%12===r.b.id%12)s.chips.wake(x-u*.46,y-.45,z-v*.46,2.26,2.6);
 if(s.f<r.cutAt)return;
 r.cutAt=s.f+(high?3:5);
 for(let i=0;i<3;i++){
  const side=[0,-1.32,1.32][(i+r.work)%3],px=x-v*side,pz=z+u*side;
  for(const h of [.16,-.49,1.11]){
   const q=s.field.ray(px-u*.62,y+h,pz-v*.62,u,0,v,high?1.47:1.13,false);
   if(!q||q.owner?.kind==='road'||q.owner?.paving)continue;
   // Transfer an intact parked car onto its wheels instead of cutting
   // straight through the tank. It remains a movable, flammable car.
   if(q.owner?.kind==='vehicle'&&!q.owner.loose&&q.owner.data.kg<16000){
    const n=q.owner;
    if(n.stream||n.drive?.truck)continue;
    s.unpin(n);
    const car=s.add([{runs:n.runs,kind:'vehicle',object:n.tag,seat:0,bay:-1}]);
    if(car){car.vehicle=true;car.vx=u*5;car.vz=v*5;car.vy=.97;}
    r.struck=s.f;return;
   }
   const before=s.total,at=q.d-.54,cy=y+Math.max(.06,h);
   const seed=(Math.imul(s.f,1664525)^r.owner^r.work)>>>0;
   s.blast(px+u*at,cy,pz+v*at,high?1.38:1.17,2,seed,null,null,null,{blade:true});
   if(s.total===before)continue;
   r.work=(r.work+i+1)%3;r.struck=s.f;
   credit(s,r.owner,before);
   s.emit(3,px+u*at,cy,pz+v*at,high?1.25:.81,q.m||5,u,.4,v);
   return;
  }
 }
}
// A short high-pressure stroke can crack a beam that is wedged above
// the mouldboard. Only the first contacted load takes the stroke.
function ram(s,r,u,v){
 const b=r.b;
 const [x,y,z]=world(b,r.x0+ax[r.side]*2.93,r.y0+.9,r.z0+az[r.side]*2.93);
 r.pulse=s.f;
 b.vx+=u*3.8;b.vz+=v*3.8;b.vy+=.65;
 sweep(s,r,x,y,z,u,v,17);
 const before=s.total;
 for(const height of [.15,1.27,-.49])for(const side of [0,1.29,-1.29]){
  const px=x-u*1.69-v*side,pz=z-v*1.69+u*side;
  const hit=trace(s,px,y+height,pz,u,0,v,3.12,b);
  if(!hit||hit.owner?.paving||hit.owner?.kind==='road'||hit.body?.crawler||hit.body?.fieldOwner!=null)continue;
  const at=[px+u*hit.d,y+height,pz+v*hit.d];
  const seed=(s.f*3217+r.owner)>>>0;
  if(hit.body){
   if(hit.body.vehicle||hit.body.trainHull)continue;
   s.cutDynamic(hit.body,at,1.46,1,seed,null);
  }else if(hit.owner)s.blast(...at,1.71,2,seed,null,null,null,{blade:true});
  if(s.total>before){
   credit(s,r.owner,before);s.emit(3,...at,1.67,hit.m||5,u,.2,v);
   r.struck=s.f;return;
  }
 }
}
export function tracks(w,r,dx,dz){
 const s=w.solver,b=r.b,c=r.control,brake=!!c?.y;
 const x=limit(c?.x||0,-1,1),z=limit(c?.z||0,-1,1),high=!!c?.alt;
 if(b.sleep){if(!x&&!z&&!c?.dx)return;wake(b);s.moves.awake++;}
 const norm=Math.max(.01,Math.hypot(dx,dz)),u=dx/norm,v=dz/norm;
 if(b.y>r.bottom+.51&&!b.grounded||b.r[4]<.48)return;
 const forward=b.vx*u+b.vz*v,side=-b.vx*v+b.vz*u;
 // Integrate the two belts independently. A pivot runs them in
 // opposite directions, and pausing or replaying freezes both.
 const belt=b.d21;
 belt.left+=(forward-b.wy*1.18)/60;belt.right+=(forward+b.wy*1.18)/60;
 const speed=brake?0:x*(x>0?(high?11.6:6.8):4.9);
 const force=brake?.82:high?.585:.376;
 const next=forward+limit(speed-forward,-force,force);
 // Track cleats pull the nose up a curb instead of pinning the flat
 // undercarriage against its vertical face. Only climb a low road lip.
 if(x&&!brake&&Math.abs(forward)<1.6&&b.hit?.owner?.kind==='road'&&
    b.hit.y>b.y-.69&&b.hit.y<b.y-.32&&b.y<r.bottom+.21&&s.f-(r.climb??-30)>12){
  r.climb=s.f;
  b.vy=Math.max(b.vy,1.97);
 }
 b.vx=next*u-side*.52*v;b.vz=next*v+side*.52*u;
 b.wy+=limit(-z*(1.53-.051*Math.min(11,Math.abs(next)))-b.wy,-.34,.34);
 b.wx=.5*b.wx-1.96*b.r[5];b.wz=.5*b.wz+1.96*b.r[3];
 r.slide=Math.abs(side);r.power=high&&x>0&&!brake;
 if(!brake&&c?.dx>0&&s.f-(r.pulse??-100)>=64)ram(s,r,u,v);
 else if(x>0&&!brake)blade(s,r,u,v,high);
}
