// Outbreak cuts.js, with the same leaves for movement, shots and drawing.
import {washDay} from './sourceWash.js';
import {breakRush} from './sourcePursuit.js';
var price2 = 400;
const swingTime = .43;
// Project the swept collision box of one of the two mirrored leaves onto
// the sill. Include the route grid's shoulder and trim (gardenCollision).
function walkThrough(gate) {
  const q = gate.panels[0], [nx, nz] = gate.n;
  const along = Math.abs(q.s * nz - q.c * nx);
  const across = Math.abs(q.s * nx + q.c * nz);
  return (2 * q.length + .01 + .268) * along + ((q.depth || .071) + .268) * across < gate.hinge;
}
function createCuts(g, west2, nav, sound) {
  const gates = west2.gardenGates || [], guest = () => g.coop && !g.coop.host;
  let bits = 0, locked = gates.map((gate2) => gate2.p);
  // Wash Day posts one crossing event after freezing the whole group.
  // Respond on that edge even in a silent room, then forward its cue.
  const line2 = washDay(g, west2, nav, {
    washDay(pan, count) {
      breakRush(g, line2.current.crowd, nav);
      sound?.washDay?.(pan, count);
    }
  });
  const actions = gates.map((gate2) => {
    const { p, n, name, hinge, bit: bit2 } = gate2;
    let elapsed = 0, side2 = 1;
    const front = [p[0] + n[0] * 1.25, p[1] + n[1] * 1.25];
    const back = [p[0] - n[0] * 1.25, p[1] - n[1] * 1.25];
    function reachable(player = g) {
      if (gate2.open || gate2.mounted === false || g.world && g.world !== west2 ||
          g.coop?.paused || g.coop?.waiting) return false;
      if (!player?.p || player.ride || player.downTime || player.stumble || player.cycle ||
          player === g && g.coop?.localDown || player !== g && (player.health <= 0 || player.away)) return false;
      const x2 = player.p[0] - p[0], z2 = player.p[1] - p[1];
      if (!(x2 * x2 + z2 * z2 < 6.25) || Math.abs(x2 * n[1] - z2 * n[0]) > hinge || west2.house?.entered.has(player.p)) return false;
      return nav.visible(player.p, x2 * n[0] + z2 * n[1] > 0 ? front : back);
    }
    function use() {
      if (!reachable() || g.coop?.streetPending) return;
      if (guest() && !g.coop.street) {
        g.notice = "ASK THE HOST TO OPEN " + name;
        g.noticeTime = 1.5;
        return;
      }
      if (g.points < price2) {
        const gap2 = price2 - g.points;
        g.notice = name + "   /   NEED " + gap2 + " MORE " + (gap2 === 1 ? "PT" : "PTS");
        g.noticeTime = 1.4;
        return;
      }
      if (guest()) return g.coop.street("gate", bit2, price2, name);
      g.points -= price2;
      apply(bits | bit2, true, g);
      sound.buy();
    }
    const action = { p, get label() {
      return (guest() && !g.coop.street ? "HOST CAN OPEN " : "OPEN ") + name + " \xB7 " + price2 + " PTS";
    }, use };
    return {
      action,
      reachable,
      bit: bit2,
      set(open, animate2, buyer) {
        if (gate2.open === open) return;
        if (g.coop) side2 = bit2 === 1 ? 1 : -1;
        if (open && animate2) {
          if (!g.coop) side2 = (buyer.p[0] - p[0]) * n[0] + (buyer.p[1] - p[1]) * n[1] > 0 ? 1 : -1;
          g.notice = name + " OPEN" + (bits === 3 ? "   /   GARDEN LOOP COMPLETE" : "");
          g.noticeTime = 1.7;
          if (bits === 3 && line2.solo()) {
            g.notice += "\nLEAD TWO THROUGH A CUT FOR WASH DAY";
            g.noticeTime = 3;
          }
          if ((g.p[0]-p[0])**2 + (g.p[1]-p[1])**2 < 144) sound.door(true);
        }
        gate2.open = open;
        elapsed = open && !animate2 ? swingTime : 0;
        // The purchase bit is immediate. Wash Day and routing share the
        // first pose that actually admits a body between the leaves.
        gate2.passable = open && (!animate2 || !gate2.panels?.length);
        gate2.pose(elapsed / swingTime, side2);
        return !open || gate2.passable;
      },
      update(dt) {
        if (!gate2.open || elapsed >= swingTime || !(dt > 0)) return;
        // A guest can receive several steps at once. Normalize elapsed
        // room time before easing so every batch yields the same tips.
        elapsed += dt;
        const frame = Math.round(elapsed * 20);
        if (Math.abs(elapsed - frame * .05) < 1e-8) elapsed = frame * .05;
        const t = Math.min(1, elapsed / swingTime);
        gate2.pose(t, side2);
        if (!gate2.passable && (t === 1 || walkThrough(gate2))) {
          gate2.passable = true;
          return true;
        }
      }
    };
  });
  function refresh() {
    nav.refreshGates();
    nav.plot(g.world && g.world !== west2 ? west2.start : g.p);
    nav.seeds();
  }
  function apply(next, animate2 = false, buyer = g) {
    if (next === bits || !Number.isInteger(next) || next < 0 || next > 3) return;
    if (bits === 3) line2.reset();
    bits = next;
    let changed = false;
    for (const a of actions) if (a.set(!!(bits & a.bit), animate2, buyer)) changed = true;
    locked = gates.filter((gate2) => !gate2.open).map((gate2) => gate2.p);
    // A snapshot or a close is immediate. An animated purchase still has
    // a closed collision plane this tick. Replot once the gap is usable.
    if (changed) refresh();
  }
  if (gates.some((gate2) => gate2.open)) {
    for (const a of actions) a.set(false, false);
    nav.refreshGates();
  }
  return {
    target() {
      return actions.find((a) => a.reachable())?.action ?? null;
    },
    snapshot() {
      return bits;
    },
    apply(next, animate2) {
      apply(next, animate2);
    },
    request(player, bit2, quote) {
      if (!g.coop?.host || !player || quote !== price2) return false;
      const gate2 = actions.find((a) => a.bit === bit2);
      if (!gate2?.reachable(player)) return false;
      apply(bits | bit2, true, player);
      return true;
    },
    markers() {
      return locked;
    },
    get wash() {
      return bits === 3 ? line2.current : null;
    },
    get washReady() {
      return bits === 3 && line2.ready();
    },
    update(dt) {
      let changed = false;
      for (const a of actions) if (a.update(dt)) changed = true;
      if (changed) refresh();
    },
    // The input step has new player feet. Visual queries can only
    // advance the hinges and never decide whether a crossing occurred.
    updateWash() {
      if (bits === 3) line2.update();
    }
  };
}
export {createCuts,price2 as cutPrice};
export function gates(town){
 for(const gate of town.gardenGates){
  const yaw=Math.atan2(...gate.n);
  gate.pose=(t,side=1)=>{
   const angle=side*Math.PI*.5*(1-(1-t)**3+.033*Math.sin(Math.PI*t));
   for(let i=0;i<2;i++){
    const q=gate.panels[i],[pin,tip]=q.segment,dir=yaw+(i===0?angle:Math.PI-angle);
    q.s=Math.cos(dir);q.c=-Math.sin(dir);
    q.x=pin[0]+q.length*q.s;q.z=pin[1]+q.length*q.c;
    tip[0]=pin[0]+2*q.length*q.s;tip[1]=pin[1]+2*q.length*q.c;
   }
  };
 }
}
