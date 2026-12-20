import {plating} from './od/plating.js';
// Her pool, her baths and what glows on her: draw 2 of od/plating.js. odHull.js
// builds the ship and says how much of her each draw takes.
export const local=true;
export const schema={count:'u32',batches:'u32'};
export const pointerEvents='none';
export const vertexCount=96;
export const pipeline={topology:'triangle-list'};
export const instances='odWater_batches';
spawn({odWater:{count:0,batches:0},at:[1,0,22,0],size:[1600,660,1600]});
export const shader=plating(2);
