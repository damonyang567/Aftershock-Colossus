// Fabrication tools in metres. A truss member has a true oriented
// section, so its silhouette and reflection agree from either quay.
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const unit=(a,d=1)=>{const n=d/(Math.hypot(a[0],a[1],a[2])||1);return [a[0]*n,a[1]*n,a[2]*n];};
const offset=(p,a,s,b,t)=>[p[0]+s*a[0]+t*b[0],p[1]+s*a[1]+t*b[1],p[2]+s*a[2]+t*b[2]];
const up=[0,1,0],side=[1,0,0];
export function yard(m){
 let move=0;
 function part(id){move=id;}
 function v(p,c,n){
  m.vertex(p[0]/2048,p[1]/2048,p[2]/2048,n[0],n[1],n[2],c[0],c[1],c[2],c[3]||0,move);
 }
 function face(a,b,c,d,r){
  // One face normal, without allocating both edges and their cross
  // product on each panel. Keep the original arithmetic order.
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const u=c[0]-a[0],v1=c[1]-a[1],w=c[2]-a[2];
  const nx=y*w-z*v1,ny=z*u-x*w,nz=x*v1-y*u;
  const scale=1/(Math.hypot(nx,ny,nz)||1);
  const n=[nx*scale,ny*scale,nz*scale];
  // Static bays have no moving livery. Encode their true span in that
  // slot so the remote street uses the same jambs and blinds as the
  // near street without another vertex attribute or a facade atlas.
  if(d&&!move&&r[3]>=10&&r[3]<20&&Math.abs(n[1])<.01){
   const k=Math.abs(n[0])>.5?2:0;
   const left=Math.min(a[k],b[k],c[k],d[k]),right=Math.max(a[k],b[k],c[k],d[k]);
   const high=Math.max(a[1],b[1],c[1],d[1]);
   r=[left,right,high,64+[0,5,3,8,10,7,2,4,9,11][r[3]-10]];
  }
  v(a,r,n);v(b,r,n);v(c,r,n);
  if(d){v(a,r,n);v(c,r,n);v(d,r,n);}
 }
 function join(a,b,c){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   face(a[i],a[j],b[j],b[i],c);
  }
 }
 function shelf(p,a,b){
  return [offset(p,a,-1,b,-1),offset(p,a,1,b,-1),offset(p,a,1,b,1),offset(p,a,-1,b,1)];
 }
 function steel(a,b,w,c,h=w){
  const f=unit(minus(b,a));
  const u=unit(cross(f,Math.abs(f[1])>.968?side:up),w*.5);
  const t=unit(cross(u,f),h*.5);
  const p=shelf(a,u,t),q=shelf(b,u,t);
  join(p,q,c);face(...p,c);face(...q,c);
 }
 function box(x,y,z,w,h,d,c){
  const i=[w*.5,0,0],j=[0,0,d*.5];
  const a=shelf([x,y-h*.5,z],i,j),b=shelf([x,y+h*.5,z],i,j);
  join(a,b,c);face(...a,c);face(...b,c);
 }
 function rail(a,b,w,c){
  const f=unit(minus(b,a));
  const u=unit(cross(f,Math.abs(f[1])>.968?side:up),w*.5);
  const t=unit(cross(u,f),w*.5);
  for(const r of [u,t])face(offset(a,r,1,t,0),offset(b,r,1,t,0),offset(b,r,-1,t,0),offset(a,r,-1,t,0),c);
 }
 function tube(a,b,w,c,n=8,w2=w,foot=true,cap=true){
  const f=unit(minus(b,a));
  const u=unit(cross(f,Math.abs(f[1])>.968?side:up)),t=unit(cross(u,f));
  const l=[],r=[];
  for(let i=0;i<n;i++){
   const x=Math.cos(i*2*Math.PI/n),y=Math.sin(i*2*Math.PI/n);
   l.push(offset(a,u,w*x,t,w*y));r.push(offset(b,u,w2*x,t,w2*y));
  }
  join(l,r,c);
  // An uninterrupted flue has a single cap, even if it is painted
  // in several bands. Leave each internal join open on both sides.
  for(let i=2;i<n;i++){
   if(foot)face(l[0],l[i-1],l[i],null,c);
   if(cap)face(r[0],r[i-1],r[i],null,c);
  }
 }
 function slope(a,b,c){v(a[0],a[1],a[2]);v(b[0],b[1],b[2]);v(c[0],c[1],c[2]);}
 return {part,face,join,steel,rail,box,tube,slope};
}
