// Hand the live controls to the selected tool. No kit shortcuts, camera
// presets or rides can take over a mission. Flight and grapple stay free.
import {actions,keyLabel} from '../games/bindings.js';
import {pad,glyph,touchLayout} from '../games/pad.js';
import {hotelAim} from './hotelAim.js';
import {pupil,tour,prompt,sprint} from './coach.js';
import {specialCheck} from './specials.js';
import {storyEvent} from './telemetry.js';
import {speak,cue,flash} from './radio.js';
import {writeBook} from './profile.js';
import {honorTape} from './honors.js';
import {evidence,indicate,lookAt,alignment} from './objectives.js';

const idle={held:false,pressed:false,released:false,time:0};
const allowed=new Set(['upKey','leftKey','downKey','rightKey','run','lower','jump','fire','alt','hook','det','reset','fly']);
const unused=actions.map(a=>a[0]).filter(k=>!allowed.has(k)).concat(['backquote','info']);
const dist=(p,b)=>Math.hypot(p.x-b[0],p.y-b[1],p.z-b[2]);
function spend(a,t){
 a.fire=idle;a.blockPointer=true;t.fire=false;
}
function tape(q,p){
 if(!q.intelAt)return;
 const d=dist(p,q.intelAt);
 q.intelDistance=Math.round(d);
 if(d>2.2)return;
 q.intelFound=true;q.intelAt=null;
 honorTape(q);
 q.profile.intel[q.mission.id]=1;writeBook(q.profile);
 flash(q,'Tape saved · '+q.mission.intel.label,2.6);
 speak(q,q.script.tape);
 cue(q,'knock');
}
export function control(s,q,a,p,c,look,dt,issue,commit){
 const o=q.obj,t=s.touch;
 for(const k of unused)a[k]=idle;
 a.stunt=null;a.previous=false;a.kitAction='';
 t.use=t.demo=t.next=t.sling=t.replay=t.contract=t.site=t.train=t.hijack=t.volley=t.cloud=t.night=t.help=false;
 const coach=pupil(q);
 if(q.poked){q.poked=false;storyEvent(q,'tapTarget');}
 const focus=q.cmd==='focus'||(pad.active?pad.X.pressed:a.det.pressed);
 q.cmd='';a.det=idle;
 if(s.respawn||s.syncing||s.loading||!q.placed||q.phase!=='playing'){
  spend(a,t);return false;
 }
 const down=!!(a.fire.pressed||a.fire.held||t.fire||!a.blockPointer&&!pointer.touch&&pointer.down&&(pointer.buttons&1));
 const press=!!(a.fire.pressed||down&&!q.edge);
 q.edge=down;
 const diff=Math.abs(look.turn-(q.yaw??look.turn))+Math.abs(look.tilt-(q.pitch??look.tilt));
 const moving=Math.abs(a.move.right)+Math.abs(a.move.forward)>.07;
 const active=down||focus||moving||a.hook.held||t.hook||a.jump.held||t.jump||a.lower.held||t.lower||
  a.fly.pressed||t.fly||a.reset.pressed||a.alt.held||diff>.0015;
 if(active){
  if(!q.started){
   if(q.provisional)commit(q);
   q.started=true;storyEvent(q,'action');
  }
  q.recent=q.activeTime;
 }

 q.camera=c;q.playingNow=!!active||q.activeTime-q.recent<1.65;
 const check=o.kind==='special'||o.kind==='switch'?specialCheck(s,q,o):null;
 const at=q.target=check?.at||(coach&&q.mission.id===1&&hotelAim(s,q,c,look,press,focus))||o.at;
 if(coach)tour(q,look,c,at,dt,diff,moving,focus,press);
 if(focus){
  q.frameDone=true;
  q.aim=q.activeTime+(me?.reduceMotion?.01:.36);
  q.focus=true;cue(q,'focus');storyEvent(q,'focus');
 }
 if(q.aim){
  const rest=q.aim-q.activeTime;
  lookAt(look,c,at,me?.reduceMotion||rest<.08||press?1:Math.min(1,dt*17));
  if(rest<=0||press){q.aim=null;q.focus=false;}
 }
 // Ignore the receiver's own camera motion when counting active play.
 q.yaw=look.turn;q.pitch=look.tilt;
 const access=q.assist||touchLayout()||pad.active;
 q.distance=Math.round(dist(o.kind==='go'?p:c,at));
 const face=alignment(c,look,at);
 q.cone=o.kind==='go'||o.kind==='scan'||o.kind==='blast'?0:access?.969:.993;
 // A first-time player aiming anywhere on the doorway still wants
 // the support. Grade only the real collision, including intervening cars.
 if(coach&&(o.kind==='hit'||o.kind==='wire')){
  q.cone=o.kind==='wire'?.958:q.step===0?.885:.923;
 }
 q.lock=face>=(o.kind==='scan'?(access?.946:.978):o.action?.945:q.cone||.965);
 const range=!o.range||dist(c,at)<=o.range;
 q.help=indicate(q,o.kind,range);
 if(o.kind==='scan'&&!q.started)q.help=(touchLayout()&&!pad.active?'Tap Focus':(pad.active?glyph('X'):keyLabel('det'))+' to focus')+' · Hold steady';
 // Give the next useful input, especially when the second target is
 // off screen. Don't ask players to fire into the old impact crater.
 const phone=touchLayout()&&!pad.active,early=q.mission.id<=5;
 const bearing=pad.active?glyph('X'):keyLabel('det');
 q.guide=!q.lock&&o.kind!=='blast'&&o.kind!=='damage'&&o.kind!=='throw'&&
  (early&&o.kind!=='go'||q.mission.id===1||q.age>(o.kind==='go'?3.2:1.8)*q.tune.hint);
 if(q.guide){
  q.help=phone?'Tap Focus to turn':bearing+' to face the marker';
 }else if(q.lock&&phone&&o.kind==='go'&&early)q.help='Push the left stick forward';
 else if(!q.lock&&phone&&q.mission.id===2&&o.kind==='go'&&face<-.45)q.help='Pull the left stick back';
 if(o.kind==='throw'&&s.carrying){
  q.guide=!q.lock;
  q.help=q.lock?'Release to throw':(phone?'Tap Focus':bearing+' to aim')+' · Release to throw';
 }
 if(q.mission.id<=2){
  // A runner only needs to face the horizontal bearing. On the final
  // approach the mark drops below eye level even on a perfect course.
  let heading=face;
  if(o.kind==='go'&&!s.fly){
   const x=c.x-at[0],z=c.z-at[2];
   heading=(x*Math.sin(look.turn)+z*Math.cos(look.turn))/Math.max(.01,Math.hypot(x,z));
   q.lock=heading>.932;
   if(q.lock)q.guide=false;
  }
  prompt(q,heading);
  if(q.extra.hotelBlocked){
   q.lock=q.direct=q.guide=false;
   q.help=q.centerAction='Shot blocked · Step sideways';
  }
 }
 else if(phone&&q.lock&&['hit','wire','blast'].includes(o.kind)){
  q.direct=true;q.help='Tap the marker or '+q.action;
 }else q.direct=false;
 sprint(s,q,a,p,c,look,dt,down,press,moving,diff);
 // Throw uses the physical release edge. Preserve the whole hold across
 // the lift → throw transition, even if the hand changes this frame.
 const manual=o.action||['go','scan','blast'].includes(o.kind);
 if(manual||q.lockout&&o.kind!=='throw')spend(a,t);
 if(!down)q.lockout=false;
 if(!q.started)return false;
 q.age+=dt;
 tape(q,p);
 if(q.age>Math.min(7,Math.max(3,q.limit/16))*q.tune.hint&&!q.hinted){
  q.hinted=true;q.hint=o.hint||'';storyEvent(q,'hint');
 }
 if(!q.stalled&&q.age>Math.min(30,Math.max(14,q.limit*.18))){
  q.stalled=true;storyEvent(q,'stalled');
 }
 const completed=evidence(s,q,o,dt,p,c,press||o.action==='gold'&&down,issue,range,check);
 if(completed&&o.kind!=='lift'){
  q.lockout=down;spend(a,t);
 }
 return completed;
}
