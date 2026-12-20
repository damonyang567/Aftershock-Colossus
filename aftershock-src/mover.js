import {steps as measureSteps,unpin} from "./games/vitals.js";
import {resetMovement,localFooting} from './outbreak/movementAudio.js';
import {streetPace} from './outbreak/streetPace.js';
import {shoulderStep} from './outbreak/stridePast.js';
import {xr} from './games/headset.js';
import {localLevel,streamAt} from './games/tideTable.js';
import {passPlayer} from './games/fieldKit.js';
import {communityMap} from './games/community.js';
import {miamiID,tide as miamiTide,lowerLimit,upperLimit} from './miami/card.js';
import {looseFooting} from './debrisFooting.js';
import {cameraWalk,cameraRunStart} from './outbreak/camera/walking.js';
import {Footing} from './footing.js';
import {leaveFloor,flightMark} from './games/kickoff.js';
import {hookStep,finishHook,resetHook} from './hook.js';
import {bedRay} from './solid/cover.js';
import {grid,poses,deposits} from './stage.js';
import {state as s,say} from './state.js';
import {plant,limit} from './solid/matter.js';
import {S,U,rayBox,decodeRun} from './solid/runs.js';
import {bucket,Space} from './solid/space.js';
import {ridingSlot} from './od/parked.js';
import {parkedAircraftContact} from './od/vehicleRide.js';
import {marinaOpen,openSea} from './od/stops.js';
// Large falling assemblies retain their packed immutable spans. Index
// each metre along the three axes independently. Intersecting those
// columns produces the exact same bucket and insertion order as Space,
// without constructing an object and an array entry for every overlap.
let spans=new Int16Array(0);
class MovingSpace extends Space{
 constructor(body){
  super();
  this.body=body;
  const raw=body.raw,n=raw.length/4;
  if(spans.length<6*n)spans=new Int16Array(6*n+1536);
  let x0=512,y0=512,z0=512,x1=-512,y1=-512,z1=-512;
  for(let i=0,p=0;i<n;i++,p+=6){
   const a=decodeRun(raw,4*i);
   const x=spans[p]=Math.floor(a[0]/U),X=spans[p+3]=Math.ceil(a[3]/U)-1;
   const y=spans[p+1]=Math.floor(a[1]/U),Y=spans[p+4]=Math.ceil(a[4]/U)-1;
   const z=spans[p+2]=Math.floor(a[2]/U),Z=spans[p+5]=Math.ceil(a[5]/U)-1;
   if(x<x0)x0=x;if(X>x1)x1=X;
   if(y<y0)y0=y;if(Y>y1)y1=Y;
   if(z<z0)z0=z;if(Z>z1)z1=Z;
  }
  this.x0=x0;this.x1=x1;this.y0=y0;this.y1=y1;this.z0=z0;this.z1=z1;
  const stride=this.words=(n+31)>>>5;
  const row=x1-x0+1,lay=row+y1-y0+1;
  this.u=-x0;this.v=row-y0;this.w=lay-z0;
  const mask=this.mask=new Uint32Array(stride*(lay+z1-z0+1));
  for(let i=0,p=0;i<n;i++,p+=6){
   const j=i>>>5,m=1<<(i&31);
   for(let x=spans[p];x<=spans[p+3];x++)mask[(x-x0)*stride+j]|=m;
   for(let y=spans[p+1];y<=spans[p+4];y++)mask[(y-y0+row)*stride+j]|=m;
   for(let z=spans[p+2];z<=spans[p+5];z++)mask[(z-z0+lay)*stride+j]|=m;
  }
  this.slots=new Array(n);
  this.cache=this.table;this.table={get:k=>this.list(k)};
 }
 // The world-space sphere can surround a long stretch of empty air
 // next to a wall. Test the occupied local buckets before tracing it.
 crosses(x,y,z,dx,dy,dz,far){
  const a=1/(dx||1e-12),b=1/(dy||1e-12),c=1/(dz||1e-12);
  const start=Math.max(0,((dx<0?this.x1+1:this.x0)-x)*a,((dy<0?this.y1+1:this.y0)-y)*b,((dz<0?this.z1+1:this.z0)-z)*c);
  const end=Math.min(far,((dx<0?this.x0:this.x1+1)-x)*a,((dy<0?this.y0:this.y1+1)-y)*b,((dz<0?this.z0:this.z1+1)-z)*c);
  return start<=end;
 }
 slot(i){
  let p=this.slots[i];
  if(!p)p=this.slots[i]={a:decodeRun(this.body.raw,4*i),owner:this.body,last:0};
  return p;
 }
 list(k){
  const x=(k&1023)-512,y=(k>>>20)-512,z=((k>>>10)&1023)-512;
  if(x<this.x0||x>this.x1||y<this.y0||y>this.y1||z<this.z0||z>this.z1)return;
  const old=this.cache.get(k);if(old!==undefined)return old;
  const n=this.words,mask=this.mask,a=(x+this.u)*n,b=(y+this.v)*n,c=(z+this.w)*n;
  let list=null;
  for(let j=0;j<n;j++){
   let bits=mask[a+j]&mask[b+j]&mask[c+j];
   if(!bits)continue;
   if(!list)list=[];
   while(bits){
    list.push(this.slot(32*j+31-Math.clz32(bits&-bits)));bits&=bits-1;
   }
  }
  this.cache.set(k,list);return list;
 }
 // Keep the positional interface for callers holding a prepared index.
 nearby(a,c,d,out,loX,loY,loZ,hiX,hiY,hiZ){
  region.a=a;region.c=c;region.d=d;
  region.loX=loX;region.loY=loY;region.loZ=loZ;
  region.hiX=hiX;region.hiY=hiY;region.hiZ=hiZ;
  this.sweep(region,out);
 }
 sweep(region,out){
  const {a,c,d,loX,loY,loZ,hiX,hiY,hiZ}=region;
  // Both faces count in the capsule's broad test, including a span
  // ending exactly on a bucket boundary at the low side.
  const n=this.words,mask=this.mask;
  const x0=(this.u+Math.max(this.x0,Math.ceil(loX/U)-1))*n,x1=(this.u+Math.min(this.x1,Math.floor(hiX/U)))*n;
  const y0=(this.v+Math.max(this.y0,Math.ceil(loY/U)-1))*n,y1=(this.v+Math.min(this.y1,Math.floor(hiY/U)))*n;
  const z0=(this.w+Math.max(this.z0,Math.ceil(loZ/U)-1))*n,z1=(this.w+Math.min(this.z1,Math.floor(hiZ/U)))*n;
  if(x0>x1||y0>y1||z0>z1)return;
  for(let t=0;t<n;t++){
   let X=0,Y=0,Z=0;
   for(let i=x0;i<=x1;i+=n)X|=mask[i+t];
   if(!X)continue;
   for(let i=y0;i<=y1;i+=n)Y|=mask[i+t];
   if(!(X&Y))continue;
   for(let i=z0;i<=z1;i+=n)Z|=mask[i+t];
   let bits=X&Y&Z;
   while(bits){
    const m=this.slot(32*t+31-Math.clz32(bits&-bits)).a;bits&=bits-1;
    if(plant(m[6])||a<m[0]-132||a>m[3]+132||c<m[1]-132||c>m[4]+132||d<m[2]-132||d>m[5]+132)continue;
    if(m[0]<=hiX&&m[3]>=loX&&m[1]<=hiY&&m[4]>=loY&&m[2]<=hiZ&&m[5]>=loZ)out.push(m);
   }
  }
 }
}
export function prepare(b){
 if(!b.index&&b.raw&&b.raw.length>42*4)b.index=new MovingSpace(b);
 return b.index;
}
function unpack(b){
 if(!b.runs){
  const data=b.raw,runs=[];
  for(let i=0;i<data.length;i+=4)runs.push(decodeRun(data,i));
  b.runs=runs;
 }
 return b.runs;
}
// A fast fragment can touch the player for more than one display.
// Transfer a bounded share of its momentum once. It never becomes a
// moving platform on contact. Its normal rigid pose, ray tests, other
// collisions and eventual resting surface all stay in the shared world.
let strideClock=0,lastStrike=-1,knock=0;
function brush(x,y,z){
 const id=wallBody,part=s.parts.get(id);
 if(!part?.strikeMass||s.syncing||s.playing||!s.deckVelocity||id===deck.id)return false;
 const j=id*8,q=s.bounds,k=id*4,t=s.deckVelocity;
 const Y=limit(q[k+1],y+.18,y+height-.18);
 const a=t[j]+t[j+5]*z-t[j+6]*Y;
 const b=t[j+1]+t[j+6]*x-t[j+4]*z;
 const c=t[j+2]+t[j+4]*Y-t[j+5]*x;
 const speed=Math.hypot(a,b,c);
 if(!(speed>3.8))return false;
 const r=Math.max(.22,q[k+3]);
 part.glance=strideClock+Math.min(.195,(.47+1.46*r)/speed+.026);
 const dx=a-vx,dy=b-vy,dz=c-vz;
 const relative=Math.max(1,Math.hypot(dx,dy,dz));
 const impulse=Math.min(2.54/relative,part.strikeMass/(83+part.strikeMass));
 if(dx*(x-q[k])+dy*(Y-q[k+1])+dz*(z-q[k+2])>=-.016*speed){
  const share=Math.max(0,Math.min(impulse,(3.14-knock)/relative));
  knock+=relative*share;
  vx+=dx*share;vz+=dz*share;vy+=limit(dy*share,-.63,1.24);
  if(strideClock-lastStrike>.064){
   const p=Math.min(1.25,Math.sqrt(impulse*relative)*.874);
   s.effects.push({k:49,x:q[k],y:Y,z:q[k+2],m:obstacle[6],p});
   lastStrike=strideClock;
  }
 }
 return true;
}
// Keep the backing stores at their high-water marks. BedView, looseFooting
// and the moving index append with push(), but none retain the output.
class SweepList{
 constructor(){this.rows=[];this.length=0;}
 push(a){this.rows[this.length++]=a;}
 finish(previous){
  // Don't retain retired geometry after a cut or a change of map.
  for(let i=this.length;i<previous;i++)this.rows[i]=null;
 }
}
const near=new SweepList(),rotated=new SweepList(),groups=[];
let groupCount=0;
let deck=new Footing();
// An open room can retain the fields without the Footing methods.
// Keep a working contact, including one made by an earlier build.
function ensureFooting(){
 if(typeof deck?.clear!=='function'||typeof deck.touch!=='function'||
    typeof deck.next!=='function'||typeof deck.release!=='function'||deck.pose?.length!==16){
  deck=new Footing();s.walkDeck=0;
 }
}
let floorBody=0,wallBody=0,bedCount=0,bedHit=false,checkArrival=true;
let vx=0,vy=0,vz=0,contact=0,leap=0,rise=0,stepTime=0,height=1.79,stand=true;
let climbed=0,sinceStep=0,cameraLandingRise=0;
// The slide belongs to the current life, not to a bank object. A guest
// may receive an entirely new replica several times during one coast.
let glide=0,cooldown=0,ducking=false,stanceSpeed=0,settlingEye=false;
let slideSeed,slideOwner,slideLife,usedThumbX,usedThumbZ;
function resetGlide(){
 street.clear();
 usedThumbX=usedThumbZ=undefined;
 glide=cooldown=stanceSpeed=0;ducking=settlingEye=false;
 s.zCanSlide=s.zSliding=false;s.zSlide=s.zSlideLean=0;s.zSlideAt=-1;
 slideSeed=slideOwner=slideLife=undefined;
}
// Last Ride Out's damped slide stance, expressed in this rig's eye height.
// Resume ordinary crouch and stand motion as soon as the spring settles.
function slideStance(dt){
 const target=glide?.89:stand?1.65:.89,offset=s.eye-target;
 const rate=glide?24:offset>0?35:26,decay=Math.exp(-rate*dt);
 const impulse=stanceSpeed+rate*offset,next=(offset+dt*impulse)*decay;
 if(Math.abs(next)<.00058||next*offset<=0){
  s.eye=target;stanceSpeed=0;settlingEye=!!glide;
 }else{
  s.eye=limit(target+next,.89,1.65);
  stanceSpeed=(stanceSpeed-rate*dt*impulse)*decay;
 }
}
const street=streetPace();
export function restart(){
 ensureFooting();
 resetMovement();
 cameraWalk.valid=false;cameraWalk.cut++;cameraWalk.speed=0;cameraLandingRise=0;
 resetGlide();
 paddling=false;stroke=0;swimLevel=null;
 s.zLift=0;s.zLanded=-1;
 transit=0;
 resetHook();deck.clear();s.walkDeck=0;pinnedTime=0;
 vx=vy=vz=contact=leap=rise=stepTime=climbed=sinceStep=0;height=1.79;stand=true;s.eye=1.65;
}
// Most step, stair and landing tests stay in a tiny region around
// the start of the display. Clip that region to the original search
// cube. A longer sweep falls back to exactly the original candidates.
const search={x:0,y:0,z:0,reach:0,lift:0};
const region={a:0,c:0,d:0,loX:0,loY:0,loZ:0,hiX:0,hiY:0,hiZ:0};
const fixedRadius2=457.96,fixedPad=Math.sqrt(fixedRadius2)+1e-8;
function mountedStock(){
 return s.game===5&&s.odRide?s.status?.ship?.rideIds?.[ridingSlot(s.odRide)]:null;
}
// Standing spans are immutable until grid.edit / clear. Reuse exactly
// the same ordered bucket walk, never its debris or moving neighbours.
const stock=new SweepList();
let stockGrid,stockLow,stockHigh,stockRevision=-1,stockOmit;
function gatherStock(){
 const {x,y,z}=search;
 const x0=Math.floor(x-.95),x1=Math.floor(x+.95),z0=Math.floor(z-.95),z1=Math.floor(z+.95);
 const y0=Math.floor(y-1.2),y1=Math.floor(y+2.6),omit=mountedStock();
 const low=bucket(x0,y0,z0),high=bucket(x1,y1,z1);
 if(stockGrid===grid&&stockRevision===grid.revision&&low===stockLow&&high===stockHigh&&stockOmit===omit)return;
 const mark=++grid.seen,previous=stock.length;
 stock.length=0;
 for(let u=x0;u<=x1;u++)for(let w=z0;w<=z1;w++)for(let v=y0;v<=y1;v++){
  const list=grid.table.get(bucket(u,v,w));if(!list)continue;
  for(let i=0;i<list.length;i++){
   const item=list[i];
   if(item.last===mark||item.owner===omit||plant(item.a[6]))continue;
   item.last=mark;stock.push(item.a);
  }
 }
 stock.finish(previous);
 stockGrid=grid;stockRevision=grid.revision;stockLow=low;stockHigh=high;stockOmit=omit;
}
function gather(x,y,z,margin=.2){
 search.x=x;search.y=y;search.z=z;search.reach=margin;search.lift=margin>0 ? .35:0;
 gatherNearby();
}
function gatherNearby(){
 const {x,y,z,reach:margin}=search;
 const fixed=near.length,moving=rotated.length;
 near.length=rotated.length=groupCount=0;
 if(deposits.last?.length)deposits.gather(near,x,y,z);
 if(s.looseGround?.last)looseFooting(s.looseGround,near,x,y,z);
 bedCount=near.length;
 gatherStock();
 // The fixed test uses a 21.4-unit circle. Include both tangent faces
 // with slack for rounding. A query beyond the margin restores all rows.
 const pad=margin*U+fixedPad;
 const x0=x*U-pad,x1=x*U+pad,z0=z*U-pad,z1=z*U+pad;
 for(let i=0;i<stock.length;i++){
  const a=stock.rows[i];
  if(margin<0||a[0]<=x1&&a[3]>=x0&&a[2]<=z1&&a[5]>=z0)near.push(a);
 }
 near.finish(fixed);
 if(s.parts.size)gatherParts();
 rotated.finish(moving);
}
function gatherParts(){
 // Most fragments miss. Only project the capsule for nearby bodies.
 const {x,y,z}=search,q=s.bounds;
 for(const b of s.parts.values()){
  const id=b.id;
  const i=id*4,r=q[i+3];
  if(r<.091||!r)continue;
  const u=x-q[i],v=y+.8-q[i+1],w=z-q[i+2];
  if(u*u+v*v+w*w>(r+1.67)**2||b.glance>strideClock)continue;
  gatherPart(b);
 }
}
function gatherPart(b){
 const {x,y,z,reach:margin,lift}=search,id=b.id;
 const j=id*16,px=x-poses[j+12],py=y+.78-poses[j+13],pz=z-poses[j+14];
 const a=(px*poses[j]+py*poses[j+1]+pz*poses[j+2])*U,
  c=(px*poses[j+4]+py*poses[j+5]+pz*poses[j+6])*U,
  d=(px*poses[j+8]+py*poses[j+9]+pz*poses[j+10])*U;
 const index=prepare(b),first=rotated.length;
 // Sphere centres across all player heights are in [.238, 1.592].
 // Their midpoint is .135 above the search origin. Project the
 // swept interval plus the local sphere radius onto each body axis.
 let loX=a-132,hiX=a+132,loY=c-132,hiY=c+132,loZ=d-132,hiZ=d+132;
 if(margin>=0){
  for(let u=0;u<3;u++){
   const k=j+4*u;
   const r=U*(.23800001+(.677+lift)*Math.abs(poses[k+1])+margin*(Math.abs(poses[k])+Math.abs(poses[k+2])));
   const ctr=(u===0?a:u===1?c:d)+U*.135*poses[k+1];
   if(u===0){loX=Math.max(loX,ctr-r);hiX=Math.min(hiX,ctr+r);}
   else if(u===1){loY=Math.max(loY,ctr-r);hiY=Math.min(hiY,ctr+r);}
   else{loZ=Math.max(loZ,ctr-r);hiZ=Math.min(hiZ,ctr+r);}
  }
 }
 if(index?.sweep){
  // Pass the projection as one record without boxing nine coordinates.
  region.a=a;region.c=c;region.d=d;
  region.loX=loX;region.loY=loY;region.loZ=loZ;
  region.hiX=hiX;region.hiY=hiY;region.hiZ=hiZ;
  index.sweep(region,rotated);
 }
 // An open room may still hold the previous index implementation.
 else if(index?.nearby)index.nearby(a,c,d,rotated,loX,loY,loZ,hiX,hiY,hiZ);
 else{
  const runs=unpack(b);
  for(let t=0;t<runs.length;t++){
   const m=runs[t];
   if(plant(m[6])||a<m[0]-132||a>m[3]+132||c<m[1]-132||c>m[4]+132||d<m[2]-132||d>m[5]+132)continue;
   if(m[0]<=hiX&&m[3]>=loX&&m[1]<=hiY&&m[4]>=loY&&m[2]<=hiZ&&m[5]>=loZ)rotated.push(m);
  }
 }
 if(rotated.length>first){groups[groupCount++]=j;groups[groupCount++]=rotated.length;}
}
// The phone sight can reuse the same fixed ray until a cut or reset.
// Curved ship stock also depends on the current list of blast holes.
const sightRay={};
export function aimSight(x,y,z,dx,dy,dz,far=112){
 if(grid.shotSkin||s.odRide)return aim(x,y,z,dx,dy,dz,far);
 const q=sightRay;
 if(q.grid!==grid||q.revision!==grid.revision||q.x!==x||q.y!==y||q.z!==z||
    q.dx!==dx||q.dy!==dy||q.dz!==dz||q.far!==far){
  q.hit=grid.ray(x,y,z,dx,dy,dz,far,true);
  q.grid=grid;q.revision=grid.revision;q.range=-1;
  q.x=x;q.y=y;q.z=z;q.dx=dx;q.dy=dy;q.dz=dz;q.far=far;
 }
 // Always intersect moving bodies first. A new bed, a pending index
 // rebuild, or a different nearest body distance changes the bed query.
 const hit=aimLoose(q.hit,x,y,z,dx,dy,dz,far,-1,-1,s.parts);
 if(!deposits.last?.length)return hit;
 const range=hit?hit.d:far,index=deposits.piles;
 if(q.range!==range||q.index!==index||q.serial!==index.serial||index.pending){
  q.bed=bedRay(deposits,x,y,z,dx,dy,dz,range);
  q.index=index;q.serial=index.serial;q.range=range;
 }
 return q.bed||hit;
}
export function aim(x,y,z,dx,dy,dz,far=112,skip=-1,cargo=-1,parts=s.parts){
 const fixed=grid.ray(x,y,z,dx,dy,dz,far,true,mountedStock());
 const hit=aimLoose(fixed,x,y,z,dx,dy,dz,far,skip,cargo,parts);
 return bedRay(deposits,x,y,z,dx,dy,dz,hit?hit.d:far)||hit;
}
function aimLoose(hit,x,y,z,dx,dy,dz,far,skip,cargo,parts){
 let range=hit?hit.d:far;
 const v=s.bounds;
 for(const b of parts.values()){
  const id=b.id;
  if(id===skip||id===cargo)continue;
  const k=id*4,u=v[k]-x,h=v[k+1]-y,w=v[k+2]-z,r=v[k+3];
  const proj=u*dx+h*dy+w*dz;
  if(proj< -r||proj>range+r||u*u+h*h+w*w-proj*proj>r*r)continue;
  const j=id*16;
  const a=x-poses[j+12],e=y-poses[j+13],c=z-poses[j+14];
  const l=a*poses[j]+e*poses[j+1]+c*poses[j+2],m=a*poses[j+4]+e*poses[j+5]+c*poses[j+6],n=a*poses[j+8]+e*poses[j+9]+c*poses[j+10];
  const ux=dx*poses[j]+dy*poses[j+1]+dz*poses[j+2],uy=dx*poses[j+4]+dy*poses[j+5]+dz*poses[j+6],uz=dx*poses[j+8]+dy*poses[j+9]+dz*poses[j+10];
  let q=null;
  const index=prepare(b);
  if(index?.crosses&&!index.crosses(l,m,n,ux,uy,uz,range))continue;
  if(index)q=index.ray(l,m,n,ux,uy,uz,range,true);
  else for(const run of unpack(b)){
   const t=rayBox(run,l,m,n,1/(ux||1e-12),1/(uy||1e-12),1/(uz||1e-12),q?q.d:range);
   if(t)q=t;
  }
  if(!q)continue;
  const nx=q.nx,ny=q.ny,nz=q.nz;
  q.nx=nx*poses[j]+ny*poses[j+4]+nz*poses[j+8];
  q.ny=nx*poses[j+1]+ny*poses[j+5]+nz*poses[j+9];
  q.nz=nx*poses[j+2]+ny*poses[j+6]+nz*poses[j+10];
  hit=q;hit.id=id;range=hit.d;
 }
 return hit;
}
// The moored ski stays in ship coordinates. Allow for the small lift and
// tilt in odHull, and pad the tapered beam in od/bay by a swimmer's radius.
function parkedSkiContact(x,y,z,h){
 const lane=Math.round((z-104)/8),u=x-23,side=Math.abs(z-104-8*lane);
 if(side>=1.07||y+h<=-.62||y>=1.62)return false;
 if(s.odRide?.type==='jet'&&s.odRide.index===lane)return false;
 const width=1.07-.26*Math.max(0,-u-1.4)-.35*Math.max(0,u-.95)-.48*Math.max(0,u-1.8);
 const roof=u< -2.1 ? .68 : u>=-.1&&u<=1.25 ? 1.62 : 1.26;
 if(side>=width||y>=roof)return false;
 // As for parked aircraft, only a blast covering the full player
 // interval opens a passage. Use the shader's discard radius.
 const hits=s.status?.ship?.hits;
 if(hits)for(let i=hits.length-1;i>=0;i--){
  const a=hits[i],dx=a.x-x,dz=a.z-z,dy=Math.abs(a.y-y-.5*h)+.5*h;
  if(dx*dx+dy*dy+dz*dz<.96*a.r*a.r)return false;
 }
 return true;
}
// All player probes are synchronous. Keep coordinates in one reusable
// record so the solver needn't box each fractional substep on every call.
const probe={x:0,y:0,z:0,h:0,top:0};
function blocked(x,y,z,h=height,foot=false,skip=0,top=-Infinity){
 probe.x=x;probe.y=y;probe.z=z;probe.h=h;probe.top=top;
 return checkProbe(foot,skip);
}
// Circle against a vertical interval for fixed terrain. For moving solids
// the capsule is taken into each piece's orthonormal local frame.
function checkProbe(foot,skip){
 const {x,y,z,h,top}=probe;
 wallBody=0;bedHit=false;if(foot)floorBody=0;
 // Older in-flight snapshots have only coarse walking envelopes. Once
 // the stock arrives, its surviving spans alone determine contact.
 if(s.game===5&&x>20.54&&x<25.36&&z>102.9&&z<121.1&&!s.fly&&!s.status?.ship?.rideIds&&
    parkedSkiContact(x,y,z,Math.max(h,top*S-y)))return 11;
 if(s.game===5&&z>146&&z<160&&Math.abs(x)<1.95&&!s.odRide&&!s.fly&&!s.status?.ship?.rideIds&&
    parkedAircraftContact(x,y,z,Math.max(h,top*S-y),s.status?.ship?.hits))return 11;
 if(search.reach>=0&&(Math.abs(x-search.x)>search.reach||Math.abs(z-search.z)>search.reach||Math.abs(y-search.y)>search.lift||h<.476||h>1.83))
  gather(search.x,search.y,search.z,-1);
 const X=x*U,Z=z*U,Y=y*U+.045,H=Math.max((y+h)*U,top);
 for(let i=0;i<near.length;i++){
  const a=near.rows[i];
  if(Y>=a[4]||H<=a[1])continue;
  const u=Math.max(a[0]-X,X-a[3],0),w=Math.max(a[2]-Z,Z-a[5],0);
  if(u*u+w*w<fixedRadius2){bedHit=i<bedCount;return a[6];}
 }
 // All spans in one moving assembly use the same local capsule.
 // Keep the six original sample points and material precedence, but
 // transform the player once per piece and reject disjoint boxes.
 const r=Math.min(.238,h*.5),rr=r*r;
 let k=0;
 for(let at=0;at<groupCount;at+=2){
  const j=groups[at],end=groups[at+1];
  if(j===skip||skip===-1&&crossing[j>>4]){k=end;continue;}
  const a=x-poses[j+12],e=y-poses[j+13],c=z-poses[j+14];
  const l=a*poses[j]+e*poses[j+1]+c*poses[j+2],p=a*poses[j+4]+e*poses[j+5]+c*poses[j+6],q=a*poses[j+8]+e*poses[j+9]+c*poses[j+10];
  const u=poses[j+1],v=poses[j+5],w=poses[j+9],top=h-r;
  const loX=l+Math.min(r*u,top*u)-r-1e-9,hiX=l+Math.max(r*u,top*u)+r+1e-9;
  const loY=p+Math.min(r*v,top*v)-r-1e-9,hiY=p+Math.max(r*v,top*v)+r+1e-9;
  const loZ=q+Math.min(r*w,top*w)-r-1e-9,hiZ=q+Math.max(r*w,top*w)+r+1e-9;
  for(;k<end;k++){
   const m=rotated.rows[k];
   if(m[0]*S>hiX||m[3]*S<loX||m[1]*S>hiY||m[4]*S<loY||m[2]*S>hiZ||m[5]*S<loZ)continue;
   for(let i=0;i<=5;i++){
    const f=r+(h-2*r)*i/5;
    const xx=l+f*u,yy=p+f*v,zz=q+f*w;
    const dx=Math.max(m[0]*S-xx,xx-m[3]*S,0),dy=Math.max(m[1]*S-yy,yy-m[4]*S,0),dz=Math.max(m[2]*S-zz,zz-m[5]*S,0);
    if(dx*dx+dy*dy+dz*dz<rr){
     wallBody=j>>4;obstacle=m;obstacleAt=j;
     if(foot&&!i){
      // Only the upward part of the lower hemisphere bears weight.
      // Brushing a moving wall never counts as standing on it.
      const altitude=(xx<m[0]*S?-dx:dx)*u+(yy<m[1]*S?-dy:dy)*v+(zz<m[2]*S?-dz:dz)*w;
      if(altitude>.56*r)floorBody=j>>4;
     }
     return m[6];
    }
   }
  }
 }
 return 0;
}
// A moving column can enter the player's capsule between rigid poses.
// Find the shortest separating translation for the whole capsule in
// the column's own axes. Also test the sphere-to-edge normal so that
// a grazing corner does not push us all the way to the end of a wall.
let obstacle=null,obstacleAt=0;
const separation={x:0,y:0,z:0,d:0},escapePoint={x:0,y:0,z:0};
function shoulder(x,y,z){
 const j=obstacleAt,m=obstacle,t=poses;
 const a=x-t[j+12],b=y-t[j+13],c=z-t[j+14];
 const l=a*t[j]+b*t[j+1]+c*t[j+2],v=a*t[j+4]+b*t[j+5]+c*t[j+6],w=a*t[j+8]+b*t[j+9]+c*t[j+10];
 const ax=t[j+1],ay=t[j+5],az=t[j+9];
 const r=.238,h=height-r;
 const x0=m[0]*S,y0=m[1]*S,z0=m[2]*S,x1=m[3]*S,y1=m[4]*S,z1=m[5]*S;
 let best=Infinity,u=0,q=0,k=0;
 // The six faces precede the six edge samples on equal depths.
 for(let n=0;n<12;n++){
  let dx=0,dy=0,dz=0;
  if(n<6){
   const sign=n&1?-1:1;
   if(n<2)dx=sign;else if(n<4)dy=sign;else dz=sign;
  }else{
   const f=r+(h-r)*(n-6)/5,px=l+f*ax,py=v+f*ay,pz=w+f*az;
   dx=px-limit(px,x0,x1);dy=py-limit(py,y0,y1);dz=pz-limit(pz,z0,z1);
   const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
   if(!(d>.00001&&d<=r+.0001))continue;
   dx/=d;dy/=d;dz/=d;
  }
  const rise=ax*dx+ay*dy+az*dz;
  const side=(dx>=0?x1:x0)*dx+(dy>=0?y1:y0)*dy+(dz>=0?z1:z0)*dz;
  const depth=side-(l*dx+v*dy+w*dz)-Math.min(r*rise,h*rise)+r;
  if(depth>-.001&&depth<best){best=depth;u=dx;q=dy;k=dz;}
 }
 if(!(best<.652))return null;
 separation.x=t[j]*u+t[j+4]*q+t[j+8]*k;
 separation.y=ax*u+ay*q+az*k;
 separation.z=t[j+2]*u+t[j+6]*q+t[j+10]*k;
 separation.d=best+.003;
 return separation;
}
function dislodge(x,y,z){
 let a=x,b=y,c=z,dx=vx,dy=vy,dz=vz;
 for(let n=0;n<8&&wallBody;n++){
  const p=shoulder(a,b,c);
  if(!p)break;
  const u=a+p.x*p.d,v=b+p.y*p.d,w=c+p.z*p.d;
  if((u-x)**2+(w-z)**2+(v-y)**2>.7225||v>y+.41)break;
  // Never move through a fixed barrier on the way out. Only the
  // intruding body may overlap us during a trial displacement.
  let free=true;
  const count=Math.ceil(p.d/.084),skip=obstacleAt;
  for(let k=1;k<count;k++){
   const t=p.d*k/count,l=a+p.x*t,m=b+p.y*t,r=c+p.z*t;
   if(Math.abs(l-search.x)>.29||Math.abs(r-search.z)>.29||Math.abs(m-search.y)>.3)gather(l,m,r,.31);
   if(blocked(l,m,r,height,false,skip)){free=false;break;}
  }
  if(!free)break;
  const inward=Math.min(0,dx*p.x+dy*p.y+dz*p.z);
  dx-=inward*p.x;dy-=inward*p.y;dz-=inward*p.z;
  a=u;b=v;c=w;
  gather(a,b,c,.31);
  if(!blocked(a,b,c)){
   vx=dx;vy=dy;vz=dz;
   escapePoint.x=a;escapePoint.y=b;escapePoint.z=c;
   return escapePoint;
  }
 }
 gather(x,y,z,.31);
 return null;
}
// Several objects can enter the player on the same step. A sideways
// exit can be valid for all of them even when none of their individual
// separating planes work. Only pieces already inside the capsule can be
// crossed on the way out. Keep walls, posts and the floor in every test.
const crossing=new Uint8Array(8192),held=new Uint16Array(24);
const sideSteps=[.092,.211,.343,.496];
const lanes=[0,1,-1,2,-2,3,-3,4];
const cross=lanes.map(i=>Math.sin(i*Math.PI/4)),back=lanes.map(i=>Math.cos(i*Math.PI/4));
function sidestep(x,y,z,turn){
 gather(x,y,z,.52);
 let count=0;
 while(blocked(x,y,z,height,false,-1)){
  if(!wallBody||count===held.length)break;
  crossing[wallBody]=1;held[count++]=wallBody;
 }
 const u=Math.sin(turn),v=Math.cos(turn);
 let found=null;
 escape:for(let r=0;r<sideSteps.length;r++){
  const radius=sideSteps[r];
  for(let layer=0;layer<4;layer++){
   if(layer&1&&!stand)continue;
   const h=layer&1?1.092:height;
   const up=.002+(layer>1?radius*.51:0);
   for(let j=0;j<lanes.length;j++){
    const dx=(u*back[j]+v*cross[j])*radius,dz=(v*back[j]-u*cross[j])*radius;
    if(blocked(x+dx,y+up,z+dz,h))continue;
    let open=true;
    const n=Math.ceil(radius/.072);
    for(let i=1;i<n;i++){
     const t=i/n;
     if(blocked(x+dx*t,y+up*t,z+dz*t,h,false,-1)){open=false;break;}
    }
    if(!open)continue;
    let lo=0,hi=1;
    for(let i=0;i<4;i++){
     const t=(lo+hi)*.5;
     if(blocked(x+dx*t,y+up*t,z+dz*t,h))lo=t;else hi=t;
    }
    escapePoint.x=x+dx*hi;escapePoint.y=y+up*hi;escapePoint.z=z+dz*hi;
    found=escapePoint;
    if(h<height){stand=false;height=h;s.eye=Math.min(s.eye,.925);}
    break escape;
   }
  }
 }
 for(let i=0;i<count;i++)crossing[held[i]]=0;
 return found;
}
let pinnedTime=0;
function freeY(x,y,z,to){
 probe.x=x;probe.z=z;probe.h=height;probe.top=-Infinity;
 let low=y,hi=to;
 for(let i=0;i<8;i++){
  const mid=(low+hi)*.5;
  probe.y=mid;
  if(checkProbe(false,0))hi=mid;else low=mid;
 }
 return low;
}
// A saved street position can turn into the interior of a fallen
// concrete deck. Test the actual capsule and its sightline, then walk
// back along the original view axis in search of the closest clear seat.
// This is only a spawn / entrapment query. It never steers a moving eye.
// An apparently clear capsule can occupy a pocket below a broken street.
// Start below the first intact ceiling, then descend onto the exposed
// moving slab or packed debris. Never promote a player to a fixed roof.
function pileSurface(x,y,z){
 // A crane, airborne car or bridge high overhead is not a pile.
 const close=aim(x,y+.06,z,0,1,0,2.82);
 if(!close||!(close.id||close.bed))return null;
 const ceiling=grid.ray(x,y+.06,z,0,1,0,32,false);
 const cap=ceiling?Math.min(y+32,y+.06+ceiling.d-.015):y+32;
 if(cap<y+1.9)return null;
 const h=aim(x,cap,z,0,-1,0,cap-y);
 if(!h||!(h.id||h.bed)||h.d<.01||h.ny<.42)return null;
 const top=cap-h.d;
 if(top<y+.072||top+1.84>cap||top>(s.game===miamiID?upperLimit-.46:78.54))return null;
 if(h.id&&h.id!==close.id&&s.bounds[h.id*4+1]-s.bounds[h.id*4+3]>y+3)return null;
 return top;
}
// A clear capsule alone can be suspended over a crater. Require
// intact paving below both feet before assigning a quay start.
export function quayStart(x,y,z){
 gather(x,y,z,0);
 if(blocked(x,y,z,1.83))return false;
 for(const dx of [-.13,.13]){
  const hit=grid.ray(x+dx,y+.015,z,0,-1,0,.29,false);
  if(!hit||hit.ny<.8)return false;
 }
 return true;
}
// The outer avenues in streetLife stop short of the north yard and Southgate.
// Only the viaduct carries players past their outer curbs.
const meridianBounds=[-63,-158,63,103, -77.7,-47.7,77.7,81.7, -91,-34.725,91,-23.525];
function streetBounds(){
 if(s.game===2&&s.north!==0)return meridianBounds;
 return s.game>=100?communityMap(s.game)?.map.walkBounds:null;
}
// Each additional rectangle overlaps the main street grid. Take a slice
// along the axis of travel so rounding a corner never snaps the player
// sideways or opens the unpaved corners of the enclosing rectangle.
function streetLimit(bounds,axis,value,cross){
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<bounds.length;i+=4){
  const j=i+1-axis;
  if(cross<bounds[j]||cross>bounds[j+2])continue;
  lo=Math.min(lo,bounds[i+axis]);hi=Math.max(hi,bounds[i+axis+2]);
 }
 return lo>hi?limit(value,bounds[axis],bounds[axis+2]):limit(value,lo,hi);
}
function outsideStreet(x,z,bounds){
 if(bounds)return streetLimit(bounds,0,x,z)!==x||streetLimit(bounds,1,z,x)!==z;
 return s.game===4?Math.abs(x)>64||z< -100||z>142:Math.abs(x)>63||z< -158||z>103;
}
function portalClear(x,y,z){
 const coast=s.game===miamiID;
 if(s.game===5?outsideShip(x,y,z):y>(coast?upperLimit:79)||y<(coast?lowerLimit:s.game===4?-4:-1.54)||outsideStreet(x,z,streetBounds()))return false;
 gather(x,y,z);return !blocked(x,y,z,height);
}
export function clearance(p,look,trapped=false){
 const x=p.x,y=p.y,z=p.z;
 const arrival=!trapped&&!s.fly&&s.map===0&&s.north<0&&s.station<0&&s.rail<0;
 gather(x,y,z,0);
 const inside=blocked(x,y,z,1.79);
 const pile=(arrival||inside||trapped)&&!s.fly&&(deposits.last?.length||s.stats?.removed||wallBody)?pileSurface(x,y,z):null;
 if(!trapped&&!inside&&pile===null)return false;
 const u=Math.sin(look.turn),v=Math.cos(look.turn);
 const pitch=Math.cos(look.tilt),dy=Math.sin(look.tilt);
 let ix=x,iy=y,iz=z;
 const bounds=streetBounds();
 const room=(a,b,c,view)=>{
  if(s.game===5?outsideShip(a,b,c):b>(s.game===miamiID?upperLimit-.1:78.9)||outsideStreet(a,c,bounds))return false;
  gather(a,b,c,0);
  if(blocked(a,b,c,1.83))return false;
  if(view&&aim(a,b+1.65,c,-u*pitch,dy,-v*pitch,1.86))return false;
  ix=a;iy=b;iz=c;return true;
 };
 // Try a short lift first for shifting gravel. For a buried viewpoint
 // prefer standing on the same street over jumping to a distant roof.
 let ok=false;
 if(pile!==null){
  // A centre ray may land beside a higher chip touching the shoulders.
  // Recheck the entire capsule and stay below any intact ceiling.
  for(let i=0;i<=6&&!ok;i++){
   const b=pile+.025+i*.08;
   if(grid.ray(x,y+.06,z,0,1,0,b+1.83-y-.06,true))break;
   ok=room(x,b,z,!trapped);
  }
 }
 if(trapped&&pile===null)for(let i=1;i<=3&&!ok;i++)ok=room(x,y+.32*i,z,false);
 for(let k=1;!ok&&k<=29;k++){
  const d=.73*k,side=Math.min(d*.68,3.1);
  for(let j=0;j<3&&!ok;j++){
   const e=j===0?0:j===1?side:-side;
   const a=x+u*d+v*e,c=z+v*d-u*e,top=y+1.56;
   const h=aim(a,top,c,0,-1,0,3.82);
   if(!h||h.d<.018)continue;
   const feet=top-h.d+.037;
   const surface=pile!==null?pileSurface(a,feet,c):null;
   ok=room(a,surface===null?feet:surface+.035,c,!trapped);
  }
 }
 // A room completely cut off from the street still has an outside.
 for(let b=y+1.05;!ok&&b<=(s.game===5?145:s.game===miamiID?upperLimit:79);b+=.58)ok=room(x,b,z,!trapped);
 if(!ok)return false;
 p.x=ix;p.y=iy;p.z=iz;
 // A falling piece may require a small recovery at landing. Keep the
 // measured ride distance, excluding this correction.
 const ride=trapped?s.hitchRun:null;
 restart();
 if(ride)s.hitchRun=ride;
 if(!trapped&&iy-y>1.6)look.tilt=Math.min(look.tilt,-Math.atan2(iy-y,15));
 return true;
}
// A rail should take away motion into it in the rail's own frame.
// At a wall fixed to the street there is no inherited speed left.
function slide(axis,x,y,z,tow){
 const m=s.deckVelocity,j=wallBody<<3;
 if(axis){
  const v=j&&m?m[j+2]+m[j+4]*y-m[j+5]*x:0;
  vz=0;deck.airZ=tow?0:limit(v,Math.min(deck.airZ,0),Math.max(deck.airZ,0));
 }else{
  const v=j&&m?m[j]+m[j+5]*z-m[j+6]*y:0;
  vx=0;deck.airX=tow?0:limit(v,Math.min(deck.airX,0),Math.max(deck.airX,0));
 }
}
// Test the world along the path of a moving support. Its own metal
// is already at the destination, so it cannot block intermediate
// steps. Everything else can, including another loose piece.
function ride(p,dt){
 if(!deck.id)return;
 if(!deck.next(s,poses,p,dt)){vy+=deck.release();return;}
 const d=Math.max(Math.abs(deck.x),Math.abs(deck.y),Math.abs(deck.z));
 if(!d)return;
 const n=1+Math.floor(d/.093),u=p.x,v=p.y,w=p.z;
 const skip=deck.id*16;
 for(let j=1;j<=n;j++){
  const f=j/n,x=u+f*deck.x,y=v+f*deck.y,z=w+f*deck.z;
  if(j===1||Math.abs(x-search.x)>.21||Math.abs(y-search.y)>.23||Math.abs(z-search.z)>.21)gather(x,y,z,.32);
  if(blocked(x,y,z,height,false,skip)){
   deck.clear();break;
  }
  p.x=x;p.y=y;p.z=z;
 }
}
// The moving front can carry a swimmer through an opening. Surface
// chop stays out of the player's eye, and a stroke always beats drift.
const swimDrift={x:0,z:0};
let paddling=false,stroke=0,swimLevel=null;
function outsideShip(x,y,z){
 return Math.abs(x)>310||Math.abs(z)>365||y< -24||y>145;
}
// The hull is the stable reference frame. Only open water and flooded
// compartments exert buoyancy. Dry rooms can be below the waterline.
function seaHeight(x,z){
 const q=s.status?.ship;
 return (q?.sink||0)-(q?.roll||0)*x+(q?.pitch||0)*z;
}
function shipWater(x,y,z){
 const q=s.status?.ship,sea=seaHeight(x,z);
 // Crossing a breach, follow the compartment as soon as the swimmer's
 // head clears the keel. Sampling only the feet toggles buoyancy at the cut.
 const outside=openSea(x,y+(stand?1.65:.89),z);
 let level=outside||marinaOpen(x,z,sea,s.zombies?grid:null)?sea:-Infinity;
 // The outside water reaches the underside even when the pumps have
 // drained the room above an open hole.
 if(!outside&&y< -12.5)level=Math.max(level,Math.min(sea,-12.5));
 if(!outside&&q?.flood>0){
  const flood=Math.max(-12,sea-12*(1-q.flood));
  level=Math.max(level,flood);
 }
 if(x>4&&x<29&&z> -85&&z< -50&&q?.lounge>=0)
  level=Math.max(level,Math.min(sea,-4+(q.loungeDepth??q.lounge*.44)));
 if(y>41&&Math.hypot(Math.max(0,Math.abs(x-2)-7.1),Math.max(0,Math.abs(z-3.5)-18.6))<3.9){
  // Only the water above the broken glass sill can wash onto the deck.
  const elapsed=Math.max(0,(q?.breach??-1)-.12);
  level=Math.max(level,45.25-1.21*(1-Math.exp(-elapsed*.63)));
 }
 return level;
}
let transit=0;
export function walk(t,a,p,dt,turn,jump,tilt=0,look=null){
 ensureFooting();
 cameraWalk.valid=false;
 let landingSpeed=0,landingAge=0,wallX=0,wallZ=0,metWall=false;
 const effectsFrom=s.zombies?s.effects.length:0;
 let wearer,support=0,impact=0;
 transit-=dt;const incomingY=vy;
 dt=Math.min(.071,dt);strideClock+=dt;
 sinceStep+=dt;if(sinceStep>.235||s.fly)climbed=0;
 const side=a.move.right||(Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held)),forward=a.move.forward||(Number(!!a.upKey?.held)-Number(!!a.downKey?.held)),lower=a.lower.held||s.touch.lower;
 // The pristine spawn can precede the room's catch-up packet. Resolve
 // it once more when that packet has installed the actual broken city.
 if(s.syncing||s.playing)checkArrival=true;
 else if(checkArrival){
  checkArrival=false;
  if(!s.fly&&s.map===0&&s.north<0&&s.station<0&&s.rail<0)clearance(p,{turn,tilt});
 }
 if(s.fly||s.syncing||s.playing)deck.clear();else ride(p,dt);
 const shoeX=p.x,shoeY=p.y,shoeZ=p.z,rideID=deck.id;
 let x=p.x,y=p.y,z=p.z;
 const wasStanding=stand;
 if(!s.fly){
  // Budget for sprint travel up to the normal substep refresh radius.
  gather(x,y,z,Math.min(.34,Math.max(.14,11*dt)));
  if(lower||s.zombies&&glide&&!jump&&!a.jump.pressed)stand=false;
  else if(!blocked(x,y,z,1.79))stand=true;
  height=stand?1.79:1.092;
 }else{stand=true;height=1.79;}
 const tideAge=s.status?.tide?.age??-1;
 const miami=s.game===miamiID;
 let water=s.fly?-Infinity:s.game===5?shipWater(x,y,z):s.game===4?localLevel(x,z,tideAge):
  miami?miamiTide(x,y,z,s.status?.resort):-Infinity;
 // Start a continuing stroke or swim jump in the previous surface frame.
 // A restore or a different body of water must not carry the player.
 const sea=s.game===5&&!s.fly&&water===seaHeight(x,z);
 const continuing=sea&&swimLevel!==null&&Math.abs(water-swimLevel)<=Math.max(1.25,75*dt);
 const trim=continuing?water-swimLevel:0;
 if(continuing)water=swimLevel;
 swimLevel=null;
 const swimming=y<water-.52;
 // A hard entry makes a crown. Subsequent strokes make smaller pulses
 // at the shoulders and only while actually touching the free surface.
 stroke-=dt;
 if(swimming&&water-y<1.68&&(!paddling||stroke<=0&&side*side+forward*forward>.12)){
  const power=paddling?.145:Math.min(1.39,.33+Math.max(0,-incomingY)*.063);
  s.swash={x,z,h:water,p:power};stroke=.315;
 }
 paddling=swimming;
 // Invert only walking and swimming speed, never the boost button
 // shared with vehicles, flight and the dam-breach shortcut.
 let running=!s.fly&&a.autoSprint?!a.run.held:a.run.held;
 const runHeld=running;
 const onStreet=s.zombies&&a.streetAds!==undefined&&!s.zExit;
 const phone=onStreet&&!s.zPad&&typeof pointer!=='undefined'&&pointer.touch;
 let carrySlide=1;
 if(s.zombies){
  const w=s.outbreak,meId=w?.localId,players=w?.players;
  if(players)for(let i=0;i<players.length;i++){
   if(players[i].id===meId){wearer=players[i];break;}
  }
  const who=wearer;
  if(slideSeed!==w?.seed||slideOwner!==meId||slideLife!==who?.respawn){
   resetGlide();slideSeed=w?.seed;slideOwner=meId;slideLife=who?.respawn;
  }
  const down=!!(lower||a.lower.pressed),press=down&&!ducking;
  ducking=down;cooldown=Math.max(0,cooldown-dt);
  const dry=!swimming&&!s.fly&&!s.syncing&&!s.playing&&!s.zExit&&
   !s.pendingReset&&who?.hp>0&&w.phase!=='lost';
  const stick=side*side+forward*forward;
  // Last Ride Out consumes touch sprint when the player slides and
  // restores it on the next thumb movement. Keyboard sprint stays held.
  if(!phone||side!==usedThumbX||forward!==usedThumbZ)usedThumbX=usedThumbZ=undefined;
  if(dry&&phone&&usedThumbX===undefined&&stick>.91*.91)running=true;
  // Crouch wins over sprint during the Guard's timed DUCK order.
  const ordered=(w?.guardCode&15)===11&&w.guardMark===who?.mark;
  if(!dry||jump||a.jump.pressed||ordered||contact<=0&&vy< -1)glide=0;
  const ready=dry&&wasStanding&&running&&stick>.0001&&!glide&&!ordered&&
   !jump&&!a.jump.pressed&&cooldown<1e-8&&contact>0&&vy===0;
  s.zCanSlide=!!(ready&&!down);
  if(ready&&press&&blocked(x,y-.006,z,1.79,true)){
   let length=Math.hypot(vx,vz);
   if(length<1){
    vx=Math.cos(turn)*side-Math.sin(turn)*forward;
    vz=-Math.sin(turn)*side-Math.cos(turn)*forward;
    length=Math.hypot(vx,vz);
   }
   const boost=11.6*.9/length;
   vx*=boost;vz*=boost;stand=false;height=1.092;
   glide=.8;cooldown=w.gifts?.surf>0?.82:1.25;settlingEye=true;
   s.zSlideAt=time.now;
   if(phone){usedThumbX=side;usedThumbZ=forward;}
  }
  if(glide){
   // Integrate the original speed curve. Sweep its mean velocity through
   // the map, leaving its final velocity for the next frame and for hits.
   const span=Math.min(dt,glide),coast=w.gifts?.surf>0?.36:1;
   const friction=Math.exp(-span*coast*(.7+2.9*(.8-glide)+1.45*span));
   vx*=friction;vz*=friction;
   if(dt>0)carrySlide+=.5*span/dt*(1/friction-1);
  }
  const lean=s.zSlideLean||0;
  s.zSlideLean=lean+limit(.065*Math.min(1,glide/.28)-lean,-dt*.65,dt*.5);
 }else if(slideOwner!==undefined)resetGlide();
 const speed=(swimming?(running?6.8:3.44):s.fly?(a.run.held?19:9.74):!stand?2.16:running?10.85:4.51)/Math.max(1,Math.hypot(side,forward));
 const c=Math.cos(turn),k=Math.sin(turn),gain=1-Math.exp(-dt*(s.fly?12:transit>0?1.4:contact>0?28:11.5));
 // Cast along the pointing hand without steering travel away from
 // the headset. A held rope continues to use normal world physics.
 const hand=xr.hand;
 const tow=hookStep(a,p,dt,hand?Math.atan2(-hand.dx,-hand.dz):turn,hand?Math.asin(hand.dy):tilt,vx+deck.airX+deck.vx*(deck.id?1:0),vy,vz+deck.airZ+deck.vz*(deck.id?1:0),contact>0,aim,grid,poses);
 let pace=null;
 if(onStreet&&stand&&wasStanding&&!lower&&!swimming&&!s.fly&&
    !s.syncing&&!s.playing&&!s.pendingReset&&contact>0&&vy===0&&!glide&&!tow&&
    !rideID&&!deck.airX&&!deck.airZ&&transit<=0&&!jump&&!a.jump.pressed&&leap<=0){
  let x=side,z=forward,mix=1;
  if(phone){
   const d=Math.hypot(x,z);
   const scale=limit((d-.1)/.9,0,1)/(d||1);
   x*=scale;z*=scale;
   if(!runHeld)mix=1-limit((1-d)/.09,0,1);
  }
  pace=street.step(x,z,turn,turn-(a.streetTurn||0),dt,vx,vz,running,a.streetAds,mix);
 }else if(onStreet)street.clear(side||forward);
 if(tow){
  deck.clear();vx=tow.vx;vy=tow.vy;vz=tow.vz;glide=0;carrySlide=1;
  if(vy>0)contact=0;
 }else if(pace){
  vx=pace.vx;vz=pace.vz;
 }else if(!glide){
  vx+=((c*side-k*forward)*speed-vx)*gain;vz+=((-k*side-c*forward)*speed-vz)*gain;
  if(swimming&&s.game===4){
   streamAt(x,z,tideAge,swimDrift);
   vx+=.47*swimDrift.x*gain;vz+=.47*swimDrift.z*gain;
  }
 }
 if(settlingEye)slideStance(dt);
 else s.eye+=((stand?1.65:.89)-s.eye)*(1-Math.exp(-dt*15.5));
 if(s.fly){
  x+=vx*dt;z+=vz*dt;y+=((a.jump.held||jump?1:0)-(lower?1:0))*dt*(a.run.held?14:7.79);
  vy=rise=contact=cameraLandingRise=0;
 }else{
  knock=0;
  let hit=blocked(x,y,z);
  for(let n=0;n<6&&hit&&wallBody&&brush(x,y,z);n++){
   gather(x,y,z);hit=blocked(x,y,z);
  }
  if(hit){
   // A carried step already tests the floor in the moving frame.
   // Retain that support and the inherited jump while crossing a
   // train. A second correction would fight the takeoff at a lip.
   const platform=rideID||deck.airX||deck.airZ;
   // A second piece is free to strike a rider. In particular a
   // beam arriving from above is independent of the floor underfoot.
   const impactID=wallBody;
   const intruding=impactID&&(!platform||impactID!==rideID&&s.bounds[impactID*4+3]<3.5);
   const shifted=intruding?dislodge(x,y,z)||sidestep(x,y,z,turn):null;
   if(shifted){x=shifted.x;y=shifted.y;z=shifted.z;}
   else if((!platform||intruding)&&stand&&!blocked(x,y,z,1.092)){
    // Duck under a falling lintel. Standing back up already waits
    // for room above the helmet, including the next fragment.
    stand=false;height=1.092;s.eye=Math.min(s.eye,.925);
   }
   let m=0;
   while(m++<9&&blocked(x,y,z))y+=.064;
   if(m>9){
    // A flying piece will normally be out of the way in a few
    // ticks. The buried-player rescue is for sustained entrapment.
    if(impactID&&(pinnedTime+=dt)<.42){
     deck.clear();s.walkDeck=0;return 0;
    }
    const saved=clearance(p,{turn,tilt:0},true);unpin(saved);
    if(saved){
     x=p.x;y=p.y;z=p.z;
    }
    gather(x,y,z);
   }
  }
  pinnedTime=0;
  // Preserve an input made during the last eighth of a second of a
  // descent through the first support test after the feet touch.
  if(a.jump.pressed||jump)leap=.125+Math.min(dt,.05);else leap-=dt;
  // A stroke can clear the full height of the quay. Keep the normal
  // swept collision tests on the way up, including under bridge decks.
  if(swimming&&!tow){
   deck.clear();contact=0;
   if(leap>0&&y>water-1.35&&vy<3){vy=9.55;leap=0;}
  }
  const lifting=leap>0&&contact>0&&deck.id;
  if(leap>0&&contact>0){
   const sprint=stand&&running?limit((Math.hypot(vx,vz)-3.9)*.18,0,.78):0;
   leaveFloor(s,p);
   vy=6.05+sprint+deck.release();contact=0;leap=0;
  }
  contact-=dt;
  // Falling past a lintel can free the head in one substep and move
  // the shoulders beneath it in the next. The straight travel between
  // the displayed positions would then cross the corner. Respect the
  // initial head clearance on horizontal tests against fixed stock.
  // Loose pieces and moving platforms still use the current pose.
  // Do not let a lowered collision shape carry an eye that is still
  // descending through the lip of an overhead beam.
  const startTop=(y+(glide?Math.max(height,s.eye+.09):height))*U;
  const drift=!!(deck.airX||deck.airZ);
  let follow=sea&&!tow&&(continuing||swimming)&&y>=water-4.5;
  // Sweep the integrated travel while retaining end velocity for the next input.
  const startX=x,startZ=z;
  let walkX=pace&&dt>0?pace.mx/dt:vx*carrySlide;
  let walkZ=pace&&dt>0?pace.mz/dt:vz*carrySlide;
  // Deliver the donor shoulder correction *before* the level sweep.
  // A shoulder can redirect an attempted step, never bypass a wall.
  const shoulder2=onStreet&&wearer?.hp>0&&s.outbreak.phase!=='lost'&&
   !s.syncing&&!s.playing&&!s.pendingReset&&!swimming&&!tow&&!drift&&!rideID&&
   transit<=0&&dt>0&&shoulderStep(s.outbreak,s.outbreakNav,x,y,z,walkX*dt,walkZ*dt);
  if(shoulder2){walkX=shoulder2.x/dt;walkZ=shoulder2.z/dt;}
  const dx=walkX+deck.airX,dz=walkZ+deck.airZ;
  const carry=follow?Math.abs(trim)+dt*(Math.abs(dx*(s.status?.ship?.roll||0))+Math.abs(dz*(s.status?.ship?.pitch||0))):0;
  const steps=1+Math.floor(Math.max(Math.abs(dx)*dt,Math.abs(vy)*dt+carry,Math.abs(dz)*dt)/.078);
  for(let j=0;j<steps;j++){
   const subX=x,subZ=z;
   // A fast swing or high-speed fall can cross the original gathering
   // radius in one display. Refresh at the last safe point before the
   // next step so floors below the initial 1.2 m window are never missed.
   if(Math.abs(x-search.x)>.24||Math.abs(y-search.y)>.24||Math.abs(z-search.z)>.24)gather(x,y,z,.34);
   const h=dt/steps;
   for(let i=0;i<2;i++){
    const velocity=i?(pace||shoulder2?walkZ:vz*carrySlide)+(lifting?0:deck.airZ):
     (pace||shoulder2?walkX:vx*carrySlide)+(lifting?0:deck.airX);
    if(Math.abs(velocity)<(pace?Number.EPSILON:.001))continue;
    const u=x+(i?0:velocity*h),w=z+(i?velocity*h:0);
    const hitWall=blocked(u,y,w,height,false,0,startTop);
    if(hitWall)metWall=true;
    if(!hitWall){
     // Don't turn an uphill stroke into an involuntary dive under the hull.
     if(follow&&swimming&&!lower){
      const climb=seaHeight(u,w)-seaHeight(x,z);
      if(climb>0&&blocked(u,y+climb,w))continue;
     }
     x=u;z=w;
    }
    else if(swimming&&miami&&!tow&&!lower&&vy>=-1&&vy<=1&&y>water-1.24&&
      blocked(u,y+.317,w)&&!blocked(u,water+1.13,w)){
     // Pull onto a low dock, seawall or pool rim. A shallow sandbar
     // takes normal steps and never flings a swimmer out of the surf.
     vy=water>0?6.95:8.82;
    }else if(swimming&&s.game===4&&!tow&&vy<1&&vy> -1&&y>water-1.24&&
      ((i&&velocity<0&&Math.abs(z-88)<1.25)||(!i&&velocity*x>0&&Math.abs(Math.abs(x)-18)<2.6))){
     // Swimming into the sea wall pulls the player onto dry land.
     if(water<0&&!blocked(u,.24,w))vy=9.55;
    }else if(contact>0||swimming&&miami&&!tow&&!lower&&vy>=-1&&vy<=1&&blocked(x,y-.245,z,.48,true)||
      swimming&&s.game===5&&!tow&&!lower&&i===1&&
      Math.abs(x-2)<2.4&&Math.abs(Math.abs(z-3.5)-20)<3.2&&
      velocity*(z-3.5)>0&&y>42.6&&y<45.34&&vy<=1&&vy>=-1&&blocked(x,y-.245,z,.48,true)){
     // A swimmer loses floor contact every tick. On the pool's two
     // submerged stairs, require support within one 23 cm rise plus slop.
     // The two travel axes and every subdivision of the sweep
     // belong to one footfall. Regain step height with horizontal
     // progress or after planting the other foot on a narrow stair.
     // Give a planted boot a higher step over a rubble lip only. Check
     // the entire lift in short increments before crossing. At a doorway
     // this must still respect the original stair and headroom limits.
     const loose=(bedHit||wallBody&&s.stats?.removed)&&!tow&&!drift;
     let high=y+(.317-climbed);
     if(loose&&blocked(u,Math.max(y,high),w)&& (bedHit||wallBody)){
      const target=y+.66-climbed;
      let open=true;
      for(let level=y+.12;level<target;level+=.12)if(blocked(x,level,z)){open=false;break;}
      if(open&&target>high)high=target;
     }
     if(high>y+.00001&&!blocked(x,high,z)&&!blocked(u,high,w)){
      const step=freeY(u,high,w,y);
      climbed+=step-y;sinceStep=0;rise-=step-y;x=u;z=w;y=step;
      if(Math.abs(y-search.y)>.31)gather(x,y,z,.34);
     }else if(tow||drift||glide)slide(i,x,y,z,tow);
     else if(s.zombies&&running&&forward>0&&!shoulder2){if(i)wallZ=vz;else wallX=vx;}
    }else if(tow||drift||glide)slide(i,x,y,z,tow);
   }
   if(y<water-.52&&vy<3&&!tow){
    const dive=lower&&!a.jump.held&&!jump;
    const target=water-(dive?3.98:stand?1.02:.62);
    vy+=(limit((target-y)*6,-3,7)-vy)*(1-Math.exp(-h*15));
   }else vy=Math.max(-27,vy-16*h);
   // Sweep only the rise over the distance actually travelled. Keep vy
   // relative so climbing a steep sea never consumes the jump impulse.
   let to=y+vy*h;
   if(follow){
    const level=seaHeight(limit(x,-310,310),limit(z,-365,365))-trim*(steps-j-1)/steps;
    to+=level-water;
    water=level;
   }
   const m=blocked(x,to,z);
   if(!m)y=to;
   else{
    follow=false;
    const down=to<y;
    const from=y;
    y=freeY(x,y,z,to);
    if(down){
     // Measure actual contact before the floor cancels the fall. Stairs
     // and water entries do not produce the shoulder dip of a hard landing.
     if(s.zombies&&!swimming&&vy< -4)s.zLanded=time.now;
     if(s.zombies&&!swimming&&vy< -1.8){
      if(vy< -2)impact=m;
      landingSpeed=-vy;
      landingAge=h*(steps-j-limit((from-y)/(from-to),0,1));
     }
     if(vy< -5){
      const drop=Math.min(.119,-vy*.009);
      rise-=drop;
      if(s.zombies&&!swimming)cameraLandingRise-=drop;
      s.effects.push({k:18,x,y,z,p:Math.min(2,-vy*.1),m});
     }
     contact=.096;s.groundMat=m;deck.airX=deck.airZ=0;
    }
    vy=0;
   }
   if(climbed>0)climbed=Math.max(0,climbed-.84*Math.hypot(x-subX,z-subZ));
  }
  if(pace){
   // A step up a stair is not a wall. Only the distance lost along
   // the ground should stop the player or carry into a sprint turn.
   street.contact(x-startX,z-startZ,!!shoulder2);
   vx=pace.vx;vz=pace.vz;
  }else if(shoulder2&&(!glide||x===startX&&z===startZ)){
   // Source simulation.js:11366. A glancing slide keeps its momentum.
   const cx2=shoulder2.dx-(x-startX),cz2=shoulder2.dz-(z-startZ),miss=cx2*cx2+cz2*cz2;
   if(miss>1e-12){
    const into=Math.max(0,(vx*cx2+vz*cz2)/miss);
    vx-=cx2*into;vz-=cz2*into;
   }
  }
  if(follow)swimLevel=water;
 }
 if(!s.fly&&!s.syncing&&!s.playing&&!tow&&contact>0&&vy<=0&&(support=blocked(x,y-.006,z,height,true))){
  if(floorBody)deck.touch(s,poses,floorBody,x,y,z);else deck.clear();
 }else if(deck.id)vy+=deck.release();
 s.walkDeck=deck.id;
 const bounds=streetBounds();
 if(s.game===5){
  p.x=limit(x,-310,310);p.z=limit(z,-365,365);
  // Extend movement bounds offshore only. Keep the hull frame available
  // for deep entries and never snap to a new height on a sea reset.
  const offshore=!s.fly&&openSea(p.x,y,p.z);
  const level=offshore?seaHeight(p.x,p.z):0;
  const low=Math.min(0,level);
  p.y=offshore?limit(y,Math.min(p.y,low-24),Math.max(p.y,145,level+145)):limit(y,-24,145);
  if(!s.fly&&y<low-18)s.respawn=true;
 }else if(s.game===4){
  p.x=limit(x,-64,64);p.z=limit(z,-100,142);p.y=limit(y,-4,79);
 }else if(bounds){
  p.x=streetLimit(bounds,0,x,p.z);p.z=streetLimit(bounds,1,z,p.x);p.y=miami?limit(y,lowerLimit,upperLimit):limit(y,-1.54,79);
 }else if(s.north===0){
  // The press platform is a second, small walkable patch across the
  // channel. Do not clamp a photographer to the near bank.
  p.x=limit(x,183.9,198.2);p.z=limit(z,38.74,52.96);p.y=limit(y,.15,79);
 }else{
  // Legacy limits for maps that supply no walking bounds.
  const rail=Math.abs(z+29.125)<5.6?91:0;
  const west=Math.max(z< -34||z>34?63:52,rail,-p.x);
  const east=Math.max(z< -62||z>5?63:52,rail,p.x);
  p.x=limit(x,-west,east);p.z=limit(z,-158,103);p.y=limit(y,-1.54,79);
 }
 if(look&&transit<=0&&s.status?.folds?.length>=2&&!s.fly&&!s.playing&&!s.syncing&&!tow&&s.north!==0){
  const out=passPlayer(s.status.folds,p,height,vx,Math.abs(incomingY)>Math.abs(vy)?incomingY:vy,vz,look,portalClear);
  if(out){
   deck.clear();swimLevel=null;s.walkDeck=contact=rise=climbed=leap=0;
   vx=out[0];vy=out[1];vz=out[2];transit=.35;
   cameraWalk.cut++;cameraLandingRise=0;
   s.fieldPulse={kind:'cross',t:time.now};s.surge=.64;
  }else if(out===false){transit=.48;say("Portal exit blocked");}
 }
 if(tow)finishHook(p,vx,vy,vz);
 if(s.airRun)flightMark(s,p,contact,dt);
 // A boot pressed into a lip is not making another step. Exclude
 // the motion of the supporting steel and use the actual distance
 // covered on that steel, including partial motion up to contact.
 if(!s.fly&&!swimming&&!tow&&!rideID&&!glide&&contact>0&&side*side+forward*forward>.25)
  measureSteps(dt,true,p.x-shoeX,p.z-shoeZ,metWall);
 const travel=rideID&&deck.id===rideID&&dt>0?Math.hypot(p.x-shoeX,p.z-shoeZ)/dt:Infinity;
 const stride=glide?0:pace&&dt>0?pace.travel/dt:Math.min(Math.hypot(vx,vz),travel);
 s.step+=(Math.min(1,stride/(pace?5.2:4.7))*(contact>0?1:0)-s.step)*gain;
 if(s.zombies){
  s.zLift=swimming||s.fly||contact>0?0:vy;
  if(glide){
   glide-=dt;
   if(glide<1e-9||vx*vx+vz*vz<.16)glide=0;
  }
  s.zSlide=glide;s.zSliding=glide>0;
 }
 s.walkSpeed=stride;s.bob+=stride*dt*1.856;rise*=Math.exp(-dt*15);
 if(contact>0&&stride>.81&&!s.fly){
  stepTime+=stride*dt;
  if(stepTime>1.641){stepTime-=1.641;s.effects.push({k:18,x,y,z,p:limit(stride*.115,.24,1),m:s.groundMat});}
 }
 if(s.zombies&&!swimming&&!s.fly&&!tow&&p.y>=water-.52){
  localFooting(s,wearer,dt,stride,support,impact,effectsFrom,p.x,p.z,turn);
 }
 if(cameraLandingRise)cameraLandingRise*=Math.exp(-dt*15);
 const bob=Math.cos(s.bob*2)*s.step*.016;
 if(s.zombies&&dt>0&&!swimming&&p.y>=water-.52&&!s.fly&&!tow&&carrySlide===1&&!glide&&transit<=0){
  const previousSpeed=cameraWalk.speed;
  cameraWalk.valid=true;
  cameraWalk.dt=dt;cameraWalk.height=height;
  cameraWalk.x=p.x;cameraWalk.y=p.y;cameraWalk.z=p.z;
  cameraWalk.vx=(p.x-shoeX)/dt;cameraWalk.vz=(p.z-shoeZ)/dt;
  cameraWalk.ground=contact>0&&vy===0;
  cameraWalk.floorDelta=p.y-shoeY;
  cameraWalk.speed=Math.hypot(cameraWalk.vx,cameraWalk.vz);
  cameraWalk.legacyY=bob+Math.max(-.304,rise)-Math.max(-.304,rise-cameraLandingRise);
  // The movement solver may already have projected velocity away
  // from the wall. Measure lost forward speed before that correction.
  const lost=-(wallX*k+wallZ*c),stopped=wallX||wallZ;
  cameraWalk.wallStop=stopped&&contact>0&&previousSpeed>cameraRunStart&&
    Math.hypot(wallX?0:vx,wallZ?0:vz)<.4*previousSpeed&&lost>cameraRunStart?Math.min(lost,previousSpeed):0;
  cameraWalk.sprintTarget=running&&(side||forward)&&!stopped&&!lower?10.08:0;
  cameraWalk.coast=!side&&!forward&&!stopped&&contact>0;
  cameraWalk.landingSpeed=landingSpeed;cameraWalk.landingAge=landingAge;
 }
 return Math.max(-.304,rise)+bob;
}
