// One random id for one visit, including returns to the same match. Keep
// the original load and replay columns for comparisons with older builds.
import {matchID,gameFor,modeFor,zombiesFor,lessonRoom,speedrunFor,landing} from "./entry.js";
import {beginVitals,endVitals,sampleVitals} from "./vitals.js";
import {revision} from "./gate.js";
// phone: 0 a mouse, 2 a touch screen, 3 one held sideways, and 10 up one as
// wide as an iPhone's, by its place in this list (1 in rows of before it).
const iphones=[375,390,393,402,414,420,428,430,440];
const held=()=>{
 if(!pointer.touch)return 0;
 if(canvas.width>canvas.height)return 3;
 const size=iphones.indexOf(Math.round(canvas.width));
 return size<0?2:10+size;
};
const modeCode=name=>lessonRoom(name)?3:speedrunFor(name)?4:modeFor(name)==="solo"?1:modeFor(name)==="crew"?2:0;
let visit=null;
let quietUntil=0;
// Diagnostics run on the player's critical path. A retained record from
// an older page, a missing capability or a failed job must cost at most
// a sample, never the rest of the movement step.
const limit=(n,max=4294967295)=>Math.max(0,Math.min(max,Math.round(n)||0));
function discard(){visit=null;endVitals();}
export function keepVisit(s,t,wall,ready){
 if(wall<quietUntil)return;
 try{advanceVisit(s,t,wall,ready);}
 catch{quietUntil=wall+30000;discard();}
}
function advanceVisit(s,t,wall,ready){
 const name=typeof room!=="undefined"&&room.name||"";
 if(!name||landing(name)&&!s.opted||!s.owner){if(visit)discard();return;}
 // A page that stayed open over an update holds a visit of the older form,
 // with no vitals: it begins one anew.
 if(!visit?.q?.h||!visit.row||visit.roomName!==name){
  let strikes=0;for(const _ of having("strike"))strikes++;
  visit={roomName:name,said:0,last:wall,syncing:false,first:false,early:false,actions:false,
   q:beginVitals(s,wall),row:{id:crypto.getRandomValues(new Uint32Array(1))[0]||1,place:matchID(name),map:gameFor(name),phone:held(),
   crew:0,strikes,ready:0,played:0,rebuilds:0,rebuilding:0,behind:0,frames:0,late:0,
   mode:modeCode(name),zombies:+!!zombiesFor(name),weapon:0,shots:0,rev:revision,seq:0}};
 }
 const v=visit,r=v.row,q=v.q,h=q.h;
 const still=Math.max(0,wall-v.last),dt=Math.min(1000,still),way=Math.max(1,wall-q.began);
 v.last=wall;
 r.weapon=Math.max(0,Math.min(255,s.tool|0));
 const phase=s.game!==s.nextGame||!s.ready?1:s.entering?2:s.syncing||s.loading?3:!ready?4:!h.start?5:s.lobby?7:6;
 sampleVitals(q,s,wall,dt,phase);
 let immediate=false;
 if(!r.ready){
  if(phase>1&&!h.city)h.city=way;
  if(phase>2&&!h.drawn)h.drawn=way;
  if(still>h.loadGap)h.loadGap=still;
  r.rebuilds=ready?0:phase;r.rebuilding=ready?h.city:way;r.late=h.loadGap;
  if(ready){r.late=0;r.ready=way;r.behind=h.drawn;immediate=true;}
 }else if(h.start){
  if(!v.first){v.first=true;r.rebuilding=r.behind=0;}
  if(!s.lobby)r.played+=dt;
  if(s.syncing){if(!v.syncing)r.rebuilds++;r.rebuilding+=dt;}
  v.syncing=!!s.syncing;
  r.behind=Math.max(r.behind,s.liveStats?.behind|0);r.late=Math.max(r.late,s.liveStats?.late|0);
 }
 if(s.game===s.nextGame&&s.company>r.crew)r.crew=Math.min(255,s.company);
 if(!v.early&&h.start&&way-h.start>=5000){immediate=true;v.early=true;}
 // A short visit can end before the next half-minute sample. One
 // follow-up covers the first burst without reporting individual actions.
 if(!v.actions&&h.start&&way-h.start>=11000&&(q.shots||h.moved)){
  immediate=true;v.actions=true;
 }
 const cadence=!r.ready?2000:!h.start?5000:q.alert?10000:30000;
 if(!immediate&&v.said&&wall>=v.said&&wall-v.said<cadence)return;
 say(v,t.player,wall);
}
// The room database has a small budget for bound values. Pair small
// per-visit counts in an unsigned word. Each half saturates separately
// so a long visit cannot carry into the next count. Durations and the
// totals for launches, hits and shots stay full width.
const counts=[
 ["bodyCounts","awake","maxBodies"],
 ["beginnings","entryWork","entryDebt"],
 ["openingSteps","firstDebt","fiveDebt"],
 ["rescues","rescue","trapped"],
 ["loadChecks","boot","progress"],
 ["launchDelays","launchLong","noStart"],
 ["contactDelays","hitHalf","hitTwo"],
 ["stageDelays","workTwo","readyHalf"],
 ["crowdHits","hotHits","hotTwo"],
 ["lastDelays","queueTwo","displayTwo"],
 ["stepDeficit","due60","late60"],
 ["coveredHits","phased","carried"],
 ["checksHeld","guardTrips","redos"],
 ["rocketRepairs","rocketRedos","lateRepair"]
];
function packCounts(row){
 // A correction names an action (0 for none, otherwise tool + 1).
 // The other bytes hold independent reconnect counts. No more SQL
 // inputs or messages, and old visits still decode with zero counts.
 const word=Math.min(255,row.redoTool||0);
 row.redoTool=word+256*Math.min(255,row.restored||0)+65536*Math.min(255,row.relayed||0)+
  16777216*Math.min(255,row.pairedStalls||0);
 delete row.restored;delete row.relayed;delete row.pairedStalls;
 // A body number is 13 bits. Use the three spare bits for whether
 // the worker could load each solver. Older visits have no sample.
 row.maxBodies=Math.min(8191,row.maxBodies||0)+8192*((row.engines||0)&7);
 delete row.engines;
 for(const [key,lo,hi] of counts){
  row[key]=Math.min(65535,row[lo]||0)+65536*Math.min(65535,row[hi]||0);
  delete row[lo];delete row[hi];
 }
}
function say(v,player,wall){
 const q=v.q,r=v.row;
 v.said=wall;
 if(q.elapsed>=2000){r.frames=Math.round(q.n*1000/q.elapsed);q.n=q.elapsed=0;}
 r.shots=q.shots;r.seq++;
 try{
  for(const one of having("visit"))if(one.player===player&&one.visit.done)destroy(one);
  const row={entryWork:0,entryDebt:0,firstDebt:0,fiveDebt:0,loose:0,plants:0,launches:0,launchMax:0,launchLong:0,hits:0,hitMax:0,hitSum:0,hitHalf:0,hitTwo:0,noStart:0,redoTool:0,redoAge:0,redoCost:0,timed:0,readyWait:0,workWait:0,workTwo:0,readyHalf:0,paired:0,solved:0,activeCost:0,overdue:0,barrage:0,hotHits:0,hotTwo:0,inputWait:0,phased:0,beforeContact:0,breaking:0,painting:0,queueTwo:0,
   cpuTicks:0,cpuWorld:0,cpuFront:0,cpuBodies:0,cpuGrains:0,cpuPack:0,cpuMerge:0,cpuFlow:0,cpuHeavy:0,maxCloud:0,maxPool:0,maxCost:0,drainIdle:0,drainRun:0,
   carried:0,transfer:0,holding:0,displayTwo:0,due60:0,late60:0,
   guardMs:0,guardTrips:0,redos:0,rocketRedos:0,repairMs:0,lateRepair:0,...r,...q.h};
  for(const key in row)row[key]=limit(row[key]);
  row.trapped=Math.min(65535,row.trapped);row.rescue=Math.min(65535,row.rescue);
  packCounts(row);
  spawn({visit:row,player,ends:time.now+60});
  q.alert=false;
 }catch{} // Missing one report is always safer than blocking the round.
}
export function leaveVisit(t,wall,s){
 if(!visit)return;
 try{finishVisit(t,wall,s);}catch{}finally{discard();}
}
function finishVisit(t,wall,s){
 const v=visit;
 if(!v?.q?.h||!v.row)return;
 const name=typeof room!=="undefined"&&room.name||"";
 if(v.roomName===name){
  if(!v.row.ready){v.row.rebuilds=5;v.row.rebuilding=wall-v.q.began;}
  v.q.h.exit=s?.visitExit||3;
  say(v,t.player,wall);
 }
}

