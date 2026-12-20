// Only the display's near mesh changes. The collision rows, material
// marks, shadow stock and the original input to the distant forms stay
// in the packet. Cylinder shoulders and the warning diamonds remain
// exactly where the ordinary volume surface placed them.
const mask=1048575;
// The volume worker proposes only vertex pairs. The display still
// gives the original points and faces to the distance simplifier.
export function barrelPairs(mesh){
 const {points:p,quads:q}=mesh,n=p.length/4,f=q.length/4;
 const words=new Uint32Array(p.buffer,p.byteOffset,p.length);
 if(n>65535)return null;
 const degree=new Uint8Array(n),votes=new Uint8Array(n),parent=new Int32Array(n).fill(-1);
 const head=new Int32Array(n).fill(-1),next=new Int32Array(f),side=new Int8Array(f).fill(-1);
 // Common coordinates and packed normals must match bit for bit
 // along BOTH rails. This also proves that each panel is planar and
 // that its interpolated normal depends on only the transverse axis.
 function straight(a,b){
  a*=4;b*=4;
  if(words[a+3]!==words[b+3])return -1;
  if(words[a]===words[b])return words[a+2]===words[b+2]?1:words[a+1]===words[b+1]?2:-1;
  return words[a+1]===words[b+1]&&words[a+2]===words[b+2]?0:-1;
 }
 for(let i=0;i<f;i++){
  const h=i*4;
  const a=q[h]&mask,b=q[h+1]&mask,c=q[h+2]&mask,d=q[h+3]&mask;
  degree[a]++;degree[b]++;degree[c]++;degree[d]++;
  const u=straight(a,d),v=straight(b,a);
  let k=-1,r;
  if(u>=0&&u===straight(b,c)){k=u;r=0;}
  if(k!==1&&v>=0&&v===straight(c,d)&&(k<0||v===1||v===0&&k===2)){k=v;r=1;}
  if(k<0)continue;
  const left=p[4*(r?b:a)+k]-p[4*(r?a:d)+k],right=p[4*(r?c:b)+k]-p[4*(r?d:c)+k];
  // Every parent strictly decreases one coordinate. Collinear or
  // folded end caps therefore cannot participate in a chain.
  if(!(left*right>0))continue;
  if(left>0)r+=2;
  const j=q[h+r]&mask;
  next[i]=head[j];head[j]=i;side[i]=4*k+r;
 }
 const at=(i,r)=>q[4*i+((side[i]+r)&3)]&mask;
 function vote(a,b){
  if(!votes[a])parent[a]=b;
  else if(parent[a]!==b)parent[a]=-1;
  votes[a]++;
 }
 // A seam is eligible only if the neighbouring panels have the same
 // header in every word. Both sides must vote for the same edge, so
 // a rib, decal, cap or other retained face never gets a T junction.
 for(let i=0;i<f;i++)if(side[i]>=0){
  const a=at(i,3),b=at(i,2);
  for(let j=head[a];j>=0;j=next[j]){
   if((side[j]>>2)!==(side[i]>>2)||at(j,1)!==b)continue;
   const u=4*i,v=4*j;
   if(((q[u]^q[v])|(q[u+1]^q[v+1])|(q[u+2]^q[v+2])|(q[u+3]^q[v+3]))&~mask)continue;
   vote(a,at(i,0));vote(b,at(i,1));break;
  }
 }
 let count=0;
 for(let i=0;i<n;i++){
  if(votes[i]!==2||degree[i]!==4)parent[i]=-1;
  if(parent[i]>=0)count++;
 }
 if(!count)return null;
 const pairs=new Uint32Array(count);
 let v=0;
 for(let i=0;i<n;i++)if(parent[i]>=0){
  let j=parent[i];while(parent[j]>=0)j=parent[j];
  pairs[v++]=i|(j<<16);
 }
 return pairs;
}

export function barrelSurface(mesh){
 const {points:p,quads:q,barrelPairs:pairs}=mesh,n=p.length/4;
 const words=new Uint32Array(p.buffer,p.byteOffset,p.length);
 const index=new Uint16Array(n),points=new Float32Array(4*(n-pairs.length)),out=new Uint32Array(points.buffer);
 for(let i=0;i<pairs.length;i++)index[pairs[i]&65535]=1;
 let count=0;
 for(let i=0;i<n;i++)if(!index[i]){
  const a=i*4,b=count*4;index[i]=count++;
  out[b]=words[a];out[b+1]=words[a+1];out[b+2]=words[a+2];out[b+3]=words[a+3];
 }
 for(let i=0;i<pairs.length;i++)index[pairs[i]&65535]=index[pairs[i]>>>16];
 const faces=new Uint32Array(q.length);
 let w=0;
 for(let i=0;i<q.length;i+=4){
  const a=index[q[i]&mask];let b=index[q[i+1]&mask],c=index[q[i+2]&mask],d=index[q[i+3]&mask];
  // When one rail has an extra retained vertex, use a triangular
  // end. The face reader takes the 0-2 diagonal. Leave its second
  // triangle live, even on the exact diagonal.
  if(a===b||b===c||c===d||d===a){
   if(a===b&&c===d||b===c&&d===a)continue;
   if(d===a||c===d){d=c;c=b;}
   b=a;
  }
  faces[w++]=(q[i]&~mask)|a;faces[w++]=(q[i+1]&~mask)|b;
  faces[w++]=(q[i+2]&~mask)|c;faces[w++]=(q[i+3]&~mask)|d;
 }
 if(w>=q.length)return mesh;
 return {points,quads:faces.subarray(0,w),lo:mesh.lo,hi:mesh.hi,shade:mesh.shade,other:mesh.other};
}
