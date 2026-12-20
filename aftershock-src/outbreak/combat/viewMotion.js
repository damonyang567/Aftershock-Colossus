// Last Ride Out cameraLayer poses. All sight, slide and reload coordinates
// here are millimetres. The packed transforms translate in world metres.
import {stats} from './arsenal.js';
import {throwBlend} from '../camera/cameraLayer.js';
import {sightLock} from '../camera/collimator.js';
const weights=[1.09,.98,0,.83,.84,1.19,1.38,.78,.91,1.04,.95,.98,1,.73,1.13,1.14,1.48];
const stops=[.078,.069,0,.069/1.08,.052/1.01,.109/1.14,.109/.94,.052/1.07,.069/.94,.109/1.26,.052/.91,.109/1.03,0,.052/1.16,.109/1.07,.109/.89,.109/.85];
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(t,a=0,b=1){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
// Each stroke has ordered attack and release beats. Only one ramp
// can be moving at a time, even on the quickest upgraded magazine.
const pulse=(t,a,b,c,d)=>t<b?ease(t,a,b):1-ease(t,c,d);

// Outbreak game.js spring, sampled one 60 Hz exposure ahead during
// ignition. A 144 Hz receipt can otherwise show only a third of the kick
// under a full flash. Give the loose hip grip a stronger initial snap.
// Both rigs keep the combat spring's overlapping impulses and return.
export function reportRecoil(w,now){
 const r=w.recoil||0,age=now-(w.shotAt??-10);
 if(!(age>=0&&age<.059&&w.serial>0)||w.id===2||w.id===12||w.cycle||w.knifeOnly)return r;
 const t=age+1/60,aim=clamp(w.ads||0);
 const attack=(58/24)*Math.exp(-23*t)*Math.sin(24*t)*(1.14-.14*aim);
 return r+Math.max(0,attack-r)*(1-.59*aim)*(1-ease(age,.024,.059));
}

// Column-major YXZ with translation. Three joints and a shell fit in 352 bytes.
function joint(m,i,x,y,z,rx,ry,rz){
 const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
 m[i]=c*e+d*b*f;m[i+1]=a*f;m[i+2]=c*b*f-d*e;
 m[i+4]=d*b*e-c*f;m[i+5]=a*e;m[i+6]=d*f+c*b*e;
 m[i+8]=d*a;m[i+9]=-b;m[i+10]=c*a;
 m[i+12]=x*.001;m[i+13]=y*.001;m[i+14]=z*.001;
}
// reload.js premultiplies the closed grasp by the magazine rotation.
// The proxy glove's centre is 15 mm left of the authored palm pivot.
const grasp=new Float32Array(16);
joint(grasp,0,0,0,0,1.34,-.26,.13);
function holdMagazine(m,x,y,z){
 for(let j=0;j<3;j++){
  const a=m[16+j],b=m[20+j],c=m[24+j];
  m[32+j]=a*grasp[0]+b*grasp[1]+c*grasp[2];
  m[36+j]=a*grasp[4]+b*grasp[5]+c*grasp[6];
  m[40+j]=a*grasp[8]+b*grasp[9]+c*grasp[10];
 }
 m[44]=(x-15*m[16])*.001;m[45]=(y-15*m[17])*.001;m[46]=(z-15*m[18])*.001;
}
// Counter-rotate the support sleeve around the wrist. The donor keeps the
// elbow down even when the palm rolls over the top to pull the Dusk slide.
// Store the shortest-arc quaternion and wrist in spare matrix W components.
function sleeve(m,blend){
 m[7]=m[11]=m[15]=0;m[19]=1;
 if(!blend)return;
 const x=m[32]*-.204-m[36]*.252+m[40]*.35;
 const y=m[33]*-.204-m[37]*.252+m[41]*.35;
 const z=m[34]*-.204-m[38]*.252+m[42]*.35;
 const a=m[0]*x+m[4]*y+m[8]*z,b=m[1]*x+m[5]*y+m[9]*z,c=m[2]*x+m[6]*y+m[10]*z;
 const vx=b*.38+c*.70,vy=-c*.64-a*.38,vz=-a*.70+b*.64;
 const len=Math.sqrt(vx*vx+vy*vy+vz*vz);
 if(len<1e-7)return;
 const angle=.5*blend*Math.atan2(len,-.64*a-.70*b+.38*c),s=Math.sin(angle)/len;
 m[7]=vx*s;m[11]=vy*s;m[15]=vz*s;m[19]=Math.cos(angle);
 const px=m[44]-.031*(m[32]+m[36])+.07*m[40];
 const py=m[45]-.031*(m[33]+m[37])+.07*m[41];
 const pz=m[46]-.031*(m[34]+m[38])+.07*m[42];
 for(let i=0;i<3;i++)m[23+4*i]=m[12+i]+m[i]*px+m[4+i]*py+m[8+i]*pz;
}
// finish.js temperGlow is already linear and can exceed one. Resolve it
// once per finish for the light strips, reflected light and powder alike.
const enamel=[null,[.64,.235,1.19],[.055,1.17,1.72],[1.95,.14,.048],[.39,1.63,.095],[2.1,1.32,.26]];
const linear=[];
export function colour(m,i,c){
 for(let j=0;j<3;j++){
  const byte=(c>>>(16-8*j))&255,u=byte/255;
  m[i+j]=linear[byte]??(linear[byte]=u<=.04045?u/12.92:((u+.055)/1.055)**2.4);
 }
}
// Forehand, rising return and flat finisher share one transform with the
// trail. Sample in the hand's local space, before foreground projection.
const sample=new Float32Array(16);
function bladePose(m,heavy,phase,age,width,sway,bob,rest,charge,mild,draw,toss=0){
 const sweep=ease(age,.024,.156),arc=Math.sin(Math.PI*sweep);
 const rise=phase===2,flat=phase===3,sign=rise?-1:1;
 const f=(heavy?(age>=0?1-ease(age,.266,.43):0):pulse(age,0,.038,.173,.32))*(.35+.65*mild);
 m[3]=1+charge*1.65+f*(heavy?1.6:.54);
 const x=mix(193*width+9*sway-17*charge,sign*(176-315*sweep),f);
 const y=mix(-157+7*bob+rest+100*charge,flat?-65+14*arc:rise?-174+149*sweep:-57-95*sweep+34*arc,f)-358*draw-86*toss;
 const z=-376-f*(heavy?167:flat?126:91)*arc;
 const rx=mix(.72-.24*charge,flat?.11-.04*sweep:rise?-.34+.89*sweep:.48-.77*sweep,f)-.91*draw;
 const ry=mix(.091-.821*charge,sign*mix(heavy?-.73:-.91,heavy?1.3:1.11,sweep),f);
 const rz=mix(-1.03+.02*charge,flat?-1.58:rise?-2.24+.35*sweep:-1.01-.34*sweep,f);
 joint(m,0,x,y,z,rx,ry,rz-.24*toss);
}
export function createMotion(){
 return {id:-1,opened:0,turn:0,nod:0,pace:0,run:0,last:-1,yaw:0,pitch:0,shot:-10,shell:[0,0,0],
  reload:0,reloading:false,reloadPose:0,stamp:0,heavy:false,returning:false,shutter:0,flashAge:0,stroke:0,
  serial:-1,side:0,variant:0,fov:0,focus:0,camera:0,tangent:0,sight:false,ink:null};
}
export function pose(m,s,w,eye,now,dt,aspect,stride,walk,mild,flashing,walkSpeed=0,knifeLeft=0){
 // A retained pre-sprint view can still hold this gun. Repair the blend
 // before interpolation, including on a paused frame. A previous invalid
 // transform may also have been captured at the shell ejection port.
 if(!Number.isFinite(s.run)){
  s.run=0;
  if(!s.shell.every(Number.isFinite)){s.shell.fill(0);s.shot=-10;}
 }
 const id=w.id,spec=stats(id,w.tier||0),p=spec.frame===1,blade=id===12,comet=id===11||id===15;
 const serial=w.serial||0,stop=stops[id],weight=weights[id];
 let age=now-(w.shotAt??-10);
 const fired=age>=0&&age<.53&&serial>0&&stop>0&&!w.knifeOnly;
 // One roll direction and flame pattern for the entire report.
 if(s.serial!==serial){
  s.serial=serial;s.side=Math.sin(serial*9.72);s.variant=(serial*1.73)%6.28;
 }
 const side=s.side;
 const yaw=eye.eye.look.turn||0,pitch=eye.eye.look.tilt||0;
 // A fresh manual reload is active even at exactly zero progress.
 const progress=clamp(w.reload||0),reloading=!knifeLeft&&!!(w.reloading||progress);
 if(s.id!==id||now<s.last||w.drawAge!==undefined){
  s.turn=s.nod=s.pace=s.run=0;s.opened=now-(w.drawAge??(w.handoff?.19:0));s.id=id;s.shot=-10;s.reload=0;s.heavy=false;
  s.reloading=false;s.reloadPose=0;s.returning=false;s.shutter=s.flashAge=s.stroke=0;
 }else if(!mild||now-s.last>.25){
  // Ignore stale motion after a stall. The same gun is still equipped,
  // so keep the original draw time and the casing's ejection point.
  s.turn=s.nod=s.pace=s.run=0;
 }else if(dt>0&&now>s.last){
  const delta=yaw-s.yaw,tilt=pitch-s.pitch;
  const strideWeight=Math.abs(w.lift||0)>1.8?0:clamp(walk);
  // Stop integrating once the last fraction of a millimetre settles.
  if(delta||tilt||s.turn||s.nod||s.pace!==strideWeight){
   const follow=1-Math.exp(-dt*(p?16:12));
   const shortest=Math.abs(delta)<=Math.PI?delta:Math.atan2(Math.sin(delta),Math.cos(delta));
   s.turn=delta||Math.abs(s.turn)>.00001?mix(s.turn,clamp(shortest/dt,-4,4),follow):0;
   s.nod=tilt||Math.abs(s.nod)>.00001?mix(s.nod,clamp(tilt/dt,-3,3),follow):0;
   s.pace=Math.abs(strideWeight-s.pace)<.00001?strideWeight:mix(s.pace,strideWeight,follow);
  }
  // Pull the stock up quickly to fire and hold it through a burst.
  // Ease back into the sprint only after the bolt has settled.
  const ready=reloading||w.ads>0||fired&&age<Math.max(.18,2*stop);
  const run=ready?0:ease(walkSpeed,5.5,9.4)*strideWeight;
  if(run!==s.run)s.run=Math.abs(run-s.run)<.00001?run:mix(s.run,run,1-Math.exp(-dt*(ready?23:9)));
 }
 const previous=s.last;
 s.yaw=yaw;s.pitch=pitch;s.last=now;
 // The writer steps at 20 Hz but quiet guest updates arrive at 10 Hz.
 // Follow the scheduled magazine and bolt beats for one such interval.
 // A late packet can hold the stroke, never pull the wrist backwards.
 if(w.reloadStart||progress!==s.reload||reloading!==s.reloading){
  if(w.reloadStart||!reloading||!s.reloading||!progress)s.reloadPose=0;
  s.reload=progress;s.reloading=reloading;s.stamp=now;
 }
 const t=reloading&&spec.duration?Math.max(s.reloadPose||0,clamp(progress+clamp(now-s.stamp,0,.1)/spec.duration)):0;
 s.reloadPose=t;
 const a=blade?0:ease(w.ads||0),free=1-a;
 const run=s.run*mild;
 const draw=Math.max(w.handoff||0,(w.cycle?ease(2.8-w.cycle,0,.23):1-ease(now-s.opened,0,.19))*mild);
 const gait=free*s.pace*mild;
 const sway=gait?gait*Math.sin(stride-.28):0,bob=gait?gait*Math.cos(2*stride-.31):0;
 const rest=free&&mild?free*(1-.7*s.pace)*Math.sin(now*2)*2.4*mild:0;
 // The same 210 ms impulse and 100 ms dry click as Last Ride Out.
 // Carry the last airborne offset into the landing instead of snapping
 // through rest on the contact frame. Neither moves the player's aim.
 const lift=w.lift||0,elapsed=now-(w.landed??-1),dry=now-(w.clickAt??-1);
 const landing=elapsed>=0&&elapsed<.21?(.56+.44*ease(elapsed,0,.059))*(1-ease(elapsed,.062,.21)):0;
 const dip=free*mild*(landing-.14*clamp(lift,-4,4)*ease(Math.abs(lift),1.8,3.8));
 const tick=dry>=0&&dry<.1?mild*Math.sin(dry*67)*Math.exp(-30*dry):0;
 // Match rig.translate's fast wrist impulse and the second, heavier
 // mechanical stop from Outbreak weaponVoices. Both run on shot time.
 const strike=fired&&mild&&age<.18?Math.sin(82*age)*Math.exp(-29*age):0;
 const settle=fired&&age<stop*1.98?weight*pulse(age,stop*.59,stop,stop+.008,stop*1.98)*mild:0;
 const kick=(p?1.25:1)*weight*clamp((w.recoil||0)*1.07+.16*strike,-.4,1.6)*mild;
 const width=clamp(aspect*1.06,.57,1);
 let x=(p?137:183)*free*width+sway*(9+7*run)+free*(s.turn*2.8*mild-24*run)+side*kick*5;
 // The exported front blade of the pistol ends 83.2 mm above the grip.
 // Seat that tip just below the optical axis rather than over the target.
 let y=mix(p?-145:-208,p?-84.5:-125,a)+rest-bob*(7+6*run)-free*(s.nod*3.2*mild+18*run)-17*dip-draw*180+kick*8;
 let z=(p?-351:-341)+kick*(p?38:34)-5.5*settle+a*(p?61:105)+bob*(4+5*run)+14*free*run+tick*3;
 let rx=(p?.159:.091)*free+kick*(.127-.076*a)-draw*.47-.015*settle-.006*bob-.023*dip-free*(.007*s.nod*mild+.067*run)+tick*.011;
 let ry=(p?.29:.235)*free*width+kick*side*.019+free*(.128*run*width-.006*s.turn*mild)+.009*sway;
 // Fold walking.carry's sprint bank and alternating foot into the
 // existing roll. A locked sight still allows the stock to twist.
 let rz=free*(-.043-.246*run+.014*s.turn*mild)-.015*settle*side+.022*sway*(1+run)+kick*side*.034-.092*a*free;
 rz+=strike*(.032*side-.012)*(1-.55*a);
 let fov=mix(56,p?49:43,a);
 if(comet){y+=15*free;z-=19*free;rx-=.05*free}
 m[3]=1;
 const toss=!knifeLeft&&w.tossAt!==undefined?throwBlend(now-w.tossAt):0;
 let ribbon=false;
 if(blade){
  if(s.shot!==w.shotAt)s.heavy=!!w.heavy||w.combo===0;
  const phase=w.combo??(serial%3||3),duration=s.heavy?.43:spec.delay;
  const contact=w.bladeContact>=w.shotAt&&w.bladeContact<w.shotAt+duration?now-w.bladeContact:Infinity;
  const stop=Number.isFinite(contact)&&mild?clamp(contact,0,s.heavy?.048:.032):0;
  age-=stop;
  bladePose(m,s.heavy,phase,age,width,sway,bob,rest,ease(w.charge||0),mild,draw,toss);
  if(flashing&&Number.isFinite(contact)&&age<duration)m[3]+=.65*(1-ease(contact-stop,0,.085));
  // cameraLayer.brightHand samples a fixed shutter, never earlier display
  // frames. Skip the draw once even the oldest sample has hit the end stop.
  // Old 25-vec4 bindings have the full weapon but no ribbon storage.
  ribbon=!!(m.length>=236&&flashing&&mild&&!w.cycle&&age>.037&&age<.27&&age<.156+16*duration*.017);
  if(ribbon)for(let i=0;i<=16;i++){
   const t=clamp(age-i*duration*.017,.037,.156);
   bladePose(sample,s.heavy,phase,t,width,sway,bob,rest,0,1,draw,toss);
   const k=100+8*i;
   for(let j=0;j<3;j++){
    m[k+j]=sample[12+j]-.026*sample[4+j]-.126*sample[8+j];
    m[k+4+j]=sample[12+j]+.037*sample[4+j]-.859*sample[8+j];
   }
  }
 }
 // A fast bolt can return before the next phone frame. Sample the
 // opening stroke on the report frame if the next draw would miss
 // the peak. Keep the original return time and the last-round catch.
 const fresh=fired&&s.shot!==w.shotAt;
 if(fresh){
  // At low rates every draw can be a fresh report. Keep the opening
  // flash, then sample the softer tail and alternate the bolt return.
  // Hold each sample until its real age catches up on faster draws.
  const gap=now-previous;
  const onReceipt=age<=.005+1e-8;
  // presentation.js dates the first visible packet 5 ms into the shot.
  const burst=!comet&&onReceipt&&Math.abs(previous-s.shot)<=.00500001&&gap>0&&gap<=.20001?ease(dt,1/30,.1):0;
  s.shutter=0;
  s.flashAge=.041*burst;
  s.returning=!!(burst&&mild&&!s.returning&&!(p&&w.ammo===0));
  s.stroke=onReceipt&&mild?stop*(s.returning?.28+.5*burst:.28)*ease(dt,stop*.4,stop*.68):0;
 }
 const slideAge=age>=0&&mild?Math.max(age,s.stroke||0):age;
 const empty=p&&!comet&&w.ammo===0;
 let slide=fired&&slideAge<stop?(p?43:29)*pulse(slideAge,0,stop*.28,stop*.4,stop):0;
 if(empty)slide=Math.max(slide,43*ease(age,.005,.023));
 let hx=p?-34:-16,hy=p?-96:-30,hz=(p?-115:-422)+settle*3-kick*6;
 let hr=-.04*kick+.022*settle,ht=0,hs=side*kick*.012,cuff=0,gripping=false;
 if(t&&!blade){
  const out=p?.16:.20,seat=p?.57:.62,bolt=p?.76:.80,guide=seat-.055,snap=bolt+(p?.024:.019);
  cuff=pulse(t,.008,out,bolt+.018,.985);
  const wind=pulse(t,0,.045,.045,.115),lift=pulse(t,.035,out+.016,bolt-.002,.968);
  const twist=pulse(t,.052,out+.048,seat+.01,.946),rock=pulse(t,out-.034,out+.03,out+.03,out+.13);
  const brace=pulse(t,seat-.12,seat-.028,seat-.028,seat);
  // The magazine seats with the original impulse. The bolt closing
  // kicks back the other way, on the same snap cue as the detailed rig.
  const seconds=(t-seat)*spec.duration,latch=(t-snap)*spec.duration;
  const hit=mild*(p?.74:1)*((seconds>0?Math.sin(seconds*61)*Math.exp(-seconds*25):0)
   -(latch>0?.52*Math.sin(latch*84)*Math.exp(-latch*34):0));
  const pull=pulse(t,bolt-.06,bolt,bolt,snap),catching=pulse(t,bolt,snap,snap,snap+.046);
  const dip=pulse(t,.889,.961,.961,1),swing=pulse(t,out+.025,out+.20,out+.20,seat);
  const rack=pulse(t,seat+.026,bolt-.06,bolt+.002,.96);
  const motion=.36+.64*mild;
  x+=motion*(lift*(p?-15:30)+12*swing+wind*9-rock*6+brace*6-24*pull-5*dip);
  y+=motion*(lift*(p?184:145)-swing*10-rack*(p?74:27)-wind*14+rock*9-brace*7+hit*19-16*pull+catching*6-dip*12);
  z+=motion*(lift*(p?28:3)-swing*17+wind*6+rock*8-brace*8+13*pull-catching*6-hit*6);
  rx+=motion*(lift*(p?.109:.28)-swing*.03-wind*.038+rock*.037+hit*.039-pull*.052+catching*.04-.03*dip);
  ry+=motion*(twist*(p?.59:.388)+lift*.044+rock*.026-brace*.032+hit*.033+pull*.045);
  rz+=motion*(swing*.10+wind*.067-twist*(p?.79:.67)-rock*.072+brace*.046-hit*.037+pull*.15+.042*dip);
  fov-=lift*(p?4:4.5)*mild;
  const exchange=out+(seat-out)*.45,leaving=t<exchange;
  const travel=leaving?ease(t,out,exchange):1-ease(t,exchange,seat);
  const reach=pulse(t,.018,out,seat+.026,bolt-.06);
  const distance=leaving?travel*(p?245:395):(p?197:332)*travel*travel+(p?41:60)*(1-ease(t,guide,seat));
  const arc=leaving?travel*travel:p?travel*ease(distance,126,223):travel;
  const angle=arc*(leaving?-.33:.41),py=p?-177:-164,pz=p?-47:-238;
  const mx=-arc*(leaving?19:p?52:79),my=py-distance,mz=pz+distance*(p?.21:-.115)+(leaving?-22:p?-14:53)*arc;
  joint(m,16,mx,my,mz,angle*.67,angle*.45,angle);
  for(let j=0;j<3;j++)m[28+j]-=(py*m[20+j]+pz*m[24+j])*.001;
  // From slide lock, the hand only needs the last 6 mm of travel.
  if(empty)slide=slide*(1-ease(t,bolt,snap))+6*pull;
  else slide+=pull*(p?49:43);
  gripping=reach===1;
  if(gripping)holdMagazine(m,mx,my,mz);
  else{
   const exit=1-reach-rack;
   hx=hx*exit+(mx-15)*reach+rack*(p?-12:-67)-176*(reach*(1-reach)+rack*(1-rack));
   hy=hy*exit+my*reach+rack*(p?30:-15)-Math.sin(reach*Math.PI)*(p?10:51)-32*Math.sin(rack*Math.PI);
   hz=hz*exit+mz*reach+rack*((p?-77:-27)+slide);
   hr=hr*exit+reach*1.34+rack*(p?.19:.31);
   ht=reach*-.26+rack*(p?-1.44:-.83);hs=reach*.13+rack*(p?-1.48:.17);
  }
  if(id>2){
   const flourish=pulse(t,.13,.35,.4,.69)*mild,accent=spec.fins??-1;
   rz+=flourish*(accent-4)*.051;ry+=flourish*Math.cos(accent*1.7)*.094;x+=flourish*(4-accent)*7;
  }
 }else{
  // No magazine stroke. Leave W for the sleeve quaternion and pivot.
  m[16]=m[21]=m[26]=1;
  m[17]=m[18]=m[20]=m[22]=m[24]=m[25]=m[28]=m[29]=m[30]=0;
 }
 const tKnife=.48-knifeLeft;
 const show=knifeLeft?pulse(tKnife,0,.075,.32,.48):0;
 s.sight=!blade&&!p&&!knifeLeft&&!toss&&!draw&&!reloading&&!w.cycle;
 if(!blade){
  joint(m,0,x,y-320*show-86*toss,z,rx-.54*show,ry,rz-.24*toss);
  // Pivot around the physical sight once shouldered. Correct XY before
  // sampling the wrist, muzzle and ejection port, preserving Z travel.
  if(a){
   const release=t?ease(Math.min(t/.09,(1-t)/.12)):0;
   const lock=sightLock(a)*(1-Math.max(release,show,draw,toss));
   const sy=p?.0845:.125,sz=p?-.25564+slide*.001:-.18;
   m[12]-=lock*(m[12]+sy*m[4]+sz*m[8]);
   m[13]-=lock*(m[13]+sy*m[5]+sz*m[9]);
  }
 }
 if(!gripping)joint(m,32,hx,hy,hz,hr,ht,hs);
 sleeve(m,cuff);
 const tipY=comet?.025:p?.025:.005,tipZ=comet?-.381:p?-.312:-.754;
 for(let j=0;j<3;j++)m[76+j]=m[12+j]+m[4+j]*tipY+m[8+j]*tipZ;
 if(blade&&age>=0&&age<.53)s.shot=w.shotAt;
 if(fresh){
  s.shot=w.shotAt;
  for(let j=0;j<3;j++)s.shell[j]=m[12+j]*1000+m[j]*(p?38:51)+m[4+j]*(p?32:24)+m[8+j]*(p?-125:-119);
 }
 const brass=fired&&!comet&&mild&&!knifeLeft;
 if(brass)joint(m,48,s.shell[0]+age*(1010+side*160),s.shell[1]+age*(2500+side*330-5050*age),
   s.shell[2]+age*237,1+age*(16+side*7),age*21,.46+age*23+side*.5);
 // The spent-casing transform is free during quick melee. Use the
 // original cameraLayer knife motion and its original hand and cuff.
 if(knifeLeft){
  const t=tKnife,cut=ease(t,.065,.24),returning=ease(t,.255,.46);
  joint(m,48,267-349*cut+294*returning,-72-46*cut-280*(1-show)-90*returning,
   -332-89*show-76*Math.sin(Math.PI*cut)+96*returning,
   .64-.57*cut-.27*returning,.33+1.07*cut-.53*returning,-.48+.81*cut+.44*returning);
 }
 // The main lens can still change after this pose is packed. Keep
 // the focal length in the shell transform's spare component and
 // retain the old projection ratio for a previously loaded shader.
 const camera=eye.camera||1.014;
 if(s.fov!==fov){s.fov=fov;s.focus=1/Math.tan(fov*Math.PI/360);}
 if(s.camera!==camera){s.camera=camera;s.tangent=Math.tan(camera*.5);}
 m[63]=s.focus;
 m[64]=blade?2:+p;m[65]=s.tangent*s.focus;
 m[66]=slide*.001;m[67]=spec.fins||0;
 if(s.ink!==spec||m[83]!==id||m[71]!==spec.tier||!m[72]){
  s.ink=spec;
  colour(m,68,spec.paint||0);m[71]=spec.tier;
  const tint=enamel[spec.tier];
  if(tint&&!spec.energy){m[72]=tint[0];m[73]=tint[1];m[74]=tint[2];}
  else colour(m,72,spec.light||0xff902e);
 }
 m[75]=age;
 m[79]=blade?+ribbon:(p?.415:.708)*(.54+.46*weight)*(1+clamp(age,0,.245)*1.44)*(1-.22*a);
 if(comet)m[79]=Math.min(.474,m[79]);
 m[80]=blade?.006:.017;m[81]=blade?-.03:p?-.075:-.074;m[82]=blade?.006:p?-.08:-.123;m[83]=id;
 m[84]=s.variant;m[85]=brass?1:0;
 m[86]=1;m[87]=fired&&flashing&&!w.cycle&&age<(comet?.118:.245)?1:0;
 if(knifeLeft){m[85]=2;m[86]=w.knifeOnly||show===1?2:1;m[87]=0;}
 // cameraLayer's shutter applies to light only. Smoke and ejected brass
 // always follow real time. Reuse the spare W lanes of the hand matrix.
 m[35]=m[39]=m[43]=0;
 if(m[87]){
  // Locate the firing ray in the drifting fan's UVs after recoil and
  // sight lock. The casing's unused W lanes travel in the same upload.
  const invSpan=2/m[79];
  const u=((comet?0:.105*age)-m[76])*invSpan;
  const v=((comet?0:-.315*age)-m[77])*invSpan;
  m[51]=comet?u:.89*(u+.093*v+.035);
  m[55]=comet?v:1.1*(v-.028);
  // Clear 5% of screen height or the expanded 21 px headshot marker
  // plus its keyline. Allow for fireBloom's maximum UV stretch (1.11).
  const height=typeof canvas!=='undefined'&&canvas?.height>0?canvas.height:720;
  const radius=Math.max(.10,46/height)*(comet?1:1.11)*invSpan*(-m[78])/m[63];
  m[59]=1/Math.max(1e-8,radius*radius);
  // A much shorter white ignition sits inside the coloured flame.
  // Cut the glare at the sight without weakening the light on the gun.
  const glare=1-.65*a;
  if(comet){
   m[35]=1-ease(age,.02,.118);
   m[43]=glare*(1-ease(age,.012,.045));
  }else if(age<.117){
   if(age<.075&&dt>0&&dt<.15)s.shutter=Math.max(s.shutter||0,clamp(dt-1/60,0,.043));
   const exposure=s.flashAge=Math.max(s.flashAge||0,age-(s.shutter||0));
   m[35]=1-ease(exposure,.017,.074);
   m[39]=1-ease(exposure,.016,.059);
   m[43]=glare*(1-ease(exposure,.009,.036));
  }
 }
 // Match cameraLayer's quiet setting for both energy weapons, including
 // a charged Tideglass swing with its trail switched off.
 if(!flashing)m[3]=1;
 else if(comet)m[3]=1+3*m[35]+mild*(.09*Math.sin(now*6.7)+(t?.48*Math.sin(now*21):0));
 return ribbon;
}
