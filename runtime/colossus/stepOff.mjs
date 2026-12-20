// Recovery after being deposited on a parked car. This is a planned
// descent from a low support, separate from a blast-driven fall.
import {PERSON as P} from './peopleState.mjs';
import {U} from '../../aftershock-src/solid/runs.js';
import {escapeBearing} from './escapePath.mjs';
const G=17.3;
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const bearings=Array.from({length:16},(_,i)=>[Math.sin(i*Math.PI/8),Math.cos(i*Math.PI/8)]);
const small={x:0,y:0,z:0,scale:1};
const height=(a,t)=>a.y-a.drop*t+G*.5*a.duration**2*t*(1-t);

function landing(c,x,z){
  const h=c.field.ray(x,.62,z,0,-1,0,2.58,false);
  return h?.owner?.kind==='road'&&h.d>.00001?.62-h.d:NaN;
}

function free(c,p,x,y,z){
  let blocked=false;
  c.nearby(x,z,3.8,o=>{
    if(o===p||o.state===P.SHELTER)return;
    if(Math.abs(o.y-y)<1.3&&(o.x-x)**2+(o.z-z)**2<.68**2)blocked=true;
    if(o.hop&&(x-o.hop.endX)**2+(z-o.hop.endZ)**2<.75**2)blocked=true;
  });
  return !blocked;
}

// A shoe deposited on a sloping windscreen can already touch the next
// lip. Allow it to lift away from that lip on its original side. This
// exception cannot clear a new object, the centre line or a high wall.
function shinBlocked(field,hit,start,x,y,z,r,v,axis,pad){
  if(!hit)return false;
  const a=hit.a;
  if(!a||hit.owner!==start.source||v<=0||a[4]/U>start.y+.24)return true;
  const dx=start.x-Math.max(a[0]/U,Math.min(start.x,a[3]/U));
  const dz=start.z-Math.max(a[2]/U,Math.min(start.z,a[5]/U));
  const d2=dx*dx+dz*dz;
  if(!d2||d2>r*r||dx*start.dx+dz*start.dz< -1e-8)return true;
  return !!field.ray(x-axis*r,y+.12-pad,z-(1-axis)*r,axis,0,1-axis,r*2,false,start.source);
}

// Check the body at the sample and sweep through the interval. Thin
// signposts, the car's side mirrors and low overhangs must all count.
function passage(c,prev,x,y,z,start,pad=0){
  const u=x-prev.x,v=y-prev.y,w=z-prev.z,d=Math.hypot(u,v,w);
  const f=c.field,h=prev.scale,r=h*.14+pad;
  if(!c.clear(x,y,z)||c.obstacles.blocks(prev,x,y,z)||
     f.ray(x,y+.048,z,0,1,0,h*1.74+pad,false)||
     shinBlocked(f,f.ray(x-r,y+.12-pad,z,1,0,0,r*2,false),start,x,y,z,r,v,1,pad)||
     shinBlocked(f,f.ray(x,y+.12-pad,z-r,0,0,1,r*2,false),start,x,y,z,r,v,0,pad))return false;
  if(d<.0001)return true;
  for(const a of [.18,.96,1.61]){
    if(f.ray(prev.x,prev.y+a*h,prev.z,u/d,v/d,w/d,d,false))return false;
  }
  return true;
}

