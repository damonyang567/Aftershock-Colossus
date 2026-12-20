import {courtsAndWater} from './paths.mjs';
// Local grade model in metres, relative to the central lawn. This is a
// game terrain approximation, not a surveyed DEM. The sports hall site
// falls to the north and east. A stepped lattice keeps each cut reversible.
function ramp(x,a,b){
 const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);
}
function relief(u,v){
  const belt=ramp(-v,300,645)*2.25;
  const court=ramp(-v,323,458)*ramp(v,-593,-483)*ramp(u,-38,104)*(1-ramp(u,185,290))*1.78;
  const east=ramp(u,34,145)*ramp(-v,255,354)*ramp(v,-624,-484)*.75;
  const shore=ramp(u,94,182)*ramp(v,-119,80)*(1-ramp(v,179,248))*.96;
  const south=ramp(v,443,657)*.82;
  return -Math.round((belt+court+east+shore+south)/.125)*.125;
}
// Model the banks as a gentle descent into a flat, shallow, destructible
// bed. Water shading is applied to the surviving surface only. There is no
// separate horizontal sheet left over a crater, even at the pool edge.
const W=224,H=360;
const grades=new Int8Array(W*H);
for(let i=0;i<grades.length;i++)grades[i]=8*relief((i%W)*4-446,Math.floor(i/W)*4-718);
const surfaces={lakeN:-2.5,lakeW:-2.5,lakeS:-.375,lakeE:-1.25,pool:-.375};
for(const [name,p] of courtsAndWater){
 if(!(name in surfaces))continue;
 const xx=p.filter((_,i)=>!(i%2)),zz=p.filter((_,i)=>i%2);
 const reach=name==='lakeN'?19:name==='lakeW'?13:7;
 const L=Math.min(...xx)-reach,R=Math.max(...xx)+reach,A=Math.min(...zz)-reach,B=Math.max(...zz)+reach;
 for(let j=Math.floor((A+720)/4);j<=(B+720)/4;j++)
 for(let i=Math.floor((L+448)/4);i<=(R+448)/4;i++){
   const x=i*4-446,z=j*4-718,k=i+j*W;
   let inside=false,distance=reach;
   for(let a=0;a<p.length;a+=2){
     const b=(a+2)%p.length,u=p[a],v=p[a+1],dx=p[b]-u,dz=p[b+1]-v;
     if((z<v)!==(z<v+dz)&&x<u+dx*(z-v)/dz)inside=!inside;
     const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
     distance=Math.min(distance,Math.hypot(x-u-t*dx,z-v-t*dz));
   }
   const mix=inside?1:1-ramp(distance,1.92,reach);
   const orig=relief(x,z);
   grades[k]=Math.min(grades[k],Math.round((orig+(surfaces[name]-orig)*mix)*8));
 }
}
export function level(x,z){
 const i=Math.floor(x/4)+112,j=Math.floor(z/4)+180;
 return (i>=0&&i<W&&j>=0&&j<H)?grades[j*W+i]*.125:relief(4*Math.floor(x/4)+2,4*Math.floor(z/4)+2);
}
export function pad(x,z,ring,bars){
  let top=level(x,z),low=top;
  for(let i=0;i<ring.length;i+=2){
    const y=level(ring[i],ring[i+1]);top=Math.max(top,y);low=Math.min(low,y);
  }
  // A sloping footprint can cross a higher four-metre tile between
  // surveyed corners. Only occupied slab rectangles count; a courtyard
  // or pool inside the outline cannot raise the building.
  if(bars&&top<0)for(let i=0;i<bars.length&&top<0;i+=4){
    for(let x=Math.floor(bars[i]/160)*4;x<bars[i+2]/40;x+=4){
      for(let z=Math.floor(bars[i+1]/160)*4;z<bars[i+3]/40;z+=4)
        top=Math.max(top,level(x+2,z+2));
    }
  }
  return {low,top};
}
