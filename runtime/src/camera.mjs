/**
 * camera.mjs — Map presets, camera basis, voxel raycasting, fly/walk/vehicle
 * movement physics, and mouse/keyboard/pointer-lock input handlers.
 */

import {MOON} from '../colossus/sky.mjs';
import {campusFlight} from '../campus/flight.mjs';
import {metricState} from '../campus/metres.mjs';
import {rubbleWalk} from '../campus/rubbleWalk.mjs';
import {walkDistrict} from '../colossus/humanMotion.mjs';
import {aerialNear,climbOffset,walkEye} from '../colossus/returnWalk.mjs';

export const MAP_VIEWS = {
  103: { name: "中山大学南校园", at: [-138,64,133], yaw: 2.925, pitch: -.38, walkAt: [-146.75,.875,76.25] },
  2:   { name: "Meridian",     at: [0, 32, -55],     yaw: 0,     pitch: -0.30, walkAt: [18.39, 1.8, 11.52] },
  102: { name: "Miami",        at: [0, 34, -68],     yaw: 0,     pitch: -0.28, walkAt: [0, 2.2, 0] },
  4:   { name: "Riptide",      at: [-10, 38, -72],   yaw: 0.12,  pitch: -0.32, walkAt: [0, 12, -20] },
  5:   { name: "Capsize",      at: [-148, 54, -138], yaw: 0.78,  pitch: -0.24, walkAt: [0, 20, 0] },
  101: { name: "Sweet Hollow", at: [0, 30, -52],     yaw: 0,     pitch: -0.32, walkAt: [0, 2.2, 0] },
  100: { name: "Twin Spires",  at: [0, 52, -88],     yaw: 0,     pitch: -0.24, walkAt: [0, 2.2, -30] },
};

export const MAP_LANDMARKS = {
  103: [
    {name:"逸仙路 · 中轴线",at:[-169,66,189],yaw:2.94,pitch:-.39},
    {name:"怀士堂",at:[-145,6,69],yaw:-.20,pitch:-.04},
    {name:"惺亭与图书馆",at:[-165,29,-32],yaw:1.26,pitch:-.46},
    {name:"北门广场",at:[-61,12,-351],yaw:-.14,pitch:-.27},
    {name:"松园湖",at:[45,25,-122],yaw:-1.80,pitch:-.32},
    {name:"东运动场",at:[-34,30,173],yaw:2.18,pitch:-.57},
    {name:"园东湖",at:[68,17,103],yaw:2.32,pitch:-.33},
    {name:"园东宿舍",at:[207,44,-16],yaw:-2.82,pitch:-.46}
  ],
  2: [
    { name: "Downtown Skyline",   at: [0, 32, -55],     yaw: 0,     pitch: -0.30 },
    { name: "North Pier & Crane", at: [13, 30, -2],     yaw: 3.14,  pitch: -0.18 },
    { name: "Meridian Hotel",     at: [-2.2, 16, 18],   yaw: 3.14,  pitch: -0.24 },
    { name: "Exchange Bank",      at: [30, 18, -10],    yaw: 3.14,  pitch: -0.26 },
    { name: "Southgate Plaza",    at: [14, 18, 52],     yaw: -0.35, pitch: -0.18 },
    { name: "Helipad Roof",       at: [-22, 42, -16],   yaw: 0.9,   pitch: -0.34 },
  ],
  4: [
    { name: "Bay & Red Span",     at: [-10, 38, -72],   yaw: 0.12,  pitch: -0.32 },
    { name: "Crown Dam Crest",    at: [24, 52, -58],    yaw: -2.4,  pitch: -0.34 },
    { name: "Marina Promenade",   at: [-38, 12, 42],    yaw: 0.85,  pitch: -0.12 },
    { name: "Cable Car Ridge",    at: [48, 36, 10],     yaw: -1.65, pitch: -0.28 },
  ],
  5: [
    { name: "Odyssey Full Hull",  at: [-148, 54, -138], yaw: 0.78,  pitch: -0.24 },
    { name: "Sun Deck & Slides",  at: [24, 56, -42],    yaw: -0.45, pitch: -0.32 },
    { name: "Rooftop Pool",       at: [34, 52, -10],    yaw: -1.55, pitch: -0.28 },
    { name: "Stern & Wake",       at: [0, 38, 215],     yaw: 3.14,  pitch: -0.18 },
  ],
  102: [
    { name: "Ocean Drive",        at: [46, 14, 13],     yaw: 0.21,  pitch: -0.12 },
    { name: "Sail Club Sky Pool", at: [36.5, 45, -63],  yaw: -1.28, pitch: -0.20 },
    { name: "South Beach",        at: [88, 24, 42],     yaw: -1.0,  pitch: -0.18 },
    { name: "Biscayne Panorama",  at: [72, 58, 143],    yaw: -2.7,  pitch: -0.30 },
    { name: "Port Miami",         at: [-92, 26, 74],    yaw: 2.15,  pitch: -0.22 },
  ],
  101: [
    { name: "Main Street",        at: [0, 30, -52],     yaw: 0,     pitch: -0.32 },
    { name: "Diner & Bus Stop",   at: [-24, 10, -14],   yaw: 0.72,  pitch: -0.15 },
    { name: "Hillside Overlook",  at: [42, 34, 48],     yaw: -2.35, pitch: -0.30 },
  ],
  100: [
    { name: "Twin Spires Plaza",  at: [0, 52, -88],     yaw: 0,     pitch: -0.24 },
    { name: "Waterfront Canal",   at: [58, 26, -24],    yaw: -1.45, pitch: -0.18 },
    { name: "High Roof View",     at: [-46, 74, 44],    yaw: 2.35,  pitch: -0.42 },
  ],
};

