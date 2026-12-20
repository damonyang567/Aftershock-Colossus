// Adapt the original 116 String Lights to the live, destructive floor.
// The original breaker repulse is solo only. Street discharges run on
// the writer and travel in the same bounded event ring as weapon hits.
import {chain,stringLights,repel} from './sourceLights.js';
import {scaleOf} from './combat/anatomy.js';
import {state as scene} from '../state.js';
import {lampSites,lampIntact} from './afterglow.js';
import {powerSite} from './power.js';
import {filament,transformer,wreck,streetArc,streetWiring,streetContact,streetTarget,
 streetReach,streetCool,streetSurface} from './encounters.js';
import {stats} from './combat/arsenal.js';
import {openEnd} from './combat/airshot.js';
import {stagger} from './melee.js';
import {income,payout,rewardFinish,drop} from './windfalls.js';
import {payment} from './scoreInk.js';
import {finishChain} from './roundChain.js';
import {guardFinish} from './guard.js';
import {plasmaImpact,vesperSurge} from './combat/plasmaRadiance.js';
import {buffers} from './visual/powerGlow.js';
import {placement} from './visual/placement.js';

const standby=Object.freeze({}),networks=new WeakMap();
function wiring(w,nav){
 const box=powerSite(nav,w),lamps=lampSites(nav);
 const mask=lamps.reduce((n,a)=>lampIntact(nav,w,a)?n|1<<a.i:n,0);
 let line=nav.streetWiring;
 if(!line||line.mask!==mask||line.box!==box){
  const taps=streetWiring(lamps.map(a=>mask&1<<a.i?a:null),box);
  line=nav.streetWiring={mask,box,taps};
 }
 return line.taps;
}
function network(w){
 let n=networks.get(w);
 if(!n||n.frame>w.frame||n.wave!==w.wave){
  n={wave:w.wave,frame:-1,spent:[],live:[]};
  networks.set(w,n);
 }
 return n;
}
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const hot=(n,a)=>n.spent.some(b=>a.key<4?a.key===b.key:b.key>=4&&distance2(a,b)<3.5**2);
function arcCue(w,c,point,height,hop,ref){
 const seq=++w.event;
 w.events.push({kind:streetArc,at:w.time,seq,owner:c.owner,weapon:c.root.type,tier:hop,
  x:point.x,y:point.y+height,z:point.z,mat:ref});
 if(w.events.length>32)w.events.shift();
 return seq;
}
// Ground a struck fixture on actual road or paving. Fuel can be sitting
// on the hood of a car, so try the near edge of the wreck as well.
function ground(nav,a,p){
 if(!Number.isFinite(a.x+a.y+a.z)||a.y<-.25||a.y>7)return;
 const d=Math.hypot(p.x-a.x,p.z-a.z)||1;
 for(let i=0;i<=(a.key>=4?3:0);i++){
  const x=a.x+i*.56*(p.x-a.x)/d,z=a.z+i*.56*(p.z-a.z)/d;
  const hit=nav.trace(x,.58,z,0,-1,0,.84);
  if(!streetSurface(hit))continue;
  const foot={x,y:hit.y,z,key:a.key,type:a.type};
  if(!nav.onFloor(foot))continue;
  if(a.key<4&&nav.trace(x,hit.y+.08,z,0,1,0,a.y-hit.y-.1))continue;
  return foot;
 }
}
function ignite(w,nav,n,p,a,relay){
 if(!a||!p||p.away||p.flightOwner||p.bloomTicks||!(p.hp>0)||n.live.length>=3||hot(n,a))return;
 if(a.key<3&&!lampIntact(nav,w,lampSites(nav)[a.key],true))return;
 const root=ground(nav,a,p);
 if(!root||relay&&!nav.clear(relay.tip,root))return;
 const bank=relay?.bank||{seen:new Set(),kills:0};
 const c={root,tip:root,owner:p.id,life:p.respawn,bank,
  next:w.frame,end:w.frame+36,pending:[],hops:0};
 // At launch mat stores the fuse height in 1/64 m and fixture index.
 // Each hop instead names its real parent cue, including forked arcs.
 const height=Math.max(.08,a.y-root.y);
 root.seq=arcCue(w,c,root,.07,0,Math.round(height*64)*8+a.key+(relay?4096:0));
 root.until=w.frame+20*streetCool(a.type);
 if(relay)bank.relay=true;
 n.spent.push(root);n.live.push(c);
}
// Rivet Sun writes off-axis pellet contacts before its centre contact.
// Never infer a heading from an unrelated hit or from the current aim.
function shotEnd(events,i,e){
 const air=openEnd(e);
 if(air)return air;
 let hit;
 for(let j=i+1;j<events.length;j++){
  const b=events[j];
  if(b.seq!==e.seq+j-i||b.owner!==e.owner||b.at!==e.at||b.weapon!==e.weapon||
     b.tier!==e.tier||b.kind<102||b.kind>106||b.predicted||b.stowed)break;
  hit=b;
  if(e.weapon!==16||b.kind===106)break;
 }
 return hit;
}
function trip(w,nav,n,e,index,fires){
 if(e.predicted||e.stowed||!(e.seq>0))return;
 let a;
 if(e.kind===101){
  const gun=stats(e.weapon,e.tier);
  if(!gun||gun.energy)return;
  const b=shotEnd(w.events,index,e);
  if(b)a=streetContact(wiring(w,nav),fires,e,b,0);
 }else if(e.kind===114||e.kind===140||e.kind===138){
  a=streetContact(wiring(w,nav),fires,e,e,e.kind===138?1.7:2.35);
  if(a){
   const dx=a.x-e.x,dy=a.y-e.y,dz=a.z-e.z;
   if(nav.trace(e.x,e.y,e.z,dx,dy,dz,Math.hypot(dx,dy,dz)-.08))return;
  }
 }else if(e.kind===148&&e.tier>0){
  const lamp=lampSites(nav)[e.weapon];
  if(lamp)a={x:lamp.x,y:lamp.y+4.3,z:lamp.z,key:lamp.i,type:filament};
 }
 if(a)ignite(w,nav,n,w.players.find(p=>p.id===e.owner),a);
}
function discharge(w,nav,c,p,{e,charge}){
 if(!(e.hp>0)||e.dead||e.falling||e.action>=10||!w.enemies.includes(e))return;
 // Leave brutes for a follow-up and never bypass a bloater's burst.
 const heavy=e.kind===2||e.kind===4;
 const power=c.root.type===transformer?1.15:c.root.type===wreck?1:.9;
 const damage=Math.ceil((84+w.wave*12)*power*charge);
 e.hitAt=p.hitAt=w.time;e.helpers|=p.mark;e.lastOwner=p.id;
 e.hp=Math.max(heavy?1:0,e.hp-(heavy?Math.min(damage,Math.ceil(e.maxHp*.4)):damage));
 if(e.hp>0)return;
 p.kills++;p.killAt=w.time;
 rewardFinish(w,p,e,false,nav);finishChain(w,p);guardFinish(w,p,nav);drop(w,p,e,nav);
 const kills=++c.bank.kills;
 if(kills<2)return;
 const bonus=payout(w,p,Math.min(100,(kills-1)*25));
 income(p,bonus);payment(w,p,bonus,'ARC ×'+kills);
}
function conduct(w,nav,n,c,p,fires){
 // During the visible stun a bullet can still claim the kill. Only the
 // surviving, original actor takes the follow-up half a beat later.
 while(c.pending.length&&c.pending[0].at<=w.frame)discharge(w,nav,c,p,c.pending.shift());
 if(w.frame>=c.end||c.hops>=7||c.bank.seen.size>=10)return !!c.pending.length;
 if(w.frame<c.next)return true;
 if(!nav.onFloor(c.root))return !!c.pending.length;
 // A corpse cannot bridge another gap a second after the sparks died.
 if(c.tip!==c.root&&(!(c.tip.body.hp>0)||c.tip.body.falling||w.frame>c.tip.until))c.tip=c.root;
 c.next=w.frame+3;
 const link=streetTarget(c,w.enemies,nav);
 if(!link)return true;
 const {target:e,from,close}=link;
 // Break a simultaneous bite at the strike point immediately. Only
 // the travelling arc deals damage and counts toward the combo.
 if(close)for(const a of close)if(a!==e){
  stagger(a,w.time,.32);a.iceTicks=Math.max(a.iceTicks||0,9);
 }
 c.bank.seen.add(e.id);
 stagger(e,w.time,.36);
 e.iceTicks=Math.max(e.iceTicks||0,c.root.type===transformer?26:18);
 e.hurtMs=Math.max(e.hurtMs||0,155);
 const h=(e.crawl||e.kind===3||e.kind===5?.54:1.12)*scaleOf(e);
 const seq=arcCue(w,c,e,h,++c.hops,from.seq);
 c.tip={x:e.x,y:e.y,z:e.z,seq,body:e,until:w.frame+4};
 // A dense train can still burn through the late waves. Lock in the
 // charge now, before the next fork has a chance to add another body.
 c.pending.push({e,at:w.frame+4,charge:1+.25*Math.min(5,c.bank.seen.size-1)});
 // A live body can bridge the gap into a *different* source. One
 // relay per family, with one shared hit set and one combo purse.
 if(!c.bank.relay){
  const box=nav.powerSite;
  let a;
  if(c.root.type!==wreck)for(let i=0;i<fires?.length;i+=6){
   if((fires[i]-e.x)**2+(fires[i+2]-e.z)**2<3.6**2&&Math.abs(fires[i+1]-e.y)<2.8){
    a={x:fires[i],y:fires[i+1]+.3,z:fires[i+2],key:4,type:wreck};break;
   }
  }
  if(!a&&box&&c.root.key!==3&&distance2(box,e)<4.1**2)
   a={x:box.x,y:box.y+.36,z:box.z,key:3,type:transformer};
  if(!a&&c.root.type!==filament)
   a=wiring(w,nav).find(t=>t.type===filament&&t.r>1&&distance2(t,e)<2.8**2&&!hot(n,t));
  if(a)ignite(w,nav,n,p,a,c);
 }
 return true;
}
function tickStreet(w,nav){
 if(w.phase!=='playing'||nav.awaitingStart){networks.delete(w);return;}
 const n=network(w);
 if(n.frame===w.frame)return;
 n.frame=w.frame;
 for(let i=n.spent.length-1;i>=0;i--)if(n.spent[i].until<=w.frame)n.spent.splice(i,1);
 const fires=scene.outbreakNav===nav?scene.status?.burners:null;
 // Only the preceding writer step is eligible. Do not replay a saved
 // history or hit a player-selected object on a predicted client frame.
 const events=w.events;
 // An accepted trigger can push out the oldest event. Walk by sequence
 // so simultaneous shots from two crew members both get their turn.
 for(let seq=w.event;seq>0&&n.live.length<3;seq--){
  const i=events.length-1-(w.event-seq);
  if(i<0)break;
  const e=events[i],age=w.frame-Math.round(e.at*20);
  if(age>1)break;
  if(age!==1)continue;
  trip(w,nav,n,e,i,fires);
 }
 for(let i=n.live.length-1;i>=0;i--){
  const c=n.live[i],p=w.players.find(p=>p.id===c.owner);
  if(!p||p.away||p.flightOwner||!(p.hp>0)||p.respawn!==c.life||!conduct(w,nav,n,c,p,fires))n.live.splice(i,1);
 }
}

