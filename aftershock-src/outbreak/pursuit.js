// Bridge the donor's two-coordinate actor, goal and navigation surface to
// this room. sourcePursuit.js owns an open chase. Only the
// room writer steps the actors. No camera timing or renderer state is read.
import {pursue,advanceStride} from './sourcePursuit.js';
import {record} from './melee.js';
import {scaleOf} from './combat/anatomy.js';
import {zombiePace} from './encounters.js';
import {serviceNear} from './gale.js';
import {state} from '../state.js';
import {canineFootwork,canineStride} from './cast/canineAttack.js';

export function noteGoal(p,frame){
 const a=record(p);
 a.prevX=Math.fround(p.x);a.prevZ=Math.fround(p.z);a.prevFrame=frame;
}
function actor(w,e){
 const a=record(e);
 if(a.style==null){
  // The same per-person samples as cast/resident.js. Costume changes or
  // a host transfer cannot give a body another starting foot.
  let s=(w.seed^Math.imul(e.id|0,0x9e3779b1))>>>0;
  const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  a.start=rnd()*6.28;
  rnd();rnd();rnd();rnd();rnd();
  a.style=rnd();
 }
 a.speed=e.speed;
 return a;
}
export function stepStride(w,e,dt){
 // Low runners use hunt's direct bite and normally bypass openPursuit.
 if(e.kind===5&&w===state.outbreak){
  const nav=state.outbreakNav;
  if(nav?.advance&&nav.move)packStride(w,nav,e,dt);
 }
 if(e.kind>1||e.crawl||e.iceTicks>0)return;
 const a=actor(w,e);
 // The source's two admitted timesteps are exactly 25 or 6 units
 // of 2 ms. Recover the previous phase from actual active time, not
 // room uptime. Pauses, knockback, freeze and entry delays can differ
 // for every actor. Rebase before each source step to avoid f32 drift.
 const elapsed=e.strideUnits||0;
 a.phase=a.start+(elapsed/500)*(a.speed*2.8);
 a.hurt=(e.hurtMs||0)/1000;
 advanceStride(a,dt);
 e.strideUnits=elapsed+Math.round(dt*500);
 e.stridePhase=a.phase;
 e.hurtMs=Math.round(a.hurt*1000);
}

// A sweep can only move the existing actor over actual floor. Aftershock's
// ordinary navigation keeps authority over ledges, stairs, blocked paths,
// loose obstructions and freshly opened walls. Never steer the donor step
// a second time, or start a path search to a point only one stride away.
const rooms=new WeakMap();
function surface(w){
 let r=rooms.get(w);
 // One made before a release that looks for neighbours holds no index.
 if(r?.cells)return r;
 r={near:[],slots:[],end:{},swing:{},cells:new Map(),nodes:[],local:[],crowd:[],
  visible(p,q){
   return !this.moved||this.nav.clear(p.body,q.body);
  },
  move(p,dx,dz){
   // pursue() retries a blocked flank down the middle. Its third try
   // rounds to a street cell. Voxel maps have their own route for that.
   if(this.tries++>1||this.blocked&&(this.moved||this.locked))return;
   const e=p.body,b=this.end,nav=this.nav;
   // A landing, knockback or old snapshot can start inside several
   // neighbours. Separate along their combined normal, within one step.
   if(this.penetrating){
    const d=Math.sqrt(this.pushX**2+this.pushZ**2);
    if(d>.00001){
     const k=Math.min(1,this.stride/d);
     dx=this.pushX*k;dz=this.pushZ*k;
    }
   }
   if(this.close&&this.near.length){
    // The donor adds its passing step after projecting the shoulders.
    // Trim only the part of that final stride which would close a gap.
    for(let i=0;i<this.near.length;i++){
     const q=this.near[i],into=dx*q.nx+dz*q.nz-q.room;
     if(into>0){dx-=into*q.nx;dz-=into*q.nz;}
    }
    // A second shoulder can turn the slide back into the first one.
    // A boxed-in actor waits for a lane instead of squeezing through.
    let fraction=1;
    for(let i=0;i<this.near.length;i++){
     const q=this.near[i],dot=dx*q.nx+dz*q.nz;
     if(dot>q.room+1e-6)fraction=Math.min(fraction,q.room/dot);
    }
    dx*=fraction;dz*=fraction;
   }
   // hunt faces a hound along its displacement. A few millimetres of
   // residual pressure mustn't flip a planted muzzle through 180 degrees.
   if(e.kind===5&&this.near.length&&dx*dx+dz*dz<Math.min(.035,.13*this.stride)**2)return;
   b.x=e.x+dx;b.y=e.y;b.z=e.z+dz;
   for(let d=Math.hypot(dx,dz);d>.0001;d-=.19){
    if(!nav.advance(e,b,Math.min(.19,d),null)){
     this.blocked=true;break;
    }
    this.moved=true;
   }
   p[0]=e.x;p[1]=e.z;
  }};
 rooms.set(w,r);return r;
}

