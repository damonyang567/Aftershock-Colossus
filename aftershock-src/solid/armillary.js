// Castings in Palm Court. Each entry refers to complete original stock.
// If the globe, a planet or a single orbit is hit, only its own die is
// retired. A sheet of foliage is never part of a casting.
import {dims} from './runs.js';
const turn=2*Math.PI;
export function courtPieces(n,x,z,planter=false){
 const groups=new Map();
 for(const a of n.peek()){
  const m=a[6],u=(a[0]+a[3])/160-x,h=(a[1]+a[4])/160,w=(a[2]+a[5])/160-z;
  let key;
  if(planter){
   if(m===7)key='brick';
   else if(m===28)key='coping';
   else if(m===2)key='soil';
   else if(m===38||m===39)key='flower'+(Math.floor(Math.atan2(w,u)*12/turn+12)%12);
   else continue;
  }else{
   if(m===20)key='granite';
   else if(m===28)key='step';
   else if(m===35)key=h<.7?'pool':'shaft';
   else if(m===55&&a[8]>.5)key='pivot'+((u>0?2:0)+(Math.abs(u)>1.28?1:0));
   else if(m===55){
    const r=u*u+(h-2.61)**2+w*w;
    key=h<1?'seat':r<.6?'sun':r<1.62?'meridian':'inclined';
   }else if(m===24)key='ecliptic';
   else if(m===62||m===18||m===32)key='planet'+m;
   else continue;
  }
  let part=groups.get(key);
  if(!part){
   part={x,y:0,z,garden:key,stock:[],m};groups.set(key,part);
  }
  part.stock.push(a);
 }
 const parts=Array.from(groups.values());
 for(const p of parts)if(p.m===38||p.m===39){
  const a=dims(p.stock);
  p.x=(a[0]+a[3])/160;p.y=a[1]/80;p.z=(a[2]+a[5])/160;
  p.h=a[4]-a[1];p.garden='flower';
 }
 return parts;
}

