import {maxLoose} from '../campus/spanBudget.mjs';

// The native page allocator reserves a larger slab table by writing its
// last row. Grow the WebGPU table and its dependent views in the same frame.
// Otherwise an explosion past the first 1,048,576 rows leaves physics
// running against surfaces that have silently disappeared from the scene.
export function createLooseStorage(device,storages,byName){
  const name='cityFxLoose';
  const binding=storages.indexOf(byName.get(name));
  const listeners=new Set();
  const limit=Math.min(16*maxLoose,device.limits.maxStorageBufferBindingSize,device.limits.maxBufferSize);
  let grows=0,truncated=0;
  function reserve(bytes){
    const old=storages[binding];
    if(bytes<=old.size)return old;
    const size=Math.min(limit,Math.max(old.size*2,Math.ceil(bytes/524288)*524288));
    if(bytes>size)truncated++;
    if(size<=old.size)return old;
    const next=device.createBuffer({label:'storage.cityFxLoose',size,usage:old.usage});
    const copy=device.createCommandEncoder({label:'Keep active loose pages'});
    copy.copyBufferToBuffer(old,0,next,0,old.size);
    device.queue.submit([copy.finish()]);
    storages[binding]=next;
    byName.set(name,next);
    for(const rebind of listeners)rebind(next);
    old.destroy();
    grows++;
    return next;
  }
  return {
    reserve,
    bind(rebind){listeners.add(rebind)},
    stats(rows){return {rows,capacity:storages[binding].size/16,grows,truncated}}
  };
}
