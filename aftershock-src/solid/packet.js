import {bankPacket} from './cover.js';
import {writeRun,fine} from './runs.js';
import {transparent,plant} from './matter.js';
import {stressPacket} from './stress.js';
import {pose} from './mechanics.js';
export const MOVING=1000000,SKYLINE=999999;
// A long untouched sheet still occupies just one record. If a
// refined cut leaves a slender tail over 12.8 m, divide only its
// wire representation. This never introduces a joint into the model.
function fitSpans(runs){
 let out=null;
 for(let i=0;i<runs.length;i++){
  const a=runs[i];
  if((a[3]-a[0]>1024||a[4]-a[1]>1024||a[5]-a[2]>1024)&&fine(a)){
   if(!out)out=runs.slice(0,i);
   for(let x=a[0];x<a[3];x+=1024)for(let y=a[1];y<a[4];y+=1024)for(let z=a[2];z<a[5];z+=1024){
    const v=a.slice();v[0]=x;v[1]=y;v[2]=z;
    v[3]=Math.min(a[3],x+1024);v[4]=Math.min(a[4],y+1024);v[5]=Math.min(a[5],z+1024);out.push(v);
   }
  }else if(out)out.push(a);
 }
 return out||runs;
}
export function record(id,runs,body=0,surface=0,blend=false){
 if(runs)runs=fitSpans(runs);
 const n=runs?runs.length:0;
 if(!n)return {id,n:0,data:null};
 const data=new Uint32Array(4*n);
 let opaque=0,glass=n,foliage=0;
 // Most freshly cut fragments have neither a pressed profile nor a
 // reference sheet. Encode that compact case without ever reading past
 // the end of a run, in the same opaque / reverse-glass order as stock.
 const owner=body<<8;
 for(let h=0;h<n;h++){
  const a=runs[h],m=a[6];
  if(plant(m)){foliage++;continue;}
  const j=4*(transparent(m)?--glass:opaque++);
  if(a.length>=11){writeRun(data,j,a,body);continue;}
  const x=a[0],y=a[1],z=a[2],X=a[3],Y=a[4],Z=a[5];
  if((x*8|y*8|z*8|X*8|Y*8|Z*8)&7){
   data[j]=(x*8+262144)|(((X-x)*8-1)<<19);
   data[j+1]=(y*8+65536)|(((Y-y)*8-1)<<17);
   data[j+2]=(z*8+262144)|(((Z-z)*8-1)<<19);
  }else{
   data[j]=(x+32768)|((X+32768)<<16);
   data[j+1]=(y+32768)|((Y+32768)<<16);
   data[j+2]=(z+32768)|((Z+32768)<<16);
  }
  data[j+3]=m|owner|(a.length===7?0:a[7]<<21);
 }
 if(foliage){
  let j=opaque;
  for(const a of runs)if(plant(a[6])){
   writeRun(data,j*4,a,body);
   // Skyline foliage is a whole tree crown. Reserve the all-ones finish
   // on these unformed, stationary leaves for the large sprays in fronds.
   if(id===SKYLINE)data[j*4+3]|=0xffe00000;
   j++;
  }
 }
 if(surface&&opaque===n)return {id,n:opaque,data,foliage,surface,blend};
 return {id,n:opaque,data,foliage};
}
// The original stock has whole Int16 bounds, so it never needs the
// fine-span split. Its finish word is shared by kind within this frame,
// except on masonry whose exposed faces depend on the individual bounds.
function stockSpan(data,o,p,i,stock,marks){
 const kind=stock.rest[i],mark=marks[kind];
 if(mark===undefined){
  const a=stock.write(p,i-p.from,[]);
  writeRun(data,o,a);
  if(!a[11])marks[kind]=data[o+3];
  return;
 }
 // Same three biased low/high pairs as writeRun's whole-unit layout.
 const f=stock.form,b=i*6;
 for(let k=0;k<3;k++)data[o+k]=(f[b+k]+32768)|((f[b+k+3]+32768)<<16);
 data[o+3]=mark;
}
function stockRecord(p,stock,marks){
 const {id,from,size}=p,{rest,kinds}=stock,end=from+size;
 const data=new Uint32Array(size*4);
 let opaque=0,glass=size,foliage=0;
 for(let i=from;i<end;i++){
  const m=kinds[rest[i]][0];
  if(plant(m)){foliage++;continue;}
  const j=transparent(m)?--glass:opaque++;
  stockSpan(data,j*4,p,i,stock,marks);
 }
 if(foliage){
  let j=opaque;
  for(let i=from;i<end;i++)if(plant(kinds[rest[i]][0]))stockSpan(data,j++*4,p,i,stock,marks);
 }
 if(p.surface&&opaque===size)return {id,n:opaque,data,foliage,surface:p.surface,blend:p.blend};
 return {id,n:opaque,data,foliage};
}
// Only loose wreckage can glance off a player. A door, a moving
// platform and even a light piece of a vehicle still block normally.
// The mass includes the actual gauge of a folded or hollow panel.
export function movingRecord(id,b){
 const p=record(MOVING+id,b?b.runs:null,id,b&&b.units.length===1?b.units[0].surface:0,b?.units[0]?.blend);
 if(b&&b.kg>0&&b.kg<24&&b.radius<1.32&&b.units.length===1&&b.units[0].kind==='rubble'&&!b.vehicle){
  p.strikeMass=b.kg;
 }
 return p;
}
export function frame(s,boot,prior,refresh=false,muted=false){
 const patches=[];
 if(!muted&&boot)patches.push(record(SKYLINE,s.site.far));
 if(boot&&!muted){
  const stock=s.site.stock,marks=stock?.form instanceof Int16Array?[]:null;
  for(const n of s.nodes)if(!n.loose){
   patches.push(marks&&!n.own&&n.size&&n.table===stock
    ?stockRecord(n,stock,marks):record(n.id,n.peek(),0,n.surface,n.blend));
  }
 }else if(!muted){
  for(const id of s.changes){
   const n=s.nodes[id];patches.push(record(id,n.loose?null:n.runs,0,n.surface,n.blend));
  }
 }
 s.changes.clear();
 const edits=s.moves.edits;
 if(boot&&!muted){
  for(const [id,b] of s.moves.bodies)patches.push(movingRecord(id,b));
 }else if(!muted)for(const [id,b] of edits)patches.push(movingRecord(id,b));
 edits.clear();
 const {transforms,bounds,motion}=muted?{}:positions(s,s.moves.maxID+1);
 const packet={patches,transforms,bounds,motion,gravel:null};
 // A building has many spans. Share the small address book once, then
 // let the display look up the ID from its own live collision grid.
 if(!muted&&boot&&s.frames?.length){
  const keys=new Map(),names=[''];
  for(const f of s.frames)if(f.name){keys.set(f,names.length);names.push(f.name);}
  const ids=new Uint16Array(s.nodes.length);
  const lighting=[],radio=[];
  for(const n of s.nodes)if(n.frame){
   ids[n.id]=keys.get(n.frame)||0;
   if(n.lighting)lighting.push(n.id,n.lighting);
   if(n.onair)radio.push(n.id,n.onair);
  }
  packet.addresses={names,ids,lighting,radio};
 }
 const whole=boot||refresh,journal=!whole&&s.chips.journal?packet:null;
 if(whole||s.chips.version!==prior)packet.gravel=s.chips.pack(journal);
 packet.water=whole||s.water.version!==s.lastWater?s.water.pack():null;
 s.lastWater=s.water.version;packet.surface=s.water.surface;
 packet.finishes=boot&&s.site.finishes?.length?new Float32Array(s.site.finishes.slice(0,512)):null;
 if(boot&&s.site.coachSpecs)packet.coachSpecs=s.site.coachSpecs.slice();
 if(boot&&s.site.vanForms?.length)packet.vanForms=new Float32Array(s.site.vanForms);
 if(boot&&s.site.patrolSlot!==undefined)packet.patrolSlot=s.site.patrolSlot;
 packet.bank=bankPacket(s,whole,journal);
 packet.supports=stressPacket(s,whole);
 return packet;
}

