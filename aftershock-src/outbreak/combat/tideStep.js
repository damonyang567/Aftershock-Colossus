import {gateStops} from '../gardenCollision.js';
// Last Ride Out's Tideglass. Only the elected world advances a cut.
// Its two spare blade-ammo words carry a bit per current walker and
// the elapsed sweep time (in the same 360 kHz units as the arsenal).
const rate=360000,arrived=131072;
// Land a tap on the fourth 50 ms writer step, including the 85 ms wind-up.
// The charged wave still lands with its original heavy sound.
const lightTicks=.115*rate,heavyTicks=.2*rate;
// Keep the longest light step under sight()'s .65 m hand tolerance so a
// second tap can queue even on the fastest tick of the lunge.
const travel=(t,heavy)=>heavy?4.25*t*(2-t):1.15*t*(1.85-.85*t);

// The regular walker's routing footprint is too small for a survivor.
// Check actual headroom, shoulder width and all five points of support,
// including live cutouts and slide stock. Never seek a different storey.
function footing(nav,x,y,z){
 const floor=nav?.floor?.(x,y,z,true);
 if(!Number.isFinite(floor)||Math.abs(floor-y)>.12)return null;
 return Math.fround(floor);
}
function clearStep(nav,p,x,y,z,u,v){
 // The dash crosses the same moving gates, counter and boards as a walk.
 if(gateStops(nav,p.x,p.y,p.z,x,y,z))return false;
 if(!nav.clearLoose)return true;
 // Sweep to the front of the torso, not just its centre. This catches
 // a detached panel even when it is thinner than a single dash sample.
 const h=Math.max(p.y,y)+.006;
 for(let side=-1;side<=1;side++){
  const a=v*side*.23,b=-u*side*.23,r=side?.16:.28;
  if(!nav.clearLoose(p.x+a,h,p.z+b,x+a+u*r,h,z+b+v*r,1.79))return false;
 }
 return true;
}

export function tideSweep(ctx,p,dt,strike){
 const g=p.gear,heavy=g.cut<0,nav=ctx.tideNav,prior=g.edgeMaskHi||0;
 let ticks=Math.round(dt*rate);
 if(!g.cut||prior>=arrived||!(ticks>0&&Number.isFinite(ticks)))return;
 const duration=heavy?heavyTicks:lightTicks;
 const before=prior?Math.min(prior-1,duration):0;
 if(!prior){
  const left=Math.round(Math.abs(g.cut)*rate)-ticks;
  if(left>0){g.cut=(heavy?-left:left)/rate;return;}
  ticks=-left;
  strike('arc',heavy);
 }
 const now=Math.min(duration,before+ticks),from=travel(before/duration,heavy),to=travel(now/duration,heavy);
 // Sample from this step's origin. Rounding each 8 cm increment
 // independently can carry a follow-up cut past its three metre limit.
 const sx=p.x,sz=p.z,u=g.cutX,v=g.cutZ,length2=u*u+v*v;
 let at=from,sample=from,blocked=!(length2>.999*.999&&length2<1.001*1.001)||
  footing(nav,p.x,p.y,p.z)===null;
 while(!blocked&&to-at>1e-6){
  const step=Math.min(.08,to-at),offset=at+step-from,x=Math.fround(sx+u*offset),z=Math.fround(sz+v*offset);
  const y=footing(nav,x,p.y,z);
  if(y===null||!clearStep(nav,p,x,y,z,u,v)){blocked=true;break;}
  p.x=x;p.y=y;p.z=z;at+=step;
  if(heavy&&at-sample>=.8-1e-6){strike('line',true);sample=at;}
 }
 if(heavy&&at>sample)strike('line',true);
 if(blocked||now===duration){
  if(heavy)strike('wave',true);
  g.cut=g.edgeMask=0;
  g.edgeMaskHi=at>1e-6?arrived:0;
 }else{
  g.cut=(heavy?now-duration:duration-now)/rate;
  g.edgeMaskHi=1+now;
 }
}

// The roster is dense and append-only between death passes. Compact
// pending hit bits in the same order before a new wave can reuse them.
export function tideLiving(w){
 const old=w.enemies,alive=old.filter(e=>e.hp>0);
 if(alive.length!==old.length)for(const p of w.players){
  const mask=p.gear.edgeMask;
  if(!mask)continue;
  let next=0,at=0;
  for(let i=0;i<old.length;i++)if(old[i].hp>0){
   if(mask&(1<<i))next|=1<<at;
   at++;
  }
  p.gear.edgeMask=next;
 }
 return alive;
}

// While travelling, a guest may still be broadcasting the old feet.
// The endpoint stays authoritative until the guest echoes that landing.
// A pre-dash client already understands the ordinary relocation counter.
export function tideFeet(p,h){
 const g=p.gear;
 if(!(g.edgeMaskHi>=arrived))return false;
 // A paused successor can synthesize a hand from the saved feet. Only
 // the visitor's next genuine sample can confirm a delivered landing.
 const fresh=!h.stale&&!h.unconfirmed&&(!p.handAt||h.stamp>p.handAt);
 if(fresh&&Math.abs(h.x-p.x)<.01&&Math.abs(h.y-p.y)<.01&&Math.abs(h.z-p.z)<.01){
  g.edgeMaskHi=0;
  return true;
 }
 if(++g.edgeMaskHi>=arrived+20){g.edgeMaskHi=0;p.respawn++;}
 return false;
}

// Only the camera eases between authority steps. The real body, sight
// origin and next hand always use the last safely swept coordinates.
export function tideView(nav,p,c,self,dt,restart){
 if(!self?.gear.edgeMaskHi){nav.bladeGlide=null;return;}
 let view=nav.bladeGlide;
 if(!view||view.id!==self.id||view.spawn!==self.respawn){
  view=nav.bladeGlide={x:p.x,y:p.y,z:p.z,id:self.id,spawn:self.respawn};
  restart();
 }
 p.x=self.x;p.y=self.y;p.z=self.z;
 // Close 95% of the gap in two 60 Hz frames, before the next writer step.
 const dx=p.x-view.x,dz=p.z-view.z;
 const alpha=dx*dx+dz*dz>4.4*4.4?1:dt>0?1-Math.exp(-dt*90):0;
 view.x+=dx*alpha;view.y+=(p.y-view.y)*alpha;view.z+=dz*alpha;
 c.x=view.x;c.y=view.y+1.65;c.z=view.z;
}
