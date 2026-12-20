// Last Ride Out simulation.js, galePost and nearPost. In a ship, the
// original 2.85 m reach is three-dimensional and also needs clear sight.
import {keepFee,stats} from './combat/arsenal.js';
import {reelIndex} from './combat/reel.js';
import {streetNear} from './supplies.js';
import {wearingRelay} from './wall.js';
export function inServiceRange(a,d){
 return a.kind==='gale'?d<2.85:d<=2.6;
}
export function serviceNear(w,p,nav){
 let site=null,range=Infinity;
 const street=nav?.map===2||nav?.map===101;
 for(const a of w.stations){
  if(a.kind!=='gale'&&a.kind!=='vesper'&&a.kind!=='armor'&&a.kind!=='ammo')continue;
  const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z;
  if(Math.abs(x)>2.9||Math.abs(z)>2.9||Math.abs(y)>(street ? .7 : 2.9))continue;
  const d=Math.hypot(x,y,z);
  if(d>=range||!(street&&a.kind==='vesper'?d<2.9:inServiceRange(a,d)))continue;
  if(street&&a.kind==='armor'&&p.gear?.armor&&(!w.powerOn||wearingRelay(p)))continue;
  if((street||a.kind==='gale'||a.kind==='vesper')&&nav?.onFloor&&!nav.onFloor(a))continue;
  if(!nav||nav.clear(p,a)){site=a;range=d;}
 }
 if(street){
  const a=streetNear(nav,p);
  if(a&&Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<range)return a.kind==='ammo'?a:null;
 }
 return site;
}
// The reader and the room share a 20 Hz clock. Restore integer ticks
// before rounding up so e.g. a float32 1.2 never reads as 1.3 seconds.
const tenths=g=>Math.max(1,Math.ceil(Math.round(g.postTime*20)/2));
const seconds=g=>Math.ceil(tenths(g)/10);
const mint='#7affc5',gold='#ffd069';
// The sealed roller never discloses its chosen print before the lid opens.
export function postLabel(p){
 const g=p?.gear;
 if(!g)return 'GALE POST  ·  500';
 if(g.post===1)return g.postTime<=.510001?'GALE POST  ·  SEALED':'DRAWING  ·  '+tenths(g)/10+'s';
 if(g.post===2){
  const a=stats(g.prize);
  return (a?.rare?'★ ':'')+(a?.name||'TAKE')+'  ·  '+seconds(g)+'s LEFT';
 }
 if(g.post===3)return g.declined?'OFFER ENDED':'GALE POST  ·  CLOSING';
 const free=p.treat===2&&p.treatTicks>0;
 if(g.misses>=3)return '★ RARE DRAW  ·  '+(free?'FREE':'500');
 return free?'GALE POST  ·  FREE DRAW':p.points>=500?'GALE POST  ·  DRAW 500':'GALE POST  ·  500';
}

