// Solo Speedrun engine, live HUD bar, and Finish Overlay with Global Top 10 Leaderboard.
import {hide,flex,center,press,box,label,button,accent,paper,ink,icon} from './art.js';
import {dress,write} from './kept.js';
import {speedrunDestination,speedrunFor,leaveMatch} from './entry.js';
import {askReset} from './reset.js';
import {recordSpeedrun,topSpeedruns,pollSpeedrunJob,speedrunPlayer} from './ledger.js';
import {goalProgress} from '../solid/demolition.js';
import {menuRail,roundMap} from './rounds.js';
import {communityMap} from './community.js';
import {pad} from './pad.js';
import {clockMs,medalFor} from './speedrunMedals.js';
import {loadGhost,recordGhostSample,saveGhost,sampleGhost,ghostDelta} from './speedrunGhost.js';

const gold='#ffbf58',emerald='#43f5ac',muted='#a9bbce';
const abs='position:absolute;pointer-events:none;';
const mono=(px,weight=800,color=paper)=>'font:'+weight+' '+px+'px/1.2 monospace;font-variant-numeric:tabular-nums;color:'+color+';white-space:nowrap;';
const sans=(px,weight=800,color=paper)=>'font:'+weight+' '+px+'px/1.25 sans-serif;color:'+color+';';

export function formatTime(ms){
 const clamped=Math.max(0,Math.floor(ms||0));
 const totalCs=Math.floor(clamped/10);
 const cs=totalCs%100;
 const totalSec=Math.floor(totalCs/100);
 const sec=totalSec%60;
 const min=Math.floor(totalSec/60);
 return String(min).padStart(2,'0')+':'+String(sec).padStart(2,'0')+'.'+String(cs).padStart(2,'0');
}

const COMPASS=['N','NE','E','SE','S','SW','W','NW'];
export function compassHint(px,pz,tx,tz){
 const dx=tx-px,dz=tz-pz;
 const dist=Math.round(Math.hypot(dx,dz));
 // World -Z is North, +X is East.
 const deg=((Math.atan2(dx,-dz)*180/Math.PI)+360)%360;
 const dir=COMPASS[Math.round(deg/45)%8];
 return dir+' · '+dist+'m';
}

function mapTitle(id){
 if(id===2)return 'MERIDIAN';
 if(id===4)return 'RIPTIDE';
 if(id===5)return 'CAPSIZE';
 return (communityMap(id)?.map?.name||'MAP').toUpperCase();
}

export function formatDelta(ms){
 const cs=Math.round(Math.abs(ms)/10);
 return (cs===0?'':ms<0?'-':'+')+(cs/100).toFixed(2)+'s';
}

function alone(s){
 if(s.company!==0||!s.admitted||!speedrunFor(room.name))return false;
 // A visitor can arrive between seat scans. Never clear their round.
 for(const other of having('suit'))if(other.player!==me)return false;
 return true;
}

function restart(s,r,now){
 if(r.joinUntil>now||s.pendingReset)return;
 // Rebuild from the round marker without leaving the loaded game. Keep
 // the fresh-room path for shared links and failed reset acknowledgements.
 if(!r.retry&&alone(s)){
  let tick=Math.ceil(time.now*60)+1;
  for(const {a} of s.delivery.out.values())tick=Math.max(tick,a.tick);
  askReset(s,tick/60,now,strike=>spawn({strike}));
  r.resetting=true;
  return;
 }
 const until=r.joinUntil=now+8000;
 const failed=()=>{if(r.joinUntil===until){r.joinUntil=0;r.retry=true;}};
 try{
  const next=speedrunDestination(r.game);
  if(!next){failed();return;}
  const result=room.join(next);
  if(result===false)failed();
  else if(result?.then)result.then(ok=>{if(ok===false)failed();},failed);
 }catch{failed();}
}

