/**
 * main.js — Aftershock Offline WebGPU Runtime Orchestrator.
 * Connects the modular runtime/src/* subsystems with Aftershock's workers,
 * shaders, PBR rendering, HD GLB cars, and Zombies/Outbreak survival mode.
 */
import { parseWorld, loadWorld } from "./loader.mjs";
import { Host, installGlobal } from "./gpu.mjs";
import { Scheduler } from "./scheduler.mjs";
import { compose } from "./render.mjs";
import {
  buildBindGroups, uploadCamera, uploadHiddenBodies, uploadDynLights,
  createCubeEnvPipelines, uploadCubeFaceCamera,
  createPipeline, createShadowPipeline,
  createWaterPipeline, createGravelPipeline, createSkyPipeline, createPortalPipeline,
  createSkinPipeline, createSkinShadowPipeline,
  createSceneTarget, createPostPipeline, rebuildPostBindGroup, uploadPostParams,
  uploadPortalCamera, buildMeshBuffers, renderFrame,
} from "./draw.mjs";
import { createGlbCarRenderer } from "./glb.mjs";
import {
  installWorkerShim, wrapAt, createEntityStore, createGpuWriter,
} from "./src/store.mjs";
import { createCameraController } from "./src/camera.mjs";
import { createWeaponController } from "./src/weapons.mjs";
import { createSceneryController } from "./src/scenery.mjs";
import { createZombiesController } from "./src/zombies.mjs";
import { createStoryController } from "./src/story.mjs";
import { loadGarageConfig, listSavedGlbs, hexToRgb } from "./src/garage.mjs";
import { createGamepadController } from "./src/gamepad.mjs";
import { el, fmt, createHudController } from "./src/hud.mjs";
import {metricResources,metricCamera,writeMetres} from './campus/metres.mjs';
import { createColossus } from "./colossus/controller.mjs";
import { createEffectsMix } from "./colossus/effectsMix.mjs";
import { followGrainFormat } from "./colossus/districtView.mjs";
import { createDistrictRubble } from "./colossus/districtRubble.mjs";
import { createGiantRenderer } from "./colossus/renderer.mjs";
import { CENTRE as rankCentre } from "./colossus/formation.mjs";
import { createPeopleRenderer } from "./colossus/peopleRenderer.mjs";
import { createWave } from "./colossus/wave.mjs";
import { createPlume } from "./colossus/plume.mjs";
import { cityLighting } from "./colossus/ash.mjs";
import { Circuits } from "./colossus/circuits.mjs";
import { createFrontTracker } from "./colossus/pressureFront.mjs";
import { createVisibility, forwardDepth } from "./colossus/visibility.mjs";
import { createSurface } from "./colossus/surface.mjs";
import { createGlow } from "./colossus/glow.mjs";
import { createDetails } from "./colossus/details.mjs";
import { MAPS as gridPlans } from "./colossus/grid.mjs";
import { waterDrawCount } from "./colossus/waterRows.mjs";
import { waterPulse } from "./colossus/harbour.mjs";
import { resolutionBudget } from "./colossus/performance.mjs";

const SRC = "../aftershock-src/";

// The 2D HUD can appear long before the first city frame, even if a shader
// failed. Keep the actual startup phase or first failure visible until then.
const sceneStatus=el("sceneStatus");
function loadingStage(step,text){
  if(sceneStatus.hasAttribute("data-error"))return;
  el("sceneStep").textContent="0"+step+" / 04";
  el("sceneStage").textContent=text;
  el("sceneBar").style.width=(25*step)+"%";
}
function displayFailure(title,reason){
  if(sceneStatus.hasAttribute("data-error"))return;
  sceneStatus.setAttribute("data-error","");
  sceneStatus.hidden=false;
  el("sceneStep").textContent="!";
  el("sceneStage").textContent=title;
  const line=String(reason||"").trim().split("\n")[0].slice(0,180);
  el("sceneHelp").textContent=(line?line+"  ":"")+"按 Ctrl + F5 可重新载入游戏。";
}

