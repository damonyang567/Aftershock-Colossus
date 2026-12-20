// Keep the landing at bit zero. Legacy runs and an unanswered receiver
// write nothing else. Each player mark is a one-hot, ten-seat identity.
// Preserve a miss and an accepted jump across elections without a new
// clock or a row per player. Never reinterpret an unmarked landing.
const exact=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
export function packLastCall(w){
 const c=w.lastCall;
 if(!c)return 0;
 if(!w.powerOn)return null;
 if(c.stage==='done'||c.stage==='tape'){
  const ticks=Math.round(c.age*20),done=c.stage==='done';
  if(c.echoes!==3||c.active||!exact(ticks,0,done?320:80))return null;
  return (0x80000000|((done?5:4)<<1)|(ticks<<4))>>>0;
 }
 if(c.stage!=='record'||!exact(c.echoes,0,2)||!exact(c.ticks,-5,43)||
    !exact(c.tried,0,1023)||!exact(c.hit,0,1023)||c.hit&~c.tried||
    !c.active&&(c.ticks!==43||c.tried||c.hit||c.miss))return null;
 return (0x80000000|((c.echoes+1)<<1)|((c.active?c.ticks+5:49)<<4)|
         (c.tried<<10)|(c.hit<<20)|(+!!c.miss<<30))>>>0;
}
export function unpackLastCall(w,word){
 if(!(word>>>1))return true;
 if(!(word>>>31)||!w.powerOn)return false;
 const mode=word>>>1&7;
 if(mode===4||mode===5){
  const ticks=(word&0x7fffffff)>>>4,done=mode===5;
  if(ticks>(done?320:80))return false;
  w.lastCall={stage:done?'done':'tape',echoes:3,active:false,age:ticks/20};return true;
 }
 if(mode<1||mode>3)return false;
 const time=word>>>4&63,tried=word>>>10&1023,hit=word>>>20&1023,miss=!!(word&0x40000000);
 if(time>49||hit&~tried||time===49&&(tried||hit||miss))return false;
 w.lastCall={stage:'record',echoes:mode-1,active:time!==49,ticks:time===49?43:time-5,tried,hit,miss};
 return true;
}
