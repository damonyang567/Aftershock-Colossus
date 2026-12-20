/**
 * settings.mjs — Persistent player settings & per-map Zombies high-score
 * leaderboard stored in localStorage.
 */

const SETTINGS_KEY = "aftershock_settings_v1";
const RECORDS_KEY = "aftershock_zombies_scores_v1";

export const DEFAULT_SETTINGS = {
  fovDeg: 60,
  sensitivity: 1.0,
  invertY: false,
  shadows: true,
  bloom: true,
  reflections: true,
  dynLights: true,
  glbCars: true,
  soundOn: true,
  effectVolume: 100,
  cueVolume: 75,
  showHint: true,
};

export const ZOMBIE_MAP_NAMES = {
  2: "Meridian",
  5: "Capsize",
  101: "Sweet Hollow",
};

const clamp = (v, lo, hi, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
};

export function loadSettings() {
  try {
    const raw = globalThis.localStorage?.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw);
    return {
      fovDeg: clamp(p.fovDeg, 55, 110, DEFAULT_SETTINGS.fovDeg),
      sensitivity: clamp(p.sensitivity, 0.3, 2.5, DEFAULT_SETTINGS.sensitivity),
      invertY: p.invertY !== undefined ? !!p.invertY : DEFAULT_SETTINGS.invertY,
      shadows: p.shadows !== undefined ? !!p.shadows : DEFAULT_SETTINGS.shadows,
      bloom: p.bloom !== undefined ? !!p.bloom : DEFAULT_SETTINGS.bloom,
      reflections: p.reflections !== undefined ? !!p.reflections : DEFAULT_SETTINGS.reflections,
      dynLights: p.dynLights !== undefined ? !!p.dynLights : DEFAULT_SETTINGS.dynLights,
      glbCars: p.glbCars !== undefined ? !!p.glbCars : DEFAULT_SETTINGS.glbCars,
      soundOn: p.soundOn !== undefined ? !!p.soundOn : DEFAULT_SETTINGS.soundOn,
      effectVolume: clamp(p.effectVolume, 0, 100, DEFAULT_SETTINGS.effectVolume),
      cueVolume: clamp(p.cueVolume, 0, 100, DEFAULT_SETTINGS.cueVolume),
      showHint: p.showHint !== undefined ? !!p.showHint : DEFAULT_SETTINGS.showHint,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    globalThis.localStorage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

export function applySettingsToState(settings, { camState, s, el }) {
  camState.fov = (clamp(settings.fovDeg, 55, 110, 60) * Math.PI) / 180;
  camState.sensitivity = clamp(settings.sensitivity, 0.3, 2.5, 1.0);
  camState.invertY = !!settings.invertY;
  camState.shadows = !!settings.shadows;
  camState.bloom = !!settings.bloom;
  camState.reflections = !!settings.reflections;
  camState.dynLights = !!settings.dynLights;
  camState.glbCars = !!settings.glbCars;
  camState.soundOn = !!settings.soundOn;
  camState.effectVolume = clamp(settings.effectVolume, 0, 100, DEFAULT_SETTINGS.effectVolume);
  camState.cueVolume = clamp(settings.cueVolume, 0, 100, DEFAULT_SETTINGS.cueVolume);
  if (s) s.quiet = !camState.soundOn;

  const hintEl = el?.("hint");
  if (hintEl) hintEl.style.display = settings.showHint ? "" : "none";

  const fovInput = el?.("setFov");
  const fovVal = el?.("valFov");
  if (fovInput) fovInput.value = String(Math.round(settings.fovDeg));
  if (fovVal) fovVal.textContent = `${Math.round(settings.fovDeg)}°`;

  const sensInput = el?.("setSens");
  const effectInput = el?.("setEffectVolume");
  const effectVal = el?.("valEffectVolume");
  if (effectInput) effectInput.value = String(camState.effectVolume);
  if (effectVal) effectVal.textContent = Math.round(camState.effectVolume) + "%";
  const cueInput = el?.("setCueVolume");
  const cueVal = el?.("valCueVolume");
  if (cueInput) cueInput.value = String(camState.cueVolume);
  if (cueVal) cueVal.textContent = Math.round(camState.cueVolume) + "%";
  const sensVal = el?.("valSens");
  if (sensInput) sensInput.value = String(settings.sensitivity);
  if (sensVal) sensVal.textContent = `${Number(settings.sensitivity).toFixed(2)}×`;

  const syncToggle = (id, on, onText, offText) => {
    const btn = el?.(id);
    if (!btn) return;
    btn.classList.toggle("on", !!on);
    if (onText && offText) btn.textContent = on ? onText : offText;
  };
  syncToggle("btnInvertY", settings.invertY, "Invert Y: ON", "Invert Y: OFF");
  syncToggle("btnShadows", settings.shadows, "Shadows: ON", "Shadows: OFF");
  syncToggle("btnBloom", settings.bloom, "HDR Bloom: ON", "HDR Bloom: OFF");
  syncToggle("btnReflections", settings.reflections, "Reflections: ON", "Reflections: OFF");
  syncToggle("btnDynLights", settings.dynLights, "Dynamic Lights: ON", "Dynamic Lights: OFF");
  syncToggle("btnGlbCars", settings.glbCars, "HD GLB Cars: ON", "HD GLB Cars: OFF");
  syncToggle("btnAudio", settings.soundOn, "Audio: ON", "Audio: Muted");
  syncToggle("btnShowHint", settings.showHint, "Top Hint: ON", "Top Hint: OFF");
}

function emptyRecords() {
  return {
    2:   { bestWave: 0, bestKills: 0, bestPoints: 0, runs: 0 },
    5:   { bestWave: 0, bestKills: 0, bestPoints: 0, runs: 0 },
    101: { bestWave: 0, bestKills: 0, bestPoints: 0, runs: 0 },
  };
}

export function loadZombiesRecords() {
  const base = emptyRecords();
  try {
    const raw = globalThis.localStorage?.getItem(RECORDS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    for (const id of Object.keys(base)) {
      const r = parsed?.[id];
      if (r && typeof r === "object") {
        base[id] = {
          bestWave: Math.max(0, Number(r.bestWave) || 0),
          bestKills: Math.max(0, Number(r.bestKills) || 0),
          bestPoints: Math.max(0, Number(r.bestPoints) || 0),
          runs: Math.max(0, Number(r.runs) || 0),
        };
      }
    }
  } catch {}
  return base;
}

export function recordZombiesProgress(mapId, { wave = 1, kills = 0, points = 0, finished = false }) {
  const id = String(ZOMBIE_MAP_NAMES[mapId] ? mapId : 2);
  const all = loadZombiesRecords();
  const rec = all[id];
  const w = Math.max(1, Number(wave) || 1);
  const k = Math.max(0, Math.floor(Number(kills) || 0));
  const p = Math.max(0, Math.floor(Number(points) || 0));

  let isNewBest = false;
  if (w > rec.bestWave) { rec.bestWave = w; isNewBest = true; }
  if (k > rec.bestKills) { rec.bestKills = k; isNewBest = true; }
  if (p > rec.bestPoints) { rec.bestPoints = p; isNewBest = true; }
  if (finished) rec.runs += 1;

  try {
    globalThis.localStorage?.setItem(RECORDS_KEY, JSON.stringify(all));
  } catch {}
  return { rec, isNewBest };
}

export function clearZombiesRecords() {
  const empty = emptyRecords();
  try {
    globalThis.localStorage?.setItem(RECORDS_KEY, JSON.stringify(empty));
  } catch {}
  return empty;
}
