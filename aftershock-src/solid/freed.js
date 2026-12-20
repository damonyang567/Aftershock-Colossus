// A saw cut follows the moving material, including its original
// brackets, rebar and scars. Discover every island behind the cut and
// preserve the parent's precise velocity at each new centre of mass.
import {islands,touches} from './lattice.js';
import {dims,count,distance2,U} from './runs.js';
import {contactArea} from './seats.js';
import {divide} from './bonds.js';
const amount=runs=>{
 let volume=0;for(const a of runs)volume+=count(a);
 return volume;
};
// Most second hits leave just a few connected spans. Flood those in
// one word, keeping source order and allocating only for a real split.
function smallIslands(runs){
 let left=-1>>>(32-runs.length),parts=null;
 while(left){
  let open=left&-left,group=open;
  left^=open;
  while(open&&left){
   const bit=open&-open,a=runs[31-Math.clz32(bit)];
   open^=bit;
   for(let test=left;test;test&=test-1){
    const k=test&-test;
    if(touches(a,runs[31-Math.clz32(k)])){left^=k;open|=k;group|=k;}
   }
  }
  if(!parts&&!left)return null;
  const part=[];
  for(;group;group&=group-1)part.push(runs[31-Math.clz32(group&-group)]);
  (parts??=[]).push(part);
 }
 return parts;
}
function endFace(runs,top){
 let plane=top?-Infinity:Infinity;
 for(const a of runs)plane=top?Math.max(plane,a[4]):Math.min(plane,a[1]);
 return plane;
}
export function isolate(b,n,next,loose){
 if(next.length<2||n.vessel)return next;
 const slab=n.kind==='slab',plate=n.kind==='plate';
 if(b.units.length>1&&!slab&&!plate&&n.kind!=='stub'&&n.kind!=='post'&&!n.castFoot)return next;
 const parts=next.length<=32?smallIslands(next):islands(next);
 if(!parts||parts.length<2)return next;
 // A shaft can leave concrete cast into both floors. Keep its end
 // pieces eligible until every deck hit by this same cut is known.
 const post=n.kind==='post'&&!!b.stack&&b.section?.low<b.section?.high;
 const top=post||n.kind==='stub'?endFace(n.runs,true):Infinity;
 const bottom=post||n.castFoot?endFace(n.runs,false):-Infinity;
 let index=0,high=0,bridged=false;
 for(let i=0;i<parts.length;i++){
  // A narrow, continuous shaft can still carry load beside a larger
  // severed stump. The end patches are checked against the edited decks.
  const runs=parts[i],size=amount(runs);
  const through=post&&endFace(runs,true)===top&&endFace(runs,false)===bottom;
  if(through&&!bridged||through===bridged&&size>high){high=size;index=i;bridged=through;}
 }
 for(let i=0;i<parts.length;i++){
  if(i===index)continue;
  const runs=parts[i],kind=slab||plate?'plate':n.kind==='fixture'?'fixture':'rubble';
  const piece={kind,runs,seat:n.seat,bay:n.bay,girder:n.girder,broken:slab||plate};
  const head=top!==Infinity&&endFace(runs,true)===top;
  const foot=bottom!==-Infinity&&endFace(runs,false)===bottom;
  // A lengthwise slot can leave two independent load paths. Neither
  // gets a duplicate of the parent's external fasteners.
  if(head&&foot){piece.kind='post';piece.strength=n.strength;}
  else if(head){piece.kind='stub';if(post)piece.seat++;}
  else if(foot)piece.castFoot=true;
  loose.push(piece);
 }
 return parts[index];
}
// Test the actual material at the bearing plane, in lattice units.
// A single sound patch decides most joints. Several small overlapping
// finishes need the full union sweep so they cannot count twice.
const minPatch=.0008*U*U;
function bearing(runs,deck,top,y){
 if(runs.length<=2||deck.length<=2||runs.length*deck.length<=4096){
  let area=0;
  for(const p of runs)if(p[top?4:1]===y){
   for(const r of deck){
    if(top?r[1]>y||r[4]<=y:r[1]>=y||r[4]<y)continue;
    const w=Math.min(p[3],r[3])-Math.max(p[0],r[0]);
    const d=Math.min(p[5],r[5])-Math.max(p[2],r[2]);
    if(w<=0||d<=0)continue;
    if(w*d>minPatch)return true;
    area+=w*d;
   }
  }
  if(area<=minPatch)return false;
 }
 return contactArea(null,{socket:dims(runs),runs},top,{runs:deck})>.0008;
}
function seated(n,live,top,seat){
 const y=endFace(n.runs,top);
 for(const d of live)if(d.seat===seat&&(d.kind==='slab'||d.kind==='beam')&&bearing(n.runs,d.runs,top,y))return true;
 return false;
}
// A later bore can remove the last patch under either cast end.
export function unseat(live,loose){
 for(let i=live.length-1;i>=0;i--){
  const n=live[i];
  if((n.kind==='stub'||n.castFoot)&&!seated(n,live,n.kind==='stub',n.seat)){
   live.splice(i,1);loose.push({kind:'rubble',runs:n.runs,seat:n.seat,bay:n.bay});
  }
 }
 let kept=0;
 for(const n of loose){
  const post=n.kind==='post';
  if(post||n.kind==='stub'||n.castFoot){
   const head=(post||n.kind==='stub')&&seated(n,live,true,post?n.seat+1:n.seat);
   const foot=(post||n.castFoot)&&seated(n,live,false,n.seat);
   if(head&&!foot){n.kind='stub';if(post)n.seat++;}
   else if(!head){n.kind='rubble';n.castFoot=!!foot;}
   if(head||foot){live.push(n);continue;}
  }
  loose[kept++]=n;
 }
 loose.length=kept;
}
// A hole through part of a sign need not tear out every bolt. Search
// the remaining material in the sign's own frame, not its rotated box.
function hangers(s,parent,children){
 for(const j of parent.fixings){
  if(j.broken)continue;
  const p=j.shoe.point,x=p[0]*U,y=p[1]*U,z=p[2]*U;
  let best=6*6,owner=null;
  for(const b of children){
   if(distance2(b.bounds,x,y,z)>best)continue;
   for(const a of b.runs){
    const d=distance2(a,x,y,z);
    if(d<best){best=d;owner=b;if(!d)break;}
   }
   if(!best)break;
  }
  if(owner){
   j.a=owner;j.live=false;
   if(!owner.fixings)owner.fixings=[];
   owner.fixings.push(j);
  }else{
   j.broken=true;const id=s.fasteners.indexOf(j);
   if(id>=0)s.fasteners.splice(id,1);
  }
 }
}
// Cuts into an already moving frame can sever the last column in a
// rigid band. Revisit only the two sides of a damaged deck or the
// storey of a cut post. A remaining capital belongs to the upper slab.
// Lateral support from adjacent bays is still carried by their ties.
const lower=[],upper=[];
function separate(levels,live,loose){
 let cuts=null;
 let first=Infinity,last=-Infinity;
 for(const n of live)if(n.kind==='slab'||n.kind==='beam'){
  first=Math.min(first,n.seat);last=Math.max(last,n.seat);
 }
 for(const level of levels){
  if(level<first||level>=last)continue;
  // Scratch is local to this synchronous pass. Never retain a deck
  // across cuts, or build lists for the untouched storeys.
  let lo=0,hi=0;
  for(const n of live)if(n.kind==='slab'||n.kind==='beam'){
   if(n.seat===level)lower[lo++]=n.runs;
   else if(n.seat===level+1)upper[hi++]=n.runs;
  }
  let held=false;
  for(let i=live.length-1;i>=0;i--){
   const n=live[i];if(n.kind!=='post'||n.seat!==level)continue;
   const runs=n.runs,base=endFace(runs,false),cap=endFace(runs,true);
   let foot=false,head=false;
   for(let j=0;j<lo;j++)if(bearing(runs,lower[j],false,base)){foot=true;break;}
   for(let j=0;j<hi;j++)if(bearing(runs,upper[j],true,cap)){head=true;break;}
   if(foot&&head){held=true;continue;}
   if(head){n.kind='stub';n.seat++;}
   else if(foot){n.kind='rubble';n.castFoot=true;}
   else{
    live.splice(i,1);loose.push({kind:'rubble',runs:n.runs,seat:level,bay:n.bay});
   }
  }
  // A completely removed floor leaves a gap. Split only at its
  // lower edge, avoiding an empty band made from unsupported air.
  if(lo&&!held)(cuts??=[]).push(level);
  lower.fill(null,0,lo);upper.fill(null,0,hi);
 }
 if(!cuts)return null;
 cuts.sort((a,b)=>a-b);
 const spans=Array.from({length:cuts.length+1},()=>[]);
 for(const n of live){
  let i=0;while(i<cuts.length&&n.seat>cuts[i])i++;
  spans[i].push(n);
 }
 return {spans,cuts};
}
export function rebuild(s,b,live,loose,point,seed,levels=null){
 const children=b.fixings?[]:null;
 unseat(live,loose);
 const split=levels&&separate(levels,live,loose);
 if(live.length===1&&!live[0].vessel&&amount(live[0].runs)<410&&!b.fixings)loose.push(live.pop());
 if(live.length){
  const first=s.refit(b,split?split.spans[0]:live);
  // Every new centre inherits the original rigid velocity field.
  // Assign ties from the roof down so a tool can cut several storeys.
  if(split)for(let j=split.cuts.length-1;j>=0;j--){
   const next=s.refit(b,split.spans[j+1]);
   // Only the lower band can still pivot on the original support.
   // Sharing its timer also applied the torque once per child.
   if(next)next.hinge=null;
   if(first?.part)divide(first,first,next,split.cuts[j],true);
   if(next&&children)children.push(next);
  }
  if(first){
   first.vehicle=b.vehicle;
   if(children)children.push(first);
  }
 }
 for(const n of loose){
  const size=amount(n.runs);
  if(size<410&&!b.fixings||size<27){
   s.chips.emit(n.runs,point[0],point[1],point[2],2,seed,b,7);continue;
  }
  const c=s.add([n],b);if(!c)continue;
  if(children)children.push(c);
  if(n.kind==='plate'){
   c.work=b.work;c.peakWork=b.peakWork;c.crack=b.crack;
  }
 }
 if(children)hangers(s,b,children);
}
