import {chart,stageChart} from './paving.js';
import {burn} from './wear.js';
import {breach} from './breach.js';
import {forecastBlast,forecastHit} from './forecast.js';
// Split work on live, fused charges across their countdown. Only the
// geometry of one stationary, pinned part is evaluated here. Burns,
// recoil, removal and spawning debris still happen at detonation.
import {carve} from './lattice.js';
import {merge,count,distance2,U,S} from './runs.js';
import {seams} from './seams.js';
import {motor,drop} from './rocket.js';
import {environment} from './conditions.js';
// One job. Limit the inspected input and the subdivision visits spent
// per tick. The final tick always finishes any remaining work.
// 24 pages × 256 KiB and 1024 × 32 input bytes fit within 6.04 MiB.
// Both output streams share one index of at most 1024 source rows.
// On overflow discard the plan and run the ordinary cut at detonation.
const maximum=1024,quota=10752,maxRows=12*8192,directLimit=8192;

// Wear can change in place without changing the stock revision. Keep
// an exact copy of every input value and verify it on each resumption.
function unchanged(q){
 const {target:n,charge:a,point:p,runs:rows,source,values:v}=q;
 if(n.loose||!n.pinned||n.stamp!==q.stamp||n.kind!==q.kind||n.runs!==source||source.length!==rows.length||
    a.type!==0||a.at!==q.at||a.r!==q.radius||!Object.is(a.seed,q.seed)||
    !Object.is(a.x,p[0])||!Object.is(a.y,p[1])||!Object.is(a.z,p[2]))return false;
 for(let i=0;i<rows.length;i++){
  const b=source[i],k=i*8;
  if(b!==rows[i]||b.sweep||b.length!==(Number.isNaN(v[k+7])?7:8))return false;
  if(q.resistance&&q.resistance[b[6]]!==environment.book.hardness[b[6]])return false;
  if(q.colored&&q.fuel[b[6]]!==environment.book.combustible[b[6]])return false;
  if(!Object.is(b[0],v[k])||!Object.is(b[1],v[k+1])||!Object.is(b[2],v[k+2])||
    !Object.is(b[3],v[k+3])||!Object.is(b[4],v[k+4])||!Object.is(b[5],v[k+5])||
    !Object.is(b[6],v[k+6])||b.length===8&&!Object.is(b[7],v[k+7]))return false;
 }
 return true;
}
function prepare(s,a,flight=false){
 if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(a.z)||!Number.isFinite(a.seed)||
    !Number.isFinite(a.r)||a.r<=0)return null;
 const x=a.x*U,y=a.y*U,z=a.z*U,r=a.r*U;
 const nearby=new Set();s.field.gather(a.x,a.y,a.z,a.r*1.22,nearby);
 let target=null,score=0;
 for(const n of nearby){
  if(n.loose||n.peel||!n.pinned||n.kind==='glass'||n.kind==='sash')continue;
  const b=n.bounds;if(distance2(b,x,y,z)>(r*1.22)**2)continue;
  const dx=Math.min(b[3],x+r)-Math.max(b[0],x-r);
  const dy=Math.min(b[4],y+r)-Math.max(b[1],y-r);
  const dz=Math.min(b[5],z+r)-Math.max(b[2],z-r);
  if(dx<=0||dy<=0||dz<=0)continue;
  const potential=dx*dy*dz*Math.min(1,n.data.cells/count(b));
  if(potential<=score)continue;
  target=n;score=potential;
 }
 // Recarving heavily fragmented stock already has a shorter walk.
 // Comparing a large input before each slice costs more than it saves.
 if(!target||target.count>maximum)return null;
 const source=target.runs;
 if(!source.length||source.length>maximum)return null;
 const values=new Float32Array(source.length*8);
 for(let i=0;i<source.length;i++){
  const b=source[i],k=i*8;
  if(b.length>8||b.length<7||b.sweep||b[6]<1||b[6]===7||b[6]===25||b[6]===26)return null;
  for(let j=0;j<b.length;j++){
   if(!Number.isFinite(b[j])||!Object.is(Math.fround(b[j]),b[j]))return null;
   // Every eighth-cell value in this range is exact in a float.
   if(j<6&&(Math.abs(b[j])>32768||(b[j]*8|0)!==b[j]*8))return null;
   values[k+j]=b[j];
  }
  if(b.length===7)values[k+7]=NaN;
 }
 const keep=flight?new FlightRows():new Rows(source);
 return {field:s.field,target,kind:target.kind,stamp:target.stamp,source,runs:source.slice(),values,charge:a,
  point:[a.x,a.y,a.z],at:a.at,radius:a.r,seed:a.seed,detail:1,
  capture,stack:[],keep,cut:flight?new FlightRows():new Rows(source,keep),cells:0,index:0,phase:0,result:null};
}
function advance(q,limit){
 if(!q.phase){
  const empty=carve(q.runs,q.point,q.radius,q.seed,0,q.detail,q,limit);
  if(q.keep.overflow||q.cut.overflow||q.stack.length>64||q.round&&q.keep.length+q.cut.length>maxRows)return false;
  if(empty)q.result=true;
 }else if(q.phase===1){
  if(q.compress)q.keep.compress(merge);
  q.phase++;
 }else{
  if(q.connect)q.cut.compress(seams);
  q.phase++;q.result=true;
 }
 return true;
}
// The live blast alone may put this charge into the world. The
// countdown can use the same arithmetic to request a private road cut.
export function reaction(a,tick,seed){
 return {at:tick+11,x:(a[0]+a[3])*.5*S,y:(a[1]+a[4])*.5*S,z:(a[2]+a[5])*.5*S,r:2.45,type:0,seed:seed+1};
}
// A scheduled structural blast can breach a fuel drum. Look at a small
// stationary prop, never a player, a moving body or another district.
// Nothing in the field changes. One prediction per owner may be held.
// Randomness, material and actual ignition remain on the ordinary path.
function anticipate(s,a){
 const point=[a.x,a.y,a.z],near=new Set(),reach=a.r*U*1.22;
 s.field.gather(a.x,a.y,a.z,a.r*1.22+.26,near);
 let first=Infinity,fuel=null;
 for(const n of near){
  if(n.id>=first||n.loose||n.kind!=='prop'||n.runs.length>512||
    distance2(n.bounds,a.x*U,a.y*U,a.z*U)>reach*reach||!n.runs.some(b=>b[6]===17))continue;
  const cut=carve(n.runs,point,a.r,a.seed,3).cut;
  const match=cut.find(b=>b[6]===17);
  if(match){first=n.id;fuel=match;}
 }
 if(!fuel)return false;
 const q=prepare(s,reaction(fuel,a.at,a.seed));
 if(!q||q.target.kind!=='road'||!s.forecast(q))return false;
 q.remote=true;s.earlyCut=q;return true;
}
function claimed(s,a){
 const q=s.earlyCut;
 if(!q||a.at!==q.at||a.r!==q.radius||!Object.is(a.seed,q.seed)||
   !Object.is(a.x,q.point[0])||!Object.is(a.y,q.point[1])||!Object.is(a.z,q.point[2]))return null;
 s.earlyCut=null;q.charge=a;
 return unchanged(q)?q:null;
}
export function preflight(s,occupied=false){
 if(s.earlyCut&&(!s.bombs.length||s.f>=s.earlyCut.at))s.earlyCut=null;
 if(s.later&&s.nextForecast){
  const t=s.nextForecast;s.nextForecast=null;
  if(t.charge.at>s.f&&s.bombs.includes(t.charge))forecastBlast(s,t.charge,null,t.primary);
 }
 let q=s.planned;
 if(q){
  const gone=q.round?s.bombs.length||q.at<=s.f||!s.rounds.includes(q.round)||!Object.is(q.round.seed,q.seed)
   :!s.bombs.includes(q.charge);
  if(gone||!unchanged(q))s.planned=q=null;
 }
 if(!q){
  if(s.screened&&!s.bombs.includes(s.screened))s.screened=null;
  let charge=null,parents=null;
  for(const a of s.bombs){
   const left=a.at-s.f;
   if(left===16&&a.type===3&&a.r===1.38&&s.forecast&&!s.earlyCut&&!s.rounds?.length)(parents??=[]).push(a);
   if(a.type===0&&a.r>=1.8&&a.r<=5&&left>1&&left<=24&&(!charge||a.at<=charge.at))charge=a;
  }
  if(!charge){
   if(parents)for(const a of parents)if(anticipate(s,a))break;
   return;
  }
  if(charge===s.screened)return;
  s.screened=charge;
  s.planned=q=claimed(s,charge)||prepare(s,charge);
  if(q&&s.forecast&&!q.remote&&!q.result)q.remote=s.forecast(q);
  if(s.later){
   const primary=q?.target;
   if(occupied&&charge.at>s.f+3)s.nextForecast={charge,primary};
   else forecastBlast(s,charge,null,primary);
  }
  if(!q)return;
 }
 if(!occupied&&!q.remote&&!q.result&&!advance(q,q.at-s.f>12?quota>>1:quota))s.planned=null;
}
export function prepared(q,charge,n,regular=true){
 if(!q||q.charge!==charge||q.target!==n||q.colored&&!regular||!unchanged(q))return null;
 // A short fuse can expire mid-walk or between merge passes. Finish
 // with the compiled walker if possible, or resume into final arrays.
 if(!q.phase&&!q.result)return carve(q.source,q.point,q.radius,q.seed,0,q.detail,q,Infinity);
 if(!q.cells)return {keep:q.source,cut:[],cells:0};
 const keep=q.keep.unpack(),cut=q.cut.unpack();
 if(q.colored)return {keep,cut,cells:q.cells,borrowed:q.borrowed,draft:q.draft};
 return {keep:q.phase===1&&q.compress?merge(keep):keep,
  cut:q.phase<3&&q.connect?seams(cut):cut,cells:q.cells};
}
// Small finished walks already own their final rows. Keep at most one
// page's worth on each side, as for an in-flight cut. Larger walks and
// partial slices use packed pages with negative codes for borrowed stock.
function capture(index,cells,keep,cut){
 const final=index===this.runs.length;
 this.index=index;this.cells=cells;
 if(final&&!this.keep.length&&!this.cut.length&&keep.length<=directLimit&&cut.length<=directLimit&&this.keep instanceof Rows){
  this.keep=new FlightRows(keep);this.cut=new FlightRows(cut);return;
 }
 this.keep.write(keep,null,final);this.cut.write(cut,null,final);
}
// Synchronous scratch for burn(). Only the packed pages leave this worker.
const scorchSpan=new Float64Array(8);
class Rows{
 constructor(stock,other=null){
  this.rows=stock;this.length=0;this.pages=[];this.overflow=false;
  this.other=other;this.ids=null;this.ready=null;
 }
 write(rows,ink=null,final=false){
  if(!rows.length)return;
  const end=this.length+rows.length;
  if(end>maxRows){this.overflow=true;return;}
  // Retained and ejected spans borrow from the same immutable input.
  // Index it once across every slice and both compression passes.
  const original=this.rows,owner=this.other||this;
  let ids=owner.ids;
  if(!ids&&original.length>16){
   ids=owner.ids=new Map();
   for(let i=0;i<original.length;i++)ids.set(original[i],i);
  }
  for(const b of rows){
   const p=this.length++,page=p>>>13,k=(p&8191)*8;
   // Only an unfinished slice can append to its tail. Compression
   // cannot increase the row count, so a final page fits exactly.
   const d=this.pages[page]||(this.pages[page]=new Float32Array((final?Math.min(8192,end-p):8192)*8));
   const id=ids?(ids.get(b)??-1):original.indexOf(b);
   d[k]=b[0];d[k+1]=b[1];d[k+2]=b[2];d[k+3]=b[3];d[k+4]=b[4];d[k+5]=b[5];
   d[k+6]=id<0?b[6]:~id;
   // Only new rows are private. Borrowed spans retain their original
   // identity and acquire surface wear in the ordinary blast.
   const value=ink&&id<0?burn(b,ink.x,ink.y,ink.z,ink.r,ink.fuel):undefined;
   if(value!==undefined&&!Object.is(Math.fround(value),value)){this.overflow=true;return;}
   d[k+7]=value===undefined?b[7]:value;
  }
 }
 // An ordinary road has no per-brick templates. Decode directly
 // from the resolved cut, reusing one eight-field span for the
 // scorch calculation. Unsplit records still reference live stock.
 transmit(source,order,count,ink){
  const base=this.rows,span=scorchSpan;
  this.length=count;
  for(let start=0;start<count;start+=8192){
   const end=Math.min(start+8192,count),page=new Float32Array((end-start)*8);
   this.pages.push(page);
   for(let i=start,k=0;i<end;i++,k+=8){
    const j=order[i]*8,code=source[j+7],id=code&65535,a=base[id];
    // Preserve signed zero on the rare original grid planes that
    // need it, without testing six individual bits on every span.
    page[k]=source[j]*.125;page[k+1]=source[j+1]*.125;page[k+2]=source[j+2]*.125;
    page[k+3]=source[j+3]*.125;page[k+4]=source[j+4]*.125;page[k+5]=source[j+5]*.125;
    if(code&8257536)for(let d=0;d<6;d++)if(code&(131072<<d))page[k+d]=-0;
    const fresh=code&65536;
    page[k+6]=fresh?a[6]:~id;
    let value;
    if(ink&&fresh){
     span[0]=page[k];span[1]=page[k+1];span[2]=page[k+2];
     span[3]=page[k+3];span[4]=page[k+4];span[5]=page[k+5];
     span[6]=a[6];span[7]=a[7];
     value=burn(span,ink.x,ink.y,ink.z,ink.r,ink.fuel);
     if(value!==undefined&&!Object.is(Math.fround(value),value)){this.overflow=true;return;}
    }
    page[k+7]=value===undefined?a[7]:value;
   }
  }
 }
 unpack(){return this.ready||unpack(this.rows,this);}
 compress(fn){
  const rows=fn(this.unpack());
  // The next reader is detonation. Release the packed input instead
  // of encoding and allocating the same short result a second time.
  if(rows.length<=directLimit){
   this.ready=rows;this.length=rows.length;this.pages.length=0;return;
  }
  this.length=0;this.write(rows);
  this.pages.length=Math.ceil(this.length/8192);
 }
}
function unpack(source,packed,borrowed=null,slots=null,owner=null){
 const out=new Array(packed.length);
 for(let p=0;p<out.length;p++){
  const a=packed.pages[p>>>13],k=(p&8191)*8,m=a[k+6];
  if(m<0){out[p]=source[~m];if(borrowed)borrowed.push(out[p]);}
  else out[p]=Number.isNaN(a[k+7])?[a[k],a[k+1],a[k+2],a[k+3],a[k+4],a[k+5],m]:
    [a[k],a[k+1],a[k+2],a[k+3],a[k+4],a[k+5],m,a[k+7]];
  if(slots)slots[p]={a:out[p],owner,last:0,order:p};
 }
 return out;
}

