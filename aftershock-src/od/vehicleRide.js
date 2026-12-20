import {bays} from './parking.js';
import {grid} from '../stage.js';
import {bucket} from '../solid/space.js';
import {S,U} from '../solid/runs.js';
// The orange coupe shares the garage's turntable and parking layout.
// Each box below is a centre and half extents in ship coordinates.
const obstacles = [];
for (const side of [-1, 1]) {
  for (const z of [43.5,53.5,63.5,73.5,83.5]) obstacles.push([15.45*side,z,.36,.36]);
  for (const z of [48.5,63.5,78.5]) obstacles.push([19.25*side,z,.72,2.24]);
  for (const [x,z] of bays) if (Math.sign(x)===side) obstacles.push([x,z,2.47,1.11,true]);
}
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const smooth = (a,b,k,dt) => a+(b-a)*(1-Math.exp(-k*dt));
const angle = a => Math.atan2(Math.sin(a),Math.cos(a));

// In ship coordinates, with a 24 cm clearance for the walker's shoulders.
// This shape exists only while the local aircraft is parked. The skids,
// rounded nose, tapered cabin and tail fan each have their own height.
export function parkedAircraftContact(x,y,z,h,hits) {
  const side=Math.abs(x),dz=z-150,low=y-44,high=low+h;
  if(high<=.026||low>=4.6)return false;
  let hit=low<.56&&side>1.02&&side<1.94&&dz> -3.01&&dz<2.56;
  if(!hit&&high>.62&&low<3.16&&dz> -4.&&dz<4.08){
    const nose=Math.min(0,dz+1.72)/2.28;
    const width=1.755-Math.max(0,dz-1.42)*.461;
    hit=side*side<width*width*(1-nose*nose);
  }
  if(!hit&&dz>3.47&&dz<7.93&&high>1.61+.149*(dz-3.47)&&low<2.8)
    hit=side<.736-.058*(dz-3.47);
  if(!hit&&dz>7.28&&dz<9.94&&side<.451&&low<4.54&&high>1.26)
    hit=dz>7.93||high>1.86;
  if(!hit)return false;
  // Let a completely blown-out section stay open. A tiny graze must
  // not remove collision from the other side of an intact aircraft.
  if(hits)for(let j=hits.length-1;j>=0;j--){
    const a=hits[j],dx=a.x-x,dz=a.z-z;
    const dy=Math.abs(a.y-y-.5*h)+.5*h;
    if(dx*dx+dy*dy+dz*dz<a.r*a.r)return false;
  }
  return true;
}

// A parked coupe can lose just one bumper. After damage, test the
// proposed footprint against surviving fixed spans inside that bay.
// Keep the original safety margin around intact panels and ignore deck
// plates below the tires. This only runs after a broad overlap.
function wreckContact(x,z,c,s,u,v,ex,ez,ox,oz,hits) {
  // Distant damage must leave the exact undamaged envelope alone.
  let nearby=false;
  for(let i=hits.length-1;i>=0;i--){
    const a=hits[i],r=Math.abs(a.r)*1.2;
    if(a.bore||Math.abs(a.x-ox)<2.47+r&&Math.abs(a.z-oz)<1.11+r&&Math.abs(a.y-5.65)<.65+r){
      nearby=true;break;
    }
  }
  // Once the archive is full, a bumper cut can predate every retained
  // record. Its fixed spans still decide whether there is a collision.
  if(!nearby&&hits.length<512)return true;
  if (!grid.parts.size) return true;
  const x0=Math.floor(Math.max(ox-2.47,x-ex-.055)),x1=Math.floor(Math.min(ox+2.47,x+ex+.055));
  const z0=Math.floor(Math.max(oz-1.11,z-ez-.045)),z1=Math.floor(Math.min(oz+1.11,z+ez+.045));
  for(let j=5;j<=6;j++)for(let k=z0;k<=z1;k++)for(let i=x0;i<=x1;i++){
    const spans=grid.table.get(bucket(i,j,k));
    if(!spans)continue;
    for(const {a} of spans){
      // A thin lip on the floor fits under the bumper.
      if(a[4]<=5.08*U||a[1]>=6.3*U)continue;
      const loX=Math.max(ox-2.415,a[0]*S),hiX=Math.min(ox+2.415,a[3]*S);
      const loZ=Math.max(oz-1.065,a[2]*S),hiZ=Math.min(oz+1.065,a[5]*S);
      if(loX>=hiX||loZ>=hiZ)continue;
      const hx=(hiX-loX)*.5+.055,hz=(hiZ-loZ)*.5+.045;
      const dx=x-(loX+hiX)*.5,dz=z-(loZ+hiZ)*.5;
      if(Math.abs(dx)>ex+hx||Math.abs(dz)>ez+hz)continue;
      if(Math.abs(c*dx-s*dz)<=1.13+u*hx+v*hz&&Math.abs(s*dx+c*dz)<=2.57+v*hx+u*hz)return true;
    }
  }
  return false;
}

