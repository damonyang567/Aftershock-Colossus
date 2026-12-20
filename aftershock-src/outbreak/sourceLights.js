// Outbreak powerReply.js and katana.js. Preview and activation run the
// same selection, with fresh sightlines against the current gate poses.
import {zombiePace} from './encounters.js';
import {interrupt} from './melee.js';
import {breakRush} from './sourcePursuit.js';

const spans = [0, 1.1, 1.86, 2.13, 2.4];
// The room clears windup when it installs iceTicks. Release the posted
// attack first, whether the effect wrapped a body or its position.
export function freeze(a, until) {
  if (a.frozenUntil >= until) return;
  const body = a.body || a.p.body;
  if (body?.windup) interrupt(body);
  if (a.lunge) { a.lunge = null; a.attack = .46; }
  a.frozenUntil = until;
}

function chain(g) { return selectLinks(g, false); }
function stringLights(g) { return selectLinks(g, true); }
function selectLinks(g, fire) {
  const run = g.runStats, nav = g.nav;
  if (g.state !== "wave" || g.coop || g.bot || g.benchmark || !run || run.demo || run.coop ||
      run.rushHour || !(g.health > 0) || g.downTime || !g.actors?.length || !nav?.visible ||
      !nav.move || g.boss || g.carillon?.pulse || g.undertow?.call || g.highWater?.current) return;
  const links = [], inside = g.world?.house?.entered, actors = g.actors;
  // The room caps the cast at 24. Share each operator ray across hops
  // within this query only. Larger donor rosters fall back to live rays.
  let from = g.p, seen = 0, hidden = 0, swipes = 0, missed = -1;
  function visible(i, hop) {
    const p = actors[i].p, bit = i < 32 ? 1 << i : 0;
    if (hidden & bit) return false;
    if (!(seen & bit)) {
      if (inside?.has(p) || !nav.visible(g.p, p)) {
        hidden |= bit;
        return false;
      }
      seen |= bit;
    }
    return !hop || nav.visible(hop, p);
  }
  while (links.length < 4) {
    const lead = !links.length, radius2 = lead ? 16 : 25, hop = lead ? null : from;
    let next = -1, traced = -1, best = radius2, warned = false;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i], bit = i < 32 ? 1 << i : 0;
      if (hidden & bit || i === missed || !a?.p) continue;
      const p = a.p, dx = p[0] - from[0], dz = p[1] - from[1], d2 = dx * dx + dz * dz;
      // Prioritize posted hands at every hop. Classify the room once.
      let swinging = !!(swipes & bit);
      if (lead && missed < 0 || !bit) {
        const body = a.body || p.body;
        if (a.dead || a.special || a.boss || a.entry || a.crossing || a.repulse ||
            a.frozenUntil > g.time || a.kind !== "walker" && a.kind !== "sprinter" ||
            a.chasedAt == null || body?.bowled?.repulse ||
            (lead ? d2 : (p[0]-g.p[0])**2 + (p[1]-g.p[1])**2) > 7.5**2) {
          hidden |= bit;
          continue;
        }
        swinging = !!(body?.windup || a.lunge);
        if (swinging) swipes |= bit;
      }
      if (!(d2 <= radius2)) continue;
      if (warned && !swinging || swinging === warned && d2 > best) continue;
      if (!lead && links.includes(a)) continue;
      // Find one visible lead before deferring rays to the winner. In a
      // sealed room that's one scan. A blocked winner gets one retry
      // with live rays, never a fresh scan per obstructed candidate.
      if (missed >= 0 || lead && next < 0) {
        if (!visible(i, hop)) continue;
        traced = i;
      }
      next = i;
      best = d2;
      warned = swinging;
    }
    if (next < 0) break;
    if (traced !== next && !visible(next, hop)) { missed = next; continue; }
    missed = -1;
    links.push(actors[next]);
    from = actors[next].p;
  }
  if (links.length) return fire ? strike(g, links, visible) : links;
}

function strike(g, links, visible) {
  const at = g.time, span = spans[links.length], end = at + span;
  for (const a of links) {
    freeze(a, at + .06);
    const dx = a.p[0] - g.p[0], dz = a.p[1] - g.p[1], d = Math.sqrt(dx * dx + dz * dz);
    // If both sets of feet coincide, shove back along the hunter's facing.
    a.repulse = {
      x: 1.35 * (d ? dx / d : -Math.sin(a.yaw || 0)),
      z: 1.35 * (d ? dz / d : -Math.cos(a.yaw || 0)), left: 1
    };
  }
  breakRush(g, links, g.nav, visible);
  if (g.padActive) g.pad?.rumble?.();
  return { at, span, links, update() {
    if (g.time < at || end - g.time <= 1e-8 || g.state !== "wave" || g.coop || g.bot) return false;
    const until = Math.min(end, g.time + .06), inside = g.world?.house?.entered;
    for (let i = 0; i < links.length; i++) {
      const a = links[i], other = links[i ^ 1] || links[i - 1];
      if (a.dead || a.entry || a.crossing || inside?.has(a.p)) continue;
      a.frozenUntil = Math.max(a.frozenUntil || 0, until);
      if (a.repulse || a.frozenUntil > until || !a.gait || !other || other.dead ||
          other.entry || other.crossing || inside?.has(other.p)) continue;
      a.yaw = Math.atan2(other.p[0] - a.p[0], other.p[1] - a.p[1]);
    }
    return true;
  } };
}

function repel(a, nav, dt) {
  const r = a.repulse;
  if (!r || !(dt > 0)) return;
  const before = r.left;
  r.left = before - dt / .19;
  if (r.left < 1e-8) r.left = 0;
  const step = (before * before - r.left * r.left) * zombiePace;
  nav.move(a.p, r.x * step, r.z * step);
  if (!r.left) a.repulse = null;
}
export {chain,stringLights,repel};
