// Riptide's thread (solver.js).
import {solver} from '../solver.js';
import {riptide} from '../games/riptide.js';
self.onmessage=solver([riptide]);
// Said once for each time this file starts: the page learns of a new one.
postMessage({start:true});
