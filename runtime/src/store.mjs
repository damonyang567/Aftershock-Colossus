/**
 * store.mjs — Spawn engine global shims (spawn/destroy/having/changed/on),
 * Worker path resolution into ../aftershock-src/, and GPU buffer write streaming.
 */

export function installWorkerShim(srcBase, say) {
  const NativeWorker = globalThis.Worker;
  const activeWorkers = new Set();
  let activeDevice = null, releasedOnUnload = null;

  globalThis.Worker = function PatchedWorker(url, opts) {
    let resolved = url;
    if (typeof url === "string" && !/^(https?:|blob:|data:|\/|\.\.)/.test(url)) {
      resolved = new URL(srcBase + url, window.location.href).href;
    }
    // Keep the bundled game's source tree byte-identical. Only the sandbox
    // worker entry points know about the additional offline action types.
    if (url === 'kiln.js') resolved = new URL('../colossus/city.worker.mjs', import.meta.url);
    if (url === 'kilns/maps.js') {
      const campus = Number(new URL(location.href).searchParams.get('map'))===103;
      resolved = new URL(campus?'../campus/worker.mjs':'../colossus/maps.worker.mjs', import.meta.url);
    }
    say?.("spawn Worker: " + url);
    const w = new NativeWorker(resolved, { ...(opts || {}), type: "module" });
    activeWorkers.add(w);
    const origTerm = w.terminate.bind(w);
    w.terminate = () => { activeWorkers.delete(w); return origTerm(); };
    w.addEventListener("error", e => {
      const loc = e.filename ? ` @${e.filename.split("/").pop()}:${e.lineno}` : "";
      say?.(`worker error (${url}): ${e.message || "unknown"}${loc}`);
    });
    return w;
  };

  window.addEventListener("beforeunload", () => {
    for (const w of activeWorkers) { try { w.terminate(); } catch {} }
    try {
      releasedOnUnload = activeDevice;
      activeDevice?.destroy?.();
    } catch { releasedOnUnload = null; }
  });

  return {
    setActiveDevice(dev) { activeDevice = dev; },
    releasedDuringUnload(dev) { return !!dev && releasedOnUnload === dev; },
  };
}

export function wrapVec3(v) {
  if (!Array.isArray(v)) return v;
  const arr = [...v];
  Object.defineProperties(arr, {
    x: { get() { return this[0]; }, set(val) { this[0] = val; }, enumerable: true },
    y: { get() { return this[1]; }, set(val) { this[1] = val; }, enumerable: true },
    z: { get() { return this[2]; }, set(val) { this[2] = val; }, enumerable: true },
  });
  return arr;
}

export function wrapAt(v) {
  if (!Array.isArray(v)) return v;
  const arr = [...v];
  Object.defineProperties(arr, {
    space: { get() { return this[0]; }, set(val) { this[0] = val; }, enumerable: true },
    x:     { get() { return this[1]; }, set(val) { this[1] = val; }, enumerable: true },
    y:     { get() { return this[2]; }, set(val) { this[2] = val; }, enumerable: true },
    z:     { get() { return this[3]; }, set(val) { this[3] = val; }, enumerable: true },
  });
  return arr;
}

