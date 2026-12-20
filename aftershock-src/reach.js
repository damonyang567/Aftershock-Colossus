import {between} from './subframe.js';
import {along} from './games/ownShot.js';
import {Mirror} from './mirror.js';
// The room advances at its own cadence. A display can turn over twice
// (or more) between steps. Those intervening displays can sample the
// next confirmed interval without asking the room for another update.
// The public atlas belongs to the display. Standing, replay, trigger
// rays, and the next motion estimate always read the untouched solver.
const own={x:0,y:0,z:0,vx:0,vy:0,vz:0};
export class Refresh{
 constructor(table,cap,length){
  this.rows=new Mirror(table,new Float32Array(length));
  this.pose=new Float32Array(cap*16);this.words=new Uint32Array(this.pose.buffer);
  this.bounds=new Float32Array(cap*4);
  this.flight=new Float64Array(32*7);
  this.rockets=0;
  this.mask=new Uint8Array(cap);
  this.cut=true;this.origin=-1;this.used=0;this.wrote=false;
 }
 // The poses of the display as the GPU has them after the next upload.
 get frames(){return this.rows.data;}
 // 'src' is the words of the poses.
 publish(src,off,n){
  this.rows.put(src,off,off,n);
  if(!off)this.used=0;
 }
 turn(){this.cut=true;}
 interval(now,dt){
  if(this.cut||!(dt>0)||dt>.081||!(now>=this.origin)){
   this.cut=false;this.origin=now;this.wrote=false;
   return 0;
  }
  const span=now-this.origin;
  if(span<=.001||span>.108)return 0;
  return span;
 }
 // Keep the same easing as the slower, confirmed progression. Sampling
 // extra frames cannot perturb the acceleration used by the next step.
 continue(age,src,data,curve){
  if(!curve.moving||!data||data.transforms.length<=16)return 0;
  const t=curve.peek?curve.peek(age):(curve.seconds+age)/curve.span;
  if(!(t>0))return 0;
  this.mask.set(curve.cut);
  return this.mix(src,curve.poses,data,Math.min(t,1),curve.limit);
 }
 lead(age,src,a,b,rounds){
  this.rockets=0;
  if(!a||!b||b.caught||b.boot||b.sync||a.resetTick!==b.resetTick||
     !a.busy||!a.transforms||!b.transforms||!a.bounds||!b.bounds)return 0;
  const ticks=b.stats.tick-a.stats.tick;
  if(ticks<1||ticks>8||a.stats.events!==b.stats.events)return 0;
  const t=Math.min(1,age*60/ticks);
  if(!(t>0))return 0;
  if(rounds.length){
   const v=this.flight;
   for(const r of rounds){
    if(r.kind!==0||this.rockets>=32)continue;
    const i=this.rockets++*7;
    v[i+3]=-1;
    // A portal moves the rocket and its exhaust together. Keep the
    // last display until the exit packet instead of drawing a straight
    // flight across the map. The very first step has foldAge zero.
    if(r.path){
     if(b.rounds?.some(q=>q.foldAge!=null&&q.owner===r.owner&&q.seed===r.seed&&q.kind===0))continue;
     const p=along(r,Math.min(r.last,r.age+age*60*r.rate),own);
     v[i]=p.x;v[i+1]=p.y;v[i+2]=p.z;v[i+3]=r.age;v[i+4]=p.vx;v[i+5]=p.vy;v[i+6]=p.vz;
     continue;
    }
    for(const q of b.rounds||[]){
     if(q.seed!==r.seed||q.owner!==r.owner||q.kind!==0||q.age-r.age!==ticks)continue;
     if(q.foldAge!==r.foldAge)break;
     v[i]=r.x+(q.x-r.x)*t;v[i+1]=r.y+(q.y-r.y)*t;v[i+2]=r.z+(q.z-r.z)*t;
     v[i+3]=r.age+t*ticks;
     v[i+4]=r.vx+(q.vx-r.vx)*t;v[i+5]=r.vy+(q.vy-r.vy)*t;v[i+6]=r.vz+(q.vz-r.vz)*t;
     break;
    }
   }
  }
  const n=Math.min(a.transforms.length,b.transforms.length);
  if(n<=16)return 0;
  this.mask.fill(0,0,n>>>4);
  // A reused number on either side of a fracture must not interpolate
  // into its new geometry. Leave those ids at the original endpoint.
  for(const p of b.patches||[]){
   const id=p.id-1000000;
   if(id>0&&id*16<n)this.mask[id]=1;
  }
  return this.mix(src,src,b,t,n);
 }
 mix(src,a,b,t,n){
  const end=Math.min(n,b.transforms.length);
  if(end<=16)return 0;
  const length=Math.max(end,this.used),pose=this.pose;
  pose.set(src.subarray(0,length));
  between(pose,this.bounds,a,b.transforms,b.bounds,this.mask,t,end);
  this.rows.put(this.words,0,0,length);
  this.used=length;this.wrote=true;
  return length;
 }
}
