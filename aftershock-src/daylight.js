import {Mirror} from './mirror.js';
import {powered} from './games/risers.js';
import {SKY_WORDS} from './solid/limits.js';
// Keep the existing two-metre lamp cells downtown. Beyond the last
// 32 m in either direction use four-metre cells to reach the outer
// buildings without growing the table. Match fixtureCell in weather.js.
const lampCell=x=>24+Math.floor((x+Math.max(-32,Math.min(x,32)))*.25);
const lampHalf=Float32Array.from({length:48},(_,i)=>i<8||i>=40?2:1);
const lampCentre=Float32Array.from(lampHalf,(r,i)=>r===1?i*2-47:i<8?i*4-62:i*4-126);
// What stands between the sky and the street, and the lamps that still
// burn. This runs in the surface worker: a storey that comes down is tens
// of thousands of cells, and the picture does not wait for them. The page
// is told the words that changed and lays them in its own tables.
// Each column carries 32 m of fine vertical visibility. Reference counts
// handle thin metal and overlapping trim when a wall or entire storey
// leaves the static scene. Indirect light is queried in world space.
export function daylight(){
 const volume=new Uint32Array(SKY_WORDS),air=new Mirror(null,volume);
 // Fold repeated spans of one object into one bit per occupied cell.
 // Additional planes count overlaps between objects. A busier cell
 // gets as many extra owners as needed without a dense 32 MB grid.
 const fresh=new Uint32Array(SKY_WORDS);
 const overlap=new Uint32Array(SKY_WORDS);
 // The first object is already recorded in volume. Two more bits
 // per occupied cell count zero to three additional objects.
 const high=new Uint32Array(SKY_WORDS);
 const extra=new Map(),parts=[],sparse=new Map();
 // Pack opening shadows into reusable CPU pages. A numeric part entry
 // points to [word count, slot, mask, ...]. New or enlarged parts get
 // their own storage so repeated cuts cannot grow a permanent arena.
 const pages=[],pageSize=32768;
 let page=0,head=0;
 // Initial IDs are dense on both city maps. Late additions and sparse
 // IDs may be arbitrarily far away, so never size a table by the max ID.
 function remember(id,data){
  if(id>=0&&id<parts.length)parts[id]=data;
  else if(data===undefined)sparse.delete(id);
  else sparse.set(id,data);
 }
 const bulbs=new Map(),branches=new Map(),points=new Float32Array(48*48*16*6*4),lamps=new Mirror(null,points);
 const ranks=new Float32Array(48*48*16*6);
 let changed=false,filled=false,fullLamps=true,fullAir=false,outages=null,place=[0,0,2],posts=null;
 let edits=0,minX=48,maxX=-1,minY=16,maxY=-1,minZ=48,maxZ=-1;
 // Only lamps whose footprint touches a changed row need revisiting.
 const firstLamp=new Uint8Array(768),lastLamp=new Uint8Array(768);
 function lampChanged(b){
  changed=true;
  if(fullLamps)return;
  if(++edits>4096){fullLamps=true;return;}
  // Consume the footprint now, before a moving lamp changes position.
  const x=lampCell(b[0]-place[0]),y=Math.floor((b[1]-(place[3]||0))/place[2]),z=lampCell(b[2]-place[1]);
  const radius=b[3]<0?6.07:4.43,h=Math.ceil(radius*.5),v=Math.ceil(radius/place[2]);
  if(x+h<0||x-h>47||y+v<0||y-v>15||z+h<0||z-h>47)return;
  const lo=Math.max(0,x-h),hi=Math.min(48,x+h+1);
  const y0=Math.max(0,y-v),y1=Math.min(15,y+v),z0=Math.max(0,z-h),z1=Math.min(47,z+h);
  minX=Math.min(minX,lo);maxX=Math.max(maxX,hi-1);
  minY=Math.min(minY,y0);maxY=Math.max(maxY,y1);
  minZ=Math.min(minZ,z0);maxZ=Math.max(maxZ,z1);
  for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++){
   const r=k+j*48;
   if(lo<firstLamp[r])firstLamp[r]=lo;
   if(hi>lastLamp[r])lastLamp[r]=hi;
  }
 }
 function reset(size){
  extra.clear();bulbs.clear();branches.clear();sparse.clear();posts=null;
  parts.length=size;parts.fill(undefined);
  page=head=0;
  // A page of nothing costs no memory until it is written, a nought too.
  if(filled){volume.fill(0);overlap.fill(0);high.fill(0);}
  filled=false;fullAir=true;
  changed=fullLamps=true;air.mark(0,SKY_WORDS);
 }
 // Read each patch in place, saving one typed array view per object.
 // Keep each cell it blocks just once, with its place and its bits.
 let slots=new Int32Array(16384),used=0;
 function put(id,raw,from,end){
  used=0;
  let weight=22,lx=0,ly=0,lz=0,intensity=0,opal=null;
  for(let i=from;i<end;i+=4){
   const m=raw[i+3]&127;if(m===10||m===47||m>=64)continue;
   const b=raw[i+1];
   const isLamp=m===18||m===50||m===52||m===53;
   if(!isLamp&&(m===42||m===14))continue;
   let x0,y0,z0,x1,y1,z1;
   if(b<1073741824){
    const a=raw[i],c=raw[i+2];
    x0=((a&524287)-262144)*.125;y0=((b&131071)-65536)*.125;z0=((c&524287)-262144)*.125;
    x1=x0+((a>>>19)+1)*.125;y1=y0+((b>>>17)+1)*.125;z1=z0+((c>>>19)+1)*.125;
   }else{
    y1=(b>>>16)-32768;
    if(!isLamp&&y1<=13)continue;
    const a=raw[i],c=raw[i+2];
    x0=(a&65535)-32768;x1=(a>>>16)-32768;
    y0=(b&65535)-32768;
    z0=(c&65535)-32768;z1=(c>>>16)-32768;
   }
   if(isLamp){
    const dx=x1-x0,dy=y1-y0,dz=z1-z0;
    const w=dx*dy+dx*dz+dy*dz;
    // Opal fixtures have separate feeds on the same cuttable wall.
    // Cluster adjacent pieces of a broken shade, so a drill cannot
    // turn the surviving fragments into dozens of full-power lamps.
    // In Miami one structural bay can carry a pair of ceiling lights
    // or both landings. Keep each emitter without multiplying the
    // output when its globe breaks into several pieces.
    const paired=place.length>3&&(m===18||m===50);
    if(paired||m===18&&(raw[i+3]>>>21)===(3<<8)&&(raw[i+3]&128)===0){
     if(w>22){
      const x=(x0+x1)/160,y=(y0+y1)/160,z=(z0+z1)/160;
      if(!opal)opal=[];
      let j=0;
      for(;j<opal.length;j++){
       const a=opal[j];
       if((x-a[0])**2+(y-a[1])**2+(z-a[2])**2<1.44)break;
      }
      if((!paired||j<8)&&(j===opal.length||w>opal[j][4])){
       const flux=paired?(m===50?-1.4:1.02)*Math.min(1,w*.0034):Math.min(2.31,w*.00172);
       opal[j]=[x,y,z,flux,w];
      }
     }
    }else if(w>weight){
     weight=w;lx=(x0+x1)/160;ly=(y0+y1)/160;lz=(z0+z1)/160;
     intensity=m===50?-1.4:m===18?1.02:.29;
    }
   }
   if(y1<=13||m===58&&y1-y0<14)continue;
   if(z1> -3840&&z0<3840)mark(x0,y0,z0,x1,y1,z1,false,false);
   if(z1>3840&&z0<8960)mark(x0,y0,z0,x1,y1,z1,false,true);
   if(z0< -3840&&z1> -14080)mark(x0,y0,z0,x1,y1,z1,true,false);
  }
  if(weight>22){const light=[lx,ly,lz,intensity];bulbs.set(id,light);lampChanged(light);}
  if(opal){
   branches.set(id,opal);
   for(const a of opal){bulbs.set(a,a);lampChanged(a);}
  }
  const old=id>=0&&id<parts.length?parts[id]:sparse.get(id);
  if(old!==undefined)recut(id,old);
  else if(used){
   filled=true;
   const n=2*used+1;
   let columns,at=0;
   if(fullAir&&n<=pageSize){
    if(head+n>pageSize){page++;head=0;}
    columns=pages[page]??=new Int32Array(pageSize);
    at=head;head+=n;remember(id,page*pageSize+at);
   }else{
    columns=new Int32Array(n);remember(id,columns);
   }
   columns[at++]=n-1;
   for(let j=0;j<used;j++){
    const slot=slots[j],bits=fresh[slot];fresh[slot]=0;
    columns[at++]=slot;columns[at++]=bits;
    changeBits(slot,bits);
   }
  }
 }
 // Compact surviving columns in place. The read cursor stays ahead of
 // the write cursor, even if the cut reordered all of the source runs.
 function recut(id,old){
  const packed=typeof old==='number';
  const src=packed?pages[Math.floor(old/pageSize)]:old;
  const start=packed?old%pageSize:0,end=start+1+src[start];
  let dst=src,at=start;
  if(!used)remember(id,undefined);
  else if(2*used>(packed?src[start]:src.length-1)){
   dst=new Int32Array(2*used+1);at=0;remember(id,dst);
  }
  dst[at++]=2*used;
  for(let j=start+1;j<end;j+=2){
   const slot=src[j],before=src[j+1],after=fresh[slot];
   const gone=before&~after,added=after&~before;
   if(gone)dropBits(slot,gone);
   if(!after)continue;
   if(added)changeBits(slot,added);
   dst[at++]=slot;dst[at++]=after;fresh[slot]=0;
  }
  for(let j=0;j<used;j++){
   const slot=slots[j],bits=fresh[slot];if(!bits)continue;
   dst[at++]=slot;dst[at++]=bits;fresh[slot]=0;
   changeBits(slot,bits);
  }
 }
 function releaseLights(id){
  const old=bulbs.get(id);
  if(old){lampChanged(old);bulbs.delete(id);}
  const opal=branches.get(id);
  if(opal){
   for(const a of opal){lampChanged(a);bulbs.delete(a);}
   branches.delete(id);
  }
 }
 // Taller structures use a second page with 50 cm vertical
 // coverage. The town page keeps its 25 cm cells and both pages
 // remain live, even with the camera on the opposite bank.
 function mark(x0v,y0v,z0v,x1v,y1v,z1v,north,south){
  // The added half-metre page spans z=48..112. Original column
  // addresses stay intact for the fast index and replay snapshots.
  const wide=north||south,side=wide?5120:3840;
  if(x1v<=-side||x0v>=side||y0v>=(wide?5120:2560))return;
  // Bias into positive cell coordinates before truncating. The packet
  // grid is in eighths, so the final occupied point is exactly hi-.125.
  const w=wide?1/40:1/30,h=wide?1/40:1/20,v=south?416*40:north?608*40:128*30;
  const x0=Math.max(0,(x0v+side)*w|0),x1=Math.min(255,(x1v+side-.125)*w|0);
  const z0=Math.max(south?512:north?256:0,(z0v+v)*w|0),z1=Math.min(south?639:north?511:255,(z1v+v-.125)*w|0);
  const y0=Math.max(0,y0v*h|0),y1=Math.min(127,(y1v-.125)*h|0);
  if(x1<x0||y1<y0||z1<z0)return;
  const h0=y0>>5,h1=y1>>5;
  const lo=-1<<(y0&31),hi=-1>>>(31-(y1&31));
  const most=used+(z1-z0+1)*(h1-h0+1)*(x1-x0+1);
  if(slots.length<most){const more=new Int32Array(2*most);more.set(slots);slots=more;}
  if(h0===h1){
   const bits=lo&hi;
   if(x0===x1&&z0===z1){
    const slot=z0*1024+x0*4+h0,prev=fresh[slot];
    if(!prev)slots[used++]=slot;
    fresh[slot]=prev|bits;
    return;
   }
   for(let z=z0;z<=z1;z++){
    const base=z*1024+h0,end=base+x1*4;
    for(let slot=base+x0*4;slot<=end;slot+=4){
     const prev=fresh[slot];
     if(!prev)slots[used++]=slot;
     fresh[slot]=prev|bits;
    }
   }
   return;
  }
  for(let z=z0;z<=z1;z++){
   for(let j=h0;j<=h1;j++){
    const bits=(j===h0?lo:-1)&(j===h1?hi:-1),end=z*1024+x1*4+j;
    for(let slot=z*1024+x0*4+j;slot<=end;slot+=4){
     const prev=fresh[slot];
     if(!prev)slots[used++]=slot;
     fresh[slot]=prev|bits;
    }
   }
  }
 }
 // Count all 32 heights together. Most cells need only the first bit.
 function changeBits(slot,bits){
  let used=volume[slot]&bits;
  if((used^bits)!==0){volume[slot]|=bits;if(!fullAir)air.touch(slot>>>7);}
  if(!used)return;
  // Add one to each occupied height. Saturate both bits where a
  // fifth object needs a separate count.
  const carry=overlap[slot]&used;
  overlap[slot]^=used;
  if(!carry)return;
  used=high[slot]&carry;
  high[slot]|=carry;
  if(!used)return;
  overlap[slot]|=used;
  while(used){
   const pos=31-Math.clz32(used),key=slot*32+pos;
   extra.set(key,(extra.get(key)||0)+1);
   used^=1<<pos;
  }
 }
 // The sky stays blocked until the final owner leaves a cell.
 function dropBits(slot,bits){
  const low=overlap[slot],more=high[slot];
  let used=(low|more)&bits;
  if((used^bits)!==0){volume[slot]=(volume[slot]&~bits)|used;air.touch(slot>>>7);}
  if(!used)return;
  // Remove any fifth or later owner before borrowing from the high bit.
  let full=low&more&used;
  while(full){
   const pos=31-Math.clz32(full),key=slot*32+pos;
   const n=extra.get(key);
   if(n){
    used^=1<<pos;
    if(n===1)extra.delete(key);
    else extra.set(key,n-1);
   }
   full^=1<<pos;
  }
  overlap[slot]=low^used;
  const borrow=~low&used;
  if(borrow)high[slot]=more^borrow;
 }
 // Only bulbs whose state actually changes can reveal a runner-up
 // in the cell lighting list. Keep the original tie-breaking order.
 function power(next){
  if(!fullLamps)for(const b of bulbs.values()){
   if(powered(outages,b[0],b[1],b[2])!==powered(next,b[0],b[1],b[2]))lampChanged(b);
  }
  outages=next;
 }
 function rank(){
  if(changed){
   const dx0=place[0],dz0=place[1],dy0=place[2],baseY=place[3]||0;
   // A removed lamp can reveal the seventh-ranked one. Rebuild the
   // union of the old and new footprints in the same insertion order,
   // including all surviving lights that could influence those cells.
   if(fullLamps){
    minX=minY=minZ=0;maxX=maxZ=47;maxY=15;
    firstLamp.fill(0);lastLamp.fill(48);points.fill(0);ranks.fill(71);
   }else{
    for(let r=0;r<768;r++)if(lastLamp[r]){
     const start=6*(48*r+firstLamp[r]),end=6*(48*r+lastLamp[r]);
     points.fill(0,4*start,4*end);ranks.fill(71,start,end);
    }
   }
   edits=0;changed=false;
   for(const b of bulbs.values()){
    // A swaying streetlight usually affects only a few rows. Reject
    // distant fixtures before visiting their cells or testing power.
    const radius=b[3]<0?6.07:4.43,span=Math.ceil(radius*.5),u=lampCell(b[0]-dx0);
    if(u+span<minX||u-span>maxX)continue;
    const k=lampCell(b[2]-dz0),z0=Math.max(minZ,k-span),z1=Math.min(maxZ,k+span);
    if(z0>z1)continue;
    if(outages&&!powered(outages,b[0],b[1],b[2]))continue;
    const v=Math.floor((b[1]-baseY)/dy0),up=Math.ceil(radius/dy0);
    const range=radius*radius,power=Math.max(.63,Math.abs(b[3]));
    for(let y=Math.max(minY,v-up);y<=Math.min(maxY,v+up);y++){
     const dy=(y+.5)*dy0-b[1]+baseY,ey=Math.max(0,Math.abs(dy)-dy0*.5)**2;
     for(let z=z0;z<=z1;z++){
      const r=y*48+z;
      const loX=Math.max(firstLamp[r],u-span),end=Math.min(lastLamp[r],u+span+1);
      if(loX>=end)continue;
      const dz=lampCentre[z]-b[2]+dz0,ez=Math.max(0,Math.abs(dz)-lampHalf[z])**2;
      if(ey+ez>range)continue;
      for(let x=loX;x<end;x++){
       const dx=lampCentre[x]-b[0]+dx0;
       if(Math.max(0,Math.abs(dx)-lampHalf[x])**2+ey+ez>range)continue;
       const score=(dx*dx+dz*dz+dy*dy*1.13)/power;
       const lo=6*(x+r*48);
       let cursor=lo+5;
       if(score>=ranks[cursor])continue;
       while(cursor>lo&&score<ranks[cursor-1]){
        ranks[cursor]=ranks[cursor-1];
        for(let k=0;k<4;k++)points[cursor*4+k]=points[cursor*4+k-4];
        cursor--;
       }
       ranks[cursor]=score;
       const dst=cursor*4;
       points[dst]=b[0];points[dst+1]=b[1];points[dst+2]=b[2];points[dst+3]=b[3];
      }
     }
    }
   }
   if(fullLamps)lamps.mark(0,points.length);
   else for(let r=0;r<768;r++)if(lastLamp[r])lamps.mark(24*(r*48+firstLamp[r]),24*(lastLamp[r]-firstLamp[r]));
   firstLamp.fill(48);lastLamp.fill(0);
   minX=minZ=48;minY=16;maxX=maxY=maxZ=-1;
   fullLamps=false;
  }
 }
 // One word of the page's: {reset, place, outages, ids, ends, words}. A
 // patch is let go and, where it has words, laid again.
 return q=>{
  if(q.reset)reset(q.ids.length);
  if(q.place){place=q.place;changed=fullLamps=true;}
  if(q.outages!==undefined)power(q.outages);
  for(let i=0,from=0;i<q.ids.length;i++){
   const id=q.ids[i],end=q.ends[i];
   releaseLights(id);
   put(id,q.words,from,end);
   from=end;
  }
  // Moving emitters occupy negative keys. They add no stationary
  // shadows. Clear the old footprint even when the last wire is cut.
  if(q.posts!==undefined){
   // A single swaying lamp must not dirty the footprints of parked
   // lamps. Retain their insertion order for ties at the sixth light.
   const next=q.posts;
   let i=0;
   if(posts&&next)while(i<posts.length&&i<next.length&&posts[i]===next[i]){
    if(posts[i+1]!==next[i+1]||posts[i+2]!==next[i+2]||posts[i+3]!==next[i+3]){
     const bulb=bulbs.get(-next[i]);
     lampChanged(bulb);
     bulb[0]=next[i+1];bulb[1]=next[i+2];bulb[2]=next[i+3];
     lampChanged(bulb);
    }
    i+=4;
   }
   if(posts)for(let j=i;j<posts.length;j+=4){
    const id=-posts[j];lampChanged(bulbs.get(id));bulbs.delete(id);
   }
   posts=next;
   if(posts)for(;i<posts.length;i+=4){
    const bulb=[posts[i+1],posts[i+2],posts[i+3],-1.4];
    bulbs.set(-posts[i],bulb);lampChanged(bulb);
   }
  }
  rank();
  if(fullAir)pages.length=head?page+1:0;
  fullAir=false;
  return {light:true,air:air.dirty?air.pack():null,lamps:lamps.dirty?lamps.pack():null,place:q.place};
 };
}
