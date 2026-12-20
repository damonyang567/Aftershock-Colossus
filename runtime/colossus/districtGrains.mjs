// The two extended cities use the engine's metro surface and grain
// layout. X and Z then retain 1/256 m precision across a 1024 m square.
// The original packing also clips Y at -16 m (loose) and -8 m (bank).
// Reserve the unused high end of each height channel for deep craters.
// A native floor, body, pressure wave or chip is never moved.
import {packedRound} from '../../aftershock-src/solid/cover.js';
import {exponential} from '../../aftershock-src/solid/scalar.js';

export const GRAIN_WRAP=64512, BED_WRAP=59392;
const fall=[];
for(const drag of [.27,.72,2.86,1.19]){
  for(let j=0;j<=4;j++){
    const t=j/60,d=(1-exponential(-drag*t))/drag;
    fall.push(d,(t-d)*9.81/drag);
  }
}

const vertical=(height,units,wrap)=>Math.max(wrap-65536,Math.min(wrap-1,
  packedRound(height*units)+4096))&65535;
export const surfaceY=y=>vertical(y,512,BED_WRAP);
export const grainY=y=>vertical(y,256,GRAIN_WRAP);
export function heightOf(b,loose=false){
  const word=b&65535;
  return (word-4096-(word>=(loose?GRAIN_WRAP:BED_WRAP)?65536:0))/(loose?256:512);
}
export function grainCentre(a,b,c){
  return [((a&65535)*4+((b>>>22)&1)+((c>>>15)&2))/256-512,
    heightOf(b,true),((a>>>16)*4+((b>>>23)&1)+((c>>>29)&2))/256-512];
}
export function bankKey(a){
  return ((a&1023)*4+((a>>>26)&3)-2048)+(((a>>>10)&1023)*4+((a>>>28)&3)-2048)*8192;
}

// The native high-rate particle lane sometimes holds one to four deferred
// ticks of drag. Reconstruct Y only for entries which saturated in the
// legacy lane, using the same closed form as the X and Z components.
function lowGrain(g,slot){
  const t=g.trail.fields,k=slot*16;
  if(!t[k+4])return grainY(t[k+9]);
  const p=2*(t[k+7]/3+((t[k+4]*60+.5)|0));
  return grainY(t[k+9]+t[k+1]*fall[p]-fall[p+1]);
}

// Resolve vertical saturation once per changed shelf, while the native
// producer still has stable row ids. Keep each shelf's original stacking
// order and corners. The separate physical heights are never edited.
export function deepBanks(image){
  const {data,edits,items}=image;
  for(let i=0;i<edits.n;i++){
    const id=edits.at[i],p=id*5;
    if(!(data[p+4]&0x0fffffff))continue;
    const b=data[p+1];
    if((b&65535)!==0&&(b>>>16)<BED_WRAP)continue;
    const shelf=items[id];
    if(shelf)data[p+1]=surfaceY(shelf.bottom)|(surfaceY(shelf.y)<<16);
  }
}
export function expandGrains(g){
  if(g.districtGrains)return;
  g.districtGrains=true;g.wide=2;
  // In the unindexed native merge, the legacy diameter update writes
  // six bits starting at bit 26. Four of those bits now store the
  // low X/Z address. Restore only the affected top surfaces from their
  // physical column keys, before the shelf packet is constructed.
  const fold=g.foldBed;
  g.foldBed=function(q,before,indexed){
    fold.call(this,q,before,indexed);
    if(indexed)return;
    const data=this.image.data;
    for(let i=0;i<before;i++){
      if((q.status[i]&7)!==4)continue;
      const grain=this.all[i],share=grain.share;
      if(!share)continue;
      const size=Math.min(63,packedRound(grain.d*100));
      for(let j=0;j<share.length;j+=2){
        const c=share[j],p=5*c.row;
        if(c.dead||!data[p+4]||c.packets[c.packets.length-1]!==grain)continue;
        const z=Math.round(c.k/8192);
        data[p]=(data[p]&0x03ffffff)|((c.k&3)<<26)|((z&3)<<28)|((size&48)<<26);
        data[p+4]=(data[p+4]&0x3fffffff)|((size&12)<<28);
      }
    }
  };
  const native=g.metroPoint;
  g.metroPoint=function(a,b,c,slot,out,j){
    native.call(this,a,b,c,slot,out,j);
    const y=b&65535;
    if(!y||y>=GRAIN_WRAP)out[j+1]=(out[j+1]&0xffff0000)|(y?GRAIN_WRAP-1:lowGrain(this,slot));
  };
  // BankImage.print clears its edit list between writing packed
  // heights and exporting the columns. Hook only this world's queue.
  const image=g.image,begin=image.edits.begin;
  image.edits.begin=function(){
    deepBanks(image);
    return begin.call(this);
  };
}
