// What a step changed, from the physics to the page. Most bodies lie still
// and most of a pool is flat: what is as it was is not said again, and the
// page lays what changed over the picture it has. Both ends begin anew at
// the first packet of a worker and wherever the whole city is handed over.
const body=28,pool=8,ahead=64;
// Rows of the water on the GPU: the tanks and the drops, then the pools.
export const DROPS=6144,TILES=10240;
const bits=a=>new Uint32Array(a.buffer,a.byteOffset,a.length);
// The rows that differ from the ones last said, each behind its number.
// Ahead of them all stands how many words the whole picture has.
class Rows{
 constructor(wide){
  this.wide=wide;this.count=0;this.n=1;
  this.said=new Uint32Array(0);this.row=new Float32Array(wide);this.words=bits(this.row);
  this.out=new Float32Array(1+(wide+1)*64);this.raw=bits(this.out);
 }
 begin(count,whole){
  const {wide}=this;
  if(whole)this.said.fill(0);
  if(count*wide>this.said.length){
   const said=new Uint32Array((count+(count>>1)+64)*wide);said.set(this.said);this.said=said;
  }
  // A picture that grows again grows by rows of nothing.
  if(count<this.count)this.said.fill(0,count*wide,this.count*wide);
  this.count=count;this.n=1;
 }
 // This row as number 'i'. A provisional one is not what was last said.
 put(i,keep=true){
  const {wide,said,words}=this,at=i*wide;
  let k=0;while(k<wide&&said[at+k]===words[k])k++;
  if(k===wide)return;
  if(keep)said.set(words,at);
  if(this.n+wide>=this.out.length){
   const out=new Float32Array(this.out.length*2);out.set(this.out);this.out=out;this.raw=bits(out);
  }
  this.out[this.n]=i;this.raw.set(words,this.n+1);this.n+=wide+1;
 }
 end(count){this.out[0]=count*this.wide;return this.out.slice(0,this.n);}
}
export class Outbox{
 constructor(){
  this.poses=new Rows(body);this.pools=new Rows(pool);this.fresh=true;
  // A tile of a pool keeps its row for as long as it is wet.
  this.places=new Map();this.owner=[];this.seen=[];this.free=[];this.turn=0;this.revision=-1;
 }
 pack(packet,give){
  if(!packet.transforms)return;
  const {preview}=packet,whole=!preview&&(this.fresh||!!packet.boot||!!packet.caught);
  packet.whole=whole;
  packet.poses=this.bodies(packet,whole);give.push(packet.poses.buffer);
  packet.transforms=packet.bounds=packet.motion=null;
  if(preview)return;
  this.fresh=false;
  packet.puddles=this.puddles(packet.surface,whole);packet.surface=null;
  if(packet.puddles)give.push(packet.puddles.buffer);
 }
 // A preview is laid over the last confirmed picture and is none itself.
 bodies({transforms,bounds,motion,preview},whole){
  const r=this.poses,{row}=r,count=transforms.length/16;
  if(preview)r.n=1;else r.begin(count,whole);
  for(let i=0;i<count;i++){
   let k=0;
   for(let j=i*16,e=j+16;j<e;)row[k++]=transforms[j++];
   for(let j=i*4,e=j+4;j<e;)row[k++]=bounds[j++];
   for(let j=i*8,e=j+8;j<e;)row[k++]=motion[j++];
   r.put(i,!preview);
  }
  return r.end(count);
 }
 puddles(surface,whole){
  if(!whole&&surface.revision===this.revision)return null;
  this.revision=surface.revision;
  const r=this.pools,{places,owner,seen,free}=this,turn=++this.turn;
  if(whole){places.clear();owner.length=seen.length=free.length=0;}
  surface.shown(c=>{
   let i=places.get(c);
   if(i===undefined){i=free.length?free.pop():owner.length;places.set(c,i);owner[i]=c;}
   seen[i]=turn;
  });
  r.begin(owner.length,whole);
  for(let i=0;i<owner.length;i++){
   const c=owner[i];
   if(seen[i]===turn)surface.tile(c,r.row);
   else{
    if(c){places.delete(c);owner[i]=null;free.push(i);}
    r.row.fill(0);
   }
   r.put(i);
  }
  return r.end(owner.length);
 }
}
// The page's end. A picture lies in one block, and the block of a picture
// that nobody shows any more holds the next one.
export class Inbox{
 constructor(){this.room=0;this.count=0;this.last=null;this.spare=[];}
 views(block,count){
  const room=block.byteLength/(body*4);
  return {block,transforms:new Float32Array(block,0,count*16),bounds:new Float32Array(block,room*64,count*4),motion:new Float32Array(block,room*80,count*8)};
 }
 lay(to,rows){
  if(rows.length<=1)return;
  // All three views share one block. Copy their words directly so a
  // burst of moving pieces creates only two views per packet. Preserve
  // the exact float bits, even for signed zero or a NaN payload.
  const src=bits(rows),dst=new Uint32Array(to.block);
  const bounds=to.bounds.byteOffset>>>2,motion=to.motion.byteOffset>>>2;
  for(let n=1;n<rows.length;n+=body+1){
   const i=rows[n];
   if((i>>>0)!==i||i>=to.transforms.length/16||n+body>=rows.length){
    // Keep the range and partial-row checks of the original views.
    to.transforms.set(rows.subarray(n+1,n+17),i*16);
    to.bounds.set(rows.subarray(n+17,n+21),i*4);
    to.motion.set(rows.subarray(n+21,n+29),i*8);
    continue;
   }
   const a=i*16,b=bounds+i*4,c=motion+i*8;
   for(let k=0;k<16;k++)dst[a+k]=src[n+1+k];
   for(let k=0;k<4;k++)dst[b+k]=src[n+17+k];
   for(let k=0;k<8;k++)dst[c+k]=src[n+21+k];
  }
 }
 open(packet){
  const rows=packet.poses;
  if(!rows)return;
  const count=rows[0]/body,{preview,whole}=packet;
  if(!this.last||count>this.room){
   const old=this.last;
   this.room=count+ahead;this.spare.length=0;
   this.last=this.views(new ArrayBuffer(this.room*body*4),this.room);
   if(old)for(const key of ['transforms','bounds','motion'])this.last[key].set(old[key]);
  }
  const {last}=this,stable=count===this.count&&!preview;
  if(!preview){
   const from=whole?0:count;
   if(from<this.count){last.transforms.fill(0,from*16);last.bounds.fill(0,from*4);last.motion.fill(0,from*8);}
   this.count=count;this.lay(last,rows);
  }
  // Replay can retain hundreds of pictures. Trim new blocks in a
  // steady scene when at least a quarter is unused. A recycled block
  // that proves too small grows to full capacity for the next burst.
  const bytes=count*body*4,free=this.spare.pop();
  let block=free;
  if(!block||block.byteLength<bytes){
   const compact=Math.min(this.room*3>>2,count+ahead);
   const size=(stable&&!free&&count<=compact?compact:this.room)*body*4;
   try{block=new ArrayBuffer(size);}
   catch(error){
    if(size===bytes||!(error instanceof RangeError))throw error;
    block=new ArrayBuffer(bytes);
   }
  }
  const shown=this.views(block,count);
  for(const key of ['transforms','bounds','motion'])shown[key].set(last[key].subarray(0,shown[key].length));
  if(preview)this.lay(shown,rows);
  packet.poses=null;Object.assign(packet,shown);
  const wet=packet.puddles;
  if(!wet)return;
  packet.puddles=null;
  if(!whole){packet.poolsEdit=wet;return;}
  const pools=packet.pools=new Float32Array(wet[0]);
  for(let n=1;n<wet.length;n+=pool+1)pools.set(wet.subarray(n+1,n+1+pool),wet[n]*pool);
 }
 free(packet){
  if(packet.block?.byteLength<=this.room*body*4&&this.spare.length<8)this.spare.push(packet.block);
  packet.block=null;
 }
}
