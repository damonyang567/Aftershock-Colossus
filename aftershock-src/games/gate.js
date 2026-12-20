// Revision of the reporting code, independent of unrelated world releases.
export const revision=34;
// 1 asked, 2 offered a seat, 3 room refused, 4 room timeout,
// 5 ticket timed out, 6 ticket error, 7 no seat, 8 local fallback,
// 9 returned to a match already on this page. No room or request IDs.
export function countGate(map,mode,zombies,event){
 try{
  if(typeof me==="undefined"||!me)return;
  spawn({gateCount:{rev:revision,map,mode,zombies:+!!zombies,touch:+!!pointer.touch,event},player:me,ends:time.now+20});
 }catch{} // A diagnostic must never interrupt an actual join.
}
// Mode 5 is separate from join attempts. Three anonymous totals per
// quarter hour, split only by Riptide / other. Skip builders on live.
export function countVR(map,event){
 try{
  if(typeof me==="undefined"||!me||(me.builds&&!room.build))return;
  spawn({gateCount:{rev:revision,map:map===4?4:0,mode:5,zombies:0,touch:0,event},player:me,ends:time.now+20});
 }catch{}
}
