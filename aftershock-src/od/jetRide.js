import {grid} from '../stage.js';
import {bucket} from '../solid/space.js';
import {S} from '../solid/runs.js';
import {skiRound} from './parked.js';
import {barrel,zeroRocket} from '../solid/rocket.js';
import {leave} from '../games/ownShot.js';
import {cycle} from '../games/breech.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const mix=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A hull clearance envelope at the waterline. Taper both ends so the
// rider can circle the ship. The three slips remain open from outside.
function clear(x,z,r,ship){
 if(Math.abs(x)>219||Math.abs(z)>323)return false;
 if(Math.abs(z)>184)return true;
 if(x>20.5&&z>101&&z<123){
  const lane=Math.round((z-104)/8);
  if(Math.abs(z-104-8*lane)<2.05){
   if(x>27.3||lane===r.index)return true;
   if(!mooredContact(x,z,r.yaw,ship,lane))return true;
   // Restore or pumping can put a parked hull around a live driver.
   // Permit only outward travel until clear, never entry from the sea.
   return x>r.x&&mooredContact(r.x,r.z,r.yaw,ship,lane);
  }
 }
 const fore=clamp((-z-109)/75,0,1),aft=clamp((z-154)/30,0,1);
 return Math.abs(x)>31.4-28.4*fore*fore-13*aft*aft*aft;
}

// Five overlapping circles follow the tapered hull through a turn. Only
// interrogate the parked owner in this slip, so a cut opens the same
// passage as it does to a shot. A submerged craft can be passed above.
const keel=[[-1.48,.61],[-.76,.78],[0,.8],[.82,.73],[1.58,.5]];
function mooredContact(x,z,yaw,ship,lane){
 const id=ship?.rideIds?.[lane];
 if(id==null||!grid.parts.has(id))return false;
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
 const level=ship.sink-ship.roll*x+ship.pitch*z;
 if(level>1.9||level< -1.8)return false;
 for(const [at,radius] of keel){
  const u=x+at*fx,v=z+at*fz;
  if(Math.abs(u-23)>2.1+radius||Math.abs(v-104-8*lane)>.81+radius)continue;
  for(let i=Math.floor(u-radius);i<=u+radius;i++)for(let k=Math.floor(v-radius);k<=v+radius;k++){
   for(let j=-1;j<=1;j++){
    const spans=grid.table.get(bucket(i,j,k));
    if(!spans)continue;
    for(const {owner,a} of spans){
     if(owner!==id||a[4]*S<=level-.33||a[1]*S>=level+1.17)continue;
     const dx=Math.max(a[0]*S-u,u-a[3]*S,0),dz=Math.max(a[2]*S-v,v-a[5]*S,0);
     if(dx*dx+dz*dz<radius*radius)return true;
    }
   }
  }
 }
 return false;
}

function surface(ship,x,z,t){
 const level=(ship?.sink||0)-(ship?.roll||0)*x+(ship?.pitch||0)*z;
 const open=clamp((Math.abs(x)-21)/18,0,1);
 return level+(.22+.78*open)*(.137*Math.sin(.19*x+.12*z+1.81*t)
  +.071*Math.sin(.43*z-.18*x+2.42*t)+.034*Math.cos(.55*x+.48*z-3.3*t)
  +.014*Math.sin(-.755*x+1.39*z-3.94*t));
}

function fire(s,r,a,c,look,dt,issue,aim){
 s.wait=Math.max(0,s.wait-dt);
 const beam=a.alt?.held||a.alt?.pressed||s.touch.cut;
 const down=a.fire?.pressed||a.fire?.held||s.touch.fire;
 s.touch.cut=false;
 s.onTrigger=!!s.touch.fire;
 if(!beam&&!down||s.wait>0||s.syncing||s.playing||s.loading)return;
 const dx=-Math.sin(look.turn)*Math.cos(look.tilt),dy=Math.sin(look.tilt),dz=-Math.cos(look.turn)*Math.cos(look.tilt);
 const hit=aim?.(c.x,c.y,c.z,dx,dy,dz,244);
 const range=hit?.d>0&&Number.isFinite(hit.d)?hit.d:0;
 s.hit=range?hit:null;
 const d=range||100;
 const shot={tool:beam?1:0,mat:beam?7:skiRound+r.index,alt:false,ox:c.x,oy:c.y,oz:c.z,dx,dy,dz,
  x:c.x+dx*d,y:c.y+dy*d,z:c.z+dz*d};
 if(beam){
  // A missed cut is only a tracing flash. Never punch an arbitrary
  // point beyond the physical surface or submit an empty space hit.
  if(range)issue(shot);
  s.effects.push({k:9,m:244,p:.09,x:c.x,y:c.y,z:c.z,dx:shot.x,dy:shot.y,dz:shot.z});
  s.kick=.003;s.recoil=.1;s.wait=.126;
 }else{
  if(range)zeroRocket(shot);
  const seed=issue(shot);
  if(seed)leave(s,shot,seed,null);
  s.effects.push({k:20,m:0,p:1,...barrel(shot),owner:s.owner,seed});
  s.rocketSeed=seed;s.rocketYaw=seed&1?1:-1;s.ignition=time.now;
  s.recoil=.85;s.wait=cycle;
 }
 s.lastShot=time.now;
}

