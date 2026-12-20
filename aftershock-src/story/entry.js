// Front door and handoff only. No campaign, score or performance data in
// the regular game bundle. A room can also be opened from a saved link.
import {storyName,storyRoom} from './rooms.js';
import {readBook} from './profile.js';
import {storyEvent} from './telemetry.js';
import {leaveMatch} from '../games/entry.js';
export {storyRoom};
let runtime=null,loading=null,failedAt=0;
function load(){
 if(loading||runtime||failedAt&&Date.now()-failedAt<1300)return;
 loading=import('./director.js').then(m=>{runtime=m;},()=>{loading=null;failedAt=Date.now();});
}
if(typeof room!=='undefined'&&storyRoom(room.name))load();
// An unanswered chapter call still comes before the after-hours desk.
function door(book){
 for(let id=8;id<=64;id+=8)if(book.wins[id]&&!book.choices[id])return id;
 if(book.endings&7)return 0;
 // A very late account can add earlier clears after a new local clear
 // has already dated its bookmark. Never send Continue to a beaten job.
 let id=book.current>=1&&book.current<=96?book.current:1;
 while(id<64&&book.wins[id])id++;
 return id;
}
let desk;
export function storyDispatch(s,raw,cancel=false){
 const d=s.nightDispatch;
 if(!d)return 0;
 const lost=d.from!==room.name||d.owner!==me||!s.lobby?.menu;
 const failed=!d.q&&(d.failed||Date.now()-d.at>15000);
 if(lost||failed||!d.q&&cancel){
  if(d.q&&desk)desk.dismissDispatch(s);else s.nightDispatch=null;
  if(!lost&&failed)s.openFailed={from:room.name,story:true};
  return 0;
 }
 if(!desk&&!d.q)return 1;
 if(!desk){s.nightDispatch=null;return 0;}
 return desk.dispatchLobby(s,raw,joinStory)?2:0;
}
export function storyLabel(){
 const b=readBook();
 const id=door(b);
 return !id?'Night Dispatch':b.opened?'Continue · '+String(id).padStart(2,'0'):'';
}
export function joinStory(s,id,seed=0,ms=Date.now(),mode=0,carry){
 const name=storyName(id,seed,mode,carry);
 if(!name||s.routing||s.joinDeadline>ms)return false;
 load();
 const from=room.name,deadline=s.joinDeadline=ms+20000;
 const fail=()=>{
  if(room.name!==from||s.joinDeadline!==deadline)return;
  s.joinDeadline=0;
  if(s.story)s.story.joinFailed=true;
  else s.openFailed={from,story:true};
 };
 try{
  const request=room.join(name);
  if(request===false){fail();return false;}
  if(request&&typeof request.then==='function')request.then(ok=>{if(ok===false)fail();},fail);
  return true;
 }catch{fail();return false;}
}
export function requestStory(s,ms){
 if(s.nightDispatch||s.routing||s.joinDeadline>ms)return false;
 const b=readBook(),id=door(b);
 if(!id){
  const d=s.nightDispatch={book:b,owner:me,from:room.name,at:ms};
  if(!desk)import('./dispatchLobby.js').then(m=>{desk=m;},()=>{d.failed=true;});
  return true;
 }
 storyEvent(null,'start');
 return joinStory(s,id,0,ms,0,id<=64?{home:true}:undefined);
}
export function storyArrival(s,route,wall,ready){
 load();
 const b=readBook();
 if(runtime)return runtime.arrival(s,route,b,wall,ready,joinStory,door,requestStory);
 if(wall-s.waitBegan>15000&&failedAt){
  leaveMatch(s,true);s.openFailed={story:true,from:room.name};
  s.lobby={menu:true,waiting:true,names:[],remaining:-1};
 }else s.lobby={story:true,storyTitle:'Dead Air',storyGoal:'Finding the frequency',seconds:0,
  solo:true,waiting:true,open:true,remaining:-1,ready:false,names:[],stalled:wall-s.waitBegan>12000};
 return true;
}
export function storyMenu(s,raw,drop){return runtime?.menu(s,raw,drop,joinStory);}
export function storyReturn(s){runtime?.release(s);}
export function storyPlay(s,a,p,c,look,dt,issue){runtime?.play(s,a,p,c,look,dt,issue);}
export function storyPacket(s,data){if(s.story)runtime?.packet(s,data);}
export function storyIssued(s,strike){runtime?.issued(s,strike);}
export function storyPlace(s,p,look,grid,aim){runtime?.place(s,p,look,grid,aim);}
export function storyHud(s,ready){runtime?.hud(s,ready);}
