// Keep the offline workers' water packets inside the GPU's tile bank.
// The next bank holds *neighbour indices* (four floats per tile). Reading
// those indices as geometry makes large blue discs, even though the
// simulation contains no such body or water surface in the air.
import {Outbox, TILES, DROPS} from '../../aftershock-src/solid/wire.js';

const gridSurfaces=new WeakSet();
let installed=false;
export function trackWater(surface){
  gridSurfaces.add(surface);
  if(installed)return;
  installed=true;
  const encode=Outbox.prototype.puddles;
  Outbox.prototype.puddles=function(surface,whole){
    const delta=encode.call(this,surface,whole);
    if(!delta||delta[0]<=TILES*8||!gridSurfaces.has(surface))return delta;
    // New wet spots can reserve slots before the same packet retires old
    // spots. Native Drainage has at most 9840 live tiles, yet sparse slot
    // numbers can exceed 10239. Re-encode just this layer densely before
    // transmission. This keeps all live water and the next delta's indices.
    return encode.call(this,surface,true);
  };
}

// Receiver guard for a saved frame or an older worker. Only the flat rows
// follow the rain and the seven spray instances per airborne parcel.
export function waterDrawCount(flow,rain=0){
  if(!flow?.count)return 0;
  const drops=Math.min(DROPS,Math.max(0,flow.front||0));
  return Math.min(65000,flow.count,Math.max(0,rain)+7*drops+TILES);
}
