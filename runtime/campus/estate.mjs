import {P} from './mesh.mjs';
import {frontOf,frontage,floors,cream,stone,timber} from './fronts.mjs';
import {localNames} from './localNames.mjs';
const school=new Set(['339','340','342','343','344','345','346']);
const doubles=new Set(['241','278','312']);
const terraced=new Set(['234','235','236','237']);
const fieldstone=0xbca58d,red=0x9f5238,green=0x39594a,violet=0x9973a2;
export const homes=Object.keys(localNames).filter(id=>id!=='309');
export const fronts={
 '116':2,'118':0,'241':2,'261':2,'268':3,'278':0,'280':2,
 '303':3,'304':2,'305':2,'308':0,'311':0,'312':0,'313':2,'316':0,'317':3,
 '318':3,'319':2,'324':2,'329':2,'332':1,'338':2,'378':2,'388':3,
 '410':0,'486':1,'513':2,'536':2
};
export function homePalette(f){
 const id=f.id;
 if(!homes.includes(id))return null;
 if(terraced.has(id))return [0xa6583e,P.sash,3.19,0x415e50];
 if(school.has(id))return [0xb15a40,id==='346'?P.sash:P.classic,3.04,0x4b6955];
 if(id==='338')return [0x9d503d,P.hall,3.09,0x574964];
 if(id==='486')return [0xb46348,P.hall,3.106,0x376752];
 if(id==='116'||id==='118')return [0xa54c3b,P.sash,3.72,0x4b6354];
 if(id==='317'||id==='319'||id==='311'||id==='536')return [0xae5a41,P.sash,3.962,0x446455];
 if(id==='261'||id==='268')return [0xa75941,P.sash,3.158,0x465853];
 const k=f.index%4;
 return [[0xa55434,0xab523e,0x974b39,0xb06841][k],k%2?P.classic:P.sash,[3.18,3.733,3.46,3.06][k],k<2?0x4b684e:0x356053];
}
// Separate landings are shared with the physical steps. Each semi-
// detached house gets two independently modelled porches.
export function landingPlans(f,edge){
 const d=fronts[f.id]??0,r=edge.wide*.5;
 const pair=doubles.has(f.id),big=f.id==='338'||f.id==='536'||f.id==='486';
 const W=Math.min(pair?2.48:big?5.58:3.081,r*.75);
 const count=big?6:pair?4:3;
 const plan=x=>[d,W,count,.154,.328,1.14,x];
 return pair?[plan(-r*.516),plan(r*.516)]:[plan(0)];
}
function board(F,x,w,floor,mode){
 const {box,rect,wall,plaque,f,hood,beam,arch}=F;
 const h=Math.min(3.142,f.rise-.576),porch=mode==='porch',pair=doubles.has(f.id),coat=terraced.has(f.id);
 const m=Math.min(1.26,w*.346);
 wall();
 box(x,floor,.164,2*m+.392,h-floor,.312,0x563826,P.lacquer);
 for(const sign of [-1,1]){
   const a=x+sign*m*.504;
   rect(a,floor+.656,.331,m-.129,h-floor-.754,0x30494a,P.glass,1.57,1.927);
   box(x+sign*.103,floor+1.016,.382,.054,.221,.072,0xc3a05d);
   box(x+sign*(m+.115),floor,.291,.179,h-floor,.229,cream);
 }
 box(x,h-.037,.181,2*m+.648,.206,.406,fieldstone);
 if(coat||porch){
   box(x,h+.23,.78,w+1.057,.211,1.599,cream);
   if(coat)for(const s of [-1,1])beam([x+s*w*.396,h-.33,.169],[x+s*w*.396,h+.279,1.019],.127,timber);
 }else{
   for(const s of [-1,1]){
     const u=x+s*w*.51;
     box(u,.139,1.133,.364,h+.195,.406,red,P.brick);
     box(u,.07,1.133,.481,.63,.51,stone);
     box(u,h+.099,1.133,.487,.159,.503,cream);
   }
   hood(x,h+.514,.88,w+.976,2.516,.95,f.id==='338'?0x634b71:green);
 }
 const marker=pair?(x<0?'甲':'乙'):f.id;
 if(school.has(f.id)||terraced.has(f.id)||pair||mode==='porch'){
   plaque(marker,x,h-.509,.416,pair?.49:1.097,.436,4);
 }else{
   const name=f.name;
   plaque(name,x,h-.438,1.367,Math.min(w+.28,name.length*.571),.584,2);
 }
}
function walkway(F,w,tone,span,archway=false){
 const {f,rect,box,wall,beam,arch}=F;
 const step=w/span;
 floors(F,(y,Y,j)=>{
   box(0,y,1.084,w+.397,.219,2.33,stone,P.deck);
   box(0,Y-.267,1.071,w+.72,.284,2.446,tone);
   for(let i=0;i<=span;i++){
     const x=i*step-w*.5;
     box(x,y,1.819,.39,Y-y,.454,tone,P.brick);
     box(x,y+.148,1.819,.554,.57,.551,stone);
     box(x,Y-.56,1.819,.563,.247,.541,cream);
     if(i===span)continue;
     const a=x+step/2;
     if(archway&&!j)arch(a,Y-1.059,2.055,step-.35,.838,.255,tone,.452,12);
     if(!j&&Math.abs(a)<2.34)continue;
     rect(a,y+.202,1.83,step,.95,0x5d4334,P.baluster,Math.ceil(step*5.7),1);
     box(a,y+1.104,1.831,step,.126,.167,cream);
   }
 });
}
function oldPublic(F){
 const {r,f,wall,roof,box,lip,rect,arch,hood,plaque,p,beam}=F,id=f.id;
 const b=f.rise;
 if(id==='338'){
   const tower=f.height;
   wall();
   for(const s of [-1,1]){
     box(s*3.11,0,.53,.814,tower,1.067,red,P.brick);
     box(s*3.11,tower-.369,.53,1.198,.21,1.174,cream);
     for(let k=0;k<2;k++){
       const x=s*(5.294+3.279*k);
       if(Math.abs(x)>r-.917)continue;
       rect(x,.947,.237,1.585,3.674,0x35475e,P.fanlight,4,8);
       arch(x,4.633,.267,1.61,.917,.214,0x8a4033,.173);
     }
   }
   arch(0,3.446,.369,4.633,1.77,.27,cream);
   roof();lip(0,tower+.097,.871,2*r,.47,.37,0x563e67);
   for(let i=-Math.floor(r);i<=r;i++)F.drum(i,tower+.131,.955,.174,.215,0x876989,8);
 }
 if(id==='486'||id==='116'||id==='118'||id==='536'||id==='378'){
   const w=Math.min(r*2-.737,id==='536'?42.769:31.321);
   const count=Math.min(11,Math.max(3,Math.floor(w/6.879)*2+1));
   walkway(F,w,0x9e5035,count,id!=='116'&&id!=='118');
   roof();
   hood(0,f.height+.158,.86,w+.822,4.477,1.635,green);
   wall();plaque(f.name,0,b-.793,2.371,4.352,.788,2);
 }
 if(id==='261'||id==='268'||id==='303'){
   wall();
   for(const s of [-1,1]){
     box(s*2.36,.027,1.097,.611,b-.016,1.192,0xa55c42,P.brick);
     lip(s*2.36,b-.334,1.855,.914,.187,.798,cream);
   }
   wall(1);arch(0,b+.033,1.659,4.142,1.316,.316,stone,.764,13);
   rect(0,b+.11,1.278,2.958,.747,0x2e463f,P.tracery,7,2);
 }
}

