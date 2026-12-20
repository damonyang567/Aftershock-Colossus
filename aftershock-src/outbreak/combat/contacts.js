import {emerging} from '../emergence.js';
// Weapon rays, flight sweeps and delayed shots share the same contact
// ordering. Cover always wins ties, even when a limb crosses the wall.
import {brute,scaleOf} from './anatomy.js';
import {posed,currentPoses} from './poseContact.js';
import {anatomy,chordEnd} from './contactShapes.js';
export {brute,scaleOf};

export function contact(ctx, origin, dir, range, padding=0, preview=false) {
  const [ox,oy,oz] = origin;
  let [u,v,w] = dir;
  if (!(range>0) || !(padding>=0) || !Number.isFinite(ox+oy+oz+u+v+w+padding)) return null;
  // The hand and journal store f32. Their rounded direction can shift
  // a distant sphere intersection by centimetres. Use the same unit ray
  // as Terrain for all distances, including a reverse shoulder sweep.
  // A length error is multiplied by distance squared in a tangent test.
  if (Math.abs(u*u+v*v+w*w-1)>1e-15) {
    const n=Math.hypot(u,v,w);
    if (!(n>0) || !Number.isFinite(n)) return null;
    u/=n;v/=n;w/=n;
    dir=[u,v,w];
  }
  // Only the current hitscan pass can use a live pose. Flight, recovery
  // and sight history must work even on a page that never drew that bank.
  const animated=!preview&&!padding&&range===100&&currentPoses(ctx);
  let candidate=null, others=null;
  for (const a of ctx.enemies) {
    if (!(a.hp > 0) || a.dead) continue;
    const s=scaleOf(a), x=ox-a.x, y=oy-a.y, z=oz-a.z;
    const cy=y-.93*s, along=-(x*u+cy*v+z*w), bound=(animated?1.68:1.39)*s+padding;
    if (along < -bound || along > range+bound ||
        x*x+cy*cy+z*z-along*along > bound*bound) continue;
    // Outstretched hands, a crawling leg and the pack's snout can
    // all extend farther forward than a standing shoulder.
    const across=x*w-z*u,width=(animated?1.49:1.09)*s+padding+.000001;
    if (across*across>width*width*(u*u+w*w)) continue;
    // The conservative entrance distance is a lower bound. In a crowd
    // stop visiting actors as soon as all remaining bodies are farther
    // away than the nearest confirmed triangle.
    const pick=animated?{enemy:a,distance:Math.max(0,along-Math.sqrt(Math.max(0,
      bound*bound-x*x-cy*cy-z*z+along*along)))}:anatomy(a,x,y,z,u,v,w,s,range,padding,null,ctx.time);
    if (!pick) continue;
    if (!candidate || preview && byDepth(pick,candidate)<0) candidate=pick;
    else if (!preview) {
      if (!others) others=[candidate];
      others.push(pick);
    }
  }
  // A guest can see hundreds of loose bodies after a blast. Resolve
  // depth before querying any of them for limb clipping. Usually only
  // one candidate needs checking, regardless of the enemy array order.
  if (others) others.sort(byDepth);
  let best=null,wall,limit=range;
  for (let j=0;j<(others?others.length:candidate?1:0);j++) {
    let pick=others?others[j]:candidate;
    if (pick.distance>=limit || best && byDepth(best,pick)<=0) break;
    if(animated){
      const e=pick.enemy,top=best?Math.min(limit,best.distance+.00001):limit;
      // Rewind the same planted limbs on desktop, phone and authority.
      pick=emerging(e)?undefined:posed(ctx,e,origin,dir,top);
      // undefined means a pose was absent or retired. null is a verified
      // gap between real limbs and must remain a miss.
      if(pick===undefined)pick=anatomy(e,ox-e.x,oy-e.y,oz-e.z,u,v,w,scaleOf(e),top,0,null,ctx.time);
      if(!pick||best&&byDepth(best,pick)<=0)continue;
    }
    const d=pick.distance;
    if (visibleContact(ctx,pick,ox+u*d,oy+v*d,oz+w*d)) {best=pick;if(animated)continue;break;}
    // A display lead can wait for the writer to resolve clipped limbs.
    // Keep the full terrain ray, but never repeat the slit search here.
    if (preview) break;
    // Resolve the muzzle ray once on a clipped entry. It also bounds
    // retries on the physical arm and any other actors behind the sheet.
    if (wall===undefined) {
      wall=ctx.trace(ox,oy,oz,u,v,w,range)||null;
      if (wall) limit=(wall.distance??wall.d)-.00001;
      if (d>=limit){if(animated)continue;break;}
    }
    if(d>=limit)continue;
    const a=pick.enemy,s=scaleOf(a),x=ox-a.x,y=oy-a.y,z=oz-a.z;
    // A loose sheet can clip the head while the same ray reaches a
    // shoulder or the chest below it. Only on a clipped entry, order
    // the physical parts independently, including ties inside a sweep.
    const parts=[];
    anatomy(a,x,y,z,u,v,w,s,limit,0,parts,ctx.time);
    parts.sort(byDepth);
    for (const part of parts) {
      if (best && byDepth(best,part)<=0) break;
      const t=part.distance;
      if ((pick.posed || padding || part!==parts[0]) && visibleContact(ctx,part,ox+u*t,oy+v*t,oz+w*t)) {
        best=part;break;
      }
      // A sheet can hide just the front of the jaw. Search its exposed
      // chord before awarding the shot to a deeper shoulder or chest.
      const hit=exposedChord(ctx,part,origin,dir,Math.min(limit,best?.distance??limit));
      if (hit && (!best || byDepth(hit,best)<0)) best=hit;
    }
  }
  candidate=best;
  // Even a flush wall wins a tie. Never use the HUD pick or a previous
  // frame's surface: this is also run for every swept projectile segment.
  let distance=candidate?.distance??range;
  const h=wall===undefined?ctx.trace(ox,oy,oz,u,v,w,Math.min(range,distance+.0001)):wall;
  const t=h && (h.distance ?? h.d);
  if (h && t>=0 && t<=distance+.00001) {
    distance=t;candidate=null;
  } else if (!candidate) return null;
  return {enemy:candidate?.enemy??null,head:candidate?.head??false,side:candidate?.side??0,arm:candidate?.arm??0,
    distance,dx:u,dy:v,dz:w,x:ox+u*distance,y:oy+v*distance,z:oz+w*distance,
    windowFrame:!candidate&&!!h.windowFrame,ny:candidate?0:(h.ny??0),mat:candidate?0:(h.mat ?? h.m ?? 0),dynamic:!candidate&&!!(h.dynamic||h.body||h.bed)};
}

