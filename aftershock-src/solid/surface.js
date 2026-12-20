// A boundary representation of the exact cut spans. Work in integer
// eighths throughout topology construction. Floating-point coordinates
// appear only when the same welded point is fitted to both sides.
import {decodeRun} from './runs.js';
import {clay} from './mineral.js';
const empty=()=>new Int32Array(0);
let boxes=empty(),indices=empty(),mates=empty(),links=empty(),rhs=empty(),sweep=empty();
let coords=empty(),hash=empty(),sides=empty(),faceWords=empty(),wears=empty(),holes=empty();
let head=0,nv=0,nf=0,mask=0,origins=empty();
function grow(a,n){
 if(a.length>=n)return a;
 let size=Math.max(64,a.length);while(size<n)size*=2;
 const b=new Int32Array(size);b.set(a);return b;
}
function begin(n){
 boxes=grow(boxes,8*n);indices=grow(indices,2*n);mates=grow(mates,8*n);sweep=grow(sweep,2*n);
 links=grow(links,12*n);rhs=grow(rhs,12*n);holes=grow(holes,256);
 sides=grow(sides,20*n);faceWords=grow(faceWords,5*n);wears=grow(wears,5*n);
 coords=grow(coords,Math.max(128,n*20));
 nv=nf=0;mask=511;while(mask<n*8)mask=2*mask+1;
 hash=grow(hash,mask+1);hash.fill(0,0,mask+1);
}
function key(x,y,z){
 const h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
 return (h^(h>>>13))&mask;
}
function rehash(){
 mask=2*mask+1;hash=grow(hash,mask+1);hash.fill(0,0,mask+1);
 for(let j=0;j<nv;j++){
  const i=j*4;
  let h=key(coords[i],coords[i+1],coords[i+2]);while(hash[h])h=(h+1)&mask;
  hash[h]=j+1;
 }
}
function point(x,y,z){
 let h=key(x,y,z);
 while(hash[h]){
  const i=(hash[h]-1)*4;
  if(coords[i]===x&&coords[i+1]===y&&coords[i+2]===z)return i>>2;
  h=(h+1)&mask;
 }
 const id=nv++,i=id*4;
 if(i>=coords.length)coords=grow(coords,i+4);
 coords[i]=x;coords[i+1]=y;coords[i+2]=z;coords[i+3]=0;
 hash[h]=id+1;
 if(nv*3>2*mask)rehash();
 return id;
}
function knot(a,s,u,v){
 return a===0?point(s,u,v):a===1?point(v,s,u):point(u,v,s);
}
function wearOf(word){
 const tag=word>>>21;
 return word&128&&clay(word&127)?tag&1024?(tag>>4)&63:((tag>>4)&31)<<6:tag;
}
function rectangle(axis,hi,s,u,v,U,V,word,origin){
 const i=4*nf;
 if(i>=sides.length){sides=grow(sides,i+4);faceWords=grow(faceWords,nf+1);wears=grow(wears,nf+1);}
 const a=knot(axis,s,u,v),b=knot(axis,s,U,v),c=knot(axis,s,U,V),d=knot(axis,s,u,V);
 sides[i]=a;sides[i+1]=hi?b:d;sides[i+2]=c;sides[i+3]=hi?d:b;
 const m=word&127,tag=word>>>21;
 let fresh=!!(s&7);
 if(clay(m)){
  if(word&128){
   if(axis!==1)fresh=!!(tag&(1<<(axis+hi)));
  }
  if(axis===1&&s%48&&Math.min(U-u,V-v)<=22)fresh=true;
 }
 // Map a quad to its material, outward half axis, fracture state,
 // body id and inherited wear. The original faces remain planar.
 if(nf>=origins.length)origins=grow(origins,nf+1);
 origins[nf]=origin;wears[nf]=wearOf(word);faceWords[nf++]=m|((axis*2+hi)<<7)|(+fresh<<10)|(((word>>>8)&8191)<<11);
}
// Sweep one axis at a time. At a plane only opposing faces can hide
// each other. Keep a list of contacts, including partial contacts
// between large sheets and much smaller fragments.
// Stable integer order by plane, then by the start of the horizontal
// interval. Both signed faces use the same interval, so sort each
// span just once, then emit its two faces in their original order.
function orderedFaces(n,k,u){
 const a=boxes;
 let low=Infinity,high=-Infinity,left=Infinity,right=-Infinity;
 for(let b=0;b<n*8;b+=8){
  low=Math.min(low,a[b+k]);high=Math.max(high,a[b+k+3]);
  left=Math.min(left,a[b+u]);right=Math.max(right,a[b+u]);
 }
 const width=right-left+1,size=width+high-low+1;
 if(size>12*n+16384){
  // Avoid scanning distant empty space on a sparse, elongated solid.
  const list=indices.subarray(0,2*n);
  for(let i=0;i<n;i++){list[2*i]=8*i;list[2*i+1]=8*i+1;}
  list.sort((x,y)=>a[x+k+2*(x&1)]-a[y+k+2*(y&1)]||a[(x&~1)+u]-a[(y&~1)+u]);
  return;
 }
 const bias=width-low;
 bin=grow(bin,size);bin.fill(0,0,size);
 for(let b=0;b<8*n;b+=8){
  bin[a[b+u]-left]++;
  bin[a[b+k]+bias]++;bin[a[b+k+3]+bias]++;
 }
 let pos=0;
 for(let i=0;i<width;i++){const c=bin[i];bin[i]=pos;pos+=c;}
 pos=0;
 for(let i=width;i<size;i++){const c=bin[i];bin[i]=pos;pos+=c;}
 for(let b=0;b<8*n;b+=8)sweep[bin[a[b+u]-left]++]=b;
 for(let j=0;j<n;j++){
  const b=sweep[j];
  indices[bin[a[b+k]+bias]++]=b;
  indices[bin[a[b+k+3]+bias]++]=b+1;
 }
}
function pair(n,k,u,v){
 let top=1;const a=boxes;
 mates.fill(0,0,n*8);
 const list=indices;orderedFaces(n,k,u);
 let plane=Infinity,bottom=0,upper=n;
 for(let i=0;i<2*n;i++){
  const f=list[i],sign=f&1,l=f-sign,level=a[l+k+sign*3];
  if(level!==plane){plane=level;bottom=0;upper=n;}
  const x=a[l+u],y=a[l+v],Y=a[l+v+3];
  let p=sign?0:n;
  const end=sign?bottom:upper;
  for(let j=p;j<end;j++){
   const b=sweep[j];
   if(a[b+u+3]<=x)continue;
   sweep[p++]=b;
   if(a[b+v]>=Y||a[b+v+3]<=y)continue;
   const g=b+1-sign;
   if(top+1>=links.length){links=grow(links,top+2);rhs=grow(rhs,top+2);}
   links[top]=mates[f];rhs[top]=b;mates[f]=top++;
   links[top]=mates[g];rhs[top]=l;mates[g]=top++;
  }
  if(sign){bottom=p;sweep[upper++]=l;}else{upper=p;sweep[bottom++]=l;}
 }
 head+=top-1;
}
function surface(n,k){
 const a=boxes,u=(k+1)%3,v=(k+2)%3;
 pair(n,k,u,v);
 for(let b=0;b<n*8;b+=8)for(let h=0;h<2;h++){
  const face=b+h,s=a[b+k+h*3],word=a[b+6];
  const first=mates[face];
  if(!first){rectangle(k,h,s,a[b+u],a[b+v],a[b+u+3],a[b+v+3],word,b>>>3);continue;}
  const cover=rhs[first];
  if(a[cover+u]<=a[b+u]&&a[cover+v]<=a[b+v]&&a[cover+u+3]>=a[b+u+3]&&a[cover+v+3]>=a[b+v+3])continue;
  holes[0]=a[b+u];holes[1]=a[b+v];holes[2]=a[b+u+3];holes[3]=a[b+v+3];
  let end=4;
  for(let q=first;q&&end;q=links[q]){
   const c=rhs[q],left=a[c+u],low=a[c+v],right=a[c+u+3],high=a[c+v+3];
   for(let i=end-4;i>=0;i-=4){
    const x=holes[i],y=holes[i+1],X=holes[i+2],Y=holes[i+3];
    if(x>=right||X<=left||y>=high||Y<=low)continue;
    end-=4;
    holes[i]=holes[end];holes[i+1]=holes[end+1];holes[i+2]=holes[end+2];holes[i+3]=holes[end+3];
    if(end+16>holes.length)holes=grow(holes,end+16);
    if(x<left){holes[end++]=x;holes[end++]=y;holes[end++]=left;holes[end++]=Y;}
    if(X>right){holes[end++]=right;holes[end++]=y;holes[end++]=X;holes[end++]=Y;}
    const l=Math.max(x,left),r=Math.min(X,right);
    if(y<low){holes[end++]=l;holes[end++]=y;holes[end++]=r;holes[end++]=low;}
    if(Y>high){holes[end++]=l;holes[end++]=high;holes[end++]=r;holes[end++]=Y;}
   }
  }
  for(let p=0;p<end;p+=4)rectangle(k,h,s,holes[p],holes[p+1],holes[p+2],holes[p+3],word,b>>>3);
 }
}
// A fractured rod can run the whole way back through a wall. On the
// undamaged side, join those coplanar ends before tracing their edges.
// Topology and shading agree at a join or the seam stays in the mesh.
let match=empty(),incoming=empty(),nextFace=empty();
function stitch(along){
 match=grow(match,nf);incoming=grow(incoming,nf);nextFace=grow(nextFace,nf);
 match.fill(-1,0,nf);incoming.fill(0,0,nf);
 // Every welded vertex is a dense unique integer. Bucket by
 // the first corner and retain the same descending face order.
 hash=grow(hash,nv);hash.fill(0,0,nv);
 for(let f=0;f<nf;f++){
  const a=sides[f*4];
  nextFace[f]=hash[a];hash[a]=f+1;
 }
 let count=0;
 for(let f=0;f<nf;f++){
  const i=f*4,b=sides[i+along],c=sides[i+2];
  for(let j=hash[b]-1;j>=0;j=nextFace[j]-1){
   if(sides[j*4+4-along]!==c||incoming[j]||faceWords[f]!==faceWords[j]||wears[f]!==wears[j])continue;
   match[f]=j;incoming[j]=1;count++;break;
  }
 }
 if(!count)return 0;
 let out=0;
 for(let f=0;f<nf;f++)if(!incoming[f]){
  let end=f;
  while(match[end]>=0)end=match[end];
  if(end!==f){
   sides[f*4+along]=sides[end*4+along];sides[f*4+2]=sides[end*4+2];
  }
 }
 for(let f=0;f<nf;f++)if(!incoming[f]){
  const a=out*4,b=f*4;
  sides[a]=sides[b];sides[a+1]=sides[b+1];sides[a+2]=sides[b+2];sides[a+3]=sides[b+3];
  faceWords[out]=faceWords[f];wears[out]=wears[f];out++;
 }
 nf=out;return count;
}
function combine(){
 let a=stitch(1),b=stitch(3);
 if(b>nf*.024)stitch(1);
 if(!a&&!b)return;
 hash=grow(hash,nv);hash.fill(-1,0,nv);
 for(let i=0;i<4*nf;i++)hash[sides[i]]=1;
 let n=0;
 for(let i=0;i<nv;i++)if(hash[i]===1){
  hash[i]=n;
  for(let k=0;k<4;k++)coords[4*n+k]=coords[4*i+k];n++;
 }
 nv=n;for(let i=0;i<4*nf;i++)sides[i]=hash[sides[i]];
}

