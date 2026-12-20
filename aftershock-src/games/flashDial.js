import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad,glyph,releaseHint} from './pad.js';
import {stuntStrip} from './padHud.js';
import {panelButtons,queuePanel} from './padMenu.js';
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';

const off='display:none;pointer-events:none;',fix='position:absolute;pointer-events:none;box-sizing:border-box;';
const cream='#fff8e9',gold='#ffbf54',red='#ff9671',mint='#7bffc4',ink='#06131d';
const shade='text-shadow:0 1px 4px #071420,0 2px 12px #010811cf;';
const mono='font:700 12px ui-monospace,monospace;letter-spacing:1.15px;white-space:pre;';
const center='display:flex;align-items:center;justify-content:center;text-align:center;';
const box=(tap=false)=>spawn(tap?{style:off,text:' ',press:{}}:{style:off,text:' '});
const stripe=box(),name=box(),headline=box(),readout=box(),guide=box(),cue=box();
const bar=box(),track=box(),zone=box(),tick=box(),flag=box(),dial=box();
const eye=box(true),start=box(true),bye=box(true);
const labels=[stripe,name,headline,readout,guide],controls=[eye,start,bye],views=[eye,bye];
const meter=[bar,track,zone,flag,tick,dial];
const holder=spawn({style:off,children:[...labels,...meter,cue,...controls]});
const px=v=>Math.round(v)+'px;';
const at=(x,y)=>fix+'left:'+px(x)+'top:'+px(y);
const bound=x=>Math.max(0,Math.min(1,x));

