// In offline sandbox play seat.agreed() trails floor(time.now*60) by
// three ticks. A generic tool asks for the next tick, so it would wait
// four extra turns even when input is already known on this page. At
// 0.18x that is 370 ms after the flash. Schedule directly on the next
// available solo turn, never before the player actually sends a command.
import {ACT} from './rig.mjs';
const SOLO_HOLD=3;

export class StepClock{
  constructor(){this.reset();}
  reset(){this.frame=-1;this.due=-1;}
  issue(s,frame,tool){
    const latest=s.streetTick;
    let due=frame;
    const motion=tool===ACT.POSE||tool===ACT.STEP||tool===ACT.RUMBLE;
    const local=!s.company&&!s.syncing&&!s.loading&&!s.pendingReset&&!s.zombies&&!s.playing;
    if(local&&(motion||tool===ACT.BIRTH)&&Number.isSafeInteger(latest)&&latest>0){
      // streetTick names a confirmed session frame. stats.tick only
      // counts busy simulation steps, so it loses time during a lapse.
      due=Math.max(latest+1,frame-1-SOLO_HOLD);
      // Keep successive samples ordered. Publish strikes and the matching
      // pose on one turn if they were made at the same instant.
      due=Math.min(frame,Math.max(due,this.due+(this.frame===frame?0:1)));
    }
    this.frame=frame;
    this.due=due;
    return due;
  }
}
