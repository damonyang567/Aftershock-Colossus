// Last Ride Out 2, simulation.js, src/coop/teamLight.js. The host steps
// at 20 Hz. Use integer quarters of a step for the original 0.75 decay.
// Stable survivor marks extend the original four slots to a crew of ten.
import {lightRoute,lightReady,storyWave,finaleVictory} from './lightRoute.js';
import {powerNear} from './power.js';

const hold=3,limit2=30,read2=1.65;
const mint2='#85ffdf',gold2='#ffd077',red2='#ff936c';
const phases=['','vote','queued','live','lit','home','won','vote'];
const reasons=['','VOTE CLOSED','VOTE CANCELLED','TEAM CHANGED','TEAMMATE OUT','SIGNAL LOST','CLEARED TOO SOON','LIGHTS OUT','MISSED THE PORCH'];
const present=p=>!p.away&&!p.flightOwner;
const slot=p=>31-Math.clz32(p.mark);
const standing=p=>p.hp>0&&present(p)&&!p.bloomTicks&&!p.gear?.edgeMaskHi;
const spectator=w=>w.players.some(p=>present(p)&&p.hp<=0&&Math.round(p.downUntil*20)<=w.frame);
const roster=w=>w.players.reduce((m,p)=>present(p)?m|p.mark:m,0);
function size(mask){
 let n=0;
 for(;mask;mask&=mask-1)n++;
 return n;
}
const side=(mask,b)=>size(mask&b-1)%2;
const count=(s,mask)=>size(mask)+'/'+size(s.mask);
const mine=(s,p,r)=>side(s.mask,p.mark)?r.north:r.south;
const next=w=>storyWave(w)+1;
function ballot(w,mask,reason=''){
 const members=[];
 for(const p of w.players)if(present(p))members[slot(p)]=p.id;
 return {mask,members,gates:0,round:next(w),reason,phase:'vote',preview:0,votes:0,wait:[],here:0,
  fill:0,clock:limit2,charge:0,ticks:limit2*20,notice:reason?44:0};
}
// A replacement can inherit the same mark in a full crew. It cannot
// inherit its former owner's consent, even when both changes share a tick.
function sameTeam(w,s){
 return !!s.members&&roster(w)===s.mask&&w.players.every(p=>!present(p)||s.members[slot(p)]===p.id);
}
function near(nav,p,q,r){
 if(!q||!standing(p)||Math.abs(p.y-q.y)>.58||Math.hypot(p.x-q.x,p.z-q.z)>r)return false;
 return (!nav.supported||nav.supported(p))&&(!nav.clear||nav.clear(p,q));
}
function canUse(w,nav,p,s){
 if(!s||!p||!w.powerOn||nav.solo||s.round!==next(w)||!standing(p)||!(s.mask&p.mark)||
    (s.phase!=='vote'&&s.phase!=='queued')||size(s.mask)<2||!sameTeam(w,s)||spectator(w)||
    (w.phase!=='playing'&&w.phase!=='break')||p.gear.cycle||p.knifeUntil>w.time)return null;
 const board=powerNear(nav,w,p);
 return board&&(!nav.supported||nav.supported(p))&&lightReady(w,nav)?board:null;
}
function key(s,b){return s.votes&b?3:s.preview&b?2:1;}
export function teamTarget(w,nav,p){
 const s=w?.teamLight,board=canUse(w,nav,p,s);
 if(!board)return null;
 const choice=key(s,p.mark);
 const text=choice===3?'CANCEL HOME TOGETHER · KEEP PLAYING':choice===2?
  'VOTE FOR R'+s.round+' FINALE · A WIN ENDS THE RUN':'PREVIEW HOME TOGETHER · TEAM FINALE';
 return {p:board,text,label:text,choice,color:choice===3?red2:gold2};
}
// Only the host consumes a Use edge. The original preview is independent
// for every voter and expires on walking away, not on a teammate's tap.
export function teamUse(w,nav,p,input){
 const s=w.teamLight;
 if(!input?.usePressed||!input.lightChoice||!canUse(w,nav,p,s))return false;
 const b=p.mark,i=slot(p);
 if(input.lightChoice!==key(s,b))return false;
 if(s.votes&b){
  w.teamLight=ballot(w,s.mask,'VOTE CANCELLED');
  return true;
 }
 if(!(s.preview&b)){
  s.preview|=b;s.wait[i]=Math.round(read2*20);
  s.reason='';s.notice=0;
 }else{
  if(s.wait[i]>0)return false;
  s.preview&=~b;s.votes|=b;s.notice=44;
  if(s.votes===s.mask){s.phase='queued';s.gates=w.cuts||0;}
 }
 return true;
}
const fresh=(p,h)=>h&&!h.stale&&!h.unconfirmed&&h.id===p.id&&h.seat===p.seat&&(h.respawn||0)===p.respawn;
const reset=(w,reason)=>w.teamLight=ballot(w,roster(w),reason);
function derived(s){
 s.clock=Math.ceil(s.ticks/20);
 s.fill=Math.floor(1000*s.charge/(hold*80));
}
export function teamUpdate(w,nav,active,hands){
 if(nav.solo||w.phase==='lost'||!w.teamLight&&!lightReady(w,nav))return;
 let s=w.teamLight;
 if(!s){
  const mask=roster(w);
  if(size(mask)<2)return;
  s=w.teamLight=ballot(w,mask);
 }else if(!sameTeam(w,s)){
  s=reset(w,s.preview||s.votes?'TEAM CHANGED':'');
 }
 if(s.notice>0)s.notice--;
 if(s.phase==='vote'&&s.round<=storyWave(w))s=reset(w,s.votes?'VOTE CLOSED':'');
 if(size(s.mask)<2||s.phase==='vote'&&!s.preview&&!s.votes)return;
 if(spectator(w)){reset(w,'TEAMMATE OUT');return;}
 let stamp=0;
 for(const h of hands)if(h.stamp>stamp)stamp=h.stamp;
 for(const h of hands)if(h.stale&&stamp-h.stamp>144){
  const p=w.players.find(a=>a.id===h.id);
  if(p&&(s.votes&p.mark)){reset(w,'SIGNAL LOST');return;}
 }
 if(s.phase==='vote'){
  const board=lightRoute(w,nav)?.board;
  for(const p of w.players)if(s.preview&p.mark){
   const i=slot(p),h=hands.find(a=>a.id===p.id);
   if(!fresh(p,h)||!near(nav,p,board,2.4)){s.preview&=~p.mark;s.wait[i]=0;}
   else if(s.wait[i])s.wait[i]--;
  }
  return;
 }
 const round=storyWave(w);
 if(s.phase==='queued'&&round<s.round)return;
 if(round!==s.round){reset(w,'MISSED THE PORCH');return;}
 if(s.phase==='queued'){
  s.phase='live';s.notice=60;w.firstLightAttempted=true;
 }
 if(w.phase==='break'){
  if(s.phase==='live'){reset(w,'CLEARED TOO SOON');return;}
  if(w.left||w.enemies.length||w.nextWave<=w.time)return;
  if(s.phase!=='home')s.notice=44;
  s.phase='home';s.clock=Math.ceil((Math.round(w.nextWave*20)-w.frame)/20);
 }
 if(s.phase==='lit')return;
 const r=lightRoute(w,nav,s.gates);
 s.here=0;
 if(r)for(const p of w.players){
  if(!present(p)||!fresh(p,hands.find(a=>a.id===p.id)))continue;
  const q=s.phase==='home'?r.home:mine(s,p,r);
  if(q&&near(nav,p,q,s.phase==='home'?2:q.radius))s.here|=p.mark;
 }
 if(s.phase==='home'){
  if(s.here===s.mask){
   s.phase='won';s.notice=0;
   finaleVictory(w,4,s.round);w.teamVictory=true;
  }
  return;
 }
 const linked=s.here===s.mask&&w.enemies.some(a=>a.hp>0&&!a.dead&&!a.entry&&!(a.action>=10&&a.action<=13));
 s.charge=Math.max(0,s.charge+(linked?4:-3));
 s.ticks--;
 if(s.charge>=hold*80){
  s.phase='lit';s.charge=hold*80;s.here=0;s.notice=44;
 }else if(!s.ticks){reset(w,'LIGHTS OUT');return;}
 derived(s);
}
export const teamReturning=w=>w?.phase==='break'&&(w.teamLight?.phase==='home'||w.teamLight?.phase==='lit');
function activeFor(w,p,s){
 return s&&p&&w.phase!=='lost'&&size(s.mask)>=2&&present(p)&&(s.mask&p.mark)&&sameTeam(w,s)&&!spectator(w);
}
export function teamObjective(w,nav,p){
 const s=w?.teamLight;
 if(!activeFor(w,p,s))return null;
 const r=lightRoute(w,nav,s.phase==='vote'?undefined:s.gates);
 if(!r)return null;
 const goal=(p,text,color=gold2)=>p?{p,text,color,firstLight:s.phase!=='vote'}:null;
 if(s.phase==='vote'){
  if(w.phase!=='break'&&!s.votes&&!near(nav,p,r.board,2.4))return null;
  if(s.preview&p.mark)return goal(r.board,'Walk away to decline',red2);
  if(!s.votes)return goal(r.board,'Home Together · Optional finale');
  return goal(r.board,(s.votes&p.mark?'Voted':'Vote at power switch')+' · '+count(s,s.votes),mint2);
 }
 const timed=s.phase==='live'||s.phase==='home';
 const clock=timed?' · '+s.clock+'s':'',color=timed&&s.clock<=5?red2:mint2;
 if(s.phase==='lit')return goal(r.home,'Clear wave → front step',mint2);
 if(s.phase==='home')return goal(r.home,'Home · '+count(s,s.here)+clock,color);
 const point=mine(s,p,r);
 if(!point)return null;
 if(s.phase==='queued')return goal(point,'R'+s.round+' · Your ring · '+point.name);
 const progress=s.here===s.mask?'Hold · '+Math.floor(s.fill/10)+'%':(s.here&p.mark?'Stay':point.name)+' · '+count(s,s.here);
 return goal(point,progress+clock,color);
}
export function teamMarker(w,nav,p){
 const s=w?.teamLight;
 if(!activeFor(w,p,s)||s.phase==='vote')return null;
 const r=lightRoute(w,nav,s.gates);
 if(!r)return null;
 const index=s.phase==='home'||s.phase==='lit'?2:side(s.mask,p.mark);
 const point=index===2&&r.home?{...r.home,radius:2}:mine(s,p,r);
 return point?{index,point,progress:s.fill/1000,boost:index!==2&&s.here===s.mask}:null;
}
export function teamNotice(w,p){
 const s=w?.teamLight;
 if(!s||!p)return null;
 const cue=(text,tone='take',color=mint2)=>({text,tone,color});
 if(s.phase==='won')return cue('HOME TOGETHER','victory');
 // Upgraded rifles can clear the last few on the longer deck walk.
 // Keep the ring and timer in view, but explain the early-clear rule.
 if(s.phase==='live'&&w.left===0&&w.enemies?.length&&w.enemies.length<=3)
  return cue('KEEP ONE ALIVE UNTIL BOTH RINGS LIGHT','open',gold2);
 if(s.phase==='vote'&&s.preview&p.mark&&s.wait[slot(p)]>0)
  return cue('HOLD BOTH CUTS TOGETHER   /   CLEAR THE WAVE   /   MEET AT BASE\nEVERYONE MUST VOTE   ·   A WIN ENDS THE RUN','open',gold2);
 if(s.notice){
  if(s.phase==='vote'){
   if(s.reason)return cue(s.reason+'   /   ENDLESS CONTINUES','expire',red2);
   if(s.votes)return cue('HOME TOGETHER   /   '+count(s,s.votes)+' VOTED   ·   POWER SWITCH');
  }
  if(s.phase==='queued')return cue('HOME TOGETHER   /   ROUND '+s.round+'   ·   CANCEL AT POWER SWITCH');
  if(s.phase==='live')return cue('YOUR RING   /   '+(side(s.mask,p.mark)?'NORTH':'SOUTH')+' CUT\nHOLD BOTH CUTS TOGETHER FOR 3s BEFORE CLEAR', 'take',gold2);
  if(s.phase==='lit')return cue('BOTH LIT   /   CLEAR THE WAVE, THEN MEET AT BASE','rare');
  if(s.phase==='home')return cue('LINE 4   /   “ALL OF YOU, ON THE FRONT STEP!”');
 }
 return null;
}

