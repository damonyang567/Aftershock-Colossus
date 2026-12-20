// Capsize's thread (solver.js).
import {solver} from '../solver.js';
import {capsize} from '../games/capsize.js';
self.onmessage=solver([capsize]);
// Said once for each time this file starts: the page learns of a new one.
postMessage({start:true});
