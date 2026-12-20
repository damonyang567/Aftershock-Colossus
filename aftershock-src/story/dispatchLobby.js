// The lobby can browse the same story sheets without opening a room,
// creating a player, advancing an attempt, or changing the simulation clock.
import {level,challenge,dailyToken,nextSeed} from './catalogue.js';
import {scriptFor} from './script.js';
import {startShift,studyCall} from './runbook.js';
import {dispatchHome,navigate,lostLink,pending} from './menus.js';
import {storySheets} from './sheets.js';
import {radioStep} from './radio.js';
import {storyEvent} from './telemetry.js';
import {fence} from '../games/pad.js';

export function dispatchTicket(cmd,id=0){
 if(cmd==='daily'){const seed=dailyToken();return {id:challenge(seed),seed};}
 if(cmd==='remix'){const seed=nextSeed();return {id:challenge(seed,id),seed};}
 if(cmd.startsWith('studyCall')){
  const [part,which]=cmd.slice(9).split('.');
  return studyCall(+which,+part);
 }
 if(cmd.startsWith('startShift'))return startShift(+cmd.slice(10));
 if(cmd.startsWith('job'))return {id:+cmd.slice(3),seed:0};
 if(cmd.startsWith('playA')||cmd.startsWith('playB'))return {id:+cmd.slice(5),seed:0,mode:cmd[4]==='A'?1:2};
}
export function dismissDispatch(s){
 if(s.nightDispatch?.q){storySheets(s,null);radioStep(null);}
 s.nightDispatch=null;fence();
}
function failed(s,d){
 const q=d.q;
 s.joinDeadline=0;s.unmatched=false;
 if(s.openFailed?.story)s.openFailed=null;
 d.again=d.joining;d.joining=null;
 // pending() holds exactly one return sheet. Keep it so Back can
 // restore the same recommendation or page even after repeated retries.
 lostLink(q);
}
export function dispatchLobby(s,raw,join){
 const d=s.nightDispatch,wall=Date.now();
 if(!d.q){
  if(raw)return true;
  // Anchor the existing story board on the final chapter. This is a
  // reader for the book, never a running campaign or a room request.
  d.q={profile:d.book,mission:level(64),script:scriptFor(64,d.book),history:[],queue:[],
   wall,activeTime:0,radioId:0,radioUntil:0,flashUntil:0,finishFence:true};
  dispatchHome(d.q);
 }
 const q=d.q;
 if(!raw){
  q.activeTime+=Math.min(.2,Math.max(0,(wall-q.wall)/1000));q.wall=wall;
  if(d.joining&&(s.openFailed?.story||s.unmatched||!s.joinDeadline||wall>=s.joinDeadline))failed(s,d);
  storySheets(s,q);radioStep(q);return true;
 }
 if(d.joining)return true;
 const cmd=navigate(q,raw);
 if(cmd==='menu'){dismissDispatch(s);return false;}
 if(!cmd)return true;
 const target=cmd==='reconnect'?d.again:dispatchTicket(cmd,q.mission.id);
 if(!target||!level(target.id))return true;
 if(cmd==='reconnect')Object.assign(q,q.history.pop());
 d.joining=target;
 pending(q,level(target.id));
 storyEvent(null,'start');
 if(!join(s,target.id,target.seed||0,wall,target.mode||0,target))failed(s,d);
 return true;
}
