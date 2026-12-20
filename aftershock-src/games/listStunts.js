import {pad as controller,glyph} from './pad.js';
import {focusRing,panelButtons,queuePanel,overlayShown} from './padMenu.js';
import {dress,write} from './kept.js';
import {keyHints,keyLabel,keyRevision} from './bindings.js';
import {brow,rail,menuRail} from './rounds.js';
import {miamiTour,guideChart,chartLayers} from '../miami/guide.js';
import {stunts,canScout,invitation,stuntTarget,unavailable} from './directory.js';
import {state as s} from '../state.js';
const off='display:none;pointer-events:none;',abs='position:absolute;pointer-events:none;';
const fold='display:flex;align-items:center;justify-content:center;',tap='pointer-events:auto;';
const white='#fffaf0',gold='#ffc451',shadow='text-shadow:0 2px 10px #070d138c;';
const mono='font-family:ui-monospace,monospace;font-weight:700;letter-spacing:1.1px;';
function box(text,press=false,kids){
 const a={style:off};if(kids)a.children=kids;else a.text=text;
 if(press)a.press={};
 return spawn(a);
}
const quick=box('Stunts',true),logo=box('AFTERSHOCK'),bar=box(' '),caption=box('STUNTS'),back=box(' ',true);
const place=box(' '),title=box(' '),intro=box(' '),go=box(' ',true),alt=box(' ');
const before=box('‹',true),after=box('›',true),keyline=box(' ');
const names=Array.from({length:Math.max(stunts.length,miamiTour.length)},()=>box(' ',true));
panelButtons.scout=[];
panelButtons.quick=[quick];
const strips=Array.from({length:chartLayers},()=>box(' ')),spot=box(' '),north=box('N');
const chart=box('',false,[...strips,spot,north]);
const shell=box('',false,[chart,logo,bar,caption,back,place,title,intro,go,alt,before,after,keyline,...names]);
const px=n=>Math.round(n)+'px;';
const at=(left,top)=>abs+'left:'+px(left)+'top:'+px(top);
const number=n=>(n+1<10?'0':'')+(n+1);
let previous='';
export function listStunts(ui,phone,head){
 // A menu can cover the scout after walk, while its box is waiting
 // for delivery. Never keep that choice alive behind the next scene.
 const cam=s.scout,usingPad=controller.active;
 if(cam&&(cam.epoch!==s.resetTick||!canScout()))cam.cancel=true;
 const [x,y,sw,sh]=canvas.safeArea;
 const w=usingPad?Math.min(sw,canvas.width-x-rail()):canvas.width,h=usingPad?sh:canvas.height;
 const show=ui&&canScout()&&!s.showStats;
 const portrait=w/h<.91,short=h<535,tight=w<780||short;
 const miami=s.game===102;
 panelButtons.quickVisible=!cam&&show&&!usingPad&&(miami||phone||w<912||short);
 if(!cam||cam.cancel){
  if(panelButtons.quickPress&&show){
   panelButtons.quickPress=false;
   s.padCommand={key:'stunts'};panelButtons.thumbQueued=true;
  }
  if(previous){panelButtons.scout.length=0;dress(shell,off);overlayShown(s,'stunts',false);}
  previous='';
  if(!panelButtons.quickVisible)dress(quick,off);
  else if(miami){
   // Keep the shortcut by Menu, clear of the clock, the stick and
   // Spawn's right-hand rail. On portrait phones it sits below Menu.
   const compact=sw<670||sh<490;
   const deck=!phone&&sw>=900&&sh>=560;
   const pad=Math.round(deck?Math.max(18,Math.min(34,sw*.024,sh*.031)):Math.max(10,Math.min(42,sw*.028,sh*.045)));
   const right=Math.max(canvas.width-x-sw+pad,menuRail()+10);
   const beneath=sw<585;
   const height=phone||!compact?44:36;
   const label=keyLabel('stunts');
   write(quick,!phone&&sw>=760&&label.length<=8?'City guide    '+label:'City guide');
   dress(quick,abs+tap+fold+'z-index:36;top:'+(y+pad+(beneath?height+7:0))+'px;right:'+(right+(beneath?0:phone||sw<670?100:153))+
    'px;height:'+height+'px;padding:0 '+(phone?13:15)+'px;border:1px solid #ffffff3b;border-radius:6px;font:730 '+(compact?13:14)+
    'px sans-serif;color:#fffdf6;white-space:pre;background:#10191fde;box-shadow:0 3px 10px #09090835;&:hover{background:#213b43;}&:active{background:#ffc451;color:#0a1f28;}');
  }
  else{
   write(quick,phone?'STUNTS':keyLabel('stunts').toUpperCase()+'    STUNTS');
   dress(quick,abs+tap+fold+'top:calc(env(safe-area-inset-top) + '+(phone?head:26)+'px);left:'+(phone?148:Math.max(12,w*.5-69))+'px;width:'+(phone?86:138)+'px;height:'+(phone?42:32)+'px;border-radius:5px;font:800 12px sans-serif;letter-spacing:.6px;background:#101923ca;color:'+gold+';');
  }
  return;
 }
 if(!previous)overlayShown(s,'stunts',true);
 dress(quick,off);
 const route=cam.miami?miamiTour:stunts;
 const j=cam.index,q=route[j],visit=cam.miami?'':invitation(q.id);
 const target=cam.miami?q.id:stuntTarget(q.id,visit);
 const hit=cam.box;cam.box=null;
 if(hit===back)queuePanel(cam,'cancel');
 else if(hit===go||hit===names[j]){
  if(target===cam.shown&&!cam.changed)queuePanel(cam,'take');
  else cam.changed=true;
 }else if(hit===before||hit===after)queuePanel(cam,'step',hit===before?-1:1);
 else if(hit)queuePanel(cam,'jump',names.indexOf(hit));
 // Extra draws during a rotation can precede delivery of a tap.
 // A changed target cancels the tap even if the old one returns.
 if(cam.shown!==target){
  cam.refused=-1;
  if(cam.take){cam.take=false;cam.changed=true;}
 }
 if(cam.changed)cam.updated=time.now+2;
 cam.shown=target;cam.changed=false;
 const updated=cam.updated>time.now;
 const refused=cam.refused>time.now;
 const drop=s.tractor&&(q.id==='train'||!visit&&(q.id==='race'||q.id==='crane'||q.id==='contract'));
 // Spawn's social buttons can arrive a few frames after a resize.
 // Leave the right column open even while their bounds are pending.
 const inset=cam.miami&&!usingPad?Math.max(rail()+9,w<1070?59:0):0;
 const token=[x,y,w,h,j,visit,phone,refused,updated,drop,cam.miami,inset,keyRevision()].join('/');
 if(previous===token)return;
 previous=token;
 // Only currently displayed rows can take a press. Rotation or a
 // smaller safe area can remove the formerly visible end of the list.
 const buttons=panelButtons.scout;
 buttons.length=0;buttons.push(back,go);
 const border=short?17:Math.min(58,Math.max(20,w*.046)),pad=brow()+(short?16:Math.min(49,h*.056));
 const bottom=short?13:Math.min(39,h*.043),height=tight?44:62;
 const width=Math.min(w-2*border,portrait?421:Math.max(301,Math.min(468,w*.394)));
 const stacked=usingPad&&w<365;
 const actionY=h-bottom-height-(short?stacked?71:55:83),actionH=short?39:49;
 const condensed=usingPad&&h<(stacked?395:345);
 const point=short?usingPad?14:13:tight?15:17;
 const rows=usingPad&&width<280?(width<235?5:4):portrait||tight||w<1120?3:2;
 const copyY=condensed?actionY-6:actionY-rows*(point+6)-(short?10:19);
 const type=Math.min(q.title.length>12?62:83,Math.max(26,width*1.74/q.title.length),Math.max(32,h*.092));
 const top=copyY-type*1.14-(short?7:11);
 const right=portrait?border:Math.max(border+8,inset);
 const safe=portrait?'linear-gradient(0deg,#050d15fc 0%,#08101aef 24%,#08131cbe 41%,#07131b00 70%,#030b1377 100%)':
  'linear-gradient(0deg,#060d14e8,#06111b00 32%),linear-gradient(90deg,#060d14ec 0%,#07121cca 20%,#0a152073 40%,#09142500 70%),linear-gradient(#08132066,#06121a00 21%)';
 const bounds=usingPad?at(x,y)+'width:'+px(w)+'height:'+px(h):abs+'inset:0;';
 dress(shell,bounds+'z-index:4000;background:'+safe+';color:'+white+';font-family:sans-serif;');
 const minimal=w<(cam.miami?490:405);
 write(caption,cam.miami?'MIAMI   /   CITY GUIDE':'STUNTS');
 write(logo,cam.miami&&minimal?'MIAMI    /    CITY GUIDE':'AFTERSHOCK');
 // The compact north-up diagram shares the current street view.
 // It is built only on a stop or layout change, never per frame.
 const chartW=Math.round(Math.min(238,w*(portrait?.285:.192),h*(portrait?.195:.295)));
 const chartY=pad+(minimal?44:56);
 const limit=portrait?top-40:h-height-bottom-104;
 if(cam.miami&&chartW>=92&&chartY+chartW*1.126<limit){
  if(!cam.chart)cam.chart={};
  const map=guideChart(j,chartW,cam.chart),fill=abs+'inset:0;';
  dress(chart,at(portrait?border:w-Math.max(inset,border)-chartW,chartY)+map.shell);
  for(let i=0;i<strips.length;i++)dress(strips[i],fill+map.parts[i]);
  dress(spot,fill+map.spot);
  dress(north,abs+'right:6%;top:6%;color:#fffaf0;font:800 '+(chartW<140?10:12)+'px monospace;');
 }else dress(chart,off);
 const size=minimal?13:tight?15:18;
 const split=minimal?0:tight?151:178;
 dress(logo,at(border,pad)+shadow+'font:900 '+size+'px sans-serif;letter-spacing:'+(minimal?1.25:2)+'px;white-space:nowrap;color:'+white+';');
 dress(bar,minimal?'display:none;':at(border+split,pad+1)+'background:'+gold+';width:3px;height:'+(tight?15:19)+'px;transform:skew(-16deg);');
 dress(caption,minimal?'display:none;':at(border+split+15,pad+(tight?1:2))+mono+shadow+'font-size:'+(tight?12:14)+'px;color:'+gold+';');
 const lineTop=top-(short?19:27);
 if(usingPad&&lineTop<pad+35)dress(logo,dress(bar,dress(caption,off)));
 dress(back,abs+'right:'+px(right)+'top:'+px(usingPad?Math.min(pad-7,lineTop-9):pad-7)+tap+fold+'width:'+(phone?74:102)+'px;height:36px;background:#0b152198;border-radius:3px;font:700 '+(usingPad?14:13)+'px sans-serif;color:white;');
 write(back,controller.active?glyph('B')+'  Back':keyHints(phone?'Back':'E    Back'));
 dress(place,at(border,lineTop)+mono+shadow+'font-size:'+(usingPad?14:tight?11:13)+'px;color:'+gold+';');
 write(place,updated&&!refused&&condensed?'Updated':usingPad?number(j)+' / '+route.length+(w<430?'':'    ·    '+q.place):number(j)+'   /   '+q.place);
 dress(title,at(border-2,top)+shadow+'font:900 '+Math.round(type)+'px sans-serif;line-height:1.08;letter-spacing:'+(-.051*type).toFixed(2)+'px;white-space:nowrap;color:'+white+';');
 write(title,q.title);
 dress(intro,condensed?off:at(border,copyY)+shadow+'font:500 '+point+'px sans-serif;line-height:'+px(point+6)+'width:'+px(width)+'color:#f4f3ee;');
 write(intro,refused?unavailable(visit):updated?'Action changed. Check the new prompt and press again.':q.copy);
 const actionW=stacked?w-2*border:Math.min(w-2*border-(usingPad?86:tight?119:8),tight?195:232);
 dress(go,at(border,actionY)+tap+fold+'width:'+px(actionW)+'height:'+px(actionH)+'border-radius:3px;background:'+gold+';color:#111a20;font:800 '+(short?14:16)+'px sans-serif;');
 const action=drop?(visit?'Drop & watch':'Drop & start'):visit||q.verb;
 write(go,controller.active?glyph('A')+'  '+action:action+(phone||tight?'':'     '+(keyLabel('stunts')==='Enter'?'↵':keyLabel('stunts'))));
 write(alt,keyHints(q.key));
 dress(alt,controller.active||phone||tight?off:at(border+actionW+21,actionY+16)+mono+shadow+'font-size:12px;color:#eee9dfc9;');
 dress(before,dress(after,off));dress(keyline,off);
 // A focus ring needs room around the number. Keep the original
 // button indices when the visible window moves or the glass turns.
 const count=usingPad?Math.max(1,Math.min(route.length,Math.floor((w-2*border)/(tight?43:142)))):route.length;
 const first=Math.max(0,Math.min(route.length-count,j-Math.floor(count*.5)));
 const navW=(w-2*border)/count;
 if(usingPad){
  write(keyline,glyph('D')+' Browse');
  const cue=stacked?at(border,actionY+actionH+3)+'width:'+px(actionW)+'height:22px;':
   abs+'right:'+px(border)+'top:'+px(actionY)+'height:'+px(actionH);
  dress(keyline,cue+fold+shadow+'font:700 14px sans-serif;color:'+white+';');
 }else if(tight){
  buttons.push(before,after);
  const start=w-(portrait?border:Math.max(border,inset));
  dress(before,at(start-98,actionY)+tap+fold+'height:'+px(actionH)+'width:45px;font:600 28px sans-serif;color:white;background:#ffffff20;border-radius:4px;');
  dress(after,at(start-45,actionY)+tap+fold+'height:'+px(actionH)+'width:45px;font:600 28px sans-serif;color:white;background:#ffffff20;border-radius:4px;');
 }else{
  write(keyline,'←  →    Browse');
  dress(keyline,abs+'right:'+px(border)+'bottom:'+px(bottom+height+50)+mono+shadow+'font-size:12px;color:#fff9ec;');
 }
 for(let i=0;i<names.length;i++){
  const b=names[i],selected=j===i;
  if(i<first||i>=first+count){dress(b,off);continue;}
  buttons.push(b);
  dress(b,at(border+(i-first)*navW,h-bottom-height)+tap+fold+'width:'+px(navW-5)+'height:'+px(height)+
   'border-top:'+(selected?'3px solid '+gold:'2px solid #ffffff4d')+';color:'+(selected?gold:'#fdfaf1df')+';font:700 '+(usingPad?14:tight?13:Math.max(11,Math.min(16,navW*.094)))+'px sans-serif;white-space:nowrap;'+shadow+
   (usingPad&&selected?'background:#233447;border-radius:5px;'+focusRing:''));
  write(b,tight||!usingPad&&navW<88?number(i):route[i].title);
 }
}
