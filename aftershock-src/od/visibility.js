import {hullCapacity} from '../outbreak/hull.js';
// Drawing indices only. Nothing here modifies the physical ship, the order
// of triangles within a surface, or its lighting and damage coordinates.
import {piercedFloor,faceRevision} from './cutFaces.js';
import {sameBore,envelope} from './sections.js';
import {draws,batchRoom,inRooms,madeOf} from './sorting.js';
export const local=true;
// A list of batches for each draw of the ship, one behind another, and
// how many triangles each draws.
export const visibleBatches=new Uint32Array(draws*batchRoom);
export const drawn=new Uint32Array(draws);
const maxRuns=batchRoom,listed=new Uint32Array(draws),sorts=new Uint8Array(maxRuns);
const boxes=new Float32Array((maxRuns+(maxRuns>>3))*6);
const tags=new Uint32Array(maxRuns+(maxRuns>>3));
const planes=new Float64Array(20),corner=new Uint8Array(20);
let total=0,runs=0,lastMask=0,lastMade=0,whole=true;
// Only collect from cached planes after this version has prepared the axes.
// A direct draw, or a live save over an older draw list, has no such cache.
let lastHidden=-1;
let x0=Infinity,y0=0,z0=0,yaw0=0,tilt0=0,roll0=0,fov0=0,aspect0=0;
const burst=(1<<9)|(15<<23),scattered=burst|(1<<4)|(1<<16)|(3<<27);
const spinners=(1<<8)|(1<<21),vehicles=31<<10;
const walls=[],picks=new Int32Array(12),weight=new Float64Array(12);
const eye=new Float64Array(3),forward=new Float64Array(3);
const cones=new Float64Array(picks.length*12);
// Integer box offsets and eye side, indexed at the same stride as cones.
const axes=new Uint8Array(cones.length);
let chosen=0,panels=0;

