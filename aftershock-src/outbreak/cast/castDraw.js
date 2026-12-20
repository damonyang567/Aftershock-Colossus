import {cutFor} from "./castWarp.js";
import {farCount} from "./wardrobe/far.js";
import {poseCuller,drawCount,pieceLimit} from "./safeDraw.js";
// The upper index of every shape within its material draw is the second
// part of the header. Instances are 64 triangles. Padding repeats a single
// vertex and cannot cover a pixel. A phone's far bodies take the slots of the
// close-up set, with the lighter lists of wardrobe/far.js.
export const stepSize=192;
// Groups 53–61 contain multiple independent pieces per special actor.
// Keep the original strains.js allocation and share room between rows.
// A close hound emits 28 spines, a distant one only 12. A pack dying
// together needs more of the space for sparks and smoke instead.
const capacities=[1800,1800,800,1400,350,96,96,96,96];
const capacity=i=>i<53?128:capacities[i-53];
// Outbreak packs the same panel number into the shirt and both sleeves,
// above the fractional cut and below the fit. A zero family code denotes
// a fixed uniform. Only re-dye the copy sent to the renderer.
function finishClothes(pose,start,end,item){
 for(let p=start;p<end;p+=item.stride){
  const flex=p+item.flex;
  if(pose[flex+2]===0){
   // Dye relative to the linear blue of actorMotion's #e76d40 hit flash.
   // The dye then fades with the donor's normal or reduced flash mix.
   // Leave the warmer Last Stand heavy's rust jacket alone.
   const cool=pose[p+18]-.05127;
   if(cool<=0)continue;
   if(item.family===2){
    // Crawler. Counter the flannel's baked red warp with cold verdigris.
    pose[p+16]-=.213*cool;pose[p+17]+=1.4*cool;pose[p+18]+=2.38*cool;
   }else if(item.family===1){
    // Brute. Blue gunmetal under the hot shoulder plates.
    pose[p+16]-=.544*cool;pose[p+17]-=.068*cool;pose[p+18]+=.722*cool;
   }
   continue;
  }
  const panel=(pose[flex+1]>>1)&7;
  if(panel>0&&panel<5){
   // Sprinter sports cuts. Plain runners already wear the ochre dye.
   pose[p+16]*=1.32;pose[p+17]*=1.07;pose[p+18]*=.72;
  }else if(panel>=5){
   // Walker field coats. Pull the bleached outer shell toward slate.
   pose[p+16]*=.81;pose[p+17]*=.92;pose[p+18]*=1.06;
  }
 }
}
function soilHands(pose,start,end,item){
 // Bias the knuckle chart towards its bloodier end. On a tee the sign
 // and whole number select the arm and fit. Only the fraction is dye.
 for(let p=start+item.drift;p<end;p+=item.stride){
  const drift=pose[p],m=Math.abs(drift);
  if(m>1.5){
   const cut=Math.floor(m);
   pose[p]=Math.sign(drift)*(cut+.0625+.72*(m-cut-.0625));
  }else pose[p]=.72*drift-.28;
 }
}
// TypedArray.set has no source length. Bind a small set of reusable
// prefixes to each source, so changing the live count never allocates a
// new view. The first count is often stable for the whole fitting.
function bindSource(array,stride,limit,length){
 // Four bodies or 32 small strain pieces per prefix. All share storage.
 const shift=limit===pieceLimit?5:2,step=(1<<shift)*stride;
 const prefixes=new Array(Math.ceil(Math.min(array.length,limit*stride)/step));
 for(let j=0;j<prefixes.length;j++){
  const end=(j+1)*step;
  prefixes[j]=end>=array.length?array:array.subarray(0,end);
 }
 const first=length%step?array.subarray(0,length):prefixes[length/step-1];
 return {array,shift,prefixes,first};
}
export function castDraw(layout){
 const n=layout.length;
 // Each row has an offset and a cumulative job count. The word after
 // these two tables selects the same local profile as the collision mesh.
 const headers=n*2+1,groups=[];
 let max=headers;
 for(let i=0;i<n;i++){
  const cut=cutFor(i);
  if(!cut)continue;
  const {id,stride,triangles,slots}=layout[i];
  if(id!==i||triangles<=0||stride<19)throw Error("Invalid wardrobe");
  max+=stride*capacity(i);
  const name="wear"+cut;
  let group=groups.find(g=>g.name===name);
  if(!group){
   group={name,cut,items:[]};
   groups.push(group);
  }
  const batches=Math.ceil(triangles*3/stepSize);
  const light=Math.ceil(farCount(i)/stepSize)||batches;
  const family=i>=18&&i<34?((i-18)>>1)&3:-1;
  const flex=family>=0?slots?.elbowFlex?.[0]:0;
  const drift=i>=12&&i<16?slots?.drift?.[0]:0;
  const limit=i>=53&&i<=57?pieceLimit:capacity(i);
  group.items.push({i,batches,light,stride,limit,family,flex,drift});
 }
 const pose=new Float32Array(max);
 // Both native binding and range writes use bytes. The CPU still stages floats.
 const poseBytes=new Uint8Array(pose.buffer,pose.byteOffset,pose.byteLength);
 const properties=Object.fromEntries(groups.map(g=>[g.name,{batches:0}]));
 // Keep the current view and its binding side by side. A new fitting can
 // replace a row without changing its count or underlying buffer.
 const sources=new WeakMap();
 const cull=poseCuller(pose);
 function stage(rows,lens,write,compact=false,menu=false){
  if(rows.length!==n)throw Error("Missing character parts");
  let views=sources.get(rows);
  if(!views){views=new Array(2*n);sources.set(rows,views);}
  const profile=compact?(menu?2:1):0,switched=pose[headers-1]!==profile;
  pose[headers-1]=profile;
  const clip=cull.begin(rows,profile===1);
  let at=headers;
  for(let g=0;g<groups.length;g++){
   const group=groups[g];
   let jobs=0;
   const trim=clip&&group.cut!=="Floor"&&group.cut!=="Haze";
   for(let t=0;t<group.items.length;t++){
    const item=group.items[t],i=item.i,row=rows[i];
    const data=row.instanceMatrix.data,array=data.array,stride=item.stride;
    const count=drawCount(i,row.count);
    const length=count*stride;
    if(row.index!==i||stride!==data.stride||count<0||count>item.limit||length>array.length||at+length>max||!Number.isInteger(count))throw Error("Invalid character row");
    pose[i]=at;
    if(count){
     let view=views[i],saved=views[i+n];
     if(!saved||saved.array!==array){
      views[i+n]=saved=bindSource(array,stride,item.limit,length);
      views[i]=view=saved.first;
     }else if(view.length!==length){
      views[i]=view=saved.first.length===length?saved.first:saved.prefixes[(count-1)>>saved.shift];
     }
     // The next row overwrites any padding. Only live floats enter the
     // culler, job counts and upload, even at the very end of the buffer.
     if(at+view.length<=max)pose.set(view,at);
     else for(let j=0;j<length;j++)pose[at+j]=array[j];
     const drawn=trim?cull.pack(i,at,at+length,stride):count;
     const end=at+drawn*stride;
     if(item.flex)finishClothes(pose,at,end,item);
     else if(item.drift)soilHands(pose,at,end,item);
     // Only the refitted hats have mutable triangle counts.
     const blocks=!compact?item.batches:i<2?Math.ceil(row.geometry.drawRange.count/stepSize)||item.batches:item.light;
     at=end;jobs+=drawn*blocks;
    }
    pose[i+n]=jobs;
   }
   if(jobs>=16777216)throw Error("Character index range");
   lens[group.name].batches=jobs;
  }
  if(at>headers||switched)write(poseBytes,0,at*4);
  return at;
 }
 return {groups,pose,poseBytes,properties,stage};
}