// Use the existing plasma batch for contacts. The effect adapter never
// posts a combat receipt. The fork endpoints come from the writer, even
// if a target was killed and retired before the next guest snapshot.
function spark(w,e,quiet){
 const start=!e.tier,tier=e.weapon===wreck?3:2;
 const b=plasmaImpact({...e,kind:start?114:104,weapon:start?11:0,tier},{time:w.time});
 if(!b)return;
 if(start){
  b.radius=streetReach(e.weapon)*.74;
  const height=((e.mat&4095)>>3)/64;
  if(height>.2)b.arcs.push({x:e.x,y:e.y+height-.07,z:e.z});
  if(e.mat&4096){
   const tip=w.events.find(a=>a.seq===e.seq-1&&a.kind===streetArc&&a.owner===e.owner);
   if(tip)b.arcs.push(tip);
  }
  if(!quiet)vesperSurge(e.x,e.y+.8,e.z,tier);
 }else{
  const parent=w.events.find(a=>a.seq===e.mat&&a.kind===streetArc&&a.owner===e.owner);
  b.radius=.82;
  if(parent)b.arcs.push(parent);
  const foot=scene.outbreakNav.trace(e.x,e.y,e.z,0,-1,0,2.25);
  if(streetSurface(foot)){
   b.arcs.push({x:e.x,y:foot.y+.065,z:e.z});
   if(e.tier%3===0&&!quiet)vesperSurge(e.x,foot.y+.87,e.z,tier);
  }
 }
}
// Share powerGlow's one 224-bulb stream. Yield the entire batch to the
// cabinet preview and its travelling reply, including the fading tail.
const stream=buffers.obPowerSprites;
let display,view,used=0;
function releaseWire(){
 if(placement(display))destroy(display);
 display=null;
 if(used)stream.fill(0,0,used);
 used=0;
}
// Sample the puddle edge just once on ignition. A curb can lift the
// rim, a vehicle can cut it short, and a hole gets no floating light.
function shoreline(nav,e,phone){
 const rim=[],n=phone?14:26;
 for(let j=0;j<n;j++){
  const angle=j/n*2*Math.PI,dx=Math.cos(angle),dz=Math.sin(angle);
  const reach=streetReach(e.weapon)*(.91+.075*Math.sin(5*angle+e.seq));
  const wall=nav.trace(e.x,e.y+.28,e.z,dx,0,dz,reach);
  const r=wall?wall.distance-.16:reach;
  if(r<.28)continue;
  const hit=nav.trace(e.x+r*dx,e.y+.38,e.z+r*dz,0,-1,0,.92);
  if(streetSurface(hit))rim.push({x:r*dx,y:hit.y+.065,z:r*dz,angle});
 }
 return rim;
}
function lampsFrame(w,nav,p,v,quiet){
 const taps=wiring(w,nav),box=nav.powerSite;
 if((!w.powerOn&&box&&distance2(p,box)<2.5**2)||
    (nav.powerNotice>0&&w.time<nav.powerNotice+.8)){
  releaseWire();return;
 }
 const prev=used;
 used=0;
 function bead(x,y,z,size,hue,gain){
  if(used>=stream.length)return;
  stream[used]=x;stream[used+1]=y;stream[used+2]=z;
  stream[used+3]=size;stream[used+4]=hue;stream[used+5]=gain;
  used+=8;
 }
 const time=quiet?0:w.time;
 const phone=typeof detail==='number'&&detail<.8;
 for(let i=0;i<taps.length;i++){
  const a=taps[i];
  if(!a.size||distance2(a,p)>44**2||phone&&a.size<.4&&(i&1))continue;
  const age=w.time-v.trips[a.key],live=age<1.8;
  const pulse=.5+.5*Math.cos(4*time-.63*i);
  const bright=live?.84:w.time<v.ready[a.key]?.105:.43+.32*pulse;
  bead(a.x,a.y,a.z,a.size*(1+.16*pulse),live||a.size>.54?1:.05,bright);
 }
 for(const pool of v.pools){
  const {e,rim}=pool;
  const age=w.time-e.at,u=age/1.8;
  if(u<0||u>=1||distance2(e,p)>36**2)continue;
  const hue=e.weapon===wreck?0:1,roll=quiet?1:Math.min(1,age*3.8);
  for(const edge of rim){
   const gain=(1-u*u)*(.59+.34*Math.cos(3*edge.angle-time*10));
   bead(e.x+edge.x*roll,edge.y,e.z+edge.z*roll,.82,hue,gain);
  }
  // A pair of short ground forks keeps the armed patch readable while
  // waiting for late arrivals. Reuse the capped impact pool.
  if(!quiet&&rim.length&&age>=pool.next){
   pool.next+=.55;
   const b=plasmaImpact({...e,kind:106,weapon:0,tier:hue?2:3,at:w.time},{time:w.time});
   if(b)for(let j=0;j<2;j++){
    const edge=rim[(e.seq+Math.round(pool.next*9)+j*7)%rim.length];
    (b.arcs??=[]).push({x:e.x+edge.x*.81,y:edge.y,z:e.z+edge.z*.81});
   }
  }
 }
 if(!used){releaseWire();return;}
 // The preceding cabinet draw may have occupied more rows than this
 // garland. Clear its old GPU tail once when taking the stream back.
 const claim=!placement(display),end=claim?stream.length:Math.max(used,prev);
 if(end>used)stream.fill(0,used,end);
 if(claim)display=spawn({at:[1,p.x,p.y,p.z],'outbreak/visual/powerGlow':true});
 gpu.writeBuffer(stream,0,end);
}
function streetFrame(){
 const w=scene.outbreak,nav=scene.outbreakNav;
 if(!scene.zombies||nav?.map!==2||w?.phase==='lost'||scene.pendingReset||scene.loading||scene.syncing){
  if(view){releaseWire();view=null;}
  return;
 }
 // Arm the normal 20 Hz power hook before the first trigger, even with
 // audio or graphics disabled. Only advance() can change a survivor.
 nav.powerLights??=standby;
 if(!w||typeof gpu==='undefined'||!w.players.length||nav.soloPaused)return;
 if(!view||view.nav!==nav||view.seed!==w.seed||view.frame>w.frame){
  releaseWire();view={nav,seed:w.seed,wave:w.wave,frame:-1,seq:0,pools:[],trips:[-99,-99,-99,-99],ready:[0,0,0,0]};
 }
 if(view.frame===w.frame)return;
 if(view.wave!==w.wave){
  view.wave=w.wave;view.trips.fill(-99);view.ready.fill(0);view.pools.length=0;
 }
 view.frame=w.frame;
 const p=w.players.find(p=>p.id===w.localId)||w.players[0];
 const quiet=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
 for(let i=view.pools.length-1;i>=0;i--)if(w.time-view.pools[i].e.at>=1.8)view.pools.splice(i,1);
 if(w.event!==view.seq){
  for(const e of w.events){
   if(e.kind!==streetArc||e.seq<=view.seq||w.time-e.at>1.8||e.at>w.time+.002||
      Math.round(e.at*20)<(w.eventFloor||0))continue;
   if(!e.tier){
    view.trips[e.mat&7]=e.at;
    view.ready[e.mat&7]=e.at+streetCool(e.weapon);
    if(view.pools.length===3)view.pools.shift();
    const rim=shoreline(nav,e,typeof detail==='number'&&detail<.8);
    view.pools.push({e,rim,next:.55});
   }
   if(distance2(e,p)<48**2&&w.time-e.at<.24)spark(w,e,quiet);
  }
  view.seq=w.event;
 }
 lampsFrame(w,nav,p,view,quiet);
}
if(typeof on==='function')on('frame',streetFrame);

