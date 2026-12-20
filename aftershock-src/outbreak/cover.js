import {thrust} from '../solid/rocket.js';
import {U,S} from '../solid/runs.js';
import {breachFlag} from './combat/surfaceQueue.js';
// The roster and optional timing check ride the original strike.
// Low 24 bits name the actors reached by the blast, then a one-based
// direct victim (zero for a surface) and a marker for an empty result.
export const schema={mask:'u32',seal:'u32',clock:'u32'};
const marker=1<<29;
// Glass on land shatters without leaving a bore in the ship history.
export const townGlass=1<<30;
// Worker-local status only. The seven bounds/speed numbers still stand
// alone. Each optional detail row has id, kg, velocity, spin, world and
// rest centres, the three local axes in world space, half lengths and
// the elapsed time covered by this sweep and a fracture tick (or zero).
export const crushStride=28;
// Use the same speed test at the broad phase and at the victim. Spin
// bounds a body's reach in the worker, but only the actual edge velocity
// counts at contact. Outbreak driving.carContact uses 1.45 m/s for a
// heavy moving solid. For a lateral hit, a lighter fragment needs the
// same momentum as the original 120 kg wall at 2.8 m/s.
export function crushSpeed(kg,vx,vy,vz,tip=0){
 const horizontal=vx*vx+vz*vz;
 if(vy>tip&&vy*vy>horizontal)return 0;
 const speed=Math.sqrt(horizontal+Math.min(0,vy)**2)+tip;
 if(kg>=400&&vy-tip< -1.45||speed>=2.8&&kg*speed>=336||
    kg>=45&&vy-tip<=-.35&&speed>=2.4||vy-tip< -1.8&&speed>=2)return speed;
 return 0;
}
function mix(h,n){return Math.imul(h^n,16777619);}
const point=new Float32Array(1),word=new Uint32Array(point.buffer);
// A glass rail can be gone by the time a replacement writer arrives.
// Check the original contact fraction separately so older readers keep
// the same roster seal. This word can never authorize a hit.
const timeBits=new Float64Array(1),halves=new Uint32Array(timeBits.buffer);
export function contactSeal(seal,fraction,crew=0){
 if(!(fraction>0&&fraction<=1))return 0;
 timeBits[0]=fraction;
 const tag=mix(mix(seal,halves[0]),halves[1])>>>0||1;
 return crew?mix(tag,crew)>>>0||1:tag;
}
export function contactTime(shot,seal,clock,resume=false){
 const {b,hit,dir,length}=shot;
 if(!clock||!b.kind)return 0;
 // Each axis offers at most one lattice face at wire precision. Follow
 // Terrain's normalization and the original three-tick sweep exactly.
 const norm=Math.hypot(dir[0],dir[1],dir[2]);
 let found=0,crew=0;
 for(let i=0;i<3;i++){
  if(!dir[i])continue;
  const k=i===0?'x':i===1?'y':'z',face=Math.round(hit[k]*U*8)*(S/8);
  if(Math.fround(face)!==hit[k])continue;
  const d=(face-b[k])*(1/(dir[i]/norm));
  if(!(d>0&&d<=length+.00003&&Math.abs(d-hit.distance)<.00005)||
     Math.fround(b.x+dir[0]*d)!==hit.x||Math.fround(b.y+dir[1]*d)!==hit.y||
     Math.fround(b.z+dir[2]*d)!==hit.z)continue;
  const elapsed=3*Math.min(1,d/length);
  // A hand may leave between launch and contact. The cooldown
  // used the crew at impact, not the earlier saved roster. Bind it
  // to the same checked contact without adding another wire field.
  const tag=contactSeal(seal,elapsed/3);
  let seats=0;
  if(tag!==clock){
   for(let n=1;n<=10;n++)if((mix(tag,n)>>>0||1)===clock){seats=n;break;}
   if(!seats)continue;
  }
  if(found&&(found!==elapsed||crew!==seats))return 0;
  found=elapsed;crew=seats;
 }
 if(resume&&crew)shot.crew=crew;
 return found;
}
function coordinate(h,x){
 point[0]=x||0;
 return mix(h,word[0]);
}
function position(h,p){
 return coordinate(coordinate(coordinate(h,p.x),p.y),p.z);
}
function seal(w,a,mask){
 let h=mix(mix(mix(2166136261,w.seed),w.wave),mask);
 h=position(mix(mix(h,a.seed),a.tool|(a.alt?256:0)),a);
 // The enemy array keeps dead rows until the volley finishes. Never
 // apply a slot to a replacement or use old visibility at a new pose.
 for(let i=0;i<w.enemies.length;i++){
  const enemy=w.enemies[i];
  h=mix(h,enemy.id);
  if(mask&(1<<i))h=position(mix(h,enemy.kind),enemy);
 }
 return h>>>0||1;
}
// The journal owner is the page posting the edit for the whole crew.
// Remember the actual shooter here, before that substitution. This local
// hint can assign an already confirmed crush, never authorize damage or
// change a blast proof. A new writer can also match saved surface cues.
const shooters=new WeakMap();
const cutKey=a=>2*(a.seed>>>0)+(a.tool===71?1:0);
function rememberShooter(w,a,owner,at){
 if(!owner||!(w.players?.length>1))return;
 let recent=shooters.get(w);
 if(!recent)shooters.set(w,recent=new Map());
 const key=cutKey(a);
 if(recent.size===32&&!recent.has(key))recent.delete(recent.keys().next().value);
 recent.set(key,{owner,at,x:Math.fround(a.x),y:Math.fround(a.y),z:Math.fround(a.z)});
}
export function collapseShooter(w,cut){
 if(!cut)return 0;
 const {x,y,z,tool}=cut;
 const known=shooters.get(w)?.get(cutKey(cut));
 if(known&&known.at<=w.time&&w.time-known.at<=6&&known.x===x&&known.y===y&&known.z===z)return known.owner;
 const cues=w.events;
 for(let i=(cues?.length||0)-1;i>=0;i--){
  const a=cues[i];
  if(w.time-a.at>6)break;
  if(a.at<=w.time&&(tool===71?a.kind===140:a.kind===106||a.kind===114)&&
     Math.fround(a.x)===x&&Math.fround(a.y)===y&&Math.fround(a.z)===z){
   rememberShooter(w,cut,a.owner,a.at);
   return a.owner;
  }
 }
 return 0;
}
export function protect(w,a,ctx,glass){
 // The checked alt flag requires evidence if any victim was shielded.
 // A confirmed miss cannot use older actor poses. An empty glass hit
 // still determines the cooldown for the next shot between waves.
 if(ctx.shielded||!ctx.victims)a.alt=true;
 const mask=marker|(glass?townGlass:0)|(ctx.direct<<24)|ctx.victims;
 a.shield={mask,seal:seal(w,a,mask),clock:0};
 rememberShooter(w,a,a.owner,w.time);
}
export function protection(w,a,shield){
 const mask=shield?.mask;
 if(!Number.isInteger(mask)||mask<marker||mask>=2**31||!(mask&marker))return 0;
 // The legacy blast seal does not include the power byte. A wall cut
 // can never stand in for a Comet receipt, even with a matching key.
 if(a.tool===70&&(a.mat&breachFlag))return 0;
 if((mask&townGlass)&&((a.v!==2&&a.v!==101)||a.tool!==70||a.mat<3))return 0;
 const victims=mask&0xffffff,direct=(mask>>>24)&31;
 if(victims>=(1<<w.enemies.length)||direct&&
    (a.tool!==71||direct>w.enemies.length||!(victims&(1<<(direct-1)))))return 0;
 return shield.seal===seal(w,a,mask)?mask:0;
}
// Keep regular strikes unchanged. Retry the same attachment if the
// sender has to resend a missing journal row.
export function postStrike(a){
 if(!a.shield)return spawn({strike:a});
 const {shield,...strike}=a;
 return spawn({strike,'outbreak/cover':shield});
}