export function createEntityStore({ initialMapId, initialZombies, canvas }) {
  const entitiesByComp = new Map();
  const changedByComp = new Map();
  const spawnedByKey = new Map();
  const eventListeners = new Map();

  globalThis.pointer = { touch: false, x: 0, y: 0, down: false, buttons: 0 };
  globalThis.__spawns = [];
  globalThis.__spawnedByKey = spawnedByKey;

  globalThis.spawn = spec => {
    const d = spec && typeof spec === "object" ? { ...spec } : {};
    if (Array.isArray(d.at)) d.at = wrapAt(d.at);
    if (Array.isArray(d.rotation)) d.rotation = wrapVec3(d.rotation);
    if (d.eye && typeof d.eye === "object" && !d.eye.look) {
      d.eye.look = { turn: 0, tilt: 0, locked: false };
    }
    const key = d.stage ? "stage" : d.bursts ? "bursts" : d.ordnance ? "ordnance"
              : d.rotor ? "rotor" : d.colony ? "colony" : d.warning ? "warning"
              : d.cord ? "cord" : d.crowd ? "crowd" : d.aperture ? "aperture"
              : d.flow ? "flow" : d.survey ? "survey" : d.weather ? "weather"
              : d.eye ? "eye" : d.looseView ? "looseView" : Object.keys(d)[0] || "anon";
    globalThis.__spawns.push(key);
    const obj = { key, ...d, count: 0 };
    const proxy = new Proxy(obj, {
      get: (o, k) => (k in o ? o[k] : () => {}),
      set: (o, k, v) => {
        if (k === "at" && Array.isArray(v)) o[k] = wrapAt(v);
        else if (k === "rotation" && Array.isArray(v)) o[k] = wrapVec3(v);
        else o[k] = v;
        return true;
      },
    });
    if (!spawnedByKey.has(key)) spawnedByKey.set(key, proxy);
    for (const k of Object.keys(d)) {
      let set = entitiesByComp.get(k);
      if (!set) { set = new Set(); entitiesByComp.set(k, set); }
      set.add(proxy);
      let ch = changedByComp.get(k);
      if (!ch) { ch = []; changedByComp.set(k, ch); }
      ch.push(proxy);
    }
    return proxy;
  };

  globalThis.destroy = entity => {
    for (const set of entitiesByComp.values()) set.delete(entity);
  };

  globalThis.on = (ev, fn) => {
    if (typeof fn !== "function") return;
    let list = eventListeners.get(ev);
    if (!list) { list = []; eventListeners.set(ev, list); }
    list.push(fn);
  };

  globalThis.having = comp => [...(entitiesByComp.get(comp) || [])];
  globalThis.haptic = () => {};
  globalThis.changed = comp => {
    const ch = changedByComp.get(comp);
    if (!ch || !ch.length) return [];
    changedByComp.set(comp, []);
    return ch;
  };

  globalThis.canvas = canvas;
  globalThis.__host_pointer = globalThis.pointer;
  globalThis.__host_spawn = globalThis.spawn;

  const initPrefix = initialMapId >= 100
    ? "m" + initialMapId.toString(36) + "-"
    : initialMapId === 5 ? "cap-" : initialMapId === 4 ? "rip-" : "";

  globalThis.room = {
    name: initialZombies
      ? `.solo-z${initialMapId}-00000000000000000000000000000000`
      : `.solo-${initPrefix}offline00000000000000000000000000`,
    owner: true,
    build: true,
  };
  globalThis.me = { id: "local", builds: true, reduceFlashing: false };
  globalThis.detail = 1;
  globalThis.time = { now: 0, scale: 1 };
  globalThis.mainCamera = {
    at: { x: 0, y: 32, z: -55 },
    forward: { x: 0, y: -0.30, z: 0.95 },
    up: { x: 0, y: 0.95, z: 0.30 },
    right: { x: -1, y: 0, z: 0 },
    fov: 1.05,
    resolution: { x: 1280, y: 720 },
  };

  return {
    entitiesByComp,
    changedByComp,
    spawnedByKey,
    fireFrameHooks(dt, safeStep) {
      const frameCbs = eventListeners.get("frame");
      if (frameCbs) {
        for (const cb of frameCbs) safeStep("on.frame", () => cb(dt));
      }
    },
  };
}

