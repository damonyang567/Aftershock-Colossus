// Outbreak crossingHud.js and crossing.css. The Guard's traffic-light call,
// health, facing and deadlines come from the same confirmed step as damage.
// A late join sees the correct part of a call, even during an election.
import {bellWarning} from './bellWarning.js';
import {lineWarning} from './lineSignal.js';
import {guardStatus} from './guard.js';
import {keyLabel} from '../games/bindings.js';
import {glyph} from '../games/pad.js';
import {dress,write} from '../games/kept.js';
const mint='#84ffd3',red='#ff977f',gold='#ffbf63',cream='#fff5df';
const blank='display:none;pointer-events:none;';
const row='display:flex;align-items:center;justify-content:space-between;gap:5px;';
const clamp=x=>Math.max(0,Math.min(1,x));
// Signals include a 240 ms jump extension. Restore hundredths before
// rounding up to tenths so float32 checkpoints never add an extra beat.
const round=x=>Math.ceil(Math.round(Math.max(0,x)*100)/10);
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
function direction(q,p,t){
 return arrows[Math.round((Math.atan2(t.x-p.x,p.z-t.z)+(q.yaw||0))*4/Math.PI)&7];
}
function meters(p,t){return Math.hypot(t.x-p.x,t.y-p.y,t.z-p.z);}
export function makeEncounter(box){
 const name=box(' '),tag=box(' '),order=box(' '),clock=box(' '),ready=box('✓'),health=box(),timer=box();
 const strip=box(),bar=box('',blank,[health,strip,box('','position:absolute;left:50%;top:0;bottom:0;width:2px;background:#141414aa;')]);
 const heading=box('',row,[name,tag]),detail=box('',row,[order,ready,clock]);
 return {name,tag,order,ready,clock,health,timer,strip,bar,heading,detail,
  root:box('',blank,[heading,bar,detail,timer])};
}