// Spawn delivers the physical KeyR edge as walk.replay. Consume it before
// the replay / vehicle handlers, leaving chat, editors and film controls alone.
export function speedrunInput(s,raw){
 if(!s.speedrun||!s.opted||s.zombies||s.lesson||!roundMap(s.game)||s.lobby||s.playing||
    s.bindingOpen||s.wantBindings||s.help||s.armory||s.openShop||s.padPanel||s.odMenu||s.scout)return false;
 const current=run&&run.game===s.game&&run.roomName===room.name&&run.resetTick===s.resetTick;
 // The HUD handles its own presses after walk. Don't also fire a weapon
 // into the old room on the click or during the handoff.
 if(!raw.replay?.pressed)return !!(s.speedrunComplete||s.pendingReset||current&&
  (run.joinUntil&&run.joinUntil>Date.now()||ui?.active&&ui.restartBtn.press?.pressed));
 if(s.chatOpen||s.chatting||s.typing||s.menuInput)return true;
 if(current&&s.ready&&!s.loading&&!s.syncing&&!s.entering&&!s.pendingReset)restart(s,run,Date.now());
 return true;
}

let ui=null;
function createUI(){
 // Top-center live Speedrun HUD bar
 const timerIcon=box();
 const clock=label('READY — FIRE TO START');
 const paceTag=label('PB PACE'),delta=label(''),pace=box(hide,[paceTag,delta]);
 const pbBadge=label(''),wrBadge=label(''),records=box(hide,[pbBadge,wrBadge]);
 const restartKey=label('R'),restartText=label('Restart');
 const restartBtn=button([restartKey,restartText]);
 const topRow=box(hide,[timerIcon,clock,pace,records,restartBtn]);

 const fill=box();
 const track=box(hide,[fill]);
 const pctLabel=label('0% DEMOLISHED');
 const medalLabel=label('');
 const ghostLabel=label('');
 const countLabel=label('0 / 0 BUILDINGS');
 const statsRow=box(hide,[pctLabel,medalLabel,countLabel]);
 const bar=box(hide,[topRow,track,statsRow,ghostLabel]);

 const hintText=label('');
 const hintPill=box(hide,[hintText]);
 const splitRows=Array.from({length:3},()=>{
  const check=box(),name=label(''),stamp=label('');
  return {node:box(hide,[check,name,stamp]),check,name,stamp};
 });
 const stack=box(hide,[bar,...splitRows.map(row=>row.node),hintPill]);

 // Finish Overlay (RUN COMPLETE + Global Top 10 Leaderboard)
 const ovTag=label('SOLO SPEEDRUN');
 const ovTitle=label('RUN COMPLETE!');
 const ovMap=label('MERIDIAN');
 const ovTime=label('00:00.00');
 const ovMedal=label(''),ovBadge=label(''),ovDelta=label('');
 const ovBoardTitle=label('GLOBAL TOP 10');
 const ovBoardStatus=label('Saving time…');
 const ovRows=[];
 for(let i=0;i<10;i++){
  const rRank=label('');
  const rName=label('');
  const rTime=label('');
  const rNode=box(hide,[rRank,rName,rTime]);
  ovRows.push({node:rNode,rank:rRank,name:rName,time:rTime});
 }
 const ovTable=box(hide,[ovBoardStatus,...ovRows.map(r=>r.node)]);
 const playAgainText=label('Play Again',sans(15,900,ink)+'pointer-events:none;');
 const playAgainBtn=button([playAgainText]);
 const menuBtn=button([label('Main Menu',sans(15,800,paper)+'pointer-events:none;')]);
 const ovActions=box(hide,[playAgainBtn,menuBtn]);
 const ovCard=spawn({style:hide,scroll:{},children:[ovTag,ovTitle,ovMap,ovTime,ovMedal,ovDelta,ovBadge,ovActions,ovBoardTitle,ovTable]});
 const overlay=spawn({style:hide,press:{},children:[ovCard]});

 const root=box(hide,[stack,overlay]);
 return {
  root,stack,bar,topRow,timerIcon,clock,pace,paceTag,delta,records,pbBadge,wrBadge,
  restartBtn,restartKey,restartText,track,fill,statsRow,pctLabel,medalLabel,ghostLabel,countLabel,splitRows,
  hintPill,hintText,
  overlay,ovCard,ovTag,ovTitle,ovMap,ovTime,ovMedal,ovDelta,ovBadge,ovBoardTitle,ovBoardStatus,ovTable,ovRows,ovActions,playAgainBtn,playAgainText,menuBtn,
  active:false,overlayOpen:false,lastLayout:''
 };
}