// Every projected triangle must retain its orientation. A tiny step
// can be met by an edge hundreds of times longer than it. Locally
// constrain that axis when a fitted corner would fold across the fan.
function check(){
 let pinned;
 do{
  pinned=0;
  for(let f=0;f<nf;f++){
   const side=(faceWords[f]>>7)&7,axis=side>>1;
   const k=(axis+1)%3,l=(axis+2)%3;
   const i=offset[f],end=offset[f+1],dir=side&1?1:-1;
   const a=4*sides[4*f],b=4*sides[4*f+1],c=4*sides[4*f+2],d=4*sides[4*f+3];
   let x=rest[a+k],y=rest[a+l],bad=false;
   if(end===i+4){
    const dx=rest[c+k]-x,dy=rest[c+l]-y;
    bad=dir*((rest[b+k]-x)*dy-(rest[b+l]-y)*dx)<=0||
     dir*(dx*(rest[d+l]-y)-dy*(rest[d+k]-x))<=0;
   }else{
    x=.25*(x+rest[b+k]+rest[c+k]+rest[d+k]);
    y=.25*(y+rest[b+l]+rest[c+l]+rest[d+l]);
    let p=ring[end-1]*4;
    for(let j=i;j<end;j++){
     const q=ring[j]*4;
     if(dir*((rest[p+k]-x)*(rest[q+l]-y)-(rest[p+l]-y)*(rest[q+k]-x))<=0){bad=true;break;}
     p=q;
    }
   }
   if(!bad)continue;
   for(let j=i;j<end;j++){
    const p=ring[j]*4;
    if(rest[p+k]!==coords[p+k]||rest[p+l]!==coords[p+l])pinned++;
    rest[p+k]=coords[p+k];rest[p+l]=coords[p+l];
   }
  }
 }while(pinned);
}