function byDepth(a,b) {
  return a.distance-b.distance || a.enemy.id-b.enemy.id;
}

// The writer certifies a single prior step on unchanged terrain. Resolve
// the whole old roster first. Removing a retired or interrupted runner
// before the depth test could give the shot to someone behind it.
export function previousContact(ctx,sample,origin,dir,hit) {
  const roster=sample.enemies;
  if (sample.steps!==1 || typeof sample.trace!=='function' || typeof sample.continuous!=='function' ||
      !Array.isArray(roster) || !roster.length || roster.length>24) return null;
  const ids=new Set();
  for (const a of roster) {
    if (!a || !Number.isInteger(a.id) || a.id<=0 || ids.has(a.id) || !(a.hp>0) || a.dead ||
        !Number.isFinite(a.x+a.y+a.z+a.hp+a.yaw)) return null;
    ids.add(a.id);
  }
  // The prior sight is two authoritative frames behind the incoming
  // firing step. Keep a wounded blocker at the same point in its fall
  // in both depth tests, rather than stepping it forward on a replay.
  const at=sample.time??ctx.time-.1;
  const old=contact({...sample,time:at},origin,dir,100);
  if (!old?.enemy || hit && hit.distance<=old.distance+.00001) return null;
  const a=old.enemy,b=ctx.enemies.find(e=>e.id===a.id);
  if (!b || !(b.hp>0) || b.dead || a.kind!==1 || b.kind!==1 || a.falling || b.falling ||
      a.vx || a.vy || a.vz || b.vx || b.vy || b.vz || a.y!==b.y ||
      !(Math.hypot(a.x-b.x,a.z-b.z)<=.335) || sample.continuous(a,b)!==true) return null;
  // Recheck even the clipped limb against the current solver. A slit can
  // admit the muzzle ray while blocking an entry point from its axis.
  const live=contact({enemies:roster,time:at,trace:ctx.trace},origin,dir,100);
  if (live?.enemy!==a || live.distance!==old.distance || live.head!==old.head || live.side!==old.side) return null;
  // Neither the runner's path nor the sight to its new axis may cross
  // cover. Credit the live object, preserving the original contact cue.
  if (blocked(ctx,origin[0],origin[1],origin[2],b.x,old.y,b.z) ||
      blocked(ctx,a.x,old.y,a.z,b.x,old.y,b.z)) return null;
  return {...old,enemy:b};
}
function blocked(ctx,x,y,z,X,Y,Z) {
  const u=X-x,v=Y-y,w=Z-z,d=Math.hypot(u,v,w);
  return d>0 && !!ctx.trace(x,y,z,u/d,v/d,w/d,d+.00001);
}

