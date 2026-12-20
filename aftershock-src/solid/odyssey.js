import {marinaLocker} from '../od/marinaLocker.js';
import {towelService} from '../od/towelService.js';
import {lip,outer,railEnds} from '../od/balcony.js';
import {musicGuards} from '../od/musicHall.js';
import {liners} from '../od/liners.js';
import {appendWheelhouse} from '../od/wheelhouseStair.js';
import {sunPanel} from '../od/sternAccess.js';
import {grand} from './grand.js';
import {Builder} from './frame.js';
import {box,rayBox,U} from './runs.js';
import {parkedRides,skiRound} from '../od/parked.js';
import {quarterdeck} from '../od/quarterdeck.js';
import {visit} from '../od/scene.js';
import {shipContacts} from './shipContacts.js';
import {slideStock,peelSlide,spans} from '../od/slideStock.js';

// Geometry is deterministic. A late arrival or a reset gets fresh damageable
// bodies in exactly the same order, without running the decorative builders
// again. The cache contains only construction coordinates, never live parts.
let shipBlueprint;
function fixtures(piano,solid,slide){
 if(!shipBlueprint){
  const records=[];
  const skip=()=>{};
  visit({slide(lane){records.push({lane});},solid(...args){records.push(args);},piano(...args){records.push({piano:grand(...args)});},
   tag:skip,box:skip,quad:skip,tri:skip,tube:skip,line:skip,ell:skip});
  shipBlueprint=records;
 }
 for(const a of shipBlueprint){
  if(a.piano)piano(a.piano);
  else if(a.lane!=null)slide(a.lane);
  else solid(...a);
 }
}

// The decorative mesh and the collision model both use ship coordinates.
// Keep the moving doors and glazing separate so a release removes the
// entire obstruction, even when a projectile only clips its edge.
export function odyssey(level,panes=true,service=false){
 const site=new Builder();
 site.playArea=[-125,-32,-250,125,112,250];
 site.far=[];
 site.prepareContacts=shipContacts;site.shipTeak=true;site.slideIds=[];
 site.gates=shipStock((a,tag,parked,profile)=>site.add(a[6]===10||a[6]===47?'glass':'wall',profile||[a],null,0,{pinned:true,tag}),rows=>{site.piano=site.add('wall',rows.map(row=>row.slice()),null,0,{pinned:true,tag:'Concert grand'});},site,panes);
 // Append after stock so common ship pieces keep identical network IDs.
 const add=(x,y,z,w,h,d,m,tag='Towel service')=>site.add('wall',
  [box(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,m)],null,0,{pinned:true,tag});
 if(service){towelService(null,add);marinaLocker(null,add);}
 // The lift and four fire cabinets stand proud of the motor deck walls.
 // Keep the service fixtures and all earlier ship IDs in place.
 add(3.5,6.66,40.34,3.68,3.32,.24,11,'Garage lift');
 for(const side of [-1,1]){
  add(3.5+.716*side,6.436,40.5075,1.39,2.872,.095,11,'Garage lift');
  for(const end of [-1,1])add(6.93*side,6.575,63.5+23.116*end,1.148,1.72,.217,11,'Fire cabinet');
 }
 engineFittings(site);
 site.launchSkip=a=>a.mat>=skiRound&&a.mat<skiRound+3?site.rideIds[a.mat-skiRound]:undefined;
 site.exactCrewRays=true;
 // A late contact must see the same parked stock and slide position,
 // even after destruction. Include the muzzle offset in the sight sweep.
 const targets=[...site.rideIds.map(id=>site.nodes[id]),site.piano].map(n=>{
  const bounds=n.bounds.map((v,i)=>v+(i<3?-U:U));
  if(n===site.piano)bounds[3]+=13*U;
  return bounds;
 });
 site.keepShotTick=a=>{
  if(a.tool!==0&&a.tool!==1&&a.tool!==9)return false;
  if(a.tool===0&&a.mat>=247&&a.mat<=249)return true;
  const {ox,oy,oz}=a;
  const ix=1/(a.x-ox||1e-12),iy=1/(a.y-oy||1e-12),iz=1/(a.z-oz||1e-12);
  return targets.some(b=>rayBox(b,ox,oy,oz,ix,iy,iz,1));
 };
 return site.ready();
}

