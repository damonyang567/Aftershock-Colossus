import {storyRoom} from '../story/rooms.js';
// A dot-prefixed Spawn room is temporary. Its unguessable name is
// the invitation. No room name or invite is published to public chat.
// The room encodes the map for invited players and fresh pages.
// Keep the original names for Meridian so open matches still work.
import {countGate} from "./gate.js";
import {communityMap,playable} from './community.js';
// A community map's rooms carry its id: .solo-m2s-…, a private one plays
// in a builder's own rooms alone and is Meridian anywhere else.
const prefix=game=>game>=100?"m"+game.toString(36)+"-":game===5?"cap-":game===4?"rip-":"";
const mapped=/^\.(?:solo|crew|match)-m([0-9a-z]+)-/;
// The invitation carries the mode. Only complete room names issued here
// opt in, even when a player opens a link without visiting the menu.
export const lessonRoom=name=>/^\.solo-impact-[0-9a-f]{32}$/.test(name||'');
// Solo Speedrun rooms carry `.solo-speed-` plus the map prefix and 32 hex chars.
const speedrunRoom=/^\.solo-speed-(?:(rip|cap|m[0-9a-z]+)-)?[0-9a-f]{32}$/;
// Short invitations use decimal map IDs. Keep the community permission
// check and the full nonce requirement of the regular room links.
const shortSpeedrun=/^\.sr-(?:m([245])|c([1-9][0-9]{2,}))-[0-9a-f]{32}$/;
function shortSpeedrunGame(name){
 const match=shortSpeedrun.exec(name);
 if(!match)return 0;
 if(match[1])return +match[1];
 const id=+match[2];
 return playable(id)?id:0;
}
export const speedrunFor=name=>speedrunRoom.test(name||'')||!!shortSpeedrunGame(name);
// Survival always spells the map in decimal, including community maps.
// Build both strict room formats from the same list as the map picker.
// Survival is released on Meridian, Capsize and Sweet Hollow.
const zombieIds=[2,5,101];
export const zombieMap=game=>zombieIds.includes(game);
export const zombieName=game=>game===5?'CAPSIZE':communityMap(game)?.map.name||'MERIDIAN';
const zombiePrefix='-z('+zombieIds.join('|')+')-';
const zombieInvite=new RegExp('^\\.(?:solo|crew)'+zombiePrefix+'[0-9a-f]{32}$');
const zombiePublic=new RegExp('^\\.match'+zombiePrefix+'([1-9a-z][0-9a-z]{0,6})$');
function zombieGame(name){
 const invite=zombieInvite.exec(name);
 if(invite)return +invite[1];
 const match=zombiePublic.exec(name);
 return match&&parseInt(match[2],36)<=0xffffffff?+match[1]:0;
}
export const zombiesFor=name=>!!zombieGame(name);
// The room kind remains fixed as people enter or leave. A single
// shooter and a later arrival must use the same collapse rules.
export const sharedCity=(name,game)=>(game===2||game===4||game===5||game===101||game===102)&&
 !!name&&(name.startsWith(".match-")||name.startsWith(".crew-"))&&!zombiesFor(name);
// The ticket and listing use the same isolated queue. The actual world,
// suit, recovery and strike journal keep their original map numbers.
const queue=(game,zombies)=>zombies?game+10:game;
const roomPrefix=(game,zombies)=>zombies?"z"+game+"-":prefix(game);
export function gameFor(name){
 const job=storyRoom(name);if(job)return job.map;
 const survival=zombieGame(name);
 if(survival)return survival;
 const short=shortSpeedrunGame(name);
 if(short)return short;
 const speed=speedrunRoom.exec(name||"");
 if(speed){
  const tag=speed[1]||"";
  if(tag.startsWith("m")){const id=parseInt(tag.slice(1),36);return playable(id)?id:2;}
  if(tag==="cap")return 5;
  return tag==="rip"?4:2;
 }
 const own=mapped.exec(name||"");
 if(own){const id=parseInt(own[1],36);return playable(id)?id:2;}
 if(name.startsWith(".solo-cap-")||name.startsWith(".crew-cap-")||name.startsWith(".match-cap-"))return 5;
 return name.startsWith(".solo-rip-")||name.startsWith(".crew-rip-")||name.startsWith(".match-rip-")?4:2;
}
export function destination(mode,game=2,zombies=false,speedrun=false){
 if(zombies&&(!zombieMap(game)||mode!=="solo"&&mode!=="crew"))return null;
 if(speedrun&&(zombies||mode!=="solo"))return null;
 const words=new Uint32Array(4);
 crypto.getRandomValues(words);
 const hex=Array.from(words,x=>x.toString(16).padStart(8,"0")).join("");
 if(speedrun)return ".solo-speed-"+prefix(game)+hex;
 return "."+mode+"-"+roomPrefix(game,zombies)+hex;
}
export const speedrunDestination=(game=2)=>destination("solo",game,false,true);
export function modeFor(name){
 if(name.startsWith(".solo-")||shortSpeedrunGame(name))return "solo";
 if(name.startsWith(".crew-"))return "crew";
 return "public";
}
// The room of the menu. Nobody plays in it unless no match can be joined.
// A page hears its room's name some steps in, on a phone: until then it is
// nobody's yet, and what a round needs is not made.
export const landing=name=>!name||modeFor(name)==="public"&&!name.startsWith(".match-");

