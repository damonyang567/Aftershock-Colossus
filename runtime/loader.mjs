/**
 * loader.mjs — world.yml is the program. Its `tools:` list is the order the
 * engine loads every tool module in, and each module's exports ARE the
 * descriptors the host acts on.
 */
import { Host, schemaLayout, ATTR, bytesOf } from "./gpu.mjs";

export function parseWorld(yml) {
  const m = /tools:\s*\[(.*?)\]/s.exec(yml);
  if (!m) return [];
  return m[1].split(",").map(s => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
}

const KEYS = ["schema", "local", "pointerEvents", "vertexCount", "pipeline", "instances"];

/** Read one tool's exports and describe them. Nothing here runs the game. */
export function describe(name, mod) {
  const d = { name, fns: [], shader: null, shaderBytes: 0, passes: [], tables: [], textures: [], errors: [] };
  for (const k of KEYS) if (k in mod) d[k] = mod[k];
  for (const [k, v] of Object.entries(mod)) if (typeof v === "function") d.fns.push(k);
  if (typeof mod.shader === "string") { d.shader = mod.shader; d.shaderBytes = mod.shader.length; }
  d.passes = Array.isArray(mod.passes) ? mod.passes : [];

  // buffers: a Float32Array, a size thunk, or an imported table
  for (const [k, v] of Object.entries(mod.buffers || {})) {
    let spec = v;
    if (typeof v === "function") { try { spec = v(); } catch (e) { spec = 0; d.errors.push("buffers." + k + ": " + e.message); } }
    d.tables.push({ key: k, spec });
  }
  // textures: {format, size:[..]}
  for (const [k, v] of Object.entries(mod.textures || {})) d.textures.push({ key: k, desc: v });
  return d;
}

export async function loadWorld({ base, tools, host = new Host(null), scheduler = null, onTool = null }) {
  const cleanBase = base.replace(/\/+$/, "");
  const report = { tools: tools.length, loaded: [], failed: [], missing: [], shaders: [], passes: 0, ahead: 0,
                   formats: new Set(), attrTypes: new Set(), fns: 0, modules: new Map() };

  for (const t of tools) {
    let mod = null, url = null;
    for (const cand of [`${cleanBase}/${t}.js`, `${cleanBase}/${t}/index.js`]) {
      url = cand;
      try { mod = await import(cand); break; } catch (e) { mod = null; report.lastError = String(e && e.message || e).slice(0, 300); }
    }
    if (!mod) { report.missing.push({ tool: t, url, error: report.lastError }); continue; }
    report.modules.set(t, mod);

    let d;
    try { d = describe(t, mod); } catch (e) { report.failed.push({ tool: t, error: String(e.message || e) }); continue; }

    // allocate what the descriptors ask for
    try {
      for (const b of d.tables) {
        const rec = host.table(b.key, b.spec);
        if (rec && rec.columns) { /* schema table */ }
      }
      if (d.schema) {
        const layout = schemaLayout(d.schema);
        if (!layout.bitset && layout.columns.length) {
          for (const c of layout.columns) report.attrTypes.add(c.type);
        }
      }
      for (const at of Object.keys(d.attributes || {})) {
        report.attrTypes.add(d.attributes[at]);
        host.table(t + "." + at, { columns: [{ name: at, type: d.attributes[at], offset: 0 }], stride: bytesOf(d.attributes[at]), count: 0 });
      }
      for (const tx of d.textures) {
        const rec = host.texture(tx.key, tx.desc);
        report.formats.add(rec.format);
      }
    } catch (e) { d.errors.push("alloc: " + e.message); }

    if (scheduler) for (const p of d.passes) scheduler.add(t, p);
    report.passes += d.passes.length;
    report.ahead += d.passes.filter(p => p && p.ahead).length;
    report.fns += d.fns.length;
    if (d.shader) report.shaders.push({ tool: t, bytes: d.shaderBytes });
    report.loaded.push({ name: t, url, keys: KEYS.filter(k => k in (d || {})), tables: d.tables.length,
                         textures: d.textures.length, passes: d.passes.length, shaderBytes: d.shaderBytes,
                         fns: d.fns.length, errors: d.errors });
    if (onTool) onTool(d);
  }
  report.shaders.sort((a, b) => b.bytes - a.bytes);
  report.formats = [...report.formats];
  report.attrTypes = [...report.attrTypes];
  return report;
}
