# How Aftershock Offline Works

This document explains the architecture of **Aftershock Offline**: how the standalone game source (`aftershock-src/`) connects to the custom local WebGPU engine (`runtime/`), how shaders and GPU buffers are wired without a cloud bundler, and how the rendering, vehicle, and Zombies survival pipelines work.

---

## 1. Repository Layout

```text
aftershock/
├── aftershock-src/          # Standalone Aftershock source code (1,200+ modules, maps, workers, shaders, audio)
│   ├── world.yml            # Boot manifest listing all engine tools & frame pass dependencies
│   ├── stage.js / kiln.js   # City & physics simulation + Web Worker orchestration
│   ├── outbreak/            # Zombies / Outbreak survival mode, AI, weapons, hounds, HUD prompts
│   └── ...
├── runtime/                 # Custom offline WebGPU runtime & browser harness
│   ├── index.html           # Canvas, HUD, Zombies overlays (#worldSigns, #hitmarker, #zombiePrompt, #zombieOverrun)
│   ├── main.js              # Boot & 60 FPS frame-loop orchestrator (~280 lines)
│   ├── server.mjs           # Local HTTP server with .glb MIME + caching
│   ├── loader.mjs           # world.yml parser & dependency-ordered ES module loader
│   ├── gpu.mjs              # Host GPU metadata allocator & table/buffer registry
│   ├── scheduler.mjs        # Frame pass dependency scheduler
│   ├── render.mjs           # WGSL shader composer (injects VertexInput, MainOut, prelude)
│   ├── prelude.wgsl         # Engine-side WGSL structs, bindings, PBR, shadows, skyline, haze
│   ├── draw.mjs             # Static binding tracer, 512x512 mip PBR, HDR scene target, post-processing
│   ├── glb.mjs              # Zero-dependency glTF 2.0 .glb binary parser & PBR car renderer
│   ├── test.mjs             # Automated Node regression suite (syntax, 53+4 shaders, 3 GLBs)
│   ├── models/              # Bundled HD .glb car models (car_concept, ground_vehicle, milk_truck)
│   └── src/
│       ├── store.mjs        # Spawn global shims (spawn/having/changed/on) & GPU buffer write streaming
│       ├── camera.mjs       # Map views, landmarks, fly/walk/vehicle movement & raycast
│       ├── weapons.mjs      # 13 sandbox tools, 6 launcher variants, 8 build materials
│       ├── scenery.mjs      # seaway terrain/harbor & map-specific scenery pipelines
│       ├── zombies.mjs      # Outbreak actors, canine hounds, radar, 3D signs, [E] prompts, Overrun UI
│       ├── story.mjs        # Dead Air Story/Heist Campaign (96 missions, 3D beacon, timers/stars)
│       ├── garage.mjs       # IndexedDB custom .glb car store + slot assignments & scale/yaw/tint
│       ├── gamepad.mjs      # Standard Xbox/PlayStation Gamepad controller polling
│       ├── settings.mjs     # localStorage settings (FOV/sens/toggles) & per-map Zombies leaderboard
│       └── hud.mjs          # Single-row HUD, Actions dropdown, ESC Pause/Settings/Campaign/Garage modal
├── README.md                # Quick-start guide, controls, and version overview (v1.0.0 & v2.0.0)
└── HOW_IT_WORKS.md          # This technical architecture guide
```

---

## 2. Bootstrapping `aftershock-src/` Offline

In the original online environment, Aftershock modules were bundled with shared globals (`spawn`, `having`, `changed`, `destroy`, `on`, `gpu`, `time`, `room`, `me`, `mainCamera`). To run `aftershock-src/` completely unmodified offline:

1. **Worker Path Shim (`runtime/src/store.mjs`):**
   - Wraps `globalThis.Worker` so relative worker URLs (`"kiln.js"`, `"polish.js"`, `"tables.js"`, `"kilns/..."`, `"zombieStrings.js"`) resolve into `../aftershock-src/` as ES module workers.
