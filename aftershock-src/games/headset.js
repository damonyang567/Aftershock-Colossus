// Spawn owns the XR session, stereo views and the in-headset screen.
// Its navigator exposes world-space poses on the head and hand pads.
// Never request a second session, or rotate the camera by the head pose.
export const xr={
 active:false,sampled:false,parked:false,reclaim:false,controls:false,buttons:null,point:null,head:null,hand:null,
 aim:null,focus:false,tip:false,gestures:false,changed:false
};
const canonical={id:'Headset',index:-100,mapping:'standard',buttons:Array(16).fill(0),axes:[0,0,0,0]};
const devices=[canonical];
// A paired console pad and a pinch can belong to the same wearer.
// Reuse the pad slot for the hand sample so the first intentional
// pinch is not filtered as a held trigger on a newly connected device.
const pairedHands=[{...canonical}];
const hands={head:{},left:{},right:{},pinch:{}};
const bindings={jump:0,lower:1,use:2,fly:3,hook:4,swap:5,alt:6,menu:9,run:10,kit:13};
let physical=0,latched=false,turnLatch=false,priorMode='',tracked=0,pairedSelecting=false;
const names={L:'L stick',R:'R stick',A:'A',B:'B',X:'X',Y:'Y',LB:'L grip',RB:'R grip',LT:'L trigger',RT:'R trigger',Start:'B',L3:'L click',R3:'R click',D:'L stick',Down:'R ↓',Right:'R ↑'};
export function headsetLabel(key){return xr.active&&xr.controls&&names[key];}
function readVector(out,v){
 const x=v?.x??v?.[0],y=v?.y??v?.[1],z=v?.z??v?.[2];
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
 out.x=x;out.y=y;out.z=z;
 return true;
}
function normalize(out,x,y,z){
 const n=Math.hypot(x,y,z);
 if(!Number.isFinite(n)||n<1e-5)return false;
 out.dx=x/n;out.dy=y/n;out.dz=z/n;
 return true;
}
function orientation(out,p){
 const d=p.forward||p.direction;
 if(d)return normalize(out,d.x??d[0],d.y??d[1],d.z??d[2]);
 const q=p.orientation||p.quaternion||p.rotation;
 const x=q?.x??q?.[0],y=q?.y??q?.[1],z=q?.z??q?.[2],w=q?.w??q?.[3];
 if(Number.isFinite(w)){
  // Rotate local -Z. Division by squared length keeps a scaled
  // quaternion from deflecting the barrel.
  return normalize(out,-2*(x*z+w*y),2*(w*x-y*z),x*x+y*y-z*z-w*w);
 }
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 return normalize(out,-Math.sin(y)*Math.cos(x),Math.sin(x),-Math.cos(y)*Math.cos(x));
}
function pose(out,device){
 const p=device?.pose;
 if(!p||p.hasOrientation===false||!orientation(out,p))return null;
 const q=p.orientation||p.quaternion;
 const x=q?.x??q?.[0],y=q?.y??q?.[1],z=q?.z??q?.[2],w=q?.w??q?.[3];
 const length=x*x+y*y+z*z+w*w;
 if(Number.isFinite(length)&&length>1e-6){
  out.rx=1-2*(y*y+z*z)/length;out.ry=2*(x*y+w*z)/length;out.rz=2*(x*z-w*y)/length;
 }else{
  const flat=Math.hypot(out.dx,out.dz);
  out.rx=flat>1e-6?-out.dz/flat:1;out.ry=0;out.rz=flat>1e-6?out.dx/flat:0;
 }
 out.located=p.hasPosition!==false&&readVector(out,p.position||p.at);
 return out;
}
function value(device,i){
 const b=device?.buttons?.[i],v=typeof b==='number'?b:b?.value;
 return Number.isFinite(v)?Math.max(0,Math.min(1,v)):b?.pressed?1:0;
}
function stick(device,index){
 const axes=device?.axes;
 return axes?.length>=2?axes[(axes.length>=4?2:0)+index]:0;
}
function control(key){
 const p=xr.buttons?.[key]?.press;
 return !!(p&&(p.held||p.pressed));
}
export function inPlay(s){
 return !!(s.ready&&!s.lobby&&!s.loading&&!s.entering&&!s.syncing&&!s.respawn&&!s.pendingReset&&
  !s.padPanel&&!s.armory&&!s.openShop&&!s.bindingOpen&&!s.help&&!s.odMenu&&!s.scout&&!s.playing&&
  !s.lesson?.sheet&&!s.zExit&&s.outbreak?.phase!=='lost');
}
function clear(){
 const was=xr.active;
 xr.active=xr.controls=xr.gestures=xr.tip=xr.reclaim=false;
 xr.aim=xr.point=xr.hand=xr.head=xr.grip=null;
 xr.changed=was;
 physical=tracked=0;latched=turnLatch=pairedSelecting=false;priorMode='';
 return null;
}
// The player step stops when another page takes control. The display
// can still change underneath it. Only read presence here. Sampling
// buttons or poses would spend the gesture that gives this page control.
export function headsetPresent(){
 try{
  const list=typeof navigator!=='undefined'&&navigator.getGamepads?.();
  if(!list||!Number.isSafeInteger(list.length))return null;
  for(let i=0;i<list.length;i++){
   const q=list[i];
   if(!q||q.connected===false)continue;
   if(q.hand==='head'||(q.hand==='left'||q.hand==='right')&&(q.pose||q.mapping==='xr-standard'))return true;
  }
  return false;
 }catch{return null;}
}
export function switchPausedDisplay(active){
 const guard=xr.reclaim;
 clear();
 xr.active=active;xr.reclaim=guard;
 xr.focus=xr.partial=false;xr.buttons=null;
}
// Collapse two WebXR gamepads into a single sample before the game's
// existing ownership, release, trigger and menu guards. A transient
// pinch arriving is an action, not a controller hot-plug.
// Spawn pads hand snapshots out to four axes and seven buttons even
// for bare hands. Stick motion, a physical control or an actuator is
// evidence of a controller. Remember that evidence until it leaves.
function controller(q,bit){
 if(!q){tracked&=~bit;return false;}
 if(tracked&bit)return true;
 if(q.vibrationActuator||q.hapticActuators?.length||Math.hypot(stick(q,0),stick(q,1))>.12||
   value(q,1)||value(q,3)||value(q,4)||value(q,5)||q.buttons?.[3]?.touched||
   q.id!=='headset'&&(q.axes?.length>=2||q.buttons?.length>=4))tracked|=bit;
 return !!(tracked&bit);
}
function padInput(q,pad){
 const a=q.axes;
 if(Math.hypot(a[0],a[1])>(pad?.moveDead??17)*.01||
    Math.hypot(a[2],a[3])>(pad?.lookDead??13)*.01)return true;
 for(let i=0;i<16;i++)if(value(q,i)>(i===6||i===7 ? .12 : .49)||q.buttons[i]?.pressed)return true;
 return false;
}
export function sampleHeadset(list,n,s,move,pad){
 // A local walk sample also counts on the flat menu. Another page can
 // take control before the first headset pose ever reaches this game.
 xr.sampled=true;
 let head,left,right,gamepad;
 try{
  for(let i=0;i<n;i++){
   const q=list[i];
   if(!q||q.connected===false)continue;
   if(q.hand==='head')head=q;
   else if(q.hand==='left'&&(q.pose||q.mapping==='xr-standard'))left=q;
   else if(q.hand==='right'&&(q.pose||q.mapping==='xr-standard'))right=q;
   else if(q.mapping==='standard'&&q.buttons?.length>=16&&q.axes?.length>=4)gamepad=q;
  }
  if(!head&&!left&&!right)return clear();
  const lc=controller(left,1),rc=controller(right,2);
  const l=lc||rc?left:null,r=lc||rc?right:null;
  const paired=!r&&!l&&gamepad;
  const select=paired&&(pointer.down||pointer.buttons||value(left,0)>.5||value(right,0)>.5);
  // Keep whichever input the player used last. A selection that began
  // while a stick was moving cannot become a shot when it centers.
  const usePad=paired&&(padInput(paired,pad)||priorMode==='pad'&&(!select||pairedSelecting)||
   !priorMode&&pad?.active);
  pairedSelecting=!!select;
  const mode=usePad?'pad':l&&r?'pair':l?'left':r?'right':'hands';
  xr.active=true;xr.changed=priorMode!==mode;priorMode=mode;
  xr.partial=mode==='right'||mode==='left';
  xr.controls=!!(l||r);xr.gestures=!xr.controls&&!usePad;
  xr.head=pose(hands.head,head);
  const live=inPlay(s),b=canonical.buttons,axes=canonical.axes;
  xr.grip=xr.hand=pose(hands.right,r)||(!r&&pose(hands.left,l))||null;
  xr.aim=xr.point=null;
  xr.focus=live;
  if(xr.changed){
   turnLatch=latched=false;
   canonical.id='Headset '+mode;
   xr.tip=true;
  }
  const ui=!!(live&&xr.buttons&&!xr.reclaim);
  xr.loadout=false;
  let hit=false;
  if(ui)for(const k in xr.buttons)if(control(k)){hit=true;break;}
  if(usePad){
   physical=gamepad;
   return [gamepad];
  }
  b.fill(0);axes.fill(0);
  // Standard XR layout: trigger, squeeze, touchpad, stick, two face
  // buttons. An optional gamepad can be absent on a pinch-only source.
  if(xr.controls){
   physical=r||l;
   axes[0]=stick(l,0);axes[1]=stick(l,1);
   axes[2]=stick(r,0);axes[3]=stick(r,1);
   b[0]=value(r,4);
   b[1]=value(r,5);
   b[2]=value(l,4);b[3]=value(l,5);
   b[4]=value(l,1);b[5]=value(r,1);
   b[6]=r?value(l,0):0;b[7]=value(r||l,0);
   b[10]=value(l,3);b[11]=value(r,3);
   if(live&&Math.abs(axes[2])<.42){
    if(axes[3]>.77)b[13]=1;
    if(axes[3]<-.77)b[15]=1;
   }
  }else{
   physical=0;
   // visionOS supplies an intent ray only while selecting. No
   // continuously sampled gaze, no hand skeleton or extra permission.
   // Spawn maps a held left pinch and hand travel to its native
   // movement stick. Never spend that gesture on the weapon.
   const pinch=!!(pointer.down||value(right,0)>.5);
   if(value(left,0)>.5&&move){
    axes[0]=move.right;axes[1]=-move.forward;
   }
   if(pinch&&pointer.down&&pointer.direction&&orientation(hands.pinch,pointer)){
    hands.pinch.located=readVector(hands.pinch,pointer.origin);
    xr.hand=hands.pinch;
   }else xr.hand=pinch?pose(hands.right,right):null;
   b[7]=+pinch;
  }
  // The browser supplies the target ray for a select. A grip pose
  // may be canted relative to that ray on Touch controllers.
  if(xr.controls&&pointer.direction&&orientation(hands.pinch,pointer)){
   const ray=hands.pinch,grip=xr.grip;
   ray.located=readVector(ray,pointer.origin);
   // Only borrow a hover ray from this hand. The off-hand trigger
   // can briefly own Spawn's pointer while it is held for secondary.
   if(ray.located&&grip?.located?Math.hypot(ray.x-grip.x,ray.y-grip.y,ray.z-grip.z)<.23:
      pointer.down&&b[7]>.12)xr.hand=ray;
  }
  // The host consumes the selection used to take control, but the
  // physical pinch or analog trigger may still be down when play resumes.
  // Never turn that tail into a new shot. A neutral return is immediate.
  if(xr.reclaim){
   xr.reclaim=!!(pointer.down||pointer.buttons||b[7]>.05||b[6]>.05);
   b[6]=b[7]=0;
  }
  if(!live||hit||pointer.buttons&&!pointer.down&&xr.gestures)latched=true;
  if(latched){
   if(!b[7]&&!pointer.down&&!hit&&!pointer.buttons)latched=false;
   b[7]=0;
  }
  if(ui){
   if(xr.buttons.guide?.press.pressed)xr.tip=true;
   if(xr.buttons.swap?.text==='Weapons'&&xr.buttons.swap.press.pressed)xr.loadout=true;
   for(const k in bindings)if(control(k)&&(k!=='swap'||xr.buttons.swap.text!=='Weapons'))b[bindings[k]]=1;
   if(control('walk'))axes[1]=-.75;
   if(control('left'))axes[2]=-1;
   if(control('right'))axes[2]=1;
  }
  if(paired){
   pairedHands[0].id=paired.id;
   pairedHands[0].index=paired.index??0;
   return pairedHands;
  }
  return devices;
 }catch{return clear();}
}
// One unambiguous turn per flick, with a separate reset threshold.
// Centering in a menu cannot queue a turn when play resumes.
export function snapTurn(x){
 if(Math.abs(x)<.28)turnLatch=false;
 if(!xr.focus||turnLatch||Math.abs(x)<.7)return 0;
 turnLatch=true;
 return -Math.sign(x)*Math.PI/6;
}
export function headTurn(look){
 const h=xr.head;
 return h&&Math.hypot(h.dx,h.dz)>.08?Math.atan2(-h.dx,-h.dz):look.turn;
}
export function headTilt(look){
 return xr.head?Math.asin(xr.head.dy):look.tilt;
}
const ray={};
export function aimHeadset(c,look,cast,far){
 const d=xr.hand||xr.head;
 if(!xr.active||!d)return null;
 let {dx,dy,dz}=d;
 // Converge onto the first surface along the controller ray. Weapons
 // still originate at the authoritative player position, so leaning
 // or extending a hand through a wall cannot shoot through cover.
 if(d.located){
  const x=d.x-c.x,y=d.y-c.y,z=d.z-c.z,dd=x*x+y*y+z*z;
  if(dd>.0001&&dd<4){
   const t=cast?.(d.x,d.y,d.z,dx,dy,dz,far)?.d;
   const depth=Number.isFinite(t)&&t>0?t:far;
   if(normalize(ray,dx*depth+x,dy*depth+y,dz*depth+z)){
    dx=ray.dx;dy=ray.dy;dz=ray.dz;
   }
  }
 }
 ray.dx=dx;ray.dy=dy;ray.dz=dz;
 ray.turn=Math.hypot(dx,dz)<.001?look.turn:Math.atan2(-dx,-dz);
 ray.tilt=Math.asin(Math.max(-1,Math.min(1,dy)));
 return xr.aim=ray;
}
const target={};
export function placeSight(c,dx,dy,dz,distance){
 if(!xr.active)return;
 const depth=Math.min(100,Math.max(.6,(Number.isFinite(distance)?distance:26)*.985));
 target.x=c.x+dx*depth;target.y=c.y+dy*depth;target.z=c.z+dz*depth;
 target.d=depth;xr.point=target;
}
// Pulse only on an accepted shot, never for a dry press or a menu.
export function shotFeedback(rocket){
 if(!xr.active||!physical||!xr.focus)return;
 try{
  const a=physical.hapticActuators?.[0]||physical.vibrationActuator;
  if(!a)return;
  const strength=rocket?.75:.22,ms=rocket?62:24;
  const result=a.pulse?a.pulse(strength,ms):a.playEffect?.('dual-rumble',
   {duration:ms,startDelay:0,strongMagnitude:strength,weakMagnitude:strength*.6});
  result?.catch?.(()=>{});
 }catch{} // Haptics are optional and may disappear between ticks.
}