// Sort five single coordinates rather than three triples. After the
// first three stable passes, x is the least significant key. Cycling
// the order makes each axis the sorted run along a fixed line once.
let chains=empty(),order=empty(),scratch=empty(),bin=empty(),ring=empty(),offset=empty();
function rows(){
 chains=grow(chains,nv*6);chains.fill(-1,0,nv*6);
 order=grow(order,nv);scratch=grow(scratch,nv);
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<nv;i++){
  order[i]=i;
  for(let j=0;j<3;j++){
   const a=coords[i*4+j];if(a<low[j])low[j]=a;if(a>high[j])high[j]=a;
  }
 }
 for(let pass=0;pass<5;pass++){
  const k=pass%3,min=low[k],count=high[k]-min+1;
  bin=grow(bin,count);bin.fill(0,0,count);
  for(let i=0;i<nv;i++)bin[coords[i*4+k]-min]++;
  let pos=0;
  for(let i=0;i<count;i++){const t=bin[i];bin[i]=pos;pos+=t;}
  for(let i=0;i<nv;i++){
   const j=order[i];scratch[bin[coords[j*4+k]-min]++]=j;
  }
  const swap=scratch;scratch=order;order=swap;
  if(pass<2)continue;
  const u=(k+2)%3,w=2*(pass-2);
  for(let i=1;i<nv;i++){
   const a=order[i-1],b=order[i];
   if(coords[a*4+k]!==coords[b*4+k]||coords[a*4+u]!==coords[b*4+u])continue;
   chains[a*6+w+1]=b;chains[b*6+w]=a;
  }
 }
}
// Trace every face along the common sorted lines. A T-junction on a
// long edge becomes a real vertex on both neighbouring polygons.
function wire(){
 rows();
 offset=grow(offset,nf+1);ring=grow(ring,nf*5);
 let at=0;
 for(let f=0;f<nf;f++){
  offset[f]=at;
  const a=f*4,m=faceWords[f],side=(m>>7)&7;
  const flag=m&1024?0:1<<(6+(side>>1));
  for(let j=0;j<4;j++){
   const from=sides[a+j],to=sides[a+((j+1)&3)];
   const x=4*from,y=4*to;
   const k=coords[x]!==coords[y]?0:coords[x+1]!==coords[y+1]?1:2;
   const dir=k*2+(coords[y+k]>coords[x+k]?1:0);
   for(let p=from;p!==to;){
    const next=chains[p*6+dir];
    if(next<0)throw Error('open fracture edge');
    if(at>=ring.length)ring=grow(ring,at+1);
    ring[at++]=p;
    coords[p*4+3]|=flag|(1<<dir);
    coords[next*4+3]|=1<<(dir^1);
    p=next;
   }
  }
 }
 offset[nf]=at;
}
let rest=new Float32Array(),trial=new Float32Array(),norms=new Float32Array(),faces=new Uint32Array();
function fit(rounds){
 if(rest.length<(nv+nf)*4){
  rest=new Float32Array(6*(nv+nf));trial=new Float32Array(rest.length);norms=new Float32Array(rest.length);
 }
 for(let i=0;i<4*nv;i+=4){
  rest[i]=coords[i];rest[i+1]=coords[i+1];rest[i+2]=coords[i+2];
 }
 // Inverse edge weights keep a 4 m sheet from pulling the lip off a
 // 2 mm tooth. Clamp against the nearest neighbour in each direction
 // and constrain the original planes of the stock, including corners.
 for(let pass=0;pass<rounds;pass++){
  for(let id=0;id<nv;id++){
   const i=id*4,flag=coords[i+3],x=rest[i],y=rest[i+1],z=rest[i+2];
   if((flag&448)===448){trial[i]=x;trial[i+1]=y;trial[i+2]=z;continue;}
   let ax=0,ay=0,az=0,wt=0,sx=24,sy=24,sz=24;
   for(let k=0;k<6;k++)if(flag&(1<<k)){
    const j=chains[id*6+k]*4,d=k>>1;
    const len=Math.abs(coords[j+d]-coords[i+d]);
    if(!d)sx=Math.min(sx,len);else if(d===1)sy=Math.min(sy,len);else sz=Math.min(sz,len);
    const w=1/(len+.75);wt+=w;
    ax+=(rest[j]-x)*w;ay+=(rest[j+1]-y)*w;az+=(rest[j+2]-z)*w;
   }
   const t=wt>.000001?.79/wt:0;
   const rx=coords[i],ry=coords[i+1],rz=coords[i+2];
   trial[i]=flag&64?rx:rx+Math.max(-sx*.434,Math.min(sx*.434,x+t*ax-rx));
   trial[i+1]=flag&128?ry:ry+Math.max(-sy*.434,Math.min(sy*.434,y+t*ay-ry));
   trial[i+2]=flag&256?rz:rz+Math.max(-sz*.434,Math.min(sz*.434,z+t*az-rz));
  }
  const tmp=rest;rest=trial;trial=tmp;
 }
}
function vote(a,b,c){
 const i=4*a,j=b*4,k=c*4;
 const ax=rest[j]-rest[i],ay=rest[j+1]-rest[i+1],az=rest[j+2]-rest[i+2];
 const bx=rest[k]-rest[i],by=rest[k+1]-rest[i+1],bz=rest[k+2]-rest[i+2];
 let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
 const n=1/Math.sqrt(x*x+y*y+z*z+1e-20);
 x*=n;y*=n;z*=n;
 norms[i]+=x;norms[i+1]+=y;norms[i+2]+=z;
 norms[j]+=x;norms[j+1]+=y;norms[j+2]+=z;
 norms[k]+=x;norms[k+1]+=y;norms[k+2]+=z;
}
function output(){
 const needed=(offset[nf]+2*nf)*2;
 if(faces.length<needed)faces=new Uint32Array(Math.ceil(needed*1.25));
 let n=nv,at=0;
 norms.fill(0,0,(nv+nf)*4);
 function quad(a,b,c,d,word,wear){
  const h=(word&2047)|((word>>12)&2048);
  faces[at++]=a|(h<<20);faces[at++]=b|(((word>>11)&4095)<<20);
  faces[at++]=c|(wear<<20);faces[at++]=d;
  if(word&1024){vote(a,b,c);if(c!==d)vote(a,c,d);}
 }
 for(let f=0;f<nf;f++){
  const i=offset[f],end=offset[f+1],word=faceWords[f];
  if(end===i+4){quad(ring[i],ring[i+1],ring[i+2],ring[i+3],word,wears[f]);continue;}
  const center=n++,b=4*center;
  for(let k=0;k<3;k++){
   let v=0;for(let t=4*f;t<4*f+4;t++)v+=rest[sides[t]*4+k];
   rest[b+k]=v*.25;
  }
  for(let p=i;p<end;p+=2){
   const c=ring[p+1===end?i:p+1],d=p+2>=end?ring[i]:ring[p+2];
   quad(center,ring[p],c,d,word,wears[f]);
  }
 }
 const data=new Float32Array(n*4),bits=new Uint32Array(data.buffer);
 for(let i=0;i<4*n;i+=4){
  data[i]=rest[i]/640;data[i+1]=rest[i+1]/640;data[i+2]=rest[i+2]/640;
  const x=norms[i],y=norms[i+1],z=norms[i+2];
  const s=127/Math.sqrt(x*x+y*y+z*z+1e-20);
  bits[i+3]=(Math.round(x*s)&255)|((Math.round(y*s)&255)<<8)|((Math.round(z*s)&255)<<16);
 }
 return {points:data,quads:faces.slice(0,at)};
}
// A new scorch can change which faces are allowed to join, even
// when the entire cut is unchanged. Retain only the exact, unjoined
// boundary. Each owner is the source span, not a copied wear value.
// All fitted positions, quads and normals are derived again.
export class ContourMemory{
 constructor(){this.data=new Map();this.bytes=0;}
 read(input){
  const row=this.data.get(input.length);
  if(!row)return false;
  const raw=row.raw;
  for(let i=0;i<input.length;i+=4){
   if(raw[i]!==input[i]||raw[i+1]!==input[i+1]||raw[i+2]!==input[i+2])return false;
   const word=input[i+3],diff=word^raw[i+3];
   // Material, carrier, flags and clay's directional crack bits
   // determine the unjoined faces. Compare those fields exactly.
   if((diff&2097151)||(word&128)&&clay(word&127)&&(diff&(15<<21)))return false;
  }
  this.data.delete(input.length);this.data.set(input.length,row);
  head=row.head;nv=row.coords.length/4;nf=row.words.length;
  coords=grow(coords,nv*4);coords.set(row.coords);
  sides=grow(sides,nf*4);sides.set(row.sides);
  faceWords=grow(faceWords,nf);faceWords.set(row.words);
  wears=grow(wears,nf);
  for(let f=0;f<nf;f++)wears[f]=wearOf(input[row.origins[f]*4+3]);
  return true;
 }
 remember(input){
  const bytes=input.byteLength+nv*16+nf*24,limit=6*1024*1024;
  if(bytes>limit||!nf)return;
  const old=this.data.get(input.length);
  if(old){this.bytes-=old.size;this.data.delete(input.length);}
  while(this.bytes+bytes>limit||this.data.size>=64){
   const id=this.data.keys().next().value;
   this.bytes-=this.data.get(id).size;this.data.delete(id);
  }
  this.data.set(input.length,{size:bytes,head,raw:input.slice(),coords:coords.slice(0,nv*4),
   sides:sides.slice(0,nf*4),words:faceWords.slice(0,nf),origins:origins.slice(0,nf)});
  this.bytes+=bytes;
 }
}
export function contour(input,rounds=3,audit=null,memory=null){
 const n=input.length/4;
 if(!n)return null;
 begin(n);head=0;
 if(audit)audit('start',n);
 if(n<96)memory=null;
 if(!memory||!memory.read(input)){
  for(let j=0,i=0;i<input.length;i+=4,j+=8){
   const a=decodeRun(input,i);
   for(let d=0;d<6;d++)boxes[j+d]=a[d]*8;
   boxes[j+6]=input[i+3];
  }
  surface(n,0);surface(n,1);surface(n,2);
  if(memory)memory.remember(input);
 }
 if(audit)audit('surface',nf,nv,head);
 combine();if(audit)audit('join',nf,nv);
 if(!nf||nv+nf>=1048576)return null;
 wire();if(audit)audit('wire',offset[nf]);
 fit(rounds);if(rounds)check();if(audit)audit('fit',nv);
 const out=output();
 if(audit)audit('output',out.points.length/4,out.quads.length/4);
 return out;
}
