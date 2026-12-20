/**
 * story.mjs — Dead Air Story / Heist Campaign Mode for Aftershock Offline.
 * Loads all 96 missions from aftershock-src/story/catalogue.js (Acts 1-7 + Side Jobs + Daily),
 * projects 3D objective beacons, evaluates go/scan/hit/wire/blast/lift/throw/switch steps,
 * plays procedural Web Audio cues, and persists mission stars & best times in localStorage.
 */
import { computeViewProjection } from "../draw.mjs";
import { MAP_VIEWS } from "./camera.mjs";

const STORY_KEY = "aftershock_story_v1";

export const STORY_CHAPTERS = [
  { id: 1, name: "Act 1 · Meridian" },
  { id: 2, name: "Act 2 · Sweet Hollow" },
  { id: 3, name: "Act 3 · Riptide" },
  { id: 4, name: "Act 4 · Capsize" },
  { id: 5, name: "Act 5 · Miami" },
  { id: 6, name: "Act 6 · Heists" },
  { id: 7, name: "Act 7 · Finale" },
  { id: 99, name: "Side Jobs" },
];

export function loadStoryProgress() {
  try {
    const raw = globalThis.localStorage?.getItem(STORY_KEY);
    if (!raw) return { wins: {}, unlockAll: true };
    const p = JSON.parse(raw);
    return { wins: p?.wins && typeof p.wins === "object" ? p.wins : {}, unlockAll: p?.unlockAll !== false };
  } catch {
    return { wins: {}, unlockAll: true };
  }
}

export function saveStoryProgress(prog) {
  try {
    globalThis.localStorage?.setItem(STORY_KEY, JSON.stringify(prog));
  } catch {}
}

