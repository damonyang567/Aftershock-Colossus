// Adapted from Last Ride Out's undertow.js, runnerArc.js and arrivals.js.
// Active calls travel with the survivor. A replacement host may give a
// camper a fresh grace period, but cannot shorten an already visible call.
import {formation} from './encounters.js';
import {sheltered,timedObjective} from './carillon.js';
import {vergeLighting,vergeNear} from './verge.js';
import {callSite} from './lastCall.js';
import {lightRoute} from './lightRoute.js';
import {finalCall,answeringCall,needsLantern} from './firstLight.js';
const rooms=new WeakMap();
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const flat=(a,b,r)=>Math.abs(a.y-b.y)<1.8&&sq(a,b)<r*r;
const point=p=>({x:p.x,y:p.y,z:p.z});
const cm=n=>Math.round(n*100)/100;
const angle=(a,b)=>Math.round(Math.atan2(b.z-a.z,b.x-a.x)*128/Math.PI)&255;
const late=w=>Math.min(1,(w.wave-7)/16);
const reach=(w,m)=>m===1?1.8+.3*late(w):m===2?4.8:7;
const staying=(p,w)=>p.hp>0&&!p.away&&!p.flightOwner&&!(p.guardUntil>w.time&&p.guardUntil-p.hurtAt>.5);
const caller=e=>e.hp>0&&e.kind<=1&&!e.iceTicks&&!e.crawl&&!e.windup&&!e.falling;
const seen=(w,p,nav)=>w.enemies.some(e=>e.hp>0&&!e.falling&&!e.iceTicks&&sq(p,e)<1296&&nav.clear(p,e));
const visible=(nav,a,b)=>Math.abs(a.y-b.y)<1.8&&(sq(a,b)<.000001||nav.clear(a,b));
const busy=(p,w)=>vergeLighting(p)||p.gear?.post===1||p.gear?.cycle>0||
 p.gear?.post===2&&w.stations?.some(a=>a.kind==='gale'&&flat(a,p,3))||
 w.players.some(q=>!q.hp&&q.rescuer===p.id);
