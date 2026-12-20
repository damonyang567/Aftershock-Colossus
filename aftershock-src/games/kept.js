// What this page last said of a box. A box keeps its look and its words, so saying
// the same again changes nothing and still costs the engine a read of every letter.
const told=new WeakMap();
function of(box){
 let q=told.get(box);
 if(!q)told.set(box,q={style:null,text:null,due:0});
 return q;
}
// A HUD drawn within paced() is worked out on every beat, and its boxes are told
// thirty times a second: each telling lays the glass out again. `once`: a mark
// pinned to a place in the world, which has to turn with the picture.
const late=new Map();
let held=false,toldAt=-1;
export function dress(box,style,once=false){
 const q=of(box);
 if(q.style!==style){q.style=style;if(held&&!once){q.due|=1;late.set(box,q);}else box.style=style;}
 return style;
}
export function write(box,text,once=false){
 const q=of(box);
 if(q.text!==text){q.text=text;if(held&&!once){q.due|=2;late.set(box,q);}else box.text=text;}
 return text;
}
export function settle(){
 for(const [box,q] of late){
  const due=q.due;
  q.due=0;
  // A box retired while it waited has no look to tell.
  if(told.get(box)!==q||box.style===undefined)continue;
  if(due&1)box.style=q.style;
  if(due&2)box.text=q.text;
 }
 late.clear();
}
export function paced(draw){
 held=true;
 try{draw();}finally{held=false;}
 const now=time.now;
 if(now>=toldAt&&now-toldAt<.03)return;
 toldAt=now;settle();
}
