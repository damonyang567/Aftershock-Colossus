import {gateRay} from './gardenCollision.js';
import {shipMaterial} from './hull.js';
import {Space,bucket} from '../solid/space.js';
import {U,S,decodeRun} from '../solid/runs.js';
import {plant} from '../solid/matter.js';
import {bedRay} from '../solid/cover.js';
import {marinaOpen,openSea} from '../od/stops.js';

// Coordinates are feet, in the same frame as mover.walk. In particular the
// ship stays level in this frame and it is the ocean that moves.
function poolLevel(q,x,y,z){
 if(!(y>41&&Math.hypot(Math.max(0,Math.abs(x-2)-7.1),Math.max(0,Math.abs(z-3.5)-18.6))<3.9))return -Infinity;
 const age=Math.max(0,(q?.breach??-1)-.12);
 return 45.25-1.21*(1-Math.exp(-age*.63));
}
function shipWater(q,x,y,z,grid){
 const sea=(q?.sink||0)-(q?.roll||0)*x+(q?.pitch||0)*z;
 const outside=openSea(x,y,z);
 let level=outside||marinaOpen(x,z,sea,grid)?sea:-Infinity;
 if(!outside&&q?.flood>0)level=Math.max(level,-12,sea-12*(1-q.flood));
 if(x>4&&x<29&&z> -85&&z< -50&&q?.lounge>=0)
  level=Math.max(level,Math.min(sea,-4+(q.loungeDepth??q.lounge*.44)));
 return Math.max(level,poolLevel(q,x,y,z));
}

// Transform the attack parallelogram to the moving part's local space.
// A separating plane is normal to a face of either shape or to a pair
// of edges, one from each shape. Work in doubled grid units.
export function openSteel(parts,v,p,x,y,z,X,Y,Z,h,prepare){
 const dx=X-x,dy=Y-y,dz=Z-z;
 const cx=x+.5*dx,cy=y+.5*(dy+h),cz=z+.5*dz;
 const reach=.5*Math.sqrt(dx*dx+(Math.abs(dy)+h)**2+dz*dz)+.0001;
 for(const b of parts.values()){
  const k=b.id*4;
  if((cx-v[k])**2+(cy-v[k+1])**2+(cz-v[k+2])**2>(v[k+3]+reach)**2)continue;
  if(!partContact(b,p,cx,cy,cz,dx,dy,dz,h,prepare))continue;
  // Navigation sweeps from .345 m up, with .21 m of lead beyond a
  // stride of at most .19 m. Rubble can settle around a planted foot.
  // Only back out of that same low piece into clear space, up to the
  // mover's .66 m rubble limit. Never waive a second piece or a swipe.
  if(h!==1.475||dy!==0||!(dx||dz)||dx*dx+dz*dz>.160001||
     !partContact(b,p,x,cy,z,0,0,0,h,prepare)||
     partContact(b,p,X,cy,Z,0,0,0,h,prepare)||
     partContact(b,p,cx,cy+.315/2,cz,dx,0,dz,h-.315,prepare))return false;
 }
 return true;
}
function partContact(b,p,cx,cy,cz,dx,dy,dz,h,prepare){
 const j=b.id*16,l=cx-p[j+12],m=cy-p[j+13],n=cz-p[j+14];
 const dot=(i,u,w,t)=>U*(p[j+i]*u+p[j+i+1]*w+p[j+i+2]*t);
 const a=2*dot(0,l,m,n),c=2*dot(4,l,m,n),d=2*dot(8,l,m,n);
 const u=dot(0,dx,dy,dz),w=dot(4,dx,dy,dz),t=dot(8,dx,dy,dz);
 const r=U*h*p[j+1],s=U*h*p[j+5],q=U*h*p[j+9];
 const A=Math.abs(u)+Math.abs(r),B=Math.abs(w)+Math.abs(s),C=Math.abs(t)+Math.abs(q);
 function covers(e){
  const ax=a-e[0]-e[3],ay=c-e[1]-e[4],az=d-e[2]-e[5];
  const ex=e[3]-e[0],ey=e[4]-e[1],ez=e[5]-e[2];
  if(Math.abs(ax)>A+ex||Math.abs(ay)>B+ey||Math.abs(az)>C+ez||plant(e[6]))return false;
  // The strip normal also gives the six edge projections in pairs.
  // Reuse them instead of projecting both strip edges seven times.
  const nx=w*q-t*s,ny=t*r-u*q,nz=u*s-w*r;
  const i=Math.abs(nx),j=Math.abs(ny),k=Math.abs(nz);
  return Math.abs(ax*nx+ay*ny+az*nz)<=ex*i+ey*j+ez*k+1e-9&&
   Math.abs(ay*t-az*w)<=ey*Math.abs(t)+ez*Math.abs(w)+i+1e-9&&
   Math.abs(az*u-ax*t)<=ez*Math.abs(u)+ex*Math.abs(t)+j+1e-9&&
   Math.abs(ax*w-ay*u)<=ex*Math.abs(w)+ey*Math.abs(u)+k+1e-9&&
   Math.abs(ay*q-az*s)<=ey*Math.abs(q)+ez*Math.abs(s)+i+1e-9&&
   Math.abs(az*r-ax*q)<=ez*Math.abs(r)+ex*Math.abs(q)+j+1e-9&&
   Math.abs(ax*s-ay*r)<=ex*Math.abs(s)+ey*Math.abs(r)+k+1e-9;
 }
 const index=b.index||prepare?.(b);
 if(index?.table){
  for(let i=Math.floor((a-A)/(2*U));i<=(a+A)/(2*U);i++)
   for(let f=Math.floor((c-B)/(2*U));f<=(c+B)/(2*U);f++)
    for(let g=Math.floor((d-C)/(2*U));g<=(d+C)/(2*U);g++){
     const list=index.table.get(bucket(i,f,g));
     if(list)for(const entry of list)if(covers(entry.a))return true;
    }
 }else if(b.runs){
  for(const e of b.runs)if(covers(e))return true;
 }else for(let i=0;i<b.raw.length;i+=4)if(covers(decodeRun(b.raw,i)))return true;
 return false;
}

