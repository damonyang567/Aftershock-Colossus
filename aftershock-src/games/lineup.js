import {storyRoom,storyArrival,storyReturn} from '../story/entry.js';
import {enterLesson,leaveLesson} from '../first/lesson.js';
import {equipLauncher} from './arsenal.js';
import {lessonRoom,zombiesFor,speedrunFor,modeFor,gameFor,landing,routeMatch,listMatch} from "./entry.js";
import {roundMap,roundSeconds,standings,results,interval} from './rounds.js';
import {askReset} from './reset.js';
import {keepVisit,leaveVisit} from './ledger.js';
import {keepFall,keepVictory} from './reel.js';
import {rememberVisit,closingStamp} from '../outbreak/control.js';
import {checkpointState,saveStamp,rememberBank} from '../outbreak/record.js';
const duration=60*roundSeconds;
// A round under way has to be solved from its start by whoever comes to
// it: past this many ms of solving, nobody waits for that.
const short=2000;
// Whoever plays a match alone came for company, and so did the host of a
// private game whose friend is still on the way. A newcomer closes that
// round: its results stand as at any end, and the next begins with both.
// New is who was first seen here just now: the page of one who plays
// is not loaded either for as long as it solves a late shot again.
function welcome(s,t,heat,tick,second,wall){
 const met=s.met||(s.met=new Map());
 let others=0,guest=null;
 for(const g of having("suit")){
  const q=g.suit;
  if(g.player===t.player||!q.radioID||Math.abs(second-q.radioAt)>=5)continue;
  // Riders hide their on-foot suit while still playing this round.
  if(q.mode!==s.nextGame&&!(q.mode===0&&q.loaded===1))continue;
  if(!met.has(q.radioID))met.set(q.radioID,wall);
  if(q.loaded)others++;
  else if(wall-met.get(q.radioID)<5000)guest=g;
 }
 if(!guest||others||heat.closed||tick<heat.start||!(s.liveStats?.spent>short)||tick>heat.start+duration-900)return;
 s.guest=String(guest.player?.name||"Another player").slice(0,15);
 heat.closed=tick;
}
// Rounds follow each other for as long as anybody is in the room. A
// round waits for nobody: whoever is ready plays, and whoever arrives
// during one drops straight into what is left of it.
export function lineup(s,t){
 if(typeof room==="undefined"||!room.name||!roundMap(s.game)||!t.suit){
  s.lobby=null;s.roundTime=undefined;return false;
 }
 const tick=Math.floor(time.now*60),wall=Date.now(),second=Math.floor(wall/1000);
 const mode=modeFor(room.name),solo=mode==="solo",privateRoom=mode==="crew";
 if(s.landingRoom!==room.name){
  if(s.lesson)leaveLesson(s);
  if(s.story)storyReturn(s);
  // A lobby can run demolition as its fallback. A Zombies ticket or a
  // previous survival wave is never consent to start that fallback.
  const resume=s.routing?!s.routing.zombies&&!s.routing.refused:!!s.admitted&&!s.zombies;
  s.nextGame=gameFor(room.name);
  s.selectedGame=s.nextGame; // The lobby routes to Meridian; invitations keep their map.
  s.zombies=s.selectedZombies=zombiesFor(room.name);
  s.speedrun=speedrunFor(room.name);
  if(privateRoom&&s.zombies)t.suit.entered=tick+1;
  else if(privateRoom&&s.landingRoom&&t.suit.entered)t.suit.entered=0;
  // Walk can reach the new room before Stage replaces the old solver stats.
  s.listPriorStats=s.landingRoom&&!s.zombies?s.liveStats:null;
  s.visitExit=0;s.landingRoom=room.name;s.opted=!landing(room.name)||resume;
  s.routing=null;s.joinDeadline=0;s.admitted=0;s.waitBegan=wall;s.captainAt=0;
  // The previous room's heartbeat must never delay this room's first listing.
  s.listAt=s.listNext=0;
  if(s.zombies){s.zHeatSeen=s.zStartLease=s.zSaveLease=null;}
  s.startRequested=false;s.proposed=0;s.met=s.guest=s.roundSeen=null;
 }
 if(s.routing)routeMatch(s,t,wall);
 if(!s.opted){
  if(s.roundSeen)s.roundSeen=null;
  if(s.lesson)leaveLesson(s);
  if(s.story)storyReturn(s);
  leaveVisit(t,wall,s);s.visitExit=0;
  s.waitBegan=0;s.captainAt=0;
  if(t.suit.loaded)t.suit.loaded=0;
  if(t.suit.mode)t.suit.mode=0;
  s.roundTime=0;
  s.lobby={menu:true,waiting:true,names:[],remaining:-1};return true;
 }
 if(!s.waitBegan)s.waitBegan=wall;
 // A landing can briefly inherit the previous map's ready flag.
 // Never start its round clock or admit a player on the wrong map.
 if(t.suit.mode!==s.nextGame)t.suit.mode=s.nextGame;
 const ready=!!(s.game===s.nextGame&&s.owner&&s.ready&&!s.entering&&!s.loading&&!s.syncing&&!s.pendingReset);
 if(t.suit.loaded!==+ready)t.suit.loaded=+ready;
 // The opening is a private practice run. It never starts a heat,
 // records scores, advertises a seat or waits for another player.
 if(lessonRoom(room.name))return enterLesson(s,wall,ready);
 const job=storyRoom(room.name);
 if(job)return storyArrival(s,job,wall,ready);
 keepVisit(s,t,wall,ready);
 keepFall(s,wall);
 let heat=null;
 for(const v of having("heat")){
  const a=v.heat;
  if(a.start&&a.start<=tick+interval+120&&(!heat||a.start>heat.start||a.start===heat.start&&a.captain<heat.captain))heat=a;
 }
 // A successor can receive the wave before the room's start row. A new
 // proposal would then win by timestamp and strand the entire old crew.
 // Crew uses floor(time.now*60)+1, including its 18-tick skew allowance.
 // Only borrow the start from this reset. Crew verifies the payload itself.
 if(s.zombies){
  // A loading friend can briefly lose the start row before receiving
  // any hands or banks. Its presence can defer a competing proposal,
  // but cannot admit a new player or create wave one by itself.
  // The start tick can arrive one draw before the captain field.
  // Its absence on the next draw still isn't permission to restart.
  if(!solo&&heat){
   const seen=s.zHeatSeen;
   if(seen&&seen.start===heat.start&&seen.reset===s.resetTick)seen.tick=tick;
   else s.zHeatSeen={start:heat.start,tick,reset:s.resetTick};
   if(heat.captain)s.zHeatSeen.captain=heat.captain;
  }
  // While terrain loads a bank can precede both the start and the
  // writer's hand, then disappear for a poll. Remember headers only.
  const last=s.zSaveLease;
  if(last&&(tick+1-last.stamp>=105||last.stamp>tick+19||ready&&last.reset!==s.resetTick+1||
     heat&&last.start!==heat.start))s.zSaveLease=null;
  const start=heat?.start;
  if(!ready||!heat)for(const one of having("outbreak/record")){
   const q=one["outbreak/record"];
   if(!q.heat||q.heat>tick||start&&q.heat!==start||ready&&q.reset!==s.resetTick+1)continue;
   const stamp=saveStamp(q,tick+1),old=s.zSaveLease;
   if(stamp&&(!old||q.reset>old.reset||q.reset===old.reset&&q.heat>old.start))
    s.zSaveLease={start:q.heat,reset:q.reset,stamp,captain:q.owner};
   const save=s.zSaveLease;
   if(save&&save.start===q.heat&&save.reset===q.reset){
    if(stamp>save.stamp){save.stamp=stamp;save.captain=q.owner;}
    rememberBank(save,one,stamp,q.owner);
   }
   if(ready&&(q.version||q.stamp>=q.heat)&&(!heat||q.heat>heat.start)&&checkpointState(q,tick+1))
    heat={start:q.heat,captain:q.owner};
  }
  if(ready&&!heat&&s.zSaveLease&&s.zSaveLease.start>=(s.admitted||0))heat=s.zSaveLease;
 }
 // A small control row may disappear while terrain is still loading,
 // before the host's suit or either checkpoint arrives. Keep its actual
 // deadline. Only a matching reset on a ready map can use that evidence.
 if(s.zombies&&s.zStartLease){
  const q=s.zStartLease;
  if(q.stamp>tick+19||tick+1-q.stamp>=105||q.start>tick||
     ready&&q.reset!==s.resetTick+1||heat&&q.start!==heat.start)s.zStartLease=null;
 }
 if(s.zombies&&(!heat||!ready))for(const one of having("outbreak/control")){
  const q=one["outbreak/control"];
  // A reset after this start or our own prior admission corroborates
  // the run if a departing writer reaches us before its start and banks.
  // A retired seat alone must not claim a fresh lobby.
  const retired=q.retired||closingStamp(q,tick+1);
  const returning=retired&&q.seat&&(q.id||q.joined)&&(s.admitted===q.heat||heat?.start===q.heat||q.reset>q.heat);
  const stamp=retired?(returning?retired:0):q.stamp;
  if(q.reset>stamp||ready&&q.reset!==s.resetTick+1||heat&&q.heat!==heat.start||
     !q.heat||q.heat>tick||q.joined&&q.joined<q.heat||
     !(stamp>=(q.joined||q.heat)&&stamp<=tick+19&&tick+1-stamp<105))continue;
  // A seatless hand alone cannot reserve a run. The active player's
  // suit can confirm a returning visitor while their seat is in transit.
  let captain=q.seat;
  if(!captain&&q.visitor&&q.visitor!==t.player&&q.id&&q.joined&&!q.retired&&q.eye>=.35&&q.eye<=2.35){
   for(const g of having('suit')){
    const a=g.suit;
    if(g.player===q.visitor&&a.radioID&&a.mode===s.nextGame&&a.loaded&&Math.abs(second-a.radioAt)<5){
     captain=a.radioID;break;
    }
   }
  }
  if(captain){
   const old=s.zStartLease;
   // Both sides of a restart can be visible before the map catches up.
   if(!old||q.reset>old.reset||q.reset===old.reset&&
      (q.heat>old.start||q.heat===old.start&&stamp>old.stamp))
    s.zStartLease={start:q.heat,captain,stamp,reset:q.reset,joined:q.joined,
     visits:old&&old.reset===q.reset&&old.start===q.heat?old.visits:null};
   if(s.zStartLease.reset===q.reset&&s.zStartLease.start===q.heat)rememberVisit(s.zStartLease,q,stamp,tick+1);
  }
 }
 // A lease never votes. crewArrival still checks the actual checkpoint.
 if(!heat&&s.zombies&&ready&&s.zStartLease&&s.zStartLease.start>=(s.admitted||0))heat=s.zStartLease;
 if(heat&&ready&&!solo&&!s.zombies)welcome(s,t,heat,tick,second,wall);
 const seen=s.zombies&&!solo&&!heat&&s.zHeatSeen;
 let gap=seen&&(seen.reset===s.resetTick||seen.reset===-1)&&tick>=seen.tick&&tick-seen.tick<105;
 if(gap&&s.admitted===seen.start&&(s.outbreak||
    seen.reset===s.resetTick&&s.zLandingStart===seen.start))heat=seen;
 // During a brief loss of the start row, do not replace an ongoing
 // round or its pending rematch. Only an admitted player on the same
 // reset may keep playing. A cached row never calls welcome or a reset.
 if(!s.zombies&&!solo&&(privateRoom||room.name.startsWith(".match-"))){
  const prior=s.roundSeen;
  if(heat){
   const q=prior||(s.roundSeen={});
   q.start=heat.start;q.closed=heat.closed;q.tick=tick;q.reset=s.resetTick;
  }else if(prior&&tick>=prior.tick&&tick-prior.tick<105){
   gap=true;
   if(s.admitted===prior.start&&s.resetTick===prior.reset&&!(s.resultTick>prior.start))heat=prior;
  }
 }
 const end=heat?(s.zombies||s.speedrun?Infinity:heat.closed||heat.start+duration):0,live=!!heat&&tick<end;
 // Walk writes the final pose after lineup. Let the HUD sample that same
 // step, including aim changes and movement in vehicles.
 s.speedrunRunner=s.speedrun?t:null;
 const listed=heat||(gap?seen:null);
 listMatch(s,t,wall,listed?.start,listed?Math.round((tick-listed.start)/60):-1);
 if(live&&tick>=heat.start&&(ready||s.admitted===heat.start)){
  if(s.admitted!==heat.start){
   s.admitted=heat.start;s.respawn=true;s.guest=null;
   s.nukeSpent=false;
   equipLauncher('rocket');
  }
  s.roundTime=time.now-heat.start/60;s.waitBegan=0;s.captainAt=0;s.lobby=null;return false;
 }
 const roster=new Map(),coming=new Map();
 if(privateRoom&&!t.suit.entered)t.suit.entered=tick+1;
 let host=0,since=Infinity;
 const handles=s.roundHandles||(s.roundHandles=new Map());
 for(const g of having("suit")){
  // A returning guest's own echo can still carry the older room's
  // arrival time. Elect from the current local suit below instead.
  if(s.zombies&&privateRoom&&g.player===t.player)continue;
  const q=privateRoom&&!s.zombies&&g.suit.radioID===s.owner?t.suit:g.suit;
  if(q.radioID&&q.mode===s.nextGame&&Math.abs(second-q.radioAt)<5){
   (q.loaded?roster:coming).set(q.radioID,g.player?.name||"Guest "+String(q.radioID).slice(-4));
   if(q.loaded&&privateRoom&&q.entered&&(q.entered<since||q.entered===since&&q.radioID<host)){
    host=q.radioID;since=q.entered;
   }
  }
 }
 // Spawn can expose a local suit before its writes appear in having().
 // Never depend on a network echo of our own loaded or radioID flags.
 if(ready){
  roster.set(s.owner,t.player?.name||"Guest "+String(s.owner).slice(-4));
  if(privateRoom&&(t.suit.entered<since||t.suit.entered===since&&s.owner<host))host=s.owner;
 }else if(s.zombies&&privateRoom&&s.owner)coming.set(s.owner,t.player?.name||"Guest "+String(s.owner).slice(-4));
 // A delayed heartbeat can revoke host authority between the button
 // press and this step. Do not replay the press on a future handoff.
 if(s.zombies&&privateRoom&&(!ready||live||gap||host!==s.owner))s.startRequested=false;
 // Preserve Start across a brief local reload, but never across a change of host.
 if(!s.zombies&&privateRoom&&ready&&host&&host!==s.owner)s.startRequested=false;
 const ids=[...roster.keys()].sort((a,b)=>a-b).slice(0,10);
 const names=ids.map(id=>roster.get(id));
 // Whoever is in the room and still builds the city is listed behind
 // those who are ready. They start nothing and nothing waits for them.
 const arriving=[...coming].filter(q=>!roster.has(q[0])).sort((a,b)=>a[0]-b[0]).slice(0,10-names.length).map(q=>q[1]);
 for(const id of ids)handles.set(id,roster.get(id));
 s.roundTime=0;
 // The round's own last tick is the mark the city is rebuilt from, so
 // every page that asks for it asks for the same one.
 const rebuild=mark=>{
  const result=standings(s.liveStats||s.stats);
  askReset(s,mark/60,wall,strike=>spawn({strike:{...strike,owner:result.leader,x:result.high,y:result.total,z:Math.max(s.roomBest||0,result.high)}}));
 };
 if(!ready||live)s.captainAt=0;
 if(ready&&!live&&!s.captainAt)s.captainAt=wall;
 // A suspended page may still be in the roster. Allow a ready successor
 // to call a public round if the first page never published a start.
 const fallback=!privateRoom&&wall-s.captainAt>1800+Math.max(0,ids.indexOf(s.owner))*180;
 if(!live&&!gap&&ready&&((privateRoom?host:ids[0])===s.owner||fallback)){
  if(heat&&s.resetTick<end)rebuild(end);
  else if((!privateRoom||heat||s.startRequested)&&tick>=(s.proposed||0)){
   s.startRequested=false;s.proposed=tick+180;
   for(const v of having("heat"))destroy(v);
   // Zero means no heat. A room ready on its very first frame should
   // start on tick one instead of waiting for the three-second retry.
   const start=tick+(heat&&tick-end<900?interval:privateRoom?300:0);
   spawn({heat:{start:s.zombies?Math.max(1,start):start,captain:s.owner}});
   if(!heat&&s.resetTick<tick&&s.stats?.removed>0)rebuild(tick);
  }
 }
 // Between two rounds the lobby is the last one's results, for whoever
 // was in it. A newcomer sees who they are about to play with.
 const closed=!s.zombies&&s.admitted&&(!live||tick<heat.start)&&s.lastPoints&&tick-s.resultTick<1800;
 const progress=s.syncing?Math.max(0,Math.min(100,Math.floor(s.join?.percent||0))):null;
 if(closed)keepVictory(s);
 const pending=live&&tick<heat.start;
 s.lobby={progress,stalled:!ready&&wall-s.waitBegan>=12000,solo,privateRoom,host:host===s.owner,waiting:true,open:!!heat||!!gap||!privateRoom,remaining:pending?(heat.start-tick)/60:-1,names,arriving,ready,results:closed?results(s,ids,solo):null};
 return true;
}
