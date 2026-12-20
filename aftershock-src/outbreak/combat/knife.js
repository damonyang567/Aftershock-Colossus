// Outbreak game.js melee and the short dash from katana.js. Resolve
// contact once on the writer's accepted edge. A restored deadline is
// only the hand returning to rest, never a second chance to deal damage.
import {drawRequested} from './arsenal.js';
import {cue} from './contacts.js';
import {bladeWall,knifeStep,knifeShove,knifeLanding} from './bladeContact.js';
import {brute,scaleOf,levelFor} from './anatomy.js';
import {serviceCover} from '../visual/serviceCover.js';
import {income,payout} from '../windfalls.js';
import {payment} from '../scoreInk.js';
const knife={id:17,tier:0};
// Keep the donor's arm reach. The last 65 cm of a 2.6 m thrust
// require a centred target and a supported step. Both feet are f32.
const reach=1.95,stride=.65,spacing=.95,pressure=1.65,gesture=.48;
const armLimit=reach+.00002,range2=(armLimit+stride)**2,sweep=Math.cos(75*Math.PI/180);
export function knifeInput(p,h){
 // A tap may be shorter than the poll. Each visit records the initial
 // counter so a restored radio cannot replay an old swing.
 const count=h.knifeCount;
 if(count===undefined||h.unconfirmed)return false;
 const prior=p.seat===h.seat?(p.knifeCount||0):(h.knifeStart||0);
 if(p.seat!==h.seat)p.knifeCount=prior;
 const delta=(count-prior)&255;
 if(!delta||delta>=128)return false;
 p.knifeCount=count;
 return !h.stale&&!p.away&&p.hp>0;
}

function clearEdge(ctx,p,x,eye,z,e,y){
 // Test the posed torso (including a crawler below a rail) and a strip
 // around the edge. Terrain and shop cover share one short unit ray.
 const dx=e.x-x,dy=y-eye,dz=e.z-z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);
 const u=d?dx/d:0,v=d?dy/d:0,w=d?dz/d:0;
 const wall=d>=.001&&ctx.trace(x,eye,z,u,v,w,d);
 if(wall&&!((wall.distance??wall.d)>=d))return false;
 if(ctx.clearBand&&!ctx.clearBand(x,eye-.06,z,e.x,y-.06,e.z,.12))return false;
 if(!ctx.stationWorld?.stations?.length)return true;
 return !serviceCover(ctx.stationWorld,p,ctx.tideNav,x,eye,z,u,v,w,d);
}

function finishBonus(ctx,p,serial){
 // rewardFinish has already split the unpaid part of the 100 point kill.
 // Add only the blade premium. A bloater can post other kills during
 // damage(), so merge the guest receipt only for this exact finish.
 const w=ctx.stationWorld||ctx,bonus=payout(w,p,30);
 income(p,bonus);
 if(p.awardKind===1&&p.awardSerial===((serial+1)&15))p.awardAmount+=bonus;
 payment(w,p,bonus,'KNIFE');
}

function lunge(ctx,p,eye,target,distance,near){
 if(distance<=spacing||target.enemy.falling||target.enemy.action>=10)return false;
 // Plant in a crowd at arm's length. On a long thrust clip the step
 // against each shoulder, so a flanker cannot pull us into the pack.
 if(near&&distance<=armLimit)return false;
 let travel=Math.min(stride,distance-spacing,Math.max(.48,distance-reach+.03));
 if(near)for(const hit of near){
  const x=hit.x-p.x,z=hit.z-p.z,along=x*target.dx+z*target.dz;
  if(along<=0)continue;
  const side=x*target.dz-z*target.dx;
  if(Math.abs(side)<spacing)travel=Math.min(travel,along-Math.sqrt(spacing*spacing-side*side));
 }
 if(travel<=0||distance>armLimit+travel)return false;
 const foot={x:p.x,y:p.y,z:p.z,gear:p.gear};
 const step=knifeStep(ctx.tideNav,foot,target.dx,target.dz,travel);
 if(!(step>0&&distance<=armLimit+step)||
    !clearEdge(ctx,p,foot.x,eye+foot.y-p.y,foot.z,target.enemy,target.y))return false;
 p.x=foot.x;p.y=foot.y;p.z=foot.z;
 // tideFeet acknowledges the landing without borrowing either ammo word.
 p.gear.edgeMaskHi=knifeLanding;
 return true;
}