// Only use intact axis-aligned rectangles actually found in the opaque
// mesh. Require two triangles with the same diagonal and opposite corners.
function wall(data,j,axis,pairs){
 const u=(axis+1)%3,v=(axis+2)%3;
 const x=data[j+u],y=data[j+v],X=data[j+4+u],Y=data[j+4+v],s=data[j+8+u],t=data[j+8+v];
 const l=Math.min(x,X,s),r=Math.max(x,X,s),b=Math.min(y,Y,t),h=Math.max(y,Y,t);
 if(r-l<3||h-b<3||(r-l)*(h-b)<76)return;
 if(x!==l&&x!==r||X!==l&&X!==r||s!==l&&s!==r||
    y!==b&&y!==h||Y!==b&&Y!==h||t!==b&&t!==h)return;
 const shape=(1<<((x===r?1:0)+(y===h?2:0)))|(1<<((X===r?1:0)+(Y===h?2:0)))|(1<<((s===r?1:0)+(t===h?2:0)));
 if(shape!==7&&shape!==11&&shape!==13&&shape!==14)return;
 const a=data[j+axis],key=axis+','+a+','+l+','+r+','+b+','+h;
 const old=pairs.get(key)||0;
 if(old===-1)return;
 const opposite=shape===7?14:shape===14?7:shape===11?13:11;
 if(old&(1<<opposite)){
  walls.push({axis,u,v,a,l,r,b,h,broken:0,cover:null});
  pairs.set(key,-1);
 }else pairs.set(key,old|(1<<shape));
}
// Coplanar floor panels can jointly hide a complete draw batch.
// Grow only across an edge covered for its full length. Test the
// exact mesh coordinates first, then inset the final silhouette.
function floorCovers(){
 panels=walls.length;
 const rows=new Map();
 for(const w of walls)if(w.axis===1){
  if(!rows.has(w.a))rows.set(w.a,[]);
  rows.get(w.a).push({...w,panel:w});
 }
 for(const level of rows.values()){
  let changed=true;
  while(changed){
   changed=false;
   for(const p of level)for(const q of level){
    if(p===q||q.l>p.r||q.r<p.l||q.b>p.h||q.h<p.b)continue;
    if(q.l<=p.l&&q.r>=p.r&&(q.b<p.b||q.h>p.h)){
     p.b=Math.min(p.b,q.b);p.h=Math.max(p.h,q.h);changed=true;
    }else if(q.b<=p.b&&q.h>=p.h&&(q.l<p.l||q.r>p.r)){
     p.l=Math.min(p.l,q.l);p.r=Math.max(p.r,q.r);changed=true;
    }
   }
  }
  // Keep the original score and the original fallback after a hole.
  // The added bounds share the full damage and replay checks below.
  for(const p of level){
   const w=p.panel;
   if(w.l===p.l&&w.r===p.r&&w.b===p.b&&w.h===p.h)continue;
   w.cover=p;p.panel=null;walls.push(p);
  }
 }
 for(const w of walls){w.l+=.045;w.r-=.045;w.b+=.045;w.h-=.045;}
}
function findWalls(data,bits,n){
 const pairs=new Map();
 // The large-face pass leads the stream. Restrict the optional blocker
 // search to this prefix. Missing a blocker only means drawing more.
 const end=Math.min(n,32768)*12;
 for(let j=0;j<end;j+=12){
  if(bits[j+3]&0x1f0000)continue;
  if(data[j+1]===data[j+5]&&data[j+1]===data[j+9])wall(data,j,1,pairs);
  else if(data[j]===data[j+4]&&data[j]===data[j+8])wall(data,j,0,pairs);
  else if(data[j+2]===data[j+6]&&data[j+2]===data[j+10])wall(data,j,2,pairs);
 }
}
export function makeBatches(data,n){
 total=n;runs=Math.ceil(n/32);whole=true;x0=Infinity;walls.length=0;known=0;seenFaces=-1;
 if(runs>maxRuns){runs=0;return;}
 const bits=new Uint32Array(data.buffer,data.byteOffset,n*12);
 findWalls(data,bits,n);floorCovers();

 for(let i=0;i<runs;i++){
  const start=i*384,end=Math.min(start+384,n*12),k=i*6;
  let loX=Infinity,loY=Infinity,loZ=Infinity,hiX=-Infinity,hiY=-Infinity,hiZ=-Infinity,mask=0,made=0;
  for(let j=start;j<end;j+=12){
   const tag=(bits[j+3]>>16)&31;
   mask|=1<<tag;made|=madeOf(tag,bits[j+3]>>>21);
   const x=data[j],y=data[j+1],z=data[j+2];
   const X=data[j+4],Y=data[j+5],Z=data[j+6],u=data[j+8],v=data[j+9],w=data[j+10];
   loX=Math.min(loX,x,X,u);loY=Math.min(loY,y,Y,v);loZ=Math.min(loZ,z,Z,w);
   hiX=Math.max(hiX,x,X,u);hiY=Math.max(hiY,y,Y,v);hiZ=Math.max(hiZ,z,Z,w);
  }
  // Motion limits match the pool, pendants, vault, ceiling and palm shader.
  if(mask&(1<<2))loY-=1.22;
  // Moored skis tilt with the local sea. Keep their moving silhouette
  // inside the box even at the last instant before a flooded slip sinks.
  if(mask&(7<<10)){loX-=1.4;hiX+=1.4;loZ-=1.4;hiZ+=1.4;loY-=2.8;hiY+=2.8;}
  if(mask&(1<<5)){loX-=.84;hiX+=.84;}
  if(mask&(1<<6))hiX+=13.02;
  if(mask&(1<<7))loZ-=5.75;
  if(mask&(1<<30)){loX-=.14;hiX+=.14;loZ-=.08;hiZ+=.08;}
  tags[i]=mask;
  // What rides, spins or falls may come to lie anywhere outside.
  sorts[i]=made|inRooms(loX,loY,loZ,hiX,hiY,hiZ)|(mask&(spinners|vehicles|scattered)?64:0);
  boxes[k]=loX;boxes[k+1]=loY;boxes[k+2]=loZ;
  boxes[k+3]=hiX;boxes[k+4]=hiY;boxes[k+5]=hiZ;
 }
 // A coarse test retires eight adjacent runs in a single operation.
 for(let i=0;i<runs;i+=8){
  const m=maxRuns+(i>>3),k=m*6,end=Math.min(i+8,runs);
  let mask=0;
  for(let j=i;j<end;j++)mask|=tags[j];
  tags[m]=mask;
  for(let a=0;a<3;a++){
   let lo=Infinity,hi=-Infinity;
   for(let j=i;j<end;j++){lo=Math.min(lo,boxes[j*6+a]);hi=Math.max(hi,boxes[j*6+a+3]);}
   boxes[k+a]=lo;boxes[k+a+3]=hi;
  }
 }
}
function edge(j,x,y,z,a){
 planes[j]=x;planes[j+1]=y;planes[j+2]=z;
 // The camera can translate by at most .35 m before rebuilding.
 planes[j+3]=.62*Math.sqrt(x*x+y*y+z*z)-x*a.x-y*a.y-z*a.z;
 corner[j]=x<0?0:3;corner[j+1]=y<0?1:4;corner[j+2]=z<0?2:5;
}

