# Aftershock Offline Runtime (`runtime/`)

Custom zero-dependency WebGPU runtime and browser harness for `../aftershock-src/`.

- **Entry point:** `main.js` (orchestrates `src/store.mjs`, `src/camera.mjs`, `src/weapons.mjs`, `src/scenery.mjs`, `src/zombies.mjs`, `src/hud.mjs`)
- **Rendering:** `render.mjs`, `prelude.wgsl`, `draw.mjs`, `glb.mjs`
- **Windows:** Extract all files and run `Aftershock.exe` in the game root. No Node.js installation is needed.
- **Optional development server:** `node runtime/server.mjs` -> `http://127.0.0.1:8736/runtime/index.html`
- **Tests:** `node runtime/test.mjs` (syntax, 53 core + 4 Zombies WGSL shaders, GLB car models)

See [../README.md](../README.md) and [../HOW_IT_WORKS.md](../HOW_IT_WORKS.md) for full details.
