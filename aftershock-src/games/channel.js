import {roundMap} from './rounds.js';
// Every page owns its own immutable inputs. A seat also advertises a
// rolling count of its most recent inputs. Only advance past a sender's
// time once the count for that exact interval has arrived. This is a
// pacing hint, never a substitute for an input or a change to its tick.
const windowSize=96,tolerance=39;
function advance(cursor,clock,dt,bound,quiet){
 const slack=bound-cursor-dt;
 const speed=1+Math.max(-.32,Math.min(.35,(slack-(quiet?0:1))*.092));
 const next=Math.max(clock-tolerance,Math.min(bound,cursor+dt*speed));
 return quiet&&dt>0&&bound-next<.1?bound:next;
}
// A player's motion and their seat take different paths through the room.
// Bind an independent time report to the original sender, turn and full
// count. Two fields arriving on different updates cannot advance a clock.
// The sender uses the complete count, including durable steering commands.
function sealWord(id,turn,n){
 let h=Math.imul(id^0x9e3779b9,0x85ebca6b)^Math.imul(turn,0xc2b2ae35)^Math.imul(n,0x27d4eb2f);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 return ((h^(h>>>15))&0xffffff00|n)>>>0;
}
// A sender can briefly disappear before any copy of a shot arrives.
// Stay at the last complete count for at most the existing pacing
// window. Release old leases gradually, even with no further packets.
// This is only a ceiling. Never authorise a turn from an old receipt.
export function silenceLimit(q,clock,epoch){
 const at=q.known;
 if(!(q.regular>=3&&at>epoch&&at>0&&q.latest===at&&q.complete)||
    clock<q.idleUntil&&q.high<=q.idleBefore)return Infinity;
 const age=clock-at;
 if(age>=2*tolerance)return Infinity;
 return age<=tolerance?at:at+2*(age-tolerance);
}
export class Receiver{
 constructor(){
  this.sources=new Map();this.nextClean=0;this.epoch=-1;this.cursor=-1;this.wall=-1;
 }
 source(owner){
  let q=this.sources.get(owner);
  if(!q){
   q={marks:[],high:-1,known:-1,latest:-1,contact:-1,checked:-1,count:-1};
   this.sources.set(owner,q);
  }
  return q;
 }
 read(a){
  if(!roundMap(a.v)||a.tick<=this.epoch)return;
  if(a.tool===250){
   this.epoch=a.tick;
   for(const q of this.sources.values()){
    q.marks=q.marks.filter(r=>r.t>a.tick);q.checked=-1;
   }
   return;
  }
  if(!a.owner)return;
  const q=this.source(a.owner),t=a.tick;
  if(t<q.high-windowSize-tolerance)return;
  // The session also treats duplicate network deliveries as one edit.
  for(const r of q.marks)if(r.t===t&&r.seed===a.seed&&r.tool===a.tool)return;
  q.marks.push({t,seed:a.seed,tool:a.tool});
  if(t>q.high)q.high=t;
  q.checked=-1;
  if(q.marks.length>64)q.marks=q.marks.filter(r=>r.t>q.high-windowSize-tolerance);
 }
 count(owner,through){
  const q=this.sources.get(owner);
  if(!q)return 0;
  let n=0;
  for(const r of q.marks)if(r.t<=through&&r.t>through-windowSize)n++;
  return n;
 }
 // An alternate report may prove that the primary clock is unnecessarily
 // old. It can never stand in for a missing command, abolish a lease,
 // shorten the wait for an actively controlled object, or move a shot.
 pulse(suit,id,clock){
  if(!suit||suit.radioID!==id||!id||!(clock>this.epoch&&clock>0&&clock<=0xffffffff))return;
  const n=this.count(id,clock);
  if(n>255)return;
  suit.clearTurn=clock;suit.clearMark=sealWord(id,clock,n);
 }
 newer(c,suit,clock){
  if(!suit||suit.radioID!==c.owner||!c.through||c.through<=this.epoch)return c;
  const at=suit.clearTurn,seal=suit.clearMark,n=seal&255;
  if(!(at>c.through&&at>=clock-24&&at<=clock&&at-c.through<windowSize)||
    !seal||sealWord(c.owner,at,n)!==seal)return c;
  if(this.count(c.owner,at)!==n||this.count(c.owner,c.through)!==c.posts)return c;
  const lane=this.source(c.owner);
  const q=lane.fresh||(lane.fresh={owner:c.owner,through:0,posts:0});
  q.through=at;q.posts=n;return q;
 }
 // A tab waking from sleep never holds the rest of the room hostage.
 // If its link is lost the existing ordered replay is still the fallback.
 seal(c,clock){
  const a=c.through;
  if(!a||a>clock+180)return clock-9;
  const q=this.source(c.owner);
  q.contact=clock;
  if(a>q.latest){
   // Measure transit only on a new heartbeat. A sleeping tab repeats
   // the same value. Its age is not evidence of a slower connection.
   // Rise immediately on jitter, decay by a tick per good sample.
   const delay=clock-a;
   // A variable connection may deliver a first shot several ticks
   // after its ordinary heartbeat. Allow 7 extra ticks of silence,
   // dropping one for every five consecutive stable deliveries.
   q.unsteady=q.latest>=0&&q.lastDelay!==delay?35:Math.max(0,(q.unsteady||0)-1);
   q.lastDelay=delay;
   q.transit=Math.max(0,delay,(q.transit||0)-1);
   // Spawn can coalesce several sends into one delivery. Keep the
   // observed reporting period as well, excluding long suspensions.
   // A single stalled packet can hide a rocket and both notices.
   // Establish an actual run of timely updates before protecting the
   // gap. A sleeping tab sending one update a second can't qualify.
   const stride=a-q.latest,elapsed=clock-q.arrivedAt;
   if(q.latest>=0&&elapsed>23&&q.high<=q.latest){
    // A long silence that ended with no command was probably an
    // idle tab. Don't repeat the wait unless this player acts again.
    q.idleBefore=q.latest;q.idleUntil=clock+1800;
   }
   q.regular=q.latest>=0&&stride<=15&&elapsed>=0&&elapsed<=15?
    Math.min(3,(q.regular||0)+1):0;
   q.arrivedAt=clock;
   if(q.latest>=0&&stride<tolerance)q.period=Math.max(3,stride,(q.period||3)-1);
   q.latest=a;
  }
  if(a!==q.checked||c.posts!==q.count){
   q.checked=a;q.count=c.posts;
   const got=this.count(c.owner,a);
   q.gap=got<c.posts;q.complete=got===c.posts;
   if(q.complete)q.known=Math.max(q.known,a);
  }
  if(q.latest<clock-87)return clock-9;
  if(q.gap)this.gap=true;
  return Math.max(clock-tolerance,q.known);
 }
 // An empty seat can coast after one reporting interval. A stopped
 // heartbeat can also retain the last shot in its count indefinitely.
 // Wait two extra reports for that seat, and only coast if the entire
 // latest count matches and no newer input has arrived.
 quiet(c,clock){
  const q=this.sources.get(c.owner);
  if(!q||!q.complete||!c.through||q.known!==c.through||q.latest!==c.through||
     q.high>c.through)return null;
  const period=q.period||3;
  let allowance=(q.transit??tolerance)+period-1+Math.ceil((q.unsteady||0)/5);
  if(c.posts!==0||q.high>=clock-windowSize&&q.high>=0){
   allowance=Math.max(12,allowance+2*period);
   if(clock-c.through<=allowance||c.through<=this.epoch)return null;
  }
  return clock-Math.max(3,Math.min(tolerance,allowance));
 }
 // Ease back into real time after a late packet, instead of showing
 // the entire motion at once. Accumulate fractional ticks so a display
 // at 90 Hz doesn't play faster or slower than a phone at 30 Hz.
 pace(clock,bound,quiet=false){
  const dt=clock-this.wall;
  if(this.wall<0||dt<0||dt>tolerance)this.cursor=this.shown=bound;
  else{
   // The network can withdraw a bound after a new notice. Keep
   // following that clock, including its recovery after long gaps.
   // The stage cannot rewind a turn it has already requested. Resume
   // at its normal speed from there once the bound allows it.
   const last=this.shown;
   const next=advance(this.cursor,clock,dt,bound,quiet);
   const view=last===this.cursor?next:advance(last,clock,dt,bound,quiet);
   this.cursor=next;
   this.shown=Math.max(Math.floor(last+.000001),next,view);
  }
  this.wall=clock;
  return Math.min(bound,Math.floor(this.shown+.000001));
 }
 clear(clock){
  if(this.nextClean>clock)return;
  this.nextClean=clock+141;
  for(const [id,q] of this.sources)if(Math.max(q.high,q.contact)<clock-240)this.sources.delete(id);
 }
}
