// Only the two banks need path finding. Each one-metre square keeps
// the first time the surge could physically reach it. The river itself
// remains a continuous high-speed source along both edges.
export const stride=96,rows=186,bankWidth=46,sites=stride*rows;
export const dry=0,when=word=>(word&32767)-1;
export function address(x,z){
 const col=Math.floor(Math.abs(x))-18,row=Math.floor(z)+98;
 if(!(col>=0&&col<bankWidth&&row>=0&&row<rows))return -1;
 return row*stride+(x>0?48:0)+col;
}
export function cross(x,z){
 const side=Math.abs(x),bank=Math.max(0,side-14);
 return z+bank*(.48+.007*bank)+.14*side;
}
export function direct(x,z,age){return 12*age-96-cross(x,z);}
export function smooth(t){
 t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);
}
export function waterHeight(z,age,back){
 const apron=smooth((112-z)/18)*smooth((back+1)/3.75)*smooth(age/.65);
 return -1.73+apron*(4.53+2.08*(1-smooth((back-3)/23)));
}
// Costs below one quarter-second fit a 16-bucket wavefront. A street
// is examined once on arrival. A cut in a dry building does no work.
// A stalled crossing is tested again only when its own wall changes.
const first=Math.round((cross(18.5,-97.5)+96)*5);
const lead=14;
export class Floodplain{
 constructor(field){
  this.field=field;
  this.stamp=new Uint32Array(sites);
  // Every offer is at most 11 ticks away. Store its bucket plus one
  // (zero is empty), so a late breach can't wrap an absolute tick.
  this.offer=new Uint8Array(sites);
  this.queues=Array.from({length:16},()=>new Array(64));
  this.counts=new Uint16Array(16);
  // Reserve the stock coast's working set. The arrays can grow for
  // player-built barriers and keep their capacity across revisits.
  const reserve=12*rows;
  this.edges={length:0,owners:new Array(reserve),marks:new Array(reserve),paths:new Array(reserve)};
  this.changed=new Uint32Array(2*bankWidth*rows);this.unsent=0;
  this.front=-1;this.pending=0;this.last=-1;this.area=0;
  this.revision=field.revision;this.review=0;
 }
 // Directions are outward, inward, downstream and upstream.
 tryEdge(tick,id,x,z,dx,dz,cost,dir){
  if(this.stamp[id])return;
  const prior=this.offer[id];
  if(prior&&((prior-1-tick)&15)<=cost)return;
  // Test across the face, not just at the end. A thin window or a
  // single wall between two empty centres must still hold back water.
  const hit=this.field.ray(x,1.675,z,dx,0,dz,1,false);
  if(hit){
   const n=hit.owner;
   if(n){
    const e=this.edges,i=e.length++;
    e.owners[i]=n;e.marks[i]=n.stamp;e.paths[i]=(id<<6)|(cost<<2)|dir;
   }
   return;
  }
  const slot=(tick+cost)&15;
  this.offer[id]=slot+1;
  this.queues[slot][this.counts[slot]++]=(id<<2)|dir;this.pending++;
 }
 reopen(){
  const e=this.edges,{owners,marks,paths}=e;
  let i=e.length;
  // A re-test may discover a second wall behind the first one.
  // Keep that new edge out of this visit.
  while(i--){
   const path=paths[i],id=path>>>6,n=owners[i],wet=this.stamp[id];
   if(!wet&&!n.loose&&n.stamp===marks[i])continue;
   const last=--e.length;
   owners[i]=owners[last];marks[i]=marks[last];paths[i]=paths[last];owners[last]=null;
   if(wet)continue;
   // The destination and direction also identify the original ray,
   // including the river source half a metre inside each bank.
   const dir=path&3,side=id%stride<48?-1:1;
   const dx=dir===0?side:dir===1?-side:0,dz=dir===2?1:dir===3?-1:0;
   this.tryEdge(this.front,id,side*(18.5+id%48)-dx,Math.floor(id/stride)-97.5-dz,dx,dz,(path>>2)&15,dir);
  }
 }
 arrive(id,dir,tick){
  const col=id%48,side=(id%96)<48?-1:1;
  const x=side*(18.5+col),z=Math.floor(id/stride)-97.5;
  const word=Math.min(32767,tick+1)|(dir<<15);
  this.stamp[id]=word;this.last=tick;this.area++;
  this.changed[this.unsent++]=(id<<17)|word;
  if(col<bankWidth-1)this.tryEdge(tick,id+1,x,z,side,0,4+(col>>4),0);
  if(col>0)this.tryEdge(tick,id-1,x,z,-side,0,9,1);
  if(id<sites-stride)this.tryEdge(tick,id+stride,x,z,0,1,6,2);
  if(id>=stride)this.tryEdge(tick,id-stride,x,z,0,-1,11,3);
 }
 step(f){
  const end=f+lead,queues=this.queues,counts=this.counts,offer=this.offer,stamp=this.stamp;
  while(this.front<end){
   if(!this.pending&&this.front>=first+5*(rows-1)){this.front=end;break;}
   const tick=++this.front;
   const dtick=tick+4-first;
   if(dtick>=0&&dtick%5===0){
    const row=dtick/5;
    if(row<rows){
     this.tryEdge(tick,row*stride,-17.5,row-97.5,-1,0,4,0);
     this.tryEdge(tick,row*stride+48,17.5,row-97.5,1,0,4,0);
    }
   }
   const slot=tick&15,qlen=counts[slot];
   if(qlen){
    const q=queues[slot];
    this.pending-=qlen;
    for(let j=0;j<qlen;j++){
     const v=q[j],id=v>>>2;
     if(offer[id]===slot+1&&!stamp[id])this.arrive(id,v&3,tick);
    }
    counts[slot]=0;
   }
  }
  if(f>=this.review&&this.field.revision!==this.revision){
   this.revision=this.field.revision;this.review=f+6;
   this.reopen();
  }
 }
 // Emit each first arrival once, including multiple steps between
 // pictures. A fresh solver naturally sends the complete history.
 take(){
  if(!this.unsent)return null;
  // The worker transfers this packet's buffer. Keep the staging
  // array here for subsequent pictures, even after a full replay.
  const out=this.changed.slice(0,this.unsent);this.unsent=0;
  return out;
 }
}
