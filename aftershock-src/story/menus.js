// One navigation model for mouse, touch, controller and keyboard. A
// rehearsal is a separate route. It never moves the story checkpoint.
import {level,actOf,unlocked,firstUnfinished,challenge,dailyToken} from './catalogue.js';
import {acts,crossroads,scriptFor,epilogue,endingHint} from './script.js';
import {shifts,shift} from './shifts.js';
import {setTitles,station,archiveLine} from './crew.js';
import {scoreNow,scoreNote,targetLine,callToPractice} from './shiftScore.js';
import {dispatchPage,dispatchOffer,handleLastCall} from './dispatch.js';
import {pad,fence} from '../games/pad.js';
import {cover,endings} from './art.js';
import {storyEvent} from './telemetry.js';
import {writeBook} from './profile.js';
import {honorEnding} from './honors.js';
import {speak,cue} from './radio.js';

const two=n=>String(n).padStart(2,'0');
const number=id=>id<=64?two(id):'B'+two(id-64);
const count=(obj,a=1,b=96)=>Object.keys(obj||{}).reduce((n,k)=>n+(+k>=a&&+k<=b&&!!obj[k]?1:0),0);
export const clock=ds=>Math.floor(ds/600)+':'+two(Math.floor(ds/10)%60)+'.'+ds%10;
const row=(id,label,note='',more={})=>({id,label,note,...more});
const main=row('menu','Main menu'),again=row('retry','Retry mission'),back=row('back','Back');
const board=row('board','Mission board'),dial=row('dial','More to play'),night=row('shifts','Night shifts');
const go=(id,label,note='')=>row(id,label,note,{primary:true});
const par=targetLine;
const hasB=id=>!!level(id)?.alt?.length;
const practice=(id,r)=>'play'+(r?'B':'A')+id;
const routes=(b,id)=>+!!b.primaryWins?.[id]+ +!!b.routeWins?.[id];
const record=(b,id,r)=>r?b.routeBest?.[id]:hasB(id)?b.primaryBest?.[id]:b.best[id];
const stars=(b,id,r)=>(r?b.routeWins?.[id]:hasB(id)?b.primaryWins?.[id]:b.wins[id])||0;
// Give the next button a concrete promise before the player leaves.
const preview=['','','Three silos. One fuse.','Jump from the firehouse','Black out the offices',
 'Throw a parcel truck','Rig a subway car','Drop the elevated train','Bring down the marquee'];
