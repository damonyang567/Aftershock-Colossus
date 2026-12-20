// Defer all of Miami's buildings and furnishings until a player joins.
import {solver} from '../solver.js';
import {asGame} from '../games/districtGame.js';
import {map} from '../miami/map.js';
import {miamiID} from '../miami/card.js';

self.onmessage=solver([asGame({id:miamiID,map})]);
postMessage({start:true});