// A receipt can be several motion steps ahead of the last complete save.
// Keep the checked ray, never the mutable room object. A torn seat copy
// may be followed by a complete cache or journal copy of the same blast.
export function holdBlast(w,shot,a,shield){
 if(shot.j<3)return;
 if(shield){
  if(!shield.seal||!(shield.mask&0xffffff))return;
 }else if(a.alt||!w.enemies.length)return;
 // A clear legacy ray has no original victim set. Bind the same run,
 // wave and ordered IDs, but require ordinary exposure at contact.
 const mask=shield?.mask||0,check=shield?.seal||seal(w,a,marker);
 const {x,y,z,seed}=a;
 const {owner,carrier,i,b,startX,startY,startZ,hit,j}=shot;
 const legs=j-j%3;
 // Only a nonzero seal makes a proof slot active. A real third copy
 // always replaces the optional time, including in an older reader.
 return {owner,carrier,seed,frame:w.frame+1+legs/3,mask,seal:check,mask3:shield?.clock||0,
  // Comet steps always cover three ticks. Their code has no
  // fractional step, so use its high bits for the original crew.
  code:i+8*b.tier+64*b.kind+128*Number(!!a.alt)+256*(b.kind?shot.crew||0:j%3)+(b.sunspot?4096:0),
  x,y,z,startX,startY,startZ,dx:b.dx,dy:b.dy,dz:b.dz,age:b.age-j%3,distance:hit.distance};
}
export function addCopy(held,a,shield,shot){
 if(!shield?.seal||held.x!==a.x||held.y!==a.y||held.z!==a.z||!!(held.code&128)!==!!a.alt)return;
 const {mask,seal}=shield;
 if(held.mask===mask&&held.seal===seal){
  if(!held.seal3&&shield.clock&&held.mask3!==shield.clock&&shot&&
     contactTime(shot,seal,shield.clock))held.mask3=shield.clock;
  return;
 }
 const second=held.mask2===mask&&held.seal2===seal;
 // A torn seal can arrive ahead of a moving victim. Keep the checked
 // time with its own seal. Swap only identical sets of victims and
 // retain both seals for verification at the actual contact pose.
 if(held.mask===mask&&(!held.seal2||second)&&!held.seal3&&shot&&shield.clock&&
    contactTime(shot,seal,shield.clock)&&!contactTime(shot,held.seal,held.mask3)){
  held.mask2=mask;held.seal2=held.seal;held.seal=seal;held.mask3=shield.clock;
  return;
 }
 if(second)return;
 if(!held.seal2){held.mask2=mask;held.seal2=seal;}
 else{held.mask3=mask;held.seal3=seal;}
}
export function dueBlast(w,h,map){
 const {owner,carrier,x,y,z,seed,dx,dy,dz,age,distance}=h;
 const code=h.code&4095;
 const kind=(code>>6)&1;
 const a={x,y,z,seed,tool:kind?70:71,mat:kind?3:0,v:map,alt:!!(code&128)};
 const legacy=!h.mask&&!h.seal2&&!h.seal3&&!a.alt&&h.seal===seal(w,a,marker);
 const primary=protection(w,a,h);
 const proof=primary||h.seal2&&protection(w,a,{mask:h.mask2,seal:h.seal2})||
  h.seal3&&protection(w,a,{mask:h.mask3,seal:h.seal3});
 // Keep the original f32 step boundary, not a rounded direction or
 // fraction. A tiny rounding change can reverse two tied shooters.
 const b={kind,tier:(code>>3)&7,x:h.startX,y:h.startY,z:h.startZ,dx,dy,dz,age};
 if(kind&&h.code&4096)b.sunspot=true;
 const j=kind?0:code>>8,stride=kind?3:1;
 if(kind){b.vx=46*dx;b.vy=46*dy;b.vz=46*dz;}
 else{
  thrust(b);
  for(let i=0;i<j;i++){
   b.x+=b.vx/60;b.y+=b.vy/60;b.z+=b.vz/60;b.age++;thrust(b);
  }
 }
 const delta=(p,v)=>(j+stride===3?Math.fround(p+v*stride/60):p+v*stride/60)-p;
 const u=delta(b.x,b.vx),v=delta(b.y,b.vy),r=delta(b.z,b.vz),length=Math.hypot(u,v,r);
 if(!(length>0&&distance<=length+.00005))return;
 const elapsed=j+stride*Math.min(1,Math.hypot(x-b.x,y-b.y,z-b.z)/length);
 return {owner,carrier,i:code&7,b,hit:{x,y,z,distance},dir:[u/length,v/length,r/length],
  elapsed,length,j,stride,crew:kind?code>>8:0,proof,seal:h.seal,clock:map===5&&kind&&primary&&!h.seal3?h.mask3:0,blocked:!proof&&!legacy};
}
