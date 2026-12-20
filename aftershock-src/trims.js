import {masonry} from './stone.js';
// The standing city's thinnest spans, apart from the broad ones beside
// them, so that only the views which can resolve them draw them.
export const schema="bool";
export const local=true;
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances="slab_facets";
export const pointerEvents="none";
export const shader=masonry("trims");
