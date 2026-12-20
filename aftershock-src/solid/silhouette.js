// A long flat slab can rest on its fixed probes. On a ball or a bent
// part the lowest patch walks across the surface as the body turns.
// Find that patch on the actual filled intervals. A bounding sphere
// would also bridge an empty region at the bottom of an arch.
import {S} from './runs.js';
import {plant} from './matter.js';
const pad=.08;
export function footprint(b,base){
 // A single box already contributes all eight corners. Add no
 // per-step work if the whole envelope is present in the probes.
 const a=b.bounds,q=b.samples;
 let mask=0;
 for(let i=0;i<q.length;i+=3){
  const x=q[i]+b.cx,y=q[i+1]+b.cy,z=q[i+2]+b.cz;
  const u=+(x>=a[3]*S-.00101),v=+(y>=a[4]*S-.00101),w=+(z>=a[5]*S-.00101);
  if((u||x<=a[0]*S+.00101)&&(v||y<=a[1]*S+.00101)&&(w||z<=a[2]*S+.00101))mask|=1<<(u+v*2+w*4);
 }
 if(mask===255)return;
 const extended=new Float32Array(base+18);
 extended.set(q,18);
 b.samples=extended;b.sampleStart=18;b.rolling=true;
 b.probes=new Uint32Array(extended.length/3);
 follow(b,false);
}
// Keep exact bounds for successive groups of local intervals. The
// rotating body changes its pose, not this rest-space geometry.
const block=8,wide=64;
function supports(runs){
 const n=runs.length,count=Math.ceil(n/block),p=new Float64Array(6*(count+Math.ceil(n/wide)));
 // Directions change every step. Keeping the six exact coordinates
 // together avoids chasing a separate JS run for each losing corner.
 const span=new Float64Array(n*6);
 for(let start=0,q=0;start<n;start+=block,q+=6){
  const end=Math.min(n,start+block);
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(let j=start;j<end;j++){
   const a=runs[j],m=j*6;
   span[m]=a[0];span[m+1]=a[1];span[m+2]=a[2];span[m+3]=a[3];span[m+4]=a[4];span[m+5]=a[5];
   x=Math.min(x,a[0]);y=Math.min(y,a[1]);z=Math.min(z,a[2]);
   X=Math.max(X,a[3]);Y=Math.max(Y,a[4]);Z=Math.max(Z,a[5]);
  }
  p[q]=x;p[q+1]=y;p[q+2]=z;p[q+3]=X;p[q+4]=Y;p[q+5]=Z;
 }
 for(let q=0,u=count*6;q<count*6;q+=6*wide/block,u+=6){
  const end=Math.min(count*6,q+6*wide/block);
  for(let j=0;j<3;j++){
   let lo=Infinity,hi=-Infinity;
   for(let k=q;k<end;k+=6){lo=Math.min(lo,p[k+j]);hi=Math.max(hi,p[k+j+3]);}
   p[u+j]=lo;p[u+j+3]=hi;
  }
 }
 // Reserve more than the accumulated roundoff of both three-term
 // dot products and their difference for direction components <=129.
 let max=1;
 for(let j=count*6;j<p.length;j++)max=Math.max(max,Math.abs(p[j]));
 return {p,span,count,corner:new Float64Array(6*5),last:new Int32Array(6).fill(-1),rays:new Float64Array(6*5),error:max<1e300?1e-10*max:Infinity};
}
// Keep a conservative range of directions with exactly the same
// supporting span. A component change of at most r changes the gap
// by at most r times this L1 distance. A box bound is valid through
// the same octant, so it also covers the spans skipped under it.
// If distinct points are tied, or nearly so, no range is reserved.
function radius(r,high,score,wx,wy,wz,a,b,c,err){
 const span=Math.abs(wx-a)+Math.abs(wy-b)+Math.abs(wz-c);
 if(span===0)return r;
 return Math.min(r,(high-score-err)/span);
}
function find(b,x,y,z,i,j,k,query){
 const runs=b.runs,table=b.rolling;
 if(!table||table===true){
  let best=null,high=-Infinity;
  for(let l=0;l<runs.length;l++){
   const r=runs[l],score=r[i]*x+r[j]*y+r[k]*z;
   if(score>high&&!plant(r[6])){best=r;high=score;}
  }
  return best;
 }
 // Outside a certified range the previous support is just a lower
 // bound. Compare every group that can beat or tie it in source order.
 // If the winner changes, do not reuse this search's bounds.
 const p=table.p,span=table.span,last=table.last,n=runs.length;
 const rays=table.rays,offset=query*5,sign=i*100+j*10+k,err=table.error;
 let best=last[query],high=-Infinity,wx=0,wy=0,wz=0,R=0;
 if(best>=0){
  const r=runs[best];
  // Flat faces tie, so they have no neighbourhood of guaranteed
  // support. An unchanged direction still has exactly the same winner,
  // even on a vehicle translating over thousands of individual spans.
  if(rays[offset+4]===sign&&(x===rays[offset]&&y===rays[offset+1]&&z===rays[offset+2]||
     Math.max(Math.abs(rays[offset]-x),Math.abs(rays[offset+1]-y),Math.abs(rays[offset+2]-z))<rays[offset+3]))return r;
  wx=r[i];wy=r[j];wz=r[k];high=wx*x+wy*y+wz*z;
  if(err<Infinity&&Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<128)R=.12;
 }
 for(let start=0,a=6*table.count;start<n;start+=wide,a+=6){
  const top=p[a+i]*x+p[a+j]*y+p[a+k]*z;
  if(top<high||top===high&&start>best){
   if(R>0)R=radius(R,high,top,wx,wy,wz,p[a+i],p[a+j],p[a+k],err);
   continue;
  }
  for(let q=(start/block)*6,l=start,stop=Math.min(start+wide,n);l<stop;l+=block,q+=6){
   const bound=p[q+i]*x+p[q+j]*y+p[q+k]*z;
   if(bound<high||bound===high&&l>best){
    if(R>0)R=radius(R,high,bound,wx,wy,wz,p[q+i],p[q+j],p[q+k],err);
    continue;
   }
   for(let h=l,end=Math.min(n,l+block);h<end;h++){
    const u=h*6,rx=span[u+i],ry=span[u+j],rz=span[u+k],score=rx*x+ry*y+rz*z;
    if(score>high||score===high&&h<best){
     if(!plant(runs[h][6])){best=h;high=score;R=0;}
    }else if(R>0)R=radius(R,high,score,wx,wy,wz,rx,ry,rz,err);
   }
  }
 }
 rays[offset]=x;rays[offset+1]=y;rays[offset+2]=z;rays[offset+3]=Math.max(0,R)*.99;rays[offset+4]=sign;
 last[query]=best;
 return runs[best];
}
// The original probes occupy slots 18 onward. Their relation to a
// given span corner cannot change on rotation, so test them once.
// Only the newly added probes can vary from one step to the next.
function addCorner(b,A,B,C,end){
 const v=b.samples;
 for(let p=b.sampleStart;p<end;p+=3){
  if(Math.abs(A-v[p])<1e-6&&Math.abs(B-v[p+1])<1e-6&&Math.abs(C-v[p+2])<1e-6)return;
 }
 const h=b.sampleStart-=3;
 v[h]=A;v[h+1]=B;v[h+2]=C;
}
function extreme(b,x,y,z,query){
 const i=x>0?3:0,j=y>0?4:1,k=z>0?5:2;
 const a=find(b,x,y,z,i,j,k,query);
 if(!a)return;
 const data=b.rolling.corner,t=5*query;
 // Index plus octant uniquely identifies the support point.
 const code=data?1+b.rolling.last[query]*8+(i?1:0)+(j===4?2:0)+(k===5?4:0):0;
 if(data&&data[t]===code){
  if(!data[t+1])addCorner(b,data[t+2],data[t+3],data[t+4],18);
  return;
 }
 const px=Math.min(pad,(a[3]-a[0])*.25),py=Math.min(pad,(a[4]-a[1])*.25),pz=Math.min(pad,(a[5]-a[2])*.25);
 const A=(a[i]+(i?-px:px))*S-b.cx,B=(a[j]+(j===4?-py:py))*S-b.cy,C=(a[k]+(k===5?-pz:pz))*S-b.cz;
 const v=b.samples;
 if(!data){addCorner(b,A,B,C,v.length);return;}
 data[t]=code;data[t+1]=0;
 data[t+2]=A;data[t+3]=B;data[t+4]=C;
 for(let p=18;p<v.length;p+=3){
  if(Math.abs(A-v[p])<1e-6&&Math.abs(B-v[p+1])<1e-6&&Math.abs(C-v[p+2])<1e-6){
   data[t+1]=1;return;
  }
 }
 addCorner(b,A,B,C,18);
}
export function follow(b,fast){
 const r=b.r,x=-r[1],y=-r[4],z=-r[7];
 b.sampleStart=18;
 // A deep section pays for its index in the first set of directions.
 // For shorter runs, wait until the initial break has finished.
 if(b.rolling===true&&(b.count>=128||b.count>=18&&b.age>.04))b.rolling=supports(b.runs);
 if(fast&&b.vx*b.vx+b.vz*b.vz>.0025*b.vy*b.vy){
  extreme(b,b.vx*r[0]+b.vy*r[1]+b.vz*r[2],b.vx*r[3]+b.vy*r[4]+b.vz*r[5],b.vx*r[6]+b.vy*r[7]+b.vz*r[8],5);
 }
 // Neighbouring directions give the extent of a flat foot, even
 // when the bottom is split among several non-contiguous spans.
 for(let i=0;i<4;i++){
  const u=i&1?.109:-.109,v=i&2?.109:-.109;
  extreme(b,x+u*r[0]+v*r[2],y+u*r[3]+v*r[5],z+u*r[6]+v*r[8],i);
 }
 extreme(b,x,y,z,4);
}

