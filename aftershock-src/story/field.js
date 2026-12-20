// DEAD AIR · the receiver, the sight and the controls. Nothing outside a
// button catches a press. In particular the mark is part of the picture.
import {dress,write} from '../games/kept.js';
import {scoreNow} from './shiftScore.js';
import {rail,thumbs} from '../games/rounds.js';
import {keyLabel} from '../games/bindings.js';
import {glyph,pad,touchLayout} from '../games/pad.js';

const ink='#0b1418',paper='#fff6dd',amber='#ffb331',mint='#77f5d0',fire='#ff633e';
const hidden='display:none;pointer-events:none;',abs='position:absolute;pointer-events:none;';
const row='display:flex;align-items:center;',center=row+'justify-content:center;';
const plate='background:linear-gradient(110deg,#081217f7,#0b171def);border:1px solid #fff6dd2b;border-radius:4px;box-shadow:0 3px 12px #0004;';
const ghost='filter:drop-shadow(0 1px 2px #050c12e6);';
const press='pointer-events:auto;cursor:pointer;user-select:none;&:hover{border-color:'+paper+';}&:active{filter:brightness(1.3);}';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const font=(size,weight=700)=>'font:'+weight+' '+size+'px/1.15 sans-serif;';
const mono=(size,weight=750)=>'font:'+weight+' '+size+'px/1.12 ui-monospace,monospace;';
const two=n=>String(n).padStart(2,'0');
const clockText=n=>Math.floor(n/60)+':'+two(n%60);
const position=(x,y)=>abs+'left:'+x+'px;top:'+y+'px;';
const square=n=>'width:'+n+'px;height:'+n+'px;';
const fixed='white-space:nowrap;flex-shrink:0;';

function box(style=hidden,children=null,text='',button=false){
 const prop={style};
 if(text)prop.text=text;
 if(children)prop.children=children;
 if(button)prop.press={};
 return spawn(prop);
}
const words=()=>box(hidden,null,' ');
const button=()=>box(hidden,null,' ',true);
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
function taps(color){
 const bars=many(3,i=>box('width:3px;height:'+([8,17,12][i])+'px;background:'+color+';'));
 return {bars,root:box(row+'gap:3px;width:15px;height:17px;flex-shrink:0;',bars)};
}
function shortcut(){
 const key=words(),label=words();
 return {key,label,root:box(hidden,[key,label])};
}
function make(){
 const emblem=taps(amber),title=words(),step=words(),goal=words(),help=words(),hint=words();
 const segments=many(12,()=>box());
 const segmentLine=box(abs+'bottom:-1px;left:-1px;right:-1px;height:3px;display:flex;gap:3px;',segments);
 const flash=words(),pace=words(),info=box(hidden,[box(row+'gap:9px;width:100%;',[emblem.root,title,step]),goal,help,hint,flash,pace,segmentLine]);
 const seconds=words(),sweep=box(),dial=box(hidden,[
  box(position(6,2)+'width:2px;height:5px;background:currentColor;'),
  box(position(6,6)+'width:4px;height:2px;background:currentColor;')]);
 const sent=taps(mint),clock=box(hidden,[dial,sent.root,seconds,sweep]),menu=button(),record=words();
 const corners=many(4,()=>box()),diamond=box(hidden,corners),needle=box(),halo=box();
 const chevron=box(),arrow=box(hidden,[chevron]);
 const label=words(),distance=words(),fill=box(),track=box(hidden,[fill]);
 const name=box(hidden,[label,distance,track]),direct=button();
 const mark=box(hidden,[halo,diamond,needle,arrow,name,direct]);
 const reelStyle='width:5px;height:5px;border-radius:50%;background:'+mint+';';
 const cassette=box(row+'justify-content:space-around;width:22px;height:15px;border:2px solid '+mint+';border-radius:3px;background:#071b1c;',[box(reelStyle),box(reelStyle)]);
 const tapeText=words(),tape=box(hidden,[cassette,tapeText]);
 const sight=box(),speaker=words(),line=words(),wave=taps(mint);
 const source=box(row+'gap:9px;flex-shrink:0;',[wave.root,speaker]);
 const radio=box(hidden,[source,line]);
 const shortcuts=many(5,shortcut),keys=box(hidden,shortcuts.map(b=>b.root));
 const buttons={fire:button(),jump:button(),hook:button(),lower:button(),fly:button(),focus:button()};
 const echo=many(3,()=>box());
 const root=box(hidden,[...echo,tape,mark,sight,info,clock,menu,record,radio,keys,...Object.values(buttons)]);
 return {root,info,title,step,goal,help,hint,pace,segments,clock,dial,sent,seconds,sweep,menu,record,echo,
  mark,direct,halo,diamond,corners,needle,arrow,chevron,name,label,distance,fill,track,tape,tapeText,
  sight,flash,speaker,wave,line,radio,keys,shortcuts,buttons,armed:{},held:{}};
}
// Spawn's side controls can grow over the lower corner during play.
// Keep the primary action and stick separate even on a 320px screen.
function thumbPlan(w,x,sw,sh,short){
 const mini=short||sw<365,d=mini?48:54,fireD=mini?66:78,gap=mini?6:8;
 const by=short?10:sh<610?12:19,edge=mini?11:16;
 const reach=by+fireD+gap+d;
 const inset=(canvas.safeArea?thumbs([[edge,reach]]):0)+edge;
 const tight=w-inset-2*(d+gap)-d<x+130;
 return {mini,d,fireD,gap,by,reach,inset,tight};
}
function glass(){
 const w=canvas.width,h=canvas.height,[x,y,sw,sh]=canvas.safeArea||[0,0,w,h];
 const phone=touchLayout()&&!pad.active,short=sh<490,small=sw<700||short;
 const side=small?11:clamp(Math.round(sw*.022),18,37),gap=small?8:12;
 const top=y+(short?8:small?12:clamp(Math.round(.033*sh),18,32)),left=x+side;
 const thumb=phone?thumbPlan(w,x,sw,sh,short):null;
 const end=Math.max(w-x-sw,rail(y,top+(thumb?.tight?160:115)))+side,bottom=h-y-sh;
 const width=w-end-left,stack=width<485,narrow=width<350;
 const menu=phone||stack?64:pad.active?Math.max(80,glyph('Start').length*9+75):105;
 const clock=stack?(narrow?71:80):small?97:116;
 const headroom=width-(stack?Math.max(menu,clock):clock+menu+gap)-gap;
 const deck=Math.min(headroom,small?340:Math.round(clamp(sw*.30,347,390)));
 return {w,h,x,y,sw,sh,phone,short,small,side,top,left,end,bottom,width,stack,narrow,gap,menu,clock,deck,thumb};
}

