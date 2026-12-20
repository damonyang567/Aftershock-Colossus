import {buildArt} from './geometry.js';
import {shipStock} from '../solid/odyssey.js';
import {prepareFaces} from './cutFaces.js';
import {sunlight} from './shade.js';
import {partition} from './sections.js';

// Both paths bake the same mesh, vertex contacts, shadows and damage IDs.
export function bake(art){
 const plates=prepareFaces(shipStock);
 const facts=new Uint32Array(art.length/4),light=new Float32Array(768*2048);
 const n=buildArt(art,facts),used=n*48;
 // Sunlight reads the written prefix alone. Keep one byte per vertex
 // after it, with an independent fallback when a larger hull fills it.
 const visibility=art.byteLength-used>=n*3?
  new Uint8Array(art.buffer,art.byteOffset+used,n*3):new Uint8Array(n*3);
 sunlight(art,n,light,visibility);
 for(let j=0;j<n*3;j++)facts[j]=(facts[j]&0xffffff)|(visibility[j]<<24);
 // Pack once into exact-size arrays. Finish all CPU reads before handing
 // ownership to the renderer, including the batch and blocker bounds.
 const ordered=new Float32Array(n*12),orderedInfo=new Uint32Array(n*3);
 // Vertex contacts are now packed in facts. Reuse those bytes for
 // the smaller table of one 16-bit sorting key per triangle.
 const keys=new Uint16Array(visibility.buffer,visibility.byteOffset,n);
 partition(art,n,facts,ordered,orderedInfo,keys);
 return {plates,ordered,orderedInfo,light,n};
}
