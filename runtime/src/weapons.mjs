/**
 * weapons.mjs — 13 sandbox demolition/build tools, 6 launcher variants,
 * 8 build materials, strike dispatcher, and vehicle/input bindings.
 */

export const WEAPONS = [
  { key: "1", code: "Digit1", tool: 0,  name: "Rocket",  mat: 0, desc: "Rocket Launcher — Press Tab or pick a variant (Rocket / Meteor / Faultline / Deep Bore / Ray Gun / Nuke)!" },
  { key: "2", code: "Digit2", tool: 1,  name: "Cutter",  mat: 0, desc: "Laser cutter — Hold Left-click to slice cleanly through walls and columns." },
  { key: "3", code: "Digit3", tool: 2,  name: "Torch",   mat: 0, desc: "Flamethrower — Hold Left-click to scorch, ignite structures, and shatter glass." },
  { key: "4", code: "Digit4", tool: 3,  name: "Vortex",  mat: 0, desc: "Gravity well — Pulls loose building chunks in and hurls them outward." },
  { key: "5", code: "Digit5", tool: 4,  name: "Charge",  mat: 0, desc: "Remote C4 — Left-click to plant charges; press E or Right-click to detonate!" },
  { key: "6", code: "Digit6", tool: 5,  name: "Build",   mat: 7, desc: "Material brush — Left-click to place, Right-click to erase; Tab cycles material." },
  { key: "7", code: "Digit7", tool: 6,  name: "Orbital", mat: 0, desc: "Orbital strike — Calls down a massive multi-stage bombardment on the target." },
  { key: "8", code: "Digit8", tool: 7,  name: "Sledge",  mat: 0, desc: "Sledgehammer — Heavy close-range structural smash." },
  { key: "9", code: "Digit9", tool: 9,  name: "Cannon",  mat: 0, desc: "Heavy penetrator cannon — Fires high-velocity armor-piercing shells." },
  { key: "Z", code: "KeyZ",   tool: 13, name: "Sling",   mat: 0, desc: "Telekinetic Sling — Left-click to lift/hurl whole cars & building chunks; Right-click to drop." },
  { key: "0", code: "Digit0", tool: 10, name: "Winch",   mat: 0, desc: "Harpoon cable winch — Left-click twice to anchor & pull surfaces together; Right-click to cut." },
  { key: "P", code: "KeyP",   tool: 11, name: "Portals", mat: 0, desc: "Portal gun — Left-click for Cyan portal, Right-click for Coral portal (live portal vision!)." },
  { key: "G", code: "KeyG",   tool: 12, name: "Gravity", mat: 0, desc: "Gravity gun — Right-click to grab/drop cars & debris; Left-click to punt or hurl!" },
  { key: "K", code: "KeyK",   tool: 8,  name: "Demo",    mat: 0, desc: "Controlled demolition / Dam breach / Sink ship — Triggers signature map destruction." },
];

export const BUILD_MATERIALS = [
  { mat: 7,  name: "Brick" },
  { mat: 5,  name: "Concrete" },
  { mat: 6,  name: "Reinf. Conc" },
  { mat: 11, name: "Steel" },
  { mat: 8,  name: "Timber" },
  { mat: 10, name: "Glass" },
  { mat: 17, name: "Explosive Fuel" },
  { mat: 57, name: "Neon" },
];

