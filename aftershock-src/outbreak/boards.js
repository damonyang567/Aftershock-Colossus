// Last Ride Out 2, simulation.js / src/windows.js, adapted to live
// structural footing and a single co-op author instead of guest awards.
import {boardPassage} from './entry.js';
import {entrySites} from './entrySites.js';
import {formation,zombiePace} from './encounters.js';
import {lostFrame,boardCount,repairStep,repairMark,heldBoard} from './boardSave.js';
import {boardAction,openingOf,windowPose,bindWindow,plankCycle,arcPull,arcPeak} from './boardMotion.js';
import {income,payout} from './windfalls.js';
import {payment} from './scoreInk.js';
import {seatCourt} from './supplies.js';
import {counterOffer,counterNote,tickRelay} from './wall.js';
import {finishShot} from './vesper.js';
import {repel} from './sourceLights.js';

const arcTicks=24; // 1.2 seconds on the shared 20 Hz stun clock.

// Authored exit, sill centre and outward normal. The route solver may
// reject every one. No board ever grants permission to spawn a body.
const town=[
 [3,-.3,-9.65,0,1],         // Meridian Hotel
 [24,-20.72,38.93,0,1],      // King Apartments
 [34,-18.03,-11.02,-1,0],   // King Street
 [18,28.08,20.79,0,1],      // Freight Depot
 [39,-21.6,-42.47,0,1],     // Lincoln Market
 [31,-41.68,17.23,0,-1],    // West Hardware
 [28,-1.73,18.18,0,1,1.18]       // Central Coffee
];
const ship=[
 [64,16.59,7.62,1,0],       // Starboard Walk
 [5,6.92,-53.7,0,1],         // Penthouse suite
 [89,7.18,34.76,1,0],       // Pool arcade
 [15,3.47,-30.72,-1,0,1.18],// Promenade
 [19,-21.87,14.27,0,-1],    // Casino
 [21,18.38,53.93,0,1],      // Car garage
 [57,8.45,119.93,1,0]       // Jet ski dock
];
// Sweet Hollow is a mod and has no entrySites index. Each opening names
// two points inside the original facade as well as the actual vault line.
// boardPassage rechecks concealment, both floors and a route to a survivor.
const court=[
 ['Colonial',-17.75,.15,-21.15,0,1,[[-19.5833,1.2656,-17.004],[-19.6246,1.7855,-16.8915]]],
 ['Tudor west',-28.4,.3,20.5,1,0,[[-28.9737,1.3438,18.804],[-28.9737,1.9569,18.804]]],
 ['Tudor east',-18.75,.3,23.15,0,-1,[[-20.3388,1.3814,18.854],[-20.3388,1.9045,18.854]]],
 ['Deli',-53.75,.325,-27.65,0,1,[[-49.2047,1.3868,-23.754],[-49.2047,1.947,-23.754]]],
 ['Split-Level',28.15,.325,-18,-1,0,[[28.2,1.453,-16.404],[28.0938,1.9349,-16.1915]]],
 ['Ranch',34.35,.3,26,1,0,[[33.6594,1.371,24.729],[33.6688,1.9686,24.654]]],
 ['East porch',48.5,.15,19.9,0,-1,[[50.3731,1.4068,17.1415],[50.3537,1.7195,17.179]]]
].map(([group,x,y,z,nx,nz,points])=>[
 {group,y,need:2,route:[],cover:points.map(([x,y,z])=>({x,y,z}))},x,z,nx,nz
]);
function opening(map,layout,index){
 const [id,x,z,nx,nz,width=1.52]=layout,room=map===101?id:entrySites(map)[id];
 const y=room.y,point=d=>({x:x+d*nx,y,z:z+d*nz});
 return {room,index,x,y,z,p:[x,z],n:[nx,nz],lot:String(index+1),porch:false,w:width,h:1.46,
  sill:y+.64,ground:y+.13,exit:1.82,rear:point(-.85),landing:point(1.82),
  mounted:false,actor:null,boards:3,rebuild:0,charged:false};
}
function supported(nav,s,u){
 const h=nav.grid.ray(s.x+s.n[1]*u,s.y+.2,s.z-s.n[0]*u,0,-1,0,.32,false);
 return h&&h.ny===1&&Math.abs(h.d-.2)<.08;
}
function mount(nav,s){
 const half=s.w/2+.045;
 return !!(supported(nav,s,-half)&&supported(nav,s,half)&&supported(nav,s,0));
}
function state(w){return w.boards??=[3,3,3,3,3,3,3];}
function retire(w,nav,s){
 state(w)[s.index]=lostFrame;
 s.mounted=s.charged=false;s.actor=null;s.boards=s.rebuild=0;
 if(nav.routes)nav.routes=new WeakMap();
}
export function boardRoom(w,nav,write=false){
 const map=nav?.map;
 if(!w||!nav?.grid?.table||!nav?.grid?.ray||!nav?.floor||map!==2&&map!==5&&map!==101)return null;
 let r=nav.breach;
 if(!r||r.seed!==w.seed||r.map!==map||r.frame>w.frame){
  const windows=(map===2?town:map===101?court:ship).map((t,i)=>opening(map,t,i));
  r=nav.breach={seed:w.seed,map,windows,frame:-1,revision:-1,checked:-20};
 }
 // The two room hooks bracket combat once per authoritative tick. A
 // renderer or replay can sample the same room without ticking a perk.
 if(write&&map!==5&&r.before!==w.frame){
  r.before=w.frame;
  seatCourt(w,nav);
  const shots=r.shots??=new WeakMap();
  for(const p of w.players){
   if(w.powerOn)tickRelay(p);
   const g=p.gear;
   if(g&&g['t'+g.slot]){
    state(w);
    shots.set(g,g.serial);
   }
  }
 }
 const check=r.revision!==nav.grid.revision||r.frame<0||w.frame-r.checked>=10;
 if(check){r.revision=nav.grid.revision;r.checked=w.frame;}
 for(const s of r.windows){
  const q=w.boards?.[s.index]??3;
  if(check)s.support=mount(nav,s);
  if(!s.support&&write&&q!==lostFrame){retire(w,nav,s);continue;}
  s.mounted=q!==lostFrame&&s.support;
  // On handoff, only infer a last nail if the previous snapshot showed
  // a hand repair with time to finish. Stock boards start uncharged.
  if(s.charged)s.charged=!!w.powerOn&&s.mounted&&q===3;
  else if(q===3&&s.boards===2&&s.rebuild>0&&w.powerOn&&s.mounted&&
          w.frame-r.frame>=(1-s.rebuild)*16)s.charged=true;
  s.boards=s.mounted?boardCount(q):0;s.rebuild=s.mounted?repairStep(q)/16:0;
  s.actor=null;
 }
 for(const e of w.enemies){
  if(e.action!==boardAction||!(e.hp>0))continue;
  const s=r.windows[openingOf(e)];
  if(!s?.mounted)continue;
  if(s.boards===3)s.charged=!!w.powerOn&&e.actionArg>=arcPull;
  s.actor=windowPose(s,e);bindWindow(e,s);
 }
 r.frame=w.frame;
 return r;
}
export function boardArrival(w,nav,p,n,kind){
 const r=nav.breach;
 if(!r||kind>1||n%3!==1&&!(w.wave===1&&n===2))return;
 const q=formation(w.wave,w.seed),lane=q.rally?.lane||q.lanes?.[n]||q.train?.next===n;
 if(q.pack||lane||!(n===1||n===4&&w.wave>=3||w.left>6))return;
 let best,score=Infinity;
 for(const s of r.windows){
  if(!s.mounted||s.actor||Math.abs(p.y-s.y)>1.4||nav.inPool?.(s))continue;
  const d=Math.hypot(p.x-s.landing.x,p.z-s.landing.z);
  if(d<1.75||d>64)continue;
  const facing=(p.x-s.x)*s.n[0]+(p.z-s.z)*s.n[1];
  const visible=nav.clear(p,s.landing);
  if(n!==1&&(d>22||!visible||facing<0)){
   const budget=(w.left-1)*q.interval;
   const delay=s.boards*plankCycle+(s.charged?arcTicks*.05:0);
   const route=.38+2.82/zombiePace+delay+(d+(visible?0:9))/(q.speed||1);
   if(!(budget>route+4))continue;
  }
  const cost=d+(facing<0?31:0)+(visible?0:9)+(3-s.boards)*3;
  if(cost>=score)continue;
  // Never allow a cosmetic board or a player-built repair to provide
  // cover for an arrival. Only the actual ship or town counts.
  r.pass=s;
  try{
   const at=boardPassage(w,nav,p,s,kind);
   if(at){best=at;score=cost;}
  }finally{r.pass=null;}
 }
 return best;
}
export function reserveWindow(w,e,s){
 const q=state(w);
 q[s.index]=s.boards;s.rebuild=0;
 e.action=boardAction;e.actionAt=w.time;e.actionArg=(s.index*4+s.boards)*100000;
 if(w.powerOn&&s.charged&&s.boards===3)e.actionArg+=arcPull;
 e.yaw=Math.fround(Math.atan2(-s.n[0],-s.n[1]));
 s.actor=windowPose(s,e);bindWindow(e,s);
}
function release(e,s,nav){
 if(s)s.actor=null;
 e.action=e.actionAt=e.actionArg=e.windup=e.stuck=0;e.best=999;
 nav.routes?.delete(e);
}
export function windowStep(w,nav,e,rate){
 const s=nav.breach?.windows[openingOf(e)];
 if(!s?.mounted||!s.actor||e.falling||e.crawl||e.vy>0||Math.hypot(e.x-s.x,e.z-s.z)>2.25){
  release(e,s,nav);return false;
 }
 e.progress=w.time;e.windup=e.stuck=0;
 if(!w.powerOn&&s.boards===3&&e.actionArg>=arcPull)e.actionArg-=arcPull;
 // Only the short kick travels during stasis. The existing floor and
 // loose-cover checks still own every step back to the concealed mark.
 const kicking=s.actor.entry.arc&&s.actor.entry.time<arcPeak;
 if(e.iceTicks>0&&!kicking)return true;
 // A newly loose deck slab or a real shove takes precedence over a vault.
 const y=nav.floor(e.x,e.y,e.z);
 if(y===null||Math.abs(y-s.y)>.2||Math.abs(e.x-s.actor.p[0])>.18||Math.abs(e.z-s.actor.p[1])>.18){
  release(e,s,nav);return false;
 }
 e.actionArg+=kicking?500:Math.round(500*rate);
 const a=windowPose(s,e),x=a.p[0],z=a.p[1],h=nav.floor(x,s.y,z);
 if(h===null||Math.abs(h-s.y)>.2||nav.inPool?.(s)||
    nav.clearLoose&&!nav.clearLoose(e.x,e.y+.35,e.z,x,h+.35,z,1.46)){
  release(e,s,nav);return false;
 }
 e.x=Math.fround(x);e.z=Math.fround(z);e.y=Math.fround(h);
 if(a.entry.expected<s.boards){
  state(w)[s.index]=s.boards=a.entry.expected;
  s.charged=false;
  if(a.entry.arc)e.iceTicks=arcTicks;
 }
 if(a.entry.done)release(e,s,nav);
 return true;
}
export function breakFrames(w,nav,shot){
 if(!nav.breach||shot.tool!==71)return;
 for(const s of nav.breach.windows){
  if(!s.mounted)continue;
  const x=shot.x-s.x,z=shot.z-s.z,y=shot.y-s.y;
  if(y<-.2||y>2.35||Math.abs(x*s.n[0]+z*s.n[1])>.34||
     Math.abs(x*s.n[1]-z*s.n[0])>s.w/2+.24)continue;
  retire(w,nav,s);
 }
}
function near(w,p,nav){
 if(!p||!p.hp||p.away||p.flightOwner||p.gear?.cycle||p.bloomTicks||nav?.soloPaused||w.phase==='lost')return;
 let best,range=Infinity;
 for(const s of nav?.breach?.windows||[]){
  if(!s.mounted||s.actor||s.boards===3||Math.abs(p.y-s.y)>.55)continue;
  const x=p.x-s.x,z=p.z-s.z,d=x*s.n[0]+z*s.n[1];
  if(d<0||d>2.36||d>=range||Math.abs(x*s.n[1]-z*s.n[0])>1.35)continue;
  const y=nav.floor(p.x,p.y,p.z);
  if(y==null||Math.abs(p.y-y)>.28)continue;
  // A second intact wall, a loose slab or another deck cannot be used
  // to repair this sill. End the check in front of the moving timber.
  const target={x:s.x+.43*s.n[0],z:s.z+.43*s.n[1],y:s.y};
  if(!nav.clear(p,target))continue;
  best=s;range=d;
 }
 return best;
}
export function boardChoice(w,p,nav){return near(w,p,nav)?4:0;}
export function boardPrompt(w,p,nav,use,mini){
 const q=counterOffer(w,p,nav);
 if(q){
  const key=(use||'USE').split(' / ').at(-1);
  return {...q,note:counterNote(w,p,q),title:(q.enable&&!mini&&key!=='USE'?key+'   ':'')+q.title};
 }
 const s=near(w,p,nav),r=nav?.breach;
 if(!s){
  const last=r?.repaired;
  if(last?.mounted&&last.boards===3&&r.paid===p?.mark&&r.notice>w.time&&p?.hp>0&&
     Math.abs(p.y-last.y)<=.55&&Math.hypot(p.x-last.x,p.z-last.z)<2.8)
   return {title:'BOARD REBUILT   +'+r.reward+' PTS',note:'3 / 3 boards',caption:'',enable:false};
  return;
 }
 const reward=payout(w,p,10);
 return {title:(mini?'':('Hold '+use+'   ·   '))+'Rebuild   '+s.boards+' / 3',
  note:'+'+reward+' pts per board  ·  '+(s.rebuild?Math.ceil((1-s.rebuild)*.8*10)/10:.8)+'s',
  progress:s.rebuild,enable:true,caption:'REBUILD'};
}
export function repairBoards(w,nav,active,commit,reserved){
 const r=nav.breach;
 if(!r||!w.boards)return;
 if(r.shots&&r.before===w.frame&&r.after!==w.frame){
  r.after=w.frame;
  for(const [p] of active){
   const g=p.gear;
   if(g&&r.shots.has(g)){finishShot(g,r.shots.get(g));r.shots.delete(g);}
  }
 }
 let claimed=0;
 for(const s of r.windows){
  if(!s.mounted||s.boards===3||s.actor)continue;
  const old=w.boards[s.index],mark=repairMark(old);
  let helper;
  for(const [p,input,placed] of active){
   if(placed===false||!input.use||input.keep||input.knife||p.knifeUntil>w.time||input.stale||
      input.choice!==4||input.viewed!==-1||!p.mark||(claimed&p.mark)||near(w,p,nav)!==s||reserved?.(p))continue;
   if(!helper||p.mark===mark||helper.mark!==mark&&p.mark<helper.mark)helper=p;
  }
  let next=s.boards;
  if(helper){
   claimed|=helper.mark;
   const ticks=(mark===helper.mark?repairStep(old):0)+1;
   if(ticks<16)next=heldBoard(s.boards,helper.mark,ticks);
   else{
    const amount=payout(w,helper,10);
    income(helper,amount);payment(w,helper,amount,'BOARD REBUILT');
    r.repaired=s;r.reward=amount;r.notice=w.time+.72;r.paid=helper.mark;
    next=++s.boards;
    if(next===3){
     s.charged=!!w.powerOn;
     porchReply(w,nav,r,s,helper);
    }
   }
  }
  w.boards[s.index]=next;s.rebuild=repairStep(next)/16;
  if(next!==old&&next<=3&&next>boardCount(old))commit?.('board');
 }
 if(r.pushes?.length)stepPushes(w,nav,r);
}

