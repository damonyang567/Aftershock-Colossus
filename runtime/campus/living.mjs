import {P,random} from './mesh.mjs';
import {frontage,frontOf,floors,stone,iron,cream} from './fronts.mjs';
import {flags} from './records.mjs';
const vegetation=0x385935,brick=0xb56950,beige=0xd8cbb4;
const lifts={'351':1,'353':3,'356':0,'364':2};
const refectories={'347':[0,'南草坪餐厅',0x37604f],'259':[0,'紫荆园',0x7c3349],
 '353':[0,'春晖园',0x97422d],'109':[3,'学五食堂',0x84412d],'359':[0,'松涛园',0x384841]};
export const lifeEntries={'259':[0,6.68,3,.155,.339,1.56],'347':[0,5.21,3,.154,.34,1.147],
 '353':[0,8.13,5,.163,.344,1.81],'315':[2,5.31,4,.163,.334,1.46]};
export function lifeProfile(f){
 if(f.id==='353')return [0xc78c6e,P.garden,3.59,0x635c51];
 if(f.id==='315')return [0xd8c5a9,P.college,3.22,0x5b7365];
 if(f.id==='259'||f.id==='347')return [0xb05337,P.classic,3.34,0x497155];
 if(f.id==='109')return [0xb28770,P.dorm,3.76,0xa28e77];
 if(f.style==='condo')return [0xc98b74,P.tower,3.345,0xa39988];
 if(f.style!=='dorm')return null;
 const c=f.id in lifts?0xe2dbca:f.floors>6?0xd3bca4:f.z>200?0xdccbb5:f.index%2?0xd4a688:0xceb59b;
 return [c,P.dorm,3.581,0x9b9082];
}
function lift(F){
 const {f,r,wall,roof,rect,box,beam}=F;
 const x=r>.5*36?r*.489:0;
 const twin=r>29,paint=0xb49868;
 for(const u of twin?[x,-x]:[x]){
   floors(F,(y,Y,j)=>{
     // Opaque tiled flank and projecting glazed lift tower.
     box(u,y,.674,3.479,Y-y,1.986,0xe1decf,P.tiles);
     rect(u,y+.082,1.684,3.028,f.rise-.121,0x3c5252,P.curtain,3,2,j*.628);
     for(const s of [-1,1]){
       box(u+1.627*s,y,1.744,.205,f.rise,.308,paint);
       box(u+1.766*s,y+.103,.812,.174,f.rise-.169,.289,0x998e7a);
     }
     box(u,y+.072,1.792,3.413,.153,.169,paint);
     if(!j){
       box(u,2.739,1.612,4.03,.224,2.311,0x95755c);
       rect(u,.058,1.761,2.121,2.558,0x797c76,P.curtain,2,1);
     }
   });
   roof();box(u,f.height-.071,.329,3.98,1.968,3.466,0xe2dac6,P.tiles);
   box(u,f.height+1.838,.33,4.263,.258,3.696,paint);
   rect(u,f.height+.566,2.071,2.314,.917,0x726f63,P.reed,2.314,.917,2.314);
 }
}
function balcony(F,shelter){
 const {f,r,wall,rect,box,lip,beam}=F;
 const width=r*2;
 const n=Math.max(2,Math.round(width/(shelter?3.72:3.58)));
 const b=width/n;
 const rand=random(f.index*947+F.side*9947+992);
 const paint=f.z<0?0x4a6960:0x616667;
 const tower=f.style==='condo',south=f.z>220;
 const min=f.id==='109'?3:f.id==='353'?2:1;
 floors(F,(y,Y,j)=>{
   if(j<min)return; // leave arcades open at grade
   const depth=tower?1.14:south?.877:1.041;
   // Continuous galleries with alternating utility bays and solid ends.
   box(0,y-.106,depth*.5,width+.074,.207,depth+.117,beige);
   box(0,y+.973,depth,width,.083,.123,paint);
   box(0,y+.107,depth,width,.192,.126,0xcfc3a4);
   if(tower)rect(0,y+.26,depth,width,.691,0x4d7375,P.curtain,n*2,1,j);
   else rect(0,y+.236,depth,width,.751,paint,P.baluster,n*15,1);
   for(let k=0;k<=n;k++){
     const x=k*b-r;
     if(k%2===0||k===n)lip(x,y,depth+.064,.19,f.rise,depth+.117,k%4===0?brick:beige,0,true);
     if(k===n)break;
     const u=x+.5*b;
     if((k+f.index)%7===2){
       rect(u,y+.22,depth-.058,b-.29,f.rise-.358,0xb78c71,P.reed,b-.29,f.rise-.358,b-.29);
     }else if(rand()<.22){
       const a=u-.612;
       // A short steel rack with an occasional cloth or planter.
       rect(a,y+.894,.785,.855,.67,[0x547589,0xcdbbad,0x7a5868,0x67594c][(j+k)%4]);
       rect(a,y+1.281,.793,.846,.055,0xe0cab6);
       beam([a-.49,y+1.587,.78],[a+.484,y+1.587,.78],.054,paint);
     }else if(rand()<.166){
       box(u+.358,y+1.969,.408,1.057,.69,.506,0xe4ddd0);
       rect(u+.238,y+2.014,.678,.615,.598,0x878b86,P.fan,1,1);
     }else if(rand()<.121){
       box(u,y+.846,depth-.118,1.217,.285,.385,0xae6448);
       box(u,y+1.125,depth-.12,1.135,.361,.361,vegetation,P.hedge);
     }
   }
 });
}
function corridor(F){
 const {r,f,rect,wall,box,beam,plaque,roof}=F;
 const x=r<12?0:(f.index%2?.49:-.49)*r;
 floors(F,(y,Y,j)=>{
   box(x,y,.408,3.21,f.rise,.906,0xbc8f71);
   rect(x,y+.155,.879,2.521,f.rise-.215,0x445c60,P.curtain,3,2,j*.58);
   const s=j%2?1:-1;
   if(j)beam([x-s*1.23,y+.173,.912],[x+s*1.221,Y-.093,.912],.126,0xb5a68b);
   else{
     rect(x,y,.931,2.367,2.416,0x375558,P.curtain,2,1);
     for(const k of [-1,1])box(x+k*.157,y+.86,.965,.055,.631,.068,cream);
   }
   for(const u of [-1,1])box(x+1.477*u,y,.891,.199,f.rise,.172,beige);
 });
 wall();
 box(x,2.811,1.163,4.041,.27,2.98,0x967059);
 plaque(f.id+' 栋',x,2.277,2.692,2.144,.781,0);
 roof();
 box(x,f.height-.031,-.88,3.413,1.642,3.723,0xba8369);
 box(x,f.height+1.512,-.857,3.773,.226,4.022,0xd7c09e);
}
export function housing(m,f,sign,bands){
 if(!['dorm','condo','canteen','crescent','garden'].includes(f.style))return;
 if(f.id==='161'||f.id==='162')return;
 const front=frontOf(bands,lifts[f.id]??(f.id==='181'?2:0),5.72);
 if(!front)return;
 const top=bands.filter(e=>e.outside&&e.wide>14.68).sort((a,b)=>b.wide-a.wide).slice(0,2);
 for(const edge of top){
   m.cell(f.x,f.z,1,Math.max(84,edge.wide));
   balcony(frontage(m,f,edge,sign),f.z>220);
 }
 m.cell(f.x,f.z,0,Math.max(f.height,85));
 if(f.id in lifts)lift(frontage(m,f,front,sign));
 else if(f.id!=='109')corridor(frontage(m,f,front,sign));
}