2. **Entity Store & Spawn Globals (`runtime/src/store.mjs`):**
   - `spawn(spec)` registers entities into component sets (`entitiesByComp`) and change queues (`changedByComp`), returning a Proxy that wraps `at` (`[space, x, y, z]`) and `rotation` (`[x, y, z]`) so both tuple indexing and `.x/.y/.z` access work.
   - `on("frame", fn)` registers per-frame callbacks (used by modules such as `outbreak/combat/knifeHand.js`), pumped every tick via `fireFrameHooks(dt)`.
3. **Zero-Copy GPU Write Streaming (`performGpuWrite`):**
   - `globalThis.gpu.writeBuffer` is hooked *before* `loadWorld()` runs. Any early worker buffer writes before shader pipelines finish compiling are queued in `earlyWrites` and replayed once `mapModuleBuffers()` links every module's exported TypedArrays to WebGPU `GPUBuffer`s.
   - Tracks live row counts (`cityFxSolids`, `cityFxLoose`, `cityFxGreen`, `cityFxPanes`, `cityFxBank`, `cityFxGranules`) so the renderer draws exact active instance counts.

---

## 3. Shader Composition & Static Binding Tracing

Aftershock's tools export raw WGSL snippets (`fn vertex`, `fn fragment`) without declaring engine uniforms or storage buffers.

1. **`runtime/render.mjs` (`compose`):**
   - Prepends `runtime/prelude.wgsl` (~920 lines of shared `Camera`, `HostLens`, span decoders, `solidFace`/`standingFace`, shadow sampling, `highriseFrom`, `aerial`).
   - Synthesizes `VertexInput`, `MainOut_<fn>` (preserving `@interpolate(flat)` / `@interpolate(linear)`), and `@vertex` / `@fragment` entry points.
2. **`runtime/draw.mjs` (`findUsedBindings`):**
   - Performs a BFS call-graph trace starting from each pipeline's entry points to discover **only** the `@group/@binding` globals actually referenced by that shader.
   - Builds an exact explicit `GPUPipelineLayout` and `GPUBindGroup`s—preventing WebGPU's per-stage storage buffer limit from being exceeded.

---

## 4. WebGPU Frame Graph

```text
1. Shadow Pass (2048x2048 depth24plus, PCF)
   └── fixed (standing city) + moving (debris & vehicles) + HD GLB cars

2. Portal Pass (512x512 rgba16float -> foldView)
   └── Live view through linked aperture.js portals

3. HDR Scene Pass (rgba16float + depth24plus)
   ├── Procedural Rayleigh/Mie Sky Dome + FBM Clouds + Stars/Moon + Lightning
   ├── Standing City (fixed) + Collapsing Debris & Traffic (moving, with hiddenBodies suppression)
   ├── HD GLB PBR Cars (car_concept, ground_vehicle, milk_truck, or custom dropped .glb)
   ├── Foliage (fronds), Scree, Spinning Gravel Chips, Map Water, Shatterable Glass (panes)
   ├── Scenery (seaway harbors/islands, Riptide falls/mist/gulls, Capsize 475k-tri Odyssey hull)
   ├── Zombies Mode (3D skeletal actors, 3D canine hounds, bullet tracers, 3D firearm viewmodel)
   └── Explosions/Fireballs (bursts), Rockets (ordnance), Portals (aperture), Held Tools

4. Fullscreen Post-Processing Pass (rgba16float -> swapchain)
   └── 13-tap dual-radius HDR Bloom -> Soft Highlight Roll-off -> Vignette -> Zombies Hurt Wash
```

### Key Rendering Details
- **No Double Gamma:** Existing scene shaders already output sRGB-encoded values while HDR emissives (explosions, neon, headlights, taillights, hound eyes) exceed `1.0` in `rgba16float`. The post-processing shader applies bloom and soft highlight roll-off without re-applying `pow(..., 1/2.2)`.
- **512x512x8 Mipmapped PBR Atlases:** `populatePbrAtlases` generates 8 seamless procedural material layers (concrete, brick, granite, asphalt, brushed steel, stucco, wood, rubble) with a full 10-level mip chain (`512 -> 1`) and `8x` anisotropic filtering (`repeatSampler`).
- **Meridian Skyline & Distance Haze:** `highriseFrom()` in `prelude.wgsl` shades high-rise curtain walls with sky reflections, Fresnel sheen, and clustered lit office windows at night; `aerial()` applies exponential atmospheric haze.

---

