import {axes,TAU,P} from './mesh.mjs';
import {tierY,flags} from './records.mjs';
export const red=0xa8543e,grey=0x9d9380,pale=0xd2c4a7,green=0x3a6255;
export function craft(m,f,a,letters){
 const pt=axes(f.x,f.z,a),y=f.top;
 const pos=(u,h,v)=>pt(u,h+y,v);
 const side=(dir,j=0)=>m.link(f.slot+Math.min(f.levels-1,j),1<<dir);
 const cap=()=>m.link(f.slot+f.levels-1,flags.roof|flags.deck);
 const deck=(j)=>m.link(f.slot+Math.min(f.levels-1,j),flags.deck);
 function box(x,b,z,w,h,d,col,k=0,t=0,closed=2){
   const o=pos(x,b,z);m.box(o[0],o[1],o[2],w,h,d,col,k,a+t,closed);
 }
 function post(x,b,z,r,h,col,k=0,n=10,R=r){
   const o=pos(x,b,z);m.frustum(o[0],o[1],o[2],r,R,h,col,k,n,a+Math.PI/n,1);
 }
 function lintel(x,b,z,w,h,d,c,t=0){box(x,b,z,w,h,d,c,0,t);}
 function hip(x,b,z,w,d,h,r,col=green,spin=0,lip=.166){
   const o=pos(x,b,z);m.tile(o[0],o[2],a+spin,o[1],w,d,h,r,col,P.roof,lip);
   box(x,b-.23,z,w,.24,d,0x70604b,0,spin);
   box(x,b-.076,z,w+.09,.137,d+.09,col,0,spin);
   const span=Math.max(w,d)-2*r;
   if(span>.08)box(x,b+h-.048,z,span+.32,.26,.38,0x4e6753,0,spin+(w>d?0:Math.PI*.5));
 }
 function band(x,b,z,width,height,col,k=0,t=0,u=1,v=1){
   const X=width*.5,c=Math.cos(t)*X,s=Math.sin(t)*X;
   m.quad(pos(x-c,b,z-s),pos(x+c,b,z+s),pos(x+c,b+height,z+s),pos(x-c,b+height,z-s),col,k,u,v,x+z);
 }
 function tag(x,b,z,w,h,text,scheme=0,t=0){
   const c=Math.cos(t)*w*.5,s=Math.sin(t)*w*.5;
   letters.plate(m,pos(x-c,b,z-s),pos(x+c,b,z+s),pos(x+c,b+h,z+s),pos(x-c,b+h,z-s),text,scheme);
 }
 function arch(x,b,z,w,h,col=0x253238,trim=pale,t=0,hood=.22,n=12,rect=false){
   const c=Math.cos(t),s=Math.sin(t);
   const p=(u,h,v=0)=>pos(x+u*c-v*s,h+b,z+u*s+v*c);
   const r=w*.5,a=rect?0:Math.min(r,h*.34),top=h-a;
   m.quad(p(-r,0),p(r,0),p(r,top),p(-r,top),col,P.glass,w,top);
   for(const j of [-1,1]){
     const lo=r*j;
     m.quad(p(lo,-.04),p(lo+j*hood,-.04),p(lo+j*hood,top),p(lo,top),trim,P.render);
     m.beam(p(lo,0,-.035),p(lo,top,-.035),.091,0x332d24);
   }
   for(let i=0;i<n&&!rect;i++){
     const left=TAU*i/(n*2),right=TAU*(i+1)/(n*2);
     const arc=(t,u)=>p((r+u)*Math.cos(t),top+(a+u)*Math.sin(t));
     m.tri(p(0,top),arc(left,0),arc(right,0),col);
     m.quad(arc(left,0),arc(right,0),arc(right,hood),arc(left,hood),i%2?trim:0xc1a27b);
     if(i%3===0)m.beam(p(0,top,-.04),arc(left,0),.05,0x453620);
   }
   if(rect)m.quad(p(-r-hood,h),p(r+hood,h),p(r+hood,h+hood),p(-r-hood,h+hood),trim);
   m.beam(p(-r-hood,0,-.02),p(r+hood,0,-.02),.15,trim);
   m.beam(p(0,0,-.062),p(0,top,-.062),.068,0x251e1a);
   m.beam(p(-r,top,-.062),p(r,top,-.062),.085,0x241c15);
   m.beam(p(-r,top*.52,-.062),p(r,top*.52,-.062),.048,0x302e28);
 }
 function stairs(x,z,w,n,rise=.17,step=.38,direction=1){
   m.link(f.slot,flags.detail);
   for(let i=0;i<n;i++)box(x,-.115,z+i*step*direction,w,(i+1)*rise+.117,step+.012,0xada494,P.deck,0,true);
   const lo=z-.26*direction,hi=z+(n-.5)*step*direction;
   for(const sign of [-1,1]){
     const k=x+sign*(w*.5+.17);
     m.beam(pos(k,.28,lo),pos(k,rise*n+.29,hi),.47,pale);
     for(let j=0;j<3;j++){
       const r=j*.5;
       box(k,r*n*rise,lo+(hi-lo)*r,.56,.84,.56,grey);
       box(k,r*n*rise+.84,lo+(hi-lo)*r,.63,.096,.63,pale);
     }
   }
 }
 // Oriented exterior per storey. Number of bays is proportional to edge length.
 function wrap(x,z,w,d,b,h,col,k,dx=3.6,dy=3.78,start=0,t=0){
   const c=Math.cos(t),s=Math.sin(t);
   const p=(u,y,v)=>pos(x+u*c-v*s,y,z+u*s+v*c);
   const W=w/2,V=d/2,H=b+h,A=[[-W,-V],[W,-V],[W,V],[-W,V]];
   for(let dir=0;dir<4;dir++){
     const [u,v]=A[dir],[r,g]=A[(dir+1)%4];
     let j=0;
     for(let at=b;at<H-.001;at+=dy){
       const top=Math.min(H,at+dy),level=Math.min(start+j,f.levels-1);
       side([2,1,0,3][dir],level);
       const n=Math.max(1,Math.round((dir%2?d:w)/dx));
       m.quad(p(u,at,v),p(r,at,g),p(r,top,g),p(u,top,v),col,k,n,(top-at)/dy,x+z+dir*4,0,j);
       j++;
     }
   }
 }
 return {m,f,a,pos,side,cap,deck,box,post,hip,band,lintel,tag,arch,stairs,wrap};
}
