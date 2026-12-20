import {inServiceRange} from './gale.js';
import {formation,wingIndex,zombiePace} from './encounters.js';
import {stageWing,stageEscort,stageTail} from './packHunt.js';
import {stageBrute} from './brute.js';
import {liveChain} from './roundChain.js';
import {vergeLighting} from './verge.js';
// Outbreak game.js spawn(). Keep the lead in sight on the initial
// board only. A hole, pool, occupied landing or blocked shot delegates
// to ordinary concealed emergence.
export function firstRunner(w,nav,p,aim){
 if(w.frame!==1||w.wave!==1||w.serial||aim===null||!nav.floor||!nav.connected)return;
 const c=Math.cos(aim),s=Math.sin(aim);
 // At walker pace this leaves roughly seven seconds to line up a shot.
 const x=p.x+.6*c-15.5*s,z=p.z-.6*s-15.5*c;
 const y=nav.floor(x,p.y,z,true);
 if(y==null)return;
 const a={x,y,z};
 if(nav.inPool?.(a)||!nav.connected(p,a))return;
 if(nav.clearLoose&&!nav.clearLoose(p.x,p.y+.35,p.z,x,y+.35,z,1.46))return;
 for(const q of w.players)if(!q.away&&!q.flightOwner&&Math.hypot(q.x-x,q.y-y,q.z-z)<8)return;
 return a;
}
// The director calls streetDelay immediately after placing EACH slot,
// including the zero-delay members of a group, before the first stride.
// Configure only that arrival. Cached formation rows belong to all rooms.
function arrival(w,nav,p,slot){
 const e=w.enemies?.[w.enemies.length-1];
 if(!e||e.id!==w.serial||e.progress!==w.time||w.total-w.left!==slot+1)return;
 // waves.js member(): the early lead has a walker's HP and variation.
 // Hold its sprint boost until the round-four double sprint and Brute.
 if(w.wave<4&&e.kind===1){
  e.kind=0;
  e.speed=Math.fround(e.speed-2.15*zombiePace);
 }
 if(e.kind===5){
  const i=wingIndex(w,slot);
  if(i)stageWing(w,nav,p,e,slot,i);
  return;
 }
 if(w.wave===4&&slot===2&&e.kind===2)stageBrute(w,nav,p,e);
 if(e.kind>1)return;
 // hunt.js wing(): one direct line and two shoulders. The source
 // pursuit solver folds both offsets back to zero before contact.
 const i=slot%3;
 e.flank=i===0?0:i===1?1:-1;
 if(w.wave<=4&&w.left<2&&e.kind===0&&(e.action===10||e.action===12))stageTail(w,nav,p,e);
 if((w.wave===3||w.wave===4)&&slot>=6&&slot<=5+(formation(w.wave,w.seed).escort||0)&&
    e.kind===0&&(e.action===10||e.action===12)&&escortReady(w,nav,p,slot)&&roomToTurn(w,nav,p))
  stageEscort(w,nav,p,e,slot);
}
// waves.js escort. The new walker already occupies one live slot here.
function escortReady(w,nav,p,slot){
 const g=p.gear;
 if(!nav.solo||w.players.length!==1||p.hp<75||w.time-p.hurtAt<5||p.guardUntil>w.time||
    g.post||g.cycle||g.reload||p.knifeUntil>w.time||nav.bellChart||nav.bellBlocked||
    p.rescueAt||w.rain?.left||vergeLighting(p)||p.treat===6&&p.treatTicks>0||
    g['g'+g.slot]!==12&&!(g['a'+g.slot]>=4))return false;
 return liveChain(w,p)>=4||p.roundChain?.bestChain>=4&&w.enemies.length-1<=slot-5;
}
// waves.js roomToTurn. Every one of the three paths must
// still stand on connected floor. Recheck after a rocket or a sinking deck.
function roomToTurn(w,nav,p){
 if(!nav.floor||!nav.connected||nav.inPool?.(p))return false;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  let clear=true;
  for(const offset of [0,-.14,.14]){
   const x=p.x+4*Math.cos(a+offset),z=p.z+4*Math.sin(a+offset);
   const y=nav.floor(x,p.y,z,true);
   const q={x,y,z};
   if(y==null||nav.inPool?.(q)||w.enemies.some(e=>e.hp>0&&(e.x-x)**2+(e.y-y)**2+(e.z-z)**2<25)||
      !nav.connected(p,q)||nav.clearLoose&&!nav.clearLoose(p.x,p.y+.35,p.z,x,y+.35,z,1.46)){
    clear=false;break;
   }
  }
  if(clear)return true;
 }
 return false;
}
// Donor earlyDelay with the game's normal solo mode and three-axis
// distance. A new player in trouble always keeps the slower default.
function earlyDelay(w,p,slot,interval){
 if(w.frame-Math.round(p.hurtAt*20)<80||p.gear.cycle||p.hp<60||w.enemies.some(a=>
    a.hp>0&&!(a.action>=10)&&(a.x-p.x)**2+(a.y-p.y)**2+(a.z-p.z)**2<36))return;
 if(w.wave===1){
  if(slot===2)return .36;
  if(slot===4)return .21;
  if(slot===3)return 1.75;
 }else{
  if(slot===1)return .26;
  if(slot===2)return 1.65;
  if(slot>=4){
   const gap=w.wave===2?slot%2===0:slot===5||slot===6||slot===8||slot===10;
   if(gap)return .22;
   return interval*1.48;
  }
 }
}
// waves.js quickReply. The delay is selected after the entire pack is
// placed, so convert the last member back to its leader.
function quickReply(w,nav,p,slot){
 const leader=slot-wingIndex(w,slot),g=p.gear;
 if(!(w.wave===5&&leader===6||w.wave>5&&leader>0&&leader%(w.wave===10?6:8)===0&&w.left>5)||
    p.hp<60||w.time-p.hurtAt<6||p.guardUntil>w.time||g.cycle||g.reload||p.knifeUntil>w.time||
    p.treat===6&&p.treatTicks>0||vergeLighting(p)||nav.bellBlocked||nav.bellChart||liveChain(w,p)<4||
    w.enemies.length>4||g['g'+g.slot]!==12&&!(g['a'+g.slot]>=8))return;
 let nearest=Infinity;
 for(const a of w.enemies)if(a.hp>0){
  if(w.wave>5&&!nav.clear(p,a))return;
  nearest=Math.min(nearest,Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z));
 }
 if(w.wave>5)return nearest>=12&&nearest<Infinity ? .42 : 0;
 return nearest>=8&&nearest<21 ? .82 : 0;
}
export function streetDelay(w,nav,p,slot,interval,base){
 arrival(w,nav,p,slot);
 if(!base||!nav.solo||w.players.length!==1||p.rescueAt||p.gear.post||w.rain?.left)return base;
 const gap=w.wave<=4?earlyDelay(w,p,slot,interval):w.wave%5===0&&w.wave<=15?quickReply(w,nav,p,slot):0;
 return gap&&roomToTurn(w,nav,p)?gap:base;
}
// The donor stores the completed round through the break. Here the
// simulation calls this at clear, just before incrementing its wave.
export function breakLength(w,nav){
 const p=w.players[0],run=p?.roundChain;
 if(w.wave>3||!nav.solo||w.players.length!==1||!p||p.away||p.hp<80||!(run?.bestChain>=3)||
    w.frame-Math.round(p.hurtAt*20)<80||p.gear.cycle||p.gear.post||p.rescueAt||w.rain?.left||
    w.lastCall?.stage==='record'||w.firstLight?.stage&&w.firstLight.stage!=='idle')return 9;
 // The donor's door sells full restocks and healing. Here those actions
 // live at two separate terminals. Match the range used by the actual sale.
 for(const a of w.stations){
  if(inServiceRange(a,Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z))&&nav.clear(p,a))return 9;
 }
 if(w.wave===1&&!run.spent&&!(p.earned>p.points))return 8;
 return w.wave===2?7:6;
}