export function createWeaponController({ s, arsenalMod, camCtrl, el, showToast, say, nextSeed, onFireStrike }) {
  const { camState, buildCamera, aimRaycast } = camCtrl;
  let activeWeaponIdx = 0;
  let activeBuildMatIdx = 0;
  let gravSteerTick = 0;
  const weaponBar = el("weaponBar");
  const variantBar = el("variantBar");
  const weaponDesc = el("weaponDesc");

  function renderVariantBar() {
    const w = WEAPONS[activeWeaponIdx];
    variantBar.innerHTML = "";
    if (w.tool === 0 && arsenalMod?.launchers) {
      variantBar.classList.add("open");
      const cur = arsenalMod.currentLauncher();
      for (const l of arsenalMod.launchers) {
        const pill = document.createElement("button");
        pill.className = "varpill" + (cur.key === l.key ? " active" : "");
        pill.textContent = l.name;
        pill.title = l.description;
        pill.addEventListener("click", () => {
          arsenalMod.equipLauncher(l.key);
          renderVariantBar();
          showToast(`Launcher: ${l.name} — ${l.description}`);
        });
        variantBar.appendChild(pill);
      }
      weaponDesc.textContent = `${cur.name} Launcher — ${cur.description} (Tab to cycle)`;
    } else if (w.tool === 5) {
      variantBar.classList.add("open");
      BUILD_MATERIALS.forEach((m, i) => {
        const pill = document.createElement("button");
        pill.className = "varpill" + (activeBuildMatIdx === i ? " active" : "");
        pill.textContent = m.name;
        pill.addEventListener("click", () => {
          activeBuildMatIdx = i;
          renderVariantBar();
          showToast(`Build Material: ${m.name}`);
        });
        variantBar.appendChild(pill);
      });
      weaponDesc.textContent = `Build (${BUILD_MATERIALS[activeBuildMatIdx].name}) — LMB place · RMB erase · Tab cycle material`;
    } else {
      variantBar.classList.remove("open");
      weaponDesc.textContent = `${w.name} — ${w.desc}`;
    }
  }

  function cycleVariant() {
    const w = WEAPONS[activeWeaponIdx];
    if (w.tool === 0 && arsenalMod?.cycleLauncher) {
      const next = arsenalMod.cycleLauncher();
      renderVariantBar();
      showToast(`Launcher: ${next.name} — ${next.description}`);
    } else if (w.tool === 5) {
      activeBuildMatIdx = (activeBuildMatIdx + 1) % BUILD_MATERIALS.length;
      renderVariantBar();
      showToast(`Build Material: ${BUILD_MATERIALS[activeBuildMatIdx].name}`);
    }
  }

  function selectWeapon(idx) {
    activeWeaponIdx = Math.max(0, Math.min(WEAPONS.length - 1, idx));
    const w = WEAPONS[activeWeaponIdx];
    s.tool = w.tool === 13 ? 9 : w.tool;
    renderVariantBar();
    [...weaponBar.children].forEach((b, i) => b.classList.toggle("active", i === activeWeaponIdx));
  }

  WEAPONS.forEach((w, i) => {
    const btn = document.createElement("button");
    btn.className = "wep" + (i === 0 ? " active" : "");
    btn.innerHTML = `<kbd>${w.key}</kbd><span>${w.name}</span>`;
    btn.addEventListener("click", () => selectWeapon(i));
    weaponBar.appendChild(btn);
  });
  renderVariantBar();

  function fireTool(toolOverride = null, alt = false) {
    if (camState.colossus || (toolOverride===null && document.body.classList.contains('bare-hands'))) return;
    const w = toolOverride != null
      ? (WEAPONS.find(x => x.tool === toolOverride) || { tool: toolOverride, mat: 0 })
      : WEAPONS[activeWeaponIdx];
    const cam = buildCamera();
    const aim = aimRaycast(cam, w.tool === 7 ? 12 : 400);
    const ox = cam.at[0] + cam.right[0] * 0.22 - cam.up[0] * 0.18 + cam.forward[0] * 0.4;
    const oy = cam.at[1] + cam.right[1] * 0.22 - cam.up[1] * 0.18 + cam.forward[1] * 0.4;
    const oz = cam.at[2] + cam.right[2] * 0.22 - cam.up[2] * 0.18 + cam.forward[2] * 0.4;
    const tick = Math.max(1, Math.floor(globalThis.time.now * 60) + 1);
    const seed = nextSeed();
    const now = globalThis.time.now;
    let wireTool = w.tool;
    let wireMat = w.mat || 0;
    let wireAlt = !!alt;
    let sx = aim.x, sy = aim.y, sz = aim.z;
    let sdx = cam.forward[0], sdy = cam.forward[1], sdz = cam.forward[2];
    let sox = ox, soy = oy, soz = oz;

    if (w.tool === 0 && toolOverride == null) {
      wireMat = arsenalMod?.currentLauncher?.()?.code || 0;
    } else if (w.tool === 5) {
      wireMat = BUILD_MATERIALS[activeBuildMatIdx]?.mat || 7;
    } else if (w.tool === 1 || w.tool === 2) {
      s.lastShot = now;
      s.workShot = { tool: w.tool, at: now };
    } else if (w.tool === 8 && s.game === 4 && (s.status?.tide?.age ?? -1) < 0) {
      wireTool = 29;
      showToast("Crown Dam Breached!");
    } else if (w.tool === 8 && s.game === 5) {
      wireTool = 29; sx = 1; sy = 0; sz = 0;
      showToast("Odyssey Hull Breached — Sinking!");
    } else if (w.tool === 13) {
      const held = s.status?.hands?.find(h => h.owner === s.owner);
      sox = cam.at[0]; soy = cam.at[1]; soz = cam.at[2];
      if (held) {
        wireTool = 12; wireAlt = !!alt;
        showToast(alt ? "Sling: Dropped" : "Sling: Launched!");
      } else {
        wireTool = 10; wireMat = 0; wireAlt = !!alt;
        showToast("Sling: Lifting target...");
      }
    } else if (w.tool === 10) {
      wireTool = alt ? 25 : 24;
      sox = cam.at[0]; soy = cam.at[1]; soz = cam.at[2];
      s.rigShot = now;
      s.rigSign = alt ? -1 : 1;
    } else if (w.tool === 11) {
      wireTool = 45;
      sdx = Math.round(aim.nx); sdy = Math.round(aim.ny); sdz = Math.round(aim.nz);
      if (Math.abs(sdx) + Math.abs(sdy) + Math.abs(sdz) !== 1) { sdx = 0; sdy = 1; sdz = 0; }
      s.lastGate = alt ? 1 : 0;
      s.fieldPulse = { t: now, kind: alt ? "coral" : "cyan", at: { x: aim.x, y: aim.y, z: aim.z } };
    } else if (w.tool === 12) {
      const held = s.status?.hands?.find(h => h.owner === s.owner);
      sox = cam.at[0]; soy = cam.at[1]; soz = cam.at[2];
      if (held) {
        wireTool = 12;
        wireAlt = !!alt;
        s.fieldPulse = { t: now, kind: alt ? "drop" : "throw", at: { x: aim.x, y: aim.y, z: aim.z } };
      } else {
        wireTool = 10;
        wireMat = alt ? 81 : 82;
        wireAlt = false;
        sx = 5;
        s.fieldPulse = { t: now, kind: alt ? "grab" : "push", at: { x: aim.x, y: aim.y, z: aim.z } };
      }
    }

    const strike = {
      v: s.game, tick, issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1,
      seed, tool: wireTool, x: sx, y: sy, z: sz, ox: sox, oy: soy, oz: soz,
      dx: sdx, dy: sdy, dz: sdz, mat: wireMat, alt: wireAlt,
    };
    globalThis.spawn({ strike });
    onFireStrike?.(strike);
    if (w.tool === 0 || w.tool === 9) s.ignition = now;
    say(`FIRE ${w.name || ("tool " + wireTool)}${alt ? " (ALT)" : ""} -> (${aim.x.toFixed(1)}, ${aim.y.toFixed(1)}, ${aim.z.toFixed(1)}) [${aim.hit ? (aim.d*(s.game===103?2:1)).toFixed(1) + "m" : "air"}]`);
  }

  function stepContinuousAndHold({ now, dt, cam }) {
    if (camState.fireCooldown > 0) camState.fireCooldown -= dt;
    if (camState.mouseDownL && camState.fireCooldown <= 0) {
      const w = WEAPONS[activeWeaponIdx];
      if (w.tool === 1 || w.tool === 2) {
        fireTool();
        camState.fireCooldown = 0.09;
      }
    }
    if ((s.tool === 12 || s.tool === 9) && s.status?.hands?.some(h => h.owner === s.owner) && now - gravSteerTick > 50) {
      gravSteerTick = now;
      const tick = Math.max(1, Math.floor(globalThis.time.now * 60) + 1);
      globalThis.spawn({
        strike: {
          v: s.game, tick, issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1,
          seed: nextSeed(), tool: 11, x: 5, y: 0, z: 0,
          ox: cam.at[0], oy: cam.at[1], oz: cam.at[2],
          dx: cam.forward[0], dy: cam.forward[1], dz: cam.forward[2],
          mat: s.tool === 12 ? 81 : 0, alt: false,
        },
      });
    }
  }

  return {
    getActiveIdx: () => activeWeaponIdx,
    getActiveWeapon: () => WEAPONS[activeWeaponIdx],
    renderVariantBar,
    cycleVariant,
    selectWeapon,
    fireTool,
    stepContinuousAndHold,
  };
}
