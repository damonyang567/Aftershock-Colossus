import {environment} from './conditions.js';
import {sameStock} from './seams.js';
import {Refill} from './refill.js';
// Architectural dimensions are measured in 12.5 mm units. A local
// cut can refine any unit 8x per axis, to 1.5625 mm. Eighths and
// their volumes are exact binary fractions. A run stores material in
// [lo,hi), including both unedited and refined spans of a moving part.
export const U=80,S=1/U,V=S*S*S;
export const cell=n=>Math.round(n*U);
export const count=a=>(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2]);
// The chassis and stamped panels may be thinner than the lattice.
// a[8] gives the occupied mass fraction for sheet and hollow profiles.
// It belongs to the material, so every subsequent cut inherits it.
export const mass=a=>count(a)*V*environment.book.density[a[6]]*(a.length>8?a[8]??1:1);
export const span=(x,y,z,X,Y,Z,m)=>[cell(x),cell(y),cell(z),cell(X),cell(Y),cell(Z),m];
export function box(x,y,z,X,Y,Z,m){
 const a=span(x,y,z,X,Y,Z,m);
 for(let j=0;j<3;j++)if(a[j+3]<=a[j])a[j+3]=a[j]+1;
 return a;
}
export function dims(runs){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const a of runs)for(let j=0;j<3;j++){
  if(a[j]<b[j])b[j]=a[j];if(a[j+3]>b[j+3])b[j+3]=a[j+3];
 }
 return b;
}
export function properties(runs){
 let kg=0,cells=0,x=0,y=0,z=0,Ix=0,Iy=0,Iz=0,Ixy=0,Ixz=0,Iyz=0,big=0,mat=0;
 // Accumulate around a nearby origin to keep small second moments
 // accurate even on a narrow sliver hundreds of metres from the eye.
 const o=runs[0],a0=o?(o[0]+o[3])*(S*.5):0,b0=o?(o[1]+o[4])*(S*.5):0,c0=o?(o[2]+o[5])*(S*.5):0;
 // Accumulate the bounds on the same visit as mass and inertia.
 // Keep the first equal endpoint, including the sign of zero.
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 const density=environment.book.density;
 for(const a of runs){
  const ax=a[0],ay=a[1],az=a[2],bx=a[3],by=a[4],bz=a[5];
  if(ax<x0)x0=ax;if(ay<y0)y0=ay;if(az<z0)z0=az;
  if(bx>x1)x1=bx;if(by>y1)y1=by;if(bz>z1)z1=bz;
  const dx=bx-ax,dy=by-ay,dz=bz-az;
  const n=dx*dy*dz,m=n*V*density[a[6]]*(a.length>8?a[8]??1:1);
  cells+=n;kg+=m;
  const cx=(ax+bx)*(S*.5),cy=(ay+by)*(S*.5),cz=(az+bz)*(S*.5);
  const w=dx*S,h=dy*S,d=dz*S;
  const X=cx-a0,Y=cy-b0,Z=cz-c0;
  x+=m*cx;y+=m*cy;z+=m*cz;
  Ix+=m*(Y*Y+Z*Z+(h*h+d*d)/12);
  Iy+=m*(X*X+Z*Z+(w*w+d*d)/12);
  Iz+=m*(X*X+Y*Y+(w*w+h*h)/12);
  Ixy-=m*X*Y;Ixz-=m*X*Z;Iyz-=m*Y*Z;
  if(m>big){big=m;mat=a[6];}
 }
 const inv=1/Math.max(.000001,kg);x*=inv;y*=inv;z*=inv;
 const l=x-a0,p=y-b0,q=z-c0;
 Ix=Math.max(1e-10,Ix-kg*(p*p+q*q));Iy=Math.max(1e-10,Iy-kg*(l*l+q*q));Iz=Math.max(1e-10,Iz-kg*(l*l+p*p));
 Ixy+=kg*l*p;Ixz+=kg*l*q;Iyz+=kg*p*q;
 return {kg,cells,x,y,z,Ix,Iy,Iz,Ixy,Ixz,Iyz,mat,bounds:[x0,y0,z0,x1,y1,z1]};
}
export function split(a,axis,at){
 const l=a.slice(),r=a.slice();l[axis+3]=at;r[axis]=at;return [l,r];
}
export function subtract(a,b,out,cut){
 for(let j=0;j<3;j++)if(a[j]>=b[j+3]||a[j+3]<=b[j]){out.push(a);return;}
 const c=a.slice();
 for(let j=0;j<3;j++){
  if(c[j]<b[j]){const l=c.slice();l[j+3]=b[j];c[j]=b[j];out.push(l);}
  if(c[j+3]>b[j+3]){const h=c.slice();h[j]=b[j+3];c[j+3]=b[j+3];out.push(h);}
 }
 cut.push(c);
}
export function distance2(a,x,y,z){
 const dx=Math.max(a[0]-x,x-a[3],0),dy=Math.max(a[1]-y,y-a[4],0),dz=Math.max(a[2]-z,z-a[5],0);
 return dx*dx+dy*dy+dz*dz;
}
// Debris groups that still hold spans finer than the lattice carry this mark.
export const fineBlock=Symbol('debris');
// First sort by material and both transverse pairs, then the start
// along the joining axis. Each later sort preserves the other keys.
export const sortDigits=[[0,5,2,4,1,6],[5,2,6],[3,0,6]];
// A span of other bounds than the row it comes from, of the same stock.
export function resized(a,l,b,u,r,t,v){
 if(a.length===7)return [l,b,u,r,t,v,a[6]];
 if(a.length===8&&a[7]!==undefined)return [l,b,u,r,t,v,a[6],a[7]];
 const q=a.slice();q[0]=l;q[1]=b;q[2]=u;q[3]=r;q[4]=t;q[5]=v;
 return q;
}
// The weld holds its spans as numbers, a column for each bound and one for the
// material, with the row each came from. They are sorted and joined there, and
// only a span that the weld leaves with other bounds becomes a row of its own.
const buckets=new Int32Array(32768),least=new Int32Array(7),width=new Int32Array(7),shifts=new Uint8Array(7);
const rows=new Refill(),left=new Refill();
let room=0,cols=[],ids,other,digits,altered;
function widen(n){
 const size=Math.max(1024,2*room,n),was=cols,marks=altered;
 cols=[];for(let k=0;k<7;k++){const c=new Float64Array(size);if(was[k])c.set(was[k]);cols.push(c);}
 ids=new Uint32Array(size);other=new Uint32Array(size);digits=new Int32Array(size);
 altered=new Uint8Array(size);if(marks)altered.set(marks);
 room=size;
}
// Whether counting passes can order the spans: bounds in eighths of a cell, and
// no wider apart than the buckets go.
function counted(n){
 for(let k=0;k<7;k++){
  const c=cols[k],origin=c[0];let lo=0,hi=0,mask=0;
  if((origin*8|0)!==origin*8)return false;
  for(let i=0;i<n;i++){
   const x=(c[i]-origin)*8;if((x|0)!==x)return false;
   mask|=x;if(x<lo)lo=x;if(x>hi)hi=x;
  }
  const shift=shifts[k]=mask&7?0:3;
  least[k]=lo>>shift;width[k]=mask?(hi>>shift)-(lo>>shift)+1:0;
  if(width[k]>buckets.length)return false;
 }
 return true;
}
// A top-level name is looked up at every read. A loop over every span reads
// each once, ahead of itself.
function countingSort(n,j){
 const keys=digits,starts=buckets;let from=ids,to=other;
 for(const k of sortDigits[j]){
  const size=width[k];if(!size)continue;
  const c=cols[k],origin=firsts[k],shift=shifts[k],lo=least[k];
  starts.fill(0,0,size);
  for(let i=0;i<n;i++){const q=keys[i]=((c[from[i]]-origin)*8>>shift)-lo;starts[q]++;}
  for(let i=0,at=0;i<size;i++){const q=starts[i];starts[i]=at;at+=q;}
  for(let i=0;i<n;i++)to[starts[keys[i]]++]=from[i];
  const t=from;from=to;to=t;
 }
 ids=from;other=to;
}
const firsts=new Float64Array(7);
let k0,k1,k2,k3,k4,k5;
function after(a,b){
 let d=k0[a]-k0[b];if(d)return d>0;
 d=k1[a]-k1[b];if(d)return d>0;d=k2[a]-k2[b];if(d)return d>0;
 d=k3[a]-k3[b];if(d)return d>0;d=k4[a]-k4[b];if(d)return d>0;
 return k5[a]>k5[b];
}
// The same order by comparison, for few spans and for any bounds.
function mergeSort(n,j){
 const u=(j+1)%3,v=(j+2)%3;
 k0=cols[6];k1=cols[u];k2=cols[u+3];k3=cols[v];k4=cols[v+3];k5=cols[j];
 const short=10;
 for(let from=0;from<n;from+=short){
  const to=Math.min(n,from+short);
  for(let i=from+1;i<to;i++){
   const id=ids[i];let k=i;
   while(k>from&&after(ids[k-1],id)){ids[k]=ids[k-1];k--;}
   ids[k]=id;
  }
 }
 for(let size=short;size<n;size*=2){
  for(let from=0;from<n;from+=2*size){
   const mid=Math.min(n,from+size),to=Math.min(n,mid+size);
   let i=from,k=mid;
   if(k<to&&!after(ids[k-1],ids[k]))k=to;
   if(k===to){for(;i<to;i++)other[i]=ids[i];continue;}
   for(let p=from;p<to;p++)other[p]=i<mid&&(k>=to||!after(ids[i],ids[k]))?ids[i++]:ids[k++];
  }
  const t=ids;ids=other;other=t;
 }
}
export const weld={
 get size(){return rows.n;},
 whole(a){
  const i=rows.n;if(i===room)widen(i+1);
  const all=cols;
  for(let k=0;k<7;k++){const c=all[k];c[i]=a[k];}
  altered[i]=0;rows.push(a);
 },
 // A piece of `a`.
 part(a,l,b,u,r,t,v){
  const i=rows.n;if(i===room)widen(i+1);
  const [c0,c1,c2,c3,c4,c5,c6]=cols;
  c0[i]=l;c1[i]=b;c2[i]=u;c3[i]=r;c4[i]=t;c5[i]=v;c6[i]=a[6];
  altered[i]=1;rows.push(a);
 },
 // Only genuinely adjacent spans join. No material is averaged and a hole one
 // cell wide can never disappear. `first` is left in the order of the first
 // pass, as callers expect.
 join(first=null){
  let n=rows.n;
  for(let i=0;i<n;i++)ids[i]=i;
  const at=rows.at,wide=n>=512&&n<=131072&&counted(n);
  if(wide)for(let k=0;k<7;k++)firsts[k]=cols[k][0];
  for(const j of [0,2,1]){
   if(wide)countingSort(n,j);else mergeSort(n,j);
   if(first&&j===0)for(let p=0;p<n;p++)first[p]=at[ids[p]];
   const u=(j+1)%3,v=(j+2)%3,start=cols[j],end=cols[j+3],l=cols[u],r=cols[u+3],b=cols[v],t=cols[v+3],stock=cols[6];
   const order=ids,changed=altered;let kept=0,prior=-1;
   for(let p=0;p<n;p++){
    const id=order[p];
    if(prior>=0&&end[prior]===start[id]&&l[prior]===l[id]&&r[prior]===r[id]&&b[prior]===b[id]&&t[prior]===t[id]&&
       stock[prior]===stock[id]&&sameStock(at[prior],at[id])){
     end[prior]=end[id];changed[prior]=1;
    }else{prior=id;order[kept++]=id;}
   }
   n=kept;
  }
  return this.take(n);
 },
 // The rows of what it holds, in the order the sorting left or as they came.
 take(n=-1){
  const sorted=n>=0,at=rows.at;
  if(!sorted)n=rows.n;
  const order=ids,changed=altered,[c0,c1,c2,c3,c4,c5]=cols,list=left.at;
  for(let p=0;p<n;p++){
   const i=sorted?order[p]:p,a=at[i];
   list[p]=changed[i]?resized(a,c0[i],c1[i],c2[i],c3[i],c4[i],c5[i]):a;
  }
  left.n=n;rows.clear();return left.take();
 }
};
export function merge(runs){
 for(let i=0;i<runs.length;i++)weld.whole(runs[i]);
 return weld.join(runs);
}
// A sweep through compressed voxels: same answer as traversing the dense
// lattice. The normal is the face actually entered.
export function rayBox(a,x,y,z,ix,iy,iz,far){
 const ax=(a[0]*S-x)*ix,bx=(a[3]*S-x)*ix,ay=(a[1]*S-y)*iy,by=(a[4]*S-y)*iy,az=(a[2]*S-z)*iz,bz=(a[5]*S-z)*iz;
 const u=Math.min(ax,bx),v=Math.min(ay,by),w=Math.min(az,bz);
 const r=Math.max(u,v,w,0);
 if(!(r<=far&&r<=Math.min(Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz))))return null;
 return {d:r,m:a[6],nx:r===u?(ix<0?1:-1):0,ny:r===v?(iy<0?1:-1):0,nz:r===w?(iz<0?1:-1):0};
}
// The two high bits of a normal Y pair are never both zero in the
// playable district (that would be below -204.8 m). Use that range
// for a second, equally compact representation. Signed X/Z origins
// take 19 bits each, signed Y takes 17. The other 13 bits per axis
// hold a positive length in 1/640 m units. The material, age, motion
// index and finish words are identical for both representations.
export const fine=a=>!!((a[0]*8|a[1]*8|a[2]*8|a[3]*8|a[4]*8|a[5]*8)&7);
export function writeSpan(words,o,a){writeRun(words,o,a,null);}
export function writeRun(words,o,a,id=0){
 if((a[0]*8|a[1]*8|a[2]*8|a[3]*8|a[4]*8|a[5]*8)&7){
  words[o]=(a[0]*8+262144)|(((a[3]-a[0])*8-1)<<19);
  words[o+1]=(a[1]*8+65536)|(((a[4]-a[1])*8-1)<<17);
  words[o+2]=(a[2]*8+262144)|(((a[5]-a[2])*8-1)<<19);
 }else{
  words[o]=(a[0]+32768)|((a[3]+32768)<<16);
  words[o+1]=(a[1]+32768)|((a[4]+32768)<<16);
  words[o+2]=(a[2]+32768)|((a[5]+32768)<<16);
 }
 if(id===null)return;
 // Four vertical faces can keep or lose their fired skin independently.
 // Track the planes of the uncut stock, even when a later bore starts
 // on a small, rotated remnant of an earlier hole. The extra bit on a
 // masonry record selects this mask instead of the car pressing table.
 const sheet=a[11];
 if(sheet&&(a[6]===7||a[6]===25||a[6]===26)){
  const faces=+(a[0]!==sheet[0])|(a[3]!==sheet[3])<<1|(a[2]!==sheet[2])<<2|(a[5]!==sheet[5])<<3;
  if(faces){
   const wear=a[7]|0;
   const marks=faces|(wear&63?1024|(wear&63)<<4:((wear>>6)&31)<<4);
   words[o+3]=a[6]|128|(id<<8)|(marks<<21);return;
  }
 }
 // The high material bit selects a formed surface. Its 11-bit key
 // carries the uncut reference frame, sheet and remaining finish.
 // Char consumes the finish. A dent leaves a distorted clear coat.
 const formed=a[10]>=2048&&((a[7]|0)&63)<6;
 // The highest burn code (63) cannot occur naturally. Reserve it on
 // pitched rails, counter glazing, and profiled cloth, so damage
 // cannot give a broken piece a new silhouette or optical finish.
 // A cloth profile uses the other five bits for its seam or pitch.
 if(a[10]>=1024&&a[10]<=1055&&(a[6]===35||a[6]===38||a[6]===39||a[6]===46||a[6]===62)){
  words[o+3]=a[6]|(id<<8)|(((a[10]-1024)*64+63)<<21);return;
 }
 const special=(a[6]===29||a[6]===10)&&(a[10]===5||a[10]===6);
 const marks=special?(a[10]<<8)|63:formed?(a[10]&1023)|(a[7]?1024:0):a[10]&&a[10]<8?a[10]<<8:(a[7]|0);
 words[o+3]=a[6]|(formed?128:0)|(id<<8)|(marks<<21);
}
export function decodeRun(data,o){
 if(data[o+1]<1073741824){
  const a=data[o],b=data[o+1],c=data[o+2];
  const x=((a&524287)-262144)*.125,y=((b&131071)-65536)*.125,z=((c&524287)-262144)*.125;
  return [x,y,z,x+((a>>>19)+1)*.125,y+((b>>>17)+1)*.125,z+((c>>>19)+1)*.125,data[o+3]&127];
 }
 return [(data[o]&65535)-32768,(data[o+1]&65535)-32768,(data[o+2]&65535)-32768,
 (data[o]>>>16)-32768,(data[o+1]>>>16)-32768,(data[o+2]>>>16)-32768,data[o+3]&127];
}
