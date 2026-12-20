import {subtract} from '../../aftershock-src/solid/runs.js';
import {entryRun,threshold,soffit,head,panel,jamb} from './entry.mjs';
import {historical} from './records.mjs';

export function openPassage(d,rows){
 const hole=entryRun(d,-d.w,0,d.back,d.w,head,d.front);
 const left=[];
 for(const a of rows)subtract(a,hole,left,[]);
 return left;
}
export function leaves(d,at){
 const {leaf:t,w}=d,wood=historical.has(d.f.style);
 return [-1,1].map(s=>entryRun(d,s*at,threshold,t-2,s*(at+w),soffit,t+2,wood?8:47,wood?.72:.16));
}
export function addEntry(s,d,frame,register){
 const {back:b,leaf:t,w}=d;
 const casing=[
    entryRun(d,-w,0,b,w,threshold,t+6,45),
    entryRun(d,-w,threshold,b,3-w,soffit,t-3,6,.82),
    entryRun(d,w-3,threshold,b,w,soffit,t-3,6,.82),
    entryRun(d,-w,soffit,b,w,head,t+5,6,.82)
 ];
 function add(rows,flag){
   const node=s.add('wall',rows,frame,0,{solid:true,bay:0});
   node.entry=flag;
   return register(s,node,d.slot,flag);
 }
 const jambs=add(casing,jamb),sliders=add(leaves(d,0),panel);
 s.entries.push({d,jambs,sliders});
}
