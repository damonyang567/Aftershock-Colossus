import {firstDraw} from './facade.js';
// The first look of what bears print: the way signs and the posters.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
export const shader=firstDraw("print");
