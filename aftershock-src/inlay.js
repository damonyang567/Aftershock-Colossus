// Fitted surfaces have an independent output budget. The full spans
// remain in the simulation, aiming grid and recorder. Publication of
// an extracted skin is atomic, so a superseded cut cannot close a
// newer opening or take over a reused body number.
import {joinMats} from './lacing.js';
import {joinNeck,formNeck} from './lampNeck.js';
import {state as s} from './state.js';
import {blendSurface} from './solid/blend.js';
import {formSurface} from './formed.js';
import {Arena} from './arena.js';
import {Pages,runs} from './pages.js';
import {SkinBlocks} from './skinBlocks.js';
import {cutStone} from './solid/mineral.js';
import {lightLanded,resetLight} from './weather.js';
import {blocks} from './thin.js';
import {barrelSurface} from './solid/barrel.js';
// The skins' points and faces, in pages of 256 rows. Only the GPU holds
// them: the engine makes this buffer as long as what is handed to it, so
// a standing city, which has none, pays for none. A skin lies in any free
// pages, and the book ahead of them says which, in order, and beside each
// how many pages of the skin lie before it. So a new skin moves no other,
// however full the table is, and the number of a row in the book's order
// is enough to find the whole skin from it.
const sheets=8192,leaf=1024,bookRoom=2*sheets;
export const inlayData=new Uint32Array(0);
export const pageTable=`const hullBook=${bookRoom/4}u;
fn hullPage(slot:u32)->u32{return cityFxHull[slot>>2u][slot&3u];}
fn hullAt(base:u32,i:u32)->vec4u{
 return cityFxHull[hullBook+(hullPage(base+(i>>8u))&8191u)*256u+(i&255u)];
}
fn hullBase(row:u32)->u32{return (row>>8u)-(hullPage(row>>8u)>>13u);}`;
// The spans under cut skins and under the original cast stock, which
// shade and block as they did and are not drawn.
// A short fitting can occupy only a few rows. Small pages recover the
// gaps between them. Keep room for more as damage exposes fresh faces,
// without charging every opening street for the maximum.
const shadeStart=114688,shadeLimit=1048576,shadeSpan=8;
// How far, in meters, the faces of a skin may stray where it is seen from
// farther off: thin.js makes a list for each, and 'levels' of a row holds
// them behind the whole skin. What the eye takes strays by less than a
// pixel, what the sun and the mirrors take by less than one of their own,
// which are coarser.
const reaches=[.006,.025,.08];
// Only reject well inside the current level's hysteresis band. Within
// a nanometre of either threshold, use the original precise test below.
function stays(k,n,pixel){
 return (!k||pixel>reaches[k-1]*.9+1e-9)&&(k+1===n||pixel<reaches[k]*1.1-1e-9);
}
const thinFrom=160,thinBytes=pointer.touch?3e6:12e6;
export const shieldData=new Uint32Array(0);
// Where the plates of every skin lie that is drawn now: in blocks of up to
// 'block' plates that stand together. A block says its box in the skin's own
// frame, the body that carries it, and in one word the number of its first
// plate in the book's order and how many follow. coverage.js lists the blocks
// that a lens sees, and one draw shows them all. What a skin that comes, goes
// or takes another level changes in it goes in the same step as the pages it
// points to (skinBlocks.js).
export const skinTable=new Uint32Array(0);
function reach(row,f,i,k,x,y,z,rx,ry,rz){
 const mid=f[i]*x+f[i+4]*y+f[i+8]*z+f[i+12],extent=Math.abs(f[i])*rx+Math.abs(f[i+4])*ry+Math.abs(f[i+8])*rz;
 row.box[k]=mid-extent;row.box[k+3]=mid+extent;
}
// Release 1001 took the points and faces of the street's own skins away from
// pages that were open: such an array has no length. Those skins are fitted
// again from their spans.
const gone=skin=>!!skin&&!(skin.points?.length&&skin.quads?.length);
export class Inlay{
 constructor(reply){
  this.reply=reply;
  // A live edit of this file begins a new table. What an older one drew
  // goes, and step() shows every page of the city again.
  this.heir=!!s.skinned;
  this.pending=new Map();
  this.seq=0;this.worker=null;this.begun=0;this.generation=0;this.running=new Map();this.spans=0;
  this.reset();
 }
 // A live page may still have rows from before the table of blocks or a fixed-size shadow
 // table. Its old page offsets cannot be used with the new row span.
 legacy(){
  return !(this.counts?.length>2)||this.shield.span!==shadeSpan||!this.shield.reserve;
 }
 inherit(){
  this.reset();this.heir=true;
 }
 reset(){
  if(this.worker&&this.legacy())this.helper(true);
  this.generation++;this.ready=[];this.readyBytes=0;
  this.pending.clear();
  this.shapes=new Map();this.fresh=new Set();this.kept=new Set();
  this.mobile=null;
  this.thick=[];this.thickBytes=0;this.thinning=null;this.thinned=null;
  // The skins in the order of their rows in the book.
  this.rows=[];this.turned=true;this.counts=[0,0,0];this.room=new Pages(sheets);
  this.shield=new Arena(shieldData,shadeStart,shadeSpan);
 }
 remove(id){
  const row=this.shapes.get(id);
  this.pending.delete(id);
  this.shield.put(id,null);
  if(!row)return;
  if(row.body)this.mobile?.moving.delete(row);
  for(const level of new Set(row.levels))this.drop(level,row);
  if(row.p){this.kept.add(row.p);if(!row.p.filmed)this.forget(row.p);}
  this.shapes.delete(id);this.turned=true;
 }
 drop(level,row){
  this.rows.splice(this.rows.indexOf(level),1);this.fresh.delete(level);
  if(level!==row||!row.p)for(const page of level.pages)this.room.free(page);
 }
 // A fitted surface lies on the GPU alone. One that the replay can come
 // back to keeps its pages there until the replay is past it or a new one
 // would make the table longer: then it is fitted again if it is ever shown.
 forget(p){
  if(!this.kept.delete(p))return;
  for(const page of p.fitted?.pages||[])this.room.free(page);
  p.fitted=null;
 }
 put(p,arena){
  if(this.legacy())this.inherit();
  const id=p.id;
  this.remove(id);
  if(gone(p.skin))p.skin=null;
  const raw=p.data;
  // Keep the opening stock as a fallback until the ship art loads. Never
  // move a cut collision box to the loose draw, which is visible aboard.
  // The full packet still updates the aiming grid, replay and deck edges.
  if(!raw||!p.n||id<arena.shipStock&&!p.opens){arena.put(id,null);return;}
  if(p.skin&&p.blend)blendSurface(p.skin);
  if(p.skin&&this.show(p,p.skin,arena))return;
  const src=raw.subarray(0,p.n*4);
  if(p.n>=24&&id!==999999){
   // Its pages are of this table, or it has none.
   if(p.fitted?.room!==this.room)p.fitted=null;
   if(p.fitted){if(this.show(p,p.fitted,arena))return;}
   else for(let i=1;i<src.length;i+=4)if(src[i]<1073741824&&cutStone(src[i+2])){this.pending.set(id,p);break;}
  }
  // A fitted cut has its own independent surface publication.
  if(!p.skin&&p.n>=5&&id!==999999&&!this.pending.has(id)){
   let band=p.band;
   if(band===undefined){
    band=joinMats(src);
    if(band)band.faces=formSurface(band.faces);
    if(p.opens)p.band=band;
   }
   if(band&&this.shield.reserve(band.solid.length/4,shadeLimit)){
    this.shield.put(id,band.solid);
    arena.put(id,band.faces);return;
   }
  }
  // What the street opened with comes back with every round: its faces
  // are made once.
  const faces=p.faces||formSurface(src);
  if(p.opens)p.faces=faces;
  arena.put(id,faces);
 }
 show(p,skin,arena){
  if(!this.shield.reserve(skin.shade.length/4,shadeLimit))return false;
  const id=p.id,a=skin.lo,b=skin.hi,fixed=id<1000000,body=fixed?0:id-1000000;
  const row={skin:null,p:skin===p.skin?null:p,pages:skin.pages,body,lo:a,hi:b,casts:skin.solid?skin.shade.length/4:0,box:Array.from([...a,...b],x=>x/80),base:0,points:skin.corners,draw:skin.faces,levels:[],taken:[0,0]};
  row.levels.push(row);
  if(row.pages)this.kept.delete(p);
  else{
   if(body&&skin.neck)skin=joinNeck(row,skin);
   // Only the full-detail pages change. The original mesh remains
   // the input to the distance levels, replay, aiming and shadows.
   const near=skin.barrelPairs?barrelSurface(skin):skin;
   row.skin=near;row.points=near.points.length/4;row.draw=near.quads.length/4;
   // A lamp's neck bends with its pole: its points are written anew.
   near.blocks=row.neck?blocks(near.points,near.quads,2):near.blocks||blocks(near.points,near.quads);
   const need=Math.ceil((row.points+row.draw)/256);
   while(need>this.room.gaps&&this.kept.size)this.forget(this.kept.values().next().value);
   if(need>this.room.left)return false;
   row.pages=this.room.take(need,id);
  }
  row.blocks=(row.skin||skin).blocks;this.seat(row);this.turned=true;
  // A wall that a shot has cut gets none: the next shard changes it again, it
  // lies near, and its faces are what the blast left, few of them spare.
  if(row.skin&&!row.neck&&row.draw>=thinFrom&&(p.opens||skin===p.skin)){
   const bytes=skin===p.skin?0:skin.points.byteLength+skin.quads.byteLength;
   if(this.thickBytes+bytes<=thinBytes){this.thickBytes+=bytes;this.thick.push({id,row,points:skin.points,quads:skin.quads,bytes});}
  }
  this.shapes.set(id,row);this.fresh.add(row);
  if(body)this.mobile?.moving.add(row);
  arena.put(id,skin.other.length?formSurface(skin.other):null);
  this.shield.put(id,skin.shade);
  return true;
 }
 fit(frames){
  if(this.legacy())this.inherit();
  for(const row of this.mobile?.moving||this.shapes.values()){
   if(!row.body)continue;
   const j=row.body*16,a=row.lo,b=row.hi;
   if(!(j>0&&frames[j+15]>.5&&j<131072))continue;
   if(row.neck){
    const words=formNeck(row.neck,frames,j,s.status?.wiredPosts);
    if(words)for(let i=0;i<words.length;){
     const at=row.neck.at+i,k=at%leaf,n=Math.min(leaf-k,words.length-i);
     const dst=bookRoom+row.pages[at>>>10]*leaf+k;
     gpu.writeBuffer(inlayData,dst,n,n===words.length?words:words.subarray(i,i+n));i+=n;
    }
   }
   if(row.levels.length<2)continue;
   const x=(a[0]+b[0])/160,y=(a[1]+b[1])/160,z=(a[2]+b[2])/160;
   const rx=(b[0]-a[0])/160,ry=(b[1]-a[1])/160,rz=(b[2]-a[2])/160;
   for(let k=0;k<3;k++)reach(row,frames,j+k,k,x,y,z,rx,ry,rz);
  }
 }
 // Keep the worker busy between presentation frames. Bound the
 // returned geometry waiting for upload to one modest batch, plus at
 // most the jobs already in flight. Only step() publishes a completed surface.
 helper(rebind=false){
  if(!this.worker||rebind){
   this.worker??=new Worker('polish.js',{apart:true});
   this.worker.onmessage=e=>{
    if(e.data.forecast){this.reply?.(e.data);return;}
    if(e.data.light){lightLanded(e.data);return;}
    // An update to its file starts it again, with none of the city, and
    // so does an iPhone that wanted its memory.
    if(e.data.start){
     // The first greeting precedes the answer to a job already posted.
     if(this.begun++){
      resetLight();this.thinning=null;
      // What it had in hand went with it.
      for(const {id,p,generation} of this.running.values())
       if(generation===this.generation&&!this.pending.has(id))this.pending.set(id,p);
      this.running.clear();this.spans=0;this.dispatch();
     }
     return;
    }
    if(e.data.levels){
     if(this.thinning&&this.thinning.seq===e.data.seq){this.thinned={job:this.thinning,levels:e.data.levels};this.thinning=null;}
     return;
    }
    const {seq,patch}=e.data,job=this.running.get(seq);
    if(!job)return;
    this.running.delete(seq);this.spans-=job.p.n;
    if(job.generation===this.generation&&patch){
     patch.size=patch.points.byteLength+patch.quads.byteLength+patch.shade.byteLength+patch.other.byteLength;
     this.readyBytes+=patch.size;
     this.ready.push({id:job.id,p:job.p,patch});
    }
    this.dispatch();
   };
  }
  return this.worker;
 }
 dispatch(){
  if(this.legacy())this.inherit();
  if(!this.pending.size){this.slim();return;}
  // A refused worker start leaves every surface in the normal queue.
  try{this.helper();}
  catch(error){
   if(error?.name==='RangeError'||error?.name==='QuotaExceededError')return;
   throw error;
  }
  // One FIFO worker. A short look-ahead keeps tiny fragments from
  // paying a round trip to the main thread before every job.
  while(this.pending.size&&this.running.size<4&&
    this.running.size+this.ready.length<16&&this.readyBytes<2097152){
   const [id,p]=this.pending.entries().next().value;
   if(this.running.size&&this.spans+p.n>8192)return;
   // Under memory pressure leave the full surface visible and the
   // polish job queued. A later step can try the same copy again.
   let raw;
   try{raw=p.data.slice(0,p.n*4);}
   catch(error){if(error instanceof RangeError)return;throw error;}
   // The worker cannot reply until this turn ends. Reserve its slot
   // only after the transfer succeeds or a refused post blocks the FIFO.
   const seq=this.seq+1;
   try{this.worker.postMessage({seq,raw,roof:p.roof,curb:p.curb,dial:p.dial},[raw.buffer]);}
   catch(error){
    if(error?.name==='RangeError'||error?.name==='QuotaExceededError')return;
    throw error;
   }
   this.seq=seq;this.pending.delete(id);
   this.running.set(seq,{id,p,generation:this.generation});this.spans+=p.n;
  }
 }
 // With no cut left to fit, the worker thins one skin at a time.
 slim(){
  while(this.thick.length&&!this.running.size&&!this.thinning&&!this.thinned){
   const job=this.thick[0];
   if(this.shapes.get(job.id)===job.row){
    try{
     const points=job.points.slice(),quads=job.quads.slice(),seq=++this.seq;
     this.helper().postMessage({seq,points,quads,reaches},[points.buffer,quads.buffer]);
     this.thinning={row:job.row,id:job.id,seq};
    }catch(error){
     if(error?.name==='RangeError'||error?.name==='QuotaExceededError')return;
     throw error;
    }
   }
   this.thick.shift();this.thickBytes-=job.bytes;
  }
 }
 // A level that saves less than a quarter of the faces before it is the
 // one before it.
 layer({job:{row,id},levels}){
  if(this.shapes.get(id)!==row)return;
  if(this.mobile)this.mobile.valid=false;
  for(const {points,quads,blocks} of levels){
   const last=row.levels[row.levels.length-1],draw=quads.length/4,count=points.length/4;
   const need=Math.ceil((count+draw)/256);
   if(draw>.75*last.draw||need>this.room.left){row.levels.push(last);continue;}
   const level={skin:{points,quads},p:null,pages:this.room.take(need,id),base:0,points:count,draw,blocks};
   this.seat(level);this.fresh.add(level);row.levels.push(level);
  }
  // A phone has no room for the whole skin beside its levels, and its
  // pixels show none of what the first leaves out.
  if(pointer.touch&&!row.p&&row.levels[1]!==row){
   this.drop(row,row);row.levels[0]=row.levels[1];this.turned=true;
  }
 }
 // Once in a page: does anything here still point at an array that is gone?
 mend(pages){
  this.mended=true;
  const some=(all,bad)=>{for(const x of all)if(bad(x))return true;return false;};
  if(some(pages.values(),p=>gone(p.skin))||some(this.fresh,row=>gone(row.skin))||
   some(this.kept,p=>!p.fitted?.pages)||some(this.thick,gone))this.inherit();
 }
 step(pages,arena){
  if(this.legacy())this.inherit();
  if(!this.mended)this.mend(pages);
  // Touch can first appear after the street is already on screen.
  if(!pointer.touch)this.mobile=null;
  else if(!this.mobile){
   const moving=new Set();
   for(const row of this.shapes.values())if(row.body)moving.add(row);
   this.mobile={moving,valid:false};
  }
  // Fixed boxes only need a new choice when the eye, pixel size or
  // available levels change. Body boxes can move even with a still eye.
  const view=this.mobile;
  const still=view?.valid&&view.x===s.viewerX&&view.y===s.viewerY&&view.z===s.viewerZ&&view.pixel===s.footprint;
  if(still){
   for(const row of view.moving)this.choose(row);
  }else{
   for(const row of this.shapes.values())this.choose(row);
   if(view){
    view.x=s.viewerX;view.y=s.viewerY;view.z=s.viewerZ;view.pixel=s.footprint;view.valid=true;
   }
  }
  if(this.heir){this.heir=false;for(const p of pages.values())this.put(p,arena);}
  for(const {id,p,patch} of this.ready){
   // The page may have changed again after the worker completed.
   if(pages.get(id)===p&&!this.shapes.has(id)&&this.show(p,patch,arena))p.fitted=patch;
  }
  this.ready.length=0;this.readyBytes=0;
  if(this.thinned){this.layer(this.thinned);this.thinned=null;}
  this.dispatch();
  if(this.shield.dirty)this.shield.upload();
  for(const row of this.fresh)this.write(row);
  this.fresh.clear();
  // A table of another text of this file has nothing in it yet.
  if(this.turned||this.plates?.table!==skinTable){this.turned=false;this.lay();}
 }
 // The level of a skin for where the eye stands now. One that is coming
 // nearer keeps its faces a little longer, so it does not change at a step.
 choose(row){
  const {box,taken}=row,n=row.levels.length;
  if(n<2)return;
  const x=Math.max(0,box[0]-s.viewerX,s.viewerX-box[3]),y=Math.max(0,box[1]-s.viewerY,s.viewerY-box[4]);
  const z=Math.max(0,box[2]-s.viewerZ,s.viewerZ-box[5]),scale=.7*(s.footprint||0);
  if(this.mobile){
   const distance=Math.sqrt(x*x+y*y+z*z),pixel=scale*distance;
   if(stays(taken[0],n,pixel)&&stays(taken[1],n,Math.max(pixel,.0025*distance)))return;
  }
  const d=Math.hypot(x,y,z),pixel=scale*d;
  for(let kind=0;kind<2;kind++){
   const may=kind?Math.max(pixel,.0025*d):pixel,was=taken[kind];
   let k=0;while(k+1<n&&reaches[k]*(k<was?.9:1.1)<=may)k++;
   if(k===was)continue;
   taken[kind]=k;
   if(row.levels[k]!==row.levels[was])this.turned=true;
  }
 }
 lay(){
  // Broken stone is many small plates over few runs. Where those are fewer
  // corners the sun draws them (sunMaps.js), at whose texels they are one
  // shape: their numbers stand behind the blocks, eight runs to each.
  for(const [id,row] of this.shapes){
   const level=row.levels[row.taken[1]];
   row.cast=3*row.casts<level.draw&&row.casts?this.shield.map.get(id)?.pages:null;
  }
  s.skinned=this.shapes.size>0;
  if(this.plates?.table!==skinTable)this.plates=new SkinBlocks(skinTable);
  this.counts=this.plates.lay(this.shapes,shadeSpan);
 }
 // The tightest gap in the book, or its open end. The book has twice the
 // room of all pages: where no gap is wide enough, its rows close up.
 seat(row){
  const n=row.pages.length,rows=this.rows;
  let at=0,slot=-1,best=Infinity;
  for(let i=0;i<=rows.length;i++){
   const end=i<rows.length?rows[i].base:bookRoom,spare=end-at-n;
   if(spare>=0&&(i<rows.length?spare<best:slot<0)){slot=i;best=spare;row.base=at;}
   if(i<rows.length)at=end+rows[i].pages.length;
  }
  if(slot<0){
   at=0;
   for(const other of rows){
    if(other.base!==at){
     other.base=at;this.fresh.add(other);
    }
    at+=other.pages.length;
   }
   this.turned=true;
   row.base=at;slot=rows.length;
  }
  rows.splice(slot,0,row);
 }
 // The book's row first, then the skin itself where the GPU has none of
 // it yet, one write for each run of pages side by side.
 write(row){
  const {pages,skin,p}=row;
  gpu.writeBuffer(inlayData,row.base,pages.length,Uint32Array.from(pages,(page,k)=>page|k<<13));
  if(!skin)return;
  const points=new Uint32Array(skin.points.buffer,skin.points.byteOffset,skin.points.length),quads=skin.quads;
  const split=points.length,total=split+quads.length;
  runs(pages,(i,j)=>{
   const first=i*leaf,to=Math.min(total,j*leaf);
   let step=to-first;
   for(let from=first;from<to;){
    let words;
    try{words=new Uint32Array(step);}
    catch(error){
     // A fitted cut may be much larger than the remaining transfer
     // space. Split just this run, preserving the point/face seam.
     if(!(error instanceof RangeError)||step<=4096)throw error;
     step=Math.max(4096,4*Math.ceil(step/16));continue;
    }
    const end=from+step;
    if(from<split)words.set(points.subarray(from,Math.min(split,end)));
    if(end>split)words.set(quads.subarray(Math.max(0,from-split),end-split),Math.max(0,split-from));
    gpu.writeBuffer(inlayData,bookRoom+pages[i]*leaf+from-first,step,words);
    from=end;step=Math.min(step,to-from);
   }
  });
  row.skin=null;
  if(!p)return;
  skin.room=this.room;skin.pages=pages;skin.corners=row.points;skin.faces=row.draw;
  skin.points=skin.quads=null;skin.size=skin.shade.byteLength+skin.other.byteLength;
 }
}