// One spatial index per writer tick. A 2.25 m cell covers the 1.72 m
// query plus a stride by a previously visited runner.
// Bound even a pile of coincident arrivals. Rotate the head of an
// overloaded cell so a late arrival cannot monopolise the next step.
function cell(e){
 return Math.floor(e.x/2.25)+1024*Math.floor(e.z/2.25);
}
function nearby(r,w,e){
 const {cells,nodes,local}=r,all=w.enemies,n=all.length;
 if(r.frame!==w.frame||r.roster!==all||r.count!==n){
  r.frame=w.frame;r.roster=all;r.count=n;cells.clear();
  for(let j=0;j<n;j++){
   const i=(j+(w.frame||0))%n,b=all[i];
   if(b.hp<=0||b.dead||b.action>=10||b.falling)continue;
   const k=cell(b);
   const node=nodes[i]??={};
   node.body=b;node.index=i;node.next=cells.get(k);cells.set(k,node);
  }
 }
 const key=cell(e);
 let used=0;
 for(let row=-1024;row<=1024;row+=1024)for(let col=-1;col<=1;col++){
  let limit=12;
  for(let node=cells.get(key+row+col);node&&limit--;node=node.next){
   const b=node.body;
   if(b===e||b.hp<=0||b.action>=10||b.falling||Math.abs(b.y-e.y)>.75)continue;
   const dx=b.x-e.x,dz=b.z-e.z;
   if(dx*dx+dz*dz>1.72**2)continue;
   // Projection order is significant. Keep the donor's roster order.
   let j=used++;
   while(j&&local[j-1].index>node.index){local[j]=local[j-1];j--;}
   local[j]=node;
  }
 }
 local.length=used;
 return local;
}

// Outbreak pursuit.js closingPace. Let a lone walker jog a blind
// stretch after the last shot. Use the actual footpath and fade by 7 m,
// with the normal ship catch-up and stair logic retaining priority.
const jog=5.6*zombiePace;
function closingPace(w,nav,e,p,d,dt,hidden){
 if(!nav.solo||w.left||w.enemies.length!==1||w.players.length!==1||p!==w.players[0]||
    e.kind||e.speed>=jog||e.windup||e.stuck||nav.map===5&&(e.y<0||d>=19))return e.speed;
 const a=record(e),s=record(p);
 if(a.hurryFrame!==w.frame-1)a.wait=a.extra=0;
 a.hurryFrame=w.frame;
 const quiet=hidden&&d>7&&d<48&&!e.hurtMs&&s.prevFrame===w.frame&&
  Math.hypot(p.x-s.prevX,p.z-s.prevZ)<.65*.05&&!p.rescueAt&&!p.line&&
  !(p.guardUntil>w.time)&&!p.gear.post&&!nav.bellChart&&!nav.bellBlocked&&
  w.lastCall?.stage!=='record'&&(!w.firstLight?.stage||w.firstLight.stage==='idle')&&
  !w.rain?.left&&!serviceNear(w,p,nav);
 a.wait=quiet?a.wait+dt:0;
 const target=a.wait>.35?(jog-e.speed)*Math.min(1,(d-7)/4):0;
 a.extra+=Math.max(-dt*10*zombiePace,Math.min(dt*7*zombiePace,target-a.extra));
 return e.speed+a.extra;
}

// Blend from the original .275 m hip to .39 m for an upright and
// .52 m for a hound. A turning muzzle and spurs need a stable envelope.
const packRange=12;
export function crowdRadius(e,weight=1){
 return scaleOf(e)*(.275+weight*(e.kind===5?.245:.115));
}

