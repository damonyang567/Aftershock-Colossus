import {masonry} from './stone.js';
export const schema="bool";
export const local=true;
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances="slab_facets";
export const pointerEvents="none";
export const shader=masonry("moving");