// Outbreak powerReply.js. The pilot, travelling contact and coil
// release share a fast strike and a much slower tungsten decay.
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export const powerFlash=t=>t<=0||t>=.63?0:smooth(t/.075)*(1-smooth((t-.08)/.55));

// powerBraid emits the live strands first, each followed by its cuff.
// The chime reaches each shoulder at .18 + .19*i. Keep the wire amber
// ahead of that contact and hold the cuff blue until the release.
function strikeLinks(s,reply,age,phone){
 const fade=1-smooth((age-reply.span+.34)/.34);
 // By the time the fade reaches powerBraid's .002 cutoff, all contact
 // flashes have settled. Wires disappear just before their cuffs.
 const bulbs=fade*.5<=.002?0:phone?5:8,loop=fade*.77<=.002?0:phone?4:7;
 if(!loop)return 0;
 const hold=1-smooth((age-reply.span+.54)/.31);
 let k=0;
 for(let j=0;j<reply.links.length;j++){
  const link=reply.links[j],e=link.p.body;
  if(e.dead||e.hp<=0||e.falling)continue;
  // These rows were emitted, but the contact can be lost on this very
  // step. Retire the same links as lampSound without shifting the rest.
  if(link.dead||link.entry||link.crossing||e.action>=10||!(e.iceTicks>0)){
   for(let i=0;i<bulbs+loop;i++,k+=8)s[k+3]=0;
   continue;
  }
  const beat=age-j*.19,contact=beat-.18+.075;
  const hit=powerFlash(contact),caught=smooth(contact/.075)*hold;
  for(let i=1;i<=bulbs;i++,k+=8){
   const front=smooth((beat-.18*i/bulbs+.035)/.07)*hold;
   const spark=s[k+4];
   s[k+3]*=.91+.04*spark;
   s[k+4]=Math.max(spark,front);
   s[k+5]=fade*Math.min(1,.45+.34*front+.55*spark);
  }
  for(let i=0;i<loop;i++,k+=8){
   // Kick outward once. Tighten the halos so the bulbs stay distinct
   // even when seen along the strand at eye level.
   s[k]+=(s[k]-e.x)*(.32*hit);s[k+2]+=(s[k+2]-e.z)*(.32*hit);
   s[k+1]+=.16*hit;
   s[k+3]*=.89+.06*hit;
   s[k+4]=caught;
   s[k+5]=fade*(.67+.16*caught+.17*hit);
  }
 }
 return k;
}

