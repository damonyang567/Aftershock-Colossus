// Last Ride Out's actual fall, gait and impact solver, retargeted onto the
// twelve street joints. The CPU visitor needs sole contact points, not the
// wardrobe, textures, instance buffers, projector or draw calls.
import {layout} from '../cast/wardrobe/layout.js';
import {soles} from './soles.js';
import {bindSuit,unbindSuit} from './suitContact.js';
import {animate,advanceGait,makeRows,hitTravel} from '../cast/actorMotion.js';
import {beginEyes,lightEyes,finishEyes,clearEyes} from '../cast/actorView.js';
import {residents} from '../cast/resident.js';
import {canineLunge} from '../cast/canineLunge.js';
import {poseFallback} from './motion.js';
import {placement} from './placement.js';
import {stageStrikes} from './contactInk.js';
import {state as game} from '../../state.js';

const quiet=()=>{},noop={setXYZW:quiet};
const locals=residents(advanceGait);
const lens={compact:true,position:{x:0,y:0,z:0}};
const rest=new Float32Array(192);
const neck=new Float64Array(3),hip=new Float64Array(3);
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
let animator,clock=-1,floor=0,complete=0;
function deck(){return floor+.004}
deck.cover=deck;
function build(){
 // The extrema of the compact shoe. All fourteen references below are
 // CPU-only placeholders for the visitor's mesh row IDs.
 const shoe={count:8,getX:i=>i&1?.067:-.067,getY:i=>i&2?.049:-.119,getZ:i=>i&4?.212:-.092};
 const attributes={position:shoe,streetFrame:noop,leftPrint:noop,rightPrint:noop,leftGrade:noop,rightGrade:noop};
 const parts=Array.from({length:62},(_,index)=>({index,count:0,material:{isShaderMaterial:index===52||index===57},geometry:{attributes}}));
 return animate((x,z,p)=>p.floor,lens,()=>deck,parts,new Uint8Array(242),{guard:quiet,effects:{}});
}
// Run the source display pass. Its hit-test visitor omits balance, gaze,
// reaching and follow-through, so it cannot provide the visible gait.
// Keep all neighbours in the donor stage, including those outside the
// camera. Skip only bodies still drawn by the existing special paths.
const eye={compact:true,position:lens.position};
const effects={begin:quiet,finish:quiet,strike:quiet,attach:quiet};
const room={};
let display,subject,paused=false;
function finish(){
 if(subject && fitted()){
  const g=subject.source;
  (g.streetPose??=new Float32Array(192)).set(rest);
  g.posed=true;
 }
 subject=null;
}
const surface={take:visit,begin(a){
 finish();
 const g=a.source,e=g.current;
 if(!e||g.kind>1||g.dead||a.dead||g.sink||g.excavation||g.action===10||g.action===11||
    e.falling||e.iceTicks>0&&!a.entry||e.standHeavy||g.crawl||a.crawl||a.entry&&e.action!==13)return false;
 complete=0;
 subject=a;
 return true;
}};
function street(){
 // Only the standard wardrobe's CPU channels. No decoded meshes, art,
 // GPU bindings or upload. Close and distant cuts share these matrices.
 const rows=makeRows(layout.slice(0,53),soles,null,null,null,1);
 return animate((x,z,p)=>p.floor,eye,()=>null,rows,null,{guard:quiet,effects,surface});
}
// A collapse carries the position at the shoulders, but no victim ID.
// Match a lethal cue to at most one newly falling, otherwise unclaimed
// actor. A Guard that survived, a blade cut and a water entry never match.
function markCrush(actors,world){
 const events=world?.events;
 if(!events?.length)return;
 for(let i=events.length-1;i>=0;i--){
  const p=events[i],age=world.time-p.at;
  if(age>.251)break;
  if(p.kind!==124||!(p.tier>0&&age>=-.001&&Math.round(p.at*20)>=(world.eventFloor||0)))continue;
  let best=.4*.4,target=null;
  for(const a of actors){
   const g=a.source;
   if(g.crushSeq===p.seq){target=null;break;}
   if(!g.dead||g.dead>.105||g.crushSeq||g.sink||a.entry||!a.impact?.kill||a.impact.point?.kind||
      p.y<g.y||p.y>g.y+1.55)continue;
   const d=(p.x-a.bankX)**2+(p.z-a.bankZ)**2;
   if(d<best){best=d;target=g;}
  }
  if(target)target.crushSeq=p.seq;
 }
}
// Compress the existing fall to the dust front, then ease through its
// rebound. Only the display actor's clock changes, never its bank age.
function crushClock(a){
 const g=a.source;
 if(!g.dead){if(g.crushSeq)g.crushSeq=0;return;}
 if(g.crushSeq)a.dead=g.dead<.18 ? .56*smooth(g.dead/.18) : .56+.43*(g.dead-.18);
}
let pending=0,wearCount=0;
export function resetFalls(){locals.clear();clock=-1;subject=display=null;paused=false;unbindSuit();pending=0;clearEyes();stageStrikes(null);}
export function prepareFalls(world,dt,cast,camera){
 clock=Math.max(world.time,Math.min(clock+dt,world.time+.1));
 // The original gait tracks each planted foot. On the shot frame the
 // actor may already be absent from the authority, so preserve this state.
 const actors=locals.update(world,dt,cast,clock);
 markCrush(actors,world);
 stageStrikes(actors);
 beginEyes();pending=actors.length;wearCount=0;
 if(!pending)finishEyes();
 for(const a of actors){crushClock(a);a.source.fallActor=a;a.source.posed=false;}
 if(paused||!actors.length||!camera?.at)return;
 eye.position=camera.at;
 try{
  display??=street();
  display(actors,clock,room,null,false);
  finish();
  bindSuit(world,actors,eye);
 }catch(error){
  // Keep the old path intact if the source rows are unavailable.
  for(const a of actors)a.source.posed=false;
  paused=true;subject=display=null;unbindSuit();
  if(typeof me!=='undefined'&&me?.builds)console.log('Street motion paused',String(error));
 }
}
function bone(j,v,shift=0,stretch=1){
 rest.set(v,j);
 for(let k=j;k<j+3;k++){rest[k+12]+=rest[k+4]*shift;rest[k+4]*=stretch;}
 complete|=1<<(j>>4);
}
function visit(mesh,matrix,zone,side,slot,bend){
 const n=mesh.index,v=matrix.elements;
 if(n>=53)return;
 if(n===34||n===35){hip[0]=v[12];hip[1]=v[13];hip[2]=v[14];}
 else if(n===16||n===17){neck[0]=v[12]-.097*v[4];neck[1]=v[13]-.097*v[5];neck[2]=v[14]-.097*v[6];}
 else if(n>=18&&n<=25)bone(0,v);
 else if(n>=44&&n<52)bone(16,v,-.097,.93);
 else if(n>=36&&n<=43){
  // The donor's trouser leg originates at the knee on both sides.
  const k=side>0?80:32;
  if(n&1)bone(k+16,v,0,.41/.428);
  else bone(k,v,.41,.41/.442);
 }else if(n===2||n===3){
  const k=side>0?112:64;
  bone(k,v,-.041);
  const h=k-16;
  for(let c=0;c<3;c++)rest[h+c+4]=(rest[h+c+12]-rest[k+c+12])/.428;
 }else if(n>=26&&n<=33){
  // One continuous source sleeve bends around the elbow at 30.5 cm.
  // The safe suit uses two joints, with the hand attached to the forearm.
  const k=side>0?160:128;
  bone(k,v);bone(k+16,v,-.305);
  const c=Math.cos(.63+bend),s=Math.sin(.63+bend);
  for(let i=0;i<3;i++){
   rest[k+20+i]=.916*(v[4+i]*c-v[8+i]*s);
   rest[k+24+i]=v[4+i]*s+v[8+i]*c;
  }
 }
}
function fit(a){
 const p=a.p;
 lens.position.x=p[0];lens.position.z=p[1]+4;
 floor=p.floor;complete=0;
 animator??=build();
 animator.trace(a,visit,clock);
 return fitted();
}
function fitted(){
 if(complete!==4095)return false;
 // The street shirt starts at the seat. Follow the throat, not a head
 // separated by a lethal impact. The two may be metres apart.
 for(let k=0;k<3;k++){
  rest[k+12]=hip[k];
  rest[k+4]=(neck[k]-hip[k])/.614;
 }
 return true;
}
function space(nav,g,x,z,range){
 if(!nav?.trace)return range;
 const h=nav.trace(g.x,g.y+.51*g.scale,g.z,x,0,z,range);
 return h?Math.max(0,(h.distance??h.d)-.16*g.scale):range;
}
function throwPath(g,a,nav){
 // An unforced fall follows the planted feet. Still stop the joints
 // at solid scenery, without manufacturing a bullet or redirecting it.
 if(!a.impact){
  const yaw=a.gait?.yaw??g.yaw,x=-Math.sin(yaw),z=-Math.cos(yaw);
  return {x,z,travel:0,rise:0,stop:space(nav,g,x,z,g.scale*2.08)};
 }
 const hit=a.impact,dir=hit.direction,weapon=hit.point?.weapon;
 const blast=weapon===2||weapon===11||weapon===15;
 const size=g.scale,extent=size*2.08;
 const power=blast?(weapon===2?1.16:.69)/size:0;
 const range=extent+power;
 const len=Math.hypot(dir.x,dir.z);
 let x=len>.04?dir.x/len:-Math.sin(g.yaw),z=len>.04?dir.z/len:-Math.cos(g.yaw);
 let clear=space(nav,g,x,z,range);
 if(clear<extent){
  // Deflect at intact walls. Probe the two shoulders only on contact.
  // A destroyed panel drops out of these terrain queries immediately.
  const right=space(nav,g,z,-x,range),left=space(nav,g,-z,x,range);
  if(Math.max(right,left)>clear){
   const side=right===left?(hit.side||1):right>left?1:-1;
   const old=x;x=side*z;z=-side*old;clear=Math.max(right,left);
   hit.direction={x,y:dir.y,z};
  }
 }
 const travel=Math.min(power,Math.max(0,clear-extent));
 let rise=.49*travel;
 if(rise&&nav?.trace){
  const h=nav.trace(g.x,g.y+1.68*size,g.z,0,1,0,rise+.16);
  if(h)rise=Math.max(0,Math.min(rise,(h.distance??h.d)-.16));
 }
 return {x,z,travel,rise,stop:clear<extent?clear:Infinity};
}
// A loaded compact cast keeps the donor's own bones and draw path.
// Correct only the raised street plane and post-kill blast translation.
// None of these cosmetic offsets feed the authority or live shot visitor.
export function landCast(actors,nav){
 markCrush(actors,game.outbreak);
 stageStrikes(actors,true);
 for(const a of actors){
  crushClock(a);
  const g=a.source,p=a.p;
  if(!a.dead){
   if(a.path){a.path=null;p.landingSurface=null;}
   continue;
  }
  if(!a.impact?.kill||g.sink||g.excavation||a.entry||g.kind===4||g.kind===5)continue;
  const path=a.path||(a.path=throwPath(g,a,nav));
  if(!p.landingSurface&&a.gait){
   const level=()=>p.floor+.004;
   level.cover=level;p.landingSurface=level;
  }
  if(path.travel){
   const f=smooth(g.dead/.55),arc=Math.min(1,g.dead/.57);
   p[0]+=path.x*f*path.travel;p[1]+=path.z*f*path.travel;
   p.floor+=path.rise*4*arc*(1-arc);
  }
 }
}
function block(m,j,g,a,nav){
 const path=a.path||(a.path=throwPath(g,a,nav));
 const t=g.dead;
 const f=smooth(t/.55),arc=Math.min(1,t/.57),dx=path.x*f*path.travel,dz=path.z*f*path.travel;
 const lift=path.rise*4*arc*(1-arc);
 for(let k=j;k<j+192;k+=16){
  let x=m[k+12]+dx,z=m[k+14]+dz;
  const extra=Math.max(0,(x-g.x)*path.x+(z-g.z)*path.z-path.stop);
  m[k+12]=x-extra*path.x;
  m[k+13]+=lift;
  m[k+14]=z-extra*path.z;
 }
}
// Let the existing twelve fragments carry the heavy drops in the same
// golden-angle fan as event 121. Flatten each against the deck on arrival.
function burst(m,j,g){
 const t=g.dead,seed=1+(g.id&1023);
 const glow=(1-smooth(t/.48))*(typeof me!=='undefined'&&me?.reduceFlashing ? .26 : 1);
 m[j+192]=.16;m[j+193]=.59;m[j+194]=.024;m[j+195]=0;
 m[j+196]=.11+.36*glow;m[j+197]=.39+.91*glow;m[j+198]=.021+.018*glow;
 const flight=t+.022,scraps=1-smooth((t-.075)/.26);
 m.fill(0,j,j+192);
 for(let n=0;n<12;n++){
  // Keep the neck with its collar. The leg panels take the acid dye,
  // the remaining cloth tears into flat, fast-tumbling scraps.
  const gel=n===2||n===3||n===5||n===6;
  const k=j+n*16,i=n===1?0:n*2,angle=(seed+i)*2.4;
  const u=t/(.38+.052*(i%8));
  m[k+15]=1;
  if(u>=1||!gel&&!scraps)continue;
  const h=1.13+flight*(.56*((i*5+3)%9)-1.22-5*flight);
  const r=flight*(1.6+.59*(i%7))*(1-.23*u);
  const squash=1-.92*smooth((.12-h)/.12);
  const w=.23*(1-u*u)*(1-smooth(-h/.24));
  const x=w*(gel ? 1.62 : (n<2 ? .58 : .92)*scraps);
  const y=w*(gel ? .54 : .24*scraps),z=w*(gel ? 1.47 : .39*scraps);
  const s=Math.sin(angle),c=Math.cos(angle),spin=angle+t*14;
  const a=Math.sin(spin),b=Math.cos(spin);
  m[k]=x*c;m[k+2]=-x*s;
  m[k+4]=y*s*a;m[k+5]=y*b*squash;m[k+6]=y*c*a;
  m[k+8]=z*s*b;m[k+9]=-z*a*squash;m[k+10]=z*c*b;
  m[k+12]=g.x+c*r;m[k+13]=g.y+Math.max(.025,h);m[k+14]=g.z+s*r;
 }
}
// Fit Outbreak's mantle onto the street cut. Change the cross section
// about the spine and carry each sleeve from its own yoke. Feet, collar
// and skull stay on the authored path. The full cast has its own mantle.
function mantle(m,j,g,a){
 const kind=g.kind;
 if(kind<2||kind===5||g.sink||g.excavation||g.crawl)return;
 const swell=kind===4?.018*Math.sin(a.phase*1.48)+a.fuse*.235:0;
 const across=kind===2?1.4:kind===4?1.17*(1+swell*.21):kind===6?1.13:.98;
 const thick=kind===2?1.36:kind===4?1.32*(1+swell):kind===6?1.14:1;
 const sleeve=kind===2?1.47:kind===4?1.22:kind===6?1.18:1.09;
 const width=across*g.scale/Math.max(.01,Math.hypot(m[j],m[j+1],m[j+2]));
 if(kind===3){
  // The crawler's teal work shirt and blue-grey trousers.
  m.set(crawlerDye,j+192);m.set(crawlerDenim,j+196);
 }
 for(let i=0;i<3;i++){
  const shift=kind===3?0:.197*m[j+i]*(width-1);
  m[j+i]*=width;m[j+i+8]*=thick;
  for(let k=j+128;k<j+192;k+=16){
   m[k+i]*=sleeve;m[k+i+8]*=sleeve;
   m[k+i+12]+=k<j+160?-shift:shift;
  }
  if(kind===2||kind===4)for(let k=j+32;k<j+128;k+=16){
   m[k+i]*=1.16;m[k+i+8]*=1.09;
  }
 }
}
const pigment=hex=>[(hex>>16)/255,(hex>>8&255)/255,(hex&255)/255].map(x=>x**2.16);
const crawlerDye=pigment(0x78c4bd),crawlerDenim=pigment(0x798b91);
export function react(m,j,g,now,nav){
 // The hound's eyes are part of its own skin. Still finish the shared
 // eye and coat batches when the last slot belongs to a hound.
 if(g.kind===5){
  const a=g.fallActor;
  const hit=a.impact?hitTravel(clock-a.impact.at):a.hurt*6;
  canineLunge(m,j,g,g.current?.iceTicks?0:hit);
 }else reactSuit(m,j,g,now,nav);
 if(--pending===0){
  finishEyes();
  if(wearCount&&typeof gpu!=='undefined')gpu.writeBuffer(wear,0,wearCount);
 }
}
function reactSuit(m,j,g,now,nav){
 stance(m,j,g,now,nav);
 const a=g.fallActor;
 if(a&&!g.dead){
  mantle(m,j,g,a);
  // Translate after saving the contact pose. Carry the same offset on
  // the cut origin so a later blend removes it from the old matrices.
  if(a.viewX||a.viewZ){
   g.cutX+=a.viewX;g.cutZ+=a.viewZ;
   for(let k=j;k<j+192;k+=16){
    m[k+12]+=a.viewX;m[k+14]+=a.viewZ;
   }
  }
  if(a.impact&&!g.current?.iceTicks)m[j+195]=Math.max(m[j+195],hitTravel(clock-a.impact.at)*.82);
  lightEyes(a,m,j+16);
 }
 if(a&&(g.kind===2||g.kind===4||g.kind===6))dressStrain(g,a);
 if(typeof me!=='undefined'&&me?.reduceFlashing)m[j+195]*=.25;
}
// The donor and emergency suit can be in opposite phases of a stride.
// Carry the last displayed stance through a cut, just as the fall path
// does. Never hold back the room's root motion or blend a first spawn.
function stance(m,j,g,now,nav){
 const e=g.current,prev=g.lastCut;
 const cut=!e||g.dead||g.kind>1||g.crawl||e.standHeavy||g.sink||e.falling===2?0:
  g.posed?1:g.excavation||g.action===10?2:e.iceTicks>0?3:e.falling===1?4:0;
 g.lastCut=cut;g.motionContact=false;
 if(!cut||cut===2)g.meet=null;
 else if(prev&&prev!==cut&&g.body&&m[j+15]===1){
  const a=g.meet??={pose:new Float32Array(192)};
  a.start=g.age;a.x=g.cutX;a.y=g.cutY;a.z=g.cutZ;a.pose.set(m.subarray(j,j+192));
  // The fourth row contains wound marks and the emergence clip plane.
  // Neither is a transform or should survive the cut.
  for(let k=0;k<192;k+=16)a.pose[k+3]=a.pose[k+7]=a.pose[k+11]=0;
 }
 g.cutX=g.x;g.cutY=g.y;g.cutZ=g.z;
 drawStance(m,j,g,now,nav);
 if(!cut||cut===2)return;
 const a=g.meet;
 if(a&&g.age-a.start>=.096)g.meet=null;
 if(g.meet){
  const weight=smooth((g.age-a.start)/.096),p=a.pose;
  const dx=g.x-a.x,dy=g.y-a.y,dz=g.z-a.z;
  for(let k=0;k<192;k+=16){
   for(let n=k;n<k+12;n++)m[j+n]=p[n]+weight*(m[j+n]-p[n]);
   const x=p[k+12]+dx,y=p[k+13]+dy,z=p[k+14]+dz;
   m[j+k+12]=x+weight*(m[j+k+12]-x);
   m[j+k+13]=y+weight*(m[j+k+13]-y);
   m[j+k+14]=z+weight*(m[j+k+14]-z);
  }
 }
 // Current rays must use the displayed triangles, including a mid-blend
 // elbow, not the donor's final pose or a standing capsule.
 if(g.meet||!g.posed&&g.streetPose){
  (g.streetPose??=new Float32Array(192)).set(m.subarray(j,j+192));
  g.motionContact=true;
 }
}
function drawStance(m,j,g,now,nav){
 const e=g.current,a=g.fallActor,dead=g.dead;
 if(!a||g.excavation||g.action===10||g.action===11||g.sink||e?.falling===2){
  poseFallback(m,j,g,e,now);return;
 }
 if(!dead){
  g.lastStance=null;a.path=null;
  if(g.posed){poseFallback(m,j,g,e,now,g.streetPose);return;}
  poseFallback(m,j,g,e,now);
  const age=g.age-g.lastHit;
  if(!a.knife&&(age>=.26||!a.impact)||e?.iceTicks>0||g.kind===5)return;
  const skull=a.impact?.zone==='head';
  const weight=a.knife?a.hurt*6:Math.max((skull?.95:.62)*hitTravel(age),
   .77*smooth(age/.065)*(1-smooth((age-.105)/.14)));
  if(!weight||!fit(a))return;
  const shift=Math.hypot(rest[28]-m[j+28],rest[29]-m[j+29],rest[30]-m[j+30]);
  const head=Math.min(weight,(skull?.102:.075)/Math.max(.001,shift));
  for(let k=0;k<192;k++)m[j+k]+=((k>=16&&k<32)?head:weight)*(rest[k]-m[j+k]);
  return;
 }
 if(!g.lastStance){
  if(!g.body||m[j+15]!==1)poseFallback(m,j,g,e,now);
  g.lastStance=m.slice(j,j+192);
 }
 // The donor tints a knife wound from remaining hurt, without the
 // rising pulse used for ballistic recoil. Bursting particles are unlit.
 m[j+195]=g.crushSeq?0:a.impact?.kill ? .82*smooth(dead/.064)*(1-smooth((dead-.071)/.136)):
  g.kind===4?0:Math.max(0,(a.hurt-(a.gait?dead:0))*6);
 m[j+207]=dead;
 if(g.kind===4){burst(m,j,g);return;}
 if(!a.path)a.path=throwPath(g,a,nav);
 if(!fit(a)){poseFallback(m,j,g,e,now);return;}
 // Meet the last displayed stance over the first four or five frames.
 const weight=smooth(dead/(g.crushSeq ? .056 : .096)),pop=a.impact?.zone==='head'?smooth(dead/.046):weight;
 for(let k=0;k<192;k++)m[j+k]=g.lastStance[k]+(k>=16&&k<32?pop:weight)*(rest[k]-g.lastStance[k]);
 block(m,j,g,a,nav);
}