// A blast can reveal faces while the camera is completely still. Retire
// each pierced blocker immediately. Revalidate the archive if a replay,
// reset or shifted hit history supplies different coordinates at an old slot.
const damageHistory=new Float64Array(hullCapacity*4),boreHistory=new Array(hullCapacity);
let known=-1,seenFaces=-1;
function matchedPrefix(hits,offset,count){
 for(let i=0;i<count;i++){
  const h=hits[i],j=(i+offset)*4;
  if(h.x!==damageHistory[j]||h.y!==damageHistory[j+1]||
     h.z!==damageHistory[j+2]||h.r!==damageHistory[j+3]||!sameBore(h.bore,boreHistory[i+offset]))return i;
 }
 return count;
}
// At capacity the ship drops the oldest marks. A matching first mark is
// only a candidate: verify the entire overlap, including every drill axis.
// Ambiguous repeats or a large replay jump can simply take the full path.
function shiftedHits(hits){
 for(let shift=1;shift<=32;shift++){
  const length=matchedPrefix(hits,shift,known-shift);
  if(!length)continue;
  if(length!==known-shift)return 0;
  damageHistory.copyWithin(0,shift*4);
  boreHistory.copyWithin(0,shift);
  return known-shift;
 }
 return 0;
}
// 0 unchanged history, 1 new marks only, 2 a blocker lost or restored.
function checkDamage(hits){
 const count=Math.min(hullCapacity,hits?.length||0);
 // An edit can leave an already built ship with the old boolean flags.
 if(known<0){
  for(let j=0;j<walls.length;j++)walls[j].broken=0;
  known=0;x0=Infinity;
 }
 let first=matchedPrefix(hits,0,Math.min(known,count));
 const refresh=seenFaces!==faceRevision;
 if(first===known&&known===count&&!refresh)return 0;
 let change=1;
 if(refresh){
  seenFaces=faceRevision;
  for(const w of walls)if(w.axis===1){
   const pierced=piercedFloor(w);
   if(!!w.pierced!==pierced)change=2;
   w.pierced=pierced;
  }
 }
 if(first<known){
  first=count===512&&known===count?shiftedHits(hits):0;
  const removed=known-first;
  for(let j=0;j<walls.length;j++){
   const w=walls[j];
   if(w.broken&&w.broken<=removed)change=2;
   w.broken=Math.max(0,w.broken-removed);
  }
 }
 known=count;
 // Keep the newest piercing mark's one-based slot. If it rolls off the
 // front, every older mark that pierced this wall has also rolled off.
 for(let j=count-1;j>=first;j--){
  const h=hits[j],k=j*4;
  damageHistory[k]=h.x;damageHistory[k+1]=h.y;damageHistory[k+2]=h.z;damageHistory[k+3]=h.r;
  boreHistory[j]=h.bore?h.bore.slice():h.bore;
  const volume=envelope(h),r=Math.abs(volume.r)*1.1+.1;
  const center=h.bore?[volume.x,volume.y,volume.z]:damageHistory,offset=h.bore?0:k;
  for(let p=0;p<walls.length;p++){
   const w=walls[p];
   if(w.broken>first||Math.abs(center[offset+w.axis]-w.a)>r)continue;
   const u=center[offset+w.u],v=center[offset+w.v];
   if(u+r>w.l&&u-r<w.r&&v+r>w.b&&v-r<w.h){
    if(!w.broken)change=2;
    w.broken=j+1;
   }
  }
 }
 return change;
}
function slope(x,d){return x/(x>0?d-.43:d+.43);}
function selectWalls(){
 chosen=0;weight.fill(0);
 for(let i=0;i<panels;i++){
  const w=walls[i],a=w.axis,u=w.u,v=w.v;
  if(w.broken||w.pierced)continue;
  const x=eye[u],y=eye[v],dist=Math.abs(w.a-eye[a]);
  if(dist<1.05||dist>145)continue;
  const dx=Math.max(w.l-x,0,x-w.r),dy=Math.max(w.b-y,0,y-w.h);
  const den=dist*dist+dx*dx+dy*dy;
  const facing=forward[a]*(w.a-eye[a])+forward[u]*((w.l+w.r)*.5-x)+forward[v]*((w.b+w.h)*.5-y);
  const lateral=(w.r-w.l)*(w.h-w.b);
  const score=Math.min(3,lateral/den)*dist/den*(facing>0?1:.23);
  if(score<=weight[weight.length-1])continue;
  let p=0;
  while(p<chosen&&weight[p]>score)p++;
  // Skip the back of an already chosen double-sided plate.
  let same=-1;
  for(let h=0;h<chosen;h++){
   const other=walls[picks[h]];
   if(other.axis===a&&Math.abs(other.a-w.a)<.7&&Math.abs(other.l-w.l)<.5&&
      Math.abs(other.r-w.r)<.5&&Math.abs(other.b-w.b)<.5&&Math.abs(other.h-w.h)<.5){same=h;break;}
  }
  if(same>=0&&p>same)continue;
  for(let h=same>=0?same:Math.min(chosen,picks.length-1);h>p;h--){picks[h]=picks[h-1];weight[h]=weight[h-1];}
  if(same<0&&chosen<picks.length)chosen++;
  picks[p]=i;weight[p]=score;
 }
 for(let i=0;i<chosen;i++){
  const panel=walls[picks[i]],p=panel.cover;
  const w=p&&!p.broken&&!p.pierced?p:panel,a=w.axis,u=w.u,v=w.v;
  const x=eye[u],y=eye[v],d=Math.abs(w.a-eye[a]),k=i*12;
  axes[k]=a;axes[k+1]=u;axes[k+2]=v;axes[k+3]=eye[a]<w.a?1:0;
  cones[k+3]=w.a;
  cones[k+4]=w.l;cones[k+5]=w.r;cones[k+6]=w.b;cones[k+7]=w.h;
  // Tighten each edge for every lens position within the reuse radius.
  cones[k+8]=slope(w.l-x+.43,d);cones[k+9]=slope(x-w.r+.43,d);
  cones[k+10]=slope(w.b-y+.43,d);cones[k+11]=slope(y-w.h+.43,d);
 }
}
// The parent encloses every corner of eight consecutive batches. Keep a
// bit only for boundaries which actually cross this parent. A child can
// never cross a plane that admitted its entire parent, and a wall cannot
// hide a child if even the widest projected extent misses its parent.
function boundaries(k){
 let mask=0;
 for(let j=0;j<20;j+=4){
  const x=k+corner[j],y=k+corner[j+1],z=k+corner[j+2];
  const a=planes[j],b=planes[j+1],c=planes[j+2],d=planes[j+3];
  if(a*boxes[x]+b*boxes[y]+c*boxes[z]+d<0)return -1;
  if(a*boxes[2*k+3-x]+b*boxes[2*k+5-y]+c*boxes[2*k+7-z]+d<0)mask|=1<<(j>>2);
 }
 for(let j=0,m=32;j<chosen*12;j+=12,m<<=1){
  const a=axes[j],axis=cones[j+3],lo=boxes[k+a],hi=boxes[k+a+3];
  const above=axes[j+3];
  const far=above?hi-axis:axis-lo;
  if(far<.08)continue;
  const near=above?lo-axis:axis-hi;
  const u=k+axes[j+1],v=k+axes[j+2];
  const x=cones[j+8],X=cones[j+9],y=cones[j+10],Y=cones[j+11];
  if(boxes[u+3]<=cones[j+4]+x*(x>0?near:far)||boxes[u]>=cones[j+5]-X*(X>0?near:far)||
     boxes[v+3]<=cones[j+6]+y*(y>0?near:far)||boxes[v]>=cones[j+7]-Y*(Y>0?near:far))continue;
  if(near>=.08&&boxes[u]>cones[j+4]+x*(x>0?far:near)&&boxes[u+3]<cones[j+5]-X*(X>0?far:near)&&
     boxes[v]>cones[j+6]+y*(y>0?far:near)&&boxes[v+3]<cones[j+7]-Y*(Y>0?far:near))return -1;
  mask|=m;
 }
 return mask;
}
function rejected(k,mask){
 let bits=mask&31;
 while(bits){
  const j=(31-Math.clz32(bits&-bits))*4;
  if(planes[j]*boxes[k+corner[j]]+planes[j+1]*boxes[k+corner[j+1]]+planes[j+2]*boxes[k+corner[j+2]]+planes[j+3]<0)return true;
  bits&=bits-1;
 }
 bits=mask>>5;
 while(bits){
  const j=(31-Math.clz32(bits&-bits))*12;
  bits&=bits-1;
  const a=axes[j],axis=cones[j+3],lo=boxes[k+a],hi=boxes[k+a+3];
  const above=axes[j+3];
  const near=above?lo-axis:axis-hi;
  if(near<.08)continue;
  const far=above?hi-axis:axis-lo;
  const u=k+axes[j+1],v=k+axes[j+2];
  const x=cones[j+8],X=cones[j+9],y=cones[j+10],Y=cones[j+11];
  if(boxes[u]>cones[j+4]+x*(x>0?far:near)&&boxes[u+3]<cones[j+5]-X*(X>0?far:near)&&
     boxes[v]>cones[j+6]+y*(y>0?far:near)&&boxes[v+3]<cones[j+7]-Y*(Y>0?far:near))return true;
 }
 return false;
}
// odBreach collapses inactive effects behind the camera. The spill and
// rings cannot start before the rail is hit (.12 + 14.55 / 11.8 at best).
// Keep a margin beyond the shader's float32 cutoffs. At the limits below
// the drop to the sea at (31.75,-10.5) is at most 118.275 m, so the fall
// takes <4.92 s. The spill ends after 7.5 + fall, the rings after at most
// 2.26 s to the rail + fall + 9 s. Leave unusual poses to the shader.
function inactiveBurst(ship,age){
 if(age>=0&&age<1.3)return (1<<24)|(1<<25);
 if(!(age>7.51))return 0;
 let hidden=(1<<9)|(1<<26);
 if(age>12.5){
  hidden|=1<<23;
  if(ship.sink>=0&&Math.abs(ship.roll)<=2.1&&Math.abs(ship.pitch)<=.7){
   hidden|=1<<25;
   if(age>16.5)hidden|=1<<24;
  }
 }
 return hidden;
}
// Lists the batches in view. True where a list changed. `afresh` says that
// nothing of the last one is drawn, `made` has a bit for each part of the
// rooms whose light has its program.
// Before the other pipelines arrive the first draw owns the whole
// visible list. Return its new count, or -1 to reuse the resident list.
export function compactView(lens,aspect,previous,ship,ride,made){
 const changed=partition(lens,aspect,!previous,ship,ride,made);
 return changed?drawn[0]:-1;
}
function partition(lens,aspect,afresh,ship,ride,made){
 const a=lens?.at,r=lens?.rotation,fov=lens?.camera;
 if(!runs||!a||!r||!(aspect>0&&aspect<8&&fov>.02&&fov<2.85)||
    !Number.isFinite(a.x+a.y+a.z+r.x+r.y+r.z)){
  x0=Infinity;return everything(afresh,made);
 }
 const vehicle=ride?.type==='jet'?10+ride.index:ride?.type==='heli'?14:ride?.type==='car'?13:0;
 const age=ship?.breach;
 const free=spinners|(!ship?vehicles|scattered:((age>=0?scattered:0)|(vehicle?1<<vehicle:0)));
 // A new impact can punch through any occluder, even from a still camera.
 const damage=checkDamage(ship?.hits);
 // Preserve the old camera refresh on any jitter at impact. With exactly
 // the same lens and blockers the existing remap is already the result.
 const recut=damage===2||damage===1&&(whole||x0!==a.x||y0!==a.y||z0!==a.z||
  yaw0!==r.y||tilt0!==r.x||roll0!==r.z||fov0!==fov||aspect0!==aspect);
 const state=free|(!ship?1:0),hidden=inactiveBurst(ship,age);
 if(!recut&&!afresh&&!whole&&lastMade===made&&lastMask===state&&Math.abs(x0-a.x)+Math.abs(y0-a.y)+Math.abs(z0-a.z)<.35&&
    Math.abs(yaw0-r.y)+Math.abs(tilt0-r.x)+Math.abs(roll0-r.z)+Math.abs(fov0-fov)*Math.max(1,aspect*.5,.5/aspect)<.018&&
    Math.abs(aspect-aspect0)<.002){
  // A stationary camera can cross an effect boundary in either direction
  // on replay. Keep the same guarded frustum and occluders during jitter.
  if(lastHidden===hidden||lastHidden<0)return false;
  return collect(false,free,hidden,made);
 }
 lastMask=state;
 x0=a.x;y0=a.y;z0=a.z;yaw0=r.y;tilt0=r.x;roll0=r.z;fov0=fov;aspect0=aspect;
 const cy=Math.cos(r.y),sy=Math.sin(r.y),ct=Math.cos(r.x),st=Math.sin(r.x);
 const cr=Math.cos(r.z),sr=Math.sin(r.z);
 const fx=-sy*ct,fy=st,fz=-cy*ct;
 const rx=cy*cr+sy*st*sr,ry=ct*sr,rz=-sy*cr+cy*st*sr;
 const ux=sy*st*cr-cy*sr,uy=ct*cr,uz=cy*st*cr+sy*sr;
 // Widen each side independently, including portrait and wide screens.
 const tangent=Math.tan(fov*.5);
 // The .018 angular reuse budget includes pose and field of view.
 // At the largest accepted lens (.5 * 2.85), .002 of aspect error
 // contributes at most .014 more. Keep extra room on unusual lenses.
 const guard=(aspect<.5||aspect>3||fov>2.2) ? .065 : .035;
 const sx=Math.tan(Math.atan(tangent*aspect)+guard),syView=Math.tan(fov*.5+guard);
 if(!(sx>0&&syView>0))return everything(afresh,made);
 edge(0,fx,fy,fz,a);
 edge(4,fx*sx+rx,fy*sx+ry,fz*sx+rz,a);
 edge(8,fx*sx-rx,fy*sx-ry,fz*sx-rz,a);
 edge(12,fx*syView+ux,fy*syView+uy,fz*syView+uz,a);
 edge(16,fx*syView-ux,fy*syView-uy,fz*syView-uz,a);
 chosen=0;
 if(ship){
  eye[0]=x0;eye[1]=y0;eye[2]=z0;forward[0]=fx;forward[1]=fy;forward[2]=fz;
  selectWalls();
 }
 return collect(afresh,free,hidden,made);
}
function everything(afresh,made){
 if(whole&&!afresh&&lastMade===made)return false;
 collect(true,0,0,made,true);lastHidden=-1;
 return true;
}
function collect(afresh,free,hidden,made,all=false){
 lastHidden=hidden;lastMade=made;whole=all;listed.fill(0);
 let dirty=afresh;
 for(let start=0;start<runs;start+=8){
  const parent=maxRuns+(start>>3),group=tags[parent];
  // A group made entirely of moving effects has no static box to test.
  if(!all&&!(group&~burst)&&!(group&free))continue;
  const maskAt=!all&&group&~free?boundaries(parent*6):0;
  if(maskAt<0&&!(group&free))continue;
  const end=Math.min(start+8,runs);
  for(let i=start;i<end;i++){
   const mask=tags[i];
   if(all);
   else if(mask&free){
    // Tag 26 also includes permanent torn edges (x < 12.99). Require
    // the entire run to be hidden and all its glass on the flying side.
    if(!(mask&~hidden)&&(!(mask&(1<<26))||boxes[i*6]>=13))continue;
   }else if(!(mask&~burst)||maskAt<0||maskAt!==0&&rejected(i*6,maskAt))continue;
   const what=sorts[i],solid=what&3,inside=solid?what&56:0;
   let into=made===undefined?1:what&4|inside&made<<3|(what&64||inside&~(made<<3)?solid:0);
   while(into){
    const d=31-Math.clz32(into&-into),at=d*maxRuns+listed[d]++;
    into&=into-1;
    if(visibleBatches[at]!==i){visibleBatches[at]=i;dirty=true;}
   }
  }
 }
 for(let d=0;d<draws;d++){
  // In ascending order only the very last batch can have a partial run.
  const n=listed[d],tail=n&&visibleBatches[d*maxRuns+n-1]===runs-1?runs*32-total:0;
  if(drawn[d]!==n*32-tail){drawn[d]=n*32-tail;dirty=true;}
 }
 return dirty;
}
export const viewWGSL=`
var<storage,read> odBatches:array<u32>;
`;
