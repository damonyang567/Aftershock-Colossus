// Local walk mode only. Height is measured at the soles. A downward ray
// from above the eyes is ambiguous if it starts within a wall or ceiling.
import {bucket} from '../../aftershock-src/solid/space.js';
import {U,S} from '../../aftershock-src/solid/runs.js';
import {plant} from '../../aftershock-src/solid/matter.js';
import {climbOffset} from './returnWalk.mjs';
import {MAPS} from './grid.mjs';
const EYE=1.75,HEAD=1.915,RADIUS=.238,STEP=.475,ROCK_STEP=2.11;
const EPS=.00005;
const gridRadius2=(RADIUS*U)**2;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));

// Examine the local metre buckets only. The standing grid does not have
// the water film, camera effects, or the distant decorative skyline.
function spanSurvey(grid,x,z,y0,y1,read){
  const X=x*U,Z=z*U;
  for(let j=Math.floor(y0);j<=y1;j++){
    for(let i=Math.floor(x-RADIUS);i<=x+RADIUS;i++){
      for(let k=Math.floor(z-RADIUS);k<=z+RADIUS;k++){
        const row=grid.row?grid.row(i,j,k):grid.table.get(bucket(i,j,k));
        if(!row)continue;
        for(const {a} of row){
          if(a[1]*S>y1||a[4]*S<y0||plant(a[6]))continue;
          const u=X-clamp(X,a[0],a[3]),v=Z-clamp(Z,a[2],a[5]);
          if(u*u+v*v<gridRadius2&&read(a)===false)return false;
        }
      }
    }
  }
  return grid.loose?grid.loose(x,z,RADIUS,y0,y1,read):true;
}
function cross(grid,x,z,feet,onGround,vault){
  const ledge=vault?1.38:STEP;
  const reach=onGround?(feet<0?ROCK_STEP:ledge):.006;
  let floor=feet,ceiling=Infinity;
  spanSurvey(grid,x,z,feet+EPS,feet+HEAD+reach,a=>{
    const low=a[1]*S,high=a[4]*S;
    // The cut substrate has metre-scale rises at the deepest crater
    // terraces. Never grant the same climbing ability on vertical walls.
    const soil=low<.001&&high<=.195&&(a[6]===1||a[6]===2||a[6]===3||a[6]===4||a[6]===16||a[6]===20||a[6]===21);
    if(high<=feet+(soil?reach:Math.min(reach,ledge))+EPS){
      floor=Math.max(floor,high);
    }else{
      ceiling=Math.min(ceiling,low);
      if(ceiling<feet+HEAD-EPS)return false;
    }
  });
  return ceiling<floor+HEAD-EPS?null:floor;
}
function ground(grid,x,z,lower,upper){
  let h=-Infinity;
  spanSurvey(grid,x,z,lower-EPS,upper+EPS,a=>{
    const y=a[4]*S;
    if(y<=upper+EPS&&y>h)h=y;
  });
  return h;
}
function ceiling(grid,x,z,feet,dy){
  const top=feet+HEAD;
  let cap=dy;
  spanSurvey(grid,x,z,top-EPS,top+dy+EPS,a=>{
    if(a[4]*S<=top-EPS)return;
    cap=Math.min(cap,Math.max(0,a[1]*S-top));
  });
  return cap;
}
export function walkDistrict(c,grid,mx,mz,dt,jump,vault=false,map=0){
  if(!(dt>0))return;
  const oldEye=c.at[1];
  let x=c.at[0],z=c.at[2],feet=oldEye-EYE;
  const steps=Math.max(1,Math.ceil(Math.hypot(mx,mz)/.143));
  const dx=mx/steps,dz=mz/steps;
  let standing=c.vel[1]<=0&&ground(grid,x,z,feet-.051,feet+.016)>=feet-.051;
  function travel(x1,z1){
    const height=cross(grid,x1,z1,feet,standing,vault);
    if(height===null)return false;
    x=x1;z=z1;feet=height;
    return true;
  }
  // A bounded step cannot skip a thin wall. If blocked, retain the
  // tangential component on either side of the contact.
  if(mx||mz)for(let j=0;j<steps;j++){
    if(!travel(x+dx,z+dz)){
      if(dx&&dz){
        if(Math.abs(dx)>=Math.abs(dz)){travel(x+dx,z);travel(x,z+dz);}
        else {travel(x,z+dz);travel(x+dx,z);}
      }else break;
    }
    if(standing)standing=ground(grid,x,z,feet-.051,feet+.016)>=feet-.051;
  }
  let vy=c.vel[1]-24*dt;
  let rise=vy*dt,landed=false;
  if(rise>0){
    const max=ceiling(grid,x,z,feet,rise);
    if(max<rise){rise=max;vy=0;}
    feet+=rise;
  }else{
    const floor=ground(grid,x,z,feet+rise-.01,feet+.016);
    if(floor>=feet+rise-EPS){
      feet=floor;vy=jump?9.5:0;landed=true;
    }else{
      feet+=rise;
      // A ray beyond the mapped land can miss every patch. Do not put a
      // sea-level floor over excavated streets inside the city.
      const minY=feet<0&&MAPS[map]&&!MAPS[map].contains(x,z)?0:-18;
      if(feet<minY){feet=minY;vy=jump?9.5:0;landed=true;}
    }
  }
  c.at[0]=x;c.at[2]=z;c.at[1]=feet+EYE;c.vel[1]=vy;
  c.stepLift=climbOffset(c.stepLift||0,dt,c.at[1]-oldEye,landed);
}
