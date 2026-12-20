import {environment} from './conditions.js';
import {floorsOf,passingLoad} from './folding.js';
import {norm,exponential} from './scalar.js';
// After a landing, a standing room is not automatically stable. Project
// the upper dead load down through the remaining cross sections. Concrete
// can carry axial compression but a bent frame is weak in shear. A torn
// slab loses its cantilever restraint as its adjoining bays break away.
import {throat} from './frame.js';
import {S,dims,mass} from './runs.js';
import {limit} from './matter.js';
export function section(b){
 let base=Infinity,top=-Infinity;
 for(const n of b.units){base=Math.min(base,n.seat);top=Math.max(top,n.seat);}
 const c={low:base,high:top,x0:1e6,z0:1e6,x1:-1e6,z1:-1e6,x:0,y:0,z:0,
  deck:-1e3,heightPost:0,outside:0,restLoad:0,deposit:0,mx:0,mz:0,live:0,liveX:0,liveZ:0,kg:0,force:0,moment:0,area:0,count:0,shear:0,damage:0,warn:false,taken:0,fault:0};
 for(const n of b.units){
  if(n.seat===base){
   if(n.kind!=='post')continue;
   const a=dims(n.runs),w=(a[3]-a[0])*S,d=(a[5]-a[2])*S;
   const area=throat(n.runs,a[1]*S,a[4]*S).area,E=n.strength||6.75e6,F=area*E;
   c.count++;c.area+=area;c.force+=F;c.moment+=F*(w+d)*.164;
   c.shear+=F*(E<4e6?.057:.105);
   c.x0=Math.min(c.x0,a[0]*S);c.x1=Math.max(c.x1,a[3]*S);
   c.z0=Math.min(c.z0,a[2]*S);c.z1=Math.max(c.z1,a[5]*S);
   c.deck=Math.max(c.deck,a[4]*S);c.heightPost=Math.max(c.heightPost,(a[4]-a[1])*S);
  }else for(const a of n.runs){
   const m=mass(a);c.kg+=m;
   c.x+=(a[0]+a[3])*.5*S*m;c.y+=(a[1]+a[4])*.5*S*m;c.z+=(a[2]+a[5])*.5*S*m;
  }
 }
 c.x/=c.kg||1;c.y/=c.kg||1;c.z/=c.kg||1;
 c.height=Math.max(.6,c.y-c.deck);
 c.rows=floorsOf(b);c.weak=null;
 b.section=c;b.limit=c.force||b.kg*environment.book.gravity*5.8;b.peakFall=0;
 return c;
}
export function transmit(b,parent,h){
 const c=b.section;
 if(!c)return;
 const dv=Math.max(0,parent.vy-h.vy),pulse=h.speed;
 // An impulse continues as a decaying stress wave above the crush zone.
 // The new frame retains damage, even if the next impact is gentle.
 const work=Math.min(pulse,Math.max(dv,.19*pulse));
 c.fault=limit((parent.section?.fault||0)*.59+.054*work,0,.67);
 passingLoad(b,parent);
}
// Apply gravity to a *supported* pile from the outside in. Only edges
// going towards an earlier seat are allowed to carry a reaction. Use
// the solved vertical impulses as weights, including the shares that
// go straight into the street. A resting body retains its last split.
export function burden(anchors,byID,dt){
 for(let k=anchors.n-1;k>=0;k--){
  const b=anchors.at[k],c=b.section,{rows,n}=b.seats;
  if(c){
   const a=1-exponential(-dt*10);
   const added=c.deposit-c.live;
   c.live+=added*a;c.liveX+=(c.mx-c.liveX)*a;c.liveZ+=(c.mz-c.liveZ)*a;
   // live is a smoothed load for crushing. It can still be rising
   // long after the actual weight has stopped changing. Compare a
   // resting member with its measured seat load on entering rest so
   // that filter lag alone never shakes the entire structure awake.
   // For a connected frame only an additional external contact can
   // load the sleeping assembly. Internal columns can exchange the
   // same total weight when the stationary support tree is rebuilt.
   const load=b.part?c.outside:c.deposit;
   if(!b.sleep)c.restLoad=load;
   else{
    const threshold=Math.max(82,b.kg*.014);
    c.restLoad=Math.min(c.restLoad,load);
    if(added>threshold&&load-c.restLoad>threshold){b.sleep=false;b.rest=0;}
   }
   c.outside=0;
   c.deposit=c.mx=c.mz=0;
  }
  if(!n)continue;
  let total=b.fixedLoad;
  for(let j=0;j<n;j++){
   const a=rows[j].on;
   if(a.rooted&&a.depth<k&&byID[a.id]===a)total+=rows[j].force;
  }
  if(total<.00001)continue;
  // A passing contact cannot turn a freely accelerating body into
  // dead load. The dynamic part is handled by the impact solver.
  const scale=b.sleep?(b.kg+b.cargo)/total:Math.min((b.kg+b.cargo)/total,1/(environment.book.gravity*dt));
  for(let j=0;j<n;j++){
   const seat=rows[j],a=seat.on;
   if(!a.rooted||a.depth>=k||byID[a.id]!==a)continue;
   const kg=seat.force*scale;
   a.cargo+=kg;
   const section=a.section;
   if(!section||!section.count)continue;
   const r=a.r,x=seat.x-a.x,y=seat.y-a.y,z=seat.z-a.z;
   const h=a.cy+x*r[3]+y*r[4]+z*r[5]-section.deck;
   // A collision with the lower slab or foot of a wall cannot load
   // the column cap above it. Use the actual top contact's eccentricity.
   const carried=kg*limit(1+h/.43,0,1);
   if(carried<=0)continue;
   const d=h/Math.max(.139,r[4]);
   section.deposit+=carried;
   if(a.part&&a.part.root!==b.part?.root)section.outside+=carried;
   section.mx+=carried*(a.cx+x*r[0]+(y-d)*r[1]+z*r[2]);
   section.mz+=carried*(a.cz+x*r[6]+(y-d)*r[7]+z*r[8]);
  }
 }
}
export function sustained(b,dt){
 const c=b.section;
 if(!c||b.age<.088||b.sleep)return false;
 if(!environment.book.gravity||!b.rooted){c.live=c.liveX=c.liveZ=c.taken=0;return false;}
 // A span supported entirely by its neighbours has no column to
 // crush. Its bearings are the two ends and its failure is flexural.
 if(!c.count||c.kg+c.live<500)return false;
 const r=b.r,up=Math.max(.139,r[4]),sin=Math.sqrt(Math.max(0,1-r[4]*r[4]));
 // Limit to the real change in momentum. Rapidly oscillating normal
 // impulses in the rubble are not extra weight on the frame.
 // A brief impulse already spent its work in the impact calculation.
 // Integrate only the part of the weight carried by an established
 // bearing. A falling frame receives no dead load from a passing touch.
 const N=Math.min(b.held,Math.max(0,b.vy-b.incoming+environment.book.gravity*dt)*b.kg);
 c.taken+=(1-exponential(-dt*12))*(Math.min(1,N/(b.kg*environment.book.gravity*dt))-c.taken);
 if(c.taken<.41||!b.supportPoint||!b.held)return false;
 let ties=0,restraint=0;
 if(b.part)for(const t of b.part.group.ties){
  if(t.axis===1||t.seat!==Math.min(c.low+1,c.high)||t.broken||t.a!==b.part&&t.b!==b.part)continue;
  ties+=1.-t.damage;
  // A continuous girder accepts a reaction on the adjacent column.
  // Its two joint fibres act with their measured arms about this
  // section, not an assumed short cantilever at the centre of a bay.
  if(b.part.group.depth>.44){
   const u=t.axis===0?t.x:t.z;
   const d=t.axis===0?Math.abs(u-c.x):Math.abs(u-c.z);
   restraint+=t.strength*(1.-t.damage)*d;
  }
 }
 const own=c.kg*c.taken,kg=own+c.live;
 const factor=Math.max(.14,1.-c.fault),weight=kg*environment.book.gravity;
 const x=(own*(c.x-c.height*r[1]/up)+c.liveX)/kg;
 const z=(own*(c.z-c.height*r[7]/up)+c.liveZ)/kg;
 const dx=Math.max(0,c.x0-x,x-c.x1),dz=Math.max(0,c.z0-z,z-c.z1);
 const lever=c.count?norm(dx,dz):c.height;
 const moment=weight*(up*lever+.41*c.heightPost*sin);
 const stirrups=ties*151000;
 const stress=Math.max(
  weight*up/(Math.max(30000,c.force)*factor+stirrups),
  weight*sin/(Math.max(23000,c.shear)*factor+stirrups*.5),
  moment/(Math.max(32000,c.moment)*factor+87000+Math.max(stirrups*2.2,restraint)));
 c.stress=stress;
 if(stress<1.)return false;
 const excess=Math.min(6.,stress-1.);
 c.damage+=dt*Math.min(19,1.44*excess+3.62*excess*excess);
 b.rest=0;
 return c.damage>=1;
}

