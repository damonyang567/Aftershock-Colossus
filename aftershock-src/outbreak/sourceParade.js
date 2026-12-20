// Last Ride Out 2 simulation.js, src/lanternParade.js. Three additions
// adapt the original closure to physical floor tests, 3D pursuit and saves.
import {stampProfile as progress} from './stampBook.js';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),waves={packEvery:5};
var compass = ["\u2191", "\u2197", "\u2192", "\u2198", "\u2193", "\u2199", "\u2190", "\u2196"];
function bearing(g, p, reach4 = 1.5, previous) {
  const x2 = p[0] - g.p[0], z2 = p[1] - g.p[1];
  if (x2 * x2 + z2 * z2 < reach4 * reach4) return "\u25C6";
  const sector = 4 * (Math.atan2(x2, -z2) + g.yaw) / Math.PI, nearest = Math.round(sector);
  const index = (nearest % 8 + 8) % 8;
  if (previous && Math.abs(sector - nearest) > 0.46 && previous === compass[(index + (sector > nearest ? 1 : 7)) % 8]) return previous;
  return compass[index];
}

// src/lanternParade.js
const positions = [
  { name: "North", color: "#ffb54b", p: [-18.3, -10], ends: [[-8.81, -50.74], [-23.25, -53.48], [-10.28, -44.65]] },
  { name: "South", color: "#ff76ad", p: [-23.65, 9.4], ends: [[-36, 65.5], [-40, 72], [-38.2, 77]] }
];
// On each Aftershock map, rotate the route onto a walkable street/deck.
// Preserve original arch and banner separation to keep every clock exact.
export function paradeSites(map) {
 const ship=map===5;
 function point(d){return ship?[20.25,-9+d]:[14-d,-27];}
 return positions.map((site,i)=>{
   // On Sweet Hollow Court both races head west along the sidewalks.
   // Only the link between banners crosses the moving traffic lanes.
   if(map===101){
     const walk=8.25, x=i?Math.sqrt(link*link-4*walk*walk):0, z=i?walk:-walk;
     return {...site,p:[x,z],ends:site.ends.map(q=>[x-dist(site.p,q),z])};
   }
   const base=i*link;
   return {...site,p:point(base),ends:site.ends.map(q=>point(base+(i?1:-1)*dist(site.p,q)))};
 });
}
var money = (n) => n.toLocaleString("en-US");
var link = dist(positions[0].p, positions[1].p);
var live = (g) => g.state === "wave" || g.state === "break";
var pace = 7;
// The ticket and the HUD store elapsed 20 Hz steps. Subtract on that
// clock before testing countdowns, mint joins or the .28 s melody.
const stepsSince = (now, start) => Math.round((now - start) * 20);
const beatAt = age => Math.floor((age + 1e-8) / .28);
var marchers = /* @__PURE__ */ new Set(["walker", "sprinter", "burnt"]);
var motifs = [[330, 392, 494, 587, 659], [659, 587, 494, 392, 330]];
function lane(site, i, round2, rotation2, stands) {
  const end4 = site.ends[(rotation2 + Math.floor((round2 - 12) / 5)) % site.ends.length], length3 = dist(site.p, end4);
  const seconds3 = Math.ceil(length3 / 7.3 + 0.35), passes = i + 1;
  const price3 = 300 * Math.min(40, round2) * passes;
  return { ...site, end: end4, length: length3, seconds: seconds3, passes, price: price3, cost: money(price3), other: stands[1 - i].p, round: round2 };
}
function position(lane2, m, out) {
  const t = m < 0 ? -m / link : m / lane2.length, p = lane2.p, q2 = m < 0 ? lane2.other : lane2.end;
  out[0] = p[0] + (q2[0] - p[0]) * t;
  out[1] = p[1] + (q2[1] - p[1]) * t;
  return out;
}
var records = { solo: 0, rush: 0 };
function remember(stats, streak) {
  const mode = stats.rushHour ? "rush" : "solo", key4 = "outbreak.parade." + mode + ".v1";
  let saved = 0;
  try {
    const raw = progress.getItem(key4);
    if (/^[1-9]\d{0,5}$/.test(raw)) saved = +raw;
  } catch {
  }
  // A restored run can precede the device stamp book. Keep its best
  // even when this ticket repeats a side and ends a longer streak.
  const previous = Math.max(saved, records[mode], stats.parade?.best || 0, stats.parade?.longest || 0);
  const best = Math.max(previous, streak);
  if (!stats.streetReview) records[mode] = best;
  if (best > saved && !stats.streetReview) try {
    progress.setItem(key4, String(best));
  } catch {
  }
  stats.parade = { longest: Math.max(stats.parade?.longest || 0, streak), best };
  return streak > previous;
}
export function lanternParade(g, west2, sound, stands) {
  let round = 0;
  let offer, race, prize, pass, invitation2 = "", announced = false;
  const wins = [0, 0], gold3 = [0, 0], head = [0, 0];
  let lastSide = -1, lastRound = -1, streak = 0;
  const solo = () => !g.coop && !g.runStats.coop && !g.bot && !g.benchmark && !g.runStats.demo;
  const local = () => g.world === west2 && solo() && live(g);
  const busy4 = () => g.quest.firstLight || g.quest.recording || g.rainCheck.active;
  function tell(text, time) {
    g.notice = text;
    g.noticeTime = time;
  }
  function clear3(rotation2 = 0) {
    if (g.wave < 11 || g.wave + 1 <= round || !g.plan?.heavy || !solo()) return;
    round = g.wave + 1;
    race = prize = pass = null;
    offer = stands.map((s3, i) => lane(s3, i, g.wave + 1, rotation2, stands));
    if (lastRound + waves.packEvery === g.wave + 1) offer[1 - lastSide].next = streak + 1;
    announced = false;
    invitation2 = "";
  }
  function available2() {
    return offer && local() && !busy4() && g.health > 0 && !g.downTime && (g.state === "break" ? g.wave + 1 === offer[0].round : g.wave === offer[0].round && g.pending > 0);
  }
  function reachable() {
    if (!available2() || g.ride || g.stumble || g.melee || g.cycle || west2.house?.entered.has(g.p)) return;
    return offer.find((s3) => dist(g.p, s3.p) <= 2.35 && g.atBanner(s3));
  }
  function target() {
    const s3 = reachable();
    if (!s3) return null;
    const ready3 = g.state === "wave" && !g.guardPrize;
    const label = ready3 ? s3.name.toUpperCase() + " \xB7 BEAT THE SPARK IN " + s3.seconds + "s \xB7 " + s3.cost + " PTS \xB7 " + s3.passes + "\xD7 LURE/WAVE" : "LANTERN PARADE \xB7 " + (g.state === "break" ? "OPENS ROUND " + s3.round : "OPENS AFTER GUARD SHIELD");
    const challenge = s3.next ? " \xB7 STREAK " + s3.next : "";
    return { p: s3.p, label: label + challenge, use() {
      if (g.parade !== api || s3 !== reachable() || !ready3 || g.state !== "wave" || g.guardPrize) return;
      if (g.points < s3.price) return tell("LANTERN PARADE \xB7 NEED " + money(s3.price - g.points) + " MORE PTS", 1.4);
      g.points -= s3.price;
      offer = null;
      race = { lane: s3, start: g.time, left: s3.seconds };
      tell("OUTRUN THE SPARK ON FOOT \xB7 " + bearing(g, s3.end) + " " + s3.name.toUpperCase() + " ARCH \xB7 " + s3.seconds + "s", 1.8);
      sound.post("open");
    } };
  }
  function invite() {
    if (announced ? g.notice !== invitation2 || !g.noticeTime : g.noticeTime) return;
    if (!available2() || g.ride || g.cycle || g.nearPost || g.nearParty || g.nearWindow || g.streetAction) {
      if (invitation2 && g.notice === invitation2) g.noticeTime = 0;
      return;
    }
    const [north3, south3] = offer;
    const sign4 = (s3) => bearing(g, s3.p) + " " + s3.name.toUpperCase() + " " + s3.cost + " \xB7 " + (s3.passes === 1 ? "1 PASS" : "2 PASSES");
    const next = north3.next ? north3 : south3.next ? south3 : null;
    const goal = next ? next.name.toUpperCase() + " FOR STREAK " + next.next : "RACE TO LURE THE CROWD";
    const label = "LANTERN PARADE \xB7 R" + north3.round + " \xB7 " + goal + "\n" + sign4(north3) + "      " + sign4(south3);
    if (!announced) {
      announced = true;
      tell(label, 4);
    }
    g.notice = invitation2 = label;
  }
  function run3() {
    const { lane: s3, left: left4 } = race;
    const steps = stepsSince(g.time, race.start);
    race.left = (s3.seconds * 20 - steps) / 20;
    if (!local() || g.ride || busy4() || g.wave < s3.round || g.wave > s3.round + 1 || race.left <= 0) {
      if (local() && !busy4()) {
        tell((g.ride ? "ON FOOT ONLY" : "THE SPARK GOT THERE FIRST") + " \xB7 PARADE LOST", 2.4);
        sound.post("expire");
      }
      race = null;
      return;
    }
    if (g.health > 0 && !g.downTime && !g.stumble && dist(g.p, s3.end) <= 2.65 && g.atArch(s3)) {
      const first2 = g.wave + Number(g.state === "break" || !g.pending && !g.zombiesAlive);
      const side2 = s3.passes - 1;
      streak = s3.next || 1;
      if (streak === 2) gold3[lastSide]++;
      if (streak >= 2) gold3[side2]++;
      lastSide = side2;
      lastRound = s3.round;
      wins[side2]++;
      g.stamina = 1;
      const record = remember(g.runStats, streak);
      prize = { lane: s3, first: first2, wonAt: g.time, wave: g.wave, start: g.time };
      const time = (steps / 20).toFixed(1);
      race = null;
      const result = streak > 1 ? (record ? "NEW BEST \xB7 " : "") + "STREAK " + streak : "NEXT \xB7 " + stands[1 - side2].name.toUpperCase() + " R" + (s3.round + waves.packEvery);
      const action = g.runStats.rushHour ? "" : first2 > g.wave ? "NEXT WAVE \xB7 MINT HEALS" : "SPRINT BACK \xB7 MINT HEALS";
      const lure = s3.passes + "\xD7 LURE THROUGH R" + (first2 + 3);
      tell(s3.name.toUpperCase() + " LIT IN " + time + "s \xB7 " + result + "\n" + (action ? action + " \xB7 " + lure : lure), 3);
      prize.receipt = g.notice;
      sound.post("rare");
    } else if (race.left <= 3 && Math.ceil(left4) > Math.ceil(race.left)) sound.post("tick", Math.ceil(race.left) * 2);
  }
  function join() {
    pass.joinable = prize.joined !== g.wave && !g.runStats.rushHour && !!g.items;
    if (!pass.joinable) return;
    if (g.ride || g.cycle || g.stumble || g.downTime || g.riseUntil > g.time || !g.health || busy4() || g.portalDelay || west2.house?.entered.has(g.p) || dist(g.p, head) > 3.8 || !g.nav.visible(g.p, head)) {
      pass.entry = null;
      pass.step = 0;
      return;
    }
    const start2 = pass.entry ??= { p: g.p.slice(), at: g.time };
    pass.step = Math.min(1, stepsSince(g.time, start2.at) / 25, dist(g.p, start2.p) / 6);
    if (pass.step < 1) return;
    prize.joined = g.wave;
    pass.burst = g.time;
    pass.joinable = false;
    const hp = Math.max(0, Math.min(30, 100 - g.health));
    g.health += hp;
    g.stamina = 1;
    g.items.stasisReady = Math.min(g.items.stasisReady, g.time);
    if (!g.noticeTime || g.notice === prize.receipt) {
      const win = g.noticeTime ? prize.receipt.split("\n")[0] + "\n" : "";
      tell(win + "IN STEP \xB7 " + (hp ? "+" + hp + " HP \xB7 " : "") + "STASIS READY", 1.9);
    }
    sound.powerReply?.(988, true);
  }
  function march() {
    const { lane: s3 } = prize;
    // During a break g.wave is still the round just cleared. Retire
    // the fourth lure before the next offer writes the same save slot.
    if (g.wave + Number(g.state === "break") > prize.first + 3) {
      prize = pass = null;
      return;
    }
    if (!local() || g.state !== "wave" || g.wave < prize.first) {
      pass = null;
      return;
    }
    if (prize.wave !== g.wave) {
      prize.wave = g.wave;
      prize.start = g.time + 2;
      prize.savedAge = null;
    }
    const elapsed = stepsSince(g.time, prize.start) / 20, span3 = (s3.length + link) / pace;
    const index = Math.floor(elapsed / (span3 + 1)), age = elapsed - index * (span3 + 1);
    if (index < 0 || index >= s3.passes || age > span3) {
      pass = null;
      return;
    }
    const m = index ? age * pace - link : s3.length - age * pace;
    position(s3, m, head);
    if (!pass || pass.index !== index) {
      // Restore the last heard beat from the existing ticket, including
      // South's return. A new beat on the first live step still plays.
      const prior = prize.savedAge == null ? -1 : prize.savedAge - index * (span3 + 1);
      pass = { lane: s3, index, head, beat: prior >= 0 ? beatAt(prior) : -1 };
      prize.savedAge = null;
    }
    pass.m = m;
    pass.age = age;
    pass.left = span3 - age;
    join();
    const beat4 = beatAt(age);
    if (beat4 !== pass.beat) {
      pass.beat = beat4;
      if (dist(g.p, head) < 21 && beat4 % 8 < 5) {
        sound.powerReply?.(motifs[index][beat4 % 8], beat4 % 8 === 4);
      }
    }
  }
  function update() {
    if (offer) {
      if (g.wave > offer[0].round || g.wave === offer[0].round && (g.state === "break" || !g.pending)) offer = null;
      else invite();
    }
    if (race) run3();
    if (prize) march();
  }
  function follow3(a, d2, enemies, dt) {
    if (!pass || d2 <= 1.35 || !g.pending && enemies.length <= 2 || a.crossing || !marchers.has(a.kind) || west2.house?.entered.has(a.p)) return false;
    const dx = head[0] - a.p[0], dz = head[1] - a.p[1];
    if (dx * dx + dz * dz > 225 || !g.nav.visible(a.p, head)) return false;
    // The host uses its own 3D pursuit and gait on this same head.
    return true;
  }
  const api = {
    // Only what's needed to resume in the same place and wave. The
    // ephemeral visual burst and the in-progress six-metre join reset.
    snapshot(s) {
      s.round = round;
      s.phase = race ? 2 : offer ? 1 : prize ? 3 : 0;
      s.side = (race || prize)?.lane.passes - 1 || 0;
      s.joined = +(prize?.joined === g.wave);
      s.late = prize ? prize.first - round : 0;
      s.age = race ? stepsSince(g.time, race.start) :
        prize ? Math.min(600, stepsSince(g.time, prize.start)) : 0;
      s.previous = lastRound === round ? 1+lastSide : lastRound === round-5 ? 3+lastSide : 0;
      s.streak = streak;
      s.longest = g.runStats.parade?.longest || 0;
      s.best = Math.min(32767, g.runStats.parade?.best || 0);
      for (let i=0;i<2;i++) {
        s.wins[i] = Math.min(5,wins[i]);
        s.gold[i] = Math.min(15,gold3[i]);
      }
    },
    restore(s, rotation = 0, frame, wave=g.wave) {
      // Replace the complete phase, even when rewinding a live adapter.
      // An old offer, head or partial join cannot survive a different save.
      offer = race = prize = pass = null;
      lastSide = lastRound = -1;
      announced = false;
      invitation2 = "";
      round = s.round; streak = s.streak;
      if (s.previous) {
        lastSide = (s.previous-1)&1;
        lastRound = s.previous>2 ? round-5 : round;
      }
      for (let i=0;i<2;i++) { wins[i]=s.wins[i]; gold3[i]=s.gold[i]; }
      // The codec normally populated these already. A rewind can also
      // predate the first win. Keep the device record separate.
      const saved = g.runStats.parade;
      if (s.longest || s.best) {
        if (saved?.longest !== s.longest || saved?.best !== s.best)
          g.runStats.parade = {longest:s.longest, best:s.best};
      } else if (saved) delete g.runStats.parade;
      if (!s.phase) return;
      const sites = stands.map((p,i)=>lane(p,i,round,rotation,stands));
      if (lastRound+5 === round) sites[1-lastSide].next = streak+1;
      const site=sites[s.side], start=(frame==null?g.time:frame*.05)-s.age/20;
      if (s.phase===1) offer=sites;
      if (s.phase===2) race={lane:site,start,left:(site.seconds*20-s.age)/20};
      if (s.phase===3) prize={lane:site,start,first:round+s.late,wonAt:-Infinity,
        wave,joined:s.joined?wave:-1,savedAge:s.age/20};
    },
    clear: clear3,
    target,
    update,
    follow: follow3,
    wins,
    gold: gold3,
    get offer() {
      return available2() ? offer : null;
    },
    get race() {
      return race;
    },
    get prize() {
      return prize;
    },
    get pass() {
      return pass;
    },
    get objective() {
      if (!race || !local() || busy4()) return null;
      const { lane: s3, left: left4 } = race;
      return { p: s3.end, text: s3.name + " arch \xB7 " + (Math.ceil(left4 * 10) / 10).toFixed(1) + "s", color: left4 < 2 ? "#ff816c" : s3.color };
    }
  };
  return api;
}