let run=null;
// Keep listening for a late score without blocking the next attempt.
const finishing=new Set();
const saveWait=8000,lateReplyLimit=30000;
function updateRecords(r,res){
 if(res.pb&&(!r.pb||res.pb<r.pb))r.pb=res.pb;
 if(res.wr&&(!r.wr||res.wr<r.wr))r.wr=res.wr;
 r.boardVersion++;
}
function resetRun(roomName,game,resetTick,lastShot,player){
 const same=run?.game===game&&run.roomName===roomName;
 run={
  roomName,game,resetTick,player,
  initialShot:lastShot,
  phase:'ready', // 'ready' | 'running' | 'complete'
  startWall:0,
  finalMs:0,
  pb:same&&run.player===player?run.pb:0,wr:same?run.wr:0,
  prevPb:0,
  rank:0,
  rows:[],
  boardLoaded:false,
  boardError:'',
  boardReq:topSpeedruns(game,player),
  joinUntil:0,
  seen:new Set(),pending:[],toasts:[],nextCue:0,
  ghost:null,ghostInfo:null,
  boardVersion:0,
  renderedBoardVersion:-1
 };
 const cur=run;
 cur.ghost=loadGhost(game,g=>{if(run===cur)cur.ghost=g;});
}

// The local recording can beat the server reply across a quick restart.
// Never call a slower recording the PB after a faster board result arrives.
function personalBest(r){
 const local=r.ghost?.timeMs;
 return local&&(!r.pb||local<r.pb)?local:r.pb;
}

function hideAll(){
 if(!ui||!ui.active)return;
 dress(ui.root,hide);
 dress(ui.overlay,hide);
 ui.active=false;
 ui.overlayOpen=false;
 ui.lastLayout='';
}

function styleHud(u,small,phone,complete,deck){
 const [x,y,w,h]=canvas.safeArea;
 const edge=Math.max(0,menuRail()-(canvas.width-x-w));
 const key=[x,y,w,h,edge,small,phone,pad.active,complete,deck].join('/');
 if(u.lastLayout===key)return;
 u.lastLayout=key;
 const compact=small||h<490;
 // Leave the top-right Menu reachable even in portrait with a notch.
 const reserve=pad.active?8:edge+(phone?small?100:124:small?122:164);
 const inset=deck&&w>=560?(phone?216:248):12;
 const width=Math.min(462,w-reserve-inset);
 // Reserve room for the signed PB pace as it grows to three digits.
 const narrow=width<440,tiny=width<270;
 const statSize=phone?(width<260?11:12):tiny?9:narrow?10:12;
 const recordSize=phone||!narrow?11:10;
 const left=Math.max(x+inset,Math.min(x+(w-width)/2,x+w-reserve-width));
 const top=y+(compact?6:10);
 dress(u.root,abs+'inset:0;z-index:'+(complete?4700:42)+';');
 dress(u.stack,abs+'display:flex;flex-direction:column;align-items:center;gap:5px;z-index:4801;top:'+top+'px;left:'+(complete?x+w/2:left+width/2)+'px;transform:translateX(-50%);width:'+(complete?Math.min(450,w-16):width)+'px;');
 dress(u.bar,complete?hide:'width:100%;background:linear-gradient(145deg,#131c27f5,#090e15f5);border:1px solid #ffffff30;border-bottom:2px solid '+accent+';border-radius:7px;padding:'+(narrow||h<380?'5px 8px':'8px 12px')+';box-shadow:0 5px 20px #0008;display:flex;flex-direction:column;gap:'+(compact?4:6)+'px;');
 dress(u.topRow,flex+'flex-wrap:wrap;column-gap:'+(tiny?5:narrow?7:11)+'px;row-gap:3px;');
 dress(u.timerIcon,tiny?hide:icon('timer',narrow?16:21,1));
 dress(u.paceTag,mono(tiny?8:9,750,muted)+'letter-spacing:.7px;');
 dress(u.records,flex+(narrow?'order:5;width:100%;justify-content:space-between;':'flex-direction:column;align-items:flex-start;gap:2px;border-left:1px solid #ffffff32;padding-left:10px;'));
 dress(u.pbBadge,mono(recordSize,750,'#e0eaf3'));
 dress(u.wrBadge,mono(recordSize,800,gold));
 dress(u.restartBtn,press+center+'gap:5px;flex:none;height:'+(phone?44:31)+'px;min-width:'+(phone?44:32)+'px;padding:0 '+(tiny?5:8)+'px;border-radius:4px;background:#ffffff12;border:1px solid #ffffff38;&:hover{background:#ff623d55;border-color:'+accent+';}&:active{transform:translateY(1px);}');
 dress(u.restartKey,phone||pad.active?hide:mono(11,800,paper)+'pointer-events:none;border:1px solid #ffffff70;border-bottom-width:2px;border-radius:3px;padding:1px 4px;');
 dress(u.restartText,tiny&&!phone&&!pad.active?hide:sans(tiny&&!phone?10:12,800)+'pointer-events:none;');
 dress(u.track,'width:100%;height:'+(compact?4:6)+'px;background:#ffffff20;border-radius:4px;overflow:hidden;');
 dress(u.statsRow,flex+'flex-wrap:wrap;justify-content:space-between;gap:4px;');
 dress(u.pctLabel,mono(statSize,800,gold));
 dress(u.countLabel,mono(statSize,700,'#d7e0ea'));
 dress(u.hintText,sans(compact?11:12,700,'#fff3d6')+'text-align:center;');
 u.narrow=narrow;u.tiny=tiny;u.detailSize=tiny&&!phone?9:recordSize;u.stackMedal=width<(statSize===12?400:365);
 // Long building names can wrap to four lines on a narrow portrait HUD.
 // Keep the reticle visible even with the extra PB ghost line.
 u.maxToasts=h<380?1:h<460?2:3;
 if(!complete){
  if(width<200||tiny&&h<600)u.maxToasts=1;
  else if(tiny&&h<720||narrow&&h<540)u.maxToasts=Math.min(2,u.maxToasts);
 }
 u.overlayOpen=false;
 if(!complete)dress(u.overlay,hide);
}

