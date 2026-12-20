/**
 * hud.mjs — HUD element wiring, map switcher, toast notifications,
 * live stats readout, GLB file picker / drag-and-drop, and Inspector drawer.
 */
import { MAP_VIEWS, MAP_LANDMARKS, ZOMBIE_MAPS } from "./camera.mjs";
import { aimInfo } from "../campus/target.mjs";
import { WEAPONS } from "./weapons.mjs";
import {
  DEFAULT_SETTINGS, loadSettings, saveSettings, applySettingsToState,
  loadZombiesRecords, clearZombiesRecords, ZOMBIE_MAP_NAMES,
} from "./settings.mjs";
import {
  GARAGE_TINTS, DEFAULT_GARAGE, loadGarageConfig, saveGarageConfig,
  listSavedGlbs, saveGlbToDb, deleteGlbFromDb,
} from "./garage.mjs";

export const el = id => document.getElementById(id);
export const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + " M" : n >= 1e3 ? (n / 1e3).toFixed(1) + " k" : String(n | 0);

export function createHudController() {
  const log = [];
  let toastTimer = 0;

  function say(m) {
    log.push(m);
    const node = el("log");
    if (node) { node.textContent = log.join("\n"); node.scrollTop = 1e9; }
  }

  function showToast(msg) {
    const node = el("toast");
    if (!node) return;
    node.textContent = msg;
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 2200);
  }

  function updateMapButtons(id) {
    el("mapSelect").value = String(id);
    el("btnDemo").textContent = id === 4 ? "Breach Dam [K]" : id === 5 ? "Sink Ship [K]" : "Demo [K]";
    el("btnDozer").textContent = id === 5 ? "Pumps [B]" : id === 4 ? "Car [B]" : "Dozer [B]";
    el("btnJet").textContent = id === 5 ? "Pool [J]" : id === 2 ? "Jet [J]" : "Orbital [J]";
    el("btnHeli").style.display = id === 2 ? "" : "none";
  }

  function renderRecordsTable() {
    const tbody = el("recordsBody");
    if (!tbody) return;
    const recs = loadZombiesRecords();
    tbody.innerHTML = Object.entries(ZOMBIE_MAP_NAMES).map(([id, name]) => {
      const r = recs[id] || { bestWave: 0, bestKills: 0, bestPoints: 0, runs: 0 };
      return `<tr><td class="m">${name}</td><td class="n">${r.bestWave || "–"}</td><td class="n">${r.bestKills || "–"}</td><td class="n">${r.bestPoints ? r.bestPoints.toLocaleString() : "–"}</td><td class="n">${r.runs || 0}</td></tr>`;
    }).join("");
  }

  function bindControls({
    s, canvas, device, res, entitiesByComp, changedByComp,
    gpuWriter, camCtrl, weapCtrl, outbreakEnterMod,
    glbRenderer, glbModels, glbLibrary, garageCfg, onMapSwitch, nextSeed, giant,
  }) {
    const { camState, buildCamera, aimRaycast } = camCtrl;
    const { selectWeapon, cycleVariant, fireTool } = weapCtrl;

    let settings = loadSettings();
    applySettingsToState(settings, { camState, s, el });
    renderRecordsTable();

    function updateSetting(patch) {
      settings = { ...settings, ...patch };
      saveSettings(settings);
      applySettingsToState(settings, { camState, s, el });
    }

    function setPaused(open) {
      const modal = el("pauseModal");
      if (!modal) return;
      if(!open && modal.contains(document.activeElement)) document.activeElement.blur();
      modal.classList.toggle("open", open);
      camState.paused = !!open;
      giant.pause();
      if (open) {
        camState.keys.clear();
        camState.mouseDownL = false;
        camState.mouseDownR = false;
        camState.dragging = false;
        el("actionsMenu")?.classList.remove("open");
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        renderRecordsTable();
      }
    }

    function switchMap(gameId, zombiesOverride = null) {
      const id = Number(gameId) || 2;
      const preset = MAP_VIEWS[id] || MAP_VIEWS[2];
      if (zombiesOverride !== null) camState.zombies = !!zombiesOverride;
      const useZombies = camState.zombies && ZOMBIE_MAPS.has(id);
      if ((id === 102 || s.game === 102 || id === 103 || s.game === 103) && id !== s.game) {
        const qs = `?map=${id}${useZombies ? "&zombies=1" : ""}`;
        window.location.href = window.location.pathname + qs;
        return;
      }
      if (camState.zombies && !useZombies) {
        camState.zombies = false;
        el("btnZombies").textContent = "Sandbox";
        el("btnZombies").classList.remove("on");
      }
      say(`Switching map -> ${preset.name}${useZombies ? " (ZOMBIES)" : ""} (game=${id})`);
      gpuWriter.resetRowCounters();
      if (device && res) {
        const enc = device.createCommandEncoder();
        for (const bname of ["cityFxSolids", "cityFxLoose", "cityFxGreen", "cityFxPanes", "cityFxBank", "cityFxGranules", "paneSeen", "flecks", "flashes", "armedFlight", "spillway", "foldWindows", "surveyPosts"]) {
          const b = res.buffers.byName.get(bname);
          if (b) enc.clearBuffer(b);
        }
        device.queue.submit([enc.finish()]);
      }
      entitiesByComp.set("strike", new Set());
      changedByComp.set("strike", []);
      if (useZombies) {
        globalThis.room.name = `.solo-z${id}-00000000000000000000000000000000`;
        s.zombies = true;
        camState.fly = false;
        el("btnMode").textContent = "Walk [F]";
        el("btnMode").classList.remove("on");
        outbreakEnterMod?.enterZombies?.();
      } else {
        const prefix = id >= 100 ? "m" + id.toString(36) + "-" : id === 5 ? "cap-" : id === 4 ? "rip-" : "";
        globalThis.room.name = `.solo-${prefix}offline00000000000000000000000000`;
        s.zombies = false;
      }
      s.opted = true;
      s.admitted = true;
      if (s.game === id) s.game = -1;
      s.nextGame = id;
      camState.at = camState.fly ? [...preset.at] : [...preset.walkAt];
      camState.vel = [0, 0, 0];
      camState.yaw = preset.yaw;
      camState.pitch = preset.pitch;
      camState.viewIdx = 0;
      camState.grapple = null;
      s.driving = false;
      s.onboard = false;
      onMapSwitch?.(id, useZombies);
      updateMapButtons(id);
      showToast(`Map: ${preset.name}${useZombies ? " (Zombies)" : ""}`);
    }
    window.__switchMap = switchMap;
    window.__fireTool = fireTool;

    el("mapSelect").addEventListener("change", e => {switchMap(e.target.value); e.target.blur();});
    el("btnReset").addEventListener("click", () => switchMap(s.game || 2));
    el("btnDetonate").addEventListener("click", () => fireTool(4, true));
    el("btnDemo").addEventListener("click", () => fireTool(8, false));
    el("btnZombies").addEventListener("click", () => {
      const cur = Number(el("mapSelect").value) || 2;
      const targetMap = ZOMBIE_MAPS.has(cur) ? cur : 2;
      camState.zombies = !camState.zombies;
      el("btnZombies").textContent = camState.zombies ? "Zombies" : "Sandbox";
      el("btnZombies").classList.toggle("on", camState.zombies);
      if (camState.zombies && !camState.night) el("btnNight").click();
      switchMap(targetMap, camState.zombies);
    });
    el("btnActions")?.addEventListener("click", e => {
      e.stopPropagation();
      const menu = el("actionsMenu");
      if (!menu) return;
      const open = menu.classList.toggle("open");
      el("btnActions").classList.toggle("on", open);
    });
    window.addEventListener("click", e => {
      const menu = el("actionsMenu");
      if (menu?.classList.contains("open") && !menu.contains(e.target) && e.target !== el("btnActions")) {
        menu.classList.remove("open");
        el("btnActions")?.classList.remove("on");
      }
    });
    el("btnMenu")?.addEventListener("click", () => setPaused(!camState.paused));
    el("btnResumeGame")?.addEventListener("click", () => setPaused(false));
    el("pauseModal")?.addEventListener("click", e => {
      if (e.target === el("pauseModal")) setPaused(false);
    });

    const tabs = [
      ["tabSettings", "paneSettings"],
      ["tabCampaign", "paneCampaign"],
      ["tabGarage", "paneGarage"],
      ["tabControls", "paneControls"],
      ["tabRecords", "paneRecords"],
    ];
    for (const [tid, pid] of tabs) {
      el(tid)?.addEventListener("click", () => {
        for (const [t, p] of tabs) {
          el(t)?.classList.toggle("active", t === tid);
          el(p)?.classList.toggle("active", p === pid);
        }
        if (tid === "tabRecords") renderRecordsTable();
        if (tid === "tabGarage") refreshGarageUI();
      });
    }

    el("setFov")?.addEventListener("input", e => updateSetting({ fovDeg: Number(e.target.value) }));
    el("setSens")?.addEventListener("input", e => updateSetting({ sensitivity: Number(e.target.value) }));
    el("setCueVolume")?.addEventListener("input", e => updateSetting({ cueVolume: Number(e.target.value) }));
    el("setEffectVolume")?.addEventListener("input", e => updateSetting({ effectVolume: Number(e.target.value) }));
    el("btnInvertY")?.addEventListener("click", () => updateSetting({ invertY: !settings.invertY }));
    el("btnShowHint")?.addEventListener("click", () => updateSetting({ showHint: !settings.showHint }));
    el("btnMenuLoadGlb")?.addEventListener("click", () => el("glbFileInput")?.click());
    el("btnResetSettings")?.addEventListener("click", () => {
      updateSetting({ ...DEFAULT_SETTINGS });
      showToast("Settings reset to defaults");
    });
    el("btnClearRecords")?.addEventListener("click", () => {
      clearZombiesRecords();
      renderRecordsTable();
      showToast("Zombies records cleared");
    });

    el("btnShadows")?.addEventListener("click", () => {
      updateSetting({ shadows: !settings.shadows });
    });
    el("btnBloom")?.addEventListener("click", () => {
      updateSetting({ bloom: !settings.bloom });
      showToast(settings.bloom ? "HDR Bloom ON" : "HDR Bloom OFF");
    });
    el("btnReflections")?.addEventListener("click", () => {
      updateSetting({ reflections: !settings.reflections });
      showToast(settings.reflections ? "Cubemap Reflections ON" : "Cubemap Reflections OFF");
    });
    el("btnDynLights")?.addEventListener("click", () => {
      updateSetting({ dynLights: !settings.dynLights });
      showToast(settings.dynLights ? "Dynamic Lighting ON" : "Dynamic Lighting OFF");
    });
    el("btnFlashlight")?.addEventListener("click", () => {
      camState.flashlight = !camState.flashlight;
      el("btnFlashlight")?.classList.toggle("on", camState.flashlight);
      showToast(camState.flashlight ? "Flashlight ON" : "Flashlight OFF");
    });
    el("btnGlbCars")?.addEventListener("click", () => {
      updateSetting({ glbCars: !settings.glbCars });
      showToast(settings.glbCars ? "HD GLB Cars ON (drop any .glb onto canvas!)" : "HD GLB Cars OFF (voxel cars)");
    });
    el("btnLoadGlb").addEventListener("click", () => el("glbFileInput")?.click());
    el("btnMode").addEventListener("click", () => {
      camState.fly = !camState.fly;
      el("btnMode").textContent = camState.fly ? "Fly [F]" : "Walk [F]";
      el("btnMode").classList.toggle("on", camState.fly);
      if (!camState.fly) {
        const preset = MAP_VIEWS[s.game] || MAP_VIEWS[2];
        if (giant.enabled()) giant.landFromFlight();
        else if (camState.at[1] > 20) camState.at = [...preset.walkAt];
        camState.vel = [0, 0, 0];
      }
    });
    el("btnNight").addEventListener("click", () => {
      camState.night = !camState.night;
      s.night = camState.night;
      el("btnNight").textContent = camState.night ? "Night [N]" : "Day [N]";
      el("btnNight").classList.toggle("on", camState.night);
    });
    el("btnStorm").addEventListener("click", () => {
      camState.storm = !camState.storm;
      s.storm = camState.storm;
      el("btnStorm").textContent = camState.storm ? "Storm [R]" : "Clear [R]";
      el("btnStorm").classList.toggle("on", camState.storm);
      showToast(camState.storm ? "Storm Front Incoming!" : "Weather Cleared");
    });
    el("btnSlow").addEventListener("click", () => {
      camState.slow = !camState.slow;
      s.slow = camState.slow;
      globalThis.time.scale = camState.slow ? 0.25 : 1.0;
      el("btnSlow").textContent = camState.slow ? "0.25x [T]" : "1x [T]";
      el("btnSlow").classList.toggle("on", camState.slow);
      showToast(camState.slow ? "Slow-Motion (0.25x)" : "Normal Speed (1x)");
    });
    el("btnView").addEventListener("click", () => {
      const list = MAP_LANDMARKS[s.game] || MAP_LANDMARKS[2];
      camState.viewIdx = (camState.viewIdx + 1) % list.length;
      const v = list[camState.viewIdx];
      camState.at = [...v.at];
      camState.vel = [0, 0, 0];
      camState.yaw = v.yaw;
      camState.pitch = v.pitch;
      camState.grapple = null;
      showToast(`View: ${v.name}`);
    });
    el("btnLoads").addEventListener("click", () => {
      camState.loads = !camState.loads;
      s.scan = camState.loads;
      el("btnLoads").classList.toggle("on", camState.loads);
      showToast(camState.loads ? "Structural Load X-Ray ON" : "Structural Load X-Ray OFF");
    });
    el("btnDozer").addEventListener("click", () => {
      if (s.game === 5) {
        globalThis.spawn({ strike: { v: s.game, tick: Math.max(1, Math.floor(globalThis.time.now * 60) + 1), issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1, seed: nextSeed(), tool: 29, x: 5, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 1, dz: 0, mat: 0, alt: false } });
        showToast("Odyssey Bilge Pumps Engaged!");
        return;
      }
      const myCar = s.status?.road?.vehicles?.find(v => v.owner === s.owner);
      if (myCar || s.driving) {
        s.driving = false;
        fireTool(23, false);
        updateMapButtons(s.game || 2);
        el("btnDozer").classList.remove("on");
        showToast("Exited Vehicle");
      } else if (s.game === 2 || s.game === 102) {
        fireTool(46, false);
        el("btnDozer").textContent = "Exit Car [B]";
        el("btnDozer").classList.add("on");
        showToast("Bulldozer Ready — WASD drive, Shift/LMB ram!");
      } else {
        fireTool(21, false);
        showToast("Boarding nearest car...");
      }
    });
    el("btnHeli").addEventListener("click", () => {
      if (s.game !== 2) return;
      const bird = s.status?.bird;
      if (s.onboard || (bird && bird.pilot === s.owner)) {
        s.onboard = false;
        fireTool(19, false);
        el("btnHeli").textContent = "Heli [H]";
        el("btnHeli").classList.remove("on");
        showToast("Ejected from Rescue 41");
      } else {
        globalThis.spawn({ strike: { v: s.game, tick: Math.max(1, Math.floor(globalThis.time.now * 60) + 1), issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1, seed: nextSeed(), tool: 16, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1, mat: 1, alt: false } });
        el("btnHeli").textContent = "Eject [H]";
        el("btnHeli").classList.add("on");
        showToast("Boarding Rescue 41 — WASD/Space/C fly, LMB rockets, RMB winch!");
      }
    });
    el("btnJet").addEventListener("click", () => {
      if (s.game === 5) {
        globalThis.spawn({ strike: { v: s.game, tick: Math.max(1, Math.floor(globalThis.time.now * 60) + 1), issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1, seed: nextSeed(), tool: 29, x: 2, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 1, dz: 0, mat: 0, alt: false } });
        showToast("Odyssey Rooftop Pool Breached!");
      } else if (s.game === 2) {
        fireTool(41, false);
        showToast("Fighter Jet Sortie Inbound!");
      } else {
        fireTool(6, false);
        showToast("Orbital Bombardment Locked!");
      }
    });
    el("btnAudio")?.addEventListener("click", () => {
      updateSetting({ soundOn: !settings.soundOn });
    });
    el("btnInspector").addEventListener("click", () => el("drawer").classList.toggle("open"));
    el("btnCloseDrawer").addEventListener("click", () => el("drawer").classList.remove("open"));

    // ---- HD GLB Garage UI + IndexedDB persistence ----
    async function refreshGarageUI() {
      if (!garageCfg) return;
      const saved = await listSavedGlbs();
      const options = [
        { id: "builtin:ferrari", name: "Ferrari 458 Italia (Built-in)" },
        { id: "builtin:porsche", name: "Porsche 911 (Built-in)" },
        { id: "builtin:sport",   name: "Concept Supercar (Built-in)" },
        { id: "builtin:patrol",  name: "Ground Vehicle (Built-in)" },
        { id: "builtin:truck",   name: "Delivery Truck (Built-in)" },
        ...saved.map(x => ({ id: x.id, name: `${x.name} (Saved)` })),
      ];
      for (const [selId, slotKey] of [["garSport", "sport"], ["garPatrol", "patrol"], ["garTruck", "truck"], ["garDriven", "driven"]]) {
        const sel = el(selId);
        if (!sel) continue;
        sel.innerHTML = options.map(o => `<option value="${o.id}">${o.name}</option>`).join("");
        sel.value = options.some(o => o.id === garageCfg.slots[slotKey]) ? garageCfg.slots[slotKey] : options[0].id;
      }
      const scaleEl = el("garScale"), scaleVal = el("valGarScale");
      if (scaleEl) scaleEl.value = String(garageCfg.tuning.scale);
      if (scaleVal) scaleVal.textContent = `${garageCfg.tuning.scale.toFixed(2)}×`;
      const yawEl = el("garYaw");
      if (yawEl) yawEl.value = String(garageCfg.tuning.yawDeg);

      const tintWrap = el("garTints");
      if (tintWrap) {
        tintWrap.innerHTML = GARAGE_TINTS.map(t =>
          `<button class="tint-swatch${garageCfg.tuning.tint === t.hex ? " active" : ""}" data-tint="${t.hex}" title="${t.name}" style="background:${t.hex}"></button>`
        ).join("");
        tintWrap.querySelectorAll("button[data-tint]").forEach(b => {
          b.addEventListener("click", () => {
            garageCfg.tuning.tint = b.dataset.tint;
            saveGarageConfig(garageCfg);
            refreshGarageUI();
          });
        });
      }

      const savedList = el("garSavedList");
      if (savedList) {
        if (!saved.length) {
          savedList.innerHTML = "<div style='font-size:10.5px;color:var(--dim)'>No custom .glb cars saved yet. Drop any .glb onto the window!</div>";
        } else {
          savedList.innerHTML = saved.map(x => `<div class="camp-row">
            <div class="camp-info"><b>${x.name}</b><span>${(x.buffer?.byteLength ? (x.buffer.byteLength / 1048576).toFixed(1) + " MB" : "Saved")}</span></div>
            <div class="camp-right"><button class="btn on" data-use-glb="${x.id}">Use</button><button class="btn" data-del-glb="${x.id}">Delete</button></div>
          </div>`).join("");
          savedList.querySelectorAll("button[data-use-glb]").forEach(b => {
            b.addEventListener("click", () => {
              const id = b.dataset.useGlb;
              garageCfg.slots.sport = id;
              garageCfg.slots.driven = id;
              saveGarageConfig(garageCfg);
              refreshGarageUI();
              showToast("Assigned custom .glb to Sport & Drivable Car");
            });
          });
          savedList.querySelectorAll("button[data-del-glb]").forEach(b => {
            b.addEventListener("click", async () => {
              const id = b.dataset.delGlb;
              await deleteGlbFromDb(id);
              glbLibrary?.delete(id);
              for (const k of Object.keys(garageCfg.slots)) {
                if (garageCfg.slots[k] === id) garageCfg.slots[k] = DEFAULT_GARAGE.slots[k];
              }
              saveGarageConfig(garageCfg);
              refreshGarageUI();
              showToast("Removed saved .glb");
            });
          });
        }
      }
    }

    for (const [selId, slotKey] of [["garSport", "sport"], ["garPatrol", "patrol"], ["garTruck", "truck"], ["garDriven", "driven"]]) {
      el(selId)?.addEventListener("change", e => {
        if (!garageCfg) return;
        garageCfg.slots[slotKey] = e.target.value;
        saveGarageConfig(garageCfg);
      });
    }
    el("garScale")?.addEventListener("input", e => {
      if (!garageCfg) return;
      garageCfg.tuning.scale = Number(e.target.value);
      if (el("valGarScale")) el("valGarScale").textContent = `${garageCfg.tuning.scale.toFixed(2)}×`;
      saveGarageConfig(garageCfg);
    });
    el("garYaw")?.addEventListener("change", e => {
      if (!garageCfg) return;
      garageCfg.tuning.yawDeg = Number(e.target.value) || 0;
      saveGarageConfig(garageCfg);
    });
    el("btnGarImport")?.addEventListener("click", () => el("glbFileInput")?.click());
    el("btnGarReset")?.addEventListener("click", () => {
      if (!garageCfg) return;
      Object.assign(garageCfg, structuredClone(DEFAULT_GARAGE));
      saveGarageConfig(garageCfg);
      refreshGarageUI();
      showToast("Garage reset to defaults");
    });

    async function importCustomGlbFile(file) {
      if (!file || !glbRenderer) return;
      try {
        showToast(`Loading ${file.name}...`);
        const ab = await file.arrayBuffer();
        const m = await glbRenderer.loadBuffer(ab, file.name, 4.6);
        const id = "custom:" + file.name;
        glbLibrary?.set(id, m);
        glbModels.custom = m;
        await saveGlbToDb({ id, name: file.name, buffer: ab });
        if (garageCfg) {
          garageCfg.slots.sport = id;
          garageCfg.slots.driven = id;
          saveGarageConfig(garageCfg);
        }
        updateSetting({ glbCars: true });
        refreshGarageUI();
        say(`Custom GLB car saved & loaded: ${file.name} (${fmt(m.totalVerts)} verts)`);
        showToast(`Saved & loaded ${file.name} (${fmt(m.totalVerts)} verts)!`);
      } catch (e) {
        say(`Custom GLB err: ${e.message}`);
        showToast(`GLB error: ${e.message}`);
      }
    }
    el("glbFileInput")?.addEventListener("change", e => importCustomGlbFile(e.target.files?.[0]));
    window.addEventListener("dragover", e => e.preventDefault());
    window.addEventListener("drop", e => {
      e.preventDefault();
      const f = [...(e.dataTransfer?.files || [])].find(x => /\.glb$/i.test(x.name));
      if (f) importCustomGlbFile(f);
    });

    canvas.addEventListener("mousedown", e => {
      if (camState.paused) return;
      if (giant.mouseButton(e)) return;
      if (e.button === 1) {
        e.preventDefault();
        const cam = buildCamera();
        const hit = aimRaycast(cam, 140);
        if (hit.hit && hit.d > 2.5) {
          camState.grapple = [hit.x - cam.forward[0] * 1.4, hit.y + 1.4, hit.z - cam.forward[2] * 1.4];
          showToast(`Grappling (${hit.d.toFixed(0)} m)...`);
        }
        return;
      }
      if (e.button === 2) {
        e.preventDefault();
        camState.mouseDownR = true;
        if (s.zombies) return;
        if (s.onboard) { fireTool(28, false); showToast("Rescue 41 Skyhook!"); return; }
        const t = weapCtrl.getActiveWeapon()?.tool;
        if (t === 4 || t === 5 || t === 10 || t === 11 || t === 12 || t === 13) fireTool(null, true);
        else fireTool(4, true);
        return;
      }
      if (document.pointerLockElement === canvas) {
        camState.mouseDownL = true;
        if (s.zombies) return;
        if (s.onboard) fireTool(18, false);
        else fireTool();
        camState.fireCooldown = 0.14;
      } else {
        camState.dragging = true;
        camState.lastX = e.clientX;
        camState.lastY = e.clientY;
        try { Promise.resolve(canvas.requestPointerLock?.()).catch(() => {}); } catch {}
      }
    });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    window.addEventListener("mouseup", e => {
      giant.mouseUp(e);
      camState.dragging = false;
      if (e.button === 2) camState.mouseDownR = false;
      else camState.mouseDownL = false;
    });
    window.addEventListener("mousemove", e => {
      if (camState.paused) return;
      if (giant.mouse(e)) return;
      const sens = camState.sensitivity || 1.0;
      const ySign = camState.invertY ? -1 : 1;
      if (document.pointerLockElement === canvas) {
        camState.yaw -= (e.movementX || 0) * 0.0024 * sens;
        camState.pitch = Math.max(-1.48, Math.min(1.48, camState.pitch - (e.movementY || 0) * 0.0024 * sens * ySign));
        return;
      }
      if (!camState.dragging) return;
      const dx = e.clientX - camState.lastX, dy = e.clientY - camState.lastY;
      camState.lastX = e.clientX; camState.lastY = e.clientY;
      camState.yaw -= dx * 0.005 * sens;
      camState.pitch = Math.max(-1.48, Math.min(1.48, camState.pitch - dy * 0.005 * sens * ySign));
    });
    canvas.addEventListener("wheel", e => {
      if (camState.paused) return;
      e.preventDefault();
      if (giant.zoom(e)) return;
      const cam = buildCamera();
      const step = -Math.sign(e.deltaY) * 6;
      for (let i = 0; i < 3; i++) camState.at[i] += cam.forward[i] * step;
    }, { passive: false });

    window.addEventListener("keydown", e => {
      if (e.code === "Escape") {
        if (!el("zombieOverrun")?.classList.contains("open")) {
          e.preventDefault();
          setPaused(!camState.paused);
        }
        return;
      }
      if (camState.paused) return;
      if (e.target && (e.target.tagName === "SELECT" || e.target.tagName === "INPUT")) return;
      camState.keys.add(e.code);
      if (giant.onKey(e)) { e.preventDefault(); return; }
      const wIdx = WEAPONS.findIndex(w => w.code === e.code);
      if (wIdx >= 0) {
        selectWeapon(wIdx);
        if (e.code === "KeyK") fireTool(8, false);
      } else if (e.code === "Tab") {
        e.preventDefault();
        cycleVariant();
      } else if (e.code === "KeyF") el("btnMode").click();
      else if (e.code === "KeyN") el("btnNight").click();
      else if (e.code === "KeyR") el("btnStorm").click();
      else if (e.code === "KeyL") el("btnFlashlight")?.click();
      else if (e.code === "KeyT" && !e.shiftKey) el("btnSlow").click();
      else if (e.code === "KeyO" || (e.code === "KeyT" && e.shiftKey)) {
        const presets = [
          { name: "Morning",     sunTime: 0.22, night: false },
          { name: "Noon",        sunTime: 0.50, night: false },
          { name: "Golden Hour", sunTime: 0.84, night: false },
          { name: "Night",       sunTime: 0.28, night: true  },
        ];
        const idx = ((camState._todIdx ?? 0) + 1) % presets.length;
        camState._todIdx = idx;
        const p = presets[idx];
        camState.sunTime = p.sunTime;
        if (camState.night !== p.night) el("btnNight")?.click();
        showToast(`Time: ${p.name}`);
      }
      else if (e.code === "KeyM") el("btnView").click();
      else if (e.code === "KeyV") el("btnLoads").click();
      else if (e.code === "KeyB") el("btnDozer").click();
      else if (e.code === "KeyH") el("btnHeli").click();
      else if (e.code === "KeyJ") el("btnJet").click();
      else if (e.code === "KeyU") {
        const cam = buildCamera();
        const hit = aimRaycast(cam, 140);
        if (hit.hit && hit.d > 2.5) {
          camState.grapple = [hit.x - cam.forward[0] * 1.4, hit.y + 1.4, hit.z - cam.forward[2] * 1.4];
          showToast(`Grappling (${hit.d.toFixed(0)} m)...`);
        }
      } else if (e.code === "KeyY" && s.game === 2) {
        fireTool(36, false);
        setTimeout(() => fireTool(37, false), 150);
        showToast("North Pier Wrecking Ball Released!");
      } else if (e.code === "KeyX") {
        switchMap(s.game || 2);
      } else if (e.code === "KeyE" && !camState.fly) {
        fireTool(4, true);
      } else if (e.code === "Enter") {
        fireTool();
      }
    });
    window.addEventListener("keyup", e => camState.keys.delete(e.code));

    return { switchMap };
  }

  function updateStats({ cam, aim, counts, s, burstsThing, ordnanceThing, fpsVal }) {
    const distance=el("aimDist"),cross=el("crosshair"),school=s.game===103;
    if(cross.classList.contains("campusAim")!==school)cross.classList.toggle("campusAim",school);
    if(school){
      const visible=!document.body.classList.contains("in-giant")&&!document.body.classList.contains("bare-hands");
      const held=visible&&s.status?.hands?.some(h=>h.owner===s.owner);
      const [range,name,help]=aimInfo(visible?aim:{hit:false},s.tool,held);
      if(distance.textContent!==range)distance.textContent=range;
      if(distance.dataset.item!==name)distance.dataset.item=name;
      if(distance.dataset.use!==help)distance.dataset.use=help;
    }else distance.textContent = aim.hit ? `${aim.d.toFixed(1)} m` : "sky";
    el("stSlabs").textContent = fmt(counts.liveSolidRows);
    el("stLoose").textContent = fmt(counts.liveLooseRows);
    el("stAwake").textContent = String(s.stats?.awake || 0);
    const tons = (s.stats?.kg || 0) / 1000;
    el("stRemoved").textContent = tons >= 1 ? `${tons.toFixed(0)} t` : fmt(s.stats?.removed || 0);
    const fxCount = (burstsThing?.bursts?.count || 0) + (ordnanceThing?.ordnance?.count || 0);
    el("stFx").textContent = String(fxCount);
    el("stFps").textContent = String(fpsVal);
  }

  function renderInspector(r, host, sch, env) {
    const card = (k, v, sub) => `<div class=c><b>${v}</b><span>${k}</span>${sub ? `<i>${sub}</i>` : ""}</div>`;
    const modBytes = r.shaders.reduce((a, s) => a + s.bytes, 0);
    el("cards").innerHTML = [
      card("tools loaded", r.loaded.length, `of ${r.tools}`),
      card("failed", r.failed.length + r.missing.length, "import or alloc"),
      card("shaders clean", `${env.compileReport.ok.length}/${env.compileReport.total}`, fmt(modBytes) + " B source"),
      card("pipelines", env.drawInfo?.pipelines || 0, "created"),
      card("passes", r.passes, r.ahead + " ahead"),
      card("tables", host.tables.size, fmt(host.stats.tableBytes) + " B"),
      card("textures", host.textures.size, fmt(host.stats.textureBytes) + " B"),
      card("exported fns", r.fns, "step/mesh/…"),
      card("frame 1", env.frame.ran + " ran", env.frame.skipped + " skipped"),
      card("mode", env.gpuName.includes("WebGPU") ? "WebGPU" : "report", env.gpuName),
      card("load time", r.ms.toFixed(0) + " ms", ""),
    ].join("");

    const rows = [...r.loaded].sort((a, b) => b.shaderBytes - a.shaderBytes).map(t =>
      `<tr><td class=m>${t.name}</td><td>${t.keys.map(k => `<em>${k}</em>`).join("")}</td>
        <td class=n>${t.passes}</td><td class=n>${t.tables}</td><td class=n>${t.textures}</td>
        <td class=n>${t.fns}</td><td class=n>${t.shaderBytes ? fmt(t.shaderBytes) : "–"}</td>
        <td class=e>${t.errors.join("; ")}</td></tr>`);
    el("tools").innerHTML = rows.join("");

    const bad = [...r.missing.map(m => [m.tool, m.error]), ...r.failed.map(m => [m.tool, m.error])];
    el("bad").innerHTML = bad.map(([n, e]) => `<tr><td class=m>${n}</td><td class=e>${(e || "").slice(0, 200)}</td></tr>`).join("");
    el("count").textContent = r.loaded.length + " / " + r.tools;

    el("passlist").innerHTML = sch.order().map(p =>
      `<tr><td class=m>${p.tool}</td><td>${p.label || ""}</td>
       <td>${p.ahead ? "<em>ahead</em>" : ""}</td>
       <td class=n>${p.ran ? p.n : "–"}</td>
       <td class=e>${(p.targets || []).join(",")}</td>
       <td class=e>${p.error || ""}</td></tr>`).join("");
  }

  return {
    say,
    showToast,
    updateMapButtons,
    bindControls,
    updateStats,
    renderInspector,
    renderRecordsTable,
  };
}
