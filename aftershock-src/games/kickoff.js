// A rocket jump is a normal shared shot aimed at the surface under
// the jumper. The second press tips the barrel. Only a matching impact
// in the world can change velocity, never the input or a timer.
export function leaveFloor(s,p){
 if(s.tool!==0||s.rail>=0||s.runaway||s.driving||s.onboard||s.syncing||s.playing||s.fly)return;
 s.stepOff={epoch:s.resetTick,age:0,x:p.x,y:p.y,z:p.z,free:false};
}
export function dip(s,a,jump,p,turn,dt,aim){
 const q=s.stepOff;
 if(!q)return null;
 q.age+=dt;
 if(q.epoch!==s.resetTick||s.tool!==0||s.fly||s.rail>=0||s.driving||s.onboard||s.playing||s.syncing||q.age>.57){
  s.stepOff=null;return null;
 }
 if(!a.jump.held&&!jump&&!a.jump.pressed)q.free=true;
 if(!q.down&&q.free&&(a.jump.pressed||jump)&&q.age<=.45&&s.wait<=.08){
  q.down=q.age;s.diveAt=time.now;
 }
 if(!q.down||q.age-q.down<.062||s.wait>0)return null;
 // Aim behind the moving foot. Sideways and backwards takeoffs work
 // even while the player keeps the next rooftop in their sights.
 let f=a.move.forward,r=a.move.right;
 const k=Math.sin(turn),c=Math.cos(turn),n=Math.hypot(f,r);
 if(n<.13){f=1;r=0;}else{f/=n;r/=n;}
 const x=p.x,y=p.y+s.eye,z=p.z;
 const tilt=.36,dx=(k*f-c*r)*tilt,dz=(c*f+k*r)*tilt,dy=-Math.sqrt(1-tilt*tilt);
 const h=aim(x,y,z,dx,dy,dz,4.68);
 if(!h||!(h.d>.27&&h.d<=4.68)){s.stepOff=null;return null;}
 return {ox:x,oy:y,oz:z,dx,dy,dz,x:x+dx*h.d,y:y+dy*h.d,z:z+dz*h.d,alt:false};
}
export function awaitImpact(s,a,seed,automatic,p){
 const j=s.stepOff;
 s.stepOff=null;
 if(!seed||!automatic&&!j||s.fly||s.playing||s.syncing||s.onboard||s.driving)return;
 const d=Math.hypot(a.x-a.ox,a.y-a.oy,a.z-a.oz);
 if(!automatic&&(d>5.1||a.dy>.29))return;
 s.boostShot={seed,epoch:s.resetTick,owner:s.owner,contact:null,automatic,
  x:j?.x??p.x,y:j?.y??p.y,z:j?.z??p.z};
}
export function impact(s,events){
 const q=s.boostShot;
 if(!q||q.contact||s.resetTick!==q.epoch||s.owner!==q.owner||s.playing||s.syncing)return;
 for(const e of events)if(e.k===15&&e.impact&&e.stop&&e.m>0&&e.m<17&&e.seed===q.seed&&e.owner===q.owner){
  q.contact=e;return;
 }
}
export function propel(s,p,v,aim){
 const q=s.boostShot;
 if(!q)return false;
 // However late a slow phone hears of it, the blast throws whoever it
 // still reaches: how far away it was is asked below.
 if(q.epoch!==s.resetTick||q.owner!==s.owner||s.rail>=0||s.fly||s.syncing||s.playing||s.onboard||s.driving||s.hitch){
  s.boostShot=null;return false;
 }
 const e=q.contact;
 if(!e)return false;
 s.boostShot=null;
 const dx=p.x-e.x,dy=p.y+.84-e.y,dz=p.z-e.z,d=Math.hypot(dx,dy,dz);
 if(!Number.isFinite(e.dx+e.dy+e.dz)||!(d>.01&&d<4.39)||dy< -1.08||!(e.dy<.45))return false;
 const cover=aim(p.x,p.y+.84,p.z,-dx/d,-dy/d,-dz/d,d);
 // What still stands shelters. A slab this very blast threw up does not.
 if(cover&&!(cover.id>=0)&&cover.d+.31<d)return false;
 // A near-normal hit sends pressure up through the legs. Running off
 // axis trades height for range. Walls make a shallower rebound.
 const nx=dx/d,nz=dz/d,ny=Math.max(0,dy/d),rise=Math.max(0,-e.dy);
 const u=nx*.68-e.dx*.32,w=nz*.68-e.dz*.32;
 const y=.26+.56*ny+.28*rise;
 const falloff=Math.min(1,(4.39-d)/1.53);
 const gain=falloff*(21.9+1.2*rise)/Math.max(.1,Math.hypot(u,y,w));
 v.vx+=u*gain;v.vy+=y*gain;v.vz+=w*gain;
 const max=Math.min(1,36/Math.max(.01,Math.hypot(v.vx,v.vy,v.vz)));
 v.vx*=max;v.vy*=max;v.vz*=max;
 if(!Number.isFinite(v.vx+v.vy+v.vz))return false;
 s.hitchRun=null;
 s.airRun={x:q.x,y:q.y,z:q.z,peak:0,d:0,speed:0,age:0,land:0,seed:q.seed};
 return true;
}
export function flightMark(s,p,contact,dt){
 const t=s.airRun;
 if(!t)return;
 t.age+=dt;
 if(!t.land){
  t.peak=Math.max(t.peak,p.y-t.y);
  t.d=Math.max(t.d,Math.hypot(p.x-t.x,p.z-t.z));
  t.speed=Math.max(t.speed,s.hookSpeed||0);
  if(t.age>.12&&contact>0)t.land=t.age;
 }
 if(t.land&&t.age>t.land+1.45||t.age>9||s.driving||s.onboard||s.fly||s.rail>=0||s.hitch)s.airRun=null;
}
