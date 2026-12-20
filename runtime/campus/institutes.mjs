// Wing treatments and entries. Styles are applied to complete ring edges
// and storeys, not to a floating façade in front of the building.
import {P} from './mesh.mjs';
import {frontOf,frontage,floors,cream,stone,iron} from './fronts.mjs';
export const facultyFinish={
 '104':[0xa85e47,P.college,3.53,0x4a675c],'258':[0xb3664b,P.college,3.81,0x929278],
 '260':[0xd3c2ab,P.tower,3.18,0xa9a096],'262':[0xc3b59e,P.tower,3.65,0x8f9184],
 '262T':[0xb56747,P.college,3.74,0x98856a],'266':[0xb36a53,P.college,3.76,0x847d6b],
 '269':[0xca866d,P.college,3.52,0x898476],'274':[0xbb745d,P.college,3.61,0x526653],
 '275':[0xb3654d,P.college,3.59,0xb4af9a],'348':[0xae5b3e,P.college,3.75,0x877d6c],
 '386':[0xb96943,P.college,3.41,0x41604e],'387':[0xa75538,P.college,3.539,0x497258],
 '389':[0xab5940,P.college,3.42,0x644739],'392':[0xddd5c6,P.tower,3.2,0x536356],
 '392b':[0xb66c54,P.college,3.15,0x4a6356],'393':[0xb86749,P.college,3.34,0x4c6350],
 '394':[0xb55c41,P.college,3.82,0x416453],'408':[0xa34f39,P.college,3.58,0x426356],
 '471':[0xbc836e,P.tower,3.94,0x9c9381],'474':[0xe5d9bf,P.tower,3.44,0xb76947],
 '498':[0xa04e3a,P.classic,3.926,0x5b6857],'558':[0xc79373,P.college,3.58,0x7e827a],
 '576':[0xe3d8c3,P.sash,2.98,0xb5aa94],'586':[0xbc9a7c,P.tower,3.32,0xb2a088],
 '588':[0xad5843,P.tower,3.55,0x897a65],'583':[0xbd997c,P.tower,3.28,0x89847c]
};
export const facultyEntries={
 '104':[0,5.87,5,.156,.344,1.56],'258':[0,10.38,8,.17,.368,1.94],
 '260':[2,8.214,5,.163,.382,1.5],'262':[1,9.43,4,.159,.389,1.02],
 '262T':[0,8.1,5,.161,.354,1.54],'266':[1,6.95,5,.152,.378,1.628],
 '348':[2,7.39,6,.163,.357,1.442],'386':[0,10.74,10,.164,.41,2.032,-5.18],
 '387':[0,12.41,7,.165,.387,1.79],'389':[0,11.48,4,.163,.4,1.94],
 '392':[3,6.56,4,.16,.36,1.29],'392b':[0,6.41,6,.157,.37,1.61],
 '393':[2,7.55,6,.157,.364,1.759],'394':[0,8.47,7,.153,.39,1.788],
 '408':[1,8.79,5,.165,.381,1.677],'471':[0,7.521,6,.15,.37,1.459],
 '474':[1,9.53,6,.156,.353,1.753],'498':[1,9.282,11,.16,.352,1.43],
 '558':[0,6.38,5,.16,.381,1.39],'576':[1,12.86,17,.159,.396,1.96],
 '586':[1,9.52,7,.163,.356,1.63],'588':[0,11.58,4,.16,.425,2.62]
};
const ivory=0xe6dcc1,glass=0x467076,brass=0xbb8e48;
const upperDeck=new Set(['258','408','576','387','386','389','498','474','394','588']);
function hall(F,plan){
 const {f,p,wall,rect,box,lip,beam,flight,drum,arch,plaque}=F,id=f.id;
 const [,w,n,rise,run,d]=plan,Y=n*rise,W=.5*w;
 const H=f.rise*(upperDeck.has(id)?2:1);
 const h=Math.max(Y+2.48,H-.32);
 const masonry=facultyFinish[id][0];
 const light=id==='474'||id==='576'?ivory:0xd5c6ad;
 const awning=id==='386'||id==='387'||id==='408'||id==='474'||id==='392';
 const accent=id==='392'?0x993929:id==='387'?0x74442f:awning?masonry:light;
 const classic=id==='258'||id==='408'||id==='498';
 const terrace=id==='576',wide=terrace||id==='387'||id==='588';
 const far=d+.48;
 flight(w,n,rise,run,d,0);
 // Transoms and clear side screens between piers.
 for(let j=0;j<Math.ceil(h/f.rise);j++){
   wall(j);
   const y=j?f.rise:Y,top=Math.min((j+1)*f.rise,h);
   box(0,y,.14,w+.762,top-y,.336,0x423831);
   rect(0,y,.326,w,top-y,glass,P.curtain,Math.max(4,Math.round(w/1.13)),Math.max(1,(top-y)*.61),f.index);
   for(const s of [-1,1]){
     box(s*(W+.142),y,.498,.491,top-y,.975,masonry,P.brick);
     box(s*(W+.147),y+.054,.985,.275,top-y-.074,.11,light);
   }
 }
 wall();
 for(const sign of [-1,1])for(let j=0;j<(w>8?2:1);j++){
   const x=sign*(.721+j*1.45);
   box(x,Y,.364,1.422,2.426,.09,iron);
   rect(x,Y+.131,.417,1.301,2.192,0x3b6065,P.curtain,1,1,f.index);
   box(x-sign*.49,Y+.54,.477,.049,1.39,.078,brass);
 }
 if(classic){
   const radius=W*.618, spring=Y+2.76;
   wall(1);
   arch(0,spring,.866,2*radius,Math.min(2.916,radius),.49,ivory,.489,26);
   for(const s of [-1,1]){
     wall();
     box(s*(radius+.23),Y,.593,.46,spring-Y,.564,ivory);
   }
 }
 const columns=id==='387'?6:id==='258'||id==='576'?4:wide?4:2;
 for(let i=0;i<columns;i++){
   const x=(i/(columns-1)-.5)*(w+.492);
   const fluted=id==='258'||id==='387',tall=upperDeck.has(id);
   const r=tall?.415:.303,depth=far-.24;
   wall();
   box(x,.013,depth,r*2.69,Y+.433,r*2.653,stone);
   box(x,Y+.418,depth,r*2.56,.127,r*2.562,ivory);
   for(let j=0;j<(tall?2:1);j++){
     wall(j);
     const b=j*f.rise+(j?0:Y+.54),q=j===0&&tall?f.rise:h;
     if(fluted){
       drum(x,b,depth,r,q-b,accent,14);
       if(id==='258')for(let l=0;l<9;l++){
         const a=l*Math.PI/8;
         beam([x+r*Math.cos(a),b,depth+r*Math.sin(a)],[x+r*Math.cos(a),q,depth+r*Math.sin(a)],.044,0xb1a389);
       }
     }else box(x,b,depth,r*2,q-b,r*2.178,accent,accent===masonry?P.brick:0);
   }
   box(x,h-.341,depth,r*2.286,.114,r*2.4,stone);
   box(x,h-.216,depth,r*2.689,.22,r*2.731,ivory);
 }
 const z=far+.62;
 wall(upperDeck.has(id)?1:0);
 box(0,h,z/2,w+2.56,.343,z,light);
 box(0,h+.267,z/2,w+2.841,.181,z+.33,0xe3dbbf);
 for(let i=-1;i<=1;i++)box(i*W*.613,h-.064,far*.643,.533,.076,.164,0xffe8c4,P.light);
 const plate=id==='576'?'伍舜德图书馆':id==='588'?'学人馆':f.name;
 if(classic&&id==='258'){
   F.m.tri(p(-W-1.38,h+.451,.48),p(W+1.38,h+.451,.48),p(0,h+3.04,.48),masonry,P.brick);
   for(const s of [-1,1]){
     beam([s*(W+1.611),h+.394,.669],[0,h+3.138,.669],.355,ivory);
     beam([s*(W+.016),h+.477,.648],[0,h+2.614,.648],.126,cream);
   }
   plaque('外国语学院',0,h+1.233,.516,4.846,.957,6);
   plaque('SCHOOL OF FOREIGN LANGUAGES',0,h-.111,z+.205,8.522,.532,2);
 }else{
   const size=Math.max(2.84,Math.min(w-.416,plate.length*.965+.456));
   const b=h-.583;
   const kind=id==='392'?3:id==='387'||id==='386'||id==='498'?6:id==='474'?1:id==='576'?5:2;
   box(0,b-.044,z+.091,size+.393,1.113,.264,kind===6?0x695038:0xa48a63);
   plaque(plate,0,b,z+.238,size,1.016,kind);
   if(id==='408')plaque('生命科学学院',0,Y+3.33,.673,1.99,1.988,7);
 }
 if(id==='386'||id==='387'){
   for(const s of [-1,1]){
     const x=s*(W+1.44);
     wall();
     box(x,0,z+.17,1.63,Y+.206,1.63,stone,P.deck);
     if(id==='387'){
       drum(x,Y+.188,z+.17,.622,.726,stone,8,.38);
       drum(x,Y+.771,z+.479,.429,.489,stone);
       for(const q of [-1,1])box(x+q*.262,Y+.265,z+.613,.204,.497,.28,stone);
       box(x,Y+.818,z+.839,.415,.215,.227,0x938873);
     }else{
       box(x,Y+.121,z+.163,1.77,.594,1.75,0x426138,P.hedge);
     }
   }
   const legend=id==='386'?'管理学院MBA':'管理学院';
   const bx=-W-1.64;
   for(let i=0;i<legend.length;i++){
     const y=H+3.954+(legend.length-i)*1.229;
     wall(Math.floor(y/f.rise));plaque(legend[i],bx,y,.442,1.17,1.094,6);
   }
 }
 if(id==='498'){
   wall(1);
   for(const s of [-1,1]){
     for(let i=0;i<=8;i++)box(s*(W+.44),.181+i*.211,d+run*(n-.5)-i*.446,.107,.934,.101,ivory);
     beam([s*(W+.44),1.13,d+run*(n-.5)],[s*(W+.44),Y+1.119,d],.123,ivory);
   }
 }
}

