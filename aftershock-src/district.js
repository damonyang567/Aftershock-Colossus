import {fitDraw as updateAxis} from './drawBounds.js';
import {Arena} from './arena.js';
import {S} from './solid/runs.js';
import {masonryJoints} from './stone.js';
// A whole car contains thousands of tiny pressed sections. A block
// can be outside a reflection or a telephoto view in its entirety.
// Give the engine one conservative culling box per busy street cell.
// Only detached and edited pieces need the motion pass. Group the
// quieter streets into wider blocks rather than drawing them in it.
// A span too thin to show in a mirror, in the cube of the street or in
// the far shadows: a glazing bar, a bolt, a lip. A pressed panel is made
// of strips that only together are its body, so it counts by its face.
function slender(dx,dy,dz,w){
 let p=dx*S,q=dy*S,r=dz*S,t;
 if(p>q){t=p;p=q;q=t;}if(q>r){t=q;q=r;r=t;}if(p>q)q=p;
 return w&128?q*r<.004:q<.1;
}
// The same words, span for span.
function same(a,b){
 if(a===b)return true;
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}
// Record the bounds during classification. Oversize and sparse rows
// can then move into a wider cell without unpacking their spans again.
// A row's words are its patch's own: 'kind' is its mark in the list that
// says for each span of the city which of its patch's rows it lies in.
function rowFor(id,patch,kind){
 return {id,kind,count:0,whole:0,patch,padded:false,x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity,block:null,order:0,start:0};
}
function include(row,x0,y0,z0,x1,y1,z1,word){
 // A formed panel or a curved bronze lip can project beyond its box.
 if((word&128)||(word&127)===55)row.padded=true;
 if(x0<row.x)row.x=x0;if(y0<row.y)row.y=y0;if(z0<row.z)row.z=z0;
 if(x1>row.X)row.X=x1;if(y1>row.Y)row.Y=y1;if(z1>row.Z)row.Z=z1;
 row.count++;
}
// The broad spans of a patch and its thin ones.
function sift(patch,kinds){
 const src=patch.src,rows=[rowFor(patch.id,patch,0),rowFor(patch.id,patch,1)];
 for(let i=0,j=patch.at;i<src.length;i+=4,j++){
  const b=src[i+1],a=src[i],c=src[i+2],w=src[i+3];
  let x0,y0,z0,x1,y1,z1;
  if(b<1073741824){
   x0=((a&524287)-262144)*.125;y0=((b&131071)-65536)*.125;z0=((c&524287)-262144)*.125;
   x1=x0+((a>>>19)+1)*.125;y1=y0+((b>>>17)+1)*.125;z1=z0+((c>>>19)+1)*.125;
  }else{
   x0=(a&65535)-32768;x1=(a>>>16)-32768;
   y0=(b&65535)-32768;y1=(b>>>16)-32768;
   z0=(c&65535)-32768;z1=(c>>>16)-32768;
  }
  const k=kinds[j]=+slender(x1-x0,y1-y0,z1-z0,w);
  include(rows[k],x0,y0,z0,x1,y1,z1,w);
 }
 return rows;
}
// The skyline is one patch that is never cut. Its far ends lie half a
// kilometre apart, so it goes by the same wide cells as a quiet street.
const skylineCell=88;
function quarters(patch,kinds){
 const src=patch.src,cells=new Map(),rows=[];
 for(let i=0,j=patch.at;i<src.length;i+=4,j++){
  const b=src[i+1],a=src[i],c=src[i+2],w=src[i+3];
  let x0,y0,z0,x1,y1,z1;
  if(b<1073741824){
   x0=((a&524287)-262144)*.125;y0=((b&131071)-65536)*.125;z0=((c&524287)-262144)*.125;
   x1=x0+((a>>>19)+1)*.125;y1=y0+((b>>>17)+1)*.125;z1=z0+((c>>>19)+1)*.125;
  }else{
   x0=(a&65535)-32768;x1=(a>>>16)-32768;
   y0=(b&65535)-32768;y1=(b>>>16)-32768;
   z0=(c&65535)-32768;z1=(c>>>16)-32768;
  }
  const at=Math.round((x0+x1)*S/(2*skylineCell))+64*Math.round((z0+z1)*S/(2*skylineCell));
  let k=cells.get(at);
  if(k===undefined){cells.set(at,k=rows.length);rows.push(rowFor(patch.id,patch,k));}
  kinds[j]=k;include(rows[k],x0,y0,z0,x1,y1,z1,w);
 }
 return rows;
}
function region(row,bins,cell){
 const {id,x,y,z,X,Y,Z}=row;
 if(cell===12&&Math.max(X-x,Y-y,Z-z)*S>cell)return null;
 const kx=Math.round((x+X)*S/(2*cell)),ky=Math.round((y+Y)*S/(2*cell)),kz=Math.round((z+Z)*S/(2*cell));
 const key=id===999999?`${x},${y},${z}`:kx+256*ky+65536*kz;
 let b=bins.get(key);
 if(!b){b=block();bins.set(key,b);}
 append(b,row);return row;
}
function block(){
 return {items:[],cut:null,total:0,padded:false,x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity};
}
function append(b,row){
 if(row.padded)b.padded=true;
 b.x=Math.min(row.x,b.x);b.y=Math.min(row.y,b.y);b.z=Math.min(row.z,b.z);
 b.X=Math.max(row.X,b.X);b.Y=Math.max(row.Y,b.Y);b.Z=Math.max(row.Z,b.Z);
 row.block=b;row.order=b.items.length;b.items.push(row);b.total+=row.count;
}
// A parked car can have more faces than an entire block. Keep its
// bounds separate from a distant neighbour, preserving draw order
// through every split so coplanar ties keep the same winner.
function partition(b){
 if(b.items.length<2||b.total<4096||!b.items.some(row=>row.count>=4096))return [b];
 const out=[];let part=block();
 for(const row of b.items){
  const heavy=row.count>=4096;
  if(heavy&&part.total){out.push(part);part=block();}
  append(part,row);
  if(heavy){out.push(part);part=block();}
 }
 if(part.total)out.push(part);
 return out;
}
// Prefer a single upload. If the browser refuses the staging array,
// keep complete spans together down to one 4 KiB batch.
function stageRows(rows){
 for(;;){
  try{return new Uint32Array(4*rows);}
  catch(error){
   if(!(error instanceof RangeError)||rows<=256)throw error;
   rows=Math.max(256,Math.ceil(rows/4));
  }
 }
}
export class District{
 // 'stock' and 'loose' are the GPU's buffers, arrays of no length: it
 // makes them as long as what is handed to them. 'room' and 'most' are
 // in spans.
 constructor(stock,room,loose,most,show,growTo=most){
  // First and last row of what was written, pair by pair, for coverage.js:
  // a row under 'base' stands, the loose ones are numbered from 2**24 on.
  this.news=[];this.shipStock=0;
  this.edits=new Set();this.extent=null;
  this.stock=stock;this.room=room;this.show=show;this.kinds=null;this.first=[];
  // The patches the street was arranged from, and those that stand so now.
  this.homes=new Map();this.fixed=new Map();
  // The thin spans stand behind the broad ones, from row 'broad' on.
  this.broad=0;
  this.blocks=[];this.displaced=new Set();this.count=0;this.base=0;this.dirty=false;this.overflow=false;
  this.loose=new Arena(loose,most,undefined,growTo);
 }
 put(id,src){
  if(this.first){if(src)this.first.push([id,src]);return;}
  const patch=this.homes.get(id),home=!!patch&&!!src&&same(src,patch.original||patch.src);
  if(patch&&home!==this.fixed.has(id)){
   // A patch that was cut or released leaves its rows, and another cut
   // takes pages of the loose arena. One that is whole again, in a rewind
   // or a new round, has its old rows back.
   if(home)this.fixed.set(id,patch);else this.fixed.delete(id);
   for(const row of patch.rows){
    const b=row.block,n=home?row.whole:0;
    if(!b.cut||row.order<b.cut.order)b.cut=row;
    this.displaced.add(b);
    this.count+=n-row.count;row.count=n;
   }
   this.dirty=true;
  }
  // On a late join, an already damaged hull can overflow the standing
  // budget. Its fallback stock must never spill into the visible loose pass.
  if(home||id<this.shipStock)src=null;
  if(id<1000000){
   if(src?.length)this.edits.add(id);
   else this.edits.delete(id);
   this.extent=null;
  }
  const before=this.loose.count;
  this.loose.put(id,src&&this.joints?this.joints(src):src);this.count+=this.loose.count-before;
  if(this.loose.dirty)this.dirty=true;
  this.overflow=this.loose.overflow;
 }
 retry(){
  if(!this.loose.overflow)return;
  const before=this.loose.count;
  this.loose.retry();this.count+=this.loose.count-before;
  if(this.loose.dirty)this.dirty=true;
  this.overflow=this.loose.overflow;
 }
 close(){
  const before=this.loose.count;
  this.loose.close();this.count+=this.loose.count-before;
  if(this.loose.dirty)this.dirty=true;
 }
 arrange(){
  if(!this.first)return;
  this.joints=masonryJoints(this.first);
  const unbounded=[],layers=[[new Map(),new Map()],[new Map(),new Map()]];
  let used=0;
  const kinds=this.kinds=new Uint8Array(Math.min(this.room,this.first.reduce((n,[,src])=>n+src.length/4,0)));
  for(const [id,src] of this.first){
   if(id>999999||used+src.length/4>this.room){unbounded.push([id,src]);continue;}
   const patch={id,src,at:used,rows:[]};
   used+=src.length/4;
   const skyline=id===999999,parts=skyline?quarters(patch,kinds):sift(patch,kinds);
   for(let k=0;k<parts.length;k++){
    const row=parts[k];if(!row.count)continue;
    const [bins,outer]=layers[skyline?0:k];
    if(!region(row,bins,12))region(row,outer,22);
   }
   const display=this.joints(src);
   if(display!==src){patch.original=src;patch.src=display;}
   this.homes.set(id,patch);this.fixed.set(id,patch);
  }
  this.first=null;
  for(let k=0;k<2;k++){
   if(k)this.broad=this.base;
   const [bins,outer]=layers[k];
   for(const [key,b] of bins)if(b.total<310){
    for(const row of b.items)region(row,outer,22);
    bins.delete(key);
   }
   for(const b of [...bins.values(),...outer.values()].flatMap(partition)){
    const at=[(b.x+b.X)*.5*S,(b.y+b.Y)*.5*S,(b.z+b.Z)*.5*S];
    // Plain static boxes have their exact endpoints and never move.
    // Keep the full projection margin for shaped panels and windscreens.
    const pad=b.padded?3:.2;
    const size=[(b.X-b.x)*S+pad,(b.Y-b.y)*S+pad,(b.Z-b.z)*S+pad];
    b.base=this.base;b.num=this.blocks.length;b.live=b.total;
    b.kind=k?"trims":"fixed";
    b.where=[1,...at];b.reach=size;
    b.view=this.show(b.kind,at,size,b.base,b.live);this.blocks.push(b);
    for(const row of b.items){
     row.start=this.base;row.whole=row.count;row.patch.rows.push(row);this.base+=row.count;
    }
   }
  }
  this.count=this.base;
  for(const [id,src] of unbounded)this.put(id,src);
  this.begin=this.dirty=true;
 }
 // The loose draw combines stationary cuts with rigid bodies. Follow
 // the displayed centres (including interpolated and replay frames).
 // A camera looking away can now skip the entire collapse at once.
 fit(view,bodies,grid){
  if(!this.loose?.count)return;
  if(!this.extent){
   // The standing index records its exact minimum and maximum
   // occupied metre during insertion. One record per patch suffices.
   const b=this.extent=block();
   for(const id of this.edits){
    const p=grid.parts.get(id);
    if(!p?.raw.length){b.x=b.y=b.z=-550;b.X=b.Y=b.Z=550;break;}
    b.x=Math.min(b.x,p.minX);b.y=Math.min(b.y,p.minY);b.z=Math.min(b.z,p.minZ);
    b.X=Math.max(b.X,p.maxX+1);b.Y=Math.max(b.Y,p.maxY+1);b.Z=Math.max(b.Z,p.maxZ+1);
   }
  }
  const b=this.extent;
  let x=b.x,y=b.y,z=b.z,X=b.X,Y=b.Y,Z=b.Z;
  for(let i=4;i<bodies.length;i+=4){
   const r=bodies[i+3];if(!r)continue;
   const u=bodies[i],v=bodies[i+1],w=bodies[i+2];
   x=Math.min(x,u-r);y=Math.min(y,v-r);z=Math.min(z,w-r);
   X=Math.max(X,u+r);Y=Math.max(Y,v+r);Z=Math.max(Z,w+r);
  }
  // Expand whole metres to avoid rewriting the box for every slight
  // motion. Three metres encloses even the diagonal of a bent panel.
  if(x>X){x=y=z=-550;X=Y=Z=550;}
  updateAxis(view,"x",x,X);updateAxis(view,"y",y,Y);updateAxis(view,"z",z,Z);
 }
 // Repair an interrupted live edit from the current, already damaged city.
 // Inspect one block on quiet frames and all blocks at the first cut.
 recover(){
  if(!this.blocks.length)return;
  const firstCut=!this.checkedCut&&this.displaced.size>0;
  if(firstCut)this.checkedCut=true;
  const intact=b=>{
   const v=b.view,g=v?.slab;
   return g&&g.start===b.base&&g.draw===b.live&&g.facets===3*b.live&&v[b.kind];
  };
  this.probe=((this.probe||0)+1)%this.blocks.length;
  if(!firstCut&&intact(this.blocks[this.probe]))return;
  for(const b of this.blocks){
   if(intact(b))continue;
   if(b.view?.at)destroy(b.view);
   b.view=this.show(b.kind,b.where.slice(1),b.reach,b.base,b.live);
   this.dirty=this.begin=true;
  }
 }
 get range(){return this.base+this.loose.count;}
 // The words of some of a patch's rows, each from its own place on:
 // 'at' holds a place in 'out' for every row asked, by its mark.
 words(patch,at,out){
  const src=patch.src,kinds=this.kinds;
  for(let i=0,j=patch.at;i<src.length;i+=4,j++){
   const o=at[kinds[j]];
   if(o===undefined)continue;
   at[kinds[j]]=o+4;
   out[o]=src[i];out[o+1]=src[i+1];out[o+2]=src[i+2];out[o+3]=src[i+3];
  }
 }
 // Low-memory path only. Blocks and rows are already in draw order.
 // Stream each row once across as many batches as needed, retaining
 // the zeroed tails of shortened blocks and all original offsets.
 stream(out,first,end,blocks,from=0){
  const flush=()=>{
   const n=out.length;
   gpu.writeBuffer(this.stock,first*4,n,out);
   first+=n/4;
   if(first<end)out=stageRows(Math.min(n/4,end-first));
  };
  for(const b of blocks)for(let k=from;k<b.items.length;k++){
   const row=b.items[k];if(!row.count)continue;
   const {src,at}=row.patch;
   let pos=row.start;
   for(let i=0,j=at;i<src.length;i+=4,j++){
    if(this.kinds[j]!==row.kind)continue;
    if(pos>=end)throw new RangeError("Span exceeds district upload");
    while(pos>=first+out.length/4)flush();
    const o=(pos++-first)*4;
    out[o]=src[i];out[o+1]=src[i+1];out[o+2]=src[i+2];out[o+3]=src[i+3];
   }
  }
  while(first<end)flush();
 }
 upload(){
  if(!this.dirty)return;
  for(const b of this.displaced){
   // Before the first row that went or came back, every live row is
   // already in its final position on both sides of the transfer.
   const first=b.cut.start,from=b.cut.order;
   let at=first;
   for(let j=from;j<b.items.length;j++){const e=b.items[j];e.start=at;at+=e.count;}
   const end=Math.max(at,b.base+b.live);
   const send=!this.begin&&end>first;
   const out=send?stageRows(end-first):null;
   const split=send&&out.length<4*(end-first);
   if(send&&!split){
    const to=[];
    for(let j=from;j<b.items.length;j++){
     const e=b.items[j];if(!e.count)continue;
     if(e.patch.rows.length===1){out.set(e.patch.src,4*(e.start-first));continue;}
     to.length=0;to[e.kind]=4*(e.start-first);this.words(e.patch,to,out);
    }
   }
   b.cut=null;
   // The write says the block it changed, so a kept shadow is drawn
   // again inside that block alone.
   if(send){
    if(split)this.stream(out,first,end,[b],from);
    else gpu.writeBuffer(this.stock,first*4,out.length,out);
    this.news.push(first,end);
    gpu.dirty(this.stock,b.where,b.reach);
   }
   const group=b.view.slab;
   b.live=at-b.base;group.draw=b.live;group.facets=b.live*3;
  }
  this.displaced.clear();
  if(this.begin&&this.base){
   const out=stageRows(this.base);
   if(out.length<4*this.base)this.stream(out,0,this.base,this.blocks);
   else{
    const to=[];
    for(const patch of this.fixed.values()){
     if(patch.rows.length===1){out.set(patch.src,4*patch.rows[0].start);continue;}
     to.length=0;
     for(const row of patch.rows)to[row.kind]=4*row.start;
     this.words(patch,to,out);
    }
    gpu.writeBuffer(this.stock,0,out.length,out);
   }
   this.news.push(0,this.base);
  }
  this.loose.changes((lo,hi)=>this.news.push(2**24+lo,2**24+hi));
  this.loose.upload();this.dirty=this.begin=false;
 }
}
