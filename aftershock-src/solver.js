import {roundMap} from './games/rounds.js';
import {calculateCuts,cutDelivery} from './solid/dispatch.js';
import {transferCuts} from './solid/sliceBank.js';
import {receiveForecast} from './solid/forecast.js';
// The Spawn adapter, the same in each of the city's threads. Only this
// module selects a game and owns the transport. Old replies cannot touch a newly selected world.
import {dispatchCut,useCut} from './solid/fuse.js';
import {session} from './solid/session.js';
import {survivalMap} from './outbreak/destruction.js';
import {HitHistory} from './solid/parcels.js';
import {Outbox} from './solid/wire.js';
import {stepped} from './solid/spent.js';
let advance,generation,request=0,pending=null;
let ahead=0,laterJob=null,offsetMin;
function later(q,values){
 if(laterJob)return false;
 laterJob=q;
 postMessage({forecast:--ahead,generation,jobs:true,extra:true,withWear:true,point:q.point,radius:q.radius,seed:q.seed,
  parts:q.parts,tags:q.tags,resistance:q.resistance,values},[values.buffer]);
 return true;
}
function forecast(q){
 if(pending)return false;
 const job=dispatchCut(q,++request,generation,true);
 if(!job)return false;
 pending=q;
 postMessage(job,[job.values.buffer]);
 return true;
}
let serial=0,complete=null;
function sendCuts(input,receive){
 if(shadow){receive(calculateCuts(input));return true;}
 complete=receive;
 try{
  postMessage({parcel:++serial,generation,input},transferCuts(input));
  return true;
 }catch{complete=null;return false;}
}
function receive(data){
 if(data.chart!==undefined){advance?.chart(data.chart,data.span);return;}
 if(data.air){
  const flight=advance?.join(data.air);
  const rows=flight?.partial?flight.rows:flight;
  postMessage({jobs:true,skyline:true,generation,rows,partial:!!flight?.partial});return;
 }
 if(data.parcel){
  if(data.parcel===serial&&complete){
   const report=complete;complete=null;report(data.result);
  }
  return;
 }
 if(data.forecast){
  if(data.forecast===ahead&&laterJob&&data.generation===generation){
   receiveForecast(laterJob,data.result);if(!data.partial)laterJob=null;return;
  }
  if(pending&&data.forecast===request&&data.generation===generation){
   useCut(pending,data.result);pending=null;
  }
  return;
 }
 if(advance&&generation===(data.generation||0)){
  if(data.crew!==undefined)advance.crew=advance.teamCity||data.crew;
  // This bound belongs only to this synchronous worker job. Never
  // borrow a previous request for a standby promotion or a solo credit.
  offsetMin=data.askedAt>0?data.askedAt-Date.now():undefined;
  try{advance(data.tick,data.actions,data.permit,data.more,data.stop);}
  finally{offsetMin=undefined;}
 }
}
// Load the city worker's solver as part of its module graph. In
// particular, an isolated worker does not need another script URL
// after it has received its first room message.
let shadow=false,observed=null;
function standby(ask){
 // Start with exactly the same command log. Each following message
 // names one frame actually presented. A silent solver may never
 // cross that frame, even if a later clock request is already queued.
 let tick=ask.start,count=0;
 const commands=ask.actions?ask.actions.slice():ask.extra||[];
 if(ask.resetTick>=0)commands.unshift({tool:250,tick:ask.resetTick});
 do{
  advance(tick,count?[]:commands);
  if(!observed)break;
 }while(observed.tick<tick&&++count<512);
 const q=observed;
 if(ask.actions||ask.checkpoint||!q||q.tick!==tick||q.status?.block?.seed!==ask.seed||
   q.status?.block?.tick!==tick-ask.fire){
  postMessage({jobs:true,standby:true,generation,checkpoint:!!ask.checkpoint,tick:q?.tick,
    good:q?.tick===tick&&q?.status?.block?.seed===ask.seed&&q?.status?.block?.tick===tick-ask.fire});
 }
 observed=null;
}
// A thread says which places it can build and holds the code of no others:
// kiln.js Meridian, kilns/bay.js Riptide, kilns/ship.js Capsize, kilns/maps.js the
// community's. stage.js asks for the one whose place the room is. A thread
// handed a place it does not know builds its first.
export const solver=(games,lesson=null)=>e=>{
 const data=e.data;
 if(data.standDown){
  advance=pending=laterJob=complete=observed=null;shadow=false;return;
 }
 if(!data.boot){
  if(shadow&&generation===(data.generation||0)){
   if(data.follow){standby(data.follow);return;}
   if(!data.promote)return;
   shadow=false;observed=null;return;
  }
  if(generation===(data.generation||0))receive(data);
  return;
 }
 pending=laterJob=advance=complete=null;
 generation=data.generation||0;
 const token=generation;shadow=!!data.standby;observed=null;
 const game=data.first&&lesson?lesson:games.find(q=>q.id===data.game)||games[0];
  const history=data.shipHistory&&game.id===5?new HitHistory(data.shipTails):null;
  const outbox=new Outbox();
  advance=session(data.zombies?survivalMap(game):game,(packet,buffers=[])=>{
  if(shadow){observed=packet;return;}
  if(history)history.pack(packet);
  outbox.pack(packet,buffers);
  if(packet.effects?.length&&game.crewFlights){
   packet.packedAt=Date.now();
   if(offsetMin!==undefined)packet.offsetMin=offsetMin;
  }
  if(packet.stats?.workCosts)packet.stats.workGeneration=token;
  postMessage({...packet,generation:token},buffers);
 },{stream:true,resume:data.resume,bundle:!!data.bundle,speedrun:!!data.speedrun,gravelJournal:true,
  teamCity:!!data.teamCity&&!data.zombies&&!data.first&&!data.speedrun,forecast:q=>!shadow&&forecast(q),later:(q,values)=>!shadow&&later(q,values),
  // Keep the phone schedule on a touch device or an older boot message.
  // Never select world behaviour from platform or local room membership.
  lookahead:true,clock:()=>Date.now(),workCosts:!data.zombies&&game.crewFlights,
  stepped:data.touch===false&&!data.zombies&&game.crewFlights?()=>stepped(!!advance?.crew):stepped,cuts:roundMap(data.game)?()=>cutDelivery(sendCuts):null,silent:()=>shadow});
 if(shadow){
  standby(data.standby);
  // A late shot can arrive between an already displayed turn and
  // the handoff. Preserve its exact flight corridor on both clocks.
  if(data.crew){advance.crew=true;advance.chart(data.standby.fire+345,42);}
 }
};
