import {firstDraw} from './facade.js';
// The first look of the standing city, see looks.js: its plain blocks.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
export const shader=firstDraw("stone");