const upcoming=id=>number(id)+(preview[id]?' · '+preview[id]:'');
const difference=(a,b)=>(a>b?'+':'−')+(Math.abs(a-b)/10).toFixed(1)+'s';
function show(q,phase,fields){
 q.cmd='';q.phase=phase;
 q.sheet={eyebrow:'DEAD AIR',title:'',detail:'',sub:'',choices:[],index:0,note:'',tab:'',...fields};
 if(q.sheet.index>=q.sheet.choices.length)q.sheet.index=0;
 fence();
}
function store(q){
 q.history.push({phase:q.phase,sheet:q.sheet,page:q.page,list:q.list});
}
export function dispatchHome(q,kind='dispatch',page=0){
 const sheet=dispatchPage(q.profile,kind,page);
 q.list=kind;q.page=(sheet.page||1)-1;
 show(q,'dispatch',sheet);
}
function pop(q){
 const saved=q.history.pop();
 if(saved){Object.assign(q,saved);q.cmd='';fence();return;}
 if(q.phase==='choice'&&q.ds)won(q);
 else if(q.phase==='paused')return 'resume';
 else if(['won','failed','ending','choice','dispatch'].includes(q.phase))return 'menu';
 else paused(q);
}
export function paused(q){
 const set=q.shift,id=q.mission.id,r=record(q.profile,id,q.route);
 const title=set?set.title+'   /   '+(q.leg+1)+' OF 3':number(id)+'   ·   '+q.mission.place;
 const score=q.assist?'Assist · Clear medal only':q.flags?.aired?'Warning sent · No time limit':
  'Target '+par(set||q.mission)+(set?' overall · '+scoreNote(q):r&&!q.remix?'   ·   Best '+clock(r):'');
 show(q,'paused',{eyebrow:'PAUSED   /   '+title,title:q.mission.title,
  detail:q.obj.goal,sub:q.obj.hint,choices:[go('resume','Resume'),set?row('retry','Restart shift'):again,board,dial,row('settings','Settings'),main],note:score});
}
export function failed(q){
 q.finishFence=true;
 show(q,'failed',{eyebrow:'SIGNAL LOST   /   '+(q.shift?q.shift.title:number(q.mission.id)),title:'Out of time',
  detail:q.obj.goal,sub:q.obj.hint,choices:[go('retry',q.shift?'Restart shift':'Retry mission'),
  ...(!q.assist&&!q.remix&&!q.shift&&!q.study?[row('assist','Assist this try','65% longer · Clear medal only')]:[]),
  ...(q.study?[row('startShift'+q.study.id,'Start full shift')]:q.shift?[row('studyCall'+q.leg,'Practice call '+(q.leg+1))]:[]),board,dial,main]});
 cue(q,'fail');
}
function performanceLine(q){
 const label=q.daily?'Daily best':q.shift?'Shift best':'Personal best';
 if(q.record)return q.previous?label+'  '+difference(q.ds,q.previous):label;
 if(!q.best)return 'Clear';
 const t=q.ds===q.best?'Tied best':difference(q.ds,q.best);
 return t+' · Best '+clock(q.best);
}
function shiftWin(q){
 const set=q.shift,part=q.leg+1,done=q.shiftDone,b=q.profile;
 const next=!done&&level(set.legs[part].id),s=scoreNow(q);
 const left=Math.max(1,Math.ceil((set.seconds-q.total)*10));
 const lesson=callToPractice(q),miss=scoreNote(q,true);
 const choices=[];
 if(!done)choices.push(go('leg','Next call',next.title));
 else{
  if(allCrews(b))choices.push(go('rollAll','Leave the line open'));
  else if(wholeSet(b,set.act))choices.push(go('rollSet'+set.act,'Play all three memories'));
  else choices.push(go('memory'+set.id,'Play memory',captionFor(b,set)));
  if(lesson&&(!s.ok||s.late||q.slowest)){
   choices.push(row('studyCall'+lesson.leg,'Practice call '+(lesson.leg+1),level(lesson.id).title));
  }
 }
 choices.push(row('retry','Restart shift'),night);
 if(done&&b.endings)choices.push(row('dispatch','Night Dispatch'));
 else choices.push(board);
 choices.push(main);
 const lap=q.slowest;
 const coaching=lap?'Lost '+(lap.lost/10).toFixed(1)+'s at '+lap.label+' against your best.':'';
 const star=b.shiftWins[set.id]===3?set.person.ink:'Three stars reveal a handwritten note.';
 const status=done?miss:scoreNote(q);
 show(q,'won',{eyebrow:'NIGHT SHIFT   /   '+part+' OF 3   ·   '+(done?'COMPLETE':set.title),
  title:done?set.title:q.mission.title,
  detail:done?set.payoff+(miss?'\n'+miss:''):q.script.close[1],
  face:done?'':q.script.close[0],followRadio:!done,
  score:done?clock(q.ds):clock(left),sub:done?performanceLine(q):'left · '+status,
  medals:done?q.medals:[],choices,
  note:done?(coaching||star):clock(s.ds)+' elapsed · Target '+targetLine(set)});
}
function practiced(q){
 const z=q.study,n=z.legs.findIndex(l=>l.id===q.mission.id)+1;
 show(q,'won',{eyebrow:'PRACTICE   /   CALL '+n+' OF 3',title:q.mission.title,
  detail:scoreNote(q),sub:'Practice only',score:clock(q.ds),medals:q.medals,
  choices:[go('startShift'+z.id,'Start full shift',z.title),row('retry','Practice again'),
   row('shift'+z.id,'Back to shift'),night,main],note:'Your story and shift records are unchanged.'});
}
export function won(q){
 q.finishFence=true;
 if(q.shift){shiftWin(q);return;}
 if(q.study){practiced(q);return;}
 const m=q.mission,i=m.id,b=q.profile,decision=!q.side&&i%8===0;
 const after=!!(b.endings&7),relay=after&&q.practice&&i===48;
 // A string of new B-sides should never require a trip through four menus.
 const follow=q.side&&!q.practice&&!q.remix&&i<96&&!b.wins[i+1]&&unlocked(b,i+1);
 const next=relay?go('next','Change the call'):follow?go('next','Next B-side',number(i+1)):
  after&&(q.practice||q.side&&!q.remix)?go('dispatch','Night Dispatch'):
  q.daily?go('retry','Beat your time'):q.remix?go('remix','Next remix'):
  q.practice?go('story','Continue story',number(firstUnfinished(b))):
  i===64?go('next','Choose the ending'):decision?go('next','Make the call'):
  i<64?go('next','Next mission',upcoming(i+1)):i<96&&unlocked(b,i+1)?go('next','Next B-side',number(i+1)):go('story','Back to story');
 const bonus=q.daily?performanceLine(q):q.remix?(q.repeat?'Replay · ':'')+'Streak '+b.remixStreak:
  q.assist?'Assist clear':performanceLine(q);
 const choices=[next];
 if(q.practice&&decision&&!relay)choices.push(row('next',i===64?'Choose the ending':'Change the call'));
 if(!q.daily)choices.push(q.remix?row('retry','Practice this draw'):again);
 if(!q.remix&&hasB(i)){
  const other=1-q.route,best=record(b,i,other);
  choices.push(row(practice(i,other),'Try route '+(other?'B':'A'),best?clock(best):'Unplayed'));
 }
 if(q.script.recap&&!q.remix)choices.push(row('exchange'+i,'Replay the exchange'));
 choices.push(board);
 if(after&&next.id!=='dispatch')choices.push(row('dispatch','Night Dispatch'));
 else if(!after&&choices.length<6)choices.push(dial);
 choices.push(main);
 const recap=q.script.recap;
 const note=[q.intelFound?'Tape saved  ·  '+m.intel.label:q.rule||'',scoreNote(q,true)].filter(Boolean).join(' · ');
 show(q,'won',{eyebrow:(q.daily?'DAILY':q.remix?'REMIX':q.practice?'PRACTICE':q.side?'B-SIDE':'MISSION')+
   '   /   '+number(i)+(hasB(i)?(q.route?'B':'A'):'')+'   ·   COMPLETE',
  title:m.title,face:recap?'':q.script.close[0],detail:recap||q.script.close[1],followRadio:!recap,
  score:clock(q.ds),sub:bonus,medals:q.medals,choices,note});
}
function choose(q){
 const x=crossroads(q.mission.id,q.profile);
 show(q,'choice',{eyebrow:'CHAPTER '+q.act+'   /   '+q.actTitle,title:x.question,image:cover,
  detail:x.detail,choices:x.options.map((o,i)=>row('call'+i,o.label,o.note)),
  note:q.mission.id===64?'': 'Now open · '+level(65+4*(q.act-1)).title+' + 3 B-sides and 3 night shifts'});
 cue(q,'choice');
}
export function returning(q){choose(q);}
function ending(q){
 const b=q.profile,end=epilogue(b);
 honorEnding(q);
 b.endings|=1<<(end.id-1);
 b.current=firstUnfinished(b);writeBook(b);storyEvent(q,'ending',end.id);
 show(q,'ending',{eyebrow:'DEAD AIR   /   ENDING '+end.id+' OF 3',title:end.title,detail:end.text,
  face:end.last[0],sub:end.last[1],image:endings[end.id-1]||cover,note:endingHint(b),
  choices:[dispatchOffer(b).action,row('dispatch','Night Dispatch'),row('deskEndings','Other endings'),main]});
 // A public ending carries June's actual invitation. On the private
 // ending the dispatcher closes the door and stays on the line.
 if(q.reply?.[1]!==q.radio?.[1]||q.activeTime>=q.radioUntil)speak(q,q.reply,true);
 speak(q,end.last);cue(q,'ending');
}
function settings(q,index=0){
 const b=q.profile,toggle=(id,name)=>row(id,name,b[id]?'On':'Off');
 show(q,'settings',{title:'Settings',eyebrow:'DEAD AIR   /   RECEIVER',index,
  sub:'Assist gives you 65% more time and wider aim on your next story attempt. It awards the clear medal only.',
  choices:[toggle('music','Music'),toggle('voices','Voices'),toggle('captions','Subtitles'),toggle('assists','Assist'),back]});
}
function playlist(q){
 const b=q.profile,seed=dailyToken(),day=seed-0x80000000;
 show(q,'playlist',{title:'More to play',eyebrow:'DEAD AIR   /   OFF THE CLOCK',image:cover,
  sub:count(b.wins,1,64)+' / 64 story   ·   '+count(b.wins,65)+' / 32 B-sides   ·   '+count(b.intel)+' tapes',
  detail:b.endings?endingHint(b):'Take three calls on one clock, race today’s job or keep a remix streak alive.',
  choices:[row('story','Continue story',number(firstUnfinished(b))),row('bonus','B-sides',count(b.wins,65)+' / 32'),
   row('shifts','Night shifts',b.wins[8]?count(b.shiftWins)+' / 24':'After 08'),
   row('daily','Daily job',b.daily[day]?clock(b.daily[day]):level(challenge(seed)).place),
   row('remix','Endless remix','Best '+b.remixBest),row('archive','Tape archive',count(b.intel)+' / 96'),back]});
}
const chapterSet=act=>shifts.slice((act-1)*3,act*3);
const wholeSet=(b,act)=>act>=1&&act<=8&&!!b.wins[act*8]&&chapterSet(act).every(z=>b.shiftWins[z.id]);
const allCrews=b=>!!b.wins[48]&&shifts.every(z=>b.wins[z.act*8]&&b.shiftWins[z.id]);
const captionFor=(b,z)=>b.wins[48]&&b.shiftWins[z.id]?z.person.name:z.person.keepsake;

