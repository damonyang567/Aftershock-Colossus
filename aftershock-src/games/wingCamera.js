import {state as s,say} from '../state.js';
import {pad,blockPartialTriggers} from './pad.js';
import {aim,restart} from '../mover.js';
import {launchSuit,trimWing,releaseLine,releaseReady,wingContact,passMark,pointsFor,ledge,rail,finish,gateHalf} from './dive.js';
const smooth=(x)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const interval=1/120;
let best=0;
export function cutAway(){
 if(!s.wing)return;
 s.wing=null;s.roll=0;s.cinema=0;s.walkSpeed=0;
}
function stageDive(c,look){
 const p=launchSuit();
 p.stage='ready';p.stamp=s.resetTick;p.here=time.now;
 p.forecast=40;p.visible=false;p.nose=false;p.now=0;p.wall=0;p.best=best;
 p.back=[c.x,c.y,c.z,look.turn,look.tilt,s.fly,s.waterfront,s.cinema,s.tool];
 p.lastTap=true;p.guard=true;p.tilt=-.711;p.pan=0;p.rollCam=0;
 s.wing=p;s.scan=false;s.zoom=s.holdCity=s.step=s.walkSpeed=s.shake=s.roll=s.cycle=s.kick=s.recoil=s.wait=0;
 s.squeezed=s.breech=s.cityConfirm=s.slow=s.fly=false;s.ignition=-10;s.tool=9;s.station=s.rail=s.north=-1;
 s.until=0;time.scale=1;restart();
}
function leave(feet,c,look,t){
 const p=s.wing;
 const [x,y,z,yaw,pitch,fly,north,fov,tool]=p.back;
 cutAway();restart();
 if(p.stage==='ready'){
  feet.x=c.x=x;c.y=y;feet.y=y-1.65;feet.z=c.z=z;
  look.turn=yaw;look.tilt=pitch;s.fly=fly;s.waterfront=north;s.cinema=fov;
 }else{
  feet.x=c.x;feet.y=c.y-1.65;feet.z=c.z;s.fly=true;s.waterfront=c.z< -53;
 }
 s.wait=.36;s.onTrigger=true;s.tool=tool;s.lastShot=time.now;
 if(t.suit){t.suit.kick=t.suit.stride=t.suit.pace=0;t.suit.weapon=tool;}
}
function start(p,seed,elapsed){
 blockPartialTriggers('LT');
 p.stage='flying';p.seed=seed;p.here=time.now;p.wall=elapsed;
 p.visible=true;p.tilt=-.47;p.launched=true;p.preview=0;p.face=1;
 s.shake=.0031;s.surge=.51;s.lastShot=time.now;
}
function end(p,contact){
 p.end=time.now;p.nose=false;
 const win=!contact&&Math.abs(p.x-ledge[0])<=gateHalf&&p.y>.18&&p.y<12;
 p.stage=win?'clear':'miss';p.hit=contact;
 if(contact){
  const railCar=contact.id&&s.status?.rail?.train?.includes(contact.id);
  p.reason=railCar?'Caught the train':Math.abs(contact.z-rail)<3?'Hit the viaduct':
   contact.y<.35?'Pulled up too late':contact.id?'Caught in the collapse':contact.side?'Clipped a wing':'Hit the street';
  p.visible=false;s.shake=.023;s.surge=.55;
 }else p.reason=win?'':p.y>=12?'Above the flares':'Wide of the gate';
 p.stampLine=s.status?.block?.tick||0;
 p.score=pointsFor(p,win);
 p.pb=win&&p.score>best;best=Math.max(best,win?p.score:0);p.best=best;
 p.done={x:p.x,y:p.y,z:p.z,v:p.v,angle:p.angle,yaw:p.yaw,bank:p.bank,air:p.air};
}
function fly(p,q,a,touch,tuck,dt){
 // Banking diagonally must not keep the suit folded after RT comes
 // up. Keyboard and touch still use the forward axis for pitch.
 const flare=+(a.jump.held&&!p.waitJump||touch.jump||!pad.active&&a.move.forward<-.33||a.alt.held&&!p.waitLift);
 if(flare)tuck=0;
 const turn=a.move.right||0;
 // Sync to the same physical collapse as the street. A short handoff
 // is bounded but never discards flight time when a room is busy.
 p.wall+=dt;
 // Never shorten a held dive to pay for room delivery. Blend the
 // clocks after the pilot has made the initial release decision.
 if(q?.dive&&p.air>2.91){
  const target=(q.tick+190)/60;
  const delta=target-p.wall;
  p.wall=Math.max(p.air,p.wall+clamp(delta,-dt*.137,dt*.184));
 }
 let left=Math.min(.184,Math.max(0,p.wall-p.air));
 p.press=tuck;p.flare=flare;
 while(left>=interval-.000001){
  const old={x:p.x,y:p.y,z:p.z,angle:p.angle,yaw:p.yaw,bank:p.bank,span:p.span};
  // Three substeps span at most 86 cm during the descent.
  let n=0;
  for(;n<3&&left>=interval-.000001;n++){
   trimWing(p,tuck,flare,turn,interval);left-=interval;
  }
  const touch=wingContact(old,p,aim);
  if(touch){end(p,touch);return;}
  passMark(p,old);
  if(p.gap&&p.train==null){
   p.train=false;
   // A player may have already derailed the train. Award the moving
   // obstacle only if a car was actually above or below the crossing.
   for(const id of s.status?.rail?.train||[]){
    const k=id*4,b=s.bounds;
    if(id&&b[k+3]>.1&&Math.abs(b[k]-p.x)<6.7&&Math.abs(b[k+2]-rail)<2.86&&b[k+1]>7){p.train=true;break;}
   }
  }
  if(p.z>=finish){end(p,null);return;}
  if(!Number.isFinite(p.x+p.y+p.z)||p.y<.19||p.x< -56||p.x>58||p.air>17){
   end(p,{x:p.x,y:p.y,z:p.z,id:0,side:0});return;
  }
 }
 if(!p.gap&&p.air>p.preview){
  p.preview=p.air+.015;p.forecast=releaseLine(p);
  if(!p.gateTone&&releaseReady(p.forecast)&&tuck){p.gateTone=true;p.warn=true;}
 }
 if(p.gap&&p.z>rail+3&&!p.passed){p.passed=true;p.through=true;s.surge=.46;}
 if(p.wasTucked&&!tuck&&p.v>17){p.snap=true;s.shake=Math.max(s.shake,.003);s.surge=.22;}
 p.wasTucked=tuck;
}
function lookAt(c,look,x,y,z){
 look.turn=Math.atan2(c.x-x,c.z-z);
 look.tilt=Math.atan2(y-c.y,Math.hypot(x-c.x,z-c.z));
}
function lens(p,c,look,dt){
 const soft=!!me?.reduceMotion,portrait=canvas.height>canvas.width;
 s.waterfront=p.z< -59;s.roll=0;
 if(p.stage==='ready'){
  const breath=soft?0:Math.sin((time.now-p.here)*1.56);
  c.x=ledge[0]+.019*breath;c.y=62.821+.028*breath;c.z=ledge[2]-.761;
  look.turn=Math.PI;look.tilt=-.753+.004*breath;
  s.cinema=1.126;return;
 }
 const finishShot=p.done;
 if(finishShot){
  const t=time.now-p.end;
  // Look back down the actual street. The player's body travels
  // through the lens on a clean run, then flares away beyond it.
  if(!p.hit){
   const q=p.done,pan=soft?0:smooth(t/4.6);
   // Keep applying lift and drag on the far side of the gate.
   while(p.visible&&p.air+interval<=q.air+Math.min(t,1.17)){
    trimWing(p,0,1,0,interval);
    if(p.z>62.5||p.y<.24)p.visible=false;
   }
   if(t>1.17)p.visible=false;
   c.x=(q.x>14?12.37:17.85)+.65*pan;c.y=5.183+15.5*pan;c.z=55.8+4.15*pan;
   lookAt(c,look,15.73,5.16+4.1*pan,-4.5);s.cinema=.929+.126*pan;
  }else{
   const q=p.done;
   const high=q.z< -39?9:5,fade=soft?1:smooth(t/2.8);
   if(t<.148&&!soft)return;
   if(q.z< -22){
    c.x=14.55;c.y=8.77+high*fade;c.z=-49.61-3.4*fade;
    lookAt(c,look,14.6,6.8+fade*1.1,-21);
   }else{
    c.x=15.55;c.y=14.3+high*fade;c.z=34.5+fade*7;
    lookAt(c,look,12.11,5.1,-14.7);
   }
   s.cinema=.982;
  }
  s.waterfront=false;return;
 }
 const response=1-Math.exp(-dt*16);
 p.pan+=(p.yaw-p.pan)*response;
 p.tilt+=(p.angle-p.tilt)*(1-Math.exp(-dt*(p.nose?18:12)));
 const angle=p.tilt,co=Math.cos(angle),si=Math.sin(angle);
 const u=-Math.sin(p.pan),w=Math.cos(p.pan);
 const v=clamp((p.v-10)/21,0,1);
 if(p.nose){
  c.x=p.x+u*co*.842;c.y=p.y+si*.842+.107;c.z=p.z+w*co*.842;
  look.turn=Math.PI-p.pan;look.tilt=angle+.099-.24*(1-smooth(p.air/.964));
  s.cinema=1.14+.103*v;
 }else{
  const up=.824+.176*v,range=portrait?5.28:4.23;
  const back=co*range+si*up,dy=co*up-si*range;
  const radius=Math.hypot(back,dy);
  const eye=aim(p.x,p.y,p.z,-u*back/radius,dy/radius,-w*back/radius,radius+.16);
  const safe=eye?clamp((eye.d-.167)/radius,.027,1):1;
  c.x=p.x-u*back*safe;c.y=p.y+dy*safe;c.z=p.z-w*back*safe;
  look.turn=Math.PI-p.pan;
  const kick=(1-smooth(p.air/.98))*.198;
  look.tilt=clamp(angle-.142-kick,-1.466,.81);
  s.cinema=.943+.107*v+.068*(1-p.span);
  if(safe<.31){c.x=p.x+u*co*.862;c.y=p.y+si*.862+.137;c.z=p.z+w*co*.862;look.tilt=angle+.084;}
 }
 s.roll=-p.bank*(p.nose?.785:.386);
}
export function wings(t,a,touch,feet,c,look,dt,issue){
 let p=s.wing;
 if(p&&p.stamp!==s.resetTick){cutAway();p=null;}
 const taking=!!touch.wings;
 const request=a.run.held&&a.eight.pressed||taking;
 touch.wings=false;
 if(request&&!p&&!s.playing&&!s.syncing&&!s.driving&&!s.onboard&&!s.carrying&&!s.breaker&&!s.guiding&&!s.blockView){
  if(s.status?.block){say('Circuit spent   ·   Back next round');return true;}
  stageDive(c,look);p=s.wing;
 }
 if(!p)return false;
 if(s.replay||s.playing||s.syncing){leave(feet,c,look,t);return true;}
 // A bare held binding can return after a device change. Only extend
 // an observed press. The pointer fallback has its own down sample.
 const held=!!(touch.fire||a.fire.pressed||a.fire.held&&p.lastTap&&!pad.interrupted);
 if(!held)p.guard=false;
 const tapped=!p.guard&&(a.fire.pressed||held&&!p.lastTap);
 p.lastTap=held;
 // A spent circuit lasts until the next round. A desktop click can
 // still dismiss the result, but a dive trigger has no action there.
 const done=p.done&&!pad.active&&!pointer.touch&&tapped&&time.now-p.end>.64;
 if(done||a.det.pressed||touch.use||a.stunts?.pressed&&!taking){
  touch.use=false;leave(feet,c,look,t);return true;
 }
 if(!p.done&&(a.fly.pressed||touch.fly))p.nose=!p.nose;
 touch.fly=false;
 const q=s.status?.block;
 // Pull up is an in-flight control. A press on the ledge must not
 // start a district collapse or override a subsequent trigger dive.
 if(a.jump!==pad.A||!a.jump.held)p.waitJump=false;
 else if(p.stage==='ready')p.waitJump=true;
 if(a.alt!==pad.LT||!a.alt.held)p.waitLift=false;
 else if(p.stage==='ready')p.waitLift=true;
 if(p.stage==='ready'){
  if(q){
   if(q.dive&&q.tick< -151)start(p,q.seed,Math.max(0,(q.tick+190)/60-dt));
   else{leave(feet,c,look,t);say('Circuit spent   ·   Back next round');return true;}
  }else if(tapped||a.jump.pressed&&!taking&&!p.waitJump)start(p,issue({tool:29,alt:true}),0);
 }
 if(p.stage==='flying'){
  if(!q&&time.now-p.here>2.19){leave(feet,c,look,t);say('Dive unavailable');return true;}
  fly(p,q,a,touch,+(held&&!p.guard||!pad.active&&a.move.forward>.35),dt);
 }
 look.locked=false;
 lens(p,c,look,dt);
 t.at.x=p.x;t.at.y=p.stage==='ready'?61.15:p.y;t.at.z=p.z;t.rotation.y=Math.PI-p.yaw;
 if(t.suit){
  const g=t.suit;g.mode=p.visible||p.stage==='ready'?2:0;g.weapon=p.stage==='ready'?7:12;
  g.grapple=0;g.pitch=p.angle;g.stride=p.bank;g.pace=p.visible?p.span:0;g.kick=p.visible?p.v:0;g.crouch=0;
 }
 return true;
}
