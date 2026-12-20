// Outbreak splitPack.js. The room provides a checked 3D road graph.
// Keep the selector local to an admission, never on a shared formation.
import {gateStops} from './gardenCollision.js';
import {concealed} from './entry.js';
import {entrySites} from './entrySites.js';
import {emergenceSpan} from './emergence.js';
import {scaleOf} from './combat/anatomy.js';
import {state} from '../state.js';
import {formation} from './encounters.js';
import {blastStagger} from './sourceLunge.js';
const waves={streetMin:21,streetMax:34};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const bearing=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]);

// A burst posts 121 before testing the crew and the pack. A Rose save
// can post another cue in between. A corpse, preview or old report alone
// must never prime a fuse during a later sight check.
const bursts=new WeakMap();
function currentBurst(w,source){
 if(w?.phase!=='playing'||!w.enemies.includes(source))return;
 const active=bursts.get(source);
 if(active?.at===w.time)return active;
 for(let i=w.events.length-1;i>=0;i--){
  const cue=w.events[i];
  if(cue.at!==w.time)break;
  if(cue.kind!==121||cue.mat!==source.id)continue;
  const wave={at:w.time,damage:formation(w.wave).hp*1.85};
  bursts.set(source,wave);
  return wave;
 }
}

// The first exposed neighbour gets the short beat. In a tight triangle
// leave the other fuse a quarter second behind it, even when the far
// shoulder was visited first. Both starts fall inside the .35 s voice
// window. From here the ordinary .78 s action owns ice, slow and saves.
function prime(w,wave,e,r){
 if(e.action===1)return;
 e.action=1;e.actionAt=Math.fround(w.time);e.actionArg=0;
 e.windup=e.stuck=0;e.best=999;e.progress=w.time;
 const first=wave.first;
 if(!first||r<wave.range||r===wave.range&&e.id<first.id){
  if(first)first.actionAt=Math.fround(w.time);
  e.actionAt=Math.fround(w.time-.25);
  wave.first=e;wave.range=r;
 }
}

// survival.burst asks the room navigator for exposure immediately before
// applying splash. Reuse that exact ray and range, including loose steel.
// Only a lethal transfer to another Bloater spends its damage here. Leave
// one shootable HP until the posted fuse runs out, so deal() cannot recurse
// through the whole pack on the first tick. The ordinary finish still owns
// the kill, assist split, drop, crater and single blast report.
function blastExposure(game,nav,source,e){
 if((e.kind!==4&&e.kind!==0&&e.kind!==1)||!(e.hp>0)||e.dead||e.crawl||
    e.action>=10||e.falling||e.iceTicks||e.standHeavy||nav.voiceGuest||game.outbreakNav!==nav)return true;
 const w=game.outbreak,wave=currentBurst(w,source);
 if(!wave||!w.enemies.includes(e))return true;
 const r=Math.hypot(e.x-source.x,e.y-source.y,e.z-source.z);
 if(!(r<4.2))return true;
 const strength=1-r/4.2;
 const lethal=w.gifts?.thorn||Math.fround(e.hp-wave.damage*strength)<=.00025;
 if(e.kind!==4){
  if(!lethal&&w.carillon?.pulse?.actor!==e.id)blastStagger(nav,source,e,w.time,strength);
  return true;
 }
 prime(w,wave,e,r);
 if(!lethal)return true;
 const p=wave.owner??=w.players.find(p=>p.id===source.lastOwner&&!p.flightOwner)||
  w.players.find(p=>p.killAt===w.time&&!p.flightOwner);
 if(p){
  e.lastOwner=p.id;e.helpers|=p.mark;p.hitAt=w.time;
 }
 e.hitAt=w.time;e.hp=Math.min(e.hp,1);
 return false;
}
// Bind once per navigator, including replacements after a map resync.
// Frames never advance a fuse or scan a roster. Only the writer's live
// burst has both the dead source and its just-posted receipt in the room.
const boundWaves=new WeakSet();
export function bindBloaterWaves(nav,game=state){
 if(!nav?.clear||boundWaves.has(nav))return;
 boundWaves.add(nav);
 const clear=nav.clear;
 nav.clear=function(source,e){
  const open=clear.call(this,source,e);
  if(!open||source.kind!==4||source.hp!==0)return open;
  return blastExposure(game,nav,source,e);
 };
}
if(typeof on==='function')on('frame',()=>bindBloaterWaves(state.outbreakNav));

