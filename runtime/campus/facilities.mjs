import {P} from './mesh.mjs';
import {craft,grey,pale,green,red} from './masonry.mjs';
import {tierY} from './records.mjs';

function basin(m,f,sign){
 const {pos,side,cap,deck,box,band,tag}=craft(m,f,.0652,sign);
 const shell=0xe1d8c0,blue=0x375b6b;
 for(let j=0;j<f.levels;j++){
   const y=tierY(f,j),h=f.rise;
   side(2,j);
   box(-.74,y,-6.82,204.15,h,.58,shell,P.render);
   for(let i=-16;i<=16;i++){
     const x=6.12*i;
     box(x,y,-7.27,.334,h,.511,0xb7ae98);
     if(j||Math.abs(i)>1)band(x+2.81,y+(j?.873:1.762),-7.223,4.98,j?2.07:1.38,blue,P.glass,0,4.3,1.28);
   }
   side(0,j);
   for(const [x,w,d] of [[-64.26,95.24,5.59],[13.6,54.28,9.83],[87.47,36.18,5.8]]){
     box(x,y,d,w,h,.517,shell);
     band(x,y+1.36,d+.315,w-1.82,1.98,blue,P.glass,0,Math.round(w*.87),1.27);
   }
   deck(j);box(-.75,y+h-.216,-7.05,204.4,.293,1.14,pale);
 }
 side(2);
 box(.22,.015,-7.619,9.31,3.46,.315,0x385360);
 band(.22,.106,-7.811,8.69,3.35,0x274453,P.glass,0,6.43,2.55);
 box(.22,3.412,-8.171,11.68,.322,3.2,grey);
 tag(.22,3.24,-9.801,6.54,1.24,'船池实验室',4,Math.PI);
 cap();
 box(-.734,f.height+.21,-.38,204,.571,13.221,0xd5d5cb);
 for(let i=0;i<51;i++)box(-100.72+4*i,f.height+.78,-.38,.133,.127,13.23,0xb5b4a5);
 for(let i=0;i<10;i++){
   box(-91.36+i*20.36,f.height+.814,-.48,11.47,.27,2.44,0x809293,P.glass);
   for(let j=0;j<6;j++)box(-96.79+i*20.36+2.16*j,f.height+1.071,-.48,.107,.093,2.56,grey);
 }
}
function guanghan(m,f,sign){
 const {side,deck,box,band,post,tag,hip,arch,cap}=craft(m,f,-.0168,sign);
 const cream=0xd8c599;
 for(const t of [1,-1]){
   for(let j=0;j<f.levels;j++){
     const z=t*12.17,h=tierY(f,j);
     side(t<0?2:0,j);
     for(let n=-5;n<=5;n++){
       box(n*4.14,h,z+t*.94,.41,f.rise,.475,0x974936,P.brick);
       box(n*4.14,h+3.14,z+t*.94,.635,.47,.664,cream);
       if(n===5)continue;
       const x=(n+.5)*4.14;
       box(x,h+.98,z+t*1.03,3.79,.177,.179,pale);
       for(let k=-3;k<=3;k++)box(x+k*.467,h+.064,z+t*1.03,.077,.91,.102,0xc9c3a5);
     }
     deck(j);
     box(0,h+f.rise-.213,z,44.77,.261,2.84,cream);
   }
 }
 side(2);
 for(const t of [-1,1])post(t*2.2,0,-14.16,.319,4.116,red);
 tag(0,2.94,-14.952,4.87,1.213,'广寒宫',2,Math.PI);
 hip(0,4.11,-13.69,6.83,3.61,1.27,1.78,green);
 cap();hip(0,14.88,0,47.11,28.38,4.85,11.09,green);
}
function business(m,f,sign){
 // Horizontal glazing and cream spandrels overlook the lawn.
 const {side,deck,box,band,tag,cap}=craft(m,f,.201,sign);
 for(let j=0;j<f.levels;j++){
   const h=f.rise*j;
   side(1,j);
   box(28.29,h,0,1.62,f.rise+.012,43.214,0xd8c6ab);
   band(29.152,h+.476,0,40.52,2.632,0x31666d,P.glass,-Math.PI*.5,22,1.098);
   for(let i=-7;i<=7;i++)box(29.31,h+.27,i*2.68,.25,2.99,.11,0x798d89);
   for(const t of [-1,1]){
     box(29.23,h,t*20.57,3.41,f.rise,2.49,0xbe9573);
     box(30.12,h,t*19.41,1.42,f.rise,1.68,pale);
   }
   deck(j);box(29.41,h+f.rise-.473,0,1.125,.67,41.32,0xe8dfc3);
 }
 side(1);
 for(const x of [-6.51,-2.11,2.11,6.51])box(33.1,0,x,.82,4.02,.72,grey);
 box(31.34,4.016,0,7.83,.62,17.58,0xe3dac7);
 tag(35.29,3.716,0,4.91,1.51,'丰盛堂',0,-Math.PI*.5);
 cap();box(29.14,f.height+.28,0,3.13,.489,44.4,pale);
}
function arts(m,f,sign){
 const {side,deck,box,band,tag,cap,hip}=craft(m,f,.199,sign);
 for(let j=0;j<f.levels;j++){
   const h=f.rise*j;
   side(0,j);
   box(0,h,22.433,32.6,f.rise+.01,1.36,0x97462f,P.brick);
   band(0,h+.34,23.31,28.8,2.818,0x476574,P.glass,0,15.47,1.29);
   for(let i=-4;i<=4;i++)box(i*3.59,h,23.44,.153,f.rise,.328,0x7c898b);
   for(const t of [1,-1]){
     const x=17.41*t;
     box(x,h,22.75,4.81,f.rise+.024,3.13,red,P.brick);
     box(x+1.99*t,h,24.336,.186,f.rise,.141,pale);
     band(x-.77*t,h+.139,24.36,1.91,3.352,0x54696a,P.glass,0,1.15,1.376);
   }
   deck(j);box(0,h+f.rise-.291,23.62,31.27,.34,.472,0xd5bf99);
 }
 side(0);
 for(const t of [-1,1])box(t*6.23,-.054,25.58,.804,4.12,.959,red,P.brick);
 box(0,3.71,24.951,16.747,.36,3.83,pale);
 tag(0,3.19,26.918,4.72,1.24,'文科楼',2);
 cap();box(0,f.height+.36,21.42,44.24,.592,6.72,pale);
 for(const t of [-1,1])hip(t*17.5,f.height+.78,19.39,7.11,10.17,1.407,3.49,green);
}
function studentCentre(m,f,sign){
 const {side,box,band,deck,cap,tag}=craft(m,f,-.12,sign);
 // Wrap the projecting end of the activity centre above the lake.
 const glass=0x487183;
 for(let j=0;j<3;j++){
   const h=j*f.rise;
   side(0,j);
   for(let i=0;i<16;i++){
     const a=(i-7.5)*Math.PI/16;
     const x=5.81+14.66*Math.sin(a),z=22.59+14.66*Math.cos(a);
     band(x,h+.63,z,2.949,3.305,glass,P.glass,-a,1.674,1.56);
     box(x,h+.06,z,3.276,.654,.604,0xd5d0bf,0,-a);
     box(x,h,z,.142,f.rise,.422,pale,0,-a);
   }
 }
 cap();
 for(let i=0;i<3;i++)box(-4.72,f.height+.112+i*.914,-4.12,39.14-i*6,.915,34.9-i*3,0x9e9d8a);
 side(3);tag(-28.87,2.81,5.347,9.49,1.236,'熊德龙学生活动中心',4,Math.PI*.5);
}
const kits={'216':basin,'210':guanghan,'583':business,'275':arts,'301':studentCentre};
export function facilities(m,f,sign){kits[f.id](m,f,sign);}
