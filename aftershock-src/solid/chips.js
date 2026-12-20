import {environment} from './conditions.js';
import {BankImage,packedRound,PileHeads} from './cover.js';
import {settle,withdraw,combineShares,validBed,displaced,repose} from './deposits.js';
import {exponential,logPositive,cubeRoot,sine,cosine,powPositive} from './scalar.js';
// The small end of the fracture spectrum. A particle stores material
// and a count of original cells. It stays loose when it lands. A second
// blast can pick the same chip up, with its volume and colour unchanged.
import {sequence,limit,length,transparent,plant} from './matter.js';
import {S,V,count} from './runs.js';
import {Spray,lane as stock,sheet} from './spray.js';
import {Refill} from './refill.js';
import {slide} from './rims.js';
import {DeckGrid} from './catch.js';
import {CHIP_LIMIT} from './limits.js';
// A packet shares one source material and fraction. Preserve each
// individual addition and the global volume thresholds, including
// fractions that are not exactly representable in double precision.
function sprayBlock(block,m,v,kg,total,density,fraction,cells,weight){
 const q=block.data;
 block.index=0;
 block.end=v+(q[3]-q[0])*(q[4]-q[1])*(q[5]-q[2]);
 for(let i=0;i<q.length;i+=6){
  const n=(q[i+3]-q[i])*(q[i+4]-q[i+1])*(q[i+5]-q[i+2]);
  v+=n;kg+=n*V*density*fraction;total+=n;
 }
 cells[m]=v;weight[m]=kg;
 return total;
}
// Samples move forward within each material. Recover only the nearest
// selected interval without changing the lead row used by reactions.
function sampledSpan(block,sample){
 const q=block.data,a=block.point;
 let i=block.index,t=block.end;
 while(t<sample&&i+6<q.length){
  i+=6;t+=(q[i+3]-q[i])*(q[i+4]-q[i+1])*(q[i+5]-q[i+2]);
 }
 block.index=i;block.end=t;
 a[0]=q[i];a[1]=q[i+1];a[2]=q[i+2];a[3]=q[i+3];a[4]=q[i+4];a[5]=q[i+5];
 return a;
}

