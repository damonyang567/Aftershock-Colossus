// Outbreak — Last Light v3, audio.powerReply, post and the runner rally.
// Stay on the existing capped encounter bus. No ambient loop or audio clock.
import {paradeCues} from './parade.js';
import {play} from './finaleSound.js';

function answer(local,hz,resolve){
 local('sine',hz*1.009,hz,resolve?1.76:.96,.16,0,2350);
 local('triangle',hz*2.016,hz*2,.34,.046,.006,2750);
 if(resolve)local('sine',hz*.5,hz*.499,1.9,.19,.012,1100);
}
function signal(local,kind,beat){
 // The rally's low B and F-sharp under the lantern tune. As the lure
 // breaks, the descending stroke from Dead Line cuts the pair short.
 if(kind==='release'&&beat){
  // undertowSound.contact, compressed to one dry attack per warning.
  local('triangle',485+121*beat,236,.13,.19,0,1750);
 }else if(kind==='release'){
  local('triangle',179,34,.57,.25,0,880);
  local('noise',0,0,.35,.18,0,790);
 }else{
  local('triangle',123.47*1.48,123.47,.46,.088,0,560);
  local('noise',0,0,.15,.058,0,840);
  local('triangle',92.5*1.48,92.5,.46,.088,.15,560);
 }
}
export function paradeSound(dial,w,p,local,warm){
 const list=paradeCues(w,p);
 if(!list?.length)return;
 const latest=list[list.length-1];
 if(dial.paradeList!==list){
  dial.paradeList=list;dial.paradeSerial=0;
 }
 if(dial.paradeSerial===latest.serial)return;
 // One render can span several writer ticks. Consume each edge once,
 // even when a runner and a reply arrive in the very same tick.
 const seen=dial.paradeSerial;
 dial.paradeSerial=latest.serial;
 if(!warm)return;
 // A slow frame may contain the rally, two march notes and the end
 // of the lure. Keep the latest alert and melody, with the earned mint
 // reply taking priority. Neither should become a chord of stale notes.
 let alert,note;
 for(const c of list){
  const age=w.frame-c.frame;
  if(c.serial<=seen||age<0||age>7)continue;
  if(c.kind==='runners'||c.kind==='release')alert=c;
  else if(c.kind==='reply'){if(note?.n!==988)note=c;}
  else play(local,c.kind,c.n);
 }
 if(alert)signal(local,alert.kind,alert.n);
 if(note&&(note.n===988||alert?.kind!=='release'))answer(local,note.n,note.resolved);
}
