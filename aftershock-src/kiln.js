// Meridian's thread, and the first lesson's (solver.js).
import {solver} from './solver.js';
import {aftershock} from './games/aftershock.js';
import {imprint} from './games/imprint.js';
import {firstImpact} from './first/site.js';
self.onmessage=solver([aftershock,imprint],firstImpact);
// Said once for each time this file starts: the page learns of a new one.
postMessage({start:true});
