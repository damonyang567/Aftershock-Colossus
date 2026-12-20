import {environment} from './conditions.js';
// A projecting sign has its own mass and inertia. Resolve the shoes
// on the actual supporting pieces, including shoes on two different
// bays. A single surviving shoe can swivel. With all of them gone the
// panel continues with precisely the velocity it had at separation.
import {U,S,distance2} from './runs.js';
import {length,limit} from './matter.js';
import {impulse,world,wake,rhs} from './motion.js';

export function locateBrackets(frames){
 for(const f of frames)for(const n of f.nodes){
  if(!n.shoes)continue;
  const plates=new Map();
  const panel=n.kind==='fixture'||n.kind==='awning'?(n.peek?.()??n.runs):null;
  for(const shoe of n.shoes){
   const x=shoe.point[0]*U,y=shoe.point[1]*U,z=shoe.point[2]*U;
   let closest=(.48*U)**2;
   for(const other of f.nodes){
    const kind=other.kind;
    if(kind!=='beam'&&kind!=='wall'&&kind!=='slab'&&kind!=='post')continue;
    if(distance2(other.bounds,x,y,z)>=closest)continue;
    for(const a of other.runs){
     const d=distance2(a,x,y,z);
     if(closest>d){closest=d;shoe.owner=other;shoe.pad=a;}
     if(!closest)break;
    }
    if(!closest)break;
   }
   if(!shoe.owner)continue;
   shoe.owner.fasten=true;
   shoe.seat=shoe.point.map((c,i)=>limit(c,shoe.pad[i]*S,shoe.pad[i+3]*S));
   // A blade's iron shoe can stand well clear of the pier.
   // Keep the exposed mounting plate distinct from the buried bolt end.
   if(panel)for(const r of panel)if(r[6]===29&&distance2(r,x,y,z)<1){shoe.iron=true;break;}
   // A base plate rests on the deck in compression. Its bolts only
   // have to resist pullout and shear. Divide a continuous runner
   // among its actual anchors so its bearing area is counted once.
   if(shoe.owner.kind!=='slab'||Math.abs(shoe.seat[1]-n.bounds[1]*S)>.018)continue;
   const foot=n.runs.find(r=>r[1]===n.bounds[1]&&r[0]<=x&&r[3]>=x&&r[2]<=z&&r[5]>=z);
   if(!foot)continue;
   if(!plates.has(foot))plates.set(foot,[]);
   plates.get(foot).push(shoe);
  }
  for(const [foot,anchors]of plates){
   const area=(foot[3]-foot[0])*(foot[5]-foot[2])*S*S;
   for(const shoe of anchors)shoe.bearing=area*6.75e6/anchors.length;
  }
 }
}
export function hang(s,n){
 const a=s.add([{runs:n.runs,kind:n.kind,seat:n.seat,bay:n.bay}]);
 if(!a)return;
 a.fixings=[];
 for(const shoe of n.shoes){
  if(!shoe.owner)continue;
  const j={a,shoe,b:null,panel:null,live:false,broken:false,dx:0,dy:0,dz:0,fx:0,fy:0,fz:0,
   ax:0,ay:0,az:0,bx:0,by:0,bz:0,load:0,slip:0,tick:-1};
  a.fixings.push(j);s.fasteners.push(j);
 }
 return a;
}
// A washer can bridge a small kerf, but not an excavated socket.
function seated(runs,point,iron){
 const x=point[0]*U,y=point[1]*U,z=point[2]*U;
 for(const r of runs)if((!iron||r[6]===29)&&distance2(r,x,y,z)<10)return r;
}
// A through-rod starts inside its post. At release a probe on that end
// would eject the rod sideways, tearing out sound bolts. Seat just those
// probes on the exposed length of the same iron, past any stone casing.
// Keep the entire rod for cutting, inertia and contact once it pulls out.
function socket(field,j,arm){
 const {a,shoe}=j,pad=shoe.pad,v=a.samples;
 const axis=arm[3]-arm[0]>arm[5]-arm[2]?0:2,t=shoe.point[axis]*U;
 if(!v||!field||t<=pad[axis]||t>=pad[axis+3])return;
 const sign=t<(arm[axis]+arm[axis+3])*.5?1:-1,end=sign>0?axis+3:axis;
 // The six leading rolling probes are regenerated as the body turns.
 for(let i=a.rolling?18:0;i<v.length;i+=3){
  const x=a.cx+v[i],y=a.cy+v[i+1],z=a.cz+v[i+2];
  if(distance2(arm,x*U,y*U,z*U)||distance2(pad,x*U,y*U,z*U))continue;
  const at=[x,y,z];
  let hit=field.at(x,y,z);
  if(hit?.owner!==shoe.owner)continue;
  while(hit&&(hit.owner===shoe.owner||hit.owner.kind==='trim'&&hit.owner.frame===shoe.owner.frame)){
   const next=(hit.a[end]+sign*.08)*S;
   if((next-at[axis])*sign<=0||(next-arm[end]*S)*sign>=0)break;
   at[axis]=next;hit=field.at(...at);
  }
  if(hit)continue;
  (j.recess??=[]).push(i+axis,v[i+axis]);
  v[i+axis]=at[axis]-(axis===0?a.cx:a.cz);
 }
}
function intact(j,field){
 const {shoe,a,b}=j;
 const n=shoe.owner;
 if(n.loose&&!b)return false;
 // A cut made before release, or a later split into separate bodies,
 // can leave the fascia and its trim but no iron under this washer.
 if(shoe.iron&&j.panel!==a){
  j.recess=null;
  const arm=seated(a.runs,shoe.point,true);
  if(!arm)return false;
  if(!b)socket(field,j,arm);
  j.panel=a;
 }
 // A radius cut may leave most of the wall but excavate the anchor.
 if(j.cached===b&&n.stamp===j.tick)return j.solid;
 j.cached=b;j.tick=n.stamp;
 const runs=b?b.units.find(u=>u.deck===n)?.runs:n.runs;
 j.solid=!!runs&&!!seated(runs,shoe.seat,false);
 return j.solid;
}
function inv(a,b,x,y,z,X,Y,Z,u,v,w){
 return .61/(rhs(a,x,y,z,u,v,w)+(b?rhs(b,X,Y,Z,u,v,w):0));
}
export function seatBrackets(s,dt){
 for(let i=s.fasteners.length-1;i>=0;i--){
  const j=s.fasteners[i],{a,shoe}=j;
  const atRest=!j.live&&a.sleep&&!j.b;
  j.live=false;
  if(s.moves.byID[a.id]!==a){s.fasteners.splice(i,1);continue;}
  const b=j.b=shoe.owner.carrier||null;
  const held=intact(j,s.field);
  // Check the final gap once after settling and whenever a pier moves.
  if(held&&atRest&&!b)continue;
  const p=world(a,...shoe.seat),q=b?world(b,...shoe.seat):shoe.seat;
  const dx=p[0]-q[0],dy=p[1]-q[1],dz=p[2]-q[2];
  const gap=length(dx,dy,dz);
  // Permanent elongation consumes the remaining pullout travel.
  j.slip=Math.max(j.slip,gap-.006);
  if(!held||gap>.071||j.slip>.044&&j.load>.91){
   j.broken=true;s.fasteners.splice(i,1);wake(a);
   if(j.panel===a&&j.recess)for(let k=0;k<j.recess.length;k+=2)a.samples[j.recess[k]]=j.recess[k+1];
   // Throw scale from the visible shoe, with a louder snap under load.
   if(shoe.iron)s.emit(19,...world(a,...shoe.point),.42+.4*j.load,29);
   else s.emit(19,...p,.62,11);
   continue;
  }
  if(a.sleep&&(!b||b.sleep))continue;
  if(a.sleep)wake(a);
  // Gravity has already advanced the free end one integration
  // step. Its reversible displacement is not a strike on the roof.
  if(b?.sleep&&gap>.003+environment.book.gravity*dt*dt/.217)wake(b);
  // Equal and opposite impulses act at a common point. Using one
  // arm per body avoids a spurious couple across the opening crack.
  const X=(p[0]+q[0])*.5,Y=(p[1]+q[1])*.5,Z=(p[2]+q[2])*.5;
  const x=j.ax=X-a.x,y=j.ay=Y-a.y,z=j.az=Z-a.z;
  const u=j.bx=b?X-b.x:0,v=j.by=b?Y-b.y:0,w=j.bz=b?Z-b.z:0;
  const basis=b&&!b.sleep?b:null;
  j.other=basis;
  j.ix=inv(a,basis,x,y,z,u,v,w,1,0,0);j.iy=inv(a,basis,x,y,z,u,v,w,0,1,0);j.iz=inv(a,basis,x,y,z,u,v,w,0,0,1);
  const gain=.217/dt;
  j.dx=gain*dx;j.dy=gain*dy;j.dz=gain*dz;
  if(shoe.bearing){
   j.nx=b?b.r[3]:0;j.ny=b?b.r[4]:1;j.nz=b?b.r[5]:0;
   j.bearing=dt*shoe.bearing;
  }
  j.limit=dt*shoe.strength*(1-.57*limit(j.slip/.05,0,1));j.live=true;
  j.fx=j.fy=j.fz=0;
 }
}
export function pullBrackets(pins){
 for(const j of pins){
  if(!j.live)continue;
  const a=j.a,b=j.other,x=j.ax,y=j.ay,z=j.az;
  let u=a.vx+a.wy*z-a.wz*y+j.dx,v=a.vy+a.wz*x-a.wx*z+j.dy,w=a.vz+a.wx*y-a.wy*x+j.dz;
  if(b){
   u-=b.vx+b.wy*j.bz-b.wz*j.by;
   v-=b.vy+b.wz*j.bx-b.wx*j.bz;
   w-=b.vz+b.wx*j.by-b.wy*j.bx;
  }
  let fx=j.fx-u*j.ix,fy=j.fy-v*j.iy,fz=j.fz-w*j.iz;
  // Separate the compressive reaction before limiting bolt demand.
  let support=0;
  if(j.bearing){
   support=limit(fx*j.nx+fy*j.ny+fz*j.nz,0,j.bearing);
   fx-=support*j.nx;fy-=support*j.ny;fz-=support*j.nz;
  }
  const demand=length(fx,fy,fz);
  if(demand>j.limit){const k=j.limit/demand;fx*=k;fy*=k;fz*=k;j.load=1;}
  else j.load=demand/j.limit;
  if(support>0){fx+=support*j.nx;fy+=support*j.ny;fz+=support*j.nz;}
  impulse(a,x,y,z,fx-j.fx,fy-j.fy,fz-j.fz);
  if(b)impulse(b,j.bx,j.by,j.bz,j.fx-fx,j.fy-fy,j.fz-fz);
  j.fx=fx;j.fy=fy;j.fz=fz;
 }
}
export function bracketLoad(s){
 for(const j of s.fasteners)if(j.live){
  const a=j.a;
  if(j.fy>0){
   const first=a.seatFrame!==s.moves.frame;
   s.moves.bearing(a,j.b,j.shoe.owner,j.fy,a.x+j.ax,a.y+j.ay,a.z+j.az);
   s.moves.footprint(a,j.ax,j.az);
   // The support tree remembers one parent. Register the other piers
   // too so even a cut through an unloaded upper bolt wakes the sign.
   if(first)for(const k of a.fixings)if(k.live&&!k.b&&k.shoe.owner!==a.support){
    const extra=a.braces??=[];
    if(!extra.includes(k.shoe.owner))extra.push(k.shoe.owner);
   }
  }
  // Two opposed bolts can brace an overhanging sign in much the
  // same way as a side wall. A single surviving pivot cannot.
  for(const k of a.fixings)if(k!==j&&k.live&&k.fx*j.fx+k.fz*j.fz<0){
   a.wallLoad+=Math.sqrt(j.fx*j.fx+j.fz*j.fz);break;
  }
 }
}