// Read the actual view, including recoil, roll and changes to the lens.
// Behind the player a horizontal turn is more useful than a dive.
function project(lens,point,g,top,bottom){
 if(!point||!lens?.at||!lens.rotation||!(lens.camera>0))return;
 const a=lens.at,r=lens.rotation,x=point[0]-a.x,y=point[1]-a.y,z=point[2]-a.z;
 const cy=Math.cos(r.y),sy=Math.sin(r.y),cp=Math.cos(r.x),sp=Math.sin(r.x),cr=Math.cos(r.z||0),sr=Math.sin(r.z||0);
 const side=cy*x-sy*z,front=-sy*x-cy*z,up=cp*y-sp*front,depth=cp*front+sp*y;
 const cx=g.w/2,cyScreen=g.h/2,f=cyScreen/Math.tan(lens.camera*.5);
 let u=(side*cr+up*sr)*f,v=(side*sr-up*cr)*f;
 if(front<0&&Math.abs(side)<-front*.45){u=(u<0?-1:1)*-front*.45*f;v=-y*.4*f;}
 if(depth<=0&&Math.abs(u)+Math.abs(v)<.001)u=1;
 const left=g.x+26,right=26+Math.max(g.w-g.x-g.sw,rail());
 // Use the open sky between the two instruments on wide screens.
 // Ease into the clearance near their edges to avoid a jumping bearing.
 if(v<0){
  const open=g.top+24,goalX=cx+u/Math.max(.01,depth,-v/Math.max(7,cyScreen-open));
  const room=Math.min(Math.min(cx,goalX)-g.left-g.deck,g.w-g.end-g.clock-g.gap-g.menu-Math.max(cx,goalX));
  top-=Math.max(0,top-open)*clamp((room-125)/65,0,1);
 }
 const limit=Math.max(.01,Math.abs(u)/Math.max(25,cx-(u<0?left:right)),Math.abs(v)/Math.max(7,cyScreen-(v<0?top:bottom)));
 const k=Math.max(depth,limit),py=Math.round(cyScreen+v/k);
 let px=Math.round(cx+u/k);
 // A tiny landscape display may have only a sliver above the centre.
 // Slide the edge arrow sideways, never over the actual aiming dot.
 if(depth<limit&&Math.abs(py-cyScreen)<34&&Math.abs(px-cx)<40)px=Math.round(cx+(u<0?-40:40));
 if(!Number.isFinite(px+py))return;
 return {x:px,y:py,edge:depth<limit,angle:Math.atan2(v,u)};
}

