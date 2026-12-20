import {P} from './mesh.mjs';
import {craft,grey,pale,red,green} from './masonry.mjs';

function auditorium(m,f,sign){
 // Golden wall tiles, horizontal foyer window ribbons, side vents.
 // The façade of Leung Kau Kui Hall faces the central avenue to the east.
 const {side,deck,box,band,tag,cap}=craft(m,f,.199-Math.PI*.5,sign);
 const tile=0xceb077,trim=0xe4d9bc;
 side(1);
 box(0,-.08,35.53,47.4,4.28,1.86,tile,P.brick);
 box(0,.11,36.64,33.5,4.19,.7,0x312e27);
 band(0,.29,37.049,33.1,3.87,0x354951,P.glass,0,31.1,2.4);
 for(let i=-4;i<=4;i++){
    box(i*4.038,.13,37.55,.56,4.18,.56,trim);
    box(i*4.038,.18,37.55,.69,.457,.81,grey);
 }
 for(let j=0;j<3;j++)box(0,-.054,39.89-j*.47,37.72,.19+j*.15,.5,0xb9a77e);
 deck(0);
 box(0,4.19,37.93,38.19,.47,4.72,tile);
 box(0,4.51,40.23,38.28,.61,.23,trim);
 for(let i=1;i<5;i++){
   side(1,i);
   const h=i*f.rise;
   box(0,h,35.52,46.51,f.rise+.02,2.04,tile,P.brick);
   if(i===1){
     box(0,h+1.08,36.78,6.34,1.55,.14,pale);
       tag(0,h+1.26,36.94,6.27,1.41,'梁銶琚堂',2);
   }
   if(i===2||i===3){
     band(0,h+.16,36.64,27.62,3.71,0x354047,P.glass,0,16,1.2);
     for(let k=-8;k<=8;k++)box(k*1.744,h+.07,36.86,.16,3.93,.51,0xb4a883);
   }
 }
 for(const t of [-1,1]){
   side(t<0?0:2,1);
   for(let i=-1;i<4;i++)box(i*7,3.56,t*19.72,6.72,15.51,1.09,tile,P.brick);
   for(let i=-1;i<=4;i++){
     const x=i*6.07-1.42;
     side(t<0?0:2,2);
     box(x,1,t*20.37,.57,17.45,.99,trim);
     for(let j=0;j<7;j++)box(x-2.39+.674*j,15.09,t*20.37,.33,3.28,.886,trim);
   }
 }
 cap();box(0,20.69,34.2,50.34,.48,8.57,trim);
 box(0,20.98,38.35,50.34,.46,.326,0x615343);
 box(0,20.81,4.27,29.8,1.83,32.7,0xb9aa85);
}
function chineseHall(m,f,sign){
 const {side,deck,cap,box,band,arch,tag,hip,pos}=craft(m,f,-.1,sign);
 // Twin gables framing an open gallery. The small entry gable carries the
 // department name. All vertical members change slots at floor boundaries.
 const brick=0x9c4f39;
 const face=22.74;
 for(let k=0;k<f.levels;k++){
   const y=f.rise*k;
   side(0,k);
   box(0,y,face,42.81,f.rise,.638,brick,P.brick);
   for(const s of [-1,1]){
     const x=s*17.34;
     box(x,y,face+.31,7.18,f.rise,.912,0xab5742,P.brick);
     for(const d of [-1,1])box(x+3.17*d,y,face+1.03,.347,f.rise,.498,0xe1d6c1);
     if(k===7)arch(x,y+.51,face+1.027,2.41,3.14,0x2f393c,pale,Math.PI,.17);
     else band(x,y+.86,face+1.11,2.75,2.12,0x36424a,P.glass,0,2.26,2);
   }
   for(let n=-3;n<=3;n++){
     box(n*4.327,y,face+1.49,.433,f.rise,.53,0xeadfc0);
     box(n*4.327,y+f.rise-.62,face+1.52,.726,.62,.686,0xc4af86);
   }
   band(0,y+.716,face+.39,25.7,2.71,0x33444b,P.glass,0,13.72,1.79);
   deck(k);
   box(0,y+f.rise-.36,face+1.05,27.81,.356,2.02,pale);
   box(0,y+f.rise-.51,face+1.79,28.66,.151,.53,0xdfd4b6);
   if(k===2||k>=5){
     box(0,y+.89,face+1.62,28.05,.071,.174,steel);
     for(let j=-30;j<=30;j++)box(j*.438,y,face+1.56,.066,.915,.094,steel);
   }
 }
 side(0);
 box(0,0,24.2,8.79,4.18,3.24,0x7a3f2e,P.brick);
 band(0,0,25.859,6.34,3.72,0x233335,P.glass,0,5.42,1.42);
 for(const t of [-1,1])box(t*4.49,0,25.68,.657,6.66,.71,pale);
 side(0,1);
 box(0,4.17,25.37,9.26,2.25,1.01,brick,P.brick);
 tag(0,4.31,25.913,5.04,1.67,'中文堂',0);
 const triangle=(x,b,z,W,H)=>{
   m.tri(pos(x-W,b,z),pos(x+W,b,z),pos(x,b+H,z),brick,P.brick);
   for(const s of [-1,1])m.beam(pos(x+s*(W+.176),b,z+.123),pos(x,b+H+.113,z+.123),.383,pale);
   box(x,b,z,W*2+.266,.445,.588,pale);
 };
 triangle(0,6.31,25.94,5.47,2.166);
 cap();
 for(const t of [-1,1]){
   const x=17.36*t;
   triangle(x,f.height,24.36,4.19,2.61);
   hip(x,f.height+.23,18.33,8.94,11.79,2.49,4.31,0x3e5245);
 }
 hip(0,f.height+.31,19.21,27.81,9.22,1.87,4.51);
}
const steel=0x46524b;
function rooftop(m,f,sign){
 const {side,deck,cap,box,band,tag,hip}=craft(m,f,-.101,sign);
 for(let i=0;i<f.levels;i++){
   const h=f.rise*i;
   side(0,i);
   for(const u of [-32.7,-23.2,-16.7,-8.26,-.18,6.17]){
     box(u,h,5.471,1.23,f.rise+.014,1.52,0xe0d6c7);
   }
   for(const u of [-29.1,-18.4,-12.19,-3.9,3.68])
     band(u,h+.49,5.027,4.8,2.72,0x45535b,P.glass,0,4.65,1.61);
   box(-22.7,h,8.012,4.76,f.rise+.02,1.28,0xd9d8c9);
   band(-22.7,h+.1,8.72,3.82,f.rise-.063,0x28485b,P.glass,0,2.79,1);
   deck(i);box(-11.13,h+f.rise-.31,5.32,46.66,.37,2.03,pale);
 }
 side(0);tag(-15.33,2.76,6.48,5.435,1.38,'锡昌堂',0);
 cap();
 box(-22.72,f.height+.16,1.46,9.56,3.73,13.83,0xd8d8cc);
 for(const u of [-25.13,-21.46])box(u,f.height+3.34,1.52,.103,2.75,.103,steel);
 box(-7.51,f.height+.07,-1,51.78,.4,18.27,0xd5ccaa);
}
function rongguang(m,f,sign){
 const {box,side,cap,band,arch,hip,tag,pos}=craft(m,f,.235,sign);
 // Facing the lawn north of No. 350. The long external iron gallery is
 // on the short east face. Link the windows and ironwork by storey.
 const c=0xb76146,trim=0xe0ceb0,tile=0x405448;
 for(let j=0;j<f.levels;j++){
   const y=j*f.rise;
   side(2,j);box(0,y,-8.78,37.29,f.rise+.006,1.16,c,P.brick);
   box(0,y-.035,-9.45,37.41,.17,.28,trim);
   for(let k=-4;k<=4;k++){
     const x=k*3.95;
     if(!k&&!j)continue;
     const b=y+(j===1&&!k?1.56:.68),h=y+3.04-b;
     box(x,b-.14,-9.473,2.23,h+.295,.235,trim);
     band(x,b,-9.624,1.91,h,0x45362f,P.glass,Math.PI,1.58,h*.741);
     box(x,b-.173,-9.65,2.43,.166,.409,grey);
     for(const t of [-1,1])box(x+.421*t,b,-9.625,.068,h,.059,0x413b32);
   }
   if(j){
     side(1,j);
     const length=11.682;
     box(19.177,y,0,1.58,.166,length,steel);
     box(19.951,y+1.15,0,.081,.089,length,steel);
     box(19.951,y+.38,0,.071,.062,length,steel);
     for(let k=-12;k<=12;k++)box(19.947,y+.16,.481*k,.049,1,.05,steel);
     for(const t of [-1,1]){
       box(19.17,y+1.16,t*5.811,1.571,.08,.085,steel);
       for(let k=0;k<4;k++)box(19.88-.48*k,y+.16,t*5.811,.049,1,.059,steel);
     }
     for(const u of [-5.71,0,5.71])m.beam(pos(18.23,y-1.04,u),pos(19.82,y+.025,u),.109,steel);
   }
 }
 side(2);arch(0,.023,-9.679,3.49,3.586,0x372722,trim);
 for(const t of [-1,1]){
   box(2.163*t,.018,-9.603,.613,3.62,.616,trim);
   box(2.163*t,.039,-9.672,.802,.485,.64,grey);
 }
 box(0,3.46,-9.735,5.78,.232,.93,trim);
 side(2,1);box(0,3.78,-9.495,4.67,1.32,.346,grey);
 tag(0,3.841,-9.712,4.447,1.198,'荣光堂',5,Math.PI);
 cap();
 const h=f.height;
 hip(0,h+.216,0,39.52,19.55,1.28,3.7,tile);
 for(const d of [-1,1]){
   const l=pos(-16.13,h+1.47,6.34*d),r=pos(16.13,h+1.47,6.34*d);
   const a=pos(-16.13,h+3.53,0),b=pos(16.13,h+3.53,0);
   m.quad(l,r,b,a,tile,P.roof,32.26,6.68);
   m.tri(pos(d*15.84,h+1.39,-6.38),pos(d*15.84,h+1.39,6.38),pos(d*15.84,h+3.48,0),0xab6346,P.brick);
   const u=d*7.77;
   box(u,h+.75,-6.55,3.32,1.78,2.74,trim);
   band(u,h+1.34,-7.937,2.725,1.054,0x433e33,P.glass,Math.PI,2.17,1.36);
   for(const s of [-1,1]){
     m.quad(pos(u+s*1.89,h+2.5,-8.19),pos(u,h+3.255,-8.19),
       pos(u,h+3.255,-3.06),pos(u+s*1.89,h+2.5,-3.06),tile,P.roof,2,5.12);
   }
   m.tri(pos(u-1.78,h+2.446,-7.934),pos(u+1.78,h+2.446,-7.934),pos(u,h+3.227,-7.934),c,P.brick);
 }
 box(0,h+3.467,0,32.648,.225,.426,tile);
}
export function faculties(m,f,sign){
 if(f.id==='302')oldGym(m,f,sign);
 if(f.id==='503')yongfang(m,f,sign);
 if(f.id==='487')auditorium(m,f,sign);
 if(f.id==='274')chineseHall(m,f,sign);
 if(f.id==='269')rooftop(m,f,sign);
 if(f.id==='350')rongguang(m,f,sign);
}

