/**
 * zombies.mjs — Outbreak / Zombies Survival Mode bridge:
 * 3D skeletal zombie actors, 3D canine hounds, first-person firearms, bullet tracers,
 * world-space station signs, [E] prompts, hitmarkers, GPU hurt wash & Game Over UI.
 */
import { compose } from "../render.mjs";
import { createPipeline, buildMeshBuffers, computeViewProjection } from "../draw.mjs";
import { wrapAt, wrapVec3 } from "./store.mjs";
import { recordZombiesProgress, loadZombiesRecords } from "./settings.mjs";

export function createZombiesController({
  device, res, sceneFormat, depthFormat, prelude, resourcesSet,
  outbreakEnterMod, mapModuleBuffers, entitiesByComp, say, srcBase, s, camCtrl, el, nextSeed, onRecordsUpdated,
}) {
  const { camState, buildCamera } = camCtrl;
  let zombieActorsMod = null, zombieActorsPipe = null, zombieLoading = false;
  let zombieCanineMod = null, zombieCaninePipe = null;
  let zombieViewPipe = null, zombieViewMesh = null;
  let zombieTrailsMod = null, zombieTrailsPipe = null;
  let zombieArsenalMod = null;
  let wallMod = null, powerMod = null, suppliesMod = null;
  let hurtIntensity = 0;
  let runRecordedOver = false;
  let lastRecordSaveAt = 0;

  async function ensureZombiesPipeline() {
    if (zombieActorsPipe || zombieLoading) return;
    zombieLoading = true;
    try {
      outbreakEnterMod?.enterZombies?.();
      [zombieArsenalMod, wallMod, powerMod, suppliesMod] = await Promise.all([
        import(srcBase + "outbreak/combat/arsenal.js").catch(() => null),
        import(srcBase + "outbreak/wall.js").catch(() => null),
        import(srcBase + "outbreak/power.js").catch(() => null),
        import(srcBase + "outbreak/supplies.js").catch(() => null),
      ]);

      const mod = await import(srcBase + "outbreak/actors.js");
      const c = compose({ name: "outbreak_actors", shader: mod.shader, attributes: mod.attributes }, prelude, resourcesSet);
      if (c) {
        const sm = device.createShaderModule({ code: c.source, label: "outbreak.actors" });
        const info = await sm.getCompilationInfo();
        const errs = info.messages.filter(m => m.type === "error");
        if (errs.length) {
          say("zombies actors wgsl err: " + errs.slice(0, 2).map(e => `L${e.lineNum}:${e.message}`).join(" | "));
        } else {
          zombieActorsPipe = createPipeline(device, { name: "outbreak_actors", pipeline: mod.pipeline, vertexAttrs: c.vertexAttrs }, sm, c.source, res, sceneFormat, depthFormat);
          mapModuleBuffers(mod, false);
          zombieActorsMod = mod;
          say(`zombies 3D actors ready (${mod.vertexCount} verts, 36 slots)`);
        }
      }

      // Compile 3D skeletal zombie hounds (outbreak/visual/canine.js)
      try {
        const kmod = await import(srcBase + "outbreak/visual/canine.js");
        const kc = compose({ name: "outbreak_canine", shader: kmod.shader, attributes: kmod.attributes }, prelude, resourcesSet);
        if (kc) {
          const ksm = device.createShaderModule({ code: kc.source, label: "outbreak.canine" });
          const kinfo = await ksm.getCompilationInfo();
          if (!kinfo.messages.some(m => m.type === "error")) {
            zombieCaninePipe = createPipeline(device, { name: "outbreak_canine", pipeline: kmod.pipeline, vertexAttrs: kc.vertexAttrs }, ksm, kc.source, res, sceneFormat, depthFormat);
            mapModuleBuffers(kmod, false);
            zombieCanineMod = kmod;
            say(`zombies 3D canine hounds ready (${kmod.vertexCount} verts)`);
          }
        }
      } catch (ke) { say("zombies canine err: " + ke.message); }

      try {
        const vmod = await import(srcBase + "outbreak/combat/view.js");
        const vc = compose({ name: "outbreak_view", shader: vmod.shader, attributes: vmod.attributes }, prelude, resourcesSet);
        if (vc) {
          const vsm = device.createShaderModule({ code: vc.source, label: "outbreak.view" });
          const vinfo = await vsm.getCompilationInfo();
          if (!vinfo.messages.some(m => m.type === "error")) {
            zombieViewPipe = createPipeline(device, { name: "outbreak_view", pipeline: vmod.pipeline, vertexAttrs: vc.vertexAttrs }, vsm, vc.source, res, sceneFormat, depthFormat);
            mapModuleBuffers(vmod, false);
            if (vmod.mesh && vc.vertexAttrs?.length) zombieViewMesh = buildMeshBuffers(device, vmod.mesh, vc.vertexAttrs);
            say(`zombies 3D firearms ready (${zombieViewMesh?.vertexCount || 0} verts)`);
          }
        }
      } catch (ve) { say("zombies view err: " + ve.message); }

      try {
        const tmod = await import(srcBase + "outbreak/combat/trails.js");
        const tc = compose({ name: "outbreak_trails", shader: tmod.shader, attributes: tmod.attributes }, prelude, resourcesSet);
        if (tc) {
          const tsm = device.createShaderModule({ code: tc.source, label: "outbreak.trails" });
          const tinfo = await tsm.getCompilationInfo();
          if (!tinfo.messages.some(m => m.type === "error")) {
            zombieTrailsPipe = createPipeline(device, { name: "outbreak_trails", pipeline: tmod.pipeline, vertexAttrs: tc.vertexAttrs }, tsm, tc.source, res, sceneFormat, depthFormat);
            mapModuleBuffers(tmod, false);
            zombieTrailsMod = tmod;
            say("zombies bullet tracers ready");
          }
        }
      } catch (te) { say("zombies trails err: " + te.message); }
    } catch (e) {
      say("zombies pipeline err: " + e.message);
    }
    zombieLoading = false;
  }

  // Wire Overrun modal buttons
  el("btnOverrunRetry")?.addEventListener("click", () => {
    el("zombieOverrun")?.classList.remove("open");
    window.__switchMap?.(s.game || 2, true);
  });
  el("btnOverrunSandbox")?.addEventListener("click", () => {
    el("zombieOverrun")?.classList.remove("open");
    camState.zombies = false;
    el("btnZombies").textContent = "Sandbox";
    el("btnZombies").classList.remove("on");
    window.__switchMap?.(s.game || 2, false);
  });

  // Pooled 3D floating world signs projection
  const signPool = [];
  function updateWorldSigns(active) {
    const container = el("worldSigns");
    if (!container) return;
    if (!active || !entitiesByComp) {
      for (const node of signPool) node.style.display = "none";
      return;
    }
    const texts = entitiesByComp.get("text");
    if (!texts || !texts.size) {
      for (const node of signPool) node.style.display = "none";
      return;
    }
    const cam = buildCamera();
    const M = computeViewProjection(cam);
    const W = window.innerWidth;
    const H = window.innerHeight;
    let used = 0;

    for (const t of texts) {
      if (!t?.text || !t.at || (t.style && t.style.includes("display:none"))) continue;
      if ((t.at.space ?? t.at[0]) !== 1) continue;
      const wx = t.at.x ?? t.at[1] ?? 0;
      const wy = t.at.y ?? t.at[2] ?? 0;
      const wz = t.at.z ?? t.at[3] ?? 0;
      if (!Number.isFinite(wx + wy + wz)) continue;
      const cw = M[3] * wx + M[7] * wy + M[11] * wz + M[15];
      if (cw <= 0.15) continue;
      const nx = (M[0] * wx + M[4] * wy + M[8]  * wz + M[12]) / cw;
      const ny = (M[1] * wx + M[5] * wy + M[9]  * wz + M[13]) / cw;
      if (nx < -1.08 || nx > 1.08 || ny < -1.08 || ny > 1.08) continue;

      const px = (nx * 0.5 + 0.5) * W;
      const py = (0.5 - ny * 0.5) * H;
      if (px < 12 || px > W - 12 || py < 12 || py > H - 12) continue;

      let node = signPool[used];
      if (!node) {
        node = document.createElement("div");
        node.className = "wsign";
        container.appendChild(node);
        signPool.push(node);
      }
      used++;
      const dist = Math.hypot(wx - cam.at[0], wy - cam.at[1], wz - cam.at[2]);
      const scale = Math.max(0.68, Math.min(1.15, 11 / Math.max(4, dist)));
      const clampedY = Math.max(58, Math.min(H - 148, py));
      node.style.display = "";
      node.style.left = `${px.toFixed(1)}px`;
      node.style.top = `${clampedY.toFixed(1)}px`;
      node.style.fontSize = `${Math.round(12 * scale)}px`;
      node.style.opacity = String(Math.max(0.25, Math.min(1, (26 - dist) / 8)));
      node.textContent = String(t.text);
    }
    for (let i = used; i < signPool.length; i++) signPool[i].style.display = "none";
  }

  function drawRadar(w, pl) {
    const wrap = el("zombieRadarWrap");
    const cv = el("zombieRadar");
    if (!wrap || !cv) return;
    if (!s.zombies || !w || !pl) {
      wrap.classList.remove("open");
      return;
    }
    wrap.classList.add("open");
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const S = cv.width, R = S * 0.5, MAX_R = R - 8, RANGE = 44;
    ctx.clearRect(0, 0, S, S);

    // Clip to circle & draw range rings + FOV wedge
    ctx.save();
    ctx.beginPath();
    ctx.arc(R, R, MAX_R + 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = "rgba(118,244,255,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(R, R, MAX_R * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(R, R, MAX_R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(R - MAX_R, R); ctx.lineTo(R + MAX_R, R);
    ctx.moveTo(R, R - MAX_R); ctx.lineTo(R, R + MAX_R);
    ctx.stroke();

    // Player FOV cone pointing UP
    ctx.fillStyle = "rgba(118,244,255,0.09)";
    ctx.beginPath();
    ctx.moveTo(R, R);
    ctx.arc(R, R, MAX_R, -Math.PI * 0.5 - 0.52, -Math.PI * 0.5 + 0.52);
    ctx.closePath();
    ctx.fill();

    // Heading-up projection: forward = (sin(yaw), cos(yaw)), right = (-cos(yaw), sin(yaw))
    const sy = Math.sin(camState.yaw), cy = Math.cos(camState.yaw);
    const toRadar = (wx, wz, clampEdge = false) => {
      const dx = wx - (pl.x || 0), dz = wz - (pl.z || 0);
      const fwd = dx * sy + dz * cy;
      const right = -dx * cy + dz * sy;
      let rx = (right / RANGE) * MAX_R;
      let ry = (-fwd / RANGE) * MAX_R;
      const d = Math.hypot(rx, ry);
      if (clampEdge && d > MAX_R - 4) {
        const sc = (MAX_R - 4) / d;
        rx *= sc; ry *= sc;
      } else if (!clampEdge && d > MAX_R) {
        return null;
      }
      return [R + rx, R + ry];
    };

    const nav = s.outbreakNav;
    // Wall-buys (small crisp white squares)
    try {
      const racks = wallMod?.wallSites?.(nav);
      if (Array.isArray(racks)) {
        ctx.fillStyle = "rgba(235,244,255,0.75)";
        for (const rk of racks) {
          const pt = toRadar(rk.x, rk.z, false);
          if (pt) ctx.fillRect(pt[0] - 2, pt[1] - 2, 4, 4);
        }
      }
    } catch {}

    // Stations (Gale, Vesper, Ammo, Armor)
    if (Array.isArray(w.stations)) {
      for (const st of w.stations) {
        const pt = toRadar(st.x ?? 0, st.z ?? 0, true);
        if (!pt) continue;
        const kind = String(st.kind || "").toLowerCase();
        ctx.fillStyle = kind === "gale" ? "#7affc5"
          : kind === "vesper" ? "#efafff"
          : kind === "armor" ? "#86cdfd"
          : "#ffce79";
        ctx.beginPath();
        if (kind === "gale" || kind === "vesper") {
          ctx.moveTo(pt[0], pt[1] - 4);
          ctx.lineTo(pt[0] + 4, pt[1]);
          ctx.lineTo(pt[0], pt[1] + 4);
          ctx.lineTo(pt[0] - 4, pt[1]);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.arc(pt[0], pt[1], 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Power switch (clamped to rim while power is OFF)
    try {
      const pSite = !w.powerOn ? (powerMod?.powerSite?.(nav, w) || nav?.powerSite) : null;
      if (pSite && Number.isFinite(pSite.x) && Number.isFinite(pSite.z)) {
        const pt = toRadar(pSite.x, pSite.z, true);
        if (pt) {
          ctx.fillStyle = "#ffe066";
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } catch {}

    // Zombies & Canine Hounds
    if (Array.isArray(w.enemies)) {
      for (const e of w.enemies) {
        if (!(e.hp > 0) || e.dead) continue;
        const pt = toRadar(e.x, e.z, false);
        if (!pt) continue;
        ctx.fillStyle = e.kind === 5 ? "#ffaa33" : "#ff4f5e";
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], e.kind === 5 ? 3.5 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player chevron at center
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(R, R - 5);
    ctx.lineTo(R + 4, R + 4);
    ctx.lineTo(R, R + 2);
    ctx.lineTo(R - 4, R + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function updatePrompt(w, pl) {
    const box = el("zombiePrompt");
    if (!box) return;
    const nav = s.outbreakNav;
    if (!w || !pl || !(pl.hp > 0) || !nav || w.phase === "lost") {
      box.classList.remove("open");
      return;
    }
    const pts = Math.floor(pl.points || 0);
    let title = "", note = "", affordable = true, progress = 0;

    // 1. Wall-buy weapons
    const rack = wallMod?.wallNear?.(nav, pl);
    if (rack && zombieArsenalMod?.wallOffer && pl.gear) {
      const offer = zombieArsenalMod.wallOffer(pl.gear, rack.kind);
      affordable = !offer.blocked && pts >= offer.price;
      title = `[E] ${offer.refill && !offer.blocked ? "Refill " : "Buy "}${offer.name}`;
      note = offer.blocked || `${offer.price.toLocaleString()} PTS${affordable ? "" : ` · Need ${(offer.price - pts).toLocaleString()} more`}`;
    }

    // 2. Power switch
    if (!title) {
      const breaker = powerMod?.powerNear?.(nav, w, pl);
      if (breaker && !w.powerOn) {
        title = "[E] Restore Power · FREE";
        note = "Unlocks Amber Coil & Powered Stations";
        affordable = true;
      }
    }

    // 3. Supply crate
    if (!title) {
      const sup = suppliesMod?.supplyNear?.(nav, pl);
      if (sup && !suppliesMod?.supplyWait?.(w, pl)) {
        const price = suppliesMod?.magPrice ?? 250;
        affordable = pts >= price;
        title = `[E] Refill Magazine · ${price} PTS`;
        note = affordable ? "Ammo Crate" : `Need ${price - pts} more PTS`;
      }
    }

    // 4. Generic station proximity (Gale Post / Vesper / Armor)
    if (!title && Array.isArray(w.stations)) {
      let best = null, bestD = 2.6;
      for (const st of w.stations) {
        const d = Math.hypot((st.x ?? 0) - pl.x, (st.y ?? 0) - pl.y, (st.z ?? 0) - pl.z);
        if (d < bestD) { bestD = d; best = st; }
      }
      if (best) {
        const kind = String(best.kind || "station").toUpperCase();
        const price = best.price ?? (kind === "GALE" ? 950 : kind === "VESPER" ? 2000 : 500);
        affordable = pts >= price;
        title = `[E] ${kind === "GALE" ? "Gale Post Draw" : kind === "VESPER" ? "Vesper Upgrade" : kind}`;
        note = `${price.toLocaleString()} PTS${affordable ? "" : ` · Need ${(price - pts).toLocaleString()} more`}`;
      }
    }

    if (!title) {
      box.classList.remove("open");
      return;
    }
    el("zpTitle").textContent = title;
    el("zpNote").textContent = note;
    box.classList.toggle("locked", !affordable);
    const bar = el("zpBar");
    if (progress > 0) {
      bar.style.display = "block";
      el("zpFill").style.width = `${Math.min(100, Math.round(progress * 100))}%`;
    } else {
      bar.style.display = "none";
    }
    box.classList.add("open");
  }

  const zPrevHeld = new Set();
  const zBtn = (name, down) => {
    const was = zPrevHeld.has(name);
    if (down) zPrevHeld.add(name); else zPrevHeld.delete(name);
    return { held: !!down, pressed: !!down && !was };
  };
  const zPlayerThing = {
    at: wrapAt([1, 0, 1.65, 0]),
    rotation: wrapVec3([0, 0, 0]),
    suit: { mode: 0, weapon: 9, pitch: 0, crouch: 0, pace: 0, stride: 0, kick: 0, grapple: 0, radioID: 1, radioAt: 0, loaded: true },
    walk: { layout: "qwerty", pause: { pressed: false, held: false } },
  };
  const zFeet = { x: 0, y: 0, z: 0 };
  const zIssue = e => {
    const tick = Math.max(1, Math.floor(globalThis.time.now * 60) + 1);
    globalThis.spawn({
      strike: {
        v: s.game, tick, issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1,
        seed: nextSeed(), tool: 0, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1, mat: 0, alt: false,
        ...e,
      },
    });
  };

  function stepZombies({ dt, lensThing, renderVariantBar, safeStep }) {
    const zHudEl = el("zombieHud");
    const weaponDesc = el("weaponDesc");
    if (s.zombies) {
      if (!zombieActorsPipe && !zombieLoading) ensureZombiesPipeline();
      if (typeof s.admitted !== "number") s.admitted = Math.max(1, Math.floor(globalThis.time.now * 60) + 1);
      if (!s.touch) s.touch = {};
      if (!s.eye) s.eye = 1.65;
      const zMod = outbreakEnterMod?.zombies?.();
      if (zMod?.playSurvival && s.ready && lensThing) {
        const k = camState.keys;
        const p = !camState.paused;
        const pm = camState.padMove;
        const a = {
          move: {
            forward: p ? Math.max(-1, Math.min(1, ((k.has("KeyW") ? 1 : 0) - (k.has("KeyS") ? 1 : 0)) + (pm?.forward || 0))) : 0,
            right: p ? Math.max(-1, Math.min(1, ((k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0)) + (pm?.right || 0))) : 0,
          },
          fire: zBtn("fire", p && (camState.mouseDownL || camState.padFire)),
          alt: zBtn("alt", p && (camState.mouseDownR || camState.padAlt)),
          det: zBtn("det", p && (k.has("KeyE") || camState.padUse)),
          jump: zBtn("jump", p && (k.has("Space") || camState.padJump)),
          lower: zBtn("lower", p && (k.has("KeyC") || k.has("ControlLeft") || camState.padCrouch)),
          run: zBtn("run", p && (k.has("ShiftLeft") || k.has("ShiftRight"))),
          hook: zBtn("hook", false),
          stunts: zBtn("stunts", false),
          train: zBtn("train", false),
          one: zBtn("one", p && k.has("Digit1")),
          two: zBtn("two", p && k.has("Digit2")),
          three: zBtn("three", p && k.has("Digit3")),
          four: zBtn("four", p && k.has("Digit4")),
          five: zBtn("five", p && k.has("Digit5")),
          replay: zBtn("replay", p && (k.has("KeyR") || camState.padReload)),
          next: zBtn("next", p && k.has("KeyQ")),
          site: zBtn("site", p && k.has("KeyV")),
          fly: zBtn("fly", false),
          slow: zBtn("slow", false),
          reset: zBtn("reset", false),
          info: zBtn("info", false),
          inspect: zBtn("inspect", false),
          sling: zBtn("sling", p && k.has("KeyL")),
          gravity: zBtn("gravity", p && k.has("KeyG")),
          blockPointer: false,
        };
        safeStep("zombies.playSurvival", () => {
          zMod.playSurvival(s, zPlayerThing, a, zFeet, lensThing.at, lensThing.eye.look, dt, zIssue, 0);
        });
        if (s.outbreak && Number.isFinite(lensThing.at.x) && !camState.fly) {
          camState.at[0] = lensThing.at.x;
          camState.at[1] = lensThing.at.y;
          camState.at[2] = lensThing.at.z;
        }
        const w = s.outbreak;
        const pl = w?.players?.find(q => q.id === w.localId);

        if (zHudEl) {
          zHudEl.classList.add("open");
          el("weaponBar").style.display = "none";
          el("variantBar").style.display = "none";
          el("zWave").textContent = `Wave ${w?.wave || 1}`;
          el("zHp").textContent = pl ? String(Math.max(0, Math.ceil(pl.hp || 0))) : "100";
          el("zPts").textContent = pl ? String(Math.floor(pl.points || 0)) : "500";
          const aliveZ = (w?.enemies?.filter(e => e.hp > 0).length || 0) + (w?.remaining || 0);
          el("zAlive").textContent = String(aliveZ);
          const g = pl?.gear;
          const slot = g?.slot || 0;
          const gunId = g ? g["g" + slot] : 0;
          const gunTier = g ? g["t" + slot] : 0;
          const gunName = zombieArsenalMod?.stats?.(gunId, gunTier)?.name || "Carbine";
          el("zAmmo").textContent = g ? `${g["a" + slot] ?? 0} / ${g["r" + slot] ?? 0}` : "-- / --";
          el("zGun").textContent = w?.phase === "lost" ? "GAME OVER" : gunName;
          weaponDesc.textContent = w?.phase === "lost"
            ? "Outbreak Overrun — Press Reset [X] to play again."
            : "Outbreak Survival — WASD Move · LMB Shoot · RMB Aim · R Reload · Q Swap · E Buy/Use · V Knife · G Grenade · 5 Stasis";
        }

        // Hitmarkers, killmarkers, GPU hurt wash, 3D station signs, [E] prompts & Overrun modal
        const hm = el("hitmarker");
        if (hm && pl && w) {
          const isKill = pl.killAt != null && (w.time - pl.killAt) >= 0 && (w.time - pl.killAt) < 0.24;
          const isHit = pl.hitAt != null && (w.time - pl.hitAt) >= 0 && (w.time - pl.hitAt) < 0.14;
          hm.classList.toggle("kill", isKill);
          hm.classList.toggle("hit", !isKill && isHit);
        }
        if (pl && w) {
          const recentHurt = pl.hurtAt != null ? Math.exp(-Math.max(0, w.time - pl.hurtAt) * 3.5) * 0.85 : 0;
          const hpFrac = (pl.hp ?? 100) / Math.max(1, pl.maxHp ?? 100);
          const lowHp = hpFrac < 0.35 ? (0.35 - hpFrac) * 1.4 : 0;
          hurtIntensity = Math.max(0, Math.min(1, recentHurt + lowHp));
        } else {
          hurtIntensity = 0;
        }
        updateWorldSigns(true);
        updatePrompt(w, pl);
        drawRadar(w, pl);

        // Per-map Zombies high-score tracking
        if (w && pl) {
          const nowMs = performance.now();
          if (w.phase !== "lost") {
            runRecordedOver = false;
            if (nowMs - lastRecordSaveAt > 1200) {
              lastRecordSaveAt = nowMs;
              recordZombiesProgress(s.game, {
                wave: w.wave || 1, kills: pl.kills || 0, points: Math.floor(pl.points || 0), finished: false,
              });
            }
          }
        }

        const overrunEl = el("zombieOverrun");
        if (overrunEl) {
          if (w?.phase === "lost") {
            const wave = w.wave || 1, kills = pl?.kills || 0, pts = Math.floor(pl?.points || 0);
            el("zoWave").textContent = String(wave);
            el("zoKills").textContent = String(kills);
            el("zoPts").textContent = String(pts);
            if (!runRecordedOver) {
              runRecordedOver = true;
              const { rec, isNewBest } = recordZombiesProgress(s.game, { wave, kills, points: pts, finished: true });
              const nbEl = el("zoNewBest");
              if (nbEl) nbEl.style.display = isNewBest ? "inline-block" : "none";
              const bestLine = el("zoBestLine");
              if (bestLine) bestLine.textContent = `Best on Map: Wave ${rec.bestWave} · ${rec.bestKills} Kills · ${rec.bestPoints.toLocaleString()} PTS`;
              onRecordsUpdated?.();
            } else {
              const all = loadZombiesRecords();
              const rec = all[s.game] || all[2];
              const bestLine = el("zoBestLine");
              if (bestLine && rec) bestLine.textContent = `Best on Map: Wave ${rec.bestWave} · ${rec.bestKills} Kills · ${rec.bestPoints.toLocaleString()} PTS`;
            }
            overrunEl.classList.add("open");
          } else {
            overrunEl.classList.remove("open");
          }
        }
      }
    } else {
      hurtIntensity = 0;
      runRecordedOver = false;
      el("hitmarker")?.classList.remove("hit", "kill");
      el("zombiePrompt")?.classList.remove("open");
      el("zombieOverrun")?.classList.remove("open");
      el("zombieRadarWrap")?.classList.remove("open");
      updateWorldSigns(false);
      if (zHudEl && zHudEl.classList.contains("open")) {
        zHudEl.classList.remove("open");
        el("weaponBar").style.display = "";
        el("variantBar").style.display = "";
        renderVariantBar();
        outbreakEnterMod?.zombies?.()?.leaveSurvival?.(s);
      }
    }
  }

  function emitZombiesDrawCalls(drawCalls) {
    if (!s.zombies) return;
    if (zombieActorsPipe && zombieActorsMod) {
      drawCalls.push({
        pipeline: zombieActorsPipe.pipeline,
        bindGroups: zombieActorsPipe.bindGroups,
        vertexCount: zombieActorsMod.vertexCount || 7588,
        instanceCount: 36,
      });
    }
    const hasHounds = s.outbreak?.enemies?.some(e => e.kind === 5) || (entitiesByComp?.get("outbreak/visual/canine")?.size > 0);
    if (zombieCaninePipe && zombieCanineMod && hasHounds) {
      drawCalls.push({
        pipeline: zombieCaninePipe.pipeline,
        bindGroups: zombieCaninePipe.bindGroups,
        vertexCount: zombieCanineMod.vertexCount || 256,
        instanceCount: 36,
      });
    }
    if (zombieTrailsPipe && zombieTrailsMod) {
      drawCalls.push({
        pipeline: zombieTrailsPipe.pipeline,
        bindGroups: zombieTrailsPipe.bindGroups,
        vertexCount: zombieTrailsMod.vertexCount || 60,
        instanceCount: zombieTrailsMod.instances || 80,
      });
    }
    if (zombieViewPipe && zombieViewMesh && zombieViewMesh.vertexCount > 0) {
      drawCalls.push({
        pipeline: zombieViewPipe.pipeline,
        bindGroups: zombieViewPipe.bindGroups,
        vertexBuffers: zombieViewMesh.vertexBuffers,
        vertexCount: zombieViewMesh.vertexCount,
        instanceCount: 1,
      });
    }
  }

  return {
    ensureZombiesPipeline,
    stepZombies,
    emitZombiesDrawCalls,
    getHurtIntensity: () => hurtIntensity,
  };
}
