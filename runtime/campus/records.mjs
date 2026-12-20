// Public metre coordinates. Ranges for rigid stock use the native 1/80 cell
// and the one-half campus conversion, i.e. forty integer cells per metre.
import {localNames} from './localNames.mjs';
import {pad} from './elevation.mjs';
import {school} from './school.mjs';
import {context} from './context.mjs';
import {edges} from './edges.mjs';
export {paths,courtsAndWater} from './paths.mjs';
export const UNIT=.5;
export const CELLS=40;
export const GRID=[896,1440];
export const features=[];
let cursor=1;
for(const source of [school,context,edges])for(const [meta,bars,walls,posts,cap,hips] of source){
  let [id,name,floors,style,rise,step,rings,[x,z],ridge,partial]=meta;
  if(id==='YXB'){name='孙中山先生铜像';rise=4.18;ridge=3.235;}
  if(id==='369'){floors=1;rise=20.73;ridge=13.27;}
  if(id==='386')floors=6;
  if(id==='350')ridge=3.73;
  if(id==='492'){rise=4.715;ridge=8.56;} // eaves of the two lower aisles
  if(id==='333')ridge=8.93;
  if(id==='474')ridge=9.29;
  if(id==='536')rise=(18.26-.35-ridge)/3;
  if(id==='338'){floors=1;rise=6.32;}
  if(id==='486'){floors=4;rise=3.676;style='hall';ridge=2.88;}
  if(id==='104'||id==='408')ridge=3.64;
  if(id==='306')ridge=4.87;
  if(id==='E5'){rise=4.545;name='英东田径场南看台';}
  // The long building south of the grandstand is the model basin.
  if(id==='216'){name='船池实验室';style='basin';rise=4.09;floors=2;}
  // District heritage record HZ_01_0072. Both the shell and its stock
  // use a single storey. Roof heights here are model estimates.
  if(id==='371'){name='同舟轩·校友之家';floors=1;rise=4.17;}
  if(id==='565')name='陆祐堂';
  if(id==='555'){floors=2;rise=4.28;}
  if(id==='S1'||id==='S2'||id==='S3'){
    const main=id==='S1';
    name=main?'南门门楼':id==='S2'?'南门西侧门':'南门东侧门';
    style='portal';rise=main?6.72:4.12;ridge=main?2.74:1.83;
  }
  if(source===school&&!name)name=localNames[id];
  const levels=Math.ceil(floors/step),height=floors*rise;
  features.push({id,name:name||id+' 栋',district:source===school,from:source===school?'school':source===context?'osm':'study',
    floors,style,rise,step,rings,x,z,ridge,partial,...pad(x,z,rings[0],bars),bars,walls,posts,cap,hips,height,
    levels,slot:cursor,index:features.length});
  cursor+=levels;
}
export const byKey=new Map(features.map(f=>[f.id,f]));
for(const f of features){
  if(['gate','stone','pavilion','square','fountain','monument','grandstand','north','portal'].includes(f.style)){
    f.collar=cursor;cursor+=36;
  }
}
export const PLANT_START=cursor;
export const ROOM_START=cursor+6550;
let interior=ROOM_START;
for(const f of features)if(!f.collar){f.roomSlot=interior;interior+=f.floors;}
// A small reusable range is reserved for free furniture. A slot describes
// an individual live rigid body, never a replaced or re-used body id.
export const FITTING_START=interior,FITTING_LIMIT=72;
export const ENTRY_START=interior+FITTING_LIMIT;
export const SLOTS=ENTRY_START+school.length;
export const gates=new Set(['gate','stone','pavilion','square','monument','north','fountain','grandstand','portal']);
export const historical=new Set(['red','hall','villa','black','clinic','college','martin','grant','museum','chapel','library','restaurant']);
export const flags={south:1,east:2,north:4,west:8,deck:16,roof:32,detail:64};
export const tierY=(f,j)=>Math.min(f.floors,f.step*j)*f.rise;
export const pointIn=(ring,x,z)=>{
 let ok=false;
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const u=ring[i],v=ring[i+1],a=ring[j],b=ring[j+1];
   if((z<v)!==(z<b)&&x<(a-u)*(z-v)/(b-v)+u)ok=!ok;
 }
 return ok;
};
export const inBlock=(f,x,z)=>pointIn(f.rings[0],x,z)&&!f.rings.slice(1).some(p=>pointIn(p,x,z));
export const primary=['583','369','162','XT','302','301','258','216','EG'];
