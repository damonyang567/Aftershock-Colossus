// Depth maps live in world space. Invalidate by the geometry that
// actually contributes to each view. Independent views of a large
// collapse run in rotation, always completing the last pending set.
import {state as s} from './state.js';
import {onePicture} from './picture.js';
let age=0,phase=0,oldCoast=-1,reset=-1,stood=false,settle=0,loaded=false;
// Seconds and pictures since each was asked for.
const ageOf=new Float32Array(8),turnsOf=new Uint32Array(8);
// What the steps since the last picture have seen: their seconds, a cut, a
// list written, a view moved, the light moved, the end of all motion. And the
// seconds from picture to picture, a mean of about ten.
let span=0,apart=.0167,cuts=false,wrote=false,shifts=false,turned=false,ended=false;
let needed=255,unseen=0,stands=0;
// What moves in a reflection though no stone does. Where nothing of it is
// there only the clouds and the dusk drift, a little in a second:
// reflection.js and silver.js ask for those.
export const lively=()=>!!(s.company||s.zombies||s.stats.fire||s.playing);
// Of which maps of what stands a cut has not been listed yet. Such a list
// leaves out what the map before it hid, so what a cut lays open is in the one
// after: that one is owed (sunMaps.js, s.sunOwes).
let news=0;
export function observeMaps(dt,written,moved,windows,stones,bed,lamps=false){
 // Shift the existing close light cameras as a group. Hysteresis keeps
 // a player moving around the market from rebuilding them every step.
 const z=mainCamera?.at?.z||0;
 s.south=!s.waterfront&&z>(s.south?42:46);
 // A 26 m shift is exactly 448 clearance cells. A support in the
 // overlap keeps its bilinear weights, including a thin bicycle stand.
 // Change only the pavement pass, leaving all sun and mirror maps put.
 const oldX=s.pavementX||0,oldZ=s.pavementZ||0,x=mainCamera?.at?.x||0;
 const street=s.game===2&&!s.waterfront&&!s.zombies&&!s.night;
 // The pool gallery and both club rooms share one continuous floor.
 // Follow that floor with the existing clearance view while inside;
 // do not move it repeatedly at the lip of a stair or window.
 const deck=!!s.pavementDeck;
 const margin=deck?1.5:0.;
 s.pavementDeck=s.game===102&&Math.abs(x-44)<25+margin&&Math.abs(z+65)<12+margin&&
   Math.abs((mainCamera?.at?.y||0)-45)<2.59+.25*margin;
 shifts||=s.pavementDeck!==deck;
 if(s.game===102){
  // Every 52 m is exactly half the pavement texture. Keep some
  // extra overlap to avoid swapping pages around one intersection.
  s.pavementX=Math.abs(x-oldX)>31?Math.round(x/52)*52:oldX;
  s.pavementZ=Math.abs(z-oldZ)>31?Math.round(z/52)*52:oldZ;
 }else{
  s.pavementX=street&&Math.abs(x)>(oldX*x>0?15:20)?Math.sign(x)*26:0;
  s.pavementZ=0;
 }
 const coast=s.south?2:+s.waterfront;
 const cut=age===0||oldCoast!==coast||s.flashReset!==reset||s.ready!==loaded;
 oldCoast=coast;reset=s.flashReset;loaded=s.ready;
 age+=dt;span+=dt;stands=cut||!s.curtain.open?0:stands+dt;
 const motion=!!(s.stats.awake||s.playing);
 const stop=stood&&!motion;
 stood=motion;
 // The last two are the sun's maps of what stands: a cut changes them, and
 // nothing that moves.
 if(written)settle|=192;
 if(written||cut)news=192;
 if(written||moved||s.playing||stop)settle|=63;
 if(windows)settle|=48;
 if(lamps)settle|=56;
 if(stones)settle|=2;
 if(bed)settle|=50;
 cuts||=cut;wrote||=written;shifts||=s.pavementX!==oldX||s.pavementZ!==oldZ;ended||=stop;
 turned||=cut||s.cameraShift||s.lightShift||s.skyMotion&&lively();
}
// A slow phone takes several steps to a picture. Its turns are counted in
// pictures, or each of the maps below would be asked for in every one, and
// make the next slower still.
function decide(){
 if(!span)return;
 phase++;apart+=(span-apart)*.1;
 for(let i=0;i<8;i++){ageOf[i]+=span;turnsOf[i]++;}
 const waited=(i,seconds,pictures)=>ageOf[i]>=seconds&&turnsOf[i]>=pictures;
 // Once large piles form, the cost of drawing their settled faces
 // is unchanged even when just the last few pieces are rolling.
 const heavy=s.stats.awake>48||s.stats.bodies>156||s.stats.fragments>11000;
 // A barrage used to draw the close sun and one wide map together
 // every step. Share four steps between them instead. No resolution
 // is lost, and every skipped change stays pending until its own turn.
 // A long frame, a camera cut, or the final pose bypasses the rotation.
 // At the dam, even a dozen moving walls require drawing both banks
 // into the skyline. Budget these views by coverage, not shard count.
 const flood=s.game===4&&s.status?.tide?.age>=0&&s.stats.awake>3;
 const caught=cuts||!heavy&&wrote;
 let mask=cuts?255:caught?63:0;
 const stagger=(heavy||flood)&&!ended;
 const slow=apart>.026;
 if(shifts||settle&1&&(!stagger||(slow?!(phase&1):(phase&3)===1)||waited(0,.068,2)))mask|=1;
 // People and their own shadow move whatever the stones do.
 const pace=s.pavementWalkers||s.company||s.zombies||s.cameraShift?.03:.18;
 // Where pictures come slowly, a fall asks for these two in every one, and
 // makes the next slower still. There the near one comes in every second
 // picture and the skyline's in every fourth, between two of the near one.
 if((settle&2)&&(!stagger||(slow?phase&1:!(phase&1)||ageOf[1]>=.034))||waited(1,heavy?Math.max(.048,pace):pace,heavy?2:1))mask|=2;
 if(settle&4&&(!stagger||(phase&3)===(slow?2:3)||waited(2,slow?.15:.068,4)))mask|=4;
 // What stands is drawn again where it was cut. In a collapse a wall that
 // has gone still throws its old shadow for a moment, under the dust, and
 // the two maps never come in one picture. As a street opens they are asked
 // for all the same, so that whatever comes late is in them.
 const late=stands<12;
 if((settle|s.sunOwes)&64&&(!heavy||waited(6,slow?.3:.15,4))||late&&ageOf[6]>.5)mask|=64;
 if(!(mask&64)&&((settle|s.sunOwes)&128&&waited(7,heavy?.4:.1,heavy?4:1)||late&&ageOf[7]>.8))mask|=128;
 if(turned)mask|=56;
 else for(let j=0;j<3;j++){
  const bit=8<<j;
  if((settle&bit)&&(!heavy||j===phase%3)||j===0&&ageOf[3]>.24)mask|=bit;
 }
 // A first view opens without its mirrors. Their programs are asked of
 // the browser once this player stands in the street.
 if(!s.curtain.open){settle|=mask&56;mask&=199;}
 for(let i=0;i<8;i++)if(mask&(1<<i))ageOf[i]=turnsOf[i]=0;
 // Retain a due depth view until its pass runs.
 settle&=~mask;unseen|=mask&199;needed=mask|unseen;
 span=0;cuts=wrote=shifts=turned=ended=false;
}
const picture=onePicture(decide);
// The pavement view uses a fixed projection and the actual rigid
// poses. Between steps that view has exactly the same depth, even
// when the eye or the animated water moves on a display frame.
export function pavementUpdate(){
 let prior=-1;
 return ()=>{
  picture(0);
  // The direct eye material does not sample the pavement depth atlas.
  // Leave the pending bit set for the first normal picture after VR.
  if(s.vrStreet)return 0;
  if(prior===phase||!(needed&1))return 0;
  prior=phase;unseen&=~1;return 1;
 };
}
export function mapUpdate(i){
 const bit=1<<i;
 if(i>2&&i<6)return ()=>{picture(i);return needed&bit?1:0;};
 // Once a decision, as the pavement's. Says 2 where a cut is in it.
 let prior=-1;
 return ()=>{
  picture(i);
  if(prior===phase||!(needed&bit))return 0;
  prior=phase;unseen&=~bit;
  const cut=news&bit;news&=~bit;
  return cut?2:1;
 };
}
