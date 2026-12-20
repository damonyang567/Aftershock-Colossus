import {burn} from './wear.js';
import {chart,stageChart,compare} from './paving.js';
import {limbs} from './limbs.js';
import {firstMask} from './reflow.js';
import {seams} from './seams.js';
// The ordinary blast is the only writer. While its fuse runs, another
// worker can cut independent fixed parts using a snapshot of their stock.
// Reject the answer if the projectile, owner, material or any row changed.
import {carve,islands} from './lattice.js';
import {U,merge,distance2,properties,count} from './runs.js';
import {environment} from './conditions.js';
const plans=new WeakMap();
function sameMaterial(q){
 const b=environment.book;
 if(b.combustible.length!==q.heat.length||b.density.length!==q.mass.length)return false;
 for(let i=0;i<q.heat.length;i++)if(q.heat[i]!==b.combustible[i])return false;
 for(let i=0;i<q.mass.length;i++)if(q.mass[i]!==b.density[i])return false;
 return true;
}
// Only private copies can be marked before impact. Existing rows can
// be referenced by the field, a support or a still-moving part. Defer
// every write to such a row until the exact stock passes validation.
function flightDraft(q,n,p,answer){
 const {point,radius}=q,{keep,cut,groups}=answer;
 const x=point[0]*U,y=point[1]*U,z=point[2]*U;
 const fuel=environment.book.combustible;
 const held=new Set(p.rows);
 function stain(rows,amount){
  const loan=[];
  for(const a of rows){
   if(held.has(a)){loan.push(a);continue;}
   const wear=burn(a,x,y,z,amount*U,fuel);
   if(wear!==undefined)a[7]=wear;
  }
  return loan;
 }
 const loan={keep:stain(keep,radius*1.082),cut:stain(cut,radius*.93)};
 // Reuse only an identical ordered piece, including at an island split.
 let body=keep;
 if(groups?.length>1&&!n.pinned&&n.kind!=='post'&&n.kind!=='tree'&&n.kind!=='mast'){
  let largest=0;
  for(const g of groups){
   let v=0;for(const a of g)v+=count(a);
   if(v>largest){body=g;largest=v;}
  }
 }
 const draft=body.length>=64?{runs:body,data:properties(body)}:null;
 return {loan,draft};
}

