# Aftershock Source (`aftershock-src/`)

This folder contains the standalone **Aftershock** source code (simulation workers, procedural geometry generators, physics, audio, shaders, maps, and Outbreak/Zombies mode), kept cleanly separated from the custom offline WebGPU runtime in `../runtime/`.

- Only minimal compatibility modification in `aftershock-src/`: `solid/part.js` (`Stock.close()` uses `.subarray()` when slack <= 65,536 bytes to avoid unnecessary peak ArrayBuffer allocations).
- All engine shims, WebGPU pipeline composition, HD GLB car rendering, post-processing, and HUD live in `../runtime/`.
