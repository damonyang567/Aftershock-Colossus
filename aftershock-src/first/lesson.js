// One private run, advanced by the same solver reports as the street.
// No stopwatch can award a hit, a connected pack, a landing or a collapse.
import {destination,findMatch,leaveMatch} from '../games/entry.js';
import {askReset} from '../games/reset.js';
import {pad,fence} from '../games/pad.js';
import {actions} from '../games/bindings.js';
import {cab,crossing,curb,hotel,lobby,marquee,posts,sign} from './avenue.js';

const doorway=[8.97,.98,-14.75],street=[10.1,.66,-14.75];
const preferred=[14,13,18,17,10,9,15,12,19,16,6,5,11,8,2,1,7,4,3,0];
const idle={held:false,pressed:false,released:false,time:0};
const duck={...idle,held:true};
const allowed=new Set(['upKey','leftKey','downKey','rightKey','run','lower','jump','fire','alt','hook','det','reset']);
const unused=actions.map(a=>a[0]).filter(k=>!allowed.has(k));
const arming=bits=>!!(bits&(bits-1));
const near=(p,t,d)=>Math.hypot(p.x-t[0],p.z-t[2])<d;
const onRoof=p=>p.y>=7.52&&p.y<8.66&&p.z>9.1&&p.z<23&&p.x>19.5&&p.x<35;
const lane=p=>p.x>=10.75&&p.z>=-11.75&&p.x<17.3&&p.z< -5;
const onward=q=>['open','lift','align','cross','miss','crash'].includes(q.phase);
function rate(s,slow){
 if(s.slow!==slow){s.slow=slow;time.scale=slow?.23:1;}
}
function cue(q,event){q.cue=event;q.beat++;}
function go(q,phase,tool=0){
 q.phase=phase;q.tool=tool;q.age=0;q.target=null;q.second=null;
 q.window=false;q.focus=0;q.lock=false;q.waiting=0;q.cone=0;
 if(phase==='crash'||phase==='fire'||phase==='done')cue(q,phase);
}
function fresh(start='open'){
 const q={age:0,elapsed:0,beat:0,cue:'',train:'',speed:0,show:0,sheet:'',cmd:'',choice:0,chapter:0,tool:0};
 go(q,start,start==='lift'?9:0);
 return q;
}
export function leaveLesson(s){
 rate(s,false);s.lesson=null;
 s.touch.fire=s.touch.hook=s.touch.jump=s.touch.use=false;
}
export function enterLesson(s,wall,ready){
 let q=s.lesson;
 if(!q)q=s.lesson=fresh();
 // Let the worker prove it has the right edition before revealing it.
 // A reset can report the old street for a frame after its acknowledgement.
 const trained=ready&&!!s.status?.first;
 if(q.restart&&trained&&s.resetTick>=q.restart.tick){
  const saved=q.restart.entrance;
  // Crossing retries replay the player's opening shot just beyond the
  // reset marker. Let the restored entry clear before handing back aim.
  // A lost replay returns to a playable entrance instead of a dead street.
  if(!saved||s.status.first.opened||wall>q.restart.wall+4400){
   const restore=!!(saved&&s.status.first.opened);
   q=s.lesson=fresh(restore?'lift':'open');s.admitted=0;
   if(restore)q.entrance=saved;
  }
 }else if(q.restart&&!s.pendingReset&&wall>q.restart.wall+4500){
  q.restart=null;q.sheet='retry';q.choice=0;
 }
 s.roundTime=106+Math.min(97,q.elapsed*.94);
 if(!q.restart&&(trained||s.admitted)){
  if(!s.admitted){s.admitted=1;s.respawn=true;s.waitBegan=0;}
  if(!trained)rate(s,false);
  s.lobby=null;return false;
 }
 rate(s,false);
 s.lobby={lesson:true,solo:true,waiting:true,open:true,remaining:-1,ready:false,names:[],stalled:wall-s.waitBegan>=12000};
 return true;
}

