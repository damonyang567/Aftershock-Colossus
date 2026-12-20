// Keep map navigation local. The crew receives only released combat inputs.
// A menu or death closes the touch map without discarding a survivor's pin.
import {chartRepeat} from './control.js';
// The radar consumes these requests by clearing its slot. Their contents
// never change, even if several walk steps precede the next HUD update.
const upStep={step:-1},downStep={step:1},tower={key:'lastStand'};
const digits=Array.from({length:10},(_,index)=>({index}));
export function resetChart(s){
 s.zMapTap=s.zChartHeld=s.zArrowUsed=false;
 s.zChartPick=s.zPin=null;
 s.zChartRepeat=0;
 s.zWheelAt=s.zWheelEnd=-1;
}
export function chartKeys(s,raw,a,pad,allowed){
 const last=s.zChartHeld;
 if(s.zMapTap&&(!allowed||!pointer.touch||s.zPad))s.zMapTap=false;
 const open=s.zChartHeld=!!(allowed&&(s.zPad?pad.Back?.held:s.zMapTap||a.train?.held));
 // Up and Down normally feed Spawn's combined walking axis. Keep WASD
 // and the analog stick usable. Finish consuming a held arrow on release.
 let up,down;
 if(open||s.zArrowUsed){
  up=raw?.arrowU;down=raw?.arrowD;
  s.zArrowUsed=!!(up?.held||down?.held||up?.pressed||down?.pressed);
  if(s.zArrowUsed&&a.move)a.move.forward=+!!a.upKey?.held-+!!a.downKey?.held||(s.zPad?-pad.y||0:0);
 }
 if(!open&&(last||s.zChartPick||s.zChartRepeat)){s.zChartPick=null;s.zChartRepeat=0;}
 if(!allowed)return false;
 // Reject the tail of a touchpad scroll after U comes up, without
 // suppressing deliberate trigger presses or the next weapon button.
 const wheel=pointer.wheel;
 if(!open&&!wheel)return !!last;
 const now=time.now;
 if(wheel&&(open||last||s.zWheelEnd>now))s.zWheelEnd=now+.12;
 if(!open)return !!last;
 // Only a press made on this chart can start a repeat. Holding a
 // movement key while opening the map must leave the old pin alone.
 const prev=s.zPad?pad.Up:up,next=s.zPad?pad.Down:down;
 const step=chartRepeat(s,prev,next,now);
 if(step)s.zChartPick=step<0?upStep:downStep;
 if(!s.zPad){
  // Direct shortcuts outrank any residual trackpad scroll. Outbreak
  // accepts at most one wheel step per 95 ms, even on a fast trackpad.
  const pick=a.tower?.pressed?tower:a.winch?.pressed?digits[9]:
   a.one?.pressed?digits[0]:a.two?.pressed?digits[1]:a.three?.pressed?digits[2]:
   a.four?.pressed?digits[3]:a.five?.pressed?digits[4]:a.six?.pressed?digits[5]:
   a.seven?.pressed?digits[6]:a.eight?.pressed?digits[7]:a.nine?.pressed?digits[8]:null;
  if(pick){
   s.zChartPick=pick;
   s.zChartRepeat=0;s.zWheelAt=now+.095;
  }else if(wheel&&!step&&!s.zChartRepeat&&(!(s.zWheelAt>now)||s.zWheelAt>now+.1)){
   s.zWheelAt=now+.095;s.zChartPick=wheel<0?upStep:downStep;
  }
 }
 return true;
}
