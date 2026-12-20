import {canHitch,hitch} from './sourceHitch.js';
import {formation} from './encounters.js';
import {collectState} from './collect.js';
import {gateStops} from './gardenCollision.js';
import {state as game} from '../state.js';
import {alarmKind,alarmTicks,alarmReceipt,carAlarmSite,struckAlarmSite} from './lineSignal.js';

// Listen independently of audio, HUD visibility and pickup collection.
// playSurvival sets voiceGuest after electing the writer. Only that
// writer can plant a beacon, even for a shot made by a remote hand.
const alarms=new WeakMap();
if(typeof on==='function')on('frame',()=>{
 if(game.zombies&&game.outbreak&&game.outbreakNav?.voiceGuest!=null&&!game.syncing&&!game.pendingReset&&
    !game.loading&&!game.playing&&!game.replay)tickStreetAlarms(game);
});
export function tickStreetAlarms(s){
 const w=s.outbreak,nav=s.outbreakNav;
 if(!w||!nav||nav.soloPaused||nav.awaitingStart||!nav.floor||nav.voiceGuest&&!w.gifts?.radio||
    nav.map!==2&&nav.map!==101||!Number.isInteger(w.frame)||!Number.isFinite(w.time)||
    !Number.isInteger(w.event)||!w.events)return;
 // A guest receives new world objects but keeps the same navigation.
 // Remember its confirmed switch for a takeover after a busy volley
 // has pushed the original cue out of the 32-event history.
 let q=alarms.get(nav);
 if(!q||q.seed!==w.seed||w.frame<q.frame){
  q={seed:w.seed,frame:-1,seq:0,starts:[],ready:[]};
  alarms.set(nav,q);
 }
 if(q.frame===w.frame)return;
 q.frame=w.frame;
 const first=q.seq;
 q.seq=w.event;
 const g=w.gifts;
 if(g?.radio>0&&g.radio<=alarmTicks&&q.end!==w.frame+g.radio&&w.phase==='playing'){
  q.end=w.frame+g.radio;
  q.alarm=alarmReceipt(w);
  if(q.alarm)q.ready[q.alarm.mat]=q.end+alarmTicks;
 }
 if(nav.voiceGuest)return;
 if(q.alarm){
  // A real radio pickup always wins. Its timer pauses over a break,
  // whereas the street alarm ends with this fight or a lost footing.
  if(!g?.radio||g.radio>alarmTicks||g.x!==q.alarm.x||g.y!==q.alarm.y||g.z!==q.alarm.z)q.alarm=null;
  else if(w.phase!=='playing'||q.revision!==nav.grid?.revision){
   const y=w.phase==='playing'?nav.floor(g.x,g.y,g.z):null;
   if(!Number.isFinite(y)||Math.abs(y-g.y)>.06){g.radio=0;q.alarm=null;}
  }
  q.revision=nav.grid?.revision;
 }
 if(w.phase!=='playing'||g?.radio)return;
 let site,owner=0;
 if(w.event!==first)for(let i=w.events.length-1;i>=0;i--){
  const e=w.events[i];
  if(e.seq<=first)break;
  const frame=Math.round(e.at*20);
  if(frame<w.frame-7||frame<(w.eventFloor||0))break;
  if(!(frame<=w.frame&&Number.isInteger(e.owner)&&e.owner>0))continue;
  site=struckAlarmSite(nav,s.finishes,e,q.ready,w.frame);
  if(site){owner=e.owner;break;}
 }
 // A blast can also trip an intact car without striking its body.
 // Parking switches are dated on the 60 Hz room clock, which keeps
 // advancing while the physics solver sleeps (games/parked.js).
 const list=s.status?.alarms,tick=list&&(typeof time==='undefined'?s.streetTick:time.now*60);
 if(!site&&nav.map===2&&list)for(let i=0;i<list.length&&i<4;i+=2){
  const slot=list[i],at=list[i+1];
  if(!Number.isInteger(slot)||slot<0||slot>=32||!Number.isInteger(at)||
     !(tick>=at&&tick-at<=21)||q.starts[slot]===at)continue;
  q.starts[slot]=at;
  if(q.ready[slot+1]>w.frame)continue;
  site=carAlarmSite(nav,s.finishes,slot);
  if(site)break;
 }
 if(!site)return;
 const {x,y,z,code}=site;
 // The existing radio slot supplies the flashing halo, 18 m sight
 // check, walker/sprinter pathfinding and 20 Hz clock. Planting it
 // directly neither awards a pickup nor performs the radio's mass kill.
 const gifts=w.gifts??={};
 gifts.x=x;gifts.y=y;gifts.z=z;gifts.radio=alarmTicks;
 // After six seconds of noise, give this fixture six seconds to reset.
 q.end=w.frame+alarmTicks;
 q.ready[code]=q.end+alarmTicks;
 q.revision=nav.grid?.revision;
 q.alarm={kind:alarmKind,owner,weapon:0,tier:0,x,y,z,mat:code,seq:++w.event,at:w.time};
 w.events.push(q.alarm);
 if(w.events.length>32)w.events.shift();
 q.seq=w.event;
}