const SOFT=41800;
const yieldScale=new Float64Array([1,.61,.308,.132,.079]);
const GRANARY=16384;
// A bundle of foliage is mostly air. Fabric, thin metal and glazing
// have a low profile at rest and cannot form a concrete bearing bed.
const fabric=m=>m===39||m===46||m===48||m===57||m===60;
const lath=m=>m===8||m===9||m===11||m===15||m===24||m===29||m===30||m===36||m===40||m===41||m===54||m===55;
const signature=p=>Math.min(65535,packedRound(p.d*16384))|(p.style<<16)|((p.ident&16383)<<17);
const cellKey=(x,y,z)=>x+(z+y*GRANARY)*GRANARY;
// Closed-form motion in linear drag. Sampling at different rates must
// leave the same trajectory. Profiles cover rubble, glass, foliage and fabric.
const flight=new Float64Array(4*15);
for(let family=0;family<4;family++)for(let j=0;j<=4;j++){
 const i=family*15+j*3,c=[.27,.72,2.86,1.19][family],t=j/60;
 const drag=exponential(-c*t),travel=(1-drag)/c;
 flight[i]=drag;flight[i+1]=travel;flight[i+2]=(t-travel)*9.81/c;
}
// At saturation every pass has already compared the untouched grains
// within each bucket. Waking, depositing, moving or merging a grain
// invalidates both its old and new buckets at all four widths. Consume
// each change once per width. A hash collision only broadens the work.
const pitches=[.284,.468,.695,.927],slotsPerPitch=65536;
function bucket(p,width){
 const s=1/width;
 const k=cellKey(Math.floor(p.x*s),Math.floor(p.y*s),Math.floor(p.z*s))*64+p.m;
 const h=Math.imul(k,0x9e3779b1)^Math.imul(k/4294967296,0x85ebca77);
 return (h^h>>>16)&65535;
}
class ColdIndex{
 constructor(all){
  this.ready=false;this.first=new Uint32Array(4*slotsPerPitch);
  this.marked=new Uint8Array(4*slotsPerPitch);this.due=[[],[],[],[]];
  this.work=[];this.changes=[];this.rows=[null];this.free=[];
  this.bits=new Uint32Array(CHIP_LIMIT>>>5);
  this.eligible=new Uint32Array(CHIP_LIMIT>>>5);
  this.anchors=[];
  const n=4*(CHIP_LIMIT+1);
  this.next=new Uint32Array(n);this.prev=new Uint32Array(n);this.keys=new Uint16Array(n);
  for(const p of all){
   p.coldSlot=0;
   if(p.sleep&&p.slot>=0)this.insert(p,false);
  }
 }
 mark(j,k){
  if(!this.marked[k]){this.marked[k]=1;this.due[j].push(k);}
 }
 insert(p,moved){
  const id=this.free.length?this.free.pop():this.rows.length;
  if(id*4>=this.next.length){
   const size=this.next.length*2;
   const a=new Uint32Array(size),b=new Uint32Array(size),c=new Uint16Array(size);
   a.set(this.next);b.set(this.prev);c.set(this.keys);this.next=a;this.prev=b;this.keys=c;
  }
  this.rows[id]=p;p.coldSlot=id;this.record(p);
  for(let j=0;j<4;j++){
   const k=bucket(p,pitches[j]),q=id*4+j,head=j*slotsPerPitch+k,old=this.first[head];
   this.keys[q]=k;this.next[q]=old;this.prev[q]=0;
   if(old)this.prev[old*4+j]=id;
   this.first[head]=id;
   if(moved)this.mark(j,head);
  }
 }
 record(p){
  const i=p.slot>>>5,bit=1<<(p.slot&31);
  if(p.inspect||!p.share)this.eligible[i]|=bit;
 }
 touch(p){
  const i=p.slot>>>5,bit=1<<(p.slot&31);
  this.eligible[i]&=~bit;
  const id=p.coldSlot;
  if(id<0)return;
  if(id){
   for(let j=0;j<4;j++){
    const q=id*4+j,head=j*slotsPerPitch+this.keys[q],prev=this.prev[q],next=this.next[q];
    if(prev)this.next[prev*4+j]=next;else this.first[head]=next;
    if(next)this.prev[next*4+j]=prev;
    this.mark(j,head);
   }
   this.free.push(id);this.rows[id]=null;
  }
  p.coldSlot=-1;this.changes.push(p);
 }
 flush(){
  for(const p of this.changes){
   p.coldSlot=0;
   if(p.sleep&&p.slot>=0)this.insert(p,true);
  }
  this.changes.length=0;
 }
 // Landing, sliding and waking already record their new words. Before
 // the first hole every slot retains its owner, so only the grains
 // enlarged by a merge have additional changes to publish.
 prefix(g,end){
  this.flush();
  const marks=this.eligible,i=end>>>5;
  if(i<marks.length){
   marks[i]&=(1<<(end&31))-1;
   marks.fill(0,i+1);
  }
  for(const p of this.anchors)if(p.slot>=0&&p.slot<end)g.write(p);
  this.anchors.length=0;
 }
 select(j,all){
  this.flush();
  const queue=this.due[j],work=this.work;
  work.length=0;if(!queue.length)return work;
  if(queue.length>6000){
   this.marked.fill(0,j*slotsPerPitch,(j+1)*slotsPerPitch);queue.length=0;return all;
  }
  if(all.length>this.bits.length*32)this.bits=new Uint32Array((all.length+31)>>>5);
  const bits=this.bits;
  let lo=bits.length,hi=-1;
  for(const key of queue){
   this.marked[key]=0;
   for(let id=this.first[key];id;id=this.next[id*4+j]){
    const i=this.rows[id].slot,k=i>>>5;
    bits[k]|=1<<(i&31);if(k<lo)lo=k;if(k>hi)hi=k;
   }
  }
  queue.length=0;
  // The first grain in stream order anchors every merge, including
  // ties and clasts that have reached their maximum volume.
  for(let w=lo;w<=hi;w++){
   let b=bits[w];if(!b)continue;bits[w]=0;
   while(b){work.push(all[(w<<5)+31-Math.clz32(b&-b)]);b&=b-1;}
  }
  return work;
 }
}
// The numerical cache owns bucket membership only. Physical changes
// still mark the original slot at the same points as the portable index.
class ResidentBed{
 constructor(q){
  this.altered=q.altered;this.eligible=new Uint32Array(CHIP_LIMIT>>>5);this.changed=[];
 }
 touch(p){
  const slot=p.slot,word=slot>>>5,bit=1<<(slot&31);
  if(!(this.altered[word]&bit))this.changed.push(p);
  this.altered[word]|=bit;this.eligible[word]&=~bit;
 }
 refresh(){
  for(const p of this.changed)if(p.sleep&&p.slot>=0&&(p.inspect||!p.depositID&&!p.share)){
   this.eligible[p.slot>>>5]|=1<<(p.slot&31);
  }
  this.changed.length=0;
 }
}
class Grain{
 get n(){return this.trail.units[this.slot];} set n(v){this.trail.units[this.slot]=v;}
 get rest(){return this.trail.rests[this.slot];} set rest(v){this.trail.rests[this.slot]=v;}
 get x(){return this.trail.fields[this.slot*16+8];} set x(v){this.trail.fields[this.slot*16+8]=v;}
 get y(){return this.trail.fields[this.slot*16+9];} set y(v){this.trail.fields[this.slot*16+9]=v;}
 get z(){return this.trail.fields[this.slot*16+10];} set z(v){this.trail.fields[this.slot*16+10]=v;}
 get vx(){return this.trail.fields[this.slot*16+0];} set vx(v){this.trail.fields[this.slot*16+0]=v;}
 get vy(){return this.trail.fields[this.slot*16+1];} set vy(v){this.trail.fields[this.slot*16+1]=v;}
 get vz(){return this.trail.fields[this.slot*16+2];} set vz(v){this.trail.fields[this.slot*16+2]=v;}
 get age(){return this.trail.fields[this.slot*16+3];} set age(v){this.trail.fields[this.slot*16+3]=v;}
 get skip(){return this.trail.fields[this.slot*16+4];} set skip(v){this.trail.fields[this.slot*16+4]=v;}
 get angle(){return this.trail.fields[this.slot*16+11];} set angle(v){this.trail.fields[this.slot*16+11]=v;}
 get spin(){return this.trail.fields[this.slot*16+12];} set spin(v){this.trail.fields[this.slot*16+12]=v;}
 get d(){return this.trail.fields[this.slot*16+5];} set d(v){this.trail.fields[this.slot*16+5]=v;}
 get kg(){return this.trail.fields[this.slot*16+13];} set kg(v){this.trail.fields[this.slot*16+13]=v;}
 get ident(){return this.trail.fields[this.slot*16+6];} set ident(v){this.trail.fields[this.slot*16+6]=v;}
 get lift(){return this.trail.fields[this.slot*16+14];} set lift(v){this.trail.fields[this.slot*16+14]=v;}
 get air(){return this.trail.fields[this.slot*16+7];} set air(v){this.trail.fields[this.slot*16+7]=v;}
 get m(){return this.trail.fields[this.slot*16+15];} set m(v){this.trail.fields[this.slot*16+15]=v;}
 constructor(q,r,ident,slot,m,x,y,z,vx,vy,vz,d,kg,leaf,lift,air,style){
  this.trail=q.trail;this.slot=slot;const t=q.trail.fields,j=slot*16;
  t[j+15]=m;t[j+5]=d;t[j+13]=kg;this.leaf=leaf;t[j+14]=lift;t[j+7]=air;t[j+8]=x;
  t[j+9]=y;t[j+10]=z;t[j+0]=vx;t[j+1]=vy;t[j+2]=vz;this.support=null;this.stamp=0;t[j+4]=0;this.coldSlot=0;
  t[j+6]=ident;t[j+11]=r()*6.283;t[j+12]=r()*22-11;this.style=style;t[j+3]=0;this.rest=0;this.sleep=false;
  this.land=0;this.share=null;this.ride=null;this.px=0;this.pz=0;this.side=1;this.fixed=false;
  this.inspect=false;this.sealed=false;this.sliding=false;this.signature=0;
 }
}
export class Chips{
 constructor(space,motion=null){

  this.barrage=false;
  this.sprayOrder=new Uint8Array(64);this.sprayFirst=new Uint32Array(64);this.sprayLast=new Uint32Array(64);
  this.sprayCells=new Float64Array(64);this.sprayKg=new Float64Array(64);
  this.sprayNext=new Uint32Array(1024);this.spraySum=new Float64Array(1024);this.sheet=new Spray;
  this.motion=motion;if(motion)motion.aggregate=this;
  this.decks=motion?.bodies?new DeckGrid():null;
  this.native=this.decks?.kernel||null;
  this.trail={units:this.native?.units||new Float64Array(CHIP_LIMIT),fields:this.native?this.native.lane:new Float64Array(16384*16),rests:this.native?.rests||new Uint32Array(CHIP_LIMIT)};
  this.order=this.native?.order||new Uint32Array(CHIP_LIMIT);
  this.live=this.native;this.serial=0;
  if(this.native){
   const q=this.native;q.flight.set(flight);this.decks.cloud=this;
   q.revision=-1;
   if(space.page&&!space.revision){
    space.page.fringe=q.fringe;space.air=q.blocks;space.sieve=q.sieve;
    if(motion?.space===space)motion.shareGround?.(q.ground);
   }
  }
  this.space=space;this.all=[];this.active=[];this.image=new BankImage();this.piles=new PileHeads(this.image);this.bearings=new WeakSet();this.contactMap=new Array(512*896);
  if(this.decks)this.decks.particles=this.all;
  this.certified=-1;this.loadSupports=new Map();this.shelves=new WeakMap();this.lastLoad=-1;
  this.roll=null;this.rollFrom=this.rollFrame=this.rollBatch=0;
  this.flows=new Refill();this.recycle=new Refill();this.slid=new Refill();this.exposed=new Set();this.checkedRest=false;this.carried=new Set();this.checkLoad=new Set();
  this.cells=0;this.kg=0;this.time=0;this.top=environment.book.floor;this.dirty=false;this.frame=0;this.rand=sequence(914173);this.version=0;
  this.totals=new Float64Array(64);this.index=0;this.compressed=0;
  this.marks=this.native?.marks||new Uint32Array(CHIP_LIMIT);
  this.words=this.native?.words||new Uint32Array(3*CHIP_LIMIT);this.written=-1;
  this.writes=this.native?.tape.subarray(0,128)||new Uint16Array(128);this.writeCount=0;
  this.rimDirty=new Uint8Array(512*896+256*256+256*2048);this.rimVersion=1;
  this.bankVersion=0;this.bankSent=-1;this.bankFrame=0;this.bank=new Uint32Array(0);
  this.ground=this.native?.sleepXZ||new Uint32Array(CHIP_LIMIT);this.fused=new Uint8Array(CHIP_LIMIT);this.coarsen=SOFT;this.cold=null;this.lastCold=-100;this.binKeys=null;this.binSlots=null;
  this.pendingChecks=new Int32Array(CHIP_LIMIT/32);this.directLoads=new WeakMap();this.checkAll=false;
 }
 add(m,n,x,y,z,vx,vy,vz,style=0,kg=environment.book.density[m]*n*V){
  if(!n)return;
  const r=this.rand;
  this.cells+=n;this.kg+=kg;this.totals[m]+=n;
  const d=cubeRoot(kg/environment.book.density[m]),leaf=plant(m),cloth=fabric(m);
  const lift=leaf?.051:cloth?.094:style===1?.071:lath(m)?.185:.43;
  const air=leaf?30:cloth?45:style===1?15:0;
  // Fractional cell counts use a double in both the resident solver
  // and the expandable storage used during oversized bursts.
  if(this.all.length*16>=this.trail.fields.length){
   const t=new Float64Array(this.trail.fields.length*2);t.set(this.trail.fields);this.trail.fields=t;
  }
  if(this.all.length>=this.trail.rests.length){
   const a=new Uint32Array(this.trail.rests.length*2);a.set(this.trail.rests);this.trail.rests=a;
   const b=new Float64Array(a.length);b.set(this.trail.units);this.trail.units=b;
  }
  const p=new Grain(this,r,++this.index,this.all.length,m,x,y,z,vx,vy,vz,d,kg,leaf,lift,air,style);
  if(this.native)this.native.riding[p.slot]=0;
  this.ground[p.slot]=0;p.n=n;p.signature=signature(p);this.marks[p.slot]=p.signature;
  this.all.push(p);this.order[this.active.length]=p.slot;this.active.push(p);this.version++;
 }
 // Stratified samples preserve material exactly. Thin glass may shed
 // hundreds of small independently spinning shards along a single edge.
 emit(runs,x,y,z,energy,seed,parent=null,budget=110){
  const source=runs instanceof Spray?runs:this.sheet.load(runs),size=source.n,{sheets,held}=source;
  if(!size)return;
  const r=sequence(seed),book=environment.book;
  const order=this.sprayOrder,start=this.sprayFirst,last=this.sprayLast;
  const cells=this.sprayCells,weight=this.sprayKg;
  if(size>this.sprayNext.length){
   let n=this.sprayNext.length;while(n<size)n*=2;
   this.sprayNext=new Uint32Array(n);this.spraySum=new Float64Array(n);
  }
  const links=this.sprayNext,ends=this.spraySum;
  let total=0,groups=0;
  // Store each material as an ordered chain of spans in the source.
  // The cumulative volume is also the exact threshold for stratified
  // sampling. Keep every sum in double precision and in source order.
  for(let i=0;i<size;i++){
   const q=sheets[i>>>10],h=(i&sheet-1)*stock,m=q[h+6],n=(q[h+3]-q[h])*(q[h+4]-q[h+1])*(q[h+5]-q[h+2]),prev=last[m];
   if(prev)links[prev-1]=i;
   else{
    order[groups++]=m;start[m]=i;cells[m]=0;weight[m]=0;
   }
   last[m]=i+1;
   if(q[h+8]){
    total=sprayBlock(held[q[h+8]-1],m,cells[m],weight[m],total,book.density[m],q[h+7],cells,weight);
    ends[i]=cells[m];continue;
   }
   cells[m]+=n;ends[i]=cells[m];
   weight[m]+=n*V*book.density[m]*q[h+7];total+=n;
  }
  for(let h=0;h<groups;h++){
   const m=order[h],end=last[m]-1,volume=cells[m],kg=weight[m];last[m]=0;
   const glass=transparent(m),cap=Math.max(1,Math.floor(budget*volume/total));
   const n=this.active.length;
   const grain=n<5500?(glass?82:398):n<8500?1920:4830;
   // Keep secondary hits as productive as the first. Reduce the number
   // of simultaneous samples, never their total mass or their range.
   // In a crossfire bound the extra samples earlier. Retain the
   // original hard upper bound on volume per grain and all its mass.
   const countLimit=this.barrage?(n>5250?.056:n>3600?.12:n>2450?.24:n>1580?.49:1):yieldScale[n>8800?4:n>6100?3:n>4120?2:n>2950?1:0];
   // Treat a storm of loose masonry like a single large collapse.
   // Keep the existing volume bound and every original cell. Only
   // the extra spray samples share motion. Glass keeps its own count.
   const packed=this.barrage&&n>2200&&!glass;
   const scale=packed?6.2:limit((parent?.frameKg||0)/2e6,1,6.2);
   const samples=Math.max(packed||n>6200?1:n>4500?2:3,Math.floor(cap*countLimit/(packed?14:scale)));
   const quantity=Math.max(1,Math.ceil(kg/book.density[m]/(.063*Math.sqrt(scale))),Math.min(samples,Math.ceil(volume/grain),volume));
   const stone=m>=5&&m<=7||m===12||m===13||m===16||m===20||m===21||m>=25&&m<=28||m===43||m===45||m===49||m===51;
   const mean=volume/quantity,each=Math.floor(mean),inverse=1/mean;
   const spread=Math.max(0,mean-8); // Leave room for a 25 mm chip even in a heavy collapse.
   let left=volume,j=start[m];
   for(let i=0;i<quantity;i++){
    let n=left;
    if(i+1<quantity){
     const draw=r();
     if(stone){
      // Split each pair's volume into a spall and a heavier core, in
      // either order. Anchor every second boundary so random cuts
      // cannot leave one giant last grain or exhaust the stock early.
      const t=2*draw-1,offset=(i&1)?0:spread*t*(2-Math.abs(t));
      n=Math.floor((i+1)*mean+offset)-(volume-left);
     }else n=Math.floor(each*(.42+draw*1.14));
     n=limit(n,1,left-(quantity-i-1));
    }
    const sample=volume-left+n*r();left-=n;
    while(ends[j]<sample&&j!==end)j=links[j];
    let a=sheets[j>>>10],o=(j&sheet-1)*stock;
    if(a[o+8]){a=sampledSpan(held[a[o+8]-1],sample);o=0;}
    let px=(a[o]+r()*(a[o+3]-a[o]))*S,py=(a[o+1]+r()*(a[o+4]-a[o+1]))*S,pz=(a[o+2]+r()*(a[o+5]-a[o+2]))*S;
    if(parent){
     const a=parent.r,X=px-parent.cx,Y=py-parent.cy,Z=pz-parent.cz;
     px=parent.x+X*a[0]+Y*a[3]+Z*a[6];
     py=parent.y+X*a[1]+Y*a[4]+Z*a[7];
     pz=parent.z+X*a[2]+Y*a[5]+Z*a[8];
    }
    const dx=px-x,dy=py-y,dz=pz-z;
    // Light masonry leads the spray. Redistribute launch speeds inside
    // the existing impulse envelope, before inheriting the parent's motion.
    const roll=r(),light=stone?Math.max(0,1-n*inverse):0;
    const launch=stone?.25+.60*roll+light*(.46-.31*roll):.25+.75*roll;
    const falloff=n<=780?1:stone?Math.sqrt(Math.sqrt(780/n)):Math.min(1,powPositive(780/n,.255));
    const k=energy*launch*falloff/Math.max(.22,length(dx,dy,dz));
    const v=Math.min(4.5,energy*.29);
    const sx=parent?px-parent.x:0,sy=parent?py-parent.y:0,sz=parent?pz-parent.z:0;
    const vx=parent?parent.vx+parent.wy*sz-parent.wz*sy:0;
    const vy=parent?parent.vy+parent.wz*sx-parent.wx*sz:0;
    const vz=parent?parent.vz+parent.wx*sy-parent.wy*sx:0;
    this.add(m,n,px,py,pz,vx+dx*k+(r()-.5)*v,vy+dy*k+r()*v,vz+dz*k+(r()-.5)*v,glass?1:0,n*kg/volume);
   }
  }
  if(source===this.sheet)source.clear();
 }
 wake(x,y,z,radius,strength){
  const lane=this.trail.fields;
  const r=this.rand;this.written=-1;
  // Sleeping grains already have a conservative horizontal position
  // in the drawing stream. Include one extra packed unit at each end
  // and clamp both bounds, including bursts outside the draw volume.
  const all=this.all,n=all.length,rad=Math.abs(radius);
  const x0=limit(Math.floor((x-rad)*256)+32767,0,65535),x1=limit(Math.ceil((x+rad)*256)+32769,0,65535);
  const z0=limit(Math.floor((z-rad)*256)+45055,0,65535),z1=limit(Math.ceil((z+rad)*256)+45057,0,65535);
  const w=x1-x0,d=z1-z0,ground=this.ground;
  for(let i=0;i<n;i++){
   const k=ground[i];
   if(k&&((((k&65535)-x0)>>>0)>w||(((k>>>16)-z0)>>>0)>d))continue;
   const p=all[i];const row=p.slot*16;
   const dx=lane[row+8]-x,dy=lane[row+9]-y,dz=lane[row+10]-z;
   if(dx*dx+dy*dy+dz*dz>radius*radius)continue;
   this.version++;
   if(p.sleep){
    this.order[this.active.length]=p.slot;this.active.push(p);p.sleep=false;this.carried.delete(p);
    this.unseat(p);p.land=0;p.support=null;
   }
   const gain=strength*(.25+r()*.75)/Math.max(.15,length(dx,dy,dz));
   lane[row+0]+=dx*gain;lane[row+1]+=dy*gain+Math.abs(strength)*.28;lane[row+2]+=dz*gain;
   p.ride=null;if(this.native)this.native.riding[p.slot]=0;lane[row+3]=p.rest=lane[row+4]=0;lane[row+12]=r()*17-8.5;
  }
 }
 // The quiet end of the simulation is a granular bed. Loose glass and
 // masonry retain individual material totals even under pressure. This
 // operation preserves first moment and linear momentum for each pair.
 combine(width,awake,goal,defer=false,items=this.all,remaining=this.all.length){
  if(this.cold instanceof ResidentBed)this.cold=new ColdIndex(this.all);
  if(!defer)this.gap=this.all.length;
  if(!items.length)return 0;
  const all=this.all;let merged=0,bed=null;
  // Consolidation can revisit the same large bed at several widths.
  // Keep only numeric keys and slot indices. Keys remain in double
  // precision, and collisions still choose the first matching grain.
  let cap=1024;while(cap<items.length*2)cap*=2;
  if(!this.binSlots||this.binSlots.length<cap){
   this.binKeys=new Float64Array(cap);this.binSlots=new Uint32Array(cap);
  }
  const keys=this.binKeys,bins=this.binSlots,mask=cap-1;bins.fill(0,0,cap);
  const scale=1/width;
  for(let i=0;i<items.length;i++){
   const p=items[i];
   if(p.slot<0||p.sleep===awake||p.d>width*1.55)continue;
   const k=cellKey(Math.floor(p.x*scale),Math.floor(p.y*scale),Math.floor(p.z*scale))*64+p.m;
   const h=Math.imul(k,0x9e3779b1)^Math.imul(k/4294967296,0x85ebca77);
   let slot=(h^h>>>16)&mask;
   while(bins[slot]&&keys[slot]!==k&&!Object.is(keys[slot],k))slot=(slot+1)&mask;
   if(!bins[slot]){bins[slot]=i+1;keys[slot]=k;continue;}
   const b=items[bins[slot]-1];
   if(awake&&Math.abs(b.vy-p.vy)+Math.abs(b.vx-p.vx)+Math.abs(b.vz-p.vz)>width*15.+.5)continue;
   const cells=p.n+b.n;
   if(cells*V>width*width*width*1.92)continue;
   if(!awake&&this.cold){this.cold.touch(p);this.cold.touch(b);}
   const f=p.kg/(p.kg+b.kg);b.kg+=p.kg;
   b.n=cells;b.d=cubeRoot(b.kg/environment.book.density[b.m]);b.signature=signature(b);this.marks[b.slot]=b.signature;
   b.x+=f*(p.x-b.x);b.z+=f*(p.z-b.z);b.y+=f*(p.y-b.y);
   if(awake){
    b.vx+=(p.vx-b.vx)*f;b.vy+=(p.vy-b.vy)*f;b.vz+=(p.vz-b.vz)*f;
    b.spin+=(p.spin-b.spin)*f;b.age=Math.min(b.age,p.age);b.rest=0;
   }
   if(!awake){
    if(!p.share&&p.support)this.directLoads.get(p.support)?.delete(p);
    if(p.share&&!b.share&&b.support)this.directLoads.get(b.support)?.delete(b);
   }
   b.ride=null;b.fixed=b.fixed&&p.fixed;combineShares(b,p);
   if(b.share){
    if(!bed)bed=new Set();
    bed.add(b);
   }
   if(p.slot<this.gap)this.gap=p.slot;
   p.slot=-1;merged++;
   if(!awake){
    if(this.cold&&!this.fused[b.slot])this.cold.anchors.push(b);
    this.fused[b.slot]=1;b.inspect=true;this.carried.delete(p);if(!b.fixed){this.carried.add(b);this.lastLoad=-1;}}
   if(remaining-merged<=goal)break;
  }
  if(!merged)return 0;
  // Coalescing a visible grain can change its diameter without
  // changing any heights. Refresh each surviving group only once.
  if(bed)this.image.resize(bed,this.rimVersion);
  this.compressed+=merged;this.version++;
  if(!defer)this.repackBed(awake);
  return merged;
 }
 // Survivor order is stable across every width. The earlier passes
 // leave holes and maintain the logical count, so a dense collapse
 // only needs one pass over the full pool and its packed stream.
 repackBed(awake=true){
  if(this.cold instanceof ResidentBed)this.cold=new ColdIndex(this.all);
  if(awake){
   const active=this.active;let alive=0;
   for(const p of active)if(p.slot>=0)active[alive++]=p;
   active.length=alive;
  }
  const cold=this.cold,start=cold?this.gap:0;
  if(cold)cold.prefix(this,start);else this.pendingChecks.fill(0);
  const all=this.all,words=this.words,changed=this.fused;
  const trail=this.trail.fields;let tail=start;
  for(let i=start;i<all.length;i++){
   const p=all[i];if(p.slot<0)continue;
   if(i!==tail){
    const a=i*16,b=tail*16;this.trail.rests[tail]=this.trail.rests[i];this.trail.units[tail]=this.trail.units[i];
    trail[b+8]=trail[a+8];trail[b+9]=trail[a+9];trail[b+10]=trail[a+10];trail[b+0]=trail[a+0];
    trail[b+1]=trail[a+1];trail[b+2]=trail[a+2];trail[b+3]=trail[a+3];trail[b+4]=trail[a+4];
    trail[b+11]=trail[a+11];trail[b+12]=trail[a+12];trail[b+5]=trail[a+5];trail[b+13]=trail[a+13];
    trail[b+6]=trail[a+6];trail[b+14]=trail[a+14];trail[b+7]=trail[a+7];trail[b+15]=trail[a+15];
   }
   all[tail]=p;p.slot=tail++;this.marks[p.slot]=p.signature;this.ground[p.slot]=this.ground[i];
   if(p.sleep){
    if(cold)cold.record(p);else if(p.inspect||!p.share)this.remember(p);
    if(changed[i]||i>=CHIP_LIMIT||(words[i*3+2]>>>31)===0)this.write(p);
    else if(i!==p.slot){
     if(this.writeCount<this.writes.length)this.writes[this.writeCount++]=p.slot;
     const from=3*i,to=3*p.slot;
     words[to]=words[from];words[to+1]=words[from+1];words[to+2]=words[from+2];
    }
   }
  }
  if(cold)this.pendingChecks.set(cold.eligible);
  // A new grain can be merged away before its first packet. Keep
  // writes to surviving slots, including every shifted row. Truncate
  // a vanished tail by length alone, leaving its old words for rewind.
  const writes=this.writes;
  if(this.journal&&this.writeCount<writes.length){
   let n=0;
   for(let i=0;i<this.writeCount;i++){
    const slot=writes[i];if(slot<tail)writes[n++]=slot;
   }
   this.writeCount=n;
  }
  changed.fill(0);all.length=tail;
  for(let i=0;i<this.active.length;i++){
   const p=this.active[i];this.order[i]=p.slot;
   if(this.native){
    this.native.riding[p.slot]=p.ride?1:0;this.native.locked[p.slot]=0;
   }
  }
  if(this.native&&tail<=CHIP_LIMIT&&this.trail.fields!==this.native.lane){
   this.native.lane.set(this.trail.fields.subarray(0,tail*16));this.trail.fields=this.native.lane;
   this.native.rests.set(this.trail.rests.subarray(0,tail));this.trail.rests=this.native.rests;
   this.native.units.set(this.trail.units.subarray(0,tail));this.trail.units=this.native.units;
  }
 }
 // Shelf rows are only ever relabelled by a consolidation. Visit a
 // contribution once, at its final owner, to update both the reverse
 // link and the diameter of any visible top shelf. Values are copied
 // in the same order as the original sequence of pairwise appends.
 foldBed(q,before,indexed){
  const all=this.all,status=q.status,chain=q.chain,data=this.image.data;
  const version=this.rimVersion;
  if(indexed){
   const groups=this.resized||(this.resized=[]);
   for(let i=0;i<before;i++){
    if((status[i]&7)!==4)continue;
    const b=all[i];b.signature=q.marks[i];
    if(b.depositID||b.share)groups.push(b);
   }
   if(groups.length){this.image.resize(groups,version);groups.length=0;}
   return;
  }
  for(let i=0;i<before;i++){
   if((status[i]&7)!==4)continue;
   const b=all[i],size=Math.min(63,packedRound(b.d*100))<<26;
   b.signature=q.marks[i];
   let base=b.share;
   for(let j=i;;){
    const p=all[j],list=p.share;
    if(list){
     const copy=j!==i;
     if(copy){
      b.sealed=(!base||b.sealed)&&p.sealed;
      if(!base)base=b.share=list;
      p.share=null;
     }
     for(let h=0;h<list.length;h+=2){
      const c=list[h],a=c.packets,end=a.length-1;
      if(copy){
       const k=a[end]===p?end:a.indexOf(p);
       if(k>=0)a[k]=b;
       if(base!==list)base.push(c,list[h+1]);
      }
      if(a[end]!==b||c.profile===version||c.dead)continue;
      const row=5*c.row;
      if(data[row+4])data[row]=(data[row]&0x3ffffff)|size;
     }
    }
    const link=chain[j];if(!link)break;j=link-1;
   }
  }
 }
 // The resident numeric pass emits a log in source and width order.
 // Resolve direct support ownership in that order, but concatenate
 // each original shelf list only once, at its final owner. No shelf
 // can be sampled until this whole consolidation is committed.
 bulkBed(q,before,hot){
  q.densities.set(environment.book.density);
  const goal=Math.max(24800,Math.floor(this.coarsen*.82));
  const burst=before>CHIP_LIMIT;
  const old=burst?null:this.cold,mode=burst?0:old?2:this.frame-this.lastCold<=2?1:0;
  const count=q.regroup(before,this.active.length,+hot,this.coarsen,goal,V,mode);
  if(count<0)return false;
  const info=q.mergeInfo,moving=info[0],after=before-count;
  if(info[1]){
   this.lastCold=this.frame;
   this.coarsen=Math.min(60160,Math.max(SOFT,after+7600));
  }
  if(info[8]){
   if(!old)this.cold=new ResidentBed(q);
   else if(info[1]||count)old.refresh();
  }else this.cold=null;
  if(!count){
   // A fully spaced pile may build its index without moving a row.
   // There is no repack in that case to initialise the support mask.
   if(!old&&this.cold){
    const e=this.cold.eligible;
    for(const p of this.all)if(p.sleep&&(p.inspect||!p.depositID&&!p.share))e[p.slot>>>5]|=1<<(p.slot&31);
   }
   return true;
  }
  const all=this.all,events=q.grants,status=q.status;
  // Open rooms may retain the former 16-bit grant pairs through an edit.
  const wide=events.length>status.length;
  const cold=this.cold,ledger=this.ledger;
  this.compressed+=count;this.version+=info[2];
  // A burst may interleave additional moving and stationary passes.
  // Replay each absorption in its source order, including the first
  // shelf of a previously unsupported grain.
  for(let k=0;k<count;k++){
   const i=wide?events[k*2]:events[k]>>>16,j=wide?events[k*2+1]:events[k]&65535;
   const p=all[i],b=all[j];
   if(status[i]&1){
    b.signature=q.marks[j];q.riding[j]=0;
    b.ride=null;b.fixed=b.fixed&&p.fixed;
    if(i<this.gap)this.gap=i;
    continue;
   }
   if(p.depositID||p.share||status[i]&8){
    if(!b.depositID&&!b.share&&!(status[j]&8)&&b.support)this.directLoads.get(b.support)?.delete(b);
    status[j]|=8;
   }else if(p.support)this.directLoads.get(p.support)?.delete(p);
   b.ride=null;b.fixed=b.fixed&&p.fixed;b.inspect=true;
   if(ledger)combineShares(b,p);
   if(cold)cold.eligible[j>>>5]|=1<<(j&31);
   this.carried.delete(p);if(!b.fixed){this.carried.add(b);this.lastLoad=-1;}
   if(i<this.gap)this.gap=i;
  }
  if(count!==moving)this.foldBed(q,before,ledger);
  this.writeCount=q.condense(before,this.writeCount,this.writes.length,this.gap);
  // A stable prefix has the same slots as before. Do not touch its
  // owners merely to repeat their old support or motion ids.
  const start=cold&&old?this.gap:0;
  const checks=this.pendingChecks;
  if(start){
   checks.set(old.eligible);
   const end=start>>>5;
   if(end<checks.length){checks[end]&=(1<<(start&31))-1;checks.fill(0,end+1);}
  }else checks.fill(0);
  for(let i=start,tail=start;i<before;i++){
   const p=all[i],flag=status[i];
   if(flag&2){p.slot=-1;continue;}
   if(i!==tail){
    all[tail]=p;p.slot=tail;
    if(p.depositID)q.ownerSlots[p.depositID]=tail;
   }
   if(flag&1)q.riding[tail]=p.ride?1:0;
   else if(p.inspect||!p.depositID&&!p.share)checks[tail>>>5]|=1<<(tail&31);
   tail++;
  }
  if(cold)cold.eligible.set(checks);
  if(this.recheckRides){
   if(start)for(const p of this.active)if(p.slot>=0&&p.slot<start)q.riding[p.slot]=p.ride?1:0;
   this.recheckRides=false;
  }
  all.length=after;
  if(moving){
   const active=this.active;let alive=0;
   for(const p of active)if(p.slot>=0)active[alive++]=p;
   active.length=alive;
  }
  const writes=this.writes;
  if(this.journal&&this.writeCount<writes.length){
   let n=0;
   for(let i=0;i<this.writeCount;i++){
    const slot=writes[i];if(slot<after)writes[n++]=slot;
   }
   this.writeCount=n;
  }
  return true;
 }
 compact(){
  const before=this.all.length;this.gap=before;let remaining=before,awake=0;
  // At the stream limit coalesce the new cloud first, even between
  // regular passes. A burst need not merge remote settled grains.
  const hot=this.active.length>22800&&(this.frame%11===0||before>=this.coarsen||before>CHIP_LIMIT);
  if(!hot&&before<this.coarsen&&before<=CHIP_LIMIT)return;
  // A nearly full bed can spend thousands of turns moving its entire
  // storage to merge a handful of settled grains. Until the next pass
  // the original finer grains keep carrying the same weight. Always
  // handle a crowded moving cloud or an actual overflow immediately.
  if(this.barrage&&!hot&&this.coarsen>=60160&&before<=CHIP_LIMIT&&this.frame-this.lastCold<14)return;
  const q=this.native;
  // Bursts larger than the reserve, manual merges and machines without the native
  // path keep their expandable lists and ordinary update order.
  if(q&&q.lane===this.trail.fields&&before<=q.status.length&&!(this.cold instanceof ColdIndex)&&
     this.bulkBed(q,before,hot))return;
  // A burst can outgrow the packed stream for a single tick. The
  // first full pass already visits every source bucket, in order.
  // Keep that order and resume native indexing after the repack,
  // instead of building a second index for the entire street here.
  const transient=q&&before>CHIP_LIMIT;
  if(this.cold instanceof ResidentBed)this.cold=transient?null:new ColdIndex(this.all);
  if(hot){
   awake=this.combine(.385,true,before-this.active.length+17300,true);
   remaining-=awake;
  }
  if(remaining>=this.coarsen||remaining>CHIP_LIMIT){
   const goal=Math.max(24800,Math.floor(this.coarsen*.82));
   // Most collapses stay entirely at sub-brick resolution. When several
   // sites are down, consolidate their cold beds before any moving cloud.
   // Only index long-lived, nearly saturated beds.
   if(!transient&&!this.cold&&remaining>=60160&&remaining<=CHIP_LIMIT&&this.frame-this.lastCold<=2)this.cold=new ColdIndex(this.all);
   this.lastCold=this.frame;
   for(let j=0;j<4;j++){
    const work=this.cold?.ready?this.cold.select(j,this.all):this.all;
    remaining-=this.combine(pitches[j],false,goal,true,work,remaining);
    if(remaining<=goal){this.cold=null;break;}
   }
   if(this.cold)this.cold.ready=true;
   let size=.59;
   while(remaining>CHIP_LIMIT){
    const gone=this.combine(size,true,58000,true,this.all,remaining);
    awake+=gone;remaining-=gone;
    remaining-=this.combine(size,false,58000,true,this.all,remaining);size*=1.6;
   }
   this.coarsen=Math.min(60160,Math.max(SOFT,remaining+7600));
  }
  if(before!==remaining)this.repackBed(awake>0);
 }
 // Cache dormant granules in the same interleaved representation used
 // by the draw pass. Their angular identity is independent of slot number.
 write(p){
  const lane=this.trail.fields,row=p.slot*16;
  const a=this.words,j=p.slot*3,skip=lane[row+4];
  if(this.writeCount<this.writes.length)this.writes[this.writeCount++]=p.slot;
  let x=lane[row+8],y=lane[row+9],z=lane[row+10],r=lane[row+11];
  if(skip){
   const k=lane[row+7]+3*((skip*60+.5)|0),t=flight[k+1];
   x+=lane[row+0]*t;y+=lane[row+1]*t;y-=flight[k+2];z+=lane[row+2]*t;r+=lane[row+12]*skip;
  }
  const X=packedRound(x*256)+32768,Z=packedRound(z*256)+45056,Y=packedRound(y*256)+4096;
  a[j]=limit(X,0,65535)|(limit(Z,0,65535)<<16);
  a[j+1]=limit(Y,0,65535)|(lane[row+15]<<16)|((packedRound(r*40.74)&255)<<24);
  a[j+2]=p.signature|(p.sleep?0x80000000:0);
  if(p.sleep)this.ground[p.slot]=a[j];
 }
 // A resting bed has a bulk volume and a base that can be cut
 // away. The points in it still retain their own material and mass.
 // A heavy load densifies the bed before meeting the backing solid.
 surface(x,y,z,b){
  const i=Math.floor(x*4),j=Math.floor(z*4);
  let p=i>=-256&&i<256&&j>=-640&&j<256?this.contactMap[i+256+512*(j+640)]:this.piles.get(i+8192*j);
  while(p&&y<p.bottom-.12)p=p.below;
  if(!p||y>=p.y||y<p.bottom-.12||!p.owner||p.owner===b||p.owner.loose)return null;
  const a=p.owner;
  if(a.r?(!a.sleep||this.motion.byID[a.id]!==a):(a.stamp||0)!==p.stamp)return null;
  const depth=p.y-p.bottom;
  if(depth<.043)return null;
  if(b.crimp<0||b.crimp==null){
   const stress=b.kg*(environment.book.gravity+Math.max(0,-b.vy)*8.5)/Math.max(.21,4*b.hx*b.hz);
   b.crimp=Math.min(.257,logPositive(1+stress/5600)*.064);
  }
  const compact=b.crimp;
  p.contact=p.y-Math.max(compact,p.packed*.32)*depth;
  return p.contact>y?p:null;
 }
 step(interval,encode=true){
  this.time+=interval;this.frame++;
  const quiet=!this.motion?.awake;
  const moved=this.carried.size&&(quiet?!this.checkedRest:this.frame%6===0);
  this.checkedRest=quiet;
  if(this.dirty||this.exposed.size||moved){
   // Follow only the shelves whose level fell. Withdrawing one share
   // from the road cannot undermine a bank on the other side of town.
   const check=this.checkLoad;
   check.clear();
   if(!this.dirty)for(const c of this.exposed)for(const p of c.packets)if(!moved||!this.carried.has(p))check.add(p);
   this.exposed.clear();
   const full=this.dirty;
   this.dirty=false;
   // Iterate the existing set in its physical order. A withdrawal can
   // expose a new shelf, which enters the next step's work list.
   if(full){this.refreshSupports();this.recheckMarked();}
   else{
    if(moved)this.recheckLoad();
    if(check.size)this.recheck(check,true,true);
   }
   check.clear();
  }
  if(this.roll||this.flows.n&&this.frame%3===0){
   const m=this.workMeter,from=m?m.clock():0;
   repose(this);
   if(m)m.flow+=Math.max(0,m.clock()-from);
  }
  this.drift(interval,encode);
 }
 // Preserve slot order when any shelf changes, including cascading
 // withdrawals. Direct contacts have no shelf; index these separately
 // by owner. Rebuild slot order alongside the packed stream.
 balance(p){
  let load=this.directLoads.get(p.support);
  if(!load)this.directLoads.set(p.support,load=new Set());
  load.add(p);
 }
 unseat(p){
  this.ground[p.slot]=0;
  if(this.cold)this.cold.touch(p);
  if(p.share)withdraw(this,p);
  else if(p.support)this.directLoads.get(p.support)?.delete(p);
 }
 remember(p){this.pendingChecks[p.slot>>>5]|=1<<(p.slot&31);}
 mark(p){
  p.inspect=true;this.remember(p);
  if(this.cold&&p.sleep)this.cold.eligible[p.slot>>>5]|=1<<(p.slot&31);
 }
 recheckMarked(){
  if(this.checkAll){
   this.checkAll=false;this.pendingChecks.fill(0);
   this.recheck(this.all,true);return;
  }
  const words=this.pendingChecks,all=this.all;
  for(let w=0,end=Math.min(words.length,(all.length+31)>>>5);w<end;w++){
   let bits=words[w];
   while(bits){
    const bit=bits&-bits,i=31-Math.clz32(bit),p=all[(w<<5)+i];
    words[w]&=~bit;
    if((p.inspect||!p.share)&&p.sleep&&p.support)this.checkBearing(p);
    // A newly exposed neighbour can be in this very word. Leave
    // earlier slots queued for the next step and visit later ones now.
    bits=words[w]&(-2<<i);
   }
  }
 }
 recordSupport(a){
  this.bearings.add(a);
  if(!this.loadSupports.has(a))this.loadSupports.set(a,a.stamp||0);
 }
 // A grain may bridge more than one support. An edit, replacement
 // or wake marks every grain on the affected shelves, including
 // grains whose centre is carried by a different support.
 inspectOwner(a){
  const direct=this.directLoads.get(a),cells=this.shelves.get(a)?.cells;
  // When an entire foundation moves it is cheaper to visit the
  // full stream once than to build an almost full list of candidates.
  if((direct?.size||0)+(cells?.size||0)>this.all.length/8)this.checkAll=true;
  if(!this.checkAll&&direct)for(const p of direct)this.remember(p);
  if(cells)for(const c of cells){
   const load=c.packets;
   if(this.checkAll)for(let i=0;i<load.length;i++){
    const p=load[i];p.sealed=false;p.inspect=true;
    if(this.cold&&p.sleep)this.cold.eligible[p.slot>>>5]|=1<<(p.slot&31);
   }
   else for(let i=0;i<load.length;i++){const p=load[i];p.sealed=false;this.mark(p);}
  }
 }
 refreshSupports(){
  let full=false;
  const supports=this.loadSupports;
  for(const a of supports.keys()){
   if(a.r&&(!a.sleep||this.motion.byID[a.id]!==a)||!a.r&&a.loose){
    this.inspectOwner(a);supports.delete(a);full=true;
   }else if((a.stamp||0)!==supports.get(a)||a.loose){
    this.inspectOwner(a);supports.set(a,a.stamp||0);full=true;
   }
  }
  this.certified=this.frame;return full;
 }
 recheckLoad(){
  const full=this.refreshSupports();
  if(!full&&this.bankVersion===this.lastLoad)return;
  this.lastLoad=this.bankVersion;
  // A rise can only improve the bearing below an existing grain.
  // Lowered shelves mark all neighbours, including any that have
  // yet to be visited during this very pass. Preserve their order.
  this.recheck(this.carried,full);
 }
 // Grains balanced directly on a surface have no shelf to mark.
 // Exposed shelves already supply an explicit list of grains.
 recheck(load,direct,all=false){
  for(const p of load)if((all||p.inspect||direct&&!p.share)&&p.sleep&&p.support)this.checkBearing(p);
 }
 checkBearing(p){
  p.inspect=false;
  if(p.share){
   if(this.cold)this.cold.eligible[p.slot>>>5]&=~(1<<(p.slot&31));
   if(!displaced(this,p))return;
  }else{
   const body=p.support.r;
   if(body){
    if(p.support.sleep&&this.motion.byID[p.support.id]===p.support)return;
   }else if(!p.support.loose&&(p.support.stamp||0)===p.stamp)return;
   // Editing one corner of a large road should not wake every grain
   // on the street. Recheck the material under this particular deposit.
   if(!body&&!p.support.loose){
    const probe=this.space.at(p.x,p.y-p.d*p.lift-.025,p.z);
    if(probe&&probe.owner===p.support){p.stamp=p.support.stamp||0;return;}
   }
  }
  p.sleep=false;p.rest=0;p.vy=-.16;this.order[this.active.length]=p.slot;this.active.push(p);
  this.carried.delete(p);this.unseat(p);
  p.land=0;p.support=null;
 }
 drift(interval,encode){
  const meter=this.workMeter,before=meter?meter.clock():0;
  this.compact();
  if(meter)meter.merge+=Math.max(0,meter.clock()-before);
  const lane=this.trail.fields;
  const active=this.active;if(!active.length)return;
  this.version++;
  // While the data is still hot, write the view in the same walk. On
  // catch-up steps the worker can defer the view until a packet is due.
  this.written=encode?this.version:-1;
  const dense=active.length>(this.barrage?1480:2350);
  const decks=this.decks?.build(this.motion,this.frame)?this.decks:null;
  if(interval===1/60&&this.native&&this.native.lane===lane&&(!decks||decks.fast)){
   this.route(active,encode,dense,decks,this.native);
   if(decks)decks.finishKernel();
   return;
  }
  if(this.native){this.recheckRides=true;this.native.riding.fill(3);this.native.locked.fill(0);}
  for(let i=active.length-1;i>=0;i--){
   const p=active[i];const row=p.slot*16;
   // Retain the whole swept trajectory between turns. Four poses
   // cover the longest interval, with a shorter one for fast rubble.
   if(dense&&lane[row+3]>.049){
    const speed=Math.max(Math.abs(lane[row+0]),Math.abs(lane[row+1]),Math.abs(lane[row+2]));
    const busy=active.length>(this.barrage?2150:6480);
    const n=speed>28?1:busy?(speed<6?4:lane[row+5]<.4?3:2):2;
    if((lane[row+6]+this.frame)%n&&lane[row+4]<interval*(n-1)){lane[row+4]+=interval;if(encode)this.write(p);continue;}
   }
   const dt=interval+lane[row+4];lane[row+4]=0;lane[row+3]+=dt;lane[row+11]+=lane[row+12]*dt;
   if(p.leaf){
    const f=lane[row+6]*.684+lane[row+3]*5.36;
    lane[row+0]+=dt*(2.04+cosine(f)*3.37);
    lane[row+2]+=dt*(1.08+sine(f*1.22)*2.91);
    lane[row+12]+=(cosine(f)*3.4-lane[row+12])*dt*1.73;
   }
   const it=lane[row+7]+Math.min(4,Math.round(dt*60))*3;
   const drag=flight[it],travel=flight[it+1];
   const ox=lane[row+8],oy=lane[row+9],oz=lane[row+10];
   lane[row+8]+=lane[row+0]*travel;lane[row+9]+=lane[row+1]*travel-flight[it+2]*environment.book.scale;lane[row+10]+=lane[row+2]*travel;
   lane[row+0]*=drag;lane[row+1]=lane[row+1]*drag-environment.book.gravity*travel;lane[row+2]*=drag;
   const h=lane[row+5]*lane[row+14];
   if(!p.ride||!decks||!decks.seat(p,dt,h)){
    p.ride=null;
    if(decks&&lane[row+13]>.18&&lane[row+5]>.054)decks.test(p,ox,oy,oz,dt,h);
   }
   const low=Math.min(oy,lane[row+9])-h;
   // Fast chips can cross a thin sheet, or a closing shutter, in a
   // single integration step. Reject free air by its entire footprint
   // first. For the rest, test the segment against the actual runs.
   const open=this.space.above(ox,low,oz,lane[row+8],lane[row+10]);
   if(open&&low>this.top+.005&&low>(this.motion?.restTop??environment.book.floor)){
    p.rest=0;if(encode)this.write(p);continue;
   }
   this.sweepGrain(p,ox,oy,oz,h,open);
   if(encode||p.sleep)this.write(p);
   if(p.sleep){active[i]=active[active.length-1];this.order[i]=this.order[active.length-1];active.pop();}
  }
 }
 // A single native walk handles motion and decides exactly where
 // the ordered JS support solver can have side effects.
 route(active,encode,dense,decks,q){
  const now=decks?decks.now:0,total=decks?decks.n:0;
  const b=q.ground,m=this.motion;
  let stride=-1;
  if(m?.slices&&m.slices.length===b.slices.length&&m.lo.length===b.lo.length&&!!b.strips===!!m.strips){
   stride=m.stride;
   // Restores can pair an existing world with a new particle kernel.
   if(b.slices!==m.slices)b.slices.set(m.slices.subarray(0,stride*1536));
   if(b.resting!==m.resting)b.resting.set(m.resting.subarray(0,stride));
   if(b.lo!==m.lo)b.lo.set(m.lo);
   if(b.hi!==m.hi)b.hi.set(m.hi);
   if(b.restMap!==m.restMap)b.restMap.set(m.restMap);
   if(b.sweep!==m.sweep)b.sweep.set(m.sweep.subarray(0,stride*256));
  }
  const roof=this.space.ceiling;
  if(roof&&q.revision!==this.space.revision){q.roof.set(roof);q.revision=this.space.revision;}
  q.level[0]=this.top;
  const flags=(roof?1:0)|(this.space.air===q.blocks?2:0)|(this.dust?4:0);
  // 2 selects exactly the same sweep cadence as the fallback above.
  const cadence=dense?(this.barrage?2:1):0;
  this.writeCount=q.fly(active.length,this.frame,cadence,encode?1:0,this.writeCount,this.writes.length,
   environment.book.scale,environment.book.gravity,now,total,decks?.groups?1:0,flags,stride,m.restTop,environment.book.floor);
 }
 arrive(i,pick,ox,oy,oz,h,open,hint){
  const q=this.native,p=this.active[i],old=q.clean;
  if(pick>=0){p.ride=this.decks.list[pick];p.px=old[5];p.pz=old[6];p.side=old[7];}
  else if(pick!==-2)p.ride=null;
  if(open){
   const low=Math.min(oy,p.y)-h;
   if(open===1&&low>this.top+.005&&low>this.motion.restTop)p.rest=0;
   else this.supportGrain(p,ox,oy,oz,h,null,null,hint);
  }else this.sweepGrain(p,ox,oy,oz,h,false,hint);
  if(p.sleep){
   this.active[i]=this.active[this.active.length-1];this.active.pop();
   q.riding[p.slot]=0;return 1;
  }
  q.riding[p.slot]=p.ride?1:0;
  if(p.ride&&pick>=0){
   const j=p.slot*3;
   q.locked[p.slot]=p.ride.routeID;q.hitch[j]=p.px;q.hitch[j+1]=p.pz;q.hitch[j+2]=p.side;
  }
  return 0;
 }
 // Keep the common flight loop independent of the different kinds of
 // material and support encountered during a collapse. Resolve each
 // contact before advancing the next grain, in the original order.
 sweepGrain(p,ox,oy,oz,h,open,hint=-1){
  const lane=this.trail.fields,row=p.slot*16;
  let q=null;
  let swept=null;
  if(!open){
   const dx=lane[row+8]-ox,dy=lane[row+9]-oy,dz=lane[row+10]-oz;
   const path=this.space.flight(ox,oy-h,oz,lane[row+8],lane[row+9]-h,lane[row+10],dy);
   if(path===null)return this.supportGrain(p,ox,oy,oz,h,null,null,hint);
   if(path?.d!==undefined){
    lane[row+8]=ox+path.d*dx-path.nx*.00001;
    lane[row+9]=oy+path.d*dy-path.ny*.00001;
    lane[row+10]=oz+path.d*dz-path.nz*.00001;
    return this.supportGrain(p,ox,oy,oz,h,path,path);
   }
   q=path===undefined?this.space.at(lane[row+8],lane[row+9]-h,lane[row+10]):path;
   // A rolling chip can hit the pavement under a wall before the
   // sole sees the wall. Sweep the centre against the upright in that
   // case, including on the last, very short step into the corner.
   if(q&&lane[row+1]<=0&&q.a[4]*S<=oy-h+.045&&dx*dx+dz*dz>1e-10&&
      (Math.max(Math.abs(dx),Math.abs(dz))>.085||this.space.at(lane[row+8],oy,lane[row+10]))){
    const side=this.space.ray(ox,oy,oz,dx,0,dz,1,false);
    if(side&&side.d>=0){
     if(side.nx){lane[row+8]=ox;lane[row+0]*=-.24;}
     if(side.nz){lane[row+10]=oz;lane[row+2]*=-.24;}
     q=this.space.at(lane[row+8],lane[row+9]-h,lane[row+10]);
    }
   }
   if(q?.owner?.incised||(!q||lane[row+1]>0)&&Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))>.0109){
    const hit=this.space.ray(ox,oy-h,oz,dx,dy,dz,1,false);
    if(hit&&hit.d>1e-7){
     lane[row+8]=ox+hit.d*dx-hit.nx*.00001;
     lane[row+9]=oy+hit.d*dy-hit.ny*.00001;
     lane[row+10]=oz+hit.d*dz-hit.nz*.00001;
     q=swept=hit;
    }
   }
  }
  this.supportGrain(p,ox,oy,oz,h,q,swept);
 }
 // Once a grain has missed inside a resting body's world bounds,
 // give this flight pass a necessary local interval for that body.
 // The narrow axis only decides which check runs first. Every possible
 // hit still needs the complete ordered span test in Mechanics.bed.
 rememberBed(hint){
  const g=this.native?.ground,rank=hint-1,slot=rank&511;
  if(!g?.bedRanks||g.bedRanks[slot]===hint)return;
  const m=this.motion,b=m.byID[m.rankID[rank]];
  if(!b?.sleep||b.kg<6)return;
  const p=g.bedLimits,i=slot*9,r=b.r,a=b.bounds;
  const k=b.hy<=b.hx&&b.hy<=b.hz?1:b.hx<=b.hz?0:2;
  p[i]=b.x;p[i+1]=b.y;p[i+2]=b.z;
  p[i+3]=k===1?b.cy:k===0?b.cx:b.cz;
  p[i+4]=r[k*3];p[i+5]=r[k*3+1];p[i+6]=r[k*3+2];
  // The compound index stores these endpoints in Float32. Bodies
  // with a short list of spans use the original doubles directly.
  p[i+7]=b.index?Math.fround(a[k]):a[k];
  p[i+8]=b.index?Math.fround(a[k+3]):a[k+3];
  g.bedRanks[slot]=hint;
 }
 supportGrain(p,ox,oy,oz,h,q,swept,hint=-1){
  const lane=this.trail.fields,row=p.slot*16;
  const u=Math.floor(lane[row+8]*4),v=Math.floor(lane[row+10]*4),k=u+8192*v;
  let pile=u>=-256&&u<256&&v>=-640&&v<256?this.contactMap[u+256+512*(v+640)]:this.piles.get(k);
  if(pile){
   pile=validBed(this,pile);
   while(pile&&oy-h<pile.bottom-.125)pile=pile.below;
  }
  let floor=environment.book.floor+.02,contact=null;
  if(q)p.ride=null;
  if(q){
   const a=q.a;
   if(q.owner?.pole&&lane[row+13]>.391&&this.motion?.hardpoint&&!q.owner.pole.broken){
    const u=lane[row+0],v=lane[row+1],w=lane[row+2];
    const mu=lane[row+13]*.72;
    this.motion.hardpoint(q.owner,lane[row+8],lane[row+9]-h,lane[row+10],u*mu,v*mu,w*mu,.5*mu*(u*u+v*v+w*w));
   }
   if(swept&&swept.ny<0){lane[row+9]=a[1]*S+h-.0001;lane[row+1]*=-.26;}
   else if(swept&&swept.nx){lane[row+8]+=swept.nx*.00011;lane[row+0]*=-.25;}
   else if(swept&&swept.nz){lane[row+10]+=swept.nz*.00011;lane[row+2]*=-.25;}
   else if(q.owner?.kind==='road'&&a[1]<=0&&lane[row+9]-h<.035){
    let edge=a[4]*S;
    for(let j=0;j<4&&edge<.153;j++){
     const top=this.space.at(lane[row+8],edge+.002,lane[row+10]);
     if(!top||top.owner?.kind!=='road'||top.a[4]*S>.169)break;
     edge=top.a[4]*S;contact=top.owner;
    }
    floor=edge;
   }else if(oy-h>=a[4]*S-.045)floor=a[4]*S;
   else if(ox<a[0]*S||ox>=a[3]*S){lane[row+0]*=-.25;lane[row+8]=ox;}
   else if(oz<a[2]*S||oz>=a[5]*S){lane[row+2]*=-.25;lane[row+10]=oz;}
   else if(oy>a[1]*S-.041&&lane[row+1]>0){lane[row+1]*=-.26;lane[row+9]=oy;}
   else if(lane[row+3]>.28)floor=Math.min(a[4]*S,lane[row+9]+.21);
  }
  if(hint!==0&&!q&&this.motion&&lane[row+1]<=0&&lane[row+3]>.21&&lane[row+5]>.054){
   const surface=this.motion.bed(lane[row+8],lane[row+9]-h,lane[row+10],hint);
   if(surface){floor=surface.y;contact=surface.owner;}
   else if(hint>0)this.rememberBed(hint);
  }
  // Some grains straddle the edge of a support. A shelf averaged
  // across the square can lie a few millimetres below the solid
  // under this grain. Do not keep sending it back inside that solid.
  const ledge=q&&pile&&lane[row+3]>2.1&&pile.y<floor&&pile.y>floor-.013&&q.a[4]*S===floor;
  if(!ledge&&pile&&lane[row+9]-h<=pile.y+.004&&oy-h>=pile.bottom-.148&&pile.y>floor-.013){
   floor=pile.y;contact=pile.owner;
  }
  if(lane[row+9]-h<=floor&&lane[row+1]<=0)this.landGrain(p,h,u,v,k,floor,contact,q,ledge,pile);
  else p.rest=0;
 }
 landGrain(p,h,u,v,k,floor,contact,q,ledge,pile){
  const lane=this.trail.fields,row=p.slot*16;
  p.ride=null;
  if(this.dust&&lane[row+1]< -1.91)this.dust.strike(p,floor);
  const seat=contact||q?.owner;
  lane[row+9]=floor+h;lane[row+12]*=.41;
  // Under a collapsing pile, use the two materials' static friction
  // and restitution. Stop a coarse clast only when the normal impulse
  // can arrest its slide and its next hop fits inside the surface
  // roughness (1% of the grain, at most 5 mm). Edge checks, settling
  // and subsequent blast or support removal still run as usual.
  if(this.barrage&&this.active.length>2500&&p.lift>.28&&p.d>.053&&seat&&!seat.r&&!seat.loose&&!ledge&&
     (seat.kind==='road'||seat.kind==='slab'||pile)&&lane[row+3]>.05&&lane[row+1]<0){
   const book=environment.book;
   const surface=pile&&contact===pile.owner&&floor===pile.y?pile.mat:q?.a?.[6]||p.m;
   const which=p.m*64+surface;
   const bounce=book.elasticity[which],shear=-lane[row+1]*(1+bounce)*book.friction[which];
   const side=lane[row+0]*lane[row+0]+lane[row+2]*lane[row+2];
   const stuck=shear*shear>=side;
   lane[row+1]*=-bounce;
   if(stuck)lane[row+0]=lane[row+2]=0;
   else{lane[row+0]*=.67;lane[row+2]*=.67;}
   if(stuck&&lane[row+1]*lane[row+1]<2*book.gravity*Math.min(.005,p.d*.01))p.rest=3;
  }else{
   lane[row+1]*=-.21;lane[row+0]*=.67;lane[row+2]*=.67;
  }
  if(p.leaf||Math.abs(lane[row+0])+Math.abs(lane[row+2])+Math.abs(lane[row+1])<.48||lane[row+3]>6)p.rest++;
  if(p.rest>=3&&seat&&!seat.r&&seat.kind!=='road'&&!p.leaf&&
     slide(this.space,p,h,!contact&&seat.incised)){
   return;
  }
  if(p.rest>=3){
   if(this.cold)this.cold.touch(p);
   p.ride=null;p.sleep=true;p.land=k;lane[row+12]=0;lane[row+0]=lane[row+1]=lane[row+2]=0;
   p.support=seat||null;
   p.stamp=p.support?.stamp||0;
   if(!ledge)settle(this,p,u,v,floor,p.support,pile);
   p.fixed=!p.support?.r;p.sealed=p.fixed;
   if(p.support){
    this.recordSupport(p.support);
    if(!p.share)this.balance(p);
    if(p.inspect||!p.fixed)this.remember(p);
   }
   if(p.share)for(let j=0;j<p.share.length;j+=2){
    const c=p.share[j],a=c.owner;
    if(!a||a.loose||a.r||c.dead||(a.stamp||0)!==c.stamp)p.sealed=false;
    if(a?.r)p.fixed=false;
    if(a)this.recordSupport(a);
   }
   if(!p.fixed){this.carried.add(p);p.inspect=true;this.lastLoad=-1;}
  }
 }
 // Only the ordered display stream can refer to a prior image.
 // Survey tools and standalone snapshots always get a full copy.
 keepJournal(){
  this.journal=true;this.writes=this.native?.tape||new Uint16Array(CHIP_LIMIT>>2);
 }
 displayPoint(a,slot){
  const z=a>>>16,offset=this.shiftZ*256;
  if(z<65535)return (a&65535)|(Math.max(0,z-offset)<<16);
  // The native cache has already saturated. Recover the actual position
  // from the simulation, including the same deferred motion as write().
  const lane=this.trail.fields,row=slot*16,skip=lane[row+4];
  let at=lane[row+10];
  if(skip)at+=lane[row+2]*flight[lane[row+7]+3*((skip*60+.5)|0)+1];
  return (a&65535)|(limit(packedRound(at*256)+45056-offset,0,65535)<<16);
 }
 // The expanded grid keeps the full 1/256 m position. The material uses
 // six bits, leaving two for the low bits of X and Z. Recover coordinates
 // from the solver only outside its central, already packed rectangle.
 // The metro keeps all 18 coordinate bits on each horizontal axis.
 // The unused style bit and one high bit of the appearance seed travel
 // with the positions. Shape, spin, material, size and the full height
 // are untouched. The remaining 8192 seeds still select all 64 shapes.
 metroPoint(a,b,c,slot,out,j){
  const u=a&65535,v=a>>>16;
  let X=u+98304,Z=v+86016;
  if(!u||!v||u===65535||v===65535){
   const t=this.trail.fields,k=slot*16,lag=t[k+4];
   const dt=lag?flight[t[k+7]+3*((lag*60+.5)|0)+1]:0;
   X=limit(packedRound((t[k+8]+t[k]*dt)*256)+131072,0,262143);
   Z=limit(packedRound((t[k+10]+t[k+2]*dt)*256)+131072,0,262143);
  }
  out[j]=(X>>>2)|((Z>>>2)<<16);
  out[j+1]=(b&0xff3fffff)|((X&1)<<22)|((Z&1)<<23);
  out[j+2]=(c&0xbffeffff)|((X&2)<<15)|((Z&2)<<29);
 }
 shorePoint(a,b,slot,out,j){
  const u=a&65535,v=a>>>16;
  let X=u+32768,Z=v+20480;
  if(!u||!v||u===65535||v===65535){
   const t=this.trail.fields,k=slot*16,lag=t[k+4];
   const dt=lag?flight[t[k+7]+3*((lag*60+.5)|0)+1]:0;
   X=limit(packedRound((t[k+8]+t[k]*dt)*256)+65536,0,131071);
   Z=limit(packedRound((t[k+10]+t[k+2]*dt)*256)+65536,0,131071);
  }
  out[j]=(X>>>1)|((Z>>>1)<<16);
  out[j+1]=(b&0xff3fffff)|((X&1)<<22)|((Z&1)<<23);
 }
 displayCopy(n){
  const data=this.words.slice(0,n);
  if(this.wide===2)for(let k=0;k<data.length;k+=3)this.metroPoint(data[k],data[k+1],data[k+2],k/3,data,k);
  else if(this.wide)for(let k=0;k<data.length;k+=3)this.shorePoint(data[k],data[k+1],k/3,data,k);
  else if(this.shiftZ)for(let k=0;k<data.length;k+=3)data[k]=this.displayPoint(data[k],k/3);
  return data;
 }
 pack(packet=null){
  if(this.written!==this.version)for(const p of this.active)this.write(p);
  const n=this.all.length*3,a=this.words,count=this.writeCount;
  if(packet&&n>6144&&n<=a.length&&count*12<n&&count<this.writes.length){
   // An edit contains the new word count followed by complete rows.
   // This log spans every solved tick, including grains going to sleep.
   const rows=new Uint32Array(1+count*4);rows[0]=n;
   for(let i=0,j=1;i<count;i++){
    const slot=this.writes[i],k=slot*3;
    if(k>=n)return this.displayCopy(n);
    rows[j++]=slot;
    if(this.wide===2){this.metroPoint(a[k],a[k+1],a[k+2],slot,rows,j);j+=3;continue;}
    if(this.wide){this.shorePoint(a[k],a[k+1],slot,rows,j);j+=2;}
    else{rows[j++]=this.shiftZ?this.displayPoint(a[k],slot):a[k];rows[j++]=a[k+1];}
    rows[j++]=a[k+2];
   }
   packet.gravelEdit=rows;
   return null;
  }
  return this.displayCopy(n);
 }
}
