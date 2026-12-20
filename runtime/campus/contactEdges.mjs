import {S} from '../../aftershock-src/solid/runs.js';

// The ordinary small-prop solver needs only a handful of extreme corners.
// For a slender top across a small opening, add intermediate contacts on
// the real edges, retaining the original solver's rolling-patch prefix.
export function contactEdges(b,dense=false){
 const old=b.samples;
 if(!old||old.length>=3*238)return;
 const rows=Array.from(old),max=dense?239:111;
 const step=dense?6:13; // 15 cm or 32.5 cm in campus units
 const p=[0,0,0];
 for(const r of b.runs){
   if(rows.length>=3*max)break;
   for(const [i,j,k] of [[0,1,2],[1,0,2],[2,1,0]]){
     let n=Math.ceil((r[i+3]-r[i]-.16)/step);
     if(n<2)continue;
     n=Math.min(n,1+Math.floor((max-rows.length/3)/4));
     for(let u=1;u<n;u++)for(const a of [0,1])for(const c of [0,1]){
       p[i]=r[i]+.08+(r[i+3]-r[i]-.16)*(u/n);
       p[j]=a?r[j+3]-.08:r[j]+.08;
       p[k]=c?r[k+3]-.08:r[k]+.08;
       rows.push(p[0]*S-b.cx,p[1]*S-b.cy,p[2]*S-b.cz);
     }
   }
 }
 if(rows.length!==old.length){
   const marks=new Uint32Array(rows.length/3);
   marks.set(b.probes);b.probes=marks;b.samples=Float32Array.from(rows);
 }
}
