// Solo actions are stamped round(clock * 60) + 1. While a rocket is
// in the air a few *existing* ticks between the display and the next
// possible input can already be solved. Never anticipate a control.
// Do not cross a local strike that has not reached the room log yet.
export class FlightBuffer{
 constructor(){this.reset();}
 reset(){this.through=-1;this.end=-1;this.previous=-1;this.step=1;}
 target(goal,clock,edits,available,delivery){
  for(const a of edits){
   if(a.tool===250||a.tool===29)this.reset();
   else if(a.tool===43&&!a.alt)this.end=Math.max(this.end,a.tick+578);
   else if(a.tool===42&&a.alt)this.end=Math.max(this.end,a.tick+96);
   else if(a.tool===12&&!a.alt)this.end=Math.max(this.end,a.tick+248);
   else if(a.tool===4&&a.alt||a.tool===44&&a.alt)this.end=Math.max(this.end,a.tick+105);
   else if(a.tool===41)this.end=Math.max(this.end,a.tick+277);
   else if(a.tool===0||a.tool===8)this.end=Math.max(this.end,a.tick+(a.tool===8?213:93));
  }
  this.step=Math.min(4,Math.max(1,goal-this.previous));this.previous=goal;
  if(!available||this.end<=goal)return goal;
  let horizon=Math.min(this.end,clock+1,goal+4);
  for(const p of delivery.out.values())horizon=Math.min(horizon,p.a.tick);
  if(horizon>goal)this.through=Math.max(this.through,horizon);
  return Math.max(goal,horizon);
 }
 // Build the buffer with individual confirmed pictures. Jumping four
 // ticks in one request would hold the last pose as the rocket left.
 next(goal,target,last){
  if(target<=goal)return target;
  if(last<goal)return goal;
  const skip=1+Math.floor((last-goal)/this.step);
  return Math.min(target,goal+skip*this.step);
 }
 waiting(data,goal){
  return data.tick>goal&&data.tick<=this.through&&!data.sync&&!data.boot&&!data.caught;
 }
}
// Stamp a solo edit against the next uncommitted piece of the moving
// scene. Network play always uses the common room clock. The stamp is
// part of the original room record, so repeat visits use the same turn.
export class Playhead{
 constructor(){this.reset();}
 reset(){
  this.confirmed=-1;this.debt=0;this.window=12;this.sent=-1;
  this.issued=-1;this.waiting=-1;this.expires=0;
 }
 reply(data){
  if(data.sync||data.boot||data.caught){this.debt=0;return;}
  this.confirmed=data.tick;this.debt=data.busy?data.stats.behind:0;
  this.window=data.stats.batchSpan||12;
 }
 accept(a,owner){
  this.sent=Math.max(this.sent,a.tick);
  if(a.tool===250||a.owner===owner&&a.tick===this.waiting)this.waiting=-1;
 }
 blocked(wall){return this.waiting>=0&&wall<this.expires;}
 stamp(wall,flight){
  if(this.debt<=24||this.confirmed<0)return wall;
  // A reply can be queued on the display thread. Include that work
  // and any command already sent, even across an idle interval.
  // While in debt the session publishes a picture one step after
  // consuming a command. An idle jump to a booked action therefore
  // ends at the action plus one, not a full batch past each input.
  const lead=flight?this.window:0;
  const end=Math.max(this.sent+1,this.confirmed+lead)+12*Math.max(0,flight-1);
  const at=Math.max(this.issued+1,end);
  if(at>=wall)return wall;
  this.issued=this.waiting=at;this.expires=wall+30;
  return at;
 }
}