function collectSplits(r,demo,elapsed){
 if(!demo?.splits||demo.splits===r.lastSplits)return;
 r.lastSplits=demo.splits;
 for(const b of demo.splits){
  if(r.seen.has(b.id))continue;
  r.seen.add(b.id);
  r.pending.push({name:b.name.toUpperCase(),time:formatTime(clockMs(r.game,elapsed))});
 }
}

// Keep the crossing time even when several buildings come down together.
// A small rolling stack lets each chime land without stacking audio peaks.
function showSplits(u,r,s,now,cue){
 const slots=r.toasts;
 if(r.pending.length&&now>=r.nextCue){
  const item=r.pending.shift();
  item.at=now;
  slots.push(item);
  r.nextCue=now+(r.pending.length>3?230:410);
  if(s.sound!==0&&s.sound!==false&&!s.syncing&&!s.loading)cue?.();
 }
 while(slots.length&&(slots.length>u.maxToasts||now-slots[0].at>=2100))slots.shift();
 for(let i=0;i<u.splitRows.length;i++){
  const row=u.splitRows[i],item=slots[i];
  if(!item){dress(row.node,hide);continue;}
  const age=now-item.at,still=me?.reduceMotion;
  const k=still?1:Math.max(0,Math.min(1,.5+age/200,(2100-age)/280));
  dress(row.node,flex+'width:max-content;max-width:100%;gap:6px;padding:5px 9px;border-radius:4px;border-left:3px solid '+emerald+';background:linear-gradient(105deg,#0c3029fa,#09121bf5);box-shadow:0 4px 12px #0007;opacity:'+k.toFixed(2)+';transform:translateY('+Math.round((1-k)*-5)+'px);');
  dress(row.check,u.tiny?hide:icon('check',14,0));
  dress(row.name,sans(u.narrow?10:12,900)+'min-width:0;text-align:center;overflow-wrap:anywhere;');
  dress(row.stamp,mono(u.narrow?11:13,850,emerald)+'flex:none;');
  write(row.name,item.name+' CLEARED');
  write(row.stamp,'· '+item.time);
 }
}

