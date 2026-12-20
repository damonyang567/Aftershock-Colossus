// signal/view.js + signal/stage.js. Share one local draw across all
// origami folds, the landing shadow, the tape ring and the paper stars.
import {fold,foldedMoves} from './skipPose.js';
import {skipView} from '../skip.js';
import {placement} from './placement.js';
let thing,poseAt=-1,actor,animate;
export function clearSkip(){
 if(placement(thing))destroy(thing);
 if(thing)animate?.(null);
 thing=actor=null;poseAt=-1;
}
export function showSkip(w,nav,p,eye){
 const pose=nav?.solo&&p?.hp>0&&skipView(w,nav)?.dog.pose;
 const e=eye||p;
 if(!pose||pose.alpha<=0||Math.hypot(e.x-pose.p[0],e.y-pose.y,e.z-pose.p[1])>56){
  if(thing)clearSkip();return;
 }
 const fresh=!placement(thing);
 if(!fresh&&pose===actor&&pose.age===poseAt)return;
 if(fresh)thing=spawn({at:[1,0,0,0],'outbreak/visual/skipFold':true});
 animate??=fold();
 if(actor!==pose)animate(null);
 animate(pose);gpu.writeBuffer(foldedMoves);
 actor=pose;poseAt=pose.age;
}
