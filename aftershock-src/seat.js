import {postStrike} from './outbreak/cover.js';
import {roundMap,sharedTurns} from './games/rounds.js';
// A page, including a second window for the same player, owns one
// short-lived lease. The permanent visitor record can outlive its page.
import {state as s} from './state.js';
import {pageNumber} from './games/shifts.js';
import {zombiesFor,modeFor,gameFor} from './games/entry.js';
import {Starter} from './games/starter.js';
import {Receiver,silenceLimit} from './games/channel.js';
export const schema={owner:"u32",seen:"u32",through:"u32",posts:"u16",cockpit:"u32",throttle:"u32",ignition:"u32",relay:"u32",
 noteAt:"u32",noteSeed:"u32",noteTool:"u8",noteCheck:"u32",askFrom:"u32",askAt:"u32",askSeed:"u32",askTool:"u8",askCheck:"u32",
 crane:"u32",swing:"u32",charge:"u32",launch:"u32",intent:"u32",payload:"u16",guard:"u32",
 ox:"f32",oy:"f32",oz:"f32",dx:"f32",dy:"f32",dz:"f32",x:"f32",y:"f32",z:"f32",roundCheck:"u32"};
let link=new Receiver();
const stunt=new Starter();
// Seat hints contain no map id. Each room owns its own input history.
let tunedRoom,volley=null,refreshRelay=false,soloSurvival=false;
function tune(){
 const name=typeof room==='undefined'?'':room.name;
 if(stunt.game===s.game&&tunedRoom===name)return;
 if(tunedRoom!==undefined){
  link=new Receiver();stunt.clear();present.clear();volley=null;
  if(name!==tunedRoom)mine=null;
  stamp=check=announced=recent=-1;
 }
 tunedRoom=name;stunt.game=s.game;stunt.zombies=zombiesFor(name);
 refreshRelay=stunt.zombies;soloSurvival=stunt.zombies&&modeFor(name)==="solo";
}
function localGunner(cannon=false){
 if(s.game>=100||s.company||stunt.zombies)return false;
 const mode=modeFor(tunedRoom||"");
 if(!cannon&&mode==="solo")return true;
 return s.ready&&s.opted&&!s.lobby&&!s.zombies&&s.landingRoom===tunedRoom&&
  (mode==="solo"||mode==="crew"||tunedRoom?.startsWith(".match-"))&&
  (!cannon||gameFor(tunedRoom)===s.game);
}
// Miami's private Free Play uses the checked stock rocket. Its map id
// shares a range with mods, which can define their own launch rules.
function soloMiami(a){
 return a.v===102&&a.owner===s.owner&&s.nextGame===102&&!s.company&&
  s.ready&&s.opted&&s.admitted&&!s.lobby&&!s.loading&&!s.entering&&!s.pendingReset&&
  !s.syncing&&!s.playing&&!s.zombies&&!s.speedrun&&!s.lesson&&!s.story&&
  s.landingRoom===tunedRoom&&typeof room!=="undefined"&&room.name===tunedRoom&&
  /^\.solo-m2u-[0-9a-f]{32}(?:-vr)?$/.test(tunedRoom);
}
export function tracer(a,body,copyOnly=false){
 if(stunt.zombies&&(a.tool===70||a.tool===71)){
  let q=volley?.['outbreak/relay'];
  if(!q||volley.ends<=time.now||q.radioID!==a.owner){
   volley=spawn({'outbreak/relay':{radioID:a.owner,map:a.v,reset:s.resetTick+1},ends:time.now+12});
   q=volley['outbreak/relay'];
  }else{
   if(volley.ends<time.now+6)volley.ends=time.now+12;
   if(q.reset!==s.resetTick+1)q.reset=s.resetTick+1;
  }
  if(q?.rounds?.length===224)body=q;
 }
 // The last player in a crew can still use the checked copy on
 // their own suit. Keep the room post and retries for a late join.
 const local=copyOnly&&a.tool===0&&(s.game===102?soloMiami(a):localGunner());
 stunt.rocket(a,local?null:mine?.seat,body,copyOnly&&!local);
}
export function press(owner,tick,tool){stunt.post(owner,tick,tool,mine?.seat);}
export function readStunt(queue,through=Infinity){
 tune();
 if(!roundMap(s.game)){stunt.clear();return;}
 // During an ordinary rebuild the room keeps playing. Carry verified
 // inputs straight to the journal, before a later packet can overwrite
 // that slot and force another rebuild. Do not mix epochs or survival.
 if(!s.ready||s.pendingReset||s.loading||s.syncing&&(stunt.zombies||!s.company)){
  if(stunt.zombies)refreshRelay=true;
  return;
 }
 if(!stunt.sent.length&&!stunt.bore&&!s.company&&!stunt.zombies)return;
 const epoch=Math.max(s.resetTick,s.delivery.epoch),clock=Math.floor(time.now*60);
 // A host can disappear between its last volley and the next heartbeat.
 // The checked copy remains readable even after its seat has gone.
 if(stunt.zombies){
  // A folded notification during loading or replay may be the final
  // one from a departing writer. Recheck the live rings once on return.
  const rows=refreshRelay?having('outbreak/relay'):changed('outbreak/relay');
  refreshRelay=false;
  for(const row of rows){
   const q=row['outbreak/relay'];
   if(q?.map===s.game&&q.reset===epoch+1)stunt.carried(q,epoch,clock,queue);
  }
 }
 stunt.drain(s.company?having("seat"):[],epoch,clock,queue,through);
 if(s.company)for(const guest of s.liveGuests||having("suit")){
  const q=guest.suit;if(!q)continue;
  if(q.orderFrom!==s.owner&&present.has(q.orderFrom))stunt.handset(q,epoch,clock,queue);
  if(q.radioID!==s.owner&&present.has(q.radioID))stunt.carried(q,epoch,clock,queue);
 }
}
let announced=-1,recent=-1;
const clocks=new Map();
// Send a second receipt on a different schedule, staggered between seat
// packets. No coordinates, input copies or extra room entities are needed.
export function reportTurn(suit){
 if(!s.company||!sharedTurns(s.game)||s.zombies||stunt.zombies||!s.owner||
    suit.mode!==s.game||suit.radioID!==s.owner||tunedRoom!==room.name||s.pendingReset)return;
 const clock=Math.floor(time.now*60);
 if(suit.clearTurn&&clock>=suit.clearTurn&&clock-suit.clearTurn<4)return;
 link.pulse(suit,s.owner,clock);
}
export function received(a,posted=false){
 tune();
 link.read(a);
 if(a.owner&&a.owner===s.owner&&a.v===s.game&&a.tool!==20){
  recent=Math.max(recent,a.tick);
  if(posted&&a.tool===0&&!s.zombies&&!stunt.zombies&&!s.story&&
     (s.company||s.delivery?.sharedUntil>Date.now()))s.delivery?.rememberLaunch?.(a);
  if(!posted&&(a.tool===0||a.tool===9)&&s.company&&!stunt.zombies&&sharedTurns(s.game))
   link.localShot=Math.max(link.localShot||0,a.tick);
  // Cannons have no suit copy without a peer. Give the solver
  // the checked launch here, leaving the room post and retries intact.
  if(posted&&a.tool===9&&localGunner(true))stunt.rocket(a,null,null);
  // A solo combat hit is already on this page. Feed its checked f32
  // copy to the next solver batch without writing a second room row.
  // A late durable copy still confirms delivery and cannot fire again.
  if(posted&&soloSurvival&&!s.company&&(a.tool===70||a.tool===71))stunt.rocket(a,null,null);
 }
}
function republish(strike){
 // Receipts have matched the request against our retained exact shot.
 // If the journal and ring are both late, return a checked copy on the
 // same heartbeat route that delivered the notice. No routine third send.
 if(stunt.zombies&&(strike.tool===70||strike.tool===71)&&strike.v===s.game&&
    strike.tick>s.resetTick&&mine?.seat?.owner===strike.owner)stunt.rocket(strike,mine.seat,null);
 postStrike(strike);
}
export function agreed(clock,company,solved=-1){
 s.missingPost=false;s.waitingRocket=false;s.pairedHold=false;link.gap=false;s.peer=null;s.extraClear=0;
 if(!roundMap(s.game)||!company){
  // Peers can see our lease a little before we see theirs.
  if(roundMap(s.game)&&s.delivery.sharedUntil>Date.now())s.delivery.receipts.publish(mine?.seat,clock,s.delivery);
  // Shots are stamped for the next tick. Only solo Zombies has no
  // peer to wait for and an immediate copy of every combat impact.
  link.fast=0;link.localShot=-1;
  link.opening=null;link.wall=-1;return clock-(company?9:soloSurvival?0:3);
 }
 const now=Date.now()*.001;
 // A full action may already be here while its notice is waiting for
 // the next five-tick request rotation. Keep the recovery scan schedule
 // intact. Only unresolved keys should hold a complete crew in place.
 const pending=s.delivery.receipts.lost;
 let delivered=0;
 if(pending.size)for(const key of pending.keys())if(s.delivery.buffer.has(key))delivered++;
 let goal=clock-3,quiet=true,heard=0;
 // Accelerate only a round already in our delivery book, never a
 // trigger waiting for a checked copy. Include its first six steps.
 const dt=clock-link.wall;
 // A reset can invalidate the shot while its confirmed lead is still
 // visible. Finish only that already checked prefix at normal speed.
 const coast=link.fast>0&&link.fast<link.epoch;
 const follow=(link.localShot>link.epoch||coast)&&link.fast>link.previous&&dt>=0&&dt<=4;
 const shooting=link.localShot>link.epoch&&link.shown>=link.epoch&&link.localShot+7>link.shown&&
  dt>0&&dt<=4&&clock>=(link.settleAt||0)&&company===present.size&&
  !s.playing&&!s.pendingReset&&!s.loading&&!s.syncing&&!s.slow&&!s.zombies&&!stunt.zombies;
 let through=shooting||follow?clock:0;
 const matched=shooting?new Set():null;
 let clean=shooting&&!coast;
 // A reset discarded every command through the marker. Catch up that
 // empty prefix only with a full set of newer, matched seat reports.
 const reset=link.epoch;
 // Avoid a round replay if a recent sender disappears completely.
 // Keep ordinary pacing underneath the limit. The next verified
 // update releases all available turns without a second slow ramp.
 let fence=Infinity;
 const protect=sharedTurns(s.game)&&!stunt.zombies&&!s.zombies&&!s.loading&&
  !s.slow&&!s.pendingReset&&s.liveStats?.spent>=1500;
 // A 39-tick pacing window then leaves at most seven old ticks.
 // With 24 agreed ticks in hand the regular clock can catch up at
 // its normal rate while the new round plays at real speed.
 let cleared=reset>=0&&clock>=reset+32&&link.shown<reset&&!link.opening&&
  sharedTurns(s.game)&&!stunt.zombies&&!s.zombies&&company===present.size?new Set():null;
 clocks.clear();
 if(sharedTurns(s.game)&&!stunt.zombies&&!s.zombies&&!pending.size)
  for(const t of s.liveGuests||[]){
   const v=t.suit;
   if(v?.clearTurn&&v.mode===s.game&&present.has(v.radioID)&&Math.abs(now-v.radioAt)<5)clocks.set(v.radioID,v);
  }
 for(const t of having("seat")){
  const posted=t.seat;
  if(!posted?.owner||posted.owner===s.owner||Math.abs(now-posted.seen)>=13)continue;
  s.delivery.receipts.read(posted,clock,s.delivery,republish,protect);
  // A spectator without pending input need not slow the driver.
  // The reverse is unsafe. At launch and at the detonator, wait for
  // the last confirmed turn from the person holding that control.
  const run=s.status?.road?.run;
  const rig=s.status?.derrick;
  const crane=!!rig?.owner&&rig.line;
  const driving=run&&posted.owner===run.owner&&(run.done<0||run.ready)||crane&&posted.owner===rig.owner;
  const city=s.status?.block?.tick;
  const operating=driving||posted.owner===s.status?.bird?.pilot||
   s.status?.road?.vehicles?.some(v=>v.owner===posted.owner)||
   s.status?.hands?.some(h=>h.owner===posted.owner);
  const alt=clocks.get(posted.owner);
  const q=alt&&!operating&&!pending.size?link.newer(posted,alt,clock):posted;
  if(q!==posted)s.extraClear=Math.max(s.extraClear,q.through-posted.through);
  heard++;
  if(link.opening&&!link.opening.crew.has(q.owner))link.opening=null;
  // Only a new, fresh heartbeat can end an observed interruption.
  // Ignore first contact, sleeping leases and a merely delayed packet.
  if(s.delivery.launches?.size&&present.has(q.owner)&&q.through>=clock-30&&q.through<=clock+4){
   const lane=link.source(q.owner);
   s.delivery.checkReceipt?.(lane,posted,clock);
   if(q.through-lane.latest>=55&&clock-lane.arrivedAt>=55)s.delivery.resume?.(lane.latest,clock,posted);
  }
  let bound=link.seal(q,clock);
  if(through){
   const lane=link.source(q.owner);
   matched?.add(q.owner);
   if(!lane.complete||lane.latest!==q.through||lane.known!==q.through||!present.has(q.owner))clean=false;
   through=q.through&&q.through<=clock+180?Math.min(through,lane.known):0;
  }
  if(cleared){
   const lane=link.source(q.owner);
   if(!lane.complete||lane.latest!==q.through||lane.known!==q.through||
      q.through<reset+24||q.through>clock+180||!present.has(q.owner))cleared=null;
   else cleared.add(q.owner);
  }
  // Reading a seat may have added a missing receipt above.
  const idle=operating||pending.size>delivered?null:link.quiet(q,clock);
  if(idle!==null)bound=Math.max(bound,idle);
  else quiet=false;
  if(!link.source(q.owner).gap&&!pending.size){
   if((run||crane||rig?.cut>=0)&&!operating)bound=Math.max(bound,clock-12);
   // A sleeping page cannot stall a falling building. Every player
   // retains a rolling record to check a slightly delayed flight.
   else if(idle===null&&city>=-15&&city<1160)bound=Math.max(bound,clock-15);
  }
  if(s.showStats&&(!s.peer||driving||!s.peer.pilot&&bound<s.peer.through)){
   const lane=link.source(q.owner);
   s.peer={clock,through:bound,last:q.through,posted:q.posts,
    read:link.count(q.owner,q.through),known:lane.known,pilot:!!driving,press:posted.charge,
    contact:posted.swing,remote:lane.high,local:mine?.seat?.through};
  }
  if(protect&&!operating&&!(city>=-15&&city<1160)){
   const lane=link.source(q.owner);
   if(lane.known<bound){
    fence=Math.min(fence,silenceLimit(lane,clock,reset));
    // Two-way outage on the observing page. We know our own lease
    // has stopped advancing despite continued writes, and the only
    // other player vanished mid-volley. Do not run past that volley
    // into a full replay. A local command, either fresh lease, or
    // the deadline releases this observer. Never hold a healthy page
    // for a background player or slow other people in the same room.
    const at=lane.known;
    if(company===1&&present.has(q.owner)&&!s.syncing&&!s.driving&&!s.onboard&&
       mine?.seat?.owner===s.owner&&mine.seat.through>0&&announced-mine.seat.through>=48&&
       at>reset&&at>0&&lane.latest===at&&lane.complete&&lane.regular>=1&&
       clock-at<209&&clock>=at&&recent<at-96&&lane.high>at-60&&lane.high<=at&&
       lane.marks.some(r=>r.tool===0&&r.t===lane.high)){
     if(at<fence)s.pairedHold=true;
     fence=Math.min(fence,at);
    }
    // A regular sender can keep reporting an explicit shortfall
    // while both copies are in transit. Never coast through a missing
    // command in those last 15 turns of the normal notice window.
    if(lane.gap&&lane.regular>=3&&lane.known>reset&&lane.known>0&&
       clock-lane.known<54&&lane.checked===lane.latest&&lane.latest>lane.known&&
       lane.latest<=clock+6&&clock-lane.latest<=15)fence=Math.min(fence,lane.known);
   }
  }
  goal=Math.min(goal,bound);
 }
 s.delivery.receipts.publish(mine?.seat,clock,s.delivery);
 s.missingPost=link.gap||s.delivery.receipts.lost.size>0;
 // The checked notice sometimes arrives a frame before the launch
 // and its count. Even a perfect count on the older heartbeat then
 // says nothing about this rocket. Crossing its first contact forces
 // a rebuild from the start of the match. Only guard a known missing
 // projectile, and release immediately on either verified copy.
 // A lost or abandoned sender can't hold the room indefinitely.
 // Run normal peer pacing underneath this limit. Once the copy
 // arrives, a receiver can immediately take every other agreed turn.
 if(pending.size&&sharedTurns(s.game)&&!stunt.zombies&&!s.zombies){
  for(const [key,p] of pending){
   if((p.tool!==0&&p.tool!==9)||p.tick<=link.epoch||
      p.tick<=clock-54||p.tick>fence||s.delivery.buffer.has(key))continue;
   if(p.tick>=solved)fence=p.tick-1;
   // A delayed notice can still beat the impact. Keep the checked
   // flight history usable until either copy arrives. Never retract
   // turns already granted or extend the deadline from the notice.
   else if(protect&&p.tool===0&&solved-p.tick<=24)fence=Math.min(fence,solved);
  }
 }
 // A newly arrived avatar may precede its first seat and receipt.
 if(heard<company||link.gap)quiet=false;
 // Let a complete pacing window pass after a split or duplicate lease.
 if(heard!==company||matched&&matched.size!==company){link.settleAt=clock+39;clean=false;}
 const bound=quiet?goal:Math.min(goal,clock-6);
 const due=link.pace(clock,bound,quiet);
 s.waitingRocket=fence<due;
 if(cleared&&heard===company&&cleared.size===company&&!s.missingPost&&due<reset&&bound>=reset+24)
  link.opening={reset,start:clock,crew:cleared};
 // Never overtake the receipt bound or the last fully agreed step.
 const opening=link.opening;
 if(opening){
  const age=clock-opening.start,front=reset+age;
  if(reset!==opening.reset||s.zombies||stunt.zombies||age<0||age>24||due>=front||front>bound||
     company!==opening.crew.size||heard!==company)link.opening=null;
  else return Math.min(fence,front);
 }
 // Use at most one extra step per update. For every four confirmed
 // ticks past the five-tick margin, the normal 1.35x catch-up can
 // recover one tick while we ease back to real time. Keep its clock
 // intact and stay inside both the seat and the receipt bounds.
 if(through>0&&through>due&&heard>0&&(due>reset||coast&&follow)){
  if(pending.size){
   clean=false;
   for(const [key,m] of pending)if(!s.delivery.buffer.has(key))through=Math.min(through,m.tick-1);
  }
  const ready=Math.min(through,bound,coast?reset:Infinity),last=link.fast||0;
  const extra=Math.min(4,Math.floor((ready-due-5)/4));
  const fire=link.localShot+1;
  // A roster change or new gap stops the extra steps. Spend only
  // the previously confirmed prefix, at normal speed, on the way out.
  const normal=follow?Math.min(link.checked,last+dt):due;
  const step=Math.max(last,link.previous||0);
  const rush=clean&&fire<=ready&&extra>0?Math.min(fire+6,due+extra,step+dt+1):due;
  if(rush>due)link.checked=ready;
  link.fast=Math.max(due,Math.min(ready,Math.max(normal,rush)));
  link.previous=due;
  return Math.min(fence,link.fast);
 }
 link.fast=0;link.previous=due;
 return Math.min(fence,due);
}
// In survival the assist bit is a persistent, unique slot, including
// while down, during a host change and when a player retakes their seat.
// A stride of seven visits all twelve faces and all ninety badge numbers.
// Reserve zero for the ordinary page portrait. Keep the last confirmed
// identity while a replacement snapshot is still travelling.
function dressPortrait(q){
 if(!s.zombies||q.mode!==s.game||(s.game!==2&&s.game!==5)){
  if(q.portrait)q.portrait=0;
  return;
 }
 const w=s.outbreak,radio=q.radioID;
 if(!radio||!w?.players||!Number.isInteger(w.seed))return;
 for(const p of w.players){
  if(!p||p.flightOwner||p.away||(p.seat||p.id)!==radio)continue;
  const mark=p.mark;
  if(!Number.isInteger(mark)||mark<1||mark>512||(mark&(mark-1)))return;
  const start=(Math.imul(w.seed^(w.seed>>>16),0x9e3779b1)>>>0)%192;
  const portrait=1+start+7*(31-Math.clz32(mark));
  if(q.portrait!==portrait)q.portrait=portrait;
  return;
 }
}
const present=new Set();
let mine=null,stamp=-1,check=-1;
export function visitors(){
 tune();
 if(!me)return 0;
 const wall=Date.now(),second=Math.floor(wall*.001),clock=Math.floor(time.now*60);
 if(!s.owner)s.owner=pageNumber(me+"",wall,time.now);
 if(second!==stamp){
  stamp=second;link.clear(clock);
  if(!mine||mine.seat===undefined){
   announced=-1;
   mine=spawn({seat:{owner:s.owner,seen:second},ends:time.now+9});
  }else{
   mine.seat.seen=second;mine.ends=time.now+9;
  }
 }
 if(check<0||time.now>=check||!s.ready){
  check=time.now+.077;
  const ids=present;ids.clear();
  // The permanent visitor list grows as people come and go. Reuse
  // this lease scan for per-frame tools, cables and pilot poses.
  const guests=s.liveGuests||(s.liveGuests=[]);guests.length=0;
  for(const t of having("seat")){
   const q=t.seat;
   if(q?.owner&&q.owner!==s.owner&&Math.abs(second-q.seen)<13)ids.add(q.owner);
  }
  for(const guest of having("suit")){
   const q=guest.suit;if(!q)continue;
   const id=q.radioID;
   // A crew mate may still be moving while their separate seat is
   // between leases. A stale avatar must never hold the room open.
   if(id&&id!==s.owner&&q.mode===s.game&&Math.abs(second-q.radioAt)<5)ids.add(id);
   const linked=+(id===s.owner||ids.has(id));
   if(linked)dressPortrait(q);
   if(q.linked!==linked)q.linked=linked;
   if(linked&&id!==s.owner)guests.push(guest);
  }
  s.company=ids.size;
  // One visitor starts the lane clock. Give everyone else a brief
  // fallback in case that visitor leaves during a room reset.
  let captain=s.owner;
  for(const id of ids)if(id&&id<captain)captain=id;
  s.reserveDriver=captain!==s.owner;
 }
 // A single seat update covers every control and every tool issued by
 // this page. A pilot can be visible to a spectator before the
 // spectator's own lease is visible to the pilot. Continue to give the
 // spectator delivery receipts while a control stream is active.
 if((s.company||clock-recent<104&&recent>=0)&&clock>=announced+3&&mine?.seat){
  // A reconnect can replace the writer's own seat with an older
  // server snapshot. Check before this frame overwrites that evidence.
  if(!stunt.zombies&&!s.zombies&&sharedTurns(s.game)&&s.delivery?.receipt){
   s.delivery.writer(mine.seat.through,clock);
   const word=s.delivery.receipt(clock);
   if(mine.seat.roundCheck!==word)mine.seat.roundCheck=word;
  }
  announced=clock;
  mine.seat.through=clock;mine.seat.posts=link.count(s.owner,clock);
 }
 return s.company||0;
}