function placeOverlay(u,r){
 const [x,y,w,h]=canvas.safeArea;
 const rows=Math.min(u.maxToasts,r.toasts.length+r.pending.length);
 const head=y+12+rows*(w<370||r.game===101?45:33);
 dress(u.overlay,'position:absolute;inset:0;z-index:4800;pointer-events:auto;background:#05080dc8;'+center+'padding:'+head+'px '+(canvas.width-x-w+10)+'px '+(canvas.height-y-h+10)+'px '+(x+10)+'px;');
}

function renderOverlay(u,r,small){
 const short=canvas.safeArea[3]<500;
 dress(u.ovCard,'width:min(100%,460px);max-height:100%;overflow-y:auto;background:linear-gradient(165deg,#131b26fa,#0a0f17fc);border:1px solid #ffffff33;border-top:3px solid '+accent+';border-radius:9px;padding:'+(short?'10px 14px':small?'16px 14px':'22px 24px')+';box-shadow:0 16px 48px #000c;display:flex;flex-direction:column;align-items:center;gap:'+(short?5:small?8:10)+'px;');
 dress(u.ovTag,short?hide:mono(11,800,accent)+'letter-spacing:2.5px;');
 dress(u.ovTitle,sans(short?20:small?24:30,900,paper)+'letter-spacing:-.03em;text-align:center;');
 dress(u.ovMap,mono(12,700,'#9fb2c7')+'letter-spacing:2px;margin-top:-4px;');
 dress(u.ovTime,mono(short?30:small?38:48,900,gold)+'letter-spacing:-1px;text-shadow:0 2px 18px #ffbf5844;margin:2px 0;');
 write(u.ovMap,mapTitle(r.game));
 const finish=clockMs(r.game,r.finalMs);
 write(u.ovTime,formatTime(finish));
 const earned=medalFor(r.game,r.finalMs);
 write(u.ovMedal,earned.tier?'★  '+earned.label+' MEDAL':'');
 dress(u.ovMedal,earned.tier?mono(12,900,earned.color)+'letter-spacing:1.6px;background:'+earned.color+'1e;border:1px solid '+earned.color+'66;border-radius:4px;padding:3px 10px;':hide);
 const pb=r.boardLoaded?r.prevPb:personalBest(r);
 const diff=finish-clockMs(r.game,pb);
 const gap=!diff&&r.finalMs!==pb?(r.finalMs<pb?'-':'+')+'<0.01s':formatDelta(diff);
 const result=(pb?gap+' vs PB':'')+(pb&&r.wr?'   ·   ':'')+(r.wr?'WR '+recordTime(r.wr,r.game):'');
 write(u.ovDelta,result);
 dress(u.ovDelta,result?mono(small?11:13,800,pb?deltaColor(diff):gold)+'white-space:pre;':hide);

 let badge='';
 let badgeBg='#ffffff16',badgeColor='#e2ebf5';
 if(r.boardLoaded){
  const isNewPb=!r.prevPb||r.finalMs<r.prevPb;
  if(r.rank===1&&isNewPb){
   badge='★  NEW WORLD RECORD!';badgeBg='#ff623d33';badgeColor='#ff9b7a';
  }else if(isNewPb){
   badge='★  NEW PERSONAL BEST!  ·  RANK #'+r.rank;badgeBg='#ffbf582c';badgeColor=gold;
  }else if(r.rank>0){
   badge='GLOBAL RANK #'+r.rank+(r.pb?'  ·  PB '+recordTime(r.pb,r.game):'');
  }
 }else if(r.boardError==='timeout'){
  badge='LOCAL RUN  ·  SAVE UNCONFIRMED';
 }else if(r.boardError){
  badge='LOCAL RUN  ·  LEADERBOARD OFFLINE';
 }else{
  badge='SAVING TO GLOBAL LEADERBOARD…';
 }
 write(u.ovBadge,badge);
 dress(u.ovBadge,badge?mono(11,800,badgeColor)+'white-space:normal;text-align:center;background:'+badgeBg+';border:1px solid '+badgeColor+'55;border-radius:4px;padding:4px 10px;letter-spacing:.6px;':hide);

 write(u.ovBoardTitle,r.boardError&&r.rows.length?'GLOBAL TOP 10 · LAST LOADED':'GLOBAL TOP 10');
 dress(u.ovBoardTitle,mono(11,800,'#9fb2c7')+'letter-spacing:2px;align-self:flex-start;margin-top:4px;');
 dress(u.ovTable,'flex:none;width:100%;display:flex;flex-direction:column;gap:3px;background:#060a10aa;border:1px solid #ffffff1a;border-radius:6px;padding:8px;');

 if(!r.boardLoaded&&!r.boardError){
  write(u.ovBoardStatus,'Loading global rankings…');
  dress(u.ovBoardStatus,mono(12,600,'#8ea1b5')+'text-align:center;padding:12px 0;');
  for(const row of u.ovRows)dress(row.node,hide);
 }else if(!r.rows.length){
  write(u.ovBoardStatus,r.boardError?'Could not reach leaderboard.':'Be the first on the board!');
  dress(u.ovBoardStatus,mono(12,600,'#8ea1b5')+'text-align:center;padding:10px 0;');
  for(const row of u.ovRows)dress(row.node,hide);
 }else{
  dress(u.ovBoardStatus,hide);
  for(let i=0;i<10;i++){
   const item=r.rows[i],row=u.ovRows[i];
   if(!item){dress(row.node,hide);continue;}
   const mine=!!r.boardPlayer&&item.player===r.boardPlayer;
   dress(row.node,flex+'justify-content:space-between;gap:8px;padding:5px 8px;border-radius:4px;background:'+(mine?'#ff623d2e':i===0?'#ffbf581a':i%2?'#ffffff06':'transparent')+';border:1px solid '+(mine?'#ff623d88':'transparent')+';');
   write(row.rank,'#'+(i+1));
   dress(row.rank,mono(12,800,i===0?gold:i===1?'#dce6f2':i===2?'#e3a978':'#8093a8')+'width:28px;flex:none;');
   write(row.name,String(item.name||'Player'));
   dress(row.name,sans(13,mine?800:650,mine?paper:'#e0e7ef')+'flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;');
   write(row.time,recordTime(item.time_ms,r.game));
   dress(row.time,mono(13,800,mine?gold:paper)+'flex:none;');
  }
 }

 dress(u.ovActions,flex+'flex:none;gap:10px;width:100%;margin-top:4px;');
 dress(u.playAgainBtn,press+center+'flex:1;height:44px;border-radius:5px;background:linear-gradient(112deg,#ffbf58,#ff8440);border:1px solid #ffd894;box-shadow:0 4px 14px #0006;&:hover{filter:brightness(1.1);}&:active{transform:translateY(1px);}');
 dress(u.menuBtn,press+center+'flex:1;height:44px;border-radius:5px;background:#1a2635;border:1px solid #ffffff40;&:hover{background:#29394d;}&:active{transform:translateY(1px);}');
}

