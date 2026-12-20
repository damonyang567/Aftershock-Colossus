// Last Ride Out 2 / src/washDay.js
import {freeze} from './sourceLights.js';

function washDay(g, west2, nav, sound) {
  const gates = west2.gardenGates || [];
  const solo = () => !g.coop && !g.bot && !g.benchmark && g.runStats && !g.runStats.demo && !g.runStats.coop && !g.runStats.rushHour;
  let used = 0, wash, previous, x2, z2, round2 = 0, onGate, approach;
  function ready3() {
    return g.wave !== used && g.state === "wave" && g.world === west2 && solo() && g.health > 0 &&
      !g.ride && !g.stumble && !g.downTime && !g.portalDelay &&
      !g.quest?.firstLight && !g.rainCheck?.active && !west2.house?.entered.has(g.p);
  }
  function reset() {
    // Relocking a cut invalidates the sweep, never the spent wave.
    previous = onGate = wash = null;
  }
  function cross(gate2, sign4) {
    const [u, v] = gate2.n, dx = u * sign4, dz2 = v * sign4, [gx, gz] = gate2.p;
    const crowd = [];
    for (const a of g.actors) {
      if (a.dead || a.entry || a.crossing || a.boss || a.kind === "heavy" || a.charge || a.fuse ||
          a.repulse || a.body?.bowled?.repulse || a.frozenUntil > g.time || west2.house?.entered.has(a.p)) continue;
      const ax = a.p[0] - gx, az = a.p[1] - gz;
      if (ax * dx + az * dz2 >= 0 || ax * ax + az * az > 100 || !nav.visible(g.p, a.p)) continue;
      crowd.push(a);
    }
    if (crowd.length < 2) return;
    used = g.wave;
    wash = { gate: gate2, dir: [dx, dz2], at: g.time, crowd };
    for (const a of crowd) freeze(a, g.time + 3);
    g.stamina = 1;
    const pan = Math.cos(g.yaw) * -dx + Math.sin(g.yaw) * dz2;
    sound.washDay?.(pan, crowd.length);
    if (!g.noticeTime || g.notice?.includes("GARDEN LOOP COMPLETE")) {
      g.notice = "WASH DAY   /   " + crowd.length + " TANGLED";
      g.noticeTime = 1.85;
    }
  }
  function update() {
    if (wash && (g.time < wash.at || g.time - wash.at >= 3.6 - 1e-8 ||
        wash.gate.mounted === false || g.world !== west2 || !solo())) wash = null;
    if (!ready3()) {
      previous = onGate = null;
      return;
    }
    const [px, pz] = g.p;
    let touching = null;
    if (previous === g.p && round2 === g.wave && (px - x2) ** 2 + (pz - z2) ** 2 <= 1.5 ** 2) {
      for (const gate2 of gates) {
        const [gx, gz] = gate2.p, [u, v] = gate2.n;
        if (Math.abs(px - gx) > 4 || Math.abs(pz - gz) > 4 || gate2.open === false ||
            gate2.passable === false || gate2.mounted === false) continue;
        const from = (x2 - gx) * u + (z2 - gz) * v, to = (px - gx) * u + (pz - gz) * v;
        // Landing exactly on the line is not a crossing. Remember the
        // approach only while the player stays between these hinges.
        const side = from || (onGate === gate2 ? approach : 0);
        if (!side || side * to > 0) continue;
        if (!to) {
          if (Math.abs((px - gx) * v - (pz - gz) * u) <= gate2.hinge) {
            touching = gate2;
            approach = side;
          }
          break;
        }
        const f = from / (from - to);
        if (Math.abs((x2 + f * (px - x2) - gx) * v - (z2 + f * (pz - z2) - gz) * u) > gate2.hinge) continue;
        cross(gate2, side < 0 ? 1 : -1);
        break;
      }
    }
    onGate = touching;
    previous = g.p;
    x2 = px;
    z2 = pz;
    round2 = g.wave;
  }
  // Sample the approach while the leaves swing so a crossing on the
  // first passable frame counts. Only advertise it once there is room.
  return { update, reset, solo, ready: () => g.atGate?.passable !== false && ready3(), get current() {
    return wash;
  } };
}
export {washDay};