// The desktop suit shares its existing proxy, joint buffer and lifetime
// with these three cuts. Mobile already wears the full Outbreak kit.
export const schema='bool',local=true,pointerEvents='none',bounds=[5,5,5];
export const attributes={obCoatPanel:'float32x4'};
export const pipeline={cullMode:'none'};
const wear=new Float32Array(36*4);
export const buffers={obCoatState:wear};
function dressStrain(g,a){
 if(!placement(g.body))return;
 const on=!(g.sink||g.crawl||g.excavation||g.kind===4&&g.dead);
 if(!!g.body['outbreak/visual/falls']!==on)g.body['outbreak/visual/falls']=on;
 if(!on)return;
 const i=g.slot*4;
 wearCount=Math.max(wearCount,i+4);
 wear[i]=g.scale;wear[i+1]=a.phase;wear[i+2]=a.fuse||a.charge||0;
 wear[i+3]=typeof me!=='undefined'&&me?.reduceFlashing?0:1;
}
// Strains.tailoring, using the original distant cut stations in metres.
// Origin at the yoke. Generate once, with the seam duplicated at the back.
const abdomen=[
 [.092,.058,.086,.083],[.113,.101,.137,.134],[.071,.169,.178,.179],
 [-.015,.187,.216,.201],[-.112,.189,.253,.213],[-.209,.188,.303,.218],
 [-.285,.194,.324,.219],[-.316,.194,.322,.222],[-.389,.197,.302,.223],
 [-.423,.201,.282,.229],[-.449,.201,.249,.211],[-.455,.19,.235,.19],
 [-.441,.104,.11,.066]
];
const stripe=[[-.38,.215,.173],[-.21,.214,.171],[-.032,.235,.17],
 [.036,.233,.143],[.088,.139,.105],[.102,.096,.084]];