const deltaColor=ms=>Math.abs(ms)<5?paper:ms<0?emerald:gold;
export const recordTime=(ms,map)=>ms>0?formatTime(clockMs(map,ms)):'--:--.--';
function renderLive(u,r,s,demo,elapsed){
 const {narrow,tiny}=u,ready=r.phase==='ready';
 const pb=personalBest(r),pace=!ready&&pb>0;
 const shown=ready?0:clockMs(r.game,elapsed);
 write(u.clock,ready?'FIRE TO START':formatTime(shown));
 dress(u.clock,(ready?mono(tiny?11:narrow?13:15,800,gold):mono(tiny?16:narrow?19:24,900,paper))+'letter-spacing:-.4px;flex:1;');
 dress(u.pace,pace?'display:flex;flex-direction:column;align-items:flex-end;':hide);
 if(pace){
  const diff=shown-clockMs(r.game,pb)*goalProgress(demo);
  write(u.delta,formatDelta(diff));
  dress(u.delta,mono(tiny?11:narrow?13:15,900,deltaColor(diff)));
 }
 write(u.pbBadge,'PB '+recordTime(pb,r.game));
 write(u.wrBadge,'WR '+recordTime(r.wr,r.game));
 write(u.restartText,r.joinUntil?'…':r.retry?'Retry':'Restart');

 const percent=Math.min(100,(demo?.pct||0)*100),pct=Math.round(percent);
 const ship=demo?.kind==='ship'||s.game===5;
 const cleared=demo?.cleared||0,total=demo?.total||0;
 dress(u.fill,'height:100%;width:'+percent.toFixed(2)+'%;background:linear-gradient(90deg,'+accent+','+gold+');'+(ready?'':'transition:width 120ms linear;'));
 write(u.pctLabel,(pct===0&&percent>0?'<1':pct)+'% '+(ship?'FLOODED':'DEMOLISHED'));
 const liveMedal=!ready?medalFor(r.game,elapsed):null;
 // Subtract exactly what the player sees from the inclusive target.
 const medalText=liveMedal?.tier?liveMedal.label+' · '+formatTime(liveMedal.nextMs-shown):'';
 write(u.medalLabel,medalText);
 dress(u.medalLabel,medalText?mono(u.detailSize,900,liveMedal.color)+'letter-spacing:.5px;'+(u.stackMedal?'order:1;width:100%;text-align:center;':''):hide);
 const gText=!ready&&r.ghostInfo?r.ghostInfo.label:'';
 write(u.ghostLabel,gText);
 dress(u.ghostLabel,gText?mono(u.detailSize,800,r.ghostInfo.deltaMeters>=0?emerald:gold)+'text-align:center;':hide);
 // The Big One also shows roofs down. A structural clear can register
 // well before the roof lands, so distinguish these two counters.
 write(u.countLabel,cleared+' / '+total+' '+(ship?'COMPARTMENTS':s.status?.block?'CLEARED':'BUILDINGS'));
 let hint='';
 if(!ready&&demo?.remaining?.length>0&&demo.remaining.length<=2){
  const pos=s.speedrunRunner?.at;
  hint='REMAINING: '+demo.remaining.map(b=>b.name+(pos?' ('+compassHint(pos.x,pos.z,b.x,b.z)+')':'')).join('  ·  ');
 }else if(!ready&&ship&&pct<5&&!s.odRide&&!pad.active){
  hint='Breach the hull below the waterline or trigger Sink!';
 }
 write(u.hintText,hint);
 dress(u.hintPill,hint?center+'max-width:100%;background:#101722e8;border:1px solid #ffbf5866;border-radius:5px;padding:4px 11px;box-shadow:0 4px 14px #0007;':hide);
}

