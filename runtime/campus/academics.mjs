import {P} from './mesh.mjs';
import {craft,pale,grey,red,green} from './masonry.mjs';
// The main west entrance sits across from the pavilion lawn.
export function library(m,f,sign){
 const {side,box,post,hip,tag,band,stairs,pos,deck}=craft(m,f,.197-Math.PI/2,sign);
 const brick=0xa86248;
 side(3);
 stairs(-29,-62.42,14.28,24,.165,.45,1);
 for(const u of [-1,1]){
   const x=-29+u*7.65;
   m.beam(pos(x,.17,-62.4),pos(x,4.17,-51.5),.68,0x948a79);
   box(x,0,-56.85,1.11,.55,11.49,0x897e6a);
   for(let i=0;i<8;i++){
     box(x,.12+i*.46,-61.84+i*1.35,.84,.6,1.58,0x667c42);
   }
 }
 box(-29,0,-47.94,21.3,3.96,8.51,0xb2a58c,P.deck);
 deck(0);box(-29,3.87,-48.33,22,.35,8.37,pale);
 side(3,1);
 box(-29,4.22,-44.57,20,4.79,1.62,0x352d26);
 band(-29,4.24,-45.47,19.61,4.77,0x355158,P.glass,0,16,2.3);
 for(const x of [-39,-34.8,-30.95,-27.05,-23.2,-19]){
   box(x,4.12,-49.68,.86,5.17,.93,brick,P.brick);
   box(x,4.09,-49.68,1.04,.26,1.09,grey);
 }
 for(const x of [-38.4,-19.6]){
   box(x,4.1,-48.63,1.04,4.83,6.93,brick,P.brick);
 }
 deck(1);
 box(-29,8.97,-47.58,25.51,.63,9.9,pale);
 box(-29,9.51,-47.57,25.72,.245,10.28,0xd0c5a8);
 tag(-29,8.53,-52.81,7.06,1.39,'中山大学图书馆',2,Math.PI);
 for(let j=2;j<6;j++){
   side(3,j);
   const h=9.79+(j-2)*3.62;
   band(-29,h,-45.65,14.2,3.64,0x426075,P.glass,0,8,1.47);
   for(let i=0;i<=8;i++)box(-36.1+i*1.77,h,-45.72,.107,3.65,.18,0x798882);
   box(-29,h,-45.79,14.51,.142,.29,0x93a09a);
   for(const x of [-39,-19]){
     box(x,h,-45.39,5.61,3.65,1.42,brick,P.brick);
     for(let k=0;k<6;k++)box(x,h+.31+.54*k,-46.19,3.6,.19,.7,0xa08e71);
   }
 }
 deck(5);hip(-29,24.91,-45.3,28,5.2,1.39,2.41,green);
}
export function history(m,f,sign){
 const {side,box,post,hip,tag,band,stairs,pos,deck,cap,arch}=craft(m,f,.198,sign);
 const martin=f.id==='334',grant=f.id==='333';
 if(martin||grant){
   const red=martin?0xb77552:0xb86947;
   const z=martin?-12.74:-15.7;
   const r=martin?3.99:4.997;
   const total=martin?8:5;
   const width=total*r;
   stairs(0,z-8.35,6.65,16,.161,.35,1);
   box(0,-.19,z+.19,width+2.21,2.79,6.25,red,P.brick);
   box(0,2.5,z-.49,width+2.55,.31,5.6,pale);
   for(let i=0;i<total;i++){
     const u=r*(i-total*.5+.5);
     const flank=grant&&Math.abs(u)>7;
     side(2);arch(u,.39,z-3.08,1.5,1.88,0x1d2525,0x70432e,0,.126,6,true);
     box(u,2.71,z+.15,r+.016,6.99,2.02,0x51342b);
     side(2,1);
     arch(u,2.82,z-1.051,grant?3.81:2.77,6.377,0x233034,pale,0,.39);
     if(grant){
       const inset=flank?-2.39:-1.34;
       for(const h of [3.34,5.34,7.508])box(u,h,z+inset,3.87,.119,.164,0x5a4431);
       for(const sign of [-1,1]){
         box(u+sign*.896,2.859,z+inset,.118,4.691,.16,0x533824);
         if(flank)box(u+sign*2.19,2.728,z-2.712,.419,6.83,1.56,red,P.brick);
       }
       box(u,2.78,z+inset-.07,.087,4.765,.122,0x42362a);
     }
     side(2,2);
     box(u,9.46,z+.28,r+.021,2.68,2.33,red,P.brick);
     arch(u,10.01,z-1.07,2.138,1.54,0x25343a,0xe0b574,0,.123,6,true);
     if(Math.abs(u)>3.3){
       side(2,1);
       box(u,3.43,z-2.55,r,.18,.32,pale);
       box(u,2.79,z-2.55,r,.096,.24,grey);
       for(let n=0;n<7;n++)box(u+.51*(n-3),2.83,z-2.55,.118,.624,.138,pale);
     }
   }
   for(let n=0;n<=total;n++){
     const x=r*(n-total/2);
     side(2,1);
     const pz=grant&&Math.abs(x)>6.3?z-2.55:z-2.13;
     box(x,2.72,pz,grant?1.065:.92,4.96,grant?1.54:1.19,red,P.brick);
     for(const d of [-1,1])box(x+d*.363,3.31,pz-(grant?.79:.606),.108,3.92,.108,0x9d5535);
     box(x,7.04,pz-.036,1.174,.175,1.641,0xddbb91);
     box(x,7.37,pz-.024,1.23,.221,1.81,0xead4b4);
     side(2,2);
     band(x,10.387,z-1.052,1.051,1.016,0xc38759,P.tracery,0,2,2);
     side(2,1);
     box(x,7.27,z-2.17,1.18,.24,1.37,pale);
     box(x,7.61,z-2.18,1.43,.22,1.49,0xd4ba91);
     box(x,2.72,z-2.12,1.23,.577,1.53,0xb89b74);
   }
   // A ring of brick voussoirs is carried by each adjoining pair of pilasters.
   for(let j=0;j<total;j++){
     const x=(j-total*.5+.5)*r;
     side(2,1);
     const radius=grant?2.032:1.621;
     const pt=(a,R,zOff)=>pos(x+Math.cos(a)*(R+radius-1.621),7.81+Math.sin(a)*R,z+zOff-(grant&&Math.abs(x)>7?.616:0));
     for(let i=0;i<16;i++){
       const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
       m.quad(pt(a,1.621,-2.71),pt(b,1.621,-2.71),pt(b,2.19,-2.71),pt(a,2.19,-2.71),i%2?0xbc774e:red);
       m.quad(pt(a,1.621,-2.71),pt(b,1.621,-2.71),pt(b,1.621,-1),pt(a,1.621,-1),0x7d412e);
     }
   }
   side(2,2);
   box(0,9.54,z-1.68,width+1.74,.314,3.21,0xc89f71);
   box(0,12.1,z-.22,width+2.29,.32,4.98,pale);
   tag(0,9.72,z-3.4,3.13,.81,f.name,2,Math.PI);
   cap();hip(0,12.51,z-.39,width+4.38,7.37,1.98,3.533,0x426752);
   for(let j=-14;j<=14;j++){
     const x=(width+1.59)*j/28;
     m.beam(pos(x,11.89,z-2.55),pos(x,12.41,z-3.826),.153,martin?0xd19b34:0xb4794e);
     box(x,12.22,z-3.69,.264,.189,.452,0x694332);
   }
   if(grant)bell(m,f,sign);
 }
}

