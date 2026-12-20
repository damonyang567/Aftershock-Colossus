// Direct contact for a person already in flight, lying down or rising.
// A standing capsule would register the air over their back and miss a
// glancing hit along the ground. Build the joints only for nearby objects.
import {PERSON_ROW,writePerson} from './peopleState.mjs';
import {samplePerson,packPose,stride} from './peoplePose.mjs';
import {probeTouches} from './contactPath.mjs';

const packet=new Float32Array(PERSON_ROW),pose=new Float32Array(stride),actor={};
const cache=new WeakMap();
// Each record specifies joint, local vertical offset and radius (metres).
// Include the two knees and the start of the lower legs separately so a
// small object can fly between them. Accessories are not contact surfaces.
const joints=[[0,.06,.237],[0,.382,.248],[1,.037,.173],
              [3,0,.144],[6,0,.144],[3,-.271,.147],[6,-.271,.147],
              [4,.015,.109],[7,.015,.109]];
export function fallenProbes(p,now){
  let state=cache.get(p);
  if(!state){
    state={record:new Float64Array(joints.length*4)};
    cache.set(p,state);
  }
  const out=state.record;
  if(state.now===now&&state.phase===p.state&&state.roll===p.roll&&state.face===p.fallYaw&&
     state.x===p.x&&state.y===p.y&&state.z===p.z&&state.bank===p.bank)return out;
  state.now=now;state.phase=p.state;state.roll=p.roll;state.face=p.fallYaw;state.bank=p.bank;
  state.x=p.x;state.y=p.y;state.z=p.z;
  writePerson(packet,0,p,now);
  samplePerson(actor,packet,0,1,now*60,true);
  actor.id=p.id;
  packPose(pose,0,actor,now);
  for(let i=0;i<joints.length;i++){
    const b=joints[i][0]*16,shift=joints[i][1];
    for(let j=0;j<3;j++)out[i*4+j]=pose[b+12+j]+shift*pose[b+4+j];
    out[i*4+3]=joints[i][2]*p.scale;
  }
  return out;
}
export function fallenHit(p,now,body,previous){
  const probes=fallenProbes(p,now);
  for(let i=0;i<probes.length;i+=4){
    if(probeTouches(probes[i],probes[i+1],probes[i+2],probes[i+3],body,previous))return true;
  }
  return false;
}
export function limbHit(probes,x,y,z,r){
  for(let i=0;i<probes.length;i+=4){
    if((x-probes[i])**2+(y-probes[i+1])**2+(z-probes[i+2])**2<=(r+probes[i+3])**2)return true;
  }
  return false;
}

// Check clearance before recovery. Sleeping rubble is not part of the
// fixed street field, but a person cannot stand through it either.
export function underRubble(p,bodies){
  for(const b of bodies){
    if(b.kg<40||b.y+b.radius<p.y+.47||b.y-b.radius>p.y+2.1||
       (b.x-p.x)**2+(b.z-p.z)**2>(b.radius+.42)**2)continue;
    for(const h of [.62,1.05,1.48]){
      if(probeTouches(p.x,p.y+h*p.scale,p.z,.249*p.scale,b))return true;
    }
  }
  return false;
}