// In a quiet scene there are spare steps between firing and impact.
// Predict the first static face using the motor's exact distance curve.
// Only the ordinary projectile can authorize use of the cut at impact.
export function projectRound(s,b,radius){
 // Passing cars do not prevent spare-time work. In a busy fall
 // the solver needs its time for existing bodies. A moving object
 // entering the line of fire will invalidate the hit at contact.
 if(s.planned||s.rounds.length!==1||s.bombs?.length||!s.field?.gather)return;
 const heavy=s.moves.awake>12||s.chips?.active?.length>48||s.chips?.piles?.size>32;
 if(heavy&&!s.forecast)return;
 const dt=1/60,stop=Math.min(325,b.age+64);
 let {x,y,z,vx,vy,vz,age}=b;
 while(age<stop){
  const speed=Math.sqrt(vx*vx+vy*vy+vz*vz),d=dt*speed;
  if(!(speed>0&&Number.isFinite(speed)))return;
  const u=vx/speed,v=vy/speed,w=vz/speed;
  const h=s.field.ray(x,y,z,u,v,w,d+.008,true,b.omit==null?null:s.nodes[b.omit]),t=h?h.d:d;
  x+=u*t;y+=v*t;z+=w*t;age++;
  if(h){
   if(age-b.age<5)return;
   const a={x:x+.18*u,y:y+.18*v,z:z+.18*w,r:radius,type:0,seed:b.seed,at:s.f+age-b.age};
   const q=prepare(s,a,true);
   if(q){
    q.round=b;q.resistance=environment.book.hardness.slice();
    if(heavy)q.remote=s.forecast(q);
    if(!heavy||q.remote)s.planned=q;
   }
   // A wall, floor and its contents can be distinct objects. Give
   // them the same flight time as a pinned road or a foundation.
   if(s.later&&(!heavy||q?.remote||!q)){
    a.incident=[u,v,w];forecastBlast(s,a,b,q?.target);
   }
   return;
  }
  if(y<environment.book.floor-2.2)return;
  const speedNext=motor(age);
  vx=b.dx*speedNext;vy=b.dy*speedNext-age*dt*drop;vz=b.dz*speedNext;
 }
}
export function arrived(s,b,x,y,z,radius){
 const q=s.planned,p=q?.point;
 return q&&q.round===b&&s.f===q.at&&Object.is(q.seed,b.seed)&&Object.is(q.radius,radius)&&
  Object.is(p[0],x)&&Object.is(p[1],y)&&Object.is(p[2],z)?q.charge:forecastHit(s,b,x,y,z,radius);
}

