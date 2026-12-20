// The slide, striker, and ready state run on the same game clock.
// Keep one late press. Holding and tapping together cannot add shots.
export const unlock=.331,close=.547,cycle=.604;
const lift=.125,epsilon=1e-9,rear=cycle-unlock+epsilon,front=cycle-close+epsilon;
// Tool selection clears the hand's timer. Keep a shared launcher's
// own reload across a change of hands or payload. The replacement tool
// still gets its own trigger and can work immediately.
export function launchCycle(s,now){
 const room=s.landingRoom;
 s.rocketCycle=!s.zombies&&!s.lesson&&
  (room?.startsWith(".match-")||room?.startsWith(".crew-"))?
  {room,game:s.game,epoch:s.resetTick,at:now}:null;
}
export function resumeCycle(s,now,dt){
 const q=s.rocketCycle;
 if(!q||s.breech||!Number.isFinite(dt)||dt<0)return;
 const age=now-q.at;
 if(q.room!==s.landingRoom||q.game!==s.game||q.epoch!==s.resetTick||
    s.zombies||s.lesson||!(age>=0&&age<cycle-epsilon)){
  s.rocketCycle=null;return;
 }
 // mechanism consumes this frame below. Preserve a longer lock from
 // another action. Never replay the ignition or a stowed trigger.
 const before=cycle-age+dt;
 if(s.wait>before)return;
 s.wait=before;s.breech=true;s.squeezed=false;
}
function ease(t){return t*t*(3-2*t);}
export function spring(u){
 if(!(u>0&&u<cycle))return 0;
 // The short recoil stroke settles onto the cam before it lifts.
 // Match both position and velocity at each mechanical stop.
 if(u<lift){
  const t=u/lift,q=1-t;
  return .031*ease(t)+.28*(1-Math.exp(-u*153))*q*q;
 }
 if(u<unlock)return .031+.969*ease((u-lift)/(unlock-lift));
 if(u<close){
  const f=(u-unlock)/(close-unlock);
  return 1-ease(f*f);
 }
 // One small rebound, fully seated when the next round is ready.
 const t=(u-close)/(cycle-close),q=1-t;
 return .93*t*t*q*q*q;
}
export function mechanism(s,pressed,held,dt){
 if(!Number.isFinite(dt)||dt<0)return false;
 const before=s.wait,remaining=before-dt,left=remaining>epsilon?remaining:0;
 s.wait=left;
 // A long frame can cross both stops. Use the same tolerance on
 // both sides so a split frame cannot replay or delay a catch.
 if(before>rear&&left<=rear)s.effects.push({k:37,m:0});
 if(before>front&&left<=front)s.effects.push({k:37,m:1});
 if(left>0){
  if(pressed&&left<=.153*(s.slow?.23:1)+epsilon)s.squeezed=true;
  return false;
 }
 const fire=s.squeezed||held||pressed;
 s.squeezed=false;
 return !!fire;
}
