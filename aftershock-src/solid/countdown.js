// Multi-column fire has a twenty-step countdown. Use its otherwise
// quiet worker steps to compute the unmodified stock at the first shock.
// Only the real detonation can remove material or release debris.
import {carve,islands} from './lattice.js';
import {distance2,U} from './runs.js';
import {environment} from './conditions.js';
const capacity=164000;
// Column charges, the pier's folding line and the aerial receivers
// all arm a wave. Rail charges run on their own schedule.
function structural(a){
 return a.type===3&&(a.r===1.38||a.r===1.392||a.r===1.44);
}
function sequence(s){
 const queue=[];
 let first=Infinity;
 // Bombs with the same fuse fire in reverse insertion order. Only
 // the first three ticks can ever use this plan before it expires.
 for(let i=s.bombs.length-1;i>=0;i--){
  const a=s.bombs[i];
  if(structural(a)&&a.at>s.f&&Number.isFinite(a.at)&&a.at<=first+2){
   queue.push(a);
   if(a.at<first)first=a.at;
  }
 }
 if(!queue.length)return null;
 let end=0;
 for(let i=0;i<queue.length;i++)if(queue[i].at<=first+2)queue[end++]=queue[i];
 queue.length=end;queue.sort((a,b)=>a.at-b.at);
 return {queue,first,index:0,hits:new Map(),near:new Set(),point:[0,0,0],rows:[],values:[],live:0};
}
function eligible(n,x,y,z,reach2){
 // Check the compact part's count and bounds before opening its stock.
 if(n.loose||n.peel||n.kind==='glass'||n.kind==='sash'||n.kind==='vehicle'||n.paved||n.count>96||
    !n.bounds||distance2(n.bounds,x,y,z)>reach2)return null;
 const runs=n.runs;
 if(!runs.length||runs.length>96)return null;
 for(let i=0;i<runs.length;i++){
  const a=runs[i];if(a.sweep||a.length<7||a.length>11)return null;
 }
 return runs;
}
// A wave claims each owner at most once. Keep the original references
// and a flat snapshot of their values, including holes in optional tags.
const absent=Symbol('absent');
function remember(w,record,n,source,result){
 const rows=w.rows,v=w.values,base=rows.length,offset=v.length;
 const hardness=record.book.hardness;
 for(let i=0;i<source.length;i++){
  const b=source[i];rows.push(b);
  v.push(b.length,hardness[b[6]],b[0],b[1],b[2],b[3],b[4],b[5],b[6]);
  for(let k=7;k<b.length;k++)v.push(k in b?b[k]:absent);
 }
 w.hits.set(n,{record,result,source,base,offset,length:source.length,kind:n.kind,stamp:n.stamp});
}
// Only the physics sampler accepts compact fine debris. Other users of
// this module receive the same individual spans as a direct carve.
export function prepareWave(s,groupFines=false){
 let w=s.wave;
 if(!w){if(!s.startWave)return;s.startWave=false;w=s.wave=sequence(s);if(!w)return;}
 if(w.first<=s.f||w.live>=capacity||w.index>=w.queue.length)return;
 const left=w.first-s.f;
 // Starting a fresh fracture walk can cost more on its first few
 // calls. Start with a single support, then fill the remaining steps.
 const count=Math.min(w.index<2?1:4,Math.ceil((w.queue.length-w.index)/left));
 const set=w.near,point=w.point;
 for(let j=0;j<count&&w.live<capacity;j++){
  const a=w.queue[w.index++];
  if(!structural(a)||!Number.isFinite(a.x+a.y+a.z)||!Number.isFinite(a.seed))continue;
  const x=a.x*U,y=a.y*U,z=a.z*U,reach2=(a.r*U*1.22)**2;
  point[0]=a.x;point[1]=a.y;point[2]=a.z;
  let record=null;
  s.field.gather(a.x,a.y,a.z,a.r*1.22+.26,set);
  for(const n of set){
   if(w.hits.has(n))continue;
   const source=eligible(n,x,y,z,reach2);if(!source)continue;
   // Unchanged survivors still refer to the original rows. A later
   // charge must always cut the stock left by the earlier explosion.
   const result=carve(source,point,a.r,a.seed,a.type,1,null,0,groupFines);
   if(!result.cells)continue;
   const words=result.cut.length+result.keep.length+(result.skipped||0);
   if(words+w.live>capacity){w.hits.set(n,null);continue;}
   // Scorch changes only surface tags. The severed head and foot can
   // be identified now, while their actual bearings wait for impact.
   const keep=result.keep;
   if(groupFines&&(n.kind==='post'||n.kind==='mast')&&keep.length>1&&keep.length<32768)
    result.groups=islands(keep,0);
   if(!record)record={a,x:a.x,y:a.y,z:a.z,r:a.r,seed:a.seed,at:a.at,book:environment.book};
   remember(w,record,n,source,result);
   w.live+=words;
  }
  set.clear();
 }
}
export function preparedWave(s,a,n){
 const w=s.wave,q=w?.hits.get(n);
 if(!q)return null;
 const record=q.record;
 if(record.a!==a||record.book!==environment.book||a.type!==3||a.r!==record.r||a.at!==record.at||
    !Object.is(a.seed,record.seed)||!Object.is(a.x,record.x)||
    !Object.is(a.y,record.y)||!Object.is(a.z,record.z))return null;
 if(n.loose||n.peel||n.paved||q.stamp!==n.stamp||q.kind!==n.kind||q.source!==n.runs||q.source.length!==q.length)return null;
 // Wear and material resistance can change without replacing a row.
 const rows=w.rows,v=w.values,hardness=record.book.hardness;
 let p=q.offset;
 for(let j=0;j<q.length;j++){
  const b=q.source[j];
  if(b!==rows[q.base+j]||b.sweep||b.length!==v[p++]||hardness[b[6]]!==v[p++])return null;
  for(let k=0;k<7;k++)if(!Object.is(b[k],v[p++]))return null;
  for(let k=7;k<b.length;k++)if(!Object.is(k in b?b[k]:absent,v[p++]))return null;
 }
 w.hits.delete(n);return q.result;
}
