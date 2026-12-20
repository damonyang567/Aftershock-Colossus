// New positions can arrive several draws apart. Use the last complete
// displacement until another one arrives. All of these fields stay local.
const paths=new WeakMap();
const bounded=x=>Math.min(1,Math.max(0,x));
const snap=x=>Math.round(x*1024)/1024;
const radiansPerMetre=1.856,maxRate=10.85*radiansPerMetre;
const pathLimit=maxRate+.1; // Allow for rounding of the replicated position.
export const crewUpperArm=.333,crewForearm=.292;
export function updateCrewMotion(guest,now){
 const p=guest?.at,q=guest?.suit;
 if(!p||!q||!Number.isFinite(now+p.x+p.z))return;
 const down=+(q.crouch>.84),run=q.weapon===11;
 const raw=Number.isFinite(q.stride)?q.stride:0;
 let a=paths.get(guest);
 const dx=a?p.x-a.x:0,dz=a?p.z-a.z:0;
 const elapsed=a?now-a.t:0,r2=dx*dx+dz*dz;
 if(!a||q.mode!==a.mode||q.radioID!==a.id||elapsed<0||elapsed>.48||r2>6.25){
  a={x:p.x,z:p.z,t:now,last:now-.25,dx:0,dz:0,side:0,back:0,mode:q.mode,
   id:q.radioID,low:down,travel:0,drag:0,speed:0,continuous:0,drift:0,followPath:0,
   raw,run,display:raw,rate:0,drive:0,packet:now};
  paths.set(guest,a);
 }else if(elapsed>0){
  const dt=Math.min(.12,elapsed);
  let path=0;
  if(r2>.000001){
   const d=Math.sqrt(r2);path=d*radiansPerMetre;
   a.x=p.x;a.z=p.z;a.dx=dx/d;a.dz=dz/d;
   a.speed=down?bounded(d/Math.max(.001,now-a.last)*1.5):0;
   if(down)a.travel=(a.travel+d*6.6)%6.283185307;
   a.last=now;
  }
  a.continuous=path>0&&path<elapsed*pathLimit?Math.min(6,a.continuous+1):Math.max(0,a.continuous-3);
  const live=now-a.last<.19;
  const yaw=guest.rotation?.y;
  let side=0,back=0;
  if(live&&q.pace>.015&&Number.isFinite(yaw)&&q.weapon!==11){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   side=c*a.dx-s*a.dz;
   back=1+s*a.dx+c*a.dz;
  }
  const follow=1-Math.exp(-dt*19);
  // Spawn can smooth root position between network snapshots while a
  // custom stride value still arrives in whole steps. Follow the last
  // measured rate for no more than 150 ms. Never walk the phase back.
  const delta=raw-a.raw,age=now-a.packet;
  const reset=a.run!==run||delta<0||delta>3||elapsed>.15;
  if(!(q.pace>.015)||down||q.mine||reset||(!path&&a.continuous>1&&Math.abs(a.display-raw)<.00001)){
   a.display=raw;a.packet=now;a.rate=a.drift=a.followPath=0;
  }else if(age<.22||delta>0){
   // The mover adds 1.856 radians per metre. Only borrow the rendered
   // distance while that distance agrees with confirmed steps. A moving
   // deck or a coasting lift must never make a stationary player walk.
   a.drift+=path-delta;
   if(delta>0){
    a.followPath=bounded(1-(Math.abs(a.drift)-.125)/.22);
    a.drift*=Math.max(0,1-1.8*age);
    const measured=Math.min(maxRate,delta/Math.max(.001,age));
    a.rate=a.rate?a.rate+(measured-a.rate)*Math.min(1,9*age):measured;
    a.packet=now;
   }
   if(delta>0&&age<elapsed*1.01&&Math.abs(a.display-a.raw)<.018){
    a.display=Math.max(a.display,raw);
   }else{
    const span=Math.min(dt,Math.max(0,.15-now+a.packet+dt));
    const steady=a.continuous>=3&&a.rate>0&&path<dt*pathLimit?a.followPath:0;
    const step=a.rate*dt+steady*(path-a.rate*dt);
    const next=a.display+step*(span/dt);
    const expected=raw+a.rate*Math.min(.15,now-a.packet);
    const goal=expected+steady*(Math.min(expected+.11,Math.max(raw,next))-expected);
    a.display=Math.min(raw+1.95,Math.max(a.display,next+(goal-next)*Math.min(.58,dt*(steady?18:15))));
   }
  }
  // Pace saturates at a walk. Use confirmed stride speed for the same
  // 5.5–9.4 m/s transition as the first-person weapon, even on a moving deck.
  const fast=now-a.packet<.15?bounded((a.rate/radiansPerMetre-5.5)/3.9):0;
  if(down||run||q.grapple||reset)a.drive=0;
  else a.drive+=(fast*fast*(3-2*fast)-a.drive)*follow;
  a.raw=raw;a.run=run;
  a.side+=(side-a.side)*follow;a.back+=(back-a.back)*follow;
  a.low=bounded(a.low+(down?2.8:-2.35)*dt);
  a.drag+=((down&&live?a.speed:0)-a.drag)*follow;
  if(!down&&!a.low)a.travel=0;
  a.t=now;
 }
 const side=snap(a.side),back=snap(a.back);
 const phase=snap(Math.min(1.95,Math.max(-.37,a.display-a.raw)))||0;
 if(q.phaseLead!==phase)q.phaseLead=phase;
 if(q.crossStep!==side)q.crossStep=side;
 if(q.backStep!==back)q.backStep=back;
 // The local dragStep channel holds a nonnegative crawl phase while down
 // and a negative sprint weight when upright. No new capture row is needed.
 const low=snap(a.low+(a.low===1?.25*a.drag:0)),travel=snap(a.low||down?a.travel:-a.drive);
 if(q.downPose!==low)q.downPose=low;
 if(q.dragStep!==travel)q.dragStep=travel;
}

