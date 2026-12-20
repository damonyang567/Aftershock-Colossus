// One First Light attempt uses two checkpoint words, shared with the
// multiplayer vote. Charge is in 1/400ths of a second, clocks in frames.
// A resumed chase must observe the pursuers moving again, never award a
// light from stale motion. Completed pools and the current flame survive.
const stages=['idle','preview','queued','south','north','lit','carry','won'];
const within=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
function valid(w,s,mode,attempt,win){
 if(mode<0||!within(s.charge,1599)||!within(s.ticks,600)||!within(s.rate,2)||
    !within(s.party,7)||!within(s.round,262143)||!within(s.gates||0,3)||!within(s.note,31)||!within(s.notice,127)||
    !within(win,3)||s.party&&(!(s.party&4)||s.round<12||mode<5))return false;
 if(mode>=3&&!attempt||!mode&&s.round||mode&&!s.round)return false;
 if(mode!==3&&mode!==4&&(s.charge||s.rate)||mode===1&&s.ticks>33||
    (mode===3||mode===4)&&!s.ticks||mode===6&&(s.ticks>100||s.round<12)||
    (mode===0||mode===2||mode===5||mode===7)&&s.ticks)return false;
 if(mode===7)return w.phase==='lost'&&!w.left&&!w.enemies.length&&s.round===w.wave-1&&
   win===(s.round<12?1:s.party===7?3:2);
 if(win)return false;
 if(w.phase==='lost'||!mode)return true;
 const wave=w.wave-(w.phase==='break'?1:0);
 return s.round===wave+(mode<3?1:0)&&(mode!==6||w.phase==='break')&&
   (mode!==3&&mode!==4||w.phase==='playing');
}
export function saveLight(w,out){
 const s=w.firstLight;
 if(!s)return false;
 const mode=stages.indexOf(s.stage),win=w.victory||0;
 if(!valid(w,s,mode,w.firstLightAttempted,win))return false;
 out[0]=mode|s.charge<<3|s.ticks<<14|s.rate<<24|s.party<<26|!!w.firstLightAttempted<<29|win<<30;
 out[1]=s.round|(s.gates||0)<<18|s.note<<20|s.notice<<25;
 return true;
}
export function loadLight(w,data){
 const a=data[0],b=data[1],mode=a&7,win=a>>>30,attempt=!!(a&1<<29);
 const s={stage:stages[mode],charge:a>>>3&2047,ticks:a>>>14&1023,rate:a>>>24&3,
  party:a>>>26&7,round:b&262143,gates:b>>>18&3,note:b>>>20&31,notice:b>>>25};
 if(!valid(w,s,mode,attempt,win))return false;
 w.firstLight=s;
 if(attempt)w.firstLightAttempted=true;
 if(win){w.victory=win;w.victoryRound=s.round;}
 return true;
}
