import {environment} from './conditions.js';
// Resting aggregate. The integral of depth over a shelf equals the
// unpacked volume of its grains. Each packet retains its contribution
// to every square it covered, including after a packet merge. A blast
// can then remove just the mass that it actually picked up.
import {S} from './runs.js';
import {Refill} from './refill.js';
const pitch=.25,area=pitch*pitch;
export const packing=.61;
const offsets=[];
for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
 const r=Math.sqrt(i*i+j*j);
 offsets.push({i,j,d:r*pitch});
}
offsets.sort((a,b)=>a.d-b.d);
const slot=(i,j)=>i+256+512*(j+640);
const local=(i,j)=>i>=-256&&i<256&&j>=-640&&j<256;
function assign(g,i,j,v,c){
 g.image.place(c,v,local(i,j)?slot(i,j):-1);
 if(g.live&&local(i,j))g.live.top[slot(i,j)]=v?v.row:0;
 const k=i+8192*j;
 if(v)g.piles.set(k,v);else g.piles.delete(k);
 if(local(i,j))g.contactMap[slot(i,j)]=v;
}
// The rigid solve has finished before the granular pass starts.
// A carrier cannot wake or change identity again until the next
// rigid step. All of its shelves can use one check for this pass.
function active(g,a){
 const k=a.watch;
 if(k.frame===g.frame)return k.active;
 const b=a.owner;k.frame=g.frame;
 k.active=b&&!b.loose&&(!b.r||b.sleep&&g.motion.byID[b.id]===b);
 if(k.active&&g.live&&k.serial<65536)g.live.active[k.serial]=g.frame;
 return k.active;
}
// A change in one shelf can only affect the surface normals of its
// eight neighbours. Mark the profile once per drawing interval.
function contour(g,c){
 if(c.profile===g.rimVersion)return;
 c.profile=g.rimVersion;g.image.edits.push(c.row);
 let p=c.page;
 // One bit per outer sample. Mark all nine affected centres, including
 // neighbours across the dense border and the 2048-cell coordinate wrap.
 // Keep the previous tile format for an already running simulation.
 if(p<0||(p&511)<=1||(p&511)>=510||p<1024||p>=512*894){
  const j=Math.round(c.k/8192),i=c.k-j*8192,d=g.rimDirty;
  if(d.length>=524288+256*2048){
   const x=(i-1)&2047,b=x>>3,mask=7<<(x&7);
   for(let z=j-1;z<=j+1;z++){
    const row=524288+(z&2047)*256;
    d[row+b]|=mask;
    if(mask>255)d[row+((b+1)&255)]|=mask>>8;
   }
  }else{
   const r=((i-1)&2047)>>3,t=((i+1)&2047)>>3;
   const u=512*896+(((j-1)&2047)>>3)*256,v=512*896+(((j+1)&2047)>>3)*256;
   d[u+r]=d[u+t]=d[v+r]=d[v+t]=1;
  }
 }
 if(p<0){
  const j=Math.round(c.k/8192),i=c.k-j*8192;
  if(!local(i,j))return;
  p=slot(i,j);
 }
 const d=g.rimDirty;
 d[p-513]=d[p-512]=d[p-511]=d[p-1]=d[p]=d[p+1]=d[p+511]=d[p+512]=d[p+513]=1;
}
// A drop can disturb any of the grains still bridging this shelf.
// Mark them immediately, without changing their next check time.
function lowered(g,stack){
  for(let i=0;i<stack.length;i++)g.mark(stack[i]);
}
function erase(g,c){
 g.rocketEdits?.remove(c,c.y,true);
 g.motion?.disturb?.(c);contour(g,c);
 const k=c.k,top=g.piles.get(k);
 if(c===top){
  if(!c.below&&c.page>=0&&g.pileTop)g.pileTop[c.page]=0;
  const j=Math.round(k/8192);
  assign(g,k-j*8192,j,c.below,c);
 }else{
  let p=top;
  while(p&&p.below!==c)p=p.below;
  if(p){p.below=c.below;g.image.connect(p,p.below);}
 }
 c.watch.cells.delete(c);g.image.retire(c);c.below=null;c.dead=true;g.exposed.add(c);
 for(const p of c.packets){p.sealed=false;g.mark(p);}
 g.bankVersion++;
}
export function withdraw(g,p){
 const share=p.share;
 if(!share)return;
 g.bankVersion++;
 for(let j=0;j<share.length;j+=2){
  const cell=share[j];
  const load=cell.packets,k=load.indexOf(p);
  if(k>=0){load[k]=load[load.length-1];load.pop();}
  if(!cell.dead){
   if(load.length){g.exposed.add(cell);lowered(g,load);}
   const oldTop=cell.y;cell.y-=share[j+1];
   g.rocketEdits?.remove(cell,oldTop);
   if(g.live)g.live.height[cell.row*2]=cell.y;
   g.motion?.disturb?.(cell);contour(g,cell);
   if(load.length)cell.mat=load[load.length-1].m;
   loosen(g,cell);
   if(cell.y<=cell.bottom+1e-8)erase(g,cell);
  }
 }
 p.share=null;
}
// A packet can straddle two supports. Invalidate it if either moved,
// or if digging out a lower deposit has opened a gap under the clast.
export function displaced(g,p){
 const q=p.share;
 // A fixed bed keeps its support until its owner is edited or a
 // shelf disappears. Once those edits have been checked, one high
 // enough shelf proves the grain is still supported.
 const bottom=p.y-p.d*p.lift;
 if(p.fixed&&p.sealed&&g.certified===g.frame){
  for(let j=0;j<q.length;j+=2)if(bottom<=q[j].y+.086)return false;
  return true;
 }
 let high=-Infinity;
 for(let j=0;j<q.length;j+=2){
  const c=q[j];
  if(c.dead||!active(g,c))return true;
  if((c.owner.stamp||0)!==c.stamp){
   const v=Math.round(c.k/8192),u=c.k-8192*v;
   const t=g.space.at((u+.5)*pitch,c.bottom-.009,(v+.5)*pitch);
   if(t?.owner!==c.owner)return true;
   c.stamp=c.owner.stamp||0;
  }
  if(c.y>high)high=c.y;
 }
 p.sealed=p.fixed;
 return bottom>high+.086;
}
export function combineShares(p,q){
 if(!q.share)return;
 for(let i=0;i<q.share.length;i+=2){
  const a=q.share[i].packets,j=a.indexOf(q);if(j>=0)a[j]=p;
 }
 p.sealed=(!p.share||p.sealed)&&q.sealed;
 if(!p.share)p.share=q.share;
 else for(const a of q.share)p.share.push(a);
 q.share=null;
}
export function validBed(g,cell){
 let c=cell;
 while(c&&!active(g,c)){
  const lower=c.below;
  erase(g,c);c=lower;
 }
 return c;
}
function newShelf(g,i,j,height,owner,mat){
 const k=i+8192*j;
 let watch=g.shelves.get(owner);
 if(!watch)g.shelves.set(owner,watch={frame:-1,active:false,recorded:-1,serial:++g.serial,cells:new Set()});
 const cell={k,watch,row:0,column:0,profile:0,page:i>-256&&i<255&&j>-640&&j<255?slot(i,j):-1,y:height,bottom:height,owner,stamp:owner?.stamp||0,mat,contact:0,packed:0,below:null,dead:false,queued:false,packets:[]};
 watch.cells.add(cell);
 const last=g.piles.get(k);g.image.insert(cell,last);
 if(g.live){
  const row=cell.row,t=g.live;
  t.watch[row]=watch.serial<65536?watch.serial:0;t.height[row*2]=height;t.height[row*2+1]=height;
 }
 if(!last||height>=last.bottom){
  cell.below=last||null;assign(g,i,j,cell,cell);
 }else{
  let p=last;while(p.below&&p.below.bottom>height)p=p.below;
  cell.below=p.below;p.below=cell;g.image.connect(p,cell);
 }
 g.image.connect(cell,cell.below);return cell;
}
// A neighbouring pad needs a real bearing. An edge of a balcony may
// be flush with the next clast but cannot bridge to the road below.
function support(g,x,z,b,h){
 if(b&&b.kind==='road'&&h>-.21&&h<.28){
  let q=g.space.at(x,.125,z);
  if(q?.owner?.kind==='road')return q;
  q=g.space.at(x,-.008,z);
  if(q?.owner?.kind==='road')return q;
 }
 return null;
}
const column=(g,i,j)=>local(i,j)?g.contactMap[slot(i,j)]:g.piles.get(i+j*8192);
// Conservative packed height at each contact column. Only the
// interior of the direct map is indexed. Round upwards, keep old
// peaks after partial removal, saturate above 8.2 m. The empty
// sentinel represents -4 m, safely below the ordinary ground.
function raised(g,c){
 g.top=Math.max(g.top,c.y);
 if(g.live){g.live.height[c.row*2]=c.y;g.live.level[0]=g.top;}
 const k=c.page;
 if(k<0){
  const outer=g.rocketOuter;
  if(outer&&c.y>(outer.get(c.k)??-Infinity))outer.set(c.k,c.y);
  return;
 }
 if(g.rocketTops&&g.rocketTops[k]<c.y)g.rocketTops[k]=c.y;
 const a=g.pileTop||(g.pileTop=g.native?.ground?.high||new Uint8Array(512*896));
 const h=Math.min(255,64+Math.ceil(c.y*16));
 if(h>a[k])a[k]=h;
}
// Where the grain being settled has been laid, and how deep in each.
const laid=new Refill();
function put(g,p,c,h){
 c.y+=h;contour(g,c);raised(g,c);g.bankVersion++;c.packets.push(p);c.mat=p.m;
 laid.push(c);laid.push(h);queue(g,c);
}
// Deposit the volume as a shallow cone. The solution is the water-fill
// of each available height plus distance times the tangent of repose.
// Broad packets spread over several squares. Narrow ones use one slot.
export function settle(g,p,u,v,floor,base,centre){
 if(p.lift<=.11||!base)return;
 // A chip can balance on a projecting brick or the lip of a hole.
 // A whole patch of packed aggregate cannot. Check the base under
 // the four quadrants before turning individual chips into a bed.
 const old=centre&&centre.y>=floor-.048&&centre.bottom<=floor+.12?centre:null;
 const depth=p.kg/(environment.book.density[p.m]*packing*area);
 if(!base.r&&!old&&base.kind!=='road'&&base.kind!=='slab'){
  if(p.filing)return;
  const x=(u+.5)*pitch,z=(v+.5)*pitch;
  // A ledge needs room for the loose slope on either side, even
  // if there is an unrelated bed high above or below this opening.
  const reach=pitch*.5+Math.min(.087,.036+.37*depth);
  for(let j=0;j<5;j++){
   const probe=g.space.at(j===4?x:x+(j&1?reach:-reach),floor-.009,j===4?z:z+(j&2?reach:-reach));
   if(!probe||Math.abs(probe.a[4]*S-floor)>.017)return;
  }
 }
 if(old){floor=old.y;base=old.owner;p.support=base;p.stamp=old.stamp;}
 const bottom=old?old.bottom:floor;
 p.share=[];laid.begin();p.inspect=true;
 if(depth<=.124&&floor-bottom<.226){
  p.y=floor+p.d*p.lift;
  const c=old||newShelf(g,u,v,bottom,base,p.m);
  put(g,p,c,depth);p.share=laid.take();
  return;
 }
 const radius=Math.min(1.29,Math.max(.257,p.d*1.41,Math.min(1.05,(floor-bottom)*.44)));
 const cells=g.candidates||(g.candidates=offsets.map(()=>({i:0,j:0,x:0,z:0,c:null,b:null,h:0,score:0,clear:false})));
 let used=0;
 const slope=p.m===16||p.m===2?.698:p.lift<.25?.971:.84;
 const ox=p.x,oz=p.z;
 // Any subset of clear pads puts an upper bound on the final level:
 // (volume + sum of scores) / count. The final solver still runs
 // in exact score order. Widen the filter far beyond rounding error.
 const tolerance=(Math.abs(floor)+Math.abs(bottom)+depth+2)*1e-10;
 let ceiling=floor+depth,known=0,sum=depth;
 for(const off of offsets){
  if(off.d>radius)break;
  const i=u+off.i,j=v+off.j,x=(i+.5)*pitch,z=(j+.5)*pitch;
  let c=off.d===0?old:column(g,i,j);
  if(c&&off.d!==0){
   c=validBed(g,c);
   while(c&&c.bottom>floor+.33)c=c.below;
   if(c&&(c.y<bottom-.41||c.y>floor+.62))continue;
  }
  let b=base,h=bottom;
  if(c){b=c.owner;h=c.y;}
  else if(off.d!==0){
   const a=support(g,x,z,b,bottom);
   if(a){b=a.owner;h=a.a[4]*S;}
   else if(b.r){
    const q=g.motion.bed(x,bottom-.047,z);
    if(!q)continue;
    b=q.owner;h=q.y;
   }else{
    const q=g.space.at(x,bottom-.022,z);
    if(!q||q.a[4]*S>bottom+.215)continue;
    b=q.owner;h=q.a[4]*S;
   }
  }
  if(off.d&&h>ceiling)continue;
  const r=Math.sqrt((x-ox)*(x-ox)+(z-oz)*(z-oz));
  const score=h+(off.d===0?0:slope*r);
  if(off.d&&score>ceiling)continue;
  const clear=off.d===0||g.space.above(ox,Math.max(floor,h)+.021,oz,x,z);
  if(clear){
   sum+=score;
   const bound=sum/++known+tolerance;
   if(bound<ceiling)ceiling=bound;
  }
  const rec=cells[used];
  rec.i=i;rec.j=j;rec.x=x;rec.z=z;rec.c=c;rec.b=b;rec.h=h;rec.score=score;rec.clear=clear;
  let at=used++;
  while(at&&score<cells[at-1].score){cells[at]=cells[at-1];at--;}
  cells[at]=rec;
 }
 if(!used)return;
 // Adding a square can only lower the fill level. Once the next
 // score reaches it, no later square can receive material. Check
 // obstructions in score order, only for possible recipients.
 let count=0,level=Infinity;
 for(let i=0;i<used;i++){
  const a=cells[i];if(!(level>a.score))break;
  if(!a.clear&&g.space.ray(ox,Math.max(floor,a.h)+.021,oz,a.x-ox,0,a.z-oz,1,false))continue;
  level=count?(level*count+a.score)/(count+1):a.score+depth;
  cells[i]=cells[count];cells[count++]=a;
 }
 if(!count){for(let i=0;i<used;i++)cells[i].c=cells[i].b=null;return;}
 let x=0,z=0,y=0,max=0,remain=depth,foot=base,land=p.land;
 for(let i=0;i<count;i++){
  const a=cells[i],h=i===count-1?remain:Math.min(remain,level-a.score);
  if(h<=1e-10)continue;
  remain-=h;
  const c=a.c||newShelf(g,a.i,a.j,a.h,a.b,p.m);
  put(g,p,c,h);
  if(max<h){max=h;foot=c.owner;land=c.k;}
  const same=a.i===u&&a.j===v;
  x+=h*(same?ox:a.x);z+=h*(same?oz:a.z);y+=h*a.h;
 }
 p.share=laid.take();
 for(let i=0;i<used;i++)cells[i].c=cells[i].b=null;
 p.x=x/depth;p.z=z/depth;p.y=y/depth+p.d*p.lift;
 p.land=land;p.support=foot;p.stamp=foot?.stamp||0;
}