export function estate(m,f,sign,bands){
 const id=f.id;
 if(!homes.includes(id))return;
 const front=frontOf(bands,fronts[id]??0);
 if(!front)return;
 const F=frontage(m,f,front,sign);
 const {r,rect,wall,box,roof,beam,lip,plaque,hood}=F;
 const twin=doubles.has(id),block=terraced.has(id);
 const gallery=school.has(id)||['536','486','116','118','378','241'].includes(id);
 for(const plan of landingPlans(f,front)){
   const [,w,n,rise,run,d,off]=plan;
   F.flight(w,n,rise,run,d,off,false);
   board(F,off,w,n*rise,gallery?'porch':'canopy');
 }
 const width=2*r-.336;
 if(twin){
   floors(F,(y,Y,j)=>{
     box(0,y,.16,.61,Y-y,.523,red,P.brick);
     for(const s of [-1,1]){
       rect(s*r*.514,Y-.478,.272,r-.836,.246,id==='241'?0x578694:0x8b6254,P.tracery,12,1);
       if(j){
         const x=s*r*.51;
         box(x,y+.207,.539,r*.531,.211,1.225,stone);
         rect(x,y+.399,1.102,r*.481,.702,timber,P.baluster,22,1);
         box(x,y+1.103,1.109,r*.513,.105,.147,timber);
       }
     }
   });
   if(id==='278'){
     wall(f.levels-1);
     for(const v of [-.73,-.284,.284,.73])rect(v*r,f.height-.904,.276,.675,.624,violet,P.tracery,2,2);
   }
 }
 if(school.has(id)||block){
   const length=2*r-.456;
   if(id!=='346'){
     if(school.has(id))walkway(F,length,red,Math.max(3,Math.floor(length/6.32)*2+1));
     else{
       floors(F,(y,Y,j)=>{
        for(const s of [-1,1]){
         box(s*(r-1.953),y,.29,2.788,Y-y,1.207,red,P.brick);
         rect(s*(r-1.953),y+.73,.913,1.672,2.314,0x324547,P.glass,2.66,3.45);
         lip(s*(r-1.953),y+.582,1.071,2.065,.184,.231,cream);
        }
        lip(0,Y-.225,1.043,length,.252,1.15,fieldstone,0,true);
       });
       wall(1);rect(0,f.rise+.25,1.128,length-.56,.756,timber,P.baluster,42,1);
       box(0,f.rise+.978,1.12,length-.53,.099,.117,cream);
     }
     roof();hood(0,f.height+.206,block?-.214:.72,length+.923,block?3.641:4.617,.967,green);
     wall();plaque(f.id,0,f.rise-.654,block?1.293:2.378,1.134,.564,4);
   }else{
     wall();box(0,3.207,.74,11.41,.323,2.143,cream);
     for(const x of [-4.72,-2.21,2.21,4.72])box(x,0,1.514,.328,3.193,.376,red,P.brick);
   }
 }
 if(id==='388'||id==='311'||id==='317'||id==='319'||id==='536'){
   for(const e of bands){
     if(!e.outside||e.wide<6.65)continue;
     const A=frontage(m,f,e,sign);
     A.wall(1);
     const n=Math.max(1,Math.round(e.wide/3.74));
     for(let i=0;i<n;i++){
       const x=(i+.5)*e.wide/n-e.wide/2;
       A.rect(x,f.rise+.219,.174,e.wide/n*.656,.42,violet,P.tracery,5,1);
     }
   }
   if(id==='388'){
     wall(1);
     for(let i=0;i<3;i++)rect(0,f.rise+.912+i*.234,.23,4.324,.232,violet,P.tracery,16,1);
   }
 }
 if(id==='317'||id==='319'){
   roof();
   const y=f.height+.93*f.ridge;
   for(const x of id==='317'?[-3.57,3.57]:[r*.555]){
     box(x,y-2.192,-5.41,.922,3.251,.836,red,P.brick);
     box(x,y+.85,-5.41,1.073,.259,.962,cream);
     box(x,y+1.083,-5.41,.725,.107,.685,0x2b302c);
   }
 }
 oldPublic(F);
}
export function zheSheng(m,f,sign,bands){
 if(f.id!=='571')return;
 for(const dir of [0,2]){
   const F=frontage(m,f,frontOf(bands,dir),sign);
   const {r,drum,rect,lip,box,wall,roof}=F;
   const pitch=(2*r-1.314)/7;
   floors(F,(y,Y,j)=>{
     for(let i=0;i<=7;i++){
       const x=(i-3.5)*pitch;
       drum(x,y,.518,.34,Y-y,0x9f3629,10);
       drum(x,y,.518,.447,.198,cream,10);
       drum(x,Y-.325,.518,.463,.251,0xe1c690,10);
       if(i===7)continue;
       if(j===2){
         rect(x+pitch/2,y+.186,.213,pitch*.65,.49,violet,P.tracery,8,2);
         lip(x+pitch/2,y+.708,.252,pitch*.685,.076,.24,cream);
       }
     }
     if(j===1){
       box(0,y,.806,r*2+.263,.226,1.823,0xe2c596);
       for(let i=0;i<7;i++)rect((i-3)*pitch,y+.215,1.529,pitch-.14,.856,0x906786,P.tracery,12,3);
       box(0,y+1.041,1.53,r*2,.152,.207,0xcbb387);
     }
   });
   roof();
   box(0,f.height+.194,.702,r*2+.217,.24,1.926,0x764e77);
 }
}
