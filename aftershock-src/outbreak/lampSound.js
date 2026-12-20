// Outbreak v3 audio.js lantern, with the same 28 m chime falloff.
import {lampSites} from './afterglow.js';
import {coolTicks} from './lampQuote.js';
import {streetArc,transformer,wreck} from './encounters.js';
const buyNotes=[493,740],onNotes=[370,554,831,1245],offNotes=[740,493];
function lantern(tone,cue,level){
 // A filament sags one second before release. A soft high fifth
 // answers when the meter has actually finished charging.
 if(cue==='fade'){
  tone('noise',0,0,.06,.12*level,0,3100);
  tone('sine',831,554,.37,.1*level,.018,2100);
  return;
 }
 if(cue==='ready'){
  tone('sine',493,493,.36,.083*level,0,1700);
  tone('sine',740,739,.54,.075*level,.085,1900);
  return;
 }
 const off=cue==='off',on=cue==='on';
 tone('noise',0,0,.09,.23*level,0,2350);
 tone('triangle',off?248:87,off?64:on?616:174,on?.44:.18,.21*level,.018,1060);
 const notes=off?offNotes:on?onNotes:buyNotes;
 for(let i=0;i<notes.length;i++){
  const hz=notes[i];
  tone('sine',hz*1.018,hz,on?1.78:.79,.102*level,.065+i*.085,2400);
  if(on)tone('sine',hz*2.01,hz*1.995,.63,.042*level,.082+i*.085,3100);
 }
}
// In powerReply.js the travelling spark takes .18 s to reach
// each shoulder, and the next strand follows .19 s later. Read the
// actual solo stun, independent of whether any paid lamp exists yet.
function stringLights(dial,w,state,tone,warm){
 const {at,links}=state.reply;
 if(dial.braidAt!==at){dial.braidAt=at;dial.bulbs=0;}
 const before=dial.bulbs,age=w.time-at;
 let n=before;
 while(n<links.length&&age>=.18+.19*n)n++;
 if(n===before)return;
 dial.bulbs=n;
 // Catch-up may cross several contacts. Only the last live one sounds.
 const link=links[n-1],e=link.p.body;
 // A hit later in this same simulation step can end the stun.
 if(!warm||age-(.18+.19*(n-1))>.12||link.dead||link.entry||link.crossing||
    !(e.hp>0)||e.dead||e.falling||e.action>=10||!(e.iceTicks>0))return;
 const hz=onNotes[n-1];
 tone('noise',0,0,.048,.13,0,3500);
 tone('sine',hz*2.01,hz*1.995,.23,.073,.014,3100);
}
// One short crack and one rising note per real hop. When several banks
// arrive together, keep at most the launch and the last nearby contact.
const steps=[0,370,494,554,740,988,1109,1480];
function streetSound(dial,w,p,tone,warm){
 const last=dial.arcSeq??0;
 dial.arcSeq=w.event;
 if(!warm||last===w.event)return;
 let start,hop;
 for(let i=w.events.length-1;i>=0;i--){
  const e=w.events[i];
  if(e.seq<=last||w.time-e.at>.12)break;
  if(e.kind!==streetArc||e.at>w.time+.002||e.predicted||e.stowed||Math.round(e.at*20)<(w.eventFloor||0)||
     (e.x-p.x)**2+(e.y-p.y)**2+(e.z-p.z)**2>28**2)continue;
  if(e.tier)hop??=e;
  else start??=e;
  if(start&&hop)break;
 }
 const gain=e=>1/(1+.105*Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z));
 if(start){
  const g=gain(start),fire=start.weapon===wreck,box=start.weapon===transformer;
  tone('noise',0,0,fire?.34:.105,.3*g,0,fire?1450:4400);
  tone('triangle',fire?117:box?427:248,fire?32:61,fire?.49:.22,.22*g,.008,960);
  if(!fire)tone('noise',0,0,.052,.19*g,.094,3250);
 }
 if(hop){
  const g=gain(hop),hz=steps[Math.min(7,hop.tier)];
  tone('noise',0,0,.078,.224*g,.008,6250);
  tone('sine',hz*1.05,hz,.24,.098*g,.018,2800);
  if(hop.tier%3===0)tone('triangle',hz*.5,hz*.25,.38,.125*g,.034,1200);
 }
}
export function lampSound(dial,w,p,tone,warm,nav){
 if(nav?.map===2&&w.events?.length)streetSound(dial,w,p,tone,warm);
 const braid=nav?.powerLights;
 if(braid&&braid.w===w&&nav.solo&&w.powerOn&&w.phase==='playing')
  stringLights(dial,w,braid,tone,warm);
 const meters=w.afterglow;
 if(!meters){dial.afterglow=null;return;}
 const last=dial.afterglow??=[0,0,0];
 if(meters[0]===last[0]&&meters[1]===last[1]&&meters[2]===last[2])return;
 const sites=lampSites(nav);
 for(let j=0;j<sites.length;j++){
  const a=sites[j],i=a.i,n=meters[i],old=last[i];
  if(n===old)continue;
  last[i]=n;
  if(!warm||!n||!w.powerOn)continue;
  const prev=old>>>2&1023,now=n>>>2&1023;
  let cue;
  if(n===1&&!old)cue='buy';
  else if(now>coolTicks){
   if(prev<=coolTicks||(old>>>16)!==(n>>>16))cue='on';
   else if(prev>coolTicks+20&&now<=coolTicks+20)cue='fade';
  }else if(prev>coolTicks)cue='off';
  else if(prev&&!now)cue='ready';
  if(!cue)continue;
  const d2=(a.x-p.x)**2+(a.z-p.z)**2+(a.y-p.y)**2;
  if(d2<(cue==='ready'?144:784))lantern(tone,cue,1/(1+.12*Math.sqrt(d2)));
 }
}
