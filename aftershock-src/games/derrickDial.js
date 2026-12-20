import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad,glyph,releaseHint} from './pad.js';
import {gaugePosition} from './padHud.js';
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';
const off="display:none;pointer-events:none;",abs="position:absolute;pointer-events:none;";
const gold="#ffcb59",lime="#88ffc2",warm="#f9f3e5",orange="#ff9a79";
function cell(children=null){
 return spawn(children?{style:off,children}:{style:off,text:' '});
}
const tag=cell(),title=cell(),tip=cell(),card=cell([tag,title,tip]);
const controls=cell();
const value=cell(),unit=cell(),note=cell(),ink=cell(),band=cell([ink]),readout=cell([value,unit,note,band]);
let shown=false;
function commas(v){return String(v).replace(/\B(?=(\d{3})+(?!\d))/g,",");}
export function derrickDial(q,ui,phone,small,wide,stage){
 if(!ui||!q||s.reset||s.syncing||s.showStats){
  if(shown){dress(card,dress(readout,dress(controls,off)));shown=false;}
  return;
 }
 shown=true;
 const compact=small||phone||wide,waiting=stage==='waiting'||stage==='connecting';
 const owner=q.owner===s.owner,ready=!q.id,ended=q.cut>=0,now=q.hit>=0&&q.hit<=32;
 const startHint=phone?'Tap SWING to release':'Click to release   ·   F camera';
 let name='Drop the tower',guide=startHint,ident='NORTH PIER',accent=gold;
 let number=q.mass?(q.mass*.001).toFixed(1):'…',meter='TONNES',message='Blow the charge on impact';
 let ratio=-1;
 if(ended){
  const clean=q.direct&&q.charges>0,willFall=clean&&!q.fallen&&q.burst<670;
  name=q.fallen?(q.gantry?'Clean drop':'Tower down'):willFall?q.fuse>0?'Perfect hit':'Watch the roof':q.stage==='released'?'Cable parted':q.hit>=0?'Late detonation':'Missed the column';
  ident=clean?'RELAY TOWER':'NORTH PIER';
  accent=q.fallen?lime:willFall?gold:orange;
  number=commas(q.dropped);meter='t';message='released';
  if(willFall&&q.fuse>0)message=q.charges+' column charges';
  else if(willFall)message='Roof   '+Math.round(q.height)+' m';
  else if(q.fallen)message=q.gantry?'Crane saved':'Crane crushed';
  guide=willFall?'Impact   '+Math.round(q.work*.001)+' kJ':'Back next round   ·   '+(phone?'EXIT':'E to exit');
  if(willFall)guide+=phone?'   ·   CAM':'   ·   F camera';
 }else if(!ready){
  ident='DERRICK 09';
  name=now?'Fire now':q.hit>=0?'Trigger missed':'Fire on impact';
  accent=now?lime:q.hit>=0?orange:warm;
  guide=now?(phone?'Tap BLAST':'Click to blow the charge'):q.hit>=0?(phone?'Tap BLAST to detonate':'Click to detonate'):phone?'Arrows hoist   ·   Stick steers':'W / S hoist   ·   A / D steer';
  number=q.speed.toFixed(1);meter='m/s';
  message=now?(phone?'BLAST':'CLICK'):q.hit>=0?Math.round(q.work*.001)+' kJ impact':Math.round(q.load*.001)+' kN tension';
  ratio=now?(33-q.hit)/33:q.hit>=0?0:Math.max(0,Math.min(1,(50.55-q.x)/20.47));
 }
 if(!ended&&owner&&!ready&&q.hit<0&&q.y>4.75&&q.flight>78){ident='HIGH SWING';guide=phone?'Fire on green to save the crane':'Click on green to save the crane';}
 if(ready)message=phone?'Hoist to save the crane':'Hold W to save the crane';
 if(!owner){
  guide=phone?'Watching   ·   EXIT':'Spectating   ·   F camera   ·   E to exit';
  if(!ended){
   name=ready?'Crane reserved':now?'Tower hit':'Watching the swing';
   if(ready)message='Waiting for operator';
   else if(now)message='Impact';
  }
 }
 if(pad.active){
  if(!owner)guide='Spectating';
  else if(ended)guide=q.direct&&q.charges&&!q.fallen&&q.burst<670?'Impact   '+Math.round(q.work*.001)+' kJ':'Back next round';
  if(owner&&!ended){
   guide=releaseHint()||glyph('RT')+' '+(ready?'Start swing':now?'Detonate now':q.hit>=0?'Detonate':'Detonate on green');
   if(ready)message=glyph('L')+' ↑ Hoist to save the crane';
   else if(now)message='Impact';
  }
 }else dress(controls,off);
 if(waiting){name='Waiting for crane…';guide=pad.active||phone?'':'E to exit';ident='NORTH PIER';accent=gold;}
 else if(stage==='starting')guide='Starting swing…';
 else if(stage==='firing'){name='Firing charge…';guide='';message='';}
 const mono='px monospace;letter-spacing:.9px;',sans='px sans-serif;';
 const top='calc(env(safe-area-inset-top) + ';
 const [x,y,w,h]=canvas.safeArea,margin=compact?15:32;
 const location=pad.active||phone?'left:'+(x+margin)+'px;top:'+(y+brow()+(h<325?5:margin))+'px;max-width:'+
  (Math.min(w,canvas.width-x-rail())-2*margin)+'px;':'left:'+margin+'px;top:'+top+(brow()+margin)+'px);';
 dress(card,abs+location+'display:flex;flex-direction:column;align-items:flex-start;gap:4px;background:linear-gradient(106deg,#0a141df2,#0a141db5);border-radius:1px 5px 5px 1px;padding:'+(compact?'9px 12px':'14px 21px')+';border-left:3px solid '+accent+';');
 write(tag,'DEADWEIGHT    /    '+ident);dress(tag,pad.active&&h<340?off:'color:'+accent+';font:800 '+(pad.active?14:compact?10:12)+mono);
 write(title,name);dress(title,'color:'+(now&&!ended?accent:'#ffffff')+';font:850 '+(compact?16:24)+sans);
 write(tip,pad.active?guide:keyHints(guide));dress(tip,'color:'+warm+';font:600 '+(compact?pad.active?14:12:15)+sans);
 const position=pad.active?gaugePosition(controls,waiting?['X','Exit','Start','Pause']:owner&&!ended?['L','↑↓ Hoist','L','↔ Steer','Y','Camera','X','Exit']:['Y','Camera','X','Exit']):
  phone?(wide?'right:13px;top:'+top+'15px);':'left:15px;top:'+top+(brow()+154)+'px);'):'left:50%;bottom:48px;transform:translateX(-50%);';
 dress(readout,waiting?off:abs+position+'display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:6px;width:'+(compact?pad.active?230:178:302)+'px;padding:'+(compact?'6px 9px':'8px 18px 11px')+';background:linear-gradient(98deg,#08121bba,#08121be3,#08121bba);border-radius:5px;');
 write(value,number);dress(value,'font:850 '+(compact?20:32)+sans+'color:white;font-variant-numeric:tabular-nums;');
 write(unit,meter);dress(unit,'font:700 '+(pad.active?14:compact?10:13)+mono+'color:'+warm+';');
 write(note,pad.active?message:keyHints(message));dress(note,'color:'+accent+';font:750 '+(compact?pad.active?14:12:16)+sans+'margin-left:5px;');
 dress(band,ratio>=0?'position:relative;background:#eef7ff38;width:100%;height:4px;margin-top:3px;':off);
 dress(ink,abs+'left:0;top:0;bottom:0;width:'+(100*Math.max(0,ratio)).toFixed(2)+'%;background:'+(now?lime:gold)+';font-size:0;');
}
