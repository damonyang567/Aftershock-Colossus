// Track the last geometry used by the light cameras separately from
// the previous display. Repeated small movements must add up. A body's
// centre alone is insufficient when a long beam pivots in place.
export class Relight{
 constructor(count){
  this.origin=new Float32Array(4*count);
  this.basis=new Float32Array(16*count);
  this.limit=0;
 }
 moved(at,frame,refresh){
  const old=this.origin,R=this.basis;
  const n=at.length;
  let changed=refresh||n!==this.limit;
  for(let i=4;i<n&&!changed;i+=4){
   const radius=at[i+3];
   if(radius!==old[i+3]){changed=true;break;}
   if(!radius)continue;
   const dx=at[i]-old[i],dy=at[i+1]-old[i+1],dz=at[i+2]-old[i+2];
   const d=dx*dx+dy*dy+dz*dz;
   const j=i*4;
   let angle=0;
   for(let a=j;a<j+12;a+=4){
    const x=frame[a]-R[a],y=frame[a+1]-R[a+1],z=frame[a+2]-R[a+2];
    angle+=x*x+y*y+z*z;
   }
   // Translation plus radius times the norm of the rotation change
   // bounds the displacement of every vertex. Stay below 1/16 of a
   // 32 mm sunlight texel. The exact last pose is always committed.
   changed=2*(d+radius*radius*angle)>=.002*.002;
  }
  if(changed){
   old.set(at);R.set(frame.subarray(0,n*4));this.limit=n;
  }
  return changed;
 }
}
