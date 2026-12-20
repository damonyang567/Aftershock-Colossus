// The first contact of a press throws a pulse. Holding drills through the
// material, then detonates the original contact even if the beam now exits
// through the new hole. A real miss must never send a demolition action.
export const focusTime=.75;
export function releaseRay(s){
 s.rayLock=null;s.rayPressed=false;
}
export function stopRay(s){
 releaseRay(s);s.rayUntil=0;s.rayTip=null;s.rayReport=0;s.rayMiss=0;s.novaAt=-10;
}
export function rayStep(s,now,dt,c,dx,dy,dz,hit,issue){
 let lock=s.rayLock;
 const d=hit?.d,contact=d>.12&&Number.isFinite(d);
 if(lock){
  const x=lock.x-c.x,y=lock.y-c.y,z=lock.z-c.z;
  const along=x*dx+y*dy+z*dz;
  const tolerance=Math.min(1.45,.52+.016*along);
  if(lock.epoch!==s.resetTick||lock.game!==s.game||now-lock.last>.34||now<lock.last||
    along<.12||d<along-1.3||x*x+y*y+z*z-along*along>tolerance*tolerance)lock=null;
 }
 if(lock){
  lock.last=now;
  lock.power=Math.min(1,lock.power+Math.min(.15,dt)/focusTime);
 }else if(contact&&s.wait<=0){
  lock={epoch:s.resetTick,game:s.game,last:now,power:0,x:c.x+dx*d,y:c.y+dy*d,z:c.z+dz*d};
 }
 s.rayLock=lock;
 if(s.wait>0)return;
 const nova=lock&&lock.power>=1;
 const pulse=contact&&!s.rayPressed&&now>=(s.rayNextPulse??-1);
 if(nova||contact){
  const target=nova?lock:{x:c.x+dx*d,y:c.y+dy*d,z:c.z+dz*d};
  if(!s.rayPressed||s.rayEpoch!==s.resetTick){
   s.rayBase=Math.round(((s.liveStats||s.stats)?.scores?.[s.owner]||0)/512);
   s.rayEpoch=s.resetTick;
  }
  s.rayPressed=true;s.rayMiss=0;s.rayTip=target;
  if(pulse)s.rayNextPulse=now+.42;
  issue({tool:1,mat:nova?245:pulse?246:244,alt:false,x:target.x,y:target.y,z:target.z,dx,dy,dz,ox:c.x,oy:c.y,oz:c.z});
 }else{
  s.rayTip=lock;
  if(!lock)s.rayMiss=now+.75;
 }
 if(lock)s.rayReport=now+.95;
 s.breech=false;s.squeezed=false;s.lastShot=now;s.ignition=-10;
 s.wait=nova?.43:.15;s.recoil=nova?.43:pulse?.22:.05;s.rayUntil=now+.2;
 if(nova){
  s.rayLock=null;s.novaAt=now;s.kick=.009;
 }
}
