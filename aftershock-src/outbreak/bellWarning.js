// Same command panel and measured safe area as the Crossing Guard.
// The direction is the sound's origin, never the unseen ringer's position.
import {keyLabel} from '../games/bindings.js';
import {glyph} from '../games/pad.js';
const gold='#ffc16a',ember='#ff944f',red='#ff705c',mint='#72ffda',pale='#fff2ad';
export function bellWarning(q,p,small,phone,pad,direction){
 const c=q?.carillon,s=c?.pulse;
 if(!s||!(p?.hp>0)||c.owner!==p.id||q.phase!=='playing'||p.away)return null;
 const second=c.plays>1||!!s.encore,call=s.bay?'DOORBELL':'CARILLON';
 if(s.result){
  if(s.result==='safe')return null;
  if(s.result==='cut')return {title:'ENCORE',info:small?'CUT':'SILENCED',text:small?'':'RINGER DOWN',hue:mint};
  if(s.result==='jump'){
   const stunned=s.stunned.length?s.stunned.length+' STUNNED':'';
   return {title:'ON BEAT',info:small?'CLEAR':stunned||'CLEAR',text:small?stunned:'THE WAVE IS YOURS',hue:mint};
  }
  if(s.result==='cover')return {title:small?'COVER':call,info:small?'SAFE':'SHELTERED',hue:mint};
  return {title:small?'BELL':call,info:small?'MISSED':'OFF BEAT',text:small?'JUMP ON CHIME':'JUMP ON THE DOUBLE CHIME',hue:red};
 }
 // The compact safe area can be only 104 px wide. During takeoff give
 // the whole heading to the bearing and the command.
 const bearing=direction(q,p,s);
 const title=small&&s.leap?bearing:bearing+' '+(second?'ENCORE':small?'BELL':call);
 // Only show an impact clock for a live intercept. A wall or an escape
 // beyond the last fold can otherwise leave a false countdown on screen.
 if(s.open===false)return {title,info:small?'SAFE':'IN COVER',hue:mint,
  text:s.leap?(small?'HOLD OR JUMP':'STAY IN COVER OR JUMP NOW'):'HOLD COVER'};
 if(s.escaping){
  const clear=s.distance>16;
  return {title,info:clear?'CLEAR':small?'RUN':'KEEP RUNNING',hue:clear?mint:gold,
   text:clear?'STAY BEYOND 16 M':small?'PASS 16 M':'GET BEYOND 16 M'};
 }
 const count=s.phase==='count',beat=s.count;
 const duration=s.duration??(1.65+s.distance/10),left=Math.max(0,s.eta??duration);
 let info,text,hue;
 if(s.leap){
  // Same instant as the paired clapper taps and the upward chevrons.
  const key=phone?'↑':pad?glyph('A'):keyLabel('jump');
  info='JUMP NOW';hue=pale;
  text=small?'JUMP  '+key:key+'  ·  STUN THE HORDE';
 }else{
  info=count?(small?'':'TOLL  ')+beat+' / 3':small?'WAVE':'SHOCKWAVE';
  hue=second||!count||beat===3?red:beat===2?ember:gold;
  if(second&&count)text=small?'KILL RINGER':'KILL THE RINGER OR JUMP';
  else if(s.bay&&count)text=small?'JUMP OR EXIT':'JUMP ON THE CHIME OR STEP OUT';
  else if(count&&beat===1)text=small?'COVER OR WAIT':'TAKE COVER OR JUMP ON CHIME';
  else text=small?'JUMP ON CHIME':'JUMP ON THE DOUBLE CHIME';
 }
 return {title,info,text,hue,clock:(Math.ceil(Math.min(9.9,left)*10-1e-6)/10).toFixed(1)+'s',
  ratio:Math.min(1,left/duration)};
}