// A deposit that has reached its breaking slope moves a surface layer
// downhill under gravity. Work is restricted to the newly loaded lip
// and the four neighbours of each excavation. Inactive banks cost zero.
const ex=[1,0,-1,0],ez=[0,1,0,-1],near=[1,512,-1,-512];
function queue(g,c){
 if(!c||c.dead||c.queued||c.y-c.bottom<.235)return;
 c.queued=true;g.flows.push(c);
}
function loosen(g,c){
 const page=c.page;
 for(let a=0;a<4;a++){
  let v=page>=0?g.contactMap[page+near[a]]:g.piles.get(c.k+ex[a]+8192*ez[a]);
  while(v&&v.bottom>c.y+.3)v=v.below;
  if(v&&v.y>c.y+.195)queue(g,v);
 }
}
function blocked(g,x,z,u,v,y){
 return !g.space.above(x,y,z,u,v)&&!!g.space.ray(x,y,z,u-x,0,v-z,1,false);
}
// Move an exact part of the top packet. A future impact must lift
// precisely this same material, even if the packet was later combined.
function carry(g,c,a,dh,dx,dz){
 const stack=c.packets,grain=stack[stack.length-1],q=grain.share;
 let index=q.length-2;
 while(index>=0&&q[index]!==c)index-=2;
 if(index<0)throw Error('missing bearing on loaded shelf');
 const full=q[index+1]<=dh+1e-9;
 const h=full?q[index+1]:dh;
 const f=h*area*packing*environment.book.density[grain.m]/grain.kg;
 // A single grain can cross several shelves in one pass. Keep every
 // intermediate mass transfer, but publish just its final pose.
 if(!grain.sliding){
  grain.sliding=true;g.slid.push(grain);
  if(g.cold)g.cold.touch(grain);
  g.mark(grain);
 }
 grain.x+=dx*f*pitch;grain.z+=dz*f*pitch;
 grain.y=Math.max(Math.min(a.bottom,c.bottom)+grain.d*grain.lift,grain.y-f*(c.y-a.y-h));
 if(full){
  stack.pop();
  const moved=q.pop(),cell=q.pop();
  if(index<q.length){q[index]=cell;q[index+1]=moved;}
 }else q[index+1]-=h;
 c.y-=h;
 let match=q.length-2;
 while(match>=0&&q[match]!==a)match-=2;
 if(match>=0)q[match+1]+=h;
 else{q.push(a,h);a.packets.push(grain);}
 a.y+=h;a.mat=grain.m;
 if(full&&grain.land===c.k){
  grain.land=a.k;grain.support=a.owner;grain.stamp=a.stamp;
 }
 if(a.owner.r&&grain.fixed){grain.fixed=false;g.carried.add(grain);}
 if(grain.sealed&&(a.dead||a.owner.r||a.owner.loose||(a.owner.stamp||0)!==a.stamp))grain.sealed=false;
 g.bankVersion++;
 return h;
}
export function repose(g){
 // Keep the current avalanche separate from any new disturbances.
 // Visit every cell in the original order. A large queue gets up to
 // 12 turns, even if no other material drops during those turns.
 let batch=g.roll;
 if(!batch){
  batch=g.flows;g.flows=g.recycle;g.recycle=batch;
  g.rollFrom=0;g.rollFrame=g.frame;
  g.rollBatch=g.barrage&&batch.n>3200?Math.max(1120,Math.ceil(batch.n/12)):batch.n;
 }
 const stop=Math.min(batch.n,g.rollFrom+g.rollBatch);
 let changed=false;
 for(let n=g.rollFrom;n<stop;n++){
  const c=batch.at[n];
  c.queued=false;
  if(c.dead||c.y-c.bottom<.235||!c.packets.length||!active(g,c))continue;
  const page=c.page;
  const j=Math.round(c.k/8192),i=c.k-j*8192;
  const x=(i+.5)*pitch,z=(j+.5)*pitch;
  // Static friction exceeds rolling friction. The gap also prevents
  // a grain at the saddle between two slopes from shuttling forever.
  const tangent=c.mat===16||c.mat===2?.69:.804;
  let gap=tangent*pitch+.072,dir=-1,target=null,base=null,floor=0;
  for(let b=0;b<4;b++){
   const d=(g.rollFrame+n+b)&3;
   let a=page>=0?g.contactMap[page+near[d]]:g.piles.get(c.k+ex[d]+8192*ez[d]);
   while(a&&a.bottom>c.y+.12)a=a.below;
   if(a&&(a.watch!==c.watch&&!active(g,a)||c.y-a.y<=gap))continue;
   const px=x+ex[d]*pitch,pz=z+ez[d]*pitch;
   let low=a?a.y:c.bottom,foot=a?a.owner:null;
   if(!a||a.y<c.bottom-.48){
    const f=support(g,px,pz,c.owner,c.bottom);
    const probe=f||g.space.at(px,c.bottom-.03,pz);
    if(probe&&probe.a[4]*S<c.y-gap){
     if(!a||probe.a[4]*S>low+.034){low=probe.a[4]*S;foot=probe.owner;a=null;}
    }else{
     const k=g.motion?.bed(px,c.bottom-.107,pz);
     if(k){if(!a||k.y>low+.034){low=k.y;foot=k.owner;a=null;}}
     else if(!a||low<c.bottom-.81)continue;
    }
   }
   if(c.y-low<=gap||!foot)continue;
   const lip=c.y-.061;
   if(blocked(g,x,z,px,pz,lip)||g.motion?.bed(px,lip,pz))continue;
   gap=c.y-low;dir=d;target=a;base=foot;floor=low;
  }
  if(dir===-1)continue;
  const dx=ex[dir],dz=ez[dir];
  const a=target||newShelf(g,i+dx,j+dz,floor,base,c.mat);
  let slide=Math.min(c.y-c.bottom,(gap-tangent*pitch*.93)*.5,.103+.183*gap);
  // Each transfer marks the packet that moved. The source stack
  // only shrinks in this loop, and support checks run afterwards.
  // Mark its remaining packets just once for the entire slide.
  if(slide>1e-8&&c.packets.length){
   const oldTop=c.y;
   do{slide-=carry(g,c,a,slide,dx,dz);}while(slide>1e-8&&c.packets.length);
   // All the packets in this slide have the same source and receiver.
   // No other cell can sample the two levels until the entire slide
   // arrives. Publish the exact final pair once, in the original order.
   g.rocketEdits?.remove(c,oldTop);
   if(g.live)g.live.height[c.row*2]=c.y;
   g.motion?.disturb?.(c);contour(g,c);contour(g,a);
   if(!c.packets.length)erase(g,c);
   else{c.mat=c.packets[c.packets.length-1].m;lowered(g,c.packets);}
   if(a.watch.recorded!==g.frame){
    a.watch.recorded=g.frame;g.recordSupport(a.owner);
   }
   raised(g,a);
  }
  queue(g,c);queue(g,a);loosen(g,c);changed=true;
 }
 if(stop<batch.n){g.roll=batch;g.rollFrom=stop;}
 else{batch.clear();g.roll=null;}
 const {slid}=g;
 for(let i=0;i<slid.n;i++){
  const grain=slid.at[i];
  grain.sliding=false;g.write(grain);
 }
 slid.clear();
 if(changed){g.version++;g.written=-1;}
}
