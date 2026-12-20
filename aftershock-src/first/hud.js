// Small enough to read on a phone. The only thing over the subject
// is a sight, or a bearing when the target is behind the player.
import {dress,write} from '../games/kept.js';
import {rail,thumbs,commas} from '../games/rounds.js';
import {keyLabel,toggleGrapple} from '../games/bindings.js';
import {pad,glyph,touchLayout} from '../games/pad.js';
import {choices} from './lesson.js';
import {cab,posts} from './avenue.js';
const ink='#09111c',white='#fff9ec',gold='#ffbf52',mint='#85ffcf';
const off='display:none;pointer-events:none;',abs='position:absolute;pointer-events:none;';
const row='display:flex;align-items:center;',center=row+'justify-content:center;';
const mono='font:750 clamp(10px,1.38vh,13px)/1.2 ui-monospace,monospace;';
const shade='text-shadow:0 1px 3px #05070b,0 2px 12px #0008;';
const slant='transform:skewX(-6deg);letter-spacing:-.035em;';
function box(text='',style=off,children,press=false){
 const prop={style};if(text)prop.text=text;if(children)prop.children=children;
 if(press)prop.press={};return spawn(prop);
}
function beacon(){
 const chevron=box(),bracket=box(),pip=box(),tag=box(' ');
 return {chevron,bracket,pip,tag,group:box('',off,[chevron,bracket,pip,tag])};
}
function make(){
 const bars=Array.from({length:6},()=>box());
 const name=box(' ',mono+'letter-spacing:1.7px;color:'+gold+';');
 const goal=box(' ','font:900 clamp(17px,min(2.8vh,5vw),25px)/1.1 sans-serif;'+slant+'color:'+white+';');
 const label=box('',off,[box('',row+'gap:3px;width:100%;height:3px;',bars),name,goal]);
 const menu=box(' ',off,null,true),mark=beacon(),other=beacon();
 const sight=box('',abs+'left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:white;box-shadow:0 0 0 1px #0b1119ab,0 1px 4px #000;');
 const key=box(' '),action=box(' '),note=box(' '),hand=box('',center+'gap:10px;max-width:100%;',[key,action]);
 const train=box(),track=box('',off,[
  box('',abs+'inset:0;background:#ffffff30;border-radius:2px;'),
  box('',abs+'left:81.6%;width:17%;top:-2px;bottom:-2px;background:'+mint+';opacity:.83;'),train
 ]);
 const prompt=box('',off,[hand,note,track]);
 const stamp=box(' '),result=box(' '),flash=box('',off,[stamp,result]);
 const command=box(' ',off,null,true),jump=box('↑',off,null,true);
 const eyebrow=box(' ',mono+'letter-spacing:2px;color:'+gold+';');
 const heading=box(' ','font:1000 clamp(30px,min(8.4vw,8.5vh),72px)/.96 sans-serif;'+slant+'color:'+white+';');
 const detail=box(' ','font:560 clamp(13px,min(3.9vw,2.5vh),18px)/1.35 sans-serif;color:#f2f5fa;white-space:pre-line;');
 const buttons=Array.from({length:4},()=>box(' ',off,null,true));
 const sheet=box('',off,[box('','width:min(90%,460px);max-height:97%;display:flex;flex-direction:column;gap:clamp(5px,1.65vh,15px);align-items:stretch;',[eyebrow,heading,detail,...buttons])]);
 const all=box('',off,[label,sight,mark.group,other.group,prompt,menu,command,jump,flash,sheet]);
 return {all,label,name,goal,bars,menu,mark,other,sight,key,action,note,train,track,prompt,stamp,result,flash,command,jump,sheet,eyebrow,heading,detail,buttons,held:false};
}
const goals=['Blow the entrance open','Stop the train','Breach the lobby','Wire the hotel','Get clear','Bring it down'];
const steps=['HOTEL ENTRANCE','EIGHTH AVENUE','MERIDIAN HOTEL','GROUND FLOOR','FREIGHT DEPOT','MERIDIAN HOTEL'];
function instructions(s,q,phone){
 const aim=pad.active?glyph('R'):phone?'Swipe':'Mouse',walk=phone?'Stick':keyLabel('move');
 const fire=pad.active?keyLabel('fire'):phone?'Fire':keyLabel('fire')==='='?'Click':'Click / '+keyLabel('fire');
 const hook=phone?'Grapple':keyLabel('hook'),tap=!phone&&(pad.active?pad.tapGrapple:toggleGrapple());
 const hold=phone?'Hold Lift':pad.active?'Hold '+fire:keyLabel('fire')==='='?'Hold click':'Hold '+keyLabel('fire');
 const moveHelp=q.age>12?(phone?'Stuck? Menu can return you to the street':pad.active?'Stuck? Open the menu to get back outside':'Stuck? Press '+keyLabel('reset')+' to get back outside'):
  q.age>6?'Jump over the wreckage with '+(phone?'↑':keyLabel('jump')):'';
 const yellow=q.target&&Math.abs(q.target[0]-cab[0])<1&&Math.abs(q.target[2]-cab[2])<1;
 switch(q.phase){
  case 'open':return [fire,'Fire a rocket',q.age>4?'Aim at the brass sign over the entrance':'','MARQUEE','Fire'];
  case 'lift':return q.empty?['Release','Try the marked car','Aim at its windshield and hold',yellow?'TAXI':'CAR','Lift']:q.wrong?['Release','Let go of the debris','Aim at the marked car and hold again','CAR','Lift']:
    [hold,yellow?'Lift the taxi':'Lift a car',q.age>2.7?'Keep holding as you look up':'',yellow?'TAXI':'CAR','Lift'];
  case 'align':return [aim,'Aim above the tracks',q.fallback?'The next train is yours':(q.kg/1000).toFixed(1)+' t in the air. Keep holding.','CROSSING',q.fallback?'Fire':'Lift'];
  case 'cross':
   if(q.waiting>0&&!q.fallback)return ['','Watch the crossing','','',''];
   if(q.window&&!q.lock)return [aim,'Aim at the crossing','','CROSSING',q.fallback?'Fire':'Lift'];
   if(q.window)return [q.fallback?fire:'Release',q.fallback?'Hit the engine now':'Throw now!','','',q.fallback?'Fire':'Lift'];
   if(q.position>=.986)return [q.fallback?fire:'Release','Hit a carriage','','',q.fallback?'Fire':'Lift'];
   return [q.fallback?aim:hold,q.lock?'Wait for the engine':'Aim at the crossing',q.fallback?'Stop it with a rocket':'','CROSSING',q.fallback?'Fire':'Lift'];
  case 'breach':return [fire,q.salvage?'Finish the demolition':'Break the support',q.age>4?'Hit the base of the marked column':'','SUPPORT','Fire'];
  case 'enter':return [walk,'Enter the lobby',moveHelp,'LOBBY',''];
  case 'charge':return [fire,q.count?'Plant the second charge':'Plant a charge',
   q.age>4&&s.charges?.length>q.count?'Move closer and aim at the marked column':(q.count?'1':'0')+' / 2 supports linked',
   q.target===posts[14]?'A':q.target===posts[13]?'B':'CHARGE','Plant'];
  case 'exit':return [walk,'Get into the street',moveHelp,'EXIT',''];
  case 'hook':return s.hookLine?['',tap?'Ride the line':'Keep holding','','','Grapple']:
   [(tap?'Tap ':'Hold ')+hook,'Grapple to the sign',q.age>5?'Aim high at the FREIGHT sign':'','ROOF','Grapple'];
  case 'turn':return [aim,'Look back at the hotel','','HOTEL',''];
  case 'fire':return [phone?'Blast':keyLabel('det'),'Detonate',q.age>3?'Both charges are live. Your call.':'','','Blast'];
  default:return [];
 }
}
// Projection follows the final shaken, zoomed and rolled lens. When the
// goal is directly behind, choose a horizontal turn, not the floor.
export function pin(lens,target,w,h,left,right,top,bottom){
 const a=lens.at,r=lens.rotation;
 const x=target[0]-a.x,y=target[1]-a.y,z=target[2]-a.z;
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x),sr=Math.sin(r.z),cr=Math.cos(r.z);
 const side=x*cy-z*sy,front=-x*sy-z*cy,up=cp*y-sp*front,depth=cp*front+sp*y;
 const f=h*.5/Math.tan(lens.camera*.5);
 let u=(side*cr+up*sr)*f,v=(side*sr-up*cr)*f;
 if(front<0&&Math.abs(side)<-front*.45){u=(u<0?-1:1)*-front*.45*f;v=-y*.4*f;}
 if(depth<=0&&Math.abs(u)+Math.abs(v)<.01)u=1;
 const limit=Math.max(.01,Math.abs(u)/Math.max(32,w*.5-(u<0?left:right)),Math.abs(v)/Math.max(25,h*.5-(v<0?top:bottom)));
 const scale=Math.max(depth,limit);
 return {x:Math.round(w*.5+u/scale),y:Math.round(h*.5+v/scale),angle:Math.atan2(v,u),edge:depth<limit};
}
function project(b,lens,t,tag,color,small,margin,secondary,lock){
 if(!t||!lens){dress(b.group,off);return;}
 const w=canvas.width,h=canvas.height;
 const p=pin(lens,t,w,h,31,31+margin,small?88:110,touchLayout()&&h>495?Math.min(h*.34,222):small?97:124);
 if(!Number.isFinite(p.x+p.y)||secondary&&p.edge){dress(b.group,off);return;}
 const glow='filter:drop-shadow(0 1px 2px #040a10e6);';
 dress(b.group,abs+'width:0;height:0;left:'+p.x+'px;top:'+p.y+'px;'+glow+(secondary?'opacity:.65;':''));
 const size=secondary?16:lock?30:22;
 dress(b.bracket,p.edge?off:abs+'box-sizing:border-box;inset:auto;left:-'+size/2+'px;top:-'+size/2+'px;width:'+size+'px;height:'+size+'px;transform:rotate(45deg);border:2px solid '+color+';border-radius:3px;box-shadow:0 0 1px #08121d inset,0 0 1px #08121d;'+(lock?'background:#0a152511;':''));
 dress(b.pip,p.edge?abs+'top:-15px;left:-15px;width:30px;height:30px;border-radius:50%;box-sizing:border-box;background:#07111cee;border:1px solid '+color+';z-index:-1;':lock?off:abs+'top:-2px;left:-2px;width:4px;height:4px;background:'+color+';');
 dress(b.chevron,!p.edge?off:abs+'top:-7px;left:-7px;width:12px;height:12px;border-top:4px solid '+color+';border-right:4px solid '+color+';transform:rotate('+(p.angle+.7854).toFixed(2)+'rad);');
 const n=Math.max(51,Math.min(w-51-margin,p.x))-p.x;
 const offscreen=p.edge&&tag&&!secondary;
 const above=p.y>h*.6;
 if(offscreen){
  dress(b.tag,abs+mono+'top:'+(above?-39:20)+'px;left:'+n+'px;transform:translateX(-50%);white-space:nowrap;color:'+color+';background:#09141fee;padding:3px 6px;letter-spacing:1px;border-radius:2px;');
  write(b.tag,tag);return;
 }
 dress(b.tag,!tag||secondary||p.edge||lock?off:abs+mono+'top:-39px;left:'+n+'px;transform:translateX(-50%);white-space:nowrap;color:'+color+';background:#09141fe6;padding:3px 6px;letter-spacing:1px;border-radius:2px;');
 if(tag)write(b.tag,tag);
}
function optionPanel(h,s,q,margin){
 const end=q.sheet==='done',miss=q.sheet==='miss',retry=q.sheet==='retry';
 const mass='MERIDIAN HOTEL    /    '+commas(q.tonnes)+' T';
 const complete=q.train==='Direct hit'?'Direct hit  ·  '+q.speed+' km/h':q.train==='Train stopped'?'Train stopped':'';
 dress(h.eyebrow,mono+'letter-spacing:1.5px;color:'+gold+';white-space:pre-line;line-height:1.55;');
 write(h.eyebrow,end?mass+(complete?'\n'+complete.toUpperCase():''):miss?'FIRST IMPACT   /   EIGHTH AVENUE':steps[q.chapter]+'   /   0'+(q.chapter+1)+' OF 06');
 write(h.heading,end?'CITY’S YOURS':miss?'ONE MORE RUN?':retry?'TRY AGAIN':'FIRST IMPACT');
 write(h.detail,end?'Five minutes. Most destruction wins.':miss?'Aim above the tracks. Release as the engine crosses the avenue.':retry?'The street didn’t reset. Start a fresh run.':'Take down the Meridian Hotel.');
 const rows=choices(q);
 dress(h.sheet,abs+'inset:0;'+center+'padding-right:'+margin+'px;background:linear-gradient(110deg,#050d18f5,#08111dd4 44%,#07112078);pointer-events:auto;');
 for(let i=0;i<h.buttons.length;i++){
  const button=h.buttons[i],item=rows[i];if(!item){dress(button,off);continue;}
  const hot=pad.active?q.choice===i:i===0;
  write(button,(pad.active&&hot?glyph('A')+'    ':'')+item[1]);
  dress(button,row+'flex-shrink:1;padding:0 6%;border-radius:5px;pointer-events:auto;cursor:pointer;min-height:clamp(33px,7.2vh,58px);font:850 clamp(14px,2.5vh,21px) sans-serif;color:'+(hot?ink:white)+';background:'+(hot?gold:'#142334f5')+';border:1px solid '+(hot?'#ffe1a5':'#ccdef535')+';&:hover{border-color:#fff5d7;filter:brightness(1.16);}');
  if(button.press.pressed)q.cmd=item[0];
 }
}
function mobile(h,s,q,action,show){
 const t=s.touch,b=h.command,j=h.jump;
 if(!show){dress(b,off);dress(j,off);h.held=true;t.hook=t.use=t.fire=t.jump=false;return;}
 const base=abs+'bottom:calc(env(safe-area-inset-bottom,0px) + 23px);pointer-events:auto;'+center+'border-radius:50%;border:1px solid #fff9e9;';
 const inset=thumbs([[18,100],[108,78]])+18;
 const fire=!!action&&!q.sheet,showJump=!q.sheet&&q.chapter>1&&q.chapter<5;
 // The same held finger lifts, aims and releases. A lift never becomes
 // an accidental rocket when the train has passed.
 const type=action==='Blast'?'use':action==='Grapple'?'hook':fire?'fire':'';
 const down=b.press.pressed||b.press.held;
 if(!down||b.press.pressed)h.held=false;
 else if(type!==h.type)h.held=true;
 h.type=type;
 t.fire=t.use=t.hook=false;
 if(type&&!h.held)t[type]=type==='use'?!!b.press.pressed:!!down;
 t.jump=showJump&&!!(j.press.pressed||j.press.held);
 const go=q.window&&q.lock;
 if(action)write(b,action==='Lift'&&s.carrying?(go?'Let go':'Hold'):action);
 dress(b,fire?base+'width:78px;height:78px;font:850 14px sans-serif;color:'+ink+';right:'+inset+'px;background:'+(go?mint:'#ffbf52f4')+';&:active{background:'+(go?mint:'#fff1ca')+';}':off);
 dress(j,showJump?base+'right:'+(inset+89)+'px;width:52px;height:52px;background:#122030c9;font:750 25px sans-serif;color:white;':off);
}
export function tutorialHud(s,ready=false){
 const ui=s.tutorialHud,q=s.lesson;
 if(!ready||!q){
  if(ui){
   dress(ui.all,off);ui.held=true;
   if(!q){destroy(ui.all);s.tutorialHud=null;}
  }
  return;
 }
 const h=ui||(s.tutorialHud=make()),w=canvas.width,v=canvas.height,margin=rail();
 const small=w<640||v<490,phone=touchLayout()&&!pad.active;
 const cut=q.phase==='fall'||q.phase==='done',crash=q.phase==='crash',show=!cut&&!crash&&!q.sheet;
 dress(h.all,abs+'inset:0;z-index:2100;overflow:hidden;');
 const controls=show?instructions(s,q,phone):[];
 const [shortcut,words,note,tag,tap]=controls;
 const [x,y]=canvas.safeArea||[0,0],top=y+(small?11:22),side=x+(small?13:25);
 const chapter=q.chapter;
 dress(h.label,show?abs+shade+'top:'+top+'px;left:'+side+'px;display:flex;flex-direction:column;gap:'+(small?4:7)+'px;min-width:'+(small?136:187)+'px;':off);
 if(show){
  write(h.name,'0'+(chapter+1)+'   '+steps[chapter]);
  write(h.goal,goals[chapter]);
  for(let i=0;i<6;i++)dress(h.bars[i],'height:3px;flex:1;background:'+(i<=chapter?gold:'#ffffff59')+';box-shadow:0 1px 3px #0007;');
 }
 dress(h.menu,!q.sheet&&!cut?abs+center+mono+'pointer-events:auto;cursor:pointer;right:'+(side+margin)+'px;top:'+top+'px;background:#09121ed9;color:'+white+';border-radius:4px;border:1px solid #ffffff55;min-height:'+(phone?42:30)+'px;padding:0 12px;white-space:pre;&:hover{border-color:#ffbf52;}':off);
 write(h.menu,phone?'MENU':(pad.active?glyph('Start'):'Esc')+'   Menu');
 if(!q.sheet&&h.menu.press.pressed)q.cmd='pause';
 const color=q.window&&q.lock?mint:gold;
 const goal=show&&!(q.phase==='open'&&q.show||q.phase==='fire'||q.phase==='hook'&&s.hookLine||q.phase==='cross'&&q.waiting&&!q.fallback);
 const lens=s.streetLens;
 project(h.mark,lens,goal?q.target:null,tag,color,small,margin,false,q.lock);
 project(h.other,lens,goal?q.second:null,'',white,small,margin,true,false);
 dress(h.sight,show?abs+'left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:white;box-shadow:0 0 0 1px #0b1119ab,0 1px 4px #000;':off);
 const bottom=phone?(v<460?12:Math.min(175,Math.round(v*.25))):small?17:Math.max(38,Math.round(v*.082));
 const width=phone&&v<460?'min(50%,380px)':'min(92%,500px)';
 const visible=show&&words&&!(q.phase==='open'&&q.show);
 dress(h.prompt,visible?abs+'left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + '+bottom+'px);transform:translateX(-50%);display:flex;align-items:center;flex-direction:column;gap:7px;border-radius:5px;background:linear-gradient(101deg,#091320f5,#0c1726e8);border-bottom:2px solid '+color+';max-width:'+width+';box-sizing:border-box;width:max-content;box-shadow:0 6px 20px #02050a55;padding:'+(small?'8px 12px':'12px 19px')+';':off);
 if(visible){
  write(h.key,shortcut||'');write(h.action,words);
  dress(h.key,shortcut?center+'background:'+color+';border-radius:3px;color:'+ink+';white-space:nowrap;font:850 '+(small?12:14)+'px sans-serif;min-height:'+(small?24:29)+'px;padding:0 9px;':off);
  dress(h.action,'font:850 '+(small?16:21)+'px/1.08 sans-serif;color:'+white+';letter-spacing:-.02em;');
  write(h.note,note||'');dress(h.note,note?'font:600 '+(small?12:14)+'px/1.22 sans-serif;text-align:center;color:#d5e1ec;':off);
  dress(h.track,q.phase==='cross'&&!q.waiting?'position:relative;width:100%;height:4px;margin:3px 0 2px;':off);
  if(q.phase==='cross')dress(h.train,abs+'top:-4px;left:'+Math.round((q.position||0)*100)+'%;width:3px;height:12px;background:white;box-shadow:0 0 4px #062237;');
 }
 const celebrate=crash&&!q.sheet&&q.age>.38&&q.age<2.25;
 dress(h.flash,celebrate?abs+'left:50%;transform:translateX(-50%);top:'+(v<400?'13%':'10%')+';display:flex;flex-direction:column;gap:6px;align-items:center;'+shade:off);
 if(celebrate){
  write(h.stamp,q.train.toUpperCase());
  dress(h.stamp,'font:1000 clamp(32px,5vw,64px)/1 sans-serif;color:'+white+';white-space:nowrap;'+slant);
  write(h.result,q.speed?commas(q.speed)+' KM/H   /   '+(q.spans?'BRIDGE DOWN':'IMPACT'):'EIGHTH AVENUE');
  dress(h.result,mono+'color:'+gold+';white-space:pre;letter-spacing:1.7px;padding:5px 10px;background:#061220e8;border:1px solid #ffe1b13d;border-radius:3px;');
 }
 mobile(h,s,q,tap,phone&&show);
 if(q.sheet)optionPanel(h,s,q,margin);else dress(h.sheet,off);
}