function shove(nav,hit,now,crowded,cut){
 const e=hit.enemy;
 if(!(e.hp>0)||e.dead||e.falling||e.action>=10||e.bowled?.repulse||e.kind===6)return;
 if(e.kind===2&&e.action===3)return;
 let x=hit.dx,z=hit.dz;
 // Part the front rank across the slash. A centre-line pair splits by
 // ID. Keep rear shoulders moving outwards, away from the survivor.
 if(cut&&x*cut.dx+z*cut.dz>0){
  const side=Math.sign(x*cut.dz-z*cut.dx)||(e.id&1?1:-1);
  x=.24*cut.dx+.97*side*cut.dz;
  z=.24*cut.dz-.97*side*cut.dx;
 }
 knifeShove(nav,e,x,z,now,crowded);
 // Let a displaced walker regain its feet before pursuing. Preserve
 // stronger wound reactions and the last real attacker's credit.
 e.stuck=0;e.progress=now;
 if(e.kind<=1&&!e.crawl){
  e.pressing=0;
  e.hurtMs=Math.max(e.hurtMs||0,155);
 }
}

function contact(ctx,p,ray){
 const [dx,,dz]=ray.dir,len=Math.sqrt(dx*dx+dz*dz);
 const eye=ray.origin[1],nav=ctx.tideNav;
 let best=Infinity,rank=Infinity,target,near;
 if(len>1e-6)for(const e of ctx.enemies){
  if(!(e.hp>0)||e.dead||Math.abs(e.y-p.y)>=1.12)continue;
  const x=e.x-p.x,z=e.z-p.z,d2=x*x+z*z;
  if(d2>range2)continue;
  const d=Math.sqrt(d2),along=dx*x+dz*z,arm=d<=armLimit;
  // Only one target in the melee fan takes damage. Favour the reticle
  // over a shoulder a few cm nearer, never a dash over a planted hit.
  const close=(d<pressure||arm&&along>=sweep*d*len)&&!(e.action>=10||e.falling);
  const score=arm&&along>=.98*d*len?d-.2:d;
  const aim=(score<rank||score===rank&&e.id<target.enemy.id)&&along>=(arm?.72:.93)*d*len;
  if(!aim&&!close||Math.abs(eye-e.y-1.2*scaleOf(e))>1.15)continue;
  const y=levelFor(e,1.2,ctx.time);
  if(!Number.isFinite(y)||!clearEdge(ctx,p,p.x,eye,p.z,e,y))continue;
  const hit={enemy:e,x:e.x,y,z:e.z,dx:d?x/d:dx/len,dz:d?z/d:dz/len};
  if(close)(near??=[]).push(hit);
  if(aim){target=hit;best=d;rank=score;}
 }
 const crowded=!!near&&(near.length>1||near[0]!==target);
 const moved=!!target&&lunge(ctx,p,eye,target,best,crowded?near:null);
 if(!moved&&best>armLimit)target=null;
 cue(ctx,p,119,knife,p,+moved);
 if(target){
  const e=target.enemy,hp=e.hp,serial=p.awardSerial||0;
  const early=(ctx.wave===1||ctx.wave===2)&&!brute(e)&&e.kind!==6;
  const amount=early?Math.max(85,hp):brute(e)?85*.22:85;
  const killed=ctx.damage(e,amount,false,false,0);
  if(killed||e.hp<hp){
   if(killed)finishBonus(ctx,p,serial);
   else shove(nav,target,ctx.time,crowded);
   cue(ctx,p,killed?104:102,knife,target);
   // Only a confirmed flesh contact can interrupt surrounding bites.
   if(crowded)for(const hit of near)if(hit!==target)shove(nav,hit,ctx.time,true,target);
  }
 }else bladeWall(ctx,p,knife,[p.x,eye,p.z],ray.dir,reach,1);
}

export function quickKnife(ctx,p,input,dt,sight){
 const g=p.gear,now=ctx.time,until=p.knifeUntil||0;
 if(until>Math.fround(now)){
  // Both view rigs and the predicted guest swish share the donor's
  // .48 s gesture. The follow-through is cosmetic and interruptible.
  const weapon=input.fire||input.pressed||input.reload||input.aim||input.use||drawRequested(g,input);
  const lock=input.knife?.2:weapon?.15:.35;
  if(Math.fround(now+(gesture-lock))<until)return true;
 }
 if(until){
  // A trigger can end the gesture before the guest echoes the step.
  // Retire its flag with the hand so tideFeet never forces a respawn.
  p.knifeUntil=0;
  if(g['g'+g.slot]!==12&&g.edgeMaskHi>=knifeLanding)g.edgeMaskHi=0;
 }
 if(!input.knife||input.stale||p.away||!(p.hp>0)||g.cycle||g.draw||g.edgeMaskHi||drawRequested(g,input))return false;
 const ray=sight(ctx,p,input);
 if(!ray)return false;
 if(g['g'+g.slot]===12){
  // In the donor the exact same button taps the sword when equipped.
  input.bladeTap=true;
  return false;
 }
 p.knifeUntil=Math.fround(now+gesture);
 contact(ctx,p,ray);
 return true;
}