export function speedrunHud(s,ready,phone,small,cue){
 const roomName=typeof room!=='undefined'&&room.name||'';
 if(!s.speedrun||!s.opted||s.zombies||s.lesson||!roundMap(s.game)){
  s.speedrunComplete=false;
  finishing.clear();
  run=null;
  hideAll();
  return;
 }
 const now=Date.now();
 const identity=typeof me!=='undefined'&&me?.name||s.owner;
 if(!run||run.roomName!==roomName||run.game!==s.game||run.resetTick!==s.resetTick){
  if(run?.resetting&&run.roomName===roomName&&run.resetTick!==s.resetTick){
   s.nukeSpent=false;s.notice='';s.until=0;
  }
  resetRun(roomName,s.game,s.resetTick,s.lastShot,speedrunPlayer(s).id);
  run.identity=identity;
  s.speedrunComplete=false;
 }
 const r=run;
 // A room may be ready before Spawn supplies the player's id or name.
 // Replace the provisional lookup without resetting a running clock.
 if(identity&&identity!==r.identity&&r.phase!=='complete'){
  r.identity=identity;
  const {id}=speedrunPlayer(s);
  if(id!==r.player){
   r.player=id;r.pb=0;
   r.boardReq=topSpeedruns(r.game,id);
  }
 }
 if(r.resetting&&!s.pendingReset){r.resetting=false;r.retry=true;}
 if(r.joinUntil&&r.joinUntil<=now){r.joinUntil=0;r.retry=true;}

 // A slow initial read must never replace a newer save response.
 if(r.boardReq){
  const res=pollSpeedrunJob(r.boardReq);
  if(res){
   r.boardReq=null;
   if(res.ok&&!r.boardLoaded){
    updateRecords(r,res);
    r.rows=res.rows;
   }
  }
 }
 for(const previous of finishing){
  if(previous.roomName!==roomName||previous.game!==r.game||previous.player!==r.player){
   finishing.delete(previous);continue;
  }
  // Board entries use the ledger's encoded player key. Read it from
  // our own job before polling consumes the response.
  if(previous===r&&!r.boardPlayer){
   for(const {speedrunSave:q} of having('speedrunSave')){
    if(q.ask===r.saveReq.ask&&q.map===r.game){r.boardPlayer=q.player;break;}
   }
  }
  const res=pollSpeedrunJob(previous.saveReq);
  const age=now-previous.savedAt;
  if(res||previous!==r&&age>=lateReplyLimit)finishing.delete(previous);
  // A lost save reply must not strand the finish screen or cost a PB
  // replay. Keep polling the original job, never submit a second score.
  if(!res){
   if(previous.boardError||previous===r&&age<saveWait)continue;
   previous.boardError='timeout';
   previous.boardVersion++;
  }
  const saved=saveGhost(r.game,previous,previous.finalMs,res?.ok?res.prevPb:previous.pb);
  if(previous!==r){
   if(saved)r.ghost=loadGhost(r.game);
   if(res?.ok)updateRecords(r,res);
   continue;
  }
  if(!res)continue;
  r.boardLoaded=res.ok;
  r.boardError=res.ok?'':(res.error||'error');
  if(res.ok){
   r.pb=res.pb||r.finalMs;
   r.wr=res.wr;
   r.prevPb=res.prevPb;
   r.rank=res.rank;
   r.rows=res.rows;
  }
  r.boardVersion++;
 }

 const demo=s.status?.demolition,stats=s.liveStats||s.stats;
 const live=ready&&!s.lobby&&!s.loading&&!s.syncing&&!s.playing&&!s.pendingReset;
 if(r.phase==='ready'&&live){
  const fired=s.lastShot>=0&&s.lastShot!==r.initialShot;
  // All maps with road traffic post an automatic startup (tool 20).
  const traffic=s.status?.road?.started?1:0;
  const damaged=stats?.removed>0||stats?.fallen>0||stats?.events>traffic||demo?.pct>0;
  const ship=s.game===5&&s.status?.ship;
  if(fired||damaged||ship&&(ship.flood>0||ship.sinking||ship.leaks>0)){
   r.phase='running';r.startWall=now;
  }
 }
 const elapsed=Math.max(0,now-r.startWall);
 if(r.phase==='running'&&live&&!r.joinUntil){
  const runner=s.speedrunRunner,pos=runner?.at;
  if(pos)recordGhostSample(r,elapsed,pos.x,pos.y,pos.z,runner.rotation?.y??0);
  r.ghostInfo=r.ghost&&r.ghost.timeMs===personalBest(r)&&pos?ghostDelta(pos,sampleGhost(r.ghost,elapsed)):null;
  collectSplits(r,demo,elapsed);
  if(demo?.complete){
   r.phase='complete';r.finalMs=Math.max(10,elapsed);
   s.speedrunComplete=true;
   const {id,name}=speedrunPlayer(s);
   r.saveReq=recordSpeedrun(s.game,id,name,r.finalMs);
   r.savedAt=now;finishing.add(r);
   r.boardVersion++;
  }
 }

 const complete=r.phase==='complete';
 if(!live||s.help||s.bindingOpen||s.armory||s.padPanel||s.openShop||s.odMenu||s.scout||s.hidden&&!complete){
  hideAll();return;
 }
 if(!ui)ui=createUI();
 const u=ui;
 u.active=true;
 styleHud(u,small,phone,complete,s.game===5&&!!(s.odRide||pad.active));
 if(complete){
  if(u.overlayOpen&&!r.joinUntil){
   if(u.playAgainBtn.press?.pressed||pad.active&&pad.A.pressed)restart(s,r,now);
   else if(u.menuBtn.press?.pressed||pad.active&&pad.B.pressed){
    s.speedrunComplete=false;leaveMatch(s);hideAll();return;
   }
  }
  write(u.playAgainText,r.joinUntil?'Restarting…':r.retry?'Retry':phone||pad.active?'Play Again':'R  ·  Play Again');
  dress(u.hintPill,hide);
  if(!u.overlayOpen||r.renderedBoardVersion!==r.boardVersion){
   u.overlayOpen=true;
   r.renderedBoardVersion=r.boardVersion;
   renderOverlay(u,r,small);
  }
 }else{
  if(u.restartBtn.press?.pressed)restart(s,r,now);
  renderLive(u,r,s,demo,elapsed);
 }
 showSplits(u,r,s,now,cue);
 if(complete)placeOverlay(u,r);
}