// The glass has no measuring pass. Reserve enough space for a wrapped
// line before placing world marks, without moving the camera's centre.
function extent(text,size){
 let units=0;
 for(const c of text)units+=' .,;:!ilI|’'.includes(c)?.3:'MWmw@%'.includes(c)?.91:'rftj'.includes(c)?.4:c===c.toUpperCase()?.71:.585;
 return units*size;
}
function rows(text,size,width){
 if(!text)return 0;
 let count=1,x=0;
 for(const word of text.split(' ')){
  const len=extent(word,size);
  if(x&&x+len>width){count++;x=0;}
  x+=len+size*.31;
 }
 return count;
}
function objective(h,q,g){
 const {mission:m,obj}=q,n=m.steps?.length||1,step=Math.min(n,q.step+1);
 const small=g.small,short=g.short;
 const name=q.daily?'DAILY':q.remix?'REMIX':q.side?'B'+two(m.id-64):two(m.id);
 const title=(q.shift?'CALL '+(q.leg+1)+'/3':q.study?'PRACTICE':q.assist?'ASSIST':name)+' / '+m.title.toUpperCase();
 const gap=short?3:small?4:6,padX=small?11:17,goalSize=short||g.deck<240?18:small?20:25;
 const titleSize=small?12:13,helpSize=small?14:16;
 const width=g.deck-2*padX-2;
 const numbered=title.length*titleSize*.65+80<width;
 const nameW=width-24-(numbered?54:0);
 const nameRows=Math.ceil(title.length*titleSize*.65/Math.max(1,nameW));
 dress(h.info,position(g.left,g.top)+plate+'display:flex;flex-direction:column;align-items:flex-start;gap:'+gap+'px;width:'+g.deck+'px;padding:'+(short?6:small?9:13)+'px '+padX+'px '+(short?9:small?12:16)+'px;color:'+paper+';');
 write(h.title,title);
 dress(h.title,mono(titleSize)+'flex:1;color:'+amber+';letter-spacing:.019em;');
 write(h.step,step+' / '+n);
 dress(h.step,numbered?mono(titleSize)+fixed+'color:#dce7e9;':hidden);
 write(h.goal,obj.goal);
 dress(h.goal,font(goalSize,900)+'color:'+paper+';letter-spacing:-.028em;');
 const help=q.help&&q.help!==obj.goal&&(!g.phone||q.help!==q.action)?q.help:'';
 write(h.help,help);
 dress(h.help,help?font(helpSize,700)+'color:#a9f9e0;':hidden);
 // A short-lived correction occupies the hint's space. Never stack
 // competing instructions or put another panel over the reticle.
 const hint=!q.flash&&q.hint&&q.hint!==help&&q.hint!==obj.goal?q.hint:
  !q.flash&&q.shift&&q.splitUntil>q.activeTime?q.split:'';
 const note=q.flash||hint;
 write(h.hint,hint);
 dress(h.hint,hint?font(helpSize,550)+'line-height:1.22;color:#f1f4f4;':hidden);
 write(h.flash,q.flash||'');
 dress(h.flash,q.flash?font(helpSize,800)+'line-height:1.22;color:'+amber+';':hidden);
 g.deckFoot=g.top+(short?18:small?24:32)+Math.max(17,nameRows*titleSize*1.12)+
  rows(obj.goal,goalSize,width)*goalSize*1.15+rows(help,helpSize,width)*helpSize*1.15+
  rows(note,helpSize,width)*helpSize*1.22+gap*(1+!!help+!!note);
 // On phones keep the pace inside the objective card. This gives it a
 // measured row and reserves its height for edge arrows and touch targets.
 const tally=q.shift?scoreNow(q):null;
 const wide=g.width-g.deck>=360&&!g.stack;
 g.shiftStrip=wide?tally:null;
 g.shiftColor=tally&&(tally.extra||tally.backup||tally.late)?amber:mint;
 const pace=tally&&!wide?'Par '+(tally.late?Math.ceil(tally.ds/10):Math.floor(tally.ds/10))+'/'+q.shift.par+'s · '+
  tally.shots+'/'+q.shift.clean+' shots'+(tally.backup?' · Backup':''):'';
 write(h.pace,pace);
 dress(h.pace,pace?mono(12)+'color:'+g.shiftColor+';max-width:100%;':hidden);
 if(pace)g.deckFoot+=Math.ceil(pace.length*7.4/width)*14+gap;
 for(let i=0;i<h.segments.length;i++){
  const p=Math.floor(i*Math.max(1,n/h.segments.length));
  dress(h.segments[i],i<n?'flex:1;height:3px;background:'+(p<q.step?mint:p===q.step?amber:'#ffffff50')+';':hidden);
 }
}

