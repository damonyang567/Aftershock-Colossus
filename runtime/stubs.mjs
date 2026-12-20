/**
 * The browser's global lexical environment, rebuilt in Node.
 *
 * Aftershock's tools are written for a bundler that hoists every module into
 * one scope, so a tool may reference a name it never imports and never
 * declares (`pointer`, `gpu`, `time`, ...). Under Node those are real
 * ReferenceErrors at import time. They are not missing functionality -- they
 * are host globals the game declares elsewhere -- so we declare them for it.
 *
 * `probeGlobals()` imports every module and collects the names that blow up,
 * writing them back here as no-op declarations. One pass converges; the list
 * is then the exact inventory of engine-owned globals, which is the report.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const SELF = path.dirname(new URL(import.meta.url).pathname.replace(/^\//, ""));
const NAMES = path.resolve(SELF, "globals.json");

export const DECLARED = new Set([
  "gpu", "time", "navigator", "document", "window", "self", "location",
  "screen", "performance", "requestAnimationFrame", "cancelAnimationFrame", "devicePixelRatio",
  "fetch", "URL", "URLSearchParams", "Worker", "OffscreenCanvas", "Image", "ImageBitmap",
  "AudioContext", "webkitAudioContext", "Audio", "Video", "CanvasRenderingContext2D",
  "WebSocket", "ResizeObserver", "IntersectionObserver", "MutationObserver", "localStorage",
  "sessionStorage", "matchMedia", "getComputedStyle", "atob", "btoa", "TextEncoder", "TextDecoder",
  "crypto", "structuredClone", "history", "HTMLElement", "Element", "Node", "Event", "CustomEvent",
  "KeyboardEvent", "PointerEvent", "MouseEvent", "TouchEvent", "WheelEvent", "FileReader",
  "Blob", "File", "ImageDecoder", "VideoFrame", "GPUDevice", "GPUAdapter", "GPUBuffer", "GPUTexture",
  "Date", "Math", "JSON", "Promise", "Map", "Set", "WeakMap", "Float32Array", "Uint8Array",
]);
const DECL = DECLARED;

const RESERVED = new Set([
  "break","case","catch","continue","default","delete","do","else","finally","for","function",
  "if","import","in","instanceof","new","return","switch","this","throw","true","false","null",
  "try","typeof","var","void","while","with","async","await","class","const","enum","export",
  "extends","get","set","let","static","super","undefined","arguments","eval","yield","of",
  "typeof","typeofx","NaN","Infinity","arguments",
]);

const RESERVED_WORDS = new Set([
  "break","case","catch","continue","default","delete","do","else","finally","for","function",
  "if","import","in","instanceof","new","return","switch","this","throw","try","typeof","var",
  "void","while","with","async","await","class","const","export","extends","get","set","let",
  "static","super","undefined","eval","NaN","Infinity","arguments",/*
  "true","false","null","of","as","from",*/
]);

const NAME_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Every global the game needs but never declares, discovered by trying. */
export async function collectGlobals({ srcDir, fileURL }) {
  const files = readFileSync(path.join(srcDir, "world.yml"), "utf8")
    .match(/tools:\s*\[(.*?)\]/s)[1].split(",").map(s => s.trim()).filter(Boolean);
  const found = new Map();
  for (const t of files) {
    for (const cand of [path.join(srcDir, t + ".js"), path.join(srcDir, t, "index.js")]) {
      if (!existsSync(cand)) continue;
      try { await import(fileURL + cand.replace(/\\/g, "/")); break; } catch (e) { found.set(e.message, t); }
    }
  }
  return found;
}

export function loadGlobals() {
  if (!existsSync(NAMES)) return [];
  try { return JSON.parse(readFileSync(NAMES, "utf8")); } catch { return []; }
}

export function saveGlobals(names) { writeFileSync(NAMES, JSON.stringify(names, null, 1) + "\n"); }

