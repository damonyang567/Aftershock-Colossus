import {drawShelves} from './shelfDraw.js';
import {Refill} from './refill.js';
// The drawing, walking and aiming views all use the same material
// profile that bears heavy pieces in the solver. Shelves can be stacked
// (a landing above a pavement, for example). Keep open space between.
// The whole built district can settle into more than 130,000
// exposed shelves. Leave room for later excavation and redeposition.
// This is the display allocation, not a per-world scratch allocation.
export const BANK_CAP=524288;
export const skim=.044;
// Packet fields are integers. Round ties up by comparing the fraction
// directly, including values one representable number below a tie.
// A zero sign is discarded by the subsequent bit packing.
export function packedRound(v){
 const i=Math.floor(v);return i+ +(v-i>=.5);
}
// Each corner is in [53,203]. Two in base 151 fit comfortably in
// 15 bits. Their spare bits carry the two middle bits of the chip size
// on the largest map. No rounding of slopes or contact heights.
function metroCorners(r,info){
 const a=((r&255)-53)+151*(((r>>>8)&255)-53);
 const b=(((r>>>16)&255)-53)+151*((r>>>24)-53);
 return a|(b<<16)|((info>>>15)&32768)|(info&0x80000000);
}
const packedY=y=>Math.min(65535,Math.max(0,packedRound(y*512)+4096));
const isLive=c=>!c.dead&&c.y-c.bottom>=skim;
// An open boundary has a height too. The surface rolls down to
// its footing between the last supported grains instead of lofting
// a vertical curtain through the four corners of an isolated sample.
const toe=(y,low)=>Math.max(-.39,(low-y)*1.18);
function neighbor(g,p,dx,dz){
 let c=p.page>=0?g.contactMap[p.page+dx+512*dz]:g.piles.get(p.k+dx+8192*dz);
 while(c&&c.y>p.y+.39)c=c.below;
 if(!c||Math.abs(c.y-p.y)>.39||!isLive(c)||c.bottom>p.y-.033||c.y<p.bottom+.033)return toe(p.y,p.bottom);
 return c.y-p.y;
}
// Shared corner samples bridge little changes in depth. At the lip
// of a pile they turn down towards the road, never across open air.
function rim(g,c){
 const e=neighbor(g,c,1,0),w=neighbor(g,c,-1,0),s=neighbor(g,c,0,1),n=neighbor(g,c,0,-1);
 const nw=packedRound((n+w+neighbor(g,c,-1,-1))*64)+128;
 const sw=packedRound((s+w+neighbor(g,c,-1,1))*64)+128;
 const se=packedRound((s+e+neighbor(g,c,1,1))*64)+128;
 const ne=packedRound((n+e+neighbor(g,c,1,-1))*64)+128;
 return nw|sw<<8|se<<16|ne<<24;
}
// Keep the live pile order, but pack only a shelf that changed. Most
// cells in a bank stay still while a small part slides past. A dense
// drawing cache lets an unchanged shelf cost just three word copies.
// Id zero is empty, including at the edge of the quarter-metre grid.
const expand=a=>{const b=new Int32Array(a.length*2);b.set(a);return b;};
// The physical pile and the display share the same stable row numbers.
// Page in 8 m squares as material actually lands. Zero points into an
// empty tile, including when a page has never had any deposits. Store
// outlying fragments by their full key so the edge never wraps around.
export class PileHeads{
 constructor(image){
  this.image=image;this.size=0;this.outside=new Map();
  image.tiles=new Int32Array(32768);this.used=16384+1024;
 }
 get(k){
  const x=(k+4096&8191)-4096,z=(k+4096)>>13;
  if(x< -2048||x>=2048||z< -2048||z>=2048)return this.outside.get(k);
  const a=this.image.tiles;
  const off=a[1024+((x>>5)&127)+((z&4064)<<2)];
  const row=a[off+(x&31)+((z&31)<<5)];
  return row?this.image.items[row]:undefined;
 }
 set(k,c){
  const x=(k+4096&8191)-4096,z=(k+4096)>>13;
  if(x< -2048||x>=2048||z< -2048||z>=2048){
   if(c){if(!this.outside.has(k))this.size++;this.outside.set(k,c);}
   else if(this.outside.delete(k))this.size--;
   return this;
  }
  let a=this.image.tiles;
  const tile=1024+((x>>5)&127)+((z&4064)<<2);
  let off=a[tile];
  if(!off){
   if(!c)return this;
   if(this.used===a.length)a=this.image.tiles=expand(a);
   off=a[tile]=this.used;this.used+=1024;
  }
  const j=off+(x&31)+((z&31)<<5);
  if(!a[j]){if(c)this.size++;}
  else if(!c)this.size--;
  a[j]=c?c.row:0;
  return this;
 }
 delete(k){const n=this.size;this.set(k,null);return n!==this.size;}
 *values(){
  const image=this.image;
  for(let i=0;i<image.used;i++){
   const row=image.order[i];if(row)yield image.items[row];
  }
 }
}
export class BankImage{
 constructor(){
  this.raster=null;this.items=[null];this.free=[];this.edits=new Refill();this.used=0;
  this.order=new Int32Array(1024);
  this.top=new Int32Array(512*896);
  // A row has the three display words, next shelf id and
  // its neighbour page. Page 0 hides a shelf. Page 1 is uncached.
  // Dense grid pages and sparse tile pages follow in rimDirty order.
  this.data=new Int32Array(5*1024);
  this.height=new Float64Array(2*1024);
 }
 insert(c,last){
  const id=this.free.length?this.free.pop():this.items.length;
  const ptr=id*5;
  if(ptr>=this.data.length){
   this.data=expand(this.data);
   const h=new Float64Array(this.height.length*2);h.set(this.height);this.height=h;
  }
  c.row=id;this.items[id]=c;
  this.data[ptr+2]=this.data[ptr+3]=this.data[ptr+4]=0;
  c.column=last?last.column:this.used++;
  if(c.column>=this.order.length)this.order=expand(this.order);
 }
 connect(c,next){
  this.data[c.row*5+3]=next?next.row:0;
 }
 place(c,first,page){
  const id=first?first.row:0;
  this.order[c.column]=id;
  if(page>=0)this.top[page]=id;
 }
 retire(c){
  this.items[c.row]=null;
  this.free.push(c.row);
 }
 // Consolidation only changes the diameter stored in the top six
 // bits. A height or stack change is already scheduled by contour().
 resize(groups,version){
  const data=this.data,mask=this.wide?0xf0000000:0xfc000000;
  for(const b of groups){
   const share=b.share;if(!share)continue;
   const size=Math.min(63,packedRound(b.d*100))<<26;
   for(let i=0;i<share.length;i+=2){
    const c=share[i],p=5*c.row;
    if(this.wide===2){
     if(!data[p+4]||c.dead||c.profile===version||c.packets[c.packets.length-1]!==b)continue;
     data[p]=(data[p]&0x3fffffff)|(size&0xc0000000);
     data[p+4]=(data[p+4]&0x3fffffff)|((size<<2)&0xc0000000);
     continue;
    }
    if(!data[p+4]||(data[p]&mask)===(size&mask)||c.dead||c.profile===version)continue;
    if(c.packets[c.packets.length-1]===b)data[p]=(data[p]&~mask)|(size&mask);
   }
  }
 }
 trim(){
  let n=0;
  for(let i=0;i<this.used;i++){
   const row=this.order[i];if(!row)continue;
   this.order[n]=row;
   for(let c=this.items[row];c;c=c.below)c.column=n;
   n++;
  }
  this.used=n;
 }
 print(g,a){
  this.wide=g.wide||false;
  const data=this.data,h=this.height;
  for(let q=0;q<this.edits.n;q++){
   // Keep ids rather than references here. An excavation between
   // draws can release the shelf and all of its geometry immediately.
   const c=this.items[this.edits.at[q]];if(!c)continue;
   const id=c.row,ptr=id*5;
   h[id*2]=c.y;h[id*2+1]=c.bottom;
   if(!isLive(c)){data[ptr+4]=0;continue;}
   const j=Math.round(c.k/8192),i=c.k-j*8192;
   if(g.wide===2?i< -2048||i>=2048||j< -2048||j>=2048:g.wide?i< -1024||i>=1024||j< -1024||j>=1024:i< -512||i>=512||j< -704||j>=320){data[ptr+4]=0;continue;}
   const t=c.packets[c.packets.length-1];
   const size=t?Math.min(63,packedRound(t.d*100)):0;
   // The bay covers 512 m square. The low bit of each quarter-metre
   // address goes in the cosmetic chip-size field. All contact heights,
   // slopes and material IDs retain their original precision.
   data[ptr]=g.wide===2?((i+2048)>>2)|(((j+2048)>>2)<<10)|(c.mat<<20)|((size&48)<<26)|((i&3)<<26)|((j&3)<<28):
    g.wide?((i+1024)>>1)|(((j+1024)>>1)<<10)|(c.mat<<20)|((size&60)<<26)|((i&1)<<26)|((j&1)<<27):
    (i+512)|((j+704)<<10)|(c.mat<<20)|(size<<26);
   data[ptr+1]=packedY(c.bottom)|(packedY(c.y)<<16);
   // Sparse slopes use a separate change bit without expanding
   // the dense height map or changing the packed positions.
   data[ptr+4]=c.page>=0||g.rimDirty.length<512*896+256*256?c.page+2:
    g.rimDirty.length>=524288+256*2048?524288+2+(i&4095)+((j&4095)<<12):
    512*896+2+(((i&2047)>>3)+((j&2047)>>3)*256);
   if(g.wide===2)data[ptr+4]|=0x10000000|((size&12)<<28);
  }
  this.edits.begin();
  if(this.used>2*g.piles.size+8192)this.trim();
  if(this.used>=4096&&this.raster!==false){
   const n=drawShelves(this,g,a,rim,metroCorners);
   if(n>=0)return n;
  }
  return this.scan(g,a);
 }
 scan(g,a){
  const data=this.data,h=this.height,top=this.top,dirty=g.rimDirty;
  let n=0;
  for(let i=0;i<this.used;i++){
   let id=this.order[i];
   while(id){
    const p=id*5,info=data[p+4],page=info&0x0fffffff;
    // A valid slope has four nonzero bytes. Only omitted rows
    // need a forced refresh if excavation brings them back into view.
    if(page&&n+3>a.length)data[p+2]=0;
    else if(page){
     if(page===1||page>=512*896+2){
      const point=page-524290,bit=point<0?point:(point&2047)|((point>>>1)&0x3ff800);
      if(!data[p+2]||page===1||(bit<0?dirty[page-2]:dirty[524288+(bit>>3)]&(1<<(bit&7))))data[p+2]=rim(g,this.items[id]);
     }
     else if(!data[p+2]||dirty[page-2])data[p+2]=border(top,h,data,page-2,h[2*id],h[2*id+1]);
     a[n++]=data[p];a[n++]=data[p+1];a[n++]=info&0x10000000?metroCorners(data[p+2],info):data[p+2];
    }
    id=data[p+3];
   }
  }
  return n;
 }
}
// Read the four sides, then the diagonals in corner order. Dense
// pages have a one-cell halo. An empty neighbour uses shelf zero,
// whose zero thickness always gives the same open edge as a thin one.
const neighborOffsets=[1,-1,512,-512,-513,511,513,-511],adjacent=new Float64Array(8);
function border(top,h,data,page,y,low){
 const drop=toe(y,low),max=y+.39,ceiling=y-.033,floor=low+.033;
 const q=adjacent;
 for(let a=0;a<8;a++){
  let i=top[page+neighborOffsets[a]],v=h[2*i];
  while(i&&v>max){i=data[5*i+3];v=h[2*i];}
  const bottom=h[2*i+1],d=v-y;
  q[a]=Math.abs(d)>.39||v-bottom<skim||bottom>ceiling||v<floor?drop:d;
 }
 const nw=packedRound((q[3]+q[1]+q[4])*64)+128;
 const sw=packedRound((q[2]+q[1]+q[5])*64)+128;
 const se=packedRound((q[2]+q[0]+q[6])*64)+128;
 const ne=packedRound((q[3]+q[0]+q[7])*64)+128;
 return nw|sw<<8|se<<16|ne<<24;
}
// The visible shelves of a column stay together, but a single new
// shelf can shift every subsequent row. Transfer the changed runs and
// their lengths, keeping the same display, aiming and rewind order.
function bankChanges(image,a,n,b,old,packet){
 const limit=Math.min(262144,(n*3)>>>2);
 if(limit<16||Math.abs(n-old)>limit)return false;
 let rows=image.changes;
 let index=null;
 let at=3,i=0,j=0;
 while(i<n||j<old){
  const base=i;
  while(i<n&&j<old&&a[i]===b[j]&&a[i+1]===b[j+1]&&a[i+2]===b[j+2]){i+=3;j+=3;}
  if(i===n&&j===old)break;
  const start=i,from=j;
  while(i<n&&j<old){
   if(a[i]===b[j]&&a[i+1]===b[j+1]&&a[i+2]===b[j+2])break;
   const key=a[i]&1048575;
   if(key===(b[j]&1048575)){i+=3;j+=3;continue;}
   // A single inserted or removed shelf needs no index. Deeper
   // changes use a lazily built page table. Validate old entries
   // against the actual page so the table never needs clearing.
   if(j+3<old&&key===(b[j+3]&1048575)){j+=3;continue;}
   if(i+3<n&&(a[i+3]&1048575)===(b[j]&1048575)){i+=3;continue;}
   if(!index){
    index=image.reverse||(image.reverse=new Uint32Array(1048576));
    for(let k=old-3;k>=j;k-=3)index[b[k]&1048575]=k;
   }
   const match=index[key];
   if(match>j&&match<old&&key===(b[match]&1048575))j=match;
   else i+=3;
  }
  if(i===n||j===old){i=n;j=old;}
  const x=j-from,y=i-start,max=Math.max(x,y);
  if(at+max+3>limit)return false;
  // Invisible settling often leaves the packet bit-identical. Wait
  // for a real edit before reserving its reversible journal.
  if(!rows||rows.length<limit){
   let size=2048;
   while(size<limit)size*=2;
   rows=image.changes=new Uint32Array(size);
  }
  rows[at++]=((start-base)<<8)|(Math.min(15,x/3)<<4)|Math.min(15,y/3);
  if(x>=45)rows[at++]=x;
  if(y>=45)rows[at++]=y;
  for(let k=start;k<i;k++)rows[at++]=a[k];
  // Leave space for the inverse of a deletion during rewind.
  for(let k=y;k<x;k++)rows[at++]=0;
 }
 if(at>3){
  rows[0]=n;rows[1]=0xffffffff;rows[2]=old;
  packet.bankEdit=rows.slice(0,at);
 }
 return true;
}
export function bankPacket(s,boot=false,packet=null){
 const g=s.chips;
 if(!boot&&(g.bankVersion===g.bankSent||s.f-g.bankFrame<6&&(g.active.length||g.flows.n||g.roll)))return null;
 g.bankSent=g.bankVersion;g.bankFrame=s.f;
 // Several floors can land at the same map coordinate. Reserve a
 // triple for each allocated shelf, including those below the lip.
 const count=Math.min(BANK_CAP,g.image.items.length-1-g.image.free.length);
 const image=g.image,previous=g.bank,old=image.sent||0;
 const edit=packet&&!boot&&old>=3072;
 if(edit){
  g.bank=image.spare;
  image.spare=previous;
 }
 if(!g.bank||g.bank.length<count*3){
  let rows=g.bank?Math.max(1024,g.bank.length/3):1024;
  while(rows<count)rows*=2;
  g.bank=new Uint32Array(3*rows);
 }
 const a=g.bank;
 const n=image.print(g,a);
 image.sent=n;
 // The scan invalidated only the clipped tail. Retain the unchanged
 // slopes in the visible part even at the packet limit.
 g.rimDirty.fill(0);g.rimVersion++;
 if(edit&&bankChanges(image,a,n,previous,old,packet))return null;
 return a.slice(0,n);
}
// The display already owns a packed, immutable snapshot. Keep one
// integer per column and the address of the shelf below each cell.
// A player in the street only has to unpack the few they walk on
// or look through, even with another ruin on the other side of town.
// The index uses one-based row IDs so zero can end a chain.
const rowBits=20,rowMask=(1<<rowBits)-1;
class Columns{
 constructor(){
  this.head=null;this.lines=null;this.links=null;this.data=null;
  this.serial=0;this.epoch=0;this.count=0;this.pool=[];
  this.ready=new Uint8Array(256);this.layout=null;
  this.pending=null;
 }
 get size(){
  // Callers asking for the exact number of occupied columns need
  // the entire index. Movement and targeting only need local rows.
  if(this.pending)this.rebuild(this.pending);
  else if(this.layout)this.rebuild(this.data);
  return this.count;
 }
 attach(layout){
  if(!this.pending)return;
  const bank=this.pending;
  if(!layout.sorted||layout.scattered||layout.last*3!==bank.length||!layout.sections){
   this.rebuild(bank);return;
  }
  this.ready.fill(0);
  const data=layout.data,view=this.data;
  this.rebuild(view&&view.length===bank.length&&view.buffer===data.buffer&&view.byteOffset===data.byteOffset?
   view:data.subarray(0,bank.length),layout);
 }
 reserve(bank,n){
  if(this.wide)this.parks??=[];
  if(!this.wide&&!this.head&&!this.lines){
   try{this.head=new Int32Array(1024*1024);}
   catch(e){
    if(!(e instanceof RangeError))throw e;
    this.lines=[];
   }
  }
  // If a contiguous 4 MiB table won't fit, reserve just the occupied
  // rows, 4 KiB at a time. Do this before linking any shelves.
  if(!this.wide&&this.lines)for(let i=0;i<bank.length;i+=3){
   const z=bank[i]>>>10&1023;
   this.lines[z]??=new Int32Array(1024);
  }
  if(!this.links||this.links.length<=n){
   const capacity=Math.min(BANK_CAP+1,2*n+32);
   try{this.links=new Int32Array(capacity);}
   catch(e){
    if(!(e instanceof RangeError)||capacity<=n+1)throw e;
    this.links=new Int32Array(n+1);
   }
  }
 }
 rebuild(bank,layout=null){
  // Leave the bank pending until every index needed to read it exists.
  // A failed allocation must not publish a new bank with a missing head.
  this.pending=bank;
  const n=bank.length/3;
  if(n&&(!(this.wide?this.parks:this.head)||!this.links||this.links.length<=n))this.reserve(bank,n);
  this.pending=null;this.layout=layout;
  this.data=bank;this.count=0;this.serial++;
  if(!n)return;
  // An epoch marks this index in place. Only a wrap can require a
  // full clear. Signal a new one for rewind and reset packets too.
  let epoch=(this.epoch+(1<<rowBits))|0;
  if(!epoch){
   if(this.head)this.head.fill(0);
   else if(this.lines)for(const row of this.lines)if(row)row.fill(0);
   if(this.parks)for(const block of this.parks)if(block)block.fill(0);
   epoch=1<<rowBits;
  }
  this.epoch=epoch;
  if(layout)return;
  let count=0;
  const head=this.head,links=this.links;
  if(this.wide){
   this.count=this.wideRows(0,n);return;
  }
  if(!head){this.count=this.linkRows(0,n);return;}
  for(let i=n;i>0;i--){
   const page=bank[3*i-3]&1048575,old=head[page];
   if((old&~rowMask)===epoch)links[i]=old&rowMask;
   else{count++;links[i]=0;}
   head[page]=epoch|i;
  }
  this.count=count;
 }
 // Link just the requested district, one 16 m square at a time. A thin
 // line of rubble across town no longer allocates 4,096 entire streets.
 wideRows(start,end){
  const {data,links,parks,epoch}=this,shift=this.wide===2?2:1,mask=(1<<shift)-1;
  let count=0;
  for(let i=end;i>start;i--){
   const p=data[i*3-3],x=((p&1023)<<shift)|(p>>>26&mask),z=(((p>>>10)&1023)<<shift)|(p>>>(26+shift)&mask);
   const block=parks[(x>>>6)|(z&~63)]??=new Int32Array(4096);
   const at=(x&63)|((z&63)<<6),old=block[at];
   if((old&~rowMask)===epoch)links[i]=old&rowMask;
   else{count++;links[i]=0;}
   block[at]=epoch|i;
  }
  return count;
 }
 // Same reverse order for the smaller allocations, without adding a
 // page lookup to each row of the usual contiguous table.
 linkRows(start,end){
  const {data,links,lines,epoch}=this;
  let count=0;
  for(let i=end;i>start;i--){
   const p=data[i*3-3],row=lines[p>>>10&1023],at=p&1023,old=row[at];
   if((old&~rowMask)===epoch)links[i]=old&rowMask;
   else{count++;links[i]=0;}
   row[at]=epoch|i;
  }
  return count;
 }
 // Within a column the draw keeps original top-to-bottom order,
 // even across chunk boundaries and later laps. Visit runs backwards
 // so that a lower landing never replaces a ledge over the player.
 tile(key){
  this.ready[key]=1;
  const layout=this.layout,bank=this.data,head=this.head,links=this.links;
  const epoch=this.epoch;
  for(let j=layout.lastSpan[key];j>=0;j=layout.sections[j].prev){
   const s=layout.sections[j];
   if(this.wide){this.wideRows(s.start,s.end);continue;}
   if(!head){this.linkRows(s.start,s.end);continue;}
   for(let i=s.end;i>s.start;i--){
    const page=bank[i*3-3]&1048575;
    const old=head[page];
    links[i]=(old&~rowMask)===epoch?old&rowMask:0;
    head[page]=epoch|i;
   }
  }
 }
 // Return a one-based packed address. The live targeting ray
 // can check height and material without unpacking every box.
 address(i,j){
  if(this.wide){
   const metro=this.wide===2,half=metro?2048:1024,x=i+half,z=j+half;
   if(this.layout){
    const shift=metro?8:7,key=(x>>>shift)|((z>>>shift)<<4);
    if(!this.ready[key])this.tile(key);
   }
   const v=this.parks?.[(x>>>6)|(z&~63)]?.[(x&63)|((z&63)<<6)];
   return (v&~rowMask)===this.epoch?v&rowMask:0;
  }
  if(this.layout){
   const key=((i+512)>>>6)|(((j+704)>>>6)<<4);
   if(!this.ready[key])this.tile(key);
  }
  const t=this.head?this.head[i+512+((j+704)<<10)]:this.lines[j+704]?.[i+512];
  return (t&~rowMask)===this.epoch?t&rowMask:0;
 }
 get(k){
  if(this.pending)this.rebuild(this.pending);
  if(!this.data?.length)return;
  const j=Math.round(k/8192)||0,i=k-j*8192;
  if(this.wide===2?i< -2048||i>=2048||j< -2048||j>=2048:this.wide?i< -1024||i>=1024||j< -1024||j>=1024:i< -512||i>=512||j< -704||j>=320)return;
  const t=this.address(i,j);
  if(!t)return;
  const bank=this.data;
  let first,last;
  for(let p=t;p;p=this.links[p]){
   const c=this.pool[p]||(this.pool[p]={serial:0,a:[0,0,0,0,0,0,0]});
   if(last)last.below=c;else first=c;
   if(c.serial===this.serial)break;
   c.serial=this.serial;
   const n=3*p-3,h=bank[n+1];
   c.mat=bank[n]>>>20&63;c.bottom=((h&65535)-4096)/512;c.y=((h>>>16)-4096)/512;
   c.below=undefined;last=c;
   const b=c.a;b[0]=i*20;b[1]=c.bottom*80;b[2]=j*20;b[3]=b[0]+20;b[4]=c.y*80;b[5]=b[2]+20;b[6]=c.mat;
  }
  return first;
 }
}
export class BedView{
 constructor(local=false){this.piles=new Columns();this.last=null;this.local=local;this.boxes=[];}
 attach(layout){this.piles.attach(layout);}
 set(bank){
  if(this.last===bank)return false;
  this.last=bank;
  if(this.local)this.piles.pending=bank;
  else this.piles.rebuild(bank);
  return true;
 }
 gather(out,x,y,z){
  if(!this.last?.length)return;
  const a=Math.floor(x*4),b=Math.floor(z*4),low=y-1.87,high=y+2.41;
  const wide=this.piles.wide,half=wide===2?2048:1024;
  const left=Math.max(a-4,wide?-half:-512),right=Math.min(a+4,wide?half-1:511),back=Math.max(b-4,wide?-half:-704),front=Math.min(b+4,wide?half-1:319);
  if(left>right||back>front)return;
  // The walker consumes this scratch list before the next gather.
  // Any caller assembling more than one query retains ordinary rows.
  const index=this.piles;
  if(!out.length&&this.local){
   if(index.pending)index.rebuild(index.pending);
   const data=index.data;
   // The nine-cell footprint touches at most four display tiles.
   // Reject empty streets and high landings before linking a tile.
   const roofs=index.layout?.roofs;
   if(roofs){
    const ox=wide?half:512,oz=wide?half:704,shift=wide===2?8:wide?7:6;
    const l=(left+ox)>>>shift,r=(right+ox)>>>shift,b=((back+oz)>>>shift)<<4,f=((front+oz)>>>shift)<<4;
    if(Math.max(roofs[b+l],roofs[b+r],roofs[f+l],roofs[f+r])/512-8<=low)return;
   }
   let used=0;
   for(let u=left;u<=right;u++)for(let v=back;v<=front;v++){
    for(let p=index.address(u,v);p;p=index.links[p]){
     const h=data[p*3-2],bottom=((h&65535)-4096)/512,top=((h>>>16)-4096)/512;
     if(top<=low||bottom>=high)continue;
     const box=this.boxes[used]||(this.boxes[used]=[0,0,0,0,0,0,0]);
     used++;
     box[0]=u*20;box[1]=bottom*80;box[2]=v*20;
     box[3]=box[0]+20;box[4]=top*80;box[5]=box[2]+20;box[6]=data[p*3-3]>>>20&63;
     out.push(box);
    }
   }
   return;
  }
  for(let u=left;u<=right;u++)for(let v=back;v<=front;v++){
   for(let c=this.piles.get(u+v*8192);c;c=c.below){
    if(c.y>low&&c.bottom<high)out.push(c.a);
   }
  }
 }
}
// A 2D grid traversal with a vertical slab test per occupied column.
// Direction can be a normalized aim ray or a single step of a projectile.
export function bedRay(g,x,y,z,dx,dy,dz,far,height=0,changed=null){
 const local=g instanceof BedView,index=g.piles;
 if(!changed&&!(local?g.last?.length:index.size))return null;
 if(local&&index.pending)index.rebuild(index.pending);
 const data=local&&index.data,roofs=local&&index.layout?.roofs,contacts=!local&&g.contactMap;
 let i=Math.floor(x*4),j=Math.floor(z*4);
 const sx=dx>0?1:-1,sz=dz>0?1:-1;
 // Abs maps either signed zero to +0, giving an infinite step. Use
 // that same double for a parallel edge so V8 needn't box each crossing.
 const tx=.25/Math.abs(dx),tz=.25/Math.abs(dz);
 let edgeX=dx===0?tx:((i+(dx>0?1:0))*.25-x)/dx;
 let edgeZ=dz===0?tz:((j+(dz>0?1:0))*.25-z)/dz;
 let begin=0,nx=0,nz=0;
 while(begin<=far){
  let end=Math.min(edgeX,edgeZ,far),bestMat=-1,bestY=0;
  // A historical trace can only certify a miss. Visit the same cells,
  // including any which are empty today, in exactly the firing order.
  if(changed&&changed(i,j,begin,end))return true;
  // Keep the solver's linked shelves intact. The display can
  // traverse the packed rows directly, with the same interval and
  // tie tests. The band's upper edge rounds away from the ground.
  let row=0,c=null;
  if(local){
   if(dy<=0&&y+begin*dy+height< -8.00001)return null;
   if(index.wide){
    const half=index.wide===2?2048:1024;
    if(i>=-half&&i<half&&j>=-half&&j<half){
     if(!roofs)row=index.address(i,j);
     else{
      const shift=index.wide===2?8:7,high=roofs[((i+half)>>>shift)|(((j+half)>>>shift)<<4)];
      if(high&&y+(dy<0?end:begin)*dy<=high/512-8+.00001)row=index.address(i,j);
     }
    }
    else if(i< -half&&dx<=0||i>=half&&dx>=0||j< -half&&dz<=0||j>=half&&dz>=0)return null;
   }else if(i>=-512&&i<512&&j>=-704&&j<320){
    if(!roofs)row=index.address(i,j);
    else{
     const band=((i+512)>>>6)|(((j+704)>>>6)<<4);
     const high=roofs[band];
     if(high&&y+(dy<0?end:begin)*dy<=high/512-8+.00001)row=index.address(i,j);
    }
   }else if(i< -512&&dx<=0||i>=512&&dx>=0||j< -704&&dz<=0||j>=320&&dz>=0)return null;
  }else c=contacts&&i>=-256&&i<256&&j>=-640&&j<256?contacts[i+256+(j+640)*512]:index.get(i+8192*j);
  while(row||c){
   let bottom,top,mat;
   if(row){
    const h=data[row*3-2];
    bottom=((h&65535)-4096)/512;top=((h>>>16)-4096)/512;
    mat=data[row*3-3]>>>20&63;row=index.links[row];
    if(top-bottom<skim)continue;
   }else{
    const item=c;c=c.below;
    if(!isLive(item))continue;
    bottom=item.bottom;top=item.y;mat=item.mat;
   }
   // A vertical sweep reaches the bottom of a shelf with its upper
   // edge. Test thickness before expanding so dust stays passable.
   bottom-=height;
   let enter=begin,ny=0;
   if(dy===0){
    if(y<bottom||y>top)continue;
   }else{
    const a=((dy<0?top:bottom)-y)/dy,b=((dy<0?bottom:top)-y)/dy;
    if(b<begin||a>end)continue;
    if(a>enter){enter=a;ny=dy<0?1:-1;}
   }
   if(enter>end)continue;
   bestMat=mat;bestY=ny;
   end=enter;
  }
  // An upward ray can cross a whole stack in one cell. Allocate only
  // the final hit, keeping the last equal-distance shelf as before.
  if(bestMat>=0)return {d:end,nx:bestY?0:nx,ny:bestY,nz:bestY?0:nz,m:bestMat,bed:true};
  if(end>=far)return null;
  begin=end;
  if(edgeX<edgeZ){i+=sx;edgeX+=tx;nx=-sx;nz=0;}
  else{j+=sz;edgeZ+=tz;nz=-sz;nx=0;}
 }
 return null;
}

