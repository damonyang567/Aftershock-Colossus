import {firstDraw} from './facade.js';
// The first look of the roads, the walks and what is painted on them.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
export const shader=firstDraw("paving");