// Metres in the player's upright frame. The capsule, aiming ray and
// camera are independent. Every mesh detail uses these same joints.
export const crewMotion=`
var<storage,read> crewCapture:array<vec4f>;
fn riggerTilt(p:vec3f,a:f32)->vec3f{
 let c=cos(a);let s=sin(a);
 return vec3f(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
}
fn crewBasis(pitch:f32,yaw:f32,roll:f32)->mat3x3f{
 let a=cos(pitch);let b=sin(pitch);let c=cos(yaw);let d=sin(yaw);
 let r=cos(roll);let s=sin(roll);
 let x=vec3f(c,0.,-d);let y=vec3f(b*d,a,b*c);
 return mat3x3f(x*r+y*s,y*r-x*s,vec3f(a*d,-b,a*c));
}
fn crewUnit(v:vec3f)->vec3f{
 return v*inverseSqrt(max(.0000001,dot(v,v)));
}
// The leg has two equal segments. The arm uses its own proportions below.
fn crewHinge(a:vec3f,b:vec3f,hint:vec3f,segment:f32)->vec3f{
 let span=b-a;
 let travel=dot(span,span);
 let v=span*inverseSqrt(max(.000001,travel));
 let h=hint-v*dot(v,hint);
 let axis=crewUnit(select(h,cross(v,vec3f(1.,0.,0.)),dot(h,h)<.0001));
 return (a+b)*.5+axis*sqrt(max(.00036,segment*segment-.25*travel));
}
// Return the shoulder, elbow and common sleeve axis. Turn the pole with
// the reach so neither a passing wrist nor vertical aim flips the elbow.
fn crewArmPose(socket:vec3f,wrist:vec3f,side:f32,free:bool,down:f32)->mat3x3f{
 let delta=wrist-socket;
 let distanceToGrip=length(delta);
 let v=select(vec3f(0.,0.,-1.),delta/max(.0001,distanceToGrip),distanceToGrip>.0001);
 // Let the clavicle retract when a high stock comes close to the chest.
 let slide=clamp(distanceToGrip-.594,0.,.066)-clamp(.194-distanceToGrip,0.,.044);
 let shoulder=socket+slide*v;
 let span=distanceToGrip-slide;
 let upper=${crewUpperArm};let lower=${crewForearm};
 let along=.5*(span+(upper*upper-lower*lower)/max(.096,span));
 let bend=sqrt(max(.000625,upper*upper-along*along));
 let pole=select(vec3f(.36*side,v.z-.32,.09-v.y),vec3f(.205*side,v.z,-v.y),free);
 let hint=mix(pole,vec3f(.715*side,-.46,.76),down);
 let normal=cross(v,hint);
 let x=crewUnit(select(normal,cross(v,vec3f(0.,-1.,0.)),dot(normal,normal)<.0001));
 let elbow=shoulder+along*v+bend*cross(x,v);
 return mat3x3f(shoulder,elbow,x);
}
fn crewShank(start:vec3f,end:vec3f)->mat3x3f{
 let y=crewUnit(end-start);
 let x=crewUnit(vec3f(1.,0.,0.)-y.x*y);
 return mat3x3f(x,y,cross(x,y));
}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let joint=u32(v.part.y);
 let weapon=suit_weapon(k);let equipped=suit_held(k);
 let cached=(v.part.y-f32(joint))*64.;
 // Hide downed, charging and absent players' weapons immediately.
 // These tests use already-loaded values. Combine the flags without
 // introducing a separate short-circuit branch for every joint ID.
 let held=select(equipped,cached,(cached>0.)&(equipped>0.)&(equipped<19.));
 let roofRun=weapon==11.;
 let knife=held==18.;let blade=knife|(held==13.);
 let launcher=select(weapon==0.,held==3.,held!=0.);
 let winch=(weapon==10.)&(held==0.);
 let tool=(joint==6u)|(joint==7u)|(joint==10u);
 let noTool=roofRun|(held==19.);
 let matches=select(select(joint==7u,joint==10u,winch),joint==6u,launcher);
 let height=suit_crouch(k);
 let owner=suit_mine(k)>.5;
 // An exterior roof camera sets mine to zero. A first-person view never
 // sees the owner's face, even with extra eye offset or the owner's reflection.
 let inside=isMainCamera&&(owner||distance(toWorld(vec3f(0.,.87-clamp(height,0.,.95)/1.8,0.),k),camera.at)<.58);
 let mode=suit_mode(k);
 if((weapon==12.)|(weapon>14.)|(suit_linked(k)<.5)|inside|(mode!=cityFxPaint[196].x)|(mode==3.)|(tool&(!matches|noTool))){
  o.at=camera.at-camera.forward;return o;
 }
 let size=vec3f(.6,1.8,.6);
 var pt=v.at*size;var n=v.side;
 o.paint=v.part.x;o.joint=joint;o.tailoring=pt;o.original=v.side;
 // Only Ember and Dusk have the original carried colour bank.
 // Decode in the vertex pass to preserve every corner's tint.
 if((joint==7u)&(v.part.x>=128.)){
  let slot=u32(v.part.x)-128u;
  o.original=crewStockTint[min(39u,slot&63u)];
  o.paint=106.+f32(slot>>6u);
 }
 let radio=suit_radioID(k);
 var key=bitcast<u32>(select(suit_entered(k),radio,radio>0.));
 key=(key^(key>>16u))*0x7feb352du;
 key=(key^(key>>15u))*0x846ca68bu;
 let portrait=suit_portrait(k);
 o.identity=select(f32((key^(key>>16u))&255u),portrait-1.,portrait>0.);
 let downRaw=select(suit_downPose(k),1.,(height>.84)&owner);
 let down=smoothstep(0.,1.,downRaw);
 let crawl=clamp(4.*(downRaw-1.),0.,1.);
 let motion=suit_dragStep(k);
 var drag=vec2f(0.);
 if(crawl>0.){drag=vec2f(sin(motion),cos(motion))*crawl;}
 let crouch=select(clamp(height/.76,0.,1.),0.,height>.84);
 let pitch=clamp(suit_pitch(k),-1.548,1.548);
 let kick=clamp(suit_kick(k),-1.,1.);
 let sight=select(0.,smoothstep(0.,1.,suit_sight(k)),(held>0.)&(held<18.)&!blade&!launcher)*(1.-down);
 let recoil=select(max(0.,kick),0.,roofRun|blade)*(1.-down);
 // Match the original combat timeline. A quick knife crosses at 140 ms.
 // Tideglass uses a forehand, rising return, finisher and charged cut.
 let swingClock=select(0.,suit_swing(k),held==equipped);
 let heavy=swingClock<0.;
 let returning=(swingClock>=2.)&(swingClock<3.);
 let flat=swingClock>=3.;
 let direction=select(1.,-1.,returning);
 var follow=0.;var stroke=0.;var arc=0.;
 if(blade&(swingClock!=0.)){
  let age=fract(abs(swingClock));
  let start=select(.024,.052,knife);
  let finish=select(.156,.228,knife);
  follow=smoothstep(start,finish,age);
  let back=select(select(.173,.266,heavy),.23,knife);
  let end=select(select(.32,.43,heavy),.48,knife);
  stroke=smoothstep(0.,start+.013,age)*(1.-smoothstep(back,end,age));
  arc=sin(3.141593*follow)*stroke;
 }
 let leap=select(0.,max(0.,kick),roofRun);
 let brake=select(0.,max(0.,-kick),roofRun);
 // Captures already include gait, contact, takeoff and landing.
 // An unassigned row is the neutral pose, including on first load.
 let row=8u*u32(suit_capture(k));
 let recorded=row!=0u;
 let base=crewCapture[row];
 let torso=crewCapture[row+1u];
 let rhythm=crewCapture[row+6u];
 let pace=select(0.,base.w,recorded)*(1.-down);
 let stride=rhythm.z;let roll=rhythm.w;
 let lateral=clamp(suit_crossStep(k),-1.,1.);
 let breath=sin(camera.time*2.61+.991*o.identity);
 let lift=.004*breath+base.y*(1.-.8*crouch)-.014*recoil;
 let tuck=(1.-crouch)*(1.-leap);
 let still=(1.-pace)*(1.-leap);
 let load=select(1.,0.,roofRun);
 let root=vec3f(0.,.839,0.);
 let high=select(0.,smoothstep(.225,1.28,pitch),launcher);
 let dive=smoothstep(.227,1.36,-pitch);
 let shoulderDive=select(dive*.68,dive,launcher)*(1.-down);
 // Keep room for the launcher's rear grip even at the forward extreme
 // of the run. The tube itself stays on the physical launch ray.
 let shoulderLoad=select(0.,pace*(1.-high),launcher);
 let brace=(.186*shoulderDive*(1.-.72*sight)-.068*high+.078*shoulderLoad)*(1.-.38*crouch);
 let resting=vec3f(.044*stroke*direction*(.5-follow)+base.x-.023*lateral*pace-.066*shoulderDive-.011*load*still*tuck,
    .839-.579*crouch-(.028-.021*still)*tuck+lift+.022*high-.028*shoulderDive,
    base.z+.144*crouch+.033*recoil+brace+.012*still*tuck-.061*arc);
 let prone=vec3f(.029*drag.x,.192+.088*crawl+.008*breath,.098+.031*drag.y);
 let pelvis=mix(resting,prone,down);

 if((joint==1u)|(joint==2u)){
  let side=select(-1.,1.,joint==2u);
  let anklePose=crewCapture[row+1u+joint];
  let parallel=vec3f(side*(.142+.056*crouch),.098+.049*suit_grapple(k),side*(.113-.043*crouch));
  var shoe=select(parallel,anklePose.xyz,recorded);
  let trail=side*drag.x;
  let behind=vec3f(side*(.172+.071*crawl),.196+.068*max(0.,trail),
   .799-.198*crawl-.111*trail);
  shoe=mix(shoe,behind,down)+vec3f(0.,.023*down*(1.-down),0.);
  let hip=pelvis+vec3f(.101*side,0.,0.);
  let hint=vec3f(side*(.11+.4*crouch)+select(rhythm.x,rhythm.y,side>0.),.09,-1.);
  let kneeFree=crewHinge(hip,shoe,hint,.383);
  let kneeGround=vec3f(side*(.15+.098*crawl),.122+.097*max(0.,-trail),
    .427-.194*crawl-.115*trail);
  let knee=mix(kneeFree,kneeGround,down)+vec3f(0.,.13*down*(1.-down),0.);
  // Separate rigid boot, shin and thigh frames. Blend over the padded
  // crease rather than shortening both legs when the wearer crouches.
  let shank=crewShank(shoe,knee);
  let thigh=crewShank(knee,hip);
  let point=vec3f(pt.x-.101*side,0.,pt.z);
  let lo=shoe+shank*point+(knee-shoe)*((pt.y-.098)/.371);
  let hi=knee+thigh*point+(hip-knee)*((pt.y-.469)/.37);
  let bend=smoothstep(.418,.524,pt.y);
  let ankle=smoothstep(.112,.207,pt.y);
  let toe=mix(anklePose.w,-.738,down);
  let foot=crewBasis(toe,-.093*side-.097*lateral*pace,.075*side*down);
  let sole=shoe+foot*vec3f(point.x,pt.y-.098,point.z);
  pt=mix(sole,mix(lo,hi,bend),ankle);
  n=crewUnit(mix(foot*n,mix(shank*n,thigh*n,bend),ankle));
 }else{
  let drive=max(0.,-motion)*(1.-sight)*(1.-crouch)*(1.-torso.w)*(1.-recoil);
  // A hip-fired prop needs only the grip frame. Skip the spine and head
  // until the sights need the eye position or a blade follows the torso.
  var spine:mat3x3f;var neck:vec3f;var head:mat3x3f;
  if(!tool|blade|(sight>0.)){
   let gun=select(.148+.079*sight,.28,launcher);
   let lean=mix(-.138-.08*arc-.433*crouch-.074*pace-.043*drive+.11*shoulderLoad+torso.x-.104*torso.w-.47*brake+.141*pitch+.06*recoil-.182*high+.431*shoulderDive*(1.-.73*sight),-1.145+.066*breath-.139*crawl,down);
   let twist=mix(select(-gun+torso.y*(.66-.36*sight+.25*drive),torso.y,noTool)+direction*stroke*(.61*follow-.196),.133*drag.x,down);
   let shift=mix(torso.z-.075*lateral*pace-.018*recoil-.015*still*load,-.113+.178*drag.y,down);
   spine=crewBasis(lean,twist,shift);

   if((joint==5u)|((joint!=0u)&(sight>0.))){
    neck=pelvis+spine*vec3f(.019*sight,.576+.01*sight,-.021-.011*sight);
    head=crewBasis(mix(clamp((.804+.093*sight)*pitch-.027-.132*crouch+.033*recoil,-1.02,1.03),-.238+.041*breath,down),
      .11*twist-.036*lateral*pace,.44*shift-.043*recoil-.123*sight);
   }
  }

  if(joint==0u){
   // A shallow lumbar hollow leads into the shoulder blades. The curve
   // lands flat at both ends so the belt and collar stay joined.
   let u=clamp((pt.y-root.y)/.607,0.,1.);
   let t=u*u*(3.-2.*u);
   let curve=.118*(1.-.46*down);
   pt.z+=curve*t*(1.-t)*(2.*t-1.);
   n.y-=curve*(6./.607)*u*(1.-u)*(6.*t*(1.-t)-1.)*n.z;
   pt=pelvis+spine*(pt-root);n=spine*crewUnit(n);
  }else if(joint==5u){
   // Shape the lower jaw and bridge under the two narrower portraits.
   // The projected photograph stays in its original tailoring coordinates.
   if(round(o.paint)==104.){
    let person=u32(o.identity)%12u;
    let taper=(person&3u)>=2u;
    let bridge=select(select(0.,.0035,taper),.0058,person==2u||person==6u||person==8u||person==10u);
    let j=clamp((pt.y-1.508)/.092,0.,1.);
    let r=clamp((pt.z+.116)/.02,0.,1.);
    let width=select(1.,.925+.075*j*j*(3.-2.*j),taper);
    n.x/=width;n.y-=n.x*pt.x*select(0.,.45/.092,taper)*j*(1.-j);
    n.z/=1.-300.*bridge*r*(1.-r);
    n=crewUnit(n);
    pt.x*=width;
    pt.z+=bridge*(1.-r*r*(3.-2.*r));
   }
   // The face has no textile projection. Reuse its local normal channel
   // for a common light ray in head space. It follows nodding and yaw.
   if(round(o.paint)==104.||round(o.paint)==105.){
    var beam=cityFxSun.xyz;
    if(zombieNight()){beam=obKeyLight();}
    let side=rotate(head[0],k);
    let back=rotate(head[2],k);
    o.original=vec3f(dot(beam,side),dot(beam,cross(back,side)),dot(beam,back));
   }
   pt=neck+head*(pt-vec3f(0.,1.446,0.));n=head*n;
  }else{
   // Prop and both hands use one rigid transform. Unarmed runners skip
   // the weapon calculation entirely, including the sight correction.
   var rail:vec3f;var bore:vec3f;var carryFrame:mat3x3f;
   var angle=0.;var cant=0.;
   let drop=vec3f(0.,-min(height,.76),0.);
   if(blade){
    let elevation=select(select(.48-.77*follow,-.34+.89*follow,returning),.11-.04*follow,flat);
    let offset=select(select(-1.01-.34*follow,-2.24+.35*follow,returning),-1.58,flat);
    let heading=direction*mix(select(-.91,-.73,heavy),select(1.11,1.30,heavy),follow);
    let attackPitch=mix(select(.63,.14,knife),elevation,stroke);
    let heightOffset=select(select(.109-.136*follow,-.127+.211*follow,returning),.025,flat);
    let advance=select(select(.153,.222,heavy),.241,knife);
    let hand=vec3f(mix(.236,direction*(.35-.522*follow),stroke),
     mix(-.143,heightOffset,stroke)+.047*arc,-.339-advance*arc);
    let centre=pelvis+spine*vec3f(0.,.498,-.044);
    let aiming=crewBasis(.69*pitch,0.,0.);
    bore=centre+aiming*hand;
    rail=crewGrip(held,true);
    carryFrame=aiming*crewBasis(attackPitch,mix(-.093,heading,stroke),mix(-1.03,offset,stroke));
   }else if(launcher){
    // Cant about the bore so the lip stays on the launch ray.
    angle=pitch+.083*kick;cant=1.15*dive;
    carryFrame=crewBasis(angle,0.,cant);
    let pivot=vec3f(0.,1.65,0.);
    rail=vec3f(.229,1.458,0.);
    bore=pivot+riggerTilt(rail+vec3f(0.,0.,.078*kick)-pivot,angle)+drop;
   }else if(winch){
    angle=pitch*.77+kick*.195;
    carryFrame=crewBasis(angle,0.,0.);
    rail=vec3f(0.,1.134,0.);bore=rail+drop;
   }else if(!noTool){
    let pistol=crewSidearm(held);
    let free=1.-sight;
    // Roll around the trigger, with a small counter-swing on each plant.
    // Settle the stock before aiming. The pistol clears the chest sooner.
    let run=drive*(1.-.76*dive);
    let sway=.012*stride-.006*roll;
    let impulse=select(.109,.151,pistol)*kick*(1.-.51*sight);
    angle=select(pitch*.77+kick*.195,pitch+impulse,held>0.)-(.205+.023*roll)*run;
    cant=(.044*torso.z+sway)*free-(.185-.026*stride)*run;
    carryFrame=crewBasis(angle,(.265+.043*stride)*run,cant);
    let pivot=vec3f(0.,1.29+.186*sight,-.12-.047*sight);
    rail=vec3f(.221,.916,-.365);
    let sightOffset=select(vec3f(-.055,.181,-.018),vec3f(-.055,.198,-.182),pistol);
    let swing=vec3f(.46*base.x+sway,.0045*breath+.47*base.y,.35*base.z+.009*torso.y);
    let tuckGun=vec3f(-.021+.019*stride,-.042+.012*roll,.04)*run;
    let extend=select(0.,.116,pistol)*free*(1.-.78*dive);
    let push=vec3f(-.067,.29,select(.049,.062,pistol)*kick-extend)+sightOffset*sight+swing*(1.-.93*sight)+tuckGun;
    // As the barrel drops, keep the receiver ahead of the moving vest.
    let clearance=free*dive*(select(.052,.104,pistol)+.169*pace)*(1.-.38*crouch);
    let adjust=sight*(.124*smoothstep(.24,1.46,pitch)-.102*dive-.066*crouch)-clearance;
    bore=pivot+riggerTilt(rail+push-pivot,angle)+drop+vec3f(0.,0.,adjust);
    if(sight>0.){
     // Sight from the operator's right pupil through the rifle optic or
     // pistol notch. Both hands and the gun receive the same correction.
     bore+=vec3f(.039,.095,0.)*(crouch*sight);
     let pupil=neck+head*vec3f(.032,.166,-.088);
     let optic=crewSightPoint(held,pistol);
     let gap=pupil-(bore+carryFrame*(optic-rail));
     let rise=clamp(dot(gap,carryFrame[1]),-.092,.099);
     let crosshair=vec3f(clamp(gap.x,-.041,.041),0.,0.)+carryFrame[1]*rise;
     let relief=dot(gap,carryFrame[2]);
     let extend=clamp(select(.208,.307,pistol)-relief,0.,.097);
     bore+=(crosshair-carryFrame[2]*extend)*sight*(1.-.79*recoil);
    }
   }
   if(tool){
    pt=bore+carryFrame*(pt-rail);
    n=carryFrame*n;
   }else{
    let right=(joint==4u)|(joint==9u)|(joint==12u);
    let side=select(-1.,1.,right);
    let raise=select(.013,.034,right)*sight+.012*(1.-sight)*(1.-down)*(1.-dive);
    let shoulder=pelvis+spine*vec3f(.194*side,.506+raise+.053*high*(1.-down),.007);
    var palm:vec3f;var gripFrame:mat3x3f;
    if(noTool){
     // Remap the captured wrist arc around the leaning shoulders. A
     // trailing hand passes the hip, the opposite fist clears the vest.
     let free=select(vec4f(side*.268,.907,-.147,-1.04),crewCapture[row+select(4u,5u,right)],recorded);
     let pump=clamp((-free.z-.24)*5.4,-1.,1.);
     let jog=smoothstep(.947,1.096,free.y-base.y)*(1.-torso.w)*(1.-.79*crouch);
     palm=free.xyz+vec3f(0.,-.146-.49*crouch+jog*(.017+pump*(.112+.067*pump)),
       -.245*crouch-jog*(.148+.061*pump));
     palm=mix(palm,select(vec3f(-.269,1.009,-.645),vec3f(.531,.869,-.51),right),brake);
     angle=mix(free.w+jog*(.51+.27*pump),-.29,brake);
     cant=side*(.1+.14*jog);
     gripFrame=crewBasis(angle,0.,cant);
    }else if(blade){
     if(right){
      palm=bore;
      gripFrame=mat3x3f(carryFrame[0],-carryFrame[2],carryFrame[1]);
     }else{
      // Keep the free hand guarding the sternum, behind the cutting arc.
      palm=pelvis+spine*vec3f(-.159-.129*stroke,.427-.09*stroke,-.286+.083*stroke);
      gripFrame=spine*crewBasis(.209,-.24,-.31-.42*stroke);
     }
    }else{
     var hold=select(vec3f(.175,.918,-.563),vec3f(.222,.915,-.376),right);
     if(launcher){
      hold=select(vec3f(.204-.068*high,1.361+.057*high,-.559+.169*high),vec3f(.242,1.297,-.392),right);
     }else if(winch){
      hold=select(vec3f(.157,.944,-.53),vec3f(.205,.934,-.385),right);
     }else if(held>0.){hold=crewGrip(held,right);}
     palm=bore+carryFrame*(hold-rail);
     gripFrame=carryFrame;
     if(launcher&&!right){
      let support=mix(hold,vec3f(.14,1.499,-.631),dive);
      palm=bore+riggerTilt(support-rail,angle);
      cant=-1.10*dive;gripFrame=crewBasis(angle,0.,cant);
     }
     if(winch&&!right){
      // Reach around the outer drum when paying out cable down a hatch.
      let slide=smoothstep(.64,.83,length(palm-shoulder));
      let drum=vec3f(.055,1.105,-.413);
      palm=mix(palm,bore+carryFrame*(drum-rail),slide);
      cant=-1.21*slide;gripFrame=crewBasis(angle,0.,cant);
     }
    }
    if(down>0.){
     let reach=side*drag.x;
     let liftHand=max(0.,side*drag.y);
     let groundHand=vec3f(side*(.292-.029*reach),.046+.105*liftHand,-.666-.152*reach);
     palm=mix(palm,groundHand,down);
     gripFrame=crewBasis(mix(angle,-.588-.186*liftHand,down),0.,mix(cant,side*1.34,down));
    }
    if((joint==11u)|(joint==12u)){
     pt=palm+gripFrame*pt;n=gripFrame*n;
    }else{
     let wrist=palm+gripFrame*select(vec3f(0.,.004,.055),vec3f(0.,-.044,.03324),blade&&right);
     let arm=crewArmPose(shoulder,wrist,side,noTool,down);
     let forearm=(joint==8u)|(joint==9u);
     let a=select(arm[0],arm[1],forearm);let b=select(arm[1],wrist,forearm);
     let z=crewUnit(b-a);let x=arm[2];
     let y=cross(z,x);
     pt=mix(a,b,pt.z)+pt.x*x+pt.y*y;
     n=n.x*x+n.y*y+n.z*z;
    }
   }
  }
 }
 o.at=toWorld(pt/size,k);o.n=rotate(n,k);
 return o;
}
`;