// Last Light windows.js, reply(). The last nail at the home barricade
// gives a solo player room to turn once per wave. Keep the .19 s easing
// and let live navigation stop the shove at real walls and missing floors.
function porchReply(w,nav,r,s,p){
 if(!nav.solo||!nav.advance||nav.map===5||s.index!==0||w.phase!=='playing'||r.answered===w.wave)return;
 for(const e of w.enemies){
  if(!(e.hp>0)||e.dead||e.action>=10||e.falling||e.iceTicks||e.vx||e.vz||
     e.kind!==0&&e.kind!==1&&e.kind!==3||Math.abs(p.y-e.y)>.65)continue;
  const x=e.x-p.x,z=e.z-p.z,d=Math.hypot(x,z);
  if(d>2.4||!nav.clear(p,e))continue;
  e.windup=0;e.iceTicks=10;
  r.answered=w.wave;
  (r.pushes??=[]).push({p:e,repulse:{x:1.05*(d?x/d:s.n[0]),z:1.05*(d?z/d:s.n[1]),left:1}});
 }
}
function stepPushes(w,nav,r){
 const motion={move(e,x,z){
  const target={x:e.x+x,y:e.y,z:e.z+z};
  nav.routes?.delete(e);
  for(let left=Math.hypot(x,z);left>.0001;left-=.16)
   if(!nav.advance(e,target,Math.min(.16,left),null))break;
 }};
 r.pushes=r.pushes.filter(a=>{
  const e=a.p;
  if(!w.enemies.includes(e)||e.hp<=0||e.falling||e.action>=10)return false;
  repel(a,motion,.05);
  return !!a.repulse;
 });
}
