// Source cast initialization from Last Ride Out (simulation.js, infected).
// A local ID hash replaces rnd() so a guest joining in progress sees the
// same person. Sizes follow the authority's head and body hit volumes.
import {windowEntry} from '../boardMotion.js';
import {scaleOf} from '../combat/anatomy.js';
import {guardStatus} from '../guard.js';
import {slow} from '../windfalls.js';
import {state as game} from '../../state.js';
import {gateStops} from '../gardenCollision.js';
import {crowdContacts} from './actorContact.js';
import {downedStandOff} from './canineAttack.js';
import {castView} from './focus.js';
const kinds=['walker','sprinter','brute','crawler','bloater','burnt','heavy'];
const coats=[16775661,13094360,13940633,16121855,12041647,15000283];
const pants=[14401441,9473936,15398911,12040639];
const strain=kind=>kind>=2&&kind<=5;
// The checkpoint orders DUCK before JUMP. The enamel array does the
// opposite. Keep names between the two, just as crossing.applyGuard does.
const nextCall=['','stop','walk','duck','jump'];
const openingCall=['stop','duck','jump','stop','duck','walk','jump','walk'];
function resident(g,seed){
 let s=(seed^Math.imul(g.id|0,0x9e3779b1))>>>0;
 const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const kind=kinds[g.kind]||'walker';
 const p=[g.x,g.z];
 p.floor=g.y;
 const a={id:g.id,p,phase:rnd()*6.28,kind,special:strain(g.kind),low:g.kind===3||g.kind===5,face:Math.floor(rnd()*4),
  outfit:Math.floor(rnd()*4),coat:coats[Math.floor(rnd()*6)],pants:pants[Math.floor(rnd()*4)],
  build:rnd(),style:rnd(),attack:0,hurt:0,dead:0,impact:null,wounds:null,gait:null,yaw:g.yaw,
  scale:scaleOf(g.current?.kind!=null?g.current:{kind:g.kind}),speed:g.current?.speed||0,range:Infinity,goal:[0,0],rangeOrigin:p,source:g,
  deltaX:0,deltaZ:0,shiftX:0,shiftZ:0,pushX:0,pushZ:0,hipX:0,hipZ:0,radius:0,yielding:false,pressed:false,
  viewX:0,viewZ:0,
  gaitTime:0,gaitX:0,gaitZ:0,standard:false,lodRange:0,priority:0};
 if(g.current?.standHeavy){
  a.kind='heavy';a.build=1;a.outfit=1;a.coat=0xa13927;a.pants=0x554b4b;
 }
 if(g.kind===1){a.build=.14;a.outfit=2;a.coat=0xffb64c;}
 if(g.kind===2){a.build=1;a.outfit=1;a.coat=0x746269;a.pants=0x686168;a.charge=a.recover=0;}
 if(g.kind===3){a.build=.31;a.outfit=2;a.coat=0x78c4bd;a.pants=0x798b91;}
 if(g.kind===4){a.build=1;a.outfit=0;a.coat=0xb2bd64;a.pants=0x756847;a.fuse=0;}
 if(g.kind===6){
  a.build=1;a.outfit=0;a.coat=16169522;a.pants=3293531;a.face=2;a.style=.57;
  a.boss={phase:1,signal:null,next:'stop',feedback:0,max:g.current?.maxHp||0};
 }
 return a;
}
function specialty(a,e,g,world,dt,t){
 a.frozenUntil=e.iceTicks>0?world.time+e.iceTicks*.05:0;
 if(e.crawl){
  if(!a.crawl){
   a.crawl={side:Math.sign(e.crawl),age:Math.min(.6,Math.max(0,world.time-(e.actionAt??e.hitAt)||0))};
   a.phase=a.gait?.phase??a.phase;
   a.gait=null;a.low=true;
  }else if(!a.frozenUntil)a.crawl.age=Math.min(.6,a.crawl.age+dt);
 }else if(a.crawl){
  a.crawl=null;a.low=g.kind===3||g.kind===5;
 }
 if(!a.frozenUntil)a.phase+=dt*(a.crawl?3.75+a.speed:a.speed*2.8);
 if(g.kind===2){
  const age=Math.max(0,world.time-(e.actionAt||0));
  if(e.action===2){
   if(a.plantPhase==null)a.plantPhase=a.phase;
   a.phase=a.plantPhase;a.charge=age;
  }else if(e.action===3){
   a.charge=.67+age;if(!a.frozenUntil)a.phase+=dt*(12-a.speed*2.8);
  }else{
   a.plantPhase=null;a.charge=0;
   a.recover=e.action===4?Math.max(0,(e.actionArg||2.45)-age):0;
  }
 }else if(g.kind===4){
  a.fuse=e.action===1?Math.min(.78,Math.max(0,world.time-(e.actionAt||0))):0;
 }else if(g.kind===6){
  const b=a.boss,u=guardStatus(world);
  a.hp=e.hp;b.max=e.maxHp;
  b.phase=u?.phase||(e.hp<=e.maxHp*.5?2:1);
  a.coat=b.phase===2?16409384:16169522;
  if(u?.command){
   const s=b.signal||(b.signal={});
   // Smooth the deploy and retry flip between 20 Hz samples. Stop at
   // each whistle until the same bank that drives encounterVoices has
   // arrived. A delayed snapshot can never play a new beat on its own.
   if(s.bank!==world.time||s.until!==u.until||s.command!==u.command){
    s.bank=world.time;s.until=u.until;s.sample=t;
   }
   const left=Math.max(0,u.until-world.time);
   const edge=left>.85001 ? .85002 : left>.42001 ? .42002 : 0;
   const elapsed=Math.min(.05,Math.max(0,t-s.sample));
   b.next=s.command=u.command;s.cut=u.cutPose;
   s.duration=u.duration;s.retry=u.retry;s.left=Math.min(left,Math.max(edge,left-elapsed));
  }else{
   b.signal=null;
   // The unlit paddle previews the next confirmed call, including on
   // a late join. A live instruction above always wins a phase change.
   const visit=Math.max(0,Math.floor((world.wave-1)/5)-1);
   b.next=nextCall[world.guardCode&7]||openingCall[visit%openingCall.length]||'stop';
  }
  b.passed=u?.result==='safe'||u?.result==='clear';
  b.feedback=b.passed?Math.max(0,Math.min(.95,u.until-world.time)):0;
 }
}
// The newest hit for this victim wins even in a crowd. Older banks only
// recorded the point, so keep the spatial match for those shots.
function impact(world,g,a,kill,t){
 const e=g.current,events=world.events;
 let best,dist=Infinity;
 if(events)for(let i=events.length-1;i>=0;--i){
  const hit=events[i],kind=hit.kind;
  if(world.time-hit.at>.25)break;
  if(kind<102||kind>105||(kind>=104)!==kill)continue;
  if(!kill&&Math.abs(hit.at-e.hitAt)>.001)continue;
  if(hit.victim){
   if(hit.victim!==g.id)continue;
   best=hit;break;
  }
  const dx=g.x-hit.x,dz=g.z-hit.z,dy=(hit.y-g.y)/a.scale;
  const d=dx*dx+dz*dz;
  if(!(dy>=-.25&&dy<=2.1&&d<.55*.55))continue;
  // Legacy banks have no victim ID. A knife cue uses the victim's
  // own position, not the nearby point on a mesh used for a bullet.
  if(hit.weapon===17&&(Math.fround(hit.x)!==Math.fround(a.bankX)||Math.fround(hit.z)!==Math.fround(a.bankZ)))continue;
  const cost=d+4*(world.time-hit.at)**2;
  if(cost<dist){best=hit;dist=cost;}
 }
 // Last Ride Out damage() clears the prior strike. Unlike a bullet or
 // Tideglass, melee() never installs a replacement directional impact.
 if(best?.weapon===17)return null;
 const bits=best?.mat;
 const direction=bits?{x:((bits&255)-127)/127,y:((bits>>>8&255)-127)/127,z:((bits>>>16&255)-127)/127}:
  {x:-Math.sin(g.yaw),y:0,z:-Math.cos(g.yaw)};
 const point=best||{x:g.x,y:g.y+a.scale,z:g.z};
 return {at:t-Math.max(0,world.time-(best?.at??e?.hitAt??world.time)),point,kill,shown:true,
  zone:best?.kind&1?'head':Math.abs(best?.limb)===2?'leg':best?.limb?'arm':'torso',
  side:Math.sign(best?.limb||0),direction};
}
// armCarriage.evade limits a correction to .214 m and its change to
// 2.14 m/s. Stay inside poseContact's .24 m bank check even on a guest
// already interpolating a fast runner. A broken floor vetoes the shift.
function settle(a,dt,nav){
 const g=a.source,e=g.current;
 let x=a.pressed?a.pushX:0,z=a.pressed?a.pushZ:0;
 const d2=x*x+z*z;
 if(d2>.214**2){
  const k=.214/Math.sqrt(d2);x*=k;z*=k;
 }
 if(a.gait){
  const dx=x-a.shiftX,dz=z-a.shiftZ,d=dx*dx+dz*dz,limit=2.14*dt;
  if(d>limit*limit){
   const k=limit/Math.sqrt(d);
   x=a.shiftX+dx*k;z=a.shiftZ+dz*k;
  }
 }
 if(!x&&!z)return false;
 // Consume only the remaining room on the interpolated side. Hard
 // rejection at the boundary would make a passing runner pop in and out.
 const dx=g.x-e.x,dz=g.z-e.z;
 const span=(dx+x)**2+(dz+z)**2;
 if(span>.239**2){
  const room=.239**2-dx*dx-dz*dz;
  if(room<=0)return false;
  const dot=x*dx+z*dz,len=x*x+z*z;
  const k=(Math.sqrt(dot*dot+len*room)-dot)/len;
  x*=k;z*=k;
 }
 const X=g.x+x,Z=g.z+z;
 if(nav){
  const floor=nav.floor(X,g.y,Z);
  if(floor===null||Math.abs(floor-g.y)>.001||gateStops(nav,g.x,g.y,g.z,X,g.y,Z)||
     !nav.clearLoose(g.x,g.y+.035,g.z,X,g.y+.035,Z,1.785))return false;
 }
 a.shiftX=x;a.shiftZ=z;
 a.p[0]=X;a.p[1]=Z;
 // There is no previous footprint when the actor first appears.
 if(a.gait){a.deltaX+=x;a.deltaZ+=z;}
 return true;
}
export function residents(advanceGait){
 let state=new WeakMap();
 const cast=[],contacts=crowdContacts(),view=castView();
 let tick=0;
 function clear(){cast.length=0;state=new WeakMap();tick=0;}
 function update(world,dt,slots,t){
  let n=0,rate,canMove=false,radius=0,downEye;
  const players=world.players,pressure=Math.max(0,1-dt);
  if(players)for(let j=0;j<players.length;j++){
   const p=players[j];
   if(p.id!==world.localId)continue;
   if(!p.away&&!p.flightOwner&&p.hp<=0&&p.downUntil>world.time)
    downEye=typeof mainCamera!=='undefined'&&mainCamera?.at||p;
   break;
  }
  for(const g of slots.values()){
   let a=cast[n];
   if(a?.source!==g)a=state.get(g);
   if(!a){a=resident(g,world.seed);state.set(g,a);}
   const e=g.current,submerged=e?.falling===2;
   a.deltaX=g.x-a.p[0];a.deltaZ=g.z-a.p[1];
   // Entry poses are cached in world space. Even a small change of
   // rubble deck can put a held or blended pose below its clip plane.
   // Give just this actor a fresh pose key, preserving its motion and kit.
   if(a.entry&&(a.entry.rubble&&g.y!==a.p.floor||a.deltaX**2+a.deltaZ**2+(g.y-a.p.floor)**2>2.25)){
    a={...a};state.set(g,a);
   }
   a.p[0]=g.x;a.p[1]=g.z;a.p.floor=g.y;
   a.yaw=g.yaw;
   a.entry=g.excavation?.blend?g.excavation:windowEntry(e)||null;
   // The source death effect explodes bloaters and burns away hounds.
   // The ship instead carries the whole body below the splash, including
   // on a late join. Retain each species' own fall and idle proportions.
   a.special=!submerged&&strain(g.kind);
   if(e&&!submerged){
    a.speed=e.speed||0;a.dead=0;a.bankX=e.x;a.bankZ=e.z;
    if(a.impact?.kill)a.impact=null;
    if(g.hitAt>0&&a.hitStamp!==g.hitAt){
     a.hitStamp=g.hitAt;a.impact=impact(world,g,a,false,t);
     a.knife=!a.impact;
     if(a.knife){a.hurt=.155;a.hurtSample=t-Math.max(0,world.time-g.hitAt);}
    }
    if(a.impact&&t-a.impact.at>.26)a.impact=null;
    // The source's nonlethal knife flinch uses enemy time. Freeze
    // suspends it and a subsequent bullet replaces it immediately.
    if(a.knife){
     if(a.hurt&&!e.iceTicks&&t>a.hurtSample)a.hurt=Math.max(0,a.hurt-(t-a.hurtSample)*(rate??=players?slow(world):1));
     a.hurtSample=t;
     if(!a.hurt&&g.age-g.lastHit>=.26)a.knife=false;
    }else a.hurt=a.impact?Math.max(0,.155-t+a.impact.at):0;
    const shoulder=e.bowled;
    if(shoulder?.hurt>0){
     if(shoulder.impact&&shoulder.impact.at>(g.hitAt||-10)&&world.time-shoulder.impact.at<.26)
      a.impact=shoulder.impact;
     a.hurt=Math.max(a.hurt,shoulder.hurt);
    }
    const since=g.age-g.lastAttack,wind=g.kind===2?.46:.24;
    // Source hunters publish seconds remaining, including the different
    // release clocks for a hit, dodge or interruption. Never infer those
    // from the original attack timestamp once this sample is available.
    const direct=!e.crawl&&(g.kind===2||g.kind===3||g.kind===5||g.kind===6);
    const clock=direct?!e.windup&&(e.meleeClock>0||since>=1.17):
     g.kind<=1&&!e.standHeavy&&!e.crawl&&!e.action&&e.meleeClock>=0&&
     e.meleeClock!=null&&(!e.windup||e.meleeClock>0);
    if(clock){
     if(a.swingBank!==world.time||a.swingClock!==e.meleeClock){
      a.swingBank=world.time;a.swingClock=e.meleeClock;a.swingSample=t;
     }
     a.lunge=!!e.windup&&!(e.iceTicks>0);
     // Apply the donor's attack -= enemyDt only between repeated draws
     // of this sample. Never invent another simulation step on a stall.
     a.attack=e.meleeClock||0;
     if(e.iceTicks>0){if(e.windup)a.attack=.46;}
     else if(t>a.swingSample&&a.attack>0)
      a.attack=Math.max(0,a.attack-Math.min(.05,t-a.swingSample)*(rate??=players?slow(world):1));
    }else if(e.iceTicks>0){
     if(a.lunge)a.attack=.46;
     a.lunge=false;
    }else{
     a.attack=since>=0&&since<wind?1.51-.34*since/wind:Math.max(0,1.17+wind-since);
     a.lunge=e.windup>0;
    }
    specialty(a,e,g,world,dt,t);
    let to;
    if(players)for(let j=0;j<players.length;j++){
     const p=players[j];
     if(p.id===e.target&&p.hp>0&&!p.away){to=p;break;}
    }
    if(to){
     a.rangeGoal=a.goal;a.goal[0]=to.x;a.goal[1]=to.z;
    }else{a.range=Infinity;a.rangeGoal=null;}
   }else{
    a.knife=false;
    if(a.boss){a.boss.signal=null;a.boss.passed=false;a.boss.feedback=0;}
    if(!a.dead&&!submerged){
     a.impact=impact(world,g,a,true,t);
     if(!a.impact)a.hurt=.155;
    }
    a.dead=submerged?Math.min(g.kind===5?.13:.7,.1+(g.waterAge||0)):g.dead;
    if(submerged){a.impact=null;a.hurt=a.charge=a.fuse=a.recover=0;}
    a.attack=0;a.lunge=false;a.frozenUntil=0;
   }
   if(a.entry){
    // The entry pose itself handles a fatal slump, back into the breach.
    if(a.dead){a.impact=null;a.dead=0;}
    a.attack=0;a.lunge=false;
   }
   // A planted heavy or frozen walker blocks the lane. Never offset a
   // climb, leg collapse, falling body or the separate special rigs.
   a.radius=e&&!a.dead&&!a.low&&!a.entry&&!e.falling&&!e.bowled&&!(e.action>=10)&&
    !e.dead&&!(e.hp<=0) ? .275*a.scale : 0;
   if(a.radius>radius)radius=a.radius;
   a.yielding=!!a.radius&&g.kind<=1&&!e.standHeavy&&!a.frozenUntil;
   if(a.yielding)canMove=true;
   // Measure a hard correction before applying either hip offset.
   // Discard both the old pressure and any bank of offscreen footsteps.
   if((a.deltaX+a.shiftX)**2+(a.deltaZ+a.shiftZ)**2>2.25){
    a.gait=null;
    a.shiftX=a.shiftZ=a.deltaX=a.deltaZ=0;
    a.gaitTime=a.gaitX=a.gaitZ=0;
   }
   // Warm-start a packed queue from last draw's settled hips.
   a.pressed=false;
   const retain=a.yielding?pressure:0;
   a.pushX=a.shiftX*retain;a.pushZ=a.shiftZ*retain;
   a.hipX=g.x+a.pushX;a.hipZ=g.z+a.pushZ;
   cast[n++]=a;
  }
  cast.length=n;
  if(canMove&&n>1)contacts(cast,radius);
  const nav=game.outbreak===world?game.outbreakNav:null;
  const stagger=canMove&&n>=8&&dt>0&&dt<.05&&view.screen();
  // Keep hidden walkers near the 20 Hz simulation rate on 60, 90
  // and 120 Hz displays. Each interval divides the same twelve ticks.
  const interval=dt<.01?6:dt<=.0125?4:3;
  tick=(tick+1)%12;
  for(let i=0;i<n;i++){
   const a=cast[i];
   if(a.shiftX||a.shiftZ||a.pushX||a.pushZ){
    if(!a.yielding||!settle(a,dt,nav))a.shiftX=a.shiftZ=0;
   }
   if(downEye||a.viewX||a.viewZ)downedStandOff(a,downEye,dt);
   // Measure once from the final hip position. Both the reaching hand
   // and the eyes use this same target, including in a compressed crowd.
   if(a.rangeGoal&&!a.dead)a.range=Math.sqrt((a.p[0]-a.goal[0])**2+(a.p[1]-a.goal[1])**2);
   if(!strain(a.source.kind)&&!a.crawl&&(!a.dead&&!a.frozenUntil||!a.gait)){
    // Keep every actor in the pose and contact lists. Only coalesce the
    // foot solver outside a generous camera margin, for at most one bank.
    // Only start skipping in the actor's assigned slot. Once a footstep
    // is held, check every frame so a turn restores it immediately.
    const elapsed=a.gaitTime+dt,dx=a.gaitX+a.deltaX,dz=a.gaitZ+a.deltaZ;
    const slot=stagger?(tick+a.id)%interval:0;
    if(slot&&(slot===1||a.gaitTime)&&a.gait&&elapsed<.05-1e-8&&a.yielding&&
       !a.impact&&!a.hurt&&!a.attack&&!a.lunge&&a.range>4&&
       view.depth(a.p[0],a.p.floor+.92*a.scale,a.p[1],3.15*a.scale)===-Infinity){
     a.gaitTime=elapsed;a.gaitX=dx;a.gaitZ=dz;
     continue;
    }
    advanceGait(a,dx,dz,elapsed,a.range,a.speed,cast);
   }
   a.gaitTime=a.gaitX=a.gaitZ=0;
  }
  return cast;
 }
 return {clear,update};
}