function footprint(x,z,yaw) {
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.abs(c),v=Math.abs(s);
  return {x,z,c,s,u,v,ex:u*1.13+v*2.57,ez:v*1.13+u*2.57};
}
function overlap(car,obstacle,hits) {
  const {x,z,c,s,u,v,ex,ez}=car,[ox,oz,hx,hz,parked]=obstacle;
  const dx=x-ox,dz=z-oz;
  if(Math.abs(dx)>ex+hx||Math.abs(dz)>ez+hz)return -1;
  const depth=Math.min(ex+hx-Math.abs(dx),ez+hz-Math.abs(dz),
    1.13+u*hx+v*hz-Math.abs(c*dx-s*dz),2.57+v*hx+u*hz-Math.abs(s*dx+c*dz));
  if(depth>=0&&parked&&hits?.length&&!wreckContact(x,z,c,s,u,v,ex,ez,ox,oz,hits))return -1;
  return depth;
}
function clearCar(x,z,yaw,hits,r) {
  const car=footprint(x,z,yaw),{ex,ez}=car;
  if(Math.abs(x)+ex>19.7||z-ez<40.65||z+ez>86.18)return false;
  for(const obstacle of obstacles){
    const depth=overlap(car,obstacle,hits);
    if(depth<0)continue;
    // A repair can put a parked car around a driver. Deep in the bay
    // the narrow axis can stay constant while the car backs out along
    // the long axis. Break that tie by distance from this bay's centre.
    if(obstacle[4]){
      const old=overlap(footprint(r.x,r.z,r.yaw),obstacle,hits);
      const [ox,oz]=obstacle;
      if(depth<old||depth===old&&(x-ox)**2+(z-oz)**2>(r.x-ox)**2+(r.z-oz)**2)continue;
    }
    return false;
  }
  return true;
}

function drive(r,forward,right,boost,brake,h,hits) {
  const target=brake?0:forward*(forward<0?6.3:boost?19.5:12.8);
  const stopping=brake||r.speed*target<0;
  const acceleration=stopping?28:!target?8:boost?14:10;
  r.speed+=clamp(target-r.speed,-acceleration*h,acceleration*h);
  r.steer=smooth(r.steer,right,10,h);
  const steer=r.steer*(brake?.85:.68)/(1+.042*Math.abs(r.speed));
  const turn=-h*r.speed*Math.tan(steer)/2.94;
  const heading=r.yaw+turn*.5;
  const x=r.x-Math.sin(heading)*r.speed*h, z=r.z-Math.cos(heading)*r.speed*h;
  if (clearCar(x,z,r.yaw+turn,hits,r)) {
    r.x=x;r.z=z;r.yaw+=turn;
  } else if (clearCar(x,z,r.yaw,hits,r)) {
    r.x=x;r.z=z;
  } else {
    // Leave space to reverse after hitting a bumper or the shutter.
    r.speed*=-.14;
  }
  r.roll=-r.steer*Math.min(.034,Math.abs(r.speed)*.003);
  r.pitch=0;
}

