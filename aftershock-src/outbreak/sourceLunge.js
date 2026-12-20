// Outbreak hunt.js. Keep the attack clock shared by the pose, voice and
// room snapshot. The first .34 s are the tell, the next .12 s the reach.
var clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));
var sprintScale = 0.9;
var slideSpeed = 11.6 * sprintScale;
export {slideSpeed};
export const reach = 1.21;
const hand = .62, release = 1.17, finish = 1.05;
// All four room rates advance in tenths of a millisecond. Remove the
// float32 carry before testing either edge of the advertised reach.
const roomClock = t => Math.round(t * 10000) / 10000;

// Spend a posted swipe immediately. bowledStep already sweeps the recoil
// against solid ground and yields to falls and weapon impulses. Keep the
// recovery on meleeClock too, which travels even in a full crew bank.
export function blastStagger(nav, source, e, now, strength) {
  const prior = e.bowled;
  if (prior?.brute === source.id || prior?.repulse || !(strength > 0 && strength <= 1)) return;
  const dx = e.x - source.x, dz = e.z - source.z, length = Math.hypot(dx, dz);
  if (!Number.isFinite(length) || !Number.isFinite(now)) return;
  const yaw = Number.isFinite(e.yaw) ? e.yaw : 0;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const force = .48 + strength * 1.1;
  // A vertical or coincident hit has no lateral normal. Recoil against
  // the attacker's facing instead of dividing by a zero-length vector.
  const x = Math.fround(force * (length ? dx / length : sin));
  const z = Math.fround(force * (length ? dz / length : cos));
  const side = Math.sign(z * sin - x * cos);
  const hold = .46 + .34 * strength;
  e.bowled = {brute:source.id, repulse:{x,z,left:1}, hurt:Math.fround(.25 + .12 * strength),
    staggerUntil:Math.fround(Math.max(now + hold, prior?.staggerUntil || 0)),
    impact:{at:Math.fround(now), shown:true, zone:'arm', side, direction:{x,y:0,z}}};
  e.meleeClock = Math.fround(Math.max(hold + .34, e.windup ? 0 : e.meleeClock || 0));
  e.windup = e.meleeRange = e.stuck = 0;
  e.progress = now;
  nav.routes?.delete(e);
}

export function inReachWindow(a, dt) {
  // Pursuit runs before the room deducts this stride from meleeClock.
  const prior = a.p.body?.meleeClock;
  if (prior == null) return true;
  const now = roomClock(prior - dt);
  return now >= finish && now <= release;
}
// From pursue(). The map supplies world height, occlusion and terrain movement.
export function contactRange(a,nav,goal,d2,house,car){
  const p = a.p;
  return !car && d2 <= reach && nav.visible(p, goal) && (!house?.entered.has(p) ||
    !house.entered.has(goal) || house.ground(...goal, goal) - house.ground(...p, p) <= .52);
}
function miss(a) {
  // A dodged hand cannot catch the player again on the next sample.
  // Preserve the unspent reach time so a dodge never speeds up the next tell.
  a.lunge = null;
  a.attack = .63 + Math.max(0, a.attack - finish);
  return false;
}
// From hunt(). The room adapter supplies time, positions, floor queries and cues.
export function sourceLunge(g,sound){
  function call(a, cue2) {
    // The room already emits its spatial cue from the posted attack time.
    if (!sound?.enemy) return;
    const d2 = Math.hypot(g.p[0] - a.p[0], g.p[1] - a.p[1]);
    if (d2 > 42) return;
    const bearing3 = ((a.p[0] - g.p[0]) * Math.cos(g.yaw) - (a.p[1] - g.p[1]) * Math.sin(g.yaw)) / (d2 || 1);
    sound.enemy(a.kind, cue2, 1 / (1 + 0.077 * d2), clamp(bearing3, -1, 1), a);
  }
  function lunge(a, peer, goal, d2, dt, nav, contact2, enemies, worldDt) {
    const swing = a.lunge;
    if (a.dead || a.entry || a.crossing || a.repulse || (peer || g).ride || a.frozenUntil > g.time ||
        g.time < a.staggerUntil || !peer && g.time < g.energy?.safeUntil) {
      if (swing) { a.lunge = null; a.attack = .46; }
      a.rangeGoal = null;
      return false;
    }
    if (!(dt > 0)) return false;
    if (swing) {
      if (worldDt === .05) a.attack = roomClock(a.attack);
      if (a.attack < finish || swing.target !== goal) return miss(a);
      // The hand is locked during the tell. It cannot use another
      // closing-speed sample until the recovery after this strike.
      if (a.attack > release) return false;
    }
    const continuous = !swing && a.rangeOrigin === a.p && a.rangeGoal === goal && Math.abs(g.time - a.rangeTime - worldDt) < 1e-8;
    const closing = continuous ? clamp(a.strideSpeed + (a.range - d2) / dt, 0, a.speed + slideSpeed) : 0;
    const u = goal[0] - a.p[0], v = goal[1] - a.p[1];
    a.rangeOrigin = a.p;
    a.rangeGoal = goal;
    a.rangeTime = g.time;
    a.range = Math.sqrt(u * u + v * v);
    a.strideSpeed = (d2 - a.range) / dt;
    if (!swing && (a.attack > .34 || d2 > 7 || d2 > reach + Math.max(.12, .32 * closing))) return false;
    const x2 = swing?.x ?? Math.sin(a.yaw), z2 = swing?.z ?? Math.cos(a.yaw);
    const forward = u * x2 + v * z2, side = Math.abs(u * z2 - v * x2);
    // Let a running hunter lead a moving target, but never post a tell
    // behind its back. At release only the advertised strip can connect.
    if (forward < 0 || side > (swing ? hand : Math.max(hand, forward * .75)))
      return swing ? miss(a) : false;
    // A closing stride can still arrive during follow-through. Cover at
    // contact, a sidestep or a blocking shoulder spends this swing.
    if (swing && !contact2) {
      if (d2 <= reach) return miss(a);
      // The room's routed chase samples contact before its final rush.
      // Only a real closing stride can qualify for the fresh sightline
      // and body-height tests below. Donor-only contact stays authoritative.
      if (a.range > reach || !a.p.body || !goal.body) return false;
    }
    if (!nav.visible(a.p, goal)) return swing ? miss(a) : false;
    const limit = Math.min(forward, 1.08);
    for (const b of enemies) {
      if (a === b || b.low || b.entry || b.dead) continue;
      const dx = b.p[0] - a.p[0], dz2 = b.p[1] - a.p[1], ahead = dx * x2 + dz2 * z2;
      if (ahead <= .16 || ahead >= limit || Math.abs(dx * z2 - dz2 * x2) >= .32) continue;
      // Match pursuit's same-floor crowd test on stacked ship decks.
      if (b.p.body && a.p.body && Math.abs(b.p.body.y - a.p.body.y) > .75) continue;
      if (nav.visible(a.p, b.p)) return swing ? miss(a) : false;
    }
    if (swing) {
      const floor3 = g.H(...goal, goal) - g.H(...a.p, a.p);
      const hit = a.crawl ? Math.abs(floor3 + (peer ? peer.jump || 0 : g.jump)) < .52 : Math.abs(floor3) < 1.12;
      if (!hit) return miss(a);
      a.lunge = null;
      return true;
    }
    // Even point-blank first acquisition owes the full warning.
    a.lunge = { target: goal, x: x2, z: z2 };
    a.attack = 1.51;
    call(a, "lunge");
    return false;
  }
  return lunge;
}
