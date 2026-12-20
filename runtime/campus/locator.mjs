import {localNames,synonyms} from './localNames.mjs';
import {features,inBlock} from './records.mjs';
import {frontOf,sides} from './fronts.mjs';
import {fronts,homes} from './estate.mjs';
import {thresholds} from './heritage.mjs';
import {entries} from './steps.mjs';
import {evaluateView,wallClearance,streetView} from './vantage.mjs';

const campus=features.filter(f=>f.district);
const normal=s=>s.replace(/[\s·，、～（）()\-号栋楼]/g,'').toLowerCase();
const extent=features.map(f=>{
 const a=f.rings[0],X=a.filter((_,i)=>!(i%2)),Z=a.filter((_,i)=>i%2);
 return {f,x:Math.min(...X),X:Math.max(...X),z:Math.min(...Z),Z:Math.max(...Z),
   h:f.top+f.height+f.ridge+2.4};
});
export const catalogue=campus.slice().sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
const alias={
  '492':'小礼堂 怀士堂 南草坪','XT':'惺亭 十字草坪 钟亭','306':'黑石屋 钟荣光旧居','565':'陆佑堂','333':'大钟楼 校史馆','371':'同舟轩 校友之家',
  '109':'学五饭堂 学五食堂 第五食堂','301':'熊德龙 园东湖','210':'广寒宫 新女学',
  '216':'拖曳水池 船池实验室','335':'南校图书馆 总馆','369':'新体育馆',
  '302':'英东体育馆','E5':'220 看台 东操场 东运动场 英东体育场 田径场 足球场',
  'YXB':'铜像 孙中山 中山像 中山先生纪念台 中间雕像 孙中山雕像','NG':'北门','YC':'乙丑进士','315':'游泳池',
  '262T':'三教','348':'一教','389':'二教','359':'松涛园 松涛食堂','386':'松园湖',
  '161':'东区新宿舍 公寓','162':'东区新宿舍 公寓','588':'学人馆 交流中心',
  '353':'春晖食堂','PAI':'北门牌坊 国立中山大学','EG':'东门'
};
export function lookup(text){
 const q=normal(text);
 if(!q)return catalogue;
 const exact=[],some=[];
 for(const f of catalogue){
   if(normal(f.id)===q||normal(f.name)===q)exact.push(f);
   else if(normal(f.id+' '+f.name+' '+(alias[f.id]||'')+' '+(localNames[f.id]||'')+' '+(synonyms[f.id]||'')).includes(q))some.push(f);
 }
 return exact.concat(some);
}
export function buildingAt(x,y,z,skip=null){
 return extent.find(b=>b.f!==skip&&b.h>=y&&x>=b.x&&x<=b.X&&z>=b.z&&z<=b.Z&&inBlock(b.f,x,z))?.f;
}
export const clearOfEaves=(x,y,z)=>extent.every(o=>wallClearance(o,x,y,z));
const fav={'YXB':-.199,'492':-.198,'335':1.374,'333':-.198,'334':-.198,'487':-1.767,'PAI':-.187,'216':-.065,
 '274':-3.042,'306':.105,'369':-2.87,'359':2.8,'301':2.084,'386':-2.3,'S1':Math.PI-.193,
 '161':2.95,'162':2.95,'YC':-1.76,'XT':-.2,'E5':.05,
 '210':.016,'302':3.163,'EG':.77,'583':-1.77,'353':2.84,'109':1.66,'350':-.235,
 '555':-.2,'565':-.18,'537':-.19,'371':1.13,'577':-1.77,'341':2.84,
 '279':-.18,'543':-1.768,'571':-.215,'309':2.84,'387':2.76,'392':1.54,'576':-1.77,'389':2.83};
const cameraCache=new Map();
export function observation(f){
 if(!cameraCache.has(f.id))cameraCache.set(f.id,evaluateView(f,extent,fav[f.id],fav[f.id]!=null));
 return cameraCache.get(f.id);
}
export function overview(f){return observation(f).view;}

const closeCache=new Map();
// Site-specific exceptions for long buildings, where the plan edge is
// far from the actual entry. Use a checked camera-to-lobby sight line.
const lobby={
 '302':[19,158,3,1,137.54,5.94],
 '275':[-267,357,3,-272.5,331.17,7.02],
 '161':[323,-245,2.12,340.9,-251.09,3.36],
 '181':[332.94,-457.2,1.875,332.94,-441.2,7.841],
 '274':[-182,353,2.5,-191,324.68,7.69],
 'S2':[-416,697,2,-410,677,3.2],'S3':[-380,701,2,-385,682,3.41],
 '216':[97,318,2.05,98,335,3.95],'369':[148,-306,4.5,103,-336,12.37],
 '571':[-255,-294,2.46,-258,-278,6.341],
 '486':[-436.818,244.345,1.875,-439.665,254.97,5.293],
 'YXB':[-270.44,40.82,5.035,-272.19,47.11,4.928],
 'E5':[-14,261,6,7.25,288,2.53],
 'PAI':[-118.8,-702,1.64,-127,-660.2,6.7]
};
export function closeup(f){
 if(!closeCache.has(f.id)){
   const faces=[],bands=sides(f).filter(a=>a.outside).sort((a,b)=>b.wide-a.wide);
   const add=(e,bias=0)=>{
     if(!e)return;
     const [x,,z]=e.at(e.wide/2-bias,0,.381);
     const nx=Math.sin(e.angle),nz=-Math.cos(e.angle);
     faces.push({x,z,nx,nz,width:e.wide,h:f.height+f.ridge*.672});
   };
   const entry=entries[f.id]?.[0],near=thresholds[f.id];
   if(entry){
     const [a,u,v,width,n,rise,run,d]=entry;
     const c=Math.cos(a),s=Math.sin(a);
     const depth=v+n*run*d;
     faces.push({x:f.x+u*c-depth*s,z:f.z+u*s+depth*c,nx:s*d,nz:-c*d,width:width+13,h:f.height+f.ridge,focus:f.id==='335'?8.11:6.5});
   }else if(near)add(frontOf(bands,near[0]),near[6]);
   else if(f.id==='543')add(frontOf(bands,1),-14.04);
   else if(homes.includes(f.id))add(frontOf(bands,fronts[f.id]??0));
   else if(['351','364','356','109','359'].includes(f.id))add(frontOf(bands,{'351':1,'364':2,'356':0,'109':3,'359':0}[f.id]));
   else if(fav[f.id]!=null){
     const yaw=fav[f.id];
     const view=bands.slice().sort((a,b)=>b.wide*Math.max(0,Math.cos(b.angle+yaw))**3-a.wide*Math.max(0,Math.cos(a.angle+yaw))**3);
     add(view[0]);
   }
   for(const e of bands.slice(0,3))add(e);
   let preferred;
   const a=lobby[f.id];
   if(a&&clearOfEaves(a[0],a[2],a[1])){
     const [x,z,y,X,Z,Y]=a,dx=X-x,dz=Z-z;
     preferred=[f.name,'近看立面 · F 落地',x,y,z,Math.atan2(dx,dz),Math.atan2(Y-y,Math.hypot(dx,dz))];
   }
   closeCache.set(f.id,preferred||streetView(f,extent,faces)||overview(f));
 }
 return closeCache.get(f.id);
}
