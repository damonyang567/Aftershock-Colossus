// Last Ride Out: simulation.js partyItems. The gun, health and pace clocks
// live on the writer. Only the extra solo renewal route uses local history.
import {courseFor} from './rain.js';
import {atSill,dryCrossing} from './wash.js';
const inhale=33,active=900,duration=inhale+active;
const name='Velvet Verge',yaw=-1.29;
const town={x:-7,y:.15,z:-14,yaw,name},ship={x:21.5,y:44,z:-12,yaw,name};
const label={name:'Velvet Verge',short:'Verge',tint:'#95f5a0',effect:'Less damage · More sway'};
const lighting={...label,effect:'Weapon lowered'};
const benefit='45s · Slower foes · Less damage · More sway';
export const vergeLighting=p=>p?.vergeTicks>active;
export const vergeActive=p=>p?.vergeTicks>0&&p.vergeTicks<=active;
export const vergeLabel=p=>vergeLighting(p)?lighting:label;
export const vergeStrength=p=>vergeActive(p)?Math.min(1,(active-p.vergeTicks)*.05*.85,p.vergeTicks*.025):0;
export function vergeSway(t,p,now){
 const haze=vergeStrength(p);
 if(!haze)return;
 t.rotation.y+=haze*(.017*Math.sin(1.64*now)+.006*Math.cos(2.41*now));
 t.rotation.x+=haze*.011*Math.sin(2.13*now+.45);
 t.rotation.z+=haze*.014*Math.sin(1.2*now);
}
const solo=(w,nav)=>nav?.solo&&w.players.length===1&&!!courseFor(nav.map);
function express(w,p,nav){
 return p.vergeOrder>=15&&p.vergeCuts!==3&&w.wave<p.vergeOrder+3&&solo(w,nav);
}
function price(w,p,nav){
 return express(w,p,nav)?400*Math.min(40,p.vergeOrder):450;
}
function shortcut(w,p,nav){
 if(!express(w,p,nav))return '';
 return (p.vergeCuts===1?'South Cut':p.vergeCuts===2?'North Cut':'Both cuts')+' or R'+(p.vergeOrder+3)+' · 450 pts';
}
function supported(nav,a){
 if(!a||!nav?.grid||!nav.floor)return false;
 const y=nav.floor(a.x,a.y,a.z,true);
 return Number.isFinite(y)&&Math.abs(y-a.y)<.02&&!nav.inPool?.(a);
}
export function vergeSite(nav){
 const a=nav?.map===2?town:nav?.map===5?ship:null;
 // The dry stall is outside the pool and both floodable wells. Reuse
 // its five support rays for the world marker until the hull changes.
 // Purchases still check the live floor and sightline independently.
 if(a===ship&&Number.isInteger(nav.grid?.revision)&&nav.hasLoose?.()===false&&
    !nav.deposits?.last?.length&&!nav.ship?.()?.flood){
  const cache=nav.vergeMount??={};
  if(cache.grid!==nav.grid||cache.revision!==nav.grid.revision){
   cache.grid=nav.grid;cache.revision=nav.grid.revision;
   cache.site=supported(nav,a)?a:null;
  }
  return cache.site;
 }
 return supported(nav,a)?a:null;
}
function near(w,p,nav,a,checked=false){
 if(!a||!(p.hp>0)||p.away||p.flightOwner||p.gear.cycle||p.bloomTicks||p.rescueAt||
    nav.soloPaused||w.phase!=='playing'&&w.phase!=='break'||Math.abs(p.y-a.y)>.86)return false;
 const dx=p.x-a.x,dz=p.z-a.z;
 if(a.bit){
  if(!(w.cuts&a.bit)||!atSill(a,p.y)||p.vergeTicks>0||Math.fround(w.time)<Math.fround(p.knifeUntil)||
     dx*dx+dz*dz>2.35**2||Math.abs(dz)>a.hinge)return false;
 }else if(dx*dx+dz*dz>=2.5**2||dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)<=.1)return false;
 return (checked||supported(nav,a))&&nav.clear(p,a);
}
function receipt(w,p,nav){
 if(!p.vergeSlip||!solo(w,nav))return null;
 const wash=nav.garden?.api?.wash;
 if(wash&&w.time-wash.at<1.85)return null;
 for(const gate of nav.garden?.gardenGates||[]){
  if(gate.i===p.vergeSlip&&gate.open&&gate.mounted)return gate;
 }
 return null;
}
function progress(w,p,nav){
 // Keep the donor's short crossing receipt local to the passage. Wash
 // Day, gate purchases and timed objectives own their existing cues.
 if(!(p.vergeStamped>0&&w.frame>=p.vergeStamped&&w.frame-p.vergeStamped<36)||
    (p.vergeCuts===3?!(p.vergeTicks>0):!express(w,p,nav))||
    !solo(w,nav)||p.hp<=0||p.away||p.flightOwner||p.rescueAt||p.bloomTicks||
    p.gear.cycle||nav.soloPaused||w.phase!=='playing'&&w.phase!=='break'||
    w.rain?.left>0||w.firstLight?.stage&&w.firstLight.stage!=='idle')return;
 const r=nav.garden,wash=r?.api?.wash;
 if(!r||r.notice>w.time||wash&&w.time-wash.at<1.85)return;
 for(const a of r.gardenGates){
  if(a.i!==p.vergeGate||!a.mounted||!a.open||!(w.cuts&a.bit)||!atSill(a,p.y)||
     Math.abs(p.z-a.z)>a.hinge||Math.abs(p.x-a.x)>2.35)continue;
  return p.vergeCuts===3?
   {title:'Verge restored   ·   450 pts',note:'Renew here in '+Math.ceil(p.vergeTicks/20)+'s',enable:false}:
   {title:'Verge   ·   1 of 2 cuts',note:shortcut(w,p,nav),enable:false};
 }
}
function lightingTime(p){
 return 'Weapon ready in '+(Math.ceil((p.vergeTicks-active)/2)/10).toFixed(1)+'s';
}
export function vergeNear(w,p,nav){
 const a=nav?.map===2?town:nav?.map===5?ship:null;
 if(near(w,p,nav,a))return a;
 const gate=receipt(w,p,nav);
 return near(w,p,nav,gate)?gate:null;
}
export function vergeDisplay(w,p,nav){
 if(!nav)return;
 const a=p&&w.phase!=='lost'&&p.hp>0&&vergeSite(nav);
 if(!a){nav.vergeSite=null;return;}
 const item=nav.vergeSite||{};
 item.x=a.x;item.y=a.y;item.z=a.z;item.yaw=a.yaw;item.name=name;
 item.price=price(w,p,nav);item.near=near(w,p,nav,a,true);
 item.locked=p.vergeTicks>0||item.price>p.points;
 item.hint=vergeLighting(p)?lightingTime(p):shortcut(w,p,nav)||
  (p.vergeTicks>0?'Active · '+Math.ceil(p.vergeTicks/20)+'s':benefit);
 return nav.vergeSite=item;
}
export function vergePrompt(w,p,nav,phone,use){
 const a=vergeNear(w,p,nav);
 if(!a)return progress(w,p,nav);
 const cost=price(w,p,nav),active=p.vergeTicks>0;
 const enable=!active&&p.points>=cost&&!p.gear.charge;
 if(vergeLighting(p))return {title:name+'   ·   Lighting up',note:lightingTime(p),enable:false};
 const title=active?'Velvet Verge   ·   '+Math.ceil(p.vergeTicks/20)+'s':
  (enable&&!phone?use+'   ':'')+(a.bit?'Renew Verge':name)+'   ·   '+cost.toLocaleString('en-US')+' pts';
 const route=shortcut(w,p,nav);
 const note=active?route||label.effect:
  p.gear.charge?'Release your charge':!enable?'Need '+(cost-p.points).toLocaleString('en-US')+' more'+(route?' · '+route:''):
  route||benefit;
 return {title,note,enable};
}
export function buyVerge(w,p,nav){
 if(!vergeNear(w,p,nav)||p.vergeTicks>0||p.gear.charge||w.phase==='lost')return false;
 const cost=price(w,p,nav);
 if(p.points<cost)return false;
 p.points-=cost;p.gear.points=p.points;p.vergeTicks=duration;
 if(solo(w,nav)){
  // Aftershock advances the wave number at the start of intermission.
  p.vergeOrder=w.wave;p.vergeCuts=p.vergeSlip=p.vergeStamped=0;p.vergeX=undefined;
 }
 w.events.push({kind:132,owner:p.id,weapon:0,tier:0,x:p.x,y:p.y,z:p.z,mat:8,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
 return true;
}
// When both cuts are open, actually walk across both perpendicular gate
// planes to restore the ordinary price. Teleports, rescues and other decks
// cannot stamp a passage. The second open gate becomes a renewal counter.
export function vergeWalk(w,p,nav){
 if(!(p.vergeOrder>=15))return;
 const gates=nav.garden?.gardenGates;
 if(!gates||!express(w,p,nav)||p.hp<=0||p.flightOwner||p.away||p.bloomTicks||p.gear?.edgeMaskHi||
    p.rescueAt||nav.soloPaused||w.phase!=='playing'&&w.phase!=='break'){
  p.vergeX=undefined;return;
 }
 // The writer skips movement entirely while down or awaiting a new
 // placement. Even a short rescue to the other side is not a crossing.
 const continuous=p.vergeSpawn===p.respawn&&p.vergeFrame+1===w.frame;
 const oldX=p.vergeX,dx=p.x-oldX,dz=p.z-p.vergeZ,oldY=p.vergeY,approach=p.vergeApproach;
 p.vergeSpawn=p.respawn;p.vergeFrame=w.frame;
 p.vergeX=p.x;p.vergeZ=p.z;p.vergeY=p.y;p.vergeApproach=0;
 if(!continuous||!dx&&!approach||!(dx*dx+dz*dz<4))return;
 for(const a of gates){
  if(!a.open||!a.mounted||!(w.cuts&a.bit)||p.vergeCuts&a.bit||!atSill(a,p.y)||!atSill(a,oldY))continue;
  // As in Wash Day, reaching the plane and backing off is not a
  // crossing. Remember the approach only between this gate's hinges.
  const from=oldX-a.x,to=p.x-a.x,side=from||(Math.abs(approach)===a.bit?approach:0);
  if(!side||side*to>0)continue;
  if(!to){
   if(Math.abs(p.z-a.z)<=a.hinge)p.vergeApproach=Math.sign(side)*a.bit;
   continue;
  }
  const z=p.z-to/dx*dz;
  if(Math.abs(z-a.z)>a.hinge||!dryCrossing(nav,a,z))continue;
  p.vergeCuts|=a.bit;p.vergeGate=a.i;p.vergeStamped=w.frame;
  if(p.vergeCuts===3)p.vergeSlip=a.i;
  break;
 }
}
