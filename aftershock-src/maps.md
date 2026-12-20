# Making an Aftershock map

Read this whole page before building. It is the contract between your map and
the game. A map that keeps to it can be approved and played by everyone.

## What a map is

One mod folder, `mods/<your-map>/`, and nothing else:

- `mod.json`: made by `spawn mod develop <your-map>`.
- `card.js`: exports `card`, what the menu and every player's page need of it.
- `map.js`: exports `map`, the card with its buildings and rules. Only the
  thread that plays the map loads it, so it weighs on nobody else.
- pictures you paint for it (a cover, optional).

**You write only inside `mods/<your-map>/`.** You never edit, delete or eject
any other file of the game: not `games/`, `solid/`, `stage.js`, `walk.js`,
`panel.js`, `world.yml`, `world.config.yaml`, the armory, the store, the
database. The one exception is the line that lists your map, in
`games/community.js` and in `games/communityGames.js` (below). A map that touches anything else is turned down.

## card.js

Import nothing here: every page holds this file, whatever it plays.

```js
export const card={
 name:'MY MAP',            // the card's title, CAPITALS, under 14 letters
 place:'YARD',             // one word: what the lobby says it prepares
 author:'@yourname',
 tagline:'One line that sells it.',
 image:'cdn/…',            // optional cover, 16:9, painted for this map
 views:[[x,y,z,turn,tilt,'Name'], …], // first one: where players land
 // optional: walkBounds:[west,north,east,south, …], the ground people walk
};
```

## map.js

```js
import {card} from './card.js';
import {Builder} from '../../solid/frame.js';
import {building} from '../../solid/buildings.js';
import {pen} from '../../solid/kit.js';
export const map={
 ...card,
 build                     // () => site, see below
 // optional rules: start(w), action(w,e), update(w), active(w), status(w)
};
```

`views`: meters, y up; `turn` 0 faces -z. Land players on the ground
(y about 0.03 on road, 0.18 on paving) looking at what they'll destroy.

## build(): the city's own kit

Return `s.ready()` from a `new Builder()`. Everything you build stands, takes
load, cracks, burns and falls like Meridian does.

- `s.playArea=[x0,y0,z0,x1,y1,z1]`: keep it within ±128 m, height under 90 m.
- Ground: copy the layered slabs in `mods/twin-spires/map.js` (`ground`).
  Players fall forever where there is no ground.
- `pen(x,y,z)` gives `d(x0,y0,z0,x1,y1,z1,material)` boxes; `d.send(s,'prop')`
  adds them as one piece; `s.add('road',d.take(),null,0,{pinned:true})` for ground.
- `building(s,name,x,z,baysX,baysZ,bayWidth,storeyHeight,storeys,style 0-3,seed)`:
  full buildings with floors, windows and interiors. Bay width 4, storey 3.3-4.2.
- `tree(s,x,z,seed)` (`solid/arbor.js`), `lamp(s,x,z,side,true,name)`
  (`solid/standards.js`), `car(s,x,z,side,material,taxi)`, `truck(s,x,z,side)`
  (`solid/vehicle.js`), `letters(d,'TEXT',…)` (`solid/kit.js`).
- `s.far=horizon()` (`solid/distance.js`) for a skyline behind it.
- Materials are numbers, `solid/matter.js` (row 0 is Air): 1 foundation,
  2 soil, 3 turf, 4 asphalt, 5 concrete, 6 reinforced concrete, 7 brick,
  8 timber, 10 glass, 11 steel, 20 granite, 21 paving, 44 gravel, 52 neon…

## Limits (a map past them is turned down)

- About the size of Meridian or less: under 12 buildings of 10 storeys.
- It holds 60 fps on a laptop and loads on a phone. Test both.
- No code outside `build` and the optional rules. No network, no storage,
  no players' data, no changes to how players move, shoot, pay or score.
- Rated as the game is (13+): no gore past the game's own, nothing sexual.

## Testing your map

In your own copy of Aftershock, list the card in `games/community.js`:

```js
import {card as myMap} from '../mods/my-map/card.js';
export const mine=[{id:100,map:myMap}];
```

and the map in `games/communityGames.js`, by the same id:

```js
import {map as myMap} from '../mods/my-map/map.js';
const maps={100:myMap};
```

It appears under COMMUNITY MAPS as **MY MAP · PRIVATE**, in builder rooms
only. Pick it, play Single-player, fire at it.

## Submitting

1. `spawn mod publish <your-map>` (unlisted is fine).
2. Send the mod's name to the game's owner.
3. The owner's Savi installs it, checks it against this page, plays it.
   Approved: it moves to `community` with an id of its own, live for
   every player, your name on the card.