export function jetRide(s,r,a,p,c,look,dt,issue,aim){
 const ship=s.status?.ship,now=time.now;
 dt=clamp(dt,0,.1);
 if(r.lastTurn==null){
  r.speed=r.steer=r.pan=r.roll=r.pitch=r.glance=0;
  r.lastTurn=look.turn=r.yaw;
  r.lastTilt=look.tilt=r.elevation=-.047;
  r.y=surface(ship,r.x,r.z,now);
  s.zoom=s.wait=0;s.breech=s.squeezed=false;
 }
 const throttle=a.move?.forward||Number(!!a.upKey?.held)-Number(!!a.downKey?.held);
 const rudder=a.move?.right||Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held);
 const target=throttle*(throttle<0?7:a.run?.held||r.boost?31:20);
 const turn=wrap(look.turn-r.lastTurn),tilt=look.tilt-r.lastTilt;
 const looking=Math.abs(turn)+Math.abs(tilt)>.0001;
 const shooting=a.fire?.held||a.fire?.pressed||a.alt?.held||a.alt?.pressed||s.touch.fire||s.touch.cut;
 // Keep steer-to-aim when driving straight down the sights. Once the
 // rider looks away, the hull can carve underneath a steady firing line.
 if(looking)r.freeAim=true;
 if(!r.freeAim)r.pan=wrap(r.pan+turn);
 r.elevation=clamp(r.elevation+tilt,-1.22,1.32);
 if(looking||shooting)r.glance=2.2;
 else r.glance=Math.max(0,r.glance-dt);
 // Aiming over a shoulder never steers the jet. Settle back on its bow
 // only after the player has stopped both looking and firing.
 if(!r.glance)r.freeAim=false;
 if(!r.glance&&Math.abs(r.speed)>1){
  // Ease in from a full look behind without whipping the view around.
  r.returnAge=Math.min(.25,(r.returnAge||0)+dt);
  const u=r.returnAge*4,step=dt*u*u*(3-2*u);
  r.pan-=clamp(r.pan*(1-Math.exp(-2.2*step)),-Math.PI*step,Math.PI*step);
  r.elevation=mix(r.elevation,-.047,2.2,step);
 }else r.returnAge=0;
 const n=Math.max(1,Math.ceil(dt*80)),h=dt/n;
 for(let i=0;i<n;i++){
  r.steer=mix(r.steer,rudder,9,h);
  r.speed=mix(r.speed,target,target*r.speed<0?3.7:throttle?1.58:1.26,h);
  const rate=(1.32+.88*Math.min(1,Math.abs(r.speed)/9))/(1+.024*Math.abs(r.speed));
  r.yaw=wrap(r.yaw-r.steer*rate*h);
  const x=r.x-Math.sin(r.yaw)*r.speed*h,z=r.z-Math.cos(r.yaw)*r.speed*h;
  if(clear(x,z,r,ship)){r.x=x;r.z=z;}
  else if(Math.abs(x-r.x)>.0001&&clear(x,r.z,r,ship)){r.x=x;r.speed*=Math.exp(-3*h);}
  else if(Math.abs(z-r.z)>.0001&&clear(r.x,z,r,ship)){r.z=z;r.speed*=Math.exp(-3*h);}
  else r.speed*=-.12;
 }
 if(r.freeAim)r.pan=wrap(look.turn-r.yaw);
 const fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw),speed=Math.abs(r.speed)/31;
 const sea=surface(ship,r.x,r.z,now);
 const bow=surface(ship,r.x+fx*1.5,r.z+fz*1.5,now);
 const aft=surface(ship,r.x-fx*1.5,r.z-fz*1.5,now);
 // Carry the previous suspension height into the current ocean plane.
 // Only the small waves lag behind the hull, never the ship's own roll.
 const water=(ship?.sink||0)-(ship?.roll||0)*r.x+(ship?.pitch||0)*r.z;
 const previous=r.y+(water-(r.lastPlane??water));
 r.lastPlane=water;
 r.y=Math.max(sea-.10,mix(previous,.54*sea+.23*(bow+aft)+.083*speed,13,dt));
 r.pitch=mix(r.pitch,clamp((bow-aft)/3+.059*speed,-.23,.29),9,dt);
 r.roll=mix(r.roll,-r.steer*speed*.32,6,dt);
 const mild=typeof me!=='undefined'&&me?.reduceMotion;
 // Roll the rider's shoulders around the keel. Follow most of the seat
 // displacement without banking the horizon or moving the centre aim ray.
 // +X in the model is forward and +Z is the rider's right.
 const sway=mild?0:-1.09*Math.sin(r.roll);
 const sit=mild?0:1.09*(1-Math.cos(r.roll));
 p.x=r.x-.55*fx;p.z=r.z-.55*fz;p.y=r.y+.16;
 // In comfort mode the eye rides the mean water plane. Leave fixed head
 // room for a crest under the seat instead of bobbing with the waves.
 const setback=mild?.207:0;
 c.x=p.x-fz*sway-fx*setback;c.z=p.z+fx*sway-fz*setback;
 c.y=mild?water+1.89:1.62+r.y-.55*r.pitch-sit;
 // Bow spray is local scenery. Spacing it by distance keeps the wake
 // continuous at speed without spawning particles on an idle craft.
 r.wash=(r.wash||0)+Math.abs(r.speed)*dt;
 if(r.wash>=1.55&&speed>.15){
  r.wash%=1.55;
  const bank=r.steer>.12?-1:r.steer<-.12?1:r.side===1?-1:1;
  r.side=bank;
  s.effects.push({k:5,m:0,x:r.x+1.24*fx-.77*fz*bank,y:sea+.1,
   z:r.z+1.24*fz+.77*fx*bank,p:speed*(.67+.84*Math.abs(r.steer))});
 }
 r.lastTurn=look.turn=wrap(r.yaw+r.pan);
 r.lastTilt=look.tilt=r.elevation;
 s.cinema=1.13+(mild?0:.098*speed*speed);s.step=s.walkSpeed=0;s.waterfront=true;
 fire(s,r,a,c,look,dt,issue,aim);
}
