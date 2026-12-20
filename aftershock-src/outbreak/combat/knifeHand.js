// The knife's hand as it plays: its gleam, a guest's landing and the metal of
// a hit. knifeCarry.js is what is drawn of it and runs nothing: a drawn file
// with lines of its own to run goes into the first page of everybody.
import {buffers as front} from '../camera/rig.js';
import {graph} from '../camera/cameraGraph.js';
import {state as s} from '../../state.js';
import {knifeLanding} from './bladeContact.js';
import {combatSound} from './sound.js';

// Views into the existing foreground upload. While the gun is stowed,
// move its reflected highlight down the steel, from the guard to the tip.
// This changes only the lighting of the hand, never the muzzle or bloom.
const packets=new Uint32Array(front.bwFrontPackets.buffer);
const forms=new Float32Array(front.bwFrontForms.buffer);
function gleam(left){
 // Peak at the reticle crossing, then let the tip fall back into shade.
 const t=(.396-left)/.112;
 if(!(t>0&&t<1)||me.reduceFlashing)return;
 // Brass from the last shot can precede the knife. As in brassFlight,
 // count back from the opaque boundary and verify the actual mesh.
 const light=front.bwFrontLight,blade=graph.rows[graph.knife];
 const group=light[63]===1?blade.phone:blade.groups;
 const first=(light[34]-Math.ceil(group[1]/96))*4;
 if(packets[first]!==group[0])return;
 const m=packets[first+2]*16;
 light[7]=2.8*t*(1-t);
 for(let i=0;i<3;i++)
  light[12+i]=forms[m+12+i]-forms[m+8+i]*(79+202*t)+forms[m+4+i]*22+forms[m+i]*48;
 gpu.writeBuffer(light,7,8);
}

// A gun has no spare ammo words for the sword's landing flag. Restore
// it for tideView on the local guest only, from the exact accepted
// landing. Retire the flag as soon as the camera has taken those feet.
function guestStep(w,nav,hand){
 if(!nav?.voiceGuest||!hand.until||hand.landed)return;
 const p=w.players.find(a=>a.id===w.localId);
 if(!p||p.knifeUntil!==hand.until||p.gear['g'+p.gear.slot]===12)return;
 if(nav.bladeGlide?.id===p.id&&nav.bladeGlide.spawn===p.respawn){
  hand.landed=true;
  if(p.gear.edgeMaskHi===knifeLanding)p.gear.edgeMaskHi=0;
  return;
 }
 for(let i=w.events.length-1;i>=0;i--){
  const e=w.events[i];
  if(e.owner!==p.id||e.kind!==119||e.weapon!==17)continue;
  if(e.mat===1&&Math.abs(e.at+.48-hand.until)<.01&&
     e.x===p.x&&e.y===p.y&&e.z===p.z)p.gear.edgeMaskHi=knifeLanding;
  break;
 }
}
// Both rigs use the same remaining gesture. Trim the empty draw once,
// then spend the donor's 32 ms light-blade stop at the crossing. Never
// rewind a late confirmation or change the writer's swish deadline.
function slashClock(hand){
 let left=s.zKnifeLeft,trim=0;
 if(!hand.trimmed){
  hand.trimmed=true;
  // guestKnife previews 15 ms before the next sample of the real clock.
  if(hand===s.zKnifeGesture)left=.48-(time.now-hand.at);
  trim=Math.min(.105,Math.max(0,left-.34));
 }else if(hand.stopLeft>0&&left>0&&left<hand.contactLeft){
  trim=-Math.min(hand.stopLeft,hand.contactLeft-left);
  hand.stopLeft+=trim;
 }
 if(!trim)return;
 if(hand===s.zKnifePose)hand.left-=trim;
 else hand.at-=trim;
 s.zKnifeLeft=left-trim;
}
on('frame',()=>{
 const w=s.outbreak;
 if(!s.zombies||!w||s.zExit||s.hidden||s.syncing||s.loading||s.pendingReset||w.phase==='lost')return;
 const hand=s.zKnifeGesture||s.zKnifePose;
 if(!hand)return;
 slashClock(hand);
 guestStep(w,s.outbreakNav,hand);
 gleam(s.zKnifeLeft);
 const mark=s.zContact;
 if(hand.hit||!hand.until||!mark||mark.seed!==w.seed||mark.owner!==w.localId||
    Math.abs(mark.at+.48-hand.until)>=.01)return;
 // Layer the donor's metal resonator over the existing body thump.
 // No fabricated surface event, chip, extra hit marker or damage.
 for(let i=w.events.length-1;i>=0;i--){
  const e=w.events[i];
  if(e.at<mark.at)break;
  if(e.owner===mark.owner&&e.at===mark.at&&e.kind===mark.kind&&e.weapon===17){
   hand.hit=true;
   if(!me.reduceMotion&&s.zKnifeLeft>.24){
    hand.contactLeft=Math.min(.34,s.zKnifeLeft);
    hand.stopLeft=.032;
   }
   if(s.sound&&time.now-mark.shown<.18)combatSound(s,'surface',17,0,{...e,mat:11});
   break;
  }
 }
});
