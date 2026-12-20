import {poseRide} from './frame.js';
import {state as s,say} from '../state.js';
import {restart,clearance,aim,quayStart} from '../mover.js';
import {grid} from '../stage.js';
import {mine,airborne} from '../games/triggers.js';
import {bays} from './parking.js';
import {pad,boardRide} from '../games/pad.js';
import {retireGrip} from '../games/fieldKit.js';
import {stops} from './stops.js';
import {jetRide} from './jetRide.js';
import {slideRide} from './slideRide.js';
import {vehicleRide} from './vehicleRide.js';

const rides={
 jet:['Jet ski','WASD steer   ·   Shift boost   ·   Fire rockets'],
 slide:['The Drop','A/D lean   ·   W tuck   ·   S brake'],
 car:['Motor deck','WASD drive   ·   Space brake'],
 heli:['Helicopter','WASD steer   ·   Space up   ·   C down']
};
const commands=['','Abandon ship','Pool glass breached','Vault opened','Observation glass breached','Bilge pumps running','Flooding reset'];
// A trigger belongs to the view it was pressed in. A ride, lift or
// respawn can replace that view and clear the weapon cooldown in one step.
const idleTrigger={held:false,pressed:false,released:false};
let held=0,interrupted=0,mouse=0,stale=0,wasTouch=false,unlocked=false;
function sampleTriggers(t,a,look){
 const touch=s.touch;
 // Mouse and pad share the auxiliary bindings. Only treat a stale
 // auxiliary hold as a mouse release if the pointer owned it first.
 const buttons=pointer.touch?0:pointer.buttons&3;
 const aux=(t.walk?.fireAux?.held?1:0)|(t.walk?.altAux?.held?2:0);
 // Ignore only the lingering binding. A new click or thumb press must
 // work even if the old Mouse0 release never reaches that binding.
 stale=(stale|mouse)&~buttons&aux;
 // The pad has its own release fence. A retired mouse binding
 // must not swallow an independent trigger on the same weapon.
 if(stale&1&&a.fire!==pad.RT)a.fire=idleTrigger;
 if(stale&2&&a.alt!==pad.LT)a.alt=idleTrigger;
 const down=buttons|(a.fire?.held||a.fire?.pressed||touch.fire?1:0)|
  (a.alt?.held||a.alt?.pressed||touch.cut||touch.erase?2:0);
 // A late click can be buffered for the next rocket even after release.
 if(wasTouch!==!!pointer.touch||!unlocked&&look.locked===false)s.squeezed=false;
 if(!pointer.down)interrupted|=buttons&1; // A pressed HUD box owns this click.
 if(s.playing||s.syncing||s.odMenu||s.armory||s.help)interrupted=down;
 else if(!pointer.touch&&look.locked===false){
  // Losing aim cannot turn a burst into a request for capture.
  interrupted|=mouse;
  if(pointer.down&&(buttons&~(mouse|interrupted)))look.locked=true;
 }
 interrupted&=down;
 held=down;mouse=buttons;wasTouch=!!pointer.touch;unlocked=look.locked===false;
}
function clearRide(){
 interrupted=held;
 const r=s.odRide;
 if(r)s.tool=r.back.tool;
 s.odRide=null;s.odHint='';s.step=s.walkSpeed=s.cinema=s.zoom=s.wait=0;
 s.stepOff=s.boostShot=s.airRun=null;s.breech=s.squeezed=false;s.ignition=-10;
 restart();
}
// A centre ray can hit a tooth of a crater with one foot over the void.
// Test the standing surface around the player's footprint independently
// of flying wreckage. Keep intentional steps at undamaged lift stops.
function levelFooting(x,y,z){
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  const h=grid.ray(x+.22*Math.cos(a),y+.04,z+.22*Math.sin(a),0,-1,0,.08,false);
  if(!h||h.ny<.95)return false;
 }
 return true;
}
function nearCut(p,support){
 const hits=s.status?.ship?.hits;
 if(!hits)return false;
 for(const h of hits){
  const b=h.bore;
  let x=p.x-h.x,y=p.y-h.y,z=p.z-h.z;
  if(b){
   x=p.x-b[0];y=p.y-b[1];z=p.z-b[2];
   const d=b[3]*b[3]+b[4]*b[4]+b[5]*b[5];
   const t=Math.min(1,Math.max(0,(x*b[3]+y*b[4]+z*b[5])/Math.max(d,1e-12)));
   x-=t*b[3];y-=t*b[4];z-=t*b[5];
  }
  if(x*x+y*y+z*z<(h.r*1.1+.28)**2)return true;
 }
 // A distant full archive alone must not relocate a lift on a stair.
 // For evicted hits the supporting patch still records the fracture.
 return hits.length===512&&grid.parts.get(support.owner)?.raw.length>4;
}
// An impact can remove the floor underneath a directory stop or the
// spot where a rider set off. Search the same deck, starting behind the
// original view so a short detour still faces the feature on arrival.
function findLanding(p,look){
 const support=aim(p.x,p.y+.18,p.z,0,-1,0,.56);
 if(support&&support.ny>.65&&(!nearCut(p,support)||!support.id&&!support.bed&&
    Math.abs(support.d-.18)<.04&&levelFooting(p.x,p.y,p.z)))return;
 // A parked car can disappear while the player is driving. If the
 // launch roof no longer supports them, look on the garage floor.
 if(Math.abs(p.y-6.3)<.05&&bays.some(([x,z])=>Math.abs(x-p.x)<2.45&&Math.abs(z-p.z)<1.1))p.y=5;
 let alternate=null;
 const tryPoint=(x,z,radius=0)=>{
  const floor=aim(x,p.y+.34,z,0,-1,0,.69);
  if(!floor||floor.ny<.95||floor.id)return false;
  const y=p.y+.35-floor.d;
  const level=Math.abs(y-.01-p.y)<.04&&levelFooting(x,y-.01,z);
  if(!level&&alternate)return false;
  if(!quayStart(x,y,z)||!quayStart(x,y,z-.19)||!quayStart(x,y,z+.19))return false;
  const f=Math.cos(look.tilt);
  if(aim(x,y+1.65,z,-Math.sin(look.turn)*f,Math.sin(look.tilt),-Math.cos(look.turn)*f,1.45))return false;
  // Prefer the actual deck over a neighbouring tread or pipe casing
  // or the jagged lip of a crater. Keep the first safe fallback.
  if(!level){
   if(!alternate)alternate={x,y,z,radius};
   return false;
  }
  p.x=x;p.y=y;p.z=z;return true;
 };
 for(let radius=.65;radius<7;radius+=.65){
  const steps=Math.ceil(9*radius)+6;
  for(let i=0;i<steps;i++){
   const angle=look.turn+Math.PI*2*(i%2?1:-1)*Math.ceil(i/2)/steps;
   if(tryPoint(p.x+radius*Math.sin(angle),p.z+radius*Math.cos(angle),radius))return;
  }
 }
 if(alternate){p.x=alternate.x;p.y=alternate.y;p.z=alternate.z;return;}
 // Larger chains of blasts can remove all the planks around the pool.
 // The wide forward apron provides several independent routes back.
 if(s.map===0&&Math.abs(p.y-44)<.5){
  const home=stops[0];
  for(const dz of [-8,-12,-20,-30,-41]){
   for(const dx of [0,6,-6,-12])if(tryPoint(home.x+dx,home.z+dz))return;
  }
 }
 // Keep the requested view accessible even if a whole landing is gone.
 s.fly=true;
}
function arrive(p,look,q,checkFloor=true){
 p.x=q.x;p.y=q.y;p.z=q.z;
 look.turn=q.yaw;look.tilt=q.tilt||0;s.fly=!!q.fly;
 if(!s.fly){
  clearance(p,look);
  if(checkFloor&&(s.stats.removed>0||s.status?.ship?.hits?.length))findLanding(p,look);
 }
}
// In ship coordinates the sea rises past the fixed aerial stop. Track
// the exposed stern as she heels. Free flight disengages the tracking,
// while mouse look remains an offset from the moving sightline.
let aerial=null;
function trackAerial(p,look){
 const a=aerial,q=s.status?.ship;
 if(!s.fly||s.map!==3||s.odRide||Math.abs(p.x-a.x)+Math.abs(p.y-a.y)+Math.abs(p.z-a.z)>.001){
  aerial=null;return false;
 }
 if(!q||q.flood===a.flood)return false;
 const home=stops[3],f=Math.max(0,Math.min(1,(q.flood-.18)/.82)),k=f*f*(3-2*f);
 p.x=a.x=home.x*(1-k);p.z=a.z=home.z+68*k;
 const sea=q.sink-q.roll*p.x+q.pitch*p.z;
 p.y=a.y=Math.max(home.y+65*k,sea+14);
 const dx=p.x+14*k,dz=p.z+91.4-192*k;
 const yaw=Math.atan2(dx,dz),tilt=Math.atan2(16.8+24*k-p.y-1.65,Math.hypot(dx,dz));
 look.turn+=yaw-a.yaw;look.tilt+=tilt-a.tilt;
 a.yaw=yaw;a.tilt=tilt;a.flood=q.flood;
 return true;
}
export function shipGo(p,look,index){
 const q=stops[index]||stops[0];
 clearRide();
 s.map=q===stops[0]?0:index;s.rail=s.station=s.north=-1;
 s.odMenu=false;s.odGo=null;s.jobFocus=false;s.waterfront=true;
 arrive(p,look,q);
 aerial=index===3?{x:p.x,y:p.y,z:p.z,yaw:q.yaw,tilt:q.tilt,flood:0}:null;
 if(aerial)trackAerial(p,look);
}
function publish(t,p,c,look){
 // These are shared fields. Do not keep publishing an unchanged
 // pose when the player sits at the wheel or leaves a ride.
 const at=t.at,rot=t.rotation,kit=t.suit;
 if(at.x!==Math.fround(p.x))at.x=p.x;
 if(at.y!==Math.fround(p.y))at.y=p.y;
 if(at.z!==Math.fround(p.z))at.z=p.z;
 if(rot.y!==Math.fround(look.turn))rot.y=look.turn;
 if(kit){
  const kick=Math.abs(s.recoil)<.0001?0:s.recoil,weapon=s.tool>=11?s.tool+2:s.tool;
  if(kit.pitch!==Math.fround(look.tilt))kit.pitch=look.tilt;
  if(kit.stride)kit.stride=0;
  if(kit.pace)kit.pace=0;
  if(kit.grapple)kit.grapple=0;
  if(kit.crouch)kit.crouch=0;
  if(kit.kick!==Math.fround(kick))kit.kick=kick;
  if(kit.weapon!==weapon)kit.weapon=weapon;
 }
 if(!s.odRide){c.x=p.x;c.y=p.y+s.eye;c.z=p.z;}
}
function nearby(p){
 const x=p.x,y=p.y,z=p.z;
 if(y> -2&&y<4&&x>=7&&x<32&&z>95&&z<132)return 'jet';
 if(y>3.8&&y<9&&Math.abs(x)<12&&z>49&&z<74)return 'car';
 if(y>42&&y<51&&Math.abs(x)<14&&z>135&&z<167)return 'heli';
 if(y>42&&y<65&&x>2&&x<17&&z>93&&z<109)return 'slide';
 if(y>42&&y<48&&x>3&&x<16&&z>46&&z<55)return 'slide';
 return '';
}
// Crossing the lip on foot starts the descent. Dot the actual movement
// with the launch direction so walking across or away from the flume
// leaves the player free to choose the other lane.
function enterSlide(p,a,look){
 if(s.fly||p.y<60.72||p.y>61.28||p.z<97.6||p.z>98.55||
    Math.min(Math.abs(p.x-7),Math.abs(p.x-12))>1.42)return false;
 const forward=a.move.forward||Number(!!a.upKey?.held)-Number(!!a.downKey?.held);
 const side=a.move.right||Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held);
 return forward*Math.cos(look.turn)+side*Math.sin(look.turn)>.12;
}
function actionAt(p){
 const x=p.x,y=p.y,z=p.z,q=s.status?.ship;
 if(y>42&&y<47&&Math.abs(x-13)<6&&Math.abs(z+10.5)<6&&!(q?.breach>=0))return 2;
 if(y>14&&y<20&&Math.abs(x+6.5)<8&&Math.abs(z)<5&&!q?.vault)return 3;
 if(y> -6&&y<1&&x>18&&x<29&&Math.abs(z+67.5)<7&&!(q?.lounge>=0))return 4;
 if(y> -7&&y<0&&Math.abs(x)<16&&z>26&&z<77&&!q?.pumps)return 5;
 if(y>28&&y<34&&Math.abs(x)<9&&z< -131&&z> -145)return q?.sinking?5:1;
 return 0;
}
let roofRevision=-1,roofOpen=false,roofWide=false;
function promenadeHint(p){
 if(s.fly||s.tool!==0||s.status?.ship?.vault||Math.abs(p.x)>3.5||
    Math.abs(p.y-24)>.5||p.z< -26||p.z>9)return '';
 // The red chip sits on the actual vault roof. Check the remaining
 // floor, including holes opened or repaired by somebody else.
 const d=Math.hypot(p.x,p.z);
 if(roofRevision!==grid.revision){
  roofRevision=grid.revision;
  const clear=(x,z)=>!grid.ray(x,24.25,z,0,-1,0,.62,true);
  roofOpen=clear(0,0);
  roofWide=roofOpen&&clear(-.52,0)&&clear(.52,0)&&clear(0,-.52)&&clear(0,.52);
 }
 if(roofOpen){
  if(!roofWide)return 'Widen the hole above the vault';
  return d>10?'Casino vault   ·   Opening in the floor':'Drop in when the debris clears';
 }
 if(d<3.5)return 'Back up to shoot the red diamond';
 if(d<9)return 'Shoot the red diamond in the floor';
 return 'Casino vault   ·   Red diamond '+Math.round(d)+' m';
}
const localActions=['','Start sinking','Break the pool glass','Open the vault','Break the observation glass','Start bilge pumps'];
const deckActions=['','Sink the ship','Break pool glass','Open the vault','Flood lounge','Start pumps'];
// Refresh after moving, arriving or equipping. On Use, resolve the same
// offer again before committing it against a newer ship snapshot.
export function shipPrompt(p,near=nearby(p),action=actionAt(p)){
 const canUse=s.tool<9&&s.tool!==5&&!s.carrying&&!s.tractor&&!mine(s)&&!airborne(s);
 s.odHint=near?(canUse?'E':'J')+'  ·  '+rides[near][0]:action&&canUse?'E  ·  '+localActions[action]:
  Math.abs(p.x)>30&&!s.fly?'J  ·  Jet ski     X  ·  Pool deck':promenadeHint(p);
 s.padStation=!near&&!canUse?deckActions[action]:'';
 return canUse;
}
function board(type,p,look){
 const back=s.odRide?.back||{x:p.x,y:p.y,z:p.z,yaw:look.turn,tilt:look.tilt,tool:s.tool,fly:s.fly,
  supported:!!aim(p.x,p.y+.18,p.z,0,-1,0,.56)};
 const local=nearby(p)===type;
 const index=type==='jet'?(local?Math.max(0,Math.min(2,Math.round((p.z-104)/8))):1):type==='slide'&&local&&p.x<9.5?1:0;
 const r={type,index,back,speed:0,yaw:0,roll:0,pitch:0};
 if(type==='jet'){r.x=23;r.y=0;r.z=104+8*index;r.yaw=-Math.PI/2;}
 else if(type==='slide'){r.x=index?7:12;r.y=61;r.z=98;}
 else if(type==='car'){r.x=0;r.y=5;r.z=61;}
 else{r.x=0;r.y=44;r.z=150;}
 clearRide();s.odRide=r;s.fly=false;s.tool=type==='jet'?0:9;s.odMenu=false;
 say(pointer.touch?rides[type][0]:rides[type][0]+'   ·   '+rides[type][1]);
}
function leaveRide(t,p,c,look,finished){
 const r=s.odRide;
 clearRide();
 if(!finished){
  // Return to the dry side of the launch line. A held movement key
  // cannot instantly send the player back into a ride they just left.
  if(r.back.y>60.72&&r.back.y<61.28&&r.back.z>=97.6&&r.back.z<98.65&&
     Math.min(Math.abs(r.back.x-7),Math.abs(r.back.x-12))<1.5)r.back.z=99.65;
  arrive(p,look,r.back,r.back.supported);
 }else{
  s.fly=false;clearance(p,look);
  if(s.stats.removed>0||s.status?.ship?.hits?.length)findLanding(p,look);
  // Show the live ride control on landing. Use can now detonate a
  // charge, and the ride shortcut can change while the notice is up.
  shipPrompt(p);
 }
 publish(t,p,c,look);
 say(finished?'Splashdown':s.fly?'Flying':'Back on foot');
}
function releaseTools(c,issue){
 if(s.carrying||s.tractor){
  issue({tool:12,alt:true,ox:c.x,oy:c.y,oz:c.z,dx:0,dy:0,dz:-1});
  if(s.tractor)retireGrip();
  s.carrying=s.fetching=false;s.callAt=-1;
 }
}
export function shipControls(t,a,p,c,look,dt,issue){
 const touch=s.touch;
 if(a.info.pressed||touch.help){
  touch.help=false;s.odMenu=!s.odMenu;s.help=false;
 }
 sampleTriggers(t,a,look);
 const go=s.odGo;
 if(Number.isInteger(go)&&go>=0||a.site.pressed||touch.site){
  const i=Number.isInteger(go)&&go>=0&&go<stops.length?go:(s.map+1)%stops.length;
  touch.site=false;releaseTools(c,issue);shipGo(p,look,i);publish(t,p,c,look);
  say(stops[i].name);return true;
 }
 if(aerial&&trackAerial(p,look))publish(t,p,c,look);
 const action=s.odAction||(!s.odMenu&&!s.armory&&(a.demo.pressed||touch.demo||touch.block)?1:0);
 if(action){
  touch.demo=touch.block=false;s.odAction=0;
  if(!s.playing&&!s.syncing&&commands[action]){issue({tool:29,x:action});say(commands[action]);}
  return true;
 }
 if(s.odMenu||s.armory||s.help){
  if(!pointer.touch)look.locked=false;
  s.step=s.walkSpeed=0;
  return true;
 }
 const use=!!(a.det.pressed||touch.use),j=!!(a.hijack.pressed||touch.hijack);
 const request=s.odBoard;s.odBoard=null;touch.hijack=false;
 const prior=s.odRide;
 let r=prior;
 if(r&&request&&rides[request]&&!s.playing&&!s.syncing){
  touch.use=false;board(request,p,look);r=s.odRide;
 }else if(r&&(use||j||request==='exit'||s.playing||s.syncing||a.fly.pressed||touch.fly)){
  touch.use=false;touch.fly=false;
  leaveRide(t,p,c,look,false);return true;
 }
 if(!r){
  const shown=s.odHint,near=nearby(p),actionHere=actionAt(p);
  const canUse=(!pad.active||use||j)&&shipPrompt(p,near,actionHere);
  if(!s.playing&&!s.syncing){
   // A remote charge or a change at the bridge can repurpose Use
   // between seeing the prompt and pressing the button. Retire that
   // edge instead of detonating, boarding or operating a different switch.
   if((pad.active||pad.interrupted)&&!request&&shown!==s.odHint&&(
    a.det.pressed&&(shown?.startsWith('E')||s.odHint.startsWith('E'))||
    j&&pad.R3.pressed))return true;
   const launch=near==='slide'&&enterSlide(p,a,look);
   const type=request&&rides[request]?request:j?near||'jet':launch||use&&canUse?near:'';
   if(type){
    touch.use=false;releaseTools(c,issue);board(type,p,look);r=s.odRide;
   }else if(use&&canUse&&actionHere){
    touch.use=false;issue({tool:29,x:actionHere});say(commands[actionHere]);return true;
   }
  }
 }
 // Only replace the per-step bindings view. Spawn's physical buttons
 // keep their release edges, and movement and aim remain live.
 if((interrupted&1)&&!s.carrying){if(a.fire!==pad.RT)a.fire=idleTrigger;touch.fire=s.squeezed=false;}
 if(interrupted&2){if(a.alt!==pad.LT)a.alt=idleTrigger;touch.cut=touch.erase=false;}
 if(!r)return false;
 if(r!==prior)boardRide(a);
 s.odHint=rides[r.type][1]+'   ·   E to exit';
 if(r.type==='jet')jetRide(s,r,a,p,c,look,dt,issue,aim);
 else if(r.type==='slide'){
  if(slideRide(s,r,a,p,c,look,dt,issue)){leaveRide(t,p,c,look,true);return true;}
 }else vehicleRide(s,r,a,p,c,look,dt,issue);
 if(s.odRide===r)poseRide(r);
 publish(t,p,c,look);
 return true;
}
