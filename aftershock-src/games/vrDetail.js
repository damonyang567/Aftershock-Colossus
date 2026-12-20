// Frame pressure is local to a viewer. Never change simulation or input
// timing. Keep the lighter street until the end of the headset session
// so regaining the target rate cannot turn all the expensive work back on.
export function streetBudget(){
 let slow=0,fast=false;
 return {
  sample(active,playing,elapsed,quality){
   if(!active){slow=0;fast=false;return;}
   if(fast)return;
   if(!playing){slow=0;return;}
   if(quality>0&&quality<.69){fast=true;return;}
   // Safari may not expose GPU timers. Count sustained misses, ignoring
   // pauses, scene setup and a single frame spent loading a program.
   if(!(elapsed>0&&elapsed<.24)){slow=0;return;}
   slow=elapsed>1/50?slow+1:Math.max(0,slow-2);
   if(slow>=10)fast=true;
  },
  get light(){return fast;}
 };
}
