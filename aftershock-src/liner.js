import {bake} from './od/bake.js';
// One job per ship. Give the exact-size buffers to the renderer.
self.onmessage=e=>{
 const result=bake(e.data);
 postMessage(result,[result.ordered.buffer,result.orderedInfo.buffer,result.light.buffer]);
};
