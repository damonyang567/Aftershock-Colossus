import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad,releaseHint} from './pad.js';
import {stuntStrip} from './padHud.js';
import {brow} from './rounds.js';
import {state as s} from '../state.js';
import {aim} from '../mover.js';
const hide="display:none;pointer-events:none;",abs="position:absolute;pointer-events:none;";
const shadow="text-shadow:0 1px 4px #081421cd,0 1px 6px #081421bf;";
const white="#fffdf4",gold="#ffc259",green="#97f6d1";
const mono="font:700 11px ui-monospace,monospace;letter-spacing:1.3px;";
function line(text=" ",children=null){return spawn(children?{style:hide,children}:{style:hide,text});}
const tag=line(),name=line(),read=line(),link=line(),mark=line();
const body=line("",[tag,name,read,link]);
const hint=line(),hit=line(),range=line();
const ret=Array.from({length:4},()=>line());
const ticks=Array.from({length:17},()=>line());
const letters=["N","NE","E","SE","S","SW","W","NW"];
const step=v=>Math.round(v).toString().padStart(3,"0");
// Locked sight follows the selected point through the turn. After
// handover it follows the nose ray, including the actual roll and FOV.
function sight(d){
 const p=s.dash,a=s.streetLens.at,r=s.streetLens.rotation;
 let x=d.gx,y=d.gy,z=d.gz,meters=Math.hypot(x-d.x,y-d.y,z-d.z);
 if(!d.locked){
  const h=aim(p.x,p.y,p.z,p.dx,p.dy,p.dz,172);
  meters=h?.d;
  const n=meters||142;
  x=p.x+p.dx*n;y=p.y+p.dy*n;z=p.z+p.dz*n;
 }
 x-=a.x;y-=a.y;z-=a.z;
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x);
 const sr=Math.sin(r.z),cr=Math.cos(r.z);
 const right=x*cy-z*sy,front=-x*sy-z*cy,up=cp*y-sp*front,depth=cp*front+sp*y;
 const w=canvas.width,h=canvas.height;
 if(depth<=.45||!Number.isFinite(depth)||meters!=null&&meters<.55)return null;
 const f=h*.5/(Math.tan(s.streetLens.camera*.5)*depth);
 const left=w*.5+(right*cr+up*sr)*f,top=h*.5+(right*sr-up*cr)*f;
 if(left<21||left>w-21||top<20||top>h-22)return null;
 return {left:Math.round(left),top:Math.round(top),meters};
}
let live=false;
export function glassPanel(show,phone,small,wide){
 if(!show){
  if(live)for(const v of [body,hint,hit,range,mark,...ticks,...ret])dress(v,hide);
  live=false;return;
 }
 live=true;
 const {d,manual,trigger,nose}=s.guiding;
 const compact=phone||small||wide;
 const color=d?.end?gold:manual?green:white;
 const ended=d?.end>0;
 const armed=d&&!ended&&!trigger;
 const back="display:flex;flex-direction:column;gap:5px;align-items:flex-start;";
 const fg=abs+shadow+"color:"+white+";";
 dress(body,abs+back+"top:calc(env(safe-area-inset-top) + "+(brow()+(compact?15:26))+"px);left:"+(compact?15:26)+"px;padding:"+(compact?"9px 11px":"13px 16px")+";border-left:3px solid "+gold+";background:linear-gradient(102deg,#0b141fe9,#0e1920b8);border-radius:3px;");
 dress(tag,mono+"color:"+gold+";");write(tag,nose?"NOSE CAM":"LONGSHOT");
 dress(name,"font:800 "+(compact?17:22)+"px sans-serif;letter-spacing:-.6px;color:"+white+";");
 write(name,d?(ended?(d.lost?"Out of range":Math.round(d.span)+" m flown"):Math.round(d.speed*3.6)+" km/h"):s.guiding.reconnecting?"Reconnecting…":"Linking…");
 dress(read,"font:600 "+(compact?10:12)+"px ui-monospace,monospace;color:#fffdf4df;");
 write(read,d?(ended?(d.loss?(d.loss/512000).toFixed(1)+" m³ cut":d.lost?" ":"Airburst"):step(d.span)+" m    ALT "+step(d.y)):" ");
 const release=armed&&releaseHint();
 dress(link,(release?'font:700 14px sans-serif;':mono)+"color:"+color+";margin-top:1px;");
 write(link,release||(ended?(d.lost?"LINK LOST":d.cuts+" BREACH"+(d.cuts===1?"":"ES")):!d?" ":trigger?"BURST":d.depth?"INSIDE":d.brake?"BRAKING":d.alt?"BOOST":manual?"MANUAL":d.locked?"LOCKED":"COAST"));
 const dest=armed&&s.dash?sight(d):null;
 const w=compact?14:19;
 for(let i=0;i<4;i++){
  const right=i&1,bottom=i&2;
  const left=dest?.left+(right?w-7:-w),top=dest?.top+(bottom?w-7:-w);
  dress(ret[i],dest?fg+"width:7px;height:7px;left:"+left+"px;top:"+top+"px;border-"+(right?"right":"left")+":2px solid "+color+";border-"+(bottom?"bottom":"top")+":2px solid "+color+";filter:drop-shadow(0 1px 1px #000b);opacity:.94;":hide);
 }
 dress(mark,dest?fg+"left:"+dest.left+"px;top:"+dest.top+"px;margin:-2px;width:4px;height:4px;background:"+gold+";border-radius:3px;box-shadow:0 1px 4px #000c;":hide);
 dress(range,dest?.meters>3?fg+mono+"left:"+dest.left+"px;top:"+(dest.top-w-23)+"px;transform:translateX(-50%);padding:3px 5px;border-radius:2px;letter-spacing:.4px;white-space:pre;background:#0d171cbc;color:"+color+";":hide);
 if(dest?.meters)write(range,Math.round(dest.meters)+" m");
 const bearing=d?(Math.atan2(d.dx,-d.dz)*180/Math.PI+360)%360:0;
 const c=Math.round(bearing/5);
 for(let i=0;i<ticks.length;i++){
  const q=ticks[i],h=c+i-8,left=50+(h*5-bearing)*.397,m=((h%72)+72)%72;
  write(q,m%9===0?letters[m/9]:m%3===0?step(m*5):"");
  dress(q,armed&&!compact?fg+mono+"top:28px;left:"+left+"%;transform:translateX(-50%);height:25px;display:flex;justify-content:center;align-items:flex-start;border-bottom:2px solid "+(m%9===0?gold:white)+";width:"+(m%3===0?9:2)+"px;opacity:"+Math.min(.96,(9-Math.abs(h-c))*.28)+";":hide);
 }
 dress(hit,d&&!ended&&d.age-d.tap<25?fg+mono+"left:50%;top:37%;transform:translateX(-50%);color:"+gold+";font-size:14px;":hide);
 if(d)write(hit,(d.depth?"PUNCH THROUGH":"BREACH")+"   × "+d.cuts);
 if(pad.active){
  stuntStrip(hint,!armed||release&&d.depth?['X','Exit']:d.depth?['RT','Detonate','X','Exit']:
   release?['Y','Camera','X','Exit']:[pad.standard?'R':'L','Steer','L3','Boost','LT','Brake','RT','Detonate','Y','Camera','X','Exit']);
  return;
 }
 dress(hint,!compact?abs+"bottom:34px;left:50%;transform:translateX(-50%);background:#0c1621ac;border-radius:4px;padding:9px 16px;color:"+white+";font:650 14px sans-serif;white-space:pre-wrap;text-align:center;width:max-content;max-width:95%;":"display:none;");
 write(hint,keyHints(!armed?"E   Exit":d.depth?"Click   Detonate     E   Exit":
  "Mouse / WASD   Steer     Shift   Boost     Right click   Brake     F   "+(nose?"Chase":"Nose cam")+"     Click   Detonate     E   Exit"));
}
