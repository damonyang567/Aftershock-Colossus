// Spawn snapshots carry a fixed pool per survivor. No per-shot shared
// things or unbounded projectile history. Age is measured in 60 Hz ticks,
// just like Aftershock's solid/rocket and solid/tools.flight.
import {barrel,thrust,zeroRocket} from '../../solid/rocket.js';
import {contact,cue,exposed,hurt} from './contacts.js';
import {levelFor,scaleOf} from './anatomy.js';
import {emerging} from '../emergence.js';
import {stats} from './arsenal.js';
import {queueImpact} from './surfaceQueue.js';

// One complete span of the original flight codes. The Sunspot tag
// preserves every tier, seed bit and rocket/pulse discriminator. Even
// the largest tagged code remains an exact integer in a float32 bank.
const slots=8,sunTag=12*262144,openRange=36;
export function impactSeed(playerId,flightSeed,worldSeed) {
  return (Math.imul(playerId,1664525)^flightSeed^Math.imul(worldSeed,31))>>>0;
}
// A rocket can land before a guest reads the ignition, or change seats
// on the same tick as another launch. The unused launch material carries
// 9 bits of heading, 8 of elevation and 7 from the identity-stable key.
// All values fit an f32 integer. Zero stays reserved for older cues.
export function ignitionCode(owner,seed,dx,dy,dz) {
  const key=impactSeed(owner,seed,0);
  const tag=(key^(key>>>13)^(key>>>25))&127;
  return headingCode(tag,dx,dy,dz);
}
function headingCode(tag,dx,dy,dz) {
  const yaw=Math.round(Math.atan2(dx,dz)*256/Math.PI)&511;
  const tilt=127+Math.round(Math.atan2(dy,Math.hypot(dx,dz))*254/Math.PI);
  return 1+(tag<<17)+(tilt<<9)+yaw;
}
export function ignitionDirection(code) {
  const yaw=((code-1)&511)*Math.PI/256;
  const tilt=(((code-1)>>>9&255)-127)*Math.PI/254;
  const flat=Math.cos(tilt);
  return {dx:Math.sin(yaw)*flat,dy:Math.sin(tilt),dz:Math.cos(yaw)*flat};
}
export function retireFlight(g,i) {
  g.flights&=~(1<<i);
  g['x'+i]=g['y'+i]=g['z'+i]=g['u'+i]=g['v'+i]=g['w'+i]=g['b'+i]=g['f'+i]=0;
}
export function flightGear(g) {
  g.flights=0;
  for (let i=0;i<slots;i++) retireFlight(g,i);
  return g;
}
function flightSeed(code,age) {
  return Math.floor((code%sunTag)/12)*16384+Math.floor((age%1)*16384);
}
// Below the 14 seed bits, a quarter unit marks a conflict at launch.
// An imported motor gets a half unit instead. Neither changes the seed
// or whole tick seen by prior readers. At age 256 the quarter rounds
// to the even, unmarked value, long after the six-step display window.
const adjusted=1/65536,imported=2/65536;
export function matchesLaunch(g,i,seed,expected) {
  const mark=(g['f'+i]*65536)&3;
  if (!mark) return seed===expected;
  // Only the launcher's own adjusted round can differ from its serial.
  // A visitor may rebase to the exact unadjusted seed after a merge.
  const offset=(seed^expected)>>>0;
  // Up to 80 starting flights plus ten triggers in each of the
  // writer's four catch-up steps can occupy this batch's keys.
  return mark===1 && offset>0 && offset<=(slots+4)*10;
}
export function projectile(g,i) {
  const code=g['b'+i], b=code%12, age=g['f'+i];
  const round={x:g['x'+i],y:g['y'+i],z:g['z'+i],dx:g['u'+i],dy:g['v'+i],dz:g['w'+i],
    age,tier:b%6,kind:b<6?0:1,seed:flightSeed(code,age)};
  if (code>=sunTag && round.kind) round.sunspot=true;
  round.age=Math.floor(age);
  if (!round.kind) thrust(round);
  else {round.vx=46*round.dx;round.vy=46*round.dy;round.vz=46*round.dz;}
  return round;
}
// Two pages can learn that they share a visitor while rounds are in the
// air. Preserve the original strike key, even if a prior checkpoint still
// shows the other owner. The 18 high bits of a rebased seed fit above the
// twelve kind/tier codes (max 3,145,727, exactly representable in f32).
// Pass the same gear object on both sides for a pure identity change.
export function mergeFlights(player,extra) {
  const dst=player.gear,src=extra.gear;
  if (!src.flights) return 0;
  const delta=Math.imul(player.id,1664525)^Math.imul(extra.id,1664525);
  let moved=0;
  for (let kind=0;kind<2;kind++) for (let i=0;i<slots;i++) {
    if (!(src.flights&(1<<i)) || +(src['b'+i]%12>=6)!==kind) continue;
    let j=i;
    if (src!==dst) {
      j=0;
      while (j<slots && (dst.flights&(1<<j))) j++;
      if (j===slots) return moved;
      for (const k of ['x','y','z','u','v','w']) dst[k+j]=src[k+i];
      dst.flights|=1<<j;
    }
    const b=projectile(src,i),seed=(b.seed^delta)>>>0;
    dst['b'+j]=(b.sunspot?sunTag:0)+kind*6+b.tier+12*(seed>>>14);
    dst['f'+j]=b.age+(seed&16383)/16384+(kind?0:imported);
    if (src!==dst) retireFlight(src,i);
    moved++;
  }
  return moved;
}
// The writer posts every strike under one radio. Different shot counts
// can cancel the owner bits in the seed, hiding one hit as a duplicate.
// Reserve the key before the first snapshot, including away shooters.
// Bullets and Comets both post tool 70. Check accepted cuts as well
// as launches so either trigger order keeps its own receipt.
export function strikeOffset({players,posted,seed:worldSeed},key,comet=true) {
  if (!players && !posted?.size) return 0;
  let reserved;
  for (const p of players||[]) {
    const g=p.gear;
    let mask=g.flights;
    while (mask) {
      const i=31-Math.clz32(mask&-mask);
      mask&=mask-1;
      const code=g['b'+i];
      if ((code%12>=6)!==comet) continue;
      const other=flightSeed(code,g['f'+i]);
      const delta=(key^impactSeed(p.id,other,worldSeed))>>>0;
      if (delta<slots*players.length+(posted?.size||0)) (reserved??=new Set()).add(delta);
    }
  }
  // A prior impact can already have left its slot on this very bank
  // stamp. The next host will still see its receipt during election.
  let offset=0;
  while (reserved?.has(offset) || posted?.has(2*((key^offset)>>>0)+(comet?0:1))) offset++;
  return offset;
}
// A clear sight has no measured range. Zero it across the street instead
// of lifting a near miss over the pack to reach an imaginary 190 m wall.
// A real face gets the launcher's iterative long-range drop correction.
// The display and the writer must agree before the first motor tick.
export function rocketBore(ctx,origin,dir,ads,preview=false) {
  const [ox,oy,oz]=origin,[dx,dy,dz]=dir;
  const hit=contact(ctx,origin,dir,190,0,preview);
  const aim={ox,oy,oz,dx,dy,dz,alt:ads>.5,
    x:hit?hit.x:ox+dx*openRange,y:hit?hit.y:oy+dy*openRange,z:hit?hit.z:oz+dz*openRange};
  if (hit && hit.distance>=40) zeroRocket(aim);
  const shot=barrel(aim);
  const u=shot.x-ox,v=shot.y-oy,w=shot.z-oz,d=Math.hypot(u,v,w);
  // At point blank range wait for confirmation before drawing an
  // offset tube. The real round travels from the eye into the blocker.
  if (d<=.001) return preview?null:shot;
  if (contact(ctx,origin,[u/d,v/d,w/d],d+(preview ? .001 : 0),0,preview))
    return preview?null:{x:ox,y:oy,z:oz,dx:u/d,dy:v/d,dz:w/d};
  return shot;
}
export function launch(ctx,p,gun,origin,dir,seed) {
  const g=p.gear;
  let i=0;
  while (i<slots && (g.flights&(1<<i))) i++;
  if (i>=slots) return;
  const comet=gun.energy==='comet';
  const shot=comet?{x:origin[0],y:origin[1],z:origin[2],dx:dir[0],dy:dir[1],dz:dir[2]}:
    rocketBore(ctx,origin,dir,g.ads);
  const offset=strikeOffset(ctx,impactSeed(p.id,seed,ctx.seed),comet);
  seed^=offset;
  g.flights|=1<<i;
  // The successor reads float32. Start and resume from exactly the
  // same coordinates even if takeover occurs on the launch frame.
  g['x'+i]=Math.fround(shot.x);g['y'+i]=Math.fround(shot.y);g['z'+i]=Math.fround(shot.z);
  g['u'+i]=Math.fround(shot.dx);g['v'+i]=Math.fround(shot.dy);g['w'+i]=Math.fround(shot.dz);
  // Use the same full 32-bit key as mergeFlights. Truncation here
  // could alias two shooters, or repeat after 16,384 trigger pulls.
  g['b'+i]=(gun.id===15?sunTag:0)+(comet?6:0)+gun.tier+12*(seed>>>14);
  // The low 14 bits fit below one tick even at maximum age in f32.
  g['f'+i]=(seed&16383)/16384+(!comet && offset?adjusted:0);
  cue(ctx,p,101,gun,shot,comet?0:ignitionCode(p.id,seed,g['u'+i],g['v'+i],g['w'+i]));
}

