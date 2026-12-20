import {prepareEdges} from './bonds.js';
import {bays} from './span-grid.js';
import {domains} from './domains.js';
import {embeddedEnds} from './steel.js';
import {S} from './runs.js';

// Prepare inertial properties, contact probes and steel grips during
// the fuse. A draft never has an id, a live connection or an owner.
// The actual release still decides what falls, when, and in what order.
function plan(f){
 const layer=f.levels[0];if(!layer?.posts?.length)return;
 let floor=Infinity;
 // Part.count works on packed stock. Open the actual spans only for
 // members going into the draft, after checking their bounds.
 for(const a of f.nodes)if(a.seat===1&&a.kind==='slab'&&!a.loose&&a.count)
  floor=Math.min(floor,a.data.bounds[1]*S);
 const elements=[];
 for(const a of f.nodes){
  if(a.seat<=0||a.loose||a.shoes||!a.count)continue;
  if(floor!==Infinity&&a.seat===1&&a.kind!=='post'&&a.kind!=='capital'&&a.data.bounds[1]*S<floor-1.01)continue;
  elements.push({kind:a.kind,runs:a.runs,seat:a.seat,bay:a.bay,strength:a.strength,
   girder:a.girder,frameKg:f.mass,x:a.data.x,z:a.data.z,vessel:a.vessel});
 }
 return bays(elements,layer.posts,0);
}
export class BayDrafts{
 constructor(){
  this.schedule=[];this.pending=false;this.ready=new WeakMap();this.faces=new WeakMap();
  this.expires=0;
  this.built=0;this.used=0;this.spans=0;
 }
 arm(frame,fire){
  if(frame.nodes.length<70||this.schedule.some(q=>q.frame===frame))return;
  this.pending=true;
  this.expires=Math.max(this.expires,fire+300);
  this.schedule.push({frame,fire,bins:null,next:0});
  this.schedule.sort((a,b)=>a.fire-b.fire);
 }
 step(s){
  const list=this.schedule;
  if(!list.length){
   if(s.f>=this.expires){
    this.pending=false;this.ready=new WeakMap();this.faces=new WeakMap();
   }
   return;
  }
  let quota=1900,slots=8;
  while(list.length&&quota>0&&slots>0){
   const q=list[0];
   if(q.fire<=s.f){list.shift();continue;}
   if(!q.bins){
    q.layout=plan(q.frame);
    if(!q.layout){list.shift();continue;}
    q.bins=q.layout.bins;
    quota-=q.frame.nodes.length;
   }
   while(q.next<q.bins.length&&quota>0&&slots>0){
    const a=q.bins[q.next++].units;
    if(!a.length||a.some(u=>u.vessel))continue;
    const body=s.moves.draft(a);if(!body)continue;
    for(const u of a)if(u.kind==='plate'||u.kind==='slab'){
     embeddedEnds(u.runs);s.chips.decks?.profile(u.runs);
    }
    body.stack=true;s.capacity(body);
    body.restParts=domains(body);
    this.ready.set(a[0].runs,body);
    this.built++;quota-=body.runs.length;slots--;
   }
   if(q.next===q.bins.length){
    if(!q.edges)q.edges=prepareEdges(q.layout,this.faces);
    if(q.edges(31))list.shift();
    break;
   }
  }
 }
 take(units){
  const key=units[0].runs,b=this.ready.get(key);
  if(!b)return null;
  this.ready.delete(key);
  // Cuts replace their span arrays. The only in-place wear is a
  // surface field that neither mass nor contact probes read. Also
  // reject regrouping, changes in material strength or probe budget.
  if(units.length!==b.units.length||(units[0].frameKg>2e6)!==(b.frameKg>2e6))return null;
  let index=0;
  for(let j=0;j<units.length;j++){
   const a=units[j],d=b.units[j];
   if(a.runs!==d.runs||a.vessel||a.strength!==d.strength||a.girder!==d.girder||
    a.kind!==d.kind||a.seat!==d.seat||a.bay!==d.bay)return null;
   // A leg can acquire a live carrier only on the release step.
   if(a.pier)b.restParts=undefined;
   for(const r of a.runs)if(b.runs[index++]!==r)return null;
  }
  if(index!==b.runs.length)return null;
  this.used++;this.spans+=index;
  return b;
 }
}
