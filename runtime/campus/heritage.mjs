import {P} from './mesh.mjs';
import {frontOf,frontage,floors,cream,stone,timber,iron} from './fronts.mjs';
import {lifeEntries} from './living.mjs';
import {facultyEntries} from './institutes.mjs';
import {craft} from './masonry.mjs';

// IDs follow the campus directory. Colours, repetition and trim sizes are
// intentionally local estimates. See SOURCES for the documented features.
export const oldFinish={
 '555':[0xae5d41,P.classic,3.21,0x38614b],'537':[0xaf5c3d,P.classic,3.69,0x426a5b],
 '565':[0xa55739,P.sash,3.49,0x365747],'571':[0xd5a44a,P.sash,3.41,0x496b52],
 '341':[0x9e5035,P.classic,2.83,0x3e674d],'306':[0xa04a36,P.sash,3.05,0x456e54],
 '309':[0xab5639,P.sash,3.36,0x546458],'371':[0xa4563c,P.sash,3.61,0x56605f],
 '279':[0xb96243,P.sash,3.27,0x4a6c55],'277':[0xa95c42,P.sash,3.27,0x52634e],
 '577':[0x9c5438,P.tower,3.4,0x3c6456],'543':[0x9d432c,P.sash,3.76,0x325259],
 '333':[0xb66a49,P.hall,3.63,0x45674f],'334':[0xb56846,P.classic,3.43,0x395f4e]
};
// side, width of steps, risers, rise, tread and landing depth. Both the
// voxel treads and the exterior geometry are derived from these plans.
const archiveEntries={
 '555':[2,4.21,6,.161,.35,1.06], '537':[2,6.26,7,.162,.367,1.12],
 '565':[2,5.02,5,.168,.33,.95], '571':[2,5.26,6,.159,.342,.94],
 '371':[3,3.66,3,.14,.33,1.53], '341':[0,3.18,4,.15,.34,.72],
 '306':[2,3.42,4,.157,.34,.81], '309':[0,2.79,3,.167,.339,1.25],
 '577':[1,6.44,4,.15,.36,1.45], '279':[2,3.75,4,.156,.324,.93]
};
export const thresholds={...archiveEntries,...facultyEntries,...lifeEntries};
export const oldDoor=new Set([...Object.keys(thresholds),'333','334','543']);
const handrail=(F,y,d,w,c,skip=0)=>{
 const {box,rect}=F;
 for(const s of [-1,1]){
  const span=(w-skip)*.5,x=s*(w+skip)*.25;
  box(x,y+.82,d,span,.095,.135,c);
  box(x,y+.074,d,span,.089,.12,c);
  rect(x,y+.14,d,span,.7,c,P.baluster,Math.ceil(span*5.5),1);
 }
};
function pavilionDoor(F,t){
 const {f,r,plaque,wall,box,lip,rect,beam,flight,hood,arch}=F,id=f.id;
 const [,w,n,rise,step,d]=t,b=n*rise;
 const black=id==='306',java=id==='555',school=id==='537',luyou=id==='565',clinic=id==='279',tan=id==='341';
 const family=id==='309'||tan||id==='371';
 const head=Math.min(b+2.53,f.rise-.118);
 const a=Math.min(w*.378,1.79),color=oldFinish[id][0],green=oldFinish[id][3];
 flight(w,n,rise,step,d);
 wall();
 box(0,.04,.119,2*a+.36,head-.016,.246,0x6c432f,P.brick);
 rect(0,b,.255,a*2,head-b,0x35241d,P.lacquer);
 for(const s of [-1,1]){
   const x=s*a/2;
   rect(x,b+.17,.267,a-.183,.53,0x674331,P.lacquer);
   rect(x,b+.785,.267,a-.179,head-b-.931,0x355152,P.glass,1.56,1.42);
   box(.104*s,b+.92,.302,.039,.39,.044,0xddbc6b);
   box(s*(a+.085),b,.29,.176,head-b,.164,0xb79163);
 }
 if(black||java||school||tan){
   const z=.334,H=head-.14;
   const curve=black?.696:java?.489:.41;
   const col=black?0xc49a71:0xa35b3b;
   for(let j=0;j<16;j++){
     const u=Math.cos(j*Math.PI/16),v=Math.cos((j+1)*Math.PI/16);
     const q=F.p;
     {
       const glass=black?[0x8a3227,0xc38029,0x2a6176,0x4b7351][j%4]:0x304448;
       F.m.tri(q(0,H,z),q(u*a,H+curve*Math.sin(j*Math.PI/16),z),q(v*a,H+curve*Math.sin((j+1)*Math.PI/16),z),glass);
     }
     if(j%2===0)beam([0,H,z+.02],[a*u,H+curve*Math.sin(j*Math.PI/16),z+.023],.044,timber);
   }
   arch(0,H,z+.039,2*a,curve,.182,col);
   box(0,H-.061,z+.048,2*a+.04,.101,.157,0x664233);
   if(black)rect(0,H-.47,z,2*a-.04,.375,0xffffff,P.fanlight,11,2);
 }else box(0,head,.247,a*2+.62,.17,.24,cream);
 if(id==='371'||id==='309'){
   floors(F,(low,Y,j)=>{
     const depth=id==='371'?1.647:1.29;
     const length=r*2+.38;
     box(0,low-.021,depth/2,length,.245,depth+.14,stone);
     for(let i=0;i<=4;i++){
       const x=(r-.363)*(i/2-1);
       if(Math.abs(x)<.7)continue;
       box(x,low+.14,depth-.168,.416,Y-low-.166,.461,color,P.brick);
       box(x,low+.01,depth-.168,.537,.593,.531,0x865b44);
       box(x,Y-.482,depth-.168,.565,.236,.585,0xc5a985);

     }
     if(id==='309'&&!j){
       for(let i=-2;i<=2;i++){
         const x=i*(r-.36)*.399;
         arch(x,2.693,1.457,2*(r-.36)*.195,.856,.251,color,.492,14);
         rect(x,3.588,1.31,2.351,.258,0x468399,P.tracery,7,1);
       }
     }
     handrail(F,low+.19,depth-.127,length-.394,timber,j?0:w);
     box(0,Y-.238,depth*.5,length+.32,.25,depth+.43,0x765036);
   });
   F.roof();
   box(0,f.height-.136,1.08,2*r+.44,.242,2.42,green,P.roof);
   wall();
   plaque(f.name,0,head+.148,.396,id==='309'?3.06:3.34,.72,2);
   if(id==='309'){
    // Low walking path with a white handrail beside the south veranda.
    for(const s of [-1,1]){
      const x=s*(w/2+1.51);
      box(x,-.109,2.33,2.96,.204,1.23,0xc2bfb0);
      beam([x-1.45,.92,2.86],[x+1.45,.92,2.86],.088,0xe1dcce);
      for(let i=-1;i<2;i++)box(x+1.45*i,.06,2.86,.09,.94,.09,0xd9d2c1);
    }
   }
   return;
 }
 if(!black){
   for(const s of [-1,1]){
     const x=s*(w*.5+.033);
     box(x,.02,d,.43,head+.525,.46,color,P.brick);
     box(x,.03,d,.612,b+.544,.65,stone);
     box(x,head+.23,d,.631,.273,.64,cream);
     beam([x,head-.298,d],[x,head+.452,d+.58],.14,0x925630);
   }
   if(clinic)box(0,head+.52,.82,w+1.4,.273,1.86,0xc9bd9f);
   else hood(0,head+.701,d*.646,w+1.68,d+2.03,school?.98:.74,green);
 }
 const words=id==='565'?'陆祐堂':f.name;
 if(school||luyou){
   F.wall(f.levels-1);
   const Y=f.height-1.223;
   box(0,Y,.313,4.55,.991,.352,0x4c3529,P.lacquer);
   plaque(words,0,Y+.079,.498,4.326,.828,2);
   for(const s of [-1,1])for(let k=0;k<3;k++){
     box(s*(2.23-k*.102),Y-.137+k*.233,.281,.155,.212,.235,0xb78a44);
   }
 }else{
   F.wall(Math.floor((head+.46)/f.rise));
   const y=black?head+.995:java?head+1.639:head-.375;
   const W=clinic?3.94:3.14;
   const z=black||java?.327:d+.286;
   box(0,y-.062,z-.091,W+.212,.852,.173,java?0x826581:0x593a24);
   plaque(words,0,y,z+.01,W,.738,java?5:clinic?1:2);
 }
 if(id==='571'||luyou||clinic){
   wall();
   const legend=clinic?'门诊部':luyou?'地理科学与规划学院':'物理学院';
   plaque(legend,-a-.764,1.611,.359,1.064,.462,5);
   plaque(luyou?'中山大学':f.id+' 栋',a+.674,1.848,.311,.856,.364,4);
 }
}