// A shoulder or head may cross a panel partway through its volume.
// The reverse ray bounds the same arm even for a sweep starting inside
// it. Never search beyond the first sheet, the sweep or a nearer actor.
function exposedChord(ctx,pick,origin,dir,range) {
  const [ox,oy,oz]=origin,[u,v,w]=dir;
  const a=pick.enemy,s=scaleOf(a),part=pick.part;
  let lo=pick.distance,hi=Math.min(range,lo+(part.d+2*part.r)*s+.0001);
  if (hi<=lo) return null;
  hi=chordEnd(a,part,origin,dir,hi,s);
  if (hi<=lo) return null;
  // A Dusk cut in steel is only 25 mm wide. A quarter of an arm
  // chord can step right over it. Probe across the face in 12.5 mm
  // building units. Keep the four checks for a near-radial shot that
  // hardly moves sideways along the sheet as it approaches the torso.
  const across=Math.abs((ox-a.x)*w-(oz-a.z)*u);
  const parts=across<.05 && Math.abs(v)<.1?4:Math.max(4,Math.ceil((hi-lo)/.0125));
  const step=(hi-lo)/parts;
  for (let i=1;i<=parts;i++) {
    const t=i===parts?hi:pick.distance+step*i;
    if (visibleContact(ctx,pick,ox+t*u,oy+t*v,oz+t*w)) {hi=t;break;}
    if (i===parts) return null;
    lo=t;
  }
  for (let i=0;i<9 && hi-lo>.0005;i++) {
    const t=(lo+hi)*.5;
    if (visibleContact(ctx,pick,ox+t*u,oy+t*v,oz+t*w)) hi=t;
    else lo=t;
  }
  const head=part.headFrom===null?pick.head:(oy+v*hi-a.y)/s>=part.headFrom;
  return {...pick,distance:hi,head};
}

function visibleContact(ctx,pick,px,level,pz) {
  const a=pick.enemy,s=scaleOf(a),hx=px-a.x,hz=pz-a.z;
  if(emerging(a)&&level<a.y+.002)return false;
  const outside=hx*hx+hz*hz>.23*.23;
  // Terrain.room guarantees a standing cylinder only for fixed spans.
  // Keep a vertical shot through a real bore directly over the same foot.
  const inside=Math.max(a.y+.35,Math.min(a.y+1.8,level));
  if (!outside && inside!==level && !exposed(ctx,[px,inside,pz],px,level,pz)) return false;
  // A moving plate can enter that cylinder between navigation steps.
  // Clip the spherical ends back to the actual capsule axis as well,
  // so a falling plate shields the crown even on a short padded sweep.
  const low=pick.part.lo,high=pick.part.hi;
  const y=a.y+Math.max(.35,Math.min(1.8,Math.max(low*s,Math.min(high*s,inside-a.y))));
  return exposed(ctx,[a.x,y,a.z],px,level,pz,!outside);
}

