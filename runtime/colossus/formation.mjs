// Metres in the player's frame: +Z forward. A half-pitch stagger closes
// the gaps in the previous rank without putting any member on the leader.
// Do not clamp slots individually to map limits: that would pile them up.
import {clamp,ease,legMotion,makeRig} from './rig.mjs';
import {SOLE_Z} from './soleSlope.mjs';

export const RANKS=5,FILES=10,COUNT=RANKS*FILES;
export const PITCH=34,DEPTH=29,LEAD=48;
export const CENTRE=LEAD+(RANKS-1)*DEPTH*.5;
export const SLOTS=Object.freeze(Array.from({length:COUNT},(_,index)=>{
  const row=Math.floor(index/FILES),column=index%FILES;
  return Object.freeze({index,row,column,
    right:(column-(FILES-1)*.5+((row&1)?.25:-.25))*PITCH,
    back:LEAD+row*DEPTH});
}));
export function place(slot,x,z,si,co){
  return {x:x+co*slot.right-si*slot.back,z:z-si*slot.right-co*slot.back};
}

// A single animation clock and a common horizontal skeleton. Only ground
// support varies between members. Sampling at the two soles rather than at
// the leader keeps the outer ranks on the road when the leader is in a crater.
export function formation(){
  return {members:SLOTS.map(slot=>({slot,pose:null,rig:null})),marks:[]};
}
export function syncFormation(team,g,ground,dt){
  const si=Math.sin(g.yaw),co=Math.cos(g.yaw);
  const feet=[0,1].map(i=>{
    const l=legMotion(g,i),a=g.yaw+(g.hipTurn||0)+(i?.057:-.057);
    return {x:co*l.x+si*l.z+Math.sin(a)*SOLE_Z,z:co*l.z-si*l.x+Math.cos(a)*SOLE_Z,
            weight:1-.81*ease(l.y/2.8)};
  });
  const [l,r]=feet,blend=1-Math.exp(-13*dt);
  for(const m of team.members){
    const {x,z}=place(m.slot,g.x,g.z,si,co),old=m.pose;
    const ly=ground(x+l.x,z+l.z),ry=ground(x+r.x,z+r.z);
    const base=(ly*l.weight+ry*r.weight)/(l.weight+r.weight);
    const snap=!old||Math.abs(x-old.x)+Math.abs(z-old.z)>12;
    const y=snap?base:clamp(old.y+(base-old.y)*blend,base-.42,base+.54);
    const support=(target,i)=>{
      const before=snap?target:old.y+old.feet[i];
      return clamp(clamp(before+(target-before)*blend,target-.1,target+.32)-y,-7.6,7.6);
    };
    m.pose={...g,x,y,z,feet:[support(ly,0),support(ry,1)],tilts:null};
    m.rig=makeRig(m.pose);
  }
}
export function markRankStep(team,stamp,ground,contains){
  const points=[];
  for(const member of team.members){
    const [x,,z]=member.rig.feet[stamp.side].center;
    if(contains(x,z))points.push([x,ground(x,z),z,member.slot.index]);
  }
  if(team.marks.length===4)team.marks.shift();
  team.marks.push({at:stamp.at,strong:stamp.strong,run:stamp.run,points});
}
export function formationReport(team,wide){
  if(!team)return null;
  return {count:team.members.length,rows:RANKS,columns:FILES,pitch:PITCH,spacing:DEPTH,wide,
    slots:team.members.map(({pose:p,rig,slot:s})=>[s.row,s.column,p.x,p.y,p.z,p.yaw,p.phase,p.stomp,p.run,rig.crown[1]])};
}

// Perspective fit includes the leader, the rear corners and a margin for
// hands/feet. The camera orbits the formation, never the other way round.
export function wideView(c,g,aspect,orbit,tilt,zoom,kick){
  const yaw=g.yaw+orbit,pitch=clamp(tilt,-1.48,-.18);
  const si=Math.sin(yaw),co=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const centre=[g.x-Math.sin(g.yaw)*CENTRE,28+g.y*.22,g.z-Math.cos(g.yaw)*CENTRE];
  const fov=clamp(c.fov, .94,1.22),tan=Math.tan(fov*.5);
  const cr=Math.cos(orbit),sr=Math.sin(orbit);
  let d=0;
  for(const edge of [null,SLOTS[0],SLOTS[9],SLOTS[10],SLOTS[19],SLOTS[30],SLOTS[39],SLOTS[40],SLOTS[49]]){
    const u=edge?.right||0,w=CENTRE-(edge?.back||0);
    const lateral=Math.abs(cr*u-sr*w),ahead=sr*u+cr*w;
    for(const h of [-40,35]){
      const depth=cp*ahead+sp*h;
      const up=h*cp-sp*ahead;
      d=Math.max(d,(lateral+17)/(tan*aspect*.91)-depth,(Math.abs(up)+12)/(tan*.78)-depth);
    }
  }
  d=Math.max(112,d*zoom);
  c.at=[centre[0]-d*cp*si,centre[1]-d*sp+kick,centre[2]-d*cp*co];
  c.yaw=yaw;c.pitch=pitch+kick*.0009;c.giantFov=fov;
}
