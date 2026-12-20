// A barefoot cooling walk along the windbreak. The mosaic is set into
// the existing plate, with a 7 mm film of recirculating water and a
// flush slot overflow. The curve keeps clear of the low chaise platforms.
export function draw(g){
 const plan=[
  [17.79,-29.9,.94],[21.8,-29.9,.94],[21.8,-14.12,1.46],
  [26.92,-14.12,1.32],[26.92,-2.19,1.69],[19.8,-2.19,1.34],
  [19.8,-7.33,.495],[18.78,-7.33,.495],
  [18.78,-14.95,.35],[17.79,-14.95,.47]
 ];
 const arcs=[];
 let enter=0,leave=0;
 for(let i=0;i<plan.length;i++){
  const p=plan[i],a=plan[(i+plan.length-1)%plan.length],b=plan[(i+1)%plan.length];
  const sx=Math.sign(a[0]-p[0]),sz=Math.sign(a[1]-p[1]);
  const tx=Math.sign(b[0]-p[0]),tz=Math.sign(b[1]-p[1]);
  const r=p[2],cx=p[0]+r*(sx+tx),cz=p[1]+r*(sz+tz);
  const turn=sz*tx-sx*tz;
  const steps=r>1?7:r>.6?6:4;
  if(i===2)enter=arcs.length+2;
  if(i===6)leave=arcs.length+3;
  for(let k=0;k<=steps;k++){
   const angle=k*Math.PI/(steps*2),u=Math.sin(angle),v=Math.cos(angle);
   const nx=-sx*u-tx*v,nz=-sz*u-tz*v;
   arcs.push([cx+r*nx,cz+r*nz,turn*nx,turn*nz]);
  }
 }
 const edge=(a,d,h)=>[a[0]+d*a[2],44+h,a[1]+d*a[3]];
 // Straight rails between tangent stations keep the fill from cutting
 // corners at the concave returns beside the palm bases.
 g.tag(31);
 for(let i=0;i<arcs.length;i++){
  const a=arcs[i],b=arcs[(i+1)%arcs.length];
  const split=i>=enter&&i<leave;
  const center=split?[22.12,44.007,-11.2]:[20.28,44.007,-17.06];
  g.tri(edge(a,0,.007),edge(b,0,.007),center,'water');
  if(i===enter)g.tri(edge(a,0,.007),[22.12,44.007,-11.2],[20.28,44.007,-17.06],'water');
  if(i===leave)g.tri(edge(a,0,.007),[20.28,44.007,-17.06],[22.12,44.007,-11.2],'water');
 }
 g.tag(0);
 const rims=[[.017,.009,'chrome'],[.061,.007,'#143c49:0'],[.082,.014,'brass'],
             [.152,.012,'#eadcc0:8'],[.172,.008,'brass'],[.192,.001,'#342422:0']];
 for(let i=0;i<arcs.length;i++){
  const a=arcs[i],b=arcs[(i+1)%arcs.length];
  let d=0,y=.007;
  for(const [D,Y,m] of rims){
   g.quad(edge(a,d,y),edge(b,d,y),edge(b,D,Y),edge(a,D,Y),m);
   d=D;y=Y;
  }
 }
}