export function oldGym(m,f,sign){
 const {side,deck,box,cap,tag,band}=craft(m,f,-.024,sign);
 const red=0x9c493a;
 for(const t of [1,-1]){
   const z=t>0?17.56:-16.57;
   for(let j=0;j<2;j++){
     side(t>0?0:2,j);
     const y=j*6.4;
     box(0,y-.19,z,61.8,6.65,1.18,red,P.brick);
     band(0,y+(j?2.92:2.094),z+t*.737,60.32,1.137,0x283837,P.glass,0,27,.742);
     for(let k=-5;k<=5;k++)box(5.624*k,y-.132,z+t*.628,.48,6.542,.786,0x803627,P.brick);
     const b=t>0?20.94:-23.58;
     box(0,y,b,21.09,6.4,1.121,red,P.brick);
     if(j){
       tag(0,7.962,b+t*.686,8.22,1.86,'英东体育馆',0,t>0?0:Math.PI);
       band(0,6.56,b+t*.634,18.61,.732,0x704231,P.tracery,0,32,2);
       for(let u=-3;u<=3;u++)band(u*2.864,10.26,b+t*.636,2.077,1.146,0x81685b,P.reed,0,2.077,1.146);
       box(0,11.71,b+t*.53,22.07,1.114,.526,0x74594c);
     }else{
       box(0,.071,b+t*.644,12.479,4.883,.43,0x784236,P.brick);
       band(0,.226,b+t*.912,11.772,4.281,0x365053,P.curtain,0,9,3.2);
       for(const n of [-2,-1,0,1,2])box(2.303*n,.093,b+t*.992,.147,4.598,.184,0xd0ba94);
       box(0,4.546,b+t*1.58,20.849,.373,3.37,0xc9b89f);
       box(0,4.856,b+t*1.58,21.06,.146,3.478,0x82513a);
       for(const s of [-1,1]){
         box(s*5.768,.085,b+t*2.658,.569,4.48,.641,pale);
         box(s*8.26,0,b+t*1.069,3.421,3.49,1.71,pale);
         band(s*8.26,.076,b+t*1.968,2.767,3.16,0x1c302f,P.glass,0,2.32,1.);
       }
     }
   }
 }
 cap();box(0,12.816,0,51.89,1.618,29.76,0x93422f,P.brick);
 box(0,14.431,0,53.23,.44,31.23,0x89847d);
 for(let i=-3;i<=3;i++)box(0,14.882,i*4.35,43.23,.14,1.58,0x6c8380);
}
export function yongfang(m,f,sign){
 // Only the eastern slice is in the supplied rectangle. Crop all
 // projecting trim on the west, too, rather than mirroring the east tower.
 const {side,deck,cap,post,box,hip,tag,band,arch}=craft(m,f,.199,sign);
 const red=0xa3513e;
 for(let j=0;j<4;j++){
   const h=j*f.rise;
   side(0,j);
   box(2.17,h,21.366,14.44,3.75,1.01,red,P.brick);
   side(1,j);
   box(10.42,h,.42,.84,3.75,39.08,red,P.brick);
   for(let n=-2;n<=2;n++)band(10.92,h+.76,1.65+n*6.74,3.65,2.41,0x2c4249,P.glass,Math.PI*.5,3,1.61);
   side(0,j);
   if(j<=1){
     if(j===1)for(const x of [-3.13,1.3,6.26])arch(x,.19,22.131,3.41,6.68,0x192d3a,pale,Math.PI,.211);
   }else{
     for(const x of [-3.13,1.31,6.26])band(x,h+.518,22.15,2.64,2.49,0x192d3a,P.glass,0,2.4,1.34);
   }
   deck(j);
   box(2.13,h+3.49,21.91,14.26,.26,.751,pale);
   box(10.83,h+3.49,.37,.54,.26,39.81,pale);
 }
 cap();hip(6.1,14.91,16.71,9.19,11.95,2.41,4.419,green);
 hip(4.13,14.912,-2.28,14.39,30.52,2.34,7.122,green);
}
