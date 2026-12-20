// A reset is an immutable room record too. Keep the previous history
// until the new marker has both appeared in the room and been applied.
// The network can coalesce change notifications. Retry the same marker,
// never a newer one that would erase the crew's first shots in a new run.
export function askReset(s,clock,wall,send){
 if(s.pendingReset)return;
 const tick=Math.max(s.resetTick+1,Math.round(clock*60));
 s.pendingReset={v:s.game,tick,began:wall,check:wall+280,tries:1};
 s.carrying=false;s.loading=true;
 send({v:s.game,tick,tool:250,seed:tick});
}
export function confirmReset(s,stamp,records,remove){
 const q=s.pendingReset;
 if(!q||q.v!==s.game||stamp<q.tick)return;
 s.pendingReset=null;s.loading=false;
 // A newer request by somebody else takes precedence. Only the
 // requester prunes, and only up to their own confirmed boundary.
 const old=[];
 for(const t of records())if(t.strike.v===q.v&&t.strike.tick<q.tick)old.push(t);
 for(const t of old)remove(t);
}
export function retryReset(s,wall,records,deliver,send){
 const q=s.pendingReset;
 if(!q)return false;
 if(q.v!==s.game){s.pendingReset=null;return false;}
 if(wall<q.check)return false;
 q.check=wall+435;
 for(const t of records()){
  const a=t.strike;
  if(a.v!==q.v||a.tool!==250||a.tick<q.tick)continue;
  // The session will ignore a duplicate, even after a second reset.
  if(wall-q.began>2600){
   s.loading=false;s.pendingReset=null;s.reset=0;s.runAgain=false;return true;
  }
  deliver(a);
  return false;
 }
 if(wall-q.began>2250){
  s.pendingReset=null;s.loading=false;s.reset=0;s.runAgain=false;return true;
 }
 if(q.tries++<4)send({v:q.v,tick:q.tick,tool:250,seed:q.tick});
 return false;
}
