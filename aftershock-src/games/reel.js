// A player's best fall, kept as a moment by itself. Their own points of the
// last `span` s are read once a second; when they are `least` or more and
// more than any fall this page has kept, the page waits for the dust (`tail`
// s) and keeps the seconds around it. Each kept fall has to beat the last, so
// a round keeps one or two and a long stay only its records.
import {commas} from './rounds.js';
const span=6,least=20000,tail=1,lead=9;
let points=[],best=0,due=0,gain=0,next=0,owner=0;
export function keepVictory(s){
 if(pointer.touch||!s.lastPoints||!s.lastWinner||s.clippedFinish===s.resultTick)return;
 s.clippedFinish=s.resultTick;
 if(s.lastWinner!==s.owner&&!s.record)return;
 const title=s.record?'New room record':s.game===2?'Meridian is mine':'Top of the rubble';
 page.moment(title+' · '+commas(s.lastPoints)+' points',10,2).catch(()=>{});
}
export function keepFall(s,wall){
 // Saving a clip takes memory of its own, and an iPhone 12's page is ended
 // for memory in a fight as it is: on a touch device a person keeps their own.
 if(pointer.touch||wall<next)return;
 next=wall+1000;
 const now=((s.liveStats||s.stats)?.scores?.[s.owner]||0)/512;
 // A new round, another seat or a city that is being caught up begins anew:
 // points that come back in a replay are no fall anybody watched.
 if(s.syncing||!s.ready||s.owner!==owner||points.length&&now<points[points.length-1]){owner=s.owner;points=[];due=0;gain=0;if(s.syncing||!s.ready)return;}
 points.push(now);if(points.length>span+1)points.shift();
 const fell=now-points[0];
 if(due){
  gain=Math.max(gain,fell);
  if(wall<due)return;
  due=0;best=gain;
  page.moment(commas(Math.round(gain))+' points in one fall',lead,0).catch(()=>{});
  gain=0;points=[now];
 }else if(points.length>span&&fell>=least&&fell>best){due=wall+tail*1000;gain=fell;}
}
