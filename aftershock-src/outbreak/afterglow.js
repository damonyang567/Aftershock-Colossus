// Last Ride Out 2 / src/afterglow.js, adapted to Aftershock's 20 Hz
// authority and 3D terrain. This is the three powered, score-earned
// fixtures. The solo Corner Street light remains in sourceCollect.
import {lamp,lampQuote,reach,radius,duration,recharge} from './lampQuote.js';
import {powerRequest} from './power.js';
import {courseFor} from './rain.js';
const span=(duration+recharge)*20,cool=recharge*20;
const age=n=>(n>>>2)&1023;
function site(i,x,y,z,yaw){
 const a=lamp(['NORTH LIGHT','SOUTH LIGHT','BOOTH LIGHT'][i],[x-3.25*Math.sin(yaw),z-3.25*Math.cos(yaw)],yaw);
 return {...a,x:a.p[0],y,z:a.p[1],center:{x,y,z},i,kind:['glowN','glowS','glowE'][i]};
}
function street(map,x,z,yaw){
 const [,north,drive,south]=courseFor(map).stations;
 return [site(0,drive.x,drive.y,north.z,Math.PI/2),
  site(1,drive.x,drive.y,south.z,map===2?Math.PI/16:Math.PI/2),
  site(2,x,drive.y,z,yaw)];
}
const town=street(2,38,0,Math.PI/2),ship=street(5,21,-25,0),empty=[];
export const lampSites=nav=>nav?.map===5?ship:nav?.map===2?town:empty;
// The dial, shaft, captive stars, opal, enamel and HUD share this ink.
// Change hue only on a printed second, never repaint a sign per tick.
// Outbreak's lemon strike gives way to electric blue, then hot orange
// on the same final second as the filament sag in lampSound.
export function lampTint(q){
 if(q.action==='POWER OFF')return '#98aeba';
 if(q.active)return q.active>duration-1?'#fff0a1':q.active<=1?'#ff8850':'#64dfff';
 return q.cooldown?'#c19ffe':q.owned?'#5efacc':'#ffaf45';
}
const near=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<=r*r;
export function lampIntact(nav,w,a,fresh=false){
 if(!nav?.onFloor||!nav.clear||!a)return false;
 // Only presentation may share a short cache. Actual activation and
 // ongoing catches always recheck the pole, pool and current sightlines.
 const rev=nav.grid?.revision;
 const row=nav.glowScan?.[a.i];
 if(!fresh&&row&&row.site===a&&row.rev===rev&&w.frame>=row.frame&&w.frame-row.frame<8)return row.ok;
 const ok=!!(nav.onFloor(a)&&nav.onFloor(a.center)&&!nav.inPool?.(a)&&!nav.inPool?.(a.center)&&nav.clear(a,a.center));
 if(!fresh){
  const scan=nav.glowScan??=[];
  scan[a.i]={site:a,rev,frame:w.frame,ok};
 }
 return ok;
}
export function lampNear(w,p,nav,fresh=false){
 if(!p||p.away||p.flightOwner||p.bloomTicks||p.hp<=0||p.gear?.cycle||p.gear?.edgeMaskHi||p.gear?.post||
  p.knifeUntil>w.time||nav?.awaitingStart||w.phase!=='playing'&&w.phase!=='break')return null;
 for(const a of lampSites(nav)){
  if(Math.abs(p.y-a.y)>.58||!near(a,p,reach)||!lampIntact(nav,w,a,fresh))continue;
  if(nav.inPool?.(p)||!nav.onFloor(p)||!nav.clear(p,a))continue;
  return a;
 }
 return null;
}
function eligible(e,a,nav){
 return e.kind!==6&&!e.boss&&!e.entry&&!(e.action>=10)&&!e.falling&&
  Math.abs(e.y-a.y)<1.8&&near(e,a.center,radius)&&nav.clear(a.center,e);
}
function dazzle(w,a,nav,probe=false){
 let caught=0;
 for(const e of w.enemies){
  if(!(e.hp>0)||!eligible(e,a,nav))continue;
  if(probe)return 1;
  // The source renews .06 s of stun each frame, never replacing a
  // longer Stasis. hunt() interrupts swipes while this tick is frozen.
  e.iceTicks=Math.max(e.iceTicks||0,1);caught++;
 }
 return caught;
}
// Power's existing tag byte is idle at a lamp. Bind the Use edge to the
// sampled fixture, ownership, price and use number. A held or delayed
// guest request can never become a paid activation after a teammate acts.
function key(w,a,q){
 if(!a||!(q.action==='BUY'||q.action==='DAZZLE'))return 0;
 const stage=!q.owned?0:!q.price?1:2+(q.price-1000)/100;
 return 1+a.i*68+stage*4+((w.afterglow?.[a.i]||0)>>>16);
}
export function lampTarget(w,p,nav){
 const a=w.powerOn&&lampNear(w,p,nav,true);
 if(!a)return 0;
 const q=lampQuote(w,a.i);
 return p.points>=q.price?key(w,a,q):0;
}
function owner(mark){return mark?32-Math.clz32(mark):0;}
export function remapLamps(w,mark,next=0){
 if(!mark||!w.afterglow)return;
 const tag=owner(mark);
 for(let i=0;i<3;i++){
  const n=w.afterglow[i];
  if(((n>>>12)&15)===tag)w.afterglow[i]=(n&~61440)|(owner(next)<<12);
 }
}
export function stepLamps(w,nav){
 if(!w.afterglow)return;
 for(const a of lampSites(nav)){
  const n=w.afterglow[a.i],ticks=age(n);
  if(!ticks)continue;
  const left=ticks-1;
  w.afterglow[a.i]=(n-4)&(left>cool?-1:~61440);
  if(left>cool&&w.powerOn&&lampIntact(nav,w,a,true))dazzle(w,a,nav);
 }
}
export function lampHolder(w,e,nav){
 if(!w.afterglow||e.iceTicks!==1)return null;
 for(const a of lampSites(nav)){
  const n=w.afterglow[a.i],k=(n>>>12)&15;
  if(!k||age(n)<=cool||!eligible(e,a,nav)||!lampIntact(nav,w,a,true))continue;
  return w.players.find(p=>p.mark===1<<(k-1)&&!p.away&&!p.flightOwner)||null;
 }
 return null;
}
export function useLamp(w,p,nav,input,ctx){
 if(!w.powerOn||!input.usePressed||input.choice!==0||input.keep||input.viewed!==-1||!(input.lampRequest>2))return false;
 const a=lampNear(w,p,nav,true);
 if(!a)return false;
 const q=lampQuote(w,a.i),target=key(w,a,q);
 if(!target||powerRequest(target,p.edges)!==input.lampRequest||p.points<q.price)return false;
 const count=q.owned?dazzle(w,a,nav):0;
 if(q.owned&&!count)return false;
 const words=w.afterglow??=[0,0,0];
 const serial=((words[a.i]>>>16)+1)&3;
 words[a.i]=q.owned?2|(span<<2)|((nav.solo?0:owner(p.mark))<<12)|(serial<<16):1;
 p.points-=q.price;
 // One receipt carries each debit and the exact number newly caught.
 // A free flash has zero cost. It is never a generic shop purchase cue.
 ctx.emit({kind:148,owner:p.id,weapon:a.i,tier:count,x:a.x,y:a.y,z:a.z,mat:q.price});
 return true;
}
export function lampPrompt(w,p,nav,use,mini){
 const a=lampNear(w,p,nav);
 if(!a)return null;
 const q=lampQuote(w,a.i),buy=q.action==='BUY',ready=q.action==='DAZZLE';
 const debt=q.price-p.points,enable=(buy||ready)&&debt<=0;
 const title=(enable?use+'   ':'')+(buy?'BUY ':'')+a.name+(buy?'  ·  '+q.price+' PTS':'');
 let note=debt>0?'NEED '+debt+' MORE PTS':ready&&!dazzle(w,a,nav,true)?
  (q.price?q.price+' PTS':'FREE')+(mini?' · LURE INFECTED':' · LURE INFECTED INTO THE LIGHT · GUARD IMMUNE'):q.detail;
 if(q.owned&&w.events){
  for(let i=w.events.length-1;i>=0;i--){
   const e=w.events[i],age=w.time-e.at;
   if(age>2)break;
   if(e.kind!==148||e.owner!==p.id||e.weapon!==a.i||age<0||Math.round(e.at*20)<(w.eventFloor||0))continue;
   if(!e.tier&&ready&&!q.price)note=mini?'FIRST DAZZLE FREE':'AFTERGLOW · LURE THEM INTO THE LIGHT · FIRST DAZZLE FREE';
   else if(e.tier&&q.active&&age<=1.6)note=(mini?'':'AFTERGLOW · ')+e.tier+' DAZZLED · '+Math.ceil(q.active)+'s';
   break;
  }
 }
 return {title,note,enable,tone:lampTint(q),caption:buy?'BUY':ready?'DAZZLE':'USE',progress:q.active?q.active/duration:0};
}
