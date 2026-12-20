// The settled bed in the order the display draws it. The worker, film and
// contact map continue to use every original slot in its original order.
// A draw is a contiguous span with conservative bounds shared by all cameras.
import {piles} from './piles.js';
import {Draws} from './draws.js';
import {Mirror} from './mirror.js';
const cutoff=4096,levels=32,chunk=12288;
const bankKey=a=>((a>>>6)&15)|((a>>>12)&240);
export class Rubble{
 constructor(table,most,show){
  const count=levels*256;
  this.rows=new Mirror(table,new Uint32Array(3*most));
  // Even a sheared, raised spall extends less than a metre sideways.
  this.draws=new Draws(show,'scree',2,-10);this.last=0;this.sorted=false;
  this.prefix=[];
  // Ranges in each 16 m tile, before small draws are merged.
  // Prefix chunks and their runs survive a partial update together.
  this.sections=[];this.sectionPrefix=[0];this.span=0;
  this.roofs=new Uint32Array(256);this.lastSpan=new Int32Array(256);
  this.piles=piles(this,chunk,count);
  if(this.piles)return;
  this.count=new Uint32Array(count);this.head=new Uint32Array(count);
  this.ceiling=new Uint32Array(count);this.reverse=new Uint32Array(most);
  this.ranks=new Uint16Array(most);
  this.border=new Uint16Array(1024*1024+2052);
 }
 get data(){return this.rows.data;}
 // Adjacent bed samples can emit the exact same side at the same
 // depth. Preserve their original order, even across section edges.
 // A later sample must come after all eight touching predecessors.
 // rank % 256 is the section; another lap delays a conflicting sample.
 beds(src,start,n){
  const grid=this.border,ranks=this.ranks,counts=this.count,top=this.ceiling;
  grid.fill(0);let last=0;
  for(let i=start*3,j=start;j<n;i+=3,j++){
   const a=src[i],site=(a&1048575)+1025,k=bankKey(a);
   const rank=k+((grid[site]-k+255)&~255);
   if(rank>=counts.length)return -1;
   if(rank>last)last=rank;
   ranks[j]=rank;counts[rank]++;
   const y=src[i+1]>>>16;if(y>top[rank])top[rank]=y;
   // In the first lap this affects only the west/north seam.
   // Elsewhere this section already precedes every neighbour.
   if(rank<256&&(a&63)!==0&&(a&64512)!==0)continue;
   for(let p=site-1024;p<=site+1024;p+=1024){
    if(grid[p-1]<rank)grid[p-1]=rank;
    if(grid[p]<rank)grid[p]=rank;
    if(grid[p+1]<rank)grid[p+1]=rank;
   }
  }
  return last;
 }
 section(key,start,n,y){
  const i=this.span++;
  const s=this.sections[i]||(this.sections[i]={});
  s.key=key;s.start=start;s.end=start+n;
  // The retained prefix may rise within a four-metre height band.
  s.high=(y+2047)&~2047;
  this.linkSection(s,i);
 }
 linkSection(s,i){
  const key=s.key;
  s.prev=this.lastSpan[key];this.lastSpan[key]=i;
  if(s.high>this.roofs[key])this.roofs[key]=s.high;
 }
 arrange(last,start=0,slot=0){
  const counts=this.count,top=this.ceiling,head=this.head;
  for(let k=0;k<=last;){
   const n=counts[k];
   if(!n){k++;continue;}
   let l=k&15,r=l,b=(k>>>4)&15,f=b,y=top[k],end=k+1;
   let size=n;head[k]=start;
   this.section(k&255,start,n,y);
   // Merge consecutive wisps into one draw without changing order.
   if(n<256){
    while(end<=last&&size<512&&counts[end]<256){
     if(counts[end]){
      const x=end&15,z=(end>>>4)&15;
      l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,z);f=Math.max(f,z);
      this.section(end&255,start+size,counts[end],top[end]);
      y=Math.max(y,top[end]);head[end]=start+size;
      size+=counts[end];
     }
     end++;
    }
   }
   this.draws.range(slot++,start,size,l,r,b,f,Math.ceil(y/2048)*4-6,0);
   start+=size;k=end;
  }
  return slot;
 }
 // The stable part of a pile should not be sorted again when its
 // advancing toe changes. Keep complete source chunks only while
 // every horizontal address still matches, including across rewind.
 lay(src,n){
  const {rows,prefix:marks}=this,dst=rows.data,map=this.reverse;
  let begin=0,slot=0,kept=0;
  if(n>=chunk){
   keep:while(kept<marks.length&&begin+chunk<=n){
    const end=begin+chunk;
    for(let j=begin,i=j*3;j<end;j++,i+=3){
     // The reversible journal changes its previous view in place.
     // Compare with the displayed row, which still holds its old words.
     const p=map[j],at=3*p,a=src[i],b=src[i+1],c=src[i+2],old=dst[at+1];
     if(dst[at]===a&&old===b&&dst[at+2]===c)continue;
     if(((a^dst[at])&1048575)!==0||(b>>>16)>(((old>>>16)+2047)&~2047))break keep;
     dst[at]=a;dst[at+1]=b;dst[at+2]=c;rows.mark(at,3);
    }
    begin=end;slot=marks[kept++];
   }
  }
  marks.length=kept;this.span=this.sectionPrefix[kept];
  this.lastSpan.fill(-1);this.roofs.fill(0);this.scattered=false;
  for(let i=0;i<this.span;i++){
   const s=this.sections[i];if(s.key<0)this.scattered=true;else this.linkSection(s,i);
  }
  this.sorted=n>=cutoff;
  while(begin<n){
   const end=Math.min(n,begin+chunk);
   const p=this.piles;
   let last=-1;
   if(this.sorted&&p){
    p.input.set(src.subarray(3*begin,3*end));
    last=p.core.group(end-begin);
   }else{
    this.count.fill(0);this.ceiling.fill(0);
    if(this.sorted)last=this.beds(src,begin,end);
   }
   if(last<0){
    this.scattered=true;
    this.sections[this.span++]={key:-1,start:begin,end};
    this.draws.range(slot++,begin,end-begin,0,15,0,15,244,0);
    rows.put(src,3*begin,3*begin,3*(end-begin));
    for(let j=begin;j<end;j++)map[j]=j;
   }else if(p){
    slot=this.arrange(last,begin,slot);
    p.core.scatter(begin,end-begin);
    rows.put(p.output,0,3*begin,3*(end-begin));
   }else{
    slot=this.arrange(last,begin,slot);
    const ranks=this.ranks,head=this.head;
    for(let i=begin*3,j=begin;j<end;i+=3,j++){
     const p=head[ranks[j]]++;
     map[j]=p;rows.put(src,i,3*p,3);
    }
   }
   if(end-begin===chunk){marks.push(slot);this.sectionPrefix[marks.length]=this.span;}
   begin=end;
  }
  this.last=n;this.draws.finish(slot);
 }
 upload(){this.rows.upload();}
}
