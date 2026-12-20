// Outbreak collectCall.js and afterglow.js, on the live walk grid.
import {freeze} from './sourceLights.js';
import {breakRush} from './sourcePursuit.js';
var cash = (n) => n.toLocaleString("en-US");
var hue = "#ffdf80";
function findFork(g, drop) {
  const { p, nav, world } = g, inside = world.house?.entered;
  if (!nav || !drop.p || g.ride || inside?.has(p) || inside?.has(drop.p)) return;
  const dx = drop.p[0] - p[0], dz = drop.p[1] - p[1], normal = Math.hypot(dx, dz);
  if (normal < 4 || normal > 26 || !nav.visible(p, drop.p)) return;
  const crowd = [];
  for (const a of g.actors) {
    if (a.dead || a.entry || a.boss || a.crossing || a.repulse || a.body?.bowled?.repulse ||
        a.frozenUntil > g.time || inside?.has(a.p)) continue;
    const x = a.p[0] - p[0], z = a.p[1] - p[1], r2 = x*x + z*z;
    // No bearing can include someone outside the furthest 32-by-4 strip.
    if (r2 >= 16 && r2 <= 32*32 + 16 && nav.visible(p, a.p)) crowd.push(a.p);
  }
  if (crowd.length < 2) return;
  let best, score = 0;
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16, x = Math.cos(angle), z = Math.sin(angle);
    if (x * dx + z * dz > normal * .65) continue;
    let span = 30;
    if (world.portal) {
      const u = world.portal[0] - p[0], v = world.portal[1] - p[1], along = u*x + v*z;
      if (along > 0 && Math.abs(u*z - v*x) < 2.5) span = along - 2.5;
    }
    // The four landings on one bearing share the same approach. Check
    // each 20 cm step once, including when a longer route hits a hole.
    let clearSteps = -1;
    for (let d = 30; d >= 18 && d >= normal + 4; d -= 4) {
      if (d > span || clearSteps >= 0 && clearSteps < d*5) continue;
      let risk = 0, count = 0;
      for (const q of crowd) {
        const u = q[0] - p[0], v = q[1] - p[1], along = u*x + v*z, offset = Math.abs(u*z - v*x);
        if (along < 4 || along > d+2 || offset > 4) continue;
        count++;
        risk += 2 - offset/4;
      }
      // Shortening the same line can only lose risk and distance.
      const value = risk + d/30;
      if (count < 2 || value <= score) break;
      const X = p[0] + d*x, Z = p[1] + d*z, q = [X,Z];
      if (!nav.visible(p,q)) continue;
      if (clearSteps < 0) {
        clearSteps = 0;
        for (let j = 1; j <= d*5; j++) {
          if (!nav.open(p[0] + j/5*x, p[1] + j/5*z)) break;
          clearSteps = j;
        }
      }
      if (clearSteps < d*5 || !nav.open(X+1,Z) || !nav.open(X-1,Z) ||
          !nav.open(X,Z+1) || !nav.open(X,Z-1)) continue;
      const y = g.H(X,Z,q);
      if (!Number.isFinite(y)) continue;
      best = { p:q, y };
      score = value;
      break;
    }
  }
  return best;
}
function collectCall(g, west2, east3, receiver2, sound) {
  let serial = 0, left4 = 0, hits = 0, marked = null, announced = false, offerWave = -1;
  let local = false;
  const solo = () => !g.coop && !g.runStats?.coop && !g.bot && !g.benchmark && !g.runStats?.demo;
  const eligible2 = () => solo() && g.wave >= 12 && g.quest?.complete;
  const price3 = () => 300 * Math.min(g.wave, 40);
  const live3 = () => g.state === "wave" || g.state === "break";
  const valid2 = () => g.quest?.calls === api && eligible2() && live3() && !left4 &&
    !g.quest.firstLight && !g.quest.objective?.firstLight && g.world === east3 && g.health > 0 &&
    !g.ride && !g.downTime && !g.stumble && !g.cycle && !g.melee &&
    Math.hypot(g.p[0] - receiver2[0], g.p[1] - receiver2[1]) <= 2.4 && !east3.house?.entered.has(g.p);
  function tell(text) {
    g.notice = text;
    g.noticeTime = 2.8;
  }
  function target() {
    if (!valid2()) return null;
    const cost = price3(), wave = g.wave, ticket = serial;
    const area = g.lights?.corner?.owned ? "3 SHIELDS \xB7 BOOTH OR WEST" : "SHIELD ON 3 WEST DROPS";
    return { p: receiver2, label: "COLLECT CALL \xB7 " + cash(cost) + " PTS \xB7 " + area, use() {
      if (wave !== g.wave || ticket !== serial || !valid2()) return;
      if (g.points < cost) {
        tell("COLLECT CALL   /   NEED " + cash(cost - g.points) + " MORE PTS");
        return;
      }
      g.points -= cost;
      serial++;
      left4 = 3;
      hits = 0;
      announced = true;
      local = !!g.lights?.corner?.owned;
      tell((local ? "LINE 4 OR POWER SIDE" : "BACK TO POWER SIDE") + "   /   3 DROPS WITH SHIELDS\nTHIRD CALL   /   TAKE GOLD FOR A 14s SHIELD");
      sound.post("open");
      return true;
    } };
  }
  function hint(site, story) {
    if (!eligible2() || !live3() || story?.firstLight || g.rainCheck?.active) return story;
    if (site === east3 && left4 && local) return null;
    if (site === east3) return left4 ? { p: east3.portal, text: "Back to base \xB7 " + left4 + " calls left", color: hue } : { p: receiver2, text: "Collect Call \xB7 " + cash(price3()), color: hue };
    if (!left4 && g.state === "break" && offerWave === g.wave && (!story || Math.hypot(story.p[0] - g.p[0], story.p[1] - g.p[1]) > 2.5))
      return { p: west2.portal, text: "Line 4 \xB7 Collect Call \xB7 " + cash(price3()), color: hue };
    return story;
  }
  function update() {
    if (!announced && eligible2() && g.state === "break" && g.points >= price3() && g.breakTime > 6 && !g.quest.firstLight && !g.rainCheck?.active) {
      announced = true;
      offerWave = g.wave;
    }
  }
  function ring(drop) {
    if (!left4 || marked || !drop || drop.call || g.quest?.calls !== api || !solo() || !live3() ||
        !(g.world === west2 || local && g.world === east3)) return;
    marked = drop;
    drop.call = { index: 4 - left4, shield: hits === 2 ? 14 : 4 };
    if (hits === 2) {
      let close = 0;
      for (const a of g.actors) {
        if (a.dead || a.entry || (a.p[0]-g.p[0])**2 + (a.p[1]-g.p[1])**2 >= 64) continue;
        if (++close === 2) break;
      }
      drop.gold = drop.window = close >= 2 ? 8 : 6;
      const fork2 = findFork(g, drop);
      if (fork2) {
        drop.fork = fork2;
        drop.call.shield = 8;
      }
    }
    sound.post("tick", 3 + hits);
  }
  function answer2(drop, claimed) {
    if (!drop || marked !== drop) return;
    marked = null;
    left4--;
    if (!claimed || g.quest?.calls !== api || !solo()) return;
    hits++;
    g.shield = Math.max(g.shield || 0, drop.call.shield);
    if (hits === 3 && drop.call.shield === 14) {
      sound.post("rare");
      tell("LINE 4   /   \u201CLOUD AND CLEAR!\u201D   \xB7   14s SHIELD");
    } else if (hits === 3) {
      tell("LINE 4   /   \u201CSTILL WITH YOU.\u201D   \xB7   8s SHIELD");
      sound.post("take");
    } else {
      if (hits === 2 && left4 === 1 && !g.noticeTime) tell("NEXT CALL   /   IF TWO APPEAR, PICK ONE\nSTAR   8s SHIELD     \xB7     GOLD DIAMOND   14s");
      sound.post("take");
    }
  }
  const api = {
    target,
    update,
    hint,
    ring,
    answer: answer2,
    get left() {
      return left4;
    },
    get localLeft() {
      return local ? left4 : 0;
    },
    get sign() {
      return eligible2() ? left4 ? left4 + " LEFT" : cash(price3()) + " PTS" : "";
    }
  };
  return api;
}