// Like entrySites' approach binding, this is local to one navigator.
// Keep the real goal for route searches, pool turns and blocked sweeps.
// Never apply the open step to a radio, an exit waypoint or a guest.
const bound=new WeakSet();
function packStride(w,nav,e,dt){
 if(!bound.has(nav)){
  bound.add(nav);
  const move=nav.move;
  nav.move=function(a,b,metres,crowd,supported){
   const world=state.outbreak;
   if(a.kind===5&&!a.crawl&&!a.action&&a.speed>0&&metres>0&&metres<=.4&&world&&
      state.outbreakNav===this&&crowd===world.enemies&&
      world.players.includes(b)){
    // A yielded bite can end just outside reach. Charge that motion
    // to this stride before following the survivor again.
    const stance=crowd.length>1?record(a):null;
    if(stance&&stance.yielded===world.frame){
     metres-=stance.yieldStep;
     if(metres<=.0001)return false;
    }
    const x=a.x,z=a.z,d=Math.hypot(x-b.x,z-b.z);
    if(d>1.21&&d<1.21+.34*a.speed+metres&&!(a.meleeClock>.34)&&
       !a.stuck&&!a.actionArg&&!a.falling&&!a.iceTicks&&!a.bowled&&
       !a.vx&&!a.vy&&!a.vz&&Math.abs(a.y-b.y)<.42&&!this.routes?.has(a)&&this.clear(a,b)){
     const goal=record(b);
     const retreat=goal.prevFrame===world.frame?((goal.prevX-b.x)*(x-b.x)+(goal.prevZ-b.z)*(z-b.z))/d:0;
     metres=canineStride(d,a.speed,metres,retreat);
    }
    if(crowd.length===1)return move.call(this,a,b,metres,crowd,supported);
    const r=surface(world),local=nearby(r,world,a);
    if(!local.length)return move.call(this,a,b,metres,null,supported);
    if(d>1.21&&d<packRange&&openPursuit(world,this,a,b,d,0,metres/a.speed,1,supported,local)!==undefined)
     return a.x!==x||a.z!==z;
    // Route steering only sees bodies within 1.1 m of a substep.
    // Reuse the same bounded search even on the distant approach.
    crowd=r.crowd;crowd.length=local.length;
    for(let i=0;i<local.length;i++)crowd[i]=local[i].body;
   }
   return move.call(this,a,b,metres,crowd,supported);
  };
 }
 if(e.action||e.actionArg||e.crawl||e.falling||e.iceTicks||e.bowled||e.vx||e.vy||e.vz||nav.routes?.has(e))return;
 // A planted bite skips move() entirely. If a landing or an old bank
 // already put two hounds on one spot, yield the unstepped one. The
 // current actor's distance has already been sampled by hunt().
 const pack=w.enemies.length>1,a=pack?record(e):null;
 if(pack)a.stepped=w.frame;
 for(let j=0;j<w.players.length;j++){
  const p=w.players[j];
  if(p.away||p.flightOwner||p.hp<=0||(p.x-e.x)**2+(p.z-e.z)**2+(p.y-e.y)**2>1.21**2)continue;
  const r=pack?surface(w):null,local=pack?nearby(r,w,e):null;
  if(!pack||a.yielded!==w.frame)canineFootwork(nav,e,p,dt,local,crowdRadius);
  if(!pack)return;
  for(let i=0;i<local.length;i++){
   const b=local[i].body;
   if(b.kind!==5||!(b.speed>0)||b.action||b.actionArg||b.crawl||b.iceTicks||b.bowled||b.vx||b.vy||b.vz||
      nav.routes?.has(b)||(p.x-b.x)**2+(p.z-b.z)**2+(p.y-b.y)**2>1.21**2)continue;
   const other=record(b);
   if(other.stepped===w.frame||other.yielded===w.frame)continue;
   let x=b.x-e.x,z=b.z-e.z;
   const d=Math.sqrt(x*x+z*z),gap=crowdRadius(e)+crowdRadius(b);
   if(d>=gap-.001||!nav.supported(b)||!nav.clear(e,b)||!nav.clear(e,p)||!nav.clear(b,p))continue;
   // Peel away around the survivor, never push a second muzzle inwards.
   const u=b.x-p.x,v=b.z-p.z,sign=x*v-z*u<0?-1:1;
   if(d<.00001){const angle=b.id*2.399963;x=Math.sin(angle);z=Math.cos(angle);}
   else if(u*x+v*z<.25*d){x=.7*u+sign*v;z=.7*v-sign*u;}
   else{x/=d;z/=d;}
   const end=r.end;
   end.x=b.x+x;end.y=b.y;end.z=b.z+z;
   const step=Math.min(.19,b.speed*dt,gap-d);
   if(nav.advance(b,end,step,null)){
    b.x=Math.fround(b.x);b.y=Math.fround(b.y);b.z=Math.fround(b.z);
    other.yielded=w.frame;other.yieldStep=step;
   }
  }
  break;
 }
}

