import {foldShot} from '../games/folds.js';
import {credit} from "../games/rounds.js";
import {prime,thrust,slugRound} from './rocket.js';
import {projectRound,arrived} from './fuse.js';
import {environment} from './conditions.js';
import {difference} from './shapes.js';
import {radiusOf} from './percussion.js';
import {bedRay} from './cover.js';
import {norm,sine,cosine} from './scalar.js';
import {char} from './lattice.js';
import {Refill} from './refill.js';
import {U,S,box,count,rayBox,subtract,distance2,properties,merge} from './runs.js';
import {limit,length,hash,sequence,density,transparent} from './matter.js';
import {local,world,wake,impulse} from './motion.js';
import {scorch} from './wear.js';
import {reconnect,separate} from './joints.js';
export function trace(s,x,y,z,dx,dy,dz,far,skip=null,omit=null){
 let h=s.field.ray(x,y,z,dx,dy,dz,far,true,omit==null?null:s.nodes[omit]);if(h)far=h.d;
 for(const b of s.moves.bodies.values()){
  if(b===skip)continue;
  const a=b.x-x,c=b.y-y,d=b.z-z,t=dx*a+dy*c+dz*d;
  if(t< -b.radius||t>far+b.radius||a*a+c*c+d*d-t*t>b.radius*b.radius)continue;
  const o=local(b,x,y,z),m=b.r;
  const u=1/(dx*m[0]+dy*m[1]+dz*m[2]||1e-10),v=1/(dx*m[3]+dy*m[4]+dz*m[5]||1e-10),w=1/(dx*m[6]+dy*m[7]+dz*m[8]||1e-10);
  if(skip?.crawler&&b.count>=192&&far<=3.13&&b.index){
   const grid=b.index.build?.()||b.index;
   if(grid.stroke&&!grid.leafy){
    const q=grid.stroke(o[0],o[1],o[2],u,v,w,far);
    if(q){h=q;h.body=b;far=q.d;}
    continue;
   }
  }
  for(let i=0;i<b.count;i++){
   const q=rayBox(b.shape.span(i),o[0],o[1],o[2],u,v,w,far);if(!q)continue;
   h=q;h.body=b;far=q.d;
  }
 }
 return bedRay(s.chips,x,y,z,dx,dy,dz,far)||h;
}
function launch(s,a,slug){
 if(!slug){
  // Each round gets a fresh solver. Replays and late joins spend the
  // same one charge in tick order, even if a player leaves and rejoins.
  if(a.mat===250){
   const spent=s.nukeOwners||(s.nukeOwners=new Set());
   if(spent.has(a.owner))return;
   spent.add(a.owner);
  }
  prime(s,a,trace);return;
 }
 s.rounds.push(slugRound(a,environment.book.gravity));
}
function impactRadius(b){return b.payload===250?6.25:b.payload===241?4.35:b.payload===242?2.65:3.025;}
function secondary(s,b,x,y,z,u,v,w){
 if(b.payload===242){
  // Spread across the impact rather than down the shot line.
  const length=Math.hypot(u,w);
  const dx=length>.001?-w/length:1,dz=length>.001?u/length:0;
  for(const sign of [-1,1]){
   s.blast(x+sign*3.4*dx,y,z+sign*3.4*dz,2.24,0,(b.seed+(sign<0?1:2))>>>0);
  }
 }else if(b.payload===243){
  // Find the next surviving layer after the entrance has opened.
  const hit=trace(s,x,y,z,u,v,w,8.5);
  if(!hit)return;
  const d=hit.d+.24;
  s.blast(x+u*d,y+v*d,z+w*d,2.61,0,(b.seed+1)>>>0,null,[u,v,w]);
 }
}
// The first clear trajectory after an earlier impact is the one worth
// tracing. A later rocket may be in the air when its predecessor hits.
// Keeping this out of the round leaves both replay and room data alone.
const examined=new WeakSet();
export function flight(s){
 for(let i=s.rounds.length-1;i>=0;i--){
  const b=s.rounds[i],dt=1/60,slug=b.kind===1;
  const speed=length(b.vx,b.vy,b.vz);let d=dt*speed;
  let u=b.vx/speed,v=b.vy/speed,w=b.vz/speed;
  let h=trace(s,b.x,b.y,b.z,u,v,w,d+.008,null,b.omit);
  if(s.folds?.length){
   const ox=b.x,oy=b.y,oz=b.z;
   const spent=foldShot(s,b,u,v,w,h?Math.min(h.d,d):d);
   if(spent){
    if(s.wires?.length)s.passWire(ox,oy,oz,u,v,w,Math.max(0,spent-.000001),slug?.024:.046,true);
    d=Math.max(0,d-spent);u=b.vx/speed;v=b.vy/speed;w=b.vz/speed;
    h=trace(s,b.x,b.y,b.z,u,v,w,d+.008,null,b.omit);
   }
  }
  const t=h?h.d:d;
  if(s.wires?.length)s.passWire(b.x,b.y,b.z,u,v,w,t,slug?.024:.046,!!h);
  b.x+=u*t;b.y+=v*t;b.z+=w*t;b.age++;
  if(slug)b.vy-=dt*environment.book.gravity;
  else{
   thrust(b);
   const jet=s.emit(15,b.x,b.y,b.z,t,b.age,u,v,w);
   if(jet){jet.seed=b.seed;jet.owner=b.owner;if(h){jet.impact=true;if(s.barrage)jet.crowded=true;}jet.stop=!!h||b.age>324||b.y<environment.book.floor-2.2;}
  }
  if(h){
   const before=s.total;
   if(slug){
    const o=[b.x-u*.12,b.y-v*.12,b.z-w*.12];
    const depth=2.9/Math.sqrt(environment.book.hardness[h.m]+.1);
    s.blast(b.x,b.y,b.z,.19,1,b.seed,{origin:o,dir:[u,v,w],depth});
    s.blast(b.x,b.y,b.z,.43,0,b.seed+1);
    for(const q of s.moves.bodies.values())if(length(q.x-b.x,q.y-b.y,q.z-b.z)<1.38+q.radius){
     const force=Math.min(q.kg*13,10500);
     wake(q);impulse(q,b.x-q.x,b.y-q.y,b.z-q.z,u*force,v*force,w*force);
    }
   }else{
    const motor=s.effects.length-1;
    const x=b.x+.18*u,y=b.y+.18*v,z=b.z+.18*w;
    const radius=impactRadius(b);
    const predicted=arrived(s,b,x,y,z,radius);
    // The single physical cut also drives the cloud. No fan of secondary
    // rockets and no instantaneous, map-wide destruction.
    s.blast(x,y,z,radius,0,b.seed,null,[u,v,w],null,predicted,b.payload===250);
    if(b.payload)secondary(s,b,x,y,z,u,v,w);
    // End the group here. An unrelated fuse can go off on this same step.
    s.repairImpact?.(b,motor);
    ignite(s,b.x,b.y,b.z,b.payload===241?4.6:3.36,b.seed);
   }
   // Confirmed damage only. A packet still flying in clear air can be
   // inserted into history without changing an earlier pressure decision.
   if(s.crewFlights&&!slug&&b.owner&&s.total>before){
    // One person can bring down an entire block while everyone
    // else watches. Count their consecutive damaging hits too in
    // a shared city. The solver still tests real debris pressure.
    if(s.lastHitBy&&(s.teamCity||s.lastHitBy!==b.owner)&&s.f-s.lastHitAt<=210)s.volleyEnd=s.f+300;
    // A short rolling count of damaging impacts, independent of
    // frame rate, packet boundaries and who happens to be watching.
    if(s.teamCity){
     const hits=s.pounding??=[];
     hits.push(s.f);
     if(hits.length>=9&&s.f-hits.shift()<=120)s.poundingEnd=s.f+120;
    }
    s.lastHitBy=b.owner;s.lastHitAt=s.f;
   }
   credit(s,b.owner,before);
  }
  if(h||b.age>324||b.y<environment.book.floor-2.2){
   s.rounds.splice(i,1);
   if(s.planned?.round===b)s.planned=null;
  }else if(!slug&&!s.folds?.length&&b.age>=2&&s.rounds.length===1&&!s.planned&&!s.bombs?.length&&!examined.has(b)){
   examined.add(b);projectRound(s,b,impactRadius(b));
  }
 }
}
function placeRamp(s,a){
 const {x,y,z,dx,dz}=a;
 const limits=s.site.playArea||[-409,-204,-409,409,409,409];
 if(!(x>=limits[0]&&y>=limits[1]-4&&z>=limits[2]&&x<=limits[3]&&y<=limits[4]&&z<=limits[5]))return;
 const hLen=Math.hypot(dx||0,dz||0);
 const fx=hLen>.001?dx/hLen:0,fz=hLen>.001?dz/hLen:-1;
 const rx=-fz,rz=fx;
 const L=7.5,W=4.5,H=2.55,step=.25;
 // Probe ground along the ramp centerline so the base seats flush on any street, slope, or roof.
 let groundY=Infinity;
 for(const u of [.4,L*.5,L-.4]){
  const hit=trace(s,x+fx*u,y+2.2,z+fz*u,0,-1,0,12);
  if(hit)groundY=Math.min(groundY,y+2.2-hit.d);
 }
 const y0=Number.isFinite(groundY)?Math.round(groundY*U)*S:Math.round(y*U)*S;
 const baseY=Math.max(limits[1],Math.round((y0-.05)*U)*S);
 // Compute XZ bounding box of the rotated ramp footprint.
 const hw=W*.5;
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const u of [0,L])for(const v of [-hw,hw]){
  const px=x+fx*u+rx*v,pz=z+fz*u+rz*v;
  if(px<minX)minX=px;if(px>maxX)maxX=px;
  if(pz<minZ)minZ=pz;if(pz>maxZ)maxZ=pz;
 }
 const gx0=Math.floor(minX/step)*step,gx1=Math.ceil(maxX/step)*step;
 const gz0=Math.floor(minZ/step)*step,gz1=Math.ceil(maxZ/step)*step;
 const raw=[];
 for(let gx=gx0;gx<gx1-1e-6;gx+=step){
  for(let gz=gz0;gz<gz1-1e-6;gz+=step){
   const cx=gx+step*.5,cz=gz+step*.5;
   const u=(cx-x)*fx+(cz-z)*fz,v=(cx-x)*rx+(cz-z)*rz;
   if(u<0||u>L||Math.abs(v)>hw)continue;
   const t=u/L;
   const rise=Math.max(.0625,Math.round(H*t*U)*S);
   const topY=y0+rise;
   if(topY>limits[4])continue;
   const curb=Math.abs(v)>hw-.28;
   const deckBase=Math.max(baseY,Math.round((topY-.125)*U)*S);
   if(deckBase>baseY+.0125)raw.push(box(gx,baseY,gz,gx+step,deckBase,gz+step,7));
   raw.push(box(gx,deckBase,gz,gx+step,topY,gz+step,curb?23:11));
  }
 }
 if(!raw.length)return;
 let parts=merge(raw);
 const midX=x+fx*L*.5,midZ=z+fz*L*.5;
 const near=new Set();s.field.gather(midX,y0+H*.5,midZ,L*.65+1,near);
 if(near.size){
  const clips=[];
  for(const n of near)for(const q of n.runs)clips.push(q);
  const trimmed=[];
  for(const p of parts){
   let pieces=[p];
   for(const q of clips){
    if(q[0]>=p[3]||q[3]<=p[0]||q[1]>=p[4]||q[4]<=p[1]||q[2]>=p[5]||q[5]<=p[2])continue;
    const keep=[],cut=[];
    for(const r of pieces)subtract(r,q,keep,cut);
    pieces=keep;
    if(!pieces.length)break;
   }
   for(const r of pieces)trimmed.push(r);
  }
  parts=merge(trimmed);
 }
 if(!parts.length)return;
 const block=s.admit('patch',parts,null,0,{tag:'Stunt ramp'});
 block.ramp={x,y:y0,z,fx,fz,rx,rz,L,W,H};
 (s.ramps||(s.ramps=[])).push(block);
 s.built+=block.data.cells;
 reconnect(s,new Set([block]));
 s.emit(2,midX,y0+.5,midZ,1.4,11);
}
function place(s,a){
 const {x,y,z,mat,seed}=a;
 if(a.alt){s.blast(x,y,z,.23,1,seed);return;}
 if(mat===251){placeRamp(s,a);return;}
 const limits=s.site.playArea||[-409,-204,-409,409,409,409];
 if(!Number.isInteger(mat)||mat<1||mat>=density.length||!(x>=limits[0]&&y>=limits[1]&&z>=limits[2]&&x<=limits[3]&&y<=limits[4]&&z<=limits[5]))return;
 const p=box(x-.2,y-.2,z-.2,x+.2,y+.2,z+.2,mat);
 const near=new Set();s.field.gather(x,y,z,.37,near);
 let parts=[p];
 outer:for(const n of near){
  for(const q of n.runs){
   const keep=[],cut=[];
   for(const r of parts)subtract(r,q,keep,cut);
   parts=keep;
   if(!parts.length)return;
   if(parts.length>75){
    // Use the exact union of every nearby surface when the incremental
    // route fragments, including stock carrying sub-cell excavations.
    const clips=[];
    for(const solid of near)for(const r of solid.runs)clips.push(r);
    parts=difference([p],clips);
    if(!parts.length)return;
    break outer;
   }
  }
 }
 const block=s.admit('patch',parts);s.built+=block.data.cells;
 reconnect(s,new Set([block]));s.emit(2,x,y,z,.3,mat);
}
export function act(s,a){
 const {x,y,z,dx,dy,dz,ox,oy,oz,seed,tool}=a;
 const d=[dx,dy,dz];
 if(tool===0||tool===9){launch(s,a,tool===9);return;}
 if(tool===1){
  // A short impact or a charged Nova replaces one cut. Keep each
  // discharge a single action so replay and late arrivals see it too.
  if(a.mat===245||a.mat===246){
   const pulse=a.mat===246;
   const beam=s.emit(9,ox,oy,oz,pulse?.1:.14,a.mat,x,y,z);if(beam)beam.owner=a.owner;
   s.blast(x,y,z,pulse?1.65:3.65,0,seed,null,d,null,{nova:true});
   return;
  }
  // The visible beam runs from the muzzle to the first solid hit.
  // A wall, the far bank and even an intervening moving plate still
  // stop the cut. Damage inside the wall follows the regular bore.
  if(s.wires?.length){
   const u=x-ox,v=y-oy,w=z-oz,L=Math.sqrt(u*u+v*v+w*w);
   if(L>.001&&L<=410){
    const stop=trace(s,ox,oy,oz,u/L,v/L,w/L,L);
    s.passWire(ox,oy,oz,u/L,v/L,w/L,stop?stop.d:L,a.mat===244?.13:.062,!!stop);
   }
  }
  const origin=[x-dx*.14,y-dy*.14,z-dz*.14];
  const ray=a.mat===244;
  s.blast(x,y,z,ray?.42:.083,1,seed,{origin,dir:d,depth:ray?10:4.68});
  const e=s.emit(9,ox,oy,oz,.09,ray?244:0,x,y,z);if(e)e.owner=a.owner;
 }else if(tool===2){
  const reach=18.5;
  const h=trace(s,ox,oy,oz,dx,dy,dz,reach);
  const dist=h?h.d:Math.min(reach,length(x-ox,y-oy,z-oz)||reach);
  const tx=h?ox+dx*h.d:ox+dx*dist,ty=h?oy+dy*h.d:oy+dy*dist,tz=h?oz+dz*h.d:oz+dz*dist;
  s.emit(16,tx,ty,tz,1.65,8,ox,oy,oz);
  ignite(s,tx,ty,tz,2.35,seed,true);
  if(dist>5.5)ignite(s,ox+dx*dist*.52,oy+dy*dist*.52,oz+dz*dist*.52,1.65,seed+79,true);
  if(h){
   if(h.body){
    const b=h.body;wake(b);
    const push=Math.min(b.kg*2.4,140);
    impulse(b,tx-b.x,ty-b.y,tz-b.z,dx*push,dy*push+.18*push,dz*push);
   }
   if(transparent(h.m)&&h.owner){
    s.shatter(h.owner,[tx,ty,tz],4.4,seed,q=>q===h.a);
   }else{
    const near=new Set(),changed=new Set();
    s.field.gather(tx,ty,tz,1.55,near);
    for(const n of near){
     if(n.loose)continue;
     if(scorch(n.runs,tx,ty,tz,1.55)){
      // Scorch can mark an intact, pinned plate. Its structural stamp
      // must stay clear so discolouration alone never opens a gate.
      if(s.site?.shipTeak)n.shipScorch=true;
      s.changes.add(n.id);
     }
     // Match burn(): the teak finish ignites and scorches, while the
     // pinned plate still supports the player. Blast tools cut it separately.
     if(n.pinned)continue;
     bite(s,n,tx,ty,tz,.34,1.05,.72,seed+n.id,changed);
    }
    if(changed.size)reconnect(s,changed);
   }
  }
 }else if(tool===3){
  if(s.fields.length>=3)s.fields.shift();
  s.fields.push({x:x-dx*1.46,y:y-dy*1.46+1.26,z:z-dz*1.46,t:0,seed});
  s.blast(x,y,z,1.15,0,seed);
 }else if(tool===4){
  if(a.alt){
   for(let j=0;j<s.charges.length;j++){
    const c=s.charges[j];s.bombs.push({...c,at:s.f+1+j*5,r:2.5,type:0,ignite:true});
   }
   s.charges.length=0;
  }else if(s.charges.length<18){s.charges.push({x,y,z,seed});s.emit(8,x,y,z,1,0);}
 }else if(tool===5)place(s,a);
 else if(tool===6){
  s.emit(11,x,y,z,1,0);
  s.bombs.push({x,y,z,seed,at:s.f+49,r:4.7,type:0,ignite:true});
  for(let i=0;i<3;i++){
   const u=i*2.0944+seed*.01;
   s.bombs.push({x:x+cosine(u)*3.1,y:y-1.6,z:z+sine(u)*3.1,seed:seed+57+i,at:s.f+56+4*i,r:2.2,type:0,ignite:true});
  }
 }else if(tool===7){
  const h=trace(s,ox,oy,oz,dx,dy,dz,3.25);
  if(h){
   if(h.body){
    const b=h.body;wake(b);const force=Math.min(b.kg*12,490);
    impulse(b,x-b.x,y-b.y,z-b.z,dx*force,dy*force,dz*force);
   }
   const face=[ox+dx*h.d,oy+dy*h.d,oz+dz*h.d];
   const at=h.body?local(h.body,...face):face;
   const radius=radiusOf(h.m,at,s.scars);
   if(h.bed)s.chips.wake(...face,.31,2.17);
   else if(transparent(h.m)&&h.owner)s.shatter(h.owner,face,4.8,seed,a=>a===h.a);
   else s.blast(...face,radius,4,seed,null,d,h);
   s.emit(3,...face,.79,h.m);
  }
 }else if(tool===8){
  // Fire real charges at the feet of this structure's live columns.
  // Sequence across the footprint, so the load must redistribute.
  const first=s.frames.filter(f=>f.levels[0]&&f.levels[0].support);
  if(!first.length)return;
  first.sort((a,b)=>norm((a.levels[0].cx||0)-x,(a.levels[0].cz||0)-z)-norm((b.levels[0].cx||0)-x,(b.levels[0].cz||0)-z));
  armColumns(s,first[0],x,z,seed);
 }
}
export function armColumns(s,f,x,z,seed,delay=20,beep=true){
  const list=f.levels[0].posts.filter(n=>!n.loose&&!n.failed);
  if(!list.length)return;
  // Sequence across the end of the facade the player targeted.
  // Both the direction and the surviving rows follow the actual grid,
  // including any supports which individual shots have already removed.
  const xs=list.map(p=>p.x),zs=list.map(p=>p.z);
  const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...zs)-Math.min(...zs);
  const alongX=w>=h,high=f.levels.length>=10,across=high?.18:.33;
  const u=(x<f.levels[0].cx?-1:1)*(alongX?1:across);
  const v=(z<f.levels[0].cz?-1:1)*(alongX?across:1);
  list.sort((a,b)=>u*(b.x-a.x)+v*(b.z-a.z));
  const span=high?Math.min(236,Math.round(Math.max(w,h)*6.9)):Math.max(42,Math.min(132,Math.round(Math.max(w,h)*7.142857)));
  // Start at ground level. A complete tall frame keeps its far
  // support line: the remaining columns have to carry the moving
  // structure until they yield, lift off or are cut by the player.
  let end=list.length;
  if(high&&end===f.levels[0].posts.length){
   const far=alongX?list[end-1].x:list[end-1].z;
   while(end>1&&Math.abs((alongX?list[end-1].x:list[end-1].z)-far)<.001)end--;
  }
  if(end>0)s.drafts.arm(f,s.f+delay);
  if(end>0&&!s.wave)s.startWave=true;
  for(let j=0;j<end;j++){
   const part=j/list.length;
   const n=list[j],at=s.f+delay+Math.floor((high?part:part*part)*span);
   s.bombs.push({x:n.x,y:n.low+1.47,z:n.z,r:1.38,type:3,seed:seed+j*787,at});
   if(!j&&beep)s.emit(8,n.x,n.low+1.47,n.z,.4,0);
  }
  return end;
}
export function fieldStep(s){
 for(let j=s.fields.length-1;j>=0;j--){
  const p=s.fields[j];p.t++;
  const pull=p.t<103,force=pull?1.25:-22;
  for(const b of s.moves.bodies.values()){
   const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z,d=length(x,y,z);
   if(d>10+b.radius||b.kg>82000)continue;
   const w=force*limit(1-d*.071,.08,1)*Math.min(1,Math.sqrt(2100/(4+b.kg)))/Math.max(.72,d);
   const drag=pull?.945:1;wake(b);
   b.vx=b.vx*drag+x*w+.03*z;b.vy=b.vy*drag+y*w+.16;b.vz=b.vz*drag+z*w-.03*x;
  }
  if(!pull||p.t%7===1)s.chips.wake(p.x,p.y,p.z,9,pull?-2.2:11);
  if(!pull){s.emit(10,p.x,p.y,p.z,1.75,62);s.fields.splice(j,1);}
 }
}
export function ignite(s,x,y,z,radius,seed,fast=false){
 if(s.touchFire)s.touchFire(x,y,z,radius);
 // Sensors above still see every ignition. At capacity there is no
 // possible new site, so avoid looking up the surrounding building.
 if(s.fires.size>100)return;
 const pool=new Set();s.field.gather(x,y,z,radius,pool);
 for(const n of pool){
  if(s.fires.size>100)break;
  if(n.loose||n.pinned&&!(s.site?.shipTeak&&n.tag==='Sun deck')||s.fires.has(n.id))continue;
  let nearest=(radius*U)**2,hit=null;
  for(const a of n.runs)if(environment.book.combustible[a[6]]){
   const d=distance2(a,x*U,y*U,z*U);if(d<=nearest){hit=a;nearest=d;}
  }
  if(!hit)continue;
  const px=limit(x,hit[0]*S,hit[3]*S),py=limit(y,hit[1]*S,hit[4]*S),pz=limit(z,hit[2]*S,hit[5]*S);
  if(s.water.surface.tiles.size&&s.water.surface.wet(px,py,pz))continue;
  if(environment.book.combustible[hit[6]]===2){
   if(!n.lit){
    n.lit=true;s.bombs.push({x:px,y:py,z:pz,at:s.f+(fast?8:17),seed:seed+n.id,r:fast?2.85:2.66,type:0,ignite:true});
   }
  }
  s.fires.set(n.id,{id:n.id,x:px,y:py,z:pz,seed:seed+n.id,age:0,m:hit[6]});
 }
}
// A flame's bite of a part: the spans that burn are cut, and what is left goes
// back with those that do not. Answers whether it took any, or null where none
// of them burns.
const fuel=new Refill(),rest=new Refill();
function bite(s,n,x,y,z,radius,soot,reach,seed,changed){
 const {combustible}=environment.book,{runs}=n;
 fuel.begin();rest.begin();
 for(let i=0;i<runs.length;i++)(combustible[runs[i][6]]?fuel:rest).push(runs[i]);
 if(!fuel.n){rest.clear();return null;}
 const hot=char(fuel.at,fuel.n,x,y,z,radius,seed);
 fuel.clear();
 if(!hot){rest.clear();return false;}
 for(let i=0;i<hot.keep.length;i++)rest.push(hot.keep[i]);
 const keep=rest.take();
 scorch(keep,x,y,z,soot);
 s.burnt+=hot.cells;s.total+=hot.cells;
 s.field.gather(x,y,z,reach,changed);changed.add(n);
 const point=[x,y,z];
 s.edit(n,n.kind==='post'||n.kind==='mast'||n.kind==='tree'?
  s.upright(n,keep,point,seed):separate(s,n,keep,changed,point,seed));
 return true;
}
// Draw heat from the fuel the solver is consuming. Effects are brief
// and can be dropped when a large collapse fills the particle buffer.
// A live flame must still light the room between those emissions.
export function radiantFires(fires){
 const a=new Float32Array(fires.size*6);let i=0;
 for(const f of fires.values()){
  a[i++]=f.x;a[i++]=f.y;a[i++]=f.z;
  a[i++]=f.age;a[i++]=f.m;a[i++]=f.id;
 }
 return a;
}
export function burn(s){
 const burning=Array.from(s.fires.values()),changed=new Set();
 for(const p of burning){
  const {id}=p,n=s.nodes[id];if(n.loose){s.fires.delete(id);continue;}
  const seed=p.seed+p.age++,r=sequence(seed);
  s.emit(6,p.x+(r()-.5)*.27,p.y+.12,p.z+(r()-.5)*.27,.76+r()*.66,p.m);
  // The combustible finish sits over structural metal. Burning off the
  // veneer leaves the load-bearing plate in place.
  if(n.pinned&&s.site?.shipTeak&&n.tag==='Sun deck'){
   if(p.age>=52)s.fires.delete(id);
   continue;
  }
  // When many blasts overlap, advance combustion in wider bites. A
  // pair of overlapping burns shares one cut and one support rebuild.
  // Keep every light pulse and the original lifetime in real seconds.
  if(p.age%(s.barrage?10:5)===2)ignite(s,p.x,p.y+.36,p.z,.94,seed);
  if(p.age%(s.barrage?8:4)!==1)continue;
  const bit=p.age>220?null:bite(s,n,p.x,p.y,p.z,(s.barrage?1.18:1)*(.34+r()*.16),.92,.69,seed,changed);
  if(bit===null){s.fires.delete(id);continue;}
  if(bit&&n.loose)continue;
  let nearest=12544,target=null;
  for(const a of n.runs){
   if(!environment.book.combustible[a[6]])continue;
   const d=distance2(a,p.x*U,(p.y+.34)*U,p.z*U);
   if(d<=nearest){nearest=d;target=a;}
  }
  if(!target){s.fires.delete(id);continue;}
  p.x=limit(p.x+r()*.25-.125,target[0]*S,target[3]*S);
  p.y=limit(p.y+(s.barrage?.48:.28),target[1]*S,target[4]*S);
  p.z=limit(p.z+r()*.25-.125,target[2]*S,target[5]*S);
 }
 if(changed.size)reconnect(s,changed);
}
