import { solver } from '../../aftershock-src/solver.js';
import { aftershock } from '../../aftershock-src/games/aftershock.js';
import { imprint } from '../../aftershock-src/games/imprint.js';
import { firstImpact } from '../../aftershock-src/first/site.js';
import { withColossus } from './physics.mjs';
import { withContacts } from './contactQueue.mjs';

const normal=solver([aftershock,imprint],firstImpact);
const variant=solver([withColossus(aftershock),imprint],firstImpact);
let run=normal;
self.onmessage=withContacts(e=>{
  if(e.data.boot)run=e.data.zombies?normal:variant;
  run(e);
});
postMessage({start:true});
