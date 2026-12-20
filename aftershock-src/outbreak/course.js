// Last Ride Out's Pinwheel Run. Only the writer chooses a route, determines
// catches and awards the team. Guests draw the same four points even while a
// demolished wall or a moving deck is still reaching their local terrain.
import {timedObjective} from './carillon.js';
import {gateStops,gateCell} from './gardenCollision.js';
const turns=[0,.35,-.35,.68,-.68,1,-1],bends=[.27,-.27,0];
const stride=6.4,prize=[2,4,8],f=Math.fround;
const live=p=>p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks;
function ready(p,h){
 return live(p)&&h&&!h.stale&&!h.unconfirmed&&h.seat===p.seat&&(h.respawn||0)===(p.respawn||0);
}
// The fractional part of the same 6–9 kill interval roll as windfalls.js.
// It can be recomputed after an election. No extra roll on a miss or retry.
function sign(w){
 let n=w.seed^Math.imul(w.gifts?.count||0,0x9e3779b1)^0x695ae891;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 const spin=((n^(n>>>16))>>>0)/1073741824%1;
 return spin<.1?1:spin<.2?-1:0;
}
function next(a,theta,bend,i,y){
 const angle=theta+bend*(i===0?.72:i===1?1:-1);
 return {x:f(a.x-stride*Math.sin(angle)),y,z:f(a.z-stride*Math.cos(angle))};
}
const level=y=>Math.round(y*100)/100;
function open(nav,a,pad=false){
 const y=nav.floor(a.x,a.y,a.z,pad);
 return Number.isFinite(y)&&Math.abs(a.y-y)<=.04&&!nav.inPool?.(a);
}
// Sweep the whole 6.4 m leg, including support underneath the landing and
// room for both shoulders. No goal across a missing floor, pool or stair void.
function path(nav,a,b,building){
 const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(stride/.15);
 let y=a.y;
 const p={x:a.x,y,z:a.z};
 for(let j=1;j<=n;j++){
  p.x=a.x+dx*(j/n);p.z=a.z+dz*(j/n);
  p.y=nav.floor(p.x,y,p.z,j===n);
  if(!Number.isFinite(p.y)||Math.abs(p.y-y)>.33||nav.inPool?.(p))return false;
  y=p.y;
 }
 if(building)b.y=level(y);
 else if(Math.abs(y-b.y)>.04)return false;
 // Outbreak sweeps a moving body here. In Aftershock the rebuildable
 // boards, kiosk and hinged gates live outside the floor grid.
 if(gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z)||!nav.clear(a,b))return false;
 // A straight sight at chest height can skim a tipped rail or pass below
 // a hanging beam. Sweep detached and settled parts over the walker's body.
 if(nav.clearLoose&&!nav.clearLoose(a.x,a.y+.345,a.z,b.x,b.y+.345,b.z,1.475))return false;
 for(const side of [-.73,.73]){
  p.x=b.x-dz*side/stride;p.z=b.z+dx*side/stride;
  const yy=nav.floor(p.x,y,p.z);
  if(!Number.isFinite(yy)||Math.abs(y-yy)>.33)return false;
  p.y=yy;
  if(nav.inPool?.(p)||gateCell(nav,p.x,p.y,p.z))return false;
 }
 return true;
}
function route(nav,p,a,h,hand){
 if(!nav.floor||!Number.isFinite(h.dx+h.dz)||Math.hypot(h.dx,h.dz)<.00001||nav.inPool?.(p))return;
 const origin={x:f(a.x),y:level(a.y),z:f(a.z)},yaw=Math.atan2(-h.dx,-h.dz);
 if(!open(nav,origin))return;
 for(const turn of turns)for(const curve of bends){
  const theta=f(yaw+hand*turn),bend=curve*hand||0,points=[origin];
  for(let i=0;i<3;i++){
   const b=next(points[i],theta,bend,i,0);
   if(!path(nav,points[i],b,true)||!i&&!nav.clear(p,b))break;
   points.push(b);
  }
  if(points.length===4)return {theta,bend,points};
 }
}
function toss(w,c,p){
 const a=c.points[Math.min(3,c.leg+1)];
 w.events.push({kind:134,owner:p.id,weapon:0,tier:0,x:a.x,y:a.y,z:a.z,mat:c.leg,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
}
export function launchCourse(w,p,a,nav,hands){
 const old=w.pinwheel||{id:0,until:0};
 // Last Light's pinwheel.js gives a race, recording or finale priority.
 // A skipped pickup must not consume the roll or start the cooldown.
 if(old.points||w.phase!=='playing'||w.wave<3||w.frame<old.until||a.kind<4||a.kind>9||
    a.call||timedObjective(w)||w.teamLight?.phase==='live'||w.teamLight?.phase==='lit')return;
 const hand=sign(w);
 if(!hand)return;
 const h=hands?.find(q=>q.id===p.id);
 if(!ready(p,h))return;
 const track=route(nav,p,a,h,hand);
 if(!track)return;
 const c=w.pinwheel={...track,id:old.id+1,leg:0,at:w.frame,until:w.frame+1400};
 toss(w,c,p);
}
export function stepCourse(w,nav,hands,commit){
 const c=w.pinwheel;
 if(!c?.points)return;
 const leg=c.leg,ticks=w.frame-c.at,nextLeg=leg<3;
 const retire=()=>{w.pinwheel={id:c.id,until:c.until};};
 if(ticks>(nextLeg?(nav.solo?49:53):28)||w.phase==='lost'){retire();return;}
 if(!nextLeg)return;
 const a=c.points[leg],b=c.points[leg+1];
 // Recheck the current lane on every simulation tick. A break in the floor
 // cancels the run without invalidating protection already won.
 if(!path(nav,a,b,false)){retire();return;}
 if(ticks<9)return;
 for(const h of hands){
  if(ticks>49&&(h.id===w.localId||nav.solo||w.localId===undefined))continue;
  const p=w.players.find(q=>q.id===h.id);
  if(!p||!ready(p,h)||(b.x-p.x)**2+(b.z-p.z)**2>1.68**2||
     Math.abs(b.y-p.y)>=.92||nav.inPool?.(p)||!nav.clear(p,b)||
     gateStops(nav,p.x,p.y,p.z,b.x,b.y,b.z))continue;
  for(const q of w.players)if(live(q))q.guardUntil=Math.max(q.guardUntil||0,f(w.time+prize[leg]));
  c.leg++;c.at=w.frame;
  toss(w,c,p);commit?.();return;
 }
}
export function currentCourse(w){
 const c=w?.pinwheel;
 if(!c?.points||w.phase==='lost'||w.frame<c.at||w.frame-c.at>(c.leg===3?28:49))return;
 return c;
}
// Reconstruct XZ from one float32 origin and a float32 heading. Static bend
// codes and signed centimetre heights are identical on sender and receiver.
// No extra event slots, players, map entities or increase in snapshot size.
const bits=new Uint32Array(1),decimal=new Float32Array(bits.buffer);
function write(x){decimal[0]=x;return bits[0];}
function read(x){bits[0]=x;return decimal[0];}
function allowed(p){
 return Number.isFinite(p.x+p.y+p.z)&&Math.abs(p.x)<=310&&Math.abs(p.z)<=365&&p.y>=-24&&p.y<=145;
}
function valid(w,c){
 return Number.isInteger(c.id)&&c.id>0&&c.id<=0x7ffffff&&Number.isInteger(c.until)&&c.until>=1400&&
  c.until<=0xffffffff&&Number.isInteger(c.at)&&c.at>=c.until-1400&&c.at<c.until&&c.at<=w.frame&&
  Number.isInteger(c.leg)&&c.leg>=0&&c.leg<=3&&bends.includes(c.bend)&&Number.isFinite(c.theta)&&
  Math.abs(c.theta)<=4.142&&c.points.length===4&&c.points.every(allowed);
}
export function packCourse(w,out,start){
 if(start<0||start+8>out.length)return false;
 for(let i=start;i<start+8;i++)out[i]=0;
 const c=w.pinwheel;
 if(!c)return true;
 if(!Number.isInteger(c.id)||c.id<0||c.id>0x7ffffff||!Number.isInteger(c.until)||c.until<0||c.until>0xffffffff)return false;
 out[start]=c.id<<5|1;out[start+1]=c.until;
 if(!c.points)return true;
 if(!valid(w,c))return false;
 const {points:t}=c,cm=i=>Math.round(t[i].y*100)&0xffff;
 out[start]|=c.leg<<3|(1+bends.indexOf(c.bend))<<1;
 out[start+2]=c.at;out[start+3]=write(t[0].x);out[start+4]=write(t[0].z);out[start+5]=write(c.theta);
 out[start+6]=cm(0)|cm(1)<<16;out[start+7]=cm(2)|cm(3)<<16;
 return true;
}
export function unpackCourse(w,data,start){
 if(start<0||start+8>data.length)return false;
 const marker=data[start],curve=marker>>>1&3;
 if(!marker){delete w.pinwheel;return true;}
 if(!(marker&1))return false;
 const c={id:marker>>>5,until:data[start+1]};
 if(curve){
  c.at=data[start+2];c.leg=marker>>>3&3;c.bend=bends[curve-1];c.theta=read(data[start+5]);
  const y=i=>(data[start+6+(i>>1)]<<((1-(i&1))*16)>>16)/100;
  c.points=[{x:read(data[start+3]),y:y(0),z:read(data[start+4])}];
  for(let i=0;i<3;i++)c.points.push(next(c.points[i],c.theta,c.bend,i,y(i+1)));
  if(!valid(w,c))return false;
 }else if(marker&24)return false;
 w.pinwheel=c;return true;
}
