import {U} from './runs.js';
import {precision} from './shapes.js';
// Orthographic material survey of fixed stock. Index in the same
// footprint across edits so a game can compare successive measurements.
// Suitable for excavation, height maps, line-of-sight masks and paint.
export function survey(n,pitch,axis=1){
 if(!n)return null;
 if(!(pitch>=precision&&Number.isFinite(pitch))||![0,1,2].includes(axis))throw new RangeError('Invalid survey');
 const i=axis===0?1:0,j=axis===2?1:2,step=Math.round(pitch*U*8)/8;
 const box=n.original||n.bounds;
 const x=Math.floor(box[i]/step),z=Math.floor(box[j]/step);
 const w=Math.ceil(box[i+3]/step)-x,h=Math.ceil(box[j+3]/step)-z;
 if(w*h>16777216)throw new RangeError('Survey too large. Increase the spacing.');
 const ids=new Uint8Array(w*h),top=new Float32Array(w*h).fill(-Infinity);
 if(!n.loose)for(const a of n.runs){
  const l=Math.ceil(a[i]/step-.5)-x,t=Math.ceil(a[i+3]/step-.5)-x;
  const b=Math.ceil(a[j]/step-.5)-z,r=Math.ceil(a[j+3]/step-.5)-z;
  const y=a[axis+3];
  for(let k=b;k<r;k++)for(let q=k*w+l,end=k*w+t;q<end;q++){
   if(y>top[q]){ids[q]=a[6];top[q]=y;}
  }
 }
 for(let k=0;k<top.length;k++)top[k]/=U;
 return {width:w,height:h,pitch:step/U,origin:[x*step/U,z*step/U],top,material:ids};
}
