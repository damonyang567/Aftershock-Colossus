// Last Ride Out 2 pursuit from simulation.js. Aftershock supplies
// voxel routes instead of footpaths and a separate pace for low actors.
import {zombiePace} from './encounters.js';
import {contactRange, inReachWindow, reach} from './sourceLunge.js';
import {stagger} from './melee.js';
import {spillHitch} from './sourceHitch.js';

// A group going down breaks the rush at the survivor's shoulders. Only
// run on the catch edge, never on a preview, a held light or a chase tick.
export function breakRush(g, caught, nav = g.nav, visible) {
  if (caught.length < 2) return;
  for (const a of caught) spillHitch(a, g.time);
  // Wash already built the crossing lineup. Reading its actors getter
  // again would resample the sill and overwrite the frozen poses.
  const actors = g.lineup || g.actors;
  if (actors.length <= caught.length) return;
  const y = g.p.y ?? g.p.body?.y ?? g.y;
  let first, second, best = Infinity, next = Infinity;
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (!a?.p || a.dead || a.frozenUntil > g.time) continue;
    const p = a.p, e = a.body || p.body;
    if (!(e?.hp > 0) || e.kind !== 0 && e.kind !== 1 || e.dead || e.crawl || e.action ||
        e.falling || e.bowled || e.vx || e.vy || e.vz || e.iceTicks ||
        a.entry || a.crossing || a.repulse || a.boss || a.special) continue;
    if (y != null && !(Math.abs(e.y - y) < 1.12)) continue;
    // Posted swipes first, then walkers within one tell of contact.
    // Don't spend a place on a bystander or an attack still in recovery.
    if (!e.windup && (!(e.meleeRange > 0) || e.meleeClock > .34)) continue;
    const dx = p[0] - g.p[0], dz = p[1] - g.p[1], d2 = dx * dx + dz * dz;
    if (!(d2 <= 2.75 ** 2) || !e.windup && !(d2 <= (reach + .32 * e.speed) ** 2)) continue;
    const score = e.windup ? d2 : d2 + 8;
    if (score >= next || g.world?.house?.entered.has(p)) continue;
    // The breaker already tested some of these exact operator rays.
    if (!(visible ? visible(i) : nav.visible(g.p, p))) continue;
    if (score < best) {
      second = first; next = best;
      first = e; best = score;
    } else { second = e; next = score; }
  }
  // Use the existing parry and stride clocks. No extra freeze, damage,
  // kill credit or new timer. A longer recovery always wins.
  const hold = caught.length === 2 ? .65 : .85;
  if (first) stumble(first, g.time, hold);
  if (second) stumble(second, g.time, hold);
}
function stumble(e, time, hold) {
  stagger(e, time, hold);
  e.hurtMs = Math.max(e.hurtMs || 0, 155);
}

