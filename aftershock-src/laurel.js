import {payHonors} from './story/honors.js';
export const schema={name:'text',step:'u32',done:'bool',error:'text'};
export const job={milestone:true};
// Only scored round markers have both a winner and points. A regular reset has neither.
export function step(){
 payHonors();
 for(const marker of changed('strike')){
  const a=marker.strike;
  if(a.tool!==250||!a.owner||a.x<100000)continue;
  for(const t of having('player','suit')){
   if(t.suit.radioID!==a.owner||t.suit.mode!==a.v)continue;
   if(a.v===2)spawn({player:t.player,laurel:{name:'meridianCrown',step:1}});
   if(a.x>=1000000)spawn({player:t.player,laurel:{name:'millionFall',step:1}});
  }
 }
 for(const medal of having('laurel'))if(medal.laurel.done)destroy(medal);
}
