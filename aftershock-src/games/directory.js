// The location scout borrows only the lens. The player keeps their
// position in the street, and the room keeps running underneath it.
import {miamiTour,guideLens} from '../miami/guide.js';
import {takeStunt} from './bindings.js';
import {onWing} from './airlane.js';
import {state as s,say} from '../state.js';
const routes=[
 ['race','Redline','EIGHTH AVENUE','Jump the train in a rocket car. Punch through Relay Tower and fire the charges.','Get in','Shift + U',18.43,1.24,57.72,15.14,.83,51.9,.572,.192],
 ['crane','Deadweight','NORTH PIER','Swing 21.7 tonnes into an office tower. Lift the ball to spare the crane.','Take the controls','Shift + L',52.27,8.59,-93.34,50.55,7.37,-99.275,.72,-.141],
 ['guided','Longshot','EAST CHANNEL','Fly a rocket in from the water. Steer through the skyline or let it find your target.','Launch','Shift + 1',99.43,7.33,18.82,97.98,6.26,16.07,.771,.18],
 ['train','Money Train','THE VIADUCT','Break the rail under the moving train. Tear the gold cases out of its vault.','Call the train','U',-24.47,12.33,-24.47,-36.85,10.31,-29.125,.816,.079],
 ['hijack','Air Mail','RESCUE 41','Take the helicopter. Pick a car off the street and sling it through a window.','Board','J',-10.26,15.36,21.85,-18.45,13.83,15.33,.764,.165],
 ['contract','The Meridian Job','KING STREET','Lift a 1,281 kg safe from the penthouse. Get it to the truck in one piece.','Take the job','E',23.1,11.4,18.78,-.86,11.37,-10.93,.878,.166],
 ['block','The Big One','ENTIRE DISTRICT','Wire the supports of all 18 buildings. Fire once more to level the city.','Arm the charges','Hold Shift + K',41.86,57.74,39.53,1.74,10.25,-17.94,.934,.233],
 ['wings','Fall Line','RELAY ROOFTOP','Leap into a citywide collapse. Skim the moving train or dive under the tracks for a bigger payout.','Go to the edge','Shift + 8',17.32,60.36,-87.39,15.01,57.64,-86.03,.795,.251],
 ['raid','Low Pass','NORTH PIER','Draw a line across a building. Ride in with six rockets, then fire the charges they leave inside.','Take aim','Shift + 9',118,42,56,113,39,50,.746,.46],
 ['flash','Flash Point','JUNCTION 2','Pierce a moving fuel tank. Light the trail at the right moment to bring down the viaduct.','Ride the train','Shift + 7',-70.65,9.78,-34.65,-62.02,11.45,-29.125,.87,-.063],
 ['roofs','Runaway','EAST VIADUCT','Sprint across four moving cars. Jump the gaps and pull the brake before the tracks give way.','Climb aboard','Shift + 6',-78.5,15.41,-25.47,-66.024,11.93,-29.125,.876,-.242]
];
export const stunts=routes.map(([id,title,place,copy,verb,key,x,y,z,ax,ay,az,fov,arc])=>({id,title,place,copy,verb,key,x,y,z,ax,ay,az,fov,arc}));
let last=0;
export function canScout(){
 return !s.lobby&&!s.armory&&!s.bindingOpen&&!s.padPanel&&!s.racePending&&!s.padBoard&&
  !s.runaway&&!s.oilRun&&!s.airshow&&!s.wing&&s.ready&&
  (s.game===2||s.game===102&&!s.zombies&&!s.story&&!s.lesson&&!s.tractor&&!s.carrying&&!s.guiding)&&!s.loading&&!s.entering&&!s.driving&&!s.racing&&!s.breaker&&!s.carrying&&!s.guiding&&
  !s.playing&&!s.replay&&!s.help&&!s.hidden&&!s.onboard&&!s.syncing&&!s.pendingReset&&!s.reset&&!s.respawn&&
  !s.holdCity&&!s.blockView&&!s.cityConfirm&&!s.hookLine&&!(s.boarding>time.now);
}
export function invitation(id){
 const world=s.status,car=world?.road?.run,arm=world?.derrick,h=world?.bird;
 if(id==='roofs'){
  const a=world?.rail;
  if(a?.express?.stop>=0||!a?.express&&(a?.phase||a?.down||a?.missing))return 'Next round';
  if(a?.express)return 'Catch the train';
 }
 if(id==='flash'&&world?.rail?.down&&!world.rail.tank?.wet)return 'Next round';
 if(id==='flash'&&world?.rail?.phase===1)return 'Catch the train';
 if(id==='guided'&&world?.guided?.some(q=>q.owner===s.owner&&q.end<30))return 'Rocket busy';
 if(id==='raid'){
  if(world?.sorties?.some(q=>q.owner===s.owner))return 'Follow the flight';
  if(world?.sorties?.length>=4)return 'All jets busy';
 }
 if(id==='race'&&car)return car.owner===s.owner?'Return to car':'Ride along';
 if(id==='crane'&&arm?.owner)return arm.owner===s.owner?'Back to the crane':'Watch the swing';
 if(id==='train'&&world?.rail?.phase===1)return 'Watch the train';
 if(id==='hijack'&&h?.pilot&&!h.dead)return h.pilot===s.owner?'Return to cockpit':'In flight';
 if(id==='wings'&&world?.block)return 'Next round';
 if(id==='hijack'&&h?.dead||id==='block'&&world?.block||id==='crane'&&!arm)return 'Next round';
 if(id==='contract'&&world?.job)return 'Track the safe';
 return '';
}
export function unavailable(action){
 if(action==='Rocket busy')return 'Your rocket is still in flight. Wait for impact or choose another stunt.';
 if(action==='All jets busy')return 'Four jets are in the air. Wait for one to land or choose another stunt.';
 if(action==='In flight')return 'Another pilot is flying. Pick another stunt or wait for the helicopter.';
 if(action==='Next round')return 'This one is spent. It is back when the next round rebuilds the city.';
 return '';
}
// Same words can describe a different driver's car or a new pickup.
// Keep primitive IDs, since a report can also change in place.
export function stuntTarget(id,visit){
 const world=s.status,rail=world?.rail;
 let target,operator;
 if(id==='race'||id==='crane'){
  const seat=id==='race'?world?.road?.run:world?.derrick;
  target=seat?.id;operator=seat?.owner;
 }else if(id==='hijack'){
  target=world?.bird?.id;operator=world?.bird?.pilot;
 }else if(id==='raid')target=world?.sorties?.find(q=>q.owner===s.owner)?.id;
 else if(id==='contract'){target=world?.job?.id;operator=world?.job?.serial;}
 else if(id==='train'||id==='flash'||id==='roofs'){
  target=rail?.train?.[id==='flash'?2:0];
  if(id==='roofs')operator=rail?.express?.by;
 }
 const load=s.tractor?world?.hands?.find(h=>h.owner===s.owner)?.seed:null;
 return id+'/'+visit+'/'+s.owner+'/'+operator+'/'+target+'/'+!!s.tractor+'/'+load;
}
function watch(cam,c,look){
 if(cam.miami){s.cinema=guideLens(cam,c,look);return;}
 const f=stunts[cam.index],h=s.status?.bird,r=s.status?.road?.run,b=s.status?.derrick;
 const live=f.id==='flash'?s.status?.rail?.tank:f.id==='race'?r:f.id==='hijack'?h:f.id==='crane'&&b?.owner?b:null;
 const elapsed=me?.reduceMotion?0:Math.min(1,(time.now-cam.time)/11.5);
 const angle=f.arc*(1-(1-elapsed)**3);
 let x=f.ax,y=f.ay,z=f.az,dx=f.x-x,dz=f.z-z,dy=f.y-y;
 if(live&&Number.isFinite(live.x+live.y+live.z)){
  if(f.id==='flash'||f.id==='race'&&r.done<0||f.id==='hijack'&&h.pilot||f.id==='crane'){
   x=live.x;y=live.y;z=live.z;
  }else if(f.id==='race'&&r.done>=0){
   x=13.35;y=13;z=-101;dx=45;dy=18;dz=53;
  }
 }
 cam.rocket=null;cam.wing=null;cam.jet=null;
 if(f.id==='raid'){
  const t=me?.reduceMotion ? .12:elapsed;
  const p=cam.jet={x:119-59.5*t,y:35-9.11*t,z:13-37.49*t,dx:-.8394,dy:-.1281,dz:-.52862,age:28,bank:-.284-t*.3};
  const at=onWing(p,0,.43,-.37),eye=onWing(p,-13.03,5.23,12.93);
  x=at[0];y=at[1];z=at[2];dx=eye[0]-x;dy=eye[1]-y;dz=eye[2]-z;
 }
 if(f.id==='wings'){
  const p=cam.wing={x:f.ax,y:f.ay,z:f.az,angle:-.422,yaw:0,bank:-.293+angle*.63,v:27,span:.91,visible:true};
  x=p.x-.48;y=p.y-.15;z=p.z+.217;
 }
 if(f.id==='guided'){
  // The display model borrows the real nose, hinges and turbine.
  // It has no pilot, collision record, room input or blast.
  const t=me?.reduceMotion ? .25 : Math.min(1,(time.now-cam.time)/14);
  const p=cam.rocket={x:97.24-20.2*t,y:6.43+4.26*t,z:15.75-6.74*t,
   dx:-.946,dy:.198,dz:-.315,age:64,bank:-.315+.221*angle,gas:.88,heat:1};
  x=p.x+.928;y=p.y-.177;z=p.z+.303;
 }
 if(f.id==="train"){
  const rail=s.status?.rail,j=rail?.train?.[0]*4;
  if(j&&s.bounds[j+3]>0){x=s.bounds[j];y=s.bounds[j+1]+.36;z=s.bounds[j+2];}
 }
 const aspect=canvas.width/Math.max(1,canvas.height),portrait=aspect<.91;
 const vf=f.fov*(portrait?1.22:1);
 const co=Math.cos(angle),si=Math.sin(angle),scale=portrait?1.38:1;
 c.x=x+(dx*co+dz*si)*scale;c.z=z+(dz*co-dx*si)*scale;
 c.y=y+dy+Math.sin(angle)*.53;
 const bearing=Math.atan2(c.x-x,c.z-z);
 const horizon=Math.atan2(y-c.y,Math.hypot(c.x-x,c.z-z));
 const right=portrait?0:Math.atan(Math.tan(vf*.5)*Math.min(aspect,2.1)*.246);
 look.turn=bearing+right;look.tilt=horizon-(portrait?.145:.014);
 look.locked=false;
 s.cinema=vf;s.waterfront=c.z< -53;
}
function close(c,look){
 const m=s.scout.saved;
 c.x=m.x;c.y=m.y;c.z=m.z;look.turn=m.turn;look.tilt=m.tilt;
 s.cinema=m.fov;s.waterfront=m.north;s.zoom=m.zoom;s.scout=null;
 s.wait=Math.max(.22,s.wait);s.breech=s.squeezed=false;
}
export function directory(a,touch,c,look){
 const miami=s.game===102;
 const open=a.stunts?.pressed||touch.stunts||miami&&touch.cityGuide;
 if(miami)touch.cityGuide=false;
 touch.stunts=false;
 if(s.game===4){
  s.scout=null;
  if(open)say("Riptide   ·   Shift + K   Breach dam     M   Views");
  return false;
 }
 let cam=s.scout;
 if(!cam){
  if(!open)return false;
  if(!canScout()){if(!s.cityConfirm)say(miami?'Return on foot to open the city guide':'Return to the street to choose a stunt');return false;}
  cam=s.scout={saved:{x:c.x,y:c.y,z:c.z,turn:look.turn,tilt:look.tilt,fov:s.cinema,north:s.waterfront,zoom:s.zoom},
   miami,index:miami?(s.map>=13&&s.map<=21?s.map-13:0):last,epoch:s.resetTick,time:time.now,held:0};
  s.zoom=s.walkSpeed=s.step=0;s.wait=0;s.breech=s.squeezed=false;
  watch(cam,c,look);return true;
 }
 // A remote rebuild, a new replay, or a switch of rooms cancels a
 // preview without issuing a control into either scene.
 if(s.respawn||cam.epoch!==s.resetTick||cam.miami!==miami||!canScout()||cam.cancel||a.det.pressed||a.info.pressed||a.quiet.pressed){
  close(c,look);return true;
 }
 const dist=Math.abs(a.move.right)>.5?a.move.right:-a.move.forward;
 const direction=Math.abs(dist)>.5?Math.sign(dist):0;
 const browse=cam.jump!=null||cam.step;
 const take=cam.take||!browse&&(open||a.jump.pressed);
 const step=cam.step||Math.sign(pointer.wheel||0)||(a.next.pressed||miami&&a.site?.pressed?1:0)||(direction!==cam.held?direction:0);
 cam.held=direction;cam.step=0;cam.take=false;
 // A box is read by the HUD after walk. Don't browse underneath it,
 // even if a key or wheel arrives in this same sample.
 if(cam.box||take){
  if(miami){
   const choice=miamiTour[cam.index];
   cam.jump=null;
   if(!cam.box&&cam.shown===choice.id){
    close(c,look);
    return {spot:choice.spot};
   }
   watch(cam,c,look);return true;
  }
  const id=stunts[cam.index].id,action=invitation(id);
  cam.jump=null;
  if(cam.shown!==stuntTarget(id,action)){
   cam.changed=true;
  }else if(!cam.box){
   if(unavailable(action))cam.refused=time.now+2.45;
   else{
    close(c,look);
    s.scan=s.showStats=false;takeStunt(a,touch,id);
    return false;
   }
  }
 }else{
  if(!browse)for(const [j,k]of ['one','two','three','four','five','six','seven','eight','nine','winch','contract'].entries())if(a[k]?.pressed)cam.jump=j;
  if(cam.jump!=null||step){
   const length=miami?miamiTour.length:stunts.length;
   cam.index=cam.jump??((cam.index+step+length)%length);
   if(!miami)last=cam.index;
   cam.time=time.now;cam.jump=null;cam.refused=cam.updated=-1;
  }
 }
 watch(cam,c,look);return true;
}
