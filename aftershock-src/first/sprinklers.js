// A dry riser from the hotel cistern. A burst bulb opens only its own
// bay. The valve keeps running for a few seconds after the last flame.
// Both the fitting and its supply can be knocked out of the building.
import {pen} from '../solid/kit.js';
import {sine,cosine} from '../solid/scalar.js';
export function install(site,f){
 const heads=[];
 for(let k=0;k<6;k++)for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const bay=i+j*4;
  if(bay===4)continue; // stair void
  const x=-10.6+i*4.2+2.925,z=-21.05+j*4.2+2.1,y=.15+3.46*(k+1)-.25;
  const d=pen(x,y,z);
  d(-.075,-.025,-.075,.075,0,.075,54);
  d(-.025,-.0875,-.025,.025,-.025,.025,55);
  for(const side of [-.0375,.025])d(side,-.15,-.0125,side+.0125,-.075,.0125,55);
  d(-.0125,-.1375,-.0125,.0125,-.0875,.0125,51);
  d(-.05,-.1625,-.05,.05,-.15,.05,55);
  const n=d.send(site,'fixture',f,k+1,bay,{tag:'Fire sprinkler'});
  heads.push({x,y:y-.18,z,n,k,until:0,start:-1});
 }
 site.riser={heads,tank:f.nodes.find(n=>n.vessel),hot:0};
}
function flowing(h){return h.n.count&&!h.n.loose&&!h.n.stamp;}
export function wet(s,f){
 const pipe=s.site.riser,v=pipe.tank?.vessel;
 if(!v||pipe.tank.loose||v.broken||v.litres<.1||(!s.fires.size&&s.f>pipe.hot))return;
 if(s.f%10)return;
 // Every head can wet its room and the strip under the adjoining beam.
 // Model the mist by its footprint. The larger drops enter the normal
 // water solver, where they splash, cool surfaces and collect in pools.
 for(const [id,fire] of s.fires){
  if(s.nodes[id].frame!==f||fire.age<8)continue;
  const k=Math.max(0,Math.min(5,Math.floor((fire.y-.15)/3.46)));
  let which,near=5.2*5.2;
  for(const h of pipe.heads){
   if(h.k!==k||!flowing(h))continue;
   const d=(fire.x-h.x)**2+(fire.z-h.z)**2;
   if(d<near){near=d;which=h;}
  }
  if(!which)continue;
  if(which.until<s.f){
   if(fire.age<32)continue;
   which.start=s.f;
  }
  which.until=s.f+145;pipe.hot=which.until;
  if(s.f-which.start>=45)s.water.douse(fire.x,fire.y,fire.z,.06);
 }
 for(const h of pipe.heads){
  if(h.until<s.f||!flowing(h))continue;
  const litres=Math.min(.24,v.litres);
  if(litres<.001)break;
  const phase=s.f*.204+h.n.id*.63;
  for(let b=0;b<3;b++){
   const angle=phase+b*2.094395,spread=2.2+b*1.65;
   s.water.release(h.x,h.y,h.z,cosine(angle)*spread,-1.25,sine(angle)*spread,litres/3,2);
  }
  if(s.f===h.start)s.emit(5,h.x,h.y,h.z,.54,47,0,-1,0);
  v.litres-=litres;v.level=v.litres/(1000*v.area);s.water.expelled+=litres;
  if(Math.abs(v.last-v.litres)>50){v.last=v.litres;f.dirty=true;f.revision++;}
 }
}