// Closed hatch and vertical pipes on the forward engine-room wall.
// Append after both sets of service fixtures to keep existing ship IDs.
function engineFittings(site){
 const wall=(tag,rows)=>site.add('wall',rows,null,0,{pinned:true,tag});
 const steel=(x,width,y,top,z,front)=>box(x-width/2,y,z,x+width/2,top,front,11);
 wall('Engine hatch',[
  steel(-10.4,3.41,-5,-1.22,26.325,26.45),
  steel(-10.4,2.89,-5,-1.44,26.45,26.53),
  steel(-10.4,2.55,-4.9,-1.48,26.53,26.63),
  steel(-10.4,1.32,-2.37,-1.97,26.63,26.69),
  steel(-10.4,.2,-3.5,-3.3,26.63,26.87)
 ]);
 for(const x of [-13.75,-8.06,-4.82]){
  // Leave the gallery plate intact between the two lengths of pipe.
  const rows=[],z=26.94,r=.164,c=.085;
  for(const [y,top] of [[-4.98,.1875],[.4375,4.25]]){
   rows.push(steel(x,2*c,y,top,z-r,z+r));
   for(const side of [-1,1])rows.push(steel(x+side*(r+c)/2,r-c,y,top,z-c,z+c));
  }
  wall('Engine riser',rows);
 }
}

// The drawing cache needs the same immutable bounds and patch IDs even
// when the first snapshot it receives already contains holes.
export function shipStock(add,piano=()=>add(null),site,panes=false){
 function slide(lane){
  // Preserve all 49 original IDs per lane. The drawing cache only needs
  // to count those IDs, since a curved tube does not take a deck mask.
  for(let i=0;i<spans;i++){
   if(!site){add(null);continue;}
   const rows=slideStock(lane,i);
   const part=add(rows[0],'Waterslide',false,rows);
   part.peel=peelSlide;
   if(i===0)site.slideIds[lane]=part.id;
  }
 }
 function solid(x,y,z,w,h,d,m=11,tag='',parked=false,rim){
  if(!(w>0&&h>0&&d>0&&Number.isFinite(x+y+z+w+h+d)))return;
  const a=box(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,m);
  if(a[0]>=a[3]||a[1]>=a[4]||a[2]>=a[5])return;
  if(tag==='Atrium balcony')return add(a,tag,false,balconyStock(Math.sign(x),a[4]/U));
  if(tag==='Atrium elevator')return add(a,tag,false,elevatorStock(x,z));
  if(panes&&rim)return add(a,'Atrium glass',parked,windowStock(x,z,...rim));
  return add(a,tag,parked);
 }
 // Split the long walks into small independent plates. Edits to the
 // teak do not require rebuilding hundreds of metres of undamaged deck.
 const returns=[];
 function deck(x0,z0,x1,z1){
  for(let z=z0;z<z1;z+=12)for(let x=x0;x<x1;x+=12){
   const w=Math.min(12,x1-x),d=Math.min(12,z1-z);
   sunPanel(solid,x,z,w,d,returns);
  }
 }
 deck(-28,-73,28,-65);
 deck(-28,-65,-22,-47);deck(-16,-65,28,-47);
 deck(-28,-47,28,-19);
 deck(-28,-19,-9,26);deck(13,-19,28,26);
 deck(-28,26,28,174);
 for(let i=0;i<36;i++){
  const y=44-(i+1)*7/36;
  solid(-19,y-.125,-65+(i+.5)*.5,6,.25,.5,9,'Suite stairs');
 }
 // The stair has an open upper landing and a forward-facing entrance.
 // Side walls stop below the deck handrail so the suite remains accessible.
 for(const side of [-1,1]){
  solid(-19+side*3.06,40.955,-56,.16,8.33,18,11,'Stairwell');
  solid(side*27.55,44.56,-56,.2,1.12,34,11,'Deck railing');
  solid(side*27.55,44.56,111.29,.2,1.12,124.58,11,'Deck railing');
 }
 solid(-19,44.56,-46.91,6.12,1.12,.16,11,'Stair railing');
 solid(0,44.56,173.58,55.1,1.12,.2,11,'Stern railing');
 fixtures(piano,solid,slide);
 const gates={
  pool:solid(13,44.66,-10.5,.135,1.32,7,10,'Pool glass'),
  rail:solid(27.55,44.56,-10.5,.2,1.12,7,47,'Pool railing'),
  vault:solid(-6.47,18.8,0,.84,5.6,5.4,11,'Vault door'),
  lounge:solid(28.85,-1.9,-67.5,.2,3.2,5,47,'Observation glass')
 };
 // Keep all gate and vehicle IDs stable. The art pass visits the
 // same multipart berths but skips their independently drawn bodies.
 if(site)site.rideIds=parkedRides(site,box);
 else parkedRides({add(){add(null);return {};}},box);
 quarterdeck({solid,box(){},quad(){}});
 appendWheelhouse(solid);
 for(const close of returns)close();
 liners(null,solid);
 // Append the rails so the gates, treads and ride IDs keep their order.
 for(const side of [-1,1])for(const y of [39,44]){
  for(let i=y===44?1:0;i<lip.length-1;i++){
   const [a,b]=railEnds(y,i);
   balconyRail(add,side,y,a,b,true);
  }
  const end=lip[lip.length-1];
  balconyRail(add,side,y,end,[outer(end[1]),end[1]],false);
 }
 musicGuards(null,solid);
 return gates;
}

