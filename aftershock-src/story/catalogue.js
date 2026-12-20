import {levels as hotel} from './opening.js';
import {levels as hollow} from './hollow.js';
import {levels as dam} from './riptide.js';
import {levels as ship} from './capsize.js';
import {levels as beach} from './miami.js';
import {levels as rail} from './heists.js';
import {levels as last} from './finale.js';
import {actOf,mapOf} from './rooms.js';
export {actOf,mapOf};
const roster=[];
for(const list of [hotel,hollow,dam,ship,beach,rail,last])for(const job of list)roster[job.id]=job;
export const level=id=>roster[id];
export function unlocked(book,id){
 if(!mapOf(id))return false;
 if(book.wins[id]||id===1)return true;
 if(id<=64)return !!book.wins[id-1]&&((id-1)%8!==0||!!book.choices[id-1]);
 return !!book.wins[8*actOf(id)];
}
export function firstUnfinished(book){
 for(let i=1;i<=64;i++)if(!book.wins[i]||i%8===0&&!book.choices[i])return i;
 return 64;
}
export const dailyToken=()=>0x80000000+(+new Date().toISOString().slice(0,10).replaceAll('-',''));
export const isDaily=token=>token>=0x80000000;
export function hash(x){
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return (x^(x>>>16))>>>0;
}
// Side jobs stand on their own. No end-of-chapter broadcasts in a remix.
// Today's course and its wind, light, route and additional objective are
// entirely reproducible, independent of the owner's pending story edits.
export function challenge(seed,previous=0){
 const slots=[];
 for(let i=65;i<=96;i++)if(i!==previous)slots.push(i);
 return slots[hash(seed)%slots.length];
}
export function nextSeed(){
 return crypto.getRandomValues(new Uint32Array(1))[0]&0x7fffffff||1;
}
export function routeFor(id,book,seed,tune,exact){
 const level=roster[id],act=actOf(id);
 const choice=(act-1)*8;
 const alternate=exact===0||exact===1?exact:seed?hash(seed+3)&1:tune.route||book.choices[choice]===2;
 const route=+(!!alternate&&!!level.alt?.length);
 const mission={...level,steps:(route?level.alt:level.steps).slice()};
 if(route&&level.altClean!=null)mission.clean=level.altClean;
 let rule='';
 if(seed){
  const variation=hash(seed+1)%5;
  mission.light=[19,64,118,164,208,234][hash(seed+4)%6];
  mission.weather=hash(seed+5)%4;
  const base=mission.intel?.at;
  if(base&&(variation===0||variation===1)){
   // Intercept a signal from the fixed recorder or get there in person.
   // Begin here. The normal route remains physically intact on return.
   const scan=variation===0;
   const obj={kind:scan?'scan':'go',at:base.slice(),label:mission.intel.label,
    goal:scan?'Trace the carrier signal':'Collect the first dispatch',r:3.6,hold:1.35,
    hint:scan?'Focus on the recorder and hold it in view.':'Follow the signal. Use flight to clear obstructions.'};
   // Avoid repositioning the shooter before a precision demolition.
   if(scan){mission.steps.unshift(obj);rule='Trace';}
   else{mission.steps.push(obj);rule='Courier';}
   mission.seconds+=scan?7:32;mission.par+=scan?3:15;
  }else if(variation===2){
   mission.seconds=Math.max(mission.par+6,Math.round(mission.seconds*.65));rule='Short fuse';
  }else if(variation===3){
   mission.weather=3;mission.light=205;rule='Storm watch';
  }else{
   const end=mission.steps[mission.steps.length-1];
   mission.steps.push({kind:'scan',at:end.at.slice(),hold:2.1,label:'Last signal',goal:'Transmit the damage report',hint:'Face the last marker and hold it steady.'});
   mission.seconds+=6;mission.par+=3;rule='Witness';
  }
 }
 return {mission,route,rule};
}
