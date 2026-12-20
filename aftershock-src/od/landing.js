// Two 15-cell risers, each with a full 425 mm tread around the landing.
// The bearing surface, toe kick and brass nosing share one rounded plan.
const x=15.55, z=-20.625, rise=.1875
const spanX=1.0, spanZ=.9375
const arc=8
const snap=f=>Math.round(f*80)/80
function tier(g,i){
 const r=i?.325:.75, y0=44+i*rise, y=y0+rise
 // Swept corners and straight runs share the same nosing profile.
 const edge=[]
 for(let a=0;a<4;a++){
  const u=a===0||a===3?1:-1, v=a<2?1:-1
  for(let j=0;j<=arc;j++){
   const t=Math.PI*.5*(a+j/arc)
   const dx=Math.cos(t),dz=Math.sin(t)
   edge.push([x+u*spanX+dx*r,z+v*spanZ+dz*r,dx,dz])
  }
 }
 const at=(p,offset,h)=>[p[0]+p[2]*offset,y+h,p[1]+p[3]*offset]
 // A dark recess below the lipped tread, amber running light, brass edge
 // and a flush dark caulk line between the bent margin board and teak.
 const profile=[
  [-.036,-rise,'walnut'],[-.036,-.155,'#422418:4'],
  [-.024,-.145,'#73452a:4'],[-.024,-.077,'#985432:4'],
  [-.024,-.069,'#ffca7b:5'],[-.024,-.052,'#412b25:4'],
  [-.006,-.044,'brass'],[0,-.033,'oak'],[0,-.011,'oak'],
  [-.009,0,'#d69a63:4'],[-.053,0,'#af7041:4'],
  [-.064,0,'brass'],[-.108,0,'#a16137:4'],[-.115,0,'#3a2927:0']
 ]
 for(let j=0;j<edge.length;j++){
  const a=edge[j],b=edge[(j+1)%edge.length]
  let pa=at(a,-.036,-rise),pb=at(b,-.036,-rise)
  for(let k=1;k<profile.length;k++){
   const [offset,h,m]=profile[k]
   const A=at(a,offset,h),B=at(b,offset,h)
   g.quad(pa,pb,B,A,m)
   pa=A;pb=B
  }
  g.tri(pa,pb,[x,y,z],'teak')
 }
 // Each support spans the full width. Distribute slices uniformly in
 // squared offset so that the radial error stays small near the tangent.
 // Height, width and depth all use the collision grid’s 12.5 mm units.
 const stock=(Z,W,D)=>g.solid(x,y0+rise*.5,Z,W,rise,D,9,'Pool landing')
 stock(z,2*(spanX+r),spanZ*2)
 const count=i?6:13
 for(let j=0;j<count;j++){
  const lo=snap(r*Math.sqrt(j/count)), hi=snap(r*Math.sqrt((j+1)/count))
  const width=2*(spanX+snap(Math.sqrt(r*r-(lo*lo+hi*hi)*.5)))
  for(const s of [-1,1])stock(z+s*(spanZ+(lo+hi)*.5),width,hi-lo)
 }
}
export function draw(g){
 tier(g,0)
 tier(g,1)
}