// Global per-map Solo Speedrun leaderboard helpers backed by speedrunSave.js / speedrunBoard.js.
const speedAsk=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
// Hash player IDs to short base36 keys (never 10+ digits, avoiding Spawn's phone-number text filter).
function safePlayer(p){
 const s=String(p||"guest");
 let a=2166136261>>>0,b=16777619>>>0;
 for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);
  a=Math.imul(a^c,16777619)>>>0;
  b=Math.imul(b^(c+i*31),2246822519)>>>0;
 }
 return "p_"+a.toString(36)+"_"+b.toString(36);
}
const safeName=n=>(String(n||"Player").trim().replace(/\d{7,}/g,m=>m.slice(0,6)).slice(0,24))||"Player";
export function speedrunPlayer(s){
 const name=typeof me!=="undefined"&&me?.name;
 const id=name?"u:"+name:"p:"+(s.owner||"guest");
 return {id,name:safeName(name)};
}
function parseBoard(raw){
 if(!raw)return [];
 try{
  const list=JSON.parse(raw);
  return Array.isArray(list)?list:[];
 }catch{return [];}
}
export function recordSpeedrun(map,player,name,timeMs){
 const ask=speedAsk(),ms=Math.max(1,Math.round(timeMs));
 spawn({speedrunSave:{ask,map:map|0,player:safePlayer(player),name:safeName(name),time_ms:ms}});
 return {ask,map:map|0,kind:"speedrunSave"};
}
export function topSpeedruns(map,player=""){
 const ask=speedAsk();
 spawn({speedrunBoard:{ask,map:map|0,player:safePlayer(player)},ends:time.now+30});
 return {ask,map:map|0,kind:"speedrunBoard"};
}
export function pollSpeedrunJob(req){
 if(!req)return null;
 for(const one of having(req.kind)){
  const q=one[req.kind];
  if(!q||q.ask!==req.ask)continue;
  if(!q.done)return null;
  const rows=parseBoard(q.board);
  const result={
   ok:!q.error,
   error:q.error||"",
   pb:q.pb||0,
   prevPb:q.prev_pb||0,
   rank:q.rank||0,
   rows,wr:Number(rows[0]?.time_ms)||0
  };
  try{destroy(one);}catch{}
  return result;
 }
 return null;
}
