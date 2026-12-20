import {pen,gauges} from '../solid/kit.js';
import {cistern} from '../solid/reservoir.js';
import {club,yAt} from './plan.js';
import {outlets,advanceOutflow,readOutflow} from './outflow.js';

// A 16.6 m suspended pool between the two lobbies. One 2.04 m gallery
// along its south edge, a clear-glass spill face overlooking the drive.
// Test only after a cut. Each patch imposes its own pressure head and
// elevation on the same discharge calculation as a city water tower.
const X=44,Y=yAt(club)-1.4,Z=-65.8,A=8.3,B=1.96,depth=1.27;
function apertures({field},v){
 const ports=[];
 let low=Infinity;
 function test(x,y,z,dx,dy,dz,area,elevation){
  if(field.ray(x,y,z,dx,dy,dz,dy?.29:.235,false))return;
  ports.push({x:x+dx*.24,y:y+dy*.31,z:z+dz*.24,dx,dy,dz,elevation,area,speed:0,flow:0});
  low=Math.min(low,elevation);
 }
 const w=A/65,d=B/16,h=depth/13;
 for(let j=0;j<13;j++){
  const at=h*(j+.5);if(at>v.level)break;
  for(const e of [-1,1]){
   for(let x=-65;x<65;x++)test(X+(x+.5)*w,Y+at,Z+(B-.031)*e,0,0,e,w*h,at);
   for(let z=-16;z<16;z++)test(X+(A-.031)*e,Y+at,Z+(z+.5)*d,e,0,0,d*h,at);
  }
 }
 for(let x=-65;x<65;x++)for(let z=-16;z<16;z++)
  test(X+(x+.5)*w,Y+.03,Z+(z+.5)*d,0,-1,0,w*d,0);
 v.ports=ports;v.low=low;v.outlets=outlets(ports,field,v.level);
 return ports.length;
}
export function skyPool(s,wings){
 const f=s.frame('Sail Club Sky Pool'),d=pen(X,Y,Z);
 const seats=[];
 for(const sign of [-1,1]){
  const a=sign*8.109;
  const wing=wings[sign<0?0:1];
  const floor=wing.nodes.filter(n=>n.kind==='slab'&&n.seat===club&&n.bay===1)[0];
  const pair=[];
  for(const z of [-1.47,3.33]){
   d(a-.344,-1.33,z-.333,a+.344,-.209,z+.333,6);
   const n=d.send(s,'post',f,0,0,{strength:21e6,tag:'Pool bearing'});pair.push(n);
  }
  seats.push({floor,pair,cells:floor.data.cells});
 }
 // The porcelain-faced steel haunch turns into a box around the
 // bearings. Give the four concrete cores their own cells.
 for(const sign of [-1,1]){
  const piece=(a,b,low,near,far,gauge)=>{
   const x=sign*a,u=sign*b;
   d(Math.min(x,u),low,near,Math.max(x,u),-.21,far,34)[8]=gauge;
  };
  for(let j=0;j<11;j++){
   const x=7.7625-2.25*j/11;
   piece(x-2.25/11,x,-.31-.99*(1-j/11)**2,-2.1125,4.15,.176);
  }
  piece(7.7625,8.5,-1.3,-2.1125,-1.8,.073);
  piece(7.7625,8.5,-1.3,-1.1375,3,.073);
  piece(7.7625,8.5,-1.3,3.6625,4.15,.073);
 }
 // Two structural glass panels seal the basin between the haunches.
 // The laminate replaces 125 mm of concrete and 87.5 mm of lining
 // at the same mass per square metre. A steel tee joins the panels.
 const span=5.5,clearance=1.9;
 const plate=(x,z,u,v)=>{
  d(x,-.21,z,u,-.089,v,6);
  d(x,-.089,z,u,0,v,62);
 };
 plate(-8.5,-2.12,-span,2.094);
 plate(span,-2.12,8.5,2.094);
 plate(-span,-2.12,span,-clearance);
 plate(-span,clearance,span,2.094);
 for(const e of [-1,1]){
  const x=e*span*.5;
  d(x-span*.5,-.21,-clearance,x+span*.5,0,clearance,10)[8]=.679;
 }
 d(-.0375,-.3125,-2.0875,.0375,-.21,2.0875,11)[8]=.056;
 for(const e of [-1,1]){
  const z=e*2.023;
  for(let j=0;j<12;j++){
   const x=-A+j*A/6;
   d(x,0,z-.056,x+A/6,1.399,z+.056,10)[8]=.35;
  }
  d(-8.5,1.399,z-.063,8.5,1.44,z+.063,55)[8]=.144;
  const x=e*(A+.059);
  d(x-.059,0,-2.116,x+.059,1.4,2.08,10)[8]=.35;
 }
 const vessel=d.send(s,'slab',f,1,0,{tag:'Glass pool shell'});vessel.girder=1.04;
 const v=cistern(vessel,X,Y,Z,2.47,depth);
 v.area=4*A*B;v.full=v.litres=v.last=v.area*1000*depth;
 v.openings=apertures;
 // Leave the pool open throughout its length. Cut the water-side glazing
 // without needing to break the separately supported footway.
 d(-8.5,1.17,2.098,8.5,1.4,4.19,28)[10]=5;
 // An open steel frame carries the deck back to the abutments.
 // The four mullions line up with the glass joints, leaving a clear
 // shot from the avenue. Light catches the lower edge at night.
 const edge=8.1375;
 d(-edge,-.21,2.1,edge,-.0375,2.35,11)[8]=.144;
 d(-edge,1.0625,2.1,edge,1.17,2.375,11)[8]=.1875;
 for(const e of [-1,1])for(const joint of [2,4]){
  const x=e*joint*A/6;
  d(x-.04375,-.0375,2.1375,x+.04375,1.0625,2.3125,54)[8]=.237;
 }
 d(-edge,-.1375,2.35,edge,-.075,2.4,50)[8]=.065;
 for(const e of [-1,1]){
  const x=e*8.311;d(x-.175,-.21,2.095,x+.175,1.17,4.19,6);
 }
 d.send(s,'beam',f,1,0,{tag:'Pool gallery'});
 // A flush bronze shoe, low-iron panels and a slender handrail. The
 // ends butt into the two bronze door jambs. A recessed line of light
 // leaves the spill face clear.
 const end=8.425,panels=8,pitch=2*end/panels;
 d(-end,1.4,4.0875,end,1.45,4.1875,55);
 for(let j=0;j<panels;j++){
  const x=-end+j*pitch;
  if(j)d(x-.0125,1.45,4.1,x+.0125,2.45,4.175,55);
  d(x+(j?.0125:0),1.45,4.125,x+pitch-(j<panels-1?.0125:0),2.45,4.15,10);
 }
 d(-end,2.45,4.0875,end,2.5125,4.1875,55);
 d(-end,2.425,4.0875,end,2.45,4.1,18)[8]=.065;
 d(-8.5,1.19,4.19,8.5,1.25,4.2375,18)[8]=.065;
 d(-8.5,-.2,-2.175,8.5,-.15,-2.125,55);
 d(-8.5,-.15,-2.15,8.5,-.1,-2.125,50)[8]=.065;
 s.add('trim',gauges(d.take(),'trim'),f,1,{bay:0,tag:'Glass rail'});
 s.pool={vessel,seats,f};
}
export function cascade(w){
 const s=w.solver,pool=s.site.pool,{vessel,seats,f}=pool,v=vessel.vessel;
 if(v.outlets||pool.fall)advanceOutflow(pool,v,s.f);
 if(vessel.loose){
  // The intact slab is no longer a horizontal bath. Finish ejecting
  // what remains, carrying the rotation and velocity of the falling deck.
  if(!v.broken&&v.litres>.001)s.water.rupture(v);
  return;
 }
 for(const a of seats){
  if(a.released||!a.floor.loose&&a.floor.data.cells>a.cells*.27)continue;
  a.released=true;
  for(const p of a.pair)if(!p.loose){p.failed=true;p.area=0;s.fail(p);}
  f.dirty=true;
 }
}
export function poolStatus(w){
 const pool=w.solver.site.pool,n=pool.vessel,v=n.vessel;
 const status={level:n.loose?0:v.level,broken:n.loose,litres:Math.round(v.litres)};
 if(pool.fall)status.spill=readOutflow(pool.fall,w.solver.f,status.level);
 return status;
}