// A survivor can balance on the corner of a detached plate even
// when the vertical ray misses it. Match the mover's bottom sphere
// at its 6 mm floor probe. A grazing wall cannot carry the player.
export function onPlate(parts,v,p,x,y,z,prepare,resting=false){
 const r=.238;
 y+=r-.006;
 for(const b of parts.values()){
  const k=b.id*4,R=v[k+3];
  if(!(R>=.091)||(x-v[k])**2+(y-v[k+1])**2+(z-v[k+2])**2>(R+r)**2)continue;
  const j=k*4,a=x-p[j+12],c=y-p[j+13],d=z-p[j+14];
  const X=a*p[j]+c*p[j+1]+d*p[j+2],Y=a*p[j+4]+c*p[j+5]+d*p[j+6],Z=a*p[j+8]+c*p[j+9]+d*p[j+10];
  function bears(m){
   const dx=X-Math.max(m[0]*S,Math.min(X,m[3]*S));
   const dy=Y-Math.max(m[1]*S,Math.min(Y,m[4]*S));
   const dz=Z-Math.max(m[2]*S,Math.min(Z,m[5]*S));
   if(dx*dx+dy*dy+dz*dz>=r*r||plant(m[6]))return false;
   const up=dx*p[j+1]+dy*p[j+5]+dz*p[j+9];
   if(up>.56*r)return true;
   // A shallow corner can stop a fall without carrying the survivor
   // along with it. Require actual clearance at the reported feet and
   // upward contact at the lowered probe, never a side or embedded hit.
   if(!resting||up<=0)return false;
   const a=X+.006*p[j+1],c=Y+.006*p[j+5],d=Z+.006*p[j+9];
   const u=Math.max(m[0]*S-a,a-m[3]*S,0),v=Math.max(m[1]*S-c,c-m[4]*S,0),w=Math.max(m[2]*S-d,d-m[5]*S,0);
   return u*u+v*v+w*w>=(r-.00001)**2;
  }
  const index=b.index||prepare?.(b);
  if(index?.table){
   for(let i=Math.floor(X-r);i<=X+r;i++)for(let f=Math.floor(Y-r);f<=Y+r;f++)
    for(let g=Math.floor(Z-r);g<=Z+r;g++){
     const list=index.table.get(bucket(i,f,g));
     if(list)for(const entry of list)if(bears(entry.a))return true;
    }
  }else if(b.runs){
   for(const m of b.runs)if(bears(m))return true;
  }else for(let i=0;i<b.raw.length;i+=4)if(bears(decodeRun(b.raw,i)))return true;
 }
 return false;
}

