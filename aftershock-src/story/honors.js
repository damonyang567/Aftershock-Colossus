// The player marks a first on their own run. The world rule in laurel.js
// consumes that marker once, without sharing the player's private save.
export const schema='u8';
const names=['','airRadio','airCassette','airPot','airWatch'];
const seeded=q=>q.remix||q.daily||q.ticket?.seed;
function mark(code){
 if(typeof me!=='undefined'&&me)spawn({player:me,'story/honors':code});
}
export function payHonors(){
 for(const t of changed('story/honors','player')){
  const name=names[t['story/honors']];
  if(name&&t.player)spawn({player:t.player,laurel:{name,step:1}});
  destroy(t);
 }
}

// The grade and the saved best both change inside award. Compare against
// the prior book so replays and individual legs never award a second time.
export function honorClear(q,award){
 const b=q.profile,id=q.mission.id;
 if(seeded(q)||q.practice||!q.shift&&(q.side||id<1||id>64))return award(q);
 const earned=q.shift?Object.values(b.shiftWins).includes(3):
  Object.keys(b.wins).some(n=>n>=1&&n<=64&&b.wins[n]);
 award(q);
 if(earned)return;
 if(q.shift){
  if(q.shiftDone&&q.stars===3)mark(4);
 }else if(b.wins[id])mark(1);
}

// Called at pickup and at the final choice, before writing the new flag.
export function honorTape(q){
 const intel=q.profile.intel,id=q.mission.id;
 if(seeded(q)||q.shift||id<1||id>96||intel[id])return;
 let count=0;
 for(let i=1;i<=96;i++)if(intel[i])count++;
 if(count===7)mark(2);
}
export function honorEnding(q){
 if(!seeded(q)&&!q.shift&&q.mission.id===64&&!(q.profile.endings&7))mark(3);
}
