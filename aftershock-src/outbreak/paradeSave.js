// Solo room extension. The race clock is in 20 Hz steps. A negative age
// means the two-second lead-in of a subsequent procession. Neither a
// dropped receipt nor a reload can replay the point debit or mint bonus.
const n=(x,m)=>Number.isInteger(x)&&x>=0&&x<=m;
function valid(s){
 if(!s||!Array.isArray(s.wins)||!Array.isArray(s.gold)||s.wins.length!==2||s.gold.length!==2)return false;
 // Only a won ticket can resume a lure. A joined flag before the
 // 25-step mint run, or on another lane's win, is never authoritative.
 if(!n(s.phase,3)||!n(s.side,1)||!Number.isInteger(s.age))return false;
 if(s.phase===3){
  if(s.previous!==s.side+1||!s.wins[s.side]||!s.streak||s.joined&&s.age<25)return false;
 }else if(s.joined||s.late||s.phase!==2&&(s.age||s.side))return false;
 return n(s.round,65535)&&s.round>=12&&(s.round-12)%5===0&&
  n(s.late,2)&&n(s.joined,1)&&n(s.previous,4)&&
  (s.phase===3?n(s.age+40,640):n(s.age,s.side?199:139))&&
  n(s.streak,65535)&&n(s.longest,65535)&&
  n(s.best,32767)&&s.best>=s.longest&&s.longest>=s.streak&&
  n(s.wins[0],5)&&n(s.wins[1],5)&&n(s.gold[0],15)&&n(s.gold[1],15);
}
export function saveParade(w,out){
 const s=w.parade;
 if(!valid(s)||!(out?.length>=3))return false;
 out[0]=(s.round|s.phase<<16|s.side<<18|s.late<<19|s.joined<<21|(s.age+40)<<22)>>>0;
 out[1]=(s.streak|s.longest<<16)>>>0;
 out[2]=(s.wins[0]|s.wins[1]<<3|s.gold[0]<<6|s.gold[1]<<10|s.previous<<14|s.best<<17)>>>0;
 return true;
}
export function loadParade(w,data){
 if(!(data?.length>=3))return false;
 const a=data[0],b=data[1],c=data[2];
 if(!n(a,0xffffffff)||!n(b,0xffffffff)||!n(c,0xffffffff))return false;
 const s={round:a&65535,phase:a>>>16&3,side:a>>>18&1,late:a>>>19&3,joined:a>>>21&1,age:(a>>>22)-40,
  streak:b&65535,longest:b>>>16,best:c>>>17,previous:c>>>14&7,wins:[c&7,c>>>3&7],gold:[c>>>6&15,c>>>10&15]};
 if(!valid(s))return false;
 w.parade=s;w.paradeFrame=w.frame;w.paradeWave=w.wave-(w.phase==='break'?1:0);
 if(s.longest)(w.runStats??={}).parade={longest:s.longest,best:s.best};
 return true;
}
