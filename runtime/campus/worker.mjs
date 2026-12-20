import {solver} from '../../aftershock-src/solver.js';
import {asGame} from '../../aftershock-src/games/districtGame.js';
import {withColossus} from '../colossus/physics.mjs';
import {withContacts} from '../colossus/contactQueue.mjs';
import {map} from './build.mjs';
self.onmessage=withContacts(solver([withColossus(asGame({id:103,map}))]));
postMessage({start:true});
