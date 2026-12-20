// Outbreak run.js and game.js. The same
// confirmed kill that pays a survivor owns their streak. A held Ready
// carries a live streak but never grants another kill or another payout.
function record(p){
 return p.roundChain||(p.roundChain={chain:0,bestChain:0,until:0,chainLead:0,spent:false});
}
// A kill on the deadline still counts. A director reply, like Ready,
// requires time to spare. Compare frame numbers across float32 saves.
export function liveChain(w,p){
 const s=p.roundChain;
 return s&&w.frame<Math.round(s.until*20)?s.chain:0;
}
export function paidFirst(w,p){
 if(w.wave===1)record(p).spent=true;
}
export function finishChain(w,p){
 const s=record(p);
 // The donor keeps counting through every round. Both confirmed counts
 // occupy nine bits. At the limit keep refreshing the same live window
 // without wrapping to zero or causing the whole room's save to fail.
 s.chain=w.frame<=Math.round(s.until*20)?Math.min(511,s.chain+1):1;
 s.until=(w.frame+48)/20;
 s.bestChain=Math.max(s.bestChain,s.chain);
 s.chainLead=0;
}
export function keepChain(run,time,lead=0){
 if(run?.chain>=2&&Math.round(run.until*20)>Math.round(time*20)){
  run.until=(Math.round(time*20)+68)/20;
  if(lead)run.chainLead=lead;
 }
}
export function chainStep(w,p){
 const s=p.roundChain;
 if(!s)return;
 if(s.chainLead&&w.phase==='playing'){
  s.until=(Math.round(s.until*20)+1)/20;
  s.chainLead=Math.max(0,Math.round(s.chainLead*20)-1)/20;
 }
}
// Reserved per-seat word supplied by the room codec. All deadlines are
// relative simulation ticks. Zero remaining is distinct from the last
// eligible tick, which still counts for a finish but no longer for Ready.
export function packChain(w,p){
 const s=p.roundChain;
 if(!s)return 0;
 const {chain,bestChain,until,chainLead,spent}=s;
 const left=Math.max(0,Math.round(until*20)-w.frame+1),lead=Math.round(chainLead*20);
 if(!Number.isInteger(chain)||chain<0||!Number.isInteger(bestChain)||bestChain<chain||bestChain>511||
    !Number.isFinite(until)||!Number.isFinite(lead)||lead<0||lead>40||left>69||
    typeof spent!=='boolean'||lead&&(chain<2||!left))return -1;
 return (chain|(bestChain<<9)|(left<<18)|(lead<<25)|(spent?0x80000000:0))>>>0;
}
export function unpackChain(w,p,word){
 if(!Number.isInteger(word)||word<0||word>0xffffffff)return false;
 if(!word)return true;
 const chain=word&511,bestChain=word>>>9&511,left=word>>>18&127,lead=word>>>25&63;
 if(chain>bestChain||left>69||lead>40||lead&&(chain<2||!left))return false;
 p.roundChain={chain,bestChain,until:(w.frame+left-1)/20,chainLead:lead/20,spent:!!(word>>>31)};
 return true;
}