// Only the nearest visible, active hazard receives a directional cue.
// Nothing tracks an enemy through a wall. A spent fuse can no longer
// distract from a live attacker at the same location.
function hazard(v,q,p,nav){
 if(v.frame===q.frame&&v.seed===q.seed&&v.id===p.id&&v.body===p.respawn&&v.world===q)return v.hazard;
 v.frame=q.frame;v.seed=q.seed;v.id=p.id;v.body=p.respawn;v.world=q;
 let best=Infinity,target=null;
 for(const e of q.enemies){
  if(e.hp<=0||e.dead||e.falling&&e.falling!==3)continue;
  const fuse=e.kind===4&&e.action===1;
  const charge=e.kind===2&&!(e.actionArg<0)&&(e.action===2||e.action===3);
  const low=e.crawl&&e.windup>q.time&&e.target===p.id;
  if(!fuse&&!charge&&!low)continue;
  const d=meters(p,e);
  if(fuse?d>3.85:low?d>2:d>14)continue;
  if(charge&&e.target!==p.id){
   // For another survivor's rush, consider only the charge corridor.
   const dx=p.x-e.x,dz=p.z-e.z,sn=Math.sin(e.yaw),cs=Math.cos(e.yaw);
   if(dx*sn+dz*cs>0||Math.abs(dx*cs-dz*sn)>1.65)continue;
  }
  const score=fuse?d:low?4+d:7+d;
  if(score>=best||!nav?.clear?.(p,e))continue;
  target=e;best=score;
 }
 return v.hazard=target;
}
function call(g,small,phone,pad){
 if(g.signal==='stop')return small?'STOP AT 0':'STOP  ·  STAND STILL AT ZERO';
 if(g.signal==='walk')return small?'WALK AT 0':'WALK  ·  MOVE AT ZERO';
 const jump=g.signal==='jump';
 const key=phone?jump?'↑':'DUCK':pad?glyph(jump?'A':'B'):keyLabel(jump?'jump':'lower');
 if(phone&&!jump)return small?'HOLD DUCK AT 0':'HOLD DUCK AT ZERO';
 if(small)return (jump?'JUMP ':'HOLD ')+key+' AT 0';
 return (jump?'JUMP':'DUCK')+'  ·  '+(jump?'':'HOLD ')+key+' AT ZERO';
}
function warning(v,q,p,nav,small,phone,pad){
 const g=guardStatus(q),boss=g?.boss;
 // A guest can still answer while the final hand reaches the writer.
 const order=g?.signal&&g.until+.17>=q.time;
 const bell=q.carillon?.pulse&&bellWarning(q,p,small,phone,pad,direction);
 if(bell&&q.carillon.pulse.leap&&!q.carillon.pulse.result)return bell;
 const urgent=!order||g.target!==p.id?hazard(v,q,p,nav):null;
 if(urgent){
  const fuse=urgent.kind===4,low=!fuse&&urgent.crawl;
  const warn=low?'JUMP':fuse?'MOVE BACK':'SIDESTEP';
  const title=low?'LOW STRIKE':fuse?'BLOATER':'BRUTE';
  const span=fuse?.78:low?.24:urgent.action===3?urgent.actionArg||.67:.67;
  const left=low?urgent.windup-q.time:urgent.actionAt+span-q.time;
  return {hue:red,title:direction(q,p,urgent)+' '+title,info:warn,ratio:left>0?left/span:0};
 }
 if(!g){
  const line=bell||lineWarning(q,p,small);
  if(line)return line;
  if(q.guardPrize>q.time&&Math.fround(p.guardUntil)>=Math.fround(q.guardPrize))
   return {hue:mint,title:'PROTECTED',info:Math.ceil(q.guardPrize-q.time-.0001)+'s'};
  return null;
 }
 if(g.result==='clear')return {hue:mint,title:'GUARD DOWN',info:g.fare?(small?'2× PTS':'SURGE PAY!  ·  2× PTS'):small?'SAFE':'SAFE PASSAGE',
  text:'8s PROTECTION'};
 if(!boss)return null;
 const own=p.id===g.target,passed=g.result==='safe';
 const blocked=order&&Math.abs(boss.hp-boss.maxHp*.25)<.001;
 const green=g.signal==='walk'||g.signal==='jump';
 const hue=order?green?mint:red:passed?mint:g.phase===2?'#ff795d':gold;
 const phase=blocked?'BLOCKED':passed?'OPEN':g.phase===2?'II':'I';
 const tag=small?phase:(blocked||passed?'':'PHASE ')+phase+'  ·  '+Math.ceil(meters(p,boss))+' M';
 let text='';
 if(order){
  if(own)text=call(g,small,phone,pad);
  else{
   const slot=q.players.findIndex(a=>a.id===g.target);
   text=(slot<0?'TEAMMATE':(small?'P':'PLAYER ')+(slot+1))+'  ·  '+g.signal.toUpperCase();
  }
 }else if(g.cut===9)text=small?'OPEN  ·  2× DMG':'GATE SPRUNG  ·  2× DAMAGE';
 else if(passed)text=small?'STUNNED  ·  2× DMG':'GUARD STUNNED  ·  2× DAMAGE';
 else if(g.result==='miss')text='MISSED SIGNAL';
 const left=order?g.until-q.time:0;
 const ready=order&&own&&q.guardMatch>0&&g.until-q.guardMatch<=.22001;
 let title=direction(q,p,boss)+(small?' GUARD':' THE CROSSING GUARD');
 if(own){
  if(passed&&g.fare)title=small?'2× PTS':'SURGE PAY!  ·  2× PTS';
  else if(order&&g.retry)title=small?'TRY AGAIN':'MISSED  ·  TRY AGAIN';
  else if(order&&g.step&&!g.cut)title=small?'STEP + STOP':'STEP + STOP  ·  2× PTS';
  else if(order&&g.cut===8)title=small?'OPEN NOW':g.signal.toUpperCase()+' TO OPEN NOW';
  else if(order&&g.cut>=5&&g.cut<=7&&left>.9&&
          Math.cos(Math.atan2(boss.x-p.x,p.z-boss.z)+(q.yaw||0))>.8){
   // A side cut is optional. Stop inviting it before the final beat and
   // never replace the command that will actually be sampled at zero.
   const arrow=g.cut===5?'←':g.cut===6?'→':'↔';
   title=(small?'STEP ':'EARLY  ·  STEP ')+arrow;
  }
 }
 return {title,
  info:tag,text,hue,blocked,health:clamp(boss.hp/boss.maxHp),gate:order&&boss.hp>=boss.maxHp*.25,
  ready,clock:order?(round(left)/10).toFixed(1)+'s':'',ratio:order?left/g.duration:0,duck:own&&order&&g.signal==='duck'};
}

