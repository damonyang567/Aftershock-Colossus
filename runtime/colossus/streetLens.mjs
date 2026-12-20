import {clamp} from './rig.mjs';

const bearings=[0,.34,-.34,.66,-.66,1.03,-1.03,1.44,-1.44,1.92,-1.92,2.52,-2.52,Math.PI];
const observerHeight=1.81;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Look a short distance down the current street. A curb perpendicular
// to a charge can hold the shot while a dead-on seat would be overrun.
function travel(g){
  const u=g.forward??1,v=g.strafe||0,len=Math.hypot(u,v)||1;
  const co=Math.cos(g.yaw),si=Math.sin(g.yaw);
  return [(si*u+co*v)/len,(co*u-si*v)/len];
}
function futureCost(g,eye,grid,skyline,dx,dz){
  const x=eye.x-g.x,z=eye.z-g.z;
  const advance=clamp(x*dx+z*dz,0,54);
  const near=Math.hypot(x-advance*dx,z-advance*dz);
  let penalty=clamp((39-near)*.062,0,1.85);
  if(g.pace>.28&&penalty<1.3){
    const move=g.run?32:18;
    const next={x:g.x+dx*move,z:g.z+dz*move,y:g.y};
    if(!visibility(eye,next,grid,skyline))penalty+=1.19;
  }
  return penalty;
}
function visibility(p,g,grid,skyline,rig,blocked){
  const clear=(y,head)=>{
    const dx=(head?rig.crown[0]:g.x)-p.x,dz=(head?rig.crown[2]:g.z)-p.z;
    const dy=(head?rig.crown[1]-2:g.y+y)-p.y,d=Math.hypot(dx,dy,dz),l=d-(y>42?4.2:5.6);
    const dir=[dx/d,dy/d,dz/d],at=[p.x,p.y,p.z];
    if(l<=0||skyline(at,dir,l)||grid.ray(...at,...dir,l,false))return 0;
    return blocked&&blocked(at,dir,l-3)?-1:1;
  };
  const chest=clear(36),face=clear(56,!!rig?.crown);
  if(!chest||!face)return 0;
  if(chest<0||face<0)return -1;
  return clear(5)>0?2:1;
}
export function validStreet(x,z,bounds,grid,above){
  if(x<bounds[0]+1||x>bounds[1]-1||z<bounds[2]+1||z>bounds[3]-1)return;
  const h=grid.ray(x,.56,z,0,-1,0,19,false);
  if(!h||h.d<.001)return;
  const level=.56-h.d;
  const y=level+above;
  // A free lens with ground underneath it and a short near-plane margin.
  if(grid.ray(x,level+.13,z,0,1,0,above+.35,false)||
    grid.ray(x-.46,y,z,1,0,0,.92,false)||grid.ray(x,y,z-.46,0,0,1,.92,false))return;
  return {x,y,z,level};
}
// A camera planted on the street. Keep it in place while the giant walks
// past, and only change corners for a blocked view or an extreme distance.
// No camera, person or proxy is inserted into the solver.
export class StreetLens {
  constructor(blocked=null){this.blocked=blocked;this.reset();}
  reset(){
    this.on=false;this.seat=null;this.tilt=0;this.distance=57;
    this.retry=0;this.cuts=0;this.orbit=0;this.offset=0;this.elevation=null;this.tracking=null;this.fov=0;
    this.screened=0;this.interruptions=0;this.obstructed=0;
    this.passage=null;
  }
  toggle(){const next=!this.on;this.reset();this.on=next;}
  zoom(delta){this.distance=clamp(this.distance+Math.sign(delta)*4,32,106);this.seat=null;this.retry=0;}
  info(){
    if(!this.on)return null;
    const a=this.seat;
    return {cuts:this.cuts,distance:this.distance,anchor:a?[a.x,a.y,a.z]:null,level:a?.level,quality:a?.quality||0,
      fov:this.fov,interruptions:this.interruptions,blocked:this.obstructed,
      witnesses:a?.witnesses||0,actor:a?.actor??null,passage:this.passage};
  }
  choose(g,grid,skyline,bounds,azimuth,manual,rig){
    let best=Infinity,chosen=null;
    const [dx,dz]=travel(g);
    // Search a real curb first. Only rise when an obstacle hides the
    // entire upper body. The normal camera is the final fallback.
    const lanes=manual?[0,.22,-.22,.48,-.48,1,-1,1.57,-1.57]:bearings;
    for(const lift of [observerHeight,5.75,11.5]){
      if(best<=1.5)break;
      for(const bias of lanes){
        const delta=manual?wrap(this.offset+bias):bias;
        const direction=azimuth+delta;
        const cost=.72*Math.abs(delta)+.55*Math.abs(wrap(delta-this.offset))+.138*(lift-observerHeight);
        if(cost>=best)continue;
        for(const factor of [1,.805,1.24,.62]){
          const d=clamp(this.distance*factor,29,118);
          let score=cost+Math.abs(1-factor)*1.67;
          if(score>=best)continue;
          const eye=validStreet(g.x-Math.sin(direction)*d,g.z-Math.cos(direction)*d,bounds,grid,lift);
          if(!eye)continue;
          const quality=visibility(eye,g,grid,skyline,rig,this.blocked);
          if(quality<=0)continue;
          if(quality===1)score+=1.35;
          if(!manual&&score<best)score+=futureCost(g,eye,grid,skyline,dx,dz);
          if(score<best){
            chosen={...eye,quality,delta};
            best=score;
            if(best<.0001)return chosen;
          }
        }
      }
    }
    return chosen;
  }
  frame(c,g,grid,skyline,bounds,orbit,dt,tremor,rig){
    if(!this.on)return false;
    const manual=Math.abs(wrap(orbit-this.orbit))>.00001;
    this.orbit=orbit;
    const bearing=g.yaw+Math.PI-.646+orbit;
    this.retry=Math.max(0,this.retry-dt);
    let seat=this.seat;
    if(!manual&&seat){
      const d=Math.hypot(g.x-seat.x,g.z-seat.z);
      const current=grid.ray(seat.x,.56,seat.z,0,-1,0,19,false);
      const ground=current?.d>.001 ? .56-current.d : Infinity;
      const score=visibility(seat,g,grid,skyline,rig,this.blocked);
      // Flying fragments can cross the sight line in one frame. A short
      // grace period keeps the viewpoint steady during a real impact.
      if(score<0){this.obstructed++;this.screened+=dt;}
      else this.screened=0;
      if(this.screened>=.135)this.interruptions++;
      if(d<Math.max(25,this.distance*.49)||d>this.distance*1.78+8||this.screened>=.135||
         Math.abs(ground-seat.level)>.68||score===0)seat=null;
      else seat.quality=Math.max(1,score);
    }
    if(!seat||manual){
      if(!manual&&this.retry>0)return false;
      this.screened=0;
      seat=this.choose(g,grid,skyline,bounds,bearing,manual,rig);
      if(!seat){
        this.seat=null;
        this.retry=.29;return false;
      }
      if(!manual){this.cuts++;this.elevation=null;this.tracking=null;this.fov=0;}
      this.seat=seat;this.offset=seat.delta;
    }
    const dx=g.x-seat.x,dz=g.z-seat.z,d=Math.hypot(dx,dz);
    this.elevation=this.elevation===null?seat.y:this.elevation+(seat.y-this.elevation)*(1-Math.exp(-dt*13));
    const y=clamp(this.elevation,seat.y-.54,seat.y+.68);
    const bottom=Math.atan2(g.y-y,Math.max(18,d-5)),top=Math.atan2(g.y+60-y,d);
    const pitch=(bottom+top)*.5-.045;
    this.tracking=this.tracking===null?pitch:this.tracking+(pitch-this.tracking)*(1-Math.exp(-dt*14));
    c.at=[seat.x,y+tremor*clamp(33/d,.3,1)*.48,seat.z];
    c.yaw=Math.atan2(dx,dz);
    // Project the live crown and the forward leg onto the centre plane.
    // Keep room for the HUD when the giant climbs a lip or leans into a
    // run. Only widen quickly. Closing the lens on each stride is tiring.
    const angle=([x,h,z])=>Math.atan2(h-c.at[1],Math.max(5,((x-seat.x)*dx+(z-seat.z)*dz)/d));
    const high=rig?Math.max(top,angle(rig.crown)):top;
    const low=rig?Math.min(bottom,...rig.feet.map(f=>angle(f.center))):bottom;
    const fit=clamp(Math.max(c.fov,2*Math.atan(Math.tan(clamp(high-this.tracking,0,1.38))/.826),
      2*Math.atan(Math.tan(clamp(this.tracking-low,0,1.38))/.664)),1.06,1.745);
    this.fov=fit>=this.fov?fit:fit+(this.fov-fit)*Math.exp(-dt*3.2);
    c.pitch=clamp(this.tracking+this.tilt+tremor*.008,-.69,1.34);
    c.giantFov=this.fov;
    return true;
  }
}