export {collectCall};

// The free corner challenge from src/afterglow.js. Its position and
// world are supplied by the street or deck instead of the east district.
var radius = 6.5;
var duration = 6;
function within(q, p, r) {
  const dx = q[0] - p[0];
  return Math.abs(dx) <= r && dx * dx + (q[1] - p[1]) ** 2 <= r * r;
}
export function cornerLight(g,east3,sound,cornerLamp){
  let inside6 = 0, litUntil = 0;
  const onCorner = () => east3 && g.world === east3 && g.quest?.complete && !g.coop && !g.runStats?.coop && !g.bot && !g.benchmark && !g.runStats?.demo;
  function tell(text, seconds3 = 1.6) {
    g.notice = text;
    g.noticeTime = seconds3;
  }
  function chime(site, cue2) {
    const d2 = Math.hypot(site.p[0] - g.p[0], site.p[1] - g.p[1]);
    if (d2 < 28) sound.lantern?.(cue2, 1 / (1 + 0.12 * d2));
  }
  // The third live pursuer trips the light. Keep the exact visible cast
  // from this tick so the flash needs no second set of collision rays.
  const pool = [];
  let tickAgain = 0, lastTick = 0;
  function remaining() {
    const left = litUntil - g.time;
    return left > 1e-8 ? left : 0;
  }
  function cornerStep() {
    if (!onCorner()) { inside6 = 0; return; }
    if (litUntil && !remaining()) return;
    const center = cornerLamp.center;
    if (!litUntil && (g.state !== "wave" || !(g.health > 0) || g.ride || g.stumble ||
        g.downTime || !within(g.p, center, 12))) {
      inside6 = 0;
      return;
    }
    let count = 0;
    const end = Math.min(litUntil || Infinity, g.time + .06);
    for (const a of g.actors) {
      if (a.dead || a.entry || a.crossing || a.boss || a.kind === "heavy" ||
          !within(a.p, center, radius) || g.world.house?.entered.has(a.p)) continue;
      if (a.frozenUntil >= end || !g.nav.visible(center, a.p)) continue;
      if (litUntil) freeze(a, end);
      else {
        pool.push(a);
        if (!a.repulse && !a.body?.bowled?.repulse && !(a.frozenUntil > g.time)) count++;
      }
    }
    if (litUntil) return;
    // A runner skimming the rim can cross it on adjacent samples. Let
    // genuine progress through both notes play without a repeated rattle.
    if (count > inside6 && count < 3 && (count > lastTick || tickAgain - g.time <= 1e-8)) {
      sound.post?.("tick", 6 - count*2);
      lastTick = count;
      tickAgain = g.time + .35;
    }
    inside6 = count;
    if (count >= 3) {
      litUntil = g.time + duration;
      for (const a of pool) freeze(a, end);
      // The flash can reach the survivor through a new breach. An
      // intact wall still confines the dazzle to the original pool.
      if (g.nav.visible(center, g.p)) breakRush(g, pool);
    }
    pool.length = 0;
    if (!litUntil) return;
    chime(cornerLamp, "on");
    tell("CORNER ST LIT   /   6s DAZZLE\nNEW CALLS FROM R12 WORK AT LINE 4 TOO", 3.6);
  }
  return {update:cornerStep,
    get corner() {
      if (!onCorner()) return null;
      return {
        owned: !!litUntil,
        active: remaining(),
        detail: litUntil ? "CORNER \xB7 LIT" : "LURE \xB7 " + inside6 + "/3"
      };
    },
    get detour() {
      if (!onCorner() || litUntil) return null;
      const p = cornerLamp.center, near6 = within(g.p, p, 20);
      const text = !near6 ? "Corner St \xB7 Free light" : g.ride ? (g.car ? "Exit car" : "Dismount") + " \xB7 Corner St" : "Lure into light \xB7 " + inside6 + "/3";
      return { p, text, color: "#ffca68" };
    }
  };
}
