// Local walking queries in game metres. Use the immutable packed body
// spans and the interpolated matrices the renderer reads this frame.
// Never treat a body's bounding sphere as an actual floor or wall.
import {decodeRun,U} from '../../aftershock-src/solid/runs.js';
import {plant} from '../../aftershock-src/solid/matter.js';
import {heightOf} from '../colossus/districtGrains.mjs';

const spanCache=new WeakMap();
function shapes(raw){
 if(spanCache.has(raw))return spanCache.get(raw);
 // Centre and half sizes in the original (pre-rotation) campus space.
 const list=new Float32Array(raw.length/4*7);
 let n=0;
 for(let k=0;k<raw.length;k+=4){
   const a=decodeRun(raw,k);
   if(!a[6]||plant(a[6]))continue;
   const u=a[3]-a[0],v=a[4]-a[1],w=a[5]-a[2];
   if(u*v*w<42||Math.max(u,v,w)<4)continue;
   list[n++]=(a[0]+a[3])/U;list[n++]=(a[1]+a[4])/U;list[n++]=(a[2]+a[5])/U;
   list[n++]=u/U;list[n++]=v/U;list[n++]=w/U;list[n++]=a[6];
 }
 const view=list.subarray(0,n);
 spanCache.set(raw,view);return view;
}
// Clip a vertical query against the three rotated faces. The player has
// a circular horizontal footprint. The three projected edge normals
// additionally exclude empty wedges near the ends of a tilted slab.
function clip(p,dx,dz,r,result){
 const M=p.m;
 let lo=-p.ry,hi=p.ry;
 for(let j=0;j<3;j++){
   const k=j*4+p.k,a=M[k],b=M[k+1],c=M[k+2];
   const flat=p.flat[j];
   if(Math.abs(dx*c-dz*a)>p.side[j]+r*flat)return false;
   const d=a*dx+c*dz,s=p.h[j]+r*flat;
   if(Math.abs(b)<1e-7){if(Math.abs(d)>s)return false;continue;}
   const top=(s-d)/b,bottom=(-s-d)/b;
   lo=Math.max(lo,Math.min(top,bottom));hi=Math.min(hi,Math.max(top,bottom));
   if(hi<lo)return false;
 }
 result[1]=(lo+p.y)*U;result[4]=(hi+p.y)*U;result[6]=p.mat;
 return true;
}
function axis(M,k,u,v,w){
 return Math.abs(M[k])*u+Math.abs(M[k+4])*v+Math.abs(M[k+8])*w;
}
function empty(){
 return {m:null,k:0,x:0,y:0,z:0,rx:0,ry:0,rz:0,h:[0,0,0],flat:[0,0,0],side:[0,0,0],mat:0,id:0};
}

