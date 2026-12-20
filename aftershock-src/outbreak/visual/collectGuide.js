import {collectState} from '../collect.js';
import {callPrice,powerName} from '../collectFeedback.js';
import {placement} from './placement.js';

let hoop=null,tag=null,diamond=null;
const style='pointer-events:none;white-space:nowrap;font:900 11px/1.15 sans-serif;letter-spacing:.6px;padding:4px 7px;background:#07141bec;border-bottom:2px solid currentColor;border-radius:2px;';
const gold=style+'color:#ffe268;',sky=style+'color:#b6e8ff;',mint=style+'color:#85ffdf;';
function remove(t){if(placement(t))destroy(t);return null;}
function closeLight(){hoop=remove(hoop);tag=remove(tag);}
export function clearCollect(){closeLight();diamond=remove(diamond);}
function move(at,x,y,z){
 // Spawn stores positions as floats. Do not dirty a static label every
 // frame just because the deck height rounded during the previous write.
 if(Math.abs(at.x-x)>.00001)at.x=x;
 if(Math.abs(at.y-y)>.00001)at.y=y;
 if(Math.abs(at.z-z)>.00001)at.z=z;
}
function label(node,x,y,z,text,style){
 const at=placement(node);
 if(!at)return spawn({at:[1,x,y,z],text,style});
 if(node.text!==text){
  node.text=text;
  if(node.style!==style)node.style=style;
 }
 move(at,x,y,z);
 return node;
}
export function showCollect(w,nav,p,eye){
 const r=collectState(w,nav);
 if(!r||!p||!w.powerOn||w.phase==='lost'){clearCollect();return null;}
 const g=r.g,c=g.quest.calls,l=g.lights.corner,spot=r.corner,view=eye||p;
 let a;
 for(const pickup of w.pickups)if(pickup.call&&pickup.fork&&pickup.until>w.time){a=pickup;break;}
 const fork=a?.fork,bonus=a?.gold>0;
 if(fork){
  // Clear the tip of the fully scaled, floating diamond even at 26 m.
  diamond=label(diamond,fork.p[0],fork.y+2.75,fork.p[1],
   bonus?'◆   14s SHIELD':'◆   8s SHIELD',bonus?gold:sky);
 }else if(diamond)diamond=remove(diamond);
 if(spot&&(!r.lit||l?.active)&&(view.x-spot.x)**2+(view.y-spot.y)**2+(view.z-spot.z)**2<38*38){
  // Keep the 6.5 m lure boundary exact. The live ring and its label
  // switch to mint together when all three walkers are inside.
  const on=l?.active?1:0,at=placement(hoop);
  if(!at)hoop=spawn({at:[1,spot.x,spot.y+.115,spot.z],size:[13,13,13],color:[on,0,0],'outbreak/visual/receiver':{shape:1}});
  else{
   move(at,spot.x,spot.y+.115,spot.z);
   if(hoop.color.l!==on)hoop.color.l=on;
  }
  tag=label(tag,spot.x,spot.y+2.65,spot.z,on?Math.ceil(l.active)+'s   ·   DAZZLE':
   'CORNER LIGHT   ·   '+(l?.detail||'LURE   0/3'),on?mint:gold);
 }else if(hoop||tag)closeLight();
 const receiver=r.available&&w.wave>=12&&!c.left&&!g.quest.firstLight?r.site:null;
 const corner=!r.lit&&spot&&(!receiver||(p.x-receiver.x)**2+(p.z-receiver.z)**2<9);
 const point=corner?spot:receiver;
 if(fork||point){
  const mark=nav.callSite||(nav.callSite={});
  mark.x=fork?fork.p[0]:point.x;mark.y=fork?fork.y:point.y;mark.z=fork?fork.p[1]:point.z;
  mark.kind='lastCall';
  mark.near=(p.x-mark.x)**2+(p.z-mark.z)**2<=2.4**2&&Math.abs(p.y-mark.y)<.56;
  mark.price=fork||corner?0:callPrice(w);mark.locked=!fork&&!corner&&p.points<mark.price;
  mark.name=fork?powerName(a.kind):corner?'Corner light':'Collect Call';
  mark.hint=fork?(bonus?'◆ 14s shield':'◆ 8s shield'):corner?'Lure three here':r.lit?'3 shields anywhere':'3 shields near power';
 }else nav.callSite=null;
 return c;
}
