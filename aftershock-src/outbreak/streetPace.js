// Last Ride Out 2 simulation.js, standing outdoor movement, including
// tap braking, sprint steering and the contact correction after stridePast.
// The fixed deck's actual path comes from Aftershock's swept capsule.
const streetWalk = 5.2, streetSprint = 11.2 * 0.9;
const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export function streetPace() {
  let walkHeld = 0, walkWeight = 0, walkBrake = 30;
  let walkThrow = 1, coastBrake = 0, coastX = 0, coastZ = 0;
  let coastAge = 0, heldX = 0, heldZ = 0, coastTarget = 0;
  function clearWalk(moving = false) {
    walkHeld = moving ? 0.3 : 0;
    walkWeight = moving ? 1 : 0;
    walkBrake = 30;
    walkThrow = 1;
    coastBrake = coastAge = coastTarget = heldX = heldZ = 0;
  }

  let wallX = 0, wallZ = 0, sprint = false;
  const result = { vx: 0, vz: 0, mx: 0, mz: 0, travel: 0 };
  function clear(moving) {
    wallX = wallZ = 0;
    clearWalk(moving);
  }
  function contact(x,z,shoulder=false) {
    result.travel = Math.hypot(x,z);
    const cx = result.mx - x, cz = result.mz - z, miss = cx*cx + cz*cz;
    if (miss > 1e-12) {
      const into = Math.max(0,(result.vx*cx + result.vz*cz)/miss);
      result.vx -= cx*into;
      result.vz -= cz*into;
      if (sprint && !shoulder) {wallX += cx*into;wallZ += cz*into;}
    }
  }
  function step(x2, z2, yaw, facing, dt, vx, vz, running, ads, sprintMix) {
    const mag = Math.hypot(x2, z2), sprint2 = running && mag;
    sprint = !!sprint2;
    if (!sprint) wallX = wallZ = 0;
    if (sprint2) {
      clearWalk(mag);
    } else {
      const u = Math.min(1, mag * 10), held = u * u * (3 - 2 * u);
      const bonus = 64 * Math.min(walkHeld / 0.1, (0.3 - walkHeld) / 0.2);
      if (!coastBrake && walkBrake === 30) coastAge = 0;
      if (x2 !== heldX || z2 !== heldZ) {
        const prior = heldX * heldX + heldZ * heldZ;
        const change = prior ? 1 - clamp((x2 * heldX + z2 * heldZ) / Math.max(prior, x2 * x2 + z2 * z2)) : 1;
        const fade = change * clamp((coastAge - 0.1) / 0.2);
        walkBrake -= (walkBrake - 30) * fade;
        if (mag >= 1) {
          coastBrake = 0;
          walkThrow = 1;
        } else {
          const speed3 = Math.hypot(vx, vz);
          if (speed3) {
            const fresh2 = coastBrake ? change * clamp(coastTarget / speed3) : 1;
            const rate = walkBrake + walkWeight * bonus, old = 30 + (coastBrake - 30) * (1 - fade);
            coastBrake = rate + (old - rate) * (1 - fresh2) * held;
            coastX += (vx / speed3 - coastX) * fresh2;
            coastZ += (vz / speed3 - coastZ) * fresh2;
            if (prior) walkThrow = walkThrow * (1 - fresh2) + Math.min(1, Math.sqrt(prior)) * fresh2;
          } else {
            walkThrow = mag || 1;
            coastBrake = 0;
          }
        }
        heldX = x2;
        heldZ = z2;
      }
      coastAge += dt;
      if (held < walkWeight) {
        walkBrake += (walkWeight - held) * bonus;
      } else if (held > walkWeight) {
        walkHeld *= walkWeight / held;
        walkBrake = 30 + (walkBrake - 30) * (1 - held) / (1 - walkWeight);
      }
      walkWeight = held;
      walkHeld = mag ? Math.min(0.3, walkHeld + dt) : 0;
    }
    let speed = sprint2 ? streetSprint : streetWalk;
    if (sprint2 && sprintMix < 1) speed = streetWalk + (streetSprint - streetWalk) * sprintMix;
    speed *= 1 - 0.48 * ads;
    const arc = mag ? yaw - facing : 0;
    const count = arc ? Math.ceil(Math.abs(arc) / 0.12) : 1, dt2 = dt / count;
    const norm = Math.max(1, mag);
    let mx = 0, mz = 0;
    for (let i = 0; i < count; i++) {
      const bearing = arc ? facing + arc * (i + 0.5) / count : yaw;
      const c = Math.cos(bearing), s = Math.sin(bearing);
      const dx = c * x2 - s * z2, dz2 = -s * x2 - c * z2;
      const target = speed, push = 18;
      const tx = dx * target / norm, tz = dz2 * target / norm;
      mx += tx * dt2;
      mz += tz * dt2;
      let stopRate = walkBrake;
      if (mag && coastBrake) {
        const m = mag / walkThrow, rate = Math.max(30, coastBrake * (1 - m * Math.log1p(1 / m)));
        stopRate += (rate - stopRate) * clamp(-(coastX * dx + coastZ * dz2) / mag);
      }
      const dot = vx * tx + vz * tz, goal = tx * tx + tz * tz;
      let brake = !mag ? dt2 : dot < 0 ? Math.min(dt2, Math.log1p(-dot / goal) / stopRate) : 0;
      if (mag < 1 && brake < dt2) {
        const excess2 = vx * vx + vz * vz - goal;
        if (excess2 > 0) {
          const until = dot >= goal ? dt2 : Math.min(dt2, Math.log1p(excess2 / (2 * (goal - dot))) / stopRate);
          brake += Math.max(0, until - brake) * Math.min(1, (1 - mag) * 10);
        }
      }
      coastTarget = target * Math.min(1, mag);
      const slow = brake ? Math.exp(-stopRate * brake) : 1;
      const end4 = brake === dt2 ? slow : slow * Math.exp(-push * (dt2 - brake));
      const area = (1 - slow) / stopRate + (slow - end4) / push;
      let side2 = sprint2 && brake < dt2 ? (vx * tz - vz * tx) / goal : 0;
      if (wallX || wallZ) {
        if (wallX * tx + wallZ * tz > 0) {
          const free = ((vx + wallX) * tz - (vz + wallZ) * tx) / goal;
          side2 = clamp(free, Math.min(0, side2), Math.max(0, side2));
          wallX *= end4;
          wallZ *= end4;
          if (wallX * wallX + wallZ * wallZ < 1e-8) wallX = wallZ = 0;
        } else wallX = wallZ = 0;
      }
      mx += (vx - tx) * area;
      mz += (vz - tz) * area;
      vx = tx + (vx - tx) * end4;
      vz = tz + (vz - tz) * end4;
      if (side2) {
        const stop3 = Math.exp(-stopRate * dt2), drift = side2 * ((1 - stop3) / stopRate - area);
        mx += tz * drift;
        mz -= tx * drift;
        vx += tz * side2 * (stop3 - end4);
        vz -= tx * side2 * (stop3 - end4);
      }
      if (!mag && vx * vx + vz * vz < 25e-6) {
        vx = vz = 0;
        clearWalk();
      }
    }
    result.vx = vx;
    result.vz = vz;
    result.mx = mx;
    result.mz = mz;
    return result;
  }
  return {step, clear, contact};
}