const maxInputs=32768,maxOutputs=114688,maxTags=2400;
function nearby(s,point,radius,primary){
 const set=new Set(),list=[];
 s.field.gather(point[0],point[1],point[2],radius*1.22+.26,set);
 const x=point[0]*U,y=point[1]*U,z=point[2]*U,reach=(radius*U*1.22)**2;
 for(const n of set){
  if(n===primary||n.loose||n.peel||n.kind==='glass'||n.kind==='sash'||n.kind==='vehicle')continue;
  if(!n.count||n.count>maxInputs||n.frontier&&n.frontier.runs===n.runs)continue;
  if(distance2(n.bounds,x,y,z)>reach)continue;
  const b=n.bounds,dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2];
  if(n.kind!=='road'&&Math.max(dx*dy,dy*dz,dz*dx)<2000&&n.count<16)continue;
  list.push(n);
 }
 list.sort((a,b)=>+(b.kind==='road')-+(a.kind==='road')||b.data.cells-a.data.cells);
 return list;
}
function record(rows,values,at,tags){
 const end=at+rows.length*8;
 if(end>values.length)return false;
 for(let i=0;i<rows.length;i++){
  const b=rows[i],k=at+8*i,m=b[6];
  if(b.sweep||b.length<7||b.length>11||!(m>0)||m===7||m===25||m===26)return false;
  for(let j=0;j<=6;j++){
   const v=b[j];if(!(Math.abs(v)<=32768)||!Object.is(v,Math.fround(v))||j<6&&(v*8|0)!==v*8)return false;
   values[k+j]=v;
  }
  if(b.length===7)values[k+7]=NaN;
  else if(b.length===8&&b[7]>=0&&Number.isFinite(b[7])&&Object.is(Math.fround(b[7]),b[7]))values[k+7]=b[7];
  else{
   if(tags.length>=maxTags)return false;
   for(let j=7;j<b.length;j++)if(b[j]!==undefined&&!Number.isFinite(b[j]))return false;
   const prev=tags[tags.length-1];
   let equal=prev&&prev.length===b.length-7;
   if(equal)for(let j=0;j<prev.length;j++)if((j in prev)!==((j+7) in b)||!Object.is(prev[j],b[j+7])){equal=false;break;}
   if(!equal)tags.push(b.slice(7));
   values[k+7]=-tags.length;
  }
 }
 return true;
}
export function forecastBlast(s,a,round,primary,trigger=false){
 if(!s.later||a.type!==0||a.r<1.8||a.r>(trigger?5:3.4)||![a.x,a.y,a.z,a.r,a.seed].every(Number.isFinite))return;
 const point=[a.x,a.y,a.z],list=nearby(s,point,a.r,primary);
 if(!list.length)return;
 let count=0;
 for(const n of list)count+=n.runs.length;
 const values=new Float32Array(Math.min(maxInputs,count)*8),tags=[],parts=[],refs=new Map();
 let at=0;
 for(const n of list){
  const k=tags.length;
  const source=n.runs;
  if(!source.length||!record(source,values,at,tags)){tags.length=k;continue;}
  const detail=source.length>2700?2:1;
  refs.set(n,{at,stamp:n.stamp,kind:n.kind,source,rows:source.slice(),slot:parts.length});
  const join=n.kind==='tree'?2:n.kind==='furniture'?1:n.kind==='road'||n.pinned?-1:0;
  const bounds=n.paving&&n.pinned&&n.pavement&&source.length>=3500?n.bounds.slice():null;
  const h=n.pavement;
  const grid=bounds&&!tags.length&&h.cells?.length>0&&h.cells.length<=4096?{x:h.x,y:h.y,z:h.z,dx:h.dx,dz:h.dz,size:h.cells.length,
    fuel:environment.book.combustible.slice()}:null;
  if(grid)refs.get(n).prior=h;
  parts.push({at,count:source.length,detail,join,bounds,grid});at+=source.length*8;
  if(parts.length===32||at>=values.length)break;
 }
 if(!parts.length)return;
 const note={s,a,round,trigger,point,seed:a.seed,at:a.at,radius:a.r,refs,values,tags,parts,resistance:environment.book.hardness.slice()};
 if((round||trigger)&&a.incident){
  note.heat=environment.book.combustible.slice();note.mass=environment.book.density.slice();
 }
 if(!s.later(note,values.slice(0,at)))return;
 plans.set(a,note);
 if(round)plans.set(round,note);
}
// A receiver bonded to the wall is a possible blast, not a live
// bomb. Stop accepting its replies when it has fired or expired.
export function retireForecast(a){if(a)plans.delete(a);}
export function forecastHit(s,b,x,y,z,radius){
 const q=plans.get(b);
 if(q&&q.at===s.f&&q.round===b&&Object.is(b.seed,q.seed)&&Object.is(x,q.point[0])&&Object.is(y,q.point[1])&&Object.is(z,q.point[2])&&radius===q.radius)return q.a;
 return null;
}
function matches(q,n,p){
 if(n.loose||n.kind!==p.kind||n.stamp!==p.stamp||n.runs!==p.source||n.frontier?.runs===n.runs||n.runs.length!==p.rows.length)return false;
 const v=q.values,rows=p.rows;
 for(let i=0,k=p.at;i<rows.length;i++,k+=8){
  const b=rows[i];
  if(b!==n.runs[i]||b.sweep||environment.book.hardness[b[6]]!==q.resistance[b[6]])return false;
  if(!Object.is(b[0],v[k])||!Object.is(b[1],v[k+1])||!Object.is(b[2],v[k+2])||
   !Object.is(b[3],v[k+3])||!Object.is(b[4],v[k+4])||!Object.is(b[5],v[k+5])||!Object.is(b[6],v[k+6]))return false;
  const tail=v[k+7];
  if(tail<0){
   const a=q.tags[-1-tail];
   if(b.length!==a.length+7)return false;
   for(let j=0;j<a.length;j++)if((j in a)!==((j+7) in b)||!Object.is(a[j],b[j+7]))return false;
  }else if(Number.isNaN(tail)?b.length!==7:b.length!==8||!Object.is(tail,b[7]))return false;
 }
 return true;
}
// Positive indices identify the exact source whose material tags a
// fragment inherits. A negative index means the original row survived.
function unpack(data,q,p){
 const rows=p.rows;
 const out=[];
 for(let i=0;i<data.length;){
  const id=data[i++];
  if(id<0){out.push(rows[~id]);continue;}
  const k=p.at+8*id,v=q.values,wear=v[k+7];
  const a=[data[i],data[i+1],data[i+2],data[i+3],data[i+4],data[i+5],v[k+6]];
  if(wear<0){
   const tail=q.tags[-1-wear];a.length=7+tail.length;
   for(let j=0;j<tail.length;j++)if(j in tail)a[j+7]=tail[j];
  }else if(!Number.isNaN(wear))a[7]=wear;
  i+=6;
  out.push(a);
 }
 return out;
}
// A road with only seven- and eight-field records can be restored
// directly from a fixed stride. Every new row has its final surface
// values. Negative materials retain shared rows, slots and identity.
function roadRows(data,n,p,loan,slots){
 const out=new Array(data.length/8);
 for(let i=0,k=0;i<out.length;i++,k+=8){
  const m=data[k+6],wear=data[k+7];
  if(m<0){
   const a=p.rows[~m];
   if(wear)loan.push(a);
   if(slots)slots[i]=n.slots[~m];
   out[i]=a;
  }else{
   const a=Number.isNaN(wear)?
    [data[k],data[k+1],data[k+2],data[k+3],data[k+4],data[k+5],m]:
    [data[k],data[k+1],data[k+2],data[k+3],data[k+4],data[k+5],m,wear];
   if(slots)slots[i]={a,owner:n,last:0,order:i};
   out[i]=a;
  }
 }
 return out;
}
// Rebuild the answer while the charge is still ticking. Use only the
// captured material data, then revalidate all live inputs at impact.
export function receiveForecast(q,r){
 if(!r||q.s.f>=q.at||(q.trigger?plans.get(q.a)!==q:q.round?!q.s.rounds.includes(q.round):!q.s.bombs.includes(q.a)))return;
 for(const [n,p] of q.refs){
  const i=p.slot-r.start,cells=r.cells[i];if(!cells)continue;
  const frontier=r.frontiers[i],part=q.parts[p.slot];
  const heated=!!frontier?.road;
  const borrowed=heated?{keep:[],cut:[]}:null;
  const slots=frontier?.chart&&p.prior===n.pavement&&n.runs===p.source&&n.slots?.length===p.rows.length?new Array(r.keep.pages[i].length/8):null;
  const keep=heated?roadRows(r.keep.pages[i],n,p,borrowed.keep,slots):unpack(r.keep.pages[i],q,p);
  const cut=heated?roadRows(r.cut.pages[i],n,p,borrowed.cut,null):unpack(r.cut.pages[i],q,p);
  const answer={keep,cut,cells};
  if(heated){
   answer.borrowed=borrowed;
   if(slots)answer.draft=stageChart(q.s.field,n,keep,part.bounds,frontier.chart,slots,p.prior);
   const {chart:skip,road:unused,...face}=frontier;
   if(face.mask)answer.frontier=face;
  }
  const ids=r.groups[i];
  if(ids){
   const groups=[];
   for(let j=0;j<ids.length;){
    const g=[];groups.push(g);
    for(let n=ids[j++];n>0;n--)g.push(keep[ids[j++]]);
   }
   answer.groups=groups;answer.join=q.parts[p.slot].join;
  }
  if(!heated)answer.frontier=frontier;
  if(q.heat&&!heated&&!n.paving&&sameMaterial(q)&&matches(q,n,p)){
   p.flight=flightDraft(q,n,p,answer);
  }
  p.answer=answer;
 }
}
export function forecastPart(a,n){
 const q=plans.get(a);
 if(!q||q.a!==a||a.type!==0||a.at!==q.at||a.r!==q.radius||!Object.is(a.seed,q.seed)||
  !Object.is(a.x,q.point[0])||!Object.is(a.y,q.point[1])||!Object.is(a.z,q.point[2]))return null;
 const p=q.refs.get(n);
 if(!p?.answer||!matches(q,n,p))return null;
 if(p.answer.borrowed){
  const fuel=q.parts[p.slot].grid.fuel,book=environment.book.combustible;
  if(fuel.length!==book.length)return null;
  for(let i=0;i<fuel.length;i++)if(fuel[i]!==book[i])return null;
 }
 if(p.answer.frontier){
  const b=q.parts[p.slot].bounds;
  for(let i=0;i<6;i++)if(!Object.is(n.bounds[i],b[i]))return null;
 }
 if(p.flight){
  if(!sameMaterial(q))return null;
  p.answer.borrowed=p.flight.loan;p.answer.bodyData=p.flight.draft;
 }
 q.refs.delete(n);
 return p.answer;
}
function pack(rows,source){
 const data=new Float32Array(rows.length*7);
 let k=0;
 for(const a of rows){
  const i=a[12];
  if(!Number.isInteger(i)||i<0||i>=source.length)return null;
  if(source[i]===a){data[k++]=~i;continue;}
  data[k++]=i;
  for(let j=0;j<6;j++){
   data[k++]=a[j];if(!Object.is(data[k-1],a[j]))return null;
  }
 }
 return k<data.length*.65?data.slice(0,k):data.subarray(0,k);
}
function paved(rows,source,point,r,fuel){
 const data=new Float32Array(rows.length*8);
 const x=point[0]*U,y=point[1]*U,z=point[2]*U;
 for(let i=0,k=0;i<rows.length;i++,k+=8){
  const a=rows[i],id=a.original;
  const tone=burn(a,x,y,z,r,fuel);
  if(id!==undefined&&source[id]===a){
   data[k+6]=~id;data[k+7]=tone===undefined?0:1;
  }else{
   for(let j=0;j<6;j++){
    data[k+j]=a[j];if(!Object.is(data[k+j],a[j]))return null;
   }
   data[k+6]=a[6];data[k+7]=tone===undefined?a[7]:tone;
   if(tone!==undefined&&!Object.is(data[k+7],tone))return null;
  }
 }
 return data;
}
// Bound speculative storage even when a deep charge exposes far more
// surface than expected. On overflow the real cut still runs normally.
function boundedCut(source,point,radius,seed,detail){
 const job={stack:[],index:0,cells:0,keep:[],cut:[],capture(i,cells,keep,cut){
  this.index=i;this.cells=cells;
  if(!this.keep.length)this.keep=keep;else for(const a of keep)this.keep.push(a);
  if(!this.cut.length)this.cut=cut;else for(const a of cut)this.cut.push(a);
 }};
 while(!job.phase){
  const early=carve(source,point,radius,seed,0,detail,job,8192);
  if(early)return early;
  if(job.keep.length+job.cut.length>maxOutputs||job.stack.length>64)return null;
 }
 return {keep:job.compress?merge(job.keep):job.keep,cut:job.connect?seams(job.cut):job.cut,cells:job.cells};
}
// Connected components depend on geometry alone. Smoke at detonation
// can change wear, but only on the same rows in the same order.
function partitions(keep,join){
 if(join<0||keep.length<80||keep.length>=32768)return null;
 const sets=join===2?limbs(keep):islands(keep,join);
 const ids=new Uint32Array(keep.length+sets.length),lookup=new Map();
 for(let i=0;i<keep.length;i++)lookup.set(keep[i],i);
 let j=0;
 for(const g of sets){
  ids[j++]=g.length;
  for(const b of g)ids[j++]=lookup.get(b);
 }
 return ids;
}
function ordered(rows){
 for(let i=1;i<rows.length;i++)if(compare(rows[i-1],rows[i])>=0)return false;
 return true;
}
export function forecastWork(data,progress=null){
 const {values:v,point,radius,seed,parts,tags,resistance}=data;
 let size=0,start=0,next=12288;
 let keep={pages:[]},cut={pages:[]},cells=[],groups=[],frontiers=[];
 function batch(){
  for(const g of groups)if(g)keep.pages.push(g);
  for(const q of frontiers)if(q?.mask){keep.pages.push(q.mask);if(q.chart)keep.pages.push(q.chart);}
  const r={start,keep,cut,cells,groups,frontiers};
  start+=cells.length;
  keep={pages:[]};cut={pages:[]};cells=[];groups=[];frontiers=[];
  return r;
 }
 for(const p of parts){
  const source=[],grid=data.withWear&&p.grid;
  for(let i=0,k=p.at;i<p.count;i++,k+=8){
   if(environment.book.hardness[v[k+6]]!==resistance[v[k+6]])return null;
   const a=[v[k],v[k+1],v[k+2],v[k+3],v[k+4],v[k+5],v[k+6]],tail=v[k+7];
   if(tail<0){const t=tags[-1-tail];for(let j=0;j<t.length;j++)a[j+7]=t[j];}
   else if(!Number.isNaN(tail))a[7]=tail;
   // A simple road encodes each new fragment directly. Only surviving
   // shared rows need an identity. Keep their original 7/8-field shape
   // so the cutter does not duplicate sparse metadata at every split.
   if(grid)a.original=i;
   else a[12]=i;
   source.push(a);
  }
  const res=boundedCut(source,point,radius,seed,p.detail);
  if(!res)break;
  if(res.cells)size+=res.keep.length+res.cut.length;
  if(size>maxOutputs)break;
  const a=!res.cells?null:grid?paved(res.keep,source,point,radius*1.082*U,grid.fuel):pack(res.keep,source);
  const b=!res.cells?null:grid?paved(res.cut,source,point,radius*.93*U,grid.fuel):pack(res.cut,source);
  groups.push(a&&b?partitions(res.keep,p.join):null);
  let f=a&&b&&p.bounds&&res.keep.length>=3500?firstMask(p.bounds,source,res.keep,point,radius):null;
  if(a&&b&&grid){
   if(f&&ordered(source)&&ordered(res.keep))f.chart=chart(p.bounds,res.keep,grid);
   (f??={}).road=true;
  }
  frontiers.push(f);
  keep.pages.push(a||new Float32Array(0));cut.pages.push(b||new Float32Array(0));cells.push(a&&b?res.cells:0);
  // Deliver at most two early batches. A crater can arrive before
  // impact even when other independent objects take too long.
  if(progress&&size>=next&&start+cells.length<parts.length){
   progress(batch());next=next===12288?32768:Infinity;
  }
 }
 return batch();
}
