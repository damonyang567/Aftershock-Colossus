// The first three jobs start in sight of a useful target. Give the
// next one a short camera cue if the player is standing still. Any turn,
// movement or Focus input hands the shot straight back to the player.
// Only the ordinary launcher and the actual scene can complete the work.
import {keyLabel} from '../games/bindings.js';
import {pad,glyph,touchLayout} from '../games/pad.js';
import {storyEvent} from './telemetry.js';
import {alignment,lookAt} from './objectives.js';

export function pupil(q){
 const id=q.mission.id;
 return (id<=2||id===3&&q.step===1)&&!q.shift&&!q.remix&&!q.practice;
}
export function tour(q,look,c,at,dt,diff,moving,focus,press){
 const o=q.obj,id=q.mission.id;
 if(!q.step||q.aim||me?.reduceMotion||q.frameDone||id===2&&o.kind!=='wire')return;
 // A second press during reload used to strand the player looking
 // into the crater. A deliberate look, a step or Focus still cancels.
 const sign=id===1&&q.step===1;
 if(focus||moving||diff>.015||press&&!sign||q.age>2.5||alignment(c,look,at)<-.06){
  q.frameDone=true;return;
 }
 const delay=sign?.22:id===3?.35:id===1?.57:.2;
 const duration=sign?.49:id===3?.67:id===1?.65:.36;
 // A quick second trigger asks for the next shot. Use the launcher's
 // existing reload window to finish framing it. No shot is queued here.
 if(sign&&press&&!q.lockout&&!q.extra.quick){
  // Raise the sights only as far as an ordinary aimed shot needs.
  // The rest follows smoothly. A miss into scenery is still a miss.
  const arc=Math.acos(Math.min(1,alignment(c,look,at)));
  if(arc>.37)lookAt(look,c,at,Math.min(arc-.35,.43)/arc);
  q.extra.quick=true;q.framing=null;
 }
 if(q.age<delay&&!q.extra.quick)return;
 if(!q.framing){
  q.framing={start:q.age,turn:look.turn,tilt:look.tilt};
  storyEvent(q,'frame');
 }
 const start=q.framing,u=Math.min(1,(q.age+dt-start.start)/(q.extra.quick?.25:duration));
 look.turn=start.turn;look.tilt=start.tilt;
 lookAt(look,c,at,u*u*(3-2*u));
 if(u>=1)q.frameDone=true;
}

// Keep each suggestion executable. The range and labels still identify
// everything at a distance, including the optional tape beside the car.
export function prompt(q,face){
 const id=q.mission.id,o=q.obj,phone=touchLayout()&&!pad.active;
 const aim=pad.active?glyph('X'):keyLabel('det');
 const button=pad.active?glyph('RT'):'Click';
 q.centerAction='';q.direct=false;
 if(o.kind==='go'){
  const back=id===2&&face<-.52;
  if(back||q.lock){
   const key=pad.active?glyph('L'):keyLabel(back?'downKey':'upKey');
   q.help=phone?(back?'Pull the left stick back':'Push the left stick up'):
    pad.active?key+(back?' back':' forward'):'Hold '+key+(back?' to back up':' to run');
   q.centerAction=o.label;
   q.guide=false;
  }else{
   q.help=phone?'Tap Focus to turn':aim+' to face '+(id===1?'the car':'the lane');
   q.centerAction=q.help;
   q.guide=true;
  }
  if(q.age>6&&q.distance>4)q.hint=phone?'Tap Fly to rise over rubble.':(pad.active?glyph('Y'):keyLabel('fly'))+' to fly over rubble.';
  return;
 }
 if(o.kind!=='hit'&&o.kind!=='wire'&&o.kind!=='blast')return;
 const blast=o.kind==='blast';
 if(q.lock||blast){
  q.direct=phone;
  const verb=o.kind==='wire'?'plant':blast?'blast':'fire';
  q.centerAction=phone?'Tap to '+verb:button+' to '+verb;
  if(phone)q.help='Tap the marker or '+q.action;
  else q.help=blast?button+' to set off all three':button+' to '+verb+'  ·  '+aim+' to aim';
 }else{
  q.centerAction=phone?'Tap Focus':aim+' to aim';
  q.help=phone?'Tap Focus, then '+q.action:aim+' to aim  ·  '+button+' to '+(o.kind==='wire'?'plant':'fire');
 }
 if(q.extra.misses&&q.age>3&&!phone&&!pad.active)q.hint=keyLabel('reset')+' returns you to the starting view.';
}

