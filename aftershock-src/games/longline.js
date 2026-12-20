// Take the first load off the street using the same stick inputs as the
// pilot. Only a pilot who asks for the load gets the tracking camera.
import {state as s} from '../state.js';
import {pad,blockPartialTriggers} from './pad.js';
import {retireClick} from './bindings.js';
const pilot={};
// A pickup requested before the roof clears belongs to the current
// input session. Do not cast the cable later for a different pilot.
export function cancelHoist(){
 pilot.queued=pilot.trigger=s.airQueued=false;
}
// Lift and Drop are the same action in the journal. A second press
// against an old picture could undo the first one. Use the assigned
// tick, including a solo catch-up, rather than the camera clock.
export function sentHoist(tick){
 pilot.pending={tick,id:s.status?.rig?.lift?.id};
}
// The hoist can change between flight input and the displayed action.
// A crew member's "Hoist in use" must never turn into a local Drop.
export function rememberHoist(){
 const rig=s.status?.rig,load=rig?.lift,q=pilot.pending;
 // Once a line exists, the rig report includes its event history
 // even after Drop. A missing report alone cannot confirm release.
 const gap=!rig&&pilot.liftId!=null;
 if(q&&!gap&&s.status?.bird?.pilot===s.owner&&
    (q.id!==load?.id||load&&load.owner!==s.owner||s.streetTick>q.tick))pilot.pending=null;
 const wait=pilot.pending?(q.id==null?'Casting…':'Dropping…'):gap?'Checking hoist…':'';
 // An attachment can arrive just before the HUD. Retire the old
 // queue now, even if the next flight report has already lost it.
 if(load&&s.airQueued)cancelHoist();
 const car=load?undefined:s.airTarget?.[4],queued=!load&&!!s.airQueued;
 if(pilot.liftId!==load?.id||pilot.liftOwner!==load?.owner||
    pilot.shownCar!==car||pilot.shownQueue!==queued||s.hoistWait!==wait){
  blockPartialTriggers('LT');
  // A pointer press can precede its mapped click by one sample.
  if(!pad.active)retireClick(false,pointer.buttons&2,pointer.buttons&4);
  s.touch.hoistChange=true;
 }
 s.hoistWait=wait;
 if(!gap){pilot.liftId=load?.id;pilot.liftOwner=load?.owner;}
 pilot.shownCar=car;pilot.shownQueue=queued;
}
const smooth=u=>u<0?0:u>1?1:u*u*(3-2*u);
const ease=(u,v,t)=>u+(v-u)*t;
export function departure(h,look){
 const fresh=!!h.cab&&!!h.approach;
 pilot.pending=null;pilot.liftId=pilot.liftOwner=undefined;
 s.hoistWait='';s.touch.hoistChange=true;
 Object.assign(pilot,{auto:fresh,focus:fresh,touch:false,queued:false,delay:-1,seq:s.status?.rig?.events?.at(-1)?.seq||0,
  yaw:look.turn,pitch:look.tilt,course:null,car:fresh?h.cab:null,locking:false,entered:time.now,watch:false,aimed:0,
  haul:0,dead:-1,drop:-1,height:fresh?-2.51:1.936,dolly:0,u:0,v:0,chosen:false,boom:null,dive:0});
 s.airTarget=null;s.findCar=false;s.airNotice='';s.airNoticeTill=-1;s.airReady=false;s.airQueued=false;s.airCab=fresh;s.airTracking=false;
}
function compose(p,h,look,load,dt){
 const now=time.now,q=s.status;
 if(p.watch&&load&&load.owner===s.owner&&!p.haul){
  p.haul=load.id;p.begin=now;p.az=look.turn;p.el=look.tilt;
 }
 const attached=p.haul&&load?.id===p.haul;
 const shot=q.fall?.id===p.haul&&q.fall?.owner===s.owner?q.fall:null;
 if(p.haul&&(!attached||!p.watch)){
  const hit=q.last;
  if(!p.watch||load||!shot&&!(hit?.airmail&&hit.owner===s.owner&&hit.delivery===p.haul))p.watch=false;
  else if(!shot&&p.dead<0)p.dead=now;
  if(p.drop<0)p.drop=now;
  if(p.dead>=0&&now-p.dead>1.13||now-p.drop>5)p.watch=false;
 }
 if(p.watch&&!p.haul&&now-p.aimed>1.33)p.watch=false;
 const live=!!p.haul&&p.watch;
 const blend=1-Math.exp(-dt*(live?8.8:p.dead>=0?4.51:6.7));
 let y=p.focus?-2.51:load?-4.1:1.936,x=0,z=0,d=load?5.6:0;
 if(p.focus){
  const u=p.car[0]-h.x,v=p.car[1]-h.y-y,w=p.car[2]-h.z;
  const yaw=Math.atan2(-u,-w),pitch=Math.atan2(v,Math.hypot(u,w));
  const delta=yaw-look.turn,k=p.chosen&&!me?.reduceMotion?1-Math.exp(-dt*12):1;
  look.turn+=Math.atan2(Math.sin(delta),Math.cos(delta))*k;look.tilt=ease(look.tilt,pitch,k);
 }
 if(live){
  const pkg=attached?load:shot;
  const wreck=q.freight?.wreck;
  const a=pkg?[pkg.x,pkg.y,pkg.z]:wreck?.id===p.haul?wreck.at:q.last.at;
  const rise=smooth((now-p.begin)/1.63);
  const coast=p.drop<0?0:smooth((now-p.drop)/.81);
  const u=a[0]-h.x,v=a[1]-h.y,w=a[2]-h.z;
  const r=Math.hypot(u,v,w),t=ease(.455,1,coast);
  // Slide across the pendulum's plane. Mid-swing the car is directly
  // under the belly and a camera above the tail sees neither the cable
  // nor the load. Keep both ends in frame until the latch opens.
  look.turn=p.course??ease(p.az,p.chosen?p.az-1.519:-2.175,rise);
  look.tilt=ease(p.el,ease(-.417,-.335,smooth((now-p.begin-2)/1.57)),rise)-coast*.132;
  x=t*u*rise;y=ease(-2.51,t*v,rise);z=t*w*rise;
  const thin=Math.max(1,Math.min(1.51,.663*canvas.height/canvas.width));
  d=rise*(ease(Math.max(17.45,6.2+r*.94),10.65,coast)*thin-15.7);
  if(pkg&&coast>0){
   x+=.092*coast*pkg.vx;y+=.092*coast*pkg.vy;z+=.092*coast*pkg.vz;
  }
 }
 p.u=ease(p.u,x,blend);p.height=ease(p.height,y,blend);p.v=ease(p.v,z,blend);
 p.dolly=ease(p.dolly,d,blend);
 s.airTracking=live;
}
export function hoistAssist(h,a,touch,look,dt){
 const p=pilot,rig=s.status?.rig,load=rig?.lift,now=time.now;
 let pressing=a.alt.pressed||a.hook?.pressed||touch.hook&&!p.touch;
 const target=p.focus,search=s.findCar;
 p.touch=!!touch.hook;
 const turning=pad.active&&pad.standard&&!!(pad.yaw||pad.pitch)||
  Math.abs(look.turn-p.yaw)+Math.abs(look.tilt-p.pitch)>.006;
 const moving=Math.abs(a.move.right)+Math.abs(a.move.forward)>.07||a.jump.held||a.lower.held||touch.jump||touch.lower||a.run.held;
 const manual=turning||moving||a.fire.pressed||a.fire.held||touch.fire;
 if(manual||!h.approach)p.auto=false;
 // Banking into a turn steers the helicopter without losing the
 // drop. The first deliberate look or rocket hands back the camera.
 if(turning||a.fire.pressed||a.fire.held||touch.fire)p.watch=false;
 else if(moving&&p.watch&&p.course===null)p.course=look.turn;
 if(manual||load||p.focus&&!h.cars?.some(q=>q[4]===p.car[4]))p.focus=false;
 if(s.findCar&&!load&&!manual){
  const list=h.cars||[];
  if(list.length){
   const at=list.findIndex(q=>q[4]===p.car?.[4]);
   p.car=list[(at+1)%list.length];p.chosen=true;
   p.focus=true;p.auto=false;p.watch=false;p.queued=false;
  }else{s.airNotice="No parked cars   ·   Aim for a wall";s.airNoticeTill=now+1.52;}
 }
 s.findCar=false;
 for(const event of rig?.events||[]){
  if(event.seq<=p.seq)continue;
  p.seq=event.seq;
  if(event.owner!==s.owner)continue;
  const next=event.kind==='snap'?'Line parted':event.kind==='miss'?'No hold   ·   Aim for a vehicle or wall':event.kind==='drop'?'Load released':'';
  if(next){s.airNotice=next;s.airNoticeTill=now+1.22;}
 }
 if(!p.focus)p.queued=false;
 const reached=!p.auto||h.y>25.8;
 // Losing focus on a car invalidates Cast. Once the HUD has shown
 // a matching load, the same press is Drop and needs no parked car.
 // A change of hands can already have cancelled the displayed queue.
 if(s.hoistWait||p.liftId!==load?.id||p.liftOwner!==load?.owner||load&&load.owner!==s.owner||
    !load&&(target&&!p.focus||p.shownQueue&&!p.queued)||search){
  if(!pad.active)retireClick(false,a.alt.pressed||pointer.buttons&2,pointer.buttons&4);
  pressing=false;
 }
 let hook=!!pressing;
 // A second press against "Cancel" still wins on the clearance step.
 if(p.focus&&pressing&&(!reached||p.queued)){p.queued=!p.queued;hook=false;}
 if(p.queued&&reached){hook=true;p.queued=false;}
 s.airReady=reached;s.airQueued=p.queued;s.airCab=p.focus;s.airTarget=p.focus?p.car:null;
 if(hook&&now>=p.delay){
  p.trigger=true;p.delay=now+.24;p.locking=p.focus;
  if(p.focus&&!me?.reduceMotion){p.watch=true;p.course=null;p.aimed=now;p.haul=0;p.dead=-1;p.drop=-1;}
  else if(!load)p.watch=false;
 }else p.trigger=false;
 compose(p,h,look,load,dt);
 p.yaw=look.turn;p.pitch=look.tilt;
 return p;
}
export function trigger(h,ray,issue,sx,sy,sz,dx,dy,dz){
 if(!pilot.trigger)return;
 const d=ray&&ray.d>.4?ray.d:116;
 const t=pilot.locking?pilot.car:[sx+dx*d,sy+dy*d,sz+dz*d];
 const cut=!!s.status?.rig?.lift;
 issue({tool:28,x:t[0],y:t[1],z:t[2],dx,dy,dz});
 s.rigShot=time.now;s.rigSign=cut?-1:1;
 s.kick=cut?.006:.014;s.surge=cut?.2:.41;
}
