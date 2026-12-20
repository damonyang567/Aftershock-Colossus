// Outbreak carillonView. Same three pitches, 550 ms beats and seven
// poses. The jacket joint carries the pack through both gait and recoil.
import {Color,Matrix4,Quaternion,Vector3,smoothstep} from './joints.js';
import {coatSwing} from './coatMotion.js';
import {placement} from '../visual/placement.js';
const pitches=[[-.329,.517,1],[.329,.545,.89],[0,.79,.76]];
const beat=.55,windup=3*beat;
const pack=new Color(0x1c0d05),bronze=new Color(0x512807),ember=new Color(0xa2510d);
const brass=new Color(0x976824),patina=new Color(0x137965);
const safe=new Color(0x67ffcf),gold=new Color(0xffb244),dim=new Color(0x60261c),leap=new Color(0xffea9c);
const root=new Matrix4(),tails=coatSwing();
const origin=new Vector3(),facing=new Quaternion(),size=new Vector3(),up=new Vector3(0,1,0);
const lastAt=new Vector3(),lastTurn=new Quaternion(),lastSize=new Vector3();
export const bellPoses=new Float32Array(140);
let display,ready=false,pulse,sample,stamp,age,clock,still,release;
const hanger={actor:null,fit(matrix){root.copy(matrix);ready=true;}};

// titleCast.foreground blends gestures before the elbow, cuff and finger
// solve. Use that same hook only while this singer has planted its feet.
// The knees load first, then the ribs turn and the loose wrist follows.
let load,side,throwArm,hold,weight,previousCue;
const call={
 body(q){
  q.yield+=(side?.027:.042)*load;q.chest-=.012*load;
  q.hips+=.008*side*load;q.roll-=.044*side*load;
  q.rotate+=side*(.14*throwArm*weight-.066*load);
  q.hinge+=.042*load-(side?.032:.083)*throwArm*weight;
 },
 head(r){
  r.set(r.x+.15*load-(side?.15:.24)*throwArm*weight,r.y-.14*side*throwArm*weight,r.z-.1*side*hold*weight,'YXZ');
 },
 arm(g,k){
  const striking=!side||k===side;
  const lift=striking?throwArm:0,hang=striking?hold:0,back=striking?0:throwArm;
  // An idle gesture can have no usable elbow angles until it has
  // weight. Start from our own pose in that case. Spread the hands
  // outwards, keeping the elbows close to the shot visitor's pose.
  const swing=.035+.79*lift-.20*back,bend=.38+.49*hang-.46*lift;
  g.swing=g.weight?g.swing+weight*(swing-g.swing):swing;
  g.bend=g.weight?g.bend+weight*(bend-g.bend):bend;
  g.weight+=.32*weight*(1-g.weight);
  g.flare+=weight*(.21+(side?.60:.74)*lift+.27*back-g.flare);
  g.twist+=weight*(.31+.4*hang-.28*lift-g.twist);
  g.yaw+=weight*(.085-.133*hang+.054*back-g.yaw);
  g.pitch+=weight*(.23+.51*lift-.23*hang-g.pitch);
  g.pronation+=weight*(.31+.34*lift-.21*hang-g.pronation);
  g.curl+=weight*(.23-.87*lift+.49*hang-g.curl);
 }
};
function uncue(){
 if(hanger.actor?.titlePose===call)hanger.actor.titlePose=previousCue;
}
function cue(a,count){
 // The first note catches a running carrier. Let the original stride
 // brake. Two alternating throws lead into a two-handed downbeat.
 const elapsed=count?age:windup+age;
 if(still||elapsed<.34||elapsed>=windup+.34||!a.gait||a.crawl||a.entry||a.ragdoll||a.attack||
    a.titlePose||a.frozenUntil>clock)return;
 const note=elapsed<.89?1:elapsed<1.44?2:3,t=elapsed+.21-note*beat;
 side=note===1?1:note===2?-1:0;
 weight=smoothstep(t,0,.16)*(1-smoothstep(t,.34,.55))*(1-smoothstep(a.gait.walk??0,.04,.28));
 if(a.impact){
  const since=clock-a.impact.at;
  weight*=1-smoothstep(since,0,.054)+smoothstep(since,.117,.26);
 }
 if(!(weight>0))return;
 load=weight*(1-smoothstep(t,.11,.235));
 throwArm=smoothstep(t,.055,.21)*(1-smoothstep(t,.235,.43));
 hold=smoothstep(t,.14,.29)*(1-smoothstep(t,.32,.52));
 previousCue=a.titlePose;a.titlePose=call;
}
export function hideBells(){
 uncue();tails(null);
 if(placement(display))destroy(display);
 display=pulse=hanger.actor=null;ready=false;release=undefined;
}
export function bellRig(w,actors){
 uncue();
 const s=w.carillon?.pulse,prior=ready&&hanger.actor&&s===pulse;
 ready=false;hanger.actor=null;
 if(!s||s.result==='cut'||w.phase!=='playing')return null;
 still=typeof me!=='undefined'&&me?.reduceMotion;
 // Fill only the remainder of the current 20 Hz sample. A held bank
 // must never start the next strike or keep swinging through a pause.
 const now=typeof time==='undefined'?w.time:time.now;
 if(s!==pulse||w.time!==sample||now<stamp)stamp=now;
 const slip=still?0:Math.min(.049,now-stamp);
 clock=w.time+slip;age=s.age+slip;
 if(s!==pulse){release=undefined;tails(null);}
 pulse=s;sample=w.time;
 for(let i=0;i<actors.length;i++){
  const a=actors[i];
  if(a.id!==s.actor||a.dead)continue;
  hanger.actor=a;release=undefined;
  if(s.phase==='count'||s.phase==='roll'&&age<.34)cue(a,s.phase==='count');
  return hanger;
 }
 // Let the committed note come off the collapsing shoulder before
 // settling at the wave origin. A late viewer can start there directly.
 if(s.phase==='count'||s.phase==='roll'&&age<.42){
  const p=w.players?.[0],fade=s.phase==='count'?1:1-(age/.42)**2;
  if(!p)return null;
  if(prior&&!still){
   root.decompose(lastAt,lastTurn,lastSize);lastTurn.normalize();release=clock;
  }
  const held=release===undefined||still?0:1-smoothstep(clock-release,0,.16);
  origin.set(s.x,s.y+1.5,s.z);
  facing.setFromAxisAngle(up,Math.atan2(p.x-s.x,p.z-s.z));
  size.setScalar(1);
  if(held){origin.lerp(lastAt,held);facing.slerp(lastTurn,held);size.lerp(lastSize,held);}
  root.compose(origin,facing,size.multiplyScalar(fade));
  ready=true;
 }
 return null;
}

