// Scene randomness is deliberately shared across devices. It cannot
// identify a grip or a firing player. Mix the page start into its seat.
export function pageNumber(id,wall,clock){
 const text=id+"@"+wall+"+"+clock;
 let n=2166136261;
 for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619);
 n=Math.imul(n^(n>>>16),2246822507);
 return (n^(n>>>13))>>>0||1;
}
export function shotNumber(owner,index){
 let n=owner^Math.imul(index,2654435769);
 n=Math.imul(n^(n>>>16),2146121005);
 n=Math.imul(n^(n>>>15),2221713035);
 return (n^(n>>>16))>>>0;
}
// A fresh visit to a vacant city starts a new run. A reload during
// play, a second player and a trip back from the other world all
// preserve the current run. Never delete prior records on entry.
export function freshVisit(edits,now,crew,second=0){
 if(crew||!edits.length||now<0)return null;
 let reset=-1,first=Infinity,last=-1,count=0,trafficOnly=true,when=0,stamped=true;
 for(const e of edits)if(e.tool===250&&e.tick>reset)reset=e.tick;
 for(const e of edits){
  if(e.tick<=reset||e.tool===250)continue;
  if(e.tool!==20)trafficOnly=false;
  if(!e.issued)stamped=false;
  else when=Math.max(when,e.issued);
  first=Math.min(first,e.tick);last=Math.max(last,e.tick);count++;
 }
 const idle=trafficOnly?480:1200;
 // World time pauses when the last person leaves. A week-old flight
 // can still be one tick in the past. Real seconds are consulted once,
 // here on arrival, never in the simulation or in command ordering.
 // Old saves with no timestamps keep their original clock policy.
 const elapsed=now-last>=idle&&now-first>=idle;
 const vacant=stamped&&when>0&&second-when>=(trafficOnly?22:60)&&now>last;
 if(!count||!elapsed&&!vacant)return null;
 // This mark precedes the first local input. An old packet arriving
 // out of order cannot rewind the newly occupied room past this point.
 return {tick:now,tool:250,seed:now};
}
export function restoreProgress(progress,packet){
 if(!progress||packet.tick<progress.begin)progress={begin:packet.tick,goal:packet.goal,percent:0};
 const remaining=Math.max(0,packet.goal-packet.tick);
 const span=Math.max(1,packet.goal-progress.begin);
 progress.percent=Math.min(99,Math.max(progress.percent,Math.floor(100*(1-remaining/span))));
 progress.goal=packet.goal;
 return progress;
}
