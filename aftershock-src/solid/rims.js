// A compressed span has six ends. At a rough lip some of them are
// internal planes between two intact neighbours. A resting fragment
// has to touch an exterior face with room above it for its own body.
import {S} from './runs.js';
const skin=.00018;
function clear(space,p,h){
 const x=p.x,y=p.y-h,z=p.z;
 const foot=space.at(x,y+skin,z),centre=space.at(x,p.y,z);
 if(!foot&&!centre)return false;
 let best=.42,step=0,dir=-1;
 // Once the normal velocity has died out, resolve the last few
 // millimetres vertically. Two opposed risers must not shuttle a
 // clast sideways between them forever.
 if(foot&&!centre&&p.age>2.1){
  let a=foot,dy=0;
  for(let j=0;a&&j<32;j++){
   dy=a.a[4]*S+skin-y;
   if(dy>h)break;
   a=space.at(x,y+dy,z);
  }
  if(!a&&dy<=h&&!space.at(x,p.y+dy,z)){
   p.y+=dy;p.vx=p.vy=p.vz=p.rest=0;return true;
  }
 }
 // A grain caught under a lip cannot climb vertically through
 // the lip and fall into the same pocket again. It must roll out.
 for(let k=0;k<(foot?5:4);k++){
  const s=k===0?0:k===1?3:k===2?2:k===3?5:4;
  const axis=s%3,sign=s>=3?1:-1;
  let a=0,depth=0;
  // Examine complete contiguous intervals, including across one
  // or more original bricks. Step across the whole run each time.
  while(depth++<94&&Math.abs(a)<best){
   const u=axis===0?x+a:x,v=axis===1?y+a:y,w=axis===2?z+a:z;
   const q=a?space.at(u,v+skin,w):foot;
   const c=a?space.at(u,v+h,w):centre;
   if(!q&&!c){best=Math.abs(a);dir=axis;step=a;break;}
   const ref=axis===0?x:axis===2?z:y;
   let next=q?q.a[s]*S-ref-(axis===1?skin:0):a;
   if(c){
    const d=c.a[s]*S-ref-(axis===1?h:0);
    if(sign*(d-next)>0)next=d;
   }
   a=next+sign*skin;
  }
 }
 if(dir<0)return false;
 // Static friction arrests travel across a hairline gap. Driving
 // an old chip out at a minimum speed can bounce it indefinitely
 // between the two flanks of a crack narrower than its own body.
 const speed=p.age>2.1&&best<p.d*.37?0:Math.sign(step)*Math.min(.49,.056+best*3.2);
 if(dir===0){p.x+=step;p.vx=speed;}
 else if(dir===2){p.z+=step;p.vz=speed;}
 else{p.y+=step;p.vy=step>0?0:Math.min(-.12,p.vy);}
 p.rest=0;return true;
}
export function slide(space,p,h,rough){
 if(clear(space,p,h))return true;
 if(!rough||p.d<.006||p.age>4.2)return false;
 const y=p.y-h,x=p.x,z=p.z,rad=Math.min(.042,p.d*.235);
 let dx=0,dz=0,contacts=0;
 for(let j=0;j<4;j++){
  const a=j&1?1:-1,b=j&2?1:-1;
  const u=x+a*rad,v=z+b*rad;
  if(!space.at(u,y-Math.max(.001,rad*.47),v)){
   dx+=a;dz+=b;
  }else if(!space.at(u,y+Math.max(.001,rad*.64),v))contacts++;
 }
 // Look for a rolling direction on a narrow tooth. Two roughly
 // opposed bearings or a fragment wedged in a crevice can stay put.
 if(contacts>1||!(dx||dz))return false;
 const nx=Math.sign(dx),nz=Math.sign(dz),d=.002+rad*.43;
 if(space.at(x+nx*d,y+skin,z+nz*d))return false;
 p.x+=nx*d;p.z+=nz*d;
 p.vx=nx*.146;p.vz=nz*.146;p.vy=-.093;p.rest=0;return true;
}