// On election a checked impact can outlive its last survivor bank.
// The caller consumes that receipt once. Resolve the same contact and
// cover tests here without sending another cut, explosion or ignition.
export function recoverBlast(ctx,carrier,b,hit,dir,fraction) {
  const gun=stats(b.kind?b.sunspot?15:11:2,b.tier),[dx,dy,dz]=dir;
  const {x,y,z}=hit,p=ctx.credit||carrier;
  // A breached face may be gone when its receipt is read. Use the
  // same wire point for falloff and shove, but retain the exact face
  // for exposure so rounding cannot put the ray behind thin cover.
  const bx=Math.fround(x),by=Math.fround(y),bz=Math.fround(z);
  // Splash samples begin on the approach side, never inside the wall.
  const back=Math.min(.012,hit.distance);
  const origin=[x-back*dx,y-back*dy,z-back*dz];
  // Keep the writer's actor slots, including rows killed earlier in
  // this volley. The worker may already have removed their cover on
  // takeover, even exposing a new apparent direct hit.
  const shielded=ctx.shielded||0,verified=ctx.verifiedBlast===true;
  // Sunspot limits splash on a close floor shot. Its base radius is
  // unchanged. A certified blast already records the correct victims,
  // even if the floor itself has disappeared by the next host election.
  let radius=gun.radius;
  if (b.sunspot && b.tier && !verified && !hit.enemy && hit.ny>.5) {
    const travel=(b.age*46/60+hit.distance)*Math.hypot(b.dx,b.dz);
    if (travel<3) radius=2.65+(radius-2.65)*travel/3;
  }
  // A splash kill can set off a bloater. Resolve the body the nose
  // actually struck before a chain reaction can take that kill. Keep
  // the original indices for crew receipts and the remaining victims.
  const primary=verified?(ctx.direct||0)-1:hit.enemy?ctx.enemies.indexOf(hit.enemy):-1;
  const reach2=radius*radius;
  for (let slot=primary>=0?-1:0;slot<ctx.enemies.length;slot++) {
    if (slot===primary) continue;
    const i=slot<0?primary:slot;
    const a=ctx.enemies[i],bit=1<<i;
    if (!a || !(a.hp>0) || a.dead || (verified?!(ctx.victims&bit):shielded&bit)) continue;
    // Outbreak energy.js rejects distant actors on the street plane
    // before sampling a crawl or emergence pose and checking cover.
    const direct=i===primary,rx=a.x-bx,rz=a.z-bz,flat2=rx*rx+rz*rz;
    if (flat2>reach2 && !direct) continue;
    const h=levelFor(a,1.13,ctx.time);
    if(!Number.isFinite(h))continue;
    // The original pulse falloff is measured from the fixed torso
    // point above the feet. Only the cover test uses the current pose.
    // Retain physical heights on emerging actors and the ship launcher.
    const low=a.crawl || a.kind===3 || a.kind===5 || a.low;
    const height=b.kind&&!emerging(a)?a.y+.13+(low?.56:1)*scaleOf(a):h;
    const dy=height-by,d2=flat2+dy*dy;
    if (d2>reach2 && (!direct || verified)) continue;
    // A confirmed original victim may now be behind loose steel from
    // this very blast. Only a checked roster can bypass today's trace.
    if (!verified) {
      if (!direct && !exposed(ctx,origin,a.x,h,a.z)) {
        ctx.shielded|=bit;
        continue;
      }
      ctx.victims|=bit;
      if (direct) ctx.direct=i+1;
    }
    // Keep Last Light's linear pulse falloff, including Sunspot's
    // full-strength short hop. Rockets drive a harder inner shock with
    // the same 31% rim, cover, damage ceiling and structural footprint.
    const falloff=direct?0:b.kind?Math.sqrt(d2)/gun.radius:d2/reach2;
    hurt(ctx,p,gun,{enemy:a,x:a.x,y:h,z:a.z,bx,bz,dx,dz,direct,fraction},gun.damage*(1-.69*falloff),true);
  }
  return gun;
}
function detonate(ctx,carrier,b,hit,dir,fraction) {
  // Surplus rounds can still occupy the departing page's slots. Keep
  // their journal identity, but use the survivor's credit and cut budget.
  const seed=impactSeed(carrier.id,b.seed,ctx.seed),p=ctx.credit||carrier;
  ctx.shielded=ctx.victims=ctx.direct=0;
  const gun=recoverBlast(ctx,carrier,b,hit,dir,fraction);
  const {x,y,z}=hit,[dx,dy,dz]=dir;
  if (b.kind) {
    // A pulse has only one impact cue. Its spare tag holds the struck
    // material, even when the shooter left or the cut budget is full.
    cue(ctx,p,114,gun,hit,hit.mat?headingCode(hit.mat,dx,dy,dz):0);
    if (!hit.enemy) {
      // A town sash can disappear entirely before a new writer sees
      // the receipt. Only the synchronous cut needs its material hint.
      ctx.glass=hit.mat===10||hit.mat===47;
      queueImpact(ctx,p,hit,[b.x,b.y,b.z],dir,3,seed);
      ctx.glass=false;
    }
  } else if (ctx.strike) {
    ctx.strike({tool:71,mat:0,owner:p.id,seed,x,y,z,ox:b.x,oy:b.y,oz:b.z,dx,dy,dz});
  }
  // A pulse hitting flesh or a denied cut has no strike to consume it.
  ctx.shielded=ctx.victims=ctx.direct=0;
}
// Commit free flight immediately. Leave a hit at its starting checkpoint
// until earlier detonations have resolved against this step's cover.
function sweep(ctx,p,i,dt) {
  const g=p.gear;
  const b=projectile(g,i);
  const ticks=Math.max(1,Math.round(dt*60));
  // Comets have constant velocity, so one sweep replaces three
  // identical collinear queries. A motor burn still needs every tick.
  const stride=b.kind?ticks:1;
  for (let j=0;j<ticks;j+=stride) {
    // Sweep all the way to the point the next authority tick will
    // read. Rounding only after the trace can place a Comet on the
    // far sheet with zero entry distance, losing the cut and splash.
    let x=b.x+b.vx*stride/60,y=b.y+b.vy*stride/60,z=b.z+b.vz*stride/60;
    const checkpoint=j+stride===ticks;
    if (checkpoint) {
      x=Math.fround(x);y=Math.fround(y);z=Math.fround(z);
    }
    const dx=x-b.x,dy=y-b.y,dz=z-b.z,length=Math.hypot(dx,dy,dz);
    const dir=[dx/length,dy/length,dz/length];
    // Space.ray excludes the endpoint. Include surfaces rounding to
    // that same checkpoint, too, or the next journal entry can have
    // identical start and hit words. Never extend into a distinct cell.
    const hit=contact(ctx,[b.x,b.y,b.z],dir,length+(checkpoint ? .00003 : 1e-9),b.kind?.09:.043);
    if (hit && (hit.distance<=length+1e-9 || !hit.enemy &&
        Math.fround(hit.x)===x && Math.fround(hit.y)===y && Math.fround(hit.z)===z)) {
      // All splash victims share the time of the actual contact. A
      // Comet sweeps the full step at once, a rocket one tick at a time.
      const fraction=(j+stride*Math.min(1,hit.distance/length))/ticks;
      return {ctx,p,i,b,hit,dir,fraction};
    }
    b.x=x;b.y=y;b.z=z;
    b.age+=stride;
    if (b.age>=(b.kind?96:324)) {retireFlight(g,i);return;}
    if (!b.kind) thrust(b);
  }
  g['x'+i]=b.x;g['y'+i]=b.y;g['z'+i]=b.z;
  g['f'+i]=b.age+g['f'+i]%1;
}

