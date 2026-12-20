// Each lookup row selects a contiguous run in the renderer's staged pose.
// The contact visitor keeps the original matrices and source row order.
import {channels,layout} from './wardrobe/layout.js';
import {cutFor} from './castWarp.js';
import {castView,pendingView} from './focus.js';
const step=384,limit=6144,capacity=64,maxJobs=16384;
export const rideLookup=new Uint32Array(capacity*16);
// makeRows stores this many matrices per special row. Sixty simultaneous
// hound deaths emit 2220 lights. The last 20 never reach the source array.
// Render its initialized prefix on both paths, leaving the source alone.
export const pieceLimit=2200;
export function drawCount(i,count){
 return i===56&&count>pieceLimit&&Number.isSafeInteger(count)?pieceLimit:count;
}
const view=castView();
const materials={Head:0,Skin:1,Torso:2,Sleeve:3,Palm:4,Denim:5,Strain:6};
function normalRow(i){
 if(i>=36&&i<44)return i-(i%4>=2?2:0);
 return i>=2&&i<52&&i%2?i-1:i;
}
const records=channels.map((c,i)=>{
 const cut=materials[cutFor(i)],head=cut===0;
 return new Uint32Array([i,cut,c.position[0]/4,c.normal[0]/(head?2:4),c.uv[0]/(head?2:4),
   c.color?c.color[0]/(head?2:4):0,c.index[0]/2,c.anchor?c.anchor[0]/4:c.fittedStudy?c.fittedStudy[0]/2:0,
   c.expression?c.expression[0]/4:0,c.boneShape?c.boneShape[0]/4:0,layout[i].vertices]);
});
const blocks=layout.map(({triangles},i)=>{
 const count=triangles*3;
 return Number.isInteger(triangles)&&triangles>0&&count<=channels[i].index[4]?Math.ceil(count/step):0;
});
const normal=layout.map((_,i)=>normalRow(i));
// For a crowd, project each centre once. The largest signed distance
// beyond castView's five planes is the radius needed to keep that part.
function poseBounds(){
 let x,y,z,s,c,h,v,roll,level,top,side,invX,invY,turn;
 function prepare(){
  // Called only after castView.screen has validated the current camera.
  const p=mainCamera.at,r=mainCamera.rotation,bank=r.z??0;
  turn=pendingView();
  x=p.x;y=p.y;z=p.z;
  s=Math.sin(r.y);c=Math.cos(r.y);h=Math.sin(r.x);v=Math.cos(r.x);
  roll=Math.sin(bank);level=Math.cos(bank);
  top=Math.tan(.5*mainCamera.camera);side=top*(canvas.width/canvas.height);
  invX=1/Math.sqrt(1+side*side);invY=1/Math.sqrt(1+top*top);
 }
 function distance(X,Y,Z){
  const dx=X-x,dy=Y-y,dz=Z-z;
  const face=-s*dx-c*dz,d=face*v+dy*h;
  const u=c*dx-s*dz,b=dy*v-face*h;
  return Math.max(-d,(Math.abs(u*level+b*roll)-d*side)*invX,
                     (Math.abs(b*level-u*roll)-d*top)*invY);
 }
 function outside(p,k){
  // The emergence shader lifts buried vertices to the deck after posing.
  if(p[k+15]!==1||p[k+3]>0)return false;
  const gap=distance(p[k+12],p[k+13],p[k+14]);
  if(gap<2.35-1e-7)return false;
  // Beyond the padded body, the Frobenius norm also covers shear.
  const size=p[k]**2+p[k+1]**2+p[k+2]**2+
   p[k+4]**2+p[k+5]**2+p[k+6]**2+p[k+8]**2+p[k+9]**2+p[k+10]**2;
  const delta=gap*gap-Math.max(2.35*2.35,1.5*1.5*size);
  // Normalizing the planes can round a tangent to either side. Resolve
  // just that narrow band with the original unnormalized comparison.
  if(Math.abs(delta)<1e-6){
   const radius=Math.max(2.35,1.5*Math.sqrt(size));
   if(view.depth(p[k+12],p[k+13],p[k+14],radius)!==-Infinity)return false;
  }else if(!(delta>0))return false;
  // Keep parts the turn will reveal, including unpruned special rigs.
  return !turn||turn.depth(p[k+12],p[k+13],p[k+14],Math.max(2.35,1.5*Math.sqrt(size)))===-Infinity;
 }
 return {prepare,distance,outside};
}
const {prepare,distance,outside}=poseBounds();
// actorView prunes ordinary walkers. Special rigs, entries and falling
// bodies can still emit dozens of pieces each behind the camera.
// Compact only the renderer's copy, in order. Decals index a separate sole
// buffer and the billboards have their own camera-facing transform.
const staged=new WeakMap();
export function poseCuller(pose){
 const kept=new Uint16Array(layout.length);
 const batch={active:false,kept};
 staged.set(pose,batch);
 function begin(rows,compact){
  batch.active=false;
  if(!compact||!view.screen())return false;
  prepare();
  // One cheap probe per footprint avoids scanning thousands of pieces
  // when the pack is in front. This hint can only keep extra geometry.
  const feet=rows[52];
  if(feet?.count>0&&feet.count<=128){
   const {array,stride}=feet.instanceMatrix.data;
   const end=feet.count*stride;
   let p=12;
   for(;p<end;p+=stride){
    const d=distance(array[p],array[p+1],array[p+2]);
    if(d>1+1e-7||d>1-1e-7&&view.depth(array[p],array[p+1],array[p+2],1)===-Infinity)break;
   }
   if(p>=end)return false;
  }
  batch.active=true;
  return true;
 }
 function pack(i,start,end,stride){
  let to=start,from=start;
  // Move contiguous runs in place without allocating a view per limb.
  for(let p=start;p<end;p+=stride){
   if(!outside(pose,p))continue;
   if(from<p){
    if(to!==from)pose.copyWithin(to,from,p);
    to+=p-from;
   }
   from=p+stride;
  }
  if(from<end&&to!==from)pose.copyWithin(to,from,end);
  const count=(to-start+end-from)/stride;
  kept[i]=count;
  return count;
 }
 return {begin,pack};
}
const ids=new Uint8Array(capacity),starts=new Uint32Array(capacity),counts=new Uint32Array(capacity);
let uploaded=false,used=0;
export function stageRide(rows,pose){
 if(!rows||rows.length<62||!pose||pose.length<125)return 0;
 const batch=staged.get(pose);
 const kept=batch?.active?batch.kept:null;
 const clip=!kept&&view.screen();
 if(clip)prepare();
 let n=0,full=0,body=0;
 for(let i=0;i<62;i++){
  // Transparent contact decals and particles have separate compositing.
  if(i===52||i===57)continue;
  const row=rows[i],count=drawCount(i,row?.count);
  if(count===0)continue;
  const stride=layout[i].stride,offset=pose[i],low=normal[i];
  if(!Number.isInteger(count)||count<0||!Number.isInteger(offset)||offset<125||
     offset+count*stride>pose.length||stride!==layout[low].stride||!blocks[i]||!blocks[low])return 0;
  let batches=blocks[i];
  if(i<2){
   const length=row.geometry?.drawRange?.count;
   if(!Number.isInteger(length)||length<3||length>channels[i].index[4]||length%3)return 0;
   batches=Math.ceil(length/step);
  }
  // Select the original LOD before pruning, so turning the camera never
  // upgrades a whole batch or starts a detail stream on a compact device.
  full+=count*batches;
  body+=count*(i>=44&&i<52||i<2?batches:blocks[low]);
  let first=0,end=kept?kept[i]:count;
  if(!end)continue;
  if(clip){
   while(first<end&&outside(pose,offset+first*stride))first++;
   if(first===end)continue;
   while(end>first+1&&outside(pose,offset+(end-1)*stride))end--;
   // Reserve a row for every remaining part. When the table is tight
   // retain interior gaps rather than dropping even one visible limb.
   const spare=capacity-(62-i);
   for(let j=first+1;j<end-1&&n<spare;j++){
    if(!outside(pose,offset+j*stride))continue;
    ids[n]=i;starts[n]=offset+first*stride;counts[n++]=j-first;
    do{j++;}while(j<end-1&&outside(pose,offset+j*stride));
    first=j;
   }
  }
  ids[n]=i;starts[n]=offset+first*stride;counts[n++]=end-first;
 }
 if(!full)return 0;
 const level=pose[124]===1||pose[124]===2?2:full<=limit?0:body<=limit?1:2;
 let jobs=0,dirty=0;
 for(let j=0;j<n;j++){
  const i=ids[j],selected=level===2||level===1&&(i<44||i>=52)?normal[i]:i;
  const length=i<2?rows[i].geometry.drawRange.count:layout[selected].triangles*3;
  const batches=i<2?Math.ceil(length/step):blocks[selected],at=j*16;
  if(rideLookup[at]!==jobs||rideLookup[at+2]!==starts[j]||
     rideLookup[at+4]!==length||rideLookup[at+5]!==selected){
   rideLookup[at]=jobs;rideLookup[at+1]=batches;rideLookup[at+2]=starts[j];
   rideLookup[at+3]=layout[i].stride;rideLookup[at+4]=length;
   rideLookup.set(records[selected],at+5);
   dirty=j+1;
  }
  jobs+=batches*counts[j];
 }
 // Zero means a damaged table to the caller. With the entire crowd out
 // of view, a single sentinel batch returns before any geometry fetch.
 if(!n)jobs=1;
 if(jobs>maxJobs){uploaded=false;return 0;}
 // No legal instance reaches maxJobs. A fixed terminator leaves the
 // unused suffix untouched when the final run grows or shrinks.
 const last=uploaded?used:capacity;
 for(let j=n;j<last;j++)rideLookup[j*16]=maxJobs;
 if(!uploaded||n<last)dirty=last;
 if(dirty){
  uploaded=false;
  gpu.writeBuffer(rideLookup,0,dirty*16);
  uploaded=true;
 }
 used=n;
 return jobs;
}