// Proof of empty space for a late projectile. Keep the time of the
// last material loss in two independent buckets for each small volume.
// Collisions can force extra replays, but can never hide a removal.
// The current ray already sees additions, including a middle shelf
// that was previously too thin to stop a shot.
const slices=4,slots=1<<18;
function bandKey(column,band){
 return Math.imul(column,0x85ebca77)^Math.imul(band,0x9e3779b1);
}
export class BedHistory{
 constructor(chips){
  this.chips=chips;
  this.stamp=this.uncertain=0;
  this.times=new Uint32Array(slots*2);
 }
 remove(c,top,whole=false){
  if(top<=c.bottom)return;
  // When the remaining layer drops below the collision threshold
  // the entire interval disappears, including its lowest surface.
  const bottom=whole||c.y-c.bottom<skim?c.bottom:c.y;
  const first=Math.floor(bottom*slices),last=Math.floor(top*slices);
  if(!(last>=first&&last-first<=32&&Math.abs(last)<2147483600)){
   this.uncertain=this.stamp;return;
  }
  const t=this.times;
  for(let h=first;h<=last;h++){
   const key=bandKey(c.k,h);
   t[key&(slots-1)]=t[slots+(key>>>14)]=this.stamp;
  }
 }
 clear(at,x,y,z,dx,dy,dz,far){
  if(!at||this.chips.rocketEdits!==this||this.uncertain>=at||
     this.stamp>=0xffffffff||!Number.isFinite(far)||far<0)return false;
  const t=this.times;
  return !bedRay(this.chips,x,y,z,dx,dy,dz,far,0,(i,j,begin,end)=>{
   const start=y+begin*dy,stop=y+end*dy;
   const first=Math.floor((Math.min(start,stop)-.001)*slices);
   const last=Math.floor((Math.max(start,stop)+.001)*slices);
   if(!(last>=first&&last-first<=32&&Math.abs(last)<2147483600))return true;
   const column=i+j*8192;
   for(let h=first;h<=last;h++){
    const key=bandKey(column,h);
    if(t[key&(slots-1)]>=at&&t[slots+(key>>>14)]>=at)return true;
   }
   return false;
  });
 }
}