// The entrance to Lingnan Hall has a bowed glass curtain and a pair
// of stone lions. Facets follow one continuous arc across both floors.
function rotunda(F,t){
 const {m,p,wall,f,box,drum,flight,beam,plaque}=F;
 flight(...t.slice(1));
 const a=(i,y,d=0)=>{const phi=(i/14-.5)*1.993;return p((6.25+d)*Math.sin(phi),y,(6.25+d)*Math.cos(phi)-3.22);};
 for(let j=0;j<2;j++){
   wall(j);
   const low=j*f.rise,high=low+f.rise;
   for(let i=0;i<14;i++){
     m.quad(a(i,low),a(i+1,low),a(i+1,high),a(i,high),0x436264,P.curtain,1,2.4,i);
     for(const y of [low+.024,high-.289]){
       m.quad(a(i,y,.116),a(i+1,y,.116),a(i+1,y+.242,.116),a(i,y+.242,.116),0xbcb598);
     }
     m.beam(a(i,low,.051),a(i,high,.051),.089,0x333939);
     if(!j)m.beam(a(i,high-.27,.055),a(i+1,high-.27,.055),.43,0x857e69);
   }
 }
 wall();
 for(const s of [-1,1]){
   box(s*1.801,.34,2.741,.41,3.18,.573,stone);
   const x=s*3.214,z=3.39,c=0x9f9c88;
   box(x,.02,z,.958,.756,.901,c);
   box(x,.77,z,1.136,.162,1.117,cream);
   drum(x,.91,z,.387,.706,c,7,.3);
   drum(x,1.411,z+.185,.362,.421,c,8,.279);
   drum(x,1.568,z+.403,.182,.203,stone);
   for(const v of [-1,1]){
     box(x+v*.215,1.722,z+.093,.163,.196,.197,c);
     box(x+v*.189,.95,z+.32,.153,.386,.206,stone);
   }
 }
 // raised entry deck matching the leading step
 box(0,-.05,2.27,5.62,.65,1.71,stone);
 wall(1);
 box(0,3.544,3.196,6.29,.917,.29,0x4f4d3d);
 plaque('岭南堂',0,3.618,3.351,3.102,.736,2);
 plaque('LINGNAN HALL',0,3.27,3.369,3.17,.3,2);
 F.roof();drum(0,f.height-.15,-.306,5.699,.371,0x6a7a64,16);
}
function gallery(F){
 const {r,f,box,wall,roof,plaque,hood,rect,beam}=F;
 const length=Math.min(32,2*r-.29);
 const count=Math.max(1,Math.round(length/3.65));
 for(let j=0;j<2;j++){
  wall(j);
  for(let i=0;i<=count;i++){
    const x=length*(i/count-.5);
    box(x,j*f.rise,1.53,.508,f.rise,.55,0xa35036,P.brick);
    box(x,j*f.rise+.16,1.53,.664,.428,.713,stone);
    box(x,(j+1)*f.rise-.397,1.53,.705,.317,.767,cream);
    if(!j)for(const s of [-1,1])beam([x,2.71,1.51],[x+s*.737,3.377,1.51],.147,timber);
  }
  box(0,(j+1)*f.rise-.256,.805,length+.912,.29,2.09,0x7b4836);
 }
 wall(1);handrail(F,f.rise+.036,1.465,length,cream);
 wall();box(0,.022,.781,length+.42,.317,1.968,stone,P.deck);
 roof();hood(0,f.height-.14,.6,length+2.31,4.248,1.36,0x325259);
 wall(1);plaque('博物馆',0,f.rise*2-.987,1.948,3.969,1.036,2);
}
function blackRoof(m,f,sign){
 const {pos,cap,post,hip,box}=craft(m,f,.198,sign);
 cap();
 const y=f.height+2.04;
 hip(-2.21,y,-2.654,4.74,4.74,1.52,2.344,0x365c46);
 for(let i=0;i<4;i++)post(-2.21,y+1.52+i*.28,-2.654,.49-i*.085,.288,i%2?0x8d7951:0x485846,8,.344-i*.075);
 post(-2.21,y+2.54,-2.654,.096,.44,0x626551,8,.015);
}
export function classics(m,f,sign,bands){
 const t=archiveEntries[f.id];
 if(t){
   const edge=frontOf(bands,t[0]);if(!edge)return;
   const F=frontage(m,f,edge,sign);
   if(f.id==='577')rotunda(F,t);
   else pavilionDoor(F,t);
   if(f.id==='306')blackRoof(m,f,sign);
 }
 if(f.id==='543'){
   const e=frontOf(bands,1);
   const wing={...e,wide:16.85,at:(x,y,z)=>e.at(x+e.wide/2+14.04-8.425,y,z)};
   gallery(frontage(m,f,wing,sign));
 }
}
