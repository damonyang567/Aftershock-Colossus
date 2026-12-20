// Outbreak powerReply.js and audio.powerReply, on the encounter bus.
import {powerSite} from './power.js';
import {badgeCues} from './relay.js';
const notes=[[.11,330],[.38,494],[.66,370],[1.1,440],[1.36,494],[1.86,659],[2.4,330]];
const answers=[0,659,988,1318];
export function breakerChord(){
 const badges=badgeCues();
 let run,seed,id,seat,life,last=-1,powered,site,start,note,link;
 return (w,p,warm,tone,nav)=>{
  const frame=w.frame??Math.round(w.time*20),on=!!w.powerOn;
  const same=nav===run&&w.seed===seed&&p.id===id&&p.seat===seat&&p.respawn===life;
  // A handoff can briefly restore the older sibling bank. Keep the
  // last heard frame so crossing those same ticks again stays quiet.
  if(same&&frame<last){site=null;return;}
  if(same&&frame===last&&warm)return;
  const live=(w.phase==='playing'||w.phase==='break')&&!nav?.soloPaused;
  const continuous=same&&warm&&live&&frame>last;
  badges(w,p,nav,tone,continuous?last:-1,frame);
  // Resume an unfinished phrase only if the solo clock actually stood
  // still. A cold join, clock correction or unseen throw is silent.
  if(!on||!live||!continuous&&!(same&&nav?.solo&&frame===last))site=null;
  else if(continuous&&!powered){
   // A blast can move the cabinet after the press. Keep the real origin
   // and ignition time. No floor searches once this edge has passed.
   const lights=nav?.powerLights?.w===w?nav.powerLights:null;
   site=lights?.site||powerSite(nav,w);
   start=lights?.reply?.at??w.time;
   note=link=0;
  }
  run=nav;seed=w.seed;id=p.id;seat=p.seat;life=p.respawn;last=frame;powered=on;
  if(!site||!continuous)return;
  const age=w.time-start;
  if(age<0||age>=4.1||(p.x-site.x)**2+(p.y-site.y)**2+(p.z-site.z)**2>=56*56){
   site=null;return;
  }
  // Each additional walker answers at the crest of its own light in
  // powerBraid. Consume skipped crests together, never queue a catch-up.
  const reply=nav.powerLights?.w===w&&nav.powerLights.reply;
  let accent=0;
  if(reply&&reply.at===start&&age<reply.span){
   const next=Math.min(reply.links.length-1,Math.floor((age-.075)/.19));
   if(next>link){
    link=next;
    const a=reply.links[link];
    if(!a.dead&&!a.entry&&!a.crossing&&age-link*.19<.29)accent=answers[link];
   }
  }
  const before=note;
  while(note<notes.length&&age+.00001>=notes[note][0])note++;
  if(accent)tone('sine',accent*1.018,accent,.23,.095,0,3100);
  if(note===before)return;
  const hz=notes[note-1][1],end=note===notes.length;
  tone('sine',hz*1.009,hz,end?1.76:.96,.16,0,2350);
  if(!accent)tone('triangle',hz*2.016,hz*2,.34,.046,.006,2750);
  if(end){tone('sine',hz*.5,hz*.499,1.9,.19,.012,1100);site=null;}
 };
}
