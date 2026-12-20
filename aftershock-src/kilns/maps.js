// The community maps' thread (solver.js).
import {solver} from '../solver.js';
import {communityGames} from '../games/communityGames.js';
self.onmessage=solver(communityGames);
// Said once for each time this file starts: the page learns of a new one.
postMessage({start:true});
