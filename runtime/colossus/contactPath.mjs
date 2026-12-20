// One city step may contain either one or two native integrations. Save
// just the near-ground fast bodies before the first integration. The
// solver's prevX / prevY / prevZ describe only its last substep.
import {U,distance2} from '../../aftershock-src/solid/runs.js';
import {local} from '../../aftershock-src/solid/motion.js';

const minV2=100;
export class MotionHistory {
  constructor(moves){
    this.saved=new WeakMap();
    this.sequence=0;
    const advance=moves.step;
    const history=this;
    moves.step=function(dt,onImpact){
      history.begin(this.all);
      return advance.call(this,dt,onImpact);
    };
  }
  begin(all){
    const seq=++this.sequence;
    for(let i=0;i<all.length;i++){
      const b=all[i];
      if(b.sleep||b.kg<40||b.y-b.radius>7||b.vx*b.vx+b.vy*b.vy+b.vz*b.vz<minV2)continue;
      let last=this.saved.get(b);
      if(!last){
        last={x:0,y:0,z:0,cx:0,cy:0,cz:0,r:new Float64Array(9),seq:0};
        this.saved.set(b,last);
      }
      last.x=b.x;last.y=b.y;last.z=b.z;last.cx=b.cx;last.cy=b.cy;last.cz=b.cz;
      last.r.set(b.r);last.seq=seq;
    }
  }
  before(body){
    const last=this.saved.get(body);
    return last?.seq===this.sequence?last:null;
  }
}

// Squared distance from a finite segment to a solid span, in lattice
// units. Split at the six face crossings. Within each interval the closest
// feature is fixed, so the squared distance is a single quadratic.
// A box expanded independently in XYZ would cause false hits at corners.
const cuts=new Float64Array(8);
export function segmentTouches(a,x,y,z,dx,dy,dz,r){
  if(Math.max(x,x+dx)<a[0]-r||Math.min(x,x+dx)>a[3]+r||
     Math.max(y,y+dy)<a[1]-r||Math.min(y,y+dy)>a[4]+r||
     Math.max(z,z+dz)<a[2]-r||Math.min(z,z+dz)>a[5]+r)return false;
  const rr=r*r;
  if(distance2(a,x,y,z)<=rr||distance2(a,x+dx,y+dy,z+dz)<=rr)return true;
  let count=1;
  cuts[0]=0;
  for(let k=0;k<3;k++){
    const u=k===0?dx:k===1?dy:dz;
    if(!u)continue;
    const p=k===0?x:k===1?y:z;
    for(let i=k;i<6;i+=3){
      const t=(a[i]-p)/u;
      if(t<=0||t>=1)continue;
      let j=count++;
      while(j>0&&cuts[j-1]>t){cuts[j]=cuts[j-1];j--;}
      cuts[j]=t;
    }
  }
  cuts[count]=1;
  for(let j=0;j<count;j++){
    const lo=cuts[j],hi=cuts[j+1];
    if(lo===hi)continue;
    const mid=(lo+hi)*.5;
    let slope=0,curvature=0;
    for(let k=0;k<3;k++){
      const u=k===0?dx:k===1?dy:dz,p=k===0?x:k===1?y:z,h=p+u*mid;
      if(h>=a[k]&&h<=a[k+3])continue;
      slope+=u*(p-(h<a[k]?a[k]:a[k+3]));
      curvature+=u*u;
    }
    const t=curvature?Math.min(hi,Math.max(lo,-slope/curvature)):mid;
    if(distance2(a,x+t*dx,y+t*dy,z+t*dz)<=rr)return true;
  }
  return false;
}

// The torso, hips and head use the same contact probes as the static
// overlap check. Walkers move after this pass. Test in the component's
// local frame, leaving doorways and gaps between actual spans open.
const start=[0,0,0],end=[0,0,0];
// Also used by the articulated probes of a prone or tumbling walker.
export function probeTouches(x0,y0,z0,radius,b,previous){
  local(b,x0,y0,z0,end);
  const x=end[0]*U,y=end[1]*U,z=end[2]*U,r=radius*U;
  if(!previous){
    if(distance2(b.bounds,x,y,z)>r*r)return false;
    for(const a of b.runs)if(distance2(a,x,y,z)<=r*r)return true;
    return false;
  }
  local(previous,x0,y0,z0,start);
  const dx=start[0]*U-x,dy=start[1]*U-y,dz=start[2]*U-z;
  if(!segmentTouches(b.bounds,x,y,z,dx,dy,dz,r))return false;
  for(const a of b.runs)if(segmentTouches(a,x,y,z,dx,dy,dz,r))return true;
  return false;
}
export function crossedPerson(p,b,previous){
  for(let k=0;k<3;k++){
    const h=p.y+(k===0?.90:k===1?.32:1.47),r=k===0?.42:.36;
    if(probeTouches(p.x,h,p.z,r,b,previous))return true;
  }
  return false;
}
