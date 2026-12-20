// Adapt the local shop view (retail/upgrades.js). The writer still owns
// every point and item. A late bank can resume at any part of the stroke.
import {placement} from '../placement.js';
import {stats,upgradePrice} from '../../combat/arsenal.js';
import {controls,drive,resetPress,printFlap} from './cycle.js';
import {displayOf} from './mounted.js';
import {pressBearing} from './motion.js';
import {pressSize} from './press.js';

let body,sign,anchor,room,frame=-1,started=0,owner,birth,epoch,groups=0,small=false;
const props=new Map();
const lens={world:{vesper:{normal:[0,1]}},garage:{marker:null},coop:{localDown:false}};
const price={price:0},freeTier={price:1500};
const frost='pointer-events:none;white-space:nowrap;text-align:center;font:900 12px/1.12 sans-serif;letter-spacing:.7px;color:#efafff;padding:3px 6px;background:#070f16db;border-bottom:2px solid #efafff;border-radius:2px;text-shadow:0 1px 2px #000;';
function remove(){
 if(placement(body))destroy(body);
 body=null;frame=-1;groups=0;
}
export function clearPress(){
 remove();
 if(placement(sign))destroy(sign);
 sign=anchor=room=null;
 owner=birth=epoch=undefined;
 lens.cycle=lens.time=0;lens.weapon=lens.garage.marker=null;
 resetPress();
}
// The garage door is a fixed wall in the source. Aftershock places the
// working cluster around a checked landing. Face the glass toward it.
function seat(a,nav,w){
 const yaw=pressBearing(a,nav,w);
 const n=lens.world.vesper.normal;
 n[0]=Math.sin(yaw);n[1]=Math.cos(yaw);
 return {x:a.x,y:a.y,z:a.z,yaw};
}
function model(id,tier){
 const key=id*6+tier;
 let data=props.get(key);
 if(!data){
  const w=stats(id,tier);
  if(!w)return null;
  const weapon={id,tier,pattern:id>2?{name:w.baseName}:null};
  data={weapon,frame:w.frame,full:displayOf(weapon,w.frame,false),lite:displayOf(weapon,w.frame,true)};
  props.set(key,data);
 }
 return data;
}
export function showPress(w,nav,p,eye){
 const a=w.stations?.find(t=>t.kind==='vesper');
 if(!a||!p?.gear||!Number.isFinite(a.x+a.y+a.z)||w.phase==='lost'){
  if(anchor)clearPress();return;
 }
 const g=p.gear,slot=g.slot,id=g['g'+slot],tier=g['t'+slot]||0;
 const panel=model(id,tier);
 if(!panel){clearPress();return;}
 if(room!==nav||owner!==p.id||epoch!==w.seed||birth!==p.respawn||w.frame<frame||
    !anchor||anchor.x!==a.x||anchor.y!==a.y||anchor.z!==a.z){
  clearPress();anchor=seat(a,nav,w);room=nav;owner=p.id;birth=p.respawn;epoch=w.seed;
 }
 const pos=eye||p,r=(pos.x-a.x)**2+(pos.y-a.y-1.25)**2+(pos.z-a.z)**2;
 if(!Number.isFinite(r)||r>(body?38*38:35*35)){
  if(body||sign)clearPress();return;
 }
 if(sign&&!placement(sign))sign=null;
 if(!sign&&r>6.25&&r<13*13){
  sign=spawn({at:[1,a.x,a.y+1.55,a.z],text:'',style:frost});
 }else if(sign&&(r<5.76||r>=13*13)){
  if(placement(sign))destroy(sign);sign=null;
 }
 if(sign){
  const text='VESPER  ·  '+(g.cycle?'CHARGING':tier>=5?'MAX':(tier+1)+',000');
  if(sign.text!==text)sign.text=text;
 }
 const now=typeof time==='undefined'?w.time:time.now;
 const changed=frame!==w.frame;
 if(changed){started=now;frame=w.frame;}
 // Interpolate the received stroke only. Never show the return before
 // the actual gear bank advances. A paused or downed survivor holds it.
 const held=nav?.soloPaused||!p.hp||p.away;
 const lead=held?0:Math.max(0,Math.min(nav?.solo ? .05 : .1,now-started));
 const compact=!!((typeof pointer!=='undefined'&&pointer.touch)||(typeof detail==='number'&&detail<1)||r>(small?64:81));
 if(placement(body)&&small===compact&&!g.cycle&&drive[4]===tier&&
    !drive[15]&&!lens.garage.marker&&r>9&&(!changed||w.frame%4!==0))return;
 small=!!compact;
 const continuing=lens.weapon===panel.weapon&&lens.cycle>0;
 lens.time=Math.max(lens.time||0,w.time+lead);lens.state=w.phase==='playing'?'wave':w.phase;
 lens.weapon=panel.weapon;lens.frame=panel.frame;
 price.price=upgradePrice(g);lens.upgrade=price.price?price:null;
 // Uneven co-op banks must never pull the moving carriage backward.
 const stroke=g.cycle?Math.max(.00001,g.cycle-lead):0;
 lens.cycle=continuing?Math.min(lens.cycle,stroke):stroke;
 lens.coop.localDown=!p.hp;lens.points=p.points;
 lens.coop.paused=!!nav?.soloPaused;lens.coop.waiting=!!nav?.awaitingStart;
 lens.garage.marker=nav?.garageSite?.price===1500&&!p.coilClaimed?freeTier:null;
 lens.nearVesper=!!lens.garage.marker&&!lens.cycle&&price.price>1500&&r<12&&
  Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<=2.6&&(!nav?.clear||nav.clear(p,a));
 const visible=controls(lens,drive,0,lens.time);
 if(drive[15])printFlap(nav.map===5?'ENGINE':nav.map===2?'DEPOT':'GARAGE');
 const amount=pressSize(drive,small,visible?(small?panel.lite:panel.full):null);
 drive[23]=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing)?1:0;
 if(!placement(body)){
  // The original site stood on a raised foundation. Here the walkable
  // floor itself is the support. The lowest shoe is -.111 in press space.
  body=spawn({at:[1,a.x,a.y+.05661,a.z],rotation:[0,anchor.yaw,0],size:[4.08,4.08,4.08],
   obVesper:{compact:small,groups:amount}});
 }else{
  const face=body.obVesper;
  if(!!face.compact!==small)face.compact=small;
  if(groups!==amount)face.groups=amount;
 }
 groups=amount;
 if(typeof gpu!=='undefined')gpu.writeBuffer(drive);
}