// The lead may still be behind a hedge. Compare approaches from the point
// where it will break cover, and include the turn in its travel distance.
function approach(nav,p,lead){
  let q=lead,walk=0;
  for(let i=0;i<6;i++){
    if(nav.visible(q,p))return {angle:bearing(p,q),length:walk+distance(p,q),reveal:distance(p,q)};
    const step=nav.waypoint(q,p);
    if(!nav.visible(q,step))break;
    walk+=distance(q,step);q=step;
  }
}

// Require a short, clear run away from both approaches. Check the street
// itself as well as existing pursuers so a wall can't complete the trap.
function escape(g,angle,turn){
  const {p,nav}=g;
  for(const offset of [0,.45,-.45,.9,-.9]){
    const a=angle+turn/2+Math.PI+offset;
    if(Math.abs(turn)/2+Math.abs(offset)>.5*Math.PI-.12)continue;
    // A single ray can graze the corner between two blocked cells. Leave
    // enough room for a small steering error on either side of the run.
    if([0,.12,-.12].every(delta=>{
      const end=[p[0]+5*Math.cos(a+delta),p[1]+5*Math.sin(a+delta)];
      return nav.open(...end)&&nav.visible(p,end)&&!g.actors.some(z=>!z.dead&&distance(z.p,end)<6);
    }))return true;
  }
  return false;
}

// Move one existing wing to a second shoulder. Leave the first call of
// each round together. Introduce one small turn in the first runner round.
function splitWing(g,lead,slot){
  const {plan,p,nav,wave,time}=g,first=wave===5;
  if(!plan.pack||slot<(plan.nextSplit??(first?6:wave===10?4:3))||
     time<plan.splitRest||g.health<60||time-g.runStats.lastHit<5||
     g.stumble||g.downTime||g.ride||g.world.house?.entered.has(p)||g.coop?.localDown||
     g.coop?.peers.some(q=>q.down)||g.actors.some(a=>!a.dead&&distance(a.p,p)<10))return;
  // A recently fallen runner close by means the last pair nearly reached
  // the player. Even a successful last-second escape deserves a breather.
  if(first&&(plan.splitRest||g.health<90||g.pending<=2||g.actors.some(a=>!a.dead||distance(a.p,p)<10)))return;

  const route=approach(nav,p,lead);
  if(!route||route.length>waves.streetMax+4)return;
  const target=first?43:wave===10?84:[85,125,105][(wave+slot)%3];
  let best,score=Infinity;
  for(const q of nav.spawn){
    const d=distance(p,q),lag=Math.abs(route.length-d);
    if(d<g.streetMin||d>waves.streetMax||lag>4||!nav.open(...q))continue;
    const gap=bearing(p,q)-route.angle,turn=Math.atan2(Math.sin(gap),Math.cos(gap));
    const degrees=Math.abs(turn)*180/Math.PI;
    if(degrees<(first?27:42)||degrees>(first?72:wave===10?130:149))continue;
    const cost=Math.abs(target-degrees)+lag*5;
    if(cost>=score||distance(q,lead)<10||!nav.visible(p,q)||!escape(g,route.angle,turn))continue;
    if(g.coop?.peers.some(peer=>peer.p&&!peer.dead&&distance(peer.p,q)<waves.streetMin))continue;
    if(g.actors.some(a=>!a.dead&&distance(a.p,q)<2))continue;
    best=q;score=cost;
  }
  if(!best)return;
  if(!plan.splitRest&&!g.noticeTime&&!g.quest.recording&&!g.quest.firstLight&&!g.rainCheck.active){
    g.notice='RUNNERS   /   TWO APPROACHES';g.noticeTime=1.5;
  }
  plan.nextSplit=slot+(wave===10?6:wave<25?5:slot%2?3:5);
  plan.splitRest=time+1.15;
  return best.slice();
}