export function canteens(m,f,sign,bands){
 const row=refectories[f.id],t=lifeEntries[f.id];
 if(!row&&!t)return;
 const entry=frontOf(bands,row?.[0]??t[0]);if(!entry)return;
 const F=frontage(m,f,entry,sign);
 const {r,p,rect,lip,beam,box,wall,roof,plaque,hood,flight}=F;
 const tone=row?.[2]??0x2f6768,swim=f.id==='315',dinner=f.id==='109',song=f.id==='359';
 const span=Math.min(2*r-.448,song||dinner?21:swim?11.52:14.486);
 const upper=f.id==='353'||swim||f.id==='259';
 const y=t?t[2]*t[3]:.03;
 if(t)flight(...t.slice(1));
 wall();
 const depth=song?2.689:dinner?3.57:2.251;
 const z=dinner||song?1.02:.381;
 const h=Math.max(y+2.91,3.32);
 box(0,y,z*.292,span+.129,h-y,z*.615,0x403b34);
 rect(0,y,z,span,h-y,swim?0x426880:0x4c625f,P.curtain,Math.round(span/1.231),2,f.index);
 for(const s of [-1,1]){
   const x=s*1.436;
   rect(x,y+.135,z+.056,2.724,2.535,0x364e50,P.curtain,2,1);
   for(const u of [-1,1])box(x+.145*u,y+.88,z+.089,.061,.64,.072,cream);
   const c=t?t[1]*.543:.328*span;
   box(c*s,.022,depth-.251,.48,h,.527,song?brick:stone);
   box(c*s,.11,depth-.243,.665,.649,.617,cream);
   box(c*s,h-.168,depth-.244,.633,.182,.677,cream);
   for(const a of [1,2])box(s*(3.09+a*(span/2-3.09)*.406),h-.123,depth-.441,.158,.15,.211,0xffb368,P.light);
 }
 box(0,h,depth*.5,span+1.43,.236,depth+.987,dinner?0x775b4c:cream);
 box(0,h+.212,depth*.5,span+1.62,.131,depth+1.056,tone);
 const label=row?.[1]??'英东游泳馆';
 box(0,h-.736,depth+.524,6.151,1.013,.152,tone);
 plaque(label,0,h-.68,depth+.62,5.88,.897,6);
 if(upper){
   wall(1);
   const H=f.rise;
   lip(0,H+.164,.906,span+.832,.288,.969,0xb79878,0,true);
   rect(0,H+.481,.466,span,H-.762,0x415c62,P.curtain,Math.round(span/1.648),3,f.index);
   for(let i=-4;i<=4;i++)box(i*span*.124,H+.252,.785,.217,H-.28,.723,0xcaa07a);
   box(0,H+.596,1.32,span+1.66,.164,.416,stone);
   rect(0,H+.683,1.338,span+1.573,.719,iron,P.baluster,81,1);
   box(0,H+1.376,1.372,span+1.712,.079,.145,iron);
   if(swim){
     roof();hood(0,f.height+.458,-.811,span+1.82,6.98,1.968,0x4b7070);
   }
 }else if(dinner){
   // Angled covered approach at the west end, separate from the main doors.
   const sx=-Math.min(r-5.032,9.3);
   for(const s of [-1,1]){
     beam([sx-3.55,.118,2.8+s*.72],[sx+3.53,f.rise,2.8+s*.72],.34,0x868b88);
     beam([sx-3.55,1.129,2.8+s*.72],[sx+3.53,f.rise+1.04,2.8+s*.72],.122,iron);
     for(let i=0;i<8;i++)box(sx-3.5+i,.124+i*.487,2.8+s*.72,.08,.969,.08,stone);
   }
   for(let i=0;i<20;i++)box(sx-3.43+i*.348,i*f.rise/20+.032,2.8,.352,.178,1.32,0x737a7d,P.deck);
 }else if(f.id==='347'){
   wall(1);
   hood(0,h+.628,depth*.56,span+1.998,depth+1.82,1.087,0x426753);
 }
}
