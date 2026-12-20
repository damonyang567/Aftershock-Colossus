// A height map of the remote skyline, built from exactly the same
// extrusions as the view. The centre uses the changing shadow volume
// instead, so collapsing a block uncovers its reflection across town.
import {horizon} from './solid/distance.js';
import {state} from './state.js';
const size=1152,profile=new Uint8Array(0);
export const textures={roofProfile:{size:[size,size],format:"rgba8unorm",source:profile}};
let drawn=0,coast=null,loading=null;
// Reuse one texture. Miami reaches almost 400 m from the origin so its
// cells are 75 cm instead of 50 cm. Construct its profile from the exact
// same shoreline generator as the worker, only when a player goes there.
export function step(){
 const map=state.game===102?102:2;
 if(drawn===map)return;
 let skyline;
 if(map===102){
  if(!coast){
   loading??=import('./miami/horizon.js').then(m=>{coast=m.horizon;},()=>{loading=null;});
   // A page may arrive from Meridian. Remove its old towers during the
   // transition, including on a slow connection or a failed import.
   if(drawn){upload([],60);drawn=0;}
   return;
  }
  const site={};
  coast(site);skyline=site.far;
 }else skyline=horizon(true);
 upload(skyline,map===102?60:40);
 drawn=map;
}
function upload(skyline,units){
 // Bound the temporary allocation without changing the profile.
 let rows=size/2;
 for(let first=0;first<size;){
  let roof;
  try{roof=new Uint32Array(size*rows);}
  catch(error){
   // A device may refuse the second band after accepting the first.
   // Keep the same skyline and resume at the first unpainted row.
   if(!(error instanceof RangeError)||rows<=9)throw error;
   rows/=4;continue;
  }
  drawBand(skyline,first,rows,roof,units);
  gpu.writeTexture(profile,[0,first],[size,rows],new Uint8Array(roof.buffer));
  first+=rows;
 }
}
function drawBand(skyline,first,rows,roof,units){
 for(const a of skyline){
  const facade=a[6]>=64&&a[6]<76;
  let j0=Math.max(0,Math.round(a[2]/units+size*.5)),j1=Math.min(size,Math.round(a[5]/units+size*.5));
  // A shallow projecting glass return can fit between two samples.
  // Retain the cell at its own centre instead of losing that elevation.
  if(units===60&&facade&&j1===j0){j0=Math.floor((a[2]+a[5])/(2*units)+size*.5);j1=j0+1;}
  if(j1<=first||j0>=first+rows)continue;
  let i0=Math.max(0,Math.round(a[0]/units+size*.5)),i1=Math.min(size,Math.round(a[3]/units+size*.5));
  if(units===60&&facade&&i1===i0){i0=Math.floor((a[0]+a[3])/(2*units)+size*.5);i1=i0+1;}
  const height=Math.max(0,Math.min(255,Math.round(a[4]/units)));
  const material=height|((a[6]&255)<<8);
  const end=Math.min(j1,first+rows);
  for(let j=Math.max(first,j0);j<end;j++){
   const row=(j-first)*size,depth=Math.min(j1-j,j-j0+1,255);
   const stamp=material|(depth<<24);
   for(let i=i0;i<i1;i++){
    const k=row+i;
    if(height<(roof[k]&255))continue;
    // A roof or a plant room raises the silhouette, but its finish
    // must never replace the wall down to street level. Ignore the
    // sub-texel lip outside the footprint instead of extruding it.
    if(!facade){
     if(roof[k])roof[k]=(roof[k]&~255)|height;
     continue;
    }
    roof[k]=stamp|(Math.min(i1-i,i-i0+1,255)<<16);
   }
  }
 }
}
export const shader=`
fn roofColumn(p:vec2f)->vec4f{
 if(all(abs(p)<vec2f(47.95))||(p.y< -48.&&p.y> -159.95&&abs(p.x)<63.95)){
  let c=blockColumn(vec3f(p.x,0.,p.y));
  let yh=vec4f(32.)-vec4f(countLeadingZeros(c));
  var top=select(vec4f(0.),yh+vec4f(0.,32.,64.,96.),c>vec4u(0u));
  return vec4f(max(max(top.x,top.y),max(top.z,top.w))*select(.25,.5,p.y< -48.),66.,2.,1.);
 }
 // The liner and Sweet Hollow never borrow Meridian's office towers.
 let map=cityFxPaint[196].x;
 if(map==5.||map==101.){return vec4f(0.);}
 if(map==102.){
  // Only the banks across open water are static. Reflections in the
  // playable district remain free of buildings after their demolition.
  if(p.x> -278.&&p.y> -270.&&p.y<224.){return vec4f(0.);}
  if(any(abs(p)>=vec2f(432.))){return vec4f(0.);}
  let cells=vec2i(floor(p*(4./3.)))+vec2i(576);
  return textureLoad(roofProfile,cells,0)*vec4f(191.25,255.,191.25,191.25);
 }
 let u=vec2i(floor(p*2.))+vec2i(576);
 let c=textureLoad(roofProfile,u,0);
 return c*vec4f(127.5,255.,.5*255.,.5*255.);
}
fn skySector(p:vec3f,dir:vec2f)->f32{
 let a=(roofColumn(p.xz+dir*9.5).x-p.y)/9.5;
 let b=(roofColumn(p.xz+dir*19.).x-p.y)/19.;
 let c=(roofColumn(p.xz+dir*39.).x-p.y)/39.;
 let h=max(0.,max(a,max(b,c)));
 return 1.-h*inverseSqrt(1.+h*h);
}
fn skyAccess(p:vec3f,n:vec3f)->f32{
 let f=n.xz;
 if(abs(n.y)>.12){return .831;}
 let d=vec2f(f.y,-f.x);
 return .45*skySector(p,f)+.275*(skySector(p,f*.6+d*.8)+skySector(p,f*.6-d*.8));
}
// Whether the sun clears the roofs before a point of a wall, its own too.
fn roofSun(p:vec3f)->f32{
 var open=1.;
 for(var i=0;i<5;i++){
  let q=p+cityFxSun.xyz*array<f32,5>(1.3,4.1,11.,27.,61.)[i];
  open*=smoothstep(-.4,.4,q.y-roofColumn(q.xz).x);
 }
 return open;
}
// Octave-spaced hits, then refine the first crossing. Far panes see
// the facing building, sky above its roof, and the street below.
fn skylineRay(p:vec3f,n:vec3f,dir:vec3f)->vec4f{
 let origin=p+n*.54;
 let flat=max(.16,length(dir.xz));let walk=dir/flat;
 var last=0.;
 var dist=3.7;
 var steps=10;
 var bank=1e6;
 var limit=1e6;
 if(cityFxPaint[196].x==102.&&origin.x> -278.&&origin.z> -270.&&origin.z<224.){
  // Test four banks in parallel. Jump across the bay in one step and
  // stop at the last possible roof. In particular a reflection of the
  // open Atlantic never pays to march across hundreds of metres of sea.
  let inv=1./select(walk,vec3f(.00001),abs(walk)<vec3f(.00001));
  let x0=(vec4f(-396.,-398.,-396.,-34.)-origin.x)*inv.x;
  let x1=(vec4f(-283.,181.,-78.,68.)-origin.x)*inv.x;
  let z0=(vec4f(-248.,-409.,238.,231.)-origin.z)*inv.z;
  let z1=(vec4f(194.,-276.,371.,349.)-origin.z)*inv.z;
  let y0=vec4f((.03-origin.y)*inv.y);
  let y1=(vec4f(188.,117.,109.,50.)-origin.y)*inv.y;
  let near=max(vec4f(0.),max(min(x0,x1),max(min(z0,z1),min(y0,y1))));
  let far=min(max(x0,x1),min(max(z0,z1),max(y0,y1)));
  let valid=near<far;
  if(any(valid)){
   let begin=select(vec4f(1e6),near,valid);
   let end=select(vec4f(0.),far,valid);
   bank=min(min(begin.x,begin.y),min(begin.z,begin.w));
   limit=max(max(end.x,end.y),max(end.z,end.w));
   steps=34;
  }
 }
 for(var i=0;i<steps;i++){
  if(dist>=bank||i==10){
   if(last<bank){last=bank;dist=bank+min(6.,.5*(limit-bank));}
   if(dist>limit){break;}
  }
  let pt=origin+dist*walk;
  if(pt.y<.03){return vec4f(.037,.038,.041,dist);}
  var hit=roofColumn(pt.xz);
  if(hit.x>pt.y){
   var first=dist;
   for(var j=0;j<3;j++){
    let step=(last+first)*.5;let q=origin+walk*step;
    let other=roofColumn(q.xz);
    if(other.x>q.y){hit=other;first=step;}else{last=step;}
   }
   let edge=origin+first*walk;
   let u=select(edge.x,edge.z,hit.z<hit.w);
   let curtain=hit.y>=71.5;
   let wall=skylineStone(u32(round(hit.y))-64u);
   let grid=abs(fract(vec2f(u/select(2.25,1.68,curtain),(edge.y-.15)/3.328))-.5);
   let inset=select(vec2f(.284,.307),vec2f(.45,.366),curtain)-grid;
   let glass=smoothstep(-.052,.052,min(inset.x,inset.y))*smoothstep(.24,.72,hit.x-edge.y);
   let sun=roofSun(edge);
   let h=.51+.49*smoothstep(0.,14.,edge.y);
   let face=mix(wall,select(vec3f(.064,.091,.109),vec3f(.131,.202,.246),curtain),glass);
   let haze=min(.14,first*.00082);
   return vec4f(mix(face*h*(.27+.64*sun),vec3f(.494,.607,.743),haze),first);
  }
  last=dist;
  dist=select(dist*1.342+1.76,dist+9.5,dist>=bank);
 }
 return vec4f(0.);
}
`;