const back=['menu','Main menu'],again=['again','Play again'],retry=['retry','Retry crossing'];
const pause=[['resume','Resume'],['street','Back to street'],['again','Restart tutorial'],back];
const trainPause=[pause[0],retry,['pass','Skip train'],pause[3]];
const missed=[retry,['pass','Continue to hotel'],back];
const done=[['solo','Single-player'],['multi','Multiplayer'],again,back];
export function choices(q){
 if(q.sheet==='done')return done;
 if(q.sheet==='miss')return missed;
 if(q.sheet==='retry')return [again,back];
 return onward(q)&&q.phase!=='open'&&q.phase!=='crash'?trainPause:pause;
}
function openSheet(q,sheet){
 q.sheet=sheet;q.choice=0;q.cmd='';fence();
}
function handoff(s,cmd){
 const wall=Date.now(),from=room.name;
 leaveLesson(s);leaveMatch(s);
 s.lobby={menu:true,waiting:true,names:[],remaining:-1};
 if(cmd==='multi'){findMatch(s,wall,2,false);return;}
 if(cmd!=='solo')return;
 const until=s.joinDeadline=wall+12000;
 const failed=()=>{if(room.name===from&&s.joinDeadline===until){s.joinDeadline=0;s.unmatched=true;}};
 try{
  const reply=room.join(destination('solo'));
  if(reply===false)failed();
  else if(reply&&typeof reply.then==='function')reply.then(ok=>{if(ok===false)failed();},failed);
 }catch{failed();}
}
// The sheet owns the entire press and release cycle. A press to go back
// to the street must never count as a release of the car.
export function lessonMenu(s,raw,drop){
 const q=s.lesson;
 const back=raw.pause?.pressed||pad.Start.pressed;
 let cmd=q.cmd;q.cmd='';
 if(!q.sheet&&!cmd&&!back)return false;
 rate(s,false);
 if(!q.sheet&&(back||cmd==='pause')){
  if(s.carrying)drop();
  openSheet(q,'pause');return true;
 }
 if(!q.sheet)return false;
 const rows=choices(q);
 if(pad.dy)q.choice=(rows.length+q.choice+pad.dy)%rows.length;
 if(back||pad.B.pressed)cmd=q.sheet==='pause'?'resume':'menu';
 else if(pad.A.pressed)cmd=rows[q.choice][0];
 if(!cmd||cmd==='pause')return true;
 if(s.carrying)drop();
 q.sheet='';fence();
 if(cmd==='again'||cmd==='retry'){
  s.waitBegan=Date.now();
  askReset(s,time.now,s.waitBegan,strike=>spawn({strike}));
  const tick=s.pendingReset?.tick??s.resetTick+1,entrance=cmd==='retry'?q.entrance:null;
  q.restart={entrance,tick,wall:s.waitBegan};
  if(entrance)spawn({strike:{...entrance,v:s.game,owner:s.owner,issued:Math.floor(s.waitBegan*.001),tick:tick+1}});
 }else if(cmd==='street')s.respawn=true;
 else if(cmd==='pass'){
  q.train='Skipped';go(q,'breach');s.respawn=true;
 }else if(cmd!=='resume')handoff(s,cmd);
 return true;
}
// Two pre-scored targets share a fracture pattern across private runs.
// The hit point, contact, impulses and chain reactions remain live. All
// missed shots and every further shot keep their individual scatter.
export function fracture(q,shot,seed){
 if(shot.tool!==0)return seed;
 if(q.phase==='open'){
  if(q.lock&&!q.fan){q.fan=true;seed=2178424462;}
  q.entrance={...shot,seed};
 }
 if(q.phase==='breach'&&q.lock&&!q.base){q.base=true;return 2029882109;}
 return seed;
}
function face(c,target,dx,dy,dz){
 if(!target)return -1;
 const x=target[0]-c.x,y=target[1]-c.y,z=target[2]-c.z;
 return (x*dx+y*dy+z*dz)/Math.max(.001,Math.hypot(x,y,z));
}
// Assist within the sight only. Do not steer the view, the travelling
// projectile or the train. The next physical surface still wins the ray.
export function sight(q,c,dx,dy,dz){
 const t=q.target;
 if(!t||!q.cone||face(c,t,dx,dy,dz)<q.cone)return null;
 const x=t[0]-c.x,y=t[1]-c.y,z=t[2]-c.z,d=Math.hypot(x,y,z);
 if(d<.15)return null;
 return [x/d,y/d,z/d];
}
function targetCar(list,p){
 let best=Infinity,at=-1;
 for(let i=0;i<list.length;i+=3){
  const d=Math.hypot(list[i]-p.x,list[i+2]-p.z)+(Math.hypot(list[i]-cab[0],list[i+2]-cab[2])<1?-18:0);
  if(d<best){at=i;best=d;}
 }
 return at<0?null:list.slice(at,at+3);
}
function mark(q,target,cone=0){q.target=target;q.cone=cone;}
function showLift(q,a,p){
 const car=targetCar(a.cars,p);
 if(!car){q.tool=0;q.fallback=true;mark(q,crossing,.997);return;}
 if(!q.target||q.target[0]!==car[0]||q.target[2]!==car[2])mark(q,car,.993);
}
function arm(q,a,p,dx,dy,dz,c){
 const mask=a.live&~a.linked;
 let one=-1,two=-1;
 for(const i of preferred){
  if(mask&1<<i){if(one===-1)one=i;else{two=i;break;}}
 }
 if(one===-1){go(q,'breach');return;}
 if(!a.linked&&two!==-1&&face(c,posts[two],dx,dy,dz)>face(c,posts[one],dx,dy,dz)+.03){
  const old=one;one=two;two=old;
 }
 mark(q,posts[one],.994);
 q.second=two!==-1&&!a.linked?posts[two]:null;
 q.count=+!!a.linked;
 if(q.linked!==a.linked){if(a.linked)cue(q,'link');q.linked=a.linked;}
 if(!near(p,lobby,6.3))go(q,'enter',4);
}
function crossingStep(s,q,a,r,p,c,dx,dy,dz,dt,issue){
 const hand=s.status.hands?.find(h=>h.owner===s.owner),loaded=!!(s.carrying&&hand&&a.vehicle);
 if(r.down&&q.phase!=='crash'){
  q.train=a.direct?'Direct hit':'Train stopped';q.speed=a.hit;go(q,'crash',q.tool);
 }
 if(q.phase==='crash'){
  if(a.direct){q.train='Direct hit';q.speed=a.hit;}
  q.spans=Math.max(q.spans||0,r.missing||0);
  if(q.age>(r.missing?3.55:2.6))go(q,'breach');
  return;
 }
 if(q.phase==='lift'){
  if(!loaded)showLift(q,a,p);
  q.wrong=!!hand&&!loaded&&s.carrying;
  q.unheld=s.carrying&&!hand?(q.unheld||0)+dt:0;
  q.empty=q.unheld>.62;
  if(loaded||q.fallback){go(q,'align',q.tool);q.kg=hand?.kg||0;}
 }
 if(q.phase==='align'){
  if(!loaded&&!q.fallback){go(q,'lift',9);return;}
  mark(q,crossing,.996);
  const sighted=face(c,crossing,dx,dy,dz)>.974;
  q.focus=sighted?q.focus+dt:0;
  if(q.focus>.18||r.phase===1){
   if(!r.phase)issue({tool:13,x:12,y:3.261,z:-29.125});
   go(q,'cross',q.tool);mark(q,crossing,.996);
  }
 }
 if(q.phase!=='cross')return;
 // The train can take a couple of packets to start. Don't use wall
 // time to predict a window on a busy device. Watch its leading car.
 const center=a.head,active=r.phase===1;
 q.position=Math.min(1,Math.max(0,(center+37.34)/55));
 q.window=active&&center>=7.55&&center<=16.9;
 if(q.window&&!q.called){cue(q,'release');q.called=true;}
 if(!r.phase&&q.age>1.9){go(q,'align',q.tool);return;}
 if(loaded||s.carrying){
  q.waiting=0;
 }else{
  q.waiting+=dt;
  if(q.waiting>.59&&!q.fallback){q.tool=0;q.fallback=true;}
 }
 rate(s,active&&center>4.15&&center<17.36&&(loaded||q.fallback&&!a.thrown));
 if((r.phase===2||center>30||q.age>14)&&!r.down){
  rate(s,false);go(q,'miss',q.tool);openSheet(q,'miss');
 }
}
function structure(q,a,p,c,dx,dy,dz){
 if(a.fired>=0&&!q.salvage&&q.phase!=='fall'&&q.phase!=='done')go(q,'fall',4);
 if(q.phase==='fall'||q.phase==='done')return;
 if(q.salvage){
  const pier=preferred.find(i=>a.live&(1<<i));
  mark(q,pier===undefined?hotel:posts[pier],.997);return;
 }
 if(arming(a.linked)&&!['exit','hook','turn','fire'].includes(q.phase)){go(q,'exit',4);cue(q,'wired');}
 // A player can detonate early, shoot through a pack or walk off the roof.
 if(!arming(a.linked)&&['exit','hook','turn','fire'].includes(q.phase))go(q,'enter',4);
 if(q.phase==='breach'){
  const which=q.pier??(q.pier=a.live&(1<<17)?17:a.live&(1<<18)?18:-1);
  if(which<0||!(a.live&1<<which))go(q,'enter',4);
  else mark(q,posts[which],.997);
 }
 if(q.phase==='enter'){
  const inside=p.x<6.55&&p.x> -6&&p.z< -11.8&&p.z> -18.2&&p.y<3.5;
  if(inside)go(q,'charge',4);
  else mark(q,p.x>9.35&&!near(p,doorway,1.3)?doorway:lobby);
 }
 if(q.phase==='charge')arm(q,a,p,dx,dy,dz,c);
 if(q.phase==='exit'){
  if(onRoof(p))go(q,'turn',4);
  else if(lane(p))go(q,'hook',4);
  else mark(q,p.x<8.75?street:curb);
 }
 if(q.phase==='hook'){
  mark(q,sign,.996);
  if(onRoof(p))go(q,'turn',4);
  else if(p.y<1.9&&!near(p,curb,7.9)&&q.age>1)go(q,'exit',4);
 }
 if(q.phase==='turn'||q.phase==='fire'){
  if(!onRoof(p)&&p.y<6.65){go(q,'exit',4);return;}
  const framed=face(c,hotel,dx,dy,dz)>.935;
  if(framed&&q.phase==='turn')go(q,'fire',4);
  if(!framed&&q.phase==='fire')go(q,'turn',4);
  mark(q,hotel);
 }
}
// A broken transom can leave a passable gap at shoulder height.
// If a player is walking into it, duck using the real crouch control.
// Never move the player through debris or take a step on their behalf.
function clearDoor(q,p,a,dt){
 const forward=a.move.forward||a.upKey?.held||a.downKey?.held;
 const side=a.move.right||a.leftKey?.held||a.rightKey?.held;
 if((q.phase!=='enter'&&q.phase!=='exit')||(!forward&&!side)||
    p.x<4||p.x>10||Math.abs(p.z+14.75)>2.25){
  q.feet=null;q.duck=q.still=0;return;
 }
 const old=q.feet;
 if(!old||Math.hypot(p.x-old.x,p.z-old.z)>.14){
  q.feet={x:p.x,z:p.z};q.still=0;
 }else if((q.still+=dt)>.28)q.duck=.65;
 if(q.duck>0&&!a.jump.held){a.lower=duck;q.duck-=dt;}
}
export function lessonStep(s,a,p,c,look,dt,issue){
 const q=s.lesson,info=s.status?.first,r=s.status?.rail,t=s.touch;
 for(const name of unused)a[name]=idle;
 a.info=idle;a.previous=false;
 if(!info||!r||s.syncing||s.pendingReset||s.respawn){rate(s,false);return;}
 const cp=Math.cos(look.tilt),dx=-Math.sin(look.turn)*cp,dy=Math.sin(look.tilt),dz=-Math.cos(look.turn)*cp;
 q.age+=dt;q.elapsed+=dt;q.tonnes=info.tonnes;
 if(q.phase!=='done'&&q.phase!=='fall'&&info.roof<=.46)go(q,'fall',q.tool);
 if(q.phase==='open'){
  mark(q,marquee,.997);
  if(info.opened){
   q.show+=dt;
   if(q.show>.76)go(q,'lift',9);
  }
 }
 if(q.phase!=='open'&&onward(q))crossingStep(s,q,info,r,p,c,dx,dy,dz,dt,issue);
 if(q.phase!=='cross')rate(s,false);
 if(!onward(q))structure(q,info,p,c,dx,dy,dz);
 clearDoor(q,p,a,dt);
 if(q.phase==='fall'){
  if(info.roof<=.46)q.fallen=(q.fallen||0)+dt;
  if(q.fallen>=3.25){go(q,'done',q.tool);openSheet(q,'done');}
  else if(q.age>12&&!q.fallen){q.salvage=true;go(q,'breach');}
 }
 q.chapter=q.phase==='open'?0:onward(q)?1:q.phase==='breach'||q.phase==='enter'?2:q.phase==='charge'?3:q.phase==='exit'||q.phase==='hook'?4:5;
 q.lock=!!q.target&&face(c,q.target,dx,dy,dz)>(q.cone||.97);
 q.distance=q.target?Math.round(Math.hypot(c.x-q.target[0],c.y-q.target[1],c.z-q.target[2])):0;
 if(q.tool!==4||q.phase==='enter'){a.det=idle;t.use=false;}
 // A player can set off the real packs from anywhere. Don't accidentally
 // plant a third on the far roof, or re-fire while admiring the collapse.
 if(!['open','lift','align','cross','breach','charge'].includes(q.phase)||q.sheet||q.phase==='open'&&q.show){
  s.squeezed=false;
  a.fire=idle;a.blockPointer=true;t.fire=false;
 }
 if(q.phase!=='charge'&&q.tool===4)a.alt=idle;
 if(q.phase==='fall'||q.sheet){a.det=idle;a.hook=idle;t.use=t.hook=false;}
}
