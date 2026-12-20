import {entries,entryRun,head} from './entry.mjs';
import {SLOTS} from './records.mjs';
import {MAX_RECORDS} from './damage.mjs';

// Keep the worker's fracture ledger unchanged. On the GPU insert one
// permanent, clean reveal before each affected floor's fracture and pose
// records. Only first-floor slots need copies. A 16-bit vec4 address
// covers these and the worst-case 31 cuts plus 7 poses per floor.
const perDoor=2+2*31+4*7;
export const ENTRY_RECORDS=perDoor*entries.length;
if(MAX_RECORDS+ENTRY_RECORDS>65536)throw Error('Door address overflow');
export function entryCuts(){
 const mask=new Uint32Array(SLOTS);
 const data=new Float32Array(ENTRY_RECORDS*4);
 const doorCuts=entries.map(d=>{
   const a=entryRun(d,-d.w,-1,d.back-20,d.w,head,d.leaf+43);
   // Bit 7 distinguishes a clean architectural opening from a fracture.
   return [a[0]/40,a[1]/40,a[2]/40,128|64|15,a[3]/40,a[4]/40,a[5]/40,0];
 });
 return state=>{
   mask.set(state.visible||state.bits);
   let offset=0;
   for(let i=0;i<entries.length;i++){
     const k=entries[i].f.slot,word=mask[k],holes=(word>>>8)&31,moves=(word>>>13)&7;
     const pos=offset/4+MAX_RECORDS;
     const n=holes*8+moves*16,first=(word>>>16)*4;
     if(holes===31)throw Error('Too many floor openings');
     data.set(doorCuts[i],offset);offset+=8;
     if(n){data.set(state.damage.subarray(first,first+n),offset);offset+=n;}
     mask[k]=(word&0xffff)+256|(pos<<16);
   }
   return {mask,data:data.subarray(0,offset)};
 };
}