export function mesh(m){
 const peak=t=>Math.max(0,1-t*t)**2;
 function band(kind,rows,width,sample){
  let prev;
  for(let i=0;i<=rows;i++){
   const row=[];
   for(let j=0;j<=width;j++){
    const u=j/width,t=i/rows,r=(u-.5)*Math.PI*2;
    const [x,y,z,ao]=sample(i,t,r,Math.cos(r),Math.sin(r));
    const p=[x*.5,y*.5,z*.5,u,t,kind,ao];
    row.push(p);
    if(i&&j){
     m.vertex(...prev[j-1]);m.vertex(...row[j-1]);m.vertex(...p);
     m.vertex(...prev[j-1]);m.vertex(...p);m.vertex(...prev[j]);
    }
   }
   prev=row;
  }
 }
 band(4,abdomen.length-1,24,(i,t,a,c,s)=>{
  const [h,w,front,back]=abdomen[i],drop=(.077-h)/.57,lower=peak((drop-.68)*2.6);
  const crease=Math.sin(h*74+3.2*s+Math.sin(5*a+drop*5));
  const seam=peak((Math.abs(a)-.53-.07*Math.sin(8*drop))*9);
  const wrap=Math.max(0,Math.min(1,(.53-c)*.71));
  const sag=.015*lower*peak((a+.23)*.91)+.018*Math.max(c,0)*drop+.075*wrap*drop*drop;
  const bulge=.007*crease+.004*Math.sin(5*a+4.3*drop)+.003*Math.sin(13*a+7*h)+.005*seam;
  return [(w+bulge+.02*lower+.008*wrap)*s*1.49,h-sag+.008*Math.sin(3*a-5*h),
   c*((c>0?front:back)+bulge)+.007*seam,.8+.14*crease+.065*Math.sin(19*a-22*h)];
 });
 for(const k of [-1,1])band(2,9,12,(i,t,a,c,s)=>{
  const body=Math.sqrt(Math.max(.002,1-(2*t-1)**2));
  const furrow=Math.sin(20*t+2.29*s+.97*c+k*.51);
  const fold=.011*furrow+.009*Math.sin(6*a+5*t+k)+.006*Math.sin(11*a-15*t);
  const r=body*(1+.057*Math.sin(7*a+4*t));
  const crest=peak((t-.34)*2.37)*peak((c+.5)*1.24)*Math.max(0,s);
  return [k*(.021+.261*t+.027*r*s+.018*crest+.009*k*r)*1.39,
   .033-.043*t-.142*t*t*t+(k<0?.005:.026)*body+s*((k<0?.084:.11)*r+fold*body)+.045*crest,
   -.009+.067*t*t+c*((.169+.046*Math.sin(Math.PI*t)+.009*k)*r+fold*body)-.026*crest,
   (.73+.19*furrow+.084*Math.sin(9*a+t))*(.56+.44*body)*(.89+.11*s)];
 });
 // guardView.harness wraps the two bands and shoulder straps around
 // the jacket. Keep the open neckline clear of the moving head.
 band(6,stripe.length-1,20,(i,t,a,c,s)=>{
  const [h,w,d]=stripe[i];
  return [s*w,h,c*d,1.];
 });
}
export const shader=`
var<storage,read> outbreakBones:array<mat4x4f>;
var<storage,read> obCoatState:array<vec4f>;
struct VertexOutput{at:vec3f,p:vec3f,cloth:vec4f,mood:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let slot=u32(round(color_h(k)));let base=13u*slot;
 let palette=outbreakBones[base+12u];
 o.at=camera.at-camera.forward;
 if(v.obCoatPanel.z!=palette[2].w||(palette[2].w==4.&&palette[3].w>0.)){return o;}
 let spine=outbreakBones[base];let state=obCoatState[slot];
 let right=normalize(spine[0].xyz)*state.x;let front=normalize(spine[2].xyz)*state.x;
 var p=2.*v.at;
 if(palette[2].w==4.){
  let swell=.018*sin(1.48*state.y)+.235*state.z;
  p*=vec3f(1.+.21*swell,1.+.16*swell,1.+swell);
 }
 o.at=spine[3].xyz+right*p.x+spine[1].xyz*(.486+p.y)+front*p.z;
 o.cloth=v.obCoatPanel;o.p=p;o.mood=vec3f(state.z,state.w,palette[0].w);
 return o;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let face=cross(dpdx(c.at),dpdy(c.at));let view=camera.at-c.at;
 let n=normalize(select(-face,face,dot(face,view)>0.));
 let u=c.cloth.x;let t=c.cloth.y;let angle=6.2831853*u;
 let grit=cityFxHash(floor(c.p.xy*391.+c.p.z*87.))-.5;
 let mood=c.mood;var emission=vec3f(0.);var dye=vec3f(.08);
 if(c.cloth.z<3.){
  // Outbreak's three scorched seams open 170 ms apart.
  let vein=20.*t+2.29*sin(angle)+.97*cos(angle)+.44*sin(3.*angle)+.37*grit;
  let seam=abs(sin(.5*(vein+1.57)));
  let basin=smoothstep(.09,.28,t)*(1.-smoothstep(.79,.97,t));
  let r=clamp((mood.x-.17*floor(3.*t))/.21,0.,1.);
  let heat=r*(1.-smoothstep(.64,.78,mood.x))*mood.y;
  let crack=basin*(1.-smoothstep(.026,.224,seam));
  dye=mix(vec3f(.018,.011,.012),vec3f(.145,.031,.008),.44+.26*sin(vein)+.22*grit);
  emission=vec3f(1.,.134,.018)*(crack*(.87+heat*3.8)+heat*.027);
 }else if(c.cloth.z<5.){
  // Torn, backlit folds above a dark, tucked hem.
  let rib=sin(82.*t+6.*sin(6.*u)+1.74*grit);
  let strip=abs(abs(u-.5)-.091-.014*sin(7.*t));
  dye=mix(vec3f(.091,.143,.038),vec3f(.164,.154,.032),.5+.36*rib);
  dye=mix(dye,vec3f(.38,.46,.067),.77*(1.-smoothstep(.017,.023,strip)));
  dye*=.57+.43*smoothstep(.004,.013,abs(t-.844));
  let torn=sin(2.*angle+3.5*t)+.57*cos(27.*u-9.*t)+grit*.36;
  let fold=abs(sin(4.*angle+2.3*sin(t*5.)+.32*rib));
  let fray=smoothstep(.1,.29,t)*(1.-smoothstep(.69,.82,t));
  let split=fray*(1.-smoothstep(.064,.44,fold))*smoothstep(-.26,.37,torn);
  let heat=clamp(mood.x*1.53,0.,1.)*mood.y;
  emission=vec3f(.27,.62,.021)*(split*(.87+heat*3.8)+heat*.027);
 }else{
  let strap=abs(abs(c.p.x)-(.11+.057*c.p.y));
  let band=min(abs(c.p.y+.336),abs(c.p.y+.211));
  let width=min(strap/.043,band/.0365);
  if(width>1.){discard;}
  let tape=1.-smoothstep(.4,.46,width);
  dye=mix(vec3f(.69,.14,.006),vec3f(.7,.85,.04),1.-smoothstep(.81,.89,width));
  dye=mix(dye,vec3f(.89,.95,.69),tape);emission=dye*.19;
 }
 dye*=c.cloth.w*(.89+.23*grit);
 dye=mix(dye,vec3f(.799103,.152926,.051269),.48*mood.z);
 let key=sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let fill=daylightIrradiance(n)*(.78-.61*nightfall())+vec3f(.21,.16,.14);
 let direct=max(0.,dot(cityFxSun.xyz,n)+.12)*vec3f(1.67,1.45,1.25)*key;
 let light=fill+direct+firelight(c.at,n)+.3183098862*obShotLight(c.at,n);
 return vec4f(aerial(dye*light+emission,c.at),1.);
}
`;
