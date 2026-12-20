// Seconds of enemy time. hunt() still owns the 3D reach test, cover,
// damage and 1.17 s cooldown. Never post a second bite or a new wire field.
const reach=1.21, tell=.34, flight=.16, cooldown=1.17;
const {min,max,sqrt}=Math;
function smooth(x){
 x=min(1,max(0,x));
 return x*x*(3-2*x);
}

// Spend a little of the last stride gathering the hind feet, then return
// exactly that distance on launch. Integrate across both boundaries so a
// 50 ms step and a slowed 12 ms step follow the same approach curve.
function burst(speed){return max(1,min(1.48,7.6/speed));}
function lead(gap,speed,fast){
 const d=gap/speed;
 if(d>=tell)return d;
 return d<=flight*fast?d/fast:flight+(d-flight*fast)*(tell-flight)/(tell-flight*fast);
}
export function canineStride(distance,speed,metres,retreat=0){
 const gap=distance-reach;
 // Integrate in the survivor's frame. Spending the full gather on a
 // retreating target can otherwise trap a hound at the edge of the tell.
 const away=max(0,retreat);
 if(gap<=0||gap>=tell*speed+metres||!(speed>0)||metres<=away)return metres;
 const dt=metres/speed,closing=(metres-away)/dt,fast=burst(speed);
 const left=lead(gap,closing,fast)-dt;
 if(left>=tell)return metres;
 const remaining=left<0?left:left<flight?left*fast:
  tell-(tell-left)*(tell-flight*fast)/(tell-flight);
 return away+gap-closing*remaining;
}

// At contact the normal chase doesn't call move(). Spend only positive
// recovery time on a short lateral arc and the next planted push-off.
// Keep the muzzle inside the original circle. Never move on the damage
// step, borrow a route, switch decks, or push another actor out of the way.
const end={x:0,y:0,z:0};
export function canineFootwork(nav,e,p,dt,local,radiusOf){
 const clock=e.meleeClock||0;
 const flank=clock<=1.04&&clock>.7, leap=clock>0&&clock<=flight;
 if(e.target&&(p.id!==e.target||!flank&&!leap))return;
 if(e.stuck||e.windup||!(e.speed>0)||!(dt>0)||Math.abs(e.y-p.y)>.42)return;
 // A spawn already touching the survivor owes a full tell.
 if(!e.target){
  if(!clock&&nav.supported(e)&&nav.clear(e,p))e.meleeClock=tell;
  return;
 }
 const x=e.x-p.x,z=e.z-p.z,d=sqrt(x*x+z*z),step=min(.18,e.speed*dt);
 if(d<.01||flank&&!(e.attackAt>0))return;
 const side=flank?(e.id&1?1:-1)*min(.105,step*.52):0;
 const radius=flank?min(1.18,d+min(.068,step*.42)):max(.88,d-step);
 if(leap&&radius>=d)return;
 const along=sqrt(max(0,radius*radius-side*side));
 end.x=p.x+(along*x+side*z)/d;end.y=e.y;end.z=p.z+(along*z-side*x)/d;
 // A lateral step is optional. Keep the existing pack envelope and
 // bounded neighbourhood, including when another hound just landed.
 if(local)for(let i=0;i<local.length;i++){
  const b=local[i].body,clearance=radiusOf(e)+radiusOf(b);
  if((end.x-b.x)**2+(end.z-b.z)**2<min(clearance*clearance,(e.x-b.x)**2+(e.z-b.z)**2))return;
 }
 const ox=e.x,oy=e.y,oz=e.z;
 if(!nav.supported(e)||!nav.clear(e,p)||!nav.advance(e,end,step,null))return;
 if(Math.abs(e.y-oy)>.001||(e.x-p.x)**2+(e.z-p.z)**2+(e.y-p.y)**2>reach*reach||!nav.clear(e,p)){
  e.x=ox;e.y=oy;e.z=oz;
  return;
 }
 e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
}