async function boot() {
  const hud = createHudController();
  const { say, showToast, updateMapButtons, bindControls, updateStats, renderInspector } = hud;
  const workerShim = installWorkerShim(SRC, say);

  const canvas = el("gl");
  const urlParams = new URLSearchParams(window.location.search);
  const initialMapId = Number(urlParams.get("map")) || 2;
  const initialZombies = urlParams.get("zombies") === "1";

  const store = createEntityStore({ initialMapId, initialZombies, canvas });
  const { entitiesByComp, changedByComp, spawnedByKey, fireFrameHooks } = store;

  // ---- WebGPU init (before loadWorld so early Worker/buffer writes flow to GPU!)
  let device = null, gpuName = "no WebGPU";
  try {
    const a = await navigator.gpu?.requestAdapter();
    if (a) {
      const requiredLimits = {};
      if (a.limits?.maxStorageBuffersPerShaderStage >= 16) requiredLimits.maxStorageBuffersPerShaderStage = 16;
      else if (a.limits?.maxStorageBuffersPerShaderStage > 8) requiredLimits.maxStorageBuffersPerShaderStage = a.limits.maxStorageBuffersPerShaderStage;
      device = await a.requestDevice({ requiredLimits });
      workerShim.setActiveDevice(device);
      const gpuIssues=new Set();
      let rejectedFrames=0;
      device.addEventListener?.("uncapturederror", e => {
        const reason=e.error.message;
        if(/invalid commandbuffer/i.test(reason)&&++rejectedFrames===3)
          displayFailure("显卡未能绘制游戏画面",gpuIssues.values().next().value||reason);
        // A bad pipeline can produce the same error on every frame.
        if(gpuIssues.size>=24||gpuIssues.has(reason))return;
        gpuIssues.add(reason);
        say("gpu error: " + reason);
        console.error("WebGPU uncapturederror:", e.error);
      });
      device.lost?.then?.(info => {
        if (info.reason === 'destroyed' && workerShim.releasedDuringUnload(device)) return;
        displayFailure("显卡连接已中断",info.message);
        say("gpu lost: " + info.message);
        console.error("WebGPU device lost:", info);
      });
      gpuName = (a.info?.description || "WebGPU").slice(0, 64);
    }
  } catch (e) { say("adapter: " + e.message); }
  say("device: " + gpuName);
  if (!device) throw new Error("WebGPU 不可用，请使用支持硬件加速的 Chrome 或 Edge。");
  loadingStage(2,"正在准备场景和光照");

  const host = new Host(null);
  installGlobal(host);
  const scheduler = new Scheduler(host);
  const res = device ? buildBindGroups(device) : null;
  const campusLand=initialMapId===103?await import('./campus/ground.mjs'):null;
  if(campusLand)campusLand.planTexture(device,res);
  const gpuWriter = createGpuWriter({ device, res, host });
  globalThis.gpu.writeBuffer = gpuWriter.performGpuWrite;

  // ---- Load world.yml + moving.js
  const yml = await (await fetch(SRC + "world.yml")).text();
  // These two host-only imports are already implemented by the local
  // sky and post-processing passes. Neither file ships in the offline tree.
  const tools = parseWorld(yml).filter(t=>t!=='lib/sky' && t!=='lib/tone');
  if (!tools.includes("moving")) tools.push("moving");
  say(`world.yml -> ${tools.length} tools (incl. moving)`);

  const t0 = performance.now();
  const report = await loadWorld({ base: SRC, tools, host, scheduler });
  report.ms = performance.now() - t0;
  say(`loaded ${report.loaded.length}/${report.tools} in ${report.ms.toFixed(0)} ms`);

  // ---- Compile every shader the tools export
  const prelude = await (await fetch("./prelude.wgsl")).text();
  const resourcesSet = new Set([...prelude.matchAll(/var\s*<[^>]*>\s+([\w$]+)\s*:/g)].map(m => m[1]));
  const shaders = new Map();
  const modules = report.modules;
  const compileReport = { ok: [], failed: [], total: 0 };
  window.__compileReport = compileReport;

  if (device) {
    const pending = [];
    for (const t of report.loaded.map(l => l.name)) {
      const mod = modules.get(t);
      if (!mod) continue;
      const c = compose({ name: t, shader: mod.shader, attributes: mod.attributes }, prelude, resourcesSet);
      if (!c) continue;
      if(campusLand&&(t==='moving'||t==='fixed'))c.source=campusLand.dressGround(c.source);
      compileReport.total++;
      try {
        const sm = device.createShaderModule({ code: c.source, label: t });
        shaders.set(t, { sm, source: c.source, mod, vertexAttrs: c.vertexAttrs });
        pending.push({ name: t, sm, lines: c.source.split("\n") });
      } catch (e) {
        say(`compile ${t}: ${e.message}`);
        compileReport.failed.push({ name: t, errors: [{ line: 0, msg: e.message, code: "" }] });
      }
    }
    for (const p of pending) {
      const info = await p.sm.getCompilationInfo();
      const errs = info.messages.filter(m => m.type === "error");
      if (errs.length) {
        compileReport.failed.push({
          name: p.name,
          errors: errs.map(e => ({ line: e.lineNum, col: e.linePos, msg: e.message, code: (p.lines[e.lineNum - 1] || "").trim().slice(0, 140) })),
        });
      } else compileReport.ok.push(p.name);
    }
    say(`compiled ${compileReport.ok.length}/${compileReport.total} clean (${compileReport.failed.length} failed)`);
    for (const f of compileReport.failed) {
      say(`FAIL ${f.name}: ` + f.errors.slice(0, 3).map(e => `L${e.line}: ${e.msg} [${e.code}]`).join(" | "));
    }
    const critical=compileReport.failed.find(f=>f.name==="fixed"||f.name==="moving");
    if(critical)throw new Error("城市着色器编译失败（"+critical.name+"） "+critical.errors[0].msg);
  }

  // ---- Canvas & auto-resize
  const ctx = canvas.getContext("webgpu");
  if(!ctx)throw new Error("当前浏览器无法创建 WebGPU 画布。");
  loadingStage(3,"正在载入模型和材质");
  let format = "bgra8unorm";
  const sceneFormat = "rgba16float";
  const depthFormat = "depth24plus";
  let depthTex = null, depthView = null;
  let sceneTarget = null, postState = null;
  const detailBudget=resolutionBudget();
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5,
      Math.sqrt(detailBudget.pixels() / Math.max(1,innerWidth*innerHeight)));
    const w = Math.max(320, Math.floor(window.innerWidth * dpr));
    const h = Math.max(240, Math.floor(window.innerHeight * dpr));
    if (canvas.width === w && canvas.height === h && depthView && sceneTarget) return;
    canvas.width = w;
    canvas.height = h;
    if (device) {
      depthTex?.destroy?.();
      depthTex = device.createTexture({ size: [w, h], format: depthFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT });
      depthView = depthTex.createView();
      sceneTarget?.tex?.destroy?.();
      sceneTarget = createSceneTarget(device, w, h);
      if (postState) rebuildPostBindGroup(device, postState, sceneTarget.view);
    }
  }
  if (ctx && device) {
    format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "opaque" });
    postState = createPostPipeline(device, format);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  let frame = { ran: 0, skipped: 0, total: 0 };
  try { frame = scheduler.frame(1 / 60); } catch (e) { say("frame: " + e.message); }
  say(`frame 1: ${frame.ran} ran / ${frame.skipped} skipped`);

  const drawInfo = { pipelines: 0, drawCalls: 0, errors: [] };
  const stateMod = await import(SRC + "state.js");
  const s = stateMod.state;
  const stageMod = modules.get("stage");
  if(stageMod?.grainRows)followGrainFormat(stageMod,s);
  const outbreakEnterMod = await import(SRC + "outbreak/enter.js").catch(() => null);
  const arsenalMod = await import(SRC + "games/arsenal.js").catch(() => null);

  let strikeSeed = 1000;
  const nextSeed = () => (++strikeSeed * 2654435761) >>> 0;

  const camCtrl = createCameraController({ canvas, initialMapId, initialZombies, stageMod });
  const { camState, buildCamera, aimRaycast } = camCtrl;
  let storyCtrl = null;
  const weapCtrl = createWeaponController({
    s, arsenalMod, camCtrl, el, showToast, say, nextSeed,
    onFireStrike: strike => storyCtrl?.notifyStrike?.(strike),
  });
  const gamepadCtrl = createGamepadController({ camState, s, weapCtrl, el, showToast });

  updateMapButtons(initialMapId);
  if (initialZombies) {
    el("btnZombies").textContent = "Zombies";
    el("btnZombies").classList.add("on");
    el("btnMode").textContent = "Walk [F]";
    el("btnMode").classList.remove("on");
    el("btnNight").textContent = "Night [N]";
    el("btnNight").classList.add("on");
  }

  let trafficStartedForMap = -1;
  let glbRenderer = null;
  const glbModels = { ferrari: null, porsche: null, sport: null, patrol: null, truck: null, custom: null };

  if (device && res && shaders.size) {
    const pipelines = new Map();
    const okSet = new Set(compileReport.ok);
    const pipeFailed = [];
    for (const [name, entry] of shaders) {
      if (!okSet.has(name)) continue;
      if (!/fn\s+vertex\s*\(/.test(entry.source) || !/fn\s+fragment\s*\(/.test(entry.source)) continue;
      try {
        pipelines.set(name, createPipeline(device, { name, pipeline: entry.mod.pipeline, vertexAttrs: entry.vertexAttrs }, entry.sm, entry.source, res, sceneFormat, depthFormat));
      } catch (e) { pipeFailed.push(`${name}: ${e.message}`); }
    }
    drawInfo.pipelines = pipelines.size;
    say(`pipelines created: ${pipelines.size}/${okSet.size}` + (pipeFailed.length ? ` (${pipeFailed.length} failed)` : " (0 errors)"));

    for (const [, mod] of modules) gpuWriter.mapModuleBuffers(mod, true);
    gpuWriter.flushEarlyWrites();

    device.queue.writeBuffer(res.buffers.byName.get("shipAboard"), 0, new Uint32Array([0, 0, 0, 0]).buffer);
    const fixedLimit=res.buffers.byName.get("cityFxSolids").size/16;
    device.queue.writeBuffer(res.buffers.byName.get("cityFxSight"), 0, new Uint32Array([0, fixedLimit, fixedLimit, 0]).buffer);
    device.queue.writeBuffer(res.buffers.byName.get("cityFxSun"), 0, new Float32Array([0.45, 0.82, -0.35, 1.0]).buffer);

    s.opted = true; s.admitted = true; s.owner = 1; s.tool = 0;
    s.game = initialMapId; s.nextGame = initialMapId;
    if (initialZombies) { s.zombies = true; outbreakEnterMod?.enterZombies?.(); }

    const waterPipe = createWaterPipeline(device, res, sceneFormat, depthFormat);
    const gravelPipe = createGravelPipeline(device, res, sceneFormat, depthFormat);
    // Let the GPU build the rubble pipeline while the campus kits and
    // their meshes are being prepared. Other districts keep their load order.
    const sysu=initialMapId===103;
    const makeRubble=createDistrictRubble(device,res,modules,sceneFormat,depthFormat);
    const cityRubble=sysu?null:await makeRubble;
    const skyPipe = createSkyPipeline(device, res, sceneFormat, depthFormat);
    const skinPipe = createSkinPipeline(device, res, sceneFormat, depthFormat);
    const skinShadowPipe = createSkinShadowPipeline(device, res);
    window.__skinStats = () => ({ blocks: stageMod?.skinCounts?.()?.[0] || 0, counts: stageMod?.skinCounts?.() || null });
    glbRenderer = createGlbCarRenderer(device, res, sceneFormat, depthFormat);
    const glbLibrary = new Map();
    const garageCfg = loadGarageConfig();
    async function loadCarLibrary() {
      for (const [slot, url, label, len] of [
        ["ferrari", "./models/ferrari_458.glb",    "Ferrari 458 Italia", 4.53],
        ["porsche", "./models/porsche_911.glb",    "Porsche 911",        4.52],
        ["sport",   "./models/car_concept.glb",    "Concept Supercar",   4.6],
        ["patrol",  "./models/ground_vehicle.glb", "Ground Vehicle",     4.8],
        ["truck",   "./models/milk_truck.glb",     "Delivery Truck",     5.0],
      ]) {
        try {
          const m = await glbRenderer.loadUrl(url, label, len);
          glbModels[slot] = m;
          glbLibrary.set("builtin:" + slot, m);
          say(`HD GLB car loaded: ${label} (${fmt(m.totalVerts)} verts)`);
        } catch (e) { say(`GLB ${label}: ${e.message}`); }
      }
      // Restore saved custom .glb cars from IndexedDB
      const saved = await listSavedGlbs();
      for (const item of saved) {
        try {
          if (!item?.buffer) continue;
          const m = await glbRenderer.loadBuffer(item.buffer, item.name, 4.6);
          glbLibrary.set(item.id, m);
          glbModels.custom = m;
          say(`Restored saved GLB: ${item.name} (${fmt(m.totalVerts)} verts)`);
        } catch {}
      }
    }
    // There is no automatic traffic on the pedestrian campus. Keep the
    // custom library available from Garage without downloading five cars
    // and uploading two million unused vertices on every campus visit.
    if(sysu)el("tabGarage")?.addEventListener("click",loadCarLibrary,{once:true});
    else void loadCarLibrary();

    const buildHeldMesh = name => {
      const mod = modules.get(name), entry = shaders.get(name);
      if (!mod?.mesh || !entry?.vertexAttrs) return null;
      try {
        const m = name === "launcher"
          ? buildMeshBuffers(device, mod.mesh, entry.vertexAttrs, 0)
          : buildMeshBuffers(device, mod.mesh, entry.vertexAttrs);
        say(`${name} 3D mesh built (${m.vertexCount} verts)`);
        return m;
      } catch (e) { say(`${name} mesh error: ${e.message}`); return null; }
    };
    const launcherMesh = buildHeldMesh("launcher");
    const vectorMesh = buildHeldMesh("vector");
    const winchMesh = buildHeldMesh("winch");

    const srcUrl = new URL(SRC, window.location.href).href;
    const sceneryCtrl = createSceneryController({
      device, res, sceneFormat, depthFormat, prelude, resourcesSet,
      shaders, modules, entitiesByComp, mapModuleBuffers: gpuWriter.mapModuleBuffers, say, srcBase: srcUrl,
    });
    sceneryCtrl.loadSceneryForMap(initialMapId);

    const zombiesCtrl = createZombiesController({
      device, res, sceneFormat, depthFormat, prelude, resourcesSet,
      outbreakEnterMod, mapModuleBuffers: gpuWriter.mapModuleBuffers, entitiesByComp,
      say, srcBase: srcUrl, s, camCtrl, el, nextSeed,
      onRecordsUpdated: () => hud.renderRecordsTable?.(),
    });
    if (initialZombies) zombiesCtrl.ensureZombiesPipeline();

    storyCtrl = createStoryController({ srcBase: srcUrl, s, camCtrl, weapCtrl, el, showToast, say });
    storyCtrl.bindStoryUI();
    const metreScene=sysu?metricResources(device,res):res;
    const onPacked=sysu?((a,b,c)=>writeMetres(device,metreScene.buffers,a,b,c)):null;
    const sceneTask=sysu?import('./campus/scene.mjs').then(m=>m.campusRenderer(device,metreScene,sceneFormat,depthFormat)):null;
    const [giantRenderer,peopleRenderer,rubble,campusRenderer]=await Promise.all([
      createGiantRenderer(device,metreScene,sceneFormat,depthFormat),
      createPeopleRenderer(device,metreScene,sceneFormat,depthFormat),
      cityRubble||makeRubble,sceneTask
    ]);
    const [drawWave,plume]=await Promise.all([createWave(device,metreScene,sceneFormat,depthFormat,sysu),
      createPlume(device,metreScene,sceneFormat,depthFormat,sysu)]);
    const {shipBus}=await import(SRC+"audio.js");
    const effects=createEffectsMix(camState,shipBus,showToast);
    const giant=createColossus({camState,stageMod,s,canvas,showToast,nextSeed,story:storyCtrl,initialMap:initialMapId,effects});
    if(sysu)(await import('./campus/tour.mjs')).startTour({camState,stageMod,s,giant,canvas,showToast});
    const frameInfo={frame:0,deferred:false,indirect:false,filteredDetails:false,glow:false};
    const trackFront=createFrontTracker();
    const circuits=new Circuits();
    window.__colossus.renderStats=()=>({...res.buffers.looseStorage.stats(stageThing.slab.draw||0),
      ...frameInfo,campus:campusRenderer?.info,
      standing:{rows:stageMod.solidCount()-stageMod.movingSpanCount(),capacity:fixedLimit,stage:stageMod.standingLimit},
      rubble:rubble.stats(),
      canopy:{rows:stageMod.leafCount(),capacity:res.buffers.byName.get('cityFxGreen').size/16},
      width:canvas.width,height:canvas.height,pixels:detailBudget.pixels(),people:peopleRenderer.stats(),
      plume:plume.stats(),wave:drawWave.stats(),formation:giantRenderer.stats(),effects:s.status?.colossusFX?.hits});
    say("Colossus · 60 m · "+giantRenderer.triangles+" triangles");

    bindControls({
      s, canvas, device, res, entitiesByComp, changedByComp, gpuWriter,
      camCtrl, weapCtrl, outbreakEnterMod, glbRenderer, glbModels, glbLibrary, garageCfg,
      onMapSwitch: (id,zombies) => { trafficStartedForMap = -1; giant.reset(id,zombies); },
      nextSeed,giant,
    });
    const initStoryId = Number(urlParams.get("story"));
    if (initStoryId > 0) setTimeout(() => storyCtrl.startMission(initStoryId), 900);

    const fixedEntry = shaders.get("fixed"), movingEntry = shaders.get("moving");
    const fixedShadowPipe = fixedEntry ? createShadowPipeline(device, { name: "fixed", pipeline: fixedEntry.mod.pipeline }, fixedEntry.sm, fixedEntry.source, res) : null;
    const movingShadowPipe = movingEntry ? createShadowPipeline(device, { name: "moving", pipeline: movingEntry.mod.pipeline }, movingEntry.sm, movingEntry.source, res) : null;
    const portalFixedPipe = fixedEntry ? createPortalPipeline(device, { name: "fixed", pipeline: fixedEntry.mod.pipeline, vertexAttrs: fixedEntry.vertexAttrs }, fixedEntry.sm, fixedEntry.source, res, depthFormat) : null;
    const cubeEnv = createCubeEnvPipelines(device, res);
    let visibility=null;
    if(urlParams.get('fullDraw')!=='1'){
      device.pushErrorScope('validation');
      try{visibility=await createVisibility(device,res,shaders,sceneFormat,depthFormat,cubeEnv);}
      catch(e){say('District visibility unavailable: '+e.message);}
      const issue=await device.popErrorScope();
      if(issue){say('District visibility unavailable: '+issue.message);visibility=null;}
    }
    if(visibility)say('District visibility / indirect draws enabled');
    let surface=null;
    if(visibility&&urlParams.get('forward')!=='1'){
      device.pushErrorScope('validation');
      try{surface=await createSurface(device,res,shaders,visibility,sceneFormat,depthFormat);}
      catch(e){say('Street lighting fallback: '+e.message);}
      const issue=await device.popErrorScope();
      if(issue){say('Street lighting fallback: '+issue.message);surface=null;}
      if(surface)say('Street lighting / deferred');
      if(surface&&postState){
        device.pushErrorScope('validation');
        try{postState.glow=createGlow(device,postState,format);}
        catch(e){say('Glow fallback: '+e.message);}
        const glowAlert=await device.popErrorScope();
        if(glowAlert){say('Glow fallback: '+glowAlert.message);postState.glow=null;}
      }
    }
    let earlyDepth=null;
    if(visibility&&!surface){
      device.pushErrorScope('validation');
      try{earlyDepth=forwardDepth(visibility);}
      catch(e){say('Street depth fallback: '+e.message);}
      const issue=await device.popErrorScope();
      if(issue){say('Street depth fallback: '+issue.message);earlyDepth=null;}
      if(earlyDepth)say('Street lighting / forward depth prepass');
    }
    let details=null;
    if(visibility&&urlParams.get('allDetails')!=='1'){
      device.pushErrorScope('validation');
      try{details=await createDetails(device,res,shaders,sceneFormat,depthFormat);}
      catch(e){say('Details fallback: '+e.message);}
      const issue=await device.popErrorScope();
      if(issue){say('Details fallback: '+issue.message);details=null;}
      if(details)say('Street details / indirect panels and branches');
    }
    let cubeFaceIdx = 0;
    say("sky + shadow + portal + water + 256x256 cubemap pipelines ready");
    loadingStage(4,"正在生成地图和物理场景");

    const stageThing = spawnedByKey.get("stage") || { stage: { count: 0, errors: 0 }, slab: { start: 0, draw: 0, facets: 0 } };
    const burstsThing = spawnedByKey.get("bursts") || { bursts: { count: 0 }, at: wrapAt([1, 0, 0, 0]) };
    const ordnanceThing = spawnedByKey.get("ordnance") || { ordnance: { count: 0 }, at: wrapAt([1, 0, 0, 0]) };
    const crowdThing = spawnedByKey.get("crowd") || { crowd: { full: 0, row: 0 } };
    const rotorThing = spawnedByKey.get("rotor") || { rotor: { count: 0 } };
    const colonyThing = spawnedByKey.get("colony") || { colony: { count: 0 }, at: wrapAt([1, 8, 3, 0]), size: [33, 12, 24] };
    const warningThing = spawnedByKey.get("warning") || { warning: { count: 0 } };
    const cordThing = spawnedByKey.get("cord") || { cord: { count: 0 } };
    const apertureThing = spawnedByKey.get("aperture") || { aperture: { count: 0 } };
    const flowThing = spawnedByKey.get("flow") || { flow: { count: 0, front: 0 } };
    const surveyThing = spawnedByKey.get("survey") || { survey: { count: 0 } };
    const lensThing = modules.get("eye")?.lens || spawnedByKey.get("eye");

    const stepErrs = new Set();
    const safeStep = (label, fn) => {
      if (stepErrs.has(label)) return;
      try { fn(); } catch (e) {
        stepErrs.add(label);
        say(`${label} error: ${(e.stack || e.message).split("\n").slice(0, 3).join(" | ")}`);
      }
    };
    if (stageMod?.step) safeStep("stage.init", () => { stageMod.step(stageThing, 1 / 60); say("stage.step() booted kiln.js city worker"); });

    let lastT = performance.now(), fpsFrames = 0, fpsTimer = performance.now(), fpsVal = 60, liveCityLogged = false, frameCount = 0;
    const mod = n => modules.get(n), pipe = n => pipelines.get(n);
    let precedingFrame=null;
    let firstPaint=true;

    function tick(now) {
      detailBudget.update((now-lastT)*.001,
        !camState.paused&&!document.hidden&&s.ready&&(sysu||!!s.status?.colossus?.transforms),
        sysu ? !s.ready : !s.status?.colossus?.transforms);
      resizeCanvas();
      frameCount++;
      const rawDt = Math.max(0.001, Math.min(0.05, (now - lastT) / 1000));
      lastT = now;
      const dt = giant.delta(rawDt, globalThis.time.scale || 1.0);
      globalThis.time.now += dt;
      fpsFrames++;
      if (now - fpsTimer >= 400) { fpsVal = Math.round((fpsFrames * 1000) / (now - fpsTimer)); fpsFrames = 0; fpsTimer = now; }

      if(!giant.occupied() && !camState.paused) {
        gamepadCtrl.poll(rawDt);
        camCtrl.stepMovement({ now, rawDt, dt, s, nextSeed, cityWalk:giant.enabled() });
      }
      giant.step(dt);
      const { cam, sunDir, nb } = camCtrl.syncGlobalsAndAtmosphere({ rawDt, res, device, s, lensThing });
      if (!camState.paused&&!giant.occupied()) weapCtrl.stepContinuousAndHold({ now, dt, cam });
      storyCtrl?.stepStory(rawDt, cam);

      safeStep("stage.step", () => stageMod?.step?.(stageThing, dt));
      safeStep("ordnance.step", () => mod("ordnance")?.step?.(ordnanceThing, dt));
      safeStep("bursts.step", () => mod("bursts")?.step?.(burstsThing, dt));
      effects.update(document.hidden,giant);
      safeStep("crowd.step", () => mod("crowd")?.step?.(crowdThing, dt));
      safeStep("rotor.step", () => mod("rotor")?.step?.(rotorThing, dt));
      safeStep("colony.step", () => mod("colony")?.step?.(colonyThing, dt));
      safeStep("warning.step", () => mod("warning")?.step?.(warningThing, dt));
      safeStep("cord.step", () => mod("cord")?.step?.(cordThing, dt));
      safeStep("aperture.step", () => mod("aperture")?.step?.(apertureThing, dt));
      safeStep("weather.step", () => mod("weather")?.step?.(dt));
      safeStep("flow.step", () => mod("flow")?.step?.(flowThing, dt));
      safeStep("survey.step", () => mod("survey")?.step?.(surveyThing, dt));
      sceneryCtrl.stepScenery(s.game, dt, safeStep);
      zombiesCtrl.stepZombies({ dt, lensThing, renderVariantBar: weapCtrl.renderVariantBar, safeStep });
      fireFrameHooks(dt, safeStep);
      gpuWriter.syncPaneSeen();

      // A capacity sentinel reserves the loose buffer. It isn't a draw
      // command. Use the live count maintained by stage.step instead.
      const c = {...gpuWriter.counts,liveLooseRows:stageThing.slab.draw||0};
      if (c.liveSolidRows > 0 && !liveCityLogged) {
        liveCityLogged = true;
        say(`REAL CITY LOADED: ${c.liveSolidRows} slabs, ${c.liveLooseRows} loose, ${c.liveGreenRows} foliage, ${c.livePaneRows} glass panes!`);
      }
      if (s.ready && trafficStartedForMap !== s.game && !s.zombies && (s.game === 2 || s.game === 4 || s.game === 101 || s.game === 102)) {
        trafficStartedForMap = s.game;
        const tickNum = Math.max(1, Math.floor(globalThis.time.now * 60) + 1);
        globalThis.spawn({ strike: { v: s.game, tick: tickNum, issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1, seed: nextSeed(), tool: 20, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1, mat: 0, alt: false } });
        if (s.game === 2) globalThis.spawn({ strike: { v: s.game, tick: tickNum + 2, issued: Math.floor(Date.now() * 0.001), owner: s.owner || 1, seed: nextSeed(), tool: 13, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1, mat: 0, alt: false } });
      }

      const aim = aimRaycast(cam, 400);
      s.hit = aim.hit ? aim : null;
      updateStats({ cam, aim, counts: c, s, burstsThing, ordnanceThing, fpsVal });

      cam.tideAge = s.game === 4 ? (s.status?.tide?.age ?? -1) : -1;
      const unit=sysu?.5:1;
      const viewMetres=sysu?metricCamera(cam):cam;
      const sunCenter = giant.g ? [giant.g.x*unit,21*unit,giant.g.z*unit] : [cam.at[0] + cam.forward[0] * 42, 0, cam.at[2] + cam.forward[2] * 42];
      if(giant.wide){
        sunCenter[0]-=Math.sin(giant.g.yaw)*rankCentre*unit;
        sunCenter[2]-=Math.cos(giant.g.yaw)*rankCentre*unit;
      }
      const gridHalfDepth=s.status?.colossus&&!s.zombies?(gridPlans[s.game]?.depth??0)*unit/2:0;
      cam.northShift=gridHalfDepth?gridHalfDepth+64:0;
      uploadCamera(device, res.buffers, cam, { right: cam.right, up: cam.up, forward: cam.forward, aperture: 0.02,
        sprayRows:flowThing?.flow?.front||0,rainRows:s.rainRows||0 }, { sunDir, center: sunCenter, radius: (giant.wide?215:105)*unit,onPacked });

      // Smooth rain puddle wetness ramp + collect up to 24 live dynamic lights
      const wetTarget = camState.storm ? 1.0 : 0.0;
      const wetRate = camState.storm ? 0.45 : 0.25;
      camState.rainWetness += (wetTarget - camState.rainWetness) * Math.min(1, rawDt * wetRate * 2.0);
      const activeLights = [];
      if(giant.glow>.02)activeLights.push({pos:[giant.g.x*unit,(Math.max(giant.g.y,giant.origin[1])+7)*unit,giant.g.z*unit],
        color:[1,.43,.12],radius:110*unit,intensity:giant.glow*(giant.first?3.78:14)});
      if (camState.flashlight) {
        activeLights.push({ pos: cam.at, radius: 58, color: [1.0, 0.96, 0.88], intensity: 6.5, dir: cam.forward, coneCos: 0.84 });
      }
      if (s.zombies && s.outbreak) {
        const pl = s.outbreak.players?.find(q => q.id === s.outbreak.localId);
        if (pl && pl.shotAt != null && (s.outbreak.time - pl.shotAt) >= 0 && (s.outbreak.time - pl.shotAt) < 0.09) {
          activeLights.push({ pos: [cam.at[0] + cam.forward[0] * 0.8, cam.at[1] - 0.1, cam.at[2] + cam.forward[2] * 0.8], radius: 22, color: [1.0, 0.72, 0.34], intensity: 6.5 });
        }
      }
      const fl = mod("bursts")?.buffers?.flashes;
      if (fl) {
        const flashCnt = Math.min(8, fl[0] | 0);
        for (let j = 0; j < flashCnt && activeLights.length < 16; j++) {
          const q = 4 + j * 8;
          const rad = fl[q + 3], pwr = fl[q + 4], cold = fl[q + 5] > 0.5;
          if (rad > 0.2 && pwr > 0.02) {
            activeLights.push({
              pos: [fl[q], fl[q + 1], fl[q + 2]],
              radius: Math.min(48, Math.max(12, rad * 3.0)),
              color: cold ? [0.55, 0.82, 1.0] : [1.0, 0.58, 0.18],
              intensity: Math.min(10.0, pwr * 2.2),
            });
          }
        }
        for (const b of [1792, 1800]) {
          if (activeLights.length >= 18) break;
          if (fl[b + 3] > 0.5 && fl[b + 4] > 0.05) {
            activeLights.push({
              pos: [fl[b], fl[b + 1], fl[b + 2]],
              radius: 28,
              color: [1.0, 0.48, 0.12],
              intensity: Math.min(7.5, fl[b + 4] * 1.8),
            });
          }
        }
      }
      const burners = s.status?.burners;
      if (burners?.length && activeLights.length < 18) {
        const tNow = globalThis.time.now;
        for (let i = 0; i < burners.length && activeLights.length < 18; i += 6) {
          const bx = burners[i], by = burners[i + 1], bz = burners[i + 2];
          if (!Number.isFinite(bx + by + bz)) continue;
          const dx = bx - cam.at[0], dy = by - cam.at[1], dz = bz - cam.at[2];
          if (dx * dx + dy * dy + dz * dz > 90 * 90) continue;
          activeLights.push({
            pos: [bx, by + 0.6, bz],
            radius: 22,
            color: [1.0, 0.48, 0.14],
            intensity: 3.6 + 0.8 * Math.sin(tNow * 17 + i),
          });
        }
      }
      if ((camState.nightBlend > 0.15 || camState.stormBlend > 0.3 || camState.sunTime > 0.78 || camState.sunTime < 0.18) && s.status?.road?.vehicles?.length) {
        const brakesMask = s.status.road.brakes || 0;
        const vehs = s.status.road.vehicles;
        for (let i = 0; i < vehs.length && activeLights.length < 23; i++) {
          const v = vehs[i];
          const hl = Math.hypot(v.dx || 0, v.dz || 0) || 1;
          const fx = (v.dx || 0) / hl, fz = (v.dz || 1) / hl;
          activeLights.push({ pos: [v.x + fx * 2.1, (v.y || 0.7) + 0.15, v.z + fz * 2.1], radius: 34, color: [1.0, 0.94, 0.82], intensity: 4.8, dir: [fx, -0.14, fz], coneCos: 0.72 });
          if (activeLights.length < 24 && (brakesMask & (1 << i))) {
            activeLights.push({ pos: [v.x - fx * 2.1, (v.y || 0.7) + 0.15, v.z - fz * 2.1], radius: 11, color: [1.0, 0.12, 0.08], intensity: 3.2 });
          }
        }
      }
      const fx=!s.zombies&&s.status?.colossusFX;
      const front=trackFront(giant,fx);
      const supply=circuits.update(gridPlans[s.game],s.status?.town,fx?.tick);
      const city=cityLighting(giant,fx,gridPlans[s.game],front,supply);
      uploadDynLights(device, res.buffers, {
        lights: activeLights,
        city,
        reflectionsOn: camState.reflections,
        dynLightsOn: camState.dynLights,
        wetness: camState.rainWetness,
      });

      // Amortized 1-face every 3 frames 256x256 cubemap update for live reflections
      const filtered=visibility&&s.status?.colossus&&!s.zombies;
      let cubePass = null;
      if (camState.reflections && (frameCount % 3 === 0) && cubeEnv && c.liveSolidRows > 0 && res.silverFaceViews) {
        cubeFaceIdx = (cubeFaceIdx + 1) % 6;
        uploadCubeFaceCamera(device, res.buffers, [cam.at[0], Math.max(2.5, cam.at[1]), cam.at[2]], cubeFaceIdx, cam);
        cubePass = {
          colorView: res.silverFaceViews[cubeFaceIdx],
          depthView: res.silverDepthView,
          drawCalls: [
            { pipeline: cubeEnv.skyPipe, bindGroups: [cubeEnv.bg], vertexCount: 4, instanceCount: 1 },
            filtered&&visibility.mirror?visibility.mirror.main:
              { pipeline: cubeEnv.cityPipe, bindGroups: [cubeEnv.bg], vertexCount: 4, instanceCount: c.liveSolidRows * 3 },
          ],
        };
      }

      const skinBlockCount = stageMod?.skinCounts?.()?.[0] || 0;
      const panels=filtered&&details&&skinBlockCount<=details.panels.cap?details.panels:null;
      const trees=filtered&&details&&c.liveGreenRows<=details.trees.cap?details.trees:null;
      const shadowDrawCalls = [];
      if (camState.shadows) {
        if (fixedShadowPipe && c.liveSolidRows > 0) shadowDrawCalls.push(filtered?visibility.fixed.sun:{ pipeline: fixedShadowPipe.pipeline, bindGroups: fixedShadowPipe.bindGroups, vertexCount: 4, instanceCount: c.liveSolidRows * 3 });
        if (movingShadowPipe && c.liveLooseRows > 0) shadowDrawCalls.push(filtered?visibility.moving.sun:{ pipeline: movingShadowPipe.pipeline, bindGroups: movingShadowPipe.bindGroups, vertexCount: 4, instanceCount: c.liveLooseRows * 3 });
        if (skinShadowPipe && skinBlockCount > 0) shadowDrawCalls.push(panels?.sun||{ pipeline: skinShadowPipe.pipeline, bindGroups: skinShadowPipe.bindGroups, vertexCount: 4, instanceCount: skinBlockCount * 32 });
      }
      const portalDrawCalls = [];
      const apMod = mod("aperture");
      if (portalFixedPipe && c.liveSolidRows > 0 && apMod?.apertures?.() > 0 && apMod?.buffers?.foldBasis) {
        const fb = apMod.buffers.foldBasis;
        uploadPortalCamera(device, res.buffers, {
          at: [fb[0], fb[1], fb[2]], right: [fb[4], fb[5], fb[6]], up: [fb[8], fb[9], fb[10]], forward: [fb[12], fb[13], fb[14]],
          fov: Math.min(2.4, Math.max(0.4, 2 * Math.atan(fb[3] || 1.0))), time: cam.time, nightfall: cam.nightfall, storm: cam.storm,
        });
        portalDrawCalls.push({ pipeline: portalFixedPipe.pipeline, bindGroups: portalFixedPipe.bindGroups, vertexCount: 4, instanceCount: c.liveSolidRows * 3 });
      }

      const drawCalls = [];
      const citySurface=filtered?surface:null;
      if (skyPipe) drawCalls.push({ pipeline: skyPipe.pipeline, bindGroups: skyPipe.bindGroups, vertexCount: 4, instanceCount: 1 });
      if(citySurface){
        citySurface.resize(canvas.width,canvas.height);
        drawCalls.push(citySurface.shade);
      }else{
        if (pipe("fixed") && c.liveSolidRows > 0) drawCalls.push(filtered?(earlyDepth?.fixed||visibility.fixed.main):{ pipeline: pipe("fixed").pipeline, bindGroups: pipe("fixed").bindGroups, vertexCount: 4, instanceCount: c.liveSolidRows * 3 });
        if (pipe("moving") && c.liveLooseRows > 0) drawCalls.push(filtered?(earlyDepth?.moving||visibility.moving.main):{ pipeline: pipe("moving").pipeline, bindGroups: pipe("moving").bindGroups, vertexCount: 4, instanceCount: c.liveLooseRows * 3 });
      }
      if (skinPipe && skinBlockCount > 0) drawCalls.push(panels?.main||{ pipeline: skinPipe.pipeline, bindGroups: skinPipe.bindGroups, vertexCount: 4, instanceCount: skinBlockCount * 32 });

      campusRenderer?.draw(s.status?.campus,viewMetres,giant,sunDir,camState.shadows,front,drawCalls,shadowDrawCalls);
      const hiddenIds = [];
      giantRenderer.draw(giant,sunDir,camState.shadows,drawCalls,shadowDrawCalls,city,viewMetres);
      peopleRenderer.draw(!s.zombies&&s.status?.streetPeople,s.game,viewMetres,sunDir,giant,
        camState.shadows,drawCalls,shadowDrawCalls,camState.paused?0:rawDt,city);
      if (camState.glbCars && glbRenderer && s.status?.road?.vehicles?.length) {
        const allModels = [...new Set([glbModels.custom, glbModels.ferrari, glbModels.porsche, glbModels.sport, glbModels.patrol, glbModels.truck, ...glbLibrary.values()])];
        glbRenderer.beginFrame(allModels);
        const brakesMask = s.status.road.brakes || 0;
        const isNight = camState.nightBlend > 0.35;
        const gOpts = {
          scale: garageCfg.tuning.scale || 1.0,
          yawOffsetRad: ((garageCfg.tuning.yawDeg || 0) * Math.PI) / 180,
          tint: hexToRgb(garageCfg.tuning.tint),
        };
        let glbShadowsCast = 0;
        s.status.road.vehicles.forEach((v, idx) => {
          if (v.dozer) return;
          // At giant eye height most cars cover only a few pixels. Keep
          // the native moving vehicle mesh (and shadow) beyond that range.
          if (giant.occupied() && Math.hypot(v.x-cam.at[0],(v.y||0)-cam.at[1],v.z-cam.at[2])>48) return;
          const nm = (v.name || "").toLowerCase();
          const slotKey = v.owner === s.owner ? "driven"
            : nm.includes("patrol") ? "patrol"
            : nm.includes("cab") ? "truck"
            : "sport";
          const assignedId = garageCfg.slots[slotKey];
          const m = glbLibrary.get(assignedId)
            || (slotKey === "patrol" ? glbModels.patrol : slotKey === "truck" ? glbModels.truck : glbModels.sport)
            || glbModels.sport || glbModels.patrol || glbModels.truck;
          if (!m) return;
          const hLen = Math.hypot(v.dx || 0, v.dz || 0);
          const heading = hLen > 0.05 ? Math.atan2(v.dx, v.dz) : 0;
          const pitch = Math.asin(Math.max(-0.5, Math.min(0.5, v.dy || 0)));
          const groundY = Math.max(0.02, (v.y || 0.7) - (v.halfH || 0.72));
          const distSq = (v.x - cam.at[0]) ** 2 + (v.z - cam.at[2]) ** 2;
          const castGlbShadow = camState.shadows && distSq < 55 * 55 && glbShadowsCast < 3;
          if (castGlbShadow) glbShadowsCast++;
          const drawn = glbRenderer.emitDrawCalls(
            m, [v.x, groundY, v.z], heading, pitch, drawCalls,
            castGlbShadow ? shadowDrawCalls : null,
            { night: isNight, braking: !!(brakesMask & (1 << idx)) },
            gOpts
          );
          if (drawn && v.id) hiddenIds.push(v.id);
        });
      }
      uploadHiddenBodies(device, res.buffers, hiddenIds);

      if (pipe("fronds") && c.liveGreenRows > 0) drawCalls.push(trees?.main||{ pipeline: pipe("fronds").pipeline, bindGroups: pipe("fronds").bindGroups, vertexCount: 4, instanceCount: 10*Math.min(c.liveGreenRows,res.buffers.byName.get('cityFxGreen').size/16) });
      const expanded=s.status?.colossus?.grainLayout===2&&!s.zombies;
      const rubblePass=expanded&&rubble.stage(stageMod.grainRows(),stageMod.bedCount(),giant,sunDir,camState.shadows,city,drawCalls);
      if(!expanded){
        if (pipe("scree") && c.liveBankRows > 0) drawCalls.push({ pipeline: pipe("scree").pipeline, bindGroups: pipe("scree").bindGroups, vertexCount: 33, instanceCount: Math.min(c.liveBankRows, 65000) });
        if (gravelPipe && c.liveGranuleRows > 0) drawCalls.push({ pipeline: gravelPipe.pipeline, bindGroups: gravelPipe.bindGroups, vertexCount: 29, instanceCount: Math.min(c.liveGranuleRows, 32768) });
      }
      if (pipe("cord") && cordThing?.cord?.count > 0) drawCalls.push({ pipeline: pipe("cord").pipeline, bindGroups: pipe("cord").bindGroups, vertexCount: 48, instanceCount: cordThing.cord.count });
      if (pipe("colony") && colonyThing?.colony?.count > 0) drawCalls.push({ pipeline: pipe("colony").pipeline, bindGroups: pipe("colony").bindGroups, vertexCount: 1488, instanceCount: colonyThing.colony.count });
      if (pipe("crowd") && crowdThing?.crowd?.full > 0) drawCalls.push({ pipeline: pipe("crowd").pipeline, bindGroups: pipe("crowd").bindGroups, vertexCount: 9560, instanceCount: crowdThing.crowd.full });
      if (pipe("company")) {
        for (const ce of (entitiesByComp.get("company") || [])) {
          if (ce?.company?.out > 0) drawCalls.push({ pipeline: pipe("company").pipeline, bindGroups: pipe("company").bindGroups, vertexCount: 1852, instanceCount: ce.company.out });
        }
      }

      zombiesCtrl.emitZombiesDrawCalls(drawCalls);
      sceneryCtrl.emitSceneryDrawCalls(s.game, sysu?null:pipe("seaway"), drawCalls,gridHalfDepth>0);

      if (!sysu && waterPipe && (gridHalfDepth || s.game === 4 || s.game === 5 || s.game === 102)) {
        const isMiami = s.game === 102, isShip = s.game === 5;
        const floodRise = (s.game === 4 && s.status?.tide?.age > 0) ? Math.min(8.5, s.status.tide.age * 0.4) : 0;
        const level = isShip ? 0.0 : isMiami ? -0.35 : (-1.2 + floodRise);
        const deep = isMiami ? [0.02, 0.24, 0.34, 1] : isShip ? [0.02, 0.09, 0.18, 1] : [0.04, 0.16, 0.24, 1];
        if(gridHalfDepth)deep[3]=gridPlans[s.game].width*unit/2;
        device.queue.writeBuffer(res.buffers.water, 0, new Float32Array([level, isShip ? 0.42 : isMiami ? 0.22 : 0.14, isMiami ? 1.0 : 0.2, gridHalfDepth, ...deep,...waterPulse(s.status?.colossus,level,front?.radius)]).buffer);
        drawCalls.push({ pipeline: waterPipe.pipeline, bindGroups: waterPipe.bindGroups, vertexCount: 4, instanceCount: 1 });
      }
      if (pipe("panes") && c.syncedPaneRows > 0) drawCalls.push({ pipeline: pipe("panes").pipeline, bindGroups: pipe("panes").bindGroups, vertexCount: 4, instanceCount: Math.min(c.syncedPaneRows * 3, 399000) });
      if (pipe("ordnance") && ordnanceThing?.ordnance?.count > 0) drawCalls.push({ pipeline: pipe("ordnance").pipeline, bindGroups: pipe("ordnance").bindGroups, vertexCount: mod("ordnance")?.vertexCount || 256, instanceCount: ordnanceThing.ordnance.count });
      if (pipe("rotor") && rotorThing?.rotor?.count > 0) drawCalls.push({ pipeline: pipe("rotor").pipeline, bindGroups: pipe("rotor").bindGroups, vertexCount: 6, instanceCount: rotorThing.rotor.count });
      if (pipe("warning") && warningThing?.warning?.count > 0) drawCalls.push({ pipeline: pipe("warning").pipeline, bindGroups: pipe("warning").bindGroups, vertexCount: 4, instanceCount: warningThing.warning.count });
      if (pipe("flow") && flowThing?.flow?.count > 0) drawCalls.push({ pipeline: pipe("flow").pipeline, bindGroups: pipe("flow").bindGroups, vertexCount: 4, instanceCount: waterDrawCount(flowThing.flow,s.rainRows) });
      if (pipe("aperture") && apertureThing?.aperture?.count > 0) drawCalls.push({ pipeline: pipe("aperture").pipeline, bindGroups: pipe("aperture").bindGroups, vertexCount: 6, instanceCount: apertureThing.aperture.count });
      if (pipe("survey") && surveyThing?.survey?.count > 0) drawCalls.push({ pipeline: pipe("survey").pipeline, bindGroups: pipe("survey").bindGroups, vertexCount: 18, instanceCount: surveyThing.survey.count });
      if (pipe("bursts") && burstsThing?.bursts?.count > 0) drawCalls.push({ pipeline: pipe("bursts").pipeline, bindGroups: pipe("bursts").bindGroups, vertexCount: 6, instanceCount: burstsThing.bursts.count });

      if (!giant.occupied() && !document.body.classList.contains('bare-hands')) {
      if (!s.zombies && pipe("launcher") && launcherMesh?.vertexCount > 0 && s.tool === 0) drawCalls.push({ pipeline: pipe("launcher").pipeline, bindGroups: pipe("launcher").bindGroups, vertexBuffers: launcherMesh.vertexBuffers, vertexCount: launcherMesh.vertexCount, instanceCount: 1 });
      if (pipe("vector") && vectorMesh?.vertexCount > 0 && (s.tool === 1 || s.tool === 2 || s.tool === 11 || s.tool === 12)) drawCalls.push({ pipeline: pipe("vector").pipeline, bindGroups: pipe("vector").bindGroups, vertexBuffers: vectorMesh.vertexBuffers, vertexCount: vectorMesh.vertexCount, instanceCount: 1 });
      if (pipe("winch") && winchMesh?.vertexCount > 0 && s.tool === 10) drawCalls.push({ pipeline: pipe("winch").pipeline, bindGroups: pipe("winch").bindGroups, vertexBuffers: winchMesh.vertexBuffers, vertexCount: winchMesh.vertexCount, instanceCount: 1 });

      }
      drawWave(giant,viewMetres,drawCalls,fx,front);
      plume.draw(giant,viewMetres,sunDir,drawCalls,fx);
      drawInfo.drawCalls = drawCalls.length;
      uploadPostParams(device, postState, {
        bloom: camState.bloom ? 1.0 : 0.0,
        vignette: 1.0,
        hurt: zombiesCtrl.getHurtIntensity(),
        time: globalThis.time.now,
        width: canvas.width,
        height: canvas.height,
        night: nb,
      });
      renderFrame({
        device, context: ctx, depthView, cubePass, surface:citySurface||(filtered?earlyDepth:null),
        prepareSpans:filtered||rubblePass?(encoder=>{
          if(filtered){
            visibility.prepare(encoder,c,camState.shadows,cubePass);
            details?.prepare(encoder,skinBlockCount,c.liveGreenRows,camState.shadows);
          }
          if(rubblePass)rubble.prepare(encoder);
        }):null,
        shadowDepthView: camState.shadows ? res.shadowDepthView : null, shadowDrawCalls,
        portalColorView: portalDrawCalls.length ? res.portalColorView : null,
        portalDepthView: portalDrawCalls.length ? res.portalDepthView : null,
        portalDrawCalls,
        sceneColorView: sceneTarget?.view,
        postPass: postState,
        drawCalls,
        clearColor: { r: 0.45 * (1 - nb) + 0.04 * nb, g: 0.62 * (1 - nb) + 0.07 * nb, b: 0.82 * (1 - nb) + 0.13 * nb, a: 1 },
      });
      frameInfo.frame=frameCount;
      if(firstPaint&&s.ready&&c.liveSolidRows>0){
        firstPaint=false;
        if(!sceneStatus.hasAttribute("data-error"))sceneStatus.hidden=true;
      }
      frameInfo.indirect=!!filtered;
      frameInfo.deferred=!!citySurface;
      frameInfo.depthFirst=!!(filtered&&earlyDepth);
      frameInfo.filteredDetails=!!(panels&&trees);
      frameInfo.glow=!!(citySurface&&postState?.glowing&&postState?.glow);
      // Bound command queue depth. Keep one frame ready for the GPU but
      // avoid several frames of stale camera motion during a big collapse.
      const previous=precedingFrame;
      precedingFrame=filtered?device.queue.onSubmittedWorkDone().catch(()=>{}):null;
      if(previous&&precedingFrame)previous.then(()=>requestAnimationFrame(tick));
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  renderInspector(report, host, scheduler, { gpuName, frame, shaders, drawInfo, compileReport });
  say("done");
}

boot().catch(e => {
  const msg="FATAL "+e.message;
  displayFailure("无法启动 3D 画面",e.message);
  el("log").textContent+="\n"+msg;el("toast").textContent=msg;el("toast").classList.add("show");
  console.error(e);
});