function scan(ctx,p,dt,pending) {
  let mask=p.gear.flights;
  while (mask) {
    const i=31-Math.clz32(mask&-mask);
    mask&=mask-1;
    const shot=sweep(ctx,p,i,dt);
    if (shot) (pending??=[]).push(shot);
  }
  return pending;
}

// Earliest contact first, with stable owner and slot order for exact ties.
// An earlier blast can retire a later round's target. Only that round
// needs a new sweep, and every retry excludes at least one dead actor.
function later(a,b) {
  return b.fraction-a.fraction ||
    (b.owner??(b.ctx.credit||b.p).id)-(a.owner??(a.ctx.credit||a.p).id) ||
    (b.carrier??b.p.id)-(a.carrier??a.p.id) || b.i-a.i;
}
function resolve(pending,dt,recover,locate) {
  if (!pending) return;
  if (pending.length>1) pending.sort(later);
  // Revisit screened receipts before choosing the next contact. The
  // rounded endpoint can lie on either side of a tied live rocket.
  let screened=locate && pending.some(shot=>shot.occluder);
  while (pending.length) {
    if (screened) {
      screened=false;
      let changed=false;
      for (const shot of pending) if (shot.occluder) {
        if (!shot.occluder.hp || shot.occluder.dead) {
          shot.occluder=null;
          locate(shot);
          const fraction=shot.elapsed/3;
          if (fraction!==shot.fraction) {shot.fraction=fraction;changed=true;}
        }
        if (shot.occluder) screened=true;
      }
      if (changed && pending.length>1) pending.sort(later);
    }
    const item=pending.pop();
    // A recovered contact already spent its slot and structural edit.
    if (item.elapsed!==undefined) {recover(item);continue;}
    const {ctx,p,i,b,hit,dir,fraction}=item;
    if (hit.enemy && (!(hit.enemy.hp>0) || hit.enemy.dead)) {
      const next=sweep(ctx,p,i,dt);
      if (next) {
        let at=pending.length;
        while (at && later(next,pending[at-1])<0) at--;
        pending.splice(at,0,next);
      }
      continue;
    }
    detonate(ctx,p,b,hit,dir,fraction);
    retireFlight(p.gear,i);
  }
}

export function advanceFlights(ctx,p,dt) {
  resolve(scan(ctx,p,dt),dt);
}

// All deployed rounds share a step, even after their shooter leaves.
// Empty steps allocate no queue. At most ten seats have eight rounds each.
export function advanceCrewFlights(players,context,dt,recovered,recover,locate) {
  // A Comet hitting flesh has no journal entry. Keep it ahead of a
  // later posted blast after election, even if both hit the same actor.
  // Consume the validated list in place. Elapsed counts 60 Hz legs
  // from the last bank, including any beyond the first resumed step.
  let pending=recovered;
  if (recovered) for (const shot of recovered) shot.fraction=shot.elapsed/3;
  for (const p of players) if (p.gear.flights) pending=scan(context(p),p,dt,pending);
  resolve(pending,dt,recover,recovered&&locate);
}