// Bloom stops hunt() while the downed eye can still crawl. Offset only
// the local drawing, after interpolation. A helper can still shoot the
// same body and the casualty can never block pursuit through a doorway.
export function downedStandOff(a,eye,dt){
 const oldX=a.viewX,oldZ=a.viewZ;
 a.viewX=a.viewZ=0;
 // Keep a hound clear through its short death roll, too.
 if(!eye||a.entry||a.dead&&a.kind!=='burnt')return;
 const p=a.p,height=eye.y-p.floor;
 if(height<-.1||height>(a.low?1.45:2)*a.scale)return;
 // Include the extended muzzle and tail, with clearance for the lens.
 const radius=(a.kind==='burnt'?1.32:a.low?1.05:.76)*a.scale;
 const x=p[0]-eye.x,z=p[1]-eye.z,d2=x*x+z*z;
 if(d2>=radius*radius)return;
 const d=sqrt(d2);
 // A crawl or a passing runner can cross the exact centre. Carry the
 // last bearing through zero and round the lens instead of flipping
 // sides in one frame. Release the turn limit at the edge of the ring.
 if(d<.0001){
  const angle=oldX||oldZ?Math.atan2(oldX,oldZ):a.id*2.399963;
  a.viewX=radius*Math.sin(angle)-x;a.viewZ=radius*Math.cos(angle)-z;
  return;
 }
 if(oldX||oldZ){
  const u=x+oldX,v=z+oldZ;
  const cross=u*z-v*x,dot=u*x+v*z,limit=10*dt/max(.01,1-d/radius);
  if(Math.abs(cross)>limit*dot&&Math.abs(Math.atan2(cross,dot))>limit){
   const turn=Math.atan2(v,u)+(cross<0?-limit:limit);
   a.viewX=radius*Math.cos(turn)-x;a.viewZ=radius*Math.sin(turn)-z;
   return;
  }
 }
 const k=radius/d-1;
 a.viewX=x*k;a.viewZ=z*k;
}

// Sample the replicated goal once per bank, even on a high refresh
// display. A survivor running alongside the pack shouldn't hold every
// hound mid-air for the whole chase.
function retreatSpeed(a,range){
 const g=a.source,p=a.rangeGoal;
 if(!p||g?.sampleAt==null)return 0;
 if(g.goalStamp!==g.sampleAt){
  const dt=g.sampleAt-g.goalStamp;
  const target=g.current?.target;
  g.goalAway=dt>0&&dt<=.16&&target===g.pawTarget&&range>.01?
   max(0,((p[0]-g.goalX)*(p[0]-a.p[0])+(p[1]-g.goalZ)*(p[1]-a.p[1]))/(range*dt)):0;
  g.goalX=p[0];g.goalZ=p[1];g.goalStamp=g.sampleAt;g.pawTarget=target;
 }
 return g.goalAway;
}

// Decode the same curve on a guest. A held cooldown is already sampled
// between banks by resident.js. Closing distance supplies the first tell,
// and subsequent ones count down even when the paws are planted.
export function canineAttack(a,q){
 const e=a.source?.current, range=a.range??Infinity, speed=a.speed||0;
 const clock=a.attack||0;
 const free=!a.dead&&!a.entry&&!a.crawl&&!e?.falling&&!e?.action&&!e?.actionArg&&!e?.stuck&&!e?.bowled;
 // The next input runs before hunt's contact check, one 20 Hz tick
 // after this pose. Account for that step in the projected clearance.
 const away=free?retreatSpeed(a,range):0,gap=max(0,range-reach+.05*away);
 const left=free&&speed>away?max(clock,lead(gap,speed-away,burst(speed))):Infinity;
 const age=free&&clock>0&&clock<=cooldown+.00001&&!(e?.attackAt<0)?max(0,cooldown-clock):Infinity;
 q.stalk=free?smooth((5.4-range)/2.6):0;
 q.coil=smooth((tell-left)/.14)*smooth((left-.065)/.106);
 q.launch=smooth((flight-left)/.12);
 // Land the paws on their original arc. Keep the neck extended for a
 // full bank and the teeth together for two, even if a guest misses
 // the first sample. Only the posted bite can start this movement.
 if(age<.25){
  q.land=1-smooth(age/.075);
  q.strike=1-smooth((age-.05)/.075);
  q.snap=1-smooth((age-.10)/.06);
  q.recoil=(1-q.strike)*(1-smooth((age-.125)/.125));
 }else q.land=q.strike=q.snap=q.recoil=0;
 q.flank=smooth((age-.1)/.075)*(1-smooth((age-.4)/.11));
 q.bark=smooth((age-.24)/.054)*(1-smooth((age-.294)/.087));
 q.thrust=q.launch+q.land-.52*q.recoil;
 q.open=smooth((tell-left)/.15);
}
