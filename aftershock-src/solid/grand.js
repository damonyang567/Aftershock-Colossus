import {box} from './runs.js';

// Slice the rotated outline at the same stations for the soundboard,
// keyboard and lid. Keep the space below the body and under the lid open.
export function grand(P,curve,cover){
 const runs=[];
 function panel(rim,thickness,raised=false){
  const start=Math.min(...rim.map(p=>p[2])),end=Math.max(...rim.map(p=>p[2]));
  const n=Math.ceil((end-start)/.22),step=(end-start)/n;
  for(let i=0;i<n;i++){
   const z=start+(i+.5)*step;
   let left=Infinity,right=-Infinity,low,high;
   for(let j=0;j<rim.length;j++){
    const a=rim[j],b=rim[(j+1)%rim.length];
    if((a[2]>z)===(b[2]>z))continue;
    const t=(z-a[2])/(b[2]-a[2]),x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
    if(x<left){left=x;low=y;}
    if(x>right){right=x;high=y;}
   }
   const count=raised?Math.ceil((right-left)/.32):1;
   for(let k=0;k<count;k++){
    const dx=(right-left)/count,dy=(high-low)/count;
    const y=low+k*dy;
    runs.push(box(left+k*dx,y,z-step/2,left+(k+1)*dx,y+dy+thickness,z+step/2,9));
   }
  }
 }
 // Include the key bed in the front of the case.
 panel(curve.map(([x,z])=>P(x,35.04,z===1.29?1.62:z)),.36);
 panel(curve.map(p=>cover(p,0)),.055,true);
 panel([[-.615,1.955],[.615,1.955],[.615,2.505],[-.615,2.505]].map(([x,z])=>P(x,34.735,z)),.17);
 function leg(x,z,r,h){
  const [u,,v]=P(x,0,z);
  runs.push(box(u-r,34.3,v-r,u+r,h,v+r,9));
 }
 for(const [x,z] of [[-.91,1.07],[.91,1.07],[-.34,-1.57]])leg(x,z,.092,35.04);
 for(const x of [-.49,.49])for(const z of [2.045,2.415])leg(x,z,.04,34.735);
 return runs;
}
