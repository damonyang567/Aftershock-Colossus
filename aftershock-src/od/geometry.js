import {marinaLocker} from './marinaLocker.js';
import {towelService} from './towelService.js';
import {liners} from './liners.js';
import {quarterdeck} from './quarterdeck.js';
import {visit} from './scene.js';
const colors={white:0xf7f7ef,pearl:0xe3e7e4,ivory:0xffedce,navy:0x112f49,blue:0x1779ab,teal:0x068996,aqua:0x13c2d2,orange:0xff650e,coral:0xf66546,red:0xd0271b,brass:0xc99751,gold:0xfac361,steel:0x8197a2,chrome:0xbbd1dc,glass:0x5794ae,water:0x13becf,teak:0xc38958,oak:0xc99767,walnut:0x683824,stone:0xdccdb5,rubber:0x18212c,black:0x101720,light:0xffdfa0,leaf:0x2a692e,leaf2:0x79aa38,sand:0xf0d8a7,foam:0xe6fbff,darkglass:0x183f59,screen:0x15dbec,leather:0xb55b39,fabric:0xf7e8d6,gray:0x849298,rock:0x54564b};
const kind={glass:1,darkglass:1,steel:2,chrome:2,gold:2,brass:2,water:3,teak:4,oak:4,walnut:4,light:5,screen:5,leaf:6,leaf2:6,foam:7,stone:8,white:9,pearl:9,orange:9,teal:9,coral:9,ivory:9,aqua:9,blue:9,navy:9,red:9,fabric:10,leather:11,rubber:12};
// Custom finishes can opt in explicitly as #RRGGBB:materialID.
// Named colors always take precedence over the tint heuristics.
function tintKind(name,c){
 if(name.length>7&&name[7]===':')return Math.max(0,Math.min(12,parseInt(name.slice(8),10)||0));
 const r=c>>16,g=(c>>8)&255,b=c&255;
 if(g>r*1.12&&g>b*1.34)return 6;
 if(r>115&&g>70&&g<r*.88&&b>40&&b<g*.8){
  if(r>=239)return 9;
  if(g<r*.67)return 11;
  return 4;
 }
 if(r>178&&g>157&&b>125&&r>=g&&g>=b&&r-b>17)return 8;
 if(b>=r&&b-r<36&&r>92&&r<190)return 2;
 return 9;
}
// One snorm8x4 per corner. Zero asks the renderer for a hard face.
// This keeps end caps, seams and square joinery sharp next to rounded sides.
function packed(x,y,z){
 const len=Math.sqrt(x*x+y*y+z*z);
 if(!(len>1e-12))return 0;
 const k=127/len;
 return (Math.round(x*k)&255)|((Math.round(y*k)&255)<<8)|((Math.round(z*k)&255)<<16);
}
export function buildArt(data,normals){
 const raw=new Uint32Array(data.buffer,data.byteOffset,data.length);
 const limit=normals?Math.min(data.length,normals.length*4):data.length;
 let i=0,tag=0;
 const palette=new Map();
 let lastTint=null,lastWord=-1;
 function paint(m){
  if(lastTint===m&&lastWord!==-1)return lastWord|(tag<<16);
  let v=palette.get(m);
  if(v===undefined){
   const hex=typeof m==='string'&&m[0]==='#';
   const c=colors[m]??(hex?parseInt(m.slice(1,7),16):0xdde3e7);
   const k=kind[m]??(hex?tintKind(m,c):0);
   v=(k<<21)|((c>>3)&31)|(((c>>10)&63)<<5)|(((c>>19)&31)<<11);
   palette.set(m,v);
  }
  lastTint=m;lastWord=v;
  return v|(tag<<16);
 }
 // Each triangle occupies 12 words. Share the bounds check and write cursor
 // across all three vertices instead of advancing it for each component.
 function face(a,b,c,w,na,nb,nc){
  const j=i;
  if(j+12>limit)throw new RangeError('Capsize art exceeds triangle capacity '+Math.floor(limit/12));
  data[j]=a[0];data[j+1]=a[1];data[j+2]=a[2];raw[j+3]=w;
  data[j+4]=b[0];data[j+5]=b[1];data[j+6]=b[2];raw[j+7]=w;
  data[j+8]=c[0];data[j+9]=c[1];data[j+10]=c[2];raw[j+11]=w;
  if(normals){
   const q=j>>2;
   normals[q]=na;normals[q+1]=nb;normals[q+2]=nc;
  }
  i=j+12;
 }
 function corner(a){return a.length>=6?packed(a[3],a[4],a[5]):0;}
 // Flat slide water needs no smooth normal. Its low 24 bits hold the
 // signed cross-channel offset and distance along the route in metres.
 function flowUV(p){return (Math.round(128+120*p[3])<<16)|Math.round(256*p[4]);}
 // An authored ring can form both a curved side and a flat end cap.
 // Detect closing faces here so a rim normal never leaks across the seam.
 function smooth(a,b,c,na,nb,nc){
  if(!na||!nb||!nc)return false;
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2];
  const bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  const u=x*(na<<24>>24)+y*(na<<16>>24)+z*(na<<8>>24);
  const v=x*(nb<<24>>24)+y*(nb<<16>>24)+z*(nb<<8>>24);
  const r=x*(nc<<24>>24)+y*(nc<<16>>24)+z*(nc<<8>>24);
  return u*v>0&&v*r>0&&(u+v+r)*(u+v+r)>2600*(x*x+y*y+z*z);
 }
 function tri(a,b,c,m){
  const w=paint(m);
  if(normals&&a.length>=6&&b.length>=6&&c.length>=6){
   const na=corner(a),nb=corner(b),nc=corner(c);
   if(smooth(a,b,c,na,nb,nc)){face(a,b,c,w,na,nb,nc);return;}
  }
  face(a,b,c,w,0,0,0);
 }
 function quad(a,b,c,d,m){
  const j=i;
  if(j+24>limit)throw new RangeError('Capsize art exceeds triangle capacity '+Math.floor(limit/12));
  const w=paint(m);
  // Stream both triangles together, reusing positions along the shared seam.
  data[j]=data[j+12]=a[0];data[j+1]=data[j+13]=a[1];data[j+2]=data[j+14]=a[2];
  data[j+4]=b[0];data[j+5]=b[1];data[j+6]=b[2];
  data[j+8]=data[j+16]=c[0];data[j+9]=data[j+17]=c[1];data[j+10]=data[j+18]=c[2];
  data[j+20]=d[0];data[j+21]=d[1];data[j+22]=d[2];
  raw[j+3]=raw[j+7]=raw[j+11]=raw[j+15]=raw[j+19]=raw[j+23]=w;
  if(normals){
   const q=j>>2;
   if(a.length>=6&&c.length>=6){
    const na=corner(a),nb=corner(b),nc=corner(c),nd=corner(d);
    const h=smooth(a,b,c,na,nb,nc),k=smooth(a,c,d,na,nc,nd);
    normals[q]=h?na:0;normals[q+1]=h?nb:0;normals[q+2]=h?nc:0;
    normals[q+3]=k?na:0;normals[q+4]=k?nc:0;normals[q+5]=k?nd:0;
   }else if(tag===3&&(w>>>21)===3&&a.length===5){
    normals[q]=normals[q+3]=flowUV(a);normals[q+1]=flowUV(b);
    normals[q+2]=normals[q+4]=flowUV(c);normals[q+5]=flowUV(d);
   }else{
    normals[q]=normals[q+1]=normals[q+2]=normals[q+3]=normals[q+4]=normals[q+5]=0;
   }
  }
  i=j+24;
 }
 const sides=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
 // Flat-sided boxes never share their points with the caller.
 const boxPoints=[[0.,0.,0.],[0.,0.,0.],[0.,0.,0.],[0.,0.,0.],
                  [0.,0.,0.],[0.,0.,0.],[0.,0.,0.],[0.,0.,0.]];
 function box(x,y,z,w,h,d,m,yaw=0,pitch=0,roll=0,bevel=-1){
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),e=Math.sin(pitch),f=Math.cos(roll),k=Math.sin(roll);
  // A cushion has six inset patches, twelve rounded seams and eight corners.
  // The face extents are identical to the solid used for collisions.
  if(bevel<0&&(m==='fabric'||m==='leather'||(typeof m==='string'&&
     (m.endsWith(':10')||m.endsWith(':11'))&&Math.min(w,h,d)>.06))){
   bevel=Math.min(.064,.25*Math.min(w,h,d));
  }
  if(bevel>0&&Math.min(w,h,d)>.018){
   const p=[];
   const radius=Math.min(bevel,.42*Math.min(w,h,d));
   const axes=[[a*f+b*e*k,c*k,-b*f+a*e*k],[-a*k+b*e*f,c*f,b*k+a*e*f],[b*c,-e,a*c]];
   const half=[.5*w-radius,.5*h-radius,.5*d-radius];
   for(let j=0;j<8;j++){
    const centre=[x,y,z],row=[];
    for(let axis=0;axis<3;axis++){
     const q=(j&(1<<axis)?1:-1)*half[axis];
     for(let l=0;l<3;l++)centre[l]+=axes[axis][l]*q;
    }
    for(let axis=0;axis<3;axis++){
     const sign=j&(1<<axis)?1:-1,dir=axes[axis];
     const nx=dir[0]*sign,ny=dir[1]*sign,nz=dir[2]*sign;
     row.push([centre[0]+radius*nx,centre[1]+radius*ny,centre[2]+radius*nz,nx,ny,nz]);
    }
    p.push(row);
    tri(row[0],row[1],row[2],m);
   }
   for(let axis=0;axis<3;axis++){
    const u=(axis+1)%3,v=(axis+2)%3,mask=1<<axis;
    for(let j=0;j<8;j++)if(!(j&mask)){
     const r=p[j],s=p[j|mask];
     quad(r[u],s[u],s[v],r[v],m);
    }
    for(let sign=0;sign<2;sign++){
     const r=sign*mask,s=r|(1<<u),q=r|(1<<v);
     quad(p[r][axis],p[s][axis],p[s|q][axis],p[q][axis],m);
    }
   }
   return;
  }
  const p=boxPoints;
  for(let j=0;j<8;j++){
   const l=(j&1?.5:-.5)*w,t=(j&2?.5:-.5)*h,r=(j&4?.5:-.5)*d;
   const u=f*l-k*t,v=k*l+f*t,q=c*r+e*v;
   const point=p[j];point[0]=x+a*u+b*q;point[1]=y+c*v-e*r;point[2]=z+a*q-b*u;
  }
  const word=paint(m);
  for(let q=0;q<6;q++){
   const j=sides[q];
   face(p[j[0]],p[j[1]],p[j[2]],word,0,0,0);
   face(p[j[0]],p[j[2]],p[j[3]],word,0,0,0);
  }
 }
 // Most tubes use the same handful of segment counts.
 const circles=[];
 function circle(n){
  let row=circles[n];
  if(!row){
   row=[];
   for(let j=0;j<=n;j++){
    const t=j===n?0:j*6.28318530718/n;
    row.push(Math.cos(t),Math.sin(t));
   }
   circles[n]=row;
  }
  return row;
 }
 const tubeA=[[0,0,0],[0,0,0],[0,0,0]],tubeB=[[0,0,0],[0,0,0],[0,0,0]];
 function tube(a,b,r,m,n=8,r2=r){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=Math.hypot(x,y,z);
  if(h<.00001)return;
  x/=h;y/=h;z/=h;
  const l=Math.hypot(x,z),u=l<.00001?1:z/l,v=l<.00001?0:-x/l;
  // A taper tilts the normal along the axis. Keep the two caps independent.
  const w=paint(m),slope=(r-r2)/h;
  const ring=circle(n);
  let p,q,prev,firstA,firstB;
  for(let j=0;j<=n;j++){
   const c=ring[2*j],s=ring[2*j+1];
   const X=u*c+y*v*s,Y=(z*u-x*v)*s,Z=v*c-y*u*s;
   const slot=j?1+(j&1):0,A=tubeA[slot],B=tubeB[slot];
   A[0]=a[0]+r*X;A[1]=a[1]+r*Y;A[2]=a[2]+r*Z;
   B[0]=b[0]+r2*X;B[1]=b[1]+r2*Y;B[2]=b[2]+r2*Z;
   const cur=packed(X+slope*x,Y+slope*y,Z+slope*z);
   if(!j){firstA=A;firstB=B;}
   else{
    if(r2)face(p,q,B,w,prev,prev,cur);
    if(r)face(p,B,A,w,prev,cur,cur);
    // A fan around an existing rim corner saves four triangles per tube.
    if(j>1&&j<n){
     if(r)face(p,A,firstA,w,0,0,0);
     if(r2)face(B,q,firstB,w,0,0,0);
    }
   }
   p=A;q=B;prev=cur;
  }
 }
 function ell(x,y,z,rx,ry,rz,m,n=10,k=6){
  const w=paint(m),ix=rx?1/rx:0,iy=ry?1/ry:0,iz=rz?1/rz:0;
  let old,oldN;
  for(let j=0;j<=k;j++){
   const t=Math.PI*(j/k-.5),a=j===0||j===k?0:Math.cos(t),b=Math.sin(t),row=[],rowN=[];
   for(let h=0;h<=n;h++){
    const q=h===n?0:h*6.28318530718/n,u=a*Math.cos(q),v=a*Math.sin(q);
    row.push([x+rx*u,y+ry*b,z+rz*v]);
    rowN.push(packed(u*ix,b*iy,v*iz));
    if(j&&h){
     if(j!==1)face(old[h-1],old[h],row[h],w,oldN[h-1],oldN[h],rowN[h]);
     if(j!==k)face(old[h-1],row[h],row[h-1],w,oldN[h-1],rowN[h],rowN[h-1]);
    }
   }
   old=row;oldN=rowN;
  }
 }
 // Transport a shared ring through the bends of each welded handrail.
 // Internal caps would catch light inside the elbows, so only cap the ends.
 function line(path,r,m,n=7){
  if(path.length<2)return;
  if(path.length===2){tube(path[0],path[1],r,m,n);return;}
  const w=paint(m);
  const unit=(a,b,c)=>{
   const t=1/Math.max(1e-10,Math.sqrt(a*a+b*b+c*c));
   return [a*t,b*t,c*t];
  };
  const dirs=[];
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j];
   dirs.push(unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
  }
  let u,prev;
  for(let j=0;j<path.length;j++){
   const a=dirs[Math.max(0,j-1)],b=dirs[Math.min(dirs.length-1,j)],o=path[j];
   const [x,y,z]=unit(a[0]+b[0],a[1]+b[1],a[2]+b[2]);
   if(!u)u=Math.abs(y)>.99?[1,0,0]:unit(z,0,-x);
   const dot=x*u[0]+y*u[1]+z*u[2];
   u=unit(u[0]-x*dot,u[1]-y*dot,u[2]-z*dot);
   const v=[y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];
   const ring=[];
   for(let k=0;k<n;k++){
    const t=2*Math.PI*k/n,c=Math.cos(t),s=Math.sin(t);
    const X=u[0]*c+v[0]*s,Y=u[1]*c+v[1]*s,Z=u[2]*c+v[2]*s;
    ring.push([o[0]+r*X,o[1]+r*Y,o[2]+r*Z,X,Y,Z]);
   }
   if(j)for(let k=0;k<n;k++){
    const q=(k+1)%n;
    quad(prev[k],ring[k],ring[q],prev[q],m);
   }
   if(!j||j===path.length-1){
    for(let k=1;k<n-1;k++)face(ring[0],ring[k],ring[k+1],w,0,0,0);
   }
   prev=ring;
  }
 }
 const g={tri,quad,tube,ell,box,line,solid(){},tag(j){tag=j;}};
 visit(g);quarterdeck(g);liners(g);
 g.tag(29);towelService(g);marinaLocker(g);g.tag(0);
 return i/12;
}