## 5. HD GLB Car Integration & Voxel Suppression

1. **Parsing (`runtime/glb.mjs`):** `parseGLB()` decodes standard uncompressed glTF 2.0 `.glb` binaries (node hierarchy, TRS/matrix transforms, `POSITION`/`NORMAL`/`TEXCOORD_0`, `u16`/`u32` indices, embedded PNG/JPEG/WebP baseColor textures, PBR metallic/roughness/emissive), auto-centers XZ, grounds `minY = 0`, and scales length to real-world vehicle dimensions (~4.6–5.0 m).
2. **Clean Replacement (`hiddenBodies`):** When `HD Cars` is active, `main.js` uploads the active vehicle rigid-body IDs (`v.id`) to `@group(0) @binding(4) hiddenBodies`. `solidFace()` in `prelude.wgsl` discards vertices belonging to those IDs across both `movingPipe` and `movingShadowPipe`, eliminating voxel-over-GLB z-fighting while leaving bulldozers and collapsing building debris untouched.
3. **Shadows & Dynamic Lamps:** `glb.mjs` renders GLB cars into the 2048x2048 sun shadow map and adds HDR headlights (`+Z` at night) and brake/taillights (`-Z` when braking or at night).

---

## 6. Zombies / Outbreak Survival Mode

Available on **Meridian**, **Capsize**, and **Sweet Hollow** (via the `Sandbox / Zombies` button or `?map=2&zombies=1`):
- **Simulation:** `outbreak/inside.js` (`playSurvival`) manages waves, pathfinding, weapon tiers, wall-buys, power switches, and drops.
- **3D Rendering:** `outbreak/actors.js` (36 skeletal zombie slots), `outbreak/visual/canine.js` (3D zombie hounds), `outbreak/combat/view.js` (first-person firearm), and `outbreak/combat/trails.js` (bullet tracers).
- **HUD & Feedback (`runtime/src/zombies.mjs`):**
  - `#worldSigns`: projects live 3D `text` entities spawned by `outbreak/visual/station.js` onto screen space.
  - `#zombiePrompt`: displays contextual `[E]` prompts with point cost & affordability when near wall-buys, power switches, supply crates, Gale Post, or Vesper.
  - `#hitmarker` + GPU hurt wash + `#zombieOverrun` game-over summary modal.

---

## 7. Testing & Versions

- **Automated Regression Suite (`runtime/test.mjs`):**
  ```powershell
  node runtime/test.mjs
  ```
  Verifies ES module syntax, `world.yml` loading, composition of all 53 core + 4 Zombies WGSL shaders, and parsing of all `.glb` car models.
- **Versions:**
  - **`v1.0.0`** (tag `v1.0.0`, branch `v1`): Initial working offline WebGPU build.
  - **`v2.0.0`** (tag `v2.0.0`): Modular `runtime/src/` architecture, `test.mjs`, voxel-car suppression under GLB cars, GLB shadows & headlights, HDR bloom post-processing, `512x512` mipmapped PBR, Meridian skyline lighting, and complete Zombies UX.
  - **`v3.0.0`** (tag `v3.0.0`): Single-row HUD + `Actions ▾` dropdown, `ESC` Pause/Settings/Controls/Records modal (`runtime/src/settings.mjs`), live heading-up circular **Zombies Radar**, safe `#worldSigns` clamping, and per-map Zombies High-Score Leaderboard.
  - **`v4.0.0`** (tag `v4.0.0`): Amortized 1-face/frame `256×256×6` `rgba16float` cubemap reflection pass (`silverFace`), unified 24-light `dynLights` uniform (Flashlight `[L]`, muzzle flashes, `bursts.js` explosions, car headlights & taillights), Storm rain-wet reflective puddles, upgraded ocean water (`createWaterPipeline`), and responsive HUD polish.
  - **`v5.0.0`** (tag `v5.0.0`, branch `main`): Dead Air Story/Heist Campaign (`story.mjs`: 96 missions + Daily Challenge), HD GLB Garage (`garage.mjs` IndexedDB + real-time tuning) + Sweet Hollow traffic, Xbox/PS Gamepad (`gamepad.mjs`), `--lan` Tailscale server, and `Play Aftershock.bat`.