// Colour the existing 116 batch after the breaker has placed its bulbs.
// No new sprites, lights or draw. Only the occupied prefix is dirty.
export function powerSurge(s,nav,w,eye,phone){
 // The breaker posts a 3.3 s notice on the rising edge of power.
 const site=nav.powerSite,age=w.time-nav.powerNotice+3.3;
 if(!site||!w.powerOn||!(nav.powerNotice>0&&age>=-.0001&&age<4.1)||
    nav.braidFrame===w.frame||!s[3]||
    (eye.x-site.x)**2+(eye.y-site.y)**2+(eye.z-site.z)**2>=56**2)return 0;
 nav.braidFrame=w.frame;
 const reply=nav.powerLights?.reply;
 let k=reply?strikeLinks(s,reply,w.time-reply.at,phone):0;
 const end=nav.callSite?.kind==='lastCall'?nav.callSite:null;
 const dx=end?end.x-site.x:0,dz=end?end.z-site.z:0;
 const d2=dx*dx+dz*dz;
 let strand=0;
 for(;k<s.length&&s[k+3]>0;k+=8){
  const x=s[k]-site.x,z=s[k+2]-site.z;
  if(x*x+z*z<.05&&s[k+1]-site.y<2.02){
   // A hot blue strike climbs the rising pilot before the warm echo.
   const h=(s[k+1]-site.y-.31)/1.708;
   const strike=powerFlash(age-.21*h);
   s[k+4]=strike;s[k+5]=Math.min(1,1.42*s[k+5]);
  }else if(d2>=9){
   // The two answering voices in Outbreak powerReply.js crest at
   // 1.86 s, then resolve at 2.4 s. Project onto the actual receiver
   // axis so that neither the twist nor a relocated cabinet shifts time.
   const u=Math.min(1,Math.max(0,(x*dx+z*dz)/d2));
   const out=powerFlash(age-.21-1.65*u),back=powerFlash(age-2.4-.97*u);
   const peak=Math.max(out,back),cold=(strand++&1)!==0;
   s[k+4]=u>.999&&age>=2.4?1:cold?1-.86*back:out;
   s[k+5]=Math.min(1,s[k+5]*(1.22+.28*peak));
   s[k+3]*=.83+.10*peak;
  }
 }
 return k;
}