// New and old wings have different mullion spacing, shades, balcony
// depth and cladding. Each floor carries its own parts.
function screens(F,entry,front,face){
 const {f,r,wall,rect,lip,box,beam,arch,hood,roof}=F;
 const id=f.id,[brick,k,bay]=face;
 const w=2*r;
 const n=Math.max(2,Math.round(w/bay)),b=w/n;
 const dorm=id==='588',art=id==='104',cloister=id==='576',classic=['258','408','498'].includes(id);
 const fin=['262','262T','558','348','389','576','586','394','392b','393'].includes(id);
 const lab=['558','471','266','392','260','262','586','392b','393','394'].includes(id);
 const tile=id==='392';
 const flat=id==='474';
 const accent=art||id==='408'?0xc18b6f:tile?0xebe6dc:flat?0xe6e4cd:0xd7cab0;
 const X=front&&entry?entry[1]*.5+1.125:0;
 floors(F,(y,Y,j)=>{
   if(tile){
     rect(0,y+.012,.078,w,.55,0xe4dfd3,P.tiles);
     rect(0,Y-.65,.085,w,.64,0xd5d2c8,P.tiles);
   }
   if(flat||lab||art||classic){
     lip(0,Y-.416,.329,w+.11,.291,.376,accent,tile?P.tiles:0);
     rect(0,Y-.52,.328,w,.087,flat?0xd18c53:0x91877c);
   }
   if(dorm&&j>=2){
     const z=F.side===2?1.711:1.016;
     box(0,y-.169,z/2,w,.237,z,accent);
     rect(0,y+.197,z,w,.846,iron,P.baluster,Math.ceil(w*5),1);
     box(0,y+.985,z,w,.104,.135,cream);
     box(0,y+.033,z,w,.18,.14,stone);
   }
   for(let i=0;i<n;i++){
     const x=-r+(i+.5)*b;
     if(j<(upperDeck.has(id)?2:1)&&Math.abs(x-(entry?.[6]||0))<X)continue;
     if(cloister&&j>=1&&j<=3){
       rect(x,y,.235,b+.01,Y-y,0xd7cbb4,P.tiles);
       rect(x,y+.014,.27,b*.59,Y-y-.015,0x445856,P.curtain,2,2,i);
       if(j===3){
         arch(x,Y-.646,.343,b*.586,.557,.18,cream,.163,9,false);
         rect(x,Y-.642,.374,b*.57,.53,0x547178,P.glass,2,.59);
       }
     }else if(lab&&i===Math.floor(n*.5)&&!front&&w>12){
       rect(x,y,.391,b,Y-y,0x507277,P.curtain,3,2,i*.34);
       for(const s of [-1,1])lip(x+s*b*.49,y,.51,.214,Y-y,.538,accent,0,true);
     }else if((fin||classic)&&i%2===0){
       lip(x-b*.468,y,.42,.281,Y-y,.447,accent,0,true);
     }
     if(dorm&&i%2===0&&j>=2){
       box(x-b*.49,y,.561,.328,Y-y,1.125,brick,P.brick);
     }else if((lab||id==='389')&&i%3===1){
       const u=x+b*.279;
       lip(u,y+.279,.552,.84,.576,.572,0xbdb8a7,0,true);
       rect(u,y+.296,.563,.532,.529,0x848e8a,P.fan,1,1);
       rect(u+.329,y+.353,.568,.125,.412,0x989990,P.reed,.125,.412,.125);
     }else if(art){
       rect(x,y+.17,.186,b*.705,.489,0xcf9867,P.tracery,5,1);
     }
   }
 });
 roof();
 if(art||id==='408'){
   const z=1.04;
   F.m.quad(F.p(-r,f.height+.418,z),F.p(r,f.height+.418,z),F.p(r,f.height+1.552,-1.59),F.p(-r,f.height+1.552,-1.59),0x36594f,P.roof,w,3,1);
   box(0,f.height+.267,.424,w+.259,.209,1.52,0x496657);
   for(const s of [-1,1])beam([s*(r-.865),f.height+.445,z],[s*(r+.16),f.height+.882,z+.141],.165,0x4b7162);
 }
 if(flat){
   box(0,f.height+.235,-.457,w+.34,.551,2.14,0xb7673f,P.roof);
   box(0,f.height+.726,-.626,w+.057,.191,1.078,0xe2ab7a);
 }
 if(dorm){
   for(const x of [-r+.45,0,r-.45])box(x,f.height+.087,-.358,.484,1.89,.5,brick,P.brick);
   box(0,f.height+1.856,-.357,w+.105,.246,.922,stone);
 }
}
function clockTower(F){
 const {f,box,rect,wall,roof,hood,p,m,beam}=F;
 const h=f.height;
 floors(F,(y,Y,j)=>{
   if(j<2)return;
   box(0,y,.212,8.148,Y-y,1.095,0xe6dfc9);
   rect(0,y,.82,4.69,Y-y,0x456263,P.curtain,4,2.61,j);
   for(const s of [-1,1]){
     box(3.39*s,y,.891,.696,Y-y,.375,ivory);
     box(2.793*s,y,.772,.143,Y-y,.156,0xc18355);
   }
   box(0,Y-.33,.772,8.316,.261,.907,ivory);
 });
 roof();
 box(0,h+.18,-2.642,8.15,5.972,7.38,0xe9e0c7);
 box(0,h+.49,-2.642,8.52,.32,7.762,0xac5b3d);
 for(let j=0;j<4;j++){
   const l=j*Math.PI*.5,dx=Math.cos(l),dz=Math.sin(l),z=j%2?4.154:3.767;
   const point=(x,y,v=0)=>p(x*dx+(z+v)*dz,h+3.338+y,-2.642+(z+v)*dx-x*dz);
   for(let i=0;i<32;i++){
     const pt=(k,r,v=0)=>point(r*Math.cos(k*Math.PI/16),r*Math.sin(k*Math.PI/16),v);
     m.tri(point(0,0),pt(i,1.928),pt(i+1,1.928),0xfaf3db);
     m.quad(pt(i,1.928),pt(i+1,1.928),pt(i+1,2.15),pt(i,2.15),0x473f31);
   }
   for(let i=0;i<12;i++){
     const c=Math.cos(i*Math.PI/6),s=Math.sin(i*Math.PI/6);
     m.beam(point(1.597*c,1.597*s,.044),point(1.829*c,1.829*s,.044),.122,iron);
   }
   m.beam(point(0,0,.061),point(-.98,.612,.061),.136,iron);
   m.beam(point(0,0,.105),point(1.203,.833,.105),.083,iron);
 }
 box(0,h+5.897,-2.642,8.621,.479,7.841,0xd0b585);
 hood(0,h+6.648,-2.642,9.52,8.667,2.523,0xb55c3c);
}
function annex(F){
 const {f,rect,wall,roof,hood,beam,box,lip,plaque}=F,id=f.id;
 if(id==='474')clockTower(F);
 if(id==='104'||id==='408'){
   for(const s of [-1,1]){
     const x=s*(F.r-2.388);
     floors(F,(y,Y,j)=>{
       box(x,y,-.385,4.342,Y-y,2.992,0xa5563f,P.brick);
       for(let i=-1;i<=1;i++)rect(x+i*.979,y+.312,1.126,.794,f.rise-.596,0x37565a,P.curtain,1,3,j);
       lip(x,Y-.227,1.23,4.478,.225,.268,cream);
     });
     roof();
     box(x,f.height,-.834,4.38,1.232,4.097,0x995039,P.brick);
     hood(x,f.height+1.476,-1.198,5.796,5.557,1.937,0x385549);
   }
 }
 if(id==='386'||id==='394'){
   // Landings and paired diagonal flights visible in profile.
   const x=F.r-1.775,z=1.62;
   for(let j=0;j<Math.min(4,f.floors-1);j++){
     const b=j*f.rise;
     wall(j);
     for(let q=0;q<=1;q++){
       const sx=x-q*1.42,start=b+q*f.rise*.5;
       const a=q?1:-1;
       for(let k=0;k<11;k++)box(sx,start+k*f.rise/22,z+a*(1.357-k*.274),1.358,.19,.282,stone,P.deck);
       beam([sx+.642,start+.87,z+1.37*a],[sx+.642,start+.87+f.rise*.5,z-1.37*a],.078,iron);
       for(const k of [0,5,10])box(sx+.642,start+k*f.rise/22,z+a*(1.357-k*.274),.076,.909,.076,iron);
       box(x-.71,start-.117,z+1.494*a,2.997,.179,.809,cream);
     }
   }
 }
 if(id==='262'||id==='266'||id==='558'||id==='471'){
   const x=F.r-2.064;
   floors(F,(y,Y,j)=>{
     box(x,y,.153,3.014,Y-y,1.11,0xae9f89);
     rect(x,y,.712,2.83,Y-y,0x35636b,P.curtain,3,2,j);
     for(const u of [-1,0,1])lip(x+u*1.33,y,.848,.144,Y-y,.19,0xe4dcc8);
   });
   roof();box(x,f.height-.04,-.736,3.201,1.342,3.136,stone);
   box(x,f.height+1.278,-.71,3.64,.194,3.62,0xd6d1c9);
 }
}
export function institutes(m,f,sign,bands){
 const face=facultyFinish[f.id];
 if(!face)return;
 const plan=facultyEntries[f.id];
 const front=plan&&frontOf(bands,plan[0]);
 for(const edge of bands){
   if(!edge.outside||edge.wide<9.68)continue;
   m.cell(f.x,f.z,2,Math.max(76,f.height,edge.wide));
   screens(frontage(m,f,edge,sign),plan,edge===front,face);
 }
 if(front){
   m.cell(f.x,f.z,0,Math.max(f.height,80));
   const F=frontage(m,f,front,sign);
   const shift=plan[6]||0;
   // One door is set west of the centre of the lakeside wing.
   const portal=shift?frontage(m,f,{...front,at:(x,y,z)=>front.at(x-shift,y,z)},sign):F;
   hall(portal,plan);annex(F);
 }
}
