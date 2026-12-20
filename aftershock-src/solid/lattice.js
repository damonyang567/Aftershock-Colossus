import {breach,blocks} from './breach.js';
import {chargeProgram} from './chargeRows.js';
import {environment} from './conditions.js';
import {U,count,split,subtract,distance2,fineBlock,merge,weld,resized,sortDigits} from './runs.js';
import {cleave,grainField} from './cleave.js';
import {seams,sameStock} from './seams.js';
import {transparent,hash,limit} from './matter.js';
// Face connectivity requires positive area. A corner or an edge alone
// cannot hold up a wall. A tolerance is available for mechanical joints.
export function touches(a,b,gap=0){
 let seams=0;
 for(let j=0;j<3;j++){
  const overlap=Math.min(a[j+3],b[j+3])-Math.max(a[j],b[j]);
  if(overlap< -gap)return false;
  if(overlap<=0&&++seams>1)return false;
 }
 return true;
}
// The connection test is symmetric. Flood from the first unassigned
// span, removing a neighbour as soon as its connection is confirmed.
// Six conservative interval tables filter 32 spans at a time. Only a
// full, exact face test can join spans, including for fractional cuts.
let cellBits=new Int32Array(8192),cellFaces=new Int32Array(4096);
function linked(runs,gap){
 // Each row has one bit per span followed by one bit per occupied
 // word. The second level skips whole runs of 32 unrelated neighbours
 // when an angled cut leaves thousands of small fragments.
 const n=runs.length,words=(n+31)>>>5,blocks=(words+31)>>>5,stride=words+blocks;
 const bins=n<1024?64:256,len=stride*bins,size=6*len;
 if(size+stride>cellBits.length)cellBits=new Int32Array(2*(size+stride));else cellBits.fill(0,0,size);
 if(n*8>cellFaces.length)cellFaces=new Int32Array(n*16);
 let lx=Infinity,ly=Infinity,lz=Infinity,ux=-Infinity,uy=-Infinity,uz=-Infinity;
 for(let i=0;i<n;i++){
  const a=runs[i];
  lx=Math.min(lx,a[0]);ly=Math.min(ly,a[1]);lz=Math.min(lz,a[2]);
  ux=Math.max(ux,a[3]);uy=Math.max(uy,a[4]);uz=Math.max(uz,a[5]);
 }
 const fx=bins/Math.max(.01,ux+gap-lx),fy=bins/Math.max(.01,uy+gap-ly),fz=bins/Math.max(.01,uz+gap-lz);
 const bits=cellBits,faces=cellFaces,last=bins-1;
 for(let i=0;i<n;i++){
  const a=runs[i],mask=1<<(i&31),w=i>>>5,k=i*6;
  const x=Math.min(last,(a[0]-lx)*fx|0)*stride,X=Math.min(last,(a[3]+gap-lx)*fx|0)*stride;
  const y=Math.min(last,(a[1]-ly)*fy|0)*stride,Y=Math.min(last,(a[4]+gap-ly)*fy|0)*stride;
  const z=Math.min(last,(a[2]-lz)*fz|0)*stride,Z=Math.min(last,(a[5]+gap-lz)*fz|0)*stride;
  const b=words+(w>>>5),word=1<<(w&31);
  bits[b+x]|=word;bits[b+2*len-stride-X]|=word;
  bits[b+2*len+y]|=word;bits[b+4*len-stride-Y]|=word;
  bits[b+4*len+z]|=word;bits[b+6*len-stride-Z]|=word;
  bits[w+x]|=mask;bits[w+2*len-stride-X]|=mask;
  bits[w+2*len+y]|=mask;bits[w+4*len-stride-Y]|=mask;
  bits[w+4*len+z]|=mask;bits[w+6*len-stride-Z]|=mask;
  faces[k]=X;faces[k+1]=2*len-stride-x;
  faces[k+2]=2*len+Y;faces[k+3]=4*len-stride-y;
  faces[k+4]=4*len+Z;faces[k+5]=6*len-stride-z;
 }
 for(let start=0;start<size;start+=len)
  for(let k=start+stride;k<start+len;k++)bits[k]|=bits[k-stride];
 // Marks live in the last row. Record labels by original position
 // so contact ties and material export keep the input traversal order.
 const groups=[],labels=6*n,stack=7*n;
 bits.fill(-1,size,size+words);bits[size+words-1]>>>=(-n&31);
 const live=size+words;
 bits.fill(-1,live,size+stride);bits[size+stride-1]>>>=(-words&31);
 let remaining=n,low=0,high=blocks;
 search:for(let seed=0;seed<n;seed++){
  const word=size+(seed>>>5),bit=1<<(seed&31);
  if(!(bits[word]&bit))continue;
  const group=groups.length;groups.push([]);
  bits[word]&=~bit;
  if(!bits[word])bits[live+(seed>>>10)]&=~(1<<((seed>>>5)&31));
  faces[labels+seed]=group;
  let end=stack;faces[end++]=seed;if(!--remaining)break;
  while(end!==stack){
   const i=faces[--end],a=runs[i],k=i*6,x=faces[k],X=faces[k+1],y=faces[k+2],Y=faces[k+3],z=faces[k+4],Z=faces[k+5];
   while(!bits[live+low])low++;while(!bits[live+high-1])high--;
   for(let t=low;t<high;t++){
    const k=words+t;
    let allowed=bits[live+t]&bits[x+k]&bits[X+k]&bits[y+k]&bits[Y+k]&bits[z+k]&bits[Z+k];
    while(allowed){
     const w=(t<<5)+31-Math.clz32(allowed&-allowed);allowed&=allowed-1;
     let f=bits[size+w]&bits[x+w]&bits[X+w]&bits[y+w]&bits[Y+w]&bits[z+w]&bits[Z+w];
     while(f){
      const mark=f&-f,j=(w<<5)+31-Math.clz32(mark),b=runs[j];f&=f-1;
      if(!touches(a,b,gap))continue;
      bits[size+w]&=~mark;faces[labels+j]=group;faces[end++]=j;
      if(!--remaining)break search;
     }
     if(!bits[size+w])bits[live+t]&=~(1<<(w&31));
    }
   }
  }
 }
 if(groups.length===1)return [runs];
 for(let i=0;i<n;i++)groups[faces[labels+i]].push(runs[i]);
 return groups;
}
export function islands(runs,gap=0){
 if(runs.length>=64&&gap>=0)return blocks(runs,gap)||linked(runs,gap);
 const n=runs.length;if(n<=1)return n?[runs]:[];
 const parent=new Int32Array(n);for(let i=0;i<n;i++)parent[i]=i;
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
  return i;
 }
 const order=Array.from(parent).sort((a,b)=>runs[a][0]-runs[b][0]);
 for(let u=0;u<n;u++){
  const i=order[u],a=runs[i];
  for(let v=u+1;v<n;v++){
   const j=order[v],b=runs[j];if(b[0]>a[3]+gap)break;
   if(touches(a,b,gap)){const r=root(i),s=root(j);if(r!==s)parent[s]=r;}
  }
 }
 const groups=new Map();
 for(let i=0;i<n;i++){const r=root(i);let g=groups.get(r);if(!g)groups.set(r,g=[]);g.push(runs[i]);}
 return Array.from(groups.values());
}
// The same continuous, multi-scale fracture field is sampled on both sides
// of a run boundary. Flat interior spans stay compressed. Tool cuts
// refine the surviving rock and the detached material together.
function scar(x,y,z,seed){
 return (hash((x>>5)+seed,y>>5,z>>5)-.5)*.57+(hash((x>>3)+seed,y>>3,z>>3)-.5)*.31+(hash(x>>1,seed+(y>>1),z>>1)-.5)*.12;
}
// A masonry wall fails on bed and head joints. Work outward in bonded
// courses in the local frame, at the same pitch that the surface uses.
// A second hit on a rotating fragment follows its original brickwork.
function brickCut(a,x,y,z,R,seed,keep,cut,detail){
 const sheet=a[11]||a;
 const wide=(sheet[3]-sheet[0])>=(sheet[5]-sheet[2]);
 const p=wide?0:2,q=wide?2:0;
 const c=wide?x:z,k=wide?z:x,outer=R*1.336+13;
 const box=[0,0,0,0,0,0];
 box[p]=Math.floor((c-outer)/18)*18;box[p+3]=Math.ceil((c+outer)/18)*18;
 box[q]=Math.floor((k-outer)/9)*9;box[q+3]=Math.ceil((k+outer)/9)*9;
 box[1]=Math.floor((y-outer)/6)*6;box[4]=Math.ceil((y+outer)/6)*6;
 const ins=[],first=keep.length;subtract(a,box,keep,ins);
 for(let i=first;i<keep.length;i++)if(keep[i]!==a)keep[i][11]=sheet;
 if(!ins.length)return 0;
 const b=ins[0];let cells=0;
 for(let j=Math.floor(b[1]/6);j*6<b[4];j++){
  const h0=Math.max(b[1],j*6),h1=Math.min(b[4],j*6+6),offset=(j&1)*9;
  const hy=(h1+h0)*.5-y;
  for(let i=Math.floor((b[p]-offset)/18);i*18+offset<b[p+3];i++){
   const u0=Math.max(b[p],i*18+offset),u1=Math.min(b[p+3],i*18+offset+18);
   const dc=(u1+u0)*.5-c;
   const stress=(hash((i>>1)+seed,j>>3,31)-.5)*.46+(hash(i+seed,j>>1,79)-.5)*.233;
   const common=R*(1.015+stress);
   for(let w=Math.floor(b[q]/9);w*9<b[q+3];w++){
    const lo=Math.max(b[q],w*9),hi=Math.min(b[q+3],w*9+9),dw=(lo+hi)*.5-k;
    const m=wide?[u0,h0,lo,u1,h1,hi,a[6]]:[lo,h0,u0,hi,h1,u1,a[6]];
    if(a[7])m[7]=a[7];if(a[8])m[8]=a[8];if(a[9])m[9]=a[9];if(a[10])m[10]=a[10];
    m[11]=sheet;
    const limit=common+(hash(i+seed,j,w)-.5)*Math.min(21,.32*R);
    const d2=dc*dc+hy*hy+dw*dw;
    const blemish=hash(i+seed,j,w*127+61);
    if(detail&&blemish<.81&&d2>(limit-14)**2&&d2<(limit+14)**2){
     // An individual brick can pull away along its mortar or split
     // where the passing front intersects the fired clay. Preserve
     // full courses and interrupt the bond only inside this band.
     const t=Math.sqrt(d2),scale=1/Math.max(.01,t);
     const dx=dc*scale+(hash(i+seed,j,w+73)-.5)*.77;
     const dy=hy*scale+(hash(i+seed,j,w+97)-.5)*.73;
     const dz=dw*scale+(hash(i+seed,j,w+101)-.5)*.91;
     const pitch=R<53?.5:R<110?.875:R<180?1.375:2.25;
     const tooth=R<90?.125:R<180?.25:.5;
     cells+=cleave(m,limit-t,seed+j*93+i*137+w,wide?dx:dz,dy,wide?dz:dx,
      pitch*detail,tooth,1.27+.847*blemish,keep,cut);
    }else if(d2<limit*limit){cut.push(m);cells+=count(m);}else keep.push(m);
   }
  }
 }
 return cells;
}
// An unstaged demolition charge can generate tens of thousands of
// integer leaves on just one post. Record coordinates and their source
// rows, then allocate only the final joined survivors and actual debris.
// These buffers hold no references to the world. On ineligible material,
// off-grid data or overflow, fall back before changing any source row.
const chargeLimit=32768;
let chargeBuffers=null;
const chargeLow=new Int32Array(7),chargeHigh=new Int32Array(7);
function chargeScratch(){
 if(!chargeBuffers)chargeBuffers={
  branch:new Int32Array(6*64),labels:new Int16Array(chargeLimit),
  rows:Array.from({length:3},()=>new Int32Array(chargeLimit)),
  ids:new Uint16Array(chargeLimit),other:new Uint16Array(chargeLimit),
  detached:new Int32Array(6*chargeLimit),bins:Array.from({length:7},()=>new Uint16Array(8192)),
  lows:chargeLow,highs:chargeHigh
 };
 return chargeBuffers;
}
// The same stable X, Z, Y joins as the weld in runs.js. An unchanged label
// indexes the original row. A complemented label denotes a new row.
// A span on each axis is [material:6 | start:13 | end:13]. Bounds
// and material ranges are checked before subdivision. Two transverse
// words therefore compare both faces and material exactly. The three
// sort orders use the individual fields, preserving stable ties.
function packCharge(runs,n,scratch){
 let cur=scratch.ids,dst=scratch.other;
 const {labels,bins:H,lows,highs,rows:G}=scratch;
 for(let i=0;i<n;i++)cur[i]=i;
 if(n>28){
  for(const j of [0,2,1]){
   for(const k of sortDigits[j])H[k].fill(0,0,highs[k]-lows[k]+1);
   const varied=highs[6]!==lows[6],mh=H[6],ml=lows[6];
   if(j===0){
    const x=G[0],y=G[1],z=G[2],bx=H[0],by=H[1],bz=H[2],bY=H[4],bZ=H[5];
    for(let i=0;i<n;i++){
     const X=x[i],Y=y[i],Z=z[i];
     bx[(X>>>13)&8191]++;by[(Y>>>13)&8191]++;bz[(Z>>>13)&8191]++;
     bY[Y&8191]++;bZ[Z&8191]++;
     if(varied)mh[(X>>>26)-ml]++;
    }
   }else{
    const a=(j+1)%3,b=a+3,x=G[a],bx=H[a],bX=H[b];
    for(let i=0;i<n;i++){
     const X=x[cur[i]];bx[(X>>>13)&8191]++;bX[X&8191]++;
     if(varied)mh[(X>>>26)-ml]++;
    }
   }
   for(const k of sortDigits[j]){
    const col=G[k%3],lo=lows[k],hi=highs[k],bin=H[k],shift=k===6?26:k<3?13:0,off=k===6?lo:0;
    if(lo===hi)continue;
    const width=hi-lo+1;
    for(let i=0,at=0;i<width;i++){const q=bin[i];bin[i]=at;at+=q;}
    for(let i=0;i<n;i++){const id=cur[i];dst[bin[((col[id]>>>shift)&8191)-off]++]=id;}
    const tmp=cur;cur=dst;dst=tmp;
   }
   let kept=0,prior=-1;
   const along=G[j],u=G[(j+1)%3],v=G[(j+2)%3];
   for(let p=0;p<n;p++){
    const id=cur[p];
    if(prior>=0&&(along[prior]&8191)===((along[id]>>>13)&8191)&&u[prior]===u[id]&&v[prior]===v[id]){
     const q=labels[prior],s=labels[id],a=q<0?~q:q,h=s<0?~s:s;
     if(a===h||sameStock(runs[a],runs[h])){
      labels[prior]=~a;along[prior]=(along[prior]&~8191)|(along[id]&8191);continue;
     }
    }
    prior=id;cur[kept++]=id;
   }
   n=kept;
  }
 }
 const out=[];
 for(let p=0;p<n;p++){
  const i=cur[p],s=labels[i];
  if(s>=0)out.push(runs[s]);
  else{
   const X=G[0][i],Y=G[1][i],Z=G[2][i];
   out.push(resized(runs[~s],
    ((X>>>13)&8191)+lows[0],((Y>>>13)&8191)+lows[1],((Z>>>13)&8191)+lows[2],
    (X&8191)+lows[0],(Y&8191)+lows[1],(Z&8191)+lows[2]));
  }
 }
 return out;
}
// Keep depth-first debris order. Copy each custom annotation, including
// sparse mass fractions and references to the original sheet.
function unpackDetached(a,q,n,cut,from=0){
 if(a.length===7){
  for(let i=from;i<n;i+=6)cut.push([q[i],q[i+1],q[i+2],q[i+3],q[i+4],q[i+5],a[6]]);
 }else if(a.length===8&&a[7]!==undefined){
  for(let i=from;i<n;i+=6)cut.push([q[i],q[i+1],q[i+2],q[i+3],q[i+4],q[i+5],a[6],a[7]]);
 }else if(a.length===9&&!(7 in a)&&8 in a){
  for(let i=from;i<n;i+=6)cut.push([q[i],q[i+1],q[i+2],q[i+3],q[i+4],q[i+5],a[6],,a[8]]);
 }else{
  for(let i=from;i<n;i+=6){
   const row=a.slice();
   row[0]=q[i];row[1]=q[i+1];row[2]=q[i+2];row[3]=q[i+3];row[4]=q[i+4];row[5]=q[i+5];
   cut.push(row);
  }
 }
}
// The compiled traversal leaves one signed end offset per input span.
// A negative offset keeps an intact detached row, including its tags.
// Survivors retain source order after the same three stable face joins.
function readCharge(core,runs,cells,group){
 const {rows,debris,ends}=core,cut=[];
 if(!cells)return {keep:runs,cut,cells};
 let from=0,skipped=0;
 for(let i=0;i<runs.length;i++){
  const end=ends[i];
  if(end<0)cut.push(runs[i]);
  else if(end>from){
   if(group&&end-from>=48)skipped+=groupDetached(runs[i],debris,end,cut,from);
   else unpackDetached(runs[i],debris,end,cut,from);
   from=end;
  }
 }
 const keep=[],size=ends[chargeLimit]*7;
 for(let p=0;p<size;p+=7){
  const source=rows[p+6];
  if(source>=0)keep.push(runs[source]);
  else keep.push(resized(runs[~source],rows[p],rows[p+1],rows[p+2],rows[p+3],rows[p+4],rows[p+5]));
 }
 const result={keep,cut,cells};
 if(skipped)result.skipped=skipped;
 return result;
}
// For static blast debris only, keep consecutive small, newly split
// spans in one block. Every member takes the unconditional fines path
// in Solver.debris. The lead row still names the first material and
// point of reaction. Source rows and possible rigid pieces stay intact.
function groupDetached(a,q,n,cut,from=0){
 let skipped=0;
 for(let i=from;i<n;){
  let stop=i;
  while(stop<n){
   const size=(q[stop+3]-q[stop])*(q[stop+4]-q[stop+1])*(q[stop+5]-q[stop+2]);
   if(size>=290)break;
   stop+=6;
  }
  if(stop-i>=48){
   const first=resized(a,q[i],q[i+1],q[i+2],q[i+3],q[i+4],q[i+5]);
   first[fineBlock]={data:q.slice(i,stop),index:0,end:0,point:[0,0,0,0,0,0]};
   cut.push(first);skipped+=(stop-i)/6-1;
  }else for(let j=i;j<stop;j+=6)cut.push(resized(a,q[j],q[j+1],q[j+2],q[j+3],q[j+4],q[j+5]));
  if(stop<n)cut.push(resized(a,q[stop],q[stop+1],q[stop+2],q[stop+3],q[stop+4],q[stop+5]));
  i=stop+6;
 }
 return skipped;
}
function chargeCut(runs,x,y,z,radius,seed,group){
 if(!runs.length||runs.length>chargeLimit||!(radius>0)||!Number.isFinite(x+y+z+radius))return null;
 const hardness=environment.book.hardness;
 const program=Number.isSafeInteger(seed)&&Math.abs(seed)<=2**40?chargeProgram():null;
 const lows=program?program.low:chargeLow,highs=program?program.high:chargeHigh;
 const rows=program?.rows,reach=program?.reach;
 let simple=1;
 // The bounds of the stock cover every child and every later join.
 lows.fill(2147483647);highs.fill(-2147483648);
 for(let i=0;i<runs.length;i++){
  const a=runs[i],m=a[6];
  if(!Array.isArray(a)||m===7||m===25||m===26||!Object.is(m,m|0)||m<0||m>63||!(hardness[m]>=0))return null;
  for(let j=0;j<3;j++){
   const l=a[j],h=a[j+3];
   if(!Object.is(l,l|0)||!Object.is(h,h|0)||h<=l)return null;
   if(rows){rows[7*i+j]=l;rows[7*i+j+3]=h;}
   if(l<lows[j])lows[j]=l;if(h>highs[j])highs[j]=h;
  }
  for(let j=7;j<a.length&&j<=11;j++)if(Number.isNaN(a[j]))return null;
  if(rows){
   rows[7*i+6]=m;
   reach[m]=radius*Math.min(1.18,Math.max(.61,1.215-Math.sqrt(hardness[m])*.198));
   if(a.length>7)simple=0;
  }
  if(m<lows[6])lows[6]=m;if(m>highs[6])highs[6]=m;
 }
 for(let j=0;j<3;j++){lows[j+3]=lows[j];highs[j+3]=highs[j];}
 for(let j=0;j<7;j++)if(highs[j]-lows[j]>=8192)return null;
 if(program){
  const volume=program.run(runs,x,y,z,seed,simple);
  if(volume>=0)return readCharge(program,runs,volume,group);
  if(volume===-2)return null;
  chargeLow.set(lows);chargeHigh.set(highs);
 }
 const scratch=chargeScratch();
 const {labels,branch:B,detached:D,rows:G}=scratch;
 const cut=[];
 const c0=G[0],c1=G[1],c2=G[2],o0=lows[0],o1=lows[1],o2=lows[2];
 let cells=0,nk=0,skipped=0;
 for(let i=0;i<runs.length;i++){
  const a=runs[i],m=a[6],tag=m<<26;let nc=0;
  let l=a[0]|0,b=a[1]|0,u=a[2]|0,r=a[3]|0,t=a[4]|0,v=a[5]|0,ptr=0,split=false;
  const R=radius*limit(1.215-Math.sqrt(hardness[m])*.198,.61,1.18);
  const rough=Math.min(39,R*.295),band=rough*.5;
  const outside=(R+band)**2,inside=(R-band)**2;
  const step=R<50?2:R<110?3:R<244?4:6;
  for(;;){
   const dx=Math.max(l-x,x-r,0),dy=Math.max(b-y,y-t,0),dz=Math.max(u-z,z-v,0);
   const nearest=dx*dx+dy*dy+dz*dz;
   let remove=false;
   if(m!==1&&(split?nearest<=outside:nearest<outside)){
    const w=r-l,h=t-b,d=v-u;
    const cx=l+w*.5,cy=b+h*.5,cz=u+d*.5;
    const X=Math.abs(cx-x),Y=Math.abs(cy-y),Z=Math.abs(cz-z);
    if((X+w*.5)**2+(Y+h*.5)**2+(Z+d*.5)**2<inside)remove=true;
    else{
     const axis=w>=h&&w>=d?0:h>=d?1:2,n=axis===0?w:axis===1?h:d;
     if(n>step){
      const low=axis===0?l:axis===1?b:u;
      // Unit snapping on an integer interval is ceil(n/2) from
      // its start. Fall back if rounding would yield negative zero.
      const at=n>=step*4?Math.round((low+n*.5)/step)*step:low+((n+1)>>1);
      if((at===0&&2*low+n<0)||ptr>=B.length)return null;
      B[ptr]=l;B[ptr+1]=b;B[ptr+2]=u;B[ptr+3]=r;B[ptr+4]=t;B[ptr+5]=v;
      B[ptr+axis]=at;ptr+=6;split=true;
      if(axis===0)r=at;else if(axis===1)t=at;else v=at;
      continue;
     }
     const effective=R+rough*scar(cx,cy,cz,seed);
     remove=X*X+Y*Y+Z*Z<effective*effective;
    }
   }
   if(remove){
    cells+=(r-l)*(t-b)*(v-u);
    if(!split)cut.push(a);
    else{
     if(nc===D.length)return null;
     D[nc]=l;D[nc+1]=b;D[nc+2]=u;D[nc+3]=r;D[nc+4]=t;D[nc+5]=v;nc+=6;
    }
   }else{
    if(nk===chargeLimit)return null;
    c0[nk]=tag|((l-o0)<<13)|(r-o0);
    c1[nk]=tag|((b-o1)<<13)|(t-o1);
    c2[nk]=tag|((u-o2)<<13)|(v-o2);labels[nk++]=split?~i:i;
   }
   if(!ptr)break;
   ptr-=6;l=B[ptr];b=B[ptr+1];u=B[ptr+2];r=B[ptr+3];t=B[ptr+4];v=B[ptr+5];
  }
  if(group&&nc>=48)skipped+=groupDetached(a,D,nc,cut);
  else if(nc)unpackDetached(a,D,nc,cut);
 }
 if(!cells)return {keep:runs,cut,cells};
 const result={keep:packCharge(runs,nk,scratch),cut,cells};
 if(skipped)result.skipped=skipped;
 return result;
}
// What a fire eats of the first n spans. It bites every four steps of each
// flame, coarsely and with no joint to follow, so its pieces stay numbers until
// the weld says which are left. Null where nothing burnt. No masonry burns.
const halves=new Float64Array(6*64);
export function char(runs,n,x,y,z,radius,seed){
 x*=U;y*=U;z*=U;radius*=U;
 const {hardness}=environment.book;
 let cells=0;
 for(let i=0;i<n;i++){
  const a=runs[i];
  const R=radius*limit(1.215-Math.sqrt(hardness[a[6]])*.198,.61,1.18);
  const rough=Math.min(39,R*.295),band=rough*.5;
  const outside=(R+band)**2,inside=(R-band)**2;
  if(distance2(a,x,y,z)>=outside){weld.whole(a);continue;}
  const step=R<50?6:R<110?9:R<244?12:18;
  let l=a[0],b=a[1],u=a[2],r=a[3],t=a[4],v=a[5],ptr=0,whole=true;
  for(;;){
   const dx=Math.max(l-x,x-r,0),dy=Math.max(b-y,y-t,0),dz=Math.max(u-z,z-v,0);
   let burnt=false;
   if(!(dx*dx+dy*dy+dz*dz>outside)){
    const w=r-l,h=t-b,d=v-u;
    const cx=l+w*.5,cy=b+h*.5,cz=u+d*.5;
    const X=Math.abs(cx-x),Y=Math.abs(cy-y),Z=Math.abs(cz-z);
    if((X+w*.5)**2+(Y+h*.5)**2+(Z+d*.5)**2<inside)burnt=true;
    else{
     const axis=w>=h&&w>=d?0:h>=d?1:2,size=axis===0?w:axis===1?h:d;
     if(size>step){
      // Snapped to the pitch of the bite, so that the edge on a neighbour is
      // the same at the same cut.
      const s=size>=step*4?step:1,at=Math.round(((axis===0?l:axis===1?b:u)+size*.5)/s)*s;
      halves[ptr]=l;halves[ptr+1]=b;halves[ptr+2]=u;halves[ptr+3]=r;halves[ptr+4]=t;halves[ptr+5]=v;
      halves[ptr+axis]=at;ptr+=6;whole=false;
      if(axis===0)r=at;else if(axis===1)t=at;else v=at;
      continue;
     }
     const effective=R+rough*scar(cx,cy,cz,seed);
     burnt=X*X+Y*Y+Z*Z<effective*effective;
    }
   }
   if(burnt)cells+=(r-l)*(t-b)*(v-u);
   else if(whole)weld.whole(a);
   else weld.part(a,l,b,u,r,t,v);
   if(!ptr)break;
   ptr-=6;l=halves[ptr];b=halves[ptr+1];u=halves[ptr+2];r=halves[ptr+3];t=halves[ptr+4];v=halves[ptr+5];
  }
 }
 const keep=weld.size>28?weld.join():weld.take();
 return cells?{keep,cells}:null;
}
// A staged cut can pause at a subdivision boundary. The same stack,
// traversal order and exact cell sum continue on its next call.
// Where a blast brings its chaff, what it crushes is a number in the cut.
export function carve(runs,center,radius,seed,mode=0,detail=1,job=null,budget=0,group=false,chaff=null){
 const x=center[0]*U,y=center[1]*U,z=center[2]*U,r=radius*U;
 // A short fuse can expire with a deep split still in progress. The
 // compiled walker finishes and welds the complete stock in one pass.
 // Try it before unpacking the intermediate rows. If the stock does
 // not fit, resume the exact outstanding stack without losing work.
 const overdue=job&&budget===Infinity&&job.keep.length+job.cut.length>4096;
 if((!job||overdue)&&(mode===0||mode===1)&&(detail===1||detail===2)){
  const result=breach(runs,x,y,z,r,seed,mode===1,detail,environment.book.hardness,null,chaff);
  if(result)return result;
 }
 if(mode===3&&!job&&detail===1){
  const result=chargeCut(runs,x,y,z,r,seed,group);
  if(result)return result;
 }
 const finish=job&&budget===Infinity;
 const keep=finish?job.keep.unpack():[],cut=finish?job.cut.unpack():[];
 let cells=job?job.cells:0;
 const drill=mode===1,plane=mode===2;
 const resolve=drill||mode===0;
 const g=[0,0,0,0],stack=job?job.stack:[];
 for(let index=job?job.index:0;index<runs.length;index++){
  if(job&&--budget<0){job.capture(index,cells,keep,cut);return null;}
  const a=runs[index];
  const m=a[6];if(m===1){keep.push(a);continue;}
  const R=drill?r:plane?r*.93:r*limit(1.215-Math.sqrt(environment.book.hardness[m])*.198,.61,1.18);
  if(!drill&&!plane&&(m===7||m===25||m===26)&&R>=22){
   if(distance2(a,x,y,z)<(R*1.36+14)**2)cells+=brickCut(a,x,y,z,R,seed,keep,cut,resolve?detail:0);
   else keep.push(a);
   continue;
  }
  const rough=drill?Math.min(1.2,R*.14):Math.min(39,R*.295);
  const band=resolve?rough*.678+Math.min(R*.04,1.97):rough*.5;
  const outside=(R+band)**2,inside=(R-band)**2;
  if(distance2(a,x,y,z)>=outside){keep.push(a);continue;}
  const step=(drill&&R<22?1:R<50?2:R<110?3:R<244?4:6)*detail;
  let stock=a;
  if(!a[11]&&(m===7||m===25||m===26)){stock=a.slice();stock[11]=a;}
  if(!stack.length)stack.push(stock);
  while(stack.length){
   if(job&&--budget<0){job.capture(index,cells,keep,cut);return null;}
   const b=stack.pop();
   if(distance2(b,x,y,z)>outside){keep.push(b);continue;}
   const w=b[3]-b[0],h=b[4]-b[1],d=b[5]-b[2];
   const cx=b[0]+w*.5,cy=b[1]+h*.5,cz=b[2]+d*.5;
   const u=Math.abs(cx-x),v=Math.abs(cy-y),t=Math.abs(cz-z);
   const full=(u+w*.5)**2+(v+h*.5)**2+(t+d*.5)**2<inside;
   if(full){cut.push(b);cells+=w*h*d;continue;}
   const axis=w>=h&&w>=d?0:h>=d?1:2,n=axis===0?w:axis===1?h:d;
   if(resolve&&n<=step*2.4){
    const X=cx-x,Y=cy-y,Z=cz-z,dist=Math.sqrt(X*X+Y*Y+Z*Z);
    const inv=1/Math.max(dist,.001);
    g[0]=X*inv;g[1]=Y*inv;g[2]=Z*inv;g[3]=R-dist;
    grainField(g,cx,cy,cz,Math.max(9,rough*2.7),rough*.95,seed);
    grainField(g,cx,cy,cz,Math.max(5,rough*1.1),rough*.40,seed+155);
    const pitch=(R<21?.375:R<47?.625:R<95?1.125:R<187?1.75:R<269?2.25:3.25)*detail;
    const tooth=R<48?.125:R<100?.25:R<200?.5:1;
    const chip=drill?.367:Math.min(R*.038,1.97);
    cells+=cleave(b,g[3],seed,g[0],g[1],g[2],pitch,tooth,chip,keep,cut);
    continue;
   }
   if(n<=step){
    const effective=R+rough*scar(cx,cy,cz,seed);
    if(u*u+v*v+t*t<effective*effective){cut.push(b);cells+=w*h*d;}else keep.push(b);
    continue;
   }
   // Coarse divides are snapped to a power-of-two cell pitch, so the
   // edge on a neighbouring sheet is identical at the same cut.
   const s=n>=step*4?step:1;
   let at=Math.round((b[axis]+n*.5)/s)*s;
   if(at<=b[axis]||at>=b[axis+3])at=b[axis]+Math.max(.125,Math.floor(n*4)*.125);
   // Stock may be shared by other bodies. After its first split
   // both children belong to this walk, so reuse the popped half.
   const q=!resolve&&b.length===7?[b[0],b[1],b[2],b[3],b[4],b[5],b[6]]:b.slice();
   const l=b===stock?b.slice():b;
   l[axis+3]=at;q[axis]=at;
   stack.push(q,l);
  }
 }
 if(!cells)return {keep:runs,cut,cells};
 if(job&&!finish){
  job.capture(runs.length,cells,keep,cut);job.phase=1;
  job.compress=job.keep.length>28;job.connect=resolve&&job.cut.length>160;return null;
 }
 return {keep:keep.length>28?merge(keep):keep,cut:resolve&&cut.length>160?seams(cut):cut,cells};
}