// In the opening chase a hold on the same action that fired the rocket
// can take the player to cover. Express it entirely as normal movement.
// Letting go, steering, opening a menu or changing objectives ends the
// hold. Never set the position, break cover or report an arrival here.
const held={held:true,pressed:false,released:false,time:0};
const hop={held:true,pressed:true,released:false,time:0};
export function sprint(s,q,a,p,c,look,dt,down,press,moving,diff){
 const o=q.obj,id=q.mission.id;
 if(o.kind!=='go'||id>5||q.remix||q.shift||q.study)return;
 const phone=touchLayout()&&!pad.active,back=id===2;
 const btn=back?'Retreat':'Run';
 const key=phone?btn:pad.active?glyph('RT'):'left click';
 const line=phone?'Hold '+btn:('Hold '+key+(back?' to back up':' to run'));
 q.help=line;q.action=btn;q.direct=phone;
 q.centerAction=phone?line:o.label;
 q.guide=false;
 const e=q.extra;
 if(!down||moving||q.lockout||a.hook.held||s.touch.hook||s.hookLine||a.reset.pressed||a.fly.pressed||s.touch.fly){
  e.dash=null;return;
 }
 if(!e.dash){
  if(!press)return;
  e.dash={at:q.activeTime,x:p.x,z:p.z,free:false};
  q.aim=null;q.focus=false;q.frameDone=true;
  storyEvent(q,'dash');
 }
 const d=e.dash,dest=o.at;
 // Approach on the street side of the fallen marquee. Its frame
 // can wedge between the two posts right across the shortest path.
 const curb=id===1&&!s.fly&&p.z>-4.65&&p.x<10.5&&p.x>1;
 const x=(curb?11.05:dest[0])-p.x,z=(curb?-5.15:dest[2])-p.z,flat=Math.hypot(x,z);
 if(diff>.018||me?.reduceMotion)d.free=true;
 if(!d.free){
  // Retreat with all three charges in view. On the other streets look
  // across the road rather than straight down as the ground approaches.
  // Look past the landing spot during the firehouse jump. Looking
  // straight at a marker below our feet hides the yellow cab.
  const exit=id===3&&q.step===2&&!s.fly?q.mission.steps[3]?.at:null;
  const lead=exit?Math.min(1,Math.max(0,(6.5-flat)/6)):0;
  const gaze=lead?[dest[0]+(exit[0]-dest[0])*lead,dest[1],dest[2]+(exit[2]-dest[2])*lead]:dest;
  const point=back?q.mission.steps.at(-1).at:[gaze[0],Math.max(c.y-1.15,gaze[1]+.91),gaze[2]];
  lookAt(look,c,point,Math.min(1,dt*9));
 }
 if(flat>.5){
  const co=Math.cos(look.turn),si=Math.sin(look.turn);
  a.move.right=(co*x-si*z)/flat;
  a.move.forward=(-si*x-co*z)/flat;
  if(!s.fly&&flat>4){a.run=held;a.autoSprint=false;}
 }
 if(s.fly){
  if(p.y-dest[1]>1.25)a.lower=held;
  else if(p.y-dest[1]<-1.25)a.jump=held;
 }else if(q.activeTime-d.at>.47){
  if(flat>2&&Math.hypot(p.x-d.x,p.z-d.z)<.66)a.jump=hop;
  d.at=q.activeTime;d.x=p.x;d.z=p.z;
 }
 q.help=back?'Backing up · Release to stop':'Running · Release to stop';
 if(q.age<5&&q.hinted)q.hint='';
 q.centerAction=o.label;
 q.yaw=look.turn;q.pitch=look.tilt;
}