// Last Ride Out / undertow.js: the transaction itself gets a grace
// period. Only the 1.65s lighting animation suspends a live warning.
function counter(w,p,nav){
 return w.stations?.some(s=>flat(p,s,3))||!!(p.gear&&vergeNear(w,p,nav));
}
function objective(w,p,nav){
 if(w.lastCall?.stage==='record'){
  const site=callSite(w,nav);
  if(site&&flat(p,site,5.3))return true;
 }
 if(!nav.solo)return false;
 if(w.rain?.left)return true;
 const s=w.firstLight;
 if(s?.stage!=='queued'&&s?.stage!=='lit')return false;
 const r=lightRoute(w,nav,s.gates);
 const mark=s.stage==='queued'?r?.south:needsLantern(s)?r?.lantern:r?.home;
 return !!mark&&flat(p,mark,2);
}
// The first wave step runs before finaleStep promotes a queued vote.
// A recording still protects just its circle. Once the finale begins,
// don't ring a contradictory "leave the circle" order over a hold.
function holdingRings(w){
 const s=w.firstLight,c=w.teamLight;
 return s?.round===w.wave&&(s.stage==='queued'||s.stage==='south'||s.stage==='north')||
  c?.round===w.wave&&(c.phase==='queued'||c.phase==='live');
}
// The last three can be led through the median lights or cleared from
// the pickup. Don't issue a competing order to leave that spot, even
// after Line 4's radio cue expires or on a wave without a staggered trio.
const lastThree=w=>w.firstLight?.stage==='lit'&&w.left+w.enemies.length<=3;
const slow=p=>p.treat===6&&p.treatTicks>0;
function room(w){
 let g=rooms.get(w);
 if(!g||g.wave!==w.wave){
  g={wave:w.wave,tracks:new WeakMap(),row:formation(w.wave,w.seed),
   pairWave:g?.pairWave,familiar:g?.familiar,used:0,next:0,pairs:0,
   kills:w.players.reduce((k,p)=>k+p.kills,0),chain:0,until:0};
  rooms.set(w,g);
 }
 return g;
}
function announce(w,p,mat,site=p){
 w.events.push({kind:p?124:123,owner:p?.id||0,weapon:0,tier:0,x:site.x,y:site.y,z:site.z,mat,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
}
// Trace the whole lane, not just its endpoint. A missing deck, fresh
// crater or loose slab can invalidate an otherwise attractive arrow.
function lane(nav,p,dir,metres){
 const x=p.x+metres*Math.cos(dir),z=p.z+metres*Math.sin(dir);
 const y=nav.floor?nav.floor(x,p.y,z,true):p.y;
 if(!Number.isFinite(y)||Math.abs(y-p.y)>1.2)return;
 const to={x,y,z};
 if(nav.inPool?.(to)||!nav.clear(p,to))return;
 if(nav.connected){if(!nav.connected(p,to))return;}
 else if(nav.floor){
  for(let i=.24;i<metres;i+=.24)if(nav.floor(p.x+(x-p.x)*i/metres,p.y,p.z+(z-p.z)*i/metres)===null)return;
 }
 return to;
}
function cleanPath(w,nav,p,r,wide=false,axis=0){
 let best,score=wide?5:-1;
 const n=wide?16:12;
 for(let i=0;i<n;i++){
  // Test the precise heading drawn on the client.
  const dir=Math.round(256*i/n+axis*128/Math.PI)*Math.PI/128,x=Math.cos(dir),z=Math.sin(dir);
  let margin=36;
  for(const e of w.enemies){
   if(e.hp<=0||Math.abs(e.y-p.y)>1.8)continue;
   const u=e.x-p.x,v=e.z-p.z,t=wide?Math.max(0,Math.min(8,x*u+z*v)):r+.38;
   margin=Math.min(margin,Math.hypot(u-x*t,v-z*t));
  }
  if(margin<=score)continue;
  const to=lane(nav,p,dir,wide?8:r+.38);
  if(!to||wide&&(!lane(nav,p,dir-.15,8)||!lane(nav,p,dir+.15,8)))continue;
  best=to;score=margin;
 }
 return best;
}
function widePath(w,nav,p,offer){
 if(w.left<(offer?1:7)||counter(w,p,nav)||w.enemies.length<2||
    w.enemies.some(e=>e.hp>0&&flat(e,p,offer?4:7)))return;
 return cleanPath(w,nav,p,7,true);
}
function issue(w,p,c,exit,mode,miss=0,runner=0){
 const duration=mode===1?3.5-.75*late(w):mode===3?4.1:3.2;
 p.line={x:cm(c.x),y:cm(c.y),z:cm(c.z),dir:angle(c,exit),
  mode,until:Math.fround(w.time+duration),runner,caught:0,miss};
}
function payout(w,p,n){
 const gifts=w.gifts||(w.gifts={});
 gifts.fare=Math.max(gifts.fare||0,n*20);
 announce(w,p,n===5?4:5,p.line);
}
function hold(w,p,t){
 const c=p.line;
 c.mode=5;c.until=Math.fround(w.time+2.9);c.dir=angle(c,p);
 t.rim=point(p);payout(w,p,5);
}
function stop(w,p,g,result=0){
 if(result&&p.line)announce(w,p,result,p.line);
 p.line=null;g.tracks.delete(p);
}
// runnerArc.ready is checked twice: on dispatch and immediately
// before the call. A new threat can arrive in those seven ticks.
function runnerReady(w,p,nav){
 return p.hp>=80&&w.time-p.hurtAt>=7&&!p.gear?.edgeMaskHi&&!p.rescueAt&&!timedObjective(w)&&
  !w.paradePass&&!w.enemies.some(e=>e.hp>0&&flat(p,e,10))&&!sheltered(nav,p);
}
function running(w,p,nav,c){
 const e=w.enemies.find(a=>a.id===c.runner);
 return e&&e.hp>0&&e.kind===5&&!e.falling&&!e.iceTicks&&!e.vx&&!e.vy&&!e.vz&&
  !w.paradePass&&!timedObjective(w)&&w.time-p.hurtAt>=.5&&nav.clear(p,e)?e:null;
}
function scout(w,p,nav,g,t){
 if(!g.row.pack||w.wave<15||w.left<6||w.total-w.left<8||w.time<g.next||
    g.used>=Math.min(5,w.wave/5-2)||slow(p)||counter(w,p,nav)||!runnerReady(w,p,nav))return;
 g.next=w.time+.23;
 for(const e of w.enemies){
  if(e.kind!==5||e.hp<=0||e.action>=10||e.falling||e.vx||e.vy||e.vz||e.iceTicks||e.windup||w.time-e.hitAt<.155||
     sq(p,e)<225||sq(p,e)>484||!visible(nav,p,e)||sheltered(nav,e))continue;
  const dir=Math.atan2(e.z-p.z,e.x-p.x),side=(g.used+w.wave)%2?1:-1;
  for(const sign of [side,-side]){
   const to=lane(nav,p,dir+sign*Math.PI/2,12);
   if(!to||!nav.clear(e,to)||nav.connected&&!nav.connected(e,to))continue;
   const midpoint={x:(e.x+to.x)/2,y:(e.y+to.y)/2,z:(e.z+to.z)/2};
   if(!nav.clear(p,midpoint))continue;
   t.runner=e.id;t.to=to;t.ring=w.time+.32;g.next=w.time+2;
   return;
  }
 }
}
// Last Ride Out clearCrossing: recheck the visible first 4.6 m at the
// ring, using the current floor and collision geometry for each sample.
function crossing(nav,p,e,to){
 if(!to)return false;
 const d=Math.hypot(to.x-e.x,to.z-e.z);
 for(let step=.4;step<Math.min(4.6,d);step+=.4){
  const f=step/d,x=e.x+(to.x-e.x)*f,z=e.z+(to.z-e.z)*f;
  const y=nav.floor?nav.floor(x,e.y,z,true):e.y;
  if(!Number.isFinite(y)||Math.abs(y-e.y)>1.2||!nav.clear(p,{x,y,z}))return false;
 }
 return true;
}
function specialReady(w,p,g){
 return !w.carillon?.pulse&&!w.pinwheel?.points&&p.hp>=80&&!g.row.heavy&&!g.row.pack&&
  w.time-p.hurtAt>=7&&(w.wave>20||w.wave>=12&&w.wave<=19&&g.train?.count>=5);
}
function checkActive(w,p,nav,g,t,hit){
 const c=p.line,mode=c.mode,r=reach(w,mode),past=sq(c,p)>=r*r;
 if(!visible(nav,c,p)||nav.floor&&nav.floor(c.x,c.y,c.z)===null||
    mode>1&&!nav.solo||mode===2&&!running(w,p,nav,c)||
    mode>=3&&(p.hp<80||w.carillon?.pulse||w.pinwheel?.points)||mode===3&&w.time-p.hurtAt<7){
  stop(w,p,g,6);return;
 }
 if(mode>=4){
  if(Math.fround(w.time)>=c.until||mode>=5&&flat(p,c,reach(w,1))){stop(w,p,g);return;}
  if(!past)return;
  if(mode===4){hold(w,p,t);return;}
  const a=c.dir*Math.PI/128;
  const rim=t.rim||(t.rim={x:c.x+7*Math.cos(a),z:c.z+7*Math.sin(a)});
  if(mode===5&&c.caught>=2&&sq(p,rim)>=49){c.mode=6;payout(w,p,7);}
  return;
 }
 if(past){
  if(mode===3){hold(w,p,t);return;}
  if(nav.solo&&mode===1&&!c.miss){
   g.familiar=true;
   if(specialReady(w,p,g))g.home={...point(c),at:w.time,kills:p.kills};
   if(!w.pinwheel?.points&&g.train?.count>=5&&!g.answered&&w.wave>=12&&w.wave<=19&&p.hp>=80&&!(w.gifts?.fare>40)){
    const exit=widePath(w,nav,c,true);
    if(exit){g.answered=true;issue(w,p,c,exit,4);return;}
   }
  }
  stop(w,p,g,1);return;
 }
 if(t.quiet>19){stop(w,p,g,6);return;}
 // An up-to-date remote hand gets the source's 230 ms latency allowance.
 if(Math.fround(w.time)<Math.fround(c.until+(nav.solo?0:.23)))return;
 if(!seen(w,p,nav)){stop(w,p,g,6);return;}
 // The floor may have been shot away during the countdown. Never punish
 // a player trapped inside a closed room or on an unsupported sliver.
 const dir=c.dir*Math.PI/128;
 if(!lane(nav,c,dir,r+.38)&&!cleanPath(w,nav,c,r)){stop(w,p,g,6);return;}
 const hp=p.hp;
 const loss=Math.min(Math.round(17+15*late(w))+Math.min(8,4*c.miss),hp-(w.wave<=9?1:0));
 if(loss>0)hit(p,loss);
 announce(w,p,hp>p.hp?2:3,c);
 t.anchor=point(c);t.age=0;t.miss=Math.min(255,c.miss+1);t.runner=0;t.to=null;
 g.familiar=false;p.line=null;
}
function camp(w,p,nav,g,h,hit){
 if(!staying(p,w)||busy(p,w)||!h||h.unconfirmed||(h.respawn||0)!==p.respawn||nav.inPool?.(p)||objective(w,p,nav)){
  stop(w,p,g);return;
 }
 let t=g.tracks.get(p);
 if(!t||!p.line&&!flat(t.anchor,p,t.miss?reach(w,1):1.65)){
  t={anchor:point(p.line||p),age:0,quiet:0,next:0,miss:p.line?.miss||0,stale:0,
   wait:12-4.5*late(w)+(counter(w,p,nav)?6:0),last:point(p)};
  g.tracks.set(p,t);
 }
 t.stale=h.stale?t.stale+1:0;
 if(t.stale>8){stop(w,p,g);return;}
 const moving=sq(t.last,p)>.0009;t.last.x=p.x;t.last.z=p.z;
 const scan=w.frame>=t.next;
 if(scan){t.exposed=seen(w,p,nav);t.next=w.frame+3;}
 t.quiet=t.exposed?0:t.quiet+1;
 if(p.line){checkActive(w,p,nav,g,t,hit);return;}
 if(!t.exposed){if(t.quiet>19)stop(w,p,g);return;}
 t.age++;
 if(nav.solo&&!t.miss&&scan&&!t.runner)scout(w,p,nav,g,t);
 if(t.runner){
  const runner=running(w,p,nav,t);
  if(!runner){t.runner=0;t.to=null;return;}
  if(w.time<t.ring)return;
  if(!runnerReady(w,p,nav)||!crossing(nav,p,runner,t.to)){t.runner=0;t.to=null;return;}
  const exit=cleanPath(w,nav,p,4.8);
  if(!exit){stop(w,p,g);return;}
  issue(w,p,p,exit,2,0,t.runner);g.used++;g.next=w.time+(w.wave<25?13:9);return;
 }
 const due=t.age>=(t.miss?.8:t.wait)*20;
 if(nav.solo&&g.home&&(!specialReady(w,p,g)||!flat(g.home,p,4.5)||p.hurtAt>=g.home.at))g.home=null;
 const repeat=nav.solo&&g.home&&!t.miss&&p.kills-g.home.kills>=8;
 const gather=nav.solo&&!w.pinwheel?.points&&!t.miss&&g.train?.count>=5&&!g.train.next&&w.wave<=19&&w.wave>=12&&
  !g.answered&&!g.gather&&!(w.gifts?.fare>40)&&(g.familiar||due)&&flat(g.train,p,1.65);
 if(scan&&(repeat&&g.train?.count>=5&&!g.train.next||gather)&&!moving&&p.hp>=90&&w.time-p.hurtAt>=15&&!p.gear?.reload&&
    !(p.knifeUntil>w.time)&&!(p.fields&255)&&!(g.stasis>w.time)&&!slow(p)&&
    g.chain>=(repeat?10:4)&&g.until>w.time&&(!repeat||w.time-g.home.at>=5)&&
    !w.enemies.some(e=>e.hp>0&&flat(e,p,9))&&w.enemies.filter(e=>caller(e)&&flat(e,p,28)&&nav.clear(e,p)).length>=3){
  const exit=widePath(w,nav,p,!repeat);
  if(exit){
   if(repeat){g.home=null;issue(w,p,p,exit,3);}
   else{g.gather={...point(p),at:w.time,routes:new Map()};issue(w,p,p,exit,1);}
   return;
  }
 }
 if(!due||!seen(w,p,nav))return;
 const center=t.miss?t.anchor:p;
 if(repeat&&w.wave>20){
  const exit=widePath(w,nav,center,false);
  if(exit){g.home=null;issue(w,p,center,exit,3);return;}
 }
 const exit=cleanPath(w,nav,center,reach(w,1));
 if(!exit){stop(w,p,g);return;}
 issue(w,p,center,exit,1,t.miss);
}
export function clearLines(w){
 for(const p of w.players)if(p.line)p.line=null;
}
export function tickLines(w,nav,hands,hit){
 const g=room(w);
 const kills=w.players.reduce((k,p)=>k+p.kills,0),gain=kills-g.kills;
 if(gain>0){
  g.chain=(w.time<=g.until?g.chain:0)+gain;g.until=w.time+2.4;
  if(gain>=2&&++g.pairs>=2&&g.row.pack&&w.wave<=15)g.pairWave=w.wave;
 }
 g.kills=kills;
 if(w.wave<7)return;
 if(holdingRings(w)||answeringCall(w.firstLight)||lastThree(w)||w.carillon?.pulse||w.enemies.some(e=>e.hp>0&&e.kind===6)){
  if(!g.paused){clearLines(w);g.tracks=new WeakMap();g.paused=true;}return;
 }
 g.paused=false;
 for(const p of w.players){
  if(nav.solo&&(p.fields&255)>0)g.stasis=w.time+30;
  camp(w,p,nav,g,hands.find(h=>h.id===p.id),hit);
 }
}
// Feed the existing pathfinder a temporary destination. Movement still
// respects the living ship, falling, cover, weapon knockback and rescue.
export function lineGoal(w,nav,p,e,d){
 if(!nav.solo)return;
 const g=rooms.get(w),t=g?.tracks.get(p),c=p.line;
 if(e.kind===5&&t?.runner===e.id&&t.to){
  if(sq(e,t.to)<.55**2||!nav.clear(e,t.to))t.to=null;
  return t.to;
 }
 if(!c||!caller(e)||d<2.6||!flat(e,c,24)||!nav.clear(e,c))return;
 if(c.mode>=5){
  if(flat(e,c,7)){
   e.iceTicks=Math.ceil((c.until-w.time)*20-1e-3)+15;c.caught++;
   e.windup=0;
   return e;
  }
  return c;
 }
 if(c.mode===3&&!flat(e,c,1.2))return c;
 const gather=g.gather;
 if(gather&&w.time-gather.at<4.2&&p.hurtAt<gather.at&&sq(c,gather)<.1&&
    (c.mode===1||c.mode===4)&&d>4&&!flat(e,c,6.5)){
  let to=gather.routes.get(e.id);
  if(!to){
   const dir=Math.atan2(e.z-c.z,e.x-c.x)+(e.id%2?1.02:-1.02);
   to={x:c.x+6*Math.cos(dir),z:c.z+6*Math.sin(dir),y:c.y};
   gather.routes.set(e.id,to);
  }
  if(!flat(e,to,1.25)&&nav.clear(e,to)&&nav.clear(c,to))return to;
 }
}
// Arrival reserves use the source curve without mutating the cached
// round plan. Each room retains its own center, sweep count and cooldown.
function regroup(w,g,p,solo){
 const r=g.row.rally,coordinated=solo&&w.wave>=14&&(!g.row.pack||w.wave>=25);
 const wait=coordinated?Math.min(r.wait,10.5):r.wait;
 return g.rally={...point(p),coordinated,since:w.time,kills:g.kills,next:w.time+wait,end:0,sweeps:0,lastAlive:0};
}
export function arrivalPressure(w,p){
 const g=rooms.get(w);
 if(!g?.row.hold||!p||g.paused&&(holdingRings(w)||answeringCall(w.firstLight)||lastThree(w)))return 1;
 if(!g.hold||!flat(p,g.hold,4.5))g.hold={...point(p),since:w.time};
 if(w.enemies.some(e=>e.hp>0&&flat(e,p,8)))g.hold.since=w.time;
 if(g.rally?.coordinated&&!g.rally.end){
  if(g.rally.lastAlive-w.enemies.length>=2)g.rally.sweeps++;
  g.rally.lastAlive=w.enemies.length;
 }
 return w.enemies.length&&w.enemies.length<3&&w.time-g.hold.since>4.5?1.4:1;
}
export function deferGuardRally(w,protection){
 const g=room(w);
 if(g.row.rally?.wait<protection)g.guardRest=w.time+protection+5;
}
function reserves(w,g,p,solo,q,base){
 const plan=g.row,r=plan.rally,slot=w.total-w.left;
 if(!r)return base;
 const a=g.rally,hurt=w.players.some(q=>!q.away&&!q.flightOwner&&(q.hp<=0||w.time-q.hurtAt<5));
 const boss=w.enemies.some(e=>e.kind===6&&e.hp>0);
 if(!a||!flat(p,a,a.coordinated?24:9)||a.coordinated&&(hurt||boss)){
  regroup(w,g,p,solo);return base;
 }
 if(w.time<a.next||w.time<g.guardRest||boss||w.carillon?.pulse||w.pinwheel?.points)return base;
 const near=w.enemies.reduce((n,e)=>n+(e.hp>0&&flat(e,p,8)?1:0),0);
 if(!a.end){
  if(a.coordinated&&(g.kills-a.kills<w.time-a.since||near>=2)){
   regroup(w,g,p,solo);return base;
  }
  const room=a.coordinated?Math.max(r.room,q.cap*.42):r.room;
  if(near||w.enemies.length>room||w.left<6||hurt||p.line)return base;
  let size=r.size;
  if(a.coordinated&&!plan.pack){
   const early=w.wave<=20,swept=a.sweeps>=2,line=early?6+Math.floor((w.wave-14)/2):w.wave-9;
   size=Math.min(q.cap-1,line+(swept?6:0));
   a.gap=swept?.065:early?.18:.09;
  }
  a.start=slot;a.end=slot+Math.min(w.left,size);
  announce(w,null,plan.pack&&a.coordinated?3:a.gap?2:1,p);
 }else if(slot>=a.end||near>=2||w.enemies.length>=q.cap-1||hurt){
  regroup(w,g,p,solo);
  return plan.pack?2.8:a.coordinated?3.1:2.35;
 }
 return a.gap||(plan.pack?r.gap*2.4:r.gap);
}
// Last Ride Out's train advances only after proving two rapid group
// clears in the preceding pack. Late streets instead require two new
// sweeps. Collect the spent time as a pause at the end of each line.
// The donor starts these lines on rounds 7 and 9 only after two
// distinct double finishes in the round-5 pack. Keep the original
// no-pressure guards for a reload, active quest or thin magazine.
const earlyLine=w=>w.wave===7||w.wave===9;
function train(w,p,g,q,nav,aim){
 const n=w.total-w.left,t=g.train;
 if(earlyLine(w)&&(nav.bellBlocked||p.gear?.cycle||p.gear?.post||w.rain?.left||
   !t?.next&&p.gear?.['g'+p.gear.slot]!==12&&!(p.gear?.['a'+p.gear.slot]>=8)))return;
 if(!nav.solo||g.row.pack||g.row.heavy||w.wave<12&&!earlyLine(w)||w.wave>24||w.wave%10===8||
    w.wave<20&&g.pairWave!==w.wave-w.wave%5||w.carillon?.pulse||w.pinwheel?.points||g.rally?.end||
    p.line||vergeLighting(p)||p.hp<90||w.time-p.hurtAt<8||p.guardUntil>w.time||slow(p)||counter(w,p,nav))return;
 if(t?.next){
  if(t.next===n&&w.time-t.at<=1.3&&flat(t,p,2.5)&&
    !w.enemies.some(e=>flat(e,p,7)||flat(e,t.exit,7))&&nav.clear(p,t.exit))return t;
  return;
 }
 if(n<5||w.left<(t?6:8)||p.gear?.reload||p.knifeUntil>w.time||g.chain<4||g.until<=w.time||
    w.enemies.length>q.cap-3||w.enemies.some(e=>flat(e,p,9))||
    w.wave>20&&(n-w.enemies.length<8||g.chain<8||!(g.rally?.sweeps>=2))||
    t&&(t.count<t.size||t.pass>=3||p.kills-t.kills<t.count||w.enemies.length>q.cap*.45||w.time-t.at<2.2||!flat(t,p,4)))return;
 const exit=cleanPath(w,nav,p,6,true,-Math.PI/2-aim);
 if(!exit)return;
 const pass=(t?.pass||0)+1;
 return {...point(p),exit,pass,start:n,next:n,count:0,owed:0,kills:p.kills,at:w.time,
  size:Math.min(pass===2?8:earlyLine(w)?9:w.wave>20?10:14,w.left-3,q.cap-w.enemies.length+3)};
}
// The standard street/deck search starts at 6–14 m. The outrider must
// actually start 15–22 m away. Try a bounded number of direct approaches,
// then let the ordinary search handle corners, hotels and broken floors.
function distant(w,nav,p,alive,bearing,r,train){
 const offsets=train?[0,.087,-.087,.26,-.26,.35,-.35,.72,-.72,1.57,-1.57,1.48,-1.48]:[0,.46,-.46,1.05,-1.05];
 const first=train?train.count%3:0;
 for(let i=0;i<offsets.length;i++){
  const dir=-Math.PI/2-bearing-offsets[(i+first)%offsets.length];
  const x=p.x+r*Math.cos(dir),z=p.z+r*Math.sin(dir);
  if(train&&((train.exit.x-p.x)*(x-p.x)+(train.exit.z-p.z)*(z-p.z))>.73*8*r||alive.some(a=>sq({x,z},a)<31)||w.enemies.some(e=>sq({x,z},e)<6.25))continue;
  const spot=lane(nav,p,dir,r);
  if(spot)return spot;
 }
}
// Only this entry can consume a slot. Failure leaves both the schedule
// and the roster untouched so retrying on a breached deck is harmless.
export function threatSpawn(w,nav,p,seed,alive,aim,facing,q){
 if(holdingRings(w)||answeringCall(w.firstLight)){
  // A compact left / right / centre answer can be led through a
  // median light. Keep the ordinary lane search and all entry tests.
  if(Number.isFinite(aim)&&answeringCall(w.firstLight)&&w.left<=3&&p.hp>=70&&w.time-p.hurtAt>=3)
   facing=aim+(w.left===3?-.58:w.left===2?.58:0);
  return nav.spawn(p,seed,alive,w.enemies,facing);
 }
 if(w.wave<12&&!earlyLine(w)||aim===null)return nav.spawn(p,seed,alive,w.enemies,facing);
 const g=room(w),r=g.rally,n=w.total-w.left,t=train(w,p,g,q,nav,aim);
 if(t){
  const axis=aim+Math.PI;
  const at=distant(w,nav,p,alive,axis,21.7+(t.count%4)*3.34,t);
  if(at){g.train=t;t.count++;t.next=n+1;return at;}
 }
 if(r?.end>n){
  const side=(n-r.start)%2?1:-1;
  const offset=r.gap?1.74:((r.end-n)%4===1?.42:1.58);
  facing=aim+side*offset;
  const at=distant(w,nav,p,alive,facing,21.5+(n%3)*1.5);
  if(at)return at;
 }else if(nav.solo&&g.row.pack&&w.wave>=15&&n>=7&&w.left>6&&w.time>=g.next&&g.used<Math.min(5,w.wave/5-2)){
  const at=distant(w,nav,p,alive,facing??aim,19+(n%3)*.84);
  if(at)return at;
 }
 return nav.spawn(p,seed,alive,w.enemies,facing);
}
export function threatGap(w,nav,p,q,base){
 if(holdingRings(w))return base;
 if(nav.solo&&w.firstLight?.stage==='lit'&&w.left>=1&&w.left<=3&&base&&w.wave%5>=2){
  // Spend a little of the two gaps *before* the last trio for a radio
  // warning. No extra slots, no cap change and no faster total queue.
  // If pinned, hurt, or delayed by a full street, forfeit the rush.
  const s=w.firstLight,g=rooms.get(w);
  if(!g?.rally?.end&&!g?.train?.next&&!w.carillon?.pulse&&!w.pinwheel?.points&&!p.line&&
     p.hp>=70&&w.time-p.hurtAt>=3&&!slow(p)&&!p.gear?.reload&&!p.gear?.cycle&&!p.gear?.post&&
     w.enemies.length+w.left<=q.cap&&!w.enemies.some(e=>e.hp>0&&flat(e,p,5))){
   // Move whole 20 Hz ticks so rounding each admission cannot add a beat.
   const beat=Math.min(4,Math.round(q.gap*5))/20;
   if(w.left===3&&finalCall(s))return base+2*beat;
   if(w.left<3&&answeringCall(s))return Math.max(.05,base-beat);
  }
 }
 if(w.wave<12&&!earlyLine(w)||!base)return base;
 const g=room(w),t=g.train;
 if(t?.next){
  if(t.next===w.total-w.left&&t.count<t.size){
   const gap=Math.min(base,t.pass===2?.065:.048);
   t.owed+=base-gap;return gap;
  }
  t.next=0;return base+Math.min(t.owed,t.pass===2?2.7:2.15);
 }
 return reserves(w,g,p,nav.solo,q,base);
}