export function shiftPage(q,page=null){
 const b=q.profile;
 if(page==null)page=(q.shift||q.study)?.act-1;
 if(!Number.isFinite(page))page=Math.max(0,Math.min(7,Math.floor(count(b.wins,1,64)/8)-1));
 page=(page+8)%8;q.page=page;q.list='shifts';
 const act=page+1,open=!!b.wins[act*8],trio=chapterSet(act);
 const entries=trio.map(z=>row('shift'+z.id,z.title,
  open?b.shiftBest[z.id]?clock(b.shiftBest[z.id]):'':'Locked',{disabled:!open,stars:open?b.shiftWins[z.id]||0:undefined}));
 if(wholeSet(b,act))entries.push(row('rollSet'+act,'Play all three memories'));
 if(allCrews(b))entries.push(row('rollAll','Leave the line open'));
 const lights=trio.map(z=>({on:!!b.shiftWins[z.id],name:captionFor(b,z)}));
 show(q,'board',{eyebrow:'NIGHT SHIFTS   /   SET '+act,title:open?setTitles[page]:acts[page],image:cover,choices:[...entries,back],
  index:open?0:3,nav:true,isBoard:true,page:act,pages:8,tab:'Sets',
  windows:open?lights:null,
  sub:open?(b.wins[48]?count(b.shiftWins)+' of 24 voices restored. ':'')+
   (wholeSet(b,act)?'All three calls are on tape.':'Clear a shift to light a window and hear a memory.'):
   'Clear mission '+two(act*8)+' to unlock these three shifts.'});
}
export function shiftDetail(q,n){
 const z=shift(n),b=q.profile;if(!z||!b.wins[z.act*8])return;
 store(q);const best=b.shiftBest[n],won=b.shiftWins[n],options=[go('startShift'+n,'Start shift',best?'Best '+clock(best):'')];
 if(won)options.push(row('memory'+n,'Play memory',captionFor(b,z)));
 options.push(row('workshop'+n,'Practice a call'));
 if(wholeSet(b,z.act))options.push(row('rollSet'+z.act,'Play all three memories'));
 if(allCrews(b))options.push(row('rollAll','Leave the line open'));
 options.push(back);
 show(q,'shift',{eyebrow:'NIGHT SHIFT   /   '+two(n)+'   ·   '+clock(z.seconds*10)+' TO FINISH',title:z.title,
  image:cover,detail:z.hook,sub:z.legs.map((l,i)=>i+1+'. '+level(l.id).title+(hasB(l.id)?' · '+(l.route?'B':'A'):'')).join('\n')+
   '\nOne clock · '+targetLine(z),
  choices:options,note:won===3?z.person.ink:won?'Three stars reveal a handwritten note.':'A clear unlocks the recording.'});
}