function timer(h,q,g){
 const duration=q.limit||q.mission.seconds||1,remaining=clamp(duration-(q.elapsed||0),0,duration);
 const aired=q.mission.id===64&&!!q.flags?.aired;
 const danger=!aired&&!!q.urgent,warm=!aired&&q.started&&remaining<=30;
 const color=aired?mint:danger?ink:warm?amber:paper;
 const size=g.stack?g.narrow?24:26:g.small?28:34;
 const height=g.stack?40:g.small?46:53;
 const right=g.stack?g.end:g.end+g.menu+g.gap;
 dress(h.clock,abs+center+plate+'top:'+g.top+'px;right:'+right+'px;width:'+g.clock+'px;height:'+height+'px;gap:8px;color:'+color+';'+(danger?'background:'+fire+';border-color:#ffb394;':''));
 dress(h.sent.root,aired?row+'gap:3px;width:15px;height:17px;flex-shrink:0;':hidden);
 dress(h.dial,g.stack||aired?hidden:'position:relative;'+square(18)+'color:'+(danger?ink:amber)+';border:2px solid currentColor;border-radius:50%;');
 dress(h.seconds,font(aired?(g.stack?16:g.small?20:23):size,aired?750:900)+'letter-spacing:-.035em;font-variant-numeric:tabular-nums;color:'+color+';');
 const tenths=Math.max(0,Math.ceil(remaining*10-1e-6));
 write(h.seconds,aired?'Sent':danger&&tenths<100?(tenths/10).toFixed(1):clockText(Math.ceil(remaining)));
 // Each section of the same night shift starts with the time still
 // in the bank. The fuse never refills in the last fifteen seconds.
 const fraction=remaining/Math.max(duration,q.shift?.seconds||0);
 dress(h.sweep,aired?hidden:position(0,height-4)+'width:'+Math.round((g.clock-2)*clamp(fraction,0,1))+'px;height:3px;background:'+(danger?ink:amber)+';');
 const key=pad.active?glyph('Start'):'Esc';
 const caption=g.phone||g.stack||key==='Menu'?'Menu':key+'   Menu';
 write(h.menu,caption);
 dress(h.menu,abs+center+plate+press+'right:'+g.end+'px;top:'+(g.top+(g.stack?height+g.gap:0))+'px;width:'+(g.stack?g.clock:g.menu)+'px;height:'+(g.phone?Math.max(48,height):height)+'px;white-space:pre;'+font(g.small?14:15,800)+'color:'+paper+';');
 if(q.shift){
  const a=g.shiftStrip;
  const text=a?'Par '+clockText(a.late?Math.ceil(a.ds/10):Math.floor(a.ds/10))+' / '+clockText(q.shift.par)+
   ' · '+a.shots+'/'+q.shift.clean+' shots · '+(a.backup?'Backup':a.extra?'Over':'Clean'):'';
  dress(h.record,a?abs+mono(13)+'top:'+(g.top+height+6)+'px;right:'+g.end+'px;white-space:pre;color:'+g.shiftColor+';background:#071116ed;padding:5px 9px;border-radius:3px;':hidden);
  write(h.record,text);return;
 }
 const replay=!aired&&!g.small&&!g.phone&&!q.assist&&(q.profile?.wins?.[q.mission.id]||q.remix||q.daily);
 const par=q.mission.par,clean=q.mission.clean;
 const record=!aired&&!g.phone&&!g.small&&!q.started?'Move or act to start the clock':replay&&par?'Par '+clockText(Math.floor(par))+(clean!=null?'   ·   '+q.shots+' / '+clean+' shots':''):'';
 dress(h.record,record?abs+mono(13)+'top:'+(g.top+height+6)+'px;right:'+g.end+'px;white-space:pre;color:'+paper+';background:#071116df;padding:5px 9px;border-radius:3px;':hidden);
 write(h.record,record);
}

