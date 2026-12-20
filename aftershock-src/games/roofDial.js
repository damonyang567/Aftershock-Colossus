import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad as controller,glyph,releaseHint} from './pad.js';
import {stuntStrip} from './padHud.js';
import {panelButtons,queuePanel} from './padMenu.js';
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';
const off='display:none;pointer-events:none;',abs='position:absolute;box-sizing:border-box;pointer-events:none;';
const gold='#ffbd44',ink='#09111b',white='#fffdf5',mint='#91ffd1',red='#ff8662';
const shadow='text-shadow:0 2px 5px #000d,0 0 20px #0006;';
const mono='font:700 12px ui-monospace,monospace;letter-spacing:1.1px;white-space:pre;';
const centre='display:flex;align-items:center;justify-content:center;text-align:center;';
const box=(tap=false)=>spawn(tap?{style:off,text:' ',press:{}}:{style:off,text:' '});
const stripe=box(),name=box(),head=box(),place=box(),guide=box(),cue=box(),lane=box(),zone=box(),needle=box(),step=box();
const buttons=[box(true),box(true),box(true)];
const views=buttons.slice(0,2),exit=buttons.slice(0,1);
const cars=Array.from({length:4},()=>box());
const holder=spawn({style:off,children:[stripe,name,head,place,guide,cue,lane,zone,needle,step,...cars,...buttons]});
const px=x=>Math.round(x)+'px;';
const at=(x,y)=>abs+'left:'+px(x)+'top:'+px(y);
const clamp=x=>Math.min(1,Math.max(0,x));
let on=false,shownAction='',shownGap=-1;
export function roofDial(r,phone){
 const previous=panelButtons.roof;
 if(previous?.some(b=>b.press.pressed))panelButtons.thumbQueued=true;
 panelButtons.roof=null;
 if(!r){if(on)dress(holder,off);on=false;return;}
 const [sx,sy,sw,sh]=canvas.safeArea,inset=controller.active||phone;
 const x=inset?sx:0,w=inset?Math.min(sw,canvas.width-x-rail()):canvas.width;
 const h=canvas.height,tight=w<769||h<531;
 const phase=r.waiting!=null?'waiting':r.action;
 const waiting=phase==='waiting',start=phase==='ready',win=phase==='stopped',loss=phase==='wreck',end=win||loss;
 const braking=phase==='braking',fall=phase==='fall',run=phase==='jump'||phase==='brake';
 const starting=phase==='starting',pulling=phase==='pulling';
 const keys=controller.active?stuntStrip(guide,waiting?['X','Exit']:run?
  ['L','Steer',...(r.next<5?['A','Jump']:['RT','Brake']),'Y','Camera','X','Exit']:
  start||fall?['RT',start?'Run':'Catch','Y','Camera','X','Exit']:['Y','Camera','X','Exit']):0;
 const pad=tight?17:36,top=(inset?sy:0)+brow()+(sh<300?6:tight?21:38);
 const base=phone?sy+sh-106:h-(keys?keys+35:tight?65:86);
 const width=Math.min(w-24,tight?326:398),left=x+(w-width)*.5;
 const side=win?mint:loss||fall?red:gold;
 if(!on){dress(holder,abs+'inset:0;font-family:sans-serif;color:white;');on=true;}
 dress(stripe,at(x+pad,top)+'width:4px;height:'+(tight?40:54)+'px;transform:skew(-9deg);background:'+side+';');
 write(name,(end?'RUNAWAY':start?'KING ST    /    603':'RUNAWAY    /    603'));
 dress(name,at(x+pad+15,top-1)+mono+shadow+'font-size:14px;color:'+side+';');
 write(head,waiting||start||starting?'Runaway':win?'Stopped in time':loss?'Off the rails':fall?'Lost your footing':braking?'Brakes on':pulling?'Pulling brake…':r.close?'Pull the brake':r.next===5&&r.reach<2?'Brake ahead':Math.ceil(r.reach)+' m to the brake');
 dress(head,at(x+pad+14,top+16)+shadow+'font:800 '+(tight?22:32)+'px sans-serif;letter-spacing:-.8px;white-space:nowrap;');
 const info=start||waiting||starting?'':win?r.gap.toFixed(2)+' m to spare':loss?'EAST VIADUCT':Math.round(r.speed*3.6)+' KM/H';
 write(place,info);
 dress(place,w<368?off:abs+'right:'+px(canvas.width-x-w+pad)+'top:'+px(top)+mono+shadow+'color:'+white+';font-size:'+(tight?14:16)+'px;');
 const carsOn=run&&w>489;
 for(let i=0;i<4;i++){
  const el=cars[i],here=3-i,selected=(r.wagon>=0?r.wagon:r.last)===here;
  dress(el,carsOn?at(x+w-pad-112+i*29,top+25)+'width:25px;height:6px;border-radius:1px;background:'+(selected?gold:here>(r.last??3)?mint:'#ffffff73')+';box-shadow:0 1px 4px #0006;':off);
 }
 const queued=r.queued>=0;
 const leap=run&&!r.close&&r.next<5;
 const bright=leap&&r.prompt&&!queued||run&&(r.close||r.next>=5&&r.reach<1.8)||win;
 const text=pulling?'Pulling brake…':start?(phone?'Tap Run. Jump on green.':'Click to run. Click in green to jump.'):fall?(phone?'Tap Catch to rejoin':'Click to catch the train'):end?'Another train next round':braking?Math.max(0,r.gap).toFixed(1)+' m from the gap':
  r.close?(phone?'BRAKE':'Click to brake'):r.reaching?'Reaching for the brake':queued?'Jump set':r.prompt?(phone?'JUMP':'Jump now'):r.next>=5?(r.reach<1.8?'Brake on landing':'Reach the cab'):['First gap','Clear the cage','Vault car','Engine gap','Up to the cab'][r.next];
 const guard=controller.active&&(start||fall||phase==='brake')&&releaseHint();
 write(cue,waiting||starting?'Waiting for train…':guard||(controller.active&&start?glyph('RT')+' Run   ·   Jump on green':keyHints(text)));
 dress(cue,at(left,base-22)+centre+'width:'+px(width)+'height:42px;border-radius:4px;background:'+(bright?mint:'#08121ee6')+';font:800 '+(tight?14:17)+'px sans-serif;color:'+(bright?ink:white)+';white-space:nowrap;');
 if(leap){
  const t=clamp(1-r.delta/6.4);
  dress(lane,at(left,base+18)+'height:5px;width:'+px(width)+'background:#222d39;');
  dress(zone,at(left+.6125*width,base+18)+'height:5px;width:'+px(width*.3875)+'background:'+mint+';');
  dress(needle,at(left+t*(width-4),base+13)+'height:14px;width:4px;background:'+white+';box-shadow:0 2px 7px #000c;');
  dress(step,at(left+13,base-13)+mono+'font-size:14px;color:'+(bright?ink:gold)+';line-height:23px;');
  write(step,'0'+(r.next+1));
 }else dress(lane,dress(zone,dress(needle,dress(step,off))));
 if(!controller.active){
  write(guide,keyHints(waiting?'E   Exit':start?'Space   Run      F   Camera      E   Exit':
   phase==='jump'?'A / D   Steer     Space   Jump     F   Camera     E   Exit':
   phase==='brake'?'Space   Brake      F   Camera      E   Exit':'F   Camera      E   Exit'));
  dress(guide,phone?off:abs+centre+mono+shadow+'left:0;right:0;bottom:'+(tight?16:30)+'px;font-size:'+(w<517?9:12)+'px;');
 }
 if(phone){
  // Keep two fixed slots even when the third action disappears. A
  // tap belongs to the action seen before walk, never its replacement.
  panelButtons.roof=waiting?exit:run||start||fall?buttons:views;
  if(previous?.[1]?.press.pressed&&!waiting)queuePanel(s.touch,'fly');
  else if(previous===buttons&&buttons[2].press.pressed&&!r.blockTap&&phase===shownAction){
   s.touch.roofGap=shownGap;queuePanel(s.touch,'roofTap',phase);
  }
  shownAction=phase;shownGap=r.next;
  const labels=['Exit','Camera',start?'Run':fall?'Catch':phase==='brake'?'Brake':'Jump'];
  const n=panelButtons.roof.length,k=Math.min(106,Math.floor((w-18)/3));
  for(let i=0;i<3;i++){
   const b=buttons[i];
   dress(b,i<n?at(x+(w-3*k)*.5+i*k,sy+sh-64)+centre+'height:48px;width:'+px(k-5)+'border-radius:4px;pointer-events:auto;font:800 14px sans-serif;'+(i===2||i===0&&end?'background:'+gold+';color:'+ink+';':'background:#08121edb;color:white;'):off);
   write(b,labels[i]);
  }
 }else for(const b of buttons)dress(b,off);
}
