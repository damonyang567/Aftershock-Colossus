import {canineAttack} from './canineAttack.js';

const {min,max,sin,cos,sqrt,PI}=Math;
const tau=2*PI;
const blend=(a,b,t)=>a+(b-a)*t;
function ease(t){
 t=min(1,max(0,t));
 return t*t*(3-2*t);
}

// One scratch skeleton per renderer. Coordinates are local metres, +Z
// through the nose. The cast's root lives 13 cm above the deck.
export function caninePose(){
 return {legs:[{},{},{},{}]};
}

// The resident's phase keeps ticking at pursuit speed even against a
// wall. Integrate *travel* between displayed poses, including held frames.
// The scalar history stays on the local proxy, never on a network actor.
function stride(q,a){
 const g=a.source,pace=max(0,a.speed||0);
 if(!g||g.age==null){
  q.phase=a.phase/tau;q.stride=min(3.05,1.07+.238*pace);
  return pace;
 }
 const x=a.p[0],z=a.p[1];
 const dt=g.age-(g.pawAge??g.age);
 let phase=g.pawPhase??a.phase/tau,speed=g.pawSpeed??pace;
 const dx=x-(g.pawX??x),dz=z-(g.pawZ??z),d2=dx*dx+dz*dz;
 const travel=d2<2.25&&!a.dead&&!a.frozenUntil?sqrt(d2)/a.scale:0;
 // A lateral arc or a slow pursuit still advertises full chase speed.
 // Smooth actual travel over two bank intervals to choose the gait.
 if(dt>0&&!a.dead&&!a.frozenUntil){
  const measured=min(10,travel/dt);
  speed+=dt/(.09+dt)*(measured-speed);
 }
 q.stride=min(3.05,1.07+.238*speed);
 phase+=travel/q.stride;
 g.pawAge=g.age;g.pawX=x;g.pawZ=z;g.pawSpeed=speed;
 q.phase=g.pawPhase=phase-Math.floor(phase);
 return speed;
}

function leg(p,q,a,side,fore,beat){
 const phase=q.phase-beat,step=phase-Math.floor(phase);
 const duty=q.duty,u=max(0,(step-duty)/(1-duty));
 // A loaded paw travels backwards at ground speed. Match that tangent
 // at both ends of swing so even a long gallop has no reset at wrap.
 const path=step<duty?.5*duty-step:
  duty*(u*u*(3-2*u)-.5)-(1-duty)*u*(1-u)*(1-2*u);
 const lift=sin(PI*u)**2*q.move,reach=path*q.stride*q.move;
 const sign=fore?1:-1,spread=fore?.155:.137;
 const contact=q.flank*(a.id&1?1:-1);
 const leap=q.launch+.75*q.land;
 let x=side*(spread+.014+.026*q.coil)+contact*(.055*lift-.29*reach);
 let y=q.ground+.05+lift*(.13+.092*q.gallop)+leap*(fore?.164:.105);
 let z=(fore?.269:-.307)+reach*(1-.8*q.flank)+sign*(.234*leap-.088*q.coil+.11*q.fall);
 const hole=a.entry;
 if(hole?.rubble){
  const limb=hole.sides[+(side>0)],tip=fore?limb.palm:limb.heel;
  x=blend(x,q.headX+tip.x-hole.head.x,hole.blend);
  y=blend(y,q.headY+tip.y-hole.head.y,hole.blend);
  z=blend(z,q.headZ+tip.z-hole.head.z,hole.blend);
 }
 p.x=x;p.y=y;p.z=z;p.lift=lift;
 p.sx=side*spread+(fore?q.chestX:q.hipX);
 p.sy=(fore?q.chestY+.018:q.hipY)-side*q.bank*.023;
 p.sz=(fore?q.chestZ+.093:q.hipZ)+.21*reach;
 // Carpus above the front pad. The long hind metatarsal points down
 // and forward from a high, trailing hock. It folds under load.
 p.wy=y+(fore?.096+.017*lift:.19-.042*q.coil-.06*lift+.014*leap);
 p.wz=z-(fore?.025+.065*lift-.09*reach:.112+.044*lift+.043*q.coil+.39*max(0,reach));
 // Solve the two long bones in the sagittal plane, on opposite sides
 // of the shoulder/wrist and hip/hock chords. Retain a soft bend at
 // full extension, including the transition onto the rubble handholds.
 const down=p.sy-p.wy,dz=p.wz-p.sz,d2=max(.0001,down*down+dz*dz);
 const length=fore?.305:.281;
 const bend=sqrt(max(.0049,length*length-.25*d2)/d2);
 const height=(p.sy+p.wy)*.5-sign*dz*bend;
 p.ky=down>.075?max(p.wy+.04,min(p.sy-.035,height)):height;
 const knee=(p.sz+p.wz)*.5-sign*down*bend;
 p.kz=fore?knee:max(p.wz+.038,knee);
 p.kx=(p.sx+x)*.5+side*.014;
}

