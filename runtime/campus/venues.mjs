import {P,TAU} from './mesh.mjs';
import {craft,grey,pale,red,green} from './masonry.mjs';
import {arenaEntries} from './steps.mjs';

export const stadiumPaint={wall:0x994735,roof:0x395d4d,upper:0x37564a,split:6.2};
// Square main hall. The single uninterrupted field is wrapped in brick
// ribs, a stone terrace and two layers of green roof on a clerestory.
export function stadium(m,f,sign){
 const {side,cap,hip,wrap,box,pos,arch,tag,stairs,band}=craft(m,f,.096,sign);
 const red=stadiumPaint.wall,stone=0xd2c7ad,flights=arenaEntries(f);
 wrap(0,0,89.3,99.22,-4.35,7.26,stone,P.render,3,7.26);
 wrap(0,0,89.6,99.58,2.85,18.44,red,P.brick,3,18.44);
 for(let i=0;i<4;i++){
   const a=i*TAU/4,si=Math.sin(a),co=Math.cos(a);
   const sideNum=[2,1,0,3][i];
   side(sideNum);
   const span=i%2?49.8:44.8,d=i%2?44.97:49.98;
   const bay=(x,y,z)=>[x*co-z*si,y,x*si+z*co];
   const cub=(x,b,z,w,h,D,c,k)=>box(...bay(x,b,z),w,h,D,c,k,a);
   cub(0,1.48,-d-1,span*2+1.03,1.53,3.48,0xdcceb2);
   cub(0,2.94,-d,2*span+.46,.39,2.4,stone);
   cub(0,18.56,-d,span*2+.33,1.76,1.05,0x463e34);
   for(let u=-span+.9;u<span;u+=2.11)cub(u,18.58,-d-.58,.58,1.79,.77,stone);
   const n=i%2?18:16;
   for(let j=0;j<n;j++){
      const x=(j-(n-1)*.5)*(span*2-3.7)/n;
      if(Math.abs(x)<9.25)continue;
      cub(x-1.89,2.87,-d-.11,.95,16.7,1.,red,P.brick);
      arch(...bay(x,3.1,-d-.39),2.21,14.31,0x22373d,0x8e392d,a,.26,8);
      for(const y of [5.52,10.55,14.05])cub(x,y,-d-.57,2.18,.083,.1,0x161c1e);
      cub(x,-1.38,-d,1.88,2.32,.35,0x354348);
   }
   cub(0,2.99,-d-.26,18.77,15.86,1.056,red,P.brick);
   cub(0,2.43,-d-.851,12.11,10.2,.62,pale);
   for(const u of [-3.57,0,3.57]){
     const [X,_,Z]=bay(u,0,-d-1.217);
     band(X,2.87,Z,3.38,9.28,0x223944,P.glass,a,2.56,5.2);
   }
   for(const side of [-1,1]){
     const pillar=side*6.911;
     for(let j=0;j<3;j++)cub(pillar,.18+j*.48,-d-.93,1.364-j*.118,.481,.883,stone);
     cub(pillar,3.137,-d-.98,.763,11.516,.873,red,P.brick);
     for(const h of [3.526,12.401,14.201])cub(pillar,h,-d-.946,1.17,.246,1.19,stone);
     for(const k of [-1,1]){
       const x=side*(3.594+1.024*k);
       cub(x,3.01,-d-1.245,.122,9.117,.154,0x624432);
       cub(x-.15*k,3.727,-d-1.328,.063,.922,.118,0xb39c72);
     }
   }
   cub(0,6.351,-d-1.249,12.33,.218,.262,0xa4987f);
   cub(0,12.536,-d-1.089,14.218,.338,.598,0xcdad8d);
   for(let i=-9;i<=9;i++){
     cub(i*.824,17.792,-d-.84,.46,.561,1.03,0xbd845c,P.brick);
     m.beam(pos(...bay(i*.824,17.86,-d-.91)),pos(...bay(i*.824,18.593,-d-2.143)),.179,0x764230);
   }
   const [X,_,Z]=bay(0,0,-d-.973);
   tag(X,13.9,Z,7.48,2.5,'体育馆',3,a+Math.PI);
   const [,,start,width,total,riser,tread,,,bottom]=flights[i];
   for(let j=0;j<total;j++)cub(0,bottom-.37,start+j*tread,width,.37+(j+1)*riser,tread+.028,0xb6aa91,P.deck);
   cub(0,2.531,-d-1.364,17.30,.38,.79,pale);
   for(const u of [-8.71,-2.66,2.66,8.71]){
     const post=(h,w)=>pos(...bay(u,h,w));
     m.beam(post(bottom+1.1,start),post(3.86,-d-1.79),.081,grey);
     for(let j=0;j<total;j+=5){
       const v=start+j*tread,h=bottom+j*riser;
       m.beam(post(h,v),post(h+1.11,v),.062,grey);
     }
   }
   for(const u of [-9.3,9.3])cub(u,1.96,-d-1.46,.50,11.6,1.9,0xad8c69);
 }
 cap();
 box(0,19.82,0,96.8,.963,106.3,0xd2c8b9);
 hip(0,20.81,0,99,109,4.65,12.11,stadiumPaint.roof,0,.379);
 box(0,25.26,0,75.87,2.43,85.7,0x1c2b31,P.glass);
 for(let i=-35;i<=36;i+=2.21)for(const s of [-1,1])box(i,25.39,s*42.96,.22,2,.22,pale);
 box(0,27.29,0,80.3,.91,90.7,0xd5cebb);
 hip(0,28.2,0,81.9,92.18,5.8,26.69,stadiumPaint.upper,0,.45);
 box(0,33.97,0,27,.16,36,0x899893,P.glass);
 for(let j=-6;j<=6;j++)box(j*2.235,34.131,0,.128,.14,36.461,0xb4beb4);
 for(let j=-8;j<=8;j++)box(0,34.129,j*2.251,27.18,.143,.135,0x808f89);
 for(const t of [-1,1]){
   for(let j=-18;j<=18;j++){
     box(37.994*t,25.292,j*2.269,.283,2.2,.209,pale);
     m.beam(pos(j*2.191,24.968,43.36*t),pos(j*2.191,25.482,42.906*t),.138,stone);
   }
   for(const z of [-1,1]){
     const x=47.51*t,v=53.15*z;
     box(x,19.518,v,1.512,1.387,1.518,0xcec7b0);
     m.beam(pos(x*.945,19.317,v*.941),pos(x,20.784,v),.537,red);
   }
 }
}
export function refectory(m,f,sign){
 const {pos,side,deck,cap,tag,arch,box,hip,band}=craft(m,f,0,sign);
 const p=f.rings[0];
 const doorIndex=f.id==='359'?1:0;
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,A=p[i],Z=p[i+1],dx=p[j]-A,dz=p[j+1]-Z;
   const a=Math.atan2(dz,dx),w=Math.hypot(dx,dz),dir=Math.abs(dx)>Math.abs(dz)?dx>0?2:0:dz>0?1:3;
   if(w<3.49)continue;
   const base=(u,v)=>[A+u*Math.cos(a)+v*Math.sin(a)-f.x,Z+u*Math.sin(a)-v*Math.cos(a)-f.z];
   function beam(x,y,k,W,H,D,color,kind=0){
     const [u,v]=base(x,k);box(u,y,v,W,H,D,color,kind,a);
   }
   function panel(y,h,col,phase=0,k=0){
      const [u,v]=base(w*.5,.392);
      side(dir,phase);
      band(u,y,v,w+.02,h,col,k,a,Math.floor(w/3.18),1);
   }
   if(f.id==='359'){
     const n=Math.max(1,Math.round(w/4.59));
     const r=w/n;
     side(dir);
     panel(-.34,4.32,0xd4c6b2);
     for(let s=1;s<=3;s++)panel(s*f.rise-.3,f.rise+.33,0x994732,s,1);
     for(let y of [4.06,16.66,20.69]){
       deck(Math.round(y/f.rise)-1);
       beam(w/2,y-.07,.68,w+.12,.35,1.49,0xe3dbc3);
       beam(w/2,y+.24,.59,w+.18,.536,1.51,0x356548,P.roof);
     }
     for(let q=0;q<n;q++){
       const [x,z]=base(r*(q+.5),.475);
       side(dir,0);
       band(x,.077,z,Math.min(3.98,r-.52),3.58,0x213a40,P.glass,a,4.59,2.93);
       if(w>5.2){
         m.link(f.slot+1,1<<dir);
         const width=r*.659;
         arch(x,4.81,z,width,10.82,0x29434c,0xd4895e,a,.169,9);
         for(const y of [8.25,12.31])beam((q+.5)*r,y,.555,width,.16,.23,0x302a21);
         for(const sideX of [-1,1]){
           beam((q+.5)*r+sideX*(width*.5+.33),4.68,.623,.312,11.83,.446,0x914635,P.brick);
         }
       }
     }

   }else if(f.id==='109'&&dir===3&&w>8.3){
     for(let j=0;j<3;j++){
       panel(j*f.rise,f.rise,0x894535,j,1);
       side(3,j);
       const [x,z]=base(w*.5,.56);
       band(x,j*f.rise+.23,z,w-.71,2.18,0x2c373c,P.glass,a,w*.69,1.7);
     }

   }
 }
 if(f.id==='359'){
   cap();
   for(let j=0;j<2;j++){
     const h=f.height+.25+j*.71;
     box(0,h,-4,39-j*5,.663,25-j*3,0x44684b);
   }
   box(0,f.height+1.68,-4,32,.179,18,0x38545e,P.glass);
   for(let u=-16;u<=16;u+=2.69)box(u,f.height+1.87,-4,.14,.16,18.34,pale);
 }
}