function bell(m,f,sign){
 const {pos,post,cap}=craft(m,f,.198,sign);
 cap();
 const y=f.height+f.hips[0].reduce((h,t,i)=>i%3===1?Math.max(h,t):h,0);
 const jade=0x37604c;
 post(0,y-.975,0,2.11,1.487,0xbf7149,P.brick,8,1.87);
 post(0,y+.382,0,2.37,.205,pale,0,8);
 post(0,y+.587,0,2.71,.506,jade,P.roof,8,1.706);
 post(0,y+1.073,0,1.741,.141,pale,0,8);
 for(let j=0;j<8;j++){
   const a=(j+.5)*Math.PI*.25,u=Math.cos(a),v=Math.sin(a);
   post(1.498*u,y+1.17,1.498*v,.142,1.732,red,0,6);
   post(1.498*u,y+2.614,1.498*v,.219,.167,pale,0,6);
   post(1.48*u,y+1.183,1.48*v,.191,.167,grey,0,6);
   m.beam(pos(1.55*u,y+2.735,1.55*v),pos(2.355*u,y+2.927,2.355*v),.118,0xb1794b);
   m.beam(pos(2.315*u,y+2.919,2.315*v),pos(.045*u,y+4.025,.045*v),.111,0x69856d);
 }
 post(0,y+1.386,0,.767,.142,0x8d723d,0,12);
 post(0,y+1.504,0,.682,.894,0x755737,P.bronze,12,.398);
 post(0,y+2.344,0,.183,.45,0x663e2d,0,8);
 post(0,y+2.717,0,2.087,.213,0x734537,0,8);
 post(0,y+2.893,0,2.387,1.135,jade,P.roof,8,.068);
 post(0,y+3.953,0,.193,.412,0xb38e4d,0,8,.04);
}
