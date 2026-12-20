import {S,U,cell,dims,rayBox} from './runs.js';
import {plant} from './matter.js';
// Sparse, metre-sized buckets. Their lists contain only the runs passing
// through the bucket. The same index serves moving material in its own
// local frame, the standing world, and a player's feet.
// The complete signed 16-bit lattice is +/-409.6 metres. Metre keys
// fit in a small integer, including negative coordinates at the edge.
export const bucket=(x,y,z)=>(x+512)+(z+512)*1024+(y+512)*1048576;
// The upper face is excluded. Ceil first so even a fraction of a cell
// across a bucket boundary is indexed, including on the negative side.
// For a short sweep against a moderately cut face, intersect
// the masks of spans starting before its far edge and ending
// after its near edge. The original list still breaks exact ties.
// Most fresh cuts disappear or change again before a full 16³ index
// repays its build. Keep exactly those cells as per-axis masks until
// a query would otherwise have to scan more than 48 mask words.
const midSide=16,fineSide=16,stripSide=32,fineThreshold=96,volumeThreshold=1536;
// A fire cuts the same few metres fifteen times a second, and each cut ends
// their masks. A mask that went is the next one of its size. At most a quarter
// of a megabyte waits here.
const masks=[];let waiting=0;
function mask(side,n){
 const old=masks[2*n+(side>>5)];
 if(!old?.length)return new Uint32Array(6*side*n);
 const rows=old.pop();waiting-=rows.length;rows.fill(0);
 // What shipContacts.js keeps beside it.
 if(rows.probes){rows.probes=0;rows.shipCells=null;}
 return rows;
}
// The list has changed, or goes: what was worked out from it is no longer so.
export function loosen(list){
 const rows=list.tight;if(!rows)return;
 list.tight=null;
 if(rows.start||waiting+rows.length>65536)return;
 const n=(list.masked+31>>>5)+1,k=2*n+(rows.length===6*stripSide*n?1:0);
 (masks[k]||(masks[k]=[])).push(rows);waiting+=rows.length;
}
function strips(list,x,y,z,side){
 const pitch=U/side,X=x*U,Y=y*U,Z=z*U;
 const count=(list.length+31)>>>5,n=count+1,rows=mask(side,n);
 list.masked=list.length;
 for(let i=0;i<list.length;i++){
  const a=list[i].a;if(plant(a[6]))continue;
  const word=i>>>5,bit=1<<(i&31);
  const lx=Math.max(0,Math.floor((a[0]-X)/pitch)),hx=Math.min(side-1,Math.ceil((a[3]-X)/pitch)-1);
  const ly=Math.max(0,Math.floor((a[1]-Y)/pitch)),hy=Math.min(side-1,Math.ceil((a[4]-Y)/pitch)-1);
  const lz=Math.max(0,Math.floor((a[2]-Z)/pitch)),hz=Math.min(side-1,Math.ceil((a[5]-Z)/pitch)-1);
  rows[lx*n+word]|=bit;rows[(side+hx)*n+word]|=bit;
  rows[(side*2+ly)*n+word]|=bit;rows[(side*3+hy)*n+word]|=bit;
  rows[(side*4+lz)*n+word]|=bit;rows[(side*5+hz)*n+word]|=bit;
 }
 for(let k=0;k<3;k++){
  const a=2*k*side*n,b=a+2*side*n-1;
  for(let j=n;j<side*n;j++){
   rows[a+j]|=rows[a+j-n];rows[b-j]|=rows[b-j+n];
  }
 }
 // A coarse mask identifies which groups of 32 spans could
 // intersect the query. Rows beyond bit 31 are examined as before.
 for(let end=count;end<rows.length;end+=n){
  let hot=0;
  for(let k=end-count,j=0;j<Math.min(32,count);j++)hot|=(rows[k+j]!==0)<<j;
  rows[end]=hot;
 }
 return rows;
}
const chunk=(v,side)=>Math.max(0,Math.min(side-1,Math.floor(v*side)));
function stripRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,frame){
 const side=list.length<fineThreshold?midSide:stripSide;
 const grid=list.tight||(list.tight=strips(list,ix,iy,iz,side)),count=(list.length+31)>>>5,stride=count+1;
 const X=x+dx*far,Y=y+dy*far,Z=z+dz*far;
 const u=chunk(Math.max(x,X)-ix+1e-8,side)*stride,U0=(side+chunk(Math.min(x,X)-ix-1e-8,side))*stride;
 const v=(side*2+chunk(Math.max(y,Y)-iy+1e-8,side))*stride,V0=(side*3+chunk(Math.min(y,Y)-iy-1e-8,side))*stride;
 const w=(side*4+chunk(Math.max(z,Z)-iz+1e-8,side))*stride,W0=(side*5+chunk(Math.min(z,Z)-iz-1e-8,side))*stride;
 let hit=null,nx=0,ny=0,nz=0;
 let hot=grid[u+count]&grid[U0+count]&grid[v+count]&grid[V0+count]&grid[w+count]&grid[W0+count];
 for(let tail=32;hot||tail<count;){
  let j;
  if(hot){j=31-Math.clz32(hot&-hot);hot&=hot-1;}else j=tail++;
  let bits=grid[u+j]&grid[U0+j]&grid[v+j]&grid[V0+j]&grid[w+j]&grid[W0+j];
  while(bits){
   const i=j*32+31-Math.clz32(bits&-bits);bits&=bits-1;
   const item=list[i];if(item.last===frame)continue;item.last=frame;
   const s=item.a;
   const ax=(s[0]*S-x)*a,bx=(s[3]*S-x)*a,ay=(s[1]*S-y)*b,by=(s[4]*S-y)*b,az=(s[2]*S-z)*c,bz=(s[5]*S-z)*c;
   const tu=ax<bx?ax:bx,tv=ay<by?ay:by,tw=az<bz?az:bz;
   const r=tu>tv?(tu>tw?(tu>0?tu:0):(tw>0?tw:0)):(tv>tw?(tv>0?tv:0):(tw>0?tw:0));
   if(!(r<far&&r<=Math.min(ax>bx?ax:bx,ay>by?ay:by,az>bz?az:bz)))continue;
   far=r;hit=item;
   nx=r===tu?(a<0?1:-1):0;ny=r===tv?(b<0?1:-1):0;nz=r===tw?(c<0?1:-1):0;
  }
 }
 return hit?{d:far,m:hit.a[6],nx,ny,nz,owner:hit.owner,a:hit.a}:null;
}
// A densely cut wall may have thousands of distinct spans in one
// metre. Store their original bucket indices by small cell so short
// sweeps and point queries can use the same compact search.
function splitRuns(list,x,y,z){
 const n=list.length,row=fineSide*fineSide,pitch=U/fineSide;
 const start=new Uint32Array(fineSide*row+1),cells=new Uint8Array(6*n);
 x*=U;y*=U;z*=U;
 for(let i=0;i<n;i++){
  const a=list[i].a,p=i*6;
  if(plant(a[6])){cells[p]=255;continue;}
  const l=cells[p]=Math.max(0,Math.floor((a[0]-x)/pitch)),h=cells[p+3]=Math.min(fineSide-1,Math.ceil((a[3]-x)/pitch)-1);
  const b=cells[p+1]=Math.max(0,Math.floor((a[1]-y)/pitch)),t=cells[p+4]=Math.min(fineSide-1,Math.ceil((a[4]-y)/pitch)-1);
  const u=cells[p+2]=Math.max(0,Math.floor((a[2]-z)/pitch)),v=cells[p+5]=Math.min(fineSide-1,Math.ceil((a[5]-z)/pitch)-1);
  for(let j=b;j<=t;j++)for(let k=u;k<=v;k++){
   const base=j*row+k*fineSide;
   for(let q=base+l;q<=base+h;q++)start[q]++;
  }
 }
 let total=0;for(let j=0;j<start.length;j++){total+=start[j];start[j]=total;}
 const ids=n<65536?new Uint16Array(total):new Uint32Array(total);
 for(let i=n-1;i>=0;i--){
  const p=i*6;if(cells[p]===255)continue;
  const l=cells[p],h=cells[p+3],t=cells[p+4],v=cells[p+5];
  for(let j=cells[p+1];j<=t;j++)for(let k=cells[p+2];k<=v;k++){
   const base=j*row+k*fineSide;
   for(let q=base+l;q<=base+h;q++)ids[--start[q]]=i;
  }
 }
 return {start,ids};
}
const tile=x=>Math.max(0,Math.min(fineSide-1,Math.floor(x*fineSide)));
function shortRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,frame){
 const grid=list.tight||(list.tight=splitRuns(list,ix,iy,iz)),start=grid.start,ids=grid.ids;
 const X=x+dx*far,Y=y+dy*far,Z=z+dz*far;
 const lo=tile(Math.min(x,X)-ix-1e-8),hi=tile(Math.max(x,X)-ix+1e-8);
 const back=tile(Math.min(z,Z)-iz-1e-8),front=tile(Math.max(z,Z)-iz+1e-8);
 const low=tile(Math.min(y,Y)-iy-1e-8),top=tile(Math.max(y,Y)-iy+1e-8);
 let hit=null,rank=list.length,nx=0,ny=0,nz=0;
 for(let j=low;j<=top;j++)for(let k=back;k<=front;k++){
  const base=(j*fineSide+k)*fineSide;
  // X occupies consecutive cells. The same long span can be found
  // more than once. Original list order resolves all equal distances.
  for(let t=start[base+lo],stop=start[base+hi+1];t<stop;t++){
   const i=ids[t],item=list[i];if(item.last===frame)continue;item.last=frame;
   const s=item.a;
   const ax=(s[0]*S-x)*a,bx=(s[3]*S-x)*a,ay=(s[1]*S-y)*b,by=(s[4]*S-y)*b,az=(s[2]*S-z)*c,bz=(s[5]*S-z)*c;
   const tu=ax<bx?ax:bx,tv=ay<by?ay:by,tw=az<bz?az:bz;
   const r=tu>tv?(tu>tw?(tu>0?tu:0):(tw>0?tw:0)):(tv>tw?(tv>0?tv:0):(tw>0?tw:0));
   if(!(r<=far&&r<=Math.min(ax>bx?ax:bx,ay>by?ay:by,az>bz?az:bz)))continue;
   if(r<far||hit&&r===far&&i<rank){
    hit=item;rank=i;far=r;
    nx=r===tu?(a<0?1:-1):0;ny=r===tv?(b<0?1:-1):0;nz=r===tw?(c<0?1:-1):0;
   }
  }
 }
 return hit?{d:far,m:hit.a[6],nx,ny,nz,owner:hit.owner,a:hit.a}:null;
}
// The standing district is addressed directly: a word a metre bucket says
// where its list stands. A city has two hundred thousand of them and a round
// touches few, so stand() lays the lists of a new city behind each other in
// one array, and a bucket is a list of its own while it is read. One that
// nobody has looked into for some seconds is a row of numbers again, and the
// items that no other open list holds are dropped: a row names each by its
// part and its place there. Streets outside the page are found by their key.
const page=128*224*72;
const address=k=>{
 if((k>>>0)!==k)return -1;
 // Undo the signed bucket bias and apply the page origin.
 const i=(k&1023)-448,j=(k>>>20)-508,v=(k>>>10&1023)-352;
 return i>=0&&i<128&&j>=0&&j<72&&v>=0&&v<224?i+v*128+j*28672:-1;
};
function open(list){list.lo=32768;list.hi=-32768;list.tight=null;list.cursor=0;return list;}
// Extend the quick air rejection to the rest of the district.
// One metre each way, two 32-bit layers per column. A bit only means
// "run the usual test". Farther sites keep the ordinary sparse map.
function fringe(mark,k,on){
 if(!mark)return;
 const x=(k&1023)-512,z=(k>>>10&1023)-512,y=(k>>>20)-512;
 if(x< -256||x>=256||z< -256||z>=256||y<0||y>=64)return;
 const key=(x&511)+((z&511)<<9)+((y>>5)<<18);
 if(on)mark[key]|=1<<y;
 else mark[key]&=~(1<<y);
}
// A large district can have nearly two million metre cells beyond
// the central page. Use an 8 x 8 x 4 tile only where something stands.
// The directory maps a tile to a bank and a 256-word offset within it.
// Offset zero is the shared empty tile. A query never allocates.
//
// Use the existing bucket as the key. The low ten bits are X, the next
// ten are Z and the remaining bits are Y. Rows from -4 through 123 fit
// in the directory. More distant heights keep the old sparse path.
const firstLevel=508*1048576;
function tiledAddress(index,q){
 const t=(q>>>3&127)|(q>>>6&16256)|(q>>>8&507904);
 return index[t]|(q&7)|(q>>>7&56)|(q>>>14&192);
}
class TiledRows{
 constructor(){
  this.index=new Uint32Array(524288);
  this.banks=[new Int32Array(65536)];
  this.top=0;this.size=0;this.outside=new Map();
  // The order is needed only for the first packing of the rows.
  this.order=[];
 }
 reserve(q){
  const t=(q>>>3&127)|(q>>>6&16256)|(q>>>8&507904);
  let start=this.index[t];
  if(!start){
   this.index[t]=start=this.top+=256;
   if(!(start&65535))this.banks.push(new Int32Array(65536));
  }
  return start|(q&7)|(q>>>7&56)|(q>>>14&192);
 }
 get(k){
  const q=k-firstLevel;
  if(q<0||q>=134217728||q!==(q|0))return this.outside.get(k);
  const j=tiledAddress(this.index,q);
  return this.banks[j>>>16][j&65535]||undefined;
 }
 set(k,p){
  const q=k-firstLevel;
  if(q<0||q>=134217728||q!==(q|0)){
   if(!this.outside.has(k)){
    this.size++;
    if(this.order)this.remember(-this.outside.size-1);
   }
   this.outside.set(k,p);return;
  }
  const j=this.reserve(q),rows=this.banks[j>>>16],i=j&65535;
  if(!rows[i]){
   this.size++;
   if(this.order)this.remember(k);
  }
  rows[i]=p;
 }
 remember(k){
  const i=this.size-1;
  if(!(i&65535))this.order.push(new Int32Array(65536));
  this.order[i>>>16][i&65535]=k;
 }
 delete(k){
  const q=k-firstLevel;
  if(q<0||q>=134217728||q!==(q|0)){
   if(this.outside.delete(k))this.size--;
   return;
  }
  const j=tiledAddress(this.index,q),rows=this.banks[j>>>16],i=j&65535;
  if(rows[i]){rows[i]=0;this.size--;}
 }
 pack(row,mask){
  const outside=Array.from(this.outside.keys());
  for(let i=0;i<this.size;i++){
   const k=this.order[i>>>16][i&65535];
   if(k<0){
    const out=outside[-k-1];
    this.outside.set(out,row(this.outside.get(out)));fringe(mask,out,true);continue;
   }
   const j=tiledAddress(this.index,k-firstLevel),rows=this.banks[j>>>16],key=j&65535;
   rows[key]=row(rows[key]);fringe(mask,k,true);
  }
  this.order=null;
 }
}
class PageTable{
 constructor(wide){
  // Above nought: the list in `lists`. Under it: the packed row of its negative.
  this.place=new Int32Array(page);this.lists=[null];this.free=[];
  this.stock=this.rows=this.ends=null;this.extra=wide?new TiledRows():new Map();this.fringe=null;
  // Rows laid since the city stood. The number of one follows the city's.
  this.laid=[];this.gaps=[];
  // Lists that an edit emptied, for the next that it fills.
  this.empty=[];
 }
 blank(){return open(this.empty.pop()||[]);}
 spare(list){loosen(list);list.from=0;if(this.empty.length<256)this.empty.push(list);}
 at(i){
  const p=this.place[i];
  if(p<=0)return p?this.wake(i,-p):null;
  const list=this.lists[p];list.idle=0;return list;
 }
 wake(i,n){const list=this.list(n);this.put(i,list);return list;}
 // The list of a bucket that lies as a row.
 list(n){
  const list=this.blank(),late=n-this.ends.length,row=late<0?this.rows:this.laid[late];
  for(let k=late<0?this.ends[n-1]:0,end=late<0?this.ends[n]:row.length;k<end;k++){
   const item=this.stock.item(row[k]),a=item.a;list.push(item);item.refs++;
   if(plant(a[6]))continue;
   if(a[1]<list.lo)list.lo=a[1];if(a[4]>list.hi)list.hi=a[4];
  }
  if(late<0)list.from=n;else{this.laid[late]=null;this.gaps.push(late);}
  return list;
 }
 // And its row again: the one it was read from where nothing has changed it.
 row(list){
  const len=list.length,{from}=list;
  if(from){
   const at=this.ends[from-1];
   if(this.ends[from]-at===len){
    const rows=this.rows;let i=0;
    while(i<len&&rows[at+i]===list[i].owner.id*65536+list[i].order)i++;
    if(i===len)return -from;
   }
  }
  const row=new Uint32Array(len);
  for(let i=0;i<len;i++)row[i]=list[i].owner.id*65536+list[i].order;
  const n=this.gaps.length?this.gaps.pop():this.laid.length;
  this.laid[n]=row;return -n-this.ends.length;
 }
 shut(p){
  const list=this.lists[p],{parts}=this.stock,{home}=list;
  for(const q of list){
   const n=q.owner;
   if(parts[n.id]!==n||n.id>65535||q.order>65535||n.items?.[q.order]!==q)return;
  }
  const row=this.row(list);this.hold(p,null);list.idle=-1;
  if(home<0)this.extra.set(-1-home,row);else this.place[home]=row;
  for(let i=0;i<list.length;i++){
   const q=list[i];
   if(--q.refs===0&&!q.owner.charted){q.owner.items[q.order]=null;q.owner.whole=false;}
  }
 }
 // A part lies in a table again: of its items those stay that a list holds.
 drop(p){
  const {items}=p;if(!items)return;
  let kept=0;for(let i=0;i<items.length;i++)if(items[i]&&items[i].refs>0)kept++;else items[i]=null;
  p.whole=false;p.items=kept?items.slice():null;
 }
 // The number of a bucket that had `p`, and has this list or none.
 hold(p,list,home){
  if(!list){if(p>0){this.lists[p]=null;this.free.push(p);}return 0;}
  if(p>0)this.lists[p]=list;
  else if(this.free.length)this.lists[p=this.free.pop()]=list;
  else p=this.lists.push(list)-1;
  list.idle=0;list.home=home;return p;
 }
 put(i,list){this.place[i]=this.hold(this.place[i],list,i);}
 get(k){
  const i=address(k);if(i>=0)return this.at(i);
  const p=this.extra.get(k);if(p===undefined)return null;
  const list=p>0?this.lists[p]:this.list(-p);
  if(p>0)list.idle=0;else this.extra.set(k,this.hold(0,list,-1-k));
  return list;
 }
 set(k,list){
  const i=address(k);
  if(i<0){this.extra.set(k,this.hold(this.extra.get(k)||0,list,-1-k));fringe(this.fringe,k,true);}else this.put(i,list);
 }
 delete(k){
  const i=address(k);
  if(i<0){this.hold(this.extra.get(k),null);this.extra.delete(k);fringe(this.fringe,k,false);}else this.put(i,null);
 }
}
export const where=(x,y,z)=>bucket(Math.floor(x),Math.floor(y),Math.floor(z));
// Keep four metre cells per group. A cut at one building must not
// evict a collision mask for a different part of the district.
function forgetFlight(q,key){
 const f=(Math.imul(key,-1640531527)>>>20)*4,t=q.tag,a=key+1;
 if(t[f]===a)t[f]=0;
 else if(t[f+1]===a)t[f+1]=0;
 else if(t[f+2]===a)t[f+2]=0;
 else if(t[f+3]===a)t[f+3]=0;
}
// A rocket above a newly excavated road can still be verified against
// the surviving scene. Only removals intersecting its height band
// could have erased a hit. Cuts on the ground floor warrant finer bands.
export function flightBand(y){return y<4?y:3+(y>>2);}
export class Space{
 constructor(world=false,wide=false){this.seen=0;
  this.x0=this.y0=this.z0=Infinity;this.x1=this.y1=this.z1=-Infinity;
  // A direct address page for the occupied district and wharf. Other coordinates,
  // and local indices on moving pieces, use the sparse map exclusively.
  this.page=world?new PageTable(wide):null;
  this.table=world?this.page:new Map();
  // Each band covers eight rows of flight-history heights. A revision
  // is shared by every reader and survives resizing the history ring.
  this.skyEdits=world?new Float64Array(28):null;
  this.ceiling=world?new Float32Array(128*224).fill(-320):null;
  this.sieve=null;this.air=null;this.revision=0;this.edits=world?new Float64Array(128*224):null;
 }
 // Newest geometry edit touched by a short horizontal neighbourhood.
 // Columns include every height. Outside the page use the full query.
 surfaceStamp(x,z,r){
  const a=this.edits;if(!a||r>.5)return -1;
  const i=Math.floor(x-r)+64,k=Math.floor(z-r)+160;
  const u=Math.floor(x+r)+64,v=Math.floor(z+r)+160;
  if(i<0||k<0||u>=128||v>=224)return -1;
  return Math.max(a[i+k*128],a[u+k*128],a[i+v*128],a[u+v*128]);
 }
 // Water also runs beyond the dense centre. Record changes there
 // only once an outlying pool needs them. The centre and the outer
 // region meet at four-metre boundaries. A straddling pool also
 // depends on the centre's separate road repairs, so never skip it.
 poolStamp(x,z,r){
  if(!this.edits||r>.5||this.revision>=2147483647)return -1;
  const i=Math.floor(x-r)+512,k=Math.floor(z-r)+512;
  const u=Math.floor(x+r)+512,v=Math.floor(z+r)+512;
  if(i<0||u>=1024||k<0||v>=1024)return -1;
  if(i<576&&u>=448&&k<576&&v>=352)return -1;
  const grid=this.poolEdits??=new Uint32Array(65536);
  const a=i>>2,b=u>>2,c=(k>>2)<<8,d=(v>>2)<<8;
  return Math.max(grid[a+c],grid[b+c],grid[a+d],grid[b+d]);
 }
 // A whole city at once: what insert() does part by part, with no object made
 // for a span or a bucket. The buckets are counted, then filled, so a row holds
 // the spans in the order insert() would have pushed them.
 stand(parts,stock){
  if(this.poolEdits)this.poolEdits.fill(++this.revision);
  const table=this.page,{place,extra}=table;table.stock=stock;stock.close(parts);
  // Count a bucket the first time it receives a span. Skip untouched
  // groups of 256 buckets while assigning rows in the same address order.
  const used=new Uint8Array(page>>>8);
  let n=1,total=0;
  for(const p of parts)n+=this.measure(p,++this.revision,used);
  n+=extra.size;
  const ends=table.ends=new Uint32Array(n);n=0;
  const row=size=>{ends[++n]=total;total-=size;return -n;};
  for(let j=0;j<used.length;j++)if(used[j]){
   for(let i=j<<8,to=i+256;i<to;i++)if(place[i])place[i]=row(place[i]);
  }
  if(extra.pack)extra.pack(row,table.fringe);
  else for(const [k,size] of extra){extra.set(k,row(size));fringe(table.fringe,k,true);}
  table.rows=new Uint32Array(total);
  for(const p of parts)this.lay(p);
 }
 // Repeated damage often returns to the very same building just
 // as its rows are being put away. Keep a few more of the 64-turn
 // sweeps only during an overlapping volley. Even a one-turn shift
 // from the long to the short deadline must retire an overdue row.
 settle(step,crowded=false){
  const {page}=this,{lists,stock}=page,{parts}=stock;
  const warm=crowded&&lists.length-1-page.free.length<50000;
  const partsAge=warm?7:2,cellAge=warm?4:2;
  for(let k=step&63;k<parts.length;k+=64){
   const p=parts[k];
   if(p.own){
    if(p.own.length&&p.idle<7&&++p.idle>=partsAge){
     p.idle=7;
     if(p.kind!=='post'&&stock.fold(p))page.drop(p);
    }
   }else if(p.items&&!p.items.some(Boolean))p.items=null;
  }
  for(let k=step&63;k<lists.length;k+=64){
   const list=lists[k];
   if(list&&list.idle<7&&++list.idle>=cellAge){list.idle=7;page.shut(k);}
  }
 }
 measure(p,revision,used){
  let occupied=0;
  const {place,extra,stock}=this.page,{edits,ceiling,skyEdits}=this,unit=U;
  let {x0:west,x1:east,y0:foot,y1:crown,z0:north,z1:south}=this;
  for(let i=0,n=p.count;i<n;i++){
   const a=p.own?p.own[i]:stock.form,f=p.own?0:6*(p.from+i),top=a[f+4];
   const x0=Math.floor(a[f]/unit),x1=Math.ceil(a[f+3]/unit)-1;
   const y0=Math.floor(a[f+1]/unit),y1=Math.ceil(top/unit)-1;
   const z0=Math.floor(a[f+2]/unit),z1=Math.ceil(a[f+5]/unit)-1;
   if(x0<west)west=x0;if(x1>east)east=x1;
   if(y0<foot)foot=y0;if(y1>crown)crown=y1;
   if(z0<north)north=z0;if(z1>south)south=z1;
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const col=x>=-64&&x<64&&z>=-160&&z<64?x+64+(z+160)*128:-1;
    for(let y=y0;y<=y1;y++)if(col>=0&&y>=-4&&y<68){
     const j=col+(y+4)*28672;
     if(place[j]--===0){used[j>>>8]=1;occupied++;}
    }else{const k=bucket(x,y,z);extra.set(k,(extra.get(k)||0)-1);}
    if(col>=0){edits[col]=revision;if(top>ceiling[col]){ceiling[col]=top;if(skyEdits)skyEdits[col>>10]=revision;}}
   }
  }
  this.x0=west;this.x1=east;this.y0=foot;this.y1=crown;this.z0=north;this.z1=south;
  return occupied;
 }
 lay(p){
  const {place,extra,ends,rows,stock}=this.page,air=this.air,unit=U;
  for(let i=0,n=p.count,g=p.id*65536;i<n;i++,g++){
   const a=p.own?p.own[i]:stock.form,f=p.own?0:6*(p.from+i),low=a[f+1],top=a[f+4];
   const solid=air&&!plant(p.own?a[6]:stock.kinds[stock.rest[p.from+i]][0]);
   const x0=Math.floor(a[f]/unit),x1=Math.ceil(a[f+3]/unit)-1;
   const y0=Math.floor(low/unit),y1=Math.ceil(top/unit)-1;
   const z0=Math.floor(a[f+2]/unit),z1=Math.ceil(a[f+5]/unit)-1;
   for(let y=y0;y<=y1;y++){
    const floor=Math.max(0,Math.floor((low-y*unit)*2)),roof=Math.min(160,Math.ceil((top-y*unit)*2));
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
     if(x<-64||x>=64||z<-160||z>=64||y<-4||y>=68){rows[ends[-extra.get(bucket(x,y,z))]++]=g;continue;}
     const index=x+64+(z+160)*128+(y+4)*28672;
     rows[ends[-place[index]]++]=g;
     if(!solid)continue;
     const was=air[index],lo=was&255,hi=was>>8;
     air[index]=was?(floor<lo?floor:lo)|(roof>hi?roof:hi)<<8:floor|roof<<8;
    }
   }
  }
 }
 // A spherical cut only removes stock. Its old mask can still prove
 // a flight is clear. Any positive bit only sends the chip through
 // the current geometry. Invalidate on all additions and replacements.
 // `spent`: the items the owner had, out of every list by now and nobody
 // else's. They are the new ones.
 insert(runs,owner,subset=false,spent=null){
  const sieve=!subset&&this.sieve?.live?this.sieve:null;
  const size=runs.length,had=spent?spent.length:0,revision=++this.revision;
  let slots=spent;
  if(!spent||had<size){slots=runs.slice();for(let i=0;i<had;i++)slots[i]=spent[i];}
  else if(had>size)slots.length=size;
  for(let k=0;k<size;k++){
   const a=runs[k];
   const x0=Math.floor(a[0]/U),x1=Math.ceil(a[3]/U)-1;
   const y0=Math.floor(a[1]/U),y1=Math.ceil(a[4]/U)-1;
   const z0=Math.floor(a[2]/U),z1=Math.ceil(a[5]/U)-1;
   if(x0<this.x0)this.x0=x0;if(x1>this.x1)this.x1=x1;
   if(y0<this.y0)this.y0=y0;if(y1>this.y1)this.y1=y1;
   if(z0<this.z0)this.z0=z0;if(z1>this.z1)this.z1=z1;
   if(this.poolEdits&&(x0< -64||x1>=64||z0< -160||z1>=64)){
    for(let j=z0>>2;j<=z1>>2;j++)for(let i=x0>>2;i<=x1>>2;i++)
     this.poolEdits[i+128+(j+128)*256]=revision;
   }
   // Within the occupied district the page already holds the bucket.
   // Use the same list as a ray query, including for a partial cut.
   const leaf=plant(a[6]);let item;
   if(k<had){item=slots[k];item.a=a;item.last=0;item.order=k;}
   else slots[k]=item={a,owner,last:0,order:k,refs:0};
   for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const col=this.page&&x>=-64&&x<64&&z>=-160&&z<64?x+64+(z+160)*128:-1;
    const index=col>=0&&y>=-4&&y<68?col+(y+4)*28672:-1;
    let list=index>=0?this.page.at(index):this.table.get(bucket(x,y,z));
    if(!list){
     if(index>=0)this.page.put(index,list=this.page.blank());
     else this.table.set(bucket(x,y,z),list=open([]));
    }else loosen(list);
    // A cheap rejection for particles just above a road, a broken
    // floor or the tops of steps. Bounds may remain loose until the
    // bucket is emptied. They only cull, never manufacture a contact.
    if(!leaf){
     if(a[1]<list.lo||a[4]>list.hi){
      if(a[1]<list.lo)list.lo=a[1];if(a[4]>list.hi)list.hi=a[4];
      // The support solver only rejects a metre bucket outside this
      // outward-rounded interval. Any uncertainty runs the full sweep.
      if(this.air&&index>=0){
       const lo=Math.max(0,Math.floor((list.lo-y*U)*2));
       const hi=Math.min(160,Math.ceil((list.hi-y*U)*2));
       this.air[index]=lo|(hi<<8);
      }
     }
    }
    if(sieve&&index>=0)forgetFlight(sieve,index);
    if(col>=0){
     this.edits[col]=revision;
     if(a[4]>this.ceiling[col]){this.ceiling[col]=a[4];if(this.skyEdits)this.skyEdits[col>>10]=revision;}
    }
    list.push(item);item.refs++;
   }
  }
  return slots;
 }
 remove(items){
  if(!items)return;
  const revision=++this.revision;
  for(const item of items){
   const a=item.a;
   const x0=Math.floor(a[0]/U),x1=Math.ceil(a[3]/U)-1;
   const y0=Math.floor(a[1]/U),y1=Math.ceil(a[4]/U)-1;
   const z0=Math.floor(a[2]/U),z1=Math.ceil(a[5]/U)-1;
   if(this.poolEdits&&(x0< -64||x1>=64||z0< -160||z1>=64)){
    for(let j=z0>>2;j<=z1>>2;j++)for(let i=x0>>2;i<=x1>>2;i++)
     this.poolEdits[i+128+(j+128)*256]=revision;
   }
   // A delayed flight may cross a sparse district. Note every removal,
   // even if the last span in that bucket disappeared entirely.
   if(this.page&&(x0< -64||x1>=64||z0< -160||z1>=64)){
    this.sparseRemoval=revision;
    // A flight past the marina need not be replayed because a distant
    // panel fell off the stern. Mark the full footprint before removing
    // any bucket, including straddling panels and the last span in a cell.
    const cuts=this.outerCuts;
    if(cuts)for(let z=z0>>2;z<=z1>>2;z++)for(let x=x0>>2;x<=x1>>2;x++)
     cuts[x+128+(z+128)*256]=revision;
   }
   for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const col=this.page&&x>=-64&&x<64&&z>=-160&&z<64?x+64+(z+160)*128:-1;
    const index=col>=0&&y>=-4&&y<68?col+(y+4)*28672:-1;
    const list=index>=0?this.page.at(index):this.table.get(bucket(x,y,z));if(!list)continue;
    loosen(list);
    if(col>=0){
     this.edits[col]=revision;
     if(this.removedAt&&y>=0&&y<68)this.removedAt[col+28672*flightBand(y)]=revision;
    }
    // An edited piece usually removes a contiguous batch in its
    // original insertion order. Removal swaps the last span into the
    // hole, so the next span is usually either adjacent or at the end.
    // Check identity before both shortcuts to preserve the exact order.
    let j=list.length-1;
    if(list[j]!==item){
     j=list.cursor;
     if(list[j]!==item)j=list.indexOf(item);
    }
    if(j>=0){const end=list.pop();if(j<list.length)list[j]=end;list.cursor=j+1;item.refs--;}
    if(!list.length){
     if(index<0)this.table.delete(bucket(x,y,z));
     else{
      this.page.put(index,null);this.page.spare(list);if(this.air)this.air[index]=0;
      if(this.ceiling[col]>y*U&&this.ceiling[col]<=(y+1)*U){
       let j=y-1;
       while(j>=-4&&!this.page.place[col+(j+4)*28672])j--;
       this.ceiling[col]=(j+1)*U;
       if(this.skyEdits)this.skyEdits[col>>10]=revision;
      }
     }
    }
   }
  }
 }
 // Conservative skyline over every column crossed by a short path.
 // A partial edit may leave the bound high. It can never open a false
 // path through surviving material. Longer sweeps use the full index.
 above(x,y,z,u,w){
  if(!this.ceiling||y<0)return false;
  const i=Math.floor(x),k=Math.floor(z),p=Math.floor(u),q=Math.floor(w);
  if(Math.min(i,p)<-64||Math.max(i,p)>=64||Math.min(k,q)<-160||Math.max(k,q)>=64||Math.abs(p-i)>1||Math.abs(q-k)>1)return false;
  const a=i+64+(k+160)*128,b=p+64+(q+160)*128,h=y*U;
  if(h<=this.ceiling[a]||h<=this.ceiling[b])return false;
  return i===p||k===q||h>this.ceiling[a+p-i]&&h>this.ceiling[b+i-p];
 }
 at(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
  const v=y*U;
  let list;
  if(this.page&&X>=-64&&X<64&&Y>=-4&&Y<68&&Z>=-160&&Z<64){
   const key=X+64+(Z+160)*128+(Y+4)*28672;
   if(this.air){
    // Reuse the conservative, outward-rounded flight bands. Most
    // bearing probes touch air. A miss needn't unpack a dormant wall.
    const band=this.air[key],h=(v-Y*U)*2;
    if(!band||h<(band&255)||h>=(band>>8))return null;
   }
   list=this.page.at(key);
  }else{
   const mask=this.page?.fringe;
   if(mask&&X>=-256&&X<256&&Z>=-256&&Z<256&&Y>=0&&Y<64&&
      !(mask[(X&511)+((Z&511)<<9)+((Y>>5)<<18)]&(1<<Y)))return null;
   list=this.table.get(bucket(X,Y,Z));
  }
  if(!list||v<list.lo||v>=list.hi)return null;
  if(list.length>=volumeThreshold){
   const grid=list.tight||(list.tight=splitRuns(list,X,Y,Z));
   const j=(((y-Y)*fineSide|0)*fineSide+((z-Z)*fineSide|0))*fineSide+((x-X)*fineSide|0);
   const u=x*U,w=z*U;
   for(let t=grid.start[j],stop=grid.start[j+1];t<stop;t++){
    const p=list[grid.ids[t]],a=p.a;
    if(v>=a[1]&&v<a[4]&&u>=a[0]&&u<a[3]&&w>=a[2]&&w<a[5])return p;
   }
   return null;
  }
  if(list.length>10){
   const fine=list.length>=fineThreshold;
   const side=fine?stripSide:midSide;
   const grid=list.tight||(list.tight=strips(list,X,Y,Z,side)),count=(list.length+31)>>>5,stride=count+1;
   const u=x*U,w=z*U;
   let i,j,k,t;
   if(X!==-1&&Y!==-1&&Z!==-1){
    i=((x-X)*side|0)*stride;
    j=(2*side+((y-Y)*side|0))*stride;
    k=(4*side+((z-Z)*side|0))*stride;t=side*stride;
   }else{
    // Subtracting a negative origin can round a fractional
    // coordinate up. Keep the original containing cell here.
    const c=fine?16:4,f=side/c;
    const p=((x-X)*c|0)+((z-Z)*c|0)*c+((y-Y)*c|0)*c*c;
    if(p>=c*c*c)return null;
    i=((p%c)*f+f-1)*stride;
    j=(2*side+Math.floor(p/(c*c))*f+f-1)*stride;
    k=(4*side+(Math.floor(p/c)%c)*f+f-1)*stride;t=(side+1-f)*stride;
   }
   let hot=grid[i+count]&grid[i+t+count]&grid[j+count]&grid[j+t+count]&grid[k+count]&grid[k+t+count];
   for(let tail=32;hot||tail<count;){
    let r;
    if(hot){r=31-Math.clz32(hot&-hot);hot&=hot-1;}else r=tail++;
    let bits=grid[i+r]&grid[i+t+r]&grid[j+r]&grid[j+t+r]&grid[k+r]&grid[k+t+r];
    while(bits){
     const q=list[r*32+31-Math.clz32(bits&-bits)],a=q.a;bits&=bits-1;
     if(v>=a[1]&&v<a[4]&&u>=a[0]&&u<a[3]&&w>=a[2]&&w<a[5])return q;
    }
   }
   return null;
  }
  const u=x*U,w=z*U;
  for(let j=0;j<list.length;j++){
   const p=list[j],a=p.a;
   if(v>=a[1]&&v<a[4]&&u>=a[0]&&u<a[3]&&w>=a[2]&&w<a[5]&&!plant(a[6]))return p;
  }
  return null;
 }
 // For a short flight in one metre, the endpoint and the segment
 // share an ordered set of static spans. Check each candidate once.
 // A filled endpoint has priority. A miss carries the swept result
 // in-flight, so fast chips still strike thin or incised faces.
 flight(x,y,z,u,v,w,dy){
  const ix=Math.floor(u),iy=Math.floor(v),iz=Math.floor(w);
  if(x<ix||x>=ix+1||y<iy||y>=iy+1||z<iz||z>=iz+1||
   u<ix+1e-8||u>ix+1-1e-8||v<iy+1e-8||v>iy+1-1e-8||w<iz+1e-8||w>iz+1-1e-8||
   !this.page||ix< -64||ix>=64||iy< -4||iy>=68||iz< -160||iz>=64)return undefined;
  const key=ix+64+(iz+160)*128+(iy+4)*28672,list=this.page.at(key);
  if(!list||Math.min(y,v)>list.hi*S+1e-8||Math.max(y,v)<list.lo*S-1e-8)return null;
  if(this.sieve&&list.length<=2048){
   const q=this.sieve,group=Math.imul(key,-1640531527)>>>20,f=group*4,tags=q.tag,id=key+1;
   if(tags[f]!==id&&tags[f+1]!==id&&tags[f+2]!==id&&tags[f+3]!==id){
    let slot=f;
    while(slot<f+4&&tags[slot])slot++;
    if(slot===f+4){slot=f+(q.next[group]++&3);}
    q.live=true;
    const a=ix*U,b=iy*U,c=iz*U,t=q.stock;
    let n=0;
    for(let i=0;i<list.length;i++){
     const s=list[i].a;
     if(plant(s[6]))continue;
     t[n++]=Math.max(0,(s[0]-a)*8)|(Math.max(0,(s[1]-b)*8)<<10)|(Math.max(0,(s[2]-c)*8)<<20);
     t[n++]=Math.min(639,Math.ceil((s[3]-a)*8)-1)|(Math.min(639,Math.ceil((s[4]-b)*8)-1)<<10)|(Math.min(639,Math.ceil((s[5]-c)*8)-1)<<20);
    }
    q.make(key,slot,n);
   }
  }
  const dx=u-x,dz=w-z;
  if(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<=.0109)return this.at(u,v,w);
  const a=1/(dx||1e-12),b=1/(dy||1e-12),c=1/(dz||1e-12);
  const X=u*U,Y=v*U,Z=w*U;
  let hit=null,far=1,nx=0,ny=0,nz=0;
  if(list.length<=10){
   for(let j=0;j<list.length;j++){
    const p=list[j],s=p.a;
    if(plant(s[6]))continue;
    if(Y>=s[1]&&Y<s[4]&&X>=s[0]&&X<s[3]&&Z>=s[2]&&Z<s[5])return p;
    const ax=(s[0]*S-x)*a,bx=(s[3]*S-x)*a,ay=(s[1]*S-y)*b,by=(s[4]*S-y)*b,az=(s[2]*S-z)*c,bz=(s[5]*S-z)*c;
    const tu=ax<bx?ax:bx,tv=ay<by?ay:by,tw=az<bz?az:bz;
    const r=tu>tv?(tu>tw?(tu>0?tu:0):(tw>0?tw:0)):(tv>tw?(tv>0?tv:0):(tw>0?tw:0));
    if(r<far&&r<=Math.min(ax>bx?ax:bx,ay>by?ay:by,az>bz?az:bz)){
     hit=p;far=r;nx=r===tu?(a<0?1:-1):0;ny=r===tv?(b<0?1:-1):0;nz=r===tw?(c<0?1:-1):0;
    }
   }
  }else{
   if(list.length>=volumeThreshold)return undefined;
   const side=list.length<fineThreshold?midSide:stripSide;
   const grid=list.tight||(list.tight=strips(list,ix,iy,iz,side)),count=(list.length+31)>>>5,stride=count+1;
   const L=chunk(Math.max(x,u)-ix+1e-8,side)*stride,H=(side+chunk(Math.min(x,u)-ix-1e-8,side))*stride;
   const B=(side*2+chunk(Math.max(y,v)-iy+1e-8,side))*stride,T=(side*3+chunk(Math.min(y,v)-iy-1e-8,side))*stride;
   const P=(side*4+chunk(Math.max(z,w)-iz+1e-8,side))*stride,Q=(side*5+chunk(Math.min(z,w)-iz-1e-8,side))*stride;
   let hot=grid[L+count]&grid[H+count]&grid[B+count]&grid[T+count]&grid[P+count]&grid[Q+count];
   for(let tail=32;hot||tail<count;){
    let j;
    if(hot){j=31-Math.clz32(hot&-hot);hot&=hot-1;}else j=tail++;
    let bits=grid[L+j]&grid[H+j]&grid[B+j]&grid[T+j]&grid[P+j]&grid[Q+j];
    while(bits){
     const i=j*32+31-Math.clz32(bits&-bits);bits&=bits-1;
     const p=list[i],s=p.a;
     if(Y>=s[1]&&Y<s[4]&&X>=s[0]&&X<s[3]&&Z>=s[2]&&Z<s[5])return p;
     const ax=(s[0]*S-x)*a,bx=(s[3]*S-x)*a,ay=(s[1]*S-y)*b,by=(s[4]*S-y)*b,az=(s[2]*S-z)*c,bz=(s[5]*S-z)*c;
     const tu=ax<bx?ax:bx,tv=ay<by?ay:by,tw=az<bz?az:bz;
     const r=tu>tv?(tu>tw?(tu>0?tu:0):(tw>0?tw:0)):(tv>tw?(tv>0?tv:0):(tw>0?tw:0));
     if(r<far&&r<=Math.min(ax>bx?ax:bx,ay>by?ay:by,az>bz?az:bz)){
      hit=p;far=r;nx=r===tu?(a<0?1:-1):0;ny=r===tv?(b<0?1:-1):0;nz=r===tw?(c<0?1:-1):0;
     }
    }
   }
  }
  return hit&&far>1e-7?{d:far,m:hit.a[6],nx,ny,nz,owner:hit.owner,a:hit.a}:null;
 }
 gather(x,y,z,r,out){
  for(let j=Math.floor(y-r);j<=y+r;j++)for(let k=Math.floor(z-r);k<=z+r;k++)for(let i=Math.floor(x-r);i<=x+r;i++){
   const page=this.page;
   let list;
   if(page){
    // A shock wave needs owners, not every corner of every span.
    // Walk dormant rows in their existing order. No unpack, new
    // references or recomputation of height bands for a read.
    let id;
    if(i>=-64&&i<64&&j>=-4&&j<68&&k>=-160&&k<64)id=page.place[i+64+(k+160)*128+(j+4)*28672];
    else{
     const key=bucket(i,j,k),p=address(key);
     id=p>=0?page.place[p]:page.extra.get(key);
    }
    if(!id)continue;
    if(id<0){
     const n=-id,ends=page.ends,late=n-ends.length,parts=page.stock.parts;
     const row=late<0?page.rows:page.laid[late],stop=late<0?ends[n]:row.length;
     let last=-1;
     for(let t=late<0?ends[n-1]:0;t<stop;t++){
      const owner=row[t]>>>16;
      if(owner!==last){out.add(parts[owner]);last=owner;}
     }
     continue;
    }
    list=page.lists[id];list.idle=0;
   }else list=this.table.get(bucket(i,j,k));
   if(!list||!list.length)continue;
   // These are ordered Sets. A long wall or road can contribute
   // hundreds of adjacent runs from the same owner.
   let last=list[0].owner;out.add(last);
   for(let h=1;h<list.length;h++){
    const owner=list[h].owner;
    if(owner!==last){out.add(owner);last=owner;}
   }
  }
 }
 // Walk the hash one bucket at a time. We only have to test large slabs
 // once, even when a ray skims a road for a hundred metres.
 // An omitted owner is local to this ray. Never remove its spans from
 // the shared buckets, or another player's shot would miss them too.
 ray(x,y,z,dx,dy,dz,far=130,leaves=true,omit=null){
  let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
  // Most moving corners cross no metre boundary and start in open air.
  // Reject those before the three reciprocals and the grid walk. A
  // boundary or a near-boundary endpoint still uses the ordered walk.
  if(!leaves&&far<=1&&this.page&&ix>=-64&&ix<64&&iy>=-4&&iy<68&&iz>=-160&&iz<64){
   const u=x+dx*far,v=y+dy*far,w=z+dz*far;
   if(u>ix+1e-8&&u<ix+1-1e-8&&v>iy+1e-8&&v<iy+1-1e-8&&w>iz+1e-8&&w<iz+1-1e-8){
    const key=ix+64+(iz+160)*128+(iy+4)*28672;
    if(this.air){
     const band=this.air[key];
     if(!band||Math.min(y,v)>iy+(band>>8)*.00625+1e-7||Math.max(y,v)<iy+(band&255)*.00625-1e-7)return null;
    }else if(!this.page.place[key])return null;
    // A whole sweep in one bucket visits every candidate only once.
    // Test in the identical order, without grid traversal or marking
    // the unshared spans. Longer paths still need the ordered walk.
    const list=this.page.at(key);
    if(!list||Math.min(y,v)>list.hi*S+1e-8||Math.max(y,v)<list.lo*S-1e-8)return null;
    if(omit==null){
     const a=1/(dx||1e-12),b=1/(dy||1e-12),c=1/(dz||1e-12);
     if(list.length>10)return list.length>=volumeThreshold?
       shortRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,++this.seen):
       stripRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,++this.seen);
     let hit=null,nx=0,ny=0,nz=0;
     for(let j=0;j<list.length;j++){
      const item=list[j],k=item.a;if(plant(k[6]))continue;
      const ax=(k[0]*S-x)*a,bx=(k[3]*S-x)*a,ay=(k[1]*S-y)*b,by=(k[4]*S-y)*b,az=(k[2]*S-z)*c,bz=(k[5]*S-z)*c;
      const tu=ax<bx?ax:bx,tv=ay<by?ay:by,tw=az<bz?az:bz;
      const r=tu>tv?(tu>tw?(tu>0?tu:0):(tw>0?tw:0)):(tv>tw?(tv>0?tv:0):(tw>0?tw:0));
      if(r<far&&r<=Math.min(ax>bx?ax:bx,ay>by?ay:by,az>bz?az:bz)){
       hit=item;far=r;nx=r===tu?(a<0?1:-1):0;ny=r===tv?(b<0?1:-1):0;nz=r===tw?(c<0?1:-1):0;
      }
     }
     return hit?{d:far,m:hit.a[6],nx,ny,nz,owner:hit.owner,a:hit.a}:null;
    }
   }
  }
  const a=1/(dx||1e-12),b=1/(dy||1e-12),c=1/(dz||1e-12);
  let tx=((dx<0?ix:ix+1)-x)*a,ty=((dy<0?iy:iy+1)-y)*b,tz=((dz<0?iz:iz+1)-z)*c;
  const sx=dx<0?-1:1,sy=dy<0?-1:1,sz=dz<0?-1:1;
  let hit=null,t=0;
  const frame=++this.seen;
  let stop=far;
  // Clip very long sweeps to the occupied district. A whole bucket
  // of padding at each face protects grazing hits. Never reorder the
  // visited cells or change the distance passed to the intersection
  // test. Removed runs may leave a larger, conservative extent.
  if(!(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))*far<=64)){
   if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(dz))return null;
   const enter=Math.max(0,((dx<0?this.x1+2:this.x0-1)-x)*a,((dy<0?this.y1+2:this.y0-1)-y)*b,((dz<0?this.z1+2:this.z0-1)-z)*c);
   stop=Math.min(far,((dx<0?this.x0-1:this.x1+2)-x)*a,((dy<0?this.y0-1:this.y1+2)-y)*b,((dz<0?this.z0-1:this.z1+2)-z)*c);
   if(enter>stop)return null;
  }
  while(t<=stop){
   const list=this.page&&ix>=-64&&ix<64&&iy>=-4&&iy<68&&iz>=-160&&iz<64?
    this.page.at(ix+64+(iz+160)*128+(iy+4)*28672):this.table.get(bucket(ix,iy,iz));
   if(list&&!leaves&&far<=1&&(Math.min(y,y+dy*far)>list.hi*S+1e-8||Math.max(y,y+dy*far)<list.lo*S-1e-8)){
    // The entire segment passes above or below the solid layers.
   }else if(list&&list.length>10&&!leaves&&far<=1&&omit==null){
    const q=list.length>=volumeThreshold?shortRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,frame):
     stripRay(list,x,y,z,dx,dy,dz,a,b,c,far,ix,iy,iz,frame);
    if(q){hit=q;stop=far=q.d;}
   }else if(list)for(const item of list){
    if(item.last===frame)continue;item.last=frame;
    if(omit!=null&&item.owner===omit)continue;
    const k=item.a;if(!leaves&&plant(k[6]))continue;
    let q=rayBox(k,x,y,z,a,b,c,far);
    // A curved shell occupies only part of its stock. Clip the precise
    // shot to this surviving piece, on both the player and solver grids.
    if(q&&leaves&&this.shotSkin)q=this.shotSkin(q,item.owner,k,x,y,z,dx,dy,dz,far);
    if(q&&q.d<far){hit=q;stop=far=q.d;hit.owner=item.owner;hit.a=k;}
   }
   if(tx<ty&&tx<tz){ix+=sx;t=tx;tx+=Math.abs(a);}
   else if(ty<tz){iy+=sy;t=ty;ty+=Math.abs(b);}
   else{iz+=sz;t=tz;tz+=Math.abs(c);}
  }
  return hit;
 }
}