// When collected, the hind pads pass outside the retracting forefeet.
// Leave both stance tracks alone outside this short crossing.
function pass(hind,front,k){
 const cross=ease((hind.z-front.z+.31)/.27);
 hind.x+=k*.103*cross;
 hind.kx+=k*.056*cross;
 front.x-=k*.047*cross;
}

export function solveCanine(q,a,flinch=0){
 canineAttack(a,q);
 const g=a.source,e=g?.current,speed=stride(q,a);
 const trot=ease((speed-.8)/1.6),gallop=q.gallop=ease((speed-3.1)/2.3);
 const t=q.phase*tau;
 const fall=q.fall=min(1,(a.dead||0)/.31);
 const moving=ease(speed/.88)*(g?.walk??1)*(1-fall);
 q.move=moving*(1-.84*q.coil)*(1-.86*(q.launch+q.land));
 q.ground=-.13/a.scale;
 q.duty=.65-.17*trot-.245*gallop;
 // The target heading leads the interpolated body through a corner.
 // sin handles wraparound and won't bank a hound backing straight up.
 const turn=e?.yaw==null?0:sin(e.yaw+PI-a.yaw);
 const bank=q.bank=max(-1,min(1,turn*1.72))*moving;
 const flex=q.flex=gallop*q.move*cos(t-1.92);
 const bounce=q.move*((.015+.017*trot)*cos(2*t-1.15)+.024*flex);
 const breath=.008*sin(a.phase*.47);
 const load=.051*q.stalk+.094*q.coil,drive=q.thrust;
 const heave=.083*q.launch+.037*q.land;
 q.chestX=.084*bank;
 q.chestY=.574+bounce+breath-load+heave-.25*fall-.051*q.recoil;
 q.chestZ=.18+.048*flex+.054*drive-.045*q.coil;
 q.hipX=.035*bank;
 q.hipY=.562+.032*q.move*sin(t+.58)+.44*bounce-.41*load-.117*q.coil+.52*heave-.238*fall;
 q.hipZ=-.347-.066*flex-.044*drive+.03*q.coil;
 q.loinY=.5*(q.hipY+q.chestY)+.05-.047*flex+.031*q.coil;
 // Dip toward the shoulders, then present the open mouth to a standing
 // survivor. Reserve the last 12 cm of neck extension for contact.
 const close=min(1,max(0,1.9-(a.range??Infinity)));
 q.headX=.096*bank;
 q.headY=.755+.31*bounce+breath-.08*q.stalk-.18*q.coil+.124*q.launch+
  .054*q.strike-.04*q.recoil-.048*flinch-.29*fall;
 q.headZ=.553+.03*flex+.076*q.launch+.196*q.strike-.078*q.recoil-.085*q.coil-.035*flinch;
 q.pitch=.094+.06*q.stalk+.03*q.coil-(.64+.73*close)*q.launch-(.35+.65*close)*q.strike-
  .18*q.recoil-.088*q.bark-.117*flinch+.032*q.move*sin(t);
 q.pin=min(1,.7*gallop*q.move+.94*q.coil+q.launch+.72*q.strike+.28*q.stalk);
 const pant=.074+.044*moving*(1+sin(t-.36));
 q.jaw=blend(pant+.29*flinch+.38*q.bark,1.06,q.open)*(1-q.snap)+.115*fall;
 // The tip follows the root a fraction of a stride late. On a turn the
 // tail goes outside the arc. The strike drives it straight, then down.
 const lash=q.launch-.83*q.recoil,side=a.id&1?1:-1;
 q.tailX=-.103*bank+.053*sin(t-.55)+side*.061*lash;
 q.tipX=-.234*bank+.117*sin(t-1.36)+side*.164*lash;
 q.tailY=q.hipY+.066+.043*cos(t-.68)+.064*lash;
 q.tipY=q.tailY-.055+.081*cos(t-1.47)+.083*lash;
 // Lateral sequence walk -> lightly split diagonal trot -> rotary
 // gallop (left hind, right hind, right fore, left fore).
 leg(q.legs[0],q,a,-1,false,0);
 leg(q.legs[1],q,a, 1,false,.5-.38*gallop);
 leg(q.legs[2],q,a, 1,true,-.25+.28*trot+.40*gallop);
 leg(q.legs[3],q,a,-1,true,.25+.28*trot+.02*gallop);
 if(!a.entry){
  pass(q.legs[0],q.legs[3],-1);
  pass(q.legs[1],q.legs[2],1);
 }
 return q;
}