// A crater can leave a thousand spans in one metre. For crowded buckets
// keep the highest spans first, with a short list per 5 x 5 lattice cells.
// Keep the shared bucket in its original order for tied shot rays.
const patches=new WeakMap();
const crowded=32;
function strips(grid,list,i,k){
 let rows=patches.get(list);
 // Standing.forgetMetres discards edited lists wholesale. A live Space
 // mutates lists in place, so also check its column stamp or revision.
 if(rows&&(rows.revision===grid.revision||grid.forgetMetres))return rows;
 const stamp=grid.edits?grid.surfaceStamp(i+.5,k+.5,0):-1;
 if(rows&&stamp>=0&&rows.stamp===stamp){rows.revision=grid.revision;return rows;}
 rows=new Array(256);rows.stamp=stamp;rows.revision=grid.revision;
 rows.high=new Float32Array(16).fill(-Infinity);
 const sorted=rows.byTop=list.slice().sort((a,b)=>b.a[4]-a.a[4]);
 for(let n=0;n<sorted.length;n++){
  const a=sorted[n].a;if(plant(a[6]))continue;
  const x0=Math.max(0,Math.floor((a[0]-i*U)/5)),x1=Math.min(15,Math.ceil((a[3]-i*U)/5)-1);
  const z0=Math.max(0,Math.floor((a[2]-k*U)/5)),z1=Math.min(15,Math.ceil((a[5]-k*U)/5)-1);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const q=(x>>2)+(z>>2)*4;
   if(rows.high[q]<a[4])rows.high[q]=a[4];
   (rows[x+16*z]??=[]).push(sorted[n]);
  }
 }
 patches.set(list,rows);
 return rows;
}
// A vertical foot probe needs only the highest solid top in one column.
// Return undefined for a possible narrow gap and null for a wall or
// a missing metre that cannot have two banks within a foot's width.
function down(grid,x,y,z){
 const hit=grid.ray(x,y+.345,z,0,-1,0,.795,false);
 return hit?hit.ny===1?hit.a:null:undefined;
}
function tread(grid,x,y,z){
 const i=Math.floor(x),k=Math.floor(z),top=y+.345,bottom=top-.795;
 let nearby=false;
 for(let j=Math.floor(top);j>=Math.floor(bottom);j--){
  let list=grid.table.get(bucket(i,j,k));
  if(!list||top-list.hi*S>=.795||list.lo*S>top)continue;
  const dense=list.length>crowded;
  if(dense){
   // A .225 m gap cannot span an empty .25 m square. At least
   // one of the two lips must be in the foot's own quarter metre.
   const rows=strips(grid,list,i,k);
   const high=rows.high[(Math.floor(x*4)&3)+(Math.floor(z*4)&3)*4]*S;
   if(top-high>=.795)continue;
   if(high>=y-.315)nearby=true;
   // Near an exact tile boundary use the ordinary ray's tie rules.
   const u=x*16,v=z*16;
   if(Math.abs(u-Math.round(u))<1e-9||Math.abs(v-Math.round(v))<1e-9)return down(grid,x,y,z);
   list=rows[(Math.floor(u)&15)+(Math.floor(v)&15)*16];
   if(!list)continue;
  }
  let best;
  for(let n=0;n<list.length;n++){
   const a=list[n].a;
   const d=top-a[4]*S;
   if(d>=.795){if(dense)break;continue;}
   if(a[1]*S>top||plant(a[6]))continue;
   if(a[4]*S>=y-.315)nearby=true;
   // Match rayBox's parallel-axis convention at an exact lattice edge.
   const t=Math.max(0,d);
   const enter=Math.max(a[0]*S-x,a[2]*S-z)*1e12;
   if(enter>=.795||(a[3]*S-x)*1e12<t||(a[5]*S-z)*1e12<t)continue;
   if(enter>t||d<=0)return down(grid,x,y,z);
   if(dense)return a;
   if(!best||a[4]>best[4])best=a;
  }
  if(best)return best;
 }
 if(!nearby)return null;
}
// A cut through the threshold can expose a void or a deep lower layer
// beneath the centre of a planted foot. Require real banks on opposite
// sides within the .24 m footprint, at most one ordinary riser apart.
// Limit the gap itself too, so the middle of a wide hole can't become
// an isolated walkable spot. Never extend a lone ledge or a spawn pad.
const toe=.225;
function across(grid,x,y,z,axis){
 // Use the nearest edges, not two offset rays that can skip over a
 // surviving strip of tread and test the stairs above and below it.
 const u=axis?z:x,v=axis?x:z,k=Math.floor(v),cross=2-axis;
 const low=(y-.315)*U,high=(y+.315)*U;
 let left=-Infinity,right=Infinity,l=0,r=0;
 for(let i=Math.floor(u-toe-1e-10);i<=u+toe+1e-10;i++)for(let j=Math.floor(y-.316);j<=y+.315;j++){
  const list=grid.table.get(axis?bucket(k,j,i):bucket(i,j,k));
  if(!list||list.hi<low||list.lo>=high)continue;
  const rows=list.length>crowded?strips(grid,list,axis?k:i,axis?i:k):null;
  const from=rows?Math.max(0,Math.floor((u-toe-i-1e-10)*16)):0;
  const to=rows?Math.min(15,Math.floor((u+toe-i+1e-10)*16)):0;
  const other=Math.floor(v*16)&15;
  for(let t=from;t<=to;t++){
   const row=rows?rows[axis?other+t*16:t+other*16]:list;
   if(!row)continue;
   for(let n=0;n<row.length;n++){
    const a=row[n].a,h=a[4];
    if(h<low){if(rows)break;continue;}
    if(h>high||v<a[cross]*S||v>=a[cross+3]*S||plant(a[6]))continue;
    const before=a[axis+3],after=a[axis];
    // A stride can end a rounding error short of the cut face.
    if(before*S<=u+1e-10&&(before>left||before===left&&h>l)){left=before;l=h;}
    if(after*S>=u-1e-10&&(after<right||after===right&&h>r)){right=after;r=h;}
   }
  }
 }
 if(right-left>toe*U){
  // On short stairs the player's rounded foot can touch the next
  // tread while the centre is still above a cut in the previous one.
  // Only propose that lower tread if the toe really bears weight.
  // The landing check below must still find both banks at that height.
  const d=u-left*S,e=right*S-u,h=(d<e?l:r)*S;
  if(Math.min(d,e)>toe||h>=y-.003)return null;
  const lead=d<e?-.2674:.2674;
  const next=grid.at(axis?x:x+lead,y-.003,axis?z+lead:z)?.a;
  return next&&Math.abs(next[4]*S-y)<.003?h:null;
 }
 if(Math.abs(l-r)>.315*U)return null;
 // A level sill or one step connected to the planted foot. Two
 // unrelated slivers on a crater wall must not become a staircase.
 if(l!==r&&Math.abs(l*S-y)>=.003&&Math.abs(r*S-y)>=.003)return null;
 return Math.max(l,r)*S;
}
export class Terrain{
 constructor(grid,map,ship=null,aim=null){
  this.grid=grid;this.map=map;this.ship=ship;this.aim=aim;
 }
 // The pool supports a survivor swimming or wading on the submerged
 // stairs, but never a zombie, station or spawn. Keep the dry-floor
 // cutoff in sync with floor() and allow rounded feet on the basin.
 inPool(p){
  return this.map===5&&p.y>=42.799&&p.y<poolLevel(this.ship?.(),p.x,p.y,p.z)-.36;
 }
 trace(x,y,z,dx,dy,dz,range){
  const len=Math.hypot(dx,dy,dz);
  if(!(range>0&&len>0&&Number.isFinite(x+y+z+range+len)))return null;
  dx/=len;dy/=len;dz/=len;
  // Production uses the same nearest hit as the reticle, including loose
  // rigid bodies and the settled rubble bed. Space alone also runs headless.
  const hit=this.aim?this.aim(x,y,z,dx,dy,dz,range):this.grid.ray(x,y,z,dx,dy,dz,range,true);
  const leaf=gateRay(this,x,y,z,dx,dy,dz,hit?Math.min(hit.d,range):range);
  if(leaf)return leaf;
  if(!hit)return null;
  const d=hit.d,dynamic=!!(hit.body||hit.bed||hit.id!==undefined);
  x+=dx*d;y+=dy*d;z+=dz*d;
  const mat=this.map===5&&!dynamic?shipMaterial(hit.m,x,y,z):hit.m;
  return {x,y,z,distance:d,mat,dynamic,nx:hit.nx,ny:hit.ny,nz:hit.nz};
 }
 // A close swing occupies the whole strip between its two sight
 // rays. For each fixed span clip its horizontal footprint to the
 // segment, then compare heights only over that part of the reach.
 clearBand(x,y,z,X,Y,Z,height){
  const table=this.grid?.table;
  if(!table)return true;
  const dx=X-x,dy=Y-y,dz=Z-z;
  // This query is only for short swipes, never a long-range aim.
  if(!(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<=3.01&&height>=0&&height<=.3&&
      Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<=410))return false;
  const lo=Math.min(y,Y),hi=Math.max(y,Y)+height;
  const ix=1/(dx||1e-12),iz=1/(dz||1e-12);
  for(let i=Math.floor(Math.min(x,X));i<=Math.max(x,X);i++){
   for(let k=Math.floor(Math.min(z,Z));k<=Math.max(z,Z);k++){
    for(let j=Math.floor(lo);j<=hi;j++){
     const list=table.get(bucket(i,j,k));
     if(!list||list.hi<=lo*U||list.lo>=hi*U)continue;
     for(let n=0;n<list.length;n++){
      const a=list[n].a;
      if(a[4]<=lo*U||a[1]>=hi*U||plant(a[6]))continue;
      const l=(a[0]*S-x)*ix,r=(a[3]*S-x)*ix,b=(a[2]*S-z)*iz,t=(a[5]*S-z)*iz;
      const start=Math.max(0,Math.min(l,r),Math.min(b,t)),end=Math.min(1,Math.max(l,r),Math.max(b,t));
      if(start>end)continue;
      const y0=y+dy*start,y1=y+dy*end;
      if(a[1]*S<Math.max(y0,y1)+height&&a[4]*S>Math.min(y0,y1))return false;
     }
    }
   }
  }
  return this.clearLoose(x,y,z,X,Y,Z,height);
 }
 // Moving steel and settled debris leave the fixed lattice. A shove
 // and a swing must both stop even if the waist ray passes a thin lip.
 clearLoose(x,y,z,X,Y,Z,height){
  if(this.deposits?.last?.length&&bedRay(this.deposits,x,y,z,X-x,Y-y,Z-z,1,height))return false;
  return !this.steel||this.steel(x,y,z,X,Y,Z,height);
 }
 clear(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const d=Math.hypot(dx,dy,dz);
  if(!Number.isFinite(d)||this.trace(a.x,a.y+1.06,a.z,dx,dy,dz,d))return false;
  // A bullet-sized bore can admit another bullet. A close swipe needs
  // enough of the opening for the forearm to pass as well.
  if(d>2||!Number.isInteger(a.kind))return true;
  if(this.trace(a.x,a.y+1.31,a.z,dx,dy,dz,d)||
     !this.clearBand(a.x,a.y+1.06,a.z,b.x,b.y+1.06,b.z,.25))return false;
  if(this.aim&&this.hasLoose?.()!==false){
   for(let i=1;i<5;i++)if(this.trace(a.x,a.y+1.06+i*.05,a.z,dx,dy,dz,d))return false;
  }
  return true;
 }
 // Query only metres touched by the body. The underlying grid stores actual
 // cut spans in 12.5 mm units. A central ray by itself would let a shoulder
 // pass through a door jamb or a diagonal clip through the corner of a wall.
 room(x,y,z,r,margin){
  const grid=this.grid,X=x*U,Z=z*U,R=r*r*U*U,low=(y+margin)*U,high=(y+1.82)*U;
  if(grid.ceiling&&grid.above?.(x-r,y+margin,z-r,x+r,z+r))return true;
  // Each slot covers exactly one column and one vertical interval.
  // Thousands of small remaining trim spans may share the same metre.
  // A complete miss can bound their union. A later shoulder outside that
  // bound is clear; a shoulder inside still checks the exact live spans.
  const base=Math.floor(y+margin),cache=this.gaps?.bounds?this.gaps:(this.gaps={
   keys:new Int32Array(256),low:new Float64Array(256),high:new Float64Array(256),
   bounds:new Float64Array(4*256)
  });
  if(cache.revision!==grid.revision||cache.grid!==grid){
   cache.keys.fill(0);cache.revision=grid.revision;cache.grid=grid;
  }
  const bounds=cache.bounds;
  for(let i=Math.floor(x-r);i<=x+r;i++)for(let k=Math.floor(z-r);k<=z+r;k++){
   const key=bucket(i,base,k),slot=Math.imul(key,2654435761)>>>24,at=slot*4;
   const known=cache.keys[slot]===key&&cache.low[slot]===low&&cache.high[slot]===high;
   if(known){
    if(bounds[at]===Infinity)continue;
    const dx=Math.max(bounds[at]-X,X-bounds[at+2],0),dz=Math.max(bounds[at+1]-Z,Z-bounds[at+3],0);
    if(dx*dx+dz*dz>=R)continue;
   }
   let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
   for(let j=base;j<=y+1.82;j++){
    let list=grid.table.get(bucket(i,j,k));
    if(!list||list.hi<=low||list.lo>=high)continue;
    // Reuse a foot index if present. Skim untouched overhead stock
    // directly without constructing a second index for ceilings.
    const dense=list.length>crowded&&patches.has(list);
    if(dense)list=strips(grid,list,i,k).byTop;
    for(let n=0;n<list.length;n++){
     const a=list[n].a;
     if(a[4]<=low){if(dense)break;continue;}
     if(a[1]>=high||plant(a[6]))continue;
     const dx=Math.max(a[0]-X,X-a[3],0),dz=Math.max(a[2]-Z,Z-a[5],0);
     if(dx*dx+dz*dz<R)return false;
     if(!known){
      x0=Math.min(x0,a[0]);x1=Math.max(x1,a[3]);
      z0=Math.min(z0,a[2]);z1=Math.max(z1,a[5]);
     }
    }
   }
   if(!known&&grid.revision!==undefined){
    cache.keys[slot]=key;cache.low[slot]=low;cache.high[slot]=high;
    bounds[at]=x0;bounds[at+1]=z0;bounds[at+2]=x1;bounds[at+3]=z1;
   }
  }
  return true;
 }
 floor(x,y,z,spawn=false){
  if(!Number.isFinite(x+y+z)||Math.abs(x)>310||Math.abs(z)>365||y< -24||y>145)return null;
  const grid=this.grid;
  // Ship water, custom ray providers and spawn clearance stay live.
  if(spawn||this.map!==2&&this.map!==101||grid.ray!==Space.prototype.ray||grid.revision==null)
   return this.ground(x,y,z,spawn,false);
  // The previous step's destination is the next step's support check.
  // Reuse only fixed ground at identical coordinates. A cut, repair or
  // replacement grid invalidates both clear and blocked answers at once.
  // A wave can expand 16 nodes per walker, with up to eight midpoints
  // and eight destinations each. Keep one bounded table for the wave.
  const cache=this.samples||(this.samples=new Float64Array(4*8192));
  if(this.sampleGrid!==grid||this.sampleRevision!==grid.revision){
   cache.fill(Infinity);this.sampleGrid=grid;this.sampleRevision=grid.revision;
  }
  const key=Math.floor(U*x)+Math.floor(U*z)*113+Math.floor(U*y)*1013;
  const i=(Math.imul(key,2654435761)>>>19)*4;
  if(cache[i]===x&&cache[i+1]===y&&cache[i+2]===z)return cache[i+3]===Infinity?null:cache[i+3];
  const level=this.ground(x,y,z,false,true);
  // A queue keeps testing the same blocked corner from either side.
  // A clear stride may use a free slot but shouldn't evict that miss.
  if(level!==null&&cache[i+3]===Infinity&&cache[i]!==Infinity)return level;
  cache[i]=x;cache[i+1]=y;cache[i+2]=z;cache[i+3]=level??Infinity;
  return level;
 }
 ground(x,y,z,spawn,walking){
  const a=walking?tread(this.grid,x,y,z):down(this.grid,x,y,z);
  if(a===null)return null;
  let level=a?a[4]*S:null;
  if(walking&&(level===null||level<y-.315)){
   // A failed landing along one edge must not hide a sound crossing
   // at right angles. Reacquire the same support from the new height.
   for(let axis=0;axis<=2;axis+=2){
    const bank=across(this.grid,x,y,z,axis);
    if(bank===null||level!==null&&bank-level<=.315)continue;
    if(bank!==y){
     const below=tread(this.grid,x,bank,z);
     if(below===null||below&&below[4]*S>=bank-.315||across(this.grid,x,bank,z,axis)!==bank)continue;
    }
    level=bank;break;
   }
  }
  if(level===null)return null;
  if(this.map===5&&level<shipWater(this.ship?.(),x,level,z,this.grid)-.36)return null;
  if(!this.room(x,level,z,spawn ? .35 : .24,spawn ? .035 : .34))return null;
  // Standing spots require support past the centre of the foot too.
  if(spawn){
   for(let i=0;i<4;i++){
    const u=i<2?(i?-.23:.23):0,w=i>=2?(i===2?-.23:.23):0;
    const side=this.grid.ray(x+u,level+.06,z+w,0,-1,0,.18,false);
    if(!side||side.ny!==1)return null;
   }
   if(this.aim&&this.aim(x,level+.035,z,0,1,0,1.8))return null;
  }
  return level;
 }
 supported(p){return this.floor(p.x,p.y,p.z)!==null;}
}
