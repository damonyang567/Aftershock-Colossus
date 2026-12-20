import {ease,mix,transform,clamp} from './rig.mjs';

// Follow the same head transform as the visible mesh, including the roll
// and displacement during a heavy step. A wide shot keeps its usual anchor.
export function headTarget(focus,matrix,distance,portrait){
  const weight=1-ease((distance-11)/(portrait?42:23));
  if(!weight)return focus;
  const head=transform(matrix,[0,56.99,.65]);
  return head.map((v,i)=>mix(focus[i],v,weight));
}
export function headFov(regular,distance,aspect,portrait){
  const t=1-ease((distance-11)/(portrait?35:18));
  const ordinary=clamp(regular,1,1.68);
  const wide=2*Math.atan(Math.tan(.4)/Math.max(.52,Math.min(1,aspect/.86)));
  return mix(ordinary,Math.max(wide,portrait?.831:.953),t);
}
