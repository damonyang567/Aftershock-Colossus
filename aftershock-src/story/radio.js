import {state} from '../state.js';
import {shipBus} from '../audio.js';
import {scoreCue,scoreStep} from './score.js';
import {voiceStep,voiceDuration,preload} from './voice.js';

const device=()=>state.sound===0||state.sound===false?null:shipBus();
export function cue(q,name){scoreCue(device(),q,name);}
export function flash(q,text,secs=1.6){
 q.flash=text;q.flashUntil=q.activeTime+secs;
}
export function speak(q,pair,interrupt=false){
 if(!pair)return;
 if(!interrupt&&q.radio&&q.radioUntil>q.activeTime+.12){
  if(q.queue.length<3)q.queue.push(pair);
  return;
 }
 if(interrupt)q.queue.length=0;
 q.radio=pair;q.radioId++;q.radioAt=q.activeTime;
 q.radioUntil=q.activeTime+Math.max(2.65,Math.min(9,.65+pair[1].length/15),voiceDuration(pair)+.5);
 cue(q,'radio');
}
export function tuneIn(q){if(q.profile.voices)preload(device(),q.mission.id);}
export function radioStep(q){
 if(q){
  if(q.activeTime>=q.flashUntil)q.flash='';
  if(q.activeTime>=q.radioUntil){
   q.radio=null;
   if(q.queue.length)speak(q,q.queue.shift());
  }
 }
 const mix=device();
 scoreStep(mix,q);voiceStep(mix,q);
}
