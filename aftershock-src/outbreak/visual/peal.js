import {quietBells} from '../carillonSound.js';
import {buffers} from './bellWave.js';
import {placement} from './placement.js';
import {bellOpen} from '../carillon.js';
const field=buffers.obBellField;
const rays=Array.from({length:96},(_,i)=>[Math.sin(i*Math.PI/48),Math.cos(i*Math.PI/48)]);
let display,last,frame,smooth=0;
export function clearBells(){
 if(placement(display))destroy(display);
 display=last=null;frame=-1;quietBells();
}
// See the same cover as the damage test. Gaps, other storeys and water
// consume the ribbon rather than projecting a new ring onto the deck below.
function sector(nav,s,radius,i){
 const [u,v]=rays[i],x=s.x+u*radius,z=s.z+v*radius;
 const hit=nav.trace(x,s.y+.8,z,0,-1,0,1.6);
 const floor=hit&&hit.ny>.5?hit.y:null;
 const point=floor==null?null:{x,y:floor,z};
 const open=point&&!nav.inPool?.(point)&&bellOpen(nav,s,point);
 const j=12+i*4;
 field[j]=u;field[j+1]=open?floor:s.y;field[j+2]=v;field[j+3]=open?1:0;
}
export function drawWave(w,p,nav,dt,still){
 const s=w.carillon.pulse,count=s.phase==='count',echo=s.phase==='echo';
 if(last!==s||frame!==w.frame)smooth=0;
 else smooth=Math.min(.049,smooth+Math.max(0,dt||0));
 const age=s.age+(still?0:smooth),beat=age/.55%1;
 const radius=count?(still?1.18:.4+beat*1.28):echo?16:Math.min(16,age*10);
 const opacity=echo?Math.max(0,1-age/.65):count&&!still?1-.58*beat:1;
 const leap=s.leap&&!s.result&&s.open;
 field[0]=s.x;field[1]=s.y;field[2]=s.z;field[3]=radius;
 field[4]=opacity;field[5]=+count;field[6]=+!!leap;field[7]=+(s.result==='jump');
 if(last===s&&frame===w.frame)return;
 last=s;frame=w.frame;
 const stride=typeof detail==='number'&&detail<.8?4:2;
 for(let i=0;i<96;i+=stride)sector(nav,s,radius,i);
 for(let i=0;i<96;i+=stride){
  const j=12+i*4,next=12+(i+stride)%96*4;
  for(let k=1;k<stride;k++){
   const n=j+4*k;
   field[n]=rays[i+k][0];field[n+1]=field[j+1]+k/stride*(field[next+1]-field[j+1]);
   field[n+2]=rays[i+k][1];field[n+3]=Math.min(field[j+3],field[next+3]);
  }
 }
 field.fill(0,396);
 if(leap){
  const dx=p.x-s.x,dz=p.z-s.z,d=Math.max(.01,Math.hypot(dx,dz));
  const r=Math.max(0,radius-1.85),lift=Math.min(1,Math.max(0,1-(d-radius)/5));
  field[396]=s.x+dx*r/d;field[397]=s.y+.82+.44*lift+(still?0:.059*Math.sin(w.time*18));field[398]=s.z+dz*r/d;
  field[399]=Math.max(0,Math.min(1,.265*(d-r)));
 }
 if(s.result==='jump'){
  let slot=400;
  for(const a of w.enemies){
   if(a.hp<=0||!a.iceTicks||!s.stunned.includes(a.id))continue;
   field[slot]=a.x;field[slot+1]=a.y+(a.crawl||a.kind===3||a.kind===5?1.31:2.13)+(still?0:.04*Math.cos(w.time*5+a.x));field[slot+2]=a.z;field[slot+3]=.36;
   slot+=4;if(slot===field.length)break;
  }
 }
}
export function showBells(s,w,p,nav,dt){
 const c=w?.carillon;
 if(!c?.pulse||w.phase!=='playing'||!nav?.solo||!(p?.hp>0)||c.owner!==p.id||s.hidden||s.loading||s.syncing||s.pendingReset){
  if(last||display)clearBells();
  return;
 }
 if(nav.soloPaused||s.zExit){quietBells();return;}
 if(c.pulse.result==='cut'){
  if(placement(display))destroy(display);
  display=last=null;
  return;
 }
 drawWave(w,p,nav,dt,typeof me!=='undefined'&&me?.reduceMotion);
 if(!placement(display))display=spawn({at:[1,0,0,0],'outbreak/visual/bellWave':true});
 gpu.writeBuffer(field);
}
