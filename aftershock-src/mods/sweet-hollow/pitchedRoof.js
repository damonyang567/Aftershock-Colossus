// Horizontal slices of a pitch. The two rectangles describe its finished
// edges, including the ends that move along a valley. Sample the centre
// of each course for the lattice, snapping shared joints just once.
import {cell,S} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';

export function pitchedRoof({s,f},datum=0){
 const x=cell(f.x)*S,z=cell(f.z)*S;
 let runs=[],bands=[];
 // The small bias resolves an exact half-cell tie the same way on both
 // sides of a joint, even when the bands start on different courses.
 const snap=v=>cell(v+1e-9);
 function band(y,Y,n,foot,head,material=43,gauge=.18,crest=Y){
  const first=runs.length;
  const edge=(h,[a,b,A,B])=>[x+a,datum+h,z+b,x+A,z+B];
  const low=edge(y,foot),high=edge(crest,head);
  for(let j=0;j<n;j++){
   const t=(j+.5)*(Y-y)/(n*(crest-y));
   const at=k=>snap(low[k]+t*(high[k]-low[k]));
   const row=[at(0),snap(datum+y+(Y-y)*j/n),at(2),at(3),snap(datum+y+(Y-y)*(j+1)/n),at(4),material];
   row[8]=gauge;runs.push(row);
  }
  bands.push({first,end:runs.length,low,high});
 }
 function send(kind,level,bay,tag){
  const part=s.add(kind,runs,f,level,{bay,tag});
  // Keep the profile on surviving islands when a cut splits a part.
  part.stock=true;part.surface=slateProfile(part,{bands});
  bands=[];runs=[];
  return part;
 }
 return {band,send};
}
