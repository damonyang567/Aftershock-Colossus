import {dress,write} from './kept.js';
// Wayfinding for the two pieces of physical stock. The glass, the cable
// anchor and the score stay in the shared world, including on a late join.
import {pad as controller,glyph} from './pad.js';
import {keyLabel,winchWait,reelWait} from './bindings.js';
import {brow,rail} from './rounds.js';
import {zombiesFor} from './entry.js';
import {state as s} from '../state.js';
// The room can arrive before lineup has a local suit to set s.zombies.
const survival=()=>s.zombies||typeof room!=='undefined'&&zombiesFor(room?.name);
const abs='position:absolute;pointer-events:none;',off='display:none;pointer-events:none;';
const row='display:flex;align-items:center;',col='display:flex;flex-direction:column;';
const gold='#ffd075',green='#88ffcd',paper='#fffaf1',red='#ff9477';
const shade='text-shadow:0 1px 3px #07121df2,0 2px 6px #09121ad9;';
const mono='font:700 11px ui-monospace,monospace;letter-spacing:1.15px;';
const commas=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const line=(style=off,text='',children=null)=>{
 const prop={style};
 if(text)prop.text=text;
 if(children)prop.children=children;
 return spawn(prop);
};
const crest=line('position:relative;flex:0 0 36px;width:36px;height:40px;','',[
 line(abs+'width:23px;height:23px;left:5px;top:7px;transform:rotate(45deg);border:1.5px solid '+gold+';'),
 line(abs+'width:17px;height:17px;left:8px;top:10px;transform:rotate(45deg);border:1px solid '+gold+';opacity:.66;'),
 line(abs+'width:6px;height:6px;left:14.5px;top:14px;border-radius:50%;background:'+gold+';'),
 line(abs+'width:2px;height:7px;left:16.5px;top:18px;background:'+gold+';')
]);
const title=line(off,' '),head=line(off,' '),small=line(off,' '),fill=line(),gauge=line(off,'',[fill]);
const key=line(off,'E'),copy=line(col+'align-items:flex-start;gap:4px;','',[head,title,small,gauge]);
const brief=line(off,'',[crest,copy,key]);
const tick=[0,1,2,3].map(()=>line());
const tip=line(),caption=line(off,' '),marker=line(off,'',[...tick,tip,caption]);
const speed=line(off,' '),notice=line(off,' ');
let serial=-1,finish=-100,lastSeq=-1,lastAt=-100,tone=gold,message='',lastWorld=-1;
function clear(){
 dress(brief,dress(marker,dress(notice,dress(speed,off))));
}
export function project(target,words,c,compact,phone,noRange=false){
 const lens=s.streetLens;
 if(!target||!lens||survival()){dress(marker,off);return;}
 const a=lens.at,r=lens.rotation;
 const x=target[0]-a.x,y=target[1]-a.y,z=target[2]-a.z,d=Math.hypot(x,y,z);
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x),sr=Math.sin(r.z),cr=Math.cos(r.z);
 const right=x*cy-z*sy,front=-x*sy-z*cy,up=cp*y-sp*front,depth=cp*front+sp*y;
 const w=canvas.width,h=canvas.height,zf=h*.5/Math.tan(lens.camera*.5);
 let u=(right*cr+up*sr)*zf,v=(right*sr-up*cr)*zf;
 const cx=w*.5,cy0=h*.5,spanX=Math.max(36,cx-(compact?37:63)),down=phone?75:108;
 const spanY=Math.max(33,cy0-(v<0?42:down));
 // Project an arrow onto the nearest edge for targets behind the lens.
 if(depth<=0&&Math.abs(u)+Math.abs(v)<1)u=1;
 const limit=Math.max(Math.abs(u)/spanX,Math.abs(v)/spanY,.01);
 const edge=depth<limit;
 u/=Math.max(limit,depth);v/=Math.max(limit,depth);
 if(!Number.isFinite(d+u+v)||d<.49){dress(marker,off);return;}
 const small=compact||edge,dist=Math.hypot(u,v);
 const angle=Math.atan2(v,u);
 const size=d<4?15:dist<22?13:10;
 const xx=Math.round(cx+u),yy=Math.round(cy0+v);
 dress(marker,abs+'width:0;height:0;left:'+xx+'px;top:'+yy+'px;filter:drop-shadow(0 1px 2px #070b0fcc);');
 for(let i=0;i<4;i++){
  const t=!!(i&2),l=!!(i&1);
  dress(tick[i],edge?off:abs+'width:6px;height:6px;'+(t?'bottom:':'top:')+(-size)+'px;'+(l?'right:':'left:')+(-size)+'px;border-'+(t?'bottom':'top')+':2px solid '+c+';border-'+(l?'right':'left')+':2px solid '+c+';');
 }
 dress(tip,edge?abs+'top:-6px;left:-6px;width:10px;height:10px;border-top:3px solid '+c+';border-right:3px solid '+c+';transform:rotate('+(angle+.785398)+'rad);':off);
 // The label stays on screen without obscuring the crosshair or the
 // thing being shot. At short range leave only the steel corners.
 const offX=Math.max(74,Math.min(w-74,xx))-xx;
 write(caption,noRange?words:words+'   '+(d<10?d.toFixed(1):Math.round(d))+' m');
 dress(caption,!edge&&(d<1.52||s.scan||dist<16&&compact)?off:abs+'left:'+offX+'px;top:'+(yy<70||edge&&v<0?17:-36)+'px;transform:translateX(-50%);white-space:nowrap;font:800 '+(small?10:11)+'px ui-monospace,monospace;letter-spacing:.7px;color:'+c+';padding:3px 6px;background:#0a161ddd;border-radius:2px;');
}
function rigInfo(r){
 let pin=null,wire=null,own=0,route=null;
 const j=s.status?.job;
 if(r){
  for(const p of r.points)if(p.owner===s.owner)pin=p;
  for(const c of r.lines){
   if(c.hook)continue;
   if(c.owner===s.owner){wire=c;own++;}
   if(j&&c.truck&&(c.first===j.id||c.second===j.id)&&
      (!controller.active||route?.owner!==s.owner||c.owner===s.owner))route=c;
  }
  const es=r.events;
  if(es.length&&es[es.length-1].seq>lastSeq){
   for(const e of es){
    if(e.seq<=lastSeq||e.owner!==s.owner||s.stats.tick>e.tick+60)continue;
    if(e.kind==='snap'||e.kind==='miss'){
     message=e.kind==='snap'?'Cable snapped':'No hold';tone=red;lastAt=time.now;
    }else if(e.kind==='pin'||e.kind==='link'||e.kind==='cut')lastAt=-100;
   }
   lastSeq=es[es.length-1].seq;
  }
 }
 return {pin,wire,own,route};
}
// The safe can be moving on a crewmate's line. The hand winch only
// operates the newest local cable, and Cut cancels a loose pin first.
function jobHint(j,pin,wire,route,hint){
 if(j.phase==='loading'||!route&&j.held||route&&j.speed>2.5&&!route.stuck)return hint;
 if(route){
  if(route.stuck&&j.y>6)return hint;
  if(route.owner!==s.owner)return route.stuck?'Crew cable jammed':'Crew winch controls the safe';
  if(route!==wire)return 'Winch controls the newest cable';
 }
 if(s.carrying||s.tractor)return glyph('LT')+' Drop load first';
 if(s.tool!==10)return glyph('Up')+' Equip Winch';
 if(route?.stuck)return glyph('LT')+(pin?' Cancel pin first':' Cut and pin again');
 if(route){
  if(controller.L3.held)return route.reel>0?glyph('X')+' Feed cable':'Release '+glyph('L3')+' to reel in';
  return route.reel>0?glyph('X')+' Stop winch':glyph('X')+' Reel in';
 }
 if(pin?.body===j.id)return me?.reduceMotion?glyph('RT')+' Shoot the green mark':'Hold '+glyph('RT')+' to follow the safe';
 if(pin&&!pin.truck)return glyph('LT')+' Cancel pin';
 return glyph('RT')+(j.phase==='breach'?' Shoot through the window':' Pin the safe');
}
export function rigHint(phone,compact=false,primary='FIRE'){
 if(survival())return '';
 if(winchWait)return winchWait;
 const {pin,wire,own}=rigInfo(s.status?.rig);
 const cut=phone?'CUT':'Right-click',toggle=phone?'USE':'E';
 const cancel='   ·   '+cut+(pin?'  Cancel':phone?'  Unlink':'  Cut');
 if(reelWait)return reelWait+cancel;
 if(pin)return (phone?primary:'Click')+(compact?'  Link':'  Second anchor')+cancel;
 if(!wire)return phone?primary+' twice to link two surfaces':'Click two surfaces to pull them together';
 const load=compact?'':(phone?'':own+(own>1?' cables   ·   ':' cable   ·   '))+Math.round(wire.force/1000)+' kN   ·   ';
 return load+toggle+(wire.reel>0?'  Stop':'  Reel')+cancel;
}
export function contract(ui,phone,narrow,wide){
 if(lastWorld!==s.resetTick){
  lastWorld=s.resetTick;serial=-1;finish=lastAt=-100;lastSeq=-1;
 }
 const j=s.status?.job,now=time.now,compact=narrow||phone||wide;
 if(!ui||survival()||s.loading||s.syncing||s.reset||s.showStats||s.scan||s.driving||s.onboard||s.rail>=0||s.station>=0||s.north>=0){clear();return false;}
 const {pin,wire,route}=rigInfo(s.status?.rig);
 const focus=j&&s.jobFocus!==false;
 // The quick HUD also calls us for grapple speed. Keep its timer clear.
 const offer=!j&&!s.hookLine&&s.tool===0&&!s.charges.length&&s.map===0&&!s.fly&&!s.slow&&s.lastShot<0&&!s.status?.rail?.phase;
 if(s.hookState==='miss'){lastAt=now;message='Hook missed   ·   Aim at solid cover';tone=paper;}
 const flying=(!s.hitch&&!s.hitchRun||compact)&&(s.hookState==='reel'||s.hookState==='swing'||s.hookState==='vault'||s.hookState==='launch');
 dress(speed,flying&&!compact?abs+mono+shade+'left:50%;top:calc(50% + 35px);transform:translateX(-50%);color:white;':off);
 if(flying)write(speed,(s.hookState==='swing'?'SWING   ':s.hookLine?'PULL   ':'')+Math.round((s.hookSpeed||0)*3.6)+' KM/H');
 dress(notice,now-lastAt<1.28&&!flying&&(s.tool===10||message.startsWith('Hook missed'))?abs+mono+shade+'left:50%;top:calc(50% + 49px);transform:translateX(-50%);background:#151b20e6;padding:7px 10px;color:'+tone+';':off);
 if(now-lastAt<1.4)write(notice,message);
 if(!focus&&(!offer||phone||wide)){dress(brief,dress(marker,off));return false;}
 if(j&&j.serial!==serial){serial=j.serial;finish=-100;}
 let cap='KING ST    /    $1,800,000',name='The Meridian Job',hint='Steal the penthouse safe',color=gold,progress=-1;
 let target=null,label='',targetColor=gold;
 const end=j&&(j.phase==='won'||j.phase==='lost');
 if(end){
  if(finish<0)finish=now;
  const won=j.phase==='won';
  if(now-finish>9&&now-(s.receiptAt??-100)>9){s.jobFocus=false;dress(brief,dress(marker,off));return false;}
  cap=won?'MERIDIAN    /    CREW TAKE':'MERIDIAN    /    JOB LOST';
  name=won?'$'+commas(j.score):j.reason==='truck'?'Truck destroyed':j.reason==='lock'?'Lock destroyed':'Safe lost';
  color=won?green:red;
  hint=won?j.condition+'% intact    ·    '+(j.age/60).toFixed(1)+' s'+(j.bonus?'    ·    +$'+commas(j.bonus)+' speed bonus':''):'Another safe next round';
 }else if(j){
  const hook=pin?.body===j.id,bed=!!pin?.truck;
  const wrong=pin&&!hook&&!bed;
  const onBed=j.phase==='loading';
  const clean=j.phase==='breach';
  const moving=j.speed>2.5;
  cap='MERIDIAN    /    '+(clean?commas(j.kg)+' KG':j.condition+'% INTACT');
  if(j.condition<35)color=red;
  progress=onBed?j.progress:clean?-1:j.condition*.01;
  if(onBed){
   name='Securing the safe';hint=Math.floor(j.progress*100)+'%   ·   Let the load settle';color=green;
  }else if(route&&route.stuck){
   name='Line jammed';color=red;
   hint=j.y>6?'Blast the sill below the safe':phone?'CUT and pull from a new angle':'Right-click to cut and try a new angle';
   target=j.y>6?j.breach:j.aim;label=j.y>6?'SILL':'SAFE';
  }else if(route){
   name=moving?'Safe in motion':controller.active&&route.reel<0?'Feeding cable':route.reel?'Winch engaged':'Cable on hold';
   hint=moving?Math.round(3.6*j.speed)+' km/h    ·    '+(j.fall>1?j.fall.toFixed(1)+' m drop':'Watch the glass'):!route.reel?'Reel in or clear the obstruction':'Hold the line';
   target=moving&&Math.hypot(j.x-s.viewerX,j.y-s.viewerY,j.z-s.viewerZ)<22?null:[j.x,j.y,j.z];label='SAFE';
  }else if(j.held||hook){
   name=j.held?'Get it onto the truck':'Pin the truck bed';
   hint=j.held?'Drop the safe on the flatbed':me?.reduceMotion?'Shoot the green mark':phone?'Hold FIRE to follow the safe':'Hold fire to follow the safe';
   target=j.pickup;label='FLATBED';targetColor=green;
  }else{
   name=wrong?'Hook missed the safe':clean?'Pin the brass wheel':'Recover the safe';
   if(wrong)hint=phone?'CUT to release the pin':'Right-click to release the pin';
   else if(s.tool!==10)hint=phone?'Select Winch in the field kit':keyLabel('winch')+'   Equip winch     ·     '+keyLabel('sling')+'   Sling';
   else if(clean)hint=phone?'FIRE through the glass':'Shoot through the window';
   else hint=j.y>6?'Winch it free or blast the sill':'Winch it up the ramp';
   if(bed)hint='Complete the line to the flatbed';
   target=j.aim;label='SAFE';
  }
  if(s.tool===10&&(winchWait||reelWait)&&!onBed)hint=winchWait||reelWait;
  else if(controller.active)hint=jobHint(j,pin,wire,route,hint);
 }
 if(target)project(target,label,targetColor,compact,phone);else dress(marker,off);
 const pad=compact?13:30,top=brow()+(phone?(wide?16:155):s.slow||s.fly?78:compact?17:30);
 const side=phone&&wide?'right':'left';
 const [x,,w]=canvas.safeArea;
 const bounds=controller.active?'left:'+(x+pad)+'px;max-width:'+(Math.min(w,canvas.width-x-rail())-2*pad)+'px;':side+':'+pad+'px;';
 dress(brief,abs+row+bounds+'top:calc(env(safe-area-inset-top) + '+top+'px);gap:'+(compact?9:15)+'px;padding:'+(compact?'9px 12px':'13px 18px')+';background:linear-gradient(105deg,#09161df0,#0d1822d1 73%,#0d182295);border-left:2px solid '+color+';border-radius:1px 4px 4px 1px;');
 dress(crest,compact||!offer?off:'position:relative;flex:0 0 36px;width:36px;height:40px;');
 dress(key,offer?row+'justify-content:center;min-width:23px;padding:0 4px;height:24px;font:800 14px ui-monospace,monospace;color:#101820;background:'+gold+';border-radius:3px;margin-left:3px;':off);
 write(head,cap);dress(head,mono+'font-size:'+(compact?10:11)+'px;color:'+color+';');
 write(title,name);dress(title,'color:'+paper+';font:800 '+(compact?17:end?28:22)+'px sans-serif;letter-spacing:-.55px;');
 write(key,keyLabel('det'));write(small,hint);dress(small,'font:500 '+(compact&&!controller.active?12:14)+'px sans-serif;color:#f5f5ef;');
 dress(gauge,progress>=0?'width:100%;height:3px;background:#ffffff31;margin-top:4px;':off);
 if(progress>=0)dress(fill,'height:3px;background:'+color+';width:'+Math.round(progress*100)+'%;');
 return true;
}
