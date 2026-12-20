import { solver } from '../../aftershock-src/solver.js';
import { communityGames } from '../../aftershock-src/games/communityGames.js';
import { withColossus } from './physics.mjs';
import { withContacts } from './contactQueue.mjs';
self.onmessage=withContacts(solver(communityGames.map(withColossus)));
postMessage({start:true});
