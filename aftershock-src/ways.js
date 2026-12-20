// A sound's way to the street: a filter if it has one, a level, a place
// between the ears. A browser keeps every node a sound was made of until the
// page itself collects, and a page that makes little garbage seldom does: behind
// a minute of fighting a phone held four thousand of each, tens of kilobytes a
// sound. So a way is used again once its source has ended, and there are as many
// as ever sounded together. One that waits is joined to nothing: a browser works
// out every sample of a filter and a place that stand on the street unfed, and
// behind a fight a hundred and twenty that waited cost more than all that played.
// An idle route refers back to its own output. A closed room must
// be able to release the whole graph with that output.
const idle=new WeakMap();
export function way(ac,out,toned=false){
 let free=idle.get(out);if(!free)idle.set(out,free=[[],[]]);
 return free[+toned].pop()||make(ac,out,toned,free[+toned]);
}
// A filter or a place between the ears that moves is worked out once for each
// block of 128 samples, a 375th of a second, where a browser would do it for
// every sample: no ear tells the two apart, and a fight moves forty at once.
export function byBlock(node){
 if(!node)return node;
 const moves=node.frequency||node.pan;
 if(moves)moves.automationRate='k-rate';
 if(node.positionX){
  try{
   node.positionX.automationRate='k-rate';
   node.positionY.automationRate='k-rate';
   node.positionZ.automationRate='k-rate';
  }catch{}
 }
 return node;
}
function make(ac,out,toned,free){
 const gain=ac.createGain(),stereo=byBlock(ac.createStereoPanner()),filter=toned?byBlock(ac.createBiquadFilter()):null;
 const level=gain.gain,pan=stereo.pan,hz=filter?.frequency;
 gain.connect(stereo);
 return {filter,level,pan,hz,play(src,over=null){
  filter?.connect(gain);stereo.connect(out);
  src.connect(filter||gain);
  src.onended=()=>{
   src.disconnect();filter?.disconnect();stereo.disconnect();over?.();
   level.cancelScheduledValues(0);pan.cancelScheduledValues(0);hz?.cancelScheduledValues(0);
   free.push(this);
  };
 }};
}
// A standing sound's level, place or pitch goes to the browser only where it
// differs by more than an ear tells. Each word of one has a browser work that
// number out for every sample until it settles.
const said=new WeakMap();
export function eases(param,to,t,pace){
 const was=said.get(param);
 if(was!==undefined&&Math.abs(to-was)<=.0001+.01*Math.abs(was)&&(to||!was))return;
 said.set(param,to);param.setTargetAtTime(to,t,pace);
}
// A sound that stands for the whole game is joined to its way only while it is
// heard. One at level nothing costs as much as one in full voice.
export function standing(src,into,level){
 let joined=false,rests=0;
 return (to,t,pace)=>{
  if(to<.0001)to=0;
  if(to){rests=0;if(!joined){joined=true;src.connect(into);}}
  else if(joined){if(!rests)rests=t+9*pace;else if(t>rests){joined=false;src.disconnect();}}
  eases(level,to,t,pace);
 };
}