// Compose Rx * Rz directly in the shoulder basis. The stem and ball
// pivot together at the inner well, 15.55 cm below the suspension eye.
function hang(i,pitch,roll,clapper){
 const m=root.elements,out=bellPoses,k=20+20*i,h=k+60;
 const note=pitches[i],x=note[0],y=note[1],r=note[2];
 // Drive all three hinges with bounded half-angle tangents. They
 // soften at the ends of their travel and stay orthogonal without
 // evaluating six trigonometric functions per bell.
 const p=.5*pitch,q=.5*roll,fp=1/(1+p*p),fq=r/(1+q*q);
 const sp=pitch*fp,cp=(1-p*p)*fp,sr=roll*fq,cr=(1-q*q)*fq;
 // A 123.5 mm arm and 38 mm ball meet the flared wall near 32 degrees.
 // Stop there even when the singer turns into the rebound.
 const t=Math.max(-.29,Math.min(.29,.5*clapper)),f=1/(1+t*t),s=2*t*f,c=(1-t*t)*f;
 for(let j=0;j<3;j++){
  const right=m[j],up=m[j+4],front=m[j+8],lean=cp*up+sp*front;
  const a=cr*right+sr*lean,b=cr*lean-sr*right;
  const anchor=m[12+j]+x*right+y*up-.185*front;
  out[k+j]=a;out[k+4+j]=b;out[k+12+j]=anchor;
  out[k+8+j]=out[h+8+j]=r*(cp*front-sp*up);
  out[h+j]=c*a+s*b;out[h+4+j]=c*b-s*a;
  out[h+12+j]=anchor+.1555*(out[h+4+j]-b);
 }
 out[k+15]=out[h+15]=out[k+19]=out[h+19]=1;
}
// Lean back for the last 210 ms of the previous beat. The clapper
// catches up in the last 115 ms, reaching the wall on the sound.
function wind(t){
 return smoothstep(t,-.21,-.07)*(1-smoothstep(t,-.07,0));
}
export function ringBells(w,space){
 uncue();
 if(!ready||w.carillon?.pulse!==pulse){hideBells();return;}
 const s=pulse,a=hanger.actor,ghost=!a,count=s.phase==='count';
 const quiet=still||typeof me!=='undefined'&&me?.reduceFlashing;
 root.toArray(bellPoses);pack.toArray(bellPoses,16);bellPoses[19]=ghost?0:1;
 const lean=still?0:Math.max(-.34,Math.min(.27,.57*bellPoses[9]));
 const sway=still?0:Math.max(-.19,Math.min(.19,-.65*bellPoses[1]));
 const chord=count?age-windup:s.phase==='roll'?age:1.6+age;
 const brace=!still&&count&&chord>-.21;
 // At the far edge of the wave the rims are barely a pixel tall.
 // Carry the HUD's jump warning and successful reversal onto the shell.
 const answer=s.result==='jump'?safe:s.leap&&s.open!==false&&!s.result?leap:gold;
 const metal=answer===safe?patina:answer===leap&&!count?brass:ghost?ember:bronze;
 // The roll is one impulse shared by all three bells.
 const rollRing=count||still?0:Math.exp(-4*chord);
 const rollKick=rollRing&&rollRing*Math.sin(17*chord);
 const rollTongue=rollRing&&rollRing*rollRing*Math.cos(31*chord);
 let peal=0,pull=0;
 for(let i=0;i<3;i++){
  const t=count?age-i*beat:chord,struck=t>=0;
  let ring=rollRing,kick=rollKick,tongue=rollTongue;
  if(count&&struck&&!still){
   ring=Math.exp(-4*t);
   kick=ring*Math.sin(17*t);
   tongue=ring*ring*Math.cos(31*t);
  }else if(!count&&rollRing&&t<1.6){
   // The peal carries on from each hanging angle at release.
   const tail=t+(3-i)*beat;
   kick+=Math.exp(-4*tail)*Math.sin(17*tail);
  }
  const before=brace?chord:t;
  const readying=brace||!still&&!struck&&t>-.21;
  const back=readying?wind(before):0;
  if(readying)tongue=smoothstep(before,-.115,0);
  const sign=i===1?1:-1,top=i===2;
  // Bass and middle throw out to the sides. The high bell lunges
  // towards the player so the third strike reads above the singer.
  const roll=sway+(still?0:sign*(.054*Math.sin(4*clock+i)+(top?.19:.65)*kick-.14*back));
  const swing=sign*(.58*tongue-.18*kick)-.7*sway*(1-tongue);
  hang(i,-.17+lean-(top?.61:.32)*kick+.12*back,roll,swing);
  peal+=Math.max(0,kick);
  if(!top)pull+=sign*kick;
  const k=36+20*i,tint=struck?answer:dim;
  const light=struck?.82+(quiet?0:2*ring):1;
  // Feed the original halo's squared decay into the existing metal
  // emission. The struck bell is visible even edge-on to the rim.
  const heat=quiet?0:1.6*ring*ring;
  bellPoses[k]=metal.r+.48*heat;bellPoses[k+1]=metal.g+.17*heat;bellPoses[k+2]=metal.b+.026*heat;
  bellPoses[k+60]=tint.r*light;bellPoses[k+61]=tint.g*light;bellPoses[k+62]=tint.b*light;
 }
 tails(still||a?.frozenUntil>clock?null:a,clock,bellPoses,peal,pull);
 if(typeof spawn!=='function'||typeof gpu==='undefined')return;
 const pos=placement(display);
 if(!pos)display=spawn({at:[space,0,0,0],'outbreak/cast/bellHarness':true});
 else if(pos.space!==space)pos.space=space;
 gpu.writeBuffer(bellPoses);
}