export function exposed(ctx,origin,x,y,z,dynamicOnly=false) {
  const [ox,oy,oz]=origin, u=x-ox,v=y-oy,w=z-oz,d=Math.sqrt(u*u+v*v+w*w);
  if (d<.001) return true;
  const h=ctx.trace(ox,oy,oz,u/d,v/d,w/d,d);
  return !h || (h.distance ?? h.d) >= d || dynamicOnly && !(h.dynamic||h.body||h.bed);
}

export function cue(ctx,p,kind,gun,point=p,mat=0) {
  const event={kind,owner:p.id,weapon:gun.id,tier:gun.tier||0,
    x:point.x,y:point.y,z:point.z,mat};
  if(kind>=102&&kind<=105&&point.enemy){
    event.victim=point.enemy.id;
    event.limb=point.side?2*point.side:point.arm||0;
  }
  ctx.emit(event);
}

// Velocity change in m/s. Incidence rather than shooter position determines
// a direct shell's shove; a near miss throws each victim away from the
// actual detonation. Armour dampens small-arms recoil, not the blast lift.
function impulseAt(p,a,gun,hit,blast,amount,time) {
  let dx=a.x-p.x,dz=a.z-p.z;
  if (blast && !hit.direct) {
    dx=a.x-hit.bx;dz=a.z-hit.bz;
    if (dx*dx+dz*dz<.0001) {dx=hit.dx;dz=hit.dz;}
  } else if (hit.dx!==undefined) {
    dx=hit.dx;dz=hit.dz;
  }
  const n=Math.hypot(dx,dz)||1;
  const mass=brute(a)?.76:1;
  let speed,lift;
  if (blast) {
    const falloff=Math.min(1,amount/gun.damage);
    const force=gun.energy==='rocket'?1:.76;
    speed=(4+10*falloff)*mass*force;
    lift=(3.3+4.25*falloff)*mass*force;
  } else if (gun.energy==='blade') {
    speed=(amount>gun.damage?10.5:5.2)*mass;
    lift=(amount>gun.damage?4.8:1.2)*mass;
  } else {
    speed=Math.min(4,.64+gun.damage*.012)*mass;
    lift=0;
  }
  // Instant attacks resolve at the step boundary. Deployed rounds can
  // arrive earlier even if the writer processes their owner last.
  return {x:dx/n*speed,y:lift,z:dz/n*speed,owner:p.id,at:time,fraction:hit.fraction??1};
}
export function hurt(ctx,p,gun,hit,amount,blast=false) {
  const a=hit.enemy,head=!!hit.head;
  if (!(a.hp>0) || a.dead) return false;
  const impulse=impulseAt(p,a,gun,hit,blast,amount,ctx.time);
  if (brute(a)) amount*=blast?2.55:head?1.35:.22;
  const kill=ctx.damage(a,amount,head,blast,hit.side||0,impulse);
  // A flesh cue has no surface material. Preserve its incident direction
  // in those same 24 exact bits so a moving shooter or an old checkpoint
  // can't turn the spray around after contact.
  const direct=!blast && hit.dy!==undefined;
  const x=direct?hit.dx:impulse.x,y=direct?hit.dy:impulse.y,z=direct?hit.dz:impulse.z;
  const scale=127/(Math.hypot(x,y,z)||1);
  const direction=Math.round(127+x*scale) | Math.round(127+y*scale)<<8 | Math.round(127+z*scale)<<16;
  cue(ctx,p,(kill?104:102)+(head?1:0),gun,hit,direction);
  return kill;
}
