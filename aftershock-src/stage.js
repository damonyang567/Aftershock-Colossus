import {storyPacket} from './story/entry.js';
import {fault as healthFault,sceneSize,shownShots,repairCost,allowedThrough,bookRocket} from "./games/vitals.js";
import {standingRows,initialLoose,maxLoose as ceilingLoose,maxTouch,looseCapacity,canopyRows} from "./spans.js";
import {postStrike} from './outbreak/cover.js';
import {readWater} from './games/tideTable.js';
import {gameFor,landing,zombiesFor,lessonRoom,speedrunFor,sharedCity} from './games/entry.js';
import {scenery} from './games/scenery.js';
import {impact as boostImpact} from './games/kickoff.js';
import {transferCuts} from './solid/sliceBank.js';
import {visitors,agreed,readStunt,received as logStrike} from './seat.js';
import {Lead,unbind} from './games/lead.js';
import {Playhead,FlightBuffer} from './games/playhead.js';
import {freshVisit,restoreProgress} from './games/shifts.js';
import {Travel} from './travel.js';
import {stoneTools} from './stone.js';
import {finish,sketched} from './looks.js';
import {confirmReset,retryReset} from './games/reset.js';
import {roundMap,sharedTurns,settle} from './games/rounds.js';
import {state as s,say} from './state.js';
import {formSurface} from './formed.js';
import {silverUpdate} from './silver.js';
import {openStreet,HitHistory} from './solid/parcels.js';
import {Inbox} from './solid/wire.js';
import {stood} from './solid/spent.js';
import {lightUpdate,lightTake,resetLight,buffers as lightBank} from './weather.js';
import {choosePanes} from './reflection.js';
import {refreshField,resetField,emitting} from './indirect.js';
import {called} from './standby.js';
import {Film} from './memory.js';
import {between,grains,Exposure,BodyExposure,keepPoses,GrainChanges,copyGrains} from './subframe.js';
import {Standing} from './standing.js';
import {fitSlides} from './od/slideStock.js';
import {Refresh} from './reach.js';
import {list as rounds} from './games/ownShot.js';
import {panelRegister} from './solid/relay-grid.js';
import {matter} from './solid/matter.js';
import {Relight} from './relight.js';
import {observeMaps} from './illumination.js';
import {District} from './district.js';
import {Inlay,shieldData} from './inlay.js';
import {Arena} from './arena.js';
import {lampsAt} from './games/parked.js';
import {Headlamps,beamStart,beamLength,illuminate} from './beams.js';
import {TyreLoads,loadStart,loadLength} from './vanLoad.js';
import {Exchange,wiringLength} from './games/exchange.js';
import {Canopy} from './canopy.js';
import {Rubble} from './rubble.js';
import {Litter} from './litter.js';
import {Mirror} from './mirror.js';
import {displayStream} from './display.js';
import {BedView,BANK_CAP} from './solid/cover.js';
import {CHIP_LIMIT,coastalShift} from './solid/limits.js';
export const schema={count:"u32",removed:"f32",fallen:"f32",pieces:"u32",events:"u32",awake:"u32",burning:"u32",voxels:"f32",kg:"f32",litres:"f32",spray:"u32",fragments:"u32",balance:"f32",lag:"u32",peak:"u32",errors:"u32",tick:"u32"};
export const local=true;
export const grid=new Standing();
// The entire district can come down before anyone resets the room.
// Reserve space for secondary cuts without drawing empty slots.
// What stands and what was cut or released lie in two tables: a write
// for a moving piece is no news of the standing city, so the pictures
// that hold it (the sun's, the pavement's) keep it as it was drawn.
// The GPU alone holds them, each as long as what it was handed.
export const standing=new Uint32Array(0),standingLimit=standingRows;
// The shaders have a fixed address layout. Limit only the size of
// the growing patch buffer here, outside every shader constant.
const maxLoose=typeof pointer!=='undefined'&&pointer.touch?maxTouch:ceilingLoose;
const released=new Uint32Array(0),looseLimit=initialLoose;
// Start small and reserve the next tier before it fills. Establish
// the next binding before the packet that retires a large wall. A real
// upload supplies the final row if that row is already in use.
let looseBound=0;
function prepareLoose(rows){
 const n=looseCapacity(looseBound,rows,maxLoose);
 if(n<=looseBound)return;
 // Each staged write transfers ownership, even the first empty row.
 if(n>rows)gpu.writeBuffer(released,n*4-4,4,new Uint32Array(4));
 looseBound=n;
}
// Even if every Metro pane separates, one four-row page per piece fits.
// Grow only on demand. Visibility shelves hold 32,768 rows each.
const initialPanes=65536;
export const paneLimit=327680;
export const branches=new Uint32Array(0),leafLimit=canopyRows;
export const canopy=new Canopy(leafLimit);
export const crystal=new Uint32Array(0);
// The second bank records transforms used by the last indirect
// light pass. A point on a moving wall can sample that field in its
// original place, even between two different display frames.
// Preserve a short history of confirmed display poses. A client can
// receive several physics pictures before it presents another image.
const cacheBase=16*8192;
// Physics and input only read the current pose. The other five
// banks live in the display mirror, which already keeps all six.
export const poses=new Float32Array(cacheBase);
const poseWords=new Uint32Array(poses.buffer);
const atlas=new Float32Array(0),refresh=new Refresh(atlas,8192,6*cacheBase);
const relight=new Relight(8192);
let gravelChanged=false,bedChanged=false,wasAwake=false;
const stream=displayStream(CHIP_LIMIT);
const exposure=new Exposure(8192,stream);
const progress=new BodyExposure(8192);
let preview=null,intermediate=null;
const shutter=new Float32Array(8);
// The grains as the display orders them, the GPU's own.
export const granules=new Uint32Array(0);
const grainChanges=new GrainChanges();
let serial=0;
let oldTick=0,oldBodies=0,received=null,visible=null,trail=false;
const travel=new Travel();
function beginExposure(){
 exposure.mask.fill(0);
 oldTick=intermediate?.stats.tick??s.stats.tick??0;
 oldBodies=s.bounds.length/4;
}
export const deposits=new BedView(true);
// The GPU holds only as much of the bank as has settled.
export const bank=new Uint32Array(0);
export const screeCount=()=>deposits.last?deposits.last.length/3:0;
export const grit=stream.grit;
function showDeposits(at,size,start,count){return spawn({scree:{start,count},at,size});}
const fragments=new Litter(granules,CHIP_LIMIT,stream);
s.looseGround=fragments;
const shelves=new Rubble(bank,BANK_CAP,showDeposits);
const drift=new Float32Array(0),motions=new Mirror(drift,new Float32Array(8*8192));
const exchange=new Exchange(),circuitStart=64*4+512+20;
s.broadcast=exchange.live;
const beams=new Headlamps();
const alarmStart=beamStart+beamLength;
const loads=new TyreLoads();
const paints=new Float32Array(loadStart+loadLength);
function publishLoads(frames){
 if(loads.publish(frames,paints))gpu.writeBuffer(paints,loads.first,loads.count);
}
paints[784]=s.game;
paints.set(panelRegister(),776);
function palette(colors,roughness){
for(let i=0;i<matter.length;i++){
 const c=colors?.[i]??matter[i][1];
 for(let j=0;j<3;j++)paints[i*4+j]=(((c>>((2-j)*8))&255)/255)**2.2;
 paints[i*4+3]=roughness?.[i]??matter[i][5];
}
}
palette();
export const bodyForms=new Float32Array(512+32);
export const buffers={cityFxSolids:standing,cityFxLoose:released,cityFxForms:bodyForms,cityFxEnclosed:shieldData,cityFxFrames:atlas,cityFxPaint:paints,cityFxVelocity:drift,cityFxShutter:shutter};
const world=spawn({stage:{count:0},slab:{start:0,draw:0,facets:0},moving:true,at:[1,0,12,0],size:[1100,660,1100]});
function showBlock(kind,at,size,start,draw){
 return spawn({slab:{start,draw,facets:draw*3},[kind]:true,at:[1,at[0],at[1],at[2]],size});
}
let arena=new District(standing,standingLimit,released,looseLimit,showBlock,maxLoose),glass=new Arena(crystal,initialPanes,4,paneLimit);
let leaves=new Arena(branches,leafLimit,4);
// Shell draws can retain independent addresses between cuts.
const inlay=new Inlay(forwardForecast),keeper=()=>inlay.helper();
export const solidCount=()=>arena.range+inlay.shield.count;
export const skinCounts=()=>inlay.counts;
export const movingSpanCount=()=>solidCount()-arena.base;
export const spanNews=()=>arena.news,broadSpans=()=>arena.broad;
// Publish coverage with a geometry edit, even if the visibility tool
// has already run this step. Its own step still handles quiet frames.
let publishCells=null;
export function onSpanUpload(notify){publishCells=notify;}
// Before glass.upload retires its edit ranges, update the visibility
// bounds of just those panes. A newly attached reader needs one full list.
let publishPanes=null;
export function onPaneUpload(notify){
 if(publishPanes===notify)return;
 publishPanes=notify;
 if(notify)notify(glass,true);
}
export const grainRows=()=>fragments,bedCount=()=>shelves.last;
export const leafCount=()=>leaves.count;
let panes=0,sand=0;
export const paneCount=()=>panes;
export const chipCount=()=>sand;
function cityGame(){return roundMap(s.game);}
let inbox=new Inbox();
const pending=[],edits=[],film=new Film(p=>inlay.forget(p),data=>inbox.free(data));
const pages=new Map();
// The patches this page's street was laid from, and whether nothing in it
// was broken yet.
const opening=new Map();
let whole=false;
let generation=0,arrived=false,clockFloor=0;
// What this page keeps of the city. An update that changes one of their
// files makes that one anew, and empty: this list is then another too.
const street=[grid,arena,glass,leaves,inlay,exchange];
let worker=null,begun=0,lost=false,built=null,keepPlace=false,shipHistory=null;
// Each place has a thread of its own, which holds no other's buildings.
// An iPhone closes a page past 1.5 GB: there the city's threads stand
// outside it (apart), and one it ends begins again, as behind an update.
// The menu stands over the city, so every page is handed the city's with
// its first files. The others' names are worked out here: a file named in
// whole rides with those too, ahead of the city's, whatever the map.
let place='';
const placeOf=game=>game===102?'miami':game===4?'bay':game===5?'ship':game>=100?'maps':'city';
function hire(){
 place=placeOf(s.game);
 worker=place==='city'?new Worker("kiln.js",{apart:true}):new Worker(`kilns/${place}.js`,{apart:true});
 worker.onmessage=acceptPacket;begun=0;return worker;
}
function dismiss(){unbind(worker);worker=null;cover=null;}
// What a thread that begins again needs beside the room's log to come to the
// street that stands here (solid/session.js): the spans its clock ran over
// without a step, and the tick of the last picture it gave.
const lived={lapses:[],tick:-1};
// The same street, by its address book: each part of it under the number it
// had. What players built behind those has no address.
function sameStreet(a,b){
 if(!a||!b)return !a&&!b;
 for(let i=Math.min(a.ids.length,b.ids.length);i--;)if(a.ids[i]!==b.ids[i])return false;
 return a.names.length===b.names.length&&a.names.every((name,i)=>name===b.names[i]);
}
// A thread began, or began again, with no city in it: behind an update to
// its files, or because an iPhone ended it. Outside the page it ends at the
// phone's first word that memory is short, most often while the page
// arrives. The street that stands here stays, and the player in it: the
// thread makes the round again from the room's log and what it had 'lived',
// says nothing of the street before that, and its first picture is laid over
// this one.
function settleIn(){
 const stands=s.ready;
 generation++;
 inbox=new Inbox();preview=cover=null;flightBuffer.reset();lead.clear();lead.shown=-1;
 pending.length=edits.length=0;permit=owed=0;head.reset();last=-1;
 inFlight=stands?0:1;busy=stands;s.syncing=false;s.join=null;
 s.readOnEntry=true;s.delivery.buffer.clear();s.delivery.confirmedRows=new WeakSet();
 return bootCity();
}
const lead=new Lead();
// Pin the same round rules on the original, replacement and standby
// workers. A freshly joining player can arrive before the first seat.
const teamCity=()=>typeof room!=="undefined"&&sharedCity(room?.name,s.game);
// A browser can temporarily refuse to create a worker at room entry.
// Keep input history here and retry on a later step, before any world
// exists. Never restart a running city or reapply an accepted packet.
let retryCityAt=0;
function deferCity(pressure=false){
 if(worker)dismiss();
 if(pressure){
  // No active world can have a pending cut before its first packet.
  // Leave room for the solver. These helpers restart on the next job.
  for(const peer of [forecastWorker,parcelWorker])if(peer)try{peer.terminate();}catch{}
  forecastWorker=parcelWorker=null;
 }
 s.bootRetries=Math.min(6,(s.bootRetries||0)+1);
 retryCityAt=Date.now()+Math.min(3000,120*(1<<(s.bootRetries-1)));
}
function bootCity(){
 if(retryCityAt&&Date.now()<retryCityAt)return false;
 const version=generation;
 let source;
 if(worker&&place!==placeOf(s.game))dismiss();
 try{source=worker||hire();}
 catch(error){
  const pressure=error?.name==="RangeError"||error?.name==="QuotaExceededError";
  if(!pressure&&!["TypeError","SecurityError","NotSupportedError","InvalidStateError"].includes(error?.name))throw error;
  deferCity(pressure);return false;
 }
 built=street;lost=false;
 const retry=()=>{
  if(source!==worker||version!==generation)return;
  healthFault(s.ready?2:1);
  if(s.ready||!first||pending.length)return;
  deferCity();
 };
 try{source.onerror=source.onmessageerror=retry;}catch{}
 const message={boot:true,touch:!!pointer.touch,teamCity:teamCity(),generation,resume:s.ready&&lived,game:s.game,bundle:true,first:s.game===2&&typeof room!=="undefined"&&lessonRoom(room.name),zombies:typeof room!=="undefined"&&zombiesFor(room.name),speedrun:typeof room!=="undefined"&&speedrunFor(room.name)};
 shipHistory=s.game===5?new HitHistory(message.zombies):null;
 if(shipHistory){
  message.shipHistory=true;
  if(shipHistory.tails)message.shipTails=true;
 }
 try{
  source.postMessage(message);
 }catch(error){
  const pressure=error?.name==="RangeError"||error?.name==="QuotaExceededError";
  if(!pressure&&!["TypeError","DataCloneError","InvalidStateError"].includes(error?.name))throw error;
  deferCity(pressure);return false;
 }
 return true;
}
let inFlight=1,goal=0,busy=false,last=-1,previous=null,first=true;
// A guest ray can reuse the live grid only while both samples saw the
// same quiet street. A loose part or shelf can appear and disappear
// between samples without ever changing the standing grid's revision.
let cover=null;
export function shotCover(){
 if(!s.zombies||!worker||built!==street||first||!s.ready||s.loading||s.entering||s.syncing||s.pendingReset||
    s.game!==s.nextGame||film.active||s.replay||lead.on||inFlight||pending.length||edits.length||
    s.missingPost||s.delivery?.out?.size!==0||!Number.isInteger(s.status?.outbreakCuts)||
    s.parts?.size!==0||s.stats?.bodies!==0||deposits.last?.length!==0)return cover=null;
 if(!cover||cover.reset!==s.flashReset||cover.revision!==grid.revision||cover.cuts!==s.status.outbreakCuts)
  cover={reset:s.flashReset,revision:grid.revision,cuts:s.status.outbreakCuts};
 return cover;
}
const head=new Playhead(),flightBuffer=new FlightBuffer();
// A long catch-up request still produces its normal complete picture.
// Acknowledge individual steps while it runs so a newly fired shot
// only has to clear the small number of steps already authorised.
let sequence=0,permit=0,owed=0;
function refill(){
 if(!worker||!permit||!owed||head.blocked(Math.round(time.now*60)+1))return;
 // Keep the actual edits here until the next ordinary request. An
 // acknowledgement already queued at the end of a batch is harmless.
 const stop=edits.length>0||film.active;
 const left=stop?1:owed;owed=0;
 for(let i=0;i<left;i++)worker.postMessage({generation,more:permit,stop});
}
s.soloStamp=wall=>head.stamp(wall,inFlight);
function request(tick){
 if(!worker)return;
 const pledged=tick;
 // Let Spawn deliver the original, quantised strike before another
 // physics job closes that interval. A missing event cannot lock play.
 if(head.blocked(Math.round(time.now*60)+1))return;
 const previous=lead.on;
 // Speculate only inside the two solvers. A crew always presents
 // against its ordinary agreed clock, never the forecast clock.
 if(!edits.length&&!s.slow&&!s.syncing)tick=lead.request(tick);
 if(!previous&&lead.on)worker.postMessage({generation,chart:lead.end,span:lead.span});
 const solo=!lead.on&&!inFlight&&head.debt>24&&!s.company&&!s.syncing&&cityGame()&&!s.slow&&!s.loading;
 permit=solo?++sequence:0;
 if(permit)head.window=2;
 // Local timing only. A worker's reply never needs to give another
 // player a clock sample. Solo step credits can span several requests.
 const askedAt=s.company&&!permit?Date.now():undefined;
 worker.postMessage({generation,tick,actions:edits.splice(0),permit,crew:!!s.company,link:s.peer||undefined,askedAt});last=pledged;inFlight++;
 // Keep the next step queued before the current one finishes.
 if(permit)worker.postMessage({generation,more:permit});
}
// Route a read-only fracture job to the existing surface worker. Neither
// the display nor physics waits for it, even during a world switch.
function forwardForecast(data){
 if(!worker||data.generation!==generation)return;
 const r=data.result;
 const transfer=r?r.keep.pages.concat(r.cut.pages).map(p=>p.buffer):[];
 worker.postMessage({...data,cuts:true},transfer);
};
// A neighbouring building need not queue behind a forty-thousand-span
// crater. Keep the two jobs independent. Neither is on the physics clock.
// A phone, which has no room for two such threads, does both on one.
let forecastWorker=null;
// Existing pages can still have a worker listening through the old entry point.
inlay.forecastReply=forwardForecast;
function preparation(extra){
 if(!extra||pointer.touch)return inlay.helper();
 if(!forecastWorker){
  try{
   const peer=new Worker('polish.js');
   peer.onmessage=e=>forwardForecast(e.data);
   forecastWorker=peer;
  }catch{return inlay.helper();}
 }
 return forecastWorker;
}
let parcelWorker=null;
function prepareCuts(data){
 try{
  if(!parcelWorker){
   const peer=new Worker("taskPeer.js");
   peer.onmessage=e=>{
    if(e.data.generation!==generation)return;
    try{worker.postMessage(e.data,transferCuts(e.data.result));}catch{}
   };
   peer.onerror=()=>{if(parcelWorker===peer)parcelWorker=null;};
   parcelWorker=peer;
  }
  parcelWorker.postMessage(data,transferCuts(data.input));
 }catch{parcelWorker=null;}
}
// A preview that a later one or the confirmed picture overtook.
function letGo(){if(preview)inbox.free(preview);preview=null;}
function acceptPacket(e){
 if(!worker)return;
 if(e.data.start){if(begun++)lost=true;return;}
 if(e.data.skyline){
  if(e.data.generation!==generation||!lead.check)return;
  const shot=lead.check;
  if(!lead.merge(e.data.rows,pending,e.data.partial)){
   edits.unshift(shot);cancelLead();
  }else if(edits.length&&!lead.follows(edits))cancelLead();
  return;
 }
 if(e.data.parcel){
  if(e.data.generation===generation)prepareCuts(e.data);
  return;
 }
 if(e.data.generation!==generation)return;
 if(e.data.forecast){
  preparation(e.data.extra).postMessage({...e.data,cuts:true},[e.data.values.buffer]);
  return;
 }
 if(e.data.more){
  if(e.data.more===permit){head.confirmed=e.data.tick;owed++;refill();}
  return;
 }
 if(e.data.packedAt)e.data.inboxAt=Date.now();
 // Expand before any packet can be queued, skipped or held for replay.
 // If a worker lost its base, let firstBoot recover from the room log.
 if(shipHistory&&!shipHistory.open(e.data)){dismiss();return;}
 inbox.open(e.data);
 if(e.data.preview){
  if(!film.active&&!s.syncing&&(!lead.on||lead.booked<=goal)){letGo();preview=e.data;}
  else inbox.free(e.data);
  return;
 }
 letGo();
 permit=owed=0;
 inFlight=Math.max(0,inFlight-1);
 const data=e.data;
 if(data.stats){
  const lapses=data.stats.lapses;
  if(lapses){lived.lapses.length=lapses[0];lived.lapses.push(...lapses[1]);}
  lived.tick=data.tick;
 }
 if(data.parcelSize)openStreet(data);
 // The spare worker in Lead.prepare builds the original city only.
 // A second city is as large as the first, and a phone has no room for it.
 if(data.journal&&!s.lesson&&!s.story&&!pointer.touch&&!lead.shadow&&!s.slow&&!s.syncing&&!edits.length&&!film.active&&s.game===2){
  try{lead.prepare(new Worker("kiln.js"),generation,data.journal,!!s.company,teamCity());}catch{lead.clear();}
 }
 if(lead.coast&&data.tick>lead.coast.end)return;
 if(lead.on&&!data.sync&&!data.boot&&!data.caught||flightBuffer.waiting(data,goal)){
  data.due=data.tick;
 }else head.reply(data);
 if(data.sync){
  if(data.repair)repairCost(data.repair);
  s.syncing=true;s.join=restoreProgress(s.join,data);
  // A rebuild can run many batches between displays. Do not let
  // the frame rate of a hidden or busy page govern the shared clock.
  if(!inFlight)request(Math.max(goal,data.goal));
 }else{
  data.serial=++serial;pending.push(data);
  // A busy display need not hold up a running solver. Keep one
  // intermediate picture in flight at most during recovery.
  // Spawn can present two images between game steps. A countdown
  // should use the spare CPU time independently of that cadence.
  // Do not hand out more work across input, replay or a closed fuse.
  if(lead.on&&lead.ready&&!lead.invalid&&!lead.check&&!inFlight&&!edits.length&&
    !s.slow&&!s.syncing&&!film.active&&pending.length<64&&goal<lead.end&&lead.booked<lead.end&&lead.needs(goal)){
   request(goal);
  }else if(!lead.on&&!inFlight&&pending.length<2&&data.stats.behind>5&&!film.active)
   request(Math.max(goal,data.tick+data.stats.behind));
 }
}
// Every choice on the menu joins a room of its own, and the game starts
// anew there: a city built behind the menu would be let go unseen.
function firstBoot(){
 if(worker&&!lost&&built===street)return true;
 const name=typeof room!=="undefined"&&room.name||"";
 if(landing(name)&&!s.opted&&!s.admitted)return false;
 const map=gameFor(name);
 if(map!==2)s.game=s.nextGame=map;
 // An update can take this page's own copy of the street. Then both are
 // built again from room history before further edits are sent. A player on
 // foot stays where they are.
 if(s.ready&&built!==street){
  keepPlace=!s.driving&&!s.onboard&&s.rail<0&&s.station<0&&s.north<0&&!s.runaway&&!s.oilRun&&
   !s.airshow&&!s.wing&&!s.racing&&!s.breaker&&!s.guiding&&!s.carrying;
  s.readOnEntry=true;
  s.delivery.buffer.clear();
  s.delivery.confirmedRows=new WeakSet();
  switchWorld();
  return !!worker;
 }
 return settleIn();
}
function cancelLead(){
 if(lead.check)edits.unshift(lead.check);
 const committed=lead.coast;
 const accepted=lead.shots.slice();
 const next=lead.interrupt();
 if(next&&accepted.length)edits.unshift(...accepted);
 if(!next)worker.postMessage({generation,chart:0});
 if(!next){
  // A failed spare is rare. The front solver did not consume a
  // partial path, so give it the original action for ordered replay.
  if(committed){edits.unshift(committed.action);pending.length=0;}
  return;
 }
 const prior=worker;
 worker=next;worker.onmessage=acceptPacket;begun=1;cover=null;
 worker.postMessage({generation,promote:true});
 unbind(prior);
 pending.length=0;inFlight=permit=owed=0;
 last=lead.shown;busy=true;preview=null;
}
function switchWorld(){
 // Each world has its own immutable room records. Switching does
 // not reset, pause or delete another player's game.
 // A replay ends at the room boundary. Release the old pictures and
 // worker deltas before asking a constrained device for its next city.
 film.clear();received=visible=previous=shipHistory=null;inbox=new Inbox();
 flightBuffer.reset();lead.clear();lead.shown=-1;s.pendingReset=null;s.game=s.nextGame;generation++;arrived=true;s.ready=false;s.loading=true;
 if(pointer.touch)resetField();
 s.resetTick=-1;s.syncing=false;s.join=null;s.progress=0;s.playing=0;s.slow=false;
 s.effects.length=0;s.hit=null;s.status=null;s.notice='';s.until=0;
 s.touch={};s.replay=false;s.resetSent=false;s.zoom=0;s.walkSpeed=0;
 s.waterfront=false;s.flashReset++;time.scale=1;
 s.rail=s.station=s.north=-1;s.tracking=s.moving=false;
 s.water=s.pools=s.fallout=s.supports=null;s.missingPost=false;
 s.resultTick=-1;s.roomBest=s.lastWinner=s.lastPoints=0;s.lastScores=null;s.record=false;
 s.liveStats=null;s.stats={removed:0,fallen:0,masses:0,awake:0,fire:0,events:0,behind:0,kg:0};
 s.charges=[];s.fields=[];s.rounds=[];s.scars=[];retryCityAt=0;s.bootRetries=0;
 clockFloor=goal=0;
 preview=null;intermediate=null;permit=owed=0;head.reset();pending.length=0;edits.length=0;first=true;inFlight=1;last=-1;busy=false;
 bootCity();
}
// The same patch, word for word.
function alike(a,b){
 const p=a.data,q=b.data;
 if(a.n!==b.n||!p||!q||p.length!==q.length||(a.foliage||0)!==(b.foliage||0)||(a.strikeMass||0)!==(b.strikeMass||0)||
    (a.surface||0)!==(b.surface||0)||!a.blend!==!b.blend)return false;
 for(let i=0;i<p.length;i++)if(p[i]!==q[i])return false;
 return true;
}
// A new round, or a late shot, hands over the whole street once more. It is
// laid over the one that stands: what is in it already stays as it is, and
// what the page opened with comes back as it was. So a page lays what was
// broken and not the city.
function restore(data){
 const left=new Set(pages.keys()),changed=[];
 for(const p of data.patches){
  const now=pages.get(p.id),first=opening.get(p.id);
  left.delete(p.id);
  if(now&&alike(now,p))continue;
  if(first&&first!==now&&alike(first,p))changed.push(first);
  else if(now||p.data)changed.push(p);
 }
 for(const id of left)changed.push({id,n:0,data:null});
 data.patches=changed;
}
function geometry(data){
 // Capsize's own surfaces and optical sheets follow the ship damage mask.
 // Only original hull IDs have that art. Placed blocks and detached pieces
 // still use the ordinary renderer, including glass and their shadows.
 arena.shipStock=data.status?.ship?.stockCount??arena.shipStock??0;
 const fits=data.finishes||s.finishes;
 if(data.vanForms?.length)loads.enabled=true;
 if(cover&&data.patches.length)cover=null;
 for(const p of data.patches){
  const id=p.id,raw=p.data;
  beams.update(id,raw,fits);loads.update(p);
  if(id>1000000)exposure.mask[id-1000000]=1;
  if(raw)pages.set(id,p);else pages.delete(id);
  inlay.put(p,arena);
  const opaqueEnd=p.n*4,glassStart=opaqueEnd+(p.foliage||0)*4;
  leaves.put(id,raw&&p.foliage?raw.subarray(opaqueEnd,glassStart):null);
  glass.put(id,raw&&raw.length>glassStart&&id>=arena.shipStock?formSurface(raw.subarray(glassStart)):null);
  if(id===999999)continue;
  if(id<1000000){exchange.update(id,raw);grid.edit(id,raw);continue;}
  // Most released walls never cross the player or their sightline.
  // Keep their immutable packed packet and unpack on first contact.
  const body=id-1000000;
  s.parts.delete(body);
  if(raw)s.parts.set(body,{id:body,raw,runs:null,index:null,strikeMass:p.strikeMass||0,glance:0});
 }
}
function read(data){
 if(exchange.flush()){
  paints.set(exchange.table,circuitStart);gpu.writeBuffer(paints,circuitStart,wiringLength);
 }
 s.status=data.status||null;s.streetTick=data.tick;
 const brakes=s.status?.road?.brakes||0;
 if(paints[786]!==(brakes&65535)||paints[787]!==(brakes>>>16)){
  paints[786]=brakes&65535;paints[787]=brakes>>>16;
  if(!data.boot)gpu.writeBuffer(paints,784,4);
 }
 if(data.boot){
  fitSlides(grid,s.status?.ship?.slideIds,()=>s.status?.ship?.hits);
  fragments.shiftZ=s.game===4?coastalShift:0;
  exposure.wide=fragments.wide=shelves.draws.wide=deposits.piles.wide=s.game===102?2:false;
  palette(data.palette,data.roughness);paints[784]=s.game;
  paints[785]=(data.patrolSlot??-1)+1;
  gpu.writeBuffer(paints,0,256);gpu.writeBuffer(paints,784,4);
 }
 // Eight box-van frames follow the car stations. The first-look
 // fragment shares its palette, keeping its storage binding count.
 if(data.vanForms){
  const v=data.vanForms;
  bodyForms.set(v,512);gpu.writeBuffer(bodyForms,512,v.length);
  paints.set(v,alarmStart+4);gpu.writeBuffer(paints,alarmStart+4,v.length);
 }
 if(data.finishes){
  s.finishes=data.finishes;bodyForms.set(data.finishes);gpu.writeBuffer(bodyForms,0,data.finishes.length);
  // The quick fragment already uses eight storage buffers. Its palette
  // reserves [256,768) for these stations, before the reflection origin.
  paints.set(data.finishes,256);gpu.writeBuffer(paints,256,data.finishes.length);
 }
 if(data.bank&&deposits.set(data.bank)){
  cover=null;
  bedChanged=true;
 }
 if(data.fallout)s.fallout=data.fallout;
 if(data.water)s.water=data.water;
 if(data.pools)s.pools=data.pools;
 if(data.supports)s.supports=data.supports;
 received=data;
 s.stats=data.stats;s.charges=data.charges;s.rounds=data.rounds;s.fields=data.fields;s.scars=data.scars;
}
// The live view can use intermediate motion without recording another
// copy of water, terrain or particles in the rewind tape. Deleted or
// re-cut slots retain their last confirmed pose until the matching
// geometry is ready. No preview is applied across a world or reset.
function nextPose(q,data){
 if(!q||q.sample!==data.sample||q.transforms.length!==data.transforms.length||q.at<=(intermediate||data).stats.tick)return;
 const last=intermediate||data;
 for(let i=16;i<q.transforms.length;i+=16){
  if(q.transforms[i+15])continue;
  if(!last.transforms[i+15])continue;
  for(let k=0;k<16;k++)q.transforms[i+k]=last.transforms[i+k];
  for(let k=0;k<4;k++)q.bounds[(i>>2)+k]=last.bounds[(i>>2)+k];
  for(let k=0;k<8;k++)q.motion[(i>>1)+k]=last.motion[(i>>1)+k];
 }
 q.stats={tick:q.at,behind:q.behind,awake:data.stats.awake,bodies:data.stats.bodies,peak:data.stats.peak};
 q.busy=true;q.resetTick=data.resetTick;
 intermediate=q;
}
function paint(dt,wasFilm){
 const last=visible,data=received;
 if(!data)return;
 const change=data!==last,old=intermediate;
 const hard=wasFilm||!last||last.stats.events!==data.stats.events||change&&(data.boot||data.caught||last.resetTick!==data.resetTick);
 if(change||wasFilm){
  intermediate=null;
  if(data.gravel)grainChanges.include(last,data);
  exposure.schedule(last,data,poses,grit,dt,hard,grainChanges.slots);
 }
 if(!wasFilm)nextPose(preview,data);
 if(preview===intermediate)preview=null;else letGo();
 const goal=intermediate||data;
 if(change||wasFilm||old!==intermediate)progress.follow(old||last,goal,poses,exposure.mask,dt,hard);
 // The geometry can change under a recycled number. It has no
 // corresponding face in the previous display, even while rewinding.
 // The between-frame mix replaces its scratch before every use.
 // Borrow it for one stamp, then compare against that exact bank.
 const slot=keepPoses(poses,shutter[0],oldBodies,exposure.mask,cacheBase,refresh.pose);
 refresh.rows.put(refresh.words,0,slot,oldBodies*16||2);
 const rewatch=film.active&&film.cursor+1<film.frames.length;
 const fresh=exposure.moving||wasFilm||previous!==data.gravel;
 let ahead=null;
 poses.set((intermediate||data).transforms);s.bounds=data.bounds;
 if(data.gravel&&fresh){
  sand=data.gravel.length/3;copyGrains(grit,data.gravel,grainChanges.slots,sand*3);previous=data.gravel;
 }
 if(rewatch){
  // Playback has both bookends. Visit the full interval smoothly
  // in either direction, cutting over to new geometry only at its tick.
  const a=film.frames[film.cursor],b=film.frames[film.cursor+1];
  const next=b.now,span=b.at-a.at;
  const f=span>0?Math.min(1,Math.max(0,(film.position-a.at)/span)):0;
  if(f>0&&next.stats.tick-data.stats.tick<=8){
   const cut=exposure.cut;cut.fill(0);
   for(const p of next.patches)if(p.id>1000000)cut[p.id-1000000]=1;
   exposure.centres.set(data.bounds);
   between(poses,exposure.centres,data.transforms,next.transforms,next.bounds,cut,f,data.transforms.length);
   s.bounds=exposure.centres.subarray(0,data.bounds.length);
   if(data.gravel&&next.gravel&&data.gravel!==next.gravel){
    ahead=next;grainChanges.include(data,next);
    grains(grit,data.gravel,film.preview(next),f,data.gravel.length,grainChanges.slots,exposure.wide);
   }
  }
 }else if(exposure.moving)s.bounds=exposure.draw(dt,poses,grit,data,grainChanges.slots,progress.separate);
 if(progress.separate)s.bounds=progress.moving?progress.render(dt,poses,goal):goal.bounds;
 // Keep all four display stamps after the last actual movement.
 // A water jet, a burning room or airborne sand can keep the worker
 // running long after there are no surfaces left to track.
 // Compare this bank and the previous stamp in the same mirror.
 if(data.transforms.length>16)refresh.publish(poseWords,0,data.transforms.length);
 trail=travel.sample(refresh.frames,slot,data.transforms.length/16,oldBodies);
 visible=data;
 if(old&&old!==intermediate)inbox.free(old);
 gravelChanged=fresh;
 if(sand?fresh:fragments.last){
  fragments.lay(sand,grainChanges.slots);fragments.upload();
  grainChanges.shown(exposure.moving,data,ahead);
 }
 // A shutter stamp identifies an actual display. The physics time
 // on the motion buffer stays untouched on an intermediate display.
 shutter[1]=shutter[0];shutter[0]=(shutter[0]+1)&1048575;
 shutter[2]=oldBodies;shutter[3]=Math.max(1,Math.abs((intermediate||data).stats.tick-oldTick));
 gpu.writeBuffer(shutter);
 if(data.transforms.length>16){
  if(change||old!==intermediate){
   const pose=intermediate||data,head=s.deckVelocity=motions.data;
   motions.put(new Uint32Array(pose.motion.buffer,pose.motion.byteOffset,pose.motion.length),8,8,pose.motion.length-8);
   // A live lead marks the display copy only. The negative sentinel
   // cannot collide with tracked-vehicle phases, which are nonnegative.
   const posts=data.status?.wiredPosts;
   if(posts)for(let i=0;i<posts.length;i+=4){
    const at=posts[i]*8+7;
    if(at<pose.motion.length){head[at]=-1;motions.mark(at,1);}
   }
   head[0]=pose.stats.tick;head[1]=oldTick;head[2]=oldBodies;
   head[3]=data.stats.behind;head[4]=data.stats.peak;
   head[5]=data.stats.awake;head[6]=data.stats.bodies;head[7]=data.patches.length;
   motions.mark(0,8);motions.upload();
  }
 }
}
// Sample only the space between room steps. With a busy GPU or a
// low refresh-rate display the normal game update is the whole cost.
if(typeof on==='function')on('frame',(now,dt)=>{
 const elapsed=refresh.interval(now,dt);
 if(!elapsed||!visible||!s.ready||s.syncing||s.loading||s.entering||s.replay||film.active||
    s.pendingReset||s.playing||s.slow||lead.check||!cityGame()||!s.moving)return;
 const current=intermediate||visible;
 const next=pending[0];
 refresh.rockets=0;
 let n=0;
 const curve=progress.separate?progress:exposure;
 if(curve.moving)n=refresh.continue(elapsed,poses,current,curve);
 else if(!intermediate&&next&&(!next.due||next.due<=goal)){
  n=refresh.lead(elapsed,poses,visible,next,s.zombies?s.rounds:rounds);
 }
 if(n){
  // A display can advance between two game steps. Cull against
  // this exact pose, even for fast pieces crossing the whole view.
  inlay.fit(refresh.frames);
  refresh.rows.upload(pointer.touch);
  publishLoads(refresh.frames);
  if(lightBank.cityFxWeather[0]>.001&&beams.publish(refresh.frames,s.finishes))beams.upload(paints,gpu);
 }
 if(n||refresh.rockets){
  if(s.refit)s.refit(refresh.frames,refresh.flight,refresh.rockets,rounds);
  if(s.tailpipe)s.tailpipe(refresh.frames,refresh.flight,refresh.rockets,rounds);
 }
});
function queue(a,hint=false,cover){
 if(a.v!==s.game||!s.delivery.take(a,hint,!!s.zombies,cover))return;
 logStrike(a);
 if(a.tool===0&&a.owner===s.owner)bookRocket(a);
 head.accept(a,s.owner);
 edits.push({tick:a.tick,issued:a.issued||0,owner:a.owner,seed:a.seed,tool:a.tool,x:a.x,y:a.y,z:a.z,dx:a.dx,dy:a.dy,dz:a.dz,
  ox:a.ox,oy:a.oy,oz:a.oz,mat:a.mat,alt:a.alt});
}
export function step(t,dt){
 scenery(s.game);called();
 if(!firstBoot()){
  s.readOnEntry=true;
  if(sketched())finish();
  return;
 }
 refresh.turn();
 gravelChanged=false;bedChanged=false;
 if(s.entering)s.entering=s.curtain.wait(sketched(),Date.now());
 else if(s.ready)finish();
 if(pointer.touch&&s.ready&&!s.entering)stood(Date.now());
 // A public landing page is not a player yet. Leave the immutable
 // history in the room until this page actually chooses to play.
 const browsing=s.lobby?.menu&&!s.opted&&!s.admitted&&cityGame();
 if(browsing&&s.ready&&!pending.length&&!inFlight&&!s.pendingReset&&s.nextGame===s.game){
  s.readOnEntry=true;return;
 }
 const switching=s.nextGame!==s.game&&!film.active;
 if(switching){s.delivery.clear();switchWorld();if(!worker){s.readOnEntry=true;return;}}
 const stream=switching||s.readOnEntry?having("strike"):changed("strike");
 s.readOnEntry=false;
 for(const e of stream){
  const a=e.strike;
  if(!a)continue;
  if(a.v===s.game&&cityGame()&&a.tool===250&&a.tick>=(s.resultTick||0))settle(s,a);
  queue(a,false,s.zombies&&(a.tool===70&&a.mat>=3||a.tool===71)?e['outbreak/cover']:undefined);
  if(a.v===s.game&&cityGame()){
   if(s.delivery.observed)s.delivery.observed(e,a);
   else s.delivery.confirmedRows?.add(e);
  }
 }
 // Never reopen a step to take a delayed copy from an older seat.
 readStunt(queue,Math.max(goal,last,lead.booked,flightBuffer.through));
 if(cityGame()&&!switching&&!s.pendingReset&&(s.delivery.out.size||s.missingPost||s.company||s.delivery.sharedUntil>Date.now())){
  const missed=s.delivery.missed;
  s.delivery.recover(Date.now(),Math.floor(time.now*60),s.missingPost,()=>having("strike"),queue,
   postStrike,!!s.company,strike=>spawn({strike,ends:time.now+3}));
  if(s.delivery.missed>missed)say("Action lost   ·   Check your connection");
 }
 if(s.pendingReset&&retryReset(s,Date.now(),()=>having("strike"),queue,strike=>spawn({strike})))say("Still connected to the last run");
 let waitForFront=false;
 if(lead.shadow&&!lead.check){
  if(s.slow||film.active||s.replay||s.syncing||lead.coast&&(lead.invalid||edits.length))cancelLead();
  else if(edits.length){
   if(lead.test(worker,edits))edits.length=0;
   else if(lead.follows(edits)){
    if(lead.booked>goal)waitForFront=true;
    else{worker.postMessage({generation,chart:0});lead.clear();}
   }else cancelLead();
  }
 }
 const skip=film.active&&s.replay;
 if(!film.active&&s.replay&&!s.syncing)film.start();
 s.replay=false;
 exposure.since+=dt;
 const wasFilm=film.active;
 progress.since+=dt;
 const advance=wasFilm||pending.length>0||exposure.moving||preview||progress.moving;
 if(advance)beginExposure();
 if(film.active)film.step(dt,geometry,read,skip||edits.some(a=>a.tool===250));
 while(pending.length&&!film.active){
  if(pending[0].due>goal||lead.check&&pending[0].tick>=lead.check.tick)break;
  const data=pending.shift();busy=data.busy;
  if(data.inboxAt)data.applyAt=Date.now();
  if(data.due){
   data.stats.behind=Math.max(0,goal-data.tick);
   data.stats.peak=lead.peak=Math.max(lead.peak,data.stats.behind);
   head.reply(data);
  }
  lead.present(data);
  if(lead.coast&&data.tick>=lead.coast.end)cancelLead();
  if(lead.on&&!lead.coast&&!lead.check&&data.tick>lead.fire+38&&data.tick<goal-7&&lead.booked<=goal){
   worker.postMessage({generation,chart:0});lead.clear();
  }
  if(data.caught||data.resetTick>s.resetTick){s.syncing=false;s.join=null;}
  if(data.caught){
   s.effects.length=0;s.flashReset++;s.kick=0;s.shake=0;
  }
  s.liveStats=data.stats;
  readWater(data);
  // A street that was broken when the page met it is laid anew, once, as
  // it stands whole.
  const fresh=!!data.boot&&(!s.ready||!whole&&!data.stats.removed&&!data.stats.chunks||!sameStreet(s.addresses,data.addresses));
  if(data.boot&&!fresh)restore(data);
  film.append(data,pages);
  if(first||data.resetTick>s.resetTick){
   // Catching the crew is not a request to put the late player back
   // at spawn or strip the tool they just selected.
   const joining=!first&&data.caught&&s.resetTick<0;
   first=false;s.resetTick=data.resetTick;s.loading=false;
   if(s.pendingReset)confirmReset(s,data.resetTick,()=>having("strike"),t=>destroy(t));
   if(!joining&&!keepPlace){s.respawn=true;s.map=0;}
   keepPlace=false;
   s.flashReset++;
   s.effects.length=0;s.wait=0;s.recoil=0;s.kick=0;
  }
  if(data.boot){retryCityAt=0;s.bootRetries=0;}
  if(fresh){
   whole=!data.stats.removed&&!data.stats.chunks;
   opening.clear();for(const p of data.patches)if(p.data){p.opens=true;opening.set(p.id,p);}
   beams.reset();loads.reset();s.addresses=data.addresses||null;exchange.reset(s.addresses);
   resetLight();grid.clear();
   // Any body's row can be read before that body is first written.
   for(const t of [refresh.rows,motions]){t.mark(t.data.length-1,1);t.upload();}
   // A whole tower can change tables in one packet. Extending a GPU
   // binding during that packet can leave its old length visible for
   // one draw, after the standing rows have already been retired.
   // Establish capacity with one empty row before the first upload.
   // Neither the active row count nor the CPU staging pages grow here.
   looseBound=0;prepareLoose(0);
   for(const b of arena.blocks)if(b.view?.at)destroy(b.view);
   // Miami's extra intact towers trade space with the loose reserve.
   // Leave the total address space and every other map unchanged.
   const extra=s.game===102?524288:0;
   arena=new District(standing,standingLimit+extra,released,looseLimit,showBlock,maxLoose-extra);
   inlay.reset();travel.clear();leaves=new Arena(branches,leafLimit,4);glass=new Arena(crystal,initialPanes,4,paneLimit);pages.clear();
   s.parts.clear();
   // Only a fresh world needs a first paint. Rebuilding the street or
   // restoring another player's history must not restart this page's wait.
   if(!s.ready){s.curtain.start(Date.now());s.entering=true;}
   s.ready=true;
  }
  // The worker only counts steps in which the simulation was
  // advancing. This excludes a long quiet spell before the next shot.
  if(data.boot||data.caught)s.advanced=0;
  else s.advanced+=Math.max(0,data.stats.tick-(s.stats.tick||0));
  s.moving=busy;
  geometry(data);
  arena.arrange();
  if(data.boot){for(const table of [arena,glass,leaves,inlay.shield])table.close();inlay.turned=true;}
  if(fresh)arena.fresh=true;
  read(data);s.effects.push(...data.effects);
  shownShots(data);
  if(s.story)storyPacket(s,data);
  if(s.boostShot&&!data.caught&&!data.boot)boostImpact(s,data.effects);
  const a=t.stage,b=data.stats;
  a.removed=b.removed;a.fallen=b.chunks;a.pieces=b.bodies;a.events=b.events;a.awake=b.awake;
  a.burning=b.fire;a.voxels=b.standing;a.kg=b.kg;a.litres=b.water;a.spray=b.streams;a.fragments=b.fragments;a.balance=b.diff;a.lag=b.behind;a.peak=b.peak;a.tick=b.tick;
 }
 inlay.step(pages,arena);
 // All edits, frees and newly fitted surfaces for this step have arrived.
 // Resolve transient shortages before computing the draw ranges.
 if(arena.overflow&&arena.loose.retry)arena.retry?.();
 if(glass.overflow)glass.retry?.();
 if(leaves.overflow)leaves.retry?.();
 if(arena.dirty&&arena.loose.count>looseBound*.8&&looseBound<maxLoose)prepareLoose(arena.loose.count);
 if(arena.dirty||leaves.dirty)sceneSize(arena.loose.count,leaves.count);
 const missing=(arena.overflow?4:0)|(glass.overflow?8:0)|(leaves.overflow?16:0);
 if(t.stage.errors!==+!!missing)t.stage.errors=+!!missing;
 if(missing)healthFault(missing);
 const split=arena.range!==shutter[4]||arena.base!==shutter[5]||inlay.shield.count!==shutter[6];
 if(split){shutter[4]=arena.range;shutter[5]=arena.base;shutter[6]=inlay.shield.count;}
 if(advance)paint(dt,wasFilm);
 else{
  if(refresh.used)refresh.publish(poseWords,0,refresh.used);
  if(split)gpu.writeBuffer(shutter,4,4);
 }
 s.tracking=!!(trail&&s.moving&&s.stats.bodies);
 // Leave room for peers on the network before closing a step. Local
 // sparks, the firing mechanism and the sight still react immediately.
 const company=visitors();
 const clock=Math.floor(time.now*60);
 const agreedTick=agreed(clock,company,lived.tick);
 goal=Math.max(clockFloor,agreedTick);
 clockFloor=goal;
 allowedThrough(goal,lived.tick);
 // A quiet street can have no recent physics packet. The display
 // still knows how far this crew's agreed turn is behind the clock.
 s.crewWait=company?clock-goal:0;
 // The room history can be delivered before the local player exists.
 // Make the visit decision once, with an assigned player and clock.
 const entering=!arrived&&cityGame()&&s.ready&&edits.length>0;
 if(!browsing&&entering&&me&&goal>0){
  arrived=true;
  const start=s.zombies?null:freshVisit(edits,goal,company,Math.floor(Date.now()*.001));
  s.arrival={crew:company,count:edits.length,fresh:!!start};
  if(start){
   spawn({strike:{...start,v:s.game}});
   edits.length=0;edits.push(start);
  }
 }
 // Under sustained load a second queued batch delays new input by a
 // complete physics packet. The response handler refills the worker.
 refill();
 const depth=permit||head.debt>24&&!company&&!s.syncing?1:2;
 if(!browsing&&!waitForFront&&!lead.check&&(!entering||arrived)&&inFlight<depth&&!film.active&&s.ready){
  const solo=!lead.shadow&&!company&&cityGame()&&!s.syncing&&!s.loading&&!s.slow&&!s.pendingReset&&!entering&&head.debt<=4;
  const target=flightBuffer.target(goal,clock,edits,solo,s.delivery);
  // The frame loop and the worker reply share the same allowance.
  // A very fast page must not add more crew forecasts than the
  // display can queue. Fresh input always takes the next free slot.
  const roomLeft=!lead.on||!lead.crew||pending.length+inFlight<64||lead.booked<=goal;
  // A busy solver may reply short of the requested turn. If the
  // room holds there, no newer goal comes along to finish that job.
  // Resume only the still agreed part, with no other job in flight.
  const unfinished=target===last&&last===agreedTick&&!inFlight&&!pending.length&&head.debt>0&&
   company&&sharedTurns(s.game)&&!s.zombies&&!s.slow&&!s.syncing&&!s.loading&&!s.entering&&
   !s.pendingReset&&!lead.shadow&&!lead.on&&!s.delivery.receipts.lost.size;
  if(edits.length||busy&&(target>last||unfinished)&&roomLeft&&lead.needs(target)){
   const first=flightBuffer.next(goal,target,last);
   request(first);
   if(first<target&&last===first&&inFlight<depth)request(Math.min(target,first+flightBuffer.step));
  }
 }
 if(bedChanged){
  const n=screeCount();
  shelves.lay(deposits.last,n);shelves.upload();
  deposits.attach(shelves);
 }
 const written=arena.dirty||leaves.dirty,relit=lightTake();
 const awake=!!(s.stats.awake||s.playing);
 const moved=advance&&relight.moved(s.bounds,poses,written||wasAwake&&!awake||s.playing);
 wasAwake=awake;
 const lamps=lightBank.cityFxWeather[0]>.001;
 const aimed=lamps&&beams.publish(poses,s.finishes);
 if(aimed){
  beams.upload(paints,gpu);
 }
 publishLoads(poses);
 const signal=lampsAt(s.status?.alarms,s.playing&&Number.isFinite(s.streetTick)?s.streetTick:time.now*60,paints,alarmStart);
 if(signal)gpu.writeBuffer(paints,alarmStart,4);
 silverUpdate(dt,paints,written||moved||relit||signal>1);
 observeMaps(dt,written,moved,glass.dirty,gravelChanged,bedChanged,relit||signal>1);
 choosePanes(glass,refresh.frames,arena.fixed);
 const lightWorld=s.ready||!pointer.touch;
 if(lightWorld&&s.curtain.open&&refreshField(dt,solidCount(),arena.dirty,moved,relit,lightBank.cityFxWeather[17])&&s.bounds?.length>4){
  const end=s.bounds.length*4;
  refresh.rows.put(poseWords,0,cacheBase,end);
 }
 illuminate(beams,lamps,aimed||relit||emitting());
 if(advance||arena.dirty)arena.fit(t,s.bounds,grid);
 inlay.fit(refresh.frames);
 canopy.update(leaves);
 if(!arena.fresh)arena.recover();
 arena.fresh=false;
 if(glass.dirty&&publishPanes)publishPanes(glass,false);
 arena.upload();glass.upload();leaves.upload();canopy.tells(branches);refresh.rows.upload(pointer.touch);
 // Before the first packet the grid is empty (or still the previous
 // map's). A reset there would build and transfer both lighting tables
 // just to throw them away when the real street arrives.
 if(lightWorld)lightUpdate(grid.parts,keeper);
 const glazed=panes!==glass.count;panes=glass.count;
 if((arena.news.length||glazed)&&publishCells)publishCells();
 if(t.stage.count!==arena.count)t.stage.count=arena.count;
 const draw=arena.loose?.count||0;
 if(t.slab.draw!==draw){t.slab.draw=draw;t.slab.facets=draw*3;}
}
export const shader=`
var<storage,read> cityFxSolids:array<vec4u>;
var<storage,read> cityFxLoose:array<vec4u>;
var<storage,read> cityFxForms:array<vec4f>;
var<storage,read> cityFxEnclosed:array<vec4u>;
var<storage,read> cityFxFrames:array<mat4x4f>;
var<storage,read> cityFxPaint:array<vec4f>;
var<storage,read> cityFxShutter:array<vec4f>;
var<storage,read> cityFxVelocity:array<vec4f>;
// All passes, including indirect light and air obstruction, unpack
// the same half-open world interval. Scale after adding the integer
// length so a fine edge and its full-size neighbour meet exactly.
fn castLayer(w:u32)->bool{return (w&0x800000ffu)==0x80000086u;}
// Use the unrotated coordinate at the hit. The two sides on the
// boundary belong to the outermost cell, including the upper end.
fn barMetal(p:vec3f,mat:u32,word:vec4u)->u32{
 if(!castLayer(word.w)){return mat;}
 let side=(word.w>>30u)&1u;
 let edges=word[side*2u];
 let x=p[side*2u]*80.;
 let start=f32(edges&65535u)-32768.;
 let size=(edges>>16u)-(edges&65535u);
 let cell=u32(clamp(floor(x-start),0.,f32(size-1u)));
 let code=(word.w>>21u)&511u;
 let bar=select((cell*25u+code)%492u<25u,cell%31u==code-492u,code>=492u);
 return select(6u,11u,bar);
}
fn blockerSpan(i:u32)->vec4u{
 let tail=u32(cityFxShutter[1].x);
 if(i<tail){
  let base=u32(cityFxShutter[1].y);
  var raw:vec4u;
  if(i<base){raw=cityFxSolids[i];}else{raw=cityFxLoose[i-base];}
  // Its exact source samples are already in cityFxEnclosed.
  if(castLayer(raw.w)){return vec4u(0u);}
  return raw;
 }
 return cityFxEnclosed[i-tail];
}
fn gridEnds(pair:vec3u)->mat2x3f{
 if(pair.y<1073741824u){
  let lo=vec3f(pair&vec3u(524287u,131071u,524287u))-vec3f(262144.,65536.,262144.);
  let hi=lo+(vec3f(pair>>vec3u(19u,17u,19u))+1.);
  return mat2x3f(lo*.0015625,hi*.0015625);
 }
 return mat2x3f((vec3f(pair&vec3u(65535u))-32768.)*.0125,(vec3f(pair>>vec3u(16u))-32768.)*.0125);
}
struct BlockCorner{at:vec3f,n:vec3f,local:vec3f,axis:u32,mat:u32}
fn solidFace(words:vec4u,index:u32)->BlockCorner{
 let id=(words.w>>8u)&8191u;
 if(id>0u){return faceAt(words,index,cityFxFrames[id],true);}
 return standingFace(words,index);
}
// No pose is read: what calls this alone changes with the table only.
fn standingFace(words:vec4u,index:u32)->BlockCorner{
 return faceAt(words,index,mat4x4f(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.),false);
}
// A view from under the street looks up past it. Ground it would see
// only from beneath hides the city, so it stands in no such view.
fn underFoot(words:vec4u,eye:f32)->bool{
 return eye<0.&&(words.w&0x1fff00u)==0u&&gridEnds(words.xyz)[1].y<.16;
}
// Two trunk ends, in the wood's own coordinates. Their positions are
// snapped before projection so either side of a joint produces the
// same point, even under a moving body's transform. Narrow cut pieces
// keep their actual broken planes instead of growing another trunk.
fn coastPalmEnds(lo:vec3f,hi:vec3f,key:u32)->mat2x4f{
 let a=round(lo*640.)*.125;let b=round(hi*640.)*.125;
 let r=.5*(min(b.x-a.x,b.z-a.z)-f32((key>>2u)&7u));
 let lap=round(.21*r);
 let foot=b.y==15.&&a.y==12.;
 let y0=select(select(a.y+lap,14.,a.y==12.),12.,foot);
 let y1=select(b.y-lap,14.,foot);
 if(y1<=y0||r<8.||fract(r)!=0.||max(b.x-a.x,b.z-a.z)>2.*r+7.){
  return mat2x4f();
 }
 let neg=(vec2u(key)&vec2u(1u,2u))!=vec2u(0u);
 let start=select(a.xz+r,b.xz-r,neg);
 let end=select(b.xz-r,a.xz+r,neg);
 // Continuous basal flare and a finer shaft. Evaluate the curve
 // at both ends, in metres from the root of the unbroken tree.
 let h=5.5+.75*f32((key>>5u)&7u);
 let y=vec2f(y0,y1)*.0125;
 let t=min(vec2f(1.),(y+.095)/h);
 let u2=(1.-t)*(1.-t);let u4=u2*u2;
 let radius=max(vec2f(.0985),(.76+.018*h)*(.148-.048*t+.086*u4*u4*u2)-.0065);
 if(max(radius.x,radius.y)>r*.0125){return mat2x4f();}
 return mat2x4f(vec4f(start.x*.0125,y.x,start.y*.0125,radius.x),
                 vec4f(end.x*.0125,y.y,end.y*.0125,radius.y));
}
// Burn 63 is reserved. The five remaining bits identify a pitch, or
// a half-metre band of canvas. Body transforms never enter this frame.
fn clothTag(w:u32)->u32{
 if((w&0x07e00080u)!=0x07e00000u){return 0u;}
 let m=w&127u;
 let tag=w>>27u;
 // Slot zero keeps a matching dye on flat cushions and sewn hems.
 return select(0u,select(tag,32u,tag==0u),m==35u||m==38u||m==39u||m==46u||m==62u);
}
fn clothProfile(w:u32)->u32{
 let tag=clothTag(w);
 return select(tag,0u,tag==29u||tag==32u);
}
fn beachPole(mid:vec3f,key:u32)->vec3f{
 if(mid.x>100.){return vec3f(132.775,.725,select(102.,110.,mid.z>106.));}
 let band=vec2f(f32((key-4u)%5u),f32((key-4u)/5u))-2.;
 let pole=(round(mid.xz*2.)-band)*.5;
 return vec3f(pole.x,.15,pole.y);
}
fn clothNormal(lo:vec3f,hi:vec3f,key:u32,at:vec3f)->vec3f{
 if(key>=30u){
  return normalize(vec3f(0.,hi.z-lo.z,select(.025,-.025,key==31u)));
 }
 if(key<4u){
  let rise=max(0.,hi.y-lo.y-select(.025,.075,key==3u));
  return normalize(vec3f(select(rise,-rise,key==2u),hi.x-lo.x,0.));
 }
 let v=at.xz-beachPole((lo+hi)*.5,key).xz;
 return normalize(vec3f(.35*v.x,max(.045,length(v)),.35*v.y));
}
fn beachCloth(p:vec3f,lo:vec3f,hi:vec3f,key:u32)->vec3f{
 let upper=p.y==hi.y;
 if(key>=30u){
  // The valance meets the sloping top but keeps its lower hem level.
  let high=(p.z==hi.z)==(key==31u);
  let drop=select(0.,min(.025,hi.y-lo.y),!high);
  let foot=select(hi.y-.0125-drop,lo.y,hi.y-lo.y>.125);
  return vec3f(p.x,round(max(lo.y,select(foot,hi.y-drop,upper))*640.)*.0015625,p.z);
 }
 if(key<4u){
  let gauge=min(hi.y-lo.y,select(.025,.075,key==3u));
  let high=(p.x==hi.x)==(key==2u);
  let y=select(select(lo.y,lo.y+gauge,upper),select(hi.y-gauge,hi.y,upper),high);
  return vec3f(p.x,round(y*640.)*.0015625,p.z);
 }
 let pole=beachPole((lo+hi)*.5,key);
 let v=p.xz-pole.xz;
 // Only an intact corner can belong to the rolled edge.
 let far=abs(v)+.125;
 let edge=dot(far,far)>1.5625&&all(abs(round(v*4.)-v*4.)<vec2f(.001));
 let r=max(.0001,length(v));
 let scale=select(1.,1.25/r,edge);
 let a=abs(v);
 let fold=min(min(a.x,a.y),abs(a.x-a.y)*.707107);
 let top=pole.y+2.5375-(.35*r+.086*fold)*scale;
 let bottom=select(top-select(.03125,.1075,edge),pole.y+2.375,r<.251);
 let y=select(bottom,top,upper);
 let point=round((pole.xz+v*scale)*640.)*.0015625;
 // A horizontal cut keeps its new limits. Only an original
 // nine-cell thickness spans all the way to its folded corners.
 let pad=select(0.,.1,abs(hi.y-lo.y-.1125)<.0001);
 return vec3f(point.x,clamp(round(y*80.)*.0125,lo.y-pad,hi.y+pad),point.y);
}
fn faceAt(words:vec4u,index:u32,pose:mat4x4f,posed:bool)->BlockCorner{
 let ends=gridEnds(words.xyz);let lo=ends[0];let hi=ends[1];
 let ax=index/6u;
 let uv=array<u32,6>(0u,1u,2u,2u,1u,3u)[index%6u];
 let basis=array<vec3f,3>(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
 let un=basis[ax];let ua=basis[(ax+1u)%3u];let ub=basis[(ax+2u)%3u];
 // The long faces of a pressed stair rail follow the pitch of the
 // tread. Its front and back keep their exact stepped cut boundaries.
 let profile=words.w&0xffe000ffu;
 let rising=profile==0xa7e0001du;
 let iron=rising||profile==0xc7e0001du;
 var normal=un;var center=(lo+hi)*.5;
 let cloth=clothProfile(words.w);
 if(cloth!=0u&&ax==1u){normal=clothNormal(lo,hi,cloth,center);}
 if(iron&&ax==1u){
  let rise=max(0.,(hi.y-lo.y)-(hi.z-lo.z));
  normal=normalize(vec3f(select(rise,-rise,rising),hi.x-lo.x,0.));
 }
 if(posed){
  normal=(pose*vec4f(normal,0.)).xyz;center=(pose*vec4f(center,1.)).xyz;
 }
 let toward=select(camera.at-center,-camera.forward,camera.fov==0.);
 let sign=select(0.,1.,dot(toward,normal)>0.);
 let u=un*sign+ua*f32(uv&1u)+ub*f32(uv>>1u);
 // Adjacent faces must share the exact endpoint. Reconstructing hi
 // as lo + (hi - lo) can round a shared edge differently on each side.
 var p=select(lo,hi,u>vec3f(.5));
 if(cloth!=0u){p=beachCloth(p,lo,hi,cloth);}
 if(iron){
  let gauge=min(hi.z-lo.z,hi.y-lo.y);
  let high=(u.x>.5)==rising;
  let y=select(select(lo.y,lo.y+gauge,u.y>.5),select(hi.y-gauge,hi.y,u.y>.5),high);
  // Gauge is measured across Z. Snap back to the cut grid so the
  // two differently oriented faces use identical bits at the weld.
  p.y=round(y*640.)*.0015625;
 }
 let m=words.w&127u;
 // The uncut bronze cap above the revolving door consists of pressed
 // strips. Project just their front endpoints onto the shared radius.
 // A cut with a different span retains its exact broken edge.
 if((words.w&0xffe000ffu)==0xe0000037u&&u.z>.5&&abs(hi.x-lo.x-.0625)<.0001){
  let station=(lo.x+hi.x)*.5+.1;
  let radius=1.125;
  let depth=sqrt(max(0.,radius*radius-station*station));
  let lip=round((hi.z+8.4)*80.)-round(depth*80.);
  if(abs(station)<radius&&abs(lo.z+8.4)<.0001&&lip>=0.&&lip<=4.){
   let dx=p.x+.1;
   p.z=sqrt(max(0.,radius*radius-dx*dx))+.0125*lip-8.4;
  }
 }
 if((words.w&128u)!=0u&&(words.w>>31u)==0u&&m!=7u&&m!=25u&&m!=26u){
  if(m==15u){
   let key=words.w>>21u;
   let a=(key>>8u)&3u;
   if(a==3u){
    // The two sides form a half cylinder between common tangent
    // lines. The third face closes the end. Use this same envelope
    // in direct light, shadow, reflections and a severed tree.
    let rings=coastPalmEnds(lo,hi,key);
    if(rings[0].w>0.){
     let cap=ax==1u;
     let top=select(uv>1u,sign>.5,cap);
     let ring=rings[u32(top)];
     let parallel=camera.fov==0.;
     var eye=select(camera.at,-camera.forward,parallel);
     if(posed){eye=(vec4f(select(eye-pose[3].xyz,eye,parallel),0.)*pose).xyz;}
     let aim=select(eye.xz-ring.xz,eye.xz,parallel);
     let d2=dot(aim,aim);
     let front=select(vec2f(1.,0.),aim*inverseSqrt(max(1.e-12,d2)),d2>1.e-12);
     let crosswise=vec2f(-front.y,front.x);
     var side=f32(uv&1u)-select(0.,1.,ax==0u);
     if(cap){side=select(0.,select(-1.,1.,uv==3u),uv==0u||uv==3u);}
     let depth=select(1.-abs(side),-1.,cap&&uv==2u);
     let radial=front*depth+crosswise*side;
     p=ring.xyz+vec3f(radial.x,0.,radial.y)*ring.w;
     let lean=rings[1].xyz-rings[0].xyz;
     let lid=select(0.,(sign-.5)*.96,cap);
     normal=normalize(vec3f(radial.x,lid-dot(lean.xz,radial)/lean.y,radial.y));
     if(posed){normal=(pose*vec4f(normal,0.)).xyz;}
     normal*=sign*2.-1.;
    }
   }else{
    // Shear each cuttable length of wood along its actual centreline.
    // Restrict the shear to the remaining section after a cut. Choose
    // the visible side in that skewed basis so no back face is exposed.
    let branch=basis[a];
    let offset=(basis[(a+1u)%3u]*(f32(key&15u)-8.)+basis[(a+2u)%3u]*(f32((key>>4u)&15u)-8.))*.0125;
    // Preserve two cells of depth at shallow forks. Their parent and
    // child can meet at a single horizontal plane on the cut grid.
    let rim=vec3f(.0125,.025,.0125);
    let shift=clamp(offset,min(lo-hi+rim,vec3f(0.)),max(hi-lo-rim,vec3f(0.)));
    let remaining=hi-lo-abs(shift);
    let radius=.5*select(remaining.x,remaining.z,a==0u);
    let trim=clamp(radius*select(.79,.21,a==1u)-.00575,.0,max(.0,.5*remaining[a]-.008));
    let slope=shift/(remaining[a]-trim*2.);
    var side=un-branch*slope[ax];
    if(posed){side=(pose*vec4f(side,0.)).xyz;}
    let face=select(0.,1.,dot(toward,side)>0.);
    let coord=un*face+ua*f32(uv&1u)+ub*f32(uv>>1u);
    p=select(lo,hi,coord>vec3f(.5))+shift*(coord[a]-.5)-abs(shift)*(coord-.5);
    p+=branch*((1.-2.*coord[a])*trim);
    let radial=(coord*2.-1.)*(1.-branch);
    let end=select(0.,(face*2.-1.)*.52,a==ax);
    normal=normalize(radial+branch*(end-dot(slope,radial)));
    if(posed){normal=(pose*vec4f(normal,0.)).xyz;}
    normal*=sign*2.-1.;
   }
  }else{
   // An end dome folds the axial faces into its two curved shoulders.
   // A view along the tracks sees both halves at once. Choosing one
   // by the box centre exposes a stack of interior discs on the far side.
   if(((words.w>>21u)&1023u)==925u&&ax!=1u&&lo.z< -29.126&&hi.z> -29.124){
    p=vec3f(select(lo.x,hi.x,(uv&1u)!=0u),select(lo.y,hi.y,uv>1u),select(lo.z,hi.z,ax==0u));
   }
   p=laminateAt(p,lo,hi,words.w>>21u,words.w&127u);
  }
 }
 var pt=p;
 if(posed){pt=(pose*vec4f(p,1.)).xyz;}
 return BlockCorner(pt,normal*(sign*2.-1.),p,ax,words.w&127u);
}
// Linear reflectance of the pier's mill-finished skin. The enamel
// backing of the station sign and the folded cap are different stock.
// The reflected street and the main view use the same base colours.
fn pierSkin(finish:u32)->vec3f{
 return select(select(vec3f(.354,.415,.469),vec3f(.311,.351,.382),finish==7u),
  vec3f(.532,.557,.553),finish==5u);
}
// The sky and the sun on a face of a plain look (mobile sketch & mirrors).
// Analytic trilight hemisphere + warm indirect bounce keeps shaded faces
// sculpted instead of flat grey, with zero extra texture fetches.
fn plainLight(n:vec3f,sunned:f32)->vec3f{
 let ndl=dot(n,cityFxSun.xyz);
 let sun=sunned*sunlightPower()*max(0.,ndl);
 let skyUp=clamp(n.y*.5+.5,0.,1.);
 let clearHemi=mix(vec3f(.22,.185,.155),vec3f(.31,.44,.64),skyUp);
 let cloudHemi=mix(vec3f(.34,.36,.39),vec3f(.56,.61,.66),skyUp);
 let bounce=vec3f(.125,.098,.072)*max(0.,-ndl)*(1.-cloudCover()*.7);
 let day=mix(clearHemi,cloudHemi,cloudCover())+bounce+sun*vec3f(1.78,1.53,1.26);
 let night=vec3f(.042,.068,.128)*(.62+.38*skyUp)+sun*vec3f(.07,.105,.18);
 return mix(day,night,nightfall());
}
// The plain look of any stock but the skyline's towers (stone.js).
fn stockRadiance(at:vec3f,base:vec3f,m:u32,marks:u32,gain:vec3f)->vec3f{
 var rgb=cityFxPaint[m].rgb*gain;
 if(m==4u){rgb*=.631;}
 let finish=(marks>>8u)&7u;
 if((marks&4096u)==0u&&((m==34u&&finish>=5u)||(m==54u&&finish==7u))){rgb=pierSkin(finish)*gain;}
 if(at.y<.3){rgb*=.73;}
 if(m==18u||m==50u||m==52u||m==53u){
  if((marks&4096u)==0u&&((marks>>8u)&7u)>=5u){rgb=signalColour(m,marks,base.y);}
  else if((marks&2048u)==0u&&linePower(at)){rgb=cityFxPaint[m].rgb*mix(.684,3.,nightfall());}
 }
 if((marks&6144u)==4096u&&(marks&1024u)==0u&&(m==23u||m==50u||m==52u)){
  rgb+=parkedLight(marks&31u,(marks>>5u)&31u);
 }else if((marks&6144u)==6144u&&(marks&1055u)==11u&&m==52u){
  rgb+=vec3f(1.74,.024,.009)*stopPower((marks>>5u)&31u);
 }
 return rgb;
}
`+stoneTools;
