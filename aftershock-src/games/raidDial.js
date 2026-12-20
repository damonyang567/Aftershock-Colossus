import {pad,glyph,releaseHint} from './pad.js';
import {stuntStrip} from './padHud.js';
import {panelButtons,queuePanel} from './padMenu.js';
import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {brow,rail} from './rounds.js';
import {state as s} from '../state.js';
import {target} from './airlane.js';

const off='display:none;pointer-events:none;',fix='position:absolute;pointer-events:none;box-sizing:border-box;';
const cream='#fffaf1',gold='#ffc55f',red='#ff9977',mint='#88ffcd';
const shade='text-shadow:0 1px 4px #031021,0 2px 12px #061322bd;';
const mono='font:700 12px ui-monospace,monospace;letter-spacing:1.15px;white-space:pre;';
const center='display:flex;align-items:center;justify-content:center;text-align:center;';
const commas=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const box=(tap=false)=>spawn(tap?{style:off,text:' ',press:{}}:{style:off,text:' '});
const plate=box(),name=box(),status=box(),side=box(),guide=box(),cue=box();
const cross=box(),range=box(),line=box();
const shots=Array.from({length:6},()=>box()),dots=Array.from({length:6},()=>box());
const site=box(true),fly=box(true),fire=box(true),bye=box(true);
const views=[fly,bye],sites=[site,...views],orders=[fire,...views];
const parts=[plate,name,status,side,guide,cue,cross,range,line,...shots,...dots,site,fly,fire,bye];
const holder=spawn({style:off,children:parts});
const px=v=>Math.round(v)+'px;';
const at=(x,y)=>fix+'left:'+px(x)+'top:'+px(y);
function pin(a){
 const lens=s.streetLens;
 if(!lens||!a)return;
 const c=lens.at,r=lens.rotation,w=canvas.width,h=canvas.height;
 const x=a[0]-c.x,y=a[1]-c.y,z=a[2]-c.z;
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x);
 const right=x*cy-z*sy,front=-x*sy-z*cy,up=cp*y-sp*front,depth=cp*front+sp*y;
 if(depth<.05)return;
 const focal=h*.5/Math.tan(lens.camera*.5);
 return [w*.5+right*focal/depth,h*.5-up*focal/depth];
}
function sight(p,w,h,tight){
 const valid=!!p.focus,color=valid?gold:red;
 const x=w*p.cx,y=h*p.cy;
 dress(cross,at(x-13,y-13)+'width:26px;height:26px;border-radius:100%;border:1.5px solid '+color+';box-shadow:0 0 0 1px #0005,inset 0 0 0 1px #0005;');
 write(range,valid?p.line.y.toFixed(1)+' M'+(tight?'':'   /   '+Math.round(p.range)+' M OUT'):'');
 dress(range,at(x,y+24)+mono+shade+'font-size:'+(pad.active?14:tight?10:11)+'px;transform:translateX(-50%);color:'+cream+';');
 if(!p.line)return;
 const a=pin(target(p.line,0)),b=pin(target(p.line,5));
 if(!a||!b)return;
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 dress(line,at(a[0],a[1])+'width:'+px(len)+'height:1px;background:'+color+';opacity:.84;box-shadow:0 1px 3px #030d1cbd;transform-origin:0 50%;transform:rotate('+angle+'rad);');
 for(let i=0;i<6;i++){
  const q=pin(target(p.line,i));if(!q)continue;
  const d=(i===0&&p.first||i===5&&p.first)?14:9;
  dress(shots[i],at(q[0]-d*.5,q[1]-d*.5)+'width:'+px(d)+'height:'+px(d)+'background:'+(p.first?gold:'#202a32b8')+';transform:rotate(45deg);border:1.5px solid '+color+';box-shadow:0 0 4px #061424c8;');
 }
}
let hot=false;
export function raidDial(p,phone){
 if(!p&&!hot)return;
 const previous=panelButtons.raid;
 if(panelButtons.raidExit?.press.pressed)panelButtons.thumbQueued=true;
 panelButtons.raidExit=p&&phone?bye:null;
 panelButtons.raid=null;
 if(!p){dress(holder,off);hot=false;return;}
 hot=true;
 const [left,top,width,height]=canvas.safeArea;
 const inset=phone||pad.active,x=inset?left:0,w=inset?Math.min(width,canvas.width-left-rail()):canvas.width;
 const h=canvas.height,tight=w<769||h<525;
 const edge=tight?17:35,safe=x+edge,y=(inset?top:0)+brow()+(height<300?6:tight?20:33);
 const ready=p.stage==='ready',done=p.stage==='done',waiting=p.stage==='run'&&(!p.clip||p.lostAt!=null);
 const q=waiting?null:p.clip;
 const cut=q?.fired>0,struck=q&&q.hits+q.failed===6;
 const busy=q?.requested||p.pending,can=p.orderReady&&struck&&!!q.armed;
 const danger=ready&&!p.line,gap=can?Math.max(0,(q.finish-q.age)/60):0;
 const report=!!q&&q.drop>4.5,number=report?Math.round(q.drop):0;
 dress(holder,fix+'inset:0;overflow:hidden;color:'+cream+';');
 for(const a of [cross,range,line,site,fly,fire,bye,...shots])dress(a,off);
 const stripe=danger?red:report?mint:gold;
 dress(plate,at(safe,y+2)+'width:4px;height:'+(tight?45:55)+'px;transform:skew(-12deg);background:'+stripe+';');
 dress(name,at(safe+17,y)+mono+shade+'font-size:'+(pad.active?14:tight?10:12)+'px;color:'+stripe+';');
 write(name,(w<350?'LOW PASS':'09    /    LOW PASS')+(tight?'':'     ·     '+p.label.toUpperCase()));
 dress(status,at(safe+15,y+(tight?16:19))+shade+'font:800 '+(tight?21:29)+'px sans-serif;letter-spacing:-.6px;');
 write(status,ready?(p.first?'Release to launch':'Mark a line'):waiting?(p.seen?'Flight signal lost':'Cleared in'):report?'Roof fell '+number+' m':cut?commas(q.tonnes)+' t released':done?'Run complete':struck?q.hits+' of 6 hit':q.released===6?'Six away':q.released?'Firing':'On approach');
 dress(side,at(safe+16,y+(tight?44:60))+mono+shade+'font-size:'+(pad.active?14:11)+'px;color:'+cream+';');
 const aim=pad.standard?glyph('R')+' / '+glyph('L'):glyph('L');
 write(side,ready?(pad.active?aim+' AIM':p.first?'6 ROCKETS':phone?'TAP OR DRAG':'CLICK OR DRAG'):waiting?'':report?commas(q.tonnes)+' TONNES':cut?q.count+' CHARGES FIRED':done?'':q.armed?q.armed+' CHARGES'+(q.deck?'   /   FLOOR '+q.deck:q.rows>1?'   /   '+q.rows+' FLOORS':''):'');
 for(let i=0;i<6;i++){
  const d=q?.flight[i],color=d?.struck?mint:d?.end?red:d?cream:gold;
  dress(dots[i],at(x+w-edge-(6-i)*(tight?13:21),y+5)+'width:'+(tight?9:16)+'px;height:'+(tight?7:10)+'px;transform:skew(-18deg);background:'+color+';opacity:'+(d?1:.67)+';box-shadow:0 2px 5px #07101ca1;');
 }
 // The projected sight stays in camera coordinates, even with a side rail.
 if(ready)sight(p,canvas.width,h,tight);
 let text='';
 if(ready&&pad.active&&p.first)text=(danger?'Off target':'Release '+glyph('RT'))+'    '+glyph('LT')+' Cancel';
 else if(ready)text=danger?'Aim at a building':p.first?'Release to launch':pad.active?'Hold click to draw a line':phone?'Drag across a building':'Drag across a building or click for a full pass';
 else if(waiting)text='Waiting for flight…';
 else if(p.orderReady&&!struck)text=pad.active?glyph('RT')+' Queue detonation':(phone?'Tap':'Click')+' to queue detonation';
 else if(can)text=(phone?'Tap':'Click')+' to fire '+q.armed+' charges    '+gap.toFixed(1)+' s';
 else if(done)text=pad.active?glyph('RT')+' New line':phone?'Pick another line':'Click to line up another pass';
 else if(struck&&!cut&&!q.armed)text=report?'':q.tonnes>40?commas(q.tonnes)+' tonnes released':'No live supports reached';
 else if(busy&&!cut)text=pad.active?'Detonation queued':'Charges linked';
 write(cue,(ready||p.orderReady||done)&&releaseHint()||keyHints(text));
 const camera=p.ground?'Chase':'Ground';
 const bottom=pad.active?stuntStrip(guide,ready?['RB','View','Y',camera,'X','Exit']:['Y',camera,'X','Exit'])+10:phone?h-top-height+76:tight?53:76;
 dress(cue,text?fix+center+'bottom:'+bottom+'px;left:'+px(x+w*.5)+'transform:translateX(-50%);width:max-content;max-width:'+px(w-16)+'border-radius:4px;font:700 '+(tight?14:16)+'px sans-serif;letter-spacing:.05px;padding:10px 17px;background:'+(can?gold:'#091421bf')+';color:'+(can?'#08131d':cream)+';white-space:'+(inset?'normal':'nowrap')+';':off);
 if(!pad.active){
  dress(guide,phone?off:fix+center+mono+shade+'left:0;right:0;bottom:'+(tight?18:32)+'px;color:'+cream+';font-size:'+(tight?10:12)+'px;');
  write(guide,keyHints((ready?'Q   View      ':'')+'F   '+camera+'       E   Exit'));
 }
 if(phone){
  // Only a button visible at the press can queue an order. Keep Exit
  // and Camera in place when the third action disappears or changes.
  panelButtons.raid=ready?sites:can||done?orders:views;
  if(previous&&fly.press.pressed)queuePanel(s.touch,'fly');
  if(previous===sites&&ready&&site.press.pressed)queuePanel(s.touch,'next');
  if(previous===orders&&fire.press.pressed&&(fire.text==='Again'?done:p.orderReady))queuePanel(s.touch,'fire');
  const buttons=[[bye,'Exit'],[fly,p.ground?'Chase':'Ground']];
  if(ready)buttons.push([site,'View']);
  else if(can||done)buttons.push([fire,done?'Again':'Fire']);
  const sz=Math.min(103,Math.floor((w-20)/3));
  for(const [i,[el,label]] of buttons.entries()){
   write(el,label);
   dress(el,at(x+(w-sz*3)*.5+i*sz,top+height-64)+center+'width:'+px(sz-5)+'height:48px;border-radius:5px;font:700 14px sans-serif;pointer-events:auto;'+(el===fire?'background:'+gold+';color:#10212a;':'background:#06111bc7;color:white;'));
  }
 }
}