// Three contacts on the pipe, at the same offsets as score.knocks.
// Draw only the sides of the wave so the word above the sight stays clear.
// The lower-motion version lights three fixed arcs, one per reply.
const knocks=[0,.213,.593];
function answer(h,q,g){
 const age=q.mission.id===56&&Number.isFinite(q.answerAt)&&q.answerAt>=0?q.activeTime-q.answerAt:-1;
 if(!(age>=0&&age<1.56)){
  if(h.answering){for(const ring of h.echo)dress(ring,hidden,true);h.answering=false;}
  return;
 }
 h.answering=true;
 const calm=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
 // A little extra travel on phones keeps the quick pair of taps distinct.
 const reach=clamp(Math.min(g.w,g.h)*.14,68,116);
 for(let i=0;i<3;i++){
  const ring=h.echo[i],t=age-knocks[i];
  if(t<0||!calm&&t>.96){dress(ring,hidden,true);continue;}
  const rise=clamp(t/.055,0,1),travel=clamp(t/.96,0,1);
  const radius=calm?29+i*10:Math.round(25+(reach-25)*(1-(1-travel)**1.5));
  const light=calm?.8*clamp((1.56-age)/.22,0,1):
   (.68+rise*.32)*(1-travel*travel)*(i===1?.88:1);
  dress(ring,abs+'left:50%;top:50%;margin:-'+radius+'px;'+square(2*radius)+
   'border-radius:50%;border:2px solid transparent;border-left-color:'+mint+';border-right-color:'+mint+';'+
   'filter:drop-shadow(0 1px 1px #062020) drop-shadow(0 0 3px #77f5d077);opacity:'+light.toFixed(2)+';',true);
 }
}

