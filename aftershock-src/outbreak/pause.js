// Last Ride Out 2 bwmenu.js soloPause() and action(), adapted to the
// Aftershock room, current player list and controller button conventions.
import {landing,modeFor,zombieName} from '../games/entry.js';
import {commas} from '../games/rounds.js';
import {glyph,pad} from '../games/pad.js';
import {write} from '../games/kept.js';
import {shortName} from './teamSignals.js';
import {weapon} from './combat/arsenal.js';
import {menuGuide} from './menuGuide.js';
import {badgeSummary} from './relay.js';

// The first room name can be empty. Only crew and match rooms confirm
// co-op, even when their roster hasn't arrived yet.
export function survivalMode(name){
 return landing(name)?'solo':modeFor(name);
}

let page=null;
export function closePause(s){
 if(page){
  page.dispose();page=null;
  // Results also use leaveZ. Only clear presses owned by this sheet.
  if(s.touch)s.touch.stayZ=s.touch.leaveZ=false;
 }
 if(s.zGuide)s.zGuide=false;
 if(s.touch?.readZ)s.touch.readZ='';
}
// The guide is a child of pause. Back closes only the top layer, even if
// it is also the room's leave button or the team lost on this frame.
export function guideInput(s,raw,a){
 if(!s.zExit&&!s.zGuide)return false;
 const touch=s.touch,reading=s.zGuide,action=touch.readZ;
 if(action)touch.readZ='';
 // Use the chart's wheel fence. Momentum from reading the guide must
 // not switch weapons on the first walking step after Resume.
 if(typeof pointer!=='undefined'&&pointer.wheel)s.zWheelEnd=time.now+.12;
 if(!s.zExit||s.pendingReset){
  closePause(s);
  return !!reading;
 }
 const toggle=raw?.controls?.pressed||s.zPad&&pad.Y?.pressed;
 const resume=raw?.pause?.pressed||a.info?.pressed||s.zPad&&(pad.Start?.pressed||pad.A?.pressed);
 if(reading){
  touch.stayZ=touch.leaveZ=false;
  if(action==='close'||toggle||resume||a.stunts?.pressed||a.jump?.pressed||s.zPad&&pad.B?.pressed)s.zGuide=false;
  return true;
 }
 if(action==='guide'||toggle){
  touch.stayZ=touch.leaveZ=false;s.zGuide=true;return true;
 }
 // Two devices can deliver opposite edges on the same walking step.
 // Never let a simultaneous confirmation or cancel leave the room.
 if((resume||touch.stayZ)&&(touch.leaveZ||s.zPad&&pad.B?.pressed)){
  touch.stayZ=touch.leaveZ=false;return true;
 }
 return false;
}
function button(label,main,phone,height,compact){
 const w=canvas.width;
 let style="display:flex;align-items:center;justify-content:center;white-space:pre;font-size:11px;font-weight:800;letter-spacing:.12em;border-radius:2px;";
 style+=main?"border:1px solid transparent;color:#171513;background:linear-gradient(100deg,#ff8a4e,#ff703a);box-shadow:inset 0 1px #ffc99b88,0 5px 32px #ff682325;":"border:1px solid #f9eed75c;background:"+(phone?"#0a141ac9":w<=760?"#0b151bae":"#0e161b65")+";";
 style+=main?"&:hover{background:#ff9b63;transform:"+(phone?"none":"translateY(-2px)")+"}":"&:hover{background:#172022;border-color:#f4edda;box-shadow:inset 0 -3px #ff733e}";
 style+='@media (prefers-reduced-motion:no-preference){transition:.18s;&:active{transform:scale(.97)}}';
 style+='pointer-events:auto;cursor:pointer;box-sizing:border-box;height:'+height+'px;'+(compact?'letter-spacing:.05em;':'')+(main?'font-size:15px;':'');
 return spawn({style,text:label,press:{}});
}
const text=(value,style)=>spawn({text:value,style:'display:block;white-space:normal;'+style});
const box=(style,children)=>spawn({style,children});
function pauseSheet(s,mode,phone,x,y,w,h){
 const touch=phone,team=mode!=='solo',crew=mode==='crew',compact=w<470||h<440;
 const wash=touch?"linear-gradient(100deg,#071015ec,#0a1218ac 42%,#12141844)":"linear-gradient(95deg,#081218ed 0%,#071118b8 38%,#07101566 77%),linear-gradient(0deg,#050c11de,transparent 32%)";
 const margin=compact?8:Math.min(w*.061,88),available=w-2*margin;
 const width=Math.min(450,available),two=available>840&&h>350;
 const padLabel=(name,key='')=>s.zPad?glyph(name)+'    ':!phone&&key?key+'    ':'';
 const rowH=h<=330?38:Math.round(Math.max(42,Math.min(52,h*.067)));
 const resume=button(padLabel('A','Esc')+(s.syncing?'KEEP WAITING':'RESUME'),true,phone,rowH+5,compact);
 const controls=button(padLabel('Y','[,]')+'CONTROLS',false,phone,rowH,compact);
 const back=button(padLabel('B')+'MAIN MENU',false,phone,rowH,compact);
 const invite=crew?button(padLabel('X')+'INVITE FRIENDS',false,phone,rowH,compact):null;
 const screen=typeof document!=='undefined'&&document.fullscreenEnabled!==false&&document.documentElement?.requestFullscreen&&!s.zPad&&width>=320?
  button('FULLSCREEN',false,phone,rowH,compact):null;
 const activate=screen?box('display:grid;grid-template-columns:1fr 1fr;gap:7px;',[controls,screen]):controls;
 const em=Math.round(Math.min(team||s.syncing?width/9:width/5,h*.105,85));
 const heading=text(' ','display:flex;align-items:center;font-size:'+em+'px;font-weight:1000;line-height:.95;letter-spacing:-.035em;white-space:nowrap;&::before{content:"";width:.25em;height:.71em;margin-right:.24em;transform:skew(-11deg);background:linear-gradient(90deg,#ff733e 36%,transparent 36% 64%,#ff733e 64%)}');
 const summary=text(' ','font-size:'+(compact?11:13)+'px;letter-spacing:.065em;color:#d7dad6;line-height:1.3;');
 const left=box('display:grid;gap:'+(compact?6:11)+'px;grid-template-columns:minmax(0,1fr);width:'+width+'px;',
  [heading,summary,resume,...(invite?[invite]:[]),activate,back]);
 const stats=text(' ','font-size:'+(compact?12:14)+'px;font-weight:700;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere;');
 const board=box('margin-top:'+(two?0:compact?12:24)+'px;border-top:2px solid #ff8148;padding:14px 16px;background:#071115bf;box-sizing:border-box;max-width:500px;',[
  text(zombieName(s.game)+'   /   ZOMBIES','font-size:12px;letter-spacing:.16em;color:#ffa47c;margin-bottom:9px;'),stats]);
 const layout='display:'+(two?'grid;grid-template-columns:'+width+'px minmax(0,500px);gap:5vw;align-items:center;':'block;width:'+width+'px;')+
  'margin:auto '+(two?'0':'auto')+';padding:'+(compact?7:20)+'px 0;flex:none;';
 const surface=box(layout,[left,board]);
 // Use safe bounds and the same right-hand rail as the rest of the HUD.
 const frame=spawn({style:'position:absolute;left:'+(x+margin)+'px;top:'+y+'px;width:'+available+'px;height:'+h+'px;display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto;',scroll:{},children:[surface]});
 const root=box('position:absolute;inset:0;z-index:3511;pointer-events:auto;font:700 14px/1.32 Arial,Helvetica,sans-serif;background:'+wash+';color:#f4edda;text-align:left;', [frame]);
 let screenUntil=0,disposed=false,tap=null,lastPlayer,lastFrame=-1,lastPaused,lastPhase;
 // Like touchPin, commit a selection on release. Scrolling the score
 // sheet, dragging away or changing layers cancels the original press.
 function selection(){
  const key=resume.press.pressed?resume:controls.press.pressed?controls:back.press.pressed?back:null;
  if(key){
   if(key.press.released===undefined)return key;
   tap={key,x:pointer.x,y:pointer.y,scroll:frame.scroll.y};
  }
  if(!tap)return;
  const held=tap.key;
  if(Math.abs(frame.scroll.y-tap.scroll)>5||(pointer.x-tap.x)**2+(pointer.y-tap.y)**2>144)tap=null;
  else if(held.press.released){tap=null;return held;}
 }
 function refused(){
  if(disposed)return;
  write(screen,'FULLSCREEN BLOCKED');screenUntil=time.now+2.5;
 }
 return {
  refresh(s,q,p,paused){
   const finished=!s.syncing&&q?.phase==='lost';
   // Never remount or reorder buttons on a terminal snapshot. A pointer
   // or thumb may be halfway through pressing Back when it arrives.
   write(resume,padLabel('A','Esc')+(finished?'VIEW RESULTS':s.syncing?'KEEP WAITING':'RESUME'));
   write(heading,s.syncing?'SYNCING':finished?q.victory?'VICTORY':'GAME OVER':paused?'PAUSED':team?'ROOM STILL LIVE':'JOINING');
   const wave='WAVE '+(q?.wave||1);
   write(summary,s.syncing?'Waiting for the map to catch up.':finished?wave+'   ·   Match finished.':team?wave+'   ·   The wave keeps moving.':
    (s.outbreakNav?.awaitingStart?'Move or fire to start the wave.':wave+'   ·   '+commas(p?.kills||0)+(p?.kills===1?' KILL':' KILLS')+'   ·   '+commas(p?.points||0)+' PTS'));
   const rows=team?(q?.players||[]).filter(o=>!o.away&&!o.flightOwner).map(o=>(o.id===q.localId?'You':shortName(s.zTeam,o))+'   ·   '+commas(o.kills||0)+(o.kills===1?' kill':' kills')+'   ·   '+commas(o.points||0)+' pts'):
    p?.gear?[(weapon(p.gear).name||'')+'   ·   '+Math.ceil(p.hp||0)+' HP']:[];
   if(p?.oceanKills)rows.push(commas(p.oceanKills)+' overboard');
   if(p?.assists)rows.push(commas(p.assists)+' assists');
   if(!finished&&!s.syncing&&p?.gear&&p.hp>0&&!p.away){
    const badges=badgeSummary(q,p,s.outbreakNav);
    if(badges)rows.push(badges);
   }
   write(stats,rows.join('\n')||(team?'Joining the crew…':'Starting solo run…'));
  },
  step(s,q,p){
   const paused=!s.syncing&&s.outbreakNav?.soloPaused&&q?.players.length===1&&q.phase!=='lost';
   // A live crew updates more slowly than the display. A paused solo
   // writer publishes heartbeats with the same frame. Always sample input.
   if(lastPlayer!==p||lastFrame!==q?.frame||lastPaused!==paused||lastPhase!==q?.phase){
    this.refresh(s,q,p,paused);
    lastPlayer=p;lastFrame=q?.frame;lastPaused=paused;lastPhase=q?.phase;
   }
   const key=selection(),touch=s.touch;
   if(touch.stayZ||touch.leaveZ||touch.readZ||s.pendingReset)tap=null;
   else if(key===resume)touch.stayZ=true;
   else if(key===back)touch.leaveZ=true;
   else if(key===controls)touch.readZ='guide';
   else if(invite?.press.pressed)open('spawn:invite');
   else if(screen?.press.pressed){
    try{document.documentElement.requestFullscreen()?.catch?.(refused);}catch{refused();}
   }
   if(screenUntil&&time.now>=screenUntil){screenUntil=0;write(screen,'FULLSCREEN');}
   if(s.zPad&&frame.scroll.end>0&&pad.dy)frame.scroll.y=Math.max(0,Math.min(frame.scroll.end,frame.scroll.y+pad.dy*60));
  },
  offset(){return frame.scroll.y;},
  seek(value){frame.scroll.y=Math.max(0,value||0);},
  dispose(){disposed=true;try{destroy(root);}catch{}}
 };
}
export function drawPause(s,q,p,phone,edge){
 const [x,y,sw,h]=canvas.safeArea,w=Math.min(sw,canvas.width-x-edge);
 const mode=survivalMode(room.name),reading=!!s.zGuide;
 const key=[room.name,s.game,x,y,w,h,phone,s.zPad,pad.revision,s.syncing,reading].join('|');
 if(page?.key!==key){
  const same=page?.room===room.name&&page?.game===s.game;
  const offset=same?(page.reading===reading?page.offset():page.other):0;
  const other=same?(page.reading===reading?page.other:page.offset()):0;
  page?.dispose();page=null;
  if(reading){
   const inset=phone||w<500||h<440?4:24;
   const width=Math.min(1040,w-2*inset),height=Math.min(900,h-2*inset);
   const objective={
    call:!!(q?.lastCall||s.outbreakNav?.callScan?.site),solo:mode==='solo'&&!!q?.firstLight,
    team:mode!=='solo'&&!!q?.teamLight,stand:mode==='solo'&&!!q?.lastStand,line:!!p?.line
   };
   page=menuGuide({phone,pad:s.zPad,coop:mode!=='solo',ship:s.game===5,objective},
    {x:x+(w-width)*.5,y:y+(h-height)*.5,w:width,h:height});
  }else page=pauseSheet(s,mode,phone,x,y,w,h);
  if(offset)page.seek(offset);
  page.room=room.name;page.game=s.game;page.other=other;
  page.key=key;page.reading=reading;
 }
 if(!reading)page.step(s,q,p);
 else if(page.step(s.zPad?{letters:pad.Right?.pressed,scroll:pad.dy*80}:null))s.touch.readZ='close';
}
