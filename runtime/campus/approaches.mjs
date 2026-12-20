import {thresholds} from './heritage.mjs';
import {frontOf,sides} from './fronts.mjs';
import {homes,landingPlans,fronts} from './estate.mjs';

export function entrances(f){
 const t=thresholds[f.id],pair=homes.includes(f.id);
 if(!t&&!pair)return [];
 const e=frontOf(sides(f),t?t[0]:fronts[f.id]??0);
 return !e?[]:t?[t]:landingPlans(f,e);
}
export function walks(features){
 const result=[];
 for(const f of features){
   const doors=entrances(f);if(!doors.length)continue;
   const e=frontOf(sides(f),doors[0][0]);
   for(const [,w,n,rise,run,d,off=0] of doors){
     const [x,,z]=e.at(e.wide/2-off,0);
     result.push([x,z,Math.sin(e.angle),-Math.cos(e.angle),d+n*run,w/2]);
   }
 }
 return result;
}
