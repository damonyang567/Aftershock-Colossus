// The document maps just the stage's capacity import to this module.
// The solver packet, GPU culling stream and total address space are unchanged.
// Use 4 MiB of the loose-reserve address range for solid campus interiors.
import {standingRows as fixed,maxLoose as loose,maxTouch as touch} from '../../aftershock-src/spans.js';
export {initialLoose,canopyRows,looseCapacity,spanLimit} from '../../aftershock-src/spans.js';
export const campusRows=655360;
export function budget(search){
 const sysu=Number(new URLSearchParams(search).get('map'))===103;
 const extra=sysu?campusRows-fixed:0;
 return {standingRows:fixed+extra,maxLoose:loose-extra,maxTouch:touch-extra};
}
export const {standingRows,maxLoose,maxTouch}=budget(globalThis.location?.search||'');
