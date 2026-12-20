import {pad,glyph,releaseHint} from './pad.js';
import {panelButtons} from './padMenu.js';
import {dress,write} from './kept.js';
import {keyHints,keyLabel} from './bindings.js';
import {rail} from './rounds.js';
// Interface for the tabletop example. Keep the specimen clear.
import {state as s} from '../state.js';
const off="display:none;pointer-events:none;";
const fixed="position:absolute;pointer-events:none;";
const row="display:flex;align-items:center;";
const center=row+"justify-content:center;";
const chalk="#fcf0d8",gold="#f1be70",ink="#152124",dark="#101b1ee8";
const head="font:700 12px monospace;letter-spacing:1.6px;color:"+gold+";";
const hand="font:600 14px sans-serif;color:"+chalk+";";
function text(value,style,press=false,children=null){
 const o={style};
 if(value)o.text=value;if(press)o.press={};if(children)o.children=children;
 return spawn(o);
}
const title=text("IMPRINT    /    01",head);
const amount=text("Find the shell",hand),condition=text("Intact",hand);
const metrics=text("",off,false,[title,amount,condition]);
const timer=text(" ",off);
const ring=text("",off);
const info=text(" ",off);
const guides=text(" ",off);
const names=['Pick','Brush','Chisel'],actions=['one','two','three'];
const tools=names.map((label,i)=>text((i+1)+'  '+label,off,true));
const bar=text("",off,false,tools);
const exit=text("Y   City",off,true),reset=text("Hold X   Restart",off,true);
panelButtons.dig=[exit,reset,...tools];
const instruction="Clear 95% of the shell. Keep 90% intact.";
let visible=false,round,owner,result;
export function tray(){
 // The toolbar belongs to one specimen. A choice lives only until
 // the next walk, never in the city's shared tool or respawn queue.
 panelButtons.digPick=null;
 const live=s.game===3&&s.ready&&!s.loading&&!s.entering&&!s.pendingReset&&!s.respawn&&
  !s.hidden&&!s.playing&&!s.padPanel&&!s.bindingOpen&&!s.armory;
 if(!live){
  if(s.game===3&&!s.hidden)s.reset=0;
  if(visible){
   for(const q of [metrics,info,timer,guides,ring,bar,exit,reset,...tools])dress(q,off);
   visible=false;
  }
  return;
 }
 const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
 const p=s.status,small=width<640,short=h<470,tight=width<348;
 const state=p?.result||0,pc=Math.min(100,Math.floor((p?.clear||0)*100+.00001)),ok=Math.min(100,Math.floor((p?.intact||0)*100+.00001));
 // A result can arrive after the desk has already sampled Help.
 if(state)s.help=false;
 if(visible&&!s.help&&!s.syncing&&round===s.resetTick&&owner===s.owner&&result===state){
  const i=panelButtons.digHit;
  if(i>=0)panelButtons.digPick={key:i===0?'other':i===1?'restore':i-2,owner,round,result};
 }
 visible=true;round=s.help||s.syncing?null:s.resetTick;owner=s.owner;result=state;
 const inset=tight||short?7:small?15:29,top=y+inset,right=canvas.width-x-width+inset;
 const strip="left:"+x+"px;width:"+width+"px;";
 const bottom=canvas.height-y-h+(short?8:small?20:27);
 const panel="background:"+dark+";border:1px solid #ffefd023;border-radius:8px;";
 dress(metrics,fixed+"top:"+top+"px;left:"+(x+inset)+"px;display:flex;flex-direction:column;gap:6px;"+panel+"padding:"+(tight||short?"6px 8px;":small?"10px 13px;":"14px 18px;"));
 write(amount,pc+"% exposed");dress(amount,"font:700 "+(tight?15:small?18:25)+"px sans-serif;color:"+chalk+";");
 write(condition,ok+"% intact");dress(condition,"font:600 14px sans-serif;color:"+(ok<93?"#ff967a":"#b4d8be")+";");
 const touch=pointer.touch&&!pad.active,height=touch?48:small?44:38;
 const button="right:"+right+"px;pointer-events:auto;"+center+panel+hand+"height:"+height+"px;padding:0 "+(tight?7:15)+"px;";
 dress(exit,fixed+"top:"+top+"px;"+button);write(exit,pad.active?glyph('Y')+'  City':keyHints(small||touch?"City":"Y    City"));
 dress(reset,fixed+"top:"+(top+height+5)+"px;"+button);write(reset,pad.active?'Hold '+glyph('X')+'  Restart':keyHints(small||touch?"Restart":"Hold X    Restart"));
 dress(bar,fixed+strip+"bottom:"+bottom+"px;"+center+"gap:5px;");
 for(let i=0;i<3;i++){
  const active=s.tool===i;
  write(tools[i],pad.active||touch?names[i]:keyLabel(actions[i])+'  '+names[i]);
  dress(tools[i],"pointer-events:auto;"+center+"height:"+(small||touch?48:42)+"px;padding:0 "+(tight?6:small?13:21)+"px;font:700 15px sans-serif;border-radius:6px;border:1px solid #ffffff32;color:"+(active?ink:chalk)+";background:"+(active?gold:dark)+";");
 }
 const d=pad.active&&!s.cursorValid?7:Math.max(6,s.cursorR||0);
 const cursor=(pad.active||s.cursorValid&&!pointer.touch)&&!state&&!s.help;
 dress(ring,cursor?fixed+"left:"+(s.cursorX-d)+"px;top:"+(s.cursorY-d)+"px;width:"+2*d+"px;height:"+2*d+"px;border-radius:50%;border:2px "+(s.cursorValid?"solid #fff7df":"dashed #ffbe5b")+";box-shadow:0 0 0 1px #14201e91;":"display:none;");
 const note=fixed+strip+"text-align:center;color:"+chalk+";white-space:pre-wrap;line-height:20px;text-shadow:0 1px 3px #000e;";
 const offset=bottom+(small||touch?54:48);
 const release=releaseHint();
 const over=short&&cursor&&s.cursorY+d>canvas.height-offset-30;
 const hint=pad.active?release||glyph(pad.standard?'R':'L')+' Aim    '+glyph('RT')+' Dig    '+
  (width>=480?glyph('LT')+' Fine    ':'')+glyph('RB')+' Next    '+glyph('Start')+' Pause':
  (p?.strokes||0)<3?instruction:s.tool===1?"Drag to brush away loose stone":s.tool===0?"Tap along the edge. Watch for the shell.":"Use on thick stone, away from the shell.";
 dress(guides,s.help||state||!release&&short&&(!pad.active||over)?off:note+"bottom:"+offset+"px;font:650 14px/1.4 sans-serif;"+(pad.active?"background:#101b1ee8;padding:3px 0;":""));
 write(guides,hint);
 dress(info,s.help||state?fixed+"top:39%;left:0;right:0;text-align:center;font:700 "+(small?17:23)+"px sans-serif;color:"+chalk+";white-space:pre;line-height:30px;padding:22px 0;background:#102124c9;":off);
 if(state)dress(info,fixed+"left:50%;transform:translateX(-50%);"+(small?"bottom:calc(env(safe-area-inset-bottom) + 94px);":"top:calc(env(safe-area-inset-top) + 28px);")+panel+"text-align:center;font:700 "+(small?16:19)+"px sans-serif;white-space:pre;line-height:24px;color:"+(state>0?"#c4edcf":"#ffbb95")+";padding:11px 21px;");
 if(state)write(info,state>0?"Shell uncovered\n"+ok+"% intact   ·   "+p.strokes+" strokes":"Shell fractured\nRestart to try again");
 else if(s.help)write(info,instruction+"\n"+tools.map(tool=>tool.text).join("       ")+(pad.active?"\n"+glyph('RT')+" Dig    "+glyph('B')+" Close":"\nDrag to excavate. Scroll to zoom.\nH    Close"));
 const empty=time.now<s.until&&s.notice==="Fire a shot to record a replay";
 dress(timer,s.reset||s.syncing||empty?note+"top:28%;font:700 16px sans-serif;":off);
 if(s.reset||s.syncing||empty)write(timer,s.syncing?"Restoring specimen…":s.reset?"Restarting   "+Math.min(100,Math.round(s.reset*95))+"%":"Dig a little longer to record a replay");
}