export function planDescent(c,p){
  const h=c.field.ray(p.x,p.y+.093,p.z,0,-1,0,.2,false);
  if(!h?.owner?.parked||h.d<.052)return null;
  const target=p.scared>c.time?escapeBearing(p,c.plan,c.time):p.heading;
  const trials=[];
  for(const [u,v] of bearings){
    const yaw=Math.atan2(u,v),aligned=2.12*Math.cos(target-yaw)+.57*Math.cos(p.yaw-yaw);
    for(let j=0;j<7;j++){
      const distance=1.27+j*.33,dx=distance*u,dz=distance*v;
      const x=p.x+dx,z=p.z+dz;
      if(!c.plan.contains(x,z))break;
      const y=landing(c,x,z),drop=p.y-y;
      if(!(drop>.26&&drop<=1.85))continue;
      const idx=c.net.index(x,z);
      if(!free(c,p,x,y,z)||!c.clear(x,y,z))continue;
      const duration=Math.max(distance/4.52,Math.sqrt(5.65*(drop+.12)/G),.44);
      const score=aligned-.86*distance+.086*(c.net.score[idx]||0)+.21*y;
      trials.push({score,duration,yaw,x:p.x,y:p.y,z:p.z,dx,dz,drop,endX:x,endZ:z,source:h.owner});
    }
  }
  trials.sort((a,b)=>b.score-a.score);
  for(const a of trials){
    small.x=p.x;small.y=p.y;small.z=p.z;small.scale=p.scale;
    let blocked=false;
    // Leave an extra shoe margin in the plan so that a 60 Hz in-flight
    // sample between two checkpoints cannot catch a bumper or mirror.
    for(let i=1;i<=36;i++){
      const t=i/36,x=a.x+a.dx*t,z=a.z+a.dz*t,y=height(a,t);
      if(!passage(c,small,x,y,z,a,.061)){blocked=true;break;}
      small.x=x;small.y=y;small.z=z;
    }
    if(blocked)continue;
    a.started=c.time;a.turn=Math.max(.17,Math.abs(delta(a.yaw-p.yaw))/8+.08);
    a.depart=c.time+a.turn;
    a.face=p.yaw;
    return a;
  }
  return null;
}

export function takeStepOff(c,p){
  const a=p.hop;
  const t=(c.time-a.depart)/a.duration;
  if(t<0){
    const turn=Math.min(1,(c.time-a.started)/Math.max(.09,a.turn-.08));
    p.yaw=a.face+delta(a.yaw-a.face)*turn;
    p.hopT=.17*Math.min(1,Math.max(0,1+t*a.duration/.17));
    p.startle=p.hopT*3.8;
    const h=c.field.ray(p.x,p.y+.095,p.z,0,-1,0,.22,false);
    if(h?.owner!==a.source){
      c.launch(p,'fall',p.x,p.z,.08,.02,1.6,true);return;
    }
    const y=a.y-a.drop;
    if(!free(c,p,a.endX,y,a.endZ)||!(Math.abs(landing(c,a.endX,a.endZ)-y)<.09)||
       c.obstacles.blocks({x:a.endX,y,z:a.endZ,scale:p.scale},a.endX,y,a.endZ)){
      p.hop=null;p.hopT=p.startle=0;p.hopCheck=c.time+.12;
    }
    return;
  }
  const f=Math.min(1,t),x=a.x+a.dx*f,z=a.z+a.dz*f,y=height(a,f);
  p.yaw=a.yaw;
  if(!passage(c,p,x,y,z,a)||t>=1&&!(Math.abs(landing(c,x,z)-y)<.09)){
    // The route may change while the character is airborne. Hand back
    // to normal fall physics at the last safe pose, not the old endpoint.
    const vy=-a.drop/a.duration+G*a.duration*(.5-f);
    c.launch(p,'fall',p.x-a.dx,p.z-a.dz,.11,Math.min(.04,vy),1.64,true);
    return;
  }
  p.x=x;p.y=y;p.z=z;p.hopT=.17+.64*f;p.startle=.44;
  if(t>=1){
    const ease=Math.min(1,(t-1)*a.duration/.166);
    p.hopT=.81+.19*ease;p.startle=.72*(1-ease);
    if(!a.landed){a.landed=true;c.descents++;}
    if(ease>=1){
      p.hop=null;p.hopT=0;p.hopCheck=c.time+.31;
      p.anchorX=x;p.anchorZ=z;p.progressAt=c.time;
      p.heading=p.yaw;p.goal=p.from=-1;p.startle=0;
    }
  }
}