/** Declare each name as a lazy getter that resolves from the global object. */
export function declareGlobals(names) {
  let added = 0;
  for (const n of names) {
    if (!NAME_RE.test(n) || RESERVED_WORDS.has(n) || DECL.has(n)) continue;
    if (Object.prototype.hasOwnProperty.call(globalThis, n)) continue;
    Object.defineProperty(globalThis, n, {
      configurable: true, enumerable: false,
      get() { return globalThis["__host_" + n]; },
      set(v) { globalThis["__host_" + n] = v; },
    });
    globalThis["__host_" + n] = n === "pointer" ? { touch: false, x: 0, y: 0, down: false } : undefined;
    added++;
  }
  return added;
}

/** Minimal browser-shaped globals so the graph can be imported in Node. */
export function installStubs() {
  const g = globalThis;
  class Worker { constructor(u) { this.url = u; this.onmessage = null; this.terminated = false; g.__workers = (g.__workers || 0) + 1; }
                  postMessage() {} terminate() { this.terminated = true; } addEventListener() {} }
  g.Worker ||= Worker;
  g.navigator ||= { userAgent: "node", gpu: null, platform: "node", maxTouchPoints: 0 };
  g.document ||= { createElement: () => ({ getContext: () => null, style: {}, setAttribute() {}, appendChild() {} }),
                   createElementNS: () => ({ style: {}, setAttribute() {} }),
                   body: { appendChild() {}, style: {} }, head: { appendChild() {} },
                   addEventListener() {}, removeEventListener() {}, querySelector: () => null,
                   getElementById: () => null, documentElement: { style: {} } };
  g.window ||= g;
  g.self ||= g;
  g.atob ||= (s) => Buffer.from(s, "base64").toString("binary");
  g.btoa ||= (s) => Buffer.from(s, "binary").toString("base64");
  g.performance ||= { now: () => Date.now() };
  g.requestAnimationFrame ||= (f) => setTimeout(() => f(Date.now()), 16);
  g.AudioContext ||= g.webkitAudioContext ||= class { constructor(){ this.currentTime = 0; this.sampleRate = 48000; this.destination = {}; }
      createGain(){return node()} createBufferSource(){return node()} createStereoPanner(){return node()}
      createBiquadFilter(){return node()} createDelay(){return node()} createDynamicsCompressor(){return node()}
      createBuffer(c,l,r){return {getChannelData:()=>new Float32Array(l), length:l, numberOfChannels:c, sampleRate:r}}
      decodeAudioData(){return Promise.resolve({getChannelData:()=>new Float32Array(1)})} };
  const node = () => ({ connect(){return this}, disconnect(){}, gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
                        frequency:{value:440,setValueAtTime(){},linearRampToValueAtTime(){}}, Q:{value:1}, pan:{value:0},
                        detune:{value:0}, buffer:null, loop:false, playbackRate:{value:1}, start(){}, stop(){}, type:"sine" });
  g.OffscreenCanvas ||= class { constructor(){} getContext(){return null} };
  g.WebSocket ||= class { constructor(){} close(){} addEventListener(){} send(){} };
  g.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
  g.ResizeObserver ||= class { observe(){} unobserve(){} disconnect(){} };
  g.Image ||= class {};
  g.devicePixelRatio ||= 1;
  g.location ||= { href: "file:///", protocol: "file:", host: "", pathname: "/" };
  g.screen ||= { width: 1920, height: 1080 };
  g.matchMedia ||= (q) => ({ matches: false, addEventListener() {}, addListener() {} });
  g.getComputedStyle ||= () => ({ getPropertyValue: () => "" });
  g.TextEncoder ||= TextEncoder; g.TextDecoder ||= TextDecoder;
  g.HTMLElement ||= class {}; g.Element ||= class {}; g.Node ||= class {};
  g.Event ||= class { constructor(t) { this.type = t; } };
  g.CustomEvent ||= class extends Event {};
  g.URL ||= globalThis.URL; g.Blob ||= class { constructor() {} };
  if (!("pointer" in g)) g.__host_pointer = { touch: false, x: 0, y: 0, down: false };
  if (!("spawn" in g)) g.__host_spawn = (u) => new Worker(u);
  return g;
}
