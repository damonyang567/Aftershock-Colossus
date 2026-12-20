// Tables of shapes that never change: people, birds, what flies, a chunk
// of rubble, a spall. A worker makes them (tables.js), so no picture waits
// for one, and they lie on the GPU alone: the arrays here have no length.
// Until its table is there a thing has no size and nothing of it is drawn.
export const people=new Float32Array(0),passersby=new Float32Array(0),birds=new Float32Array(0),flyers=new Float32Array(0);
export const clasts=new Float32Array(0),spalls=new Float32Array(0);
const tables={people,passersby,birds,flyers,clasts,spalls},maker=new Worker('tables.js');
let due=Object.keys(tables).length;
maker.onmessage=({data:{name,words}})=>{
 gpu.writeBuffer(tables[name],0,words.length,words);
 if(!--due)maker.terminate();
};
