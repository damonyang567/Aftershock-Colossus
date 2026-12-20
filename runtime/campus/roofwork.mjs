import {P,axes} from './mesh.mjs';
import {flags,inBlock} from './records.mjs';

// Recover convex hip edges from the triangular height field. A square
// crossing the roof would bridge courtyards on C- and H-shaped blocks.
export function crest(m,f){
 if(!f.district||!f.hips.length)return;
 const [p,t]=f.hips,edges=new Map();
 const q=i=>p[3*i+1],H=f.top+f.height+.39;
 const pt=(i,lift)=>[p[3*i],H+q(i)+lift,p[3*i+2]];
 const dark=f.id==='371'?0x495052:0x38574b;
 m.cell(f.x,f.z,2,128);m.link(f.slot+f.levels-1,flags.deck|flags.roof);
 for(let a=0;a<t.length;a+=3)for(let off=0;off<3;off++){
   const i=t[a+off],j=t[a+(off+1)%3],k=t[a+(off+2)%3];
   const key=Math.min(i,j)*65536+Math.max(i,j);
   if(!edges.has(key)){edges.set(key,k);continue;}
   if(Math.max(q(i),q(j))<.57)continue;
   const other=edges.get(key),x=p[3*i],z=p[3*i+2],dx=p[3*j]-x,dz=p[3*j+2]-z;
   const L=Math.hypot(dx,dz);if(L<.56)continue;
   const slope=u=>{
     const U=p[3*u]-x,V=p[3*u+2]-z;
     const floor=q(i)+(q(j)-q(i))*(dx*U+dz*V)/(L*L);
     return (floor-q(u))*L/Math.max(.01,Math.abs(dx*V-dz*U));
   };
   const bend=slope(k)+slope(other);
   if(bend<.333||bend>2.45)continue;
   const crown=Math.abs(q(i)-q(j))<.13;
   m.beam(pt(i,.005),pt(j,.005),crown?.295:.203,dark);
   if(crown)m.beam(pt(i,.166),pt(j,.166),.122,0x7f9880);
 }
}
// Raised heads and inspection doors on flat roofs. Rest each accessory
// entirely inside the right wing instead of over a gap between wings.
export function plant(m,f,x,z,a){
 const y=f.top+f.height+.09,axis=axes(x,z,a),clad=0x9b9a91;
 m.cell(f.x,f.z,2,139);
 m.link(f.slot+f.levels-1,flags.roof|flags.deck);
 const fits=(u,v,w,d)=>[-1,1].every(t=>[-1,1].every(s=>{
   const [X,,Z]=axis(u+s*w*.5,y,v+t*d*.5);return inBlock(f,X,Z);
 }));
 const box=(u,b,v,w,h,d,c,k=0)=>m.box(...axis(u,y+b,v),w,h,d,c,k,a,2);
 if(fits(0,0,5.31,4.63)){
   box(0,0,0,5.397,2.364,4.54,0xb89175,P.brick);
   box(0,2.344,0,5.776,.212,4.901,0xd7cbb3);
   box(-1.191,.036,2.287,1.177,2.087,.092,0x525d58);
   box(-.759,.887,2.355,.076,.18,.103,0xd9d0be);
   m.quad(axis(.116,y+.688,2.288),axis(2.092,y+.688,2.288),axis(2.092,y+1.947,2.288),axis(.116,y+1.947,2.288),0x888e86,P.reed,1.976,1.259,1.976);
 }
 for(const off of [4.35,6.55,-4.35,-6.55]){
   if(!fits(off,.328,1.966,2.68))continue;
   const v=.328;
   box(off,.018,v,1.894,.163,2.496,0x847c70);
   box(off,.194,v,1.803,1.152,2.418,clad);
   for(const s of [-1,1]){
     const z=v+s*1.215;
     m.quad(axis(off-.795,y+.327,z),axis(off+.795,y+.327,z),axis(off+.795,y+1.215,z),axis(off-.795,y+1.215,z),0x535d59,P.reed,1.59,.888,1.59);
     const d=v+s*.568,r=.49;
     m.quad(axis(off-r,y+1.353,d-r),axis(off+r,y+1.353,d-r),axis(off+r,y+1.353,d+r),axis(off-r,y+1.353,d+r),clad,P.fan);
   }
 }
}
