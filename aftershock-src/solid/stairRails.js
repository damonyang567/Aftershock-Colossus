import {gauges,stock} from './kit.js';
import {S} from './runs.js';
import {slateProfile} from './slate.js';

// A continuous handrail in the original stair part. Horizontal courses
// overlap in plan so the lattice stays connected on either pitch. Give
// the rail ownership of the joints where the pickets or brackets meet it.
const courses=40;
export function stairStock(d,rails,kind='stair'){
 const plain=gauges(d.take(),kind);
 for(const [x,y,z,X,Y,Z,width,material,fill] of rails){
  const dx=Math.sign(X-x),dz=Math.sign(Z-z),run=.1375;
  const w=dx?run:width,b=dz?run:width,rise=(Y-y-S)/(courses-1);
  for(let i=0;i<courses;i++){
   const t=i/(courses-1);
   const u=x+dx*run*.5+(X-x-dx*run)*t,v=z+dz*run*.5+(Z-z-dz*run)*t;
   // Align the lower face of each course with the pitch where it
   // seats on the pickets. The last course closes the end with one cell.
   d(u-w*.5,y+rise*i,v-b*.5,u+w*.5,i===courses-1?Y:y+rise*(i+1),v+b*.5,material)[8]=fill;
  }
 }
 const bars=d.take();
 return bars.concat(stock(plain,bars));
}

// Match the snapped ends of each band. A missing course splits the
// fitted surface at the cut, including when a flight falls away.
export function fitRails(part,count){
 const runs=part.peek(),bands=[];
 const edge=(a,i)=>[a[0]*S,a[i]*S,a[2]*S,a[3]*S,a[5]*S];
 for(let i=0;i<count;i++){
  const first=i*courses,end=first+courses;
  bands.push({first,end,low:edge(runs[first],1),high:edge(runs[end-1],4)});
 }
 part.stock=true;part.surface=slateProfile(part,{bands});
}
