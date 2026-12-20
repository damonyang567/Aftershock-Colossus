// A dispatch is immutable from the first controllable frame. A shift
// carries its own clock and tools across three fresh, same-map worlds.
import {level,actOf,routeFor,isDaily,firstUnfinished,mapOf} from './catalogue.js';
import {shift} from './shifts.js';
import {completeCall,startPace,finishPace} from './shiftScore.js';
import {scriptFor,acts,crossroads} from './script.js';
import {storyTimeLimit} from './tuning.js';
const today=0x80000000;
export function course(t){
 const set=shift((t.mode||0)-2);
 return set?.legs[t.leg||0]?.id===t.id?set:null;
}
export function startShift(n){
 const set=shift(n);
 if(!set)return null;
 const id=set.legs[0].id;
 return {id,map:mapOf(id),mode:n+2,leg:0,seed:0};
}
// A rehearsal has the exact route and weather, but no carry or records.
export function studyCall(n,leg){
 const set=shift(n),cut=set?.legs[leg];
 if(!cut)return null;
 return {id:cut.id,map:mapOf(cut.id),mode:cut.route+1,study:n,seed:0};
}
export function nextLeg(q){
 const part=q.shift?.legs[q.leg+1];
 if(!part)return null;
 return {id:part.id,map:mapOf(part.id),seed:0,mode:q.shift.id+2,leg:q.leg+1,
  spent:q.spent+q.elapsed,used:q.used+q.shots,repair:q.repair||q.recovered,calls:q.calls,pace:q.pace};
}
export function roles(t,b,tune){
 const set=course(t),leg=t.leg||0,cut=set?.legs[leg];
 const source=shift(t.study);
 const study=source?.legs.some(c=>c.id===t.id&&c.route+1===t.mode)&&!t.seed&&b.wins[source.act*8]?source:null;
 const practice=!!study||(t.mode===1||t.mode===2)&&!!b.wins[t.id];
 const exact=cut?cut.route:practice?t.mode-1:undefined;
 const {mission,route,rule}=routeFor(t.id,b,t.seed,tune,exact);
 const assist=!t.seed&&!set&&!study&&!!(t.assisted||b.assists);
 return {mission,route,rule,assist,practice,shift:set,leg,study};
}
export function run(s,ticket,b,tune,wall,sky){
 const {id,seed}=ticket,act=actOf(id),intro=roles(ticket,b,tune);
 const {mission,route,assist,practice,shift:set,leg}=intro;
 const daily=isDaily(seed),cut=set?.legs[leg]||intro.study?.legs.find(l=>l.id===id);
 const replay=practice||!!cut||!!seed;
 const script=scriptFor(id,b,tune.script||+(replay&&!!b.tries[id]&&!!(b.tries[id]%2)),route);
 const spent=ticket.spent||0,used=ticket.used||0;
 const limit=set?set.seconds-spent:storyTimeLimit(mission.seconds,tune.time,assist);
 if(cut){
  mission.light=cut.light;mission.weather=cut.weather;
  intro.rule=intro.study?'Practice · '+intro.study.title:'Night shift '+(leg+1)+' / 3 · '+set.title;
 }
 return {...intro,script,act,actTitle:acts[act-1],side:id>64,daily,remix:seed,ticket,sky,
  spent,used,repair:!!ticket.repair,calls:ticket.calls||[],owner:s.owner,profile:b,tune,limit,attempt:(b.tries[id]||0)+1,wall,joined:wall,
  step:0,elapsed:0,activeTime:0,activeSeconds:0,recent:-5,shots:0,tool:0,stars:0,phase:'loading',cmd:'',
  extra:{},flags:{},queue:[],pending:new Map(),wired:new Set(),packs:new Set(),impacts:[],history:[],
  started:false,placed:false,urgent:false,radio:null,radioId:0,radioUntil:0,flash:'',flashUntil:0,
  intelAt:!seed&&!set&&!intro.study&&!b.intel[id]?mission.intel?.at:null,intelFound:false,sheet:null};
}
export function checkpoint(q){
 const b=q.profile,id=q.mission.id;
 if(q.study)return;
 if(q.shift)startPace(q);
 b.tries[id]=q.attempt;
 if(q.remix){
  if(!q.daily){
   q.repeat=b.lastRemix===q.remix;
   q.previousStreak=b.remixStreak;
   // Start a fresh draw with nothing banked. Closing a losing draw
   // cannot preserve a streak. A practice retry can never extend it.
   if(!q.repeat)b.remixStreak=0;
  }
  return;
 }
 if(q.shift||q.practice)return;
 b.opened=1;
 if(!q.side)b.current=firstUnfinished(b);
}
export function replyFor(q){
 const i=q.mission.id-1,b=q.profile;
 if(!i||i%8||q.remix||q.practice||q.side||q.shift||!b.choices[i]||q.attempt>1&&!q.ticket.reply)return;
 return crossroads(i,b).options[b.choices[i]-1].reply;
}
const tenths=t=>Math.max(1,Math.ceil(t*10-1e-6));
function medals(q,elapsed,shots,m,fault){
 const precise=(m.clean==null||shots<=m.clean)&&!fault;
 q.medals=[{label:'Clear',won:true},{label:m.par+'s or less',won:!q.assist&&tenths(elapsed)<=10*m.par},
  {label:(m.clean!=null?m.clean+(m.clean===1?' shot':' shots')+' · ':'')+'No backup',won:!q.assist&&precise}];
 q.stars=q.medals.filter(m=>m.won).length;
}
function record(q,times,id){
 q.previous=times[id]||0;
 q.record=!q.assist&&(!q.previous||q.ds<q.previous);
 if(q.record)times[id]=q.ds;
 q.best=times[id]||0;
}
export function award(q){
 const b=q.profile,m=q.mission,i=m.id;
 q.ds=tenths(q.elapsed);
 medals(q,q.elapsed,q.shots,m,q.recovered);
 if(q.study)return;
 if(q.shift){
  const set=q.shift;
  completeCall(q);
  q.shiftDone=q.leg===set.legs.length-1;
  if(!q.shiftDone)return;
  q.ds=tenths(q.total);
  medals(q,q.total,q.totalShots,set,q.recovered||q.repair);
  record(q,b.shiftBest,set.id);finishPace(q);
  b.shiftWins[set.id]=Math.max(b.shiftWins[set.id]||0,q.stars);
 }else if(q.daily){
  record(q,b.daily,q.remix-today);
 }else if(q.remix){
  if(!q.repeat&&b.lastRemix!==q.remix){
   b.lastRemix=q.remix;b.remixStreak=q.previousStreak+1;b.remixWins++;
   b.remixBest=Math.max(b.remixBest,b.remixStreak);
  }
 }else{
  const times=q.route?b.routeBest:b.primaryBest;
  const wins=q.route?b.routeWins:b.primaryWins;
  // Old checkpoints held one best per job. If there is only one
  // possible route, its record and medals still belong to that route.
  if(!m.alt?.length&&!q.route){
   if(b.best[i]&&(!times[i]||times[i]>b.best[i]))times[i]=b.best[i];
   wins[i]=Math.max(wins[i]||0,b.wins[i]||0);
  }
  record(q,times,i);
  wins[i]=Math.max(wins[i]||0,q.stars);
  if(!q.assist&&(!b.best[i]||q.ds<b.best[i]))b.best[i]=q.ds;
  b.wins[i]=Math.max(b.wins[i]||0,q.stars);
  if(!q.side&&!q.practice)b.current=firstUnfinished(b);
 }
}