// Bound the actual low corner after the small inset used by road
// contacts. Compare in exactly the same order as individual spans,
// even on a nearly horizontal slab with many corners at equal height.
// A large plate can reach the road without needing rolling probes.
export function roadSpan(b,i,j,k,ox,oy,oz){
 const runs=b.runs,n=runs.length,m=b.r,x=m[1],y=m[4],z=m[7];
 let tab=b.rolling?.p?b.rolling:null;
 if(!tab&&n>=128){
  tab=b.groundSupport||(b.groundSupport=supports(runs));
 }
 let best=null,height=Infinity;
 if(!tab){
  for(let l=0;l<n;l++){
   const r=runs[l];
   const h=b.y+(r[i]*S+ox-b.cx)*x+(r[j]*S+oy-b.cy)*y+(r[k]*S+oz-b.cz)*z;
   if(h<height&&(n<=4||!plant(r[6]))){height=h;best=r;}
  }
  return height<=-.013?best:null;
 }
 // The bounds are monotone in each coordinate. Include equality
 // at the cutoff, and keep the first matching span on an exact tie.
 const p=tab.p;
 for(let first=0,a=tab.count*6;first<n;first+=wide,a+=6){
  const lo=b.y+(p[a+i]*S+ox-b.cx)*x+(p[a+j]*S+oy-b.cy)*y+(p[a+k]*S+oz-b.cz)*z;
  if(lo>-.013||lo>=height)continue;
  for(let l=first,q=l/block*6,stop=Math.min(first+wide,n);l<stop;l+=block,q+=6){
   const h=b.y+(p[q+i]*S+ox-b.cx)*x+(p[q+j]*S+oy-b.cy)*y+(p[q+k]*S+oz-b.cz)*z;
   if(h>-.013||h>=height)continue;
   for(let t=l,end=Math.min(n,l+block);t<end;t++){
    const r=runs[t];
    const v=b.y+(r[i]*S+ox-b.cx)*x+(r[j]*S+oy-b.cy)*y+(r[k]*S+oz-b.cz)*z;
    if(v<height&&!plant(r[6])){height=v;best=r;}
   }
  }
 }
 return height<=-.013?best:null;
}