export function showEncounter(v,q,p,nav,phone,pad,x,y,width,height){
 const a=v.encounter;
 if(nav?.solo)nav.bellChart=!!(phone&&v.radar?.tap?.press?.held);
 v.encounterShown=false;v.encounterBottom=v.encounterRight=0;
 if(!(p.hp>0)||p.away||q.phase==='lost'){
  dress(a.root,blank);return false;
 }
 const tiny=phone||width<850||height<500,margin=tiny?8:22;
 const panel=Math.min(tiny?154:217,Math.floor((width-2*margin-6)/2));
 const side=margin+panel+7,mobile=phone||width<520;
 const narrow=width-2*side<148||mobile&&width<490,short=height<480;
 let w=Math.max(104,Math.floor(Math.min(tiny?310:416,narrow?width-side-margin:width-2*side)));
 let top=narrow?(width<425?151:105):mobile?margin+(phone?46:39):margin;
 let left=narrow?side:Math.floor((width-w)/2);
 // The dashboard reports actual menu and radar clearance on this
 // device. Keep the call out of the right thumb's path in landscape.
 const room=v.encounterCeiling;
 if(room){
  if(!mobile){
   const gap=Math.floor(room.right-room.left-5);
   if(gap>=150){
    w=Math.min(w,gap);
    left=Math.round(Math.max(room.left-x,Math.min((width-w)/2,room.right-x-w)));
   }else top=Math.ceil(room.foot-y);
  }else if(narrow&&width>=410&&height<455){
   left=159;w=Math.floor(width-left-Math.min(126,width*.29)-28);
   top=Math.ceil(room.foot-y);
  }else if(narrow||width<620){
   top=Math.ceil(room.kitFoot-y+4);
  }else top=Math.ceil(room.foot-y);
 }
 const small=w<286;
 const hint=warning(a,q,p,nav,small,phone,pad);
 if(!hint){dress(a.root,blank);return false;}

 const slim=short||small,px=small?10:tiny?11:13,ink=hint.hue;
 const cap=slim?3:tiny?5:7;
 const text='font:800 '+px+'px/1.12 Arial,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.045em;white-space:nowrap;';
 const size='font:900 '+px+'px/1.12 Arial,sans-serif;letter-spacing:.045em;white-space:nowrap;';
 const place=v.flowCalls?'position:relative;flex:none;align-self:flex-start;margin-left:'+left+'px;margin-top:'+top+'px;':
  'position:absolute;left:'+(x+left)+'px;top:'+(y+top)+'px;';
 const frame=place+'pointer-events:none;text-shadow:0 1px 3px #071018;box-sizing:border-box;'+
  'background:linear-gradient(90deg,#101619e8,#0b141ff2 48%,#101619e8);border-radius:2px;overflow:hidden;'+
  'width:'+w+'px;padding:'+cap+'px '+(slim?5:12)+'px;';
 dress(a.root,frame+'border-left:3px solid '+ink+';');
 dress(a.name,size+'color:'+cream+';min-width:0;overflow:hidden;text-overflow:ellipsis;');write(a.name,hint.title);
 dress(a.tag,text+'flex:none;color:'+(hint.blocked?cream:ink)+';');write(a.tag,hint.info);
 const life=hint.health!==undefined;
 dress(a.bar,life?'position:relative;height:'+(slim?3:5)+'px;background:#020710;margin-top:'+cap+'px;transform:skewX(-14deg);':blank);
 if(life){
  dress(a.health,'height:100%;background:'+ink+';transform-origin:left;transform:scaleX('+hint.health+');');
  dress(a.strip,hint.gate?'position:absolute;inset:0 75% 0 0;border-right:1px solid #fff;'+
   'background:repeating-linear-gradient(45deg,'+(hint.blocked?'#f9f6dc 0 4px,#e45425 4px 8px':'#121414ac 0 4px,transparent 4px 8px')+');':blank);
 }
 const type=hint.clock?(w<178?10:small?12:tiny?13:15):px;
 dress(a.detail,hint.text?row+'margin-top:'+cap+'px;':blank);
 if(hint.text){
  dress(a.order,size+'color:'+ink+';font-size:'+type+'px;white-space:normal;min-width:0;overflow-wrap:anywhere;');write(a.order,hint.text);
  // Matching the pose lights a separate tick, never the clock itself.
  // Right alignment and tabular figures keep the last tenth stationary.
  dress(a.ready,hint.ready?size+'color:#fff;margin-left:auto;flex:none;':blank);
  dress(a.clock,hint.clock?text+'margin-left:'+(hint.ready?'0':'auto')+';flex:none;text-align:right;min-width:2.45em;font-size:'+(type+1)+'px;color:'+cream+';':blank);
  write(a.clock,hint.clock||'');
 }
 dress(a.timer,hint.ratio>0?'position:absolute;bottom:0;left:0;height:3px;background:'+ink+';width:100%;transform-origin:left;transform:scaleX('+clamp(hint.ratio)+');':blank);
 // The check and clock can wrap a long instruction to two lines in
 // portrait when Spawn's side controls also occupy the safe area.
 const lines=hint.text&&w<155&&hint.text.length>10?2:1;
 v.encounterBottom=y+top+Math.ceil(cap*2+px*1.12+(life?cap+(slim?3:5):0)+(hint.text?cap+(type+1)*1.12*lines:0))+4;
 v.encounterRight=x+left+w;
 v.encounterShown=true;
 return !!hint.duck;
}
