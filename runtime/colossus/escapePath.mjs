// The normal sidewalk graph is immutable and cheap. Re-sample the
// actual road only where blast damage has broken the last useful edge.
import {PERSON as P} from './peopleState.mjs';
const TAU=2*Math.PI;
const angles=Array.from({length:16},(_,i)=>[Math.sin(i*TAU/16),Math.cos(i*TAU/16)]);
// The first step from rest covers .02 m (8 m/s² at 20 Hz). A railing
// just in front of the toes can fall between two longer probes.
const strides=[.02,.06,.12,.2,.32,.64,.96,1.28,1.6,1.92,2.24,2.56,2.88];
export const STEP_UP=.665;

// The only ordinary walkable stock is the road. When a person is
// deposited on a low fixture they can move off that very support, but
// they cannot climb a row of car panels or a trestle's concrete base.
export function nearRoad(field,x,z,p){
  const y=Math.max(.62,p.y+STEP_UP+.045);
  const h=field.ray(x,y,z,0,-1,0,y+18.2,false);
  if(!h)return -18;
  if(h.d<=.00001)return Infinity;
  const floor=y-h.d;
  if(h.owner?.kind==='road')return floor;
  if(floor>p.y+.09)return Infinity;
  const support=field.ray(p.x,p.y+.09,p.z,0,-1,0,.22,false);
  return support?.owner===h.owner?floor:Infinity;
}

// At the edge of the map the direct escape vector may point out of the
// city. Hold a tangent long enough to get away from the corner instead
// of choosing opposite cells alternately.
export function escapeBearing(p,plan,now){
  const u=p.x-p.vxThreat,v=p.z-p.vzThreat;
  if(u*u+v*v<121)return Math.atan2(u,v);
  if(p.edgeUntil>now)return p.edge;
  const sx=Math.sign(p.x),sz=Math.sign(p.z);
  const ax=plan.width*.5-Math.abs(p.x),az=plan.depth*.5-Math.abs(p.z);
  if(ax<10&&sx*u>0&&ax<=az){
    const z=az<21?-sz:Math.sign(v||Math.cos(p.yaw))||1;
    p.edge=Math.atan2(-sx*.24,z);
  }else if(az<10&&sz*v>0){
    const x=ax<21?-sx:Math.sign(u||Math.sin(p.yaw))||1;
    p.edge=Math.atan2(x,-sz*.24);
  }else return Math.atan2(u,v);
  p.edgeUntil=now+3.6;
  return p.edge;
}

const cursor={x:0,z:0,y:0,scale:1};

// A tumbling body may come to rest closer to a post than the radius of
// a standing torso. Leave room to stand on the same side of the post.
// This short slide plays as part of recovery, before the next walking step.
export function roomToStand(c,p){
  if(c.clear(p.x,p.y,p.z))return null;
  let score=-Infinity,choice=null;
  for(const [u,v] of angles){
    const x=p.x+u*.32,z=p.z+v*.32;
    const h=c.field.ray(x,p.y+.31,z,0,-1,0,.59,false);
    if(!h||h.owner?.kind!=='road'||!c.plan.contains(x,z))continue;
    const y=p.y+.31-h.d;
    if(!c.clear(x,y,z)||c.obstacles.blocks(p,x,y,z))continue;
    if(c.field.ray(p.x,p.y+1,p.z,u,0,v,.53)||
       c.field.ray(p.x,p.y+.39,p.z,u,0,v,.37)||
       c.field.ray(x,y+.21,z,0,1,0,1.59))continue;
    let occupied=false;
    c.nearby(x,z,.56,o=>{if(o!==p&&o.state<P.AIR&&Math.abs(o.y-y)<1)occupied=true;});
    if(occupied)continue;
    const rank=u*(p.x-p.vxThreat)+v*(p.z-p.vzThreat);
    if(rank>score){score=rank;choice={x:p.x,z:p.z,dx:x-p.x,dz:z-p.z};}
  }
  return choice;
}
export function shortPath(c,p){
  const heading=escapeBearing(p,c.plan,c.time);
  const u=Math.sin(heading),v=Math.cos(heading);
  const xf=Math.sin(p.yaw),zf=Math.cos(p.yaw);
  let best=-Infinity,target=null;
  // Test centre-line clearance between samples as well as the width
  // of the pedestrian at each of them. A leg-sized stair is not a wall.
  for(const [dx,dz] of angles){
    cursor.x=p.x;cursor.y=p.y;cursor.z=p.z;cursor.scale=p.scale;
    let distance=0;
    for(const d of strides){
      const x=p.x+d*dx,z=p.z+d*dz;
      if(!c.plan.contains(x,z))break;
      const y=nearRoad(c.field,x,z,cursor);
      if(y>cursor.y+STEP_UP||y<cursor.y-.96)break;
      if(c.field.ray(cursor.x,cursor.y+.97,cursor.z,dx,0,dz,d-distance+.25)||
         !c.clear(x,y,z)||c.obstacles.blocks(cursor,x,y,z))break;
      cursor.x=x;cursor.y=y;cursor.z=z;distance=d;
    }
    if(distance<.88)continue;
    const score=distance*1.3+2.6*(u*dx+v*dz)+.82*(xf*dx+zf*dz)+1.9*(cursor.y-p.y);
    if(score>best){
      best=score;target={x:cursor.x,z:cursor.z,until:c.time+1.72};
    }
  }
  return target;
}
