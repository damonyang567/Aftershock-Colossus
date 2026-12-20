// Draw just the silhouette prefix. canine.js and actors.js own the two
// shared bindings, including when every hound is in the distant cut.
import {shortCount} from './canineMesh.js';
import {shader as canineSkin} from './canine.js';
export const schema='bool',local=true,pointerEvents='none';
export const bounds=[4.8,4.8,4.8];
export const pipeline={topology:'triangle-strip'};
export const vertexCount=shortCount;
export const shader=canineSkin;
