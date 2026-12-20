// The original firstLight, lantern('on') and relevant post cues from
// Last Ride Out's sound.js, through the existing encounter mix and cap.
import {finaleNotice} from './finale.js';
export function play(local,cue,step){
 if(cue==='victory'){
  for(const [delay,hz] of [[0,196],[.14,294],[.26,392],[.58,494],[.78,587],[1.03,784]]){
   local('sine',hz,hz*.999,1.7,.125,delay,2300);
   local('triangle',hz*2.01,hz*2,.68,.037,delay+.018,2200);
  }
  local('noise',0,0,1.46,.047,.02,470);
 }else if(cue==='on'){
  const level=step;
  local('noise',0,0,.09,.23*level,0,2350);
  local('triangle',87,616,.44,.21*level,.018,1060);
  for(const [i,hz] of [370,554,831,1245].entries()){
   local('sine',hz*1.018,hz,1.78,.102*level,.065+i*.085,2400);
   local('sine',hz*2.01,hz*1.995,.63,.042*level,.082+i*.085,3100);
  }
 }else if(cue==='tick'){
  local('noise',0,0,.055,.24,0,3900);
  local('triangle',970-step*39,254,.096,.125);
 }else if(cue==='open'){
  local('sine',164,48,.34,.36);
  local('noise',0,0,.18,.48,.026,1020);
  local('triangle',69,241,.44,.17,.07);
 }else if(cue==='take'||cue==='expire'){
  local('noise',0,0,.13,.37,0,1530);
  local('sine',206,46,.23,.25,.31);
  if(cue==='take')local('sine',430,1220,.27,.16);
 }else if(cue==='rare'){
  local('sine',132,61,.3,.36);
  for(const hz of [611,617,913])local('sine',hz,hz*.997,1.6,.093,.017);
  local('triangle',422,1880,.83,.12,.035,2600);
 }
}
export function finaleSound(dial,w,p,tone,warm){
 const s=w.firstLight,c=w.teamLight;
 if(!s&&!c)return;
 const d=dial.firstLight??={};
 const message=finaleNotice(w,p),note=w.victory?'victory':message?.text;
 const charging=s?.stage==='south'||s?.stage==='north';
 const tick=charging?Math.floor(s.charge/200):c?.phase==='live'?Math.floor(c.fill/150):0;
 const returning=w.phase==='break'&&(s?.stage==='lit'||s?.stage==='carry'||c?.phase==='home');
 const time=returning?Math.min(s?.stage==='carry'?s.ticks:Infinity,Math.round(w.nextWave*20)-w.frame):
  charging?s.ticks:c?.phase==='live'?c.ticks:0;
 const clock=Math.ceil(time/20);
 if(warm){
  if(note&&note!==d.note)play(tone,w.victory?'victory':message.tone,s?.party===7?1:.65);
  else if(tick>d.tick)play(tone,'tick',8-tick);
  else if(clock>0&&clock<=5&&clock<d.clock)play(tone,'tick',returning&&!c?clock+3:12);
 }
 d.note=note;d.tick=tick;d.clock=clock;
}
