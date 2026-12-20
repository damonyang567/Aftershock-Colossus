// Smooth volume surfaces for terrain, scanned assets and cast parts.
// One shared vertex per boundary cell, one quad per air crossing. The
// three positive edges of every cell own their own crossings, so the
// same edge cannot be emitted twice. A hollow solid gets an inside too.
import {decodeRun,U} from './runs.js';
const limit=1048576;
const nets=new Float32Array(256*3);
for(let word=1;word<255;word++){
 let x=0,y=0,z=0,count=0;
 for(let i=0;i<8;i++)for(let bit=1;bit<8;bit*=2){
  if(i&bit||((word>>i)^(word>>(i|bit)))%2===0)continue;
  const j=i|bit;
  x+=(i&1)+(j&1);y+=((i>>1)&1)+((j>>1)&1);z+=(i>>2)+(j>>2);count+=2;
 }
 nets[word*3]=x/count;nets[word*3+1]=y/count;nets[word*3+2]=z/count;
}
let field=new Uint32Array(0),cross=new Uint32Array(0),coords=new Float32Array(0);
let sums=new Float32Array(0),faces=new Uint32Array(0);
let occupied=new Uint32Array(0);
function aligned(bits,p){
 const k=p>>>5,t=p&31;
 return t?(bits[k]>>>t)|(bits[k+1]<<(32-t)):bits[k];
}
function carry(bits,p){return (bits[(p>>>5)+1]>>>(p&31))&1;}
function paint(plane,l,L,key){
 const first=plane+(l>>>5),last=plane+((L-1)>>>5),left=-1<<(l&31),right=-1>>>(-L&31);
 if(key){
  if(first===last)occupied[first]|=left&right;
  else{
   occupied[first]|=left;occupied[last]|=right;
   if(last-first>1)occupied.fill(-1,first+1,last);
  }
 }else if(first===last)occupied[first]&=~(left&right);
 else{
  occupied[first]&=~left;occupied[last]&=~right;
  if(last-first>1)occupied.fill(0,first+1,last);
 }
}
function reserve(a,k,keep=false){
 if(k<=a.length)return a;
 const out=new a.constructor(Math.max(k,Math.min(16777216,a.length*2)));
 if(keep)out.set(a);
 return out;
}
// Per-session copies of the last occupancy, positions and quads. A
// cell address is local to one part, one rest-space grid and one pitch.
// The view owns its transfer buffers, never a copy held here.
export class SurfaceMemory{
 constructor(){this.entries=new Map();this.bytes=0;this.limit=16*1024*1024;}
 take(id){
  const prev=this.entries.get(id);
  if(prev){this.bytes-=prev.size;this.entries.delete(id);}
  return prev;
 }
 put(id,entry){
  if(entry.size>this.limit)return;
  while(this.bytes+entry.size>this.limit)this.take(this.entries.keys().next().value);
  this.entries.set(id,entry);this.bytes+=entry.size;
 }
 save(id,shape,rows,words,points,draw,quads){
  const size=4*words+rows.byteLength+points.byteLength+(draw?draw.byteLength+quads.byteLength:0);
  if(size>this.limit||points.byteLength<8192)return;
  this.put(id,{...shape,rows,bits:occupied.slice(0,words),points:points.slice(),draw,quads:draw?quads.slice():null,size});
 }
}
// A corner changed by the cut can move its incident vertices. Every
// smoothing sweep reaches one edge farther, and a normal uses a quad.
// Keep another complete neighbourhood for exactly those calculations.
function changed(prev,shape,words,slice,passes,planes){
 if(!prev||prev.X!==shape.X||prev.Y!==shape.Y||prev.Z!==shape.Z||prev.w!==shape.w||
    prev.h!==shape.h||prev.d!==shape.d||prev.step!==shape.step||prev.passes!==passes)return null;
 const {w,h,d}=shape;
 let x=w,y=h,z=d,X=-1,Y=-1,Z=-1;
 for(let i=0;i<words;i++){
  let bits=occupied[i]^prev.bits[i];
  if(planes>1)bits|=occupied[words+i]^prev.bits[words+i];
  if(planes>2)bits|=occupied[2*words+i]^prev.bits[2*words+i];
  if(!bits)continue;
  while(bits){
   const index=i*32+31-Math.clz32(bits&-bits);bits&=bits-1;
   const b=index/slice|0,row=index-b*slice,k=row/w|0,j=row-k*w;
   x=Math.min(x,j);X=Math.max(X,j);y=Math.min(y,b);Y=Math.max(Y,b);z=Math.min(z,k);Z=Math.max(Z,k);
  }
  if((X-x)*(Y-y)*(Z-z)>w*h*d*.55)return null;
 }
 const edge=Math.max(0,Math.ceil(passes))+2;
 if(X<0)return {prev,x:w,X:-1,y:h,Y:-1,z:d,Z:-1,edge:0,work:[],replace:[]};
 // Fall back to a full pass on large edits. Cap the two temporary
 // four-integer spans per affected row even on very thin assets.
 if((X-x+2*edge)*(Y-y+2*edge)*(Z-z+2*edge)>w*h*d*.65||
    (Y-y+4*edge+1)*(Z-z+4*edge+1)>65536)return null;
 return {prev,x:x-edge,X:X+edge,y:y-edge,Y:Y+edge,z:z-edge,Z:Z+edge,edge,work:[],replace:[]};
}
// Outside the changed rows the same vertices and incident faces survive.
// Each endpoint belongs to this row or one of the three predecessor
// rows. Their base offsets can shift independently after a local cut.
function copyFaces(prev,rows,q,width,z,at){
 const old=prev.rows,ends=prev.draw,src=prev.quads;
 let i=ends[q],end=ends[q+1];if(i===end)return at;
 if(at+end-i>faces.length)faces=reserve(faces,at+end-i,true);
 const a=old[q]>>>2,b=z?old[q-1]>>>2:a;
 const c=q>=width?old[q-width]>>>2:b;
 const X=(rows[q]>>>2)-a,Z=z?(rows[q-1]>>>2)-b:X;
 const Y=q>=width?(rows[q-width]>>>2)-c:Z;
 const D=z&&q>=width?(rows[q-width-1]-old[q-width-1])>>2:Y;
 if(X===Z&&X===Y&&X===D){
  for(;i<end;i++)faces[at++]=src[i]+X;
 }else for(;i<end;i++){
  const v=src[i],slot=v&1048575;
  faces[at++]=v+(slot>=a?X:slot>=b?Z:slot>=c?Y:D);
 }
 return at;
}
function fair(n,weight,work){
 const src=coords,tot=sums=reserve(sums,n);
 tot.fill(0,0,n);
 // Add the two edges incident on each corner. Manifold edges are
 // counted twice on both ends, including around a drilled passage.
 for(let i=0;i<work.length;i+=4)for(let k=work[i+2],end=work[i+3];k<end;k+=4)for(let j=0;j<4;j++){
  const a=(faces[k+j]&1048575)*4,b=(faces[k+((j+1)&3)]&1048575)*4;
  tot[a]+=src[b];tot[a+1]+=src[b+1];tot[a+2]+=src[b+2];tot[a+3]++;
  tot[b]+=src[a];tot[b+1]+=src[a+1];tot[b+2]+=src[a+2];tot[b+3]++;
 }
 for(let p=0;p<work.length;p+=4)for(let i=work[p],end=work[p+1];i<end;i+=4){
  const k=weight/Math.max(1,tot[i+3]);
  for(let j=i;j<i+3;j++)src[j]=src[j]*(1-weight)+tot[j]*k;
 }
}
function finish(n,f,passes,plan){
 const work=plan?plan.work:[0,n,0,f];
 for(let i=0;i<passes;i++)fair(n,.51,work);
 const p=coords,t=sums=reserve(sums,n);t.fill(0,0,n);
 for(let q=0;q<work.length;q+=4)for(let i=work[q+2],end=work[q+3];i<end;i+=4){
  const a=(faces[i]&1048575)*4,b=(faces[i+1]&1048575)*4,c=(faces[i+2]&1048575)*4,d=(faces[i+3]&1048575)*4;
  const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];
  const u=p[d]-p[b],v=p[d+1]-p[b+1],w=p[d+2]-p[b+2];
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
  for(let j=i;j<i+4;j++){
   const k=(faces[j]&1048575)*4;
   t[k]+=X;t[k+1]+=Y;t[k+2]+=Z;
  }
 }
 const points=new Float32Array(n),bits=new Uint32Array(points.buffer);
 const ranges=plan?plan.replace:[0,n,0,0],old=plan&&plan.prev.points;
 let from=0,to=0;
 for(let r=0;r<ranges.length;r+=4){
  const start=ranges[r],end=ranges[r+1];
  if(start>to)points.set(old.subarray(from,ranges[r+2]),to);
  for(let i=start;i<end;i+=4){
   points[i]=p[i];points[i+1]=p[i+1];points[i+2]=p[i+2];
   const x=t[i],y=t[i+1],z=t[i+2],q=127/Math.sqrt(x*x+y*y+z*z+1e-34);
   bits[i+3]=(Math.round(x*q)&255)|(Math.round(y*q)&255)<<8|(Math.round(z*q)&255)<<16;
  }
  from=ranges[r+3];to=end;
 }
 if(to<n)points.set(old.subarray(from),to);
 return {points,quads:faces.slice(0,f)};
}
export function skin(raw,pitch,passes=2,cache=null,id=0){
 const priorShape=cache&&cache.take(id);
 if(!raw.length||!(pitch>0))return null;
 const lo=[32768,32768,32768],hi=[-32768,-32768,-32768];
 let uniform=raw[3],palette=cache&&raw[3]?[raw[3]]:null;
 for(let i=0;i<raw.length;i+=4){
  const a=decodeRun(raw,i),m=raw[i+3];
  if(uniform!==m)uniform=0;
  if(palette&&m!==palette[0]&&!palette.includes(m)){
   if(!m||palette.length>=4)palette=null;else palette.push(m);
  }
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[k]);hi[k]=Math.max(hi[k],a[k+3]);}
 }
 // Grid origin and sample centres are fixed in rest space. A cut at
 // one end never slides the whole asset by a fraction of a voxel.
 const step=Math.max(.125,Math.round(pitch*U*8)/8);
 const [X,Y,Z]=lo.map(v=>Math.floor(v/step)-1);
 const w=Math.ceil(hi[0]/step)-X+1,h=Math.ceil(hi[1]/step)-Y+1,d=Math.ceil(hi[2]/step)-Z+1;
 const slice=w*d,size=slice*h;
 if(size>16777216)return null;
 // Pack the whole volume. Even a one-cell-wide tube uses at most
 // one bit per sample and material plane, with one guard word.
 const words=(size+31)>>>5;
 // Two extra bit planes can preserve up to four exact material,
 // owner and wear codes. A different palette still gets fresh faces.
 if(palette)palette.sort((a,b)=>a-b);
 const planes=palette?palette.length>2?3:palette.length:1;
 const packed=planes>1;
 const matching=palette&&priorShape&&priorShape.draw&&palette.length===priorShape.palette.length&&
  palette.every((key,i)=>priorShape.palette[i]===key);
 const capacity=words*planes+1;
 if(capacity>occupied.length)occupied=new Uint32Array(Math.max(capacity,Math.min(3*524288+1,occupied.length*2)));
 occupied.fill(0,0,capacity);
 if(!uniform&&!packed)field=reserve(field,size);
 cross=reserve(cross,slice*2);
 const r=field,idx=cross;
 const shade=new Uint32Array(raw.length);let count=0;
 for(let i=0;i<raw.length;i+=4){
  const a=decodeRun(raw,i),key=raw[i+3];
  const u=a[3]-a[0],v=a[4]-a[1],t=a[5]-a[2];
  if(Math.max(u*v,u*t,v*t)>=62){shade[count++]=raw[i];shade[count++]=raw[i+1];shade[count++]=raw[i+2];shade[count++]=key;}
  const l=Math.ceil(a[0]/step-.5)-X,L=Math.ceil(a[3]/step-.5)-X;
  const b=Math.ceil(a[1]/step-.5)-Y,B=Math.ceil(a[4]/step-.5)-Y;
  const k=Math.ceil(a[2]/step-.5)-Z,K=Math.ceil(a[5]/step-.5)-Z;
  if(L<=l)continue;
  const tag=packed?palette.indexOf(key):0;
  for(let y=b;y<B;y++)for(let z=k;z<K;z++){
   const off=y*slice+z*w;
   paint(0,off+l,off+L,key);
   if(uniform)continue;
   if(packed){
    paint(words,off+l,off+L,tag&1);
    if(planes>2)paint(2*words,off+l,off+L,tag&2);
    continue;
   }
   if(L-l<=16){for(let j=off+l;j<off+L;j++)r[j]=key;}
   else r.fill(key,off+l,off+L);
  }
 }
 const shape={X,Y,Z,w,h,d,step,passes,palette};
 const countRows=(h-1)*(d-1)+1;
 const keep=cache&&4*(planes*words+countRows*(palette?2:1))<cache.limit;
 const plan=keep?changed(priorShape,shape,words,slice,passes,matching?planes:1):null;
 const reuse=plan&&matching;
 // Edits finer than a sample can change exact collision and shadow runs
 // without affecting a single corner of the visible surface.
 if(reuse&&plan.X<0){
  cache.put(id,priorShape);
  return {points:priorShape.points.slice(),quads:priorShape.quads.slice(),lo,hi,
   other:new Uint32Array(0),shade:shade.slice(0,count)};
 }
 const rows=keep?new Uint32Array(countRows):null;
 const draw=keep&&palette?new Uint32Array(countRows):null;
 function sample(position){
  const i=position>>>5,bit=position&31;
  const a=(occupied[words+i]>>>bit)&1;
  return palette[planes>2?a|(((occupied[2*words+i]>>>bit)&1)<<1):a];
 }
 let n=0,f=0;
 const initial=Math.min(4*limit,Math.max(1024,8*w*d));
 coords=reserve(coords,initial);faces=reserve(faces,initial);
 const metres=step/U;
 function face(a,b,c,d,axis,A,B){
  if(f+4>faces.length)faces=reserve(faces,f+4,true);
  const m=A||B,id=(m>>>8)&8191;
  const hdr=(m&127)|((axis*2+(A?1:0))<<7)|((id>>12)<<11);
  faces[f++]=a|(hdr<<20);faces[f++]=(A?b:d)|((id&4095)<<20);
  faces[f++]=c|((m>>>21)<<20);faces[f++]=(A?d:b)|2147483648;
 }
 // Four rows of occupied samples describe a strip of 32 cells.
 // Reject a whole word of interior or empty cells together, then
 // visit only its boundary bits in the original X order.
 const occ=occupied;
 for(let y=0;y<h-1;y++){
  const base=(y&1)*slice,prior=slice-base;
  for(let z=0;z<d-1;z++){
   const row=y*slice+z*w,q=y*(d-1)+z,head=n;
   if(rows)rows[q]=n;
   if(draw)draw[q]=f;
   const near=plan&&y>=plan.y-plan.edge-1&&y<=plan.Y+plan.edge&&z>=plan.z-plan.edge-1&&z<=plan.Z+plan.edge;
   const work=near&&y>=plan.y-plan.edge&&z>=plan.z-plan.edge;
   const local=work&&y>=plan.y&&y<=plan.Y&&z>=plan.z&&z<=plan.Z;
   if(reuse&&!near){
    n+=priorShape.rows[q+1]-priorShape.rows[q];
    f=copyFaces(priorShape,rows,q,d-1,z,f);
    if(n>=4*limit||f+12>4*limit)return skin(raw,pitch,passes);
    continue;
   }
   let first=-1,begin=0,last=0,stop=0,l=head,right=head;
   for(let word=0;word<w-1;word+=32){
    const start=row+word,a=aligned(occ,start),b=aligned(occ,start+slice),c=aligned(occ,start+w),e=aligned(occ,start+slice+w);
    const A=carry(occ,start),B=carry(occ,start+slice),C=carry(occ,start+w),E=carry(occ,start+slice+w);
    const any=a|b|c|e,all=a&b&c&e;
    let band=(any|(any>>>1)|((A|B|C|E)<<31))&~(all&((all>>>1)|((A&B&C&E)<<31)));
    if(word+32>w-1)band&=-1>>>(word+33-w);
    while(band){
     const bit=31-Math.clz32(band&-band),x=word+bit;band&=band-1;
     let mask=((a>>>bit)&3)|(((b>>>bit)&3)<<2)|(((c>>>bit)&3)<<4)|(((e>>>bit)&3)<<6);
     if(bit===31)mask|=((A&1)<<1)|((B&1)<<3)|((C&1)<<5)|((E&1)<<7);
     const active=work&&x>=plan.x-plan.edge&&x<=plan.X+plan.edge;
     if(active&&first<0){first=n;begin=f;}
     if(local){
      if(x<plan.x)l=n+4;
      if(x<=plan.X)right=n+4;
     }
     const at=row+x,j=at+1;
     if(n>=4*limit||f+12>4*limit)return null;
     if(n+4>coords.length)coords=reserve(coords,n+4,true);
     const o=z*w+x,k=base+o,p=prior+o;
     const slot=n/4;idx[k]=slot;
     if(!plan||near&&x>=plan.x-plan.edge-1&&x<=plan.X+plan.edge){
      coords[n++]=(X+x+.5+nets[mask*3])*metres;
      coords[n++]=(Y+y+.5+nets[mask*3+1])*metres;
      coords[n++]=(Z+z+.5+nets[mask*3+2])*metres;
      coords[n++]=0;
     }else n+=4;
     if(reuse&&!work)continue;
     const m=mask&1?uniform||(packed?sample(at):r[at]):0;
     if((mask^(mask>>1))&1)face(slot,idx[p],idx[p-w],idx[k-w],0,m,m||uniform||(packed?sample(j):r[j]));
     if((mask^(mask>>2))&1)face(slot,idx[k-w],idx[k-w-1],idx[k-1],1,m,m||uniform||(packed?sample(at+slice):r[at+slice]));
     if((mask^(mask>>4))&1)face(slot,idx[k-1],idx[p-1],idx[p],2,m,m||uniform||(packed?sample(at+w):r[at+w]));
     if(active){last=n;stop=f;}
    }
   }
   if(reuse&&!work){
    f=copyFaces(priorShape,rows,q,d-1,z,f);
    if(f+12>4*limit)return skin(raw,pitch,passes);
   }
   if(first>=0)plan.work.push(first,last,begin,stop);
   if(local){
    const old=plan.prev.rows;
    plan.replace.push(l,right,old[q]+l-head,old[q+1]-(n-right));
   }
  }
 }
 if(!n||!f)return null;
 const mesh=finish(n,f,passes,plan);
 if(rows){
  rows[rows.length-1]=n;if(draw)draw[draw.length-1]=f;
  cache.save(id,shape,rows,words*planes,mesh.points,draw,mesh.quads);
 }
 return {...mesh,lo,hi,other:new Uint32Array(0),shade:shade.slice(0,count)};
}
