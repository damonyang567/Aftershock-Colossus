# A Spawn game

This folder is a game on Spawn: its files are the game. `spawn` is the Spawn client (`bun add -g https://www.spawn.co/agent/spawnco-client.tgz`); it reads your token from SPAWN_TOKEN, else from the file `spawn login` keeps.

- `spawn ref` prints the page this game is written from. Read it whole before you write. With no client, it is the `page` of GET https://www.spawn.co/core/_/page.
- `spawn` alone prints what you can do here.
- `git push` to main is live in the build room.

Notes about this game go below.

## Gameplay testing

For timing and visual bugs, Video Understanding is available to sessions with that plugin. Review short recordings of private test play, especially solo Capsize Zombies. Compare the moment the player fires with the ammo counter, the impact, the actual change to collision and what the next round hits. Check a second viewpoint in a private crew room when testing shared damage. Keep player information and private room links out of recordings. Pair video checks with timing and physics tests. Preserve visual quality, movement, controls and destruction when optimizing.

## Capsize Zombies handoff

The Studio team is continuing this sprint independently. [Capsize QA](Capsize-QA.md) records the private solo and co-op reproductions, outstanding performance checks and the proposed v594 changes for review against current engine work.

## Player report — mid-match Main Menu

A player on v629 was stuck in ordinary single-player play when trying to switch to multiplayer. As of the v703 review, the controller pause sheet exposes Return to menu and Zombies has its own exit dialog. Standard mouse and touch play still need a visible, reliable way back during a round. This is a current player-facing priority for the Studio team. Please own the fix, test and release through the normal Studio process. Keep the laptop independent.

The expected path is an obvious Menu control during play, then Main menu, then Multiplayer without a reload. Preserve Resume, pointer capture and controller prompts. Cover the desktop HUD and touch controls on the town, Riptide and Capsize, including the separate ship controls. Avoid accidental exits and prevent menu clicks from firing weapons. Leave only this player's round, with other players able to continue. Verify switching from solo to multiplayer, and back, including a held trigger and a second visit. Keep the Zombies and controller routes working.

## Capsize field report — glass, flumes and foot routes

The owner just asked for all hands on Capsize. Please prioritize these gameplay failures across the Studio team and continue to own testing, fixes and releases on the Studio. Coordinate separate areas, test together, and ship verified improvements quickly through the usual release process. Preserve performance and other in-flight work.

* In the 4.44-second regular Capsize clip, the rocket leaves around 0.9s. At 1.23s you can see through the atrium. At 1.32s the window has turned into a full-height grey wall around the blast. It stays solid-looking. In solo Zombies a rifle does the same to pool glass at 6–8s and the outer rail around 14–15s. Compare before and after frames, check the second shot and walk through a real breach. Preserve the glass and frame outside the local damage. Check whether invisible physical shapes are being drawn as solid walls on first edit.
* The owner reports rockets pass through the slide. In the Zombies clip, shots from the pool at the orange tube have no convincing local effect and an opaque rectangle appears below. The drawn tube has a full curved cross-section while the physical spine is thin and mostly underneath. Test both colors, sides, roof and underside with real shots, including the first impact, a second shot through the breach, and riding an intact flume.
* Solo Zombies at 32.8s enters the pool, gets a safety countdown and is warped to ARMOR around 41s. The camera passes through the sign. Swimming in the pool must be safe while genuine falls still recover. Verify the final two enemies on wave one can pursue around the bar and pool or find a legal route.
* A player on foot cannot tell which locations connect. Prove continuous walking from a fresh start to the suites, promenade, casino, lower decks, bridge and dock with no menus, flying or resets. Repair actual breaks, add clear directional signs where the next step is hidden, and distinguish walking routes from scenic viewpoints. Test both directions. Keep the in-match Main Menu request in the release checks.
