// Degradation of a released bay. The normal impulse at each real
// contact records dissipated work in J/kg. Loose infill, fasteners
// and a bare reinforced plate have different remaining toughness.
import {islands} from './lattice.js';
import {mass} from './runs.js';
import {hash,limit} from './matter.js';
import {local} from './motion.js';
import {pieces} from './fracture.js';
import {ligament,spanning} from './band.js';
import {splitFloor} from './failure.js';

export function separation(b){
 let floor=false,casing=false,frame=false;
 for(const e of b.units){
  if(e.kind==='slab')floor=true;
  if(e.kind==='wall'||e.kind==='sash'||e.kind==='trim')casing=true;
  if(e.kind==='post')frame=true;
 }
 const disorder=.78+.44*hash(Math.floor(b.cx*80),Math.floor(b.cy*80),Math.floor(b.cz*80));
 const strength=frame?9.78:floor?6.16:5.32;
 if(b.stack)return (frame?8.62:casing?4.21:9.8)*disorder*(1.-.51*(b.section?.fault||0));
 if(b.units.length>1&&(frame||floor||casing))return strength*disorder;
 if(b.units.length===1){
  if(b.units[0].vessel)return (b.bounds[1]*.0125<b.units[0].vessel.y-.39?22400:43300)/b.kg;
  if(casing)return 11.5*disorder;
  if(spanning(b.units[0])){
   const face=ligament(b);
   return face?face.limit:Infinity;
  }
  if(floor||b.units[0].kind==='plate')return 17.81*disorder;
 }
 return Infinity;
}

// Loose stone, brittle finishes and metal frames can fail around a
// floor that is still in one piece. Prefer the plane through the best
// measured contact and conserve every run of embedded reinforcement.
export function detach(b,n,rest,hit,seed,fines,add,strip){
 const k=n.kind;
 let kg=0;
 for(const a of rest)kg+=mass(a);
 const energy=Math.max(b.work||0,.5*hit.speed*hit.speed);
 if(k==='slab'){
  const parts=splitFloor(rest,b,hit,seed,fines,n.girder);
  if(!parts){
   if(!spanning(n))return false;
   // Its seats are gone but its beam is still continuous.
   add(rest,'plate');return true;
  }
  for(const g of parts){
   // An opening or a previous bore may cut right through one lip.
   // A pulled-out rod can only follow the half it still touches.
   const cells=islands(g);
   if(cells.length===1){add(g,'plate');continue;}
   for(const piece of cells){
    let kg=0;for(const a of piece)kg+=mass(a);
    if(kg>206)add(piece,'plate');
    else for(const a of piece)fines.push(a);
   }
  }
  return true;
 }
 if(k==='sash'||kg<280||k==='trim'&&kg<690||k==='furniture'&&kg<660){
  for(const a of rest)fines.push(a);
  return true;
 }
 if(k==='trim'||k==='wall'||k==='stair'||k==='capital'){
  // Masonry and the parapet are unsupported in tension once the
  // anchors go. A thin facing breaks closer together than a lintel.
  const v=local(b,hit.x,hit.y,hit.z);
  const rock=k==='trim'||k==='wall';
  const num=rock&&kg>1800&&energy>4.11?3:2;
  // Adjacent bays get consecutive seeds. Decorrelate the first plane
  // tilt and crushed strip without adding cuts or changing the contact.
  const grain=rock?hash(seed,rest[0][0],rest[0][2]):0;
  const width=strip*limit((.77+Math.sqrt(energy)*.117)*(rock?.74+.52*grain:1),.6,1.5);
  const parts=pieces(rest,num,rock?(grain*4294967296)|0:seed,rock?6:8,v,fines,width);
  for(const g of parts){
   for(const a of g)if(a[6]!==11)a[7]=(a[7]&63)|(Math.min(30,11+Math.round(energy*1.7))<<6);
   add(g,'rubble');
  }
  return true;
 }
 return false;
}

// Give newly free pieces only a share of the elastic energy released
// by the crack. Use their common centre so a whole splitting plate
// cannot gain a net sideways or upward impulse from its own fracture.
export function recoil(pieces,b,hit){
 if(pieces.length<2||hit.staticFailure||hit.fatigue&&b.band)return;
 let kg=0,x=0,y=0,z=0;
 for(const q of pieces){
  kg+=q.kg;x+=q.kg*q.x;y+=q.kg*q.y;z+=q.kg*q.z;
 }
 x/=kg;y/=kg;z/=kg;
 let inertia=0;
 for(const q of pieces)inertia+=q.kg*((q.x-x)**2+(q.y-y)**2+(q.z-z)**2);
 const speed=hit.fatigue?Math.min(2.,hit.speed):Math.min(10.,hit.speed);
 const spread=Math.min(1.74,speed*Math.sqrt(.037*kg/Math.max(kg*.22,inertia)));
 for(const q of pieces){
  q.vx+=(q.x-x)*spread;q.vy+=(q.y-y)*spread;q.vz+=(q.z-z)*spread;
 }
}