var clamp = (v, l = 0, h = 1) => Math.min(h, Math.max(l, v));
var dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var { abs: abs3, max: max2, min: min2, round, atan2: atan22, sin: sin3, cos: cos3, sign } = Math;
function preview(r, a, nav, goal, d2, enemies, pace2, x2, z2) {
  const { id, walkable: walkable2, stride: stride3 } = nav.footpaths, p = a.p;
  const depth2 = min2(d2 - 0.53, 0.64 * pace2 + 0.48, 4.2);
  const uGoal = (goal[0] - p[0]) / d2, vGoal = (goal[1] - p[1]) / d2;
  if (uGoal * x2 + vGoal * z2 < 0.55) return;
  x2 = uGoal;
  z2 = vGoal;
  const along3 = abs3(z2) > abs3(x2) ? 1 : 0, cross = 1 - along3;
  const f = along3 ? z2 : x2, w2 = along3 ? x2 : z2, dir = sign(f);
  const across2 = along3 ? 1 : stride3, forward = dir * (along3 ? stride3 : 1);
  for (let t = 0.47; t < depth2; t += 0.37) {
    const v = p[along3] + t * f, u = p[cross] + t * w2;
    const low = round(u - 0.31), high = round(u + 0.31), row = round(v);
    const cell = along3 ? id(low, row) : id(row, low);
    const col = !walkable2(cell) ? low : low !== high && !walkable2(cell + across2) ? high : null;
    if (col == null) continue;
    let block = cell + (col - low) * across2, first2 = row, start2 = col;
    for (let j = 0; j < 2 && !walkable2(block - forward); j++) {
      block -= forward;
      first2 -= dir;
    }
    for (let j = 0; j < 2 && !walkable2(block - across2); j++) {
      block -= across2;
      start2--;
    }
    let n = 1, width = 1;
    while (n <= 3 && !walkable2(block + n * forward)) n++;
    while (width <= 3 && !walkable2(block + width * across2)) width++;
    if (n > 3 || width > 3 || n > 1 && width > 1) return;
    for (let i = -1; i <= n; i++) {
      const q2 = block + i * forward;
      if (!walkable2(q2 - across2) || !walkable2(q2 + width * across2)) return;
      if (i < 0 || i === n) {
        for (let j = 0; j < width; j++) if (!walkable2(q2 + j * across2)) return;
      }
    }
    const front4 = dir * (first2 - p[along3]) - 0.5, back6 = front4 + n;
    const out = dir * (goal[along3] - p[along3]) - back6;
    if (front4 < 0.04 || out < 0.07) return;
    const carry = clamp(front4 / abs3(f), 0.25, pace2 * 0.42);
    const drift = carry * (along3 ? sin3(a.yaw) : cos3(a.yaw));
    let score2 = Infinity, choice = 0, line2 = 0;
    for (let k = -1; k <= 1; k += 2) {
      const target = (k < 0 ? start2 : start2 + width - 1) + k * 0.78, offset2 = target - p[cross];
      if (k * offset2 < 0 && k * (target - goal[cross]) < 0) return;
      const away = target - goal[cross];
      const approach5 = k * offset2 > 0 ? front4 : back6;
      if (k * offset2 > 1.92 || k * (offset2 - drift) > 1.87) continue;
      let cost = Math.hypot(approach5, offset2) - approach5 + Math.hypot(out, away) - out + 0.41 * abs3(offset2 - drift);
      for (let i = 0; i < enemies.length; i++) {
        const b = enemies[i];
        if (a === b || b.dead || b.entry || !b.p) continue;
        const gap2 = dir * (b.p[along3] - p[along3]);
        if (gap2 < -0.65 || gap2 > 1.52) continue;
        const near6 = abs3(target - b.p[cross]);
        if (near6 < 0.74) cost += 1.82 * (1 - near6 / 0.74) * clamp((1.52 - gap2) * 1.54);
      }
      if (cost < score2) {
        score2 = cost;
        choice = k;
        line2 = target;
      }
    }
    if (!choice) return;
    r.axis = along3;
    r.dir = dir;
    r.side = choice;
    r.line = line2;
    r.row = first2;
    r.n = n;
    r.held = 0;
    return;
  }
}
function roundPost(a, nav, goal, d2, enemies, pace2, x2, z2, dt, time, direct2) {
  const g = a.gait, p = a.p;
  const r = g.corner ??= { next: 0, side: 0, recover: 0, amount: 0, speed: 1, heading: a.yaw, lead: 0, active: false };
  if (!r.side && time >= r.next) {
    r.next = time + 0.071;
    preview(r, a, nav, goal, d2, enemies, pace2, x2, z2);
    if (r.side) r.heading = r.active ? r.heading : a.yaw;
  }
  const changing = r.detour || !direct2;
  r.detour = !direct2;
  if (!r.side && !r.active) {
    if (!changing || d2 < 2.75 || x2 * sin3(a.yaw) + z2 * cos3(a.yaw) > 0.995 || time < r.recover) return;
    r.heading = a.yaw;
    r.held = 0;
  }
  let aim = atan22(x2, z2), forecast = 0;
  if (!r.side) {
    r.held += dt;
    if (r.held > 0.62) {
      r.active = false;
      r.recover = time + 0.28;
      r.lead = 0;
      r.amount = 0;
      r.speed = 1;
      return;
    }
  }
  if (r.side) {
    const { axis, dir, line: line2, row, n, side: side2 } = r;
    const front4 = (row - p[axis]) * dir - 0.5;
    const offset2 = line2 - p[1 - axis], space = 0.78 - side2 * offset2;
    const open = side2 * (goal[1 - axis] - line2) > 0.02;
    const far2 = front4 + (open ? 0 : n);
    r.held += dt;
    if (far2 < min2(0.41, max2(0, space - 0.53) * 1.52) || dir * (goal[axis] - p[axis]) < 0.21 || r.held > max2(1.12, (n + 4) / pace2 * 1.58)) {
      r.side = 0;
      r.next = time + 0.24;
      r.held = 0;
      aim = atan22(goal[0] - p[0], goal[1] - p[1]);
    } else {
      const across2 = offset2, forward = dir * max2(0.49, (space > 0.78 ? far2 : front4) - 0.29);
      aim = axis ? atan22(across2, forward) : atan22(forward, across2);
      const soon = clamp(1 - (far2 - 0.41) / (0.36 * pace2));
      if (soon) {
        const out = atan22(goal[0] - p[0], goal[1] - p[1]) - aim;
        forecast = soon * clamp(atan22(sin3(out), cos3(out)), -1.04, 1.04);
      }
    }
  }
  const error = atan22(sin3(aim - r.heading), cos3(aim - r.heading));
  const loaded = !g.left.swing || !g.right.swing;
  const gain = loaded ? 1 - Math.exp(-dt * 15) : 0;
  const outside = error > 0 ? !g.left.swing : !g.right.swing;
  const cap = dt * clamp(15 / pace2, 2.65, 4.75) * (outside ? 1.18 : 0.74);
  const turn2 = clamp(error * gain, -cap, cap);
  const demand = clamp(abs3(error) * 1.63 + 0.56 * abs3(forecast));
  r.amount += (demand - r.amount) * (1 - Math.exp(-dt * (demand > r.amount ? 20 : 6)));
  r.lead = clamp(error - turn2 + 0.84 * forecast, -0.77, 0.77);
  r.heading += turn2;
  r.speed += clamp(1 - 0.36 * demand - r.speed, -dt * (loaded ? 3.35 : 0), dt * (loaded ? 1.4 : 0));
  r.active = !!r.side || abs3(error) > 0.028 || r.amount > 0.05 || r.speed < 0.997;
  return r;
}
function lead(a, goal, x2, z2, d2, time) {
  if (a.crawl || a.kind !== "sprinter" && a.kind !== "burnt") return 0;
  const last = a.track ??= {}, dt = time - last.time;
  let side2 = 0;
  if (dt > 0 && dt < 0.15 && last.goal === goal) {
    const dx = goal[0] - last.x, dz2 = goal[1] - last.z;
    if (dx * dx + dz2 * dz2 < (12 * dt) ** 2) {
      const v = (dz2 * x2 - dx * z2) / dt;
      side2 = last.side + (v - last.side) * (1 - Math.exp(-dt * 9));
    }
  }
  last.goal = goal;
  last.x = goal[0];
  last.z = goal[1];
  last.time = time;
  last.side = side2;
  return clamp(side2 * 0.26, -2.15, 2.15) * clamp((d2 - 1.65) * 0.52);
}
function passingLine(a, nav, goal, enemies, x2, z2, pace2, r) {
  const p = a.p;
  let left4 = 0, right4 = 0;
  for (let j = 0; j < enemies.length; j++) {
    const b = enemies[j];
    if (b === a || !b.p) continue;
    const u = b.p[0] - p[0], v = b.p[1] - p[1];
    if (Math.abs(u) > 3.4 || Math.abs(v) > 3.4 || b.entry || b.dead || b.low || b.rangeGoal !== goal) continue;
    const along3 = u * x2 + v * z2, across2 = v * x2 - u * z2;
    if (along3 < -0.42 || along3 > 3.12 || Math.abs(across2) > 1.46) continue;
    const bx = Math.sin(b.yaw), bz = Math.cos(b.yaw), together = bx * x2 + bz * z2;
    if (together < 0.72) continue;
    const closing = pace2 - b.speed * together;
    const reach4 = along3 - Math.min(1.18, 0.49 * closing);
    if (reach4 > 2.06) continue;
    const future = across2 + clamp(0.33 * b.speed * (bz * x2 - bx * z2), -0.39, 0.39);
    const gap2 = 0.5 * (a.scale + b.scale);
    let side2 = Math.sign(across2);
    if (Math.abs(across2) <= 0.12) {
      if (Math.abs(r.turn) > 0.04) side2 = -Math.sign(r.turn);
      else if (Math.abs(across2) <= 0.025) side2 = a.style < 0.5 ? -1 : 1;
    }
    const width = gap2 * (0.94 + 0.14 * clamp(closing * 0.5));
    const load = clamp((2.06 - reach4) * 0.78) * clamp((along3 + 0.42) * 2.9) * clamp((width - side2 * future) / width);
    if (side2 > 0) left4 = Math.max(left4, load);
    else right4 = Math.max(right4, load);
  }
  const steer2 = clamp(0.67 * (right4 - left4), -0.39, 0.39);
  if (!steer2) return 0;
  const { walkable: walkable2, id } = nav.footpaths;
  const depth2 = Math.min(2.65, 0.5 * pace2 + 0.48);
  for (let t = 0.12; t <= depth2; t += 0.48) {
    const u = p[0] + x2 * t, v = p[1] + z2 * t;
    if (!walkable2(id(u - z2 * 0.83, v + x2 * 0.83)) || !walkable2(id(u + z2 * 0.83, v - x2 * 0.83))) return 0;
  }
  return steer2;
}
function passStep(a, nav, goal, enemies, x2, z2, pace2, dt, time) {
  const g = a.gait, r = g.passing ??= { next: 0, turn: 0, aim: 0, goal: null, last: 0 };
  if (r.goal !== goal || time - r.last > 0.12) {
    r.goal = goal;
    r.next = time;
    r.turn = r.aim = 0;
  }
  r.last = time;
  if (time >= r.next) {
    r.next = time + 0.078 + 0.039 * a.style;
    r.aim = passingLine(a, nav, goal, enemies, x2, z2, pace2, r);
  }
  if (!r.turn && !r.aim) return 0;
  const load = !g.left.swing || !g.right.swing;
  const limit5 = dt * (load ? 1.92 : 0.42);
  r.turn += clamp((r.aim - r.turn) * Math.min(1, dt * 10), -limit5, limit5);
  if (!r.aim && Math.abs(r.turn) < 3e-3) r.turn = 0;
  return r.turn;
}
function pursue(a, nav, goal, to, d2, enemies, dt, time, car, house, pace2 = a.speed, near6) {
  const p = a.p, px = p[0], pz = p[1], direct2 = to === goal;
  let x2 = to[0] - px, z2 = to[1] - pz;
  const l = (direct2 ? d2 : Math.hypot(x2, z2)) || 1;
  x2 /= l;
  z2 /= l;
  const indoors = house?.entered.has(p);
  const contact2 = d2 <= reach && contactRange(a, nav, goal, d2, house, car);
  if (!car && direct2 && !indoors && d2 < 17 && d2 > reach && !(a.squeeze > time)) {
    const offset2 = (a.flank ? a.flank * clamp((d2 - 2.4) * 0.31) * 1.16 : 0) + lead(a, goal, x2, z2, d2, time);
    if (offset2 && !a.lunge) {
      const k = offset2 / l, r = 1 / Math.sqrt(1 + k * k);
      const u = (x2 - z2 * k) * r;
      z2 = (z2 + x2 * k) * r;
      x2 = u;
    }
  }
  const running = a.gait && nav.footpaths && pace2 > 2.15 * zombiePace && d2 < 16 && d2 > 1.44 && !indoors && !car && !a.lunge && !a.boss && !a.entry && !a.crossing && !a.breakRun && !a.outrider && !a.hurt && !house?.entered.has(goal) && (a.kind === "walker" || a.kind === "sprinter");
  const arc = running && roundPost(a, nav, goal, d2, enemies, pace2, x2, z2, dt, time, direct2);
  if (arc) {
    x2 = Math.sin(arc.heading);
    z2 = Math.cos(arc.heading);
  } else if (!running && a.gait?.corner) a.gait.corner = null;
  if (a.lunge) {
    x2 = a.lunge.x;
    z2 = a.lunge.z;
  }
  let yaw2 = Math.atan2(x2, z2);
  if (!a.lunge && !arc && !contact2 && direct2 && d2 < 2.75 && !indoors && !car && a.speed > 4 * zombiePace && time - a.chasedAt < 0.12) {
    const turn2 = Math.atan2(Math.sin(yaw2 - a.yaw), Math.cos(yaw2 - a.yaw));
    yaw2 = a.yaw + clamp(turn2, -7.5 * dt, 7.5 * dt);
    x2 = Math.sin(yaw2);
    z2 = Math.cos(yaw2);
  }
  const lastYaw = a.yaw;
  a.chasedAt = time;
  a.yaw = yaw2;
  // A burnt pack follows the same moving lure as the walkers, but has
  // no upright stride or hurt clock. Keep its ordinary navigation speed.
  let step2 = pace2 * dt;
  if (a.phase != null) {
    const stride3 = a.crawl ? 0.89 - 0.34 * Math.cos(2 * a.phase) : 0.94 + Math.cos(a.phase) * 0.12;
    step2 = step2 * stride3 * (a.hurt ? 0.39 : 1) * (arc ? arc.speed : 1);
  }
  const advance2 = indoors && !direct2 && !a.lunge ? Math.min(step2, l) : step2;
  let dx = contact2 ? 0 : x2 * advance2, dz2 = contact2 ? 0 : z2 * advance2;
  if (running && direct2 && !arc && enemies.length > 1 && !(a.squeeze > time)) {
    const room2 = d2 - reach - 0.33 * pace2;
    const turn2 = room2 > 0 && passStep(a, nav, goal, enemies, x2, z2, pace2, dt, time) * clamp(room2 * 0.82);
    if (turn2) {
      const forward = advance2 / Math.sqrt(1 + turn2 * turn2);
      dx = (x2 - z2 * turn2) * forward;
      dz2 = (z2 + x2 * turn2) * forward;
    }
  }
  a.pressing = contact2 && d2 < 0.69 ? (a.pressing || 0) + dt : 0;
  if (a.pressing) {
    const turn2 = Math.sin(yaw2 - lastYaw);
    const sign4 = Math.abs(turn2) < 0.01 ? a.style < 0.5 ? -1 : 1 : Math.sign(turn2);
    const back6 = Math.min(0.69 - d2, step2), slip = a.pressing > 0.105 ? sign4 * Math.min(dt * 2.6 * zombiePace, step2 * 0.62) : 0;
    if (!d2) {
      x2 = Math.sin(lastYaw);
      z2 = Math.cos(lastYaw);
    } else if (a.lunge) {
      x2 = (goal[0] - px) / d2;
      z2 = (goal[1] - pz) / d2;
    }
    dx = -x2 * back6 - z2 * slip;
    dz2 = -z2 * back6 + x2 * slip;
    if (indoors && house.entered.has(goal)) {
      const next = nav.copyPoint(p);
      next[0] += dx;
      next[1] += dz2;
      if (!nav.visible(next, goal)) dx = dz2 = 0;
    }
  }
  let side2 = 0;
  const count = near6 ? near6.count : enemies.length;
  for (let slot2 = 0; slot2 < count; slot2++) {
    const b = enemies[near6 ? near6.slots[slot2] : slot2];
    const q2 = b.p;
    if (!q2) continue;
    const u = q2[0] - px;
    if (Math.abs(u) > 1.24) continue;
    const v = q2[1] - pz;
    if (Math.abs(v) > 1.24 || a === b || b.dead || b.entry) continue;
    if (indoors || house?.entered.has(q2)) {
      if (!nav.visible(p, q2)) continue;
    }
    const r2 = u * u + v * v;
    if (r2 > 1.24 ** 2 + 1e-12) continue;
    if (r2 >= 1.24 ** 2 - 1e-12 && Math.hypot(u, v) > 1.24) continue;
    const ahead = u * x2 + v * z2, across2 = v * x2 - u * z2;
    if (!contact2 && !indoors && ahead > 0.1 && Math.abs(across2) < 0.65) {
      const sign4 = Math.abs(across2) < 0.035 ? a.style < 0.5 ? -1 : 1 : Math.sign(across2);
      side2 -= sign4 * (1 - Math.abs(across2) / 0.65) * clamp((1.24 - ahead) * 1.75);
    }
    const gap2 = 0.275 * (a.scale + b.scale);
    const reach4 = gap2 + step2;
    if (r2 > reach4 * reach4 + 1e-12) continue;
    const r = Math.hypot(u, v);
    if (r > reach4) continue;
    const nx = r > 1e-5 ? u / r : Math.cos(a.style * 6.28), nz = r > 1e-5 ? v / r : Math.sin(a.style * 6.28);
    const into = dx * nx + dz2 * nz + gap2 - r;
    if (into > 0) {
      dx -= into * nx;
      dz2 -= into * nz;
    }
  }
  if (side2) {
    const shift2 = step2 * clamp(side2, -0.8, 0.8) * (arc ? 0.18 : 1);
    dx -= z2 * shift2;
    dz2 += x2 * shift2;
  }
  const moving = dx || dz2;
  if (dx * dx + dz2 * dz2 >= step2 * step2 - 1e-12) {
    const mag = Math.hypot(dx, dz2);
    if (mag > step2) {
      dx *= step2 / mag;
      dz2 *= step2 / mag;
    }
  }
  if (moving) {
    nav.move(p, dx, dz2, goal);
    if (direct2 && !contact2 && (p[0] - px) ** 2 + (p[1] - pz) ** 2 < (dx * dx + dz2 * dz2) * 0.16) {
      if (arc) {
        arc.side = 0;
        arc.next = time + 0.4;
      }
      a.squeeze = time + 0.42;
      if (a.sight) a.sight.clear = false;
    }
  }
  if (!contact2 && moving && p[0] === px && p[1] === pz && !indoors && !a.lunge) {
    // Retry a blocked shoulder down the centre. An unchanged stride
    // would just sweep the same voxels twice. Only street grids snap.
    const straightX = (to[0] - px) / l * step2, straightZ = (to[1] - pz) / l * step2;
    if (abs3(dx - straightX) > 1e-12 || abs3(dz2 - straightZ) > 1e-12) nav.move(p, straightX, straightZ, goal);
    if (nav.footpaths && p[0] === px && p[1] === pz) {
      nav.move(p, (Math.round(px) - px) * dt * 6 * zombiePace, (Math.round(pz) - pz) * dt * 6 * zombiePace, goal);
      if (a.sight) a.sight.clear = false;
    }
  }
  // A final closing step can enter reach on the very last release tick.
  // Save the extra post-sweep sight test for an active hand.
  if ((contact2 || a.lunge && d2 <= reach + step2 && inReachWindow(a, dt)) &&
      (p[0] !== px || p[1] !== pz))
    return contactRange(a, nav, goal, dist(p, goal), house, car);
  return contact2;
}
export {pursue};
export function advanceStride(a,enemyDt){
      a.hurt = Math.max(0, a.hurt - enemyDt);
      a.phase += enemyDt * (a.crawl ? 5 * zombiePace + a.speed : a.speed * 2.8);
}
export function wing(a,i){
        a.flank = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
}