// Write a single world-space transform for both eyes and the launch
// flash. The grip stays under the barrel and follows wrist roll. A
// pinch-only session gets a stable shoulder mount beside the headset.
export function mountTube(m,c){
 m[19]=0;
 const aim=xr.aim;
 if(!xr.active||!aim)return false;
 const grip=xr.grip,head=xr.head;
 const tracked=grip?.located&&Math.hypot(grip.x-c.x,grip.y-c.y,grip.z-c.z)<2;
 const holder=tracked?grip:head;
 if(!holder)return false;
 let rx=holder.rx,ry=holder.ry,rz=holder.rz;
 const upX=ry*holder.dz-rz*holder.dy,upY=rz*holder.dx-rx*holder.dz,upZ=rx*holder.dy-ry*holder.dx;
 let x,y,z;
 if(tracked){
  x=grip.x+upX*.095;y=grip.y+upY*.095;z=grip.z+upZ*.095;
 }else{
  const n=head.located&&Math.hypot(head.x-c.x,head.y-c.y,head.z-c.z)<2?head:c;
  x=n.x+.22*rx-.19*upX+.37*head.dx;
  y=n.y+.22*ry-.19*upY+.37*head.dy;
  z=n.z+.22*rz-.19*upZ+.37*head.dz;
 }
 // Reconcile the controller's grip with its optical ray. At arm's
 // length or closer never flip the launcher backwards to reach a hit.
 const p=xr.point;
 let dx=aim.dx,dy=aim.dy,dz=aim.dz;
 if(p){
  const a=p.x-x,b=p.y-y,d=p.z-z,n=Math.hypot(a,b,d);
  if(a*dx+b*dy+d*dz>.5){dx=a/n;dy=b/n;dz=d/n;}
 }
 const dot=rx*dx+ry*dy+rz*dz;
 rx-=dx*dot;ry-=dy*dot;rz-=dz*dot;
 const len=Math.hypot(rx,ry,rz);
 if(!(len>.001)||!Number.isFinite(x+y+z+len))return false;
 rx/=len;ry/=len;rz/=len;
 m[16]=x;m[17]=y;m[18]=z;m[19]=1;
 m[20]=rx;m[21]=ry;m[22]=rz;
 m[24]=ry*dz-rz*dy;m[25]=rz*dx-rx*dz;m[26]=rx*dy-ry*dx;
 m[28]=dx;m[29]=dy;m[30]=dz;
 return true;
}