// The elevator glass has ten straight facets. Slice the two pairs of
// sloping sides into disjoint rows and keep the original construction ID.
function elevatorStock(x,z){
 const rows=[],angle=Math.PI/5,r=1.6;
 for(const side of [-1,1])for(let i=0;i<2;i++){
  const a=i*angle,b=a+angle;
  const low=r*Math.sin(a),high=r*Math.sin(b);
  const n=Math.ceil((high-low)/.05);
  for(let j=0;j<n;j++){
   const w=r*(Math.cos(a)+(Math.cos(b)-Math.cos(a))*(j+.5)/n);
   const v=z+side*(low+(high-low)*j/n),u=z+side*(low+(high-low)*(j+1)/n);
   rows.push(box(x-w,34,Math.min(u,v),x+w,48,Math.max(u,v),11));
  }
 }
 return rows;
}

// Keep one object per bay and the existing IDs for the gates and vehicles.
// The swept panes need shallow steps, not a solid box containing the entire
// diagonal. Adjacent steps meet on their long axis and never double-count
// material. The one-metre grid indexes them like any other wall.
function windowStock(x,z,dx,dz){
 const rows=[],wide=Math.abs(dx)>Math.abs(dz);
 const steps=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dz))/(z> -81?.06:.15)));
 const pad=steps===1?.065:.024;
 const w=Math.abs(dx)/(2*steps)+(wide?0:pad);
 const d=Math.abs(dz)/(2*steps)+(wide?pad:0);
 for(let j=0;j<steps;j++){
  const t=(j+.5)/steps-.5,X=x+dx*t,Z=z+dz*t;
  const band=(lo,hi,m=11)=>rows.push(box(X-w,lo,Z-d,X+w,hi,Z+d,m));
  if(z> -81)band(34,43.95);
  else{
   band(34,34.81);band(34.81,39.47,47);band(39.47,39.66);
   band(39.66,43.74,47);band(43.74,43.95);
  }
  band(43.95,47.58,47);band(47.58,48);
 }
 // The two side doors open onto the lower terrace. Attach each transom
 // to its forward neighbour without adding a new construction ID.
 if(Math.abs(x)===22&&z===-96.5){
  rows.push(box(x-.145,37.435,-94,x+.145,37.685,-90,11),
   box(x-.065,37.685,-94,x+.065,47.72,-90,47));
 }
 return rows;
}

// The inboard edge curves back by almost seven metres. A single rectangle
// left most of the aft corner unsupported and extended past the forward lip.
// One set of disjoint horizontal slices keeps each original floor ID.
function balconyStock(side,y){
 const rows=[];
 const slab=(u,v,b,a)=>rows.push(box(side>0?u:-v,y-.66,b,side>0?v:-u,y,a,11));
 for(let i=1;i<lip.length-1;i++){
  const [x,z]=lip[i],[X,Z]=lip[i+1],l=outer(z),r=outer(Z);
  const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(r-l))/.125);
  const edges=[z,Z];
  if(y===39&&(i===3||i===4))edges.push(railEnds(y,i)[i===3?1:0][1]);
  for(let j=1;j<n;j++)edges.push(z+(Z-z)*j/n);
  edges.sort((a,b)=>b-a);
  for(let j=1;j<edges.length;j++){
   const a=edges[j-1],b=edges[j],mid=(a+b)/2,t=(mid-z)/(Z-z);
   // The crossing already has a solid from x=4.62 to x=16.02.
   const u=y===39&&Math.abs(mid+89.2)<1.64?16.02:x+(X-x)*t;
   slab(u,l+(r-l)*t,b,a);
  }
 }
 return rows;
}
function balconyRail(add,side,y,[x,z],[X,Z],glass){
 const dx=X-x,dz=Z-z,wide=Math.abs(dx)>Math.abs(dz);
 const n=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dz))/.1)),rows=[];
 const w=Math.abs(dx)/(2*n)+(wide?0:.023),d=Math.abs(dz)/(2*n)+(wide?.023:0);
 for(let j=0;j<n;j++){
  const t=(j+.5)/n,u=side*(x+dx*t),v=z+dz*t;
  if(glass)rows.push(box(u-w,y,v-d,u+w,y+.94,v+d,47));
  rows.push(box(u-w,y+.94,v-d,u+w,y+1.025,v+d,11));
 }
 add(rows[0],glass?'Atrium glass':'Atrium rail',false,rows);
}
