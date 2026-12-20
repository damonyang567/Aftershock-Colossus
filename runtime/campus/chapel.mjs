import {P,TAU} from './mesh.mjs';
import {craft,red,pale,grey,green} from './masonry.mjs';

export const chapelPaint={wall:0xa45a44,roof:0x364e42,upper:0x325542,split:2.8};
// North porch, paired gabled towers and the faceted south apse of Swasey Hall.
export function chapel(m,f,sign){
 const {pos,side,cap,deck,box,post,hip,band,arch,tag,stairs,wrap}=craft(m,f,.198,sign);
 const brick=chapelPaint.wall,deep=0x883f2e,stone=0xc9ae85,rib=0xb88159,dark=chapelPaint.roof;
 const body=0x91533d;
 wrap(0,-.82,21.65,27.84,0,12.38,brick,P.brick,3.4,6.19);
 for(const t of [-1,1]){
   wrap(t*12.4,-5.74,8.56,10.43,0,9.55,brick,P.brick,3.45,4.78);
   side(2);
   box(t*12.41,-.15,-5.74,8.79,2.02,10.85,0x967d63);
   box(t*12.41,1.87,-5.74,8.78,.28,10.89,stone);
   arch(t*13,2.82,-11.11,1.52,3.78,0x121e20,rib);
   arch(t*13,7.16,-11.14,1.42,1.51,0x18221f,rib,0,.14,7,true);
   side(t>0?1:3);
   for(const z of [-8.72,-5.64,-2.57])arch(t*16.76,2.79,z,1.46,4.38,0x162327,stone,t*TAU*.25);
   for(const z of [1.66,5.69,9.96]){
     side(t>0?1:3,1);
     arch(t*10.93,3.01,z,1.81,5.26,0x212b28,rib,t*TAU*.25);
     box(t*10.69,1.97,z-1.79,.79,9.82,.58,deep,P.brick);
   }
   for(const k of [-1,1]){
     box(t*13+k*1.191,2.21,-11.143,.358,6.87,.345,deep,P.brick);
     box(t*13+k*1.191,8.93,-11.158,.476,.28,.386,stone);
   }
   box(t*13,6.674,-11.196,2.58,.29,.15,0x957354,P.tracery);
   cap();hip(t*12.41,9.66,-5.74,10.19,12,2.42,4.14,dark);
   // Twin north towers. Stone springers and keystones stand proud of the brick.
   const x=7.36*t;
   wrap(x,-11.89,5.86,7.85,0,15.33,brick,P.brick,3.32,7.67);
   side(2);
   box(x,-.08,-11.93,6.15,2.12,8.04,0x9f856d);
   box(x,1.99,-11.93,6.31,.34,8.2,stone);
   arch(x,.32,-16.01,1.32,1.48,0x1c211d,grey,0,.14,6,true);
   arch(x,3.1,-15.93,1.57,3.42,0x111a1c,rib,0,.25,12);
   for(const u of [-2.5,-1.63,1.63,2.5]){
     const thick=Math.abs(u)>2;
     box(x+u,2.3,-15.98,thick?.45:.22,5.1,.257,thick?0x914936:0x6f795d,P.brick);
     side(2,1);
     box(x+u,7.4,-15.98,thick?.45:.22,7.73,.257,thick?0x914936:0x6f795d,P.brick);
     box(x+u,13.85,-16.07,thick?.62:.36,.27,.327,stone);
     box(x+u,14.83,-16.08,thick?.74:.31,.26,.41,0xb4916e);
     side(2);
   }
   side(2,1);
   for(const y of [7.58,11.12])arch(x,y,-15.93,1.51,1.97,0x162224,rib,0,.174,10,true);
   for(const y of [7.29,9.87,10.69,13.53]){
     box(x,y,-15.98,2.86,.112,.22,stone);
   }
   const diamond=(y,r,col)=>m.quad(pos(x-r,y,-16.07),pos(x,y+r*.69,-16.07),pos(x+r,y,-16.07),pos(x,y-r*.69,-16.07),col);
   // Raised lozenges, glazed inserts and recessed bands between the windows.
   diamond(10.31,.84,pale);
   m.quad(pos(x-.464,10.31,-16.112),pos(x,10.659,-16.112),pos(x+.464,10.31,-16.112),pos(x,9.967,-16.112),0x426f62,P.tracery,2,2);
   for(const y of [6.97,9.794,13.263]){
     box(x,y,-16.082,2.548,.283,.122,0xb3794c,P.brick);
     band(x,y+.023,-16.159,2.41,.236,0xb48148,P.tracery,0,7,1);
   }
   for(const s of [-1,1])for(let j=0;j<5;j++){
     const px=x+s*(1.974-j*.25);
     box(px,14.96+j*.149,-16.25,.167,.273,.391,0x8d6439);
     m.beam(pos(px,15.12+j*.149,-16.29),pos(px,15.246+j*.149,-16.591),.113,0xad7952);
   }
   cap();
   const gable=(z)=>{
     m.tri(pos(x-3.16,15.2,z),pos(x+3.16,15.2,z),pos(x,17.22,z),brick,P.brick);
     for(const dx of [-1,1]){
       m.beam(pos(x+3.44*dx,15.07,z),pos(x,17.31,z),.35,pale);
       m.beam(pos(x+2.72*dx,14.74,z-.04),pos(x,16.46,z-.04),.17,rib);
     }
   };
   gable(-15.98);gable(-7.94);
   for(const s of [-1,1]){
     m.quad(pos(x+s*3.87,15.02,-16.65),pos(x+s*3.87,15.02,-7.18),pos(x,17.67,-7.18),pos(x,17.67,-16.65),0x345947,P.roof,9.47,4.7,1);
     m.beam(pos(x+3.87*s,15.02,-16.65),pos(x,17.67,-16.65),.214,dark);
     m.beam(pos(x+3.87*s,15,-16.63),pos(x+s*3.87,15,-7.21),.25,0x24392f);
   }
   box(x,17.62,-11.88,.25,.21,9.61,dark);
   for(let j=0;j<20;j++){
      const A=j*TAU/20,B=(j+1)*TAU/20;
      const p=(k,d)=>pos(x+Math.cos(k)*d,14.64+Math.sin(k)*d,-16.11);
      m.tri(p(A,.478),p(B,.478),pos(x,14.64,-16.11),0xd7caac);
      m.beam(pos(x,14.64,-16.18),pos(x+Math.cos(A)*.435,14.64+Math.sin(A)*.435,-16.18),.033,0xad7952);
      m.quad(p(A,.48),p(B,.48),p(B,.623),p(A,.623),0xaf815b);
   }
   const medallion=(i,r)=>pos(x+r*Math.cos(i*TAU/12),14.64+r*Math.sin(i*TAU/12),-16.216);
   for(let j=0;j<12;j++)m.tri(medallion(0,0),medallion(j,.161),medallion(j+1,.161),0x816548);
 }
 // Open colonnade and porch at the top of the central stair.
 side(2);
 box(0,-.11,-15.49,10.07,2.32,2.86,0x997e64);
 box(0,2.04,-15.65,10.84,.245,3.04,stone);
 arch(0,2.29,-14.85,2.24,4.09,0x151e1d,stone,0,.356,14);
 for(const t of [-1,1]){
   arch(t*3.21,2.91,-14.85,1.61,3.55,0x171e1e,rib);
   box(t*2.024,2.29,-16.63,.71,4.42,.77,brick,P.brick);
   box(t*2.024,2.22,-16.63,.96,.48,1.,stone);
   box(t*3.146,2.32,-16.65,1.67,.28,.32,stone);
   for(let i=0;i<7;i++)box(t*(2.49+i*.253),2.56,-16.65,.118,.82,.174,stone);
   box(t*3.251,3.36,-16.65,1.97,.127,.32,pale);
 }
 stairs(0,-21.31,3.38,13,.175,.331,1);
 side(2,1);
 for(const dx of [-1,1]){
   box(dx*2.024,6.69,-16.63,.71,4.88,.77,brick,P.brick);
   for(const [y,w] of [[11.25,.83],[11.49,1.12],[11.7,1.38]])box(dx*2.024,y,-16.63,w,.221,w,stone);
 }
 box(0,6.71,-14.87,9.11,.26,.38,deep);
 for(const x of [-3.22,0,3.22])arch(x,7.88,-14.84,1.97,2.99,0x182324,rib,0,.21,12);
 side(2);
 for(const t of [-1,1]){
   box(.567*t,2.293,-14.936,1.084,2.845,.172,0x5c4431,P.lacquer);
   band(.567*t,3.262,-15.036,.828,1.693,0x304946,P.glass,0,1.65,2.53);
   box(.121*t,3.19,-15.09,.069,.51,.092,0xbb9342,P.bronze);
   box(2.024*t,6.351,-16.641,.927,.281,.92,0xc8aa84);
   for(let i=0;i<7;i++)box(t*(2.49+i*.253),7.071,-16.65,.096,.645,.146,stone);
   box(t*3.208,7.704,-16.65,2.028,.118,.285,pale);
 }
 side(2,1);
 box(0,6.82,-16.591,8.564,.24,.886,0xc8aa84);
 box(0,6.467,-16.86,5.989,.493,.197,0x78502c,P.lacquer);
 band(0,6.51,-16.975,5.77,.401,0xb58046,P.tracery,0,14,1);
 box(0,5.38,-16.968,3.046,1.059,.263,0x582f1b,P.lacquer);
 tag(0,5.472,-17.121,2.893,.863,'怀士堂',2,Math.PI);
 for(let i=-7;i<=7;i++){
   const x=i*.567;
   m.beam(pos(x,11.427,-16.79),pos(x,11.972,-17.493),.135,0x93613d);
   box(x,11.815,-17.139,.26,.162,.861,0xc49d64);
 }
 cap();
 hip(0,12.44,1.02,23.22,28.26,4.01,10.71,chapelPaint.upper);
 hip(0,11.98,-13.4,12.1,8.4,2.06,3.89,0x325749);
 box(0,11.72,-16.97,9.17,.36,.58,0x4c3e2e);
 // Rear half-octagon and lanterns seen from the south gate.
 for(let n=0;n<5;n++){
   const a=n*Math.PI/5,b=(n+1)*Math.PI/5,angle=(a+b)*.5;
   const arc=(v,h,r=10.84)=>pos(Math.cos(v)*r,h,8.47+Math.sin(v)*r);
   side(0);m.quad(arc(a,0),arc(b,0),arc(b,6.12),arc(a,6.12),body,P.brick);
   side(0,1);m.quad(arc(a,6.12),arc(b,6.12),arc(b,10.25),arc(a,10.25),body,P.brick);
   for(const off of [-.151,.151]){
     const k=angle+off;
     arch(Math.cos(k)*10.76,2.42,8.47+Math.sin(k)*10.76,1.55,5.74,0x1a2523,stone,k+Math.PI*.5);
   }
   cap();
   m.tri(arc(a,10.17,12),arc(b,10.17,12),pos(0,14.77,8.47),green,P.roof);
   m.beam(arc(a,10.19,12),pos(0,14.81,8.47),.24,dark);
 }
 for(const [x,z,h] of [[-6.74,13.75,11.83],[0,13.24,13.67],[6.74,13.75,11.83]]){
   box(x,h-.16,z,1.59,1.89,1.58,red,P.brick);
   hip(x,h+1.79,z,2.46,2.46,1.36,1.2,dark);
   post(x,h+2.93,z,.183,.61,0x66552b,0,6,.01);
 }
}
