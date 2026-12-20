# Aftershock · 60 米巨人版

[**下载完整游戏 ZIP**](https://github.com/damonyang567/Aftershock-Colossus/archive/refs/heads/main.zip) · [玩法与操作](GAMEPLAY.md) · [校园建筑资料](runtime/campus/SOURCES.md) · [行人系统](runtime/PEDESTRIANS.md) · [许可与署名](LICENSE.md)

在中山大学南校园、Meridian 或 Twin Spires 体验巨人变身。按 **I** 引爆冲击波，约 9 秒后可以控制巨人，再按 **G** 召唤 5 排共 50 名巨人。用 **Page Down** 看全队，或按 **C** 切到第一人称。

## Windows 10 / 11 免安装版

1. [**下载完整游戏 ZIP**](https://github.com/damonyang567/Aftershock-Colossus/archive/refs/heads/main.zip)，或在本页选择 **Code → Download ZIP**。
2. 右键 ZIP 选 **全部解压**，打开 `Aftershock-Colossus-main` 文件夹。请将启动器和两个游戏目录保留在一起。
3. 双击 **`Aftershock.exe`**。浏览器会自动进入中山大学南校园。游玩时保留启动器窗口，可最小化。结束时关掉游戏标签页和启动器。

**首次启动也能离线玩。** 包内已有启动器、地图、模型和配乐。无需安装 Node.js、Git 或其他游戏运行包。请使用支持 WebGPU 且开启硬件加速的新版 Chrome 或 Edge。

- **其他入口**　`Play.bat` 同样进入南校园，`Play Meridian.bat` 进入 Meridian。它们使用同一个免安装启动器。
- **没有自动打开网页**　点「打开游戏」，或点「复制网址」后粘贴到 Chrome 或 Edge。请使用启动器显示的实际网址，直接打开 HTML 无法加载全部资源。
- **文件不全**　重新全部解压。只从 ZIP 内拖出单个 EXE 或批处理文件无法运行游戏。
- **系统安全提示**　启动器由本仓库的[公开源码](launcher/README.md)编译，未使用商业代码签名证书。请从本仓库获取完整 ZIP，遵守电脑的安全策略。

| 按键 | 操作 |
| --- | --- |
| WASD / 鼠标 | 移动、转向 |
| I / Shift + I | 全景或第一人称核爆变身。再次按 I 恢复人形 |
| F4 | 南校园无爆变身，保留周围建筑 |
| G / Page Down | 召唤或收回 50 名巨人 / 切换全队视角 |
| Shift / 空格 | 冲锋 / 重踩 |
| C / Home | 切换第一、第三人称 / 恢复跟随 |
| F2 / F3 | 九区地图 / 校园导览和建筑搜索 |
| X / Esc | 重置地图 / 暂停和设置 |

本作是非官方游戏改编，校园场景为游戏化近似。变身包含强光与爆炸声。音乐和动作音量可在 **Esc → Settings** 分别调整。

## Quick start

[Download the complete ZIP](https://github.com/damonyang567/Aftershock-Colossus/archive/refs/heads/main.zip), extract all files and double-click **Aftershock.exe** on Windows 10 or 11. It opens the South Campus in a browser. The first launch works offline and needs no Node.js installation. Keep the launcher open or minimized while playing. Use a WebGPU-capable Chrome or Edge with hardware acceleration enabled.

On other platforms with WebGPU support, the optional [Node.js LTS](https://nodejs.org/en/download) server remains available. From the extracted folder, run the following command and append `?map=103` to the URL it prints for the South Campus.

```sh
node runtime/server.mjs
```

Press **I** to transform, **G** to summon 50 giants, **Page Down** for the formation camera, **C** to switch views and **Space** to stomp. Use **F4** on campus to transform without the blast. Press **X** to reset.

## 许可与来源

本仓库基于 [Aftershock Offline](https://github.com/waylonthomas-creator/Aftershock-Offline/tree/a8a7194cf51246bc1d1ef95c8c7834f9d4b0e514)。巨人版原创新增代码采用 MIT 许可，原作、模型、配乐及第三方素材的权利另计。详见[许可与署名](LICENSE.md)。校园周边部分数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

## 校园玩法

从怀士堂前的草坪出发。按 **F3** 选择 36 个导览地点，或输入楼号、名称查找建筑。人形时打开 **F2** 地图，按住 **Shift** 点击校内建筑就能前往楼外。按 **Shift + I** 看第一人称变身，单按 **I** 保留全景镜头。蓄力、爆炸和变身后均可按 **C** 切换。

人形时按 **F3** 搜楼号，点「进入室内」和楼层，再点楼名。用 **[** 和 **]** 换层，也可以自己走楼梯。试试[第一教学楼](http://127.0.0.1:8736/runtime/index.html?map=103&inside=348)、[图书馆二楼](http://127.0.0.1:8736/runtime/index.html?map=103&inside=335&floor=2)、[宿舍](http://127.0.0.1:8736/runtime/index.html?map=103&inside=103)或[看中轴线孙中山先生铜像](http://127.0.0.1:8736/runtime/index.html?map=103&front=YXB)。室内按建筑用途设计，布局为游戏推估。

在南校园按 **F4** 或点「无爆变身」可以直接试撞完整建筑。按住 **Shift + W** 冲向怀士堂，或从[103 栋前](http://127.0.0.1:8736/runtime/index.html?map=103&front=103&v=collapse)观察外墙开洞、楼板坠落和楼层倾倒。按 **空格** 可重踩瓦砾。按 **X** 重置本局。

三张巨人地图各有 9 个连续区域。南校园为 896 × 1,440 米，Meridian 为 492 × 795 米，Twin Spires 为 384 × 384 米。变身冲击半径从 120 米增至 1,080 米。人形下按 **F** 飞到外圈，再按 **F** 就地降落，按 **I** 可从该处引爆。右上角显示当前位置、冲击波和各区损失。

## Aftershock Offline · Technical overview

A fully offline WebGPU build of **Aftershock**, featuring all 6 maps, 13 demolition/build tools + 6 launcher variants, flyable Rescue 41 helicopter, drivable vehicles & live traffic, HD `.glb` PBR car models, HDR bloom post-processing, `512x512` mipmapped procedural PBR, and full **Zombies / Outbreak** survival mode.

> **Architecture & Technical Deep-Dive:** See [HOW_IT_WORKS.md](./HOW_IT_WORKS.md) for a complete explanation of how `aftershock-src/` and `runtime/` work together.

---

## Folder Structure

- **[`aftershock-src/`](./aftershock-src/)** — **Standalone Aftershock source code** (simulation workers, procedural maps, physics, WGSL shaders, audio, and Zombies mode), kept separate from the offline WebGPU harness.
- **[`runtime/`](./runtime/)** — WebGPU rendering, gameplay, automated tests and the optional Node.js server.
- **[`launcher/`](./launcher/)** — Windows launcher source, build instructions and file index generator. Windows players can use the included `Aftershock.exe` directly.

---

## Developer commands

1. Windows players can start Meridian with [`Play Meridian.bat`](./Play%20Meridian.bat). Developers with Node.js can use `node runtime/server.mjs` from the game directory.
2. Use the URL shown by the launcher. The default address for Meridian is **http://127.0.0.1:8736/runtime/index.html**. These examples assume port 8736.
   - Twin Spires sandbox with the giant: `http://127.0.0.1:8736/runtime/index.html?map=100`
   - Jump straight into Zombies mode on Meridian: `http://127.0.0.1:8736/runtime/index.html?map=2&zombies=1`
   - Load Miami directly: `http://127.0.0.1:8736/runtime/index.html?map=102`

3. Run the automated Node regression test suite:
   ```powershell
   node runtime/test.mjs
   node runtime/test_colossus.mjs
   ```

---

## Base game controls

The giant controls above take precedence while transformed.

| Key / Input | Action |
|---|---|
| `WASD` + Mouse | Move & Look (click canvas for FPS pointer lock) |
| `LMB` / `RMB` | Fire active tool / Secondary action (detonate C4, erase block, grab, portal) |
| `1–9`, `Z`, `0`, `P`, `G`, `K` | Select tools (Rocket, Cutter, Torch, Vortex, C4, Build, Orbital, Sledge, Cannon, Sling, Winch, Portals, Gravity, Demo) |
| `Tab` | Cycle Rocket variants (`Rocket`, `Meteor`, `Faultline`, `Deep Bore`, `Ray Gun`, `Nuke`) or Build materials |
| `F` / `N` / `R` / `T` | Toggle Fly/Walk, Day/Night, Storm/Clear, Slow-Mo (`0.25x`) |
| `H` / `B` / `J` / `Y` | Helicopter (Meridian), Bulldozer/Car, Jet/Pool, Dock Crane Wrecking Ball |
| `U` or `Middle-Click` | Grapple Hook |
| `M` / `V` / `X` | Cycle Landmarks / Structural Load X-Ray / Reset Map |
| Drag & Drop `.glb` | Replace traffic with any custom uncompressed `.glb` car model |

---

## Upstream version history

- **`v1.0.0`** (tag `v1.0.0`, branch `v1`) — Initial working offline Aftershock WebGPU build.
- **`v2.0.0`** (tag `v2.0.0`) — Modular `runtime/src/` split, `runtime/test.mjs`, clean voxel-car suppression under HD GLB cars, GLB shadows & dynamic headlights/brake lights, `rgba16float` HDR bloom & hurt-wash post-processing, `512x512x8` mipmapped anisotropic PBR, Meridian skyline & distance haze, and Zombies hounds/3D signs/`[E]` prompts/hitmarkers/Overrun UI.
- **`v3.0.0`** (tag `v3.0.0`) — Clean single-row top HUD + `Actions ▾` dropdown, `ESC` Pause/Settings/Controls/Records modal (`localStorage` persistence for FOV, mouse sensitivity, Invert Y, shadows, bloom, HD cars, audio, hint), live heading-up circular **Zombies Radar**, safe `#worldSigns` viewport clamping, and **Per-Map Zombies High-Score Leaderboard**.
- **`v4.0.0`** (tag `v4.0.0`) — Amortized `256×256×6` real-time street cubemap reflections (`silverFace`) on glass/metal/HD GLB cars, unified 24-light dynamic lighting engine (`dynLights`: explosion/fire flashes, car headlight spotlights & taillights, Zombies muzzle flash, and player Flashlight `[L]`), Storm rain-wet reflective asphalt puddles, upgraded ocean water with foam crests & cubemap reflections, live Settings toggles (`Reflections`, `Dynamic Lights`), and responsive narrow-window HUD polish.
- **`v5.0.0`** (tag `v5.0.0`, branch `main`) — **Dead Air Story / Heist Campaign** (`runtime/src/story.mjs`: all 96 missions across Acts 1–7 + Side Jobs + Daily Challenge, 3D objective beacons, timers/stars), **HD GLB Car Garage** (`runtime/src/garage.mjs`: IndexedDB custom `.glb` persistence, slot assignments, real-time scale/yaw/paint tuning) + **Sweet Hollow (`101`) native traffic**, **Xbox/PlayStation Gamepad support** (`runtime/src/gamepad.mjs`), **`--lan` Tailscale hosting** (`runtime/server.mjs`), and **1-click [`Play Aftershock.bat`](./Play%20Aftershock.bat)** launcher.