function aimed(h,q,p,g){
 const locked=!p.edge&&q.lock,accent=locked?mint:amber;
 const radius=locked?14:17,side=radius*2,c=locked?10:9;
 dress(h.mark,position(p.x,p.y)+'width:0;height:0;'+ghost,true);
 dress(h.diamond,p.edge?hidden:position(-radius,-radius)+square(side)+'transform:rotate(45deg);');
 for(let i=0;i<4;i++){
  const a=i<2?'top':'bottom',b=i%2?'right':'left';
  dress(h.corners[i],abs+a+':0;'+b+':0;'+square(c)+'border-'+a+':3px solid '+accent+';border-'+b+':3px solid '+accent+';');
 }
 dress(h.needle,locked||p.edge?hidden:position(-2,-2)+square(4)+'background:'+accent+';transform:rotate(45deg);');
 const pulse=typeof me!=='undefined'&&!me?.reduceMotion&&q.age<.48&&!p.edge;
 const phase=clamp(q.age/.48,0,1),r=radius+Math.round(16*phase);
 dress(h.halo,pulse?position(-r,-r)+square(2*r)+'border:1px solid '+accent+';transform:rotate(45deg);opacity:'+(1-phase).toFixed(2)+';':hidden);
 dress(h.arrow,p.edge?position(-15,-15)+square(30)+'border:1px solid '+amber+';border-radius:50%;background:#09161af5;':hidden,true);
 if(p.edge)dress(h.chevron,position(8,8)+square(12)+'border-top:3px solid '+amber+';border-right:3px solid '+amber+';transform:rotate('+(p.angle+.7854).toFixed(3)+'rad);',true);
 const progress=clamp(q.progress||0,0,1),meter=progress>0||q.obj.kind==='scan'||q.obj.kind==='damage';
 const coaching=!!q.centerAction&&!p.edge&&p.y>g.safeTop+27&&p.y<g.safeFloor-26;
 const sz=g.small?13:14,tag=coaching?q.centerAction:q.tag||q.obj.label||'';
 const run=q.obj.kind==='go';
 const distance=Number.isFinite(q.distance)&&(!coaching||run)?q.distance+' m':'';
 const left=g.x+8,right=g.w-8-Math.max(g.w-g.sw-g.x,rail());
 const w=Math.min(right-left,Math.ceil(extent(tag,sz)+distance.length*sz*.63+28));
 const above=p.y-55>g.safeTop,below=p.y+55<g.safeFloor;
 // Put the range on the inside of the glass when the bearing is at an
 // edge. This also leaves the central dot free on short landscape phones.
 const horizontal=!above&&!below||p.edge&&(p.x<left+28||p.x>right-28);
 let y=above?-55:29,x=clamp(p.x,left+w/2,right-w/2);
 let compact=false;
 if(horizontal){
  const sign=p.x<g.w/2?1:-1;
  const space=sign>0?right-p.x-29:p.x-left-29;
  compact=w>space&&!q.tag;
  const width=compact?Math.ceil(distance.length*sz*.63+23):w;
  x=p.x+sign*(29+Math.min(space,width)/2);y=-13;
  if(width>space&&!compact){x=clamp(p.x,left+w/2,right-w/2);y=-55;}
 }
 dress(h.name,(tag||distance)?position(Math.round(x-p.x),y)+center+'gap:7px;width:max-content;max-width:'+(right-left)+'px;transform:translateX(-50%);background:'+(coaching?accent:'#071317ed')+';border-radius:3px;padding:4px 8px '+(meter?8:4)+'px;':hidden,true);
 write(h.label,tag);
 dress(h.label,tag&&!compact?font(sz,coaching?850:700)+fixed+'color:'+(coaching?ink:paper)+';':hidden);
 write(h.distance,distance);
 dress(h.distance,distance?mono(sz)+fixed+'color:'+(coaching?ink:accent)+';':hidden);
 // A direct tap is a single trigger pull on a locked target.
 // The run marker shares the hold on the Run button. Never transfer a
 // held shot into a run or a held retreat into a detonation.
 const tap=g.phone&&!p.edge&&q.direct&&p.y>g.safeTop+22&&p.y<g.safeFloor-22;
 const touchW=Math.max(62,Math.min(190,w+8)),y0=horizontal?-23:Math.min(-23,y-4),y1=horizontal?23:Math.max(23,y+32);
 const offset=horizontal?0:Math.max(-touchW/2+20,Math.min(touchW/2-20,x-p.x));
 dress(h.direct,tap?position(Math.round(offset-touchW/2),y0)+'width:'+touchW+'px;height:'+(y1-y0)+'px;pointer-events:auto;background:transparent;':hidden,true);
 const finger=h.direct.press;
 if(tap&&h.readyStep===q.step&&!h.contact&&(finger?.pressed||finger?.held)){
  q.poked=true;g.direct=true;h.running=run?q.step:-1;
 }
 h.contact=!!(finger?.pressed||finger?.held);
 if(!h.contact)h.running=-1;
 if(run&&q.extra?.dash&&h.running===q.step-1&&finger?.held)h.running=q.step;
 if(run&&tap&&h.running===q.step&&finger?.held)g.direct=true;
 h.readyStep=tap?q.step:-1;
 dress(h.track,meter?abs+'bottom:0;left:0;width:100%;height:4px;background:#ffffff38;':hidden);
 dress(h.fill,'height:4px;width:'+Math.round(progress*100)+'%;background:'+accent+';');
 g.badgeX=x;g.badgeY=p.y+y+12;g.badgeW=compact?68:w;
}
function markers(h,s,q,g,reserve){
 const lens=s.streetLens;
 g.safeTop=Math.ceil(Math.max(g.deckFoot,g.top+(g.thumb?.tight?154:g.stack?98:55)));
 g.safeFloor=g.h-g.bottom-Math.max(reserve,g.thumbs||0);
 const top=g.safeTop+29,bottom=g.h-g.safeFloor+29;
 const p=project(lens,q.target,g,top,bottom),t=project(lens,q.intelAt,g,top,bottom);
 if(p)aimed(h,q,p,g);
 else{h.readyStep=-1;dress(h.mark,hidden,true);}
 const color=q.lock&&p&&!p.edge?mint:'#fff';
 dress(h.sight,abs+'top:50%;left:50%;margin:-2px;'+square(4)+'background:'+color+';border-radius:50%;box-shadow:0 0 0 1px #061117d9,0 1px 3px #000;');
 // Tapes are optional. Keep their outline distinct from the aim mark
 // and suppress the second label when the two points meet in projection.
 if(!t||t.edge||q.intelFound||t.y>g.safeFloor-15||t.y<g.safeTop+15||
   p&&(Math.abs(p.x-t.x)<65&&Math.abs(t.y-p.y)<65||
     Math.abs(g.badgeX-t.x)<g.badgeW*.5+24&&Math.abs(g.badgeY-t.y)<37)){
  dress(h.tape,hidden,true);return;
 }
 dress(h.tape,position(t.x,t.y)+center+'flex-direction:column;gap:4px;transform:translate(-50%,-50%);'+ghost,true);
 const near=q.intelDistance<=23,room=!(g.short&&g.phone&&t.x<g.x+175&&t.y>g.safeFloor-45)&&t.x>g.x+58&&t.x<g.w-rail()-58&&(!p||Math.abs(g.badgeX-t.x)>g.badgeW*.5+55||Math.abs(t.y-g.badgeY)>44);
 write(h.tapeText,near?'Tape · '+q.intelDistance+' m':'');
 dress(h.tapeText,near&&room?font(13)+fixed+'padding:3px 6px;color:'+mint+';background:#0b171eee;border-radius:3px;':hidden);
}