// In the source's open chase a neighbour can only push within one
// stride of contact, or steer from the narrow strip ahead. Cull before
// clear() runs the terrain rays and the full swipe band. Widen the
// strip by the maximum change of either projection over the 1.24 m disc.
function neighbours(r,local,e,a,target,d,dt,pace,time){
 const {near:list,slots,nav}=r;
 const x=e.x,z=e.z,contact=d<=1.21;
 let u=0,v=0,pad=0;
 if(a.lunge){u=a.lunge.x;v=a.lunge.z;}
 else if(!contact){
  if(d<2.75&&a.speed>4*zombiePace&&time-a.chasedAt<.12){
   // A close turn is clamped about the previous yaw, even with lead.
   u=Math.sin(a.yaw);v=Math.cos(a.yaw);
   pad=1.24*7.5*dt;
  }else{
   u=(target[0]-x)/d;v=(target[1]-z)/d;
   if(d<17&&!(a.squeeze>time)){
    // Rotation by atan(offset/d) moves a unit vector by at most |offset/d|.
    const lead=e.kind&&a.track?.goal===target?2.15:0;
    pad=1.24*(Math.abs(a.flank)*1.16+lead)/d;
   }
  }
 }
 const ahead=.1-pad-1e-12,across=.65+pad+1e-12;
 // The longest upright stride is .94 + .12. Hurt only shortens it.
 const stride=r.stride=pace*dt*(a.phase==null?1:1.06*(a.hurt?.39:1));
 const weight=r.close=Math.max(0,Math.min(1,(packRange-d)*.5));
 const own=crowdRadius(e,weight);
 r.pushX=r.pushZ=0;r.penetrating=false;
 let n=0,front=weight&&!contact&&!a.lunge;
 for(let i=0;i<local.length;i++){
  const b=local[i].body,dx=b.x-x,dz=b.z-z,r2=dx*dx+dz*dz;
  if(!weight&&r2>1.24**2)continue;
  let gap=own+crowdRadius(b,weight);
  // A low head projects past the shoulders. Leave room for the muzzle
  // behind a biting hound, fading to normal width alongside its ribs.
  if(b.kind===5&&!contact&&d<3.25&&r2>1e-8&&(b.x-target[0])**2+(b.z-target[1])**2<=1.21**2){
   const along=dx*(target[0]-x)+dz*(target[1]-z);
   gap+=(e.kind===5?.34:.14)*along*along/(r2*d*d);
  }
  const reach=gap+stride;
  if(r2>reach*reach+1e-12&&(r2>1.24**2||contact||dx*u+dz*v<ahead||Math.abs(dz*u-dx*v)>across))continue;
  if(!nav.clear(e,b))continue;
  if(front&&(b.x-target[0])**2+(b.z-target[1])**2<d*d)front=false;
  // No footpaths or house here. The source only needs each admitted
  // neighbour's current position and scale, in the original roster order.
  const other=slots[n]??={p:[0,0],scale:1};
  other.p[0]=b.x;other.p[1]=b.z;
  // Only the donor's contact calculation sees the wider pair. Never
  // resize a hit volume or alter either actor's actual stride.
  other.scale=weight?gap/.275-a.scale:scaleOf(b);
  if(weight){
   const dist=Math.sqrt(r2),depth=gap-dist;
   if(dist>.00001){other.nx=dx/dist;other.nz=dz/dist;}
   else{const angle=e.id*2.399963;other.nx=Math.cos(angle);other.nz=Math.sin(angle);}
   other.room=-depth;
   if(depth>0){
    r.pushX-=depth*other.nx;r.pushZ-=depth*other.nz;
    if(depth>.067)r.penetrating=true;
   }
  }
  list[n++]=other;
 }
 if(n<list.length)list.length=n;
 if(weight){
  // An even ring can otherwise stop just outside bite range. Let the
  // front actor spend some of the padding. Followers keep the full gap.
  const give=front?(e.kind===5?.22:.12)*weight:0;
  if(front)r.penetrating=false;
  for(let i=0;i<n;i++){
   const q=list[i];
   q.scale-=give/.275;
   // An overlapped group needs some give to untangle. Limit how much
   // of that correction a third body can inherit in a single tick.
   q.room=r.penetrating?Math.max(.045,q.room+.09):Math.max(0,q.room+give);
  }
 }
}
// undefined delegates the entire move to the original map route. A
// boolean is the contact result returned by the donor, before lunge().
export function openPursuit(w,nav,e,goal,d,previous,step,rate,supported,local){
 if(!nav.advance||e.actionArg||e.falling||Math.abs(e.y-goal.y)>.52)return;
 const routed=nav.routes?.has(e);
 if(routed&&(w.left||w.enemies.length!==1||e.kind||!nav.solo))return;
 if(!supported&&!nav.supported(e))return;
 const dt=step*rate,hidden=!nav.clear(e,goal),pace=closingPace(w,nav,e,goal,d,dt,hidden);
 if(routed||hidden){
  if(pace<=e.speed||!nav.move||d<=7)return;
  const x=e.x,z=e.z;
  if(nav.move(e,goal,pace*step*rate,w.enemies,true)){
   e.yaw=Math.fround(Math.atan2(x-e.x,z-e.z));
   e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
  }
  e.pressing=0;
  return false;
 }
 const r=surface(w),a=actor(w,e),survivor=record(goal),target=survivor.p;
 r.nav=nav;r.moved=r.blocked=false;r.tries=0;r.locked=e.windup;
 a.kind=e.kind===5?'burnt':e.kind?'sprinter':'walker';a.scale=scaleOf(e);
 a.phase=e.stridePhase;a.hurt=(e.hurtMs||0)/1000;
 a.yaw=e.yaw+Math.PI;a.chasedAt=previous?w.time-step:-Infinity;
 a.flank=e.flank||0;a.pressing=(e.pressing||0)/1000;
 // A failed shoulder gives the centre line .42 s. A cut in the wall
 // or a change of quarry permits an immediate look at the flank again.
 const revision=nav.grid?.revision;
 if(!previous||a.revision!==revision)a.squeeze=0;
 a.revision=revision;
 if(e.windup){
  r.swing.x=-Math.sin(e.yaw);r.swing.z=-Math.cos(e.yaw);a.lunge=r.swing;
 }else a.lunge=null;
 // Last Ride Out checks object identity and elapsed time. Rehydrate only
 // the sample for this very player on the immediately preceding step.
 if(e.kind===1){
  const t=a.track??={};
  t.goal=previous&&survivor.prevFrame===w.frame&&e.leadSide!=null?target:null;
  t.x=survivor.prevX;t.z=survivor.prevZ;t.time=w.time-step;t.side=e.leadSide||0;
 }
 neighbours(r,local||nearby(r,w,e),e,a,target,d,dt,pace,w.time);
 const contact=pursue(a,r,target,target,d,r.near,dt,w.time,undefined,undefined,pace);
 if(r.blocked&&!r.moved&&!contact)return;
 // A queue on clear ground isn't a failed route to another deck.
 if(!r.moved&&!contact&&r.close&&r.near.length){e.progress=w.time;e.stuck=0;}
 e.pressing=Math.min(106,Math.round(a.pressing*1000));
 if(e.kind===1)e.leadSide=a.track.time===w.time?Math.fround(a.track.side):undefined;
 if(!e.windup)e.yaw=Math.fround(a.yaw>0?a.yaw-Math.PI:a.yaw+Math.PI);
 if(r.moved){e.x=Math.fround(e.x);e.z=Math.fround(e.z);e.y=Math.fround(e.y);}
 return contact;
}
