// A bay containing a stair or lift well has much less concrete
// connecting its two spandrels. Trace the band of floor across that
// opening. Its ends must be able to rotate independently, even while
// the adjacent column lines are still carrying every storey.
import {limit} from './matter.js';
import {contactArea} from './seats.js';
import {S,V,count} from './runs.js';
const axis=(posts,k)=>[...new Set(posts.map(n=>n[k]))].sort((a,b)=>a-b);
// The actual release and any earlier dry layout must use the same
// grouping, including stairs and continuous column lines.
export function bays(units,posts,seat){
 const x=axis(posts,'x'),z=axis(posts,'z'),w=x.length-1,h=z.length-1;
 if(!w||!h||w*h>48||posts.length!==x.length*z.length)return null;
 // Keep only short runs of storeys rigid. The mass above a failing
 // pier retains its own linear and angular
 // momentum. Coupling it across storeys lets the break travel upward.
 const n=w*h;
 let top=seat+1;
 for(const q of units)if(q.kind==='slab')top=Math.max(top,q.seat);
 // A wide rigid bay transfers a moment over about the same height
 // as its span. Keep slender girders in separate two-storey elements.
 // Higher continuity comes only from intact, deep framing.
 const depth=Math.max(.44,...units.map(m=>m.girder||0));
 const maximum=Math.max(2,Math.min(4,Math.round(depth/.24)));
 const height=top-seat;
 const {bins,cells,gap}=spanGrid(units,x,z,seat,height,maximum);
 if(bins.filter(v=>v.units.length).length<2)return null;
 return {x,z,w,h,n,height,bins,cells,gap,depth};
}
function location(v,u){
 for(let i=1;i<u.length-1;i++)if(v<u[i]-.00001)return i-1;
 return u.length-2;
}
function opening(units,x,z){
 const w=x.length-1,h=z.length-1;
 const wells=new Map();
 for(const q of units){
  if(q.kind!=='stair')continue;
  const i=location(q.x,x),j=location(q.z,z);
  const axis=i>0&&i+1<w&&(w>h||!j||j+1===h)?0:j>0&&j+1<h?2:-1;
  if(axis<0)continue;
  const at=axis===0?i:j,key=axis*128+at;
  let well=wells.get(key);
  if(!well)wells.set(key,well={axis,at,levels:new Set()});
  well.levels.add(q.seat);
 }
 let best=null;
 for(const well of wells.values())if(well.levels.size>=2&&(!best||well.levels.size>best.levels.size))best=well;
 return best;
}
// Above the yielding base, a continuous pair of stocky reinforced
// column lines can carry the top two bands as a single frame. Require
// a real seat at both ends on every floor. A sheared post, a punched
// slab or a stair opening leaves the local hinge free to turn.
function tiedStoreys(a,b){
 const units=a.units.concat(b.units),slabs=[];
 for(const q of units)if(q.kind==='slab'){
  let concrete=0,steel=0;
  for(const r of q.runs){
   if(r[6]===6)concrete+=count(r)*V;
   if(r[6]===11)steel+=count(r)*V;
  }
  // Compare the remaining deck and two-way mesh with the bay's
  // nominal concrete volume. Finishes cannot supply this restraint.
  if(concrete+steel<q.plan*.8||steel<q.plan*.004)return false;
  slabs[q.seat-a.at]=q;
 }
 for(let i=0;i<4;i++)if(!slabs[i])return false;
 const lines=[];
 for(const q of units){
  const i=q.seat-a.at;
  if(q.kind!=='post'||i>=3||q.runs.length!==1||q.strength<4e6)continue;
  const r=q.runs[0],dx=r[3]-r[0],dz=r[5]-r[2];
  if(r[6]!==6||r[4]-r[1]>8*Math.min(dx,dz))continue;
  const post={socket:r,runs:q.runs},share=dx*dz*S*S*.18;
  if(contactArea(null,post,false,{runs:slabs[i].runs})<share||
     contactArea(null,post,true,{runs:slabs[i+1].runs})<share)continue;
  let line=lines.find(v=>v.x===q.x&&v.z===q.z);
  if(!line){line={x:q.x,z:q.z,mask:0};lines.push(line);}
  line.mask|=1<<i;
 }
 // Only a separated pair can develop the resisting couple. Repeated
 // segments of one post must not count as a second load path.
 for(const p of lines)if(p.mask===7)for(const q of lines)if(q.mask===7){
  const dx=p.x-q.x,dz=p.z-q.z;
  if(dx*dx+dz*dz>.25*slabs[0].plan/.185)return true;
 }
 return false;
}
export function spanGrid(units,x,z,seat,height,maximum){
 const w=x.length-1,n=w*(z.length-1);
 const gap=opening(units,x,z);
 const bins=[],cells=new Array(height*n);
 // Subdivide only the affected strip. Split the rest into balanced
 // heights, avoiding a weak one-storey cap on an otherwise deep frame.
 for(let j=0;j<height;j++)for(let k=0;k<n;k++){
  const crossing=gap&&(gap.axis===0?k%w:Math.floor(k/w))===gap.at;
  const bands=crossing?height:Math.ceil(height/maximum);
  const group=Math.ceil((j+1)*bands/height)-1;
  const at=seat+1+Math.floor(group*height/bands);
  const index=j*n+k;
  if(at===j+seat+1){
   const bin={id:bins.length,at,units:[],part:null};
   bins.push(bin);cells[index]=bin;
  }else cells[index]=cells[index-n];
 }
 for(const a of units){
  let col=location(a.x,x),row=location(a.z,z);
  // Give the boundary columns to the spandrels outside the well.
  // A column is present exactly once. The bridge still bears on
  // both ends through the measured areas of its two cut faces.
  if(gap&&a.kind==='post'){
   if(gap.axis===0&&col===gap.at&&Math.abs(a.x-x[col])<.01)col--;
   if(gap.axis===2&&row===gap.at&&Math.abs(a.z-z[row])<.01)row--;
  }
  const k=col+w*row;
  cells[limit(a.seat-seat-1,0,height-1)*n+k].units.push(a);
  if(a.kind==='slab')a.plan=(x[col+1]-x[col])*(z[row+1]-z[row])*.185;
 }
 // The two highest full bands are eligible. Keep the base band
 // distinct: it receives the landing and can buckle first. Internal
 // floors retain their own work and split at the actual impact level.
 if(maximum===2&&height>=5)for(let k=0;k<n;k++){
  const i=(height-4)*n+k,lower=cells[i],upper=cells[i+2*n];
  if(cells[i+n]!==lower||cells[i+3*n]!==upper||!tiedStoreys(lower,upper))continue;
  lower.units.push(...upper.units);upper.id=-1;
  cells[i+2*n]=cells[i+3*n]=lower;
 }
 let length=0;
 for(const bin of bins)if(bin.id>=0){
  bin.id=length;bins[length++]=bin;
 }
 bins.length=length;
 return {bins,cells,gap};
}
