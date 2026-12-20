// DEAD AIR. A job starts with a clean physical scene. Only simulation
// responses can certify damage. Rebuild in place within a district.
import {leaveMatch} from '../games/entry.js';
import {askReset} from '../games/reset.js';
import {honorClear} from './honors.js';
import {pad,fence} from '../games/pad.js';
import {level,mapOf,challenge,dailyToken,nextSeed} from './catalogue.js';
import {run,roles,checkpoint,award,replyFor,startShift,nextLeg,studyCall} from './runbook.js';
import {writeBook} from './profile.js';
import {stepPace} from './shiftScore.js';
import {resumeRoom,rememberRoom} from './rejoin.js';
import {storyEvent,storyTick} from './telemetry.js';
import {storyTuning,tuningReady,updateStoryDirector} from './tuning.js';
import {cue,speak,flash,tuneIn,radioStep} from './radio.js';
import {prepare} from './objectives.js';
import {broadcastRecovery} from './specials.js';
import {control} from './control.js';
import {markImpact,watchCollapse,watching} from './aftermath.js';
import {fieldHud} from './field.js';
import {storySheets} from './sheets.js';
import {paused,won,failed,pending,lostLink,navigate,returning} from './menus.js';
export {place,issued,packet} from './objectives.js';

const world=['storm','overcast','brokenSky'];
const base={rev:0,time:1,hint:1,route:0,script:0};
const defaults=s=>world.map(k=>s[k]);
function clear(s){
 const t=s.touch;
 t.fire=t.use=t.jump=t.hook=t.fly=t.lower=t.demo=t.cut=t.next=false;
 s.slow=false;time.scale=1;
}
function commit(q){
 const b=q.profile,id=q.mission.id;
 if(q.provisional)q.attempt=(b.tries[id]||0)+1;
 checkpoint(q);if(!q.study){writeBook(b);rememberRoom(q);}
}
function intro(s,q,wall){
 const b=q.profile,id=q.mission.id;
 q.phase='playing';q.owner=s.owner;q.epoch=s.resetTick;q.wall=wall;
 q.attempt=(b.tries[id]||0)+1;
 prepare(s,q);clear(s);fence();
 s.admitted=1;s.respawn=true;s.waitBegan=0;
 s.storm=q.mission.weather===3;s.overcast=q.mission.weather===2;s.brokenSky=q.mission.weather===1;
 // A quit between the chapter finish and its decision comes back to
 // the call, without charging the player another completed run.
 if(!q.remix&&!q.practice&&!q.shift&&!q.side&&!q.ticket.retry&&id%8===0&&b.wins[id]&&!b.choices[id]){
  rememberRoom(q,true);q.final=true;storyEvent(q,'leave');returning(q);return;
 }
 // Even a populated backup can predate the account. Count a title
 // attempt only once the player acts on the selected mission.
 if(!q.provisional)commit(q);
 storyEvent(q,'ready');
 if(q.attempt>1)storyEvent(q,'return');
 if(q.assist)storyEvent(q,'assist');
 if(q.remix)storyEvent(q,'remix');
 cue(q,'start');
 if(q.rule)flash(q,q.shift||q.study?q.rule:q.rule+' · '+(q.daily?'Daily job':'Remix'),3);
 const reply=replyFor(q);
 if(reply)speak(q,reply);
 speak(q,q.script.open);
}
function saveTime(q){
 const d=q.activeSeconds-(q.banked||0);
 if(!(d>0))return;
 q.profile.total+=d;q.banked=q.activeSeconds;
 writeBook(q.profile);
}
function dispose(s,q){
 saveTime(q);clear(s);
 fieldHud(s,null);storySheets(s,null);radioStep(null);
 updateStoryDirector(q.mission.id,Date.now(),false,level);
 for(let i=0;i<world.length;i++)s[world[i]]=q.sky[i];
 s.story=null;
}
export function release(s){
 const q=s.story;
 if(!q)return;
 if(!q.final&&!q.hop)storyEvent(q,'leave');
 dispose(s,q);
}
export function arrival(s,entry,b,wall,ready,join,door,requestStory){
 if(!s.story){
  if(!entry.seed&&!(entry.mode>2))storyTuning(entry.id,wall);
  if(!entry.study&&resumeRoom(s,entry,b,wall,join))return true;
 }
 let q=s.story;
 // The room's name describes its first job. A local rebuild replaces that
 // ticket only after the engine acknowledges the new physical generation.
 let ticket=q?.ticket||entry;
 // Re-read the live title destination through loading and idle placement.
 // A replay, a local rebuild or a first input fixes the selected mission.
 if(ticket.home&&!ticket.retry&&!q?.restart&&!q?.hop&&
    (!q||q.phase==='loading'||q.phase==='playing'&&!q.started&&!q.step||
     q.phase==='choice'&&!q.started&&b.choices[ticket.id])){
  // A replaced page can receive the same stale backup all over again.
  // Keep the title's place until a newer milestone or a different owner.
  const saved=door(b);
  const id=!saved||q&&q.profile!==b?saved:Math.max(ticket.id,saved);
  const call=q?.phase==='playing'&&id%8===0&&b.wins[id]&&!b.choices[id];
  if(id!==ticket.id||call||q&&q.profile!==b){
   if(q){storyEvent(q,'leave','home');dispose(s,q);q=null;}
   if(!id||mapOf(id)!==entry.map){
    leaveMatch(s);s.lobby={menu:true,waiting:true,names:[],remaining:-1};
    if(id)join(s,id,0,wall,0,id<=64?{home:true}:undefined);else requestStory(s,wall);
    return true;
   }
   ticket={id,seed:0,map:entry.map,home:id<=64};
  }
 }
 if(q?.restart){
  const request=q.restart;
  if(ready&&s.resetTick>=request.tick){
   ticket=request.ticket;
   dispose(s,q);q=null;
  }else if(wall-request.wall>5400&&!s.pendingReset&&
     (s.resetTick<request.tick||wall-request.wall>11500)){
   q.restart=null;s.admitted=1;s.waitBegan=0;
   travel(s,q,request.ticket,join,true);
  }
 }
 const {id,seed}=ticket;
 const tune=seed||ticket.study||ticket.mode>2?base:storyTuning(id,wall);
 if(!q){
  s.story=q=run(s,ticket,b,tune,wall,defaults(s));
  q.provisional=ticket.home&&!ticket.retry;
  storyEvent(q,'start');
  tuneIn(q);
 }
 s.roundTime=q.mission.light??110;
 if(q.phase==='loading'&&!q.restart&&ready&&(b.ready||wall-q.joined>1350)&&
    (seed||ticket.mode>2||tuningReady(wall)||wall-q.joined>1350)){
  const resolved=roles(ticket,b,tune);
  if(q.profile!==b||q.tune.rev!==tune.rev||q.assist!==resolved.assist||q.practice!==resolved.practice||q.study!==resolved.study||
     q.attempt!==(b.tries[id]||0)+1||q.route!==resolved.route){
   Object.assign(q,run(s,ticket,b,tune,wall,q.sky));
  }
  intro(s,q,wall);
 }
 if(q.phase!=='loading'&&!q.restart){s.lobby=null;return false;}
 const target=q.restart?.ticket,next=target?level(target.id):q.mission;
 s.lobby={story:true,storyTitle:next.title,storyGoal:target?q.restart.goal:q.mission.steps[0].goal,
  seconds:target?q.restart.limit:Math.ceil(q.limit),solo:true,waiting:true,open:true,remaining:-1,ready:false,names:[],
  stalled:wall-s.waitBegan>=12000};
 return true;
}
function rebuild(s,q,ticket){
 const wall=Date.now();
 saveTime(q);clear(s);q.final=true;s.waitBegan=wall;
 const view=run(s,ticket,q.profile,ticket.seed||ticket.study||ticket.mode>2?base:storyTuning(ticket.id,wall),wall,q.sky);
 // Count the last queued strike as part of the old world even if the
 // solver has booked its launch several frames ahead of the display.
 let tick=Math.ceil(time.now*60)+1;
 for(const {a} of s.delivery.out.values())tick=Math.max(tick,a.tick);
 askReset(s,tick/60,wall,strike=>spawn({strike}));
 q.restart={tick:s.pendingReset?.tick??s.resetTick+1,wall,ticket,
  goal:view.mission.steps[0].goal,limit:Math.ceil(view.limit)};
 q.phase='loading';q.sheet=null;q.cmd='';
 s.admitted=0;
}
function alone(s){
 if(s.company)return false;
 for(const t of having('suit'))if(t.player!==me)return false;
 return true;
}
function retry(s,q,join,assisted=false){
 storyEvent(q,'retry');
 const ticket=q.shift?startShift(q.shift.id):{...q.ticket,home:false,assisted,retry:true,reply:false};
 if(alone(s))rebuild(s,q,ticket);
 else travel(s,q,ticket,join,true);
}
function travel(s,q,ticket,join,force=false){
 if(!ticket||!level(ticket.id))return;
 const {id,seed,mode}=ticket;
 if(!force&&id===q.mission.id&&seed===q.remix&&mode===q.ticket.mode&&ticket.study===q.ticket.study&&!q.shift&&!ticket.reply){retry(s,q,join);return;}
 const next={...ticket,map:mapOf(id)};
 if(!q.final)storyEvent(q,'leave');
 storyEvent(q,'next');saveTime(q);
 if(!force&&next.map===s.game&&alone(s)){
  rebuild(s,q,next);return;
 }
 clear(s);q.hop={...next,began:Date.now()};q.joinFailed=false;
 pending(q,level(id));
 if(!join(s,id,seed,q.hop.began,mode||0,next))q.joinFailed=true;
}
function result(s,q){
 honorClear(q,award);
 q.final=true;saveTime(q);if(!q.study){writeBook(q.profile);rememberRoom(q,true);}storyEvent(q,'win');
 cue(q,'win');
 const m=q.mission,turn=q.script.turn;
 if(m.id===64){
  // June's last recording belongs to the chair. Both choices can be
  // understood without sound and replayed before Kit answers.
  speak(q,q.script.exchange[1]);
 }else if(m.id===60){
  speak(q,turn,true);speak(q,q.script.close);
 }else{
  if(q.queue.includes(turn))speak(q,turn,true);
  speak(q,q.script.close,q.radio!==turn);
 }
 won(q);
 // Save the clear before the fireball. The solver keeps running in
 // real time, but the medal and the shift clock are already final.
 watchCollapse(s,q);
 // Let the concussion and the first knock land before the voice on
 // the radio. Never restart a line that's already playing.
 if(q.reveal&&q.radio&&q.radioAt===q.activeTime){
  const gap=(q.obj.kind==='blast'||q.obj.test==='trainDown') ? .68 : .36;
  q.radioAt+=gap;q.radioUntil+=gap;
 }
}
function expire(q){
 q.final=true;
 if(q.remix&&!q.daily&&!q.repeat){q.profile.remixStreak=0;writeBook(q.profile);}
 saveTime(q);storyEvent(q,'timeout');failed(q);
}
export function play(s,a,p,c,look,dt,issue){
 const q=s.story;
 if(q.phase!=='playing')return;
 const elapsed=Math.min(.25,dt>0?dt:0);
 if(!s.syncing&&!s.respawn)q.activeTime+=elapsed;
 if(q.mission.id===64&&q.placed&&!s.loading&&!s.respawn&&!s.syncing){
  const replacement=broadcastRecovery(s,q);
  if(replacement){
   q.mission.steps=q.mission.steps.slice(0,q.step).concat(replacement);
   q.flags.backup=true;q.recovered=true;prepare(s,q);q.lockout=true;
   flash(q,q.flags.aired?'June’s tape · Ladder 17 kitchen':'Studio off air · Use Mae’s channel',4);
   cue(q,'focus');storyEvent(q,'rewind');
  }
 }
 const done=control(s,q,a,p,c,look,elapsed,issue,commit);
 if(s.syncing||s.loading||s.respawn||!q.placed)return;
 if(q.started&&!q.flags.aired)q.elapsed+=elapsed;
 if(q.playingNow)q.activeSeconds+=elapsed;
 storyTick(q,elapsed,q.playingNow);
 if(q.activeSeconds-(q.banked||0)>25)saveTime(q);
 const left=q.limit-q.elapsed;
 if(!q.flags.aired&&left<=0&&(!done||q.step+1<q.mission.steps.length&&q.obj.beat!=='warning')){expire(q);return;}
 q.urgent=!!(q.started&&!q.flags.aired&&left<=15);
 const beat=left<=5?Math.ceil(2*left):Math.ceil(left)+5;
 if(q.urgent&&beat!==q.tick&&!done){q.tick=beat;cue(q,'tick');}
 if(!done)return;
 markImpact(q);stepPace(q);storyEvent(q,'objective',q.step);
 const m=q.mission,prev=q.obj,finished=q.step+1;
 if(prev.beat==='warning'){
  q.flags.aired=true;q.urgent=false;
  speak(q,q.script.turn,true);speak(q,q.script.close);
 }
 if(m.id===56&&prev.kind==='blast'){q.answerAt=q.activeTime;cue(q,'knock');}
 if(finished>=m.steps.length){
  if(m.id===2||m.id===64)cue(q,'knock');
  result(s,q);return;
 }
 const after=(q.route&&m.altTurnAt)||m.turnAt||q.script.turnAfter||Math.max(1,Math.floor(m.steps.length*.4));
 if(finished===after&&m.id!==60&&m.id!==64)speak(q,q.script.turn,m.id===1);
 if(prev.kind==='wire')cue(q,'arm');
 else if(prev.kind!=='blast'&&!prev.beat)cue(q,'advance');
 // A player holding Run through the firehouse window can keep
 // crossing the street. Releasing or steering still stops the run.
 const through=m.id===3&&prev.kind==='go'&&q.lockout&&q.extra.dash;
 q.step=finished;prepare(s,q);
 if(through&&q.obj.kind==='go'){
  q.lockout=false;q.extra.dash=through;q.frameDone=true;
  q.action='Run';q.direct=true;q.centerAction='Hold Run';
 }
 if(q.obj.kind==='blast'&&q.target)q.aim=q.activeTime+.33;
}
export function menu(s,raw,drop,join){
 const q=s.story,wall=Date.now(),id=q.mission.id;
 const dt=Math.max(0,Math.min(.2,(wall-q.wall)*.001));
 q.wall=wall;
 if(q.hop&&(q.joinFailed||wall-q.hop.began>20500)){
  s.joinDeadline=0;q.again=q.hop;q.hop=null;
  q.history.pop();lostLink(q);
 }
 if(q.phase==='playing'){
  if(!raw.pause?.pressed&&!pad.Start.pressed&&q.cmd!=='pause')return false;
  if(s.carrying)drop();
  saveTime(q);storyEvent(q,'pause');paused(q);
  clear(s);time.scale=0;
  return true;
 }
 const listening=q.phase==='archive'&&q.sheet?.face;
 const underPause=q.phase==='paused'||q.history.some(h=>h.phase==='paused');
 if(!underPause||listening)q.activeTime+=dt;
 storyTick(q,0,false);
 if(q.reveal){
  const skip=q.cmd==='results'||raw.stunts?.pressed||raw.jump?.pressed||raw.pause?.pressed||
   pad.A.pressed||pad.B.pressed||pad.Start.pressed;
  if(q.cmd==='watch'||pad.X?.pressed||raw.det?.pressed){q.linger=true;q.cmd='';}
  if(!skip&&watching(s,q))return true;
  q.reveal=0;q.cmd='';q.finishFence=true;fence();
  return true;
 }
 const panel=updateStoryDirector(id,wall,q.phase==='paused',level);
 // A stopped Spawn world cannot dispatch database requests. Only a
 // signed-in builder editing the world needs its network clock running.
 if(q.phase==='paused')time.scale=panel&&me?.builds&&!me?.guest?1:0;
 if(panel)return true;
 if(!q.sheet||q.phase==='transition')return true;
 const cmd=navigate(q,raw);
 if(!cmd)return true;
 updateStoryDirector(id,wall,false,level);
 if(cmd==='resume'){
  clear(s);q.phase='playing';q.sheet=null;q.edge=false;q.lockout=true;q.wall=wall;
  fence();storyEvent(q,'resume');return true;
 }
 if(cmd==='menu'){
  release(s);leaveMatch(s);
  s.lobby={menu:true,waiting:true,names:[],remaining:-1};
  fence();return true;
 }
 if(cmd==='retry'||cmd==='assist'){retry(s,q,join,cmd==='assist');return true;}
 let target;
 if(cmd==='daily'){
  const seed=dailyToken();target={id:challenge(seed),seed};
 }else if(cmd==='remix'){
  const seed=nextSeed();target={id:challenge(seed,id),seed};
 }else if(cmd==='reconnect'){travel(s,q,q.again,join,true);return true;}
 else if(cmd==='leg')target=nextLeg(q);
 else if(cmd.startsWith('studyCall')){
  const [part,which]=cmd.slice(9).split('.');
  target=studyCall(which?+which:q.shift?.id,+part);
 }
 else if(cmd.startsWith('startShift'))target=startShift(+cmd.slice(10));
 else if(cmd.startsWith('job'))target={id:+cmd.slice(3),seed:0,reply:!!q.reply};
 else if(cmd.startsWith('playA')||cmd.startsWith('playB'))target={id:+cmd.slice(5),seed:0,mode:cmd[4]==='A'?1:2};
 if(target)travel(s,q,target,join);
 return true;
}
export function hud(s,ready){
 const q=s.story;
 if(!q)return;
 // A second window can take this seat while a sheet is open. Leave the
 // engine's take-control notice visible and retire private editor controls.
 if(typeof me!=='undefined'&&!me){
  if(!q.away){
   q.away=true;q.cmd='';fieldHud(s,null);storySheets(s,null);radioStep(null);
   updateStoryDirector(q.mission.id,Date.now(),false,level);
   if(q.phase==='paused')time.scale=0;
  }
  return;
 }
 if(q.away){q.away=false;q.wall=Date.now();q.cmd='';q.lockout=true;fence();}
 fieldHud(s,ready&&q.phase==='playing'?q:null);
 storySheets(s,ready&&q.sheet?q:null);
 radioStep(q);
}
