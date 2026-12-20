import {showCallMedal,clearCallMedal} from './collectMotion.js';
import {showPaper,clearPaper} from './paperMotion.js';
// The eight active pickup slots and one planted radio share a single
// pair of local draws. The clock is the wave's, including a guest rejoin.
import {placement} from './placement.js';
import {keepsakes,rewards} from './rewards.js';
import {prepareDrop} from './dropPrint.js';
import {powerReceipt,clearReceipt} from '../collectFeedback.js';
const kinds=Object.keys(keepsakes),clamp=n=>Math.max(0,Math.min(1,n));
const faces=rewards.map(k=>kinds.indexOf(k));
export const medalCount=9;
const stride=20;
export const poses=new Float32Array(stride*medalCount);
const uploaded=new Float32Array(poses.length);
let body=null,groundCount=0,radioTicks=0,radioX,radioZ,radioAngle=0,rows=0;
let frame=-1,clock=0;
const radioFace=kinds.indexOf('radio');
// Convert the palette once, including the ordinary supply beacons. The
// halo, moving light, edge and floor now all receive the same linear RGB.
function linear(n){return n<=10?n/3294.6:((n/255+.055)/1.055)**2.4}
function dye(n){return [linear(n>>16),linear(n>>8&255),linear(n&255)]}
const layers=kinds.map(k=>dye(parseInt(keepsakes[k].tint.slice(1),16)));
export const dropColors=[null,dye(0x63e7ff),dye(0xff5850),dye(0xfff094),...faces.slice(4).map(i=>layers[i])];
const late=dye(0xff894b);
function rgba(i,rgb,a){
 poses[i]=rgb[0];poses[i+1]=rgb[1];poses[i+2]=rgb[2];poses[i+3]=a;
}
// Keep the crest visible even at the trough of the five-second warning.
// Only the half-second transition needs both oscillators.
export function dropPulse(t,warning,still,supply=false){
 if(still||(supply&&!warning))return .6;
 if(!warning)return .7+.15*Math.sin(t*4);
 const urgent=.6+.36*Math.sin(t*11);
 if(warning===1)return urgent;
 const beat=supply ? .6 : .7+.15*Math.sin(t*4);
 return beat+warning*(urgent-beat);
}
export function ringColor(target,i,tint,warning){
 if(warning>0&&warning<1){
  target[i]=tint[0]+warning*(late[0]-tint[0]);
  target[i+1]=tint[1]+warning*(late[1]-tint[1]);
  target[i+2]=tint[2]+warning*(late[2]-tint[2]);
 }else{
  const rgb=warning?late:tint;
  target[i]=rgb[0];target[i+1]=rgb[1];target[i+2]=rgb[2];
 }
}
// Keep the CPU mirror across local thing retirement. On the next spawn
// refresh every live row and clear only the tail that was in use.
export function uploadRows(data,mirror,used,previous,spawned){
 if(used<previous)data.fill(0,used,previous);
 let first=0,end=Math.max(used,previous);
 if(!spawned){
  while(first<end&&data[first]===mirror[first])first++;
  while(first<end&&data[end-1]===mirror[end-1])end--;
 }
 if(first===end)return;
 gpu.writeBuffer(data,first,end-first);
 mirror.set(data);
}
// Coast at most one 20 Hz step between banks. Both layers use the same
// clock so a stalled display can't send a second pulse out on its own.
export function dropLag(w,still){
 if(still)return 0;
 const now=typeof time==='undefined'?performance.now()*.001:time.now;
 if(!Number.isFinite(now))return 0;
 if(frame!==w.frame){frame=w.frame;clock=now;return 0;}
 return Math.min(.049,Math.max(0,now-clock));
}
function pack(row,x,y,z,face,time,left,eye,still,lift){
 const j=row*stride,t=still?0:time;
 const tint=layers[face];
 const distance=eye?Math.sqrt((eye.x-x)**2+(eye.z-z)**2):6;
 const near=clamp((5-distance)/3.8),far=clamp((distance-9)/25);
 const pull=still||lift?0:clamp((2.54-distance)/.69);
 const warning=clamp((5-left)*2),pulse=dropPulse(t,warning,still);
 const rise=still?1:clamp(time/.38),settle=(1-rise)**2;
 const scale=clamp(left/.09)*(1-.75*settle);
 const height=clamp(lift?.height||0),steps=lift?.carrier?.gait?.steps;
 const sway=height&&!still?height*Math.sin(Number.isFinite(steps)?steps*Math.PI:t*8):0;
 // Lift the distant stamp above low cover. Dip under the reticle at
 // street level, leaving the footprint on the authoritative floor.
 const dip=lift?0:.43*rise*(1-near)*clamp((13-distance)/5);
 const size=1.11-.57*near+1.02*far;
 const bob=still?0:Math.sin(3.1*t);
 poses[j]=x;poses[j+2]=z;
 poses[j+1]=y+1.26-dip-.55*near+.32*far-.55*settle+.065*bob+1.66*height+.085*sway+.12*pull;
 // Retain the original 92% minimum size with a gentler crest.
 poses[j+3]=scale*size*(1+warning*(.15*pulse-.116));
 // Turn the halo with the enamel. A shallower swing keeps the icon
 // legible between the bright rim and the shaft across the street.
 const swing=still?0:Math.sin(t*2.2);
 poses[j+4]=(.31-.17*far)*swing;
 poses[j+5]=.08*bob+.16*sway;
 poses[j+6]=face;poses[j+7]=y+.096;
 // Concentrate the light instead of expanding either translucent
 // surface, including at the low point of the expiry pulse.
 poses[j+8]=2.12+.16*pulse-.13*far-.1*near;
 poses[j+9]=height>.45?9:8;poses[j+10]=height?.16*sway:.28*swing+pull*.7;
 poses[j+11]=(1.08+.33*pulse)*(1-.43*pull);
 rgba(j+12,tint,.91+.52*pulse+.42*far-.27*pull);
 ringColor(poses,j+16,tint,warning);
 poses[j+19]=(.7+.27*pulse)*scale;
}
// Reuse the collected medal's row. The face becomes the receipt, the 40
// milled rim sections become sparks, and the existing glow expands from
// the actual catch point. Negative face IDs never index the texture array.
function packReceipt(row,e,age,still){
 const j=row*stride,tint=layers[faces[e.mat]];
 const wave=still||e.waiting?1:clamp(age/.54),arc=1-(1-wave)**3;
 const enter=clamp(age/.18),exit=clamp((1.85-age)/.2);
 const size=e.waiting?.87:still?1:(.67+.33*enter+.24*Math.sin(enter*Math.PI))*exit;
 poses[j]=e.x;poses[j+1]=e.y+.93;poses[j+2]=e.z;poses[j+3]=1;
 poses[j+4]=wave;poses[j+5]=size;poses[j+6]=e.waiting?-7:3-e.mat;poses[j+7]=e.y+.11;
 poses[j+8]=wave<1?1.4+arc*3.7:0;poses[j+9]=8;
 poses[j+10]=arc*1.62;poses[j+11]=wave<1?.84+arc*(e.mat===9?15:6):0;
 rgba(j+12,tint,.64*(1-wave)**2);
 rgba(j+16,tint,.92*(1-wave));
}
function packRadio(row,a,still){
 // The halo stops rotating on pickup, holding its last street angle.
 if(!radioTicks||a.radio>radioTicks||radioX!==a.x||radioZ!==a.z){
  radioAngle=0;
  for(let j=0;j<groundCount*stride;j+=stride){
   if(uploaded[j+6]===radioFace&&uploaded[j]===Math.fround(a.x)&&uploaded[j+2]===Math.fround(a.z)){
    radioAngle=uploaded[j+10];
    break;
   }
  }
 }
 radioTicks=a.radio;radioX=a.x;radioZ=a.z;
 const beat=still?.5:.5+.5*Math.cos(a.radio*.05*6);
 const j=row*stride;
 poses[j]=a.x;poses[j+1]=a.y+.53;poses[j+2]=a.z;poses[j+3]=.57;
 poses[j+4]=poses[j+5]=0;poses[j+6]=radioFace;poses[j+7]=a.y+.086;
 poses[j+8]=2.4+beat;poses[j+9]=8;poses[j+10]=still?0:radioAngle;poses[j+11]=1.3+beat;
 rgba(j+12,layers[radioFace],.34+.4*beat);
 rgba(j+16,layers[radioFace],.3+.38*(1-beat));
}
export function clearMedals(){retireMedals();clearPaper();clearCallMedal();clearReceipt();frame=-1;}
function retireMedals(){
 if(placement(body))destroy(body);
 body=null;groundCount=radioTicks=0;
}
export function showMedals(w,eye){
 if(!w?.pickups||!Number.isFinite(w.time)){clearMedals();return false;}
 if(typeof gpu==='undefined'||typeof spawn!=='function')return false;
 if((w.pickups.length||w.pinwheel?.points)&&!Number.isFinite(eye?.x+eye?.z))eye=null;
 showPaper(w,eye);
 const call=showCallMedal(w,eye);
 const a=w.gifts,radio=a?.radio>0&&Number.isFinite(a.radio+a.x+a.y+a.z);
 const receipt=powerReceipt(w);
 if(!(receipt||radio||w.pickups.length)){
  if(body)retireMedals();
  return true;
 }
 const still=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
 const lag=dropLag(w,still);
 let count=0;
 for(const p of w.pickups){
  if(count>=8)break;
  if(call&&p.call)continue;
  const face=faces[p.kind],left=p.until-w.time;
  if(!(face>=0)||!(left>0)||!Number.isFinite(p.x+p.y+p.z+left))continue;
  pack(count++,p.x,p.y,p.z,face,Math.max(0,18-left+lag),left,eye,still,p.lift);
 }
 const ground=count;
 if(radio)packRadio(count++,a,still);
 else radioTicks=0;
 if(receipt&&count<medalCount)packReceipt(count++,receipt,Math.max(0,w.time-receipt.at+lag),still);
 if(!count){if(body)retireMedals();return true;}
 if(typeof OffscreenCanvas==='undefined'||!prepareDrop()){
  // A failed print can be followed by fewer live drops. Keep the
  // unsubmitted rows out of the next local thing's initial buffer.
  poses.set(uploaded);
  retireMedals();
  return false;
 }
 const spawned=!placement(body);
 if(spawned){
  body=spawn({at:[1,0,0,0],'outbreak/visual/dropFace':true,'outbreak/visual/dropGlow':true});
 }
 // A correction, camera move or motion setting can change the pose at
 // the same world time. Compare the bytes that the GPU actually needs.
 uploadRows(poses,uploaded,count*stride,rows*stride,spawned);
 rows=count;groundCount=ground;
 return true;
}