// Two shared words. In a vote each base-37 digit is absent, undecided,
// voted, or previewing with 0..33 ticks left to read. Five digits fit
// exactly in 27 bits. There is no local-only voting clock to lose on a
// host change. In a live attempt use the same words for hold and deadline.
function digits(s,first){
 let value=0;
 for(let i=first+4;i>=first;i--){
  const b=1<<i;
  value=value*37+(!(s.mask&b)?0:s.votes&b?2:s.preview&b?3+s.wait[i]:1);
 }
 return value;
}
function restore(s,value,first){
 for(let i=first;i<first+5;i++){
  const b=1<<i,k=value%37;
  if(k)s.mask|=b;
  if(k===2)s.votes|=b;
  if(k>=3){s.preview|=b;s.wait[i]=k-3;}
  value=Math.floor(value/37);
 }
 return value===0;
}
const within2=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
// The host must never publish a state that its peers will reject.
function validRun(w,s,mode,attempted){
 if(size(s.mask)<2||s.votes!==s.mask||s.preview||!within2(s.gates??0,3)||
    !within2(s.here,1023)||s.here&~s.mask||!within2(s.charge,240)||!within2(s.ticks,600))return false;
 if(mode===2)return (w.phase==='playing'||w.phase==='break')&&!s.here&&!s.charge&&s.ticks===600;
 if(!attempted)return false;
 if(mode===3)return w.phase==='playing'&&s.ticks>0&&s.charge<240;
 if(s.charge!==240)return false;
 if(mode===4)return w.phase==='playing'&&!s.here;
 if(w.left||w.enemies.length)return false;
 if(mode===5)return w.phase==='break';
 return w.phase==='lost'&&s.here===s.mask&&w.wave>=2&&w.players.every(p=>!present(p)||p.hp>0);
}
export function saveTeam(w,out){
 let s=w.teamLight;
 if(!s)return false;
 // An ordinary loss can pre-empt the last vote before this step's
 // roster update. Keep the run stamp but never turn it into a win.
 if(w.phase==='lost'&&s.phase!=='won')s=ballot(w,roster(w));
 const mode=s.phase==='vote'&&s.reason?7:phases.indexOf(s.phase);
 if(mode<1||!within2(s.notice,60)||!within2(s.mask,1023)||!within2(s.gates??0,3)||!sameTeam(w,s))return false;
 let a,b;
 if(mode===1){
  if(!within2(s.preview,1023)||!within2(s.votes,1023)||s.preview&s.votes||(s.preview|s.votes)&~s.mask)return false;
  for(let i=0;i<10;i++)if(s.preview&1<<i&&!within2(s.wait?.[i],33))return false;
  a=digits(s,0);b=digits(s,5);
 }else if(mode===7){
  const why=reasons.indexOf(s.reason);
  if(why<=0||s.preview||s.votes)return false;
  a=s.mask|why<<10;b=0;
 }else{
  if(!validRun(w,s,mode,w.firstLightAttempted))return false;
  if(mode===6&&(w.victory!==4||w.victoryRound!==w.wave-1))return false;
  a=s.mask|s.here<<10|(s.gates||0)<<20;b=s.ticks|s.charge<<10;
 }
 out[0]=a|!!w.firstLightAttempted<<27|(s.notice&32)<<23|mode<<29;
 out[1]=b|(s.notice&31)<<27;
 return true;
}
export function loadTeam(w,data){
 const mode=data[0]>>>29,a=data[0]&0x7ffffff,b=data[1]&0x7ffffff;
 const notice=(data[0]>>>23&32)+(data[1]>>>27);
 if(!mode||notice>60)return false;
 const s=ballot(w,0);
 s.phase=phases[mode];s.notice=notice;
 if(mode===1){
  if(!restore(s,a,0)||!restore(s,b,5))return false;
 }else if(mode===7){
  s.mask=a&1023;s.reason=reasons[a>>>10];
  if(!s.reason||b)return false;
 }else{
  s.votes=s.mask=a&1023;s.here=a>>>10&1023;s.gates=a>>>20;s.ticks=b&1023;s.charge=b>>>10;
  if(!validRun(w,s,mode,data[0]&1<<27))return false;
  if(mode>=3)s.round=storyWave(w);
  derived(s);
  if(mode===5)s.clock=Math.ceil((Math.round(w.nextWave*20)-w.frame)/20);
  if(mode===6)s.round=w.wave-1;
 }
 if(!sameTeam(w,s))return false;
 if(data[0]&1<<27)w.firstLightAttempted=true;
 if(mode===6){w.teamVictory=true;w.victory=4;w.victoryRound=s.round;}
 w.teamLight=s;
 return true;
}