export function createGpuWriter({ device, res, host }) {
  const arrayToName = new WeakMap();
  const earlyWrites = [];
  let bootDone = false;

  const counts = {
    liveSolidRows: 0,
    liveLooseRows: 0,
    liveGreenRows: 0,
    livePaneRows: 0,
    syncedPaneRows: 0,
    liveBankRows: 0,
    liveGranuleRows: 0,
  };

  function performGpuWrite(target, offset = 0, count, words) {
    if (!res || !device) return host.writeBuffer(target, offset, count, words);
    const name = typeof target === "string" ? target : arrayToName.get(target);
    if (!name) {
      if (!bootDone && words && words.byteLength > 0 && words.byteLength < 16 * 1024 * 1024) {
        const copy = new Uint8Array(words.byteLength);
        copy.set(new Uint8Array(words.buffer, words.byteOffset, words.byteLength));
        earlyWrites.push({ target, offset, count, words: new words.constructor(copy.buffer) });
      }
      return host.writeBuffer(target, offset, count, words);
    }
    let gpuBuf = res.buffers.byName.get(name);
    if (!gpuBuf) return 0;
    const src = words || (ArrayBuffer.isView(target) ? target : null);
    if (!src) return 0;
    const bpe = src.BYTES_PER_ELEMENT || 4;
    const elems = count != null ? (count | 0) : (src.length - (words ? 0 : (offset | 0)));
    const srcByteOff = words ? src.byteOffset : src.byteOffset + (offset | 0) * bpe;
    const dstByteOff = (offset | 0) * bpe;
    if(name==='cityFxLoose'&&dstByteOff+elems*bpe>gpuBuf.size){
      gpuBuf=res.buffers.looseStorage.reserve(dstByteOff+elems*bpe);
    }
    const byteLen = Math.min(elems * bpe, gpuBuf.size - dstByteOff, src.buffer.byteLength - srcByteOff);
    if (byteLen > 0 && dstByteOff >= 0 && dstByteOff < gpuBuf.size) {
      device.queue.writeBuffer(gpuBuf, dstByteOff, src.buffer, srcByteOff, byteLen);
      if (name === "cityFxSolids") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 16);
        if (endRow > counts.liveSolidRows) counts.liveSolidRows = endRow;
      } else if (name === "cityFxLoose") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 16);
        if (endRow > counts.liveLooseRows) counts.liveLooseRows = endRow;
      } else if (name === "cityFxGreen") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 16);
        if (endRow > counts.liveGreenRows) counts.liveGreenRows = endRow;
      } else if (name === "cityFxPanes") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 16);
        if (endRow > counts.livePaneRows) counts.livePaneRows = endRow;
      } else if (name === "cityFxBank") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 12);
        if (endRow > counts.liveBankRows) counts.liveBankRows = endRow;
      } else if (name === "cityFxGranules") {
        const endRow = Math.ceil((dstByteOff + byteLen) / 12);
        if (endRow > counts.liveGranuleRows) counts.liveGranuleRows = endRow;
      }
    }
    return elems;
  }

  return {
    counts,
    arrayToName,
    performGpuWrite,
    mapModuleBuffers(mod, uploadInitial = true) {
      if (!mod?.buffers || typeof mod.buffers !== "object" || !res || !device) return;
      for (const [bname, bval] of Object.entries(mod.buffers)) {
        if (!ArrayBuffer.isView(bval)) continue;
        arrayToName.set(bval, bname);
        if (uploadInitial) {
          const gpuBuf = res.buffers.byName.get(bname);
          if (gpuBuf && bval.byteLength > 0) {
            device.queue.writeBuffer(gpuBuf, 0, bval.buffer, bval.byteOffset, Math.min(bval.byteLength, gpuBuf.size));
          }
        }
      }
    },
    flushEarlyWrites() {
      bootDone = true;
      const queued = earlyWrites.splice(0);
      for (const ew of queued) performGpuWrite(ew.target, ew.offset, ew.count, ew.words);
    },
    resetRowCounters() {
      counts.liveSolidRows = 0;
      counts.liveLooseRows = 0;
      counts.liveGreenRows = 0;
      counts.livePaneRows = 0;
      counts.syncedPaneRows = 0;
      counts.liveBankRows = 0;
      counts.liveGranuleRows = 0;
      if (device && res) {
        const skinBuf = res.buffers.byName.get("skinTable");
        if (skinBuf) device.queue.writeBuffer(skinBuf, 0, new Uint32Array(8).buffer);
      }
    },
    syncPaneSeen() {
      if (counts.livePaneRows > 0 && counts.livePaneRows !== counts.syncedPaneRows && device && res) {
        const faceCount = Math.min(counts.livePaneRows * 3, 399000);
        const idxBuf = new Uint32Array(faceCount + 1);
        idxBuf[0] = faceCount;
        for (let k = 0; k < faceCount; k++) idxBuf[1 + k] = k;
        device.queue.writeBuffer(res.buffers.byName.get("paneSeen"), 0, idxBuf.buffer);
        counts.syncedPaneRows = counts.livePaneRows;
      }
    },
  };
}