function position(body){
 const p=[body.x,body.z];p.body=body;return p;
}
function wrap(e){
 const a={p:position(e),scale:scaleOf(e),yaw:e.yaw+Math.PI,gait:true,
  kind:e.kind===0?'walker':'sprinter',dead:e.hp<=0||e.dead,
  special:e.kind>1||!!e.crawl,entry:e.action>=10,crossing:!!e.falling,
  repulse:!!(e.vx||e.vz),frozenUntil:e.iceTicks>0?Infinity:0};
 if(e.meleeRange||e.target&&e.strideUnits)a.chasedAt=0;
 return a;
}
function room(w,p,nav){
 if(!nav.solo||w.phase!=='playing'||!nav.advance||!w.enemies.length||!p.hp||p.away||
    p.flightOwner||p.bloomTicks||w.players.length!==1||nav.inPool?.(p))return;
 return {state:'wave',time:w.time,runStats:{},health:p.hp,p:position(p),
  actors:w.enemies.map(wrap),carillon:w.carillon,undertow:w.undertow,highWater:w.highWater,
  boss:w.enemies.some(e=>e.hp>0&&e.kind===6),
  nav:{visible(a,b){
   return Math.abs(a.body.y-b.body.y)<=1.8&&nav.clear(a.body,b.body);
  },move(pos,dx,dz){
   const e=pos.body,to={x:e.x+dx,y:e.y,z:e.z+dz};
   nav.routes?.delete(e);
   for(let d=Math.hypot(dx,dz);d>.0001;d-=.16)
    if(!nav.advance(e,to,Math.min(.16,d),null))break;
   e.x=pos[0]=Math.fround(e.x);e.z=pos[1]=Math.fround(e.z);e.y=Math.fround(e.y);
  }}};
}
export function powerPreview(w,p,nav){
 if(nav===view?.nav)releaseWire();
 const g=room(w,p,nav);
 return g&&chain(g);
}
export function startPowerLights(w,p,nav,site){
 nav.powerLights=nav.map===2?standby:null;
 if(nav.map===2&&w.phase==='playing'&&site){
  if(nav===view?.nav)releaseWire();
  ignite(w,nav,network(w),p,{x:site.x,y:site.y+.36,z:site.z,key:3,type:transformer});
 }
 const g=room(w,p,nav);
 if(!g)return;
 const reply=stringLights(g);
 if(!reply)return;
 // Keep the original actors, not copies of the run or a clock per draw.
 // The saved freeze duration is also correct if the local world is restored.
 const ticks=Math.ceil(reply.span*20);
 for(const a of reply.links){
  const e=a.p.body;e.iceTicks=Math.max(e.iceTicks||0,ticks);e.windup=0;
 }
 g.actors=null;
 nav.powerLights={w,site,g,reply,frame:w.frame};
}
export function tickPowerLights(w,nav){
 if(nav.map===2)tickStreet(w,nav);
 const state=nav.powerLights;
 if(!state?.reply)return;
 const {reply,g}=state;
 if(w!==state.w||!nav.solo||!w.powerOn||w.phase!=='playing'||state.frame>w.frame){
  nav.powerLights=nav.map===2?standby:null;return;
 }
 if(w.frame===state.frame)return;
 state.frame=w.frame;g.time=w.time;
 for(const a of reply.links){
  const e=a.p.body;
  a.dead=e.hp<=0||e.dead||!w.enemies.includes(e);
  a.entry=e.action>=10;a.crossing=!!e.falling;
  a.p[0]=e.x;a.p[1]=e.z;
  if(a.dead||a.entry||a.crossing||e.vx||e.vz){a.repulse=null;continue;}
  if(a.repulse)repel(a,g.nav,.05);
 }
 if(!reply.update(.05)){nav.powerLights=nav.map===2?standby:null;return;}
 for(const a of reply.links){
  const e=a.p.body;
  if(!a.dead&&!a.entry&&!a.crossing&&!a.repulse)
   e.yaw=Math.fround(a.yaw>0?a.yaw-Math.PI:a.yaw+Math.PI);
 }
}