// Rotor clearance over the hull, dome, palms, slide tower and uptakes.
// The pad itself must remain landable even with the rotors turning.
function airFloor(x,z,ship) {
  const side=Math.abs(x);
  const water=(ship?.sink||0)-x*(ship?.roll||0)+z*(ship?.pitch||0);
  let floor=Math.max(1.5,water+1.5);
  if (z>136 && z<167 && side<14) return Math.max(floor,44);
  if (side<36 && z>-190 && z<189) {
    floor=Math.max(floor,z< -149?34:z< -68?61:z>134?48:55);
  }
  if (z>44 && z<113 && x> -28 && x<44) floor=Math.max(floor,65);
  if (z>103 && z<=136 && side<24) floor=Math.max(floor,73);
  return floor;
}

function fly(r,forward,right,boost,lift,ship,h) {
  const thrust=forward*(forward<0?14:boost?48:29);
  r.steer=smooth(r.steer,right,5.4,h);
  r.yaw-=r.steer*h*1.27;
  const dx=-Math.sin(r.yaw),dz=-Math.cos(r.yaw);
  r.vx=smooth(r.vx,dx*thrust,2.15,h);
  r.vz=smooth(r.vz,dz*thrust,2.15,h);
  const floor=airFloor(r.x,r.z,ship);
  let safe=floor;
  // Anticipate a higher obstacle along the runway. The helicopter
  // climbs before crossing its edge, never teleporting up onto a roof.
  for (let i=1;i<=6;i++) {
    const reach=i*.32;
    safe=Math.max(safe,airFloor(r.x+r.vx*reach,r.z+r.vz*reach,ship));
  }
  if (forward && lift>=0) safe=Math.max(safe,floor+3);
  const correction=clamp((safe-r.y)*2.8,0,18);
  const vertical=correction>0?Math.max(correction,lift*16):lift*(boost?22:14);
  r.vy=smooth(r.vy,vertical,4.9,h);
  r.y=clamp(r.y+r.vy*h,floor,Math.max(150,floor));
  if (r.y<=floor && r.vy<0) r.vy=0;
  if (r.y>=150 && r.vy>0) r.vy=0;
  const x=clamp(r.x+r.vx*h,-360,360),z=clamp(r.z+r.vz*h,-390,390);
  if (r.y+.02>=airFloor(x,r.z,ship)) r.x=x;
  if (r.y+.02>=airFloor(r.x,z,ship)) r.z=z;
  r.speed=Math.hypot(r.vx,r.vz);
  r.roll=smooth(r.roll,-r.steer*Math.min(.24,.025+r.speed*.01),4,h);
  r.pitch=smooth(r.pitch,-forward*(boost?.17:.11),4,h);
}

