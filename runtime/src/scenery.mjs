/**
 * scenery.mjs — Surrounding harbor/island geometry (seaway.js) and
 * map-specific dynamic scenery pipelines (Riptide waterfalls/mist/gulls/boat,
 * Capsize 475k-tri Odyssey hull + smoke, Miami gulls).
 */
import { compose } from "../render.mjs";
import { createPipeline, buildMeshBuffers } from "../draw.mjs";
import { approaches } from "../colossus/harbour.mjs";

export const MAP_SCENERY_TOOLS = {
  4:   ["tideFalls", "riptideMist", "riptideGulls", "marinaBow"],
  5:   ["odHull", "odSmoke"],
  102: ["miamiGulls"],
};

export function createSceneryController({
  device, res, sceneFormat, depthFormat, prelude, resourcesSet,
  shaders, modules, entitiesByComp, mapModuleBuffers, say, srcBase,
}) {
  const seawayMod = modules.get("seaway");
  const seawayEntry = shaders.get("seaway");
  const seawayThings = [...(entitiesByComp.get("seaway") || [])];
  const seawayMeshCache = new Map();

  function getSeawayMesh(coast,city) {
    const apron=city&&coast===0;
    const key=apron?'bridgeWithPort':coast;
    if (seawayMeshCache.has(key)) return seawayMeshCache.get(key);
    if (!seawayMod?.mesh || !seawayEntry?.vertexAttrs) return null;
    try {
      const mesh=apron?(m,...args)=>{seawayMod.mesh(m,...args);approaches(m)}:seawayMod.mesh;
      const built = buildMeshBuffers(device, mesh, seawayEntry.vertexAttrs, 0, { seaway: { coast, tile: coast } });
      seawayMeshCache.set(key, built);
      return built;
    } catch (e) {
      seawayMeshCache.set(key, null);
      say(`seaway mesh coast=${coast} err: ${e.message}`);
      return null;
    }
  }

  const dynamicScenery = new Map();
  const sceneryMapsLoaded = new Set();

  async function loadSceneryForMap(mapId) {
    const list = MAP_SCENERY_TOOLS[mapId];
    if (!list || sceneryMapsLoaded.has(mapId)) return;
    sceneryMapsLoaded.add(mapId);
    for (const name of list) {
      try {
        const mod = await import(srcBase + name + ".js");
        const c = compose({ name, shader: mod.shader, attributes: mod.attributes }, prelude, resourcesSet);
        if (!c) continue;
        const sm = device.createShaderModule({ code: c.source, label: "scenery." + name });
        const info = await sm.getCompilationInfo();
        const errs = info.messages.filter(m => m.type === "error");
        if (errs.length) {
          say(`scenery ${name} wgsl err: ` + errs.slice(0, 2).map(e => `L${e.lineNum}:${e.message}`).join(" | "));
          continue;
        }
        const pipe = createPipeline(device, { name, pipeline: mod.pipeline, vertexAttrs: c.vertexAttrs }, sm, c.source, res, sceneFormat, depthFormat);
        mapModuleBuffers(mod, true);
        let mesh = null;
        if (mod.mesh && c.vertexAttrs && c.vertexAttrs.length) {
          try { mesh = buildMeshBuffers(device, mod.mesh, c.vertexAttrs); } catch {}
        }
        dynamicScenery.set(name, { name, mod, pipe, mesh, mapId });
        say(`scenery ready: ${name}` + (mesh ? ` (${mesh.vertexCount} verts)` : ""));
      } catch (e) {
        say(`scenery ${name} err: ${e.message}`);
      }
    }
  }

  function stepScenery(gameId, dt, safeStep) {
    if (seawayMod?.step) {
      for (const st of seawayThings) safeStep("seaway.step", () => seawayMod.step(st, dt));
    }
    if (MAP_SCENERY_TOOLS[gameId] && !sceneryMapsLoaded.has(gameId)) {
      loadSceneryForMap(gameId);
    }
    for (const sc of dynamicScenery.values()) {
      if (sc.mapId !== gameId || !sc.mod?.step) continue;
      const ents = entitiesByComp.get(sc.name);
      if (!ents || !ents.size) continue;
      for (const ent of ents) safeStep(`scenery.${sc.name}`, () => sc.mod.step(ent, dt));
    }
  }

  function emitSceneryDrawCalls(gameId, seawayPipe, drawCalls, city=false) {
    for (const sc of dynamicScenery.values()) {
      if (sc.mapId !== gameId || !sc.pipe) continue;
      const ents = entitiesByComp.get(sc.name);
      if (!ents || !ents.size) continue;
      for (const ent of ents) {
        const rec = ent[sc.name];
        if (sc.mesh) {
          if (rec === false) continue;
          const inst = typeof sc.mod.instances === "number" ? sc.mod.instances : 1;
          drawCalls.push({
            pipeline: sc.pipe.pipeline, bindGroups: sc.pipe.bindGroups,
            vertexBuffers: sc.mesh.vertexBuffers, vertexCount: sc.mesh.vertexCount, instanceCount: inst,
          });
        } else {
          const inst = sc.name === "odHull" ? (rec?.batches || 0) : (rec?.count || rec?.rows || 0);
          if (inst <= 0) continue;
          drawCalls.push({
            pipeline: sc.pipe.pipeline, bindGroups: sc.pipe.bindGroups,
            vertexCount: sc.mod.vertexCount || 4, instanceCount: inst,
          });
        }
      }
    }

    if (seawayPipe && seawayThings.length) {
      for (const st of seawayThings) {
        const coast = st.seaway?.coast;
        if (coast == null || coast === 255 || coast === 254) continue;
        const m = getSeawayMesh(coast,city);
        if (m && m.vertexCount > 0) {
          drawCalls.push({
            pipeline: seawayPipe.pipeline,
            bindGroups: seawayPipe.bindGroups,
            vertexBuffers: m.vertexBuffers,
            vertexCount: m.vertexCount,
            instanceCount: 1,
          });
        }
      }
    }
  }

  return {
    loadSceneryForMap,
    stepScenery,
    emitSceneryDrawCalls,
  };
}
