// Seven openings, nine bits each. 0..3 planks, 4 permanently unsupported,
// or 3 plank counts x 10 survivor marks x 15 partial 20 Hz repair steps.
// The mark is the persistent one-hot survivor identity, never a guest id.
export const lostFrame=4;
export const boardCount=q=>q<5?q:Math.floor((q-5)/150);
export const repairStep=q=>q<5?0:(q-5)%15+1;
export const repairMark=q=>q<5?0:1<<(Math.floor((q-5)/15)%10);
export const heldBoard=(count,mark,ticks)=>5+count*150+(31-Math.clz32(mark))*15+ticks-1;
export function saveBoards(w,pair){
 const b=w.boards;
 if(!b||b.length!==7)return false;
 let lo=0,hi=0;
 for(let i=0;i<7;i++){
  const q=b[i];
  if(!Number.isInteger(q)||q<0||q>454)return false;
  if(i<=3)lo|=q<<(i*9);
  if(i===3)hi=q>>>5;
  if(i>3)hi|=q<<(i*9-32);
 }
 pair[0]=lo>>>0;pair[1]=hi>>>0;
 return true;
}
export function loadBoards(w,pair){
 const lo=pair[0],hi=pair[1];
 if(!Number.isInteger(hi)||hi<0||hi>0x7fffffff||!Number.isInteger(lo)||lo<0||lo>0xffffffff)return false;
 const b=[lo&511,lo>>>9&511,lo>>>18&511,(lo>>>27)|(hi&15)<<5,hi>>>4&511,hi>>>13&511,hi>>>22&511];
 for(const q of b)if(q>454)return false;
 w.boards=b;
 return true;
}