// A hold may cross the single change from lifting an object to aiming
// it. Every other new tool waits for a fresh finger on the new action.
function contact(h,id,shown,scope){
 const p=h.buttons[id].press;
 const old=h.armed[id],can=shown&&old===scope;
 h.armed[id]=shown?scope:null;
 if(!can||!p?.held&&!p?.pressed)h.held[id]=false;
 else if(p.pressed)h.held[id]=true;
 return !!h.held[id];
}
function clearTouch(s){
 if(s.touch)s.touch.fire=s.touch.jump=s.touch.hook=s.touch.lower=s.touch.fly=false;
}
function hands(h,s,q,g){
 const t=s.touch,b=h.buttons;
 if(!g.phone){
  if(h.phone){clearTouch(s);h.armed={};h.held={};}
  h.phone=false;
  for(const id in b)dress(b[id],hidden);
  return 0;
 }
 h.phone=true;
 const action=q.action||'',canFocus=!!q.target;
 const {mini,d,fireD,gap,by,reach,inset,tight}=g.thumb;
 const primary=!!action,grip=q.obj.kind==='throw'&&h.kind==='lift'&&h.held.fire;
 if(grip)h.sling=h.armed.fire;
 h.kind=q.obj.kind;
 if(q.obj.kind!=='throw')h.sling=null;
 // One continuous run can cross two markers. Never carry a hold
 // from one weapon into another, or out of a run into a shot.
 const running=q.obj.kind==='go'&&q.extra?.dash&&h.held.fire&&h.armed.fire?.endsWith('-go');
 t.fire=contact(h,'fire',primary,running?h.armed.fire:h.sling||q.step+'-'+q.obj.kind);
 t.hook=contact(h,'hook',!s.fly,'hook');
 t.jump=contact(h,'jump',true,'jump');
 t.lower=contact(h,'lower',s.fly,'lower');
 t.fly=contact(h,'fly',true,'fly')&&!!b.fly.press.pressed;
 if(contact(h,'focus',canFocus,'focus')&&b.focus.press.pressed)q.cmd='focus';
 const draw=(id,label,right,bottom,size,active,show,main=false)=>{
  const el=b[id];
  if(!show){dress(el,hidden,true);return;}
  const lit=main||active;
  const color=main?(q.lock||q.obj.kind==='go'?mint:amber):active?mint:'#0a161ae0';
  const fs=main?(label.length>6?14:mini?16:18):mini?13:14;
  dress(el,abs+center+square(size)+press+'right:'+right+'px;bottom:'+(bottom+g.bottom)+'px;border-radius:50%;background:'+color+';border:'+(main?'2px':'1px')+' solid '+(lit?'#fff9dfbc':'#fff9df96')+';box-shadow:0 2px 9px #01060870;'+font(fs,850)+'color:'+(lit?ink:paper)+';'+(main&&t.fire?'transform:scale(.95);':''),true);
  write(el,label,true);
 };
 // Three utility keys above two large actions. The lower pair never
 // slides sideways just because the current job doesn't require a shot.
 const rowY=by+fireD+gap,step=d+gap,hookX=inset+(tight?fireD+gap:2*step);
 draw('fire',action,inset,by,fireD,t.fire,primary,true);
 draw('jump',s.fly?'Up':'Jump',inset+fireD+gap,by+Math.round((fireD-d)*.5),d,t.jump,true);
 if(tight&&canFocus){
  // If a third thumb key would steal the stick, move Focus up beside
  // the objective. Jump and the held action stay under the same fingers.
  write(b.focus,'Focus',true);
  dress(b.focus,abs+center+plate+press+font(14,800)+'top:'+(g.top+105)+'px;right:'+g.end+'px;width:'+g.clock+'px;height:48px;color:'+mint+';'+(q.focus?'border-color:'+mint+';':''),true);
 }else draw('focus','Focus',inset,rowY,d,q.focus||q.guide,canFocus);
 draw('fly',s.fly?'Land':'Fly',inset+(tight?0:step),rowY,d,s.fly,true);
 draw('hook','Hook',hookX,rowY,d,t.hook||!!s.hookLine,!s.fly);
 draw('lower','Down',hookX,rowY,d,t.lower,s.fly);
 g.controlLeft=g.w-hookX-d;g.thumbs=reach;
 return reach;
}
function guidance(h,s,q,g){
 const choices=[['move','Move'],['jump',s.fly?'Up':'Jump'],s.fly?['lower','Down']:['hook','Grapple'],['fly',s.fly?'Land':'Fly'],['det','Focus']];
 if(!q.target)choices.pop();
 if(g.phone||g.width<160){dress(h.keys,hidden);return 0;}
 const width=g.width,size=g.small?13:14;
 let used=0,count=0;
 // Drop whole pairs if long remapped keys leave too little horizontal room.
 for(let i=choices.length-1;i>=0;i--){
  const [act,label]=choices[i],key=keyLabel(act);
  const need=key.length*size*.66+label.length*size*.59+(g.small?34:45);
  if(used+need>width-16)continue;
  const b=h.shortcuts[count++];used+=need;
  dress(b.root,row+'gap:7px;flex-shrink:0;');
  write(b.key,key);
  dress(b.key,center+fixed+mono(size)+'height:'+(g.small?22:24)+'px;min-width:23px;padding:0 6px;color:'+ink+';background:'+paper+';border-radius:3px;');
  write(b.label,label);dress(b.label,font(size,700)+fixed+'color:'+paper+';');
 }
 for(let i=count;i<h.shortcuts.length;i++)dress(h.shortcuts[i].root,hidden);
 const by=g.bottom+(g.short?9:g.small?15:24);
 dress(h.keys,count?abs+center+'flex-direction:row-reverse;gap:'+(g.small?12:20)+'px;bottom:'+by+'px;left:'+Math.round((g.left+g.w-g.end)*.5)+'px;transform:translateX(-50%);background:#071317db;border:1px solid #fff6dd24;padding:7px 12px;border-radius:4px;':hidden);
 return count?by-g.bottom+40:0;
}
function comms(h,q,g,controls){
 const visible=q.radio?.[1]&&q.profile?.captions!==false;
 const short=g.short&&g.phone;
 const left=short?g.x+Math.min(146,Math.round(g.sw*.255)):g.left;
 const sideRail=rail(g.h-g.bottom-controls-142,g.h-g.bottom-controls);
 const right=short?g.controlLeft-10:g.w-Math.max(g.end,sideRail+g.side);
 const middle=Math.round((left+right)*.5),width=Math.min(790,right-left);
 const compact=width<455;
 const size=short||g.sh<610?14:g.small?15:18;
 const by=(short?11:controls+(g.small?9:18))+g.bottom;
 if(!visible){dress(h.radio,hidden);return controls;}
 const slim=g.sh<610&&compact;
 const leading=slim?1.16:1.26;
 const [speaker,line]=q.radio;
 const bottom=by-g.bottom+(compact?(slim?31:39):28)+Math.ceil(rows(line,size,width-(compact?26:133))*size*leading);
 const move=typeof me==='undefined'||!me?.reduceMotion;
 const leftTime=(q.radioUntil||Infinity)-(q.activeTime||0);
 const entered=move&&q.radioAt!=null?clamp((q.activeTime-q.radioAt)/.13,0,1):1;
 const alpha=clamp(Math.min(leftTime/.16,entered),.16,1);
 dress(h.radio,abs+plate+'display:flex;'+(compact?'flex-direction:column;align-items:flex-start;gap:4px;':'align-items:center;gap:15px;')+'width:max-content;max-width:'+Math.max(120,width)+'px;left:'+middle+'px;bottom:'+by+'px;transform:translate(-50%,'+Math.round(4*(1-entered))+'px);border-left:3px solid '+mint+';padding:'+(compact?(slim?'5px 10px':'7px 11px'):g.small?'9px 13px':'12px 18px')+';opacity:'+alpha.toFixed(2)+';');
 write(h.speaker,speaker.toUpperCase());
 dress(h.speaker,mono(g.small?13:14)+fixed+'color:'+mint+';letter-spacing:.06em;');
 write(h.line,line);dress(h.line,font(size,550)+'line-height:'+leading+';min-width:0;color:'+paper+';');
 const beat=move?Math.floor((q.activeTime||0)*10):0;
 for(let i=0;i<3;i++){
  const n=[8,17,12][i]+Math.round(3*Math.sin(beat*.93+2.9*i));
  dress(h.wave.bars[i],'width:3px;height:'+n+'px;background:'+mint+';'+(move?'transition:height 90ms ease;':''));
 }
 return bottom;
}
function alive(h){
 try{
  if(!h.echo||!h.sent||!h.pace||h.root.style===undefined||!h.menu.press||h.goal.style===undefined)return false;
  for(const id in h.buttons)if(!h.buttons[id].press)return false;
  return true;
 }
 catch{return false;}
}
function retire(s,h){
 if(h.phone)clearTouch(s);
 try{destroy(h.root);}catch{} // A save can have removed its things already.
 s.storyField=null;
}
export function fieldHud(s,q){
 let h=s.storyField;
 if(h&&!alive(h)){retire(s,h);h=null;}
 if(!q||q.hide||q.sheet||q.phase&&q.phase!=='playing'||!q.mission||!q.obj){
  if(h)retire(s,h);
  return;
 }
 if(!h)h=s.storyField=make();
 const g=glass();
 dress(h.root,abs+'inset:0;z-index:2200;overflow:hidden;',true);
 objective(h,q,g);timer(h,q,g);answer(h,q,g);
 const cluster=hands(h,s,q,g),keys=guidance(h,s,q,g);
 const reserve=comms(h,q,g,cluster||keys);
 markers(h,s,q,g,Math.max(29,reserve));
 if(g.direct)s.touch.fire=true;
 if(h.ready&&(h.menu.press.pressed||h.menu.press.held)){clearTouch(s);q.cmd='pause';}
 h.ready=true;
}