// Use the eight existing reel clicks, including the face-down card.
// Neither the rolling display nor the seal needs to read the prize.
export function postNotice(g){
 if(g.post===1){
  const beat=reelIndex(g)+1;
  return {ink:g.misses>=3?gold:mint,title:beat===8?'SEALED':'MYSTERY BOX',
   note:(g.misses>=3?'★ RARE GUARANTEED':'GALE POST')+'  ·  '+(tenths(g)/10).toFixed(1)+'s',beat};
 }
 if(g.post!==2)return;
 const left=seconds(g);
 if(left>3&&left<=8)return;
 const item=stats(g.prize);
 if(!item?.weight)return;
 if(left<=3)return {ink:'#ffad66',title:'LAST CHANCE  ·  '+left+'s',note:(item.rare?'★ ':'')+item.name};
 return {ink:item.rare?gold:mint,title:(item.rare?'★ RARE  ·  ':'')+item.name,
  note:printRole(item)+'  ·  '+item.damage+' DMG'+(item.size?'  ·  '+item.size+' RDS':'  ·  Hold fire to charge')};
}
export function postReceipt(e,g){
 if(e.kind!==110||e.mat!==keepFee(e.tier))return;
 const item=stats(e.weapon,e.tier);
 if(!item?.weight||!(g.g0===e.weapon&&g.t0===e.tier||g.g1===e.weapon&&g.t1===e.tier))return;
 return {ink:item.rare?gold:mint,title:(item.rare?'★ ':'')+item.name+'  ·  EQUIPPED',
  note:item.energy==='blade'?'Tap to slash  ·  Hold to charge':
   item.damage+' DMG  ·  '+item.size+' RDS  ·  '+item.duration.toFixed(2)+'s RELOAD'};
}
const coordinates=new DataView(new ArrayBuffer(4));
function coordinate(x){
 coordinates.setFloat32(0,x);
 return coordinates.getUint32(0);
}
function mix(tag,value){return Math.imul(tag^value,16777619);}
// Identify the displayed offer using fields shared by live and restored
// banks. An old press cannot buy from a relocated fixture or a new reel.
export function serviceOffer(w,p,site,choice){
 if(choice<1||choice>3||site?.kind!==(choice===3?'vesper':'gale'))return 0;
 const g=p.gear,slot=g.slot;
 let tag=mix(2166136261,w.seed);
 for(const value of [p.id,p.seat,p.respawn,choice,coordinate(site.x),coordinate(site.y),
     coordinate(site.z),slot,g['g'+slot],g['t'+slot]])tag=mix(tag,value);
 if(choice===1)tag=mix(tag,+(p.treat===2&&p.treatTicks>0));
 if(choice<=2)tag=mix(tag,g.seed);
 if(choice===2)tag=mix(tag,g.prize);
 return tag>>>0||1;
}
export function serviceRequest(offer,edges,action){
 return offer?(mix(offer,(edges>>>8&255)|(action<<8))>>>0||1):0;
}
export function printRole(w){
 return w.energy==='blade'?'Melee':w.energy==='comet'?'Splash':
  w.delay<.1?'Rapid':w.damage>=100?'Heavy':'Quick';
}
let first;
export function clearPostCall(){first=null}
// The first crossing of 500 points in waves one or two can ring a
// directional pair. Do not replay it when a guest inherits an old bank.
export function listenPost(s,q,p,w,sound){
 if(!q||!p||!p.gear||p.id!==(q.localId??p.id)||q.phase==='lost'){first=null;return;}
 const g=p.gear,canPay=p.points>=500;
 if(!first||first.id!==p.id||first.seat!==p.seat||first.seed!==q.seed||first.time>q.time){
  first={id:p.id,seat:p.seat,seed:q.seed,canPay,called:false,time:q.time,until:0};
 }
 const t=first;
 const last=t.time;t.time=q.time;
 if(g.post||g.misses||g.declined){t.called=true;t.until=0;return;}
 if(t.called&&!t.until)return;
 if(!t.canPay&&canPay){
  t.called=true;
  if(q.phase==='playing'&&q.wave<=2&&q.time-last<=.35)t.until=last+.32;
 }
 t.canPay=canPay;
 if(!t.until)return;
 if(!canPay||!w||q.phase!=='playing'||p.treat===2&&p.treatTicks>0||!(p.hp>0)||p.away||
    s.zChartLock||s.loading||s.syncing||s.hidden||s.zExit||!s.sound){t.until=0;return;}
 if(t.time<t.until)return;
 const age=t.time-t.until;t.until=0;
 if(age>.25)return;
 const a=q.stations?.find(t=>t.kind==='gale');if(!a)return;
 const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz),yaw=q.yaw??0;
 if(d<2.5||Math.hypot(d,p.y-a.y)>18||-(dx*Math.sin(yaw)+dz*Math.cos(yaw))>.78*d)return;
 const pan=.88*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d;
 sound(s,'rattle',null,0,null,null,false,false,{pan});
}
// Last Ride Out shows the paid tier transfer for two seconds. Only
// reconstruct the receipt from an acknowledged owner's take event.
export function keptPost(q,p){
 const events=q.events;
 if(!events||p.gear.post===1||p.gear.post===2)return null;
 for(let i=events.length-1;i>=0;i--){
  const e=events[i],frame=Math.round(e.at*20),age=q.frame-frame;
  if(age>=40)return null;
  if(e.owner!==p.id||e.kind!==110)continue;
  if(age<0||!(e.tier>0)||e.mat!==keepFee(e.tier)||frame<(q.eventFloor??0)||!stats(e.weapon,e.tier)?.weight)return null;
  return e;
 }
 return null;
}
