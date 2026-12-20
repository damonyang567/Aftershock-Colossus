import {bucket} from '../../aftershock-src/solid/space.js';
import {U} from '../../aftershock-src/solid/runs.js';
import {plant} from '../../aftershock-src/solid/matter.js';

// Walk heights are in metres. Movement and blast origins use the actual eye
// at 1.75 m. Ease only the rendered climb over the cut edges of road cells.
export function walkEye(c){
  const at=[...c.at];
  if(!c.fly&&!c.colossus&&c.stepLift)at[1]-=c.stepLift;
  return at;
}

// A 2 cm near plane loses several centimetres of depth resolution when
// looking down from 120 m. Move it out in open air, but keep all four
// screen corners inside the nearest solid-free sphere at a facade.
export function aerialNear(grid,cam){
  const [x,y,z]=cam.at;
  if(!grid?.table||y<=4||![x,y,z,cam.aspect,cam.fov].every(Number.isFinite))return .02;
  const k=Math.sqrt(1+(1+cam.aspect*cam.aspect)*Math.tan(.5*cam.fov)**2);
  const desired=Math.min(.42,.02+.004*(y-4),1.5/k);
  const r=desired*k/.84;
  let limit=r*r;
  for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
    for(let t=Math.floor(z-r);t<=z+r;t++){
      const list=grid.table.get(bucket(i,j,t));
      if(!list)continue;
      for(const {a} of list){
        const dx=Math.max(0,a[0]/U-x,x-a[3]/U);
        const dy=Math.max(0,a[1]/U-y,y-a[4]/U);
        const dz=Math.max(0,a[2]/U-z,z-a[5]/U);
        limit=Math.min(limit,dx*dx+dy*dy+dz*dz);
        if(limit<=.0004)return .02;
      }
    }
  }
  return Math.max(.02,Math.sqrt(limit)*.84/k);
}
export function climbOffset(carry,delta,rise,landed){
  // Gravity handles drops. Do not slow the initial velocity of a jump.
  const up=landed?Math.max(0,rise):0;
  const value=(carry+up)*Math.exp(-13*Math.max(0,delta));
  // Even during a series of large steps keep the lens above the new floor.
  return value<.0006?0:Math.min(.93,value);
}
const points=[[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]];
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
// Switching out of free flight should land on the chosen roof when it
// is clear. If the lens was embedded in a wall, d=0 does not establish
// a floor. Resolve a nearby landing with shoulder and head clearance.
export function flightLanding(grid,bounds,eye,yaw){
  const [x0,x1,z0,z1]=bounds;
  const x=limit(eye[0],x0+.5,x1-.5),z=limit(eye[2],z0+.5,z1-.5);
  const y=limit(eye[1]+.4,.52,145);
  const hit=grid.ray(x,y,z,0,-1,0,y+21,false);
  if(hit&&Number.isFinite(hit.d)){
    const top=hit.d>.00001?y-hit.d:hit.a?.[4]/U;
    if(top>=-17.71&&top<=y+.49&&clearBody(grid,x,top,z)&&
       !grid.ray(x,top+.015,z,0,1,0,.3,false))return [x,top+1.75,z];
  }
  const spot=humanLanding(grid,bounds,{x,z,yaw},true);
  return [spot.x,spot.y+1.75,spot.z];
}
// Query the Standing grid at most once per surrounding cubic metre. Use
// every surviving span, including glass or a wall thinner than the gap
// between the foot samples. Allow the outer foot to straddle a low curb.
export function clearBody(grid,x,y,z){
  const r=.29,X=x*U,Z=z*U,R2=(r*U)**2;
  const low=(y+.29)*U,high=(y+2.02)*U;
  for(let j=Math.floor(y+.29);j<=y+2.02;j++)
    for(let i=Math.floor(x-r);i<=x+r;i++)
      for(let k=Math.floor(z-r);k<=z+r;k++){
        const row=grid.row?grid.row(i,j,k):grid.table.get(bucket(i,j,k));
        if(!row)continue;
        for(const {a} of row){
          if(a[1]>=high||a[4]<=low||plant(a[6]))continue;
          const u=X-limit(X,a[0],a[3]),v=Z-limit(Z,a[2],a[5]);
          if(u*u+v*v<R2)return false;
        }
      }
  return true;
}
// Restore a human next to the current giant. A point can clear a slab and
// still leave one shoulder inside it. Check both feet and the body volume.
export function humanLanding(grid,bounds,g,nearby=false,eligible=null){
  const [x0,x1,z0,z1]=bounds,dx=Math.sin(g.yaw),dz=Math.cos(g.yaw);
  const ray=(x,y,z,u,v,w,d)=>grid.ray(x,y,z,u,v,w,d,false);
  let partial=null,best=-Infinity,originY=null;
  const search=nearby?[0,.32,.53,.86,1.52,2.65,4.2,6.4,9,12]:[0,.68,1.52,2.65,4.2,6.4,9,12];
  for(const d of search){
    const n=d===0?1:d<1?8:12;
    for(let j=0;j<n;j++){
      // Prefer the original spot, then the direction the player is facing.
      const angle=g.yaw+(j%2?-1:1)*Math.ceil(j/2)*Math.PI*2/n;
      const x=limit(g.x+Math.sin(angle)*d,x0+.4,x1-.4);
      const z=limit(g.z+Math.cos(angle)*d,z0+.4,z1-.4);
      const floor=ray(x,.64,z,0,-1,0,20);
      if(!floor||!Number.isFinite(floor.d)||floor.d<.001)continue;
      const y=.64-floor.d;
      // Even if a shoulder clips the edge of a wall, the centre can still
      // be in open air. Keep it as the reference for the path test, or a
      // forward-facing candidate could move a player through a thin wall.
      if(d===0)originY=y;
      if(y< -17.71||!clearBody(grid,x,y,z))continue;
      let solid=0;
      for(const [u,v] of points){
        const a=x+u,b=z+v;
        const h=ray(a,y+.32,b,0,-1,0,.72);
        if(h&&h.d>.001)solid++;
      }
      if(solid<3||ray(x,y+.055,z,0,1,0,.26))continue;
      if(d>0&&originY!==null){
        const a=x-g.x,b=y-originY,c=z-g.z,l=Math.hypot(a,b,c);
        if(l>0&&ray(g.x,originY+1.2,g.z,a/l,b/l,c/l,l))continue;
      }
      if(eligible&&!eligible(x,y,z))continue;
      const wall=ray(x,y+1.75,z,dx,0,dz,3.8);
      const low=ray(x,y+.84,z,dx,0,dz,1.06);
      const spot={x,y,z};
      if((nearby||!wall&&!low)&&solid>=4)return spot;
      const score=solid+(wall?wall.d:3.8)+(low?low.d:1.06)-.6*d;
      if(score>best){partial=spot;best=score;}
    }
  }
  if(partial||eligible)return partial;
  // Only if the entire search disk is sealed, land on its top surface.
  const x=limit(g.x,x0+.4,x1-.4),z=limit(g.z,z0+.4,z1-.4);
  const cover=ray(x,162,z,0,-1,0,183);
  return {x,y:cover&&Number.isFinite(cover.d)?162-cover.d:0,z};
}
