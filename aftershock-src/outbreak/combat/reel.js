// Last Ride Out's eight Gale clicks. Sample a separate deterministic stream
// so a late join or a resumed frame can reconstruct the reel without saving
// any cards in the next room checkpoint or affecting the next paid roll.
import {galePool,stats} from './arsenal.js';

const clicks=[.32,.5,.7,.93,1.2,1.51,1.89,2.34];
export function cards(g){
 const all=galePool(g),ordinary=[],rare=[];
 let total=0,special=0,seed=(g.seed^0xc711b7e9)>>>0;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const w of all){
  total+=w.weight;
  if(w.rare){special+=w.weight;rare.push(w);}
  else ordinary.push(w);
 }
 function draw(group,except){
  let sum=0;
  for(const w of group)if(w!==except||group.length===1)sum+=w.weight;
  let ticket=next()*sum;
  for(const w of group)if((w!==except||group.length===1)&&(ticket-=w.weight)<0)return w;
 }
 const out=[];
 for(let i=0;i<clicks.length-1;i++)out.push(draw(next()*total<special?rare:ordinary,out[i-1]));
 out.push(draw(all,stats(g.prize)));
 return out;
}
export function reelIndex(g){
 if(g.post===2)return 8;
 if(g.post!==1)return -1;
 let index=-1;
 const elapsed=2.85-g.postTime+.000001;
 while(index<7&&elapsed>=clicks[index+1])index++;
 return index;
}