function chase(r,c,look,dt,heli,ship) {
  // Preserve deliberate mouse glances. Re-centre on the steering
  // direction once the driver has stopped looking around.
  if (r.lastYaw!==undefined) {
    const yaw=angle(look.turn-r.lastYaw),pitch=look.tilt-r.lastPitch;
    if (Math.abs(yaw)+Math.abs(pitch)>.0001) r.glance=1.5;
    r.orbit=clamp(r.orbit+yaw,-Math.PI,Math.PI);
    r.tilt=clamp(r.tilt+pitch,heli?-.88:-.23,heli?.41:.16);
  }
  r.glance=Math.max(0,r.glance-dt);
  if (!r.glance && Math.abs(r.speed)>.2) {
    // A full look behind should not throw the camera across the deck on
    // release. Ease in from rest, cap the pan, and settle on the heading.
    r.returnAge=Math.min(.28,(r.returnAge||0)+dt);
    const phase=r.returnAge/.28, ease=phase*phase*(3-2*phase);
    const gain=1-Math.exp(-4.1*dt*ease), limit=(heli?2.66:3.14)*dt*ease;
    r.orbit-=clamp(r.orbit*gain,-limit,limit);
    r.tilt*=1-gain;
  } else r.returnAge=0;
  r.view+=angle(r.yaw-r.view)*(1-Math.exp(-dt*(heli?5.2:8.6)));
  // Look past the tail fan at takeoff. Move toward the centreline as
  // speed increases so the heading stays legible over open water.
  const shoulder=heli?.213-Math.min(.081,r.speed*.0028):0;
  const yaw=r.view+r.orbit+shoulder, u=Math.sin(yaw),v=Math.cos(yaw);
  let length=heli?16.65+Math.min(2.8,r.speed*.061):6.35+Math.abs(r.speed)*.048;
  const pitch=(heli?-.308:-.225)+r.tilt;
  const height=heli?2.45:1.2;
  if (heli) {
    // The safety envelope includes rotor clearance. Test the narrower
    // physical structures here so the camera can swing behind the tail
    // without snapping overhead as the pilot turns close to a stack.
    for (let d=1;d<length;d+=.5) {
      const x=r.x+d*u,z=r.z+d*v,side=Math.abs(x);
      const y=r.y+height-d*Math.tan(pitch);
      if ((side<17 && z>109 && z<130 && y<72) ||
          (x> -20 && x<38 && z>49 && z<107 && y<64) ||
          (side<25 && z> -133 && z< -71 && y<60) ||
          (side<30 && z> -182 && z<180 && y<45)) {
        length=Math.max(4,d-.65);break;
      }
    }
  } else {
    // Slide the boom in ahead of the garage walls and support posts.
    for (let d=.6;d<length;d+=.14) {
      const x=r.x+d*u,z=r.z+d*v;
      if (Math.abs(x)>18.28 || z<40.92 || z>85.84 ||
        (Math.abs(Math.abs(x)-15.45)<.64 && Math.abs(z-43.5-10*Math.round((z-43.5)/10))<.66)) {
        length=Math.max(.45,d-.17);break;
      }
    }
  }
  r.boom=Math.min(length,(r.boom??length)+dt*(heli?16:6));
  c.x=r.x+u*r.boom; c.z=r.z+v*r.boom;
  const target=r.y+height;
  c.y=target-r.boom*Math.tan(pitch);
  if (heli) {
    const water=(ship?.sink||0)-c.x*(ship?.roll||0)+c.z*(ship?.pitch||0);
    c.y=Math.max(c.y,target-1.8,water+1.25,r.y+8-r.boom*.45);
  } else {
    c.y=clamp(c.y,7.28,8.96);
    if (r.boom<3.5) c.y=Math.max(c.y,8.65-r.boom*.23);
  }
  look.turn=r.lastYaw=yaw;
  look.tilt=r.lastPitch=Math.atan2(target-c.y,r.boom)+(heli?.078:.087);
}

export function vehicleRide(s,r,a,p,c,look,dt,issue) {
  const heli=r.type==='heli',touch=s.touch||{};
  if (r.view===undefined) {
    r.view=r.yaw;
    r.vx=r.vy=r.vz=r.speed=r.pitch=r.roll=r.steer=0;
    r.orbit=r.tilt=r.glance=0;
  }
  const forward=a.move.forward || Number(!!a.upKey?.held)-Number(!!a.downKey?.held);
  const right=a.move.right || Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held);
  const boost=a.run.held||touch.run, up=a.jump.held||touch.jump;
  const lift=Number(!!up)-Number(!!(a.lower.held||touch.lower));
  const ship=s.status?.ship;
  dt=clamp(dt,0,.1);
  const count=Math.max(1,Math.ceil(dt*90));
  for (let i=0;i<count;i++) {
    if (heli) fly(r,forward,right,boost,lift,ship,dt/count);
    else drive(r,forward,right,boost,up,dt/count,ship?.hits);
  }
  p.x=r.x;p.y=r.y;p.z=r.z;
  chase(r,c,look,dt,heli,ship);
  s.cinema=(heli?1.032:1.13)+Math.min(.078,Math.abs(r.speed)*.003);
  s.step=s.walkSpeed=0;
}
