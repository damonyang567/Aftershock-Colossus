/**
 * garage.mjs — Persistent HD GLB Car Garage (IndexedDB model storage +
 * localStorage slot assignments and real-time scale/yaw/paint tuning).
 */

const DB_NAME = "aftershock_garage_db";
const STORE_NAME = "models";
const CFG_KEY = "aftershock_garage_cfg_v2";

export const GARAGE_TINTS = [
  { name: "Natural",  hex: "#ffffff" },
  { name: "Rosso",    hex: "#e63946" },
  { name: "Midnight", hex: "#2b59c3" },
  { name: "Obsidian", hex: "#2d3138" },
  { name: "Pearl",    hex: "#f1f5f9" },
  { name: "Taxi",     hex: "#f4c430" },
  { name: "Emerald",  hex: "#2a9d8f" },
  { name: "Cyber",    hex: "#38bdf8" },
];

export const DEFAULT_GARAGE = {
  slots: {
    sport: "builtin:ferrari",
    patrol: "builtin:porsche",
    truck: "builtin:truck",
    driven: "builtin:ferrari",
  },
  tuning: {
    scale: 1.0,
    yawDeg: 0,
    tint: "#ffffff",
  },
};

export function hexToRgb(hex) {
  const h = String(hex || "#ffffff").replace("#", "");
  if (h.length !== 6) return [1, 1, 1];
  const n = parseInt(h, 16);
  if (!Number.isFinite(n)) return [1, 1, 1];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function loadGarageConfig() {
  try {
    const raw = globalThis.localStorage?.getItem(CFG_KEY);
    if (!raw) return structuredClone(DEFAULT_GARAGE);
    const p = JSON.parse(raw);
    return {
      slots: { ...DEFAULT_GARAGE.slots, ...(p?.slots || {}) },
      tuning: {
        scale: Math.max(0.7, Math.min(1.4, Number(p?.tuning?.scale) || 1.0)),
        yawDeg: [-180, -90, 0, 90, 180].includes(Number(p?.tuning?.yawDeg)) ? Number(p.tuning.yawDeg) : 0,
        tint: typeof p?.tuning?.tint === "string" ? p.tuning.tint : "#ffffff",
      },
    };
  } catch {
    return structuredClone(DEFAULT_GARAGE);
  }
}

export function saveGarageConfig(cfg) {
  try {
    globalThis.localStorage?.setItem(CFG_KEY, JSON.stringify(cfg));
  } catch {}
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return resolve(null);
    const req = globalThis.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listSavedGlbs() {
  try {
    const db = await openDb();
    if (!db) return [];
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveGlbToDb({ id, name, buffer }) {
  try {
    const db = await openDb();
    if (!db) return false;
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({ id, name, buffer, savedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

export async function deleteGlbFromDb(id) {
  try {
    const db = await openDb();
    if (!db) return false;
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}
