// Resting rigid bodies live outside the fixed field. Walkers need to
// check their actual occupied spans when picking a route or taking a step.
// Keep only a spatial index of references. Nothing is inserted back into
// the physics world. Include settling pieces below the impact threshold.
import {U,distance2} from '../../aftershock-src/solid/runs.js';
import {local} from '../../aftershock-src/solid/motion.js';
import {segmentTouches} from './contactPath.mjs';

const TILE=8,SIDE=128,PADDING=.41;
const index=v=>Math.max(0,Math.min(SIDE-1,Math.floor(v/TILE)+SIDE/2));
const levels=[.35,.62,1.05,1.48];
const sizes=[.168,.265,.265,.252];
// Moving-body contact in StreetPeople.moving takes over at 1.5 m/s.
export const MOVING_SPEED2=1.5*1.5;
const slow=b=>b.sleep||b.vx*b.vx+b.vy*b.vy+b.vz*b.vz<MOVING_SPEED2;
const origin=[0,0,0];
function canWithdraw(a,x,y,z,u,v,w){
  // A narrow overlap may appear when a body comes to rest against a
  // sleeve. Allow a step back out on the same side, never a shortcut
  // through the opposite face or a deeper step inside the obstruction.
  const dx=x-Math.max(a[0],Math.min(x,a[3]));
  const dy=y-Math.max(a[1],Math.min(y,a[4]));
  const dz=z-Math.max(a[2],Math.min(z,a[5]));
  return dx*u+dy*v+dz*w>0;
}

export function blocksPath(p,b,x,y,z){
  const scale=p.scale||1,t=b.r;
  if(Math.min(y,p.y)>b.y+b.radius||Math.max(y,p.y)+1.82*scale<b.y-b.radius)return false;
  local(b,p.x,p.y,p.z,origin);
  const dx=(x-p.x)*U,dy=(y-p.y)*U,dz=(z-p.z)*U;
  const u=t[0]*dx+t[1]*dy+t[2]*dz,v=t[3]*dx+t[4]*dy+t[5]*dz,w=t[6]*dx+t[7]*dy+t[8]*dz;
  for(let k=0;k<levels.length;k++){
    const offset=levels[k]*scale*U,r=sizes[k]*scale*U;
    const X=origin[0]*U+offset*t[1],Y=origin[1]*U+offset*t[4],Z=origin[2]*U+offset*t[7];
    if(!segmentTouches(b.bounds,X,Y,Z,u,v,w,r))continue;
    for(const a of b.runs){
      if(!segmentTouches(a,X,Y,Z,u,v,w,r))continue;
      if(distance2(a,X,Y,Z)<=r*r&&canWithdraw(a,X,Y,Z,u,v,w))continue;
      return true;
    }
  }
  return false;
}

export class StreetObstacles{
  constructor(){
    this.cells=new Array(SIDE*SIDE);this.used=[];
  }
  refresh(bodies){
    const slots=this.cells,used=this.used;
    for(const row of used)row.length=0;
    used.length=0;
    for(const b of bodies){
      if(b.kg<40||b.y-b.radius>4.3||b.y+b.radius< -18||!slow(b)||!b.runs?.length)continue;
      const r=b.radius+PADDING;
      const left=index(b.x-r),right=index(b.x+r),top=index(b.z-r),bottom=index(b.z+r);
      for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
        const row=slots[j*SIDE+i]??=[];
        if(!row.length)used.push(row);
        row.push(b);
      }
    }
  }
  blocks(p,x,y,z){
    if(!this.used.length)return false;
    const left=index(Math.min(x,p.x)),right=index(Math.max(x,p.x));
    const top=index(Math.min(z,p.z)),bottom=index(Math.max(z,p.z));
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const row=this.cells[j*SIDE+i];
      if(!row)continue;
      for(const b of row){
        const r=b.radius+PADDING;
        if(!slow(b)||b.x+r<Math.min(x,p.x)||b.x-r>Math.max(x,p.x)||
          b.z+r<Math.min(z,p.z)||b.z-r>Math.max(z,p.z))continue;
        if(blocksPath(p,b,x,y,z))return true;
      }
    }
    return false;
  }
}
