import {MAPS} from './grid.mjs';

// All spans here are view-only SKYLINE records. They share the geometry
// used by the external camera's height field, never the walkable world.
// Grid pitch, street widths and storey height match waterfront.mjs.
const step=32,floor=3.325;
function sequence(i,j,map){
  let state=Math.imul(i+97,70481)^Math.imul(j+53,93563)^Math.imul(map,104743);
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
export function perimeter(map){
  const plan=MAPS[map],out=[];
  const allowed=(i,j)=>{
    const x=i*step,z=j*step;
    if(Math.max(Math.abs(i),Math.abs(j))>12)return false;
    if(Math.abs(x)<=plan.width*.5+16&&Math.abs(z)<=plan.depth*.5+16)return false;
    // Keep the northern bridge, ferry, cranes and approach ramps clear.
    if(z< -plan.depth*.5-12&&Math.abs(x)<305)return false;
    return true;
  };
  function box(x,y,z,w,h,d,m){
    const x0=Math.round((x-w*.5)*80),x1=Math.round((x+w*.5)*80);
    const z0=Math.round((z-d*.5)*80),z1=Math.round((z+d*.5)*80);
    out.push([x0,Math.round(y*80),z0,x1,Math.round((y+h)*80),z1,m]);
  }
  for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
    if(!allowed(i,j))continue;
    const r=sequence(i,j,map);
    const X=i*step,Z=j*step,side=Math.sign(i),west=i<0;
    const bank=side&&!allowed(i-side,j)&&Math.abs(Z)<plan.depth/2+12;
    const south=!bank&&j>0&&!allowed(i,j-1);
    const water=bank||south;
    box(X,-3.4,Z,32,3.425,32,79);
    function tree(x,z,scale=1){
      const h=(2.16+r()*1.2)*scale,a=(1.54+r()*.51)*scale;
      box(x,.15,z,.29*scale,h,.29*scale,84);
      box(x,h,z,a*1.48,a*1.51,a*1.62,82);
      box(x+.16,h+a*.36,z-.15,2.04*a,.87*a,1.29*a,83);
      box(x-.14,h+1.27*a,z+.12,1.07*a,.65*a,1.15*a,83);
    }
    // A continuous raised quay. All of it stays on the opposite bank.
    if(water){
      const q=(u,y,v,w,h,d,m)=>bank?box(X+side*u,y,Z+v,w,h,d,m):box(X+v,y,Z+u,d,h,w,m);
      q(-14.0,.025,0,4,.16,32,80);
      q(-16.18,-3.5,0,.36,3.88,32,77);
      q(-16.2,.38,0,.48,.15,32,76);
      q(-16.21,.54,0,.18,.43,32,78);
      q(-16.21,.97,0,.22,.077,32,76);
      for(const v of [-11.4,4.6]){
        q(-16.48,-1.63,v,.41,2.24,.49,84);
        q(-15.25,.18,v,.11,3.74,.12,78);
        q(-15.25,3.92,v,.45,.42,.45,85);
      }
      const u=-13.36,v=11*(r()-.49);
      q(u,.185,v,1.74,.33,3.4,81);
      if(bank)tree(X+side*u,Z+v,.92);else tree(X+v,Z+u,.92);
    }
    const park=(water?r()<.136:r()<.10)||(bank&&west&&j===-1);
    if(park){
      box(X,.025,Z,23.58,.17,23.58,80);
      for(const v of [-1,1]){
        box(X+6.05*v,.195,Z,9.82,.095,20.36,81);
        for(const u of [-1,1])tree(X+v*(4+r()*4.4),Z+u*(4+r()*4),1.09+r()*.5);
        box(X+v*1.2,.19,Z-v*1.9,.46,.43,3,84);
      }
      continue;
    }
    const industrial=west&&j<=2&&r()<.61;
    const high=!industrial&&(!water||!west)&&r()<(west?.23:.51);
    // The glass spines sit behind the lower warehouse and apartment rows.
    const kind=(industrial?68:high?72:64)+Math.floor(r()*4);
    let floors=industrial?3+Math.floor(4*r()):high?12+Math.floor(r()*14):5+Math.floor(r()*8);
    if(water&&high)floors=Math.floor(floors*.8);
    const x=X+(r()-.5)*1.52,z=Z+(r()-.5)*1.52;
    let w=16.1+r()*4.65,d=14.6+r()*6.67;
    const h=floor*floors,split=high&&r()<.66;
    const podium=high?floor*2:floor;
    // Recessed entrance, projecting canopy and a real roofline.
    box(X,.025,Z,23.79,.15,23.79,80);
    box(x,.175,z,w-.88,podium-.175,d-.88,88);
    box(x,podium-.25,z,w+1,.27,d+1,76);
    if(water)box(x,podium-.47,z,w+.41,.17,d+.41,85);
    const breakAt=split?floor*Math.floor(floors*.69):h;
    box(x,podium,z,w,breakAt-podium,d,kind);
    if(split){
      box(x,breakAt,z,w+.41,.37,d+.41,77);
      w*=.74;d*=.83;
      box(x,breakAt+.37,z,w,h-breakAt-.37,d,kind);
    }
    box(x,h,z,w+.38,.44,d+.38,high?78:76);
    box(x,h+.44,z,w-.51,.14,d-.51,77);
    if(industrial){
      for(let n=-1;n<2;n++)box(x+w*.247*n,h+.58,z,2.17,.71,d*.79,89);
      box(x+w*.39,h+.58,z-d*.39,.98,5.51,.96,84);
      box(x+w*.39,h+5.41,z-d*.39,1,.33,1,76);
    }else{
      const top=h+.58;
      box(x,top,z,w*.42,2.29,d*.31,78);
      const vent=x+w*.285;
      box(vent,top,z+3.7,2.28,.88,1.65,76);
      if(high&&floors>=17){
        box(x,top+2.29,z,w*.38,.22,d*.29,86);
        if(r()<.56){
          const height=5.4+8*r();
          box(x,top+2.51,z,.34,height,.34,78);
          box(x,top+2.51+height,z,.54,.58,.54,87);
        }
      }
    }
  }
  return out;
}
