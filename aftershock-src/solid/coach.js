import {sine,cosine} from './scalar.js';
// Pressed panels and hollow sections. The game can cut a 12.5 mm
// profile but a door skin is substantially thinner. Keep the exact
// weight of the skin and bonded ribs in the sheet that represents it.
import {pen} from './kit.js';
import {S,mass,count,merge} from './runs.js';
import {density} from './matter.js';
export function localPoint(x,y,z,side,u,v,w){
 if(side===0)return [x+u,y+v,z+w];
 if(side===1)return [x+w,y+v,z-u];
 if(side===2)return [x-u,y+v,z-w];
 return [x-w,y+v,z+u];
}
export function works(x,y,z,side){
 const draw=pen(x,y,z,side);
 let part=0;
 const d=(l,b,k,h,t,f,m,surface=0)=>{
  const a=draw(l,b,k,h,t,f,m);if(!a)return null;
  const thickness=Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])*S;
  let kg=surface;
  // kg per square metre of coated metal, glass, trim or moulding.
  if(!kg)kg=m===47||m===10?12.2:m===54||m===36?7.35:m===11||m===29?17.3:m===37?9.3:m===46?9.74:m===50||m===52?4.88:10.21;
  a[7]=0;a[8]=Math.min(1,kg/(thickness*density[m]));a[9]=part;return a;
 };
 d.bundle=k=>part=k;
 d.weigh=(parts,kg)=>{
  let total=0;
  for(const a of parts)if(a)total+=mass(a)/a[8];
  for(const a of parts)if(a)a[8]=Math.min(1,kg/total);
 };
 d.take=()=>merge(draw.take());
 d.pt=(u,v,w)=>localPoint(x,y,z,side,u,v,w);
 d.wind=(a,front)=>{
  if(!a)return;
  a[10]=1+(side+(front?0:2))%4;
 };
 return d;
}
// Tire sidewalls, cast alloy rim, brake rotor, hub and five-spoke
// centre all occupy the moving wheel's local frame.
export function tyre(d,x,z,r,j,big=false){
 const s=Math.sign(z),side=big?.135:.111;
 const rim=r*.605,n=Math.round(2*r*80);
 d.bundle(j+1);
 const plane=(l,h,b,t,w,depth,m,area)=>{
  const u=z+s*w,v=z+s*(w+depth);
  const mat=d.dark&&m===54&&depth>.04?56:m;
  const a=d(x+l,b,Math.min(u,v),x+h,t,Math.max(u,v),mat,area);
  return d.skin?d.skin(a,m===37?12:28):a;
 };
 const rubbers=[],discs=[];
 // Model an annulus. A wheel this size has about twelve kilos of
 // rubber, cord and steel belts. The enclosed air has negligible mass.
 for(let i=0;i<n;i++){
  const y0=2*r*i/n,y1=2*r*(i+1)/n;
  const q=(y0+y1)*.5-r,outer=Math.sqrt(Math.max(0,r*r-q*q));
  const inner=Math.sqrt(Math.max(0,rim*rim-q*q));
  if(inner<.005)rubbers.push(plane(-outer,outer,y0,y1,-side,2*side,37,148));
  else{
   rubbers.push(plane(-outer,-inner,y0,y1,-side,2*side,37,148));
   rubbers.push(plane(inner,outer,y0,y1,-side,2*side,37,148));
   const cut=Math.max(0,inner-.027);
   if(cut>.005){
    discs.push(plane(-inner,-cut,y0,y1,-.069,.182,54,201));
    discs.push(plane(cut,inner,y0,y1,-.069,.182,54,201));
    discs.push(plane(-cut,cut,y0,y1,-.025,.091,11,194));
    if(d.dark)discs.push(plane(-cut,cut,y0,y1,.066,.047,56,105));
   }else discs.push(plane(-inner,inner,y0,y1,-.069,.182,54,201));
  }
 }
 // Pressed fleet wheels use a continuous perforated steel dish.
 // Leave open spokes on the alloy models and the heavy truck.
 if(!d.dark)for(let i=0;i<5;i++){
  const a=i*1.256637+.314,ux=cosine(a),uy=sine(a);
  const radius=rim-.032;
  for(let k=0;k<5;k++){
   const span=.05+(radius-.05)*k/4;
   const u=span*ux,v=r+span*uy,w=.034-.003*k;
   discs.push(plane(u-w,u+w,v-w,v+w,.066,.059,54,95));
  }
 }
 discs.push(plane(-.068,.068,r-.061,r+.061,.088,.045,54,16));
 discs.push(plane(-.032,.032,r-.033,r+.031,.133,.0125,56,14));
 // Rotor spindle connects the wheel to its suspension.
 discs.push(plane(-.067,.067,r-.061,r+.061,-side-.184,side+.191,29,34));
 for(const [bag,kg] of [[rubbers,big?26.1:11.2],[discs,big?33.75:17.62]]){
  d.weigh(bag,kg);
 }
 d.bundle(0);
}
// A door, a radiator and a seat retain their material rather than being
// a skinned whole. Running gear is carried separately from coachwork.
export function register(s,d,side,model,truck=false){
 const runs=d.take(),n=s.add('vehicle',runs,null,0,{tag:model});
 n.drive={side,origin:d.pt(0,0,0),truck};
 return n;
}
