import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad,glyph,releaseHint} from './pad.js';
import {armingSeconds,circuitLost} from './firing.js';
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';
const none='display:none;pointer-events:none;';
const base='position:absolute;pointer-events:none;';
const flex='display:flex;align-items:center;';
const section='font:700 11px monospace;letter-spacing:1.3px;';
const sand='#ffd285',red='#ff995f',white='#fffaf0',live='#91ffd4';
function label(text,style=none,children=null){
 const p={style};
 if(text)p.text=text;if(children)p.children=children;
 return spawn(p);
}
const lamps=Array.from({length:18},()=>label(''));
const row=label('',none,lamps);
const sign=label(' '),clock=label(' '),line=label(' ');
const shell=label('',none,[label('',flex+'justify-content:space-between;gap:6px;',[sign,clock]),row,line]);
const note=label(' ');
const comma=q=>(''+q).replace(/\B(?=(\d{3})+(?!\d))/g,',');
export function circuitPanel(ui,mobile,wide){
 const lost=circuitLost(),q=s.status?.block,hub=s.holdCity>0||s.cityConfirm;
 const armed=!!(ui&&!s.syncing&&!s.showStats&&!s.reset&&!s.pendingReset&&(hub||q&&q.tick<1000&&!s.driving&&!s.onboard));
 dress(shell,dress(note,none));
 if(lost)return false;
 const survey=pad.active&&s.blockView&&ui&&!s.padPanel&&!s.showStats&&!s.syncing&&!s.pendingReset;
 if(!armed&&!survey)return false;
 const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
 if(survey){
  dress(note,base+'left:'+(x+width/2)+'px;bottom:'+(canvas.height-y-h+10)+'px;transform:translateX(-50%);width:max-content;max-width:'+(width-14)+'px;background:#081523ed;border-radius:6px;padding:7px 12px;text-align:center;white-space:pre-line;font:700 14px/1.4 sans-serif;color:'+white+';');
  const sticks=glyph('L')+' Fly'+(width<430?'':'    ·    '+glyph('R')+' Look');
  write(note,sticks+'    ·    '+glyph('B')+' Exit view'+(width<340?'\n':'    ·    ')+glyph('Start')+' → Replay');
 }
 if(!armed)return true;
 const small=mobile||wide,ready=q&&q.tick>=0,complete=ready&&q.down===q.count;
 const n=hub?lamps.length:q.count,c=hub?sand:complete?live:ready?sand:red;
 // One lamp for each building with a live firing lead.
 const left=pad.active?x+10:small?16:26;
 const size=pad.active?Math.min(266,width-20):small?202:248;
 // The score stays centred on the full screen, even with a side rail.
 const below=left+size>canvas.width/2-260;
 const top=pad.active?y+(below?66:12)+'px':'calc(env(safe-area-inset-top) + '+(brow()+(small?16:25))+'px)';
 dress(shell,base+'left:'+left+'px;top:'+top+';display:flex;flex-direction:column;gap:6px;width:'+size+'px;padding:'+(small?'9px 11px':'12px 15px')+';border-radius:4px;color:'+white+';background:linear-gradient(105deg,#0b131af2,#131c20cb);border-left:3px solid '+c+';box-shadow:0 4px 18px #0003;');
 dress(sign,(pad.active?'font:800 14px sans-serif;':section)+'color:'+c+';');write(sign,'THE BIG ONE');
 dress(clock,'font:800 '+(small||size<240?15:19)+'px monospace;letter-spacing:-.6px;color:'+white+';');
 const confirm=pad.active&&s.cityConfirm;
 write(clock,confirm?'ARMED '+armingSeconds()+'s':hub?(s.cityConfirm?'ARMED':Math.round(100*s.holdCity)+'%'):ready?q.down+' / '+n:'−'+(-q.tick/60).toFixed(2));
 dress(row,flex+'gap:3px;width:100%;height:6px;');
 for(let i=0;i<lamps.length;i++){
  const on=hub?s.cityConfirm||i<Math.floor(s.holdCity*n):!ready?i<n*Math.min(1,-q.tick/180):q.bits&(1<<i);
  dress(lamps[i],i>=n?none:'flex:1;height:5px;border-radius:1px;background:'+(on?c:'#fff3')+';');
 }
 dress(line,'font:600 '+(pad.active||hub?14:small?11:13)+'px sans-serif;color:'+white+';');
 if(confirm){
  write(line,(releaseHint()||glyph('RT')+' to fire')+'   ·   '+glyph('B')+' Cancel');
 }else write(line,keyHints(hub?(s.cityConfirm?(mobile?'FIRE to level the city':'Click to fire   ·   E to cancel'):'Hold Shift + K to level the city'):!ready?
   comma(q.charges)+' charges   ·   '+n+' buildings':comma(q.tonnes)+' t   ·   '+(complete?'District down':'Buildings down')));
 if(!small&&s.blockView&&!pad.active){
  dress(note,base+'left:0;right:0;bottom:28px;text-align:center;font:600 14px sans-serif;color:#fffc;text-shadow:0 1px 3px #081328,0 1px 7px #101820;');
  write(note,keyHints(q.tick>354?'R   Replay        ·        Move to fly':'Move to fly     ·     Click to fire'));
 }
 return true;
}