const dies=new Map();
export function courtForm({garden,m,h,x,z}){
 // Whole flowers in a bed share a palette, with smaller drifts of
 // colour around the bowls. Keep the same dies and collision stock.
 const bloom=garden==='flower'?(x< -11?0:8)+(z>85?4:0)+(Math.round(x*4+z*3)&3):0;
 const key=garden+'/'+m+'/'+h+'/'+bloom;
 if(dies.has(key))return dies.get(key);
 const points=[],faces=[];
 function point(x,y,z,u,v,w,tone){
  const k=127/Math.hypot(u,v,w);
  return points.push([x,y,z,Math.round(u*k),Math.round(v*k),Math.round(w*k),tone])-1;
 }
 function side(a,b,finish){
  for(let i=0;i<a.length;i++){
   const k=(i+1)%a.length;faces.push([a[i],a[k],b[k],b[i],m,finish]);
  }
 }
 function cap(row,u,v,w,finish){
  // A turned lip ends with a sharp arris and a level bed.
  const a=row.map(i=>{const p=points[i];return point(p[0],p[1],p[2],u,v,w,p[6]);});
  for(let j=1;j<a.length-2;j+=2)faces.push([a[0],a[j],a[j+1],a[j+2],m,finish]);
 }
 function turnProfile(n,levels,hollow=false){
  let start,last;
  for(const [r,y,tilt,age=0,finish] of levels){
   const a=tilt*turn/360,u=Math.cos(a),v=Math.sin(a),ring=[];
   for(let i=0;i<n;i++){
    const angle=i*turn/n,c=Math.cos(angle),s=Math.sin(angle);
    // Small differences between adjacent pieces of stone and rubbed
    // bronze. The colour stays fixed in the material when lifted.
    const patina=age&&((i*7+3)%13<9)?(m^age):0;
    ring.push(point(c*r,y,-s*r,c*u,v,-s*u,patina));
   }
   if(last)side(last,ring,finish);else start=ring;
   last=ring;
  }
  if(hollow)side(last,start);
  else{cap(start.reverse(),0,-1,0);cap(last,0,1,0,garden==='pool'?0x6f1:0);}
 }
 function orbit(k){
  const r=1.07+k*.21,dy=[1,.46,-.38][k],dz=[0,.89,.925][k],s=Math.hypot(dy,dz),a=dy/s,b=dz/s;
  // Square the meridian ends against the post. A radial end cut
  // leaves the outside of the bar hanging beyond the tapered cheek.
  // Keep a full socket even on the coarsest version of the post.
  const cheek=.291,gap=k?0:Math.asin(cheek/r),n=k?88:72;
  let first,last;
  for(let j=0;j<=(gap?n:n-1);j++){
   const angle=-turn*.25+gap+j*(turn-2*gap)/n,c=Math.cos(angle),t=Math.sin(angle);
   const row=[],end=gap&&(j===0||j===n);
   // A round bar. Its section and the normals use the same radius.
   // The bronze finish supplies wear in rest space around the full loop.
   for(let l=0;l<6;l++){
    const theta=l*turn/6,u=Math.cos(theta),v=-Math.sin(theta);
    const radius=r+.026*u,f=.026*v;
    const x=end?Math.sign(c)*cheek:c*radius;
    const h=end?-Math.sqrt(radius*radius-x*x):t*radius;
    row.push(point(x,2.61+h*dy-b*f,h*dz+a*f,
     x/radius*u,h/radius*a*u-b*v,h/radius*b*u+a*v,0));
   }
   if(last)side(last,row);else first=row;
   last=row;
  }
  if(!gap)side(last,first);
  else{
   cap(first.reverse(),-1,0,0);cap(last,1,0,0);
  }
 }
 if(garden==='granite')turnProfile(56,[[1.785,.15,-32,29],[1.82,.174,-4],[1.82,.299,9],[1.802,.321,59],[1.788,.325,87]]);
 else if(garden==='step')turnProfile(56,[[1.612,.325,-16,20],[1.64,.345,-6],[1.64,.53,8],[1.625,.556,59],[1.607,.5625,88]]);
 else if(garden==='pool'){
  // A rolled upstand contains the shallow, slightly recessed mirror.
  turnProfile(56,[[1.476,.5625,-15,29],[1.488,.607,0],[1.478,.625,62,55],
   [1.447,.625,110,55],[1.432,.613,147],[1.418,.612,90]]);
 }else if(garden==='seat')turnProfile(32,[[.453,.611,-33,29],[.48,.638,-7],[.48,.695,3,24],
  [.469,.706,37],[.473,.754,-3],[.455,.775,69]]);
 else if(garden==='shaft')turnProfile(22,[[.306,.775,-21],[.309,.809,12],[.304,.842,12,29],
  [.308,2.005,-9],[.31,2.023,-17,11],[.31,2.069,19],[.302,2.075,72]]);
 else if(garden==='sun'){
  const rings=[];
  for(let i=-8;i<=8;i++){
   const a=turn*i/34,c=Math.cos(a),s=Math.sin(a);
   rings.push([.55*c,2.61+.55*s,a*360/turn]);
  }
  // The spun shell is continuous through the equator. Reinvest the
  // former bead stations along the silhouette of the sphere.
  turnProfile(36,rings);
 }else if(garden==='meridian')orbit(0);
 else if(garden==='ecliptic')orbit(1);
 else if(garden==='inclined')orbit(2);
 else if(garden.startsWith('pivot')){
  const index=Number(garden.slice(5)),sign=index<2?-1:1,r=index%2?1.28:1.07;
  turnProfile(8,[[.03,r+.012,-18,24],[.022,r+.059,7,29],[.022,r+.151,-7,29],[.03,r+.198,18,24]]);
  for(const p of points){
   const [x,y,,u,v]=p;
   p[0]=sign*y;p[1]=2.61-sign*x;p[3]=sign*v;p[4]=-sign*u;
  }
 }
 else if(garden==='brick')turnProfile(36,[[1.45,.15,-9,29],[1.45,.5375,9],[1.28,.5375,166],[1.28,.15,193]],true);
 else if(garden==='coping')turnProfile(44,[[1.494,.5375,-55,20],[1.52,.557,-12],[1.52,.637,9],
   [1.497,.6625,75],[1.26,.6625,106],[1.24,.643,167],[1.24,.5375,199,20]],true);
 else if(garden==='soil')turnProfile(22,[[1.269,.2,-20],[1.269,.513,48],[.45,.513,137],[.45,.2,192]],true);
 else if(garden==='flower'){
  // A tilted, opening cup. The petal tips alternate in height.
  const lower=[],upper=[];
  for(let k=0;k<6;k++){
   const a=turn*k/6+.59*bloom,c=Math.cos(a),s=-Math.sin(a),tip=k%2?.72:1.;
   lower.push(point(c*.023,0,s*.023,c,-.51,s,0));
   upper.push(point(c*.065+.009*Math.sin(bloom),h/80*tip,s*.065,c,.58,s,0));
  }
  side(lower,upper);
  for(const row of [lower.reverse(),upper]){
   faces.push([row[0],row[1],row[2],row[3],m],[row[0],row[3],row[4],row[5],m]);
  }
 }
 else{
  const i=m===62?0:m===18?1:2,t=(26*i+4)*turn/100,r=1.07+i*.21;
  const x=r*Math.cos(t),y=2.61+r*Math.sin(t)*[1,.46,-.38][i],z=r*Math.sin(t)*[0,.89,.925][i];
  turnProfile(12,[[.029,-.124,-76],[.089,-.09,-43],[.121,-.04,-19],[.126,.009,5],[.099,.077,39],[.052,.117,71]]);
  for(const p of points){p[0]+=x;p[1]+=y;p[2]+=z;}
 }
 // These are surface IDs, not wear on the physical stock. fitDial
 // retires the finish along with just the casting that was struck.
 if(m===55||m===24||garden==='shaft'){
  for(const face of faces)face[5]=garden==='shaft'?0x6f3:0x6f2;
 }else if(garden==='flower'){
  const hue=[39,39,23,39,32,23,23,38,39,38,38,32,39,39,39,38][bloom];
  for(const p of points)p[6]=p[1]===0?m^58:(m^hue)|(hue===23?128:0);
 }
 const form={points,faces};dies.set(key,form);return form;
}
