// Last Ride Out, retail/displayContact.js and contactRuns.js. Keep the
// original atlas indices and contiguous runs. Bounds stay local so the
// hinge and the cradle can move without a scene graph or another mesh.
import {offerAtlas} from './parcel/offerAtlas.js';
const corners=72;
export function indexedSurface(points,ids=null,stride=3){
 const count=ids?.length??Math.floor(points.length/stride);
 const parts=Math.ceil(count/corners),boxes=new Float64Array(6*(1+parts));
 boxes[0]=boxes[1]=boxes[2]=Infinity;boxes[3]=boxes[4]=boxes[5]=-Infinity;
 for(let j=0;j<parts;j++){
  const offset=6*(j+1),end=Math.min(count,(j+1)*corners);
  let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity;
  for(let i=j*corners;i<end;i++){
   const k=(ids?ids[i]:i)*stride,a=points[k],b=points[k+1],c=points[k+2];
   if(a<x)x=a;if(b<y)y=b;if(c<z)z=c;
   if(a>u)u=a;if(b>v)v=b;if(c>w)w=c;
  }
  boxes[offset]=x;boxes[offset+1]=y;boxes[offset+2]=z;
  boxes[offset+3]=u;boxes[offset+4]=v;boxes[offset+5]=w;
  if(x<boxes[0])boxes[0]=x;if(y<boxes[1])boxes[1]=y;if(z<boxes[2])boxes[2]=z;
  if(u>boxes[3])boxes[3]=u;if(v>boxes[4])boxes[4]=v;if(w>boxes[5])boxes[5]=w;
 }
 return {points,ids,stride,count,boxes};
}
const pages=new Map();
export function displayedShape(shape){
 const {start,count}=shape;
 const old=pages.get(start);if(old&&old.count===count)return old;
 const data=offerAtlas();
 const words=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4);
 const points=new Float32Array(data.buffer,data.byteOffset,109941);
 const runs=149452,deltas=247580,mask=65535,ids=new Uint16Array(count);
 for(let j=0;j<count;j++){
  const i=start+j,run=runs+2*Math.floor(i/12),k=i%12;
  const delta=k?words[deltas+11*(words[run+1]&65535)+k-1]:0;
  ids[j]=(words[run]+delta)&mask;
 }
 const out=indexedSurface(points,ids);
 pages.set(start,out);return out;
}
// Keep the donor joints.js operation order even at an exactly vertical shot
// down the seam between the two mirrored leaves. The functions never yield.
const te=new Float64Array(16);
function inverse(m){
    te.set(m);
    const n11 = te[0], n21 = te[1], n31 = te[2], n41 = te[3], n12 = te[4], n22 = te[5], n32 = te[6], n42 = te[7], n13 = te[8], n23 = te[9], n33 = te[10], n43 = te[11], n14 = te[12], n24 = te[13], n34 = te[14], n44 = te[15], t1 = n11 * n22 - n21 * n12, t2 = n11 * n32 - n31 * n12, t3 = n11 * n42 - n41 * n12, t4 = n21 * n32 - n31 * n22, t5 = n21 * n42 - n41 * n22, t6 = n31 * n42 - n41 * n32, t7 = n13 * n24 - n23 * n14, t8 = n13 * n34 - n33 * n14, t9 = n13 * n44 - n43 * n14, t10 = n23 * n34 - n33 * n24, t11 = n23 * n44 - n43 * n24, t12 = n33 * n44 - n43 * n34;
    const det = t1 * t12 - t2 * t11 + t3 * t10 + t4 * t9 - t5 * t8 + t6 * t7;
    if (det === 0) return false;
    const detInv = 1 / det;
    te[0] = (n22 * t12 - n32 * t11 + n42 * t10) * detInv;
    te[1] = (n31 * t11 - n21 * t12 - n41 * t10) * detInv;
    te[2] = (n24 * t6 - n34 * t5 + n44 * t4) * detInv;
    te[3] = (n33 * t5 - n23 * t6 - n43 * t4) * detInv;
    te[4] = (n32 * t9 - n12 * t12 - n42 * t8) * detInv;
    te[5] = (n11 * t12 - n31 * t9 + n41 * t8) * detInv;
    te[6] = (n34 * t3 - n14 * t6 - n44 * t2) * detInv;
    te[7] = (n13 * t6 - n33 * t3 + n43 * t2) * detInv;
    te[8] = (n12 * t11 - n22 * t9 + n42 * t7) * detInv;
    te[9] = (n21 * t9 - n11 * t11 - n41 * t7) * detInv;
    te[10] = (n14 * t5 - n24 * t3 + n44 * t1) * detInv;
    te[11] = (n23 * t3 - n13 * t5 - n43 * t1) * detInv;
    te[12] = (n22 * t8 - n12 * t10 - n32 * t7) * detInv;
    te[13] = (n11 * t10 - n21 * t8 + n31 * t7) * detInv;
    te[14] = (n24 * t2 - n14 * t4 - n34 * t1) * detInv;
    te[15] = (n13 * t4 - n23 * t2 + n33 * t1) * detInv;
    return true;
}
// The original station joints contain translation, orthogonal rotation,
// and scale, including a mirrored seal. Keep distances in world metres.
export function hitSurface(shape,matrix,ox,oy,oz,dx,dy,dz,range){
 if(!shape||!matrix||!(range>0))return null;
 const m=matrix.elements||matrix;
 const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],l=m[10];
 const sx=a*a+b*b+c*c,sy=d*d+e*e+f*f,sz=g*g+h*h+l*l;
 if(!(Math.min(sx,sy,sz)>1e-18))return null;
 if(!inverse(m))return null;
 const weight=1/te[15];
 const x=(te[0]*ox+te[4]*oy+te[8]*oz+te[12])*weight;
 const y=(te[1]*ox+te[5]*oy+te[9]*oz+te[13])*weight;
 const z=(te[2]*ox+te[6]*oy+te[10]*oz+te[14])*weight;
 const u=te[0]*dx+te[4]*dy+te[8]*dz,v=te[1]*dx+te[5]*dy+te[9]*dz,w=te[2]*dx+te[6]*dy+te[10]*dz;
 // Last Ride Out contactMath.js. Use the watertight projection once
 // per shot and reuse it for all triangles in surviving geometry runs.
 const absX=Math.abs(u),absY=Math.abs(v),absZ=Math.abs(w);
 const kz=absX>=absY&&absX>=absZ?0:absY>=absZ?1:2;
 const norm=1/Math.sqrt(u*u+v*v+w*w);
 const dkz=norm*(kz===0?u:kz===1?v:w);
 const kx=(kz+(dkz>=0?1:2))%3,ky=3-kx-kz;
 const shiftX=norm*(kx===0?u:kx===1?v:w)/dkz,shiftY=norm*(ky===0?u:ky===1?v:w)/dkz,factor=1/dkz;
 const originX=kx===0?x:kx===1?y:z,originY=ky===0?x:ky===1?y:z,originZ=kz===0?x:kz===1?y:z;
 // Use finite reciprocals for axial rays on a box face, including
 // the printed notices, which have zero thickness in local space.
 const ix=Math.abs(u)<1e-16?1e30:1/u,iy=Math.abs(v)<1e-16?1e30:1/v,iz=Math.abs(w)<1e-16?1e30:1/w;
 const {boxes,points:p,ids,stride,count}=shape;
 let distance=range,nx=0,ny=0,nz=0,touched=false;
 for(let j=0;j<boxes.length;j+=6){
  const x1=(boxes[j]-x)*ix,x2=(boxes[j+3]-x)*ix;
  const y1=(boxes[j+1]-y)*iy,y2=(boxes[j+4]-y)*iy;
  const z1=(boxes[j+2]-z)*iz,z2=(boxes[j+5]-z)*iz;
  if(Math.max(0,Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2))>
     Math.min(distance,Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2))+1e-7){
   if(!j)return null;continue;
  }
  if(!j)continue;
  const end=Math.min(count,j/6*corners);
  for(let k=end-(end%corners||corners);k<end;k+=3){
   const i0=(ids?ids[k]:k)*stride,i1=(ids?ids[k+1]:k+1)*stride,i2=(ids?ids[k+2]:k+2)*stride;
   const az=p[i0+kz]-originZ,bz=p[i1+kz]-originZ,cz=p[i2+kz]-originZ;
   const ax=p[i0+kx]-originX-shiftX*az,ay=p[i0+ky]-originY-shiftY*az;
   const bx=p[i1+kx]-originX-shiftX*bz,by=p[i1+ky]-originY-shiftY*bz;
   const cx=p[i2+kx]-originX-shiftX*cz,cy=p[i2+ky]-originY-shiftY*cz;
   const U=cx*by-cy*bx,V=ax*cy-ay*cx,W=bx*ay-by*ax;
   if((U<0||V<0||W<0)&&(U>0||V>0||W>0))continue;
   const det=U+V+W;
   if(!det)continue;
   const t=factor*(U*az+V*bz+W*cz)/det*norm;
   if(!(t>=.035&&t<distance))continue;
   const ex=p[i1]-p[i0],ey=p[i1+1]-p[i0+1],ez=p[i1+2]-p[i0+2];
   const fx=p[i2]-p[i0],fy=p[i2+1]-p[i0+1],fz=p[i2+2]-p[i0+2];
   touched=true;distance=t;
   nx=(ey*fz-ez*fy)/sx;ny=(ez*fx-ex*fz)/sy;nz=(ex*fy-ey*fx)/sz;
  }
 }
 if(!touched)return null;
 const U=nx*a+ny*d+nz*g,V=nx*b+ny*e+nz*h,W=nx*c+ny*f+nz*l;
 const sign=U*dx+V*dy+W*dz>0?-1:1;
 return {distance,ny:sign*V/Math.hypot(U,V,W),mat:3};
}