// A solo drop follows a passing walker, then skips towards the survivor.
// Run the source's completely separate movement checks over the ship's and
// town's real deck surfaces. The model and the catch point share one XZ.
const actors=new WeakMap();
function pose(e,nav){
 let a=actors.get(e);
 if(!a){a={p:[0,0],body:e};actors.set(e,a);}
 a.p[0]=e.x;a.p[1]=e.z;a.p.y=e.y;
 a.dead=e.hp<=0||!!e.dead;a.kind=e.kind===1?'sprinter':'walker';
 a.special=e.kind>1||!!e.crawl;a.entry=e.action>=10;
 a.crossing=!!(e.crossing||e.falling||nav.inPool?.(e));
 a.repulse=!!(e.repulse||e.vx||e.vz);
 a.frozenUntil=e.iceTicks>0?Infinity:0;
 a.yaw=e.yaw+Math.PI;
 // Entry clocks alone cannot authorize a ride. Use the same actor's first
 // pursuit sample or a confirmed approach on the ordinary floor mover.
 a.chasedAt=e.meleeRange||e.target&&e.strideUnits?0:null;
 return a;
}
function state(w,p,nav){
 // The same original exclusions live under different names here.
 // A cleared Dead Line may leave a reward ring, which is not a call.
 const light=w.firstLight?.stage;
 const firstLight=light&&light!=='idle'&&light!=='preview'&&light!=='won';
 return {wave:w.wave,state:w.phase==='playing'?'wave':w.phase,plan:formation(w.wave,w.seed),
  runStats:{},world:{vesper:true},boss:w.enemies.some(e=>e.kind===6&&e.hp>0),carillon:w.carillon,
  health:p.hp,cycle:p.gear?.cycle,p:[p.x,p.z],time:w.time,rainCheck:w.rainCheck||{active:!!w.rain?.left},
  windfalls:{pinwheel:{current:w.pinwheel?.points}},highWater:w.highWater,undertow:w.undertow||{call:p.line?.mode>=1&&p.line.mode<=3},
  quest:w.quest||{recording:w.lastCall?.stage==='record',firstLight,calls:collectState(w,nav)?.g.quest.calls},
  parade:w.parade};
}
function allowed(w,p,a,nav){
 // canHitch excludes the entire run after the solo tape catch.
 if(w.skip?.joined||w.paradePass||w.parade?.phase===2)return false;
 return nav?.solo&&w.players.length===1&&w.wave>=7&&p&&p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&
  w.phase==='playing'&&!p.gear?.edgeMaskHi&&nav.floor&&nav.clear&&!nav.inPool?.(p)&&!nav.inPool?.(a);
}
function lane(nav,g,drop){
 let level=drop.y,walkX,walkZ;
 const player=g.p,from={},to={};
 function feet(out,p){out.x=p[0];out.y=p.y??level;out.z=p[1];}
 function footing(x,z){
  const y=nav.floor(x,level,z);
  to.x=x;to.y=y;to.z=z;
  return Number.isFinite(y)&&Math.abs(level-y)<=.33&&!nav.inPool?.(to)?y:null;
 }
 return {
  // roll asks immediately after each move. The exact accepted stride
  // already checked its floor, waterline, doors and loose cover.
  open(x,z){return x===walkX&&z===walkZ||footing(x,z)!==null;},
  visible(a,b){
   feet(from,a);feet(to,b);
   return (a===player||Math.abs(from.y-to.y)<=1.8)&&nav.clear(from,to);
  },
  move(p,dx,dz){
   const x=p[0]+dx,z=p[1]+dz,y=footing(x,z);
   if(y===null||gateStops(nav,p[0],level,p[1],x,y,z,.24))return;
   if(nav.clearLoose&&!nav.clearLoose(p[0],level+.345,p[1],x,y+.345,z,1.475))return;
   p[0]=walkX=x;p[1]=walkZ=z;p.y=level=y;
  },height:()=>level};
}
export function offerLift(w,p,a,nav){
 if(!allowed(w,p,a,nav)||Math.hypot(a.x-p.x,a.z-p.z)<16||!nav.clear(p,a))return;
 const g=state(w,p,nav);g.p.y=p.y;
 if(canHitch(g,a,lane(nav,g,a)))a.lift={wave:w.wave,height:0};
}
export function moveLift(w,p,a,nav){
 if(!a.lift||w.frame<Math.round(a.until*20)-353)return;
 if(!allowed(w,p,a,nav)){a.lift=null;return;}
 const g=state(w,p,nav);g.p.y=p.y;
 const riding=a.lift.carrier;
 // Only the initial shoulder search needs the crowd. Once attached,
 // refresh just that carrier, even if a kill removed it this step.
 // The donor's final skip already has a fixed landing and needs neither.
 if(riding){
  pose(riding.body,nav);
  g.actors=w.enemies.includes(riding.body)?[riding]:[];
 }else if(!a.lift.to){
  // shoulder() considers only a 6.5 m circle. Avoid refreshing the
  // entire horde each tick while waiting for someone to walk past.
  const near=g.actors=[];
  for(const e of w.enemies){
   if(e.kind>1||e.hp<=0||Math.abs(e.y-a.y)>1.8||(e.x-a.x)**2+(e.z-a.z)**2>6.5**2)continue;
   near.push(pose(e,nav));
  }
 }
 // Collect Call can tag a loose drop after it first qualified for a
 // ride. Carry its live flags into the donor checks, including gold=0.
 const d={p:[a.x,a.z],y:a.y,lift:a.lift,until:a.until,call:a.call,fork:a.fork,gold:a.gold};
 d.p.y=a.y;
 const road=lane(nav,g,d);
 hitch(g,d,road,.05,road.height);
 a.lift=d.lift;
 a.x=d.p[0];a.z=d.p[1];a.y=d.y;
}