// The station ID and every reply are archival. The final coda does not
// rebroadcast the private kitchen recording or alter a single story choice.
function roll(q,cmd){
 const b=q.profile,all=cmd==='rollAll',one=cmd.startsWith('memory'),n=+(one?cmd.slice(6):cmd.slice(7));
 const z=one?shift(n):null;
 if(all?!allCrews(b):one?!z||!b.wins[z.act*8]||!b.shiftWins[n]:!wholeSet(b,n))return;
 if(!q.playback)store(q);
 const entries=all?shifts:one?[z]:chapterSet(n);
 const lines=entries.map(item=>({z:item,pair:archiveLine(item.person,all)}));
 if(!all&&!one)lines.unshift({pair:station});
 q.queue.length=0;q.radio=null;q.radioUntil=q.activeTime;
 q.playback={lines,all,one,index:0,ready:q.activeTime+(all?1.85:0),command:cmd};
 show(q,'archive',{eyebrow:'DISPATCH ARCHIVE',title:all?'Leave the Line Open':one?captionFor(b,z):setTitles[n-1],
  image:cover,face:'On tape',detail:all?'Three knocks. Listen for the reply.':'',
  sub:all?'Calls from the night shift · Recorded before the storm':'',
  choices:[go(cmd,'Play again'),back]});
 if(all)cue(q,'knock');
 else playNext(q);
}
function playNext(q){
 const r=q.playback;
 if(!r||q.phase!=='archive'||q.activeTime<r.ready||q.activeTime<q.radioUntil)return;
 const entry=r.lines[r.index];
 if(!entry)return;
 const {z,pair}=entry,b=q.profile,d=q.sheet;
 r.index++;
 d.face=z?captionFor(b,z):'Ivo';
 d.detail=pair[1];
 d.eyebrow='DISPATCH ARCHIVE   /   '+(r.all?'ROLL CALL   ·   '+r.index+' OF 24':r.one?'ON FILE':z?(r.index-1)+' OF 3':'STATION ID');
 d.sub=r.all?r.lines.slice(Math.max(0,r.index-3),r.index).map(x=>x.z.person.name).join(' · '):
  !z?'Night Dispatch':r.one?z.payoff:z.title;
 d.note=z&&r.one?(b.shiftWins[z.id]===3?z.person.ink:'Three stars reveal a handwritten note.'):'';
 if(z&&b.wins[48]&&!r.all)d.sub=z.person.job+' · '+d.sub;
 speak(q,pair,true);
}
function browse(q,type,page=null){
 const b=q.profile,bonus=type==='bonus';
 const total=bonus?8:16,first=bonus?65:1;
 if(page==null){
  const id=q.mission.id;
  page=bonus?(id>64?Math.floor((id-65)/4):Math.max(0,actOf(id)-1)):
   Math.floor(((id<=64?id:firstUnfinished(b))-1)/4);
 }
 page=(page+total)%total;
 const a=first+4*page,act=actOf(a),from=bonus?a:1+(act-1)*8,to=from+(bonus?3:7);
 q.list=type;q.page=page;
 const rows=[];
 let missing=0;
 for(let i=from;i<=to;i++)if(b.wins[i]&&hasB(i))missing+=Math.max(0,2-routes(b,i));
 for(let i=a;i<a+4;i++){
  const open=unlocked(b,i),win=b.wins[i];
  const note=b.best[i]?clock(b.best[i]):win?'Clear':'';
  const label=number(i)+'  '+level(i).title;
  rows.push(row((win?'detail':'job')+i,label,open?(b.intel[i]?'◆ ':'')+note:'Locked',
   {disabled:!open,stars:open?win||0:undefined}));
 }
 rows.push(bonus?row('board','Story'):row('bonus','B-sides'),back);
 let index=rows.findIndex((r,i)=>i<4&&!r.disabled&&!b.wins[a+i]);
 if(index<0)index=rows.findIndex(r=>!r.disabled);
 const locked=!unlocked(b,a);
 show(q,'board',{eyebrow:(bonus?'B-SIDES':'STORY')+'   /   CHAPTER '+act,title:acts[act-1],
  sub:locked?'Finish mission '+two(bonus?act*8:a-1)+' to open this page.':
   count(b.wins,from,to)+' / '+(to-from+1)+' cleared   ·   ◆ '+count(b.intel,from,to)+' tapes'+
   (missing?'   ·   '+missing+' route'+(missing===1?'':'s')+' left':''),
  image:cover,choices:rows,index,nav:true,isBoard:true,page:page+1,pages:total,tab:bonus?'B-sides':'Story'});
}
function brief(m,r){
 if(!m.alt?.length)return m.steps[0].goal;
 const list=r?m.alt:m.steps,other=r?m.steps:m.alt;
 const key=list.find((o,i)=>o.goal!==other[i]?.goal||o.kind!==other[i]?.kind);
 return (key||list[0]).goal;
}
function detail(q,id){
 const b=q.profile,m=level(id);if(!m||!b.wins[id])return;
 store(q);
 const alt=hasB(id),options=[];
 for(let r=0;r<=(alt?1:0);r++){
  const t=record(b,id,r);
  options.push(row(practice(id,r),alt?'Route '+(r?'B':'A'):'Replay mission',
   (t?clock(t)+' · ':'')+brief(m,r),{stars:stars(b,id,r)}));
 }
 options.push(row('exchange'+id,'Replay the radio'));
 if(b.intel[id])options.push(row('tape'+id,'Play tape',m.intel.label));
 options.push(back);
 show(q,'routes',{eyebrow:'PRACTICE   /   '+number(id)+'   ·   '+m.place,title:m.title,image:cover,
  detail:b.endings?'Practice keeps your story intact.':'Your story stays on mission '+number(firstUnfinished(b))+'.',sub:b.intel[id]?'◆ '+m.intel.label:'Tape missing · '+m.intel.label,
  choices:options,index:alt&&stars(b,id,0)&&!stars(b,id,1)?1:0});
}
function archive(q,page=0){
 const b=q.profile,found=Object.keys(b.intel).map(Number).filter(i=>level(i)).sort((a,b)=>a-b);
 const total=Math.max(1,Math.ceil(found.length/4));page=(page+total)%total;
 q.page=page;q.list='archive';
 const rows=found.slice(page*4,page*4+4).map(id=>row('tape'+id,number(id)+'  '+level(id).intel.label,scriptFor(id,b).tape[0]));
 show(q,'archive',{eyebrow:'FIELD RECORDINGS   /   '+found.length+' OF 96',title:'Tape archive',image:cover,
  sub:!found.length?'Walk or fly to a cassette marker during a mission to keep the tape.':'Choose a tape to play it back.',
  choices:[...rows,back],nav:total>1,page:page+1,pages:total,tab:'Tapes',isBoard:true});
}
function listen(q,id){
 const tape=scriptFor(id,q.profile).tape;
 if(!q.sheet.face)store(q);
 show(q,'archive',{eyebrow:'TAPE   /   '+number(id)+'   ·   '+level(id).place,title:level(id).intel.label,image:cover,
  detail:tape[1],face:tape[0],choices:[go('tape'+id,'Play again'),row('recordings','All tapes'),back]});
 speak(q,tape,true);
}
function exchange(q,id){
 const script=id===q.mission.id?q.script:scriptFor(id,q.profile);
 if(!script||!q.profile.wins[id])return;
 if(q.sheet.eyebrow?.indexOf('RADIO LOG')!==0)store(q);
 const lines=id===64?[script.turn,...script.exchange]:script.exchange||[script.open,script.turn,script.close];
 show(q,'archive',{eyebrow:'RADIO LOG   /   '+number(id),title:level(id).title,image:cover,
  detail:lines.map(pair=>pair[0]+' · '+pair[1]).join('\n'),face:'On air',
  choices:[go('exchange'+id,'Listen again'),back]});
 lines.forEach((line,i)=>speak(q,line,i===0));
}
export function lostLink(q){
 show(q,'confirm',{title:'Connection lost',detail:'We couldn’t open the next job. Your last result is still here.',
  choices:[go('reconnect','Try again'),back,main]});
}
export function pending(q,next){
 store(q);
 show(q,'transition',{eyebrow:'DEAD AIR   /   TUNING IN',title:next.title,detail:q.reply?.[1]||next.steps[0].goal,face:q.reply?.[0]||'',
  sub:next.place,choices:[]});
}
function input(q,raw){
 const sheet=q.sheet,rows=sheet.choices;
 // Do not turn the last step of a sprint into a menu selection. Only
 // accept the movement keys after they have been released on this sheet.
 const held=raw.upKey?.held||raw.downKey?.held||raw.leftKey?.held||raw.rightKey?.held;
 const gate=q.finishFence;
 if(!held)q.finishFence=false;
 const dx=pad.dx||(+!!raw.arrowR?.pressed-+!!raw.arrowL?.pressed)||!gate&&(+!!raw.rightKey?.pressed-+!!raw.leftKey?.pressed);
 const dy=pad.dy||(+!!raw.arrowD?.pressed-+!!raw.arrowU?.pressed)||!gate&&(+!!raw.downKey?.pressed-+!!raw.upKey?.pressed);
 let cmd=q.cmd;q.cmd='';
 if(dy&&rows.length){
  for(let j=0;j<rows.length;j++){
   sheet.index=(sheet.index+Math.sign(dy)+rows.length)%rows.length;
   if(!rows[sheet.index].disabled)break;
  }
  cue(q,'menu');
 }
 if(dx&&sheet.nav)cmd=dx<0?'prevPage':'nextPage';
 if(raw.pause?.pressed||pad.Start.pressed||pad.B.pressed)return 'back';
 if(raw.stunts?.pressed||raw.jump?.pressed||pad.A.pressed)cmd=rows[sheet.index]?.id;
 if(sheet.nav&&(cmd==='prevPage'||cmd==='nextPage'))return cmd;
 return rows.some(r=>r.id===cmd&&!r.disabled)?cmd:'';
}
export function navigate(q,raw){
 if(q.playback&&!q.cmd)playNext(q);
 let cmd=input(q,raw);
 if(!cmd)return;
 const b=q.profile,id=q.mission.id;
 cue(q,'menu');
 if(cmd.startsWith('memory')||cmd.startsWith('rollSet')||cmd==='rollAll'){roll(q,cmd);return;}
 if(cmd.startsWith('workshop')){
  const z=shift(+cmd.slice(8));
  if(!z||!b.wins[z.act*8])return;
  store(q);
  const rows=z.legs.map((l,k)=>row('studyCall'+k+'.'+z.id,'Call '+(k+1)+' · '+level(l.id).title,
   hasB(l.id)?'Route '+(l.route?'B':'A'):''));
  show(q,'routes',{eyebrow:'PRACTICE   /   NIGHT SHIFT',title:z.title,image:cover,
   detail:'Try one call with the same route and weather. Your records stay put.',choices:[...rows,back]});
  return;
 }
 if(cmd==='back'){
  if(q.playback){
   q.playback=null;q.radio=null;q.radioUntil=q.activeTime;q.queue.length=0;
  }
  return pop(q);
 }
 if(cmd==='dispatch'||cmd==='dial'&&b.endings){
  if(q.phase==='paused')store(q);else q.history.length=0;
  dispatchHome(q);return;
 }
 if(cmd==='deskJobs'||cmd==='deskTapes'||cmd==='deskLibrary'||cmd==='deskEndings'){
  store(q);dispatchHome(q,cmd);return;
 }
 if(cmd==='lastCalls'||/^lastCall[0-9]+$/.test(cmd))return handleLastCall(q,cmd);
 if(cmd==='next'){
  if(!q.side&&id%8===0){choose(q);return;}
  return 'job'+(id+1);
 }
 if(cmd==='call0'||cmd==='call1'){
  const which=+cmd.slice(-1);
  q.reply=crossroads(id,b).options[which].reply;
  b.choices[id]=which+1;b.current=firstUnfinished(b);
  writeBook(b);storyEvent(q,'choice',which);
  if(id===64){ending(q);return;}
  speak(q,q.reply,true);
  if(id===48&&b.endings&&q.practice){q.history.length=0;dispatchHome(q);store(q);dispatchHome(q,'deskEndings');return;}
  return 'job'+(id+1);
 }
 if(cmd==='shifts'){store(q);shiftPage(q);return;}
 if(cmd.startsWith('shift')){shiftDetail(q,+cmd.slice(5));return;}
 if(cmd.startsWith('detail')){detail(q,+cmd.slice(6));return;}
 if(cmd.startsWith('exchange')){exchange(q,+cmd.slice(8));return;}
 if(cmd==='settings'){store(q);settings(q);return;}
 if(['music','voices','captions','assists'].includes(cmd)){
  b[cmd]=!b[cmd];
  if(!b.voices&&!b.captions)b[cmd==='voices'?'captions':'voices']=true;
  writeBook(b);settings(q,q.sheet.index);return;
 }
 if(cmd==='board'||cmd==='bonus'){
  if(q.phase!=='board')store(q);
  let page=null;
  if(cmd==='bonus'&&q.phase==='dispatch'){
   for(let i=65;i<=96;i++)if(!b.wins[i]&&unlocked(b,i)){page=Math.floor((i-65)/4);break;}
  }
  browse(q,cmd,page);storyEvent(q,'board');return;
 }
 if(cmd==='dial'){store(q);playlist(q);return;}
 if(cmd==='archive'){store(q);archive(q);return;}
 if(cmd==='recordings'){if(q.history.at(-1)?.list==='archive')pop(q);else archive(q);return;}
 if(cmd.startsWith('tape')){listen(q,+cmd.slice(4));return;}
 if(cmd==='nextPage'||cmd==='prevPage'){
  const n=q.page+(cmd==='prevPage'?-1:1);
  if(q.list==='deskTapes')dispatchHome(q,'deskTapes',n);
  else if(q.list==='archive')archive(q,n);else if(q.list==='shifts')shiftPage(q,n);else browse(q,q.list,n);
  return;
 }
 if(cmd==='story')return 'job'+firstUnfinished(b);
 return cmd;
}