export class LooseGround{
 constructor(s,stage){
   this.s=s;this.stage=stage;this.list=[];this.used=0;this.shelves=null;
   this.scratch=[0,0,0,0,0,0,0,1];
 }
 // A short walk needs only the columns around this frame's step.
 // Reverting from a giant also looks in a wider disk for a clear spot.
 locate(x,y,z,radius=2,below=4,above=5){
   this.used=0;
   const {parts,bounds}=this.s,{poses:M,deposits:bed}=this.stage;
   this.shelves=bed?.last?.length&&bed.piles.wide===2?bed.piles:null;
   if(!parts?.size||!M||!bounds)return this;
   const centreY=y+(above-below)*.5,hy=(above+below)*.5;
   for(const {id,raw} of parts.values()){
     const n=id*4,k=n*4,rad=2*bounds[n+3];
     if(!(rad>.065)||!raw?.length||k+14>=M.length)continue;
     const ax=bounds[n]*2-x,az=bounds[n+2]*2-z;
     if(ax*ax+az*az>(rad+radius)**2||Math.abs(bounds[n+1]*2-centreY)>rad+hy)continue;
     const tx=2*M[k+12],ty=2*M[k+13],tz=2*M[k+14];
     const A=x-tx,B=centreY-ty,C=z-tz;
     // Inverse-rotate a conservative box around the requested volume.
     const px=A*M[k]+B*M[k+1]+C*M[k+2],py=A*M[k+4]+B*M[k+5]+C*M[k+6],pz=A*M[k+8]+B*M[k+9]+C*M[k+10];
     const du=(Math.abs(M[k])+Math.abs(M[k+2]))*radius+Math.abs(M[k+1])*hy;
     const dv=(Math.abs(M[k+4])+Math.abs(M[k+6]))*radius+Math.abs(M[k+5])*hy;
     const dw=(Math.abs(M[k+8])+Math.abs(M[k+10]))*radius+Math.abs(M[k+9])*hy;
     const a=shapes(raw);
     for(let i=0;i<a.length;i+=7){
       const X=a[i],Y=a[i+1],Z=a[i+2],u=a[i+3],v=a[i+4],w=a[i+5];
       if(Math.abs(X-px)>du+u||Math.abs(Y-py)>dv+v||Math.abs(Z-pz)>dw+w)continue;
       const cx=X*M[k]+Y*M[k+4]+Z*M[k+8]+tx,rx=axis(M,k,u,v,w);
       if(Math.abs(cx-x)>radius+rx)continue;
       const cz=X*M[k+2]+Y*M[k+6]+Z*M[k+10]+tz,rz=axis(M,k+2,u,v,w);
       if(Math.abs(cz-z)>radius+rz)continue;
       const cy=X*M[k+1]+Y*M[k+5]+Z*M[k+9]+ty,ry=axis(M,k+1,u,v,w);
       if(Math.abs(cy-centreY)>hy+ry)continue;
       const p=this.list[this.used]??=empty();this.used++;
       p.x=cx;p.y=cy;p.z=cz;p.rx=rx;p.ry=ry;p.rz=rz;p.id=id;
       p.m=M;p.k=k;p.h[0]=u;p.h[1]=v;p.h[2]=w;p.mat=a[i+6];
       for(let j=0;j<3;j++){
         const m=k+4*j,t=M[m],q=M[m+2];
         p.flat[j]=Math.sqrt(t*t+q*q);
         p.side[j]=Math.abs(M[k]*q-M[k+2]*t)*u+Math.abs(M[k+4]*q-M[k+6]*t)*v+Math.abs(M[k+8]*q-M[k+10]*t)*w;
       }
     }
   }
   return this;
 }
 // One ephemeral array per query context. Only lower/upper surfaces and
 // material are read. Dust thinner than six centimetres has no step.
 survey(x,z,r,low,high,read){
   const a=this.scratch;
   for(let i=0;i<this.used;i++){
     const p=this.list[i],dx=x-p.x,dz=z-p.z;
     if(Math.abs(dx)>r+p.rx||Math.abs(dz)>r+p.rz||p.y+p.ry<low||p.y-p.ry>high)continue;
     if(!clip(p,dx,dz,r,a)||a[1]>high*U||a[4]<low*U)continue;
     if(read(a,p.id)===false)return false;
   }
   const pile=this.shelves;
   if(pile){
     if(pile.pending)pile.rebuild(pile.pending);
     const {links,data}=pile;
     for(let i=Math.floor(2*(x-r));i<=2*(x+r);i++)for(let j=Math.floor(2*(z-r));j<=2*(z+r);j++){
       const dx=Math.max(0,Math.abs(i*.5+.25-x)-.25),dz=Math.max(0,Math.abs(j*.5+.25-z)-.25);
       if(dx*dx+dz*dz>r*r)continue;
       for(let c=pile.address(i,j);c;c=links[c]){
         const k=3*c-3,t=data[k+1],y=2*heightOf(t),top=2*heightOf(t>>>16);
         if(top-y<.06||top<low||y>high)continue;
         a[1]=y*U;a[4]=top*U;a[6]=(data[k]>>>20)&63;
         if(read(a,-1)===false)return false;
       }
     }
   }
   return true;
 }
 free(x,z,r,low,high){return this.survey(x,z,r,low,high,()=>false);}
}
