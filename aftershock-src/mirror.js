import {send} from './send.js';
// What the GPU holds of one table, word for word. What is put here is
// compared with what lies there, and the next upload hands over the pages
// that differ and no other: what rests costs no byte.
const page=128;
// A transfer costs about what 16 KB in it cost. A clean gap up to that
// long goes along with its two neighbours.
const gap=4096/page;
export class Mirror{
 // 'table' is an array of no length, see send.js.
 constructor(table,data){
  this.table=table;this.hold(data);this.clean();
 }
 // The words kept here: an array at least as long as the one before it.
 hold(data){
  const stale=new Uint8Array(Math.ceil(data.length/page));
  if(this.stale)stale.set(this.stale);
  this.data=data;this.words=new Uint32Array(data.buffer,data.byteOffset,data.length);this.stale=stale;
  this.flags=null;
 }
 clean(){this.first=Infinity;this.last=-1;this.dirty=false;}
 touch(k){
  this.stale[k]=1;this.dirty=true;
  if(k<this.first)this.first=k;
  if(k>this.last)this.last=k;
 }
 // For who writes 'data' itself.
 mark(at,n){for(let k=at>>>7,end=at+n-1>>>7;k<=end;k++)this.touch(k);}
 // 'src' is words, of floats too: one kind of array, compared bit for bit.
 large(src,from,at,n){
  const out=this.words,end=at+n,d=from-at;
  // Check the same pages, but copy their contents in one pass when
  // a collapse moves a large group of bodies together.
  let first=end,last=at;
  for(let q=at;q<end;){
   const k=q>>>7,stop=Math.min(end,(k+1)*page);
   while(q+3<stop&&out[q]===src[q+d]&&out[q+1]===src[q+1+d]&&
    out[q+2]===src[q+2+d]&&out[q+3]===src[q+3+d])q+=4;
   while(q<stop&&out[q]===src[q+d])q++;
   if(q===stop)continue;
   this.touch(k);
   if(q<first)first=q;
   last=stop;q=stop;
  }
  if(last>first)out.set(src.subarray(first+d,last+d),first);
 }
 put(src,from,at,n){
  if(n>=1024&&src instanceof Uint32Array&&src.buffer!==this.words.buffer&&
     from>=0&&at>=0&&from+n<=src.length&&at+n<=this.words.length)return this.large(src,from,at,n);
  const out=this.words,end=at+n,d=from-at;
  for(let q=at;q<end;){
   const k=q>>>7,stop=Math.min(end,(k+1)*page);
   while(q<stop&&out[q]===src[q+d])q++;
   if(q===stop)continue;
   this.touch(k);
   for(;q<stop;q++)out[q]=src[q+d];
  }
 }
 // The words changed since the last upload, for those who keep something
 // of their own for each.
 changes(visit){
  for(let a=this.first,b;a<=this.last;a=b+1){
   for(b=a;b<=this.last&&this.stale[b];)b++;
   if(b>a)visit(a*page,b*page);
  }
 }
 // What differs, in the runs that go over at once: visit(from, behind).
 spans(visit,sparse=false){
  if(!this.dirty)return;
  const {data,stale,first,last}=this;
  for(let a=first,b;a<=last;a=b){
   b=a+1;
   for(let k=b;k<=last&&k-b<=gap;k++)if(stale[k])b=k+1;
   visit(a*page,Math.min(b*page,data.length));
   // Pose history banks can be thousands of clean pages apart. The
   // coalescing loop already checked through b+gap. Skip 16 zero flags
   // at a time, then find the exact next page in the first nonempty group.
   if(sparse&&last-b>128){
    const flags=this.flags??=new Uint32Array(stale.buffer,0,stale.length>>>2);
    let i=(b+gap)>>>2;
    while(i+4<=(last>>>2)&&!(flags[i]|flags[i+1]|flags[i+2]|flags[i+3]))i+=4;
    b=i*4;
   }
   while(b<=last&&!stale[b])b++;
  }
  stale.fill(0,first,last+1);this.clean();
 }
 upload(sparse=false){this.spans((lo,hi)=>send(this.table,this.data,lo,hi-lo),sparse);}
 // The same for another thread, which holds the table: 'at' says where
 // each run begins and how long it is, 'words' has them one after another.
 pack(){
  const at=[];let n=0;
  this.spans((lo,hi)=>{at.push(lo,hi-lo);n+=hi-lo;});
  if(!n)return null;
  const words=new Uint32Array(n);
  for(let i=0,to=0;i<at.length;to+=at[i+1],i+=2)words.set(this.words.subarray(at[i],at[i]+at[i+1]),to);
  return {at,words};
 }
}
