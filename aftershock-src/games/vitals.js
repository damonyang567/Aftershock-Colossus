// Only the running totals go into a visit. No samples of positions, buttons,
// wall-clock times, action payloads, exceptions or player identities.
import {xr} from "./headset.js";
import {countVR} from "./gate.js";
let current=null;
// Progress lives only in this page's visit, outside the saved vitals.
// 10 controllable headset view, 11 first displayed local rocket,
// 12 its or a later local rocket's confirmed impact. Count each once.
function vrProgress(q,map,step){
 if(!q.vrStep){q.vrStep=10;q.vrMap=map===4?4:0;countVR(q.vrMap,10);}
 if(step>q.vrStep){q.vrStep=step;countVR(q.vrMap,step);}
}
const aimingVR=()=>!!(xr.active&&xr.focus&&xr.head&&xr.aim);
export function beginVitals(s,wall){
 const d=s.delivery;
 const h={entryWork:0,entryDebt:0,firstDebt:0,fiveDebt:0,phase:1,exit:0,city:0,drawn:0,start:0,active:0,moved:0,loadGap:0,boot:0,progress:0,
  gap:0,slow:0,freeze:0,pause:0,gaps:0,context:0,tool:0,awake:0,maxBodies:0,engines:0,lagged:0,peerWait:0,worstWait:0,
  blocked:0,stopped:0,rescue:0,trapped:0,sent:0,missed:0,resent:0,found:0,invalid:0,fault:0,loose:0,plants:0,
  launches:0,launchMax:0,launchLong:0,hits:0,hitMax:0,hitSum:0,hitHalf:0,hitTwo:0,noStart:0,timed:0,readyWait:0,workWait:0,workTwo:0,readyHalf:0,paired:0,solved:0,activeCost:0,overdue:0,barrage:0,hotHits:0,hotTwo:0,inputWait:0,
  phased:0,beforeContact:0,breaking:0,painting:0,queueTwo:0,
  carried:0,transfer:0,holding:0,displayTwo:0,due60:0,late60:0,
  guardMs:0,guardTrips:0,redos:0,rocketRedos:0,repairMs:0,lateRepair:0,restored:0,relayed:0,pairedStalls:0,
  cpuTicks:0,cpuWorld:0,cpuFront:0,cpuBodies:0,cpuGrains:0,cpuPack:0,cpuMerge:0,cpuFlow:0,cpuHeavy:0,maxCloud:0,maxPool:0,maxCost:0,drainIdle:0,drainRun:0};
 return current={h,began:wall,now:wall,previous:wall,frame:0,n:0,elapsed:0,lastShot:-1e6,shots:0,stopped:0,blocked:0,
  active:false,walking:false,alert:false,missed:d?.missed||0,resent:d?.resent||0,
  restored:d?.restored||0,relayed:d?.relayed||0,sent:d?.sent||0,found:d?.found||0,invalid:s.invalid||0};
}
export function endVitals(){current=null;}
export function controlReady(){
 const q=current;
 if(!q?.h)return;
 if(!q.h.start)q.h.start=Math.max(1,q.now-q.began);
 q.active=true;
}
export function fired(a,epoch){
 const q=current;
 if(!q?.h)return;
 q.shots++;q.lastShot=q.now;
 if(a?.tool!==0||!a.owner||q.h.hits===undefined)return;
 // The last published backlog at this trigger. Keep the first one
 // even if that rocket never makes it onto this screen.
 if(!q.firstRocket&&q.h.firstDebt===0){q.firstRocket=true;q.h.firstDebt=q.debt||0;}
 // The match key and launch time are temporary. Only counts and durations
 // reach the existing visit. A miss is not an explosion with zero delay.
 // A sustained trigger can launch about 100 rockets during the minute
 // we measure. A shorter queue loses exactly the hits with the worst
 // delays. Hold those receipts locally until the hit, miss or expiry.
 const list=q.flights??=[];
 if(list.length>=104)list.shift();
 const vr=!!q.h.start&&aimingVR();
 if(vr&&!q.vrStep)vrProgress(q,a.v,10);
 list.push({seed:a.seed,owner:a.owner,at:Date.now(),tick:a.tick,epoch,redone:q.h.redos,seen:false,over:false,vr});
}
// The solver can be seconds behind an already authorised impact. Freeze
// each flight's own timestamps at motor expiry. A later launch must not
// evict the original receipt and charge its delay to the network.
// At most 104 local shots x 325 integer turns. No marks leave the page.
export function allowedThrough(tick,solved=-1){
 const q=current;
 if(!q?.flights?.length||!Number.isFinite(tick))return;
 let now;
 for(const p of q.flights){
  if(p.sealed||!Number.isFinite(p.tick)||tick<=p.tick)continue;
  const a=p.ready??=[],until=Math.min(p.tick+325,Math.floor(tick));
  if(until<=p.tick||a.length&&a[a.length-2]>=until)continue;
  // Keep the latest completed worker turn alongside this local
  // permit. Only aggregate turn deficits leave the page.
  if(solved>=0)(p.completed??=[])[a.length>>>1]=solved;
  a.push(until,now??=Date.now());
  if(until===p.tick+325)p.sealed=true;
 }
}
export function bookRocket(a){
 const list=current?.flights;
 if(!list?.length||!a)return;
 for(let i=list.length-1;i>=0;i--){
  const p=list[i];
  if(p.seed===a.seed&&p.owner===a.owner&&p.tick===a.tick){p.accepted??=Date.now();return;}
 }
}
function timing(q,p,age,extra,wall,began,packed,inbox,apply){
 const a=p.ready||q.ready,h=q.h;
 if(!a||!p.accepted||!p.tick||h.timed===undefined)return;
 const contact=p.tick+age;
 for(let i=0;i<a.length;i+=2)if(a[i]>=contact){
  const until=Math.max(a[i+1],p.accepted);
  if(until<p.at)return;
  // Subtract the real flight only once. Time after a hit was allowed
  // includes any older simulation jobs, delivery and screen updates.
  const room=Math.min(extra,Math.max(0,Math.round(until-p.at-age*1000/60)));
  if(h.inputWait!==undefined)h.inputWait+=Math.min(room,Math.max(0,Math.round(p.accepted-p.at-age*1000/60)));
  h.timed++;h.readyWait+=room;h.workWait+=extra-room;
  // The room's tick and the last completed turn both come from
  // this page. They remain comparable even when a worker uses a
  // different wall clock or sends an older packet without timestamps.
  const complete=p.completed?.[i>>>1];
  if(h.due60!==undefined&&complete>=0&&a[i+1]>=p.accepted){
   const debt=Math.max(0,contact-complete);
   if(debt>=60){h.due60++;if(extra>=2000)h.late60++;}
  }
  // Split only the time beyond real flight and agreement. Work ahead
  // of the room or an older worker cannot manufacture negative delays.
  // The three intervals always add back to the post-agreement total.
  if(h.phased!==undefined&&began>0&&packed>=began&&wall>=packed){
   const work=extra-room,paint=Math.min(work,wall-packed);
   const damage=Math.min(work-paint,packed-began),queued=work-paint-damage;
   h.phased++;h.beforeContact+=queued;h.breaking+=damage;h.painting+=paint;
   if(queued>=2000)h.queueTwo++;
   if(h.carried!==undefined&&inbox>=packed&&apply>=inbox&&wall>=apply){
    // Attribute only time after the room released the hit. A packet
    // may arrive early, or a worker can have an older clock.
    const build=Math.min(paint,wall-apply);
    const hold=Math.min(paint-build,apply-inbox);
    h.carried++;h.holding+=hold;h.transfer+=paint-build-hold;
    if(paint>=2000)h.displayTwo++;
   }
  }
  if(room>=500)h.readyHalf++;
  if(extra-room>=2000)h.workTwo++;
  return;
 }
}
// The page and its worker can use different wall clocks. A job cannot
// begin before the page sends it or arrive before the worker posts it.
// Intersect those two bounds for one worker. A wide first round trip
// cannot tell us which end waited. Keep total latency in every case.
// These bounds stay on the page, never in the report or the game clock.
function offsetFor(q,data){
 if(data.offsetMin===undefined)return 0;
 const lo=data.offsetMin,hi=data.inboxAt-data.packedAt;
 if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)return NaN;
 if(q.offsetMin===undefined||q.seenWorker!==data.generation||
    lo>q.offsetMax||hi<q.offsetMin){
  q.seenWorker=data.generation;q.offsetMin=lo;q.offsetMax=hi;
 }else{
  q.offsetMin=Math.max(q.offsetMin,lo);
  q.offsetMax=Math.min(q.offsetMax,hi);
 }
 if(q.offsetMax-q.offsetMin>80)return NaN;
 if(q.offsetMin<=0&&q.offsetMax>=0)return 0;
 return Math.round((q.offsetMin+q.offsetMax)*.5);
}
// Measure the actual packet applied to the scene, never the predicted
// trail. e.m counts real motor steps, so a long flight over the bay does
// not look like lag. Repeat packets and spectator replays don't count.
export function shownShots(data){
 const q=current,list=q?.flights;
 if(!q?.h)return;
 const shift=offsetFor(q,data);
 if(!list?.length)return;
 const h=q.h;
 if(data.boot||data.caught||list[0].epoch!==data.resetTick){
  for(let i=list.length-1;i>=0;i--)if(list[i].epoch!==data.resetTick)list.splice(i,1);
  if(!list.length)return;
 }
 const wall=Date.now();
 for(const e of data.effects)if(e.k===15&&e.m>0&&(!(data.boot||data.caught)||e.recovered)){
  for(let i=list.length-1;i>=0;i--){
   const shot=list[i];
   if(e.seed!==shot.seed||e.owner!==shot.owner)continue;
   const ms=wall-shot.at;
   if(ms<0||ms>60000){list.splice(i,1);break;}
   const extra=Math.max(0,Math.round(ms-e.m*1000/60));
   if(!shot.seen){
    shot.seen=true;h.launches++;h.launchMax=Math.max(h.launchMax,extra);
    if(shot.vr&&xr.active)vrProgress(q,q.vrMap,11);
    if(extra>=500)h.launchLong++;
   }
   if(e.stop){
    if(e.impact){
     if(shot.vr&&xr.active&&q.vrStep===11)vrProgress(q,q.vrMap,12);
     if(e.crowded&&h.hotHits!==undefined){h.hotHits++;if(extra>=2000)h.hotTwo++;}
     timing(q,shot,e.m,extra,wall,e.contactAt+shift,data.packedAt+shift,data.inboxAt,data.applyAt);
     h.hits++;h.hitSum+=extra;h.hitMax=Math.max(h.hitMax,extra);
     if(extra>=500)h.hitHalf++;
     if(extra>=2000){
      if(h.lateRepair!==undefined&&h.redos>shot.redone)h.lateRepair++;
      h.hitTwo++;q.alert=true;
     }
    }
    list.splice(i,1);
   }
   break;
  }
  if(!list.length)break;
 }
}
export function repairCost(r){
 const h=current?.h;
 if(!h||!r)return;
 if(h.redos!==undefined){
  h.redos++;if(r.tool===1)h.rocketRedos++;
  current.measuringRepair=true;
 }
 if(r.cost<(h.redoCost||0))return;
 h.redoTool=r.tool|0;h.redoAge=r.age|0;h.redoCost=r.cost|0;
}
export function sceneSize(loose,plants){
 const h=current?.h;
 if(!h)return;
 if(loose>(h.loose||0))h.loose=loose;
 if(plants>(h.plants||0))h.plants=plants;
}
export function fault(bit){
 const q=current;
 if(q?.h&&!(q.h.fault&bit)){q.h.fault|=bit;q.alert=true;}
}
// A steady push into a wall is ordinary play. Keep it separate from
// sustained, unexplained immobility and the solver's buried-player path.
export function steps(dt,intent,dx,dz,wall){
 const q=current;
 if(!q?.h||!q.active||!(dt>0)||!intent)return;
 const h=q.h,ms=Math.min(150,dt*1000);
 q.walking=true;
 if(dx*dx+dz*dz>dt*dt*.01){
  if(!h.moved)h.moved=Math.max(1,q.now-q.began);
  q.stopped=q.blocked=0;
 }else if(wall){
  q.stopped=0;q.blocked+=ms;
  if(q.blocked>h.blocked)h.blocked=q.blocked;
 }else{
  q.blocked=0;q.stopped+=ms;
  if(q.stopped>=2000&&h.stopped<2000)q.alert=true;
  if(q.stopped>h.stopped)h.stopped=q.stopped;
 }
}
export function unpin(ok){
 const q=current;
 if(q?.h){if(ok)q.h.rescue++;else q.h.trapped++;q.alert=true;}
}
export function countFrame(s){
 const q=current;
 if(!q?.h?.start)return;
 if(!q.vrStep&&aimingVR())vrProgress(q,s.game,10);
 const now=Date.now(),ms=q.frame?now-q.frame:0;
 q.frame=now;
 if(ms<=0||ms>10000){
  // A suspended page is not evidence of a slow frame.
  if(ms>10000){q.h.pause++;if(q.flights)q.flights.length=0;}
  return;
 }
 if(!q.active&&!s.syncing&&!s.loading&&!s.pendingReset)return;
 const h=q.h;
 q.n++;q.elapsed+=ms;
 if(ms<100)return;
 h.slow++;h.gaps+=ms;
 if(ms>=500){
  if(!h.freeze)q.alert=true;
  h.freeze++;
 }
 if(ms>h.gap){
  h.gap=ms;
  h.context=s.pendingReset?5:s.syncing||s.loading?4:now-q.lastShot-ms<1900?2:s.liveStats?.awake>0?3:1;
  h.tool=Math.max(0,Math.min(255,s.tool|0));
 }
}
// The worker sends one cumulative sample. Subtract the previous image
// once, even when several frames read it or a busy page skips packets.
// A replacement worker may start at zero. No wall times are reported.
const totals=['cpuTicks','cpuWorld','cpuFront','cpuBodies','cpuGrains','cpuPack','cpuMerge','cpuFlow','cpuHeavy'];
function work(q,h,a,version=0,drain){
 if(!a||a.length!==12||h.cpuTicks===undefined)return;
 if(q.workGeneration!==undefined&&version<q.workGeneration)return;
 const prev=version===q.workGeneration?q.previousWork:null;
 if(prev&&prev[0]>=a[0])return;
 for(let i=0;i<12;i++)if(!(a[i]>=0&&a[i]<=4294967295))return;
 if(prev&&a[0]>prev[0]&&a[1]>=prev[1]){
  for(let i=0;i<totals.length;i++)h[totals[i]]+=Math.max(0,a[i]-prev[i]);
 }
 // An older worker or an open page can lack one of the two totals.
 const d=prev&&q.previousDrain;
 if(d&&h.drainIdle!==undefined&&drain?.length===2&&drain[0]>=d[0]&&drain[1]>=d[1]&&
    drain[0]<=4294967295&&drain[1]<=4294967295){
  h.drainIdle+=drain[0]-d[0];h.drainRun+=drain[1]-d[1];
 }
 q.previousDrain=drain;
 q.previousWork=a;q.workGeneration=version;
 h.maxCloud=Math.max(h.maxCloud,a[9]);
 h.maxPool=Math.max(h.maxPool,a[10]);
 h.maxCost=Math.max(h.maxCost,a[11]);
}
export function sampleVitals(q,s,wall,dt,phase){
 // A live edit can replace this module without replacing the
 // current visit. Reattach it on the first sample in the new module.
 if(current!==q)current=q;
 const h=q.h,stats=s.liveStats,d=s.delivery;
 q.now=wall;h.phase=phase;
 if(s.bootRetries>h.boot)h.boot=s.bootRetries;
 if(phase===3)h.progress=Math.max(0,Math.min(100,s.join?.percent|0));
 // Repairs turn controls off. Count their actual duration outside the
 // active samples and stop as soon as the replacement world arrives.
 if(h.repairMs!==undefined&&q.measuringRepair){
  if(wall-q.previous<=10000)h.repairMs+=dt;
  if(!s.syncing)q.measuringRepair=false;
 }
 // Sample the confirmed state, never its forecast. A zero reading
 // means no sample. One is a current street with no queued steps.
 // Capture this even if no launch or contact is ever returned.
 if(h.entryDebt!==undefined){
  q.debt=stats?.behind>=0?1+Math.min(65534,stats.behind):0;
  if(q.active&&q.debt){
   if(!h.entryDebt){h.entryDebt=q.debt;h.entryWork=stats.spent||0;}
   if(!h.fiveDebt&&h.active>=5000)h.fiveDebt=q.debt;
  }
 }
 if(q.active){
  if(h.guardMs!==undefined){
   if(s.company&&s.waitingRocket){
    h.guardMs+=dt;if(!q.guarded)h.guardTrips++;
   }
   q.guarded=!!(s.company&&s.waitingRocket);
   const delayed=q.guarded&&!!s.pairedHold;
   if(h.pairedStalls!==undefined&&delayed&&!q.delayed)h.pairedStalls++;
   q.delayed=delayed;
  }
  if(wall-q.previous<=10000)h.active+=dt;
  // Include unresolved launches, even if the worker hasn't produced
  // a single picture yet. This is a leading indicator, not a miss.
  const flights=q.flights;
  if(flights?.length){
   while(flights.length&&wall-flights[0].at>60000)flights.shift();
   for(const a of flights)if(!a.seen&&!a.over&&wall-a.at>=2000&&wall-q.previous<10000){
    a.over=true;h.noStart++;q.alert=true;
   }
  }
  if(stats?.workCosts)work(q,h,stats.workCosts,stats.workGeneration,stats.drain);
  if(stats?.barrage>h.barrage)h.barrage=stats.barrage;
  if(stats?.awake>h.awake)h.awake=stats.awake;
  if(stats?.maxBodies>(h.maxBodies||0))h.maxBodies=stats.maxBodies;
  if(stats?.engines>=4&&stats.engines<=7)h.engines=h.engines?h.engines&stats.engines:stats.engines;
  if(stats?.behind>=30)h.lagged+=dt;
  if(h.paired!==undefined){
   if(s.company&&s.extraClear>0)h.paired+=dt;
   if(stats?.spent>h.solved)h.solved=stats.spent;
   if(stats?.spent>0&&stats.spent>=(q.prevSpent||0)){
    if(q.prevSpent!==undefined)h.activeCost+=Math.min(10000,stats.spent-q.prevSpent);
   }
   q.prevSpent=stats?.spent;
   if(stats?.behind>=120)h.overdue+=dt;
  }
  if(s.company&&s.crewWait>=30)h.peerWait+=dt;
  if(s.company&&s.crewWait>h.worstWait)h.worstWait=s.crewWait;
 }
 if(!q.walking||wall-q.previous>500)q.stopped=q.blocked=0;
 q.previous=wall;q.active=q.walking=false;
 if(d){
  if(d.missed>q.missed&&!h.missed)q.alert=true;
  h.missed=Math.max(0,d.missed-q.missed);h.resent=Math.max(0,d.resent-q.resent);
  h.sent=Math.max(0,d.sent-q.sent);h.found=Math.max(0,d.found-q.found);
  if(h.restored!==undefined){
   h.restored=Math.max(0,(d.restored||0)-(q.restored||0));
   h.relayed=Math.max(0,(d.relayed||0)-(q.relayed||0));
  }
 }
 h.invalid=Math.max(0,(s.invalid||0)-q.invalid);
}