// Convert a single checked room exit to the source's planar road graph.
// A turn stays on its own deck. Never infer a path from two clear ends.
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>[p.x,p.z];
const polar=(p,d,a)=>[p.x+d*Math.cos(a),p.z+d*Math.sin(a)];
const turns=[43,38,48,33,53,28,59,65,71];
const laterTurns=[0,-12,12,-24,24,-38,38];
function site(nav,p,x,z){
 const y=nav.floor(x,p.y,z,true);
 if(y==null||Math.abs(p.y-y)>1.2)return;
 const q={x,y,z};
 if(!nav.inPool?.(q))return q;
}
function link(nav,a,b){
 return !gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z)&&nav.clear(a,b)&&
  (!nav.clearLoose||nav.clearLoose(a.x,a.y+.35,a.z,b.x,b.y+.35,b.z,1.46))&&nav.connected(a,b);
}
function nearbyFallen(w,p){
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i];
  // simulation.js expires an ordinary kill at .92 s. Its 1.4 s
  // lifetime belongs to a vehicle ragdoll, never this rifle kill.
  if(w.frame-Math.round(e.at*20)>=19)break;
  if((e.kind===104||e.kind===105)&&flat(e,p)<10)return true;
 }
 return false;
}
// Later calls already have a banked doorway. Recover its remaining
// corners just as entry.exitAim does, without advancing the actor.
function corners(nav,head){
 if(head.action===12&&head.actionArg<0){
  const code=-1-head.actionArg;
  return entrySites(nav.map)[code>>4]?.route.slice(code&3,1+(code>>2&3));
 }
 return head.route;
}
function streets(w,nav,p,head,wing){
 const player=point(p),lead=point(head);
 const coords=new Map([[player,p],[lead,head]]),path=[lead];
 for(const node of corners(nav,head)||[]){
  const xy=point(node);coords.set(xy,node);path.push(xy);
 }
 let last;
 const road={
  open(x,z){
   last=site(nav,p,x,z);
   return !!last;
  },
  visible(a,b){
   let q=coords.get(b);
   if(!q&&last&&b&&b[0]===last.x&&b[1]===last.z)q=last;
   const from=coords.get(a);
   return !!from&&!!q&&link(nav,from,q);
  },
  waypoint(q){return path[path.indexOf(q)+1];},
  spawn:[]
 };
 const partners=w.players.filter(q=>q!==p&&!q.away&&!q.flightOwner);
 const g={plan:{pack:w.wave<=10?2:3},p:player,nav:road,wave:w.wave,time:w.time,health:p.hp,pending:w.left,
  streetMin:waves.streetMin,
  runStats:{lastHit:p.hurtAt},downTime:p.downUntil,stumble:p.bloomTicks,ride:p.rescueAt,
  actors:[],world:{},noticeTime:0,quest:{recording:w.lastCall?.stage==='record',firstLight:w.firstLight||w.teamLight},
  rainCheck:{active:w.rain?.left},coop:partners.length?{peers:partners.map(q=>({p:point(q),down:q.hp<=0}))}:null};
 if(wing){
  for(const e of w.enemies)if(e!==wing&&e!==head&&e.hp>0)g.actors.push({p:point(e)});
  for(let i=w.events.length-1;i>=0;i--){
   const a=w.events[i];
   if(a.kind!==123||a.mat!==4)continue;
   g.plan.splitRest=a.at+1.15;
   break;
  }
 }
 return {g,lead};
}
function select(w,nav,p,head,slot,only,wing){
 const {g,lead}=streets(w,nav,p,head,wing);
 if(only){
  g.nav.spawn.push(point(only));
  g.pending=w.total-slot;
 }else{
  const route=approach(g.nav,g.p,lead);
  if(!route||route.length>38)return;
  // Short streets and ship decks often end before the donor's 21 m
  // verge. Only a later solo pack may use a nearer, fully visible pair.
  if(wing&&nav.solo&&route.length<waves.streetMin)g.streetMin=13;
  if(route.length<g.streetMin-3.8)return;
  // Try the original target first, then the rest of its allowed arc.
  // These are road candidates only. splitWing still tests lag, angle,
  // separation, crew safety and the five-metre escape fan on the live map.
  const r=Math.max(g.streetMin+.2,Math.min(33.8,route.length));
  const center=w.wave===5?0:w.wave===10?84:[85,125,105][(w.wave+slot)%3];
  for(const delta of center?laterTurns:turns)for(const sign of [-1,1]){
   const a=route.angle+sign*(center+delta)*Math.PI/180;
   g.nav.spawn.push(polar(p,r,a));
   if(r>23.2)g.nav.spawn.push(polar(p,r-2,a));
  }
 }
 const chosen=splitWing(g,lead,slot);
 if(!chosen)return;
 return {second:site(nav,p,...chosen),notice:g.notice};
}
// The selector needs to see a lane. The runner need not be standing
// on it yet. Keep a checked interior entrance, or begin below the same
// cracked deck or street as the other arrivals. Check the lower deck
// too, against every survivor, before allowing a breach.
function enterLane(w,nav,at,kind=5){
 if(at.route?.length)return !at.rise&&concealed(nav,at,w.players,kind)?at:undefined;
 // At time zero even the first palm is .118 m below the opening.
 // Use the standing silhouette to cover the full depth of that pose.
 const depth=1.92*scaleOf({kind})+.105;
 if(!concealed(nav,{x:at.x,y:at.y-depth,z:at.z},w.players,kind))return;
 return {...at,group:'rubble',rise:true,ship:nav.map===5};
}
export function planPack(w,nav,p,at,slot,aim,group){
 if(w.wave!==5||w.packSplit||slot<6||w.left<=2||w.enemies.length||p.hp<90||
    w.frame-Math.round(p.hurtAt*20)<100||p.bloomTicks||p.rescueAt||nav.inPool?.(p)||
    !nav.floor||!nav.connected||!nav.clear||nearbyFallen(w,p)||
    w.players.some(q=>!q.away&&!q.flightOwner&&q.hp<=0))return;
 function offer(head){
  const pick=select(w,nav,p,head,slot);
  if(!pick?.second||!enterLane(w,nav,pick.second))return;
  head=enterLane(w,nav,head);
  if(!head)return;
  Object.assign(group,{...pick,head,p,slot,revision:nav.grid?.revision});
  return head;
 }
 const ready=offer(at);
 if(ready)return ready;
 // When a building is gone, the ordinary fallback is a short rubble
 // entrance. Look for a real pair of surviving streets before using it.
 if(at.route?.length||aim===null)return;
 const axis=-Math.PI/2-aim;
 for(const turn of [0,.75,-.75,1.5,-1.5,Math.PI]){
  const a=site(nav,p,...polar(p,21.8,axis+turn));
  if(!a||!link(nav,p,a)||w.players.some(q=>q!==p&&!q.away&&!q.flightOwner&&flat(q,a)<21))continue;
  const lane=offer(a);if(lane)return lane;
 }
}
// A group is admitted synchronously under the live cap. Only this call
// may admit the wing. A lost exit, occupied landing or intervening cut
// falls through to the ordinary structural search without losing a slot.
export function confirmWing(w,nav,group){
 const {second,p,slot,actor,head,revision}=group;
 if(!second||!actor||actor.hp<=0||revision!==nav.grid?.revision||w.packSplit||
    w.enemies.some(e=>e!==actor&&e.hp>0&&(flat(e,second)<2||flat(e,p)<10)))return;
 const live=site(nav,p,head.x,head.z);
 if(!live||Math.abs(live.y-head.y)>.08)return;
 const checked=select(w,nav,p,head,slot,second)?.second;
 if(checked&&Math.abs(checked.y-second.y)<.08)return enterLane(w,nav,checked);
}
export function callWing(w,group){
 // Synchronise the release behind cover with the last hand clearing
 // the lip. Leave ordinary arrivals alone if the second landing failed.
 if(group.actor.action===12)group.actor.actionAt=w.time+emergenceSpan-.2;
 w.packSplit=true;
 announce(w,group.actor,group.second,group.notice);
}
function announce(w,lead,b,notice){
 w.events.push({kind:123,owner:lead.id,weapon:0,tier:notice?0:1,x:b.x,y:b.y,z:b.z,mat:4,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
}

// Only replace a new entrance, before its first rendered frame. Never
// take a board reservation or interrupt a body already in motion. Keep
// its old doorway and route intact until every new check has passed.
export function stageRubble(w,nav,p,e,q){
 if(!q||e.action!==10&&e.action!==12||e.actionAt!==w.time||e.falling||
    w.players.some(a=>!a.away&&!a.flightOwner&&flat(a,q)<5.5)||
    w.enemies.some(a=>a!==e&&a.hp>0&&flat(a,q)<1.3)||!link(nav,q,p)||!enterLane(w,nav,q,e.kind))return false;
 nav.routes?.delete(e);
 e.action=10;e.actionArg=nav.map===5?1:0;
 e.x=Math.fround(q.x);e.y=Math.fround(q.y);e.z=Math.fround(q.z);
 e.yaw=Math.fround(Math.atan2(e.x-p.x,e.z-p.z));
 return true;
}

// waves.js earlySite and streetEntry. A distant last doorway can leave
// an empty deck for twenty seconds. Prefer a visible 22 m approach,
// then try a shorter stretch of the same street if the deck ends early.
export function stageTail(w,nav,p,e){
 if(!nav.solo||w.players.length!==1||!nav.floor||!nav.trace||!nav.connected||
    flat(p,e)<24||p.rescueAt||p.gear.post||nav.inPool?.(p)||!(Math.hypot(p.dropX,p.dropZ)>.2))return;
 const lead=w.enemies[w.enemies.length-2];
 const follow=!w.left&&lead?.hp>0&&flat(lead,p)>8&&nav.clear(p,lead)&&
   (lead.x-p.x)*p.dropX+(lead.z-p.z)*p.dropZ>0;
 const front=follow?Math.atan2(lead.z-p.z,lead.x-p.x):Math.atan2(p.dropZ,p.dropX);
 const side=e.flank||1;
 for(const d of [22,16.5,13.5])for(const turn of [.32,-.32,.15,-.15,.55,-.55]){
  const q=site(nav,p,...polar(p,d,front+side*turn));
  if(q&&!w.enemies.some(a=>a!==e&&a.hp>0&&flat(a,q)<2.5)&&stageRubble(w,nav,p,e,q))return;
 }
}

// hunt.js wing() and waves.js escort(). Stagger the second rank behind
// the leader, mirroring it when one shoulder would land in a new hole.
function beside(w,nav,p,e,lead,side,back){
 const d=flat(lead,p);
 if(d<8||d>waves.streetMax||Math.abs(lead.y-p.y)>1.2||!nav.clear(p,lead))return;
 const x=(lead.x-p.x)/d,z=(lead.z-p.z)/d;
 if(d+back>waves.streetMax)back=-back;
 for(const offset of [side,-side]){
  const q=site(nav,p,lead.x+x*back+z*offset,lead.z+z*back-x*offset);
  if(q&&link(nav,lead,q)&&stageRubble(w,nav,p,e,q))return true;
 }
}
export function stageEscort(w,nav,p,e,slot){
 if(!nav.floor||!nav.connected||!nav.trace||nav.inPool?.(p))return;
 const lead=w.enemies.find(a=>a.kind===4&&a.hp>0&&!a.crawl&&!a.falling&&(a.action===0||a.action===10));
 if(!lead||w.enemies.some(a=>a.hp>0&&a.action<10&&flat(a,p)<8))return;
 // Both escorts remain inside the original 4.2 m blast. Their own
 // flank opens out on the way in, giving time to choose the green coat.
 beside(w,nav,p,e,lead,slot===6?1.22:-1.22,.65);
}

// A second concealed door can be twenty metres farther away than the
// first. Match the lead's walk through the doorway, then fan out from
// the point it comes into view. Leave the distant door if neither
// shoulder has a clear, continuous walk to the survivor.
function doorwayWing(w,nav,p,e,lead,i){
 if(lead.action!==12||flat(e,p)-flat(lead,p)<=4||p.hp<60||w.time-p.hurtAt<5||
    w.enemies.some(a=>a.hp>0&&flat(a,p)<8))return false;
 const {g,lead:origin}=streets(w,nav,p,lead);
 const route=approach(g.nav,g.p,origin);
 if(!route||route.length<10||route.length>32)return false;
 const d=route.length+.94,side=i===1?1:-1;
 for(const angle of [1/d,.15,.32,.48,.61,.78])for(const sign of [side,-side]){
  const q=site(nav,p,...polar(p,d,route.angle+sign*angle));
  if(q&&stageRubble(w,nav,p,e,q))return true;
 }
 return false;
}
function release(w,i){
 // A door opens in .2 s, a climb takes 1.15 s. Synchronize the
 // hidden members on the same release as the new shoulder.
 for(let j=1;j<=i;j++){
  const a=w.enemies[w.enemies.length-1-j];
  if(a.kind===5&&a.action===12)a.actionAt=w.time+emergenceSpan-.2;
 }
}
export function stageWing(w,nav,p,e,slot,i){
 if(e.action!==10&&e.action!==12||!nav.floor||!nav.connected||!nav.trace||nav.inPool?.(p)||
    !nav.solo||w.players.length!==1||p.rescueAt||p.gear.post||w.rain?.left)return;
 const lead=w.enemies[w.enemies.length-1-i];
 // Later trios enter over as many as three writer ticks. A lost member
 // or a delayed retry must never pull the previous call into this one.
 if(!lead||lead.id!==e.id-i||lead.kind!==5||lead.hp<=0||lead.action!==10&&lead.action!==12||
    lead.falling||lead.iceTicks||w.frame-Math.round(lead.actionAt*20)>i)return;
 const first=slot-i;
 // Round five already committed its two approaches in confirmWing().
 if(w.wave===5&&w.packSplit&&w.events.some(a=>a.kind===123&&a.mat===4&&a.owner===lead.id))return;
 // Deal the split on a reproducible group boundary. No persistent
 // per-actor timer, extra spawn, or second call after a host transfer.
 const turn=w.wave===10?first%6===4:first%8===3;
 if(w.wave>=10&&turn&&i===(w.wave===10?1:2)&&w.left>2&&p.hp>=60&&
    w.time-p.hurtAt>=5&&!p.gear.reload&&!p.gear.cycle&&!nav.bellChart&&!p.line&&
    !w.enemies.some(a=>a.hp>0&&flat(a,p)<10)){
  const pick=select(w,nav,p,lead,first,null,e);
  if(pick&&stageRubble(w,nav,p,e,pick.second)){
   release(w,i);
   announce(w,lead,e,pick.notice);
   return;
  }
 }
 // Keep an already readable pair, including its natural separation.
 if(doorwayWing(w,nav,p,e,lead,i)){release(w,i);return;}
 if(e.action!==10||lead.action!==10)return;
 const span=flat(e,lead);
 if(span>3.5||Math.abs(flat(e,p)-flat(lead,p))>1.8)beside(w,nav,p,e,lead,i===1?1:-1,.94);
}
