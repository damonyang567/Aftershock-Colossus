// Outbreak v3 undertowSound.js. Two detuned bells, falling line hum
// and the three contacts of undertow.js. All use the capped encounter bus.
import {activeLine,dialSpan,dialLeft,alarmReceipt,alarmTicks} from './lineSignal.js';
const answerNotes=[576,720,864,1152],answerAt=[0,.085,.17,.27];
const rallyAt=[0,.15,.36,.53];

function ring(play,mode){
 if(mode===3){
  play('triangle',208,312,.34,.16,0,820);
  play('triangle',312,416,.43,.13,.38,1120);
 }
 play('sine',114,46,1.08,.27);
 for(let i=0;i<2;i++){
  const t=i*.22;
  // The blue runner pulls the return bell up instead of down. The
  // second contact spits a shorter, brighter spark through the hum.
  play('noise',0,0,i?.058:.13,i?.14:.11,t,i?3900:1350);
  play('triangle',526,mode===2&&i?790:443,.59,.15,t,1750);
  play('sine',853,828,.46,.1,t+.02);
  play('sine',867,841,.39,.082,t+.02);
 }
}
function contact(play,beat){
 // Tighten and brighten the same two voices as the line closes.
 play('noise',0,0,.067-.012*beat,.24,0,2400+950*beat);
 play('triangle',485+121*beat,236,.13,.19);
}
function result(play,mat){
 if(mat>=4){
  for(let i=0;i<answerNotes.length;i++){
   const n=answerNotes[i],t=answerAt[i];
   play('sine',n*.97,n,.39,.105,t);
   play('triangle',n*2,n*2.01,.15,.055,t,2400);
  }
 }else if(mat===1){
  play('sine',431,646,.34,.14);
  play('sine',646,861,.44,.1,.084);
 }else if(mat===3){
  // A shield caught the call. Keep the contact, spare the hit thump.
  play('noise',0,0,.075,.15,0,1900);
  play('triangle',646,431,.26,.13,.018,1450);
 }else{
  play('triangle',179,34,.57,.31);
  play('noise',0,0,.35,.25,0,790);
 }
}
function rally(play){
 for(let i=0;i<rallyAt.length;i++){
  const f=i<2?123.47:92.5,t=rallyAt[i];
  play('triangle',f*1.48,f,.46,.088,t,560);
  play('noise',0,0,.15,.058,t,840);
 }
}
function streetAlarm(state,w,p,tone,warm){
 const ticks=w.gifts?.radio;
 if(w.phase!=='playing'||!(ticks>0&&ticks<=alarmTicks)){
  state.street=null;state.streetEnd=0;return;
 }
 // Keep the receipt after a busy volley rolls it out of the event
 // ring. A replacement radio has a new deadline, even at the same spot.
 const end=w.frame+ticks;
 if(state.streetEnd!==end){
  state.street=alarmReceipt(w);
  state.streetEnd=end;state.streetBeat=-1;
 }
 const a=state.street;
 if(!a)return;
 // Alternate the two-tone horn and short chirp at opposite phases of
 // dropMotion's 6 rad/s halo. Never queue missed notes on a slow link.
 const beat=Math.floor((alarmTicks-ticks)*.3/Math.PI);
 if(beat<=state.streetBeat)return;
 state.streetBeat=beat;
 if(!warm||!p||p.away||p.flightOwner||!(p.hp>0))return;
 const d=Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z);
 if(!(d<38))return;
 const level=Math.min(1,(38-d)/8)/(1+.095*d);
 if(beat&1)tone('sine',920,1510,.105,.13*level,0,2200);
 else{
  tone('triangle',409,395,.29,.19*level,0,1650);
  tone('triangle',512,497,.25,.13*level,.012,1850);
 }
}
function listen(state,w,a,tone,warm){
 const mode=a.mode,first=state.mode!==mode||Math.abs(state.until-a.until)>.01;
 if(first){
  state.mode=mode;state.until=a.until;
  // An optional run replaces the ordinary line-broken receipt.
  if(warm&&mode<=4&&a.until-w.time>=dialSpan(w,a)-.37){
   if(mode===4)result(tone,1);
   else ring(tone,mode);
  }
 }
 if(mode<=3){
  const left=dialLeft(w,a),beat=left>1.35?0:left>.8?1:left>.36?2:3;
  // A skipped snapshot plays only its latest contact. Small corrections
  // to the same deadline can never play a spent contact twice.
  if(first||beat>state.beat){
   if(warm&&!first&&left>0)contact(tone,beat-1);
   state.beat=beat;
  }
 }else if(mode===5){
  // v3 onHold clicks on the first actual capture, even if a pair
  // arrives on one tick. Only the host receipt can sound a payout.
  if(warm&&a.caught>0&&(first?a.until-w.time>=dialSpan(w,a)-.37:!state.caught))contact(tone,0);
  state.caught=a.caught;
 }
}
export function lineSound(state,w,p,events,tone,warm){
 if(w.gifts?.radio||state.streetEnd)streetAlarm(state,w,p,tone,warm);
 const a=p?.line&&activeLine(w,p);
 if(a)listen(state,w,a,tone,warm);
 else if(state.mode)state.mode=0;
 if(!warm){state.seq=w.event??state.seq;return;}
 if(!events?.length||w.phase!=='playing'||!p||p.away||p.flightOwner||!(p.hp>0))return;
 for(const e of events){
  if(e.kind!==123&&e.kind!==124||e.seq<=state.seq||e.at>w.time+.001||
    w.time-e.at>.35001||Math.round(e.at*20)<(w.eventFloor||0))continue;
  state.seq=e.seq;
  // Split wings already have positional pack calls in encounterVoices.
  if(e.kind===123){if(e.mat>=1&&e.mat<=3)rally(tone);}
  else if(e.owner===p.id&&e.mat>=1&&e.mat<=5)result(tone,e.mat);
 }
}