// A public match is a temporary room too, named by its number in the
// game's database, where every match that stands says how many are in it.
const numbered=/^\.match-(?:(?:rip|cap|m[0-9a-z]+)-)?([0-9a-z]+)$/;
let lastMatchName="",lastMatchID=0;
export function matchID(name){
 if(name===lastMatchName)return lastMatchID;
 const found=numbered.exec(name||"")||zombiePublic.exec(name),id=found?parseInt(found[2]||found[1],36):0;
 lastMatchName=name;lastMatchID=id<=0xffffffff?id:0;
 return lastMatchID;
}
const matchRoom=(id,game,zombies)=>".match-"+roomPrefix(game,zombies)+id.toString(36);
const some=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;

export function leaveMatch(s,stalled=false){
 s.visitExit=stalled?2:1;
 s.stalledRoom=stalled?room.name:null;
 s.opted=false;s.admitted=0;s.startRequested=false;s.routing=null;s.joinDeadline=0;
 s.speedrun=false;
 s.selectedGame=gameFor(room.name);s.selectedZombies=zombiesFor(room.name);
}

// A press of MULTIPLAYER, on its way: a ticket is asked for (ticket.js),
// and the room it names is joined. The answer has 12 s at the most.
export function findMatch(s,ms,game=2,zombies=false){
 if(zombies&&!zombieMap(game))return false;
 s.routing={game,zombies,from:room.name,ends:ms+12000,ask:0,next:0,asks:0};
 countGate(game,0,zombies,1);
 return true;
}
export function routeMatch(s,t,ms){
 const q=s.routing;
 if(!q)return;
 if(q.from!==room.name){s.routing=null;return;}
 // No answer, or no room behind it: play in the room this page stands in
 // where it is of this map, never another loading loop.
 if(q.refused||ms>=q.ends){
  countGate(q.game,0,q.zombies,q.refused?3:q.next===Infinity?4:q.ask?5:q.ticketError?6:7);
  s.routing=null;
  s.opted=!q.refused&&gameFor(room.name)===q.game&&zombiesFor(room.name)===!!q.zombies&&modeFor(room.name)==="public"&&room.name!==s.stalledRoom;
  if(s.opted)countGate(q.game,0,q.zombies,8);
  s.unmatched=!s.opted;return;
 }
 const key=q.zombies?"outbreak/reservation":"ticket";
 for(const one of having(key)){
  if(one.player!==t.player)continue;
  const a=one[key];
  // The same account can be joining from another page. Consume only
  // this request. A stale request expires on its own, even on a retry.
  if(!q.ask||a.ask!==q.ask||a.map!==queue(q.game,q.zombies)||q.zombies&&q.request&&one!==q.request)continue;
  if(!a.done)continue;
  const place=a.error?0:a.place;
  q.ticketError=!!a.error;destroy(one);q.request=null;q.ask=0;q.next=ms+400;
  if(!place)continue;
  // The room's own page is fetched before this one is left: seconds, on
  // a phone. A second join meanwhile would send the player elsewhere.
  q.next=Infinity;q.ends=ms+20000;
  const name=matchRoom(place,q.game,q.zombies);
  // Who went back to the menu still stands in their match's room.
  if(name===room.name){countGate(q.game,0,q.zombies,9);s.routing=null;s.opted=true;return;}
  countGate(q.game,0,q.zombies,2);
  const failed=()=>{
   if(s.routing!==q)return;
   q.refused=true;
  };
  try{
   const result=room.join(name);
   if(result===false)failed();
   else if(result&&typeof result.then==="function")result.then(ok=>{if(ok===false)failed();},failed);
  }catch{failed();}
  return;
 }
 if(q.ask||ms<q.next||q.asks>=3)return;
 q.ask=some();q.asks++;
 const request={[key]:{ask:q.ask,fresh:some(),map:queue(q.game,q.zombies),skip:matchID(s.stalledRoom),most:pointer.touch?2000:5000},player:t.player};
 q.request=spawn({...request,ends:time.now+30});
}

