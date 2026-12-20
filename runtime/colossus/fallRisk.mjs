import {rayBox} from '../../aftershock-src/solid/runs.js';
import {local} from '../../aftershock-src/solid/motion.js';
import {environment} from '../../aftershock-src/solid/conditions.js';

export const LOOK_AHEAD=.8;

// Look from the pedestrian's head into a falling floor's local frame.
// Two chords approximate a short arc of relative free fall. Rotation is
// frozen for this forecast only. Damage always requires real contact.
export function overheadRisk(body,p,field,start=[0,0,0],end=[0,0,0]){
  if(body.vy>=-1.05||body.sleep)return Infinity;
  const y=p.y+1.68*p.scale;
  const step=LOOK_AHEAD*.5;
  const gravity=environment.book.gravity;
  const u=p.speed*Math.sin(p.yaw)-body.vx,w=p.speed*Math.cos(p.yaw)-body.vz;
  local(body,p.x,y,p.z,start);
  for(let j=0;j<2;j++){
    const t=(j+1)*step;
    local(body,p.x+u*t,y-body.vy*t+.5*gravity*t*t,p.z+w*t,end);
    const x=start[0],h=start[1],z=start[2];
    const a=1/((end[0]-x)||1e-12),b=1/((end[1]-h)||1e-12),c=1/((end[2]-z)||1e-12);
    if(rayBox(body.bounds,x,h,z,a,b,c,1)){
      let best=Infinity;
      for(const r of body.runs){
        const hit=rayBox(r,x,h,z,a,b,c,Math.min(1,best));
        if(hit&&hit.d<best)best=hit.d;
      }
      if(best<=1){
        const time=(j+best)*step;
        const rise=-body.vy*time+.5*gravity*time*time;
        // An intact roof in between screens the line of sight.
        if(rise>.19&&field.ray(p.x,y,p.z,0,1,0,rise-.12,false))return Infinity;
        return time;
      }
    }
    const swap=start;start=end;end=swap;
  }
  return Infinity;
}