function timing(p,leftEdge,w,y,tight,phone){
 const length=Math.min(w-66,tight?328:468);
 const x=leftEdge+(w-length)*.5;
 // Nonlinear graduations enlarge the last few metres without a
 // sudden jump in speed. The needle is the predicted rupture point.
 const scale=d=>.762-Math.sign(d)*.767*Math.log1p(.042*Math.abs(d))/Math.log1p(.042*62);
 const left=scale(2.71),right=scale(-2.71);
 const mark=x+bound(scale(p.gap))*length;
 const late=p.gap< -2.71,on=p.hot;
 dress(bar,at(x-15,y-46)+'width:'+px(length+30)+'height:72px;border-radius:5px;background:#05101ccc;box-shadow:0 4px 16px #050d1529;');
 dress(track,at(x,y)+'width:'+px(length)+'height:5px;background:#e2e9ed52;');
 dress(zone,at(x+length*left,y-3)+'width:'+px(length*(right-left))+'height:11px;background:'+mint+';border-radius:1px;');
 dress(flag,at(x+length*.762-1,y-7)+'width:2px;height:19px;background:'+mint+';');
 dress(tick,at(mark-2,y-8)+'width:4px;height:21px;background:'+cream+';box-shadow:0 0 0 1px #091723,0 2px 6px #050f1e;');
 const gap=Number.isFinite(p.gap)?Math.abs(p.gap):0;
 write(dial,on?'NOW':gap.toFixed(gap<10?1:0)+' M');
 const release=releaseHint();
 dress(dial,length<(release?320:190)?off:at(x+length-69,y-31)+mono+'width:69px;text-align:right;font-size:'+(pad.active?14:tight?11:13)+'px;color:'+(on?mint:late?red:gold)+';');
 write(cue,pad.active?release||(late?'Late · ':'')+glyph('RT')+(on?' Ignite now!':late?' Ignite':' on green'):keyHints(on?'Light it!':late?'Late!  '+(phone?'Tap':'Click')+' to ignite':(phone?'Tap Ignite':'Click')+' in the green'));
 dress(cue,at(x,y-35)+'font:750 '+(tight?15:18)+'px sans-serif;color:'+(on?mint:cream)+';white-space:nowrap;');
}
let shown=false;
export function flashDial(p,phone){
 if(!p&&!shown)return;
 const thumb=panelButtons.flashExit;
 panelButtons.flashExit=p&&phone?bye:null;
 panelButtons.flash=null;
 // Exit is consumed before walk. Keep its command step reserved too.
 if(thumb?.press.pressed)panelButtons.thumbQueued=true;
 if(!p){dress(holder,off);shown=false;return;}
 shown=true;
 const [left,top,width,height]=canvas.safeArea;
 const x=pad.active||phone?left:0,w=pad.active||phone?Math.min(width,canvas.width-left-rail()):canvas.width;
 const h=canvas.height,tight=w<740||h<520;
 const narrow=w<356,short=height<275;
 const safe=x+(tight?18:36),y=(pad.active||phone?top:0)+brow()+(short?7:tight?21:36);
 const waiting=p.trainLost||p.active;
 const q=p.map,ready=p.stage==='ready'&&!waiting,spray=p.stage==='spill'&&!waiting,lit=p.stage==='lit';
 const dry=p.stage==='over',done=p.stage==='done',retry=done||dry;
 const broken=q?.span===true,hit=p.pop>.49||done,success=broken&&hit;
 const warm=success||p.hot&&spray?mint:dry||done&&!success?red:gold;
 const r=q?.down||0;
 dress(holder,fix+'inset:0;overflow:hidden;color:'+cream+';');
 for(const el of meter)dress(el,off);
 dress(stripe,at(safe,y+2)+'width:4px;height:'+(tight?41:50)+'px;transform:skew(-12deg);background:'+warm+';');
 dress(name,at(safe+17,y)+mono+shade+'font-size:'+(pad.active?14:tight?10:12)+'px;color:'+warm+';');
 write(name,narrow?'10 / FLASH POINT':'10     /     FLASH POINT'+(tight?'':'      ·      JUNCTION 2'));
 dress(headline,at(safe+15,y+(tight?16:18))+shade+'font:800 '+(tight?21:29)+'px sans-serif;letter-spacing:-.69px;white-space:nowrap;');
 const miss=q?.at==null?'':Math.abs(q.at-2).toFixed(1)+' m '+(q.at<2?'early':'late');
 write(headline,success?'Junction 2 down':dry?'Run ended':done?(miss||'Missed the junction'):hit?'Train derailed':p.stage==='rupture'?'Rupture':lit?'Trail lit':spray?'Tank pierced':'Drop the viaduct');
 dress(readout,spray&&height<280?off:at(safe+16,y+(tight?48:58))+mono+shade+'font-size:'+(pad.active?14:tight?10:12)+'px;color:'+cream+';');
 const cars=r+' CAR'+(r===1?'':'S'),pressure=Math.round(100*(q?.pressure||0))+'% PRESSURE';
 write(readout,hit?cars+(narrow?' OFF RAILS':' OFF THE RAILS    /    '+Math.round((q?.lost||0)*.001)+' t'):
  spray?(narrow?'':Math.round(p.speed*3.6)+' KM/H    /    ')+pressure:ready?'FUEL CAR   17':'');
 const bottom=pad.active?stuntStrip(guide,['Y',p.high?'Chase':'Aerial','X','Exit'])+18:phone?h-top-height+83:tight?55:78;
 if(spray)timing(p,x,w,h-bottom-20,tight,phone);
 else{
  const words=waiting?'Waiting for train…':ready?(phone?'Tap Pierce to start':'Click to pierce the moving tank'):retry?'Another train next round':'';
  write(cue,pad.active&&ready&&!waiting?releaseHint()||glyph('RT')+' Pierce the tank':keyHints(words));
  dress(cue,words?fix+center+'bottom:'+px(bottom)+'left:'+px(x+w*.5)+'transform:translateX(-50%);max-width:95%;border-radius:4px;font:700 '+(tight?14:16)+'px sans-serif;padding:10px 17px;background:#08131ec7;white-space:nowrap;':off);
 }
 if(!pad.active){
  dress(guide,phone?off:fix+center+mono+shade+'left:0;right:0;bottom:'+(tight?18:32)+'px;font-size:'+(tight?10:12)+'px;');
  write(guide,keyHints('F   '+(p.high?'Chase':'Aerial')+'        E   Exit'));
 }
 if(phone){
  // Keep Exit and Camera in their own slots when the tank changes.
  panelButtons.flash=ready||spray?controls:views;
  const buttons=[[bye,'Exit'],[eye,p.high?'Chase':'Aerial']];
  if(ready||spray)buttons.push([start,ready?'Pierce':'Ignite']);
  else dress(start,off);
  const size=Math.min(100,Math.floor((w-20)/3));
  for(const [i,[el,label]] of buttons.entries()){
   write(el,label);
   dress(el,at(x+(w-size*3)*.5+i*size,top+height-64)+center+'width:'+px(size-5)+'height:48px;border-radius:5px;font:700 14px sans-serif;pointer-events:auto;'+
    (el===start||el===bye&&retry?'background:'+warm+';color:'+ink+';':'background:#06111bd6;color:white;'));
  }
  if(thumb&&eye.press.pressed)queuePanel(s.touch,'fly');
  // Compare the action under the thumb before queuing it. Flash
  // rechecks the live tank on delivery in the next walk step.
  if(thumb&&start.press.pressed&&!p.blockTap&&(ready||spray))queuePanel(s.touch,'fire');
 }else for(const el of controls)dress(el,off);
}
