// The spare receives the regular control log and only the turns already
// seen on screen. The main solver can spend unused countdown time on
// the actual upcoming impacts. Neither clock invents a player input.
export function unbind(worker){
 if(!worker)return;
 worker.onmessage=()=>{};
 try{worker.postMessage({standDown:true});}catch{}
 try{worker.terminate();}catch{}
}
export class Lead{
 constructor(){
  this.coast=null;this.span=98;this.shots=[];this.check=null;this.shadow=null;this.ready=this.on=this.invalid=false;
  this.shown=this.booked=-1;this.fire=this.end=-1;this.peak=0;
 }
 prepare(peer,generation,track,crew=false,teamCity=false){
  // Two active views can share a machine. Give each page the rest
  // of the fuse as soon as its independent replacement is healthy.
  this.crew=crew;this.span=crew?172:98;
  this.proven=-1;this.askAfter=track.start+6;
  this.shadow=peer;this.generation=generation;this.fire=track.fire;
  this.end=this.fire+278;this.seed=track.seed;this.anchor=track.start;
  const fail=()=>{if(peer===this.shadow)this.invalid=true;};
  let begun=0;
  peer.onmessage=e=>{
   if(peer!==this.shadow)return;
   const v=e.data;
   if(v.start){if(begun++)fail();return;}
   if(!v.standby||v.generation!==generation||!v.good){fail();return;}
   if(v.checkpoint){
    // Only an exact, already displayed turn is evidence that the
    // live replacement can accept an intervention on this machine.
    if(!this.crew||!this.ready||!Number.isInteger(v.tick)||v.tick<=this.anchor||v.tick>this.shown)fail();
    else this.proven=Math.max(v.tick,this.proven);
   }else if(v.tick!==this.anchor)fail();
   else this.ready=true;
  };
  try{peer.onerror=fail;peer.onmessageerror=fail;}catch{}
  try{peer.postMessage({boot:true,touch:false,generation,game:2,standby:track,crew,teamCity});}
  catch{this.clear();}
 }
 clear(){
  const peer=this.shadow;
  this.shadow=null;this.ready=this.on=this.invalid=false;
  this.booked=this.shown;this.fire=this.end=-1;this.peak=0;this.check=this.coast=null;this.shots.length=0;
  unbind(peer);
 }
 // The quick path is only for airborne rockets. Every uncertain
 // path and every other tool still uses the live chronological copy.
 // An edit at or beyond the last requested tick cannot invalidate
 // any forecast. The worker has not yet integrated the next step.
 // Keep presenting the valid prefix, even when the room clock trails
 // that worker by only one turn. A reset still interrupts immediately.
 follows(commands){
  return this.on&&this.ready&&!this.invalid&&!this.coast&&!this.check&&
   commands.length>0&&commands.every(a=>a.tool!==250&&a.tick>=this.booked);
 }
 test(worker,commands){
  const a=commands[0];
  if(!this.on||!this.ready||this.invalid||this.coast||this.check||this.shots.length||
    commands.length!==1||a.tool!==0||a.tick<=this.shown||a.tick>=this.booked)return false;
  try{worker.postMessage({generation:this.generation,air:a});this.check=a;return true;}
  catch{return false;}
 }
 merge(rows,queue,partial=false){
  const a=this.check;
  this.check=null;
  if(!a||!rows?.length||rows[0].at!==a.tick)return false;
  let last=rows.at(-1).at;
  if(partial){
   if(!this.ready||!this.on||!this.shadow||this.invalid)return false;
   // The unmutated forecast is valid only up to the last complete
   // picture for which every segment was proven free. Keep using
   // those pictures while the second solver catches up in order.
   let n=queue.length;
   while(n&&queue[n-1].tick>last)n--;
   if(!n||queue[n-1].tick<=a.tick)return false;
   queue.length=n;last=queue[n-1].tick;
   this.coast={end:last,action:a};
  }else if(!queue.some(q=>q.tick===last))return false;
  let j=0;
  for(const q of queue){
   if(q.tick<a.tick||q.tick>last)continue;
   let added=0;
   while(j<rows.length&&rows[j].at<=q.tick){
    const e=rows[j++];
    const at=e.index??(e.at===q.tick?q.effects.length:rows[1].index);
    q.effects.splice(at+added++,0,e.event);
   }
   // Flight processes newer projectiles first. Keep any older
   // ones, including rockets which pass right over a fallen roof.
   q.rounds.push(rows[j-1].round);q.stats.events++;
  }
  this.shots.push(a);
  return true;
 }
 // Return a warm solver only if an actual future result must be
 // discarded. Otherwise the current one still owns all past commands.
 interrupt(){
  let next=null;
  if(this.on&&this.ready&&(this.coast||this.booked>this.shown)&&!this.invalid){
   next=this.shadow;this.shadow=null;
  }
  this.clear();return next;
 }
 present(data){
  this.shown=data.tick;
  if(!this.shadow||data.tick<=this.anchor)return;
  if(this.invalid||!this.on&&data.tick>=this.fire-32){this.clear();return;}
  if(data.tick>=this.end&&this.booked<=data.tick){this.clear();return;}
  try{
   const extra=this.shots.length&&data.tick>=this.shots[0].tick?this.shots.splice(0):null;
   const checkpoint=this.crew&&this.ready&&data.tick>=this.askAfter&&data.tick<this.fire+147;
   if(checkpoint)this.askAfter=data.tick+6;
   this.shadow.postMessage({generation:this.generation,
    follow:{start:data.tick,fire:this.fire,seed:this.seed,extra,checkpoint}});
  }catch{this.invalid=true;}
 }
 // A long countdown makes room for the expensive first fractures.
 // After ignition, leave room for another player's missile to arrive
 // before its first contact. Keep all genuine results through the
 // rolling limit and never change the time of an action.
 target(tick){
  let far=this.crew?Math.max(this.fire+87,tick+34):this.end;
  // In a shared fall the main worker can finish its first 87
  // steps before the fuse runs out. Use the rest of that time only
  // while the second worker proves it is keeping up independently.
  // Keep the entire extra interval inside the flight history.
  if(this.crew&&this.proven>this.anchor&&tick-this.proven<=18&&!this.shots.length){
   far=Math.max(far,Math.min(this.fire+183,this.proven+156));
  }
  return Math.min(tick+this.span,this.end,far);
 }
 request(tick){
  if(this.ready&&tick>this.fire-this.span-4&&tick<this.fire-32&&!this.invalid)this.on=true;
  if(!this.on||this.invalid)return tick;
  if(tick>=this.end){this.booked=tick;return tick;}
  // A slow receipt can shorten the next horizon, never roll back
  // a request that is still executing or duplicate a pending frame.
  const target=Math.max(tick,this.booked,Math.min(this.target(tick),Math.max(this.booked,this.shown)+3));
  this.booked=target;
  return target;
 }
 needs(tick){
  return !this.coast&&(!this.on||this.booked<tick||!this.invalid&&this.booked<this.target(tick));
 }
}
