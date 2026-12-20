// One reusable control channel per survivor in this room. A new page
// changes seat, while id continues to refer to the survivor's inventory.
export const schema={visitor:'player',id:'u32',seat:'u32',priorSeat:'u32',heat:'u32',reset:'u32',stamp:'u32',joined:'u32',retired:'u32',finalSave:'u32',
 buttons:'u8',edges:'u32',slot:'u8',respawn:'u32',x:'f32',y:'f32',z:'f32',eye:'f32',dx:'f32',dy:'f32',dz:'f32',startEdges:'u32',sight:'u32',
 aid:'u8',knifeCount:'u8',knifeStart:'u8',fields:'u8',fieldStart:'u8',signal:'u32',
 nextSeat:'u32',nextVisit:'u32',nextSeal:'u32',tossAim:'u32',service:'u32'};

// The final bank can outlive both the writer and the writer's predecessor.
// Keep only its original deadline, even if the rest of the exit is late.
export function closingStamp(h,tick){
 const at=h.finalSave;
 return h.seat&&h.joined>=h.heat&&at>=h.joined&&at>=h.reset&&at<=tick+18&&
  (!h.retired||h.retired===at)?at:0;
}

export function valid(h){
 return h.id&&h.seat&&Number.isFinite(h.x+h.y+h.z+h.eye+h.dx+h.dy+h.dz)&&
  h.eye>=.35&&h.eye<=2.35&&Math.abs(h.x)<=320&&Math.abs(h.y)<=155&&Math.abs(h.z)<=370;
}

// Only the input sampler advances the repeat clock. A second clock in
// the radar could step twice at the end of the initial hold and needed
// another scan of every player's walk input to check the same arrows.
export function chartRepeat(s,prev,next,now){
 const step=+!!next?.pressed-+!!prev?.pressed;
 if(step){
  s.zChartRepeat=step;s.zRepeatPad=s.zPad;s.zRepeatAt=now+.4;
 }else if(s.zChartRepeat){
  const held=+!!next?.held-+!!prev?.held;
  if(held!==s.zChartRepeat||s.zRepeatPad!==s.zPad||now<s.zRepeatLast)s.zChartRepeat=0;
  else if(now>=s.zRepeatAt){
   s.zRepeatAt=now+.14;s.zRepeatLast=now;
   return held;
  }
 }
 if(s.zChartRepeat)s.zRepeatLast=now;
 return step;
}

// Before the first save arrives we cannot tell which of several
// friends was writing. Keep only dates and seat numbers for at most
// two full rosters, never visitor references or playable inputs.
// Callers have already checked the room clock and reset.
export function rememberVisit(probe,q,stamp,tick,header=false){
 const {heat,reset,seat,joined}=q;
 const finalSave=closingStamp(q,tick),retired=q.retired||finalSave;
 if(!seat||!(retired?q.id||joined:joined&&(header||q.visitor&&valid(q))))return;
 const list=probe.visits||(probe.visits=[]);
 for(let i=0;i<list.length;i++){
  const old=list[i];
  if(old.seat!==seat||old.joined!==joined||old.heat!==heat||old.reset!==reset)continue;
  if(finalSave)old.finalSave=finalSave;
  // A confirmed retirement can shorten a quiet hand. Its stale
  // heartbeat cannot extend that deadline again.
  if(!retired&&(old.retired||stamp<=old.stamp)||retired&&old.retired>=stamp)return;
  old.stamp=stamp;old.retired=retired;
  return;
 }
 if(list.length===20){
  // A new friend can appear on the exact poll that confirms an
  // earlier writer. Reuse expired entries first. During churn keep
  // the first seats in the same order used for the election.
  let drop=-1,last=q;
  for(let i=0;i<list.length;i++){
   const h=list[i];
   if(tick-h.stamp>=105){drop=i;break;}
   if(h.joined>last.joined||h.joined===last.joined&&h.seat>last.seat){last=h;drop=i;}
  }
  if(drop<0)return;
  // Keep election order without allocating a discarded splice result.
  const row=list[drop];
  for(let i=drop+1;i<list.length;i++)list[i-1]=list[i];
  row.heat=heat;row.reset=reset;row.seat=seat;row.joined=joined;
  row.stamp=stamp;row.retired=retired;row.finalSave=finalSave;
  list[list.length-1]=row;
  return;
 }
 list.push({heat,reset,seat,joined,stamp,retired,finalSave});
}