// An attached streetlight has one live circuit, even when its upper
// section is a moving body. Choose the same physical emitter as daylight
// does while standing. Cache by shape, never by a reusable body number.
const lampHeads=new WeakMap();
function headOf(shape){
 if(lampHeads.has(shape))return lampHeads.get(shape);
 let best=22,head=null;
 for(let j=0;j<shape.size;j++){
  const a=shape.span(j);
  if(a[6]!==50||a[1]<500)continue;
  const x=a[3]-a[0],y=a[4]-a[1],z=a[5]-a[2],weight=x*y+x*z+y*z;
  if(weight>best){best=weight;head=[(a[0]+a[3])/160,(a[1]+a[4])/160,(a[2]+a[5])/160];}
 }
 lampHeads.set(shape,head);return head;
}
export function poweredPosts(packet,s){
 const f=packet.transforms;
 let sources=null;
 for(const {b,h,n,p} of s.pivots){
  if(!h||!p.flexing||b.bolts!==n||s.moves.byID[b.id]!==b)continue;
  const head=headOf(b.shape);if(!head)continue;
  const [x,y,z]=head,i=b.id*16;
  if(!sources)sources=[];
  sources.push(b.id);
  for(let k=i;k<i+3;k++)sources.push(f[k]*x+f[k+4]*y+f[k+8]*z+f[k+12]);
 }
 if(sources)packet.status.wiredPosts=sources;
}
// Provisional displays have no topology authority. Omit an edited body
// even if it happens to reuse the same slot as its predecessor.
export function positions(s,max,preview=false){
 // One block for every picture: what is in it is read before the next step.
 let block=s.poseBlock;
 if(!(block?.byteLength>=max*112))block=s.poseBlock=new ArrayBuffer((max+256)*112);
 const transforms=new Float32Array(block,0,max*16).fill(0);
 const bounds=new Float32Array(block,max*64,max*4).fill(0);
 // Velocity at an arbitrary point p is intercept + omega cross p.
 // Store this field before surrendering the packet, even on the first
 // frame of a split when no previous transform exists for the new id.
 const motion=new Float32Array(block,max*80,max*8).fill(0);
 for(const b of s.moves.all){
  if(preview&&(b.id>=max||s.moves.edits.has(b.id)))continue;
  pose(b,transforms,b.id*16);const i=4*b.id;
  const at=i*2;
  motion[at]=b.vx-b.wy*b.z+b.wz*b.y;
  motion[at+1]=b.vy-b.wz*b.x+b.wx*b.z;
  motion[at+2]=b.vz-b.wx*b.y+b.wy*b.x;
  motion[at+4]=b.wx;motion[at+5]=b.wy;motion[at+6]=b.wz;
  // Unused fourth components travel with the existing pose history.
  // One metre-scale tread pitch wraps to 12 bits on each side.
  if(b.d21){
   const t=b.d21,k=4096/.178;
   motion[at+3]=t.frame;
   motion[at+7]=(Math.round(t.left*k)&4095)|((Math.round(t.right*k)&4095)<<12);
  }
  bounds[i]=b.x;bounds[i+1]=b.y;bounds[i+2]=b.z;bounds[i+3]=b.radius;
 }
 return {transforms,bounds,motion};
}
