// Trees grow in overlapping stands. Each trunk carries a helix of open,
// bent boughs, with dark inner needles and brighter growing tips.
import {nearRoad} from './terrainRoads.js';
const bark=[.077,.04,.017];
const larch=[.119,.164,.03],pine=[.057,.119,.026],fir=[.023,.077,.037];
function crown(d,x,y,z,h,r,detail,tint,random){
 const light=.7+.58*random(),lean=(random()-.5)*.19*h,drift=(random()-.5)*.13*h;
 const phase=random()*6.283,high=tint===larch;
 const shade=(k)=>[tint[0]*k*light,tint[1]*k*light,tint[2]*k*light,27];
 if(!detail){
  // Three overlapping sprays at different heights read as a broken
  // canopy on a ridge. The tips facing the afternoon sun are warmer.
  const foot=[[x,y-.14*h,z],shade(.35),[0,1,0]];
  let u=Math.cos(phase),v=Math.sin(phase);
  for(let i=0;i<3;i++){
   const w=r*(1.04+.37*random()),k=.11+.19*i+.15*random();
   const t=i===2?1:k+.32+.22*random();
   const sun=.88+.39*Math.max(0,.68*v-.73*u);
   const top=[[x+lean*t+w*u*.44,y+h*t,z+drift*t+w*v*.44],shade((.92+.61*t)*sun),[0,1,0]];
   const edge=[[x+w*u,y+h*(k+.12),z+w*v],shade(.81*sun),[u*.91,.42,v*.91]];
   const low=[[x+w*(.6*u+.7*v),y+h*(k-.12),z+w*(.6*v-.7*u)],shade(.48*sun),[.6*u+.7*v,.39,.6*v-.7*u]];
   d.slope(top,edge,low);
   d.slope(top,low,foot);
   const a=-.57*u-.8216*v;
   v=.8216*u-.57*v;
   u=a;
  }
  return;
 }
 const start=.14+random()*.14;
 const count=12;
 d.rail([x,y-1.64,z],[x+lean*.88,y+h*.88,z+drift*.88],h*.023,bark);
 // Folding a spray along its midrib lets the tip curl up separately
 // from the hanging fan. The windward and lee sides never form a ring.
 for(let i=0;i<count;i++){
  const t=(i+random()*.44)/count;
  const angle=phase+2.4*i+.58*(random()-.5);
  const u=Math.cos(angle),v=Math.sin(angle);
  const k=start+t*(.9-start);
  const span=.188*(1-.33*t);
  const w=r*(.78+random()*.54)*(high?.8+.35*Math.sin(t*3.14):1.02-.62*t*t);
  const sag=(.028+random()*.123)*(1-.6*t);
  const lit=(.72+.51*random())*(.73+.51*t);
  const p=(level,a,b,l,n)=>[[x+lean*level+w*(a*u-b*v),y+h*level,z+drift*level+w*(a*v+b*u)],shade(lit*l),n];
  const low=p(k-span*.32,-.16,-.27,.44,[u*.8,.6,v*.8]);
  const heel=p(Math.min(1,k+span),-.06,.08,1.19,[0,1,0]);
  const tip=p(k-sag+.093,1,.19,1.03,[u*.91,.42,v*.91]);
  const skirt=p(k-sag,.65,-.49,.59,[u*.7+v*.63,.35,v*.7-u*.63]);
  d.slope(heel,tip,skirt);
  d.slope(heel,skirt,low);
  const spray=p(k+.015,.64,.57,1.24,[u*.64-v*.61,.47,v*.64+u*.61]);
  d.slope(heel,spray,tip);
  if(i%2===0){
   const fork=p(k-sag+.055,1.08,-.72,1.12,[u*.69+v*.54,.48,v*.69-u*.54]);
   d.slope(heel,skirt,fork);
  }
 }
}
// Walk a permuted jittered grid to give both sides equal cover even
// when we reach the mesh budget. Leave steep rock faces exposed.
export function forest(d,height){
 let seed=381930;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let budget=50000;
 for(let i=0;i<16384&&budget>=46;i++){
  const cell=i*5023&16383,side=cell&1?1:-1;
  const u=66.5+((cell>>1&63)+random())*2.49,x=side*u;
  const z=-169+((cell>>7)+random())*1.98;
  // Keep clear of the occupied terraces and both switchback tunnels.
  if(u>73&&u<147&&z> -98&&z< -85)continue;
  if(u>146&&u<169&&z> -87&&z< -45)continue;
  if(x>85&&x<116&&z> -79&&z< -55)continue;
  if(x>66&&x<85&&z> -17&&z<16)continue;
  if(u>70&&u<116&&z> -90&&z< -75)continue;
  if(u>112&&u<150&&((z> -90&&z< -40)||(z>13&&z<58)))continue;
  if(x>68&&x<=85&&z> -76&&z< -16)continue;
  if(x>85&&x<127&&z> -65&&z<35)continue;
  if(x<0&&nearRoad(x,z))continue;
  const fold=Math.sin(.093*x+.062*z)+Math.sin(.127*z-.059*x)+.65*Math.cos(.22*x+.18*z);
  if(random()>.79+.35*fold-(z< -114?.31:0))continue;
  const y=height(x,z);
  if(!(y>1.1&&y<172)||z< -99&&y<44)continue;
  const dx=height(x+1,z)-height(x-1,z),dz=height(x,z+1)-height(x,z-1);
  const grade=dx*dx+dz*dz;
  if(grade>64||grade>20&&random()>.61)continue;
  const detail=u<94&&z> -100&&grade<9;
  const band=Math.sin(.12*x-.04*z)+Math.sin(.16*z+.07*x)+random()*.85;
  const tint=band>1.52&&y<85?larch:band>.36?pine:fir;
  const h=(6.8+random()*8.7)*(1-.0024*y)*(grade>12?.82:1)*(detail?.8:1);
  const radius=h*(.203+.12*random())*(tint===fir?.85:1);
  crown(d,x,y-.26,z,h,radius,detail,tint,random);
  budget-=detail?46:6;
 }
}