export const ZOMBIE_MAPS = new Set([2, 5, 101]);

export function createCameraController({ canvas, initialMapId, initialZombies, stageMod }) {
  const safeFlight=campusFlight(stageMod?.grid);
  const initPreset = MAP_VIEWS[initialMapId] || MAP_VIEWS[2];
  const camState = {
    at: [...initPreset.at],
    vel: [0, 0, 0],
    yaw: initPreset.yaw,
    pitch: initPreset.pitch,
    fov: 1.05,
    sensitivity: 1.0,
    invertY: false,
    paused: false,
    fly: !initialZombies,
    night: initialZombies,
    nightBlend: initialZombies ? 1 : 0,
    storm: false,
    stormBlend: 0,
    flash: 0,
    nextFlashAt: 4,
    slow: false,
    viewIdx: 0,
    grapple: null,
    loads: false,
    glbCars: true,
    bloom: true,
    reflections: true,
    dynLights: true,
    flashlight: false,
    rainWetness: 0,
    shadows: true,
    sunTime: 0.28,
    sunAuto: true,
    zombies: initialZombies,
    soundOn: true,
    keys: new Set(),
    dragging: false,
    lastX: 0,
    lastY: 0,
    mouseDownL: false,
    mouseDownR: false,
    fireCooldown: 0,
  };

  function buildCamera() {
    const cy = Math.cos(camState.yaw), sy = Math.sin(camState.yaw);
    const cp = Math.cos(camState.pitch), sp = Math.sin(camState.pitch);
    const forward = [sy * cp, sp, cy * cp];
    const right = [-cy, 0, sy];
    const up = [
      right[1] * forward[2] - right[2] * forward[1],
      right[2] * forward[0] - right[0] * forward[2],
      right[0] * forward[1] - right[1] * forward[0],
    ];
    return {
      at: walkEye(camState),
      forward,
      up,
      right,
      fov: camState.giantFov || camState.fov,
      aspect: canvas.width / canvas.height,
      // On campus a 12.2 cm near plane fits inside the walker's clearance
      // and keeps glazing and small lettering distinct in the depth buffer.
      near: initialMapId===103 ? (camState.colossus ? .09 : .061) : (camState.colossus ? .18 : .02),
      far: 2500,
      time: globalThis.time.now,
      nightfall: camState.nightBlend,
      storm: camState.stormBlend,
      flash: camState.flash,
      resolution: [canvas.width, canvas.height],
    };
  }

  function aimRaycast(cam, maxDist = 400) {
    try {
      const h = stageMod?.grid?.ray?.(
        cam.at[0], cam.at[1], cam.at[2],
        cam.forward[0], cam.forward[1], cam.forward[2],
        maxDist
      );
      if (h && Number.isFinite(h.d)) {
        return {
          hit: true,
          part: h.a,
          d: h.d,
          x: cam.at[0] + cam.forward[0] * h.d,
          y: cam.at[1] + cam.forward[1] * h.d,
          z: cam.at[2] + cam.forward[2] * h.d,
          nx: h.nx ?? 0,
          ny: h.ny ?? 1,
          nz: h.nz ?? 0,
        };
      }
    } catch {}
    const d = 110;
    return {
      hit: false,
      d,
      x: cam.at[0] + cam.forward[0] * d,
      y: Math.max(0.5, cam.at[1] + cam.forward[1] * d),
      z: cam.at[2] + cam.forward[2] * d,
      nx: 0, ny: 1, nz: 0,
    };
  }

  let driveSendAt = 0;
  let lastDriveKey = "";
  let heliSendAt = 0;

  function stepMovement({ now, rawDt, dt, s, nextSeed, cityWalk=!!s.status?.colossus }) {
    if (camState.paused) return;
    const cam0 = buildCamera();
    const shift = camState.keys.has("ShiftLeft") || camState.keys.has("ShiftRight");
    const myCar = s.status?.road?.vehicles?.find(v => v.owner === s.owner);
    const myBird = s.status?.bird && s.status.bird.pilot === s.owner && !s.status.bird.dead ? s.status.bird : null;

    if (myBird || myCar || camState.grapple || camState.fly || s.zombies) camState.stepLift = 0;
    if (myBird) {
      s.onboard = true;
      const thrust = (camState.keys.has("KeyW") ? 1 : 0) - (camState.keys.has("KeyS") ? 1 : 0);
      const slip = (camState.keys.has("KeyD") ? 1 : 0) - (camState.keys.has("KeyA") ? 1 : 0);
      const climb = (camState.keys.has("Space") || camState.keys.has("KeyE") ? 1 : 0) - (camState.keys.has("KeyC") || camState.keys.has("KeyQ") ? 1 : 0);
      const f = Math.sin(camState.yaw), g = Math.cos(camState.yaw);
      const mag = Math.max(1, Math.hypot(thrust, slip));
      const tx = (f * thrust - g * slip) / mag;
      const tz = (g * thrust + f * slip) / mag;
      if (now - heliSendAt > 120) {
        heliSendAt = now;
        globalThis.spawn({
          strike: {
            v: s.game, tick: Math.max(1, Math.floor(globalThis.time.now * 60) + 1),
            issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1,
            seed: nextSeed(), tool: 17,
            x: tx, y: climb, z: tz, ox: myBird.x, oy: myBird.y, oz: myBird.z,
            dx: cam0.forward[0], dy: cam0.forward[1], dz: cam0.forward[2],
            mat: 0, alt: !!shift,
          },
        });
      }
      const follow = 1 - Math.exp(-rawDt * 7);
      const cx = myBird.x - cam0.forward[0] * 17, cy = myBird.y - cam0.forward[1] * 17 + 4.2, cz = myBird.z - cam0.forward[2] * 17;
      camState.at[0] += (cx - camState.at[0]) * follow;
      camState.at[1] += (cy - camState.at[1]) * follow;
      camState.at[2] += (cz - camState.at[2]) * follow;
    } else if (camState.grapple) {
      const g = camState.grapple;
      const gx = g[0] - camState.at[0], gy = g[1] - camState.at[1], gz = g[2] - camState.at[2];
      const dist = Math.hypot(gx, gy, gz);
      if (dist < 1.8) {
        camState.grapple = null;
      } else {
        const step = Math.min(dist, 58 * rawDt);
        camState.at[0] += (gx / dist) * step;
        camState.at[1] += (gy / dist) * step;
        camState.at[2] += (gz / dist) * step;
      }
    } else if (myCar) {
      s.driving = true;
      const fwd = (camState.keys.has("KeyW") ? 1 : 0) - (camState.keys.has("KeyS") ? 1 : 0);
      const turn = (camState.keys.has("KeyD") ? 1 : 0) - (camState.keys.has("KeyA") ? 1 : 0);
      const jump = camState.keys.has("Space") ? 1 : 0;
      const ram = (shift || camState.mouseDownL) ? 1 : 0;
      const dkey = `${fwd},${turn},${jump},${ram}`;
      if (dkey !== lastDriveKey || now - driveSendAt > 350) {
        lastDriveKey = dkey;
        driveSendAt = now;
        globalThis.spawn({
          strike: {
            v: s.game, tick: Math.max(1, Math.floor(globalThis.time.now * 60) + 1),
            issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1,
            seed: nextSeed(), tool: 22,
            x: fwd, y: jump, z: turn, ox: myCar.x, oy: myCar.y, oz: myCar.z,
            dx: ram, dy: 0, dz: 0, mat: 0, alt: !!ram,
          },
        });
      }
      const hLen = Math.hypot(myCar.dx || 0, myCar.dz || 0);
      const hx = hLen > 0.1 ? myCar.dx / hLen : Math.sin(camState.yaw);
      const hz = hLen > 0.1 ? myCar.dz / hLen : Math.cos(camState.yaw);
      const back = myCar.dozer ? 8.5 : 7.5;
      const rise = myCar.dozer ? 3.8 : 2.8;
      const tx = myCar.x - hx * back, ty = myCar.y + rise, tz = myCar.z - hz * back;
      const follow = 1 - Math.exp(-dt * 8);
      camState.at[0] += (tx - camState.at[0]) * follow;
      camState.at[1] += (ty - camState.at[1]) * follow;
      camState.at[2] += (tz - camState.at[2]) * follow;
      camState.yaw = Math.atan2(hx, hz);
      camState.pitch = -0.22;
    } else if (camState.fly) {
      const before=s.game===103&&cityWalk&&!camState.colossus?camState.at.slice():null;
      const speed = (shift ? 75 : 26) * dt * (s.game===103?.5:1);
      const pm = camState.padMove;
      const fwdIn = ((camState.keys.has("KeyW") ? 1 : 0) - (camState.keys.has("KeyS") ? 1 : 0)) + (pm?.forward || 0);
      const rightIn = ((camState.keys.has("KeyD") ? 1 : 0) - (camState.keys.has("KeyA") ? 1 : 0)) + (pm?.right || 0);
      if (fwdIn) for (let i = 0; i < 3; i++) camState.at[i] += cam0.forward[i] * speed * fwdIn;
      if (rightIn) for (let i = 0; i < 3; i++) camState.at[i] += cam0.right[i] * speed * rightIn;
      if (camState.keys.has("KeyE") || camState.keys.has("Space") || camState.padJump) camState.at[1] += speed;
      if (camState.keys.has("KeyQ") || camState.keys.has("KeyC") || camState.padCrouch) camState.at[1] -= speed;
      if(before)safeFlight(camState.at,before);
    } else if (s.zombies && s.outbreak && !camState.fly) {
      // Zombies mode on-foot movement is driven by playSurvival() + Navigation
    } else {
      const speed = (shift ? 16 : 8) * dt;
      const fwdXZ = [Math.sin(camState.yaw), 0, Math.cos(camState.yaw)];
      const rightXZ = [-Math.cos(camState.yaw), 0, Math.sin(camState.yaw)];
      const pm = camState.padMove;
      const fwdIn = ((camState.keys.has("KeyW") ? 1 : 0) - (camState.keys.has("KeyS") ? 1 : 0)) + (pm?.forward || 0);
      const rightIn = ((camState.keys.has("KeyD") ? 1 : 0) - (camState.keys.has("KeyA") ? 1 : 0)) + (pm?.right || 0);
      let mx = fwdXZ[0] * fwdIn + rightXZ[0] * rightIn;
      let mz = fwdXZ[2] * fwdIn + rightXZ[2] * rightIn;
      const ml = Math.hypot(mx, mz);
      if (cityWalk && !s.zombies && stageMod?.grid?.table) {
        const step=speed/Math.max(1,ml);
        const sysu=s.game===103;
        const walker=sysu?metricState(camState):camState;
        const ground=sysu?rubbleWalk(s,stageMod).walk(walker,step*ml,dt):stageMod.grid;
        walkDistrict(walker,ground,mx*step,mz*step,dt,camState.keys.has("Space")||camState.padJump,shift,s.game);
        return;
      }
      if (ml > 0.001) {
        const clamped = Math.min(1, ml);
        camState.at[0] += (mx / ml) * speed * clamped;
        camState.at[2] += (mz / ml) * speed * clamped;
      }
      const oldEye = camState.at[1];
      camState.vel[1] -= 24 * dt;
      camState.at[1] += camState.vel[1] * dt;
      let floorY = 0;
      try {
        const down = stageMod?.grid?.ray?.(camState.at[0], camState.at[1] + 0.4, camState.at[2], 0, -1, 0, 200);
        if (down && Number.isFinite(down.d)) floorY = (camState.at[1] + 0.4) - down.d;
      } catch {}
      const eyeH = 1.75;
      const landed = camState.at[1] <= floorY + eyeH;
      if (landed) {
        camState.at[1] = floorY + eyeH;
        camState.vel[1] = (camState.keys.has("Space") || camState.padJump) ? 9.5 : 0;
      }
      if (camState.easeClimb) {
        camState.stepLift = climbOffset(camState.stepLift, dt, camState.at[1] - oldEye, landed);
      }
    }
  }

  function syncGlobalsAndAtmosphere({ rawDt, res, device, s, lensThing }) {
    const cam = buildCamera();
    if(camState.fly&&!camState.colossus&&s.status?.colossus&&!s.zombies){
      cam.near=aerialNear(stageMod?.grid,cam);
    }
    globalThis.mainCamera.at = { x: cam.at[0], y: cam.at[1], z: cam.at[2] };
    globalThis.mainCamera.forward = { x: cam.forward[0], y: cam.forward[1], z: cam.forward[2] };
    globalThis.mainCamera.up = { x: cam.up[0], y: cam.up[1], z: cam.up[2] };
    globalThis.mainCamera.right = { x: cam.right[0], y: cam.right[1], z: cam.right[2] };
    globalThis.mainCamera.resolution = { x: canvas.width, y: canvas.height };
    if (lensThing) {
      lensThing.camera = cam.fov;
      s.streetLens = lensThing;
      if (lensThing.at) {
        lensThing.at.x = cam.at[0];
        lensThing.at.y = cam.at[1];
        lensThing.at.z = cam.at[2];
      }
      if (lensThing.rotation) {
        lensThing.rotation.x = camState.pitch;
        lensThing.rotation.y = camState.yaw + Math.PI;
        lensThing.rotation.z = 0;
      }
      if (lensThing.eye && lensThing.eye.look) {
        lensThing.eye.look.turn = camState.yaw + Math.PI;
        lensThing.eye.look.tilt = camState.pitch;
      }
    }

    const targetNight = camState.night ? 1 : 0;
    camState.nightBlend += (targetNight - camState.nightBlend) * Math.min(1, rawDt * 6);
    const targetStorm = camState.storm ? 1 : 0;
    camState.stormBlend += (targetStorm - camState.stormBlend) * Math.min(1, rawDt * 3);
    if (camState.storm) {
      if (globalThis.time.now >= camState.nextFlashAt) {
        camState.flash = 1.0;
        camState.nextFlashAt = globalThis.time.now + 3.5 + Math.random() * 5.5;
      }
      camState.flash *= Math.exp(-rawDt * 8.5);
    } else {
      camState.flash = 0;
    }
    const nb = camState.nightBlend;
    if (camState.sunAuto && !camState.night) {
      camState.sunTime = (camState.sunTime + rawDt * 0.0045) % 1.0;
    }
    const elev = 0.24 + 0.62 * Math.sin(Math.PI * camState.sunTime);
    const azim = -1.15 + camState.sunTime * 2.30;
    const horiz = Math.sqrt(Math.max(0.05, 1 - elev * elev));
    const daySun = [Math.sin(azim) * horiz, elev, -Math.cos(azim) * horiz];
    const moonDir = MOON;
    const rawSun = [
      daySun[0] * (1 - nb) + moonDir[0] * nb,
      daySun[1] * (1 - nb) + moonDir[1] * nb,
      daySun[2] * (1 - nb) + moonDir[2] * nb,
    ];
    const sLen = Math.hypot(rawSun[0], rawSun[1], rawSun[2]) || 1;
    const sunDir = [rawSun[0] / sLen, rawSun[1] / sLen, rawSun[2] / sLen];
    device.queue.writeBuffer(res.buffers.byName.get("cityFxSun"), 0, new Float32Array([sunDir[0], sunDir[1], sunDir[2], 1.0]).buffer);
    return { cam, sunDir, nb };
  }

  return {
    camState,
    buildCamera,
    aimRaycast,
    stepMovement,
    syncGlobalsAndAtmosphere,
  };
}
