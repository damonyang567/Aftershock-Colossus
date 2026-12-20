import {hitTravel} from "./actorMotion.js";
import {placement} from "../visual/placement.js";
import {commands,greenSignal,prepareSignals,retireSignals} from "./crossingPrint.js";
import {socketX,socketY,socketZ,poleLength,beaconX,beaconY,faceDepth,lensDepth} from "./guardParts.js";
import {Color} from "./joints.js";

// Eight rows, each a jacket-space transform followed by linear RGB and
// visibility. The enamel uses a one-based face, the vest stores 1 + the
// sine of its shoulder pitch. Both stay above the hidden threshold.
export const crossingPose=new Float32Array(160);
const guardStun=.95;
const clamp=v=>Math.min(1,Math.max(0,v));
function ease(x){const v=clamp(x);return v*v*(3-2*v)}
let display=null;
export function hideGuard(){
 if(placement(display))destroy(display);
 if(display)retireSignals();
 display=null;
}
function dye(row,r,g,b,visible=1){
 const j=row*20;
 crossingPose[j+16]=r;crossingPose[j+17]=g;crossingPose[j+18]=b;crossingPose[j+19]=visible;
}
// ZXY at the ferrule. Only the post pitches and rolls. Turning the board
// about the post must never lift its foot out of the socket. Bake the four
// attachments together so even a hard reversal leaves the lenses seated.
function paddle(m,pitch,yaw,roll){
 const out=crossingPose,c=Math.cos(roll),s=Math.sin(roll);
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
 // The shirt stretches between the hips and neck. Mount to that exact
 // socket, but keep the steel octagon rigid and its face area constant
 // through the turn. The cross product gives the panel's normal and area.
 const nx=m[1]*m[6]-m[2]*m[5],ny=m[2]*m[4]-m[0]*m[6],nz=m[0]*m[5]-m[1]*m[4];
 const length2=m[0]*m[0]+m[1]*m[1]+m[2]*m[2];
 const scale=Math.sqrt(Math.sqrt(nx*nx+ny*ny+nz*nz));
 const width=Math.sqrt(length2),inv=scale>0?1/scale:0;
 const skew=length2?(m[0]*m[4]+m[1]*m[5]+m[2]*m[6])/length2:0;
 const across=width?scale/width:0,rise=width*inv;
 for(let k=0;k<3;k++){
  const x=m[k]*across,y=(m[4+k]-skew*m[k])*rise,z=(k===0?nx:k===1?ny:nz)*inv;
  const right=c*x+s*y,up=c*y-s*x,front=cp*z-sp*up;
  const a=cy*right-sy*front,b=cp*up+sp*z,d=cy*front+sy*right;
  const center=m[12+k]+socketX*m[k]+socketY*m[4+k]+socketZ*m[8+k]+poleLength*b;
  const lens=center+beaconY*b+lensDepth*d;
  out[20+k]=out[40+k]=out[60+k]=out[80+k]=a;
  out[24+k]=out[44+k]=out[64+k]=out[84+k]=b;
  out[28+k]=out[48+k]=out[68+k]=out[88+k]=d;
  out[32+k]=center;out[52+k]=center+faceDepth*d;
  out[72+k]=lens-beaconX*a;out[92+k]=lens+beaconX*a;
 }
 out[35]=out[55]=out[75]=out[95]=1;
}
// The gate and lane markers have a single hinge in jacket space.
function panel(row,m,x,z,angle,span){
 const j=row*20,out=crossingPose,c=Math.cos(angle),s=Math.sin(angle);
 for(let k=0;k<3;k++){
  const right=m[k],up=m[4+k],front=m[8+k];
  out[j+k]=(c*right+s*up)*span;
  out[j+4+k]=c*up-s*right;
  out[j+8+k]=front;
  out[j+12+k]=m[12+k]+x*right-.14*up+z*front;
 }
 out[j+15]=1;
}
// The centre slash on each shoulder repeats this lens. Keep the two
// traffic colours, with lime and amber accents for the height cues.
function lamp(row,green,light,command){
 if(command==="jump")dye(row,.17+.80*light,.37+1.81*light,.007+.09*light);
 else if(command==="duck")dye(row,.45+1.78*light,.13+.98*light,.005+.048*light);
 else if(green)dye(row,.035+.32*light,.21+1.58*light,.14+1.09*light);
 else dye(row,.41+1.9*light,.01+.145*light,.009+.04*light);
}
const openInk=new Color(0x85ffdb),chosenInk=new Color(0xfffbe1),laneInk=new Color(0xffb738);
export function crossingGuard(){
 let lastGate,lastCut,owner,stunned,stunStamp,visible=false;
 let lastSignal,lastLeft,sampledAt;

 function wing(i,cut,deploy,lift,t,still,m){
  const side=i?1:-1,row=i+6;
  if(!(i?cut.right:cut.left)||lift>=1){crossingPose[row*20+19]=0;return}
  // Original shoulder cue. Only the side the player cleared bows down.
  const wave=side===cut.wing&&!cut.side&&cut.escort&&!cut.escort.dead;
  const reach=wave&&!still&&t>cut.waved&&t-cut.waved<.55 ? .32*Math.sin(Math.PI*(t-cut.waved)/.55) : 0;
  const pull=cut.side?+(cut.side===side):clamp(side*(cut.offset||0));
  const span=side*(.55+.45*deploy+.22*pull+reach)*(1-lift*lift);
  panel(row,m,.405*side,.273,side*(1.44*(1-deploy)-.45*pull+2.04*lift),span);
  const ink=cut.opened?openInk:pull===1||wave?chosenInk:laneInk;
  dye(row,ink.r,ink.g,ink.b);
 }
 return {
  begin(){visible=false},
  draw(a,pose,t){
   if(!a?.boss)return;
   visible=true;
   const b=a.boss,s=a.dead?null:b.signal,m=pose.elements;
   const command=s?.command??b.next??"stop",green=greenSignal(command);
   const late=b.phase===2||b.max>0&&a.hp<=b.max*.5;
   const still=typeof me!=="undefined"&&me?.reduceMotion;
   const steady=still||typeof me!=="undefined"&&me?.reduceFlashing;
   // Smooth only the remainder of this 20 Hz sample. The actual bank,
   // including the second whistle, always selects the command and beat.
   if(s!==lastSignal||s?.left!==lastLeft||t<sampledAt){
    lastSignal=s;lastLeft=s?.left;sampledAt=t;
   }
   const slip=s&&!still?Math.min(.049,t-sampledAt,s.left):0;
   const elapsed=s?Math.max(0,s.duration-s.left+slip):0;
   // The spring may finish after the lethal shot. A new Guard must
   // never inherit the previous player's gate or shoulder selection.
   if(s?.cut){lastCut=s.cut;owner=a}
   else if(a!==owner||!a.dead||!lastCut?.opened)lastCut=owner=null;
   const sprung=lastCut?.opened,closed=!!s&&!sprung&&a.hp===b.max/4;
   if(closed)lastGate=a;
   const feedback=b.passed?clamp((b.feedback||0)/guardStun):0;
   const lift=closed?0:still?1:clamp((sprung?t-sprung:guardStun*(1-feedback))*4);
   if(lastCut){
    const deploy=s&&!still?ease(elapsed/.24):1,fold=sprung?1-(1-lift)**3:0;
    wing(0,lastCut,deploy,fold,t,still,m);
    wing(1,lastCut,deploy,fold,t,still,m);
   }else crossingPose[139]=crossingPose[159]=0;
   if(closed||lastGate===a&&lift<1){
    panel(5,m,.43,.267,-1.45*lift,1-lift);
    dye(5,1,1,1);
   }else{lastGate=null;crossingPose[119]=0}

   const live=!!s&&!sprung,safe=!!sprung||feedback>0;
   // Outbreak crossing.tick sounds at .85 and .42 seconds remaining.
   // Divide the lead-in into whole beats, so late joins, retries and JUMP's
   // longer clock always land on those ticks. A short mechanical tap
   // follows the light, leaving the face still for the rest of the beat.
   let pulse=0,beat=0,tap=0;
   if(live&&!still){
    const lead=s.duration-.85,count=Math.max(1,Math.round(lead/.46));
    let age;
    // Match encounterVoices' float32 deadline tolerance.
    if(s.left>.85001){
     const span=lead/count;
     beat=Math.min(count,Math.ceil((s.left-.85)/span))+1;
     age=.85+(beat-1)*span-s.left;
    }else{
     beat=+(s.left>.42001);
     age=(beat ? .85 : .42)-s.left;
    }
    age+=slip;
    tap=ease(age/.066)*ease((.23-age)/.164);
    if(!steady)pulse=ease(1-age/.19);
   }

   // Last Light's heavy strikes directly at 1.21 m, with 1.17 seconds
   // left on the attack clock. Load on approach, drive the pole through
   // contact, then let the spring kick back. A miss sets .65 and a stun
   // sets 1.30, neither of which should manufacture a second attack.
   let load=0,drive=0,kick=0;
   const source=a.source?.current;
   const frozen=a.frozenUntil>t||source?.iceTicks>0;
   // The stun runs in player seconds, but slow time can leave its 1.30
   // cooldown inside the strike range after feedback expires. Wait for
   // another actual attack stamp before treating it as a hit.
   const stamp=source?.attackAt;
   if(!s&&feedback&&stamp!=null){stunned=a;stunStamp=stamp}
   else if(stunned!==a||stamp!==stunStamp)stunned=null;
   if(!s&&!safe&&!a.dead&&!a.entry&&!frozen&&!a.repulse&&!a.crawl&&source?.falling!==1){
    const attack=a.attack||0;
    if(attack>.65&&attack<=1.17001&&a!==stunned){
     // The direct hit has already landed on this sample. The caps hit
     // their stop now, the heavy board overtravels for another 54 ms.
     const impact=Math.max(0,1.17-attack);
     drive=(.79+.21*ease(impact/.054))*ease((attack-.82)/.25);
     kick=ease((impact-.18)/.16)*ease((attack-.65)/.18);
    }else if(attack<.47){
     const travel=Math.max(.35,(a.speed||0)*.64);
     const gap=(a.range??Infinity)-1.21;
     const wind=ease(1-gap/travel)*clamp(1-attack/.47);
     // Start unwinding before contact. A held approach can never
     // reach the hit pose without a real strike from the authority.
     const release=ease(1-Math.max(gap/travel*4,attack/.13));
     load=wind*(1-release);drive=.28*wind*release;
    }
   }
   let pitch=-.18,yaw=0,roll=-.17,shoulder=0;
   if(!frozen&&(!still||live)){
    const flinch=!still&&a.impact?hitTravel(t-a.impact.at):0;
    if(live){
     // STOP locks square. WALK alternates shoulders, JUMP raises the
     // yoke, DUCK sinks it. Keep the retry readable during the flip.
     const step=command==="walk"?(beat&1?tap:-tap):0;
     const high=still?0:command==="jump"?1:command==="duck"?-1:0;
     const flip=!still&&s.retry?ease(1-elapsed/.28):0;
     // At arm's length the reaching shoulder carries the sign above
     // the player's view. Rock the post back and toe the board in.
     const near=ease((3.35-(a.range??Infinity))/1.72);
     pitch=-.22-.67*near-.068*high+.052*tap-.064*flinch;
     yaw=(.42-.20*near)*flip-.08*step-.40*near;
     roll=-.105+.077*high+.071*step-.145*flip-.052*flinch;
     shoulder=-high*(.23+.11*tap)+.145*step+(command==="stop"?.17*tap:0);
    }else{
     const stagger=safe?Math.sin(Math.PI*(sprung?lift:feedback)):0;
     const force=late?1:.86,swing=drive*force,brace=load*force;
     const drag=a.dead?ease(a.dead/.34):0;
     const gait=a.gait,walk=gait?.walk||0;
     const sway=a.dead?0:walk ? .064*walk*Math.sin(gait.phase??a.phase??0) : .014*Math.sin(t*5);
     pitch=-.32-.32*brace+1.09*swing-.21*kick-.61*stagger-.19*flinch;
     yaw=.15+.21*brace-.49*swing+.12*kick;
     roll=-.32+sway-.21*brace+.12*swing-.37*stagger-.08*flinch-.52*drag;
     shoulder=-.35*brace+.47*swing-.18*kick+.20*stagger-.18*flinch;
    }
   }
   paddle(m,pitch,yaw,roll);
   pose.toArray(crossingPose,0);
   dye(0,1,late ? .75 : 1,late ? .56 : 1,1+Math.max(-.45,shoulder));
   dye(1,1,late ? .78 : 1,late ? .55 : 1);
   const power=live ? 1.12+(late ? .48 : .34)*pulse : a.dead ? .045 : safe ? .09 : .16;
   dye(2,power,power,power,1+commands.indexOf(command));
   if(a.dead){dye(3,.045,.03,.018);dye(4,.045,.03,.018)}
   else if(safe){lamp(3,true,.85);lamp(4,true,.85)}
   else if(live){
    const base=steady ? .9 : .18,flash=late?1.5:1.19;
    lamp(3,green,base+(beat&1?flash*pulse:0),command);
    lamp(4,green,base+(beat&1?0:flash*pulse),command);
   }else{
    // A charging Guard gets hot amber lenses, never a false WALK cue.
    const heat=steady?(late?.29:.065):late?.18+.58*load+1.13*drive:.065+.32*load+.72*drive;
    dye(3,heat,.36*heat,.038*heat);dye(4,heat,.36*heat,.038*heat);
   }
  },
  finish(coverage=3){
   if(!visible){hideGuard();return}
   if(typeof spawn!=="function"||typeof gpu==="undefined")return;
   prepareSignals();
   const pos=placement(display);
   if(!pos)display=spawn({at:[coverage,0,0,0],"outbreak/cast/crossingSign":true});
   else if(pos.space!==coverage)pos.space=coverage;
   gpu.writeBuffer(crossingPose);
  }
 };
}
