import {state} from '../state.js';

export const hydrantCue=157;
let street;
// The regular camera also imports this file through verge.js. Keep the
// combat modules and the Sweet Hollow binding inside the Zombies bundle.
export function installHydrants(services){
 if(!street&&typeof on==='function')on('frame',bindCourt);
 street=services;
}

// Match a recent surface hit or detonation to the valve, not the host
// that posted the cut. A pipe sheared by debris saves the nearest survivor.
function beneficiary(w,o){
 let shooter=0,nearest=Infinity,owner;
 for(let i=w.events.length-1;i>=0;i--){
  const a=w.events[i];
  if(w.time-a.at>1)break;
  if(a.kind!==106&&a.kind!==114&&a.kind!==140||a.at>w.time)continue;
  const range=a.kind===106?.8:3;
  if((a.x-o.x)**2+(a.y-o.y)**2+(a.z-o.z)**2<=range*range){shooter=a.owner;break;}
 }
 for(const p of w.players){
  if(!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks)continue;
  if(p.id===shooter)return p;
  const d=(p.x-o.x)**2+(p.y-o.y)**2+(p.z-o.z)**2;
  if(d<nearest){nearest=d;owner=p;}
 }
 return owner;
}

function blast(w,nav,o,vx,vz){
 const owner=beneficiary(w,o);
 if(!owner)return;
 const {zombiePace,repelTown,stagger,income,payout,payment}=street;
 const speed=Math.hypot(vx,vz),upright=speed<3;
 const ux=upright?0:vx/speed,uz=upright?0:vz/speed;
 const reach=upright?1.8:Math.min(6,.55*speed);
 let count=0;
 for(const e of w.enemies){
  if(!(e.hp>0)||e.dead||e.falling||e.action>=10||e.kind===6||e.action===3||
     e.bowled||e.vx||e.vy||e.vz||e.iceTicks>0||!(Math.abs(e.y+.48-o.y)<1.15))continue;
  const x=e.x-o.x,z=e.z-o.z,d2=x*x+z*z;
  if(!(d2<=reach*reach))continue;
  // A missing bonnet sends water straight up. Only the short skirt
  // around its base can catch feet. A punctured cap throws a wide fan.
  const along=x*ux+z*uz,side=x*uz-z*ux;
  if(!upright&&(along<0||Math.abs(side)>.34+.54*along))continue;
  if(!nav.clear(o,e))continue;
  const heavy=e.kind===2||e.standHeavy,d=Math.sqrt(d2);
  const force=(3.6-1.8*d/reach)*(heavy?.45:1);
  let dx=d?x/d:upright?1:ux,dz=d?z/d:uz;
  // A shot into the near cap aims the jet back down the firing lane.
  // Split the front rank around the survivor caught in that lane.
  for(const p of w.players){
   if(!(p.hp>0)||p.away||p.flightOwner||Math.abs(p.y-e.y)>1)continue;
   const a=p.x-e.x,b=p.z-e.z,ahead=a*dx+b*dz,across=a*dz-b*dx;
   if(!(ahead>0&&ahead<force*zombiePace+.65&&Math.abs(across)<.7))continue;
   const turn=Math.abs(across)<.06?(e.id&1?1:-1):Math.sign(across),old=dx;
   dx=.28*dx-.96*dz*turn;dz=.28*dz+.96*old*turn;
   break;
  }
  // Meridian's repelTown sweeps these metres in 8 cm steps. The Y
  // word is the recoil clock. Never write positions through cover.
  e.vx=Math.fround(dx*force);e.vz=Math.fround(dz*force);e.vy=1;
  // Sweet Hollow has no persistent recoil clock. Sweep the same
  // displacement now, as its melee shoves do, leaving no velocity behind.
  if(nav.map===101)repelTown(e,nav,.19);
  stagger(e,w.time,.72);
  e.progress=w.time;e.stuck=0;nav.routes?.delete(e);
  // Briefly pin the feet, then let ordinary pursuit recover at its
  // wounded pace. Both clocks expire through the normal simulation.
  e.iceTicks=heavy?8:14;
  if(e.kind<=1&&!e.crawl){e.pressing=0;e.hurtMs=220;}
  count++;
 }
 if(!count)return;
 const points=payout(w,owner,40);
 income(owner,points);payment(w,owner,points,'WASHED!');
 w.events.push({kind:hydrantCue,owner:owner.id,weapon:0,tier:count,x:o.x,y:o.y,z:o.z,
  mat:points,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
}

// Guests receive the wallet in the checkpoint. Only queue the local
// label, once, for a new receipt in the just-arrived simulation steps.
function guestReceipt(r,w){
 for(let i=w.events.length-1;i>=0;i--){
  const e=w.events[i],frame=Math.round(e.at*20);
  if(frame<=r.updated||w.frame-frame>7)break;
  if(e.kind!==hydrantCue||e.owner!==w.localId||frame<(w.eventFloor||0)||frame>w.frame)continue;
  const p=w.players.find(q=>q.id===e.owner);
  if(p)street.payment(w,p,e.mat,'WASHED!');
 }
}

// Water.pack appends eight words per parcel, ending in serial*8 +
// type + age*.12. Only fountain() emits type 3. Sample a bounded tail
// of fresh, pressurized outlets, never the pool or the full spray.
function pressure(r,w,water){
 if(!water?.length||water===r.water)return;
 r.water=water;
 const end=Math.max(0,water.length-48*8);
 parcel:for(let i=water.length-8;i>=end;i-=8){
  const age=(water[i+7]%8-3)/.12;
  if(!(age>=0&&age<.055))continue;
  const vx=water[i+4],vy=water[i+5],vz=water[i+6],v2=vx*vx+vy*vy+vz*vz;
  if(!(vy>3&&v2>81&&v2<400))continue;
  // Back out the flight and the nozzle offset. The three samples
  // per tick, their jitter and the whole sustained jet share one latch.
  const x=water[i]-vx*(age+.018),z=water[i+2]-vz*(age+.018);
  const y=water[i+1]-vy*(age+.022);
  if(!Number.isFinite(x+y+z))continue;
  const valves=r.valves??=[];
  for(const q of valves)if((q.x-x)**2+(q.z-z)**2<1)continue parcel;
  const o={x,y,z};valves.push(o);
  if(w&&w.phase==='playing'&&w.enemies.length&&!r.nav.voiceGuest&&!r.nav.soloPaused)
   blast(w,r.nav,o,vx,vz);
 }
}

function streetStep(r,w){
 if(r.nav.voiceGuest&&w.event!==r.received)guestReceipt(r,w);
 r.received=w.event;
 if(state.stats.streams>0)
  pressure(r,state.loading||state.syncing||state.pendingReset?null:w,state.water);
}

// Sweet Hollow has street valves but no garden. Its combat context
// reads the structural cut count before the hunt. Bind once per navigator
// and use boardRoom's writer stamp to ignore previews and repeated hands.
function courtStep(nav){
 const w=state.outbreak,room=nav.breach;
 if(!w||!room||state.outbreakNav!==nav||room.seed!==w.seed)return;
 const r=room.hydrants;
 if(!r){
  room.hydrants={nav,updated:w.frame,received:w.event};
  pressure(room.hydrants,null,state.water);
 }else if(w.frame>r.updated&&(nav.voiceGuest||room.before===w.frame)){
  streetStep(r,w);r.updated=w.frame;
 }
}
function bindCourt(){
 const nav=state.outbreakNav;
 if(nav?.map!==101||!nav.cuts)return;
 if(!nav.hydrantBound){
  const cuts=nav.cuts;
  nav.cuts=()=>{courtStep(nav);return cuts();};
  nav.hydrantBound=true;
  courtStep(nav);
 }else if(nav.voiceGuest)courtStep(nav);
}

// Adapt the actors and height queries, keeping crossings, timing,
// exclusions, directions and the one-per-wave latch in sourceWash.js.
const poses=new WeakMap();
function position(a){
 a.p[0]=a.body.x;a.p[1]=a.body.z;
}
// The centre and both pins can survive a hole in the opening. Sample
// the actual crossing once, after the donor has accepted the sweep.
export function dryCrossing(nav,gate,z){
 const y=nav.floor(gate.x,gate.y,z);
 return Number.isFinite(y)&&Math.abs(y-gate.y)<.08;
}
// A head can still see the pursuers after the player's feet have
// fallen through a cut. Never start a sweep from under the sill.
export function atSill(gate,y,reach=.86){
 return y>=gate.y-.08&&y<=gate.y+reach;
}
function candidates(r){
 const who=r.who,gate=who.atGate;
 const list=who.lineup;
 list.length=0;
 if(!gate)return list;
 const at=(who.p[0]-gate.x)/(who.p[0]-who.washX);
 if(!dryCrossing(r.nav,gate,who.p[1]-at*(who.p[1]-who.washZ)))return list;
 for(const e of who.infected||[]){
  if(!(e.hp>0)||e.dead||e.falling||e.bowled||Math.abs(e.y-gate.y)>1.28||
     Math.abs(e.x-gate.x)>10||Math.abs(e.z-gate.z)>10)continue;
  let a=poses.get(e);
  if(!a){
   a={p:[0,0],body:e};a.p.actor=e;poses.set(e,a);
  }
  position(a);
  a.kind=e.kind===2?'heavy':'';
  a.entry=e.action>=10;a.boss=e.kind===6;
  a.charge=e.action===2||e.action===3;a.fuse=e.action===1;
  a.repulse=!!(e.vx||e.vz||e.vy);a.frozenUntil=e.iceTicks>0?who.time+.05*e.iceTicks:0;
  list.push(a);
 }
 return list;
}
export function initWash(r){
 const g=r.who;
 // gateRoom advances the room on every simulation tick, even with
 // both cuts locked. stepWash alone runs only after both purchases.
 if(street&&r.nav.map===2){
  const hinges=r.api.update;
  if(state.outbreakNav===r.nav)pressure(r,null,state.water);
  r.api.update=dt=>{
   hinges(dt);
   const w=state.outbreak;
   if(state.outbreakNav!==r.nav||!w||w.seed!==r.seed)return;
   streetStep(r,w);
  };
 }
 // The donor reads actors only after an actual gate crossing. A normal
 // frame, including an occupied room, performs no roster scan.
 g.runStats={};g.cuts=r.api;g.lineup=[];g.running=false;
 Object.defineProperty(g,'actors',{get:()=>candidates(r)});
 g.H=(x,z)=>{
  // Draping the fabric needs one surface height, not a spawn clearance
  // test at the centre, four corners and overhead on every draw.
  const y=r.nav.floor(x,g.washY,z);
  return Number.isFinite(y)&&Math.abs(y-g.washY)<.65?y:g.washY;
 };
}
export function stepWash(w,p,nav,h){
 const r=nav.garden;
 if(!r||!nav.solo||w.cuts!==3||w.players.length!==1)return;
 const g=r.who,old=r.api.wash;
 let here;
 for(const s of r.gardenGates){
  if(s.mounted&&s.open&&Math.abs(p.x-s.x)<9.1&&Math.abs(p.z-s.z)<9.1&&atSill(s,p.y,1.85)){here=s;break;}
 }
 if(!here&&!g.running&&!old)return;
 if(p.id!==g.runner||p.respawn!==g.spawn||g.frame!=null&&g.frame+1!==w.frame){
  g.p=[p.x,p.z];g.runner=p.id;g.spawn=p.respawn;
 }
 if(g.noticeTime>0)g.noticeTime=Math.max(0,g.noticeTime-(w.time-(g.time??w.time-.05)));
 g.frame=w.frame;g.time=w.time;g.wave=w.wave;
 g.runStats.rushHour=!!(nav.rushHour||w.rushHour);
 g.state=w.phase==='playing'?'wave':w.phase;
 g.running=!!(p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&(here||old));
 g.player=p;g.health=p.hp;g.y=p.y;g.p[0]=p.x;g.p[1]=p.z;
 const finale=w.firstLight?.stage;
 const racing=finale&&finale!=='idle'&&finale!=='preview'&&finale!=='won';
 g.portalDelay=!g.running||nav.soloPaused||!here||p.rescueAt||!h||h.id!==p.id||h.stale||h.unconfirmed||
  (h.respawn||0)!==p.respawn||p.gear?.edgeMaskHi||nav.inPool?.(p)||w.rain?.left>0||racing;
 g.atGate=here;
 if(h&&here&&Math.abs(p.x-here.x)<=1.5)g.yaw=Math.atan2(-h.dx,-h.dz)||0;
 g.infected=w.enemies;
 if(!old&&here)g.washY=here.y;
 r.api.updateWash();
 // Gate prompts also write g.p between steps. Only simulation samples
 // belong to this sweep.
 g.washX=p.x;g.washZ=p.z;
 const wash=r.api.wash;
 if(!wash)return;
 if(wash===old){for(const a of wash.crowd)position(a);return;}
 g.washY=wash.gate.y;
 for(const a of wash.crowd){
  const e=a.body;
  e.iceTicks=Math.max(e.iceTicks||0,Math.round((a.frozenUntil-w.time)*20));
  e.windup=0;
 }
}
