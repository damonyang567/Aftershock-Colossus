import {Pages} from './pages.js';
// Patches in pages of rows. A patch that changes writes its own pages and
// no other's. A row nobody has is zeros, and no shader draws it.
export const leaf=32;
// A transfer costs about what 16 KB in it cost. A clean gap up to that
// long goes along with its two neighbours.
const gap=4096;
// A single replacement can use every page. Widen its local offsets
// on growth, without changing the physical page numbers or old edits.
const offsets=n=>n>65536?new Uint32Array(n):new Uint16Array(n);
const nobody={src:new Uint32Array(4),length:0};
export class Arena{
 // 'table' is the GPU's buffer, an array of no length. 'most' is in rows.
 // The words stand here as they came, with the patch they are of: they
 // are laid in pages as they leave for the GPU and not a second time.
 constructor(table,most,span=leaf,growTo=most){
  // A pane patch often has just one window. Reserve a short page
  // for those so padding cannot crowd real windows out of the city.
  this.span=span;this.words=4*span;this.table=table;this.map=new Map();
  this.room=new Pages(Math.ceil(most/span));this.most=this.room.owner.length*span;
  // Which of its patch's pages each one is, and which differ from the GPU's.
  this.place=offsets(this.room.owner.length);this.stale=new Uint8Array(this.room.owner.length);
  this.growTo=growTo;this.waiting=null;this.overflow=false;this.clean();
 }
 clean(){this.first=Infinity;this.last=-1;this.dirty=false;}
 // Every row up to here may be one to draw.
 get count(){return this.room.end*this.span;}
 fits(n){return Math.ceil(n/this.span)<=this.room.left;}
 // Grow only the page directory. No resident patch moves, even if an
 // outstanding upload includes holes or edits to a partly used page.
 // The GPU table still ends at the last occupied row.
 reserve(n,limit){
  const room=this.room,pages=Math.ceil(n/this.span);
  if(pages<=room.left)return true;
  const used=room.owner.length-room.left,need=used+pages;
  const size=Math.min(Math.floor(limit/this.span),Math.max(need,room.owner.length*2));
  if(size<need)return false;
  const owner=new Int32Array(size),place=offsets(size),stale=new Uint8Array(size);
  owner.set(room.owner);owner.fill(-1,room.owner.length);
  place.set(this.place);stale.set(this.stale);
  room.owner=owner;room.left=size-used;
  this.place=place;this.stale=stale;this.most=size*this.span;
  return true;
 }
 touch(page){
  this.stale[page]=1;this.dirty=true;
  if(page<this.first)this.first=page;
  if(page>this.last)this.last=page;
 }
 // 'src' stays here until the patch is put again: nobody writes it after.
 put(id,src){
  let row=this.map.get(id),n=src?src.length/4:0;
  if(!row){
   if(!n){
    if(this.waiting?.delete(id)&&!this.waiting.size){this.waiting=null;this.overflow=false;}
    return;
   }
   row={pages:[],length:0,src:nobody.src};this.map.set(id,row);
  }
  const {pages,src:old}=row,{room,words,span}=this;
  let most=(pages.length+room.left)*span;
  if(n>most&&this.most<this.growTo){
   // Reserve only the difference. The patch keeps its existing pages.
   const more=Math.min(n-most,this.growTo-this.most);
   if(this.reserve(room.left*span+more,this.growTo))most=(pages.length+room.left)*span;
  }
  if(n>most){
   // A replacement may arrive before the packet frees the old pieces.
   // Keep only the newest unabridged patch, including one with no room
   // for even its first page. A later deletion cancels it as well.
   (this.waiting??=new Map()).set(id,src);
   n=most;this.overflow=true;
  }else if(this.waiting?.delete(id)&&!this.waiting.size){
   this.waiting=null;this.overflow=false;
  }
  const need=Math.ceil(n/this.span),had=4*row.length,now=4*n;
  row.length=n;
  while(pages.length>need){const page=pages.pop();room.free(page);this.touch(page);}
  if(!n){this.map.delete(id);return;}
  const kept=pages.length;
  if(kept<need)room.take(need-kept,id,pages);
  for(let i=0;i<need;i++){
   const page=pages[i];
   if(i<kept){
    let q=i*words;const end=Math.min(q+words,now);
    if(end===Math.min(q+words,had)){
     while(q<end&&old[q]===src[q])q++;
     if(q===end)continue;
    }
   }
   this.place[page]=i;this.touch(page);
  }
  row.src=src;
 }
 // Restore overflowed entries in insertion order after all releases in
 // a packet, before calculating counts or submitting changed pages.
 retry(){
  if(!this.waiting||!this.room.left)return;
  for(const [id,src] of this.waiting){
   if(!this.room.left)break;
   this.put(id,src);
  }
 }
 // What lies above the gaps goes down into them, so that the table is no
 // longer behind a round than what is in it.
 close(){
  const {room,place}=this,used=room.owner.length-room.left;
  if(room.end===used)return;
  for(const [id,row] of this.map)for(let i=0;i<row.pages.length;i++){
   const from=row.pages[i];
   if(from<used)continue;
   const [to]=room.take(1,id);
   room.free(from);row.pages[i]=to;
   place[to]=i;this.touch(to);this.touch(from);
  }
 }
 // The rows from 'lo' up to 'hi': visit(row, its words, where in them),
 // and a row nobody has as zeros.
 each(lo,hi,visit){
  const {span,room,place}=this;
  for(let i=lo;i<hi;){
   const page=Math.floor(i/span),end=Math.min(hi,(page+1)*span),owner=room.owner[page];
   const row=owner<0?nobody:this.map.get(owner),from=place[page]*span-page*span;
   for(;i<end;i++)if(i+from<row.length)visit(i,row.src,4*(i+from));else visit(i,nobody.src,0);
  }
 }
 // The rows changed since the last upload: visit(first, behind the last).
 changes(visit){
  const end=Math.min(this.last+1,this.room.end);
  for(let a=this.first,b;a<end;a=b+1){
   for(b=a;b<end&&this.stale[b];)b++;
   if(b>a)visit(a*this.span,b*this.span);
  }
 }
 upload(){
  if(!this.dirty)return;
  const {stale,first,last,words,room,place}=this,far=gap/words;
  let limit=Infinity;
  for(let a=first,b;a<=last;a=b){
   b=a+1;
   for(let k=b;k<=last&&k-b<=far;k++)if(stale[k])b=k+1;
   // Keep the same page runs if a staging copy will not fit.
   // Only retry allocation. A submitted page can never be sent twice.
   const endPage=b;
   while(a<endPage){
    b=Math.min(endPage,a+limit);
    let out;
    try{out=new Uint32Array((b-a)*words);}
    catch(error){
     // When even a normal 16 KiB batch cannot be staged, try
     // one 4 KiB transfer. Keep the usual gap between runs intact.
     if(!(error instanceof RangeError)||(b-a)*words<=1024||b-a<=1)throw error;
     limit=Math.max(1,Math.floor(1024/words),Math.ceil((b-a)/4));continue;
    }
    for(let page=a,q=0;page<b;page++,q+=words){
     const owner=room.owner[page];if(owner<0)continue;
     // As far as the next page that is not this patch's next.
     const {src,length}=this.map.get(owner),p=place[page]*words;
     while(page+1<b&&room.owner[page+1]===owner&&place[page+1]===place[page]+1){page++;q+=words;}
     const end=Math.min(4*length,(place[page]+1)*words);
     out.set(p||end<src.length?src.subarray(p,end):src,q+words-(place[page]+1)*words+p);
    }
    gpu.writeBuffer(this.table,a*words,out.length,out);
    a=b;
   }
   while(b<=last&&!stale[b])b++;
  }
  stale.fill(0,first,last+1);this.clean();
 }
}
