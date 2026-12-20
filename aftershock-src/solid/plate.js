import {environment} from './conditions.js';
// A plate on unilateral point supports. Strain energy is a sum of
// squared curvatures, including twist. Rigid translations and tilts have
// exactly zero bending energy. Solving against the spring reactions
// therefore conserves total vertical force and both overturning moments.
// There are usually 12–20 unknowns, and an intact, quiet building never
// needs a solve. All arrays here are scratch space reused across edits.
import {limit} from './matter.js';
const columns=(posts,key)=>Array.from(new Set(posts.map(p=>p[key]))).sort((a,b)=>a-b);
const bracket=(axis,x)=>{
 let i=0;
 while(i<axis.length-2&&x>axis[i+1])i++;
 return i;
};
function cholesky(a,b,n){
 for(let i=0;i<n;i++){
  const u=i*n;
  for(let j=0;j<=i;j++){
   const v=j*n;
   let t=a[u+j];
   for(let k=0;k<j;k++)t-=a[u+k]*a[v+k];
   if(j===i){if(t<1e-11)return false;a[u+i]=Math.sqrt(t);}
   else a[u+j]=t/a[v+j];
  }
  let f=b[i];for(let j=0;j<i;j++)f-=a[u+j]*b[j];
  b[i]=f/a[u+i];
 }
 for(let i=n-1;i>=0;i--){
  let f=b[i];for(let j=i+1;j<n;j++)f-=a[j*n+i]*b[j];
  b[i]=f/a[i*n+i];
 }
 return true;
}
export function plate(posts,slabs){
 const x=columns(posts,'x'),z=columns(posts,'z'),w=x.length,h=z.length,n=posts.length;
 if(n>96||w*h!==n||w<2||h<2||!slabs.length)return null;
 const ids=new Int16Array(n).fill(-1);
 for(let i=0;i<n;i++)ids[x.indexOf(posts[i].x)+w*z.indexOf(posts[i].z)]=i;
 if(ids.includes(-1))return null;
 const areas=new Float64Array((w-1)*(h-1)),bays=new Array(areas.length);
 const index=(i,j)=>i+j*(w-1);
 const corners=(i,j)=>[ids[i+j*w],ids[i+1+j*w],ids[i+(j+1)*w],ids[i+1+(j+1)*w]];
 for(const s of slabs){
  const i=bracket(x,s.data.x),j=bracket(z,s.data.z);
  const slot=index(i,j);
  if(bays[slot])return null;
  bays[slot]={slab:s,n:Math.max(1,s.data.cells),corners:corners(i,j),damage:0,ratio:0,force:0,span:Math.sqrt((x[i+1]-x[i])*(z[j+1]-z[j]))};
 }
 const terms=[];
 // A stencil spanning a joint loses stiffness with the remaining
 // ligament on both sides. Twist belongs to the individual bay.
 const second=(l,c,r,a,b,links)=>{
  const m=(a+b)*.5;
  terms.push({idx:[l,c,r],v:[m/a,-m/a-m/b,m/b],links,scale:1});
 };
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+w*j;
  if(i&&i<w-1){
   const links=[];
   if(j)links.push([index(i-1,j-1),index(i,j-1)]);
   if(j<h-1)links.push([index(i-1,j),index(i,j)]);
   second(ids[k-1],ids[k],ids[k+1],x[i]-x[i-1],x[i+1]-x[i],links);
  }
  if(j&&j<h-1){
   const links=[];
   if(i)links.push([index(i-1,j-1),index(i-1,j)]);
   if(i<w-1)links.push([index(i,j-1),index(i,j)]);
   second(ids[k-w],ids[k],ids[k+w],z[j]-z[j-1],z[j+1]-z[j],links);
  }
  if(i<w-1&&j<h-1)terms.push({idx:corners(i,j),v:[1,-1,-1,1],links:[[index(i,j)]],scale:1.78});
 }
 const loads=new Float64Array(n),K=new Float64Array(n*n),A=new Float64Array(n*n),u=new Float64Array(n),k=new Float64Array(n);
 function load(px,pz,force){
  const i=bracket(x,px),j=bracket(z,pz),q=i+w*j;
  // Linear extrapolation transfers the overturning moment of a canopy
  // beyond the last column. It does not silently move that mass inboard.
  const fx=(px-x[i])/(x[i+1]-x[i]),fz=(pz-z[j])/(z[j+1]-z[j]);
  loads[ids[q]]+=force*(1-fx)*(1-fz);loads[ids[q+1]]+=force*fx*(1-fz);
  loads[ids[q+w]]+=force*(1-fx)*fz;loads[ids[q+w+1]]+=force*fx*fz;
 }
 function solve(feed,upper,weight){
  K.fill(0);loads.fill(0);
  for(let i=0;i<n;i++){
   const p=posts[i];k[i]=p.failed||p.loose||p.area<.0008?0:p.area/p.initial;
  }
  for(let i=0;i<feed.n;i++){
   const p=feed.at[i];
   load(p.data.x,p.data.z,p.data.kg*environment.book.gravity);
   if(p.vessel)load(p.vessel.x,p.vessel.z,p.vessel.litres*environment.book.gravity);
  }
  if(upper)for(let i=0;i<upper.length;i++)load(upper[i].x,upper[i].z,upper[i].force);
  for(let j=0;j<areas.length;j++){
   const b=bays[j];if(!b){areas[j]=.003;continue;}
   const s=b.slab;b.force=0;b.ratio=0;
   const a=s.loose?0:s.data.cells/b.n;
   areas[j]=.003+.997*a*a;
  }
  for(let j=0;j<terms.length;j++){
   const t=terms[j],{links}=t;
   let share=0;
   for(let i=0;i<links.length;i++){const l=links[i];share+=l.length===2?Math.min(areas[l[0]],areas[l[1]]):areas[l[0]];}
   const c=.154*t.scale*share/links.length;t.stiffness=c;
   for(let i=0;i<t.v.length;i++)for(let j=0;j<t.v.length;j++)K[t.idx[i]*n+t.idx[j]]+=c*t.v[i]*t.v[j];
  }
  for(let pass=0;pass<n;pass++){
   A.set(K);u.set(loads);
   for(let i=0;i<n;i++)A[i*n+i]+=k[i];
   if(!cholesky(A,u,n))return false;
   let worst=-.1,remove=-1,sum=0;
   for(let i=0;i<n;i++){
    const f=u[i]*k[i];sum+=f;
    if(f<worst){worst=f;remove=i;}
   }
   if(remove!==-1){k[remove]=0;continue;}
   if(Math.abs(sum-weight)>.00001*weight+.01)return false;
   for(let i=0;i<n;i++){
    const p=posts[i],force=Math.max(0,k[i]*u[i]);
    p.force=force;p.ratio=force/Math.max(1,p.area*p.strength);
    p.deflection=u[i]/1.51e9;
   }
   for(let q=0;q<terms.length;q++){
    const t=terms[q],{links}=t;
    let resultant=0;
    for(let i=0;i<t.v.length;i++)resultant+=t.v[i]*u[t.idx[i]];
    const f=Math.abs(resultant)*t.stiffness/(links.length*t.scale);
    for(let i=0;i<links.length;i++)for(let j=0;j<links[i].length;j++){
     const b=bays[links[i][j]];if(b)b.force=Math.max(b.force,f);
    }
   }
   for(let j=0;j<bays.length;j++){
    const b=bays[j];if(!b||b.slab.loose)continue;
    const timber=b.slab.floorMat===8;
    const section=Math.sqrt(areas[j]);
    // For an equal reinforcement ratio the tension area and the
    // internal lever arm each grow with the effective beam depth.
    const depth=b.slab.girder||.44;
    const loadLimit=(timber?114000:547000)*(depth/.44)**2*Math.max(.095,section)*4.1/b.span;
    b.ratio=b.force/loadLimit;
    b.slab.strain=b.ratio;
   }
   return true;
  }
  return false;
 }
 return {bays,posts,load,solve,loads,w,h};
}
