import {monument} from './monument.mjs';
import {P,TAU} from './mesh.mjs';
import {gateSet} from './colonnade.mjs';
import {craft,grey,pale,green} from './masonry.mjs';
const cream=0xe1d5bd,blue=0x354b61;
function gates(q,cols){
 const {m,f,cap,pos,lintel,tag,box,post}=q;
 const north=f.id==='PAI';
 const h=north?12.61:7.71;
 for(let i=0;i<cols.length;i++){
   const [x,z,r]=cols[i],tall=Math.abs(x)<(north?4:3);
   const top=north?(tall?13.42:Math.abs(x)<9?12.43:11.36):(tall?7.75:5.13);
   m.link(f.collar+i,1);
   const w=2.17*r;
   box(x,-.08,z,w,top+.12,w,north?cream:0xc7b797);
   box(x,-.05,z,w*1.7,1.46,w*1.62,grey);
   for(const [y,mul] of [[.28,1.96],[1.39,1.89],[1.64,1.58],[2,1.31],[top-1.68,1.21],[top-.21,1.48]]){
      box(x,y,z,mul*w,.185,mul*w,0xd1c5aa);
   }
   if(north){
     box(x,top,z,w*1.19,.38,w*1.19,pale);
     post(x,top+.37,z,.584,.405,cream,0,8,.35);
     post(x,top+.79,z,.344,.36,cream,0,8,.063);
     for(const dir of [-1,1]){
       box(x,3.18,z+dir*w*.511,w*.69,4.74,.066,0xcbbb9f);
       box(x,3.29,z+dir*w*.546,w*.53,4.5,.048,cream);
       for(const dx of [-.295,.295]){
         box(x+dx*w,3.159,z+dir*w*.58,.061,4.807,.061,0xe4d5ba);
       }
       for(const j of [2.186,2.328,7.939,8.123])box(x,j,z+dir*w*.54,w*.729,.069,.083,pale);
     }
   }else{
     for(const dir of [-1,1]){
       box(x,.13,dir*.85,.46,.74,1.02,grey);
       box(x,2.212,dir*w*.529,w*.756,1.324,.081,0x8d8473);
       box(x,2.282,dir*w*.593,w*.659,1.186,.053,pale);
       m.beam(pos(x,1.69,dir*.3),pos(x,.69,dir*1.38),.37,0xaa9f8d);
     }
   }
 }
 cap();
 if(north){
  for(const z of [-2.48,2.48]){
   for(const sign of [-1,1]){
     box(sign*8.09,8.43,z,10.2,2.45,1.014,cream);
     for(const j of [8.39,8.78,10.87,11.06])box(sign*8.21,j,z,10.22,.16,1.37,pale);
     box(sign*5.87,11.08,z,5.11,.57,1.05,cream);
     for(const x of [5.87,10.81]){
       box(sign*x,9.12,z,3.45,1.3,1.09,0xccbfa8);
       box(sign*x,9.24,z,3.31,1.1,1.17,0xe4dbc6);
       for(let j=-2;j<=2;j++){
        const dx=sign*x+.593*j,u=z+Math.sign(z)*.611;
        m.quad(pos(dx-.227,9.82,u),pos(dx,9.48,u),pos(dx+.227,9.82,u),pos(dx,10.16,u),0xb2a48c);
        m.quad(pos(dx-.147,9.82,u*1.004),pos(dx,9.621,u*1.004),pos(dx+.147,9.82,u*1.004),pos(dx,10.019,u*1.004),cream);
       }
     }
   }
   box(0,9.25,z,6.59,2.83,1.34,cream);
   for(const j of [9.24,9.46,11.83,12.07])box(0,j,z,6.57,.16,1.55,pale);
  }
  for(const x of [-13.18,-8.28,-3.42,3.42,8.28,13.18])box(x,9.55,0,.95,1.31,5.33,pale);
  tag(0,9.82,-3.29,5.68,1.74,'国立中山大学',1,Math.PI);
  tag(0,9.82,3.29,5.68,1.74,'格致诚正修齐治平',1);
 }else{
   const tan=0xd4c7ae,base=0xaca18b;
   box(0,3.72,0,11.44,.65,.717,tan);
   box(0,4.9,0,5.36,1.69,.82,tan);
   for(const sx of [-4.14,4.14])box(sx,4.36,0,2.63,.86,.59,base);
   for(const [x,y,w] of [[-4,5.37,3.98],[4,5.37,3.98],[-2.72,6.52,1.55],[2.72,6.52,1.55],[0,7.83,6.14]]){
     for(let j=0;j<3;j++)box(x,y+j*.143,0,w+.21*j,.152,1.33+j*.37,tan);
     box(x,y+.465,0,w+.96,.14,2.46,base);
     for(let i=-w*.5;i<w*.5;i+=.357)box(x+i,y-.24,0,.18,.24,1.46,base);
   }
   box(0,6.43,0,5.48,1.34,.68,tan);
   tag(0,5.23,-.442,3.32,.989,'乙丑进士',0,Math.PI);
   tag(0,5.23,.442,3.32,.989,'乙丑进士',0);
 }
}
function pavilion(q,cols){
 const {m,f,pos,box,post,cap,tag,stairs}=q;
 const main=f.id==='XT',height=f.height,R=main?7.41:6.1;
 for(let i=0;i<cols.length;i++){
   const [x,z]=cols[i];
   m.link(f.collar+i,1);
   post(x,0,z,.5,1.39,grey,0,8);
   post(x,1.32,z,.394,height-1.61,main?0xa0382b:0x775331,0,14);
   post(x,height-.86,z,.47,.56,0x7e3826,0,8,.573);
   for(const [y,w] of [[height-.74,.665],[height-.44,1.12],[height-.31,1.54]]){
     box(x,y,z,w,.135,w,0x85412e,0,i*TAU/8);
   }
 }
 m.link(f.slot,64);
 post(0,0,0,main?13.1:8.85,1.08,0xbdaf95,0,48);
 post(0,1.078,0,main?13.16:9,.105,0xded1b0,P.deck,48);
 if(main){
   for(const side of [-1,1])stairs(0,15.76*side,3.38,7,.17,.43,-side);
   const at=(a,y)=>pos(Math.sin(a)*12.78,y,Math.cos(a)*12.78);
   for(let i=0;i<48;i++){
     const angle=i*TAU/48;
     if(Math.abs(Math.sin(angle))<.14)continue;
     const A=at(angle,2.08),B=at(angle+TAU/48,2.08);
     if(Math.abs(Math.sin(angle+TAU/48))>.14){
       m.beam(A,B,.18,cream);
       m.beam(at(angle,1.44),at(angle+TAU/48,1.44),.21,pale);
       m.beam(at(angle+TAU/96,1.45),at(angle+TAU/96,2.07),.102,pale);
     }
     post(12.78*Math.sin(angle),1.12,12.78*Math.cos(angle),.223,1.22,pale,0,6);
     post(12.78*Math.sin(angle),2.31,12.78*Math.cos(angle),.24,.239,cream,0,8,.11);
   }
 }
 cap();
 for(let k=0;k<8;k++){
   const a=k*TAU/8+Math.PI/8,b=a+TAU/8;
   const pt=(angle,r,h)=>pos(Math.sin(angle)*r,h,Math.cos(angle)*r);
   const rise=main?4.32:3.44;
   const radial=(u,v)=>{
     const r=R*(1.-.962*v);
     const y=height+.12+rise*(.28*v+.72*v*v)+.58*(1-v)*(2*u-1)**4;
     const A=pt(a,r,y),B=pt(b,r,y);
     return A.map((n,i)=>n+u*(B[i]-n));
   };
   for(let i=0;i<6;i++)for(let j=0;j<5;j++){
     const u=i/6,v=j/5;
     m.quad(radial(u,v),radial(u+1/6,v),radial(u+1/6,v+.2),radial(u,v+.2),
       main?0x584373:green,P.roof,1.02,1.62,1);
     if(!i)m.beam(radial(0,v),radial(0,v+.2),.25,0x536f81);
     if(!j){
       m.beam(radial(u,0),radial(u+1/6,0),.21,main?0x453856:0x624b68);
       for(const l of [.037,.117]){
         const [x,Y,z]=radial(u+l,0);
         m.frustum(x,Y-.191,z,.075,.114,.167,0x725383,0,8,0,1);
       }
     }
   }
   m.beam(pt(a,R*.78,height-.32),pt(b,R*.78,height-.32),.51,0x763d31);
   const span=main?5.292:4.318;
   m.quad(pt(a,span,height-1.014),pt(b,span,height-1.014),pt(b,span,height-.513),pt(a,span,height-.513),0x835744,P.tracery,8,1);
   for(const u of [.18,.82]){
     const v=a+(b-a)*u;
     m.beam(pt(v,span*.91,height-.62),pt(v,span*1.261,height-.188),.187,0xc2833c);
   }
   if(!main){
     const pane=(i,h,r)=>pt(a+(b-a)*i,r,h);
     const bottom=height-1.641;
     m.quad(pane(0,bottom,4.31),pane(1,bottom,4.31),pane(1,bottom+1.36,4.31),pane(0,bottom+1.36,4.31),0x3e5555,P.curtain,4,1,k);
     m.quad(pt(a,5.69,bottom-.196),pt(b,5.69,bottom-.196),pt(b,4.15,bottom+.061),pt(a,4.15,bottom+.061),0x476857,P.roof,4.4,1.81,1);
     m.beam(pt(a,5.69,bottom-.224),pt(b,5.69,bottom-.224),.148,0x80648c);
   }
   post(Math.sin(a)*R,height+.57,Math.cos(a)*R,.146,.51,blue,0,6,.011);
 }
 post(0,height+(main?4.21:3.39),0,.48,.59,0x284359,0,12,.28);
 post(0,height+(main?4.78:3.96),0,.34,.43,0x625439,0,12,.046);
 if(main){
   post(0,height-1.77,0,.88,1.44,0x5a4024,0,16,.47);
   post(0,height-1.89,0,1.036,.21,0x704c28,0,18,.87);
   tag(0,height-.937,-5.41,1.98,.86,'惺亭',0,Math.PI);
   tag(0,height-.937,5.41,1.98,.86,'惺亭',0);
 }
}
// South entrance: tall central opening and two lower pedestrian gateways.
// Flared tiled eaves are built in strips so the corner lift also reads
// from below, from the avenue and from the aerial tour.
function southPortal(q,cols){
 const {m,f,pos,box,cap,tag}=q,main=f.id==='S1';
 const W=main?8.43:6.51,D=main?4.231:3.65,H=f.height;
 for(let i=0;i<cols.length;i++){
   const [x,z,r]=cols[i];
   m.link(f.collar+i,1);
   const w=2*r+.09;
   box(x,-.188,z*.754,w+.049,H+.186,2.231,0x934530,P.brick);
   box(x,-.032,z*.754,w+.154,.736,2.32,0x967864);
   box(x,H-1.36,z*.754,w+.116,.178,2.333,0xe5dfc6);
   const s=Math.sign(z),d=s*2.265;
   for(const t of [-1,1])box(x+t*w*.374,.759,d,.116,H-2.154,.152,0xb46949,P.brick);
   box(x,.742,z*.754,w+.209,.078,2.435,cream);
   for(const y of [H-.853,H-.62,H-.394])box(x,y,z*.878,w+.4+(y-H)*.2,.123,2.642,0x805340);
   m.beam(pos(x,H-.774,s*2.04),pos(x,H-.107,s*3.287),.236,0x9c693d);
   if(!main){
     box(x,H-.482,z*.667,w+.26,.395,2.39,0x82412c,P.brick);
     box(x,H-.21,z*.667,w+.42,.13,2.43,cream);
   }
 }
 cap();
 box(0,H-.43,0,main?12.36:10.08,.46,4.36,0xeee6d6);
 box(0,H-(main?1.85:.96),0,main?10.48:10.19,main?1.56:.69,3.85,main?0xe9dfc8:0x754230);
 if(main){
   tag(0,H-1.671,1.957,6.21,1.25,'中山大学',0);
   tag(0,H-1.671,-1.957,6.21,1.25,'中山大学',0,Math.PI);
   for(const s of [-1,1])box(s*3.96,H-1.783,0,.063,.042,1.05,0xffefbf,P.light);
 }
 const surface=(u,v,dy=0)=>{
   const edge=Math.abs(u),back=1.-Math.abs(v);
   return pos(u*W*(1.-.17*back),H+.121+back*back*(main?2.31:1.64)+
     (main?.739:.417)*Math.pow(edge,5)*Math.abs(v)+dy,D*v);
 };
 for(let i=0;i<28;i++){
   const a=-1.+i/14,b=a+1/14;
   for(let j=0;j<10;j++){
     const v=j*.2-1,t=v+.2;
     m.quad(surface(a,v),surface(b,v),surface(b,t),surface(a,t),
       i%2?0x416c51:0x487a5a,P.roof,W/14,D*.2,1.);
     m.quad(surface(a,v,-.293),surface(b,v,-.293),surface(b,t,-.293),surface(a,t,-.293),0xe1d9be);
     if(i===0||i===27)m.beam(surface(i?a+1/14:a,v),surface(i?b:a,t),.203,0x53664e);
   }
   for(const s of [-1,1]){
     m.beam(surface(a,s,-.153),surface(b,s,-.153),.258,0xe9e3d6);
     m.beam(surface(a,s),surface(b,s),.159,0x576949);
     for(let n=0;n<3;n++){
       const u=a+n/42;
       m.beam(surface(u,s),surface(u,s*.76),.088,0x568065);
     }
   }
 }
 box(0,H+(main?2.321:1.68),0,W*1.735,.343,.486,0x40634e);
}
export function precinct(m,f,sign){
 const {cols,angle}=gateSet(f);
 const q=craft(m,f,angle,sign);
 const {box,post,band,tag,cap,pos,hip,stairs}=q;
 if(f.id==='PAI'||f.id==='YC'){gates(q,cols);return;}
 if(f.id==='XT'||f.id==='BT'){pavilion(q,cols);return;}
 cap();
 if(f.id==='NG'){
    box(0,-.24,0,6.29,3.8,5.9,0xdac9ab);
    for(const t of [-1,1]){
      band(0,.96,3.183*t,5.47,2.121,0x354e4d,P.curtain,0,6,2);
      box(0,.843,t*3.156,6.582,.143,.523,grey);
      for(const x of [-2.69,0,2.69])box(x,.83,t*3.242,.161,2.334,.178,0x6d392d);
      tag(0,2.929,t*3.47,2.123,.637,'北门',2,t<0?Math.PI:0);
    }
    for(const t of [-1,1]){
     box(t*3.077,.077,0,.28,3.446,5.861,0x954932,P.brick);
     band(t*3.246,1.011,0,4.85,2.143,0x465857,P.curtain,Math.PI/2,4,2);
     box(0,.884,t*3.03,6.735,.145,.541,pale);
     box(0,3.108,t*3.057,6.826,.37,.647,0x893528,P.brick);
    }
    hip(0,3.7,0,7.3,7.4,1,3.23,green);
    return;
 }
 if(f.style==='portal'){southPortal(q,cols);return;}
 if(f.id==='YXB'){monument(q);return;}
 if(f.id==='Q'){
    post(0,-.16,0,12.46,1.57,pale,P.stone,48);
    post(0,1.38,0,11.75,.093,0x32736f,P.water,48);
    for(let j=0;j<52;j++){
     const a=j*TAU/52;
     box(12.069*Math.cos(a),1.396,12.069*Math.sin(a),1.45,.148,.817,j%2?cream:pale,0,a+Math.PI/2);
    }
    post(0,1.43,0,2.09,1.28,grey,0,16,.95);
    post(0,2.61,0,1.3,.57,cream,0,24,3.35);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      post(10.89*Math.cos(a),1.47,10.89*Math.sin(a),.123,.29,grey,0,6);
      const p=t=>pos((10.89-6.85*t)*Math.cos(a),1.51+11*t*(1.-t),(10.89-6.85*t)*Math.sin(a));
      for(let j=0;j<7;j++)m.beam(p(j/7),p((j+1)/7),.087,0x9cbfc4,P.water);
    }
    post(0,3.14,0,.436,5.28,0xb3d8db,P.water,8,.067);return;
 }
 if(f.id==='E5'){
   for(let n=0;n<16;n++){
     const x=(n-7.5)*8.225;
     m.link(f.collar+2*n,2);
     for(let j=0;j<10;j++){
       box(x,-.024,-3.66+j*.89,8.226,.455*(j+1)+.035,.899,n%4===3?0xc4ad8f:0xa69d8a);
       if(n%4!==3&&j>1&&j<9){
         box(x,.455*(j+1),-3.66+j*.89+.04,7.99,.069,.396,j%2?0x7c5544:0x834939);
         for(let i=-7;i<=7;i++){
           const u=x+i*.531,d=-3.66+j*.89;
           box(u,.455*(j+1)+.061,d,.481,.091,.419,(n+j)%3?0x95513f:0xac6545);
           box(u,.455*(j+1)+.078,d+.207,.482,.28,.084,0x83493a);
         }
       }else if(n%4===3)for(const s of [-1,1])box(x+s*2.68,.455*(j+1)+.041,-3.915+j*.89,.757,.049,.206,0xe2cb6e);
     }
   }
   cap();
   for(let i=-7;i<=7;i++)box(i*8.22,4.6,4.759,.13,1.36,.13,0x647480);
   box(0,5.88,4.75,129,.12,.12,0x516472);
 }
}
