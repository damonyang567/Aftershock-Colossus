# Aftershock Offline — Automation Roadmap

This file is the living backlog for the **Aftershock Continual Graphics & Stability Updater** automation.

## Scope & Rules
- **Focus Areas**:
  1. **Visuals, Lighting, Reflections & Shaders** (PBR, shadows, weather, atmosphere, water, post-processing)
  2. **Performance, Stability & Bug Fixes** (FPS, memory, WebGPU hardening, `NaN`/crash guards)
- **Boundaries**:
  - Keep `aftershock-src/` untouched; implement all improvements in `runtime/`.
  - Complete **1 focused, high-impact item per run**.
  - Never commit or push unless `runtime/test.mjs` passes with `0` failures AND a 1-screenshot live WebGPU browser check passes with `0` GPU/console/404 errors.
  - Check off the completed item below (`- [x]`) and append a row to `## Automation Run Log`.

## Prioritized Backlog
- [x] **Sky & Golden Hour Horizon Scattering**: Add warm Rayleigh/Mie sunset horizon gradient + low-sun atmospheric glow in `createSkyPipeline` (`runtime/draw.mjs`) synced to `cityFxSun.y`, matching the golden-hour sunlight on buildings.
- [x] **Contact Shadows / Ground Ambient Occlusion**: Add subtle height-based contact darkening near ground level (`y < 0.35`) and building-street creases in `runtime/render.mjs` and `runtime/draw.mjs` (`skin.pbr`) so walls, curbs, and debris feel deeply grounded.
- [x] **PBR Wet Asphalt & Puddle Reflections in Storm**: Upgrade storm puddles in `runtime/render.mjs` and `runtime/draw.mjs` (`skin.pbr`) with rain-ripple normal perturbation animated by `camera.time` so wet streets shimmer dynamically during storms.
- [x] **Screen-Space / Distance Fog Height Falloff**: Upgrade linear exponential fog in `runtime/render.mjs`, `runtime/draw.mjs` (`skin.pbr`, `water`), and `runtime/glb.mjs` to height-attenuated atmospheric haze (thicker near street level, crisper upper skyline, tinted toward the sun direction).
- [x] **Bloom Threshold & Soft-Knee Tuning**: Refine `brightKnee` in `createPostPipeline` (`runtime/draw.mjs`) with a smooth quadratic soft knee and separate emissive/headlight/fire glow preservation so bright daytime skies don't wash out while night headlights, neon signs, and explosions pop.
- [ ] **Rocket & Explosion Dynamic Lighting Polish**: Parse `mod("ordnance")?.buffers?.armedFlight` in `runtime/main.js` (after checking its exact stride in `aftershock-src/ordnance.js`) to emit live orange exhaust point lights for flying rockets so projectiles illuminate walls and streets as they fly.
- [ ] **Shadow Cascade / Distance Fade Polish**: Smoothly fade shadow map edges near the 105m ortho frustum boundary in `sunlit()` (`runtime/prelude.wgsl`) and `skinSunlit()` (`runtime/draw.mjs`) so there is never a hard shadow cutoff line in the distance.
- [ ] **Cubemap Reflection Quality & Night Sky Sync**: Sync `createCubeEnvPipelines` (`runtime/draw.mjs`) sky shader with `nightfall()`, `storm`, and `sunDir` so Ferrari/Porsche/glass reflections match Golden Hour, Storm, and Night skies accurately.
- [ ] **GPU Memory & Draw-Call Profiling Guard**: Add a lightweight frame-budget guard in `runtime/main.js` that tracks `liveSolidRows`, `liveLooseRows`, `skinBlockCount`, and active GLB draw calls, and skips redundant zero-count passes cleanly.
- [ ] **Post-Process Color Grading & Exposure Balance**: Add subtle automatic Day/Night exposure curve and gentle shadow-lift / highlight-rolloff in `fs_post` (`runtime/draw.mjs`) so Night scenes remain readable without crushing detail.
- [ ] **Water Shore Foam & Caustics Polish**: Enhance `createWaterPipeline` (`runtime/draw.mjs`) with subtle depth/time-animated wave sparkle, night moonlight specular path, and storm choppiness scaling.
- [ ] **WebGPU Resilience & Shader Regression Coverage**: Expand `runtime/test.mjs` to validate WGSL reserved-word absence across all inline shaders in `draw.mjs` and `glb.mjs` (catching issues like `meta` before browser runtime).

## Automation Run Log
| Date | Item | Commit | Tests | Browser Check |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | Sky & Golden Hour Horizon Scattering | pending | 41 passed, 0 failed | 0 GPU/404 errors (60 FPS) |
| 2026-12-17 | Contact Shadows / Ground Ambient Occlusion | feat(auto): add ground contact AO in render.mjs and skin.pbr | 41 passed, 0 failed | 0 GPU/console errors, 0 runtime 404s (101 FPS) |
| 2026-12-17 | PBR Wet Asphalt & Puddle Reflections in Storm | feat(auto): add animated storm puddle ripples and headless WebGPU verifier | 42 passed, 0 failed | 0 GPU/console/404 errors via headless CDP storm check (97 FPS) |
| 2026-12-17 | Screen-Space / Distance Fog Height Falloff | feat(auto): add height-attenuated sun-tinted atmospheric fog | 43 passed, 0 failed | 0 GPU/console/404 errors via headless CDP day (180 FPS) & storm (173 FPS) checks |
| 2026-12-19 | Bloom Threshold & Soft-Knee Tuning | feat(auto): tune quadratic soft-knee bloom and preserve HDR emissives | 44 passed, 0 failed | 0 GPU/console/page/HTTP errors via headless CDP day check (60 FPS) |
