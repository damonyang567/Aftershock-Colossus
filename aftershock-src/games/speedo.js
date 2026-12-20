import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad,glyph,releaseHint} from './pad.js';
import {gaugePosition} from './padHud.js';
// Closing distance comes from the axle, not a timer. A missed light
// or a spin can put a car beside the train instead of above it.
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';
const off="display:none;pointer-events:none;",abs="position:absolute;pointer-events:none;";
const lime="#91ffc4",tangerine="#ff865e",cream="#fff5de",gold="#ffc455";
function box(text="",children=[]){
 const b={style:off};if(text)b.text=text;if(children.length)b.children=children;return spawn(b);
}
const label=box(" "),head=box(" "),copy=box(" "),reading=box(" "),scale=box(" ");
const goal=box("",[label,head,copy]);
const controls=box(" ");
const tip=box(" "),mark=box(),zone=box(),track=box("",[zone,mark]),dial=box("",[reading,scale,tip,track]);
const clamp=x=>Math.max(0,Math.min(1,x));
const shadow="text-shadow:0 2px 6px #091321ab;";
let visible=false;
export function speedo(q,show,phone,small,wide,stage){
 if(!q||!show||s.reset||s.syncing||s.showStats){
  if(visible){dress(goal,dress(dial,dress(controls,off)));visible=false;}
  return;
 }
 visible=true;
 const compact=small||wide||phone,mine=q.owner===s.owner,done=q.done>=0,ground=q.stage==='ready'||q.stage==='rolling';
 const meters=Math.max(0,Math.round(q.z-9.65)),retry="New car next round   ·   "+(phone?"EXIT":"E to exit");
 const click=phone?"Tap BURN":"Click";
 let name="Jump the money train",line=phone?"Tap GO to start":"W or click to go   ·   Space brakes",tag="REDLINE    /    8TH AVE",color=gold;
 let data=Math.round(q.speed*3.6)+"",unit="KM/H",cmd=mine?"Fire on green":"Chase camera";
 if(done){
  const tower=q.reason==='tower',rail=q.reason==='rail';
  tag=tower?"REDLINE    /    NORTH PIER":rail?"REDLINE    /    RAIL STRIKE":"REDLINE    /    RUN OVER";
  name=tower?"Tower hit":rail?"Rail strike":q.reason==='short'?"Fell short":q.reason==='exit'?"Bailed out":"Car wrecked";
  color=tower?lime:tangerine;
  if(rail&&q.down)name="Train wreck";
  line=retry;data=q.score?"$"+String(q.score).replace(/\B(?=(\d{3})+(?!\d))/g,","):Math.round(q.span)+" m";
  unit="";cmd=tower?"Cleared the line   ·   "+Math.round(q.span)+" m flight":rail?(q.down?q.down+" cars derailed":"Launch earlier"):q.crossed?"Launch closer to the tracks":"Fire before the crossing";
  if(q.ready){
   name="Tower breached";
   line=mine?(phone?"Tap BLOW to level North Pier":"Click to bring down North Pier"):"Waiting for the driver";
   cmd="$500,000 if the roof falls";
  }else if(q.demo>=0){
   name=q.fallen?"North Pier down":q.demo<86?"Charges armed":"Bring it down";
   color=q.fallen?lime:gold;
   line=q.fallen?retry:q.demo<86?(q.charges+" charges   /   "+((86-q.demo)/60).toFixed(1)+" s"):"Roof height   "+Math.round(q.roof)+" m";
   cmd=q.fallen?"$500,000 collapse bonus":Math.round(q.span)+" m flight";
  }
 }else if(q.stage==='rolling'){
  tag="REDLINE    /    APPROACH";
  const close=q.z>3.1&&q.z<9.65;
  color=close?lime:q.z<=3.1?tangerine:cream;
  line=mine?(close?click+" now":q.z<=3.1?"Too late for a clean jump":click+" when the marker turns green"):"Following the driver";
  cmd=close?"FIRE":q.z<=3.1?"LATE":q.z<17?"READY":meters+" m to launch";
 }else if(!ground){
  tag="REDLINE    /    AIRBORNE";color=q.crossed?lime:gold;
  name=q.crossed?"Hit the glass tower":"Clear the train";
  line=q.crossed?("North Pier   ·   "+Math.max(0,Math.round(q.z+91.16))+" m"):phone?"Steer with the stick":"A / D    Trim in the air";
  data=q.air.toFixed(2);unit="SEC";
  cmd=Math.round(q.span)+" m   /   "+q.y.toFixed(1)+" m high";
 }
 if(!mine&&!done)line=phone?"EXIT to leave":"Spectating    ·    E to exit";
 const waiting=stage==='waiting';
 if(!pad.active)dress(controls,off);
 if(waiting){name='Waiting for car…';line=pad.active||phone?'':'E to exit';}
 else if(stage==='launching'){line='Launching…';cmd='';}
 else if(stage==='firing')line='Firing charges…';
 else if(stage==='queued')line='Detonation queued';
 else if(stage==='queue')line=pad.active?releaseHint()||glyph('RT')+' Queue detonation':phone?'Tap QUEUE':'Click to queue detonation';
 else if(pad.active){
  if(!mine){line='Spectating';if(!done)cmd='Chase camera';}
  else if(stage==='tower'||stage==='ready'||stage==='rolling')line=releaseHint()||glyph('RT')+' '+
   (stage==='tower'?'Detonate':stage==='ready'?'Start':q.z<=3.1?'Late launch':q.z<9.65?'Launch now':'Launch on green');
  else if(!done&&!q.crossed)line=glyph('L')+' Steer in the air';
  else if(done&&(q.demo<0||q.fallen))line='New car next round';
 }
 const [x,y,w,h]=canvas.safeArea,usable=Math.min(w,canvas.width-x-rail());
 const f=compact?15:23,g=pad.active?14:compact?10:12;
 const inset=pad.active||phone,margin=compact?15:32;
 const positionCard=inset?'left:'+(x+margin)+'px;top:'+(y+brow()+(h<325?5:margin))+'px;max-width:'+(usable-margin*2)+'px;':
  'left:'+margin+'px;top:calc(env(safe-area-inset-top) + '+(brow()+margin)+'px);';
 dress(goal,abs+positionCard+"padding:"+(compact?"9px 14px":"13px 21px 14px")+";display:flex;flex-direction:column;gap:4px;background:linear-gradient(98deg,#0c151ff2,#0c151fa9);border-left:3px solid "+color+";border-radius:1px 5px 5px 1px;");
 dress(label,pad.active&&h<340?off:"font:800 "+g+"px monospace;letter-spacing:1px;color:"+color+";");write(label,tag);
 dress(head,"font:850 "+f+"px sans-serif;color:white;");write(head,name);
 dress(copy,"font:600 "+(compact?pad.active?14:12:15)+"px sans-serif;color:"+cream+";");write(copy,pad.active?line:keyHints(line));
 const width=compact?pad.active?214:174:305;
 const position=pad.active?gaugePosition(controls,waiting?['X','Exit','Start','Pause']:mine&&!done?
   ground&&stage!=='launching'?['L',stage==='rolling'?'↑ Go  ↔ Steer':'Steer','LT','Brake','Y','Camera','X','Exit']:
   ['L','Steer','Y','Camera','X','Exit']:['Y','Camera','X','Exit']):
  phone&&wide?"top:calc(env(safe-area-inset-top) + 109px);left:15px;":phone?"top:calc(env(safe-area-inset-top) + "+(brow()+170)+"px);left:16px;":"bottom:49px;left:50%;transform:translateX(-50%);";
 dress(dial,waiting?off:abs+position+"padding:8px 16px 10px;width:"+width+"px;display:flex;gap:6px;align-items:baseline;justify-content:center;flex-wrap:wrap;background:linear-gradient(105deg,#10192391,#101923de,#10192391);border-radius:5px;");
 dress(reading,"color:white;font:900 "+(compact?22:34)+"px sans-serif;"+shadow);write(reading,data);
 dress(scale,unit?"font:700 "+g+"px monospace;color:"+cream+";":off);write(scale,unit);
 dress(tip,"color:"+color+";font:700 "+(compact?pad.active?14:13:16)+"px sans-serif;text-align:center;"+shadow);
 write(tip,cmd);
 dress(track,ground?"position:relative;width:100%;height:6px;margin:4px 0;background:#ffffff42;":off);
 dress(zone,abs+"inset:0 11.09% 0 77%;background:"+lime+";");
 dress(mark,abs+"width:3px;height:14px;top:-4px;left:"+(100*clamp((52-q.z)/55))+"%;background:#fff;box-shadow:0 1px 4px #0f2035;");
}
