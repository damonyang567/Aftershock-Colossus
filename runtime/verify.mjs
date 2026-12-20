/** Headless proof: load all of world.yml's tools with no GPU and report. */
import { installStubs, loadGlobals, saveGlobals, declareGlobals, collectGlobals, DECLARED } from "./stubs.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseWorld, loadWorld } from "./loader.mjs";
import { Host, installGlobal } from "./gpu.mjs";
import { Scheduler } from "./scheduler.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(here, "../aftershock-src");
const fileURL = pathToFileURL(srcDir + "/").href;
const base = fileURL;

installStubs();

// Rebuild the game's global lexical environment. Every pass reveals the next
// undeclared name, so this converges after a handful of loads.
const PROBE = process.argv.includes("--probe");
if (PROBE) {
  const KNOWN = DECLARED; declareGlobals(loadGlobals());
  let names = new Set(loadGlobals());
  let round = 0, stamp = 1;

  const tools = parseWorld(readFileSync(path.join(srcDir, "world.yml"), "utf8"));

  for (; round < 24; round++) {
    const found = new Map();

    for (const t of tools) {
      for (const cand of [path.join(srcDir, t + ".js"), path.join(srcDir, t, "index.js")]) {
        try { await import(pathToFileURL(cand).href + "?p=" + stamp++); break; }
        catch (e) {
          const s = String(e && e.message || e);
          if (/ERR_MODULE_NOT_FOUND/.test(s)) { found.set(e, { t, stack: s }); break; }
          found.set(e, { t, stack: String(e && e.stack || e) });
        }
      }
    }
    if (process.env.PROBE_VERBOSE) for (const [e, rec] of found) console.log("  [x]", rec.t, "::", String(e && e.message || e).split("\n")[0].slice(0,110), "\n        ", rec.stack.replace(/file:\/\/[^\s]*aftershock-src[/\\]/g,"").split("\n").slice(1,3).join(" / "));
    const fresh = new Set();
    for (const e of found.keys()) {
      const s = String(e && e.message || e);
      const m = /^([A-Za-z_$][\w$]*) is not defined/m.exec(s);
      if (m) fresh.add(m[1]);
    }
    const before = names.size;
    for (const n of fresh) names.add(n);
    console.log(`probe round ${round + 1}: ${found.size} tools threw, ${fresh.size} new global names (${names.size} total)`);
    if (!fresh.size) break;
    saveGlobals([...names].sort());
    declareGlobals([...names]);
  }
  console.log(`\nglobals:\n  ${[...names].sort().join(" ")}`);
  const g2 = new Set(loadGlobals());
  for (const t2 of tools) {
    for (const cand of [path.join(srcDir, t2 + ".js"), path.join(srcDir, t2, "index.js")]) {
      try { await import(pathToFileURL(cand).href + "?p=" + stamp++); break; }
      catch (e) {
        const s = String(e && e.message || e).split("\n")[0];
        if (/ERR_MODULE_NOT_FOUND/.test(s)) break;
        console.log("  FINAL", t2, "::", s.slice(0,90));
        console.log("         ", String(e.stack||"").replace(/file:\/\/[^\s]*aftershock-src[/\\]/g,"").split("\n").slice(1,3).join(" / "));
      }
    }
  }
  process.exit(0);
}

declareGlobals(loadGlobals());
globalThis.__host_pointer = { touch: false, x: 0, y: 0, down: false };
// `spawn` is the engine's table/instance allocator: spawn({flow:{count:0,front:0}, at, size})
// hands back the live table handle. Headless we return a shaped handle, and record
// every request so the report can show what the game asked the host for.
globalThis.__spawns = [];
globalThis.__host_spawn = (spec) => {
  const d = spec && typeof spec === "object" ? spec : {};
  const key = d.looseView ? "looseView" : d.flow ? "flow" : d.warning ? "warning"
          : d.crowd ? "crowd" : d.grounding ? "grounding" : Object.keys(d)[0] || "anon";
  const size = Array.isArray(d.size) ? d.size.join("x") : "0";
  globalThis.__spawns.push(key + (d.at ? "@" + d.at.join(",") : "") + (size !== "0" ? ":" + size : ""));
  return new Proxy({ key, at: d.at, size: d.size, count: 0 }, {
    get(o, k) { return k in o ? o[k] : () => {}; },
    set(o, k, v) { o[k] = v; return true; },
  });
};

const yml = readFileSync(path.join(srcDir, "world.yml"), "utf8");
const tools = parseWorld(yml);
const host = new Host(null);
installGlobal(host);
const scheduler = new Scheduler(host);

const t0 = Date.now();
const r = await loadWorld({ base, tools, host, scheduler });
const frame = scheduler.frame(1 / 60);

const mods = [...host.tables.keys()].length;
console.log(`
tools           ${r.loaded.length}/${r.tools}   (${Date.now() - t0} ms)`);
console.log(`failed/missing  ${r.failed.length} failed, ${r.missing.length} missing`);
console.log(`shader source   ${r.shaders.reduce((a, s) => a + s.bytes, 0)} B across ${r.shaders.length} modules`);
console.log(`passes          ${r.passes}  (${r.ahead} ahead)`);
console.log(`tables          ${host.tables.size}   ${host.stats.tableBytes} B`);
console.log(`textures        ${host.textures.size}   ${host.stats.textureBytes} B  [${r.formats.join(", ")}]`);
console.log(`attr types      ${r.attrTypes.join(", ")}`);
console.log(`exported fns    ${r.fns}`);
console.log(`frame 1         ${frame.ran} ran / ${frame.skipped} skipped`);
console.log(`workers spawned ${globalThis.__workers || 0}`);
const sp = globalThis.__spawns || [];
console.log(`spawn() calls  ${sp.length}  (${new Set(sp).size} distinct)`);
console.log("  " + [...new Set(sp)].slice(0, 24).join("\n  "));
if (r.missing.length) console.log("\nmissing:\n" + r.missing.map(m => "  " + m.tool + "  " + (m.error || "").slice(0, 400)).join("\n"));
if (r.failed.length) console.log("\nfailed:\n" + r.failed.map(m => "  " + m.tool + "  " + m.error.slice(0, 160)).join("\n"));
console.log("\ntop shaders:\n" + r.shaders.slice(0, 8).map(s => `  ${s.tool.padEnd(18)} ${s.bytes}`).join("\n"));
console.log("\nloaded:\n" + r.loaded.map(l => `  ${l.name.padEnd(18)} shader=${l.shaderBytes} passes=${l.passes} tables=${l.tables} textures=${l.textures} fns=${l.fns}`).join("\n"));
