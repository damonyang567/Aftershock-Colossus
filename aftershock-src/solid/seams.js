import {Refill} from './refill.js';
// Most cuts carry either bare material or one surface tag. Do not
// read past either ordinary record to compare optional extra fields.
export function sameStock(a,b){
 const l=a.length,r=b.length;
 if(l<=8&&r<=8)return (l>7?a[7]:undefined)===(r>7?b[7]:undefined);
 return a[7]===b[7]&&a[8]===b[8]&&a[9]===b[9]&&a[10]===b[10]&&a[11]===b[11];
}
// Keep one numeric view of the cut through all three axes. An index in
// order addresses its original run, so surviving runs retain their order,
// material annotations and ownership. Only the final changed spans copy.
// The following arrays are worker-local scratch. Every call rebuilds
// its ordering from the supplied geometry. No room data persists here.
function makeCompressor(){
 const kept=new Refill;
 let nmax=0,coord,order,link,first,next,exits,used;
 function size(n){
  if(n<=nmax)return;
  nmax=256;while(nmax<n)nmax*=2;
  coord=new Float64Array(nmax*8);
  order=new Uint32Array(nmax);
  link=new Uint32Array(nmax);
  first=new Uint32Array(nmax*2);
  next=new Uint32Array(nmax);
  exits=new Uint32Array(nmax);
  used=new Uint8Array(nmax);
 }
 function unpack(list){
  const n=list.length;
  size(n);
  // Eight doubles per span. Keep the six full-precision bounds and
  // material number together. Slot seven flags optional surface tags.
  const map=order,a=coord;
  for(let i=0,s=0;i<n;i++,s+=8){
   const r=list[i];map[i]=s;
   a[s]=r[0];a[s+1]=r[1];a[s+2]=r[2];
   a[s+3]=r[3];a[s+4]=r[4];a[s+5]=r[5];a[s+6]=r[6];a[s+7]=+(r.length>7);
  }
 }
 // Face hashes narrow the search but never decide a merge.
 // Every coordinate must match exactly, including off-grid geometry.
 function indexFaces(n,j,u,v){
  let m=128;while(m<2*n)m*=2;
  const mask=m-1,g=coord,map=order,head=first,src=next,dst=exits;
  head.fill(0,0,m);
  for(let i=n-1;i>=0;i--){
   const a=map[i],s=Math.imul(g[a+u]*8,19349663)^Math.imul(g[a+u+3]*8,78466907)
    ^Math.imul(g[a+v]*8,83492791)^Math.imul(g[a+v+3]*8,87119917)^Math.imul(g[a+6],92388731);
   const l=s^Math.imul(g[a+j]*8,73856093),r=s^Math.imul(g[a+j+3]*8,73856093);
   const h=(l^(l>>>13))&mask;dst[i]=(r^(r>>>13))&mask;
   src[i]=head[h];head[h]=i+1;
  }
 }
 function match(list,n,j,u,v){
  const g=coord,map=order,head=first,src=next,dst=exits,seen=used,to=link;
  seen.fill(0,0,n);to.fill(0,0,n);
  let count=0;
  for(let i=0;i<n;i++){
   const a=map[i];
   for(let q=head[dst[i]]-1;q>=0;q=src[q]-1){
    const b=map[q];
    if(!seen[q]&&g[a+j+3]===g[b+j]&&g[a+u]===g[b+u]&&g[a+v]===g[b+v]&&g[a+u+3]===g[b+u+3]&&g[a+v+3]===g[b+v+3]&&
     g[a+6]===g[b+6]&&(!(g[a+7]|g[b+7])||sameStock(list[a>>3],list[b>>3]))){
     to[i]=q+1;seen[q]=1;count++;break;
    }
   }
  }
  return count;
 }
 function join(list,n,j,u,v){
  indexFaces(n,j,u,v);
  if(!match(list,n,j,u,v))return n;
  const map=order,to=link,g=coord,seen=used;
  // Hash buckets are dead after matching. Reuse their linked list
  // for survivors, keeping the input order intact until every chain
  // has been followed (a link can point to an earlier array index).
  const rest=next;
  let left=0;
  for(let i=0;i<n;i++)if(!seen[i]){
   const a=map[i];let q=to[i];
   if(q){
    while(to[q-1])q=to[q-1];
    g[a+j+3]=g[map[q-1]+j+3];
   }
   rest[left++]=a;
  }
  order=rest;next=map;return left;
 }
 return function compress(runs){
  if(runs.length<2)return runs;
  unpack(runs);
  let n=join(runs,runs.length,0,1,2);
  n=join(runs,n,2,0,1);n=join(runs,n,1,2,0);
  if(n===runs.length)return runs;
  const out=kept,g=coord;
  for(let i=0;i<n;i++){
   const x=order[i];
   let a=runs[x>>3];
   if(a[3]!==g[x+3]||a[4]!==g[x+4]||a[5]!==g[x+5]){
    a=a.slice();a[3]=g[x+3];a[4]=g[x+4];a[5]=g[x+5];
   }
   out.push(a);
  }
  return out.take();
 };
}
export const seams=makeCompressor();
