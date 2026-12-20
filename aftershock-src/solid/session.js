// A deterministic input history, independent of the network, renderer
// and game. Use one session per game on each peer. Rebuild only the
// affected session when a delayed edit arrives or a player resets it.
import {receiptSpan} from '../games/receipts.js';
import {flightAlarm} from '../games/flightline.js';
import {wrap} from './parcels.js';
import {Airgap} from './airgap.js';
import {World} from './index.js';
import {barPacket} from './exposed.js';
import {positions,poweredPosts} from './packet.js';
import {skin,SurfaceMemory} from './skin.js';
import {barrelPairs} from './barrel.js';
import {streetlights} from './streetlights.js';
import {coachFit} from './coachFit.js';
import {clockSkin} from './clockwork.js';
import {fruitSkin,registerFruit} from './harvest.js';
import {porterSkin} from './porter.js';
import {vaultSkin} from './glasshouse.js';
import {slateSkin} from './slate.js';
import {streetSkin,looseValve} from './streetshell.js';
import {Fallout} from './fallout.js';
import {initDemolition,measureDemolition} from './demolition.js';
// Turn the original ends, including their normals, at the original
// pitch. Only the interval between two identical straight rings grows.
// Keep eight sample rows at either end for the two smoothing passes.
function upright(data,blank,pitch){
 if(data.length!==blank.length||!data.every((v,i)=>v===blank[i]))return null;
 const y=(data[1]&65535)-32768,Y=(data[1]>>>16)-32768,step=pitch*80;
 const gap=Y-y-16*step;
 if(gap<=0||gap%step||step%1)return null;
 const short=data.slice();
 for(let i=1;i<short.length;i+=4){
  if(data[i]!==data[1])return null;
  short[i]-=gap*65536;
 }
 const form=skin(short,pitch);
 if(!form||form.shade.length!==short.length)return null;
 const p=form.points,mid=(y+8.5*step)/80;
 for(let i=1;i<p.length;i+=4)if(p[i]>mid)p[i]+=gap/80;
 form.hi[1]=Y;form.shade.set(data);
 return form;
}
export function session(game,deliver,options={}){
 let air=null,until=0,shipRestore=null,lights=null,coaches=null;
 // Only local die dimensions survive a round reset. A new session
 // owns its own moulds and never sees another game's cached state.
 const coachTemplates=new Map();
 const restoresShip=a=>game.id===5&&a.tool===29&&Math.round(a.x)===6;
 const shipPump=a=>game.id===5&&a.tool===29&&(Math.round(a.x)===1||Math.round(a.x)===5);
 // Aim, steering, crane travel and pump switches only set controls.
 // They cannot change a muzzle trace or remove a round before step().
 const aim=a=>a.tool===11||a.tool===31;
 // Sweet Hollow and Miami share Meridian’s road controls. Steering
 // only updates the driver's own control until the next roadStep.
 const steeringInput=a=>game.id===2&&(a.tool===17||a.tool===22||a.tool===39)||
  (game.id===101||game.id===102)&&a.tool===22;
 const sameTickControl=a=>aim(a)||shipPump(a)||steeringInput(a);
 // Keep enough exact poses for seat recovery after a short network stall.
 // History slots allocate on demand, and the skyline is shared until edited.
 const crewSpan=game.crewFlights?72:42;
 let world,s,dust,surfaces,demolition,now=0,cursor=0,full=false,resetTick=-1,settled=-1,peak=0,restoring=false;
 const log=[],seen=new Map();
 // What this round's steps have cost this page, in ms: the price of
 // solving it once more from its start.
 let spent=0,late=0;
 const patience=400,crawl=90;
 // Totals are local to this worker. Charging a step cannot alter its
 // order, collision rules, available work or the previous room log.
 const meter=options.workCosts&&options.clock?{clock:options.clock,from:0,steps:0,world:0,front:0,
  bodies:0,grains:0,pack:0,merge:0,flow:0,heavy:0,cloud:0,pool:0,peak:0,ready:0,began:0,idle:0,running:0}:null;
 // The spans that the clock ran over without a step ([from, to], in order).
 // They are the round's history as its log is: solved again it lets the same
 // ticks go, so it costs what the round cost, and ends at the city that stood.
 // 'passed' of them lie behind the clock, 'told' of them the page has.
 const lapses=options.resume?.lapses?.slice()||[];
 let passed=0,told=-1,stood=options.resume?.tick??-1;
 let sample=0,limit=0,resetImage=false;
 function accept(a){
  let ticks=seen.get(a.tick);
  if(!ticks){ticks=new Set();seen.set(a.tick,ticks);}
  const id=(a.owner||0)+":"+a.seed+":"+a.tool;
  if(ticks.has(id))return false;
  ticks.add(id);return true;
 }
 // Only a congested live world may move an input forward. A fresh
 // replay must use the original identity and order, just like a join.
 function originalTime(a){
  if(a.posted==null)return a;
  const {posted,...command}=a;
  command.tick=posted;return command;
 }
 function begin(){
  shipRestore=null;
  if(air){air.close(s);air=null;}until=0;
  // The city that fell goes before the next one is built: between two
  // rounds a phone has no room for both.
  world=s=dust=surfaces=lights=coaches=demolition=null;
  surfaces=new SurfaceMemory();world=new World(game,options.cuts?.());s=world.solver;dust=new Fallout(game.id===102?2:false);
  s.teamCity=advance.teamCity;
  if(options.speedrun)demolition=initDemolition(s.site);
  lights=streetlights(s.poles);coaches=coachFit(s.site,coachTemplates);
  // Lincoln's cached floor plan keeps its tagged stock between rounds.
  if(s.site.harvest){
   const shop=s.site.frames.find(f=>f.name==='Lincoln Market');
   if(shop)for(const n of shop.nodes)if(n.tag==='King Street fruit')registerFruit(s.site,n);
  }
  if(game.id===5)s.recordGuidance=list=>air?.recordGuidance(s,now,list);
  else if(game.crewFlights)s.recordPilot=d=>air?.recordPilot(s,now,d);
  if(options.gravelJournal)s.chips.keepJournal();
  if(options.forecast)s.forecast=q=>!restoring&&options.forecast(q);
  now=0;cursor=0;passed=0;full=true;settled=-1;peak=0;restoring=false;spent=0;
 }
 function send(tick){
  const packing=meter&&advance.crew&&meter.steps?meter.clock():0;
  const muted=options.silent?.()&&!restoring;
  // A reset starts a new film even when we reuse the pristine city.
  // Give its first frame complete images, never edits of the old film.
  const packet=world.snapshot(full,restoring||resetImage,muted,options.stream);
  // A muted frame still consumes the reset. Repeating its full image
  // would put every later bank edit on a different six-step cadence.
  resetImage=false;
  if(packet.status&&s.pivots.length)poweredPosts(packet,s);
  if(muted){
   // Keep deposit and strain journals continuous through promotion.
   // Poses, serialised geometry and a display report would belong to
   // a frame the other solver has already put on this exact screen.
   if(packet.gravel||packet.gravelEdit)s.chips.writeCount=0;
   dust.print(now,full);
   const block=world.state.block;
   deliver({tick:now,status:{block:block?{seed:block.seed,tick:world.tick-block.fire}:null}});
   s.effects=[];full=false;return;
  }
  if(s.slices?.returned&&s.slices.counters&&world.state?.block){
   packet.prepared=s.slices.counters.accepted;
  }
  let effects=s.effects;
  if(recovery){
   // Merge only at handoff, after dust, alarms, and damage have consumed
   // the original events exactly once in their original order.
   if(recovery.hide.size)effects=effects.filter(e=>!recovery.hide.has(e));
   if(recovery.save.length)effects=recovery.save.concat(effects);
   recovery=null;s.repairImpact=null;
  }
  const behind=tick-now;
  const busy=world.busy||cursor<log.length||behind>0;
  const stats=s.stats();stats.events=cursor;stats.behind=behind;stats.late=late;stats.spent=Math.round(spent);
  if(told<lapses.length){
   const kept=Math.max(0,told);
   stats.lapses=[kept,lapses.slice(kept)];told=lapses.length;
  }
  stats.batchSpan=s.moves.awake?8:12;
  peak=Math.max(peak,behind);stats.peak=peak;
  stats.masses=stats.bodies;stats.fallen=stats.chunks;
  // Numbers are recycled before a new one is used. This catches even
  // a full table that clears a slot between two display updates.
  stats.maxBodies=s.moves.maxID;
  // Observe the two solvers already installed in this worker. This
  // does not compile a probe, identify hardware or select a path.
  if(meter)stats.engines=4+(s.moves.denseSweep?1:0)+(s.chips.native?2:0);
  // These snapshots are owned only by the receiving view and replay.
  // Hand over their backing stores, keeping the live lattice in place.
  const give=[];
  const fallout=dust.print(now,full||restoring||!busy&&dust.update);
  if(fallout)give.push(fallout.buffer);
  if(packet.bank||packet.bankEdit)give.push((packet.bank||packet.bankEdit).buffer);
  if(packet.gravel||packet.gravelEdit){
   // Small edits already have an exact list for the GPU upload.
   // Keep its limit separate from the larger replay journal.
   const chips=s.chips,n=packet.gravel?packet.gravel.length:packet.gravelEdit[0];
   if(!full&&!restoring&&n>6144&&chips.writeCount<128){
    packet.gravelSlots=chips.writes.slice(0,chips.writeCount);
   }
   chips.writeCount=0;give.push((packet.gravel||packet.gravelEdit).buffer);
  }
  if(packet.water)give.push(packet.water.buffer);
  if(packet.status?.tide?.routes)give.push(packet.status.tide.routes.buffer);
  if(packet.supports)give.push(packet.supports.buffer);
  if(packet.status&&s.steel.links.length){
   const bars=barPacket(s.steel);
   if(bars){packet.status.openBars=bars;give.push(bars.buffer);}
  }
  const parcel=full&&options.bundle&&packet.patches.length>128;
  for(const p of packet.patches){
   if(!parcel&&p.data&&p.data.byteLength>=4096)give.push(p.data.buffer);
   // Ship each curved surface in the same packet as its collision changes.
   // Use original cells if a fitting has been shot through.
   let mesh;
   if(!p.surface){
    surfaces.take(p.id);
    if(s.site.vault)mesh=vaultSkin(p,s.site.vault,s.moves.bodies);
    if(!p.n)continue;
    if(!mesh&&lights&&p.n>=8)mesh=lights(p);
    if(!mesh&&coaches&&p.n>=48&&(p.id<1000000||s.moves.bodies.get(p.id-1000000)?.vehicle))mesh=coaches(p);
    if(!mesh&&p.id>1000000&&s.site.valveForms&&p.n*4===p.data.length){
     mesh=looseValve(p.data,s.site.valveForms);
    }
    if(!mesh&&s.site.dials)mesh=clockSkin(p,s.site.dials);
    if(!mesh&&s.site.porter)mesh=porterSkin(p,s.site.porter);
    if(!mesh&&s.site.harvest)mesh=fruitSkin(p,s.site.harvest);
   }else if(p.surface.street){
    mesh=streetSkin(p.data,p.surface);
    if(!mesh&&!p.surface.valves)p.curb=p.surface;
    p.surface=-2;
   }else if(p.surface.slate){
    mesh=slateSkin(p.data,p.surface);
    if(!mesh)p.roof=p.surface;
    p.surface=-1;
   }else{
    const blank=s.site.uprights?.get(p.id);
    if(blank)mesh=upright(p.data,blank,p.surface);
    if(!mesh)mesh=skin(p.data,p.surface,2,surfaces,p.id);
    const part=s.nodes[p.id];
    if(mesh&&part?.barrel&&!part.stamp&&!part.loose&&part.barrel.length===p.data.length&&
     p.data.every((v,i)=>v===part.barrel[i]))mesh.barrelPairs=barrelPairs(mesh);
   }
   if(mesh){
    p.skin=mesh;
    mesh.size=mesh.points.byteLength+mesh.quads.byteLength+mesh.shade.byteLength+mesh.other.byteLength;
    if(mesh.barrelPairs){mesh.size+=mesh.barrelPairs.byteLength;give.push(mesh.barrelPairs.buffer);}
    give.push(mesh.points.buffer,mesh.quads.buffer,mesh.shade.buffer);
    if(mesh.other.length)give.push(mesh.other.buffer);
   }
  }
  if(parcel)wrap(packet,give);
  limit=packet.transforms.length>>4;
  if(options.clock)packet.sample=++sample;
  // Only sponsor unattended schedules on short, ordinary journals.
  // A later player input still goes directly to the real room record.
  const wire=packet.status?.block;
  if(options.lookahead&&wire&&wire.tick< -142&&cursor===log.length&&log.length<=2&&
   !restoring&&!full&&wire.seed!==offered&&
   log.at(-1)?.tool===29&&log.every(a=>a.tool===20||a.tool===29)&&now-log[0].tick<1350){
   offered=wire.seed;
   packet.journal={resetTick,actions:log,start:now,fire:now-wire.tick,seed:wire.seed};
  }
  if(options.speedrun&&demolition){
   if(!packet.status)packet.status={};
   packet.status.demolition=measureDemolition(demolition,s,packet.status);
  }
  if(cursor&&advance.crew&&game.crewFlights)displayed=now;
  if(packing){
   const m=meter;
   const end=m.clock();
   m.pack+=Math.max(0,end-packing);
   // Only time consecutive jobs when the previous job left at
   // least a second of agreed work. Omit repairs and suspensions.
   if(m.began&&m.began>=m.ready&&end>=m.began&&end-m.ready<=10000&&!restoring&&!full){
    m.idle+=m.began-m.ready;m.running+=end-m.began;
   }
   stats.drain=[m.idle,m.running];
   stats.workCosts=[m.steps,m.world,m.front,m.bodies,m.grains,m.pack,m.merge,m.flow,m.heavy,m.cloud,m.pool,m.peak];
  }
  deliver({...packet,fallout,boot:full,caught:restoring,tick:now,resetTick,effects,busy,charges:s.charges,
   rounds:s.rounds,scars:s.scars,fields:s.fields,stats},give);
  if(meter)meter.ready=packing&&behind>=60&&!restoring&&!full&&busy?meter.clock():0;
  s.effects=[];full=false;restoring=false;repair=null;stood=-1;
 }
 const compare=(a,b)=>a.tick-b.tick||a.seed-b.seed||(a.owner||0)-(b.owner||0)||a.tool-b.tool||a.x-b.x;
 // Keep a drum toggle before its owner's Cut. An overlapping Build
 // and Erase or change of material also depend on order. Include
 // rounding at the edge of the .2 m brush and .23 m erase radius.
 function changesTarget(a,b){
  if(b.owner!==a.owner)return false;
  // A Longshot can arrive after the course or burst that refers to
  // it. Never move its launch beyond those controls, or a late turn
  // beyond the next turn for the same shot. Airgap gets first try.
  if(a.tool===30||a.tool===31){
   if(b.tool===30)return a.tool===30;
   const key=a.tool===30?a.seed&65535:a.ox;
   return (b.tool===31||b.tool===32)&&b.ox===key;
  }
  if(a.tool===26)return b.tool===25;
  return b.tool===5&&(!!a.alt!==!!b.alt||!a.alt&&a.mat!==b.mat)&&
   Math.abs(a.x-b.x)<=.45&&Math.abs(a.y-b.y)<=.45&&Math.abs(a.z-b.z)<=.45;
 }
 function crossesEdit(a,through,actions){
  for(let i=cursor-1;i>=0&&log[i].tick>=a.tick;i--){
   const b=log[i];
   if(changesTarget(a,b)&&compare(a,originalTime(b))<0)return true;
  }
  for(let i=cursor;i<log.length;i++){
   const b=log[i];
   if(changesTarget(a,b)&&b.tick<=through&&compare(a,originalTime(b))<0)return true;
  }
  for(const b of actions){
   if(b.tick>through)break;
   if(changesTarget(a,b)&&compare(a,b)<0)return true;
  }
  return false;
 }
 // Both sources are sorted. Keep the first restore after the original
 // launch for the next shot in this delivery.
 function nextRestore(rows,at,end,a,through){
  while(at<end&&rows[at].tick<=through){
   if(restoresShip(rows[at])&&compare(a,rows[at])<0)return at;
   at++;
  }
  return end;
 }
 // Seat reports can split one volley across several requests.
 // Before the first flight step each launch only appends one round and
 // possibly a flash. Use the live muzzle test, then put the round in
 // journal order without replaying flashes already sent to the view.
 function insertLaunch(a){
  // A gift shot may consume a charge without appending a second round.
  if(a.tool===0&&a.mat===250)return false;
  let at=cursor,slot=s.rounds.length;
  while(at&&compare(a,log[at-1])<0){
   const next=log[--at];
   if(next.tick!==now)return false;
   if(sameTickControl(next))continue;
   if(next.tool!==0&&next.tool!==9||next.tool===0&&next.mat===250)return false;
   slot--;
  }
  world.act(a);
  const round=s.rounds.pop();
  s.rounds.splice(slot,0,round);
  log.splice(at,0,a);cursor++;
  return true;
 }
 // A grip adjustment changes only its owner's aim until moveLoad.
 // It can cross another player's aim or vehicle control before that
 // step. Never cross a pickup, release, seat change or own input.
 const independentControl=a=>steeringInput(a)||
  advance.crew&&a.tool===11&&(game.id===2||game.id===4||game.id===5||game.id===102);
 function insertControl(a){
  let at=cursor;
  while(at&&compare(a,log[at-1])<0){
   const next=log[--at];
   if(next.tick!==now)return false;
   if(next.tool===0||next.tool===9)continue;
   if(!next.owner||next.owner===a.owner||!independentControl(a)||!independentControl(next))return false;
  }
  world.act(a);
  log.splice(at,0,a);cursor++;
  return true;
 }
 // A late projectile may cross a steering update or a later launch.
 // Keep the actual ordering of the surviving projectiles. An impact
 // of a later projectile is already represented by air's historical
 // contact fields. Only the missing projectile must be contact-free.
 function insertFlight(a){
  let at=cursor,slot=s.rounds.length;
  while(at&&compare(a,log[at-1])<0){
   const next=log[--at],r=s.rounds[slot-1];
   // A later pod launch can only be crossed when its actual rocket
   // is still here, in sequence. A blocked pod, a spent round or a
   // same-tick aircraft action still needs the normal recovery path.
   const pod=game.id===2&&game.crewFlights&&next.tool===18&&next.tick>a.tick;
   if((next.tool===0||pod)&&r&&!r.kind&&r.owner===next.owner&&
      r.seed===next.seed&&r.age===now-next.tick){slot--;continue;}
   if(!game.crewFlights||next.tool===18)return false;
   // Other edits are in the recorded contact fields. A same-tick
   // change could have moved a wall before the muzzle check.
   if(next.tool!==0&&next.tool!==9){
    const crane=game.id===2&&next.tool===39;
    if(next.tick===a.tick&&!crane&&next.tool!==17&&next.tool!==22&&!(game.id===5&&aim(next)||shipPump(next)))return false;
    continue;
   }
   if(r&&r.kind===(next.tool===9?1:0)&&r.owner===next.owner&&
      r.seed===next.seed&&r.age===now-next.tick){slot--;continue;}
   // A later shot may have finished before this packet arrived.
   // Reject ambiguity if this is a live shot newer than this entry.
   if(r&&r.age<now-next.tick)return false;
  }
  const q=air.shot(a,now,false,world.rules.gravity);
  if(!q)return false;
  log.splice(at,0,a);cursor++;s.rounds.splice(slot,0,q.round);
  if(game.id===2&&game.crewFlights)flightAlarm(world,q.rows,now);
  for(const row of q.rows)if(row.event&&(!restoring||row.at+3>=restoreGoal))s.effects.push(row.event);
  return true;
 }
 // The spillway and each ship breach open just once per reset. Keep
 // both players' presses in order without solving the whole round for
 // a repeat. Ship pumps and sinking can undo each other, so only the
 // closest preceding switch in that pair can establish a repeat.
 function insertBreach(a){
  if(a.tool!==29)return false;
  const ship=game.id===5,key=ship?Math.round(a.x):0;
  if(ship?!(key>=1&&key<=5):game.id!==4||!(world.state.tide?.at>=0))return false;
  let at=cursor;
  while(at&&compare(a,log[at-1])<0)at--;
  for(let j=at-1;j>=0;j--)if(log[j].tool===29){
   if(ship){
    const previous=Math.round(log[j].x);
    if(previous===6)return false;
    if(previous!==key){
     if((key===1||key===5)&&(previous===1||previous===5))return false;
     continue;
    }
   }
   log.splice(at,0,a);cursor++;
   return true;
  }
  return false;
 }
 // A steering packet may precede a newer turn, even on the same tick.
 // Pass only the applied prefix. Queued controls must still run once.
 function insertSteering(a){
  const live=world.state.longshots?.get(a.owner);
  if(!live||live.end||live.cuts||(live.id&65535)!==a.ox||!air.guidance||
     now-a.tick>=air.guidance.length||!Number.isSafeInteger(a.tick))return false;
  // A paused handoff may still own a jet from the old path.
  if(s.effects.some(e=>e.remote&&e.owner===a.owner))return false;
  const turns=[a];
  let at=cursor,launch=null;
  for(let i=cursor-1;i>=0&&log[i].tick>=a.tick;i--){
   const p=log[i];
   if(compare(a,p)<0)at=i;
   if(p.owner!==a.owner)continue;
   if(p.tool===32)return false;
   if(p.tool===30){
    // The first course and launch can share a tick. The log proves
    // the launch came first, and age proves this is still its flight.
    if((game.id!==2&&game.id!==102)||p.tick!==a.tick||p.posted!=null||p.seed!==live.id||
       compare(p,a)>=0||!live.age||live.age!==now-a.tick)return false;
    launch=p;break;
   }
   if(p.tool===31)turns.push(p);
  }
  if(!air.steer(live,now,turns.sort(compare),launch))return false;
  log.splice(at,0,a);cursor++;
  return true;
 }
 // Renewals may arrive behind another player's command or with
 // untouched future inputs already waiting. Keep the sorted journal
 // intact for subsequent replays, including equal-tick tie breakers.
 function insertRenewal(a){
  if(!game.renew||a.tool!==17&&a.tool!==20&&a.tool!==22)return false;
  let at=cursor;
  while(at&&compare(a,log[at-1])<0){
   const other=log[--at];
   if(a.tool===17||a.tool===22&&other.owner===a.owner)return false;
  }
  if(a.tool===20&&at<cursor){
   // A start ahead of another start on the same tick is equivalent.
   // Never move traffic ahead of the first call that actually ran.
   if(!(log[at].tool===20&&log[at].tick===a.tick)){
    let j=at;
    while(j&&log[j-1].tool!==20&&log[j-1].tool!==33)j--;
    if(!j)return false;
   }
  }
  if(!game.renew(world,a,now))return false;
  log.splice(at,0,a);cursor++;return true;
 }
 // A solo batch may pause between two exact steps. The token ties
 // each credit to one request, even across a reset or stale reply.
 let pending=null,offered=-1,restoreGoal=-1,repair=null;
 // A correction normally discards old sound and flash events. A new
 // close-range launch can already have hit before it reached this page.
 // Keep its real impact, never play the history of a room on entry.
 let displayed=-1,recovery=null;
 const shotKey=(a,tick)=>a.owner+':'+a.seed+':'+tick;
 function repairImpact(b,first){
  const at=now+1;
  // The pose cache limits how far a contact-free launch can be
  // inserted. It must not also limit how long a real hit survives
  // after a repair. A new verified shot can arrive throughout the
  // receipt window. Unrelated old blasts stay silent.
  if(at+receiptSpan<restoreGoal)return;
  const jet=s.effects[first];
  if(!jet?.impact||jet.k!==15)return;
  const fresh=(at>displayed&&at+crewSpan>=restoreGoal)||recovery.added.has(shotKey(b,at-b.age));
  if(fresh)jet.recovered=true;
  // The final three steps reach the page normally. Keep new ones there,
  // suppress previously presented ones, rescue earlier unseen bursts.
  if(fresh===(at+3>=restoreGoal))return;
  for(let i=first;i<s.effects.length;i++){
   const e=s.effects[i];if(i!==first&&e.k!==1)continue;
   if(fresh)recovery.save.push(e);else recovery.hide.add(e);
  }
 }
 function solve(shown){
  const began=options.clock?options.clock():0;
  // Keep wall time out of the world, projectile, and room history.
  // Only tag new presentation events after the step has finished.
  // A player can be alone by the time an earlier crew shot arrives.
  // Measure from the motor itself, independently of current seat leases.
  const from=began&&game.crewFlights&&s.rounds.length?s.effects.length:-1;
  const sample=meter&&advance.crew&&!restoring?meter:null;
  if(meter){
   s.workMeter=s.chips.workMeter=sample;
   if(sample)sample.from=began;
  }
  world.step(shown);
  if(options.clock){
   const cost=options.clock()-began;
   spent+=cost;
   if(sample){
    sample.steps++;sample.world+=Math.max(0,cost);
    if(cost>=17)sample.heavy++;
    if(cost>sample.peak)sample.peak=cost;
    sample.cloud=Math.max(sample.cloud,s.chips.active.length);
    sample.pool=Math.max(sample.pool,s.chips.all.length);
   }
  }
  if(from>=0)for(let j=from;j<s.effects.length;j++){
   const e=s.effects[j];if(e.k===15&&e.impact)e.contactAt=began;
  }
  options.stepped?.();
 }
 function advance(tick,actions,permit=0,more=0,stop=false){
  const resume=more?pending:null;
  if(more){
   if(!resume||resume.permit!==more)return;
   tick=resume.tick;actions=[];permit=more;
   if(stop){pending=null;send(tick);return;}
  }
  if(meter)meter.began=meter.ready&&advance.crew&&!more&&!permit?meter.clock():0;
  pending=null;
  if(actions.length){
   let stamp=resetTick;
   for(const a of actions)if(a.tool===250&&a.tick>stamp){stamp=a.tick;}
   if(stamp>resetTick){
    // A reset can arrive behind another player's first commands of
    // the new round. Replay both queued and already applied commands
    // after the marker, deduplicating them with this delivery below.
    if(log.length&&log[log.length-1].tick>stamp){
     // A late action may have executed at a different time on the old
     // world. Restore its original tick before rebuilding the identity
     // set, or a delayed copy of that same launch can fire a second time.
     const retained=[];
     for(const a of log){
      if((a.posted??a.tick)<=stamp)continue;
      retained.push(originalTime(a));
     }
     actions=retained.concat(actions);
    }
    displayed=-1;recovery=null;
    repair=null;resetTick=stamp;log.length=0;late=0;seen.clear();peak=0;restoring=false;offered=-1;
    while(lapses[0]?.[0]<stamp)lapses.shift();
    passed=0;told=-1;
    // A reset marker is normal on entry. Reuse the pristine level
    // already constructed at boot unless a rule or action ran.
    if(cursor||world.tick||s.total||s.built||dust.seen.length){begin();}
    else{now=0;settled=-1;cursor=0;resetImage=true;}
   }
   // If the network delivered a command inside a completed active interval
   // we need to rebuild that interval. A preceding idle span costs no steps.
   let redo=false,first=now,reorder=false,shiftedRows=null;
   let conflict=null,receipts=null;
   // The seat can report a recent launch in the same delivery as an
   // older durable shot. Reconcile the oldest one against the last
   // *applied* action. An untouched future entry cannot affect it.
   if(actions.length>1)actions=actions.slice().sort(compare);
   // Only the original queued suffix is sorted. Flight insertion moves
   // it along with cursor, so keep its scan position relative to cursor.
   const waiting=log.length-cursor;
   let incoming=0,queued=0;
   for(let a of actions){
    if(a.tick<=resetTick||a.tool>(game.lastAction??9)||a.tool===250)continue;
    if(!accept(a))continue;
    if(a.tool===0&&a.owner&&displayed>=0&&a.tick+325+receiptSpan>=displayed)
     (receipts??=[]).push(a);
    // An accepted relay can be a few turns behind the picture.
    // A clear flight has not touched the simulation. Reconstruct
    // each of its thrust and gravity steps against the scene that
    // actually existed. Never move an impact or shift its timestamp.
    if(a.tick<settled&&!redo&&cursor&&air&&(!full||restoring)&&
      (a.tool===0||a.tool===9&&game.crewFlights)&&a.owner&&insertFlight(a))continue;
    if(a.tick<settled&&!redo&&cursor&&(insertBreach(a)||insertRenewal(a)))continue;
    if(a.tick<settled||cursor&&compare(a,log[cursor-1])<0){
     const steering=game.id===5&&a.tool===31;
     const pilot=game.crewFlights&&a.tool===31&&air?.guidance&&now-a.tick<air.guidance.length&&
      world.state.longshots?.get(a.owner);
     const lag=now-a.tick;
     const turn=pilot&&(pilot.id&65535)===a.ox&&pilot.age+Math.max(0,pilot.end-1)>=lag;
     // An ended shot still owns its slot. A turn after that impact
     // cannot steer it, but belongs in the log if an earlier turn
     // later changes the flight. The impact step itself must replay.
     if(turn&&!steering&&!redo&&pilot.end>lag){
      let at=cursor;
      while(at&&compare(a,log[at-1])<0)at--;
      log.splice(at,0,a);cursor++;continue;
     }
     // The same pilot and missile model runs on all three regular
     // maps. Only replay a turn along a proven contact-free flight.
     if((steering||turn)&&air&&!redo&&insertSteering(a))continue;
     if(game.crewFlights&&!redo&&!restoring&&a.tick===now&&a.owner){
      if((a.tool===0||a.tool===9)&&insertLaunch(a))continue;
      if(!steering&&sameTickControl(a)&&insertControl(a))continue;
     }
     // A command that comes behind a turn already shown belongs in the
     // past. Where solving the round again would hold this player up, it
     // goes off now, and the cities agree again at the next rebuild.
     // Never postpone an old shot across Restore ship. A chronological
     // replay can still award points earned before the repair.
     // Sink and pump are opposing switches. Retiming a late switch
     // could undo its successor on this peer but not on a late join.
     // Keep late guidance on its original side of a detonation or repair.
     // A single tick can put the leading axle over the edge. A
     // Runaway brake and its dispatch must keep their original ticks.
     const train=game.id===2&&a.tool===43;
     // A trajectory that already hit is no longer eligible for a
     // flight-only insertion. Preserve the impact rather than firing
     // it into a different structure after the player's stall.
     const demolition=advance.crew&&game.crewFlights&&(a.tool===0||a.tool===8||a.tool===9);
     const exact=train||demolition||a.tool===0&&a.mat===250||game.orderedImpacts&&(a.tool===70||a.tool===71)||steering||turn||shipPump(a)||game.id===5&&redo||restoresShip(a)||game.id===5&&s.site.keepShotTick?.(a);
     if(spent>patience&&!restoring&&!exact&&(!shipRestore||compare(a,shipRestore)>0)&&!options.silent?.()){
      const shifted={...a,posted:a.posted??a.tick,tick:Math.max(now,settled,log[cursor-1]?.tick??0)+1};
      const edit=a.tool===26||(game.id===2||game.id===102)&&(a.tool===30||a.tool===31)||a.tool===5&&(game.id===2||game.id===4||game.id===5||game.id===102);
      let crosses=edit&&a.owner&&!game.orderedImpacts&&crossesEdit(a,shifted.tick,actions);
      if(game.id===5&&(a.tool===0||a.tool===9)){
       incoming=nextRestore(actions,incoming,actions.length,a,shifted.tick);
       queued=nextRestore(log,cursor+queued,cursor+waiting,a,shifted.tick)-cursor;
       // Even a shot sorted before a repair on the same tick cannot
       // travel before that repair. Preserve any earlier impact and score.
       crosses=incoming<actions.length||queued<waiting;
      }
      if(crosses)redo=true;
      else{
       // A later turn in this batch may require exact replay. Keep
       // the original launch relative to the moving applied prefix.
       if(game.id===5&&actions.length>1)(shiftedRows??=[]).push([log.length-cursor,a]);
       a=shifted;late++;
      }
     }else redo=true;
    }
    if(redo&&!conflict)conflict={tool:a.tool+1,age:Math.max(0,now-a.tick),cost:Math.round(spent)};
    if(!reorder&&log.length&&compare(a,log[log.length-1])<0)reorder=true;
    first=Math.min(first,a.tick);log.push(a);
   }
   if(redo&&shiftedRows){
    for(const [offset,a] of shiftedRows)log[cursor+offset]=a;
    late-=shiftedRows.length;reorder=true;
   }
   // An earlier shifted shot could otherwise land after the ship
   // repair that should have cleared it. No additional replay is started.
   if(redo&&late){
    for(let j=0;j<log.length;j++)if(log[j].posted!=null){
     log[j]=originalTime(log[j]);reorder=true;
    }
   }
   // Most messages extend an already ordered journal. A late edit
   // still uses the same stable ordering before the next simulation.
   if(reorder)log.sort(compare);
   // A page whose thread began again saw all that is past.
   const recent=options.resume&&full?0:150;
   const oldNews=redo||!cursor&&first+recent<tick&&log.length&&log[0].tick+recent<tick;
   // begin clears restoring. Preserve the fixed arrival target even
   // if a second delayed action forces us to reconstruct an earlier turn.
   if(oldNews&&!restoring)restoreGoal=tick;
   if(redo){
    repair=conflict;begin();
    if(displayed>=0&&advance.crew&&game.crewFlights&&!options.silent?.()){
     // A second correction restarts the solve. Retain which inputs arrived
     // but discard the superseded trajectory and every pending burst.
     recovery={added:recovery?.added??new Set(),save:[],hide:new Set()};
     s.repairImpact=repairImpact;
    }
   }else now=first;
   if(recovery&&receipts)for(const a of receipts)recovery.added.add(shotKey(a,a.tick));
   if(oldNews){
    restoring=true;
    // A crew's city has one timeline, so it is solved whole.
    if(advance.crew){lapses.length=0;told=-1;}
    // While a player alone had no thread, the clock ran on without it.
    else if(stood>resetTick&&!game.orderedImpacts)lapses.push([stood,restoreGoal]);
    stood=-1;
   }
  }
  // When the display falls behind, simulate a longer interval per
  // handoff. Keep every contact, event and dust source in order and
  // always encode the final sample of the interval.
  // Finish the exact history we started with, even if the live
  // clock advances faster than a busy device can replay it. Credit
  // subsequent time as normal backlog, with controls and poses live.
  // A shared structure has one timeline. Advancing the clock without
  // stepping a busy world changes impacts, cracks and player scores
  // permanently, even after the slow client catches up. Idle spans
  // still jump to the next command. Amortize presentation only.
  const shared=advance.crew&&game.crewFlights;
  const requested=tick;
  if(restoring&&restoreGoal>=0)tick=Math.min(tick,restoreGoal);
  const lag=resume?resume.lag:tick-now;
  let batch=resume?resume.batch:shared&&lag>crawl?16:lag>84&&!s.moves.awake?12:lag>24?8:lag>8?5:3;
  let n=resume?resume.n:0;
  // Keep solving the whole request. During heavy work also release
  // the confirmed transforms of the previous scene between its normal
  // snapshots. Never drain geometry edits or advance replay history.
  if(options.later)s.later=restoring?null:options.later;
  // Allow fast replay steps to share a worker handoff. Wall time
  // controls only the progress message, never the steps or their order.
  const replayClock=restoring&&options.clock,started=replayClock?replayClock():0;
  const clock=!restoring&&lag>4&&options.clock;
  let last=resume?resume.last:clock?clock():0;
  while(now<=tick){
   const action=log[cursor];
   if(action&&action.tick<=now){
    // A new action gets a picture on its first solved tick, even
    // when the previous packets were catching up in longer batches.
    if(!restoring&&lag>24&&cursor+1===log.length)batch=Math.min(batch,n+1);
    if(restoresShip(action)){
     // The room keeps running. Neither a delayed projectile nor the
     // collision history of the discarded debris belongs on the new deck.
     shipRestore=action;
     if(air){air.close(s);air=null;}
     dust=new Fallout(game.id===102?2:false);dust.update=true;resetImage=true;
    }
    const first=s.effects.length;world.act(action);dust.add(s.effects,first,now);settled=now;cursor++;
    if(restoring&&now+3<tick)s.effects.length=0;
    continue;
   }
   if(now===tick)break;
   if(!world.busy){
    now=action?Math.min(tick,action.tick):tick;
    continue;
   }
   // A page that cannot solve as fast as its room plays lets the clock
   // run on without it: the fall it shows is slower, and every shot still
   // goes off within this much of its time.
   while(lapses[passed]?.[1]<=now)passed++;
   if(passed===lapses.length&&requested-now>crawl&&!restoring&&!shared&&!game.orderedImpacts&&!options.silent?.())
    lapses.push([now,Math.min(tick,action?action.tick:tick,requested-crawl+15)]);
   if(lapses[passed]?.[0]<=now){
    if(air){air.close(s);air=null;}
    now=settled=Math.min(lapses[passed][1],tick,action?action.tick:tick);
    continue;
   }
   // History has a moving finish line. Reconstruct all contacts, but
   // transfer only a progress message between batches. Let the next
   // request carry newer shots or a reset before advancing again.
   if(restoring){
    // During a Zombies rejoin an impact can trigger a secondary blast
    // before the normal first batch ends. Check the time budget after
    // each completed step so a busy worker can report progress sooner.
    const burst=game.orderedImpacts&&replayClock?1:s.moves.awake>92?12:s.chips.active.length>2000?24:72;
    if(n++>=burst&&now+3<tick&&(!replayClock||n>240||replayClock()-started>=42)){
     deliver({sync:true,tick:now,goal:tick,repair});repair=null;
     return;
    }
    // A shot delivered immediately after catching up still needs
    // the preceding poses. Only record the tail of a long replay.
    if(advance.crew&&game.crewFlights&&s.field.ceiling&&tick-now<=crewSpan+10){
     if(!air)air=new Airgap(s,crewSpan,game.id===4||game.id===5||game.id===102?world.rules.floor:.01);
     air.mark(s,now);
    }
    const first=s.effects.length;solve(false);now++;settled=now;dust.add(s.effects,first,now);
    if(now+3<tick)s.effects.length=0;
   }else{
    // Preserve the intermediate sounds and poses of a live impact.
    if(n++>=batch)break;
    // The forecast and the network have different lifetimes. Keep
    // a short record of actual poses through the full shared collapse
    // even after a speculative solver retires or a new player joins.
    if(now>=until){
     const block=advance.crew&&world.state.block;
     if(advance.crew&&s.field.ceiling&&(game.crewFlights||block&&world.tick-block.fire<1200)){
      const span=crewSpan;
      if(!air)air=new Airgap(s,span,game.id===4||game.id===5||game.id===102?world.rules.floor:.01);
      else if(air.history.length!==span+10)air.resize(span);
     }else if(air){air.close(s);air=null;}
    }
    if(air)air.mark(s,now);
    const watching=shared&&lag>8&&now>=until&&n<batch&&now+1<tick&&s.rounds.length>0&&!options.silent?.();
    const first=s.effects.length;solve(now+1>=tick||n>=batch);now++;settled=now;dust.add(s.effects,first,now);
    // Publish the completed collision, cuts and score together. Don't
    // leave a hit sitting inside a batch while fourteen more steps of
    // falling debris are computed. The next turn resumes at this tick.
    if(watching){
     let hit=false;
     for(let i=first;i<s.effects.length;i++){
      const e=s.effects[i];if(e.k===15&&e.impact){hit=true;break;}
     }
     if(hit)break;
    }
    if(clock&&n<batch&&now<tick&&limit>1&&s.moves.awake&&clock()-last>=20){
     const q=positions(s,limit,true);
     deliver({...q,preview:true,sample,at:s.f,behind:tick-now});
     last=clock();
    }
    if(permit&&n<batch&&now<tick){
     pending={permit,tick,lag,batch,n,last};
     deliver({more:permit,tick:now});
     return;
    }
   }
  }
  send(requested);
 }
 advance.chart=(end,span)=>{
  until=end;
  if(end>now&&s.field.ceiling&&world.state.block){
   if(!air)air=new Airgap(s,span,game.id===4||game.id===5||game.id===102?world.rules.floor:.01);
   else air.resize(span??98);
  }else if(air&&!advance.crew){air.close(s);air=null;}
 };
 advance.join=a=>{
  if(!air||!world.state.block||pending||restoring||full||!a.owner||a.tool!==0||
    cursor!==log.length||!cursor||a.tick<=resetTick||a.tick<=log[cursor-1].tick)return null;
  const patch=air.shot(a,now,true);
  if(patch?.partial)return patch;
  if(!patch||!accept(a))return null;
  log.push(a);cursor++;
  s.rounds.push(patch.round);
  return patch.rows;
 };
 // A lone shooter in a shared city still owns a public timeline.
 // A replay or a spectator joining mid-collapse must see the same
 // load thresholds, never a private skipped interval.
 advance.teamCity=!!options.teamCity&&(game.id===2||game.id===102||game.id===4||game.id===5||game.id===101)&&!!game.crewFlights;
 if(advance.teamCity)advance.crew=true;
 begin();
 // A page that has the street already waits for the round it stands in.
 if(!options.resume)send(0);
 return advance;
}