// A short-lived flight may retain up to 98,304 ordered spans for
// 64 ticks. Reuse the output directly. Packing and unpacking an extra
// geometry copy would consume much of the idle time at close range.
class FlightRows{
 constructor(rows=[]){this.rows=rows;this.length=rows.length;}
 write(part){
  if(!this.length)this.rows=part;
  else for(let i=0;i<part.length;i++)this.rows.push(part[i]);
  this.length=this.rows.length;
 }
 unpack(){return this.rows;}
 compress(fn){this.rows=fn(this.rows);this.length=this.rows.length;}
}

// The detached worker receives only the numbers from a validated static
// source. Keep the live array and its identity checks in the simulation.
// A geometry-only caller expects the original unpainted cut. The live
// solver also requests surface wear and can install the pavement chart.
export function dispatchCut(q,key,generation,withWear=false){
 if(q.target.kind!=='road'||q.target.paved||q.radius>3.4)return null;
 q.resistance??=environment.book.hardness.slice();
 q.fuel=withWear?environment.book.combustible.slice():null;
 q.boundary=withWear&&q.target.paving?q.target.bounds.slice():null;
 return {forecast:key,fuel:q.fuel,boundary:q.boundary,generation,jobs:true,point:q.point,radius:q.radius,seed:q.seed,detail:q.detail,
  values:q.values.slice(),resistance:q.resistance};
}
export function predictedCut(data){
 const {point,radius,seed,detail,values:v,resistance}=data;
 if(!v?.length||v.length%8||v.length>maximum*8)return null;
 const source=new Array(v.length/8);
 let simple=true;
 for(let i=0;i<v.length;i+=8){
  const m=v[i+6];
  if(environment.book.hardness[m]!==resistance[m])return null;
  if(m===7||m===25||m===26)simple=false;
  const a=[v[i],v[i+1],v[i+2],v[i+3],v[i+4],v[i+5],m];
  if(!Number.isNaN(v[i+7]))a.push(v[i+7]);
  source[i>>3]=a;
 }
 // This private worker can finish the walk without returning at each
 // subdivision boundary. Use the same exact cut as the live sphere,
 // then keep the existing paging, wear and stock identity rules.
 const keep=new Rows(source),cut=new Rows(source,keep);
 const ink=r=>data.fuel?{x:point[0]*U,y:point[1]*U,z:point[2]*U,r:r*U,fuel:data.fuel}:null;
 const send=(pool,order,count,detached)=>{
  (detached?cut:keep).transmit(pool,order,count,ink(radius*(detached?.93:1.082)));
 };
 const hit=simple&&breach(source,point[0]*U,point[1]*U,point[2]*U,radius*U,seed,false,detail,resistance,send);
 let cells;
 if(hit)cells=hit.cells;
 else{
  // Only build a resumable walk for stock outside the compiled grid.
  const q={runs:source,point,radius,seed,detail,capture,stack:[],cells:0,index:0,phase:0,
   keep:new FlightRows(),cut:new FlightRows()};
  while(!q.result){
   if(!advance(q,quota)||q.keep.length>maxRows||q.cut.length>maxRows)return null;
  }
  cells=q.cells;
  keep.write(q.keep.rows,cells?ink(radius*1.082):null,true);
  cut.write(q.cut.rows,cells?ink(radius*.93):null,true);
 }
 if(keep.overflow||cut.overflow)return null;
 const answer={keep:{pages:keep.pages,length:keep.length},cut:{pages:cut.pages,length:cut.length},cells};
 if(data.fuel&&cells){
  answer.colored=true;
  const plan=chart(data.boundary,keep);
  if(plan){answer.plan=plan;answer.keep.pages.push(plan);}
 }
 return answer;
}
export function useCut(q,r){
 q.remote=false;
 if(!r||!unchanged(q))return;
 if(r.cells){
  const borrowed=r.colored?{keep:[],cut:[]}:null;
  const slots=r.plan?new Array(r.keep.length):null;
  q.keep=new FlightRows(unpack(q.source,r.keep,borrowed?.keep,slots,q.target));
  q.cut=new FlightRows(unpack(q.source,r.cut,borrowed?.cut));
  if(borrowed){
   q.colored=true;q.borrowed=borrowed;
   q.draft=stageChart(q.field,q.target,q.keep.rows,q.boundary,r.plan,slots);
  }
 }
 q.cells=r.cells;q.result=true;q.phase=3;
}