// One page of a match keeps its row: the lowest number among those whose
// page still breathes. A page that builds its city holds a seat as well.
export function listMatch(s,t,ms,start,age){
 // A page that has no count of its own says what a round of this age costs
 // in other matches: about 240 ms a second. A zero would open it to all.
 if(s.listPriorStats&&s.liveStats!==s.listPriorStats)s.listPriorStats=null;
 const stats=s.listPriorStats?null:s.liveStats;
 // A page still several seconds behind has only timed the prefix of
 // the round. Don't offer that partial cost as a quick way in.
 const heavy=!s.zombies&&age>4&&(stats?.behind>=120||s.syncing);
 let cost=heavy?Math.max(5000,Math.round(stats?.spent||0)):
  Math.round(stats?.spent||Math.max(0,age)*240);
 const id=matchID(room.name);
 if(!id)return;
 // A late guest can finish building terrain before receiving the
 // first wave snapshot. In a public Zombies room mark the actual
 // start they have entered. Private arrivals use their own clock.
 if(s.zombies&&t.suit){
  const entered=s.outbreak&&s.admitted||0;
  if(t.suit.entered!==entered)t.suit.entered=entered;
 }
 // An undated listing can establish a room, but cannot overwrite
 // an existing crew's seats. Confirm the count on the first snapshot.
 const waiting=!!(s.zombies&&!s.outbreak&&(start?age>0:time.now>=2));
 // Reservations already create the Court row. Its queue is outside
 // listing.js's legacy age guard, so wait for a dated count here.
 if(s.zombies&&(waiting||age<0)&&gameFor(room.name)===101)return;
 const closed=!!(s.zombies&&s.admitted&&s.outbreak?.phase==='lost');
 // Returning to a regular match must keep its usual heartbeat.
 const changed=!!s.zombies&&s.listed!==undefined&&(closed!==!!s.listClosed||waiting!==!!s.listWaiting);
 const promoted=!s.zombies&&t.suit?.loaded===1&&s.listReady===false;
 if(!promoted&&ms<(s.listAt||0)){
  if(!changed)return;
  // Let the earlier job finish before closing or reopening its row.
  // An unacknowledged job cannot block the next normal poll.
  for(const one of having("listing"))if(one.player===t.player&&one.listing.id===id&&!one.listing.done)return;
 }
 const firstPoll=!s.zombies&&!s.listAt;
 s.listAt=ms+1000;s.listReady=t.suit?.loaded===1;s.listClosed=closed;s.listWaiting=waiting;
 const second=Math.floor(ms/1000),zombies=zombiesFor(room.name);
 // Public demolition has neither an invitation host nor a wave.
 // Its existing admission word can carry the current start and the
 // two cost thresholds, without a new component or a job per guest.
 // A quick reporter should not hide slower peers in the same round.
 const tag=!zombies&&start>0&&age>=0?start&0x3fffffff:-1;
 if(!zombies&&t.suit){
  // A slow page may only have measured a fraction of the work.
  // Advertise the same lower bound as if that page won the election.
  const spent=tag>=0&&t.suit.loaded===1&&s.admitted===start?
   (heavy?5000:stats?.spent||0):0;
  const entered=spent<2000?0:tag+(spent>=5000?0xc0000000:0x80000000);
  if(t.suit.entered!==entered)t.suit.entered=entered;
 }
 // Prefer a seat with a verified wave over one loading the crew,
 // then a loaded map over a page still building the terrain.
 // In demolition a guest building the map has no reliable price for
 // the old damage. A player already in the game keeps the listing,
 // even when the guest has a lower radio number.
 const rank=q=>zombies?(q?.loaded===0?0:start&&q?.entered===start?2:1):+(q?.loaded===1);
 let first=s.owner||Infinity,players=1,ready=rank(t.suit);
 for(const one of having("suit")){
  const q=one.suit;
  // At the menu a former survivor still has a heartbeat, but no longer
  // publishes a listing. Hand that job to an active page immediately.
  if(one.player===t.player||!q.radioID||Math.abs(second-q.radioAt)>12)continue;
  // Returning to the menu keeps a physical Spawn seat until room exit.
  players++;
  // Riders hide their suit but still publish. A menu page clears both
  // fields and no longer reaches listMatch, even with a fresh heartbeat.
  if(!q.mode&&(zombies||q.loaded!==1))continue;
  if(!zombies&&q.mode&&q.mode!==s.nextGame)continue;
  if(tag>=0&&q.loaded===1&&(q.entered&0x3fffffff)===tag){
   const level=q.entered>>>30;
   if(level>=2)cost=Math.max(cost,level===3?5000:2000);
  }
  const priority=rank(q);
  if(priority>ready||priority===ready&&q.radioID<first){
   first=q.radioID;ready=priority;
  }
 }
 for(const one of having("listing"))if(one.player===t.player){
  if(one.listing.done)destroy(one);
  // Returning quickly may expose our own unfinished job. Retry at
  // the next normal poll, without blocking an unrelated room.
  else if(firstPoll&&one.listing.id===id&&one.listing.map===s.nextGame)return;
 }
 if(first!==s.owner)return;
 // A finished crew keeps its scores until Play again.
 if(closed)players=10;
 // A collapse can pass both admission limits between heartbeats.
 // Report those crossings at the next poll without streaming every
 // change of price. Keep the normal eight seconds for a quiet room.
 const band=zombies?0:cost>=5000?2:cost>=2000?1:0;
 if(!changed&&players===s.listed&&start===s.listedStart&&ms<(s.listNext||0)&&band<=(s.listBand||0))return;
 s.listed=players;s.listedStart=start;s.listNext=ms+8000;s.listBand=band;
 spawn({listing:{id,map:queue(gameFor(room.name),zombies),players:Math.min(10,players),age:waiting?-1:age,cost},player:t.player});
}