export function createStoryController({ srcBase, s, camCtrl, weapCtrl, el, showToast, say }) {
  const { camState, buildCamera } = camCtrl;
  let catalogue = null;
  let progress = loadStoryProgress();
  let activeChapter = 1;
  let active = null; // { id, mission, rule, stepIdx, remaining, elapsed, shots, scanHeld, c4Planted, finished }

  let audioCtx = null;
  function playTone(freq, dur = 0.14, type = "triangle", gainVal = 0.10) {
    if (!camState.soundOn) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }

  async function ensureCatalogue() {
    if (catalogue) return catalogue;
    try {
      catalogue = await import(srcBase + "story/catalogue.js");
      return catalogue;
    } catch (e) {
      say?.("story/catalogue.js err: " + e.message);
      return null;
    }
  }

  function lookAtTarget(from, target) {
    if (!target) return;
    const dx = target[0] - from[0], dy = target[1] - from[1], dz = target[2] - from[2];
    const d = Math.hypot(dx, dz) || 0.001;
    camState.yaw = Math.atan2(dx, dz);
    camState.pitch = Math.max(-1.45, Math.min(1.45, Math.atan2(dy, d)));
  }

  function equipToolForStep(step) {
    if (!step) return;
    const k = step.kind;
    const toolCode = (k === "wire" || k === "blast") ? 4 : (k === "lift" || k === "throw") ? 13 : 0;
    const idx = weapCtrl?.selectWeaponByTool ? -1 : -1;
    const barBtns = el("weaponBar")?.children;
    if (barBtns) {
      const targetIdx = toolCode === 4 ? 4 : toolCode === 13 ? 9 : 0;
      weapCtrl?.selectWeapon?.(targetIdx);
    }
    void idx;
  }

  async function startMission(id, { seed = 0 } = {}) {
    const cat = await ensureCatalogue();
    if (!cat) return;
    const job = cat.level(id);
    if (!job) { showToast?.(`Mission #${id} not found`); return; }

    let mission = job;
    let rule = "";
    if (seed) {
      const built = cat.routeFor(id, { wins: progress.wins, choices: {} }, seed, {}, 0);
      mission = built.mission;
      rule = built.rule || "Daily";
    } else {
      mission = { ...job, steps: job.steps.slice() };
    }

    const mapId = mission.map || cat.mapOf(id) || 2;
    if (s.game !== mapId || s.zombies) {
      if (mapId === 102 || s.game === 102) {
        window.location.href = `${window.location.pathname}?map=${mapId}&story=${id}`;
        return;
      }
      window.__switchMap?.(mapId, false);
    }

    const wantNight = (mission.light || 0) >= 165;
    if (camState.night !== wantNight) el("btnNight")?.click();
    const wantStorm = (mission.weather || 0) >= 2;
    if (camState.storm !== wantStorm) el("btnStorm")?.click();
    const wantFly = !!mission.fly;
    if (camState.fly !== wantFly) el("btnMode")?.click();

    const start = mission.start || (MAP_VIEWS[mapId]?.walkAt || [0, 2, 0]);
    camState.at = [start[0], start[1] + 1.65, start[2]];
    camState.vel = [0, 0, 0];
    lookAtTarget(camState.at, mission.steps[0]?.at);

    active = {
      id,
      mission,
      rule,
      stepIdx: 0,
      remaining: mission.seconds || 60,
      elapsed: 0,
      shots: 0,
      scanHeld: 0,
      c4Planted: false,
      finished: null,
    };

    equipToolForStep(mission.steps[0]);
    el("pauseModal")?.classList.remove("open");
    camState.paused = false;
    el("storyResult")?.classList.remove("open");
    el("btnCampaign")?.classList.add("on");
    showToast?.(`Mission ${String(id).padStart(2, "0")}: ${mission.title}`);
    playTone(520, 0.14);
    renderMissionList();
  }

  function stopMission() {
    active = null;
    el("storyHud")?.classList.remove("open");
    el("storyBeacon")?.classList.remove("open");
    el("storyResult")?.classList.remove("open");
    el("btnCampaign")?.classList.remove("on");
  }

  function advanceStep() {
    if (!active || active.finished) return;
    active.stepIdx++;
    active.scanHeld = 0;
    if (active.stepIdx >= active.mission.steps.length) {
      finishMission(true);
    } else {
      const nextStep = active.mission.steps[active.stepIdx];
      equipToolForStep(nextStep);
      playTone(660, 0.12);
      setTimeout(() => playTone(880, 0.14), 80);
      showToast?.(`Objective ${active.stepIdx + 1}/${active.mission.steps.length}: ${nextStep.label}`);
    }
  }

  function finishMission(won) {
    if (!active || active.finished) return;
    active.finished = won ? "win" : "lose";
    const par = active.mission.par || 30;
    const stars = !won ? 0 : active.elapsed <= par ? 3 : active.elapsed <= par * 1.45 ? 2 : 1;

    if (won) {
      const prev = progress.wins[active.id];
      progress.wins[active.id] = {
        bestSec: prev ? Math.min(prev.bestSec, Number(active.elapsed.toFixed(1))) : Number(active.elapsed.toFixed(1)),
        stars: Math.max(prev?.stars || 0, stars),
      };
      saveStoryProgress(progress);
      playTone(587, 0.12);
      setTimeout(() => playTone(784, 0.14), 100);
      setTimeout(() => playTone(1046, 0.25), 210);
    } else {
      playTone(220, 0.28, "sawtooth", 0.08);
    }

    const resEl = el("storyResult");
    if (resEl) {
      el("srTitle").textContent = won ? "MISSION COMPLETE" : "TIME EXPIRED";
      el("srTitle").style.color = won ? "#6effc4" : "#ff6b78";
      el("srSub").textContent = `${active.mission.title} · ${active.mission.place || ""}`;
      el("srTime").textContent = `${active.elapsed.toFixed(1)}s`;
      el("srPar").textContent = `${par}s`;
      el("srStars").textContent = won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";
      el("btnStoryNext").style.display = won && active.id < 96 ? "" : "none";
      resEl.classList.add("open");
    }
    renderMissionList();
  }

  function notifyStrike(strike) {
    if (!active || active.finished || !strike) return;
    active.shots++;
    const step = active.mission.steps[active.stepIdx];
    if (!step?.at) return;
    const tx = step.at[0], ty = step.at[1], tz = step.at[2];
    const hitDist = Math.hypot((strike.x ?? 0) - tx, (strike.y ?? 0) - ty, (strike.z ?? 0) - tz);
    const playerDist = Math.hypot(camState.at[0] - tx, camState.at[1] - ty, camState.at[2] - tz);

    if (step.kind === "hit" || step.kind === "special") {
      if ((strike.tool === 0 || strike.tool === 9 || strike.tool === 6 || strike.tool === 8 || strike.tool === 29)
        && hitDist <= (step.r || 3.6) + 3.8) {
        advanceStep();
      }
    } else if (step.kind === "wire") {
      if (strike.tool === 4 && !strike.alt && hitDist <= (step.r || 3.1) + 4.0) {
        active.c4Planted = true;
        advanceStep();
      }
    } else if (step.kind === "blast") {
      if (strike.tool === 4 && strike.alt) {
        advanceStep();
      }
    } else if (step.kind === "lift") {
      if (strike.tool === 10 && (hitDist <= 7.5 || playerDist <= 7.5)) {
        advanceStep();
      }
    } else if (step.kind === "throw") {
      if (strike.tool === 12 && hitDist <= (step.r || 6.0) + 4.0) {
        advanceStep();
      }
    } else if (step.kind === "switch") {
      if (hitDist <= 8 || playerDist <= 8) {
        advanceStep();
      }
    }
  }

  function stepStory(dt, cam) {
    const hudEl = el("storyHud");
    const beaconEl = el("storyBeacon");
    if (!active) {
      hudEl?.classList.remove("open");
      beaconEl?.classList.remove("open");
      return;
    }

    if (!active.finished && !camState.paused) {
      active.elapsed += dt;
      active.remaining = Math.max(0, active.remaining - dt);
      if (active.remaining <= 0) {
        finishMission(false);
        return;
      }
    }

    const step = active.mission.steps[active.stepIdx];
    if (!step) return;

    // Evaluate continuous objectives (go, scan, switch with [E])
    if (!active.finished && !camState.paused && step.at) {
      const dx = step.at[0] - camState.at[0];
      const dy = step.at[1] - camState.at[1];
      const dz = step.at[2] - camState.at[2];
      const d = Math.hypot(dx, dy, dz);

      if (step.kind === "go" && d <= Math.max(step.r || 2.8, 3.2)) {
        advanceStep();
        return;
      }
      if (step.kind === "switch" && camState.keys.has("KeyE") && d <= (step.r || 5.0) + 3.0) {
        advanceStep();
        return;
      }
      if (step.kind === "scan") {
        const dot = (dx * cam.forward[0] + dy * cam.forward[1] + dz * cam.forward[2]) / Math.max(0.001, d);
        const maxR = step.range || 38;
        if (dot > 0.93 && d <= maxR) {
          active.scanHeld += dt;
          const need = step.hold || 1.2;
          if (active.scanHeld >= need) {
            advanceStep();
            return;
          }
        } else {
          active.scanHeld = Math.max(0, active.scanHeld - dt * 0.6);
        }
      }
    }

    // Update #storyHud
    if (hudEl) {
      hudEl.classList.add("open");
      el("shTitle").textContent = `${String(active.id).padStart(2, "0")} · ${active.mission.title}${active.rule ? ` (${active.rule})` : ""}`;
      el("shStep").textContent = `Step ${active.stepIdx + 1}/${active.mission.steps.length}`;
      el("shGoal").textContent = step.goal || step.label;
      el("shHint").textContent = step.hint || "";
      el("shTimer").textContent = `${active.remaining.toFixed(1)}s`;
      el("shTimer").style.color = active.remaining < 10 ? "#ff6b78" : "#ffbf58";
      const scanBar = el("shScanBar");
      if (step.kind === "scan") {
        scanBar.style.display = "block";
        el("shScanFill").style.width = `${Math.min(100, Math.round((active.scanHeld / (step.hold || 1.2)) * 100))}%`;
      } else {
        scanBar.style.display = "none";
      }
    }

    // Project 3D objective beacon
    if (beaconEl && step.at) {
      const M = computeViewProjection(cam);
      const W = window.innerWidth, H = window.innerHeight;
      const wx = step.at[0], wy = step.at[1], wz = step.at[2];
      const cw = M[3] * wx + M[7] * wy + M[11] * wz + M[15];
      let nx = (M[0] * wx + M[4] * wy + M[8] * wz + M[12]) / Math.max(0.1, Math.abs(cw));
      let ny = (M[1] * wx + M[5] * wy + M[9] * wz + M[13]) / Math.max(0.1, Math.abs(cw));
      if (cw <= 0.1) { nx = -nx; ny = -0.85; }
      const px = Math.max(48, Math.min(W - 48, (nx * 0.5 + 0.5) * W));
      const py = Math.max(70, Math.min(H - 140, (0.5 - ny * 0.5) * H));
      const dist = Math.hypot(wx - cam.at[0], wy - cam.at[1], wz - cam.at[2]);
      beaconEl.classList.add("open");
      beaconEl.style.left = `${px.toFixed(1)}px`;
      beaconEl.style.top = `${py.toFixed(1)}px`;
      el("sbLabel").textContent = `${step.label} · ${dist.toFixed(0)} m`;
    }
  }

  async function renderMissionList() {
    const listEl = el("campaignList");
    const chapEl = el("campaignChapters");
    if (!listEl || !chapEl) return;
    const cat = await ensureCatalogue();
    if (!cat) { listEl.innerHTML = "<div style='color:#e0836a'>Failed to load story catalogue.</div>"; return; }

    chapEl.innerHTML = "";
    for (const ch of STORY_CHAPTERS) {
      const btn = document.createElement("button");
      btn.className = "varpill" + (activeChapter === ch.id ? " active" : "");
      btn.textContent = ch.name;
      btn.addEventListener("click", () => { activeChapter = ch.id; renderMissionList(); });
      chapEl.appendChild(btn);
    }

    const jobs = [];
    for (let id = 1; id <= 96; id++) {
      const job = cat.level(id);
      if (!job) continue;
      const act = cat.actOf(id);
      const isSide = id > 64;
      if ((activeChapter === 99 && isSide) || (!isSide && act === activeChapter)) {
        jobs.push(job);
      }
    }

    listEl.innerHTML = jobs.map(j => {
      const win = progress.wins[j.id];
      const stars = win ? "★".repeat(win.stars) + "☆".repeat(3 - win.stars) : "☆☆☆";
      const best = win ? `${win.bestSec}s` : `Par ${j.par}s`;
      return `<div class="camp-row">
        <div class="camp-info"><b>${String(j.id).padStart(2, "0")} · ${j.title}</b><span>${j.place} · ${j.steps.length} steps · ${best}</span></div>
        <div class="camp-right"><span class="camp-stars">${stars}</span><button class="btn on" data-mission="${j.id}">Play</button></div>
      </div>`;
    }).join("");

    listEl.querySelectorAll("button[data-mission]").forEach(b => {
      b.addEventListener("click", () => startMission(Number(b.dataset.mission)));
    });
  }

  function bindStoryUI() {
    el("btnCampaign")?.addEventListener("click", () => {
      el("btnMenu")?.click();
      el("tabCampaign")?.click();
    });
    el("btnStoryAbort")?.addEventListener("click", () => {
      stopMission();
      showToast?.("Mission aborted");
    });
    el("btnStoryRetry")?.addEventListener("click", () => {
      if (active) startMission(active.id);
    });
    el("btnStoryNext")?.addEventListener("click", () => {
      if (active && active.id < 96) startMission(active.id + 1);
    });
    el("btnStorySelect")?.addEventListener("click", () => {
      el("storyResult")?.classList.remove("open");
      el("btnMenu")?.click();
      el("tabCampaign")?.click();
    });
    el("btnDailyJob")?.addEventListener("click", async () => {
      const cat = await ensureCatalogue();
      if (!cat) return;
      const tok = cat.dailyToken();
      const id = cat.challenge(tok);
      startMission(id, { seed: tok });
    });
    renderMissionList();
  }

  return {
    isActive: () => !!active,
    startMission,
    stopMission,
    notifyStrike,
    stepStory,
    renderMissionList,
    bindStoryUI,
  };
}
