// A skin as it looks from farther off: the same surface within 'reach'
// meters, in as few faces as that takes. A point only ever moves onto
// another point of the skin, along an edge between them, so a far face
// keeps the slope and the pigment of the points it stands on. 'reaches'
// rises, and each level goes on from the one before.
const corners=1048575;
// Plates that follow each other in a skin stand together. 'block' of them
// have one box, eight words (inlay.js): its low corner, the first plate with
// how many follow it in the ten bits above, its high corner, and a place for
// the body. 'spare' widens it for points that move.
export const block=32;
export function blocks(points,quads,spare=0){
 const n=quads.length/4,count=Math.ceil(n/block),words=new Uint32Array(count*8),box=new Float32Array(words.buffer);
 const P=new Float32Array(points.buffer,points.byteOffset,points.length);
 for(let b=0;b<count;b++){
  const from=b*block,to=Math.min(n,from+block),i=b*8;
  let a=Infinity,c=Infinity,e=Infinity,g=-Infinity,h=-Infinity,o=-Infinity;
  for(let j=from*4;j<to*4;j++){
   const p=(quads[j]&corners)*4,x=P[p],y=P[p+1],z=P[p+2];
   if(x<a)a=x;if(x>g)g=x;if(y<c)c=y;if(y>h)h=y;if(z<e)e=z;if(z>o)o=z;
  }
  box[i]=a-spare;box[i+1]=c-spare;box[i+2]=e-spare;words[i+3]=from+((to-from-1)<<22);
  box[i+4]=g+spare;box[i+5]=h+spare;box[i+6]=o+spare;
 }
 return words;
}
// What the skins so far came to. Cars of one model and lamps of one street
// are cut alike, wherever they stand, and share one answer.
const known=new Map();
function alike(quads,n,reaches){
 let a=n|0,b=quads.length|0;
 for(let i=0;i<quads.length;i++){
  // The body it belongs to and its slot in the street are not its shape.
  const k=i&3,w=k===0?quads[i]&0x7ffffff:quads[i]&corners;
  a=Math.imul(a^w,0x9e3779b1);a^=a>>>15;b=Math.imul(b+w,0x85ebca6b)^(b>>>13);
 }
 return a+':'+b+':'+n+':'+quads.length+':'+reaches.join();
}
export function thin(points,quads,reaches){
 const key=alike(quads,points.length/4,reaches);
 let plan=known.get(key);
 if(!plan){
  plan=collapse(points,quads,reaches);
  if(known.size>=96)known.delete(known.keys().next().value);
 }else known.delete(key);
 known.set(key,plan);
 const words=new Uint32Array(points.buffer,points.byteOffset,points.length);
 return plan.map(({keep,faces,from})=>{
  const at=new Uint32Array(keep.length*4),out=new Uint32Array(faces.length);
  for(let i=0;i<keep.length;i++)for(let k=0;k<4;k++)at[i*4+k]=words[keep[i]*4+k];
  for(let i=0;i<faces.length;i++)out[i]=faces[i]|quads[from[i>>2]*4+(i&3)]&~corners;
  return {points:at,quads:out};
 });
}
function collapse(points,quads,reaches){
 const n=points.length/4,f=quads.length/4;
 const words=new Uint32Array(points.buffer,points.byteOffset,points.length);
 // Points that stand in one place are one place. 'ring' joins them.
 const place=new Uint32Array(n);
 let size=1;while(size<n*2)size*=2;
 const bins=new Int32Array(size).fill(-1);
 for(let i=0;i<n;i++){
  const x=words[i*4],y=words[i*4+1],z=words[i*4+2];
  let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
  h=(h^(h>>>15))&(size-1);
  for(;bins[h]>=0;h=(h+1)&(size-1)){
   const j=bins[h];if(words[j*4]===x&&words[j*4+1]===y&&words[j*4+2]===z)break;
  }
  if(bins[h]<0)bins[h]=i;
  place[i]=bins[h];
 }
 // Both faces of a plate, in the turn in which they are drawn.
 const tri=new Uint32Array(f*6),of=new Uint32Array(f*2);let count=0;
 function add(a,b,c,q){
  if(place[a]===place[b]||place[b]===place[c]||place[a]===place[c])return;
  const t=count*3;tri[t]=a;tri[t+1]=b;tri[t+2]=c;of[count++]=q;
 }
 for(let q=0;q<f;q++){
  const i=q*4,a=quads[i]&corners,b=quads[i+1]&corners,c=quads[i+2]&corners,d=quads[i+3]&corners;
  add(a,b,c,q);add(a,c,d,q);
 }
 // Material, marks and the kind of surface.
 const look=new Uint32Array(f);
 for(let q=0;q<f;q++)look[q]=((quads[q*4]>>>20)&1151)|(quads[q*4+2]>>>20)<<11|(quads[q*4+3]>>>29)<<23;
 // How far a place may go: the planes of its faces, and of its free edges.
 const Q=new Float64Array(n*10),W=new Float64Array(n);
 function plane(p,a,b,c,d,w){
  const i=p*10;
  Q[i]+=w*a*a;Q[i+1]+=w*a*b;Q[i+2]+=w*a*c;Q[i+3]+=w*a*d;Q[i+4]+=w*b*b;
  Q[i+5]+=w*b*c;Q[i+6]+=w*b*d;Q[i+7]+=w*c*c;Q[i+8]+=w*c*d;Q[i+9]+=w*d*d;
 }
 // All sums are about the first point, so a street's width costs no digits.
 const ox=points[0],oy=points[1],oz=points[2];
 const P=new Float64Array(n*3);
 for(let i=0;i<n;i++){P[i*3]=points[i*4]-ox;P[i*3+1]=points[i*4+1]-oy;P[i*3+2]=points[i*4+2]-oz;}
 const N=new Float64Array(3);
 function normal(a,b,c){
  a*=3;b*=3;c*=3;
  const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
  N[0]=uy*vz-uz*vy;N[1]=uz*vx-ux*vz;N[2]=ux*vy-uy*vx;
  return Math.sqrt(N[0]*N[0]+N[1]*N[1]+N[2]*N[2]);
 }
 // The corners that stand at each place, one behind the other. A face is
 // gone when two of its corners stand in one place.
 const head=new Int32Array(n).fill(-1),tail=new Int32Array(n),link=new Int32Array(f*6),gone=new Uint8Array(f*2);
 for(let i=count*3-1;i>=0;i--){
  const p=place[tri[i]];
  if(head[p]<0)tail[p]=i;
  link[i]=head[p];head[p]=i;
 }
 // Whether another face of that look has this edge.
 function across(t,a,b,m){
  for(let j=head[a];j>=0;j=link[j]){
   const r=(j/3)|0,i=r*3;
   if(r!==t&&look[of[r]]===m&&(place[tri[i]]===b||place[tri[i+1]]===b||place[tri[i+2]]===b))return true;
  }
  return false;
 }
 for(let t=0;t<count;t++){
  const i=t*3,a=place[tri[i]],b=place[tri[i+1]],c=place[tri[i+2]],l=normal(a,b,c);
  if(!(l>0))continue;
  const x=N[0]/l,y=N[1]/l,z=N[2]/l,d=-(x*P[a*3]+y*P[a*3+1]+z*P[a*3+2]);
  plane(a,x,y,z,d,l);plane(b,x,y,z,d,l);plane(c,x,y,z,d,l);W[a]+=l;W[b]+=l;W[c]+=l;
  // An edge with one face, or between two materials, holds its line.
  for(let k=0;k<3;k++){
   const u=place[tri[i+k]],v=place[tri[i+(k+1)%3]];
   if(across(t,u,v,look[of[t]]))continue;
   const dx=P[v*3]-P[u*3],dy=P[v*3+1]-P[u*3+1],dz=P[v*3+2]-P[u*3+2];
   const e=dy*z-dz*y,g=dz*x-dx*z,h=dx*y-dy*x,s=Math.hypot(e,g,h);
   if(!(s>0))continue;
   const w=4*(dx*dx+dy*dy+dz*dz),o=-(e*P[u*3]+g*P[u*3+1]+h*P[u*3+2])/s;
   plane(u,e/s,g/s,h/s,o,w);plane(v,e/s,g/s,h/s,o,w);
  }
 }
 function cost(p,q){
  const i=p*10,x=P[q*3],y=P[q*3+1],z=P[q*3+2];
  return Math.abs(Q[i]*x*x+Q[i+4]*y*y+Q[i+7]*z*z+2*(Q[i+1]*x*y+Q[i+2]*x*z+Q[i+5]*y*z+Q[i+3]*x+Q[i+6]*y+Q[i+8]*z)+Q[i+9])/(W[p]||1);
 }
 const slope=(a,b)=>{
  const u=words[a*4+3],v=words[b*4+3];
  return (u<<24>>24)*(v<<24>>24)+(u<<16>>24)*(v<<16>>24)+(u<<8>>24)*(v<<8>>24);
 };
 const to=new Uint32Array(n);
 // One place goes onto a neighbour, and the faces between the two go with it.
 function move(p,q){
  let shared=0,last=-1;
  for(let j=head[p];j>=0;j=link[j]){
   const t=(j/3)|0,i=t*3;
   if(gone[t]){if(last<0)head[p]=link[j];else link[last]=link[j];continue;}
   last=j;
   const a=place[tri[i]],b=place[tri[i+1]],c=place[tri[i+2]];
   to[tri[j]]=n;
   if(a===q||b===q||c===q){shared++;continue;}
   const l=normal(a,b,c),x=N[0],y=N[1],z=N[2];
   const m=normal(a===p?q:a,b===p?q:b,c===p?q:c);
   if(m<1e-10||N[0]*x+N[1]*y+N[2]*z<.5*l*m)return false;
  }
  if(!shared||shared>2)return false;
  tail[p]=last;
  // Every point of this place needs one at the other with its slope.
  for(let j=head[p];j>=0;j=link[j]){
   const i=((j/3)|0)*3,w=tri[j];
   for(let k=0;k<3;k++){
    const v=tri[i+k];
    if(place[v]===q&&(to[w]===n||slope(w,v)>slope(w,to[w])))to[w]=v;
   }
  }
  for(let j=head[p];j>=0;j=link[j])if(to[tri[j]]===n||slope(tri[j],to[tri[j]])<9000)return false;
  for(let j=head[p];j>=0;j=link[j]){
   const t=(j/3)|0,i=t*3;
   if(place[tri[i]]===q||place[tri[i+1]]===q||place[tri[i+2]]===q)gone[t]=1;
   tri[j]=to[tri[j]];
  }
  link[last]=head[q];head[q]=head[p];head[p]=-1;
  for(let k=0;k<10;k++)Q[q*10+k]+=Q[p*10+k];
  W[q]+=W[p];
  return true;
 }
 const levels=[];let done=0;
 for(const reach of reaches){
  // The cheapest moves first: each round allows four times the last.
  for(let round=0;round<8;round++){
   const most=reach*reach*4**(round<6?round-6:0);
   if(most<=done&&round<6)continue;
   done=most;
   for(let t=0;t<count;t++)for(let k=0;k<3&&!gone[t];k++){
    const a=place[tri[t*3+k]],b=place[tri[t*3+(k+1)%3]];
    // Most edges have two faces and are asked of one. The last two
    // rounds ask at the free edges too.
    if(a>b&&round<6)continue;
    const x=cost(a,b),y=cost(b,a);
    if(x<=y)x<=most&&move(a,b)||y<=most&&move(b,a);
    else y<=most&&move(b,a)||x<=most&&move(a,b);
   }
  }
  levels.push(pair());
 }
 return levels;
 // Two faces that share an edge and a look are one plate again.
 function pair(){
  const open=new Map(),mate=new Int32Array(count).fill(-1),turn=new Uint8Array(count);
  for(let t=0;t<count;t++){
   if(gone[t])continue;
   for(let k=0;k<3&&mate[t]<0;k++){
    const a=tri[t*3+k],b=tri[t*3+(k+1)%3],s=open.get(b*1048576+a);
    if(s===undefined)continue;
    const r=Math.floor(s/4);
    if(mate[r]>=0||look[of[r]]!==look[of[t]])continue;
    mate[r]=t;mate[t]=r;turn[r]=s%4;turn[t]=k;
   }
   if(mate[t]<0)for(let k=0;k<3;k++)open.set(tri[t*3+k]*1048576+tri[t*3+(k+1)%3],t*4+k);
  }
  const slot=new Map(),keep=[],faces=[],from=[];
  const name=p=>{let i=slot.get(p);if(i===undefined){i=keep.push(p)-1;slot.set(p,i);}return i;};
  for(let t=0;t<count;t++){
   if(gone[t])continue;
   const m=mate[t],k=turn[t],at=j=>tri[t*3+j%3];
   if(m<0){faces.push(name(at(0)),name(at(1)),name(at(2)),name(at(2)));from.push(of[t]);}
   else if(m>t){
    // The edge runs from k to k+1 here. The far corner of the mate closes it.
    const c=at(k),a=at(k+1),b=at(k+2),d=tri[m*3+(turn[m]+2)%3];
    faces.push(name(a),name(b),name(c),name(d));from.push(of[t]);
   }
  }
  return {keep:Uint32Array.from(keep),faces:Uint32Array.from(faces),from:Uint32Array.from(from)};
 }
}
