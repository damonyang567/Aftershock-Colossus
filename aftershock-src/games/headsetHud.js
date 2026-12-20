import {xr,inPlay,headsetPresent,switchPausedDisplay} from './headset.js';
import {dress,write} from './kept.js';
import {currentLauncher} from './arsenal.js';
import {toolNames,onFoot} from './loadout.js';
import {releaseHint} from './pad.js';

// The headset compositor places screen boxes on its interaction plate.
// The impact ring alone stands in the street at the actual shot depth.
const hide='display:none;pointer-events:none;';
const row='display:flex;align-items:center;justify-content:center;';
const labels={left:'‹ 30°',walk:'Walk',right:'30° ›',jump:'Jump',hook:'Grapple',swap:'Swap',use:'Use',alt:'Aim',menu:'Menu',fly:'Fly',guide:'Controls'};
const secondary=['Aim','Aim','Aim','Aim','Detonate','Erase','Aim','Aim','Aim','Drop','Cut','Coral','Grab'];
let plate,buttons,sight,title,hint,strip,standby=false,until=0,last='',missed=-1;
function build(){
 buttons={};
 for(const k in labels)buttons[k]=spawn({text:labels[k],press:{},style:hide});
 title=spawn({text:' ',style:'font:900 17px sans-serif;color:#ffc879;white-space:nowrap;'});
 hint=spawn({text:' ',style:hide});
 const top=spawn({style:row+'gap:12px;flex-wrap:wrap;',children:[title,hint]});
 strip=spawn({style:hide,children:Object.values(buttons)});
 plate=spawn({style:hide,children:[top,strip]});
 sight=spawn({at:[1,0,0,0],style:hide});
}
function target(s){
 const p=xr.point;
 if(!p){dress(sight,hide);return;}
 const at=sight.at;
 at.x=p.x;at.y=p.y;at.z=p.z;
 const px=Math.max(1,Math.round(p.d*1.15*4)/4);
 const color=s.wait>0?'#ff9866':s.hit?'#adfff2':'#ffffff';
 dress(sight,'pointer-events:none;width:'+px+'px;height:'+px+'px;border-radius:50%;border:'+px*.16+'px solid '+color+
  ';box-shadow:0 0 0 '+px*.073+'px #041820be,inset 0 0 0 '+px*.075+'px #041820be;');
}
function key(k,text,size){
 const b=buttons[k],hot=k==='walk'||k==='swap';
 if(!text){dress(b,hide);return;}
 write(b,text);
 dress(b,row+'pointer-events:auto;cursor:pointer;flex:none;height:'+size+'px;min-width:'+size+'px;padding:0 13px;'+
  'font:800 '+(size<51?15:17)+'px sans-serif;color:#fff9ed;white-space:nowrap;border:1px solid '+(hot?'#fa8e68':'#ffffff5a')+
  ';background:'+(hot?'#a93419':'#22282c')+';border-radius:7px;&:hover{background:#48606c;}&:active{color:#141718;background:#ffcd81;}');
}
let checked=-1,disagreed=-1;
function checkDisplay(now){
 // While a page is watching, confirm the change across separate frames.
 // Do not mistake one missing tracking sample for a return to the screen.
 if(checked>=0&&now>=checked&&now-checked<125)return;
 if(checked>now||now-checked>1000)disagreed=-1;
 checked=now;
 const active=headsetPresent();
 if(active===null||active===xr.active){disagreed=-1;return;}
 if(disagreed<0)disagreed=now;
 else if(now-disagreed>=250){switchPausedDisplay(active);disagreed=-1;}
}
function paused(home,joining){
 // Spawn handles the first selection. Keep the hint off all buttons
 // and point to an inert part of the menu in case control just returned.
 if(!plate)build();
 xr.parked=true;xr.buttons=null;
 dress(sight,hide);dress(strip,hide);
 write(title,'Controls paused');
 write(hint,!xr.active?(home?'Tap the logo · In VR, pinch or pull the trigger':'Tap to resume · In VR, pinch or pull the trigger'):
  !xr.controls&&!xr.gestures?(home?'Aim at the logo and pinch or pull the trigger':'Pinch or pull the trigger to take control'):
  home?(xr.controls?'Aim at the logo and pull the trigger':'Look at the logo and pinch'):
  xr.controls?'Pull the trigger to take control':'Pinch once to take control');
 dress(hint,'font:700 19px/1.3 sans-serif;text-align:center;color:#fff9ed;');
 dress(plate,'position:absolute;pointer-events:none;'+(home?'z-index:5010;top:21%;':joining?'z-index:5010;bottom:14%;':'z-index:110;bottom:18%;')+
  'left:50%;transform:translateX(-50%);width:max-content;max-width:92%;'+row+
  'flex-direction:column;gap:5px;padding:13px 19px;border:1px solid #ffffff4f;border-bottom:3px solid #ed6136;border-radius:9px;background:#12171bf5;');
}
export function headsetHud(s){
 // The local walk step reads the headset even while the player stands
 // still. When Spawn gives play to another page, this panel can keep
 // drawing with an old aim and old controls. Ignore a single late step.
 xr.parked=false;
 const sampled=xr.sampled;
 if(sampled)xr.sampled=false;
 const playing=xr.active&&inPlay(s)&&!s.hidden&&s.game!==3;
 const lobby=s.lobby;
 const open=lobby&&!s.hidden&&!s.routing&&!s.help&&!s.armory&&!s.openShop&&!s.bindingOpen;
 const home=open&&lobby.menu&&!s.loading&&!s.entering;
 // Another page can interrupt Solo after the loading card appears but
 // before the first weapon, or after a flat launch before the first pose.
 // Both views keep drawing without advancing the local player's clock.
 const joining=open&&lobby.solo&&lobby.waiting&&!lobby.ready&&!lobby.menu&&!lobby.lesson&&!lobby.results;
 const flat=!sampled&&!xr.active&&s.opted&&s.landingRoom&&!s.hidden&&s.game!==3&&inPlay(s);
 if(sampled||(!home&&!playing&&!joining&&!flat))missed=checked=disagreed=-1;
 else{
  const now=Date.now();
  if(missed<0||now<missed){missed=now;checked=disagreed=-1;}
  if(now-missed>=100)checkDisplay(now);
  if((playing||flat||joining)&&now-missed>=100)xr.reclaim=true;
  if(now-missed>=(joining?2400:xr.active?350:1200)){paused(home,joining);return;}
 }
 if(!playing){
  xr.buttons=null;standby=false;
  if(plate){dress(plate,hide);dress(sight,hide);}
  return;
 }
 if(!plate)build();
 if(!standby||xr.tip){until=time.now+10;standby=true;xr.tip=false;}
 target(s);
 const [x,y,w,h]=canvas.safeArea;
 const hands=xr.gestures||xr.partial,controls=xr.controls,z=s.zombies,foot=onFoot(s);
 // Ordinary paired gamepads keep their existing guide in a headset.
 if(!hands&&!controls){dress(plate,hide);xr.buttons=null;return;}
 const ride=s.odRide||s.driving||s.onboard||s.marinaRide;
 const name=z?'Zombies':ride?'Pilot':s.tool===0?currentLauncher().name:toolNames[s.tool]||'';
 const lesson=s.lesson;
 const secondaryKey=z?'Aim':ride?'Brake':secondary[s.tool]||'Aim';
 const guide=time.now<until;
 const small=w<810||h<520,size=small?48:56;
 const prompt=xr.reclaim?(xr.controls?'Release the trigger, then pull again to fire':'Release, then pinch again to fire'):
  releaseHint()||(xr.partial?'Trigger to fire  ·  Hold Walk to move':hands?'Look and pinch to fire  ·  Hold Walk to move':
  guide?'L stick move    R stick turn 30°    A jump    B menu\nR trigger fire    R grip swap    L grip grapple    X use':
  'R trigger fire    R grip swap    B menu');
 const layout=[x,y,w,h,hands,controls,guide,name,z,!!lesson,foot,secondaryKey,!!ride,!!s.fly,prompt].join('|');
 if(!xr.buttons||layout!==last){
  last=layout;
  dress(plate,'position:absolute;pointer-events:none;z-index:110;bottom:'+(canvas.height-y-h+(h>600?38:15))+'px;left:'+(x+w*.5)+
   'px;transform:translateX(-50%);max-width:'+(w-28)+'px;width:max-content;'+row+'flex-direction:'+(hands||guide||w<640?'column':'row')+';gap:8px;padding:9px 12px;'+
   'border:1px solid #ffffff4f;border-bottom:2px solid #ed6136;border-radius:9px;background:#12171bee;');
  write(title,name);
  write(hint,prompt);
  dress(hint,'font:700 '+(small?15:17)+'px/1.38 sans-serif;white-space:pre-wrap;text-align:center;color:#fff9ed;');
  dress(strip,row+'flex-wrap:wrap;gap:7px;max-width:'+(w-56)+'px;');
  const active={};
  for(const k in labels){
   let text=hands?labels[k]:k==='guide'?'Controls':'';
   if(k==='guide'&&hands)text='';
   if(k==='alt'&&hands)text=secondaryKey;
   if(k==='fly'&&hands)text=z?'Reload':foot?s.fly?'Land':'Fly':'';
   if(k==='swap'&&hands)text=foot?'Weapons':ride?'':'Swap';
   if(k==='hook'&&(!foot||s.fly))text='';
   if(k==='walk'&&hands&&ride)text='Forward';
   if(k==='menu'&&lesson)text='';
   if(text)active[k]=buttons[k];
   key(k,text,size);
  }
  xr.buttons=active;
 }
}
