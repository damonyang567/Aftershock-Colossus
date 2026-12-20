// Street elevations use the surveyed ring. Coordinates here are viewed
// from the street: +u right, +v outward. Always link details to one
// physical floor, never to the global decorative slot.
import {P} from './mesh.mjs';
import {flags,tierY} from './records.mjs';
export const cream=0xd1ba93, stone=0xb6ab94, timber=0x493326, clay=0xad5b3e, iron=0x374342;
export function frontage(m,f,edge,sign){
 const {wide,side,at,angle}=edge,r=wide/2,spin=angle+Math.PI;
 const p=(u,y,z=0)=>at(r-u,y,z);
 const wall=(j=0)=>m.link(f.slot+Math.min(f.levels-1,Math.max(0,Math.floor(j))),1<<side);
 const roof=()=>m.link(f.slot+f.levels-1,flags.deck|flags.roof);
 const rect=(x,y,z,w,h,color,k=0,s=w,t=h,seed=0)=>{
  const a=x-w*.5,b=x+w*.5;
  m.quad(p(a,y,z),p(b,y,z),p(b,y+h,z),p(a,y+h,z),color,k,s,t,seed);
 };
 const plaque=(word,x,y,z,w,h,kind=2)=>{
  const a=x-w*.5,b=x+w*.5;
  sign.plate(m,p(a,y,z),p(b,y,z),p(b,y+h,z),p(a,y+h,z),word,kind);
 };
 const box=(x,y,z,w,h,d,color,k=0)=>{
  const a=p(x,y,z);m.box(a[0],a[1],a[2],w,h,d,color,k,spin,2);
 };
 const beam=(a,b,s,c,k=0)=>m.beam(p(...a),p(...b),s,c,k);
 const drum=(x,y,z,r,h,c,N=8,R=r)=>{const a=p(x,y,z);m.frustum(a[0],a[1],a[2],r,R,h,c,0,N,spin+Math.PI/N,1);};
 // Slim protrusions fused to a wall need no back. A second face gives
 // the frame depth in profile without covering the window with a box.
 function lip(x,y,z,w,h,d,c,k=0,ends=false){
   const a=x-w*.5,b=x+w*.5;
   rect(x,y,z,w,h,c,k);
   const Y=y+h;
   m.quad(p(a,Y,z),p(b,Y,z),p(b,Y,z-d),p(a,Y,z-d),c);
   if(ends){
    for(const u of [a,b])m.quad(p(u,y,z-d),p(u,y,z),p(u,Y,z),p(u,Y,z-d),c);
    m.quad(p(a,y,z),p(b,y,z),p(b,y,z-d),p(a,y,z-d),c);
   }
 }
 function hood(x,y,z,w,d,h,col,fascia=timber){
   const pt=p(x,y,z);m.tile(pt[0],pt[2],spin,pt[1],w,d,h,Math.min(.49*d,.47*w),col,P.roof,.117);
   box(x,y-.19,z,w,.204,d,fascia);
   box(x,y-.036,z,w+.14,.096,d+.14,col);
   const length=w-d*.98;
   if(length>.12)box(x,y+h-.074,z,length+.29,.199,.21,col);
 }
 function flight(w,n,rise,run,landing=.58,offset=0,rail=true){
   m.link(f.slot,flags.detail);
   const z=landing+run*n;
   for(let j=0;j<n;j++)box(offset,-.12,z-run*(j+.5),w,.12+rise*(j+1),run+.005,stone,P.deck);
   box(offset,-.1,landing*.5,w,n*rise+.101,landing+.01,stone,P.deck);
   if(rail)for(const side of [-1,1]){
    const x=offset+side*(w*.5+.087);
    beam([x,.21,z],[x,rise*n+.257,landing],.294,cream);
    for(const [y,q] of [[.11,z],[rise*n,landing]]){
     box(x,y-.12,q,.42,.55,.42,stone);box(x,y+.412,q,.49,.086,.49,cream);
    }
   }
   wall();
 }
 function arch(x,y,z,width,rise,border,c,depth=.16,n=14,keystone=true){
   const point=(i,g,d=0)=>p(x+Math.cos(Math.PI*i/n)*(width/2+g),y+Math.sin(Math.PI*i/n)*(rise+g),z-d);
   for(let i=0;i<n;i++){
    const a=point(i,0),b=point(i+1,0),a1=point(i,border),b1=point(i+1,border);
    m.quad(a,b,b1,a1,i%2?c:0xbd875c);
    m.quad(a,b,point(i+1,0,depth),point(i,0,depth),0x784632);
   }
   if(keystone)box(x,y+rise-.04,z,.24,border+.149,.135,cream);
 }
 return {p,r,f,m,spin,wall,roof,rect,plaque,box,beam,drum,lip,hood,flight,arch,side};
}
export function frontOf(edges,dir,minimum=4){
 let best=null,score=0;
 for(const e of edges){
   if(!e.outside||e.wide<minimum)continue;
   const value=e.wide*(dir===e.side?12:1);
   if(value>score){score=value;best=e;}
 }
 return best;
}
export function floors(F,fn){
 for(let level=0;level<F.f.floors;level++){
   const j=Math.floor(level/F.f.step),y=level*F.f.rise;
   F.wall(j);fn(y,Math.min(y+F.f.rise,tierY(F.f,j+1)),level);
 }
}
export function sides(f){
 const all=[];
 for(const ring of f.rings){
   for(let i=0;i<ring.length;i+=2){
     const j=(i+2)%ring.length;
     const x=ring[i],z=ring[i+1],u=ring[j]-x,v=ring[j+1]-z;
     const wide=Math.hypot(u,v);if(wide<.08)continue;
     // Shapely exterior rings are positive in x,z. Outward normal is (v,-u).
     const side=Math.abs(u)>Math.abs(v)?u>0?2:0:v>0?1:3;
     const angle=Math.atan2(v,u),nx=v/wide,nz=-u/wide;
     const at=(dx,y,h=0)=>[x+dx*u/wide+nx*h,f.top+y,z+dx*v/wide+nz*h];
     all.push({wide,side,at,angle,outside:ring===f.rings[0]});
   }
 }
 return all;
}
