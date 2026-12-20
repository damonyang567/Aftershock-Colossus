// Outbreak weaponAudio.js with reflections from surviving map solids.
import {compactStreet} from '../cast/deviceLayout.js';
import {gunTakes} from './gunTakes.js';

const fields=new WeakMap();
function localField(ac,bus){
 if(!bus||typeof ac.createBiquadFilter!=='function')return bus;
 let local=fields.get(bus);
 if(!local){
  local=ac.createBiquadFilter();
  if(!local?.gain)return bus;
  // The printed pressure front supplies the initial weight. Leave
  // headroom for the low sweep when the first shot is fully rested.
  local.type='lowshelf';local.frequency.value=148;local.gain.value=1.9;
  local.connect(bus);fields.set(bus,local);
 }
 return local;
}
const axes=[[1,0],[0,1],[-1,0],[0,-1]];
function roof(grid,p,fallback){
 if(!grid?.ray||!Number.isFinite(p?.x+p?.y+p?.z))return fallback;
 return !!grid.ray(p.x,p.y,p.z,0,1,0,14,false);
}
function spaceAt(s,phone,space){
 // An open page can retain the previous fire closure. It passes its
 // last result (initially undefined), and still reads the return value.
 if(!space)space={walls:[]};
 const grid=s.outbreakNav?.grid,a=s.streetLens?.at;
 const x=a?.x,y=a?.y,z=a?.z;
 if(space.grid===grid&&space.revision===grid?.revision&&
   Math.abs(space.x-x)+Math.abs(space.z-z)<.4&&Math.abs(space.y-y)<.2)return space;
 const room=roof(grid,a,s.exposed<.45),{walls}=space;
 const faces=space.faces??=[];
 walls.length=0;
 if(grid?.ray&&Number.isFinite(x+y+z)){
  // Keep the four face records in axis order for stable equal-distance ties.
  for(let i=0;i<axes.length;i++){
   const [u,v]=axes[i],d=grid.ray(x,y,z,u,0,v,65,false)?.d;
   if(d>=.1&&d<=65){
    const face=faces[i]??={x:u,z:v,d:0,gain:0};
    face.d=d;face.gain=1/(1+.065*d);
    walls.push(face);
   }
  }
  walls.sort(byDistance);
  if((room||phone)&&walls.length>2)walls.length=2;
 }
 space.grid=grid;space.revision=grid?.revision;
 space.x=x;space.y=y;space.z=z;space.room=room;
 space.range=walls[0]?.d??(room?2:65);
 return space;
}
const byDistance=(a,b)=>a.d-b.d;

// The mixer owns the hit cue. Only clear space for a confirmed local
// contact in the room's event ring, including a later Rivet Sun pellet.
// A Close Call is the quick knife finish, even on a legacy KILL ledger.
function lastContact(q,p){
 if(!(p?.hp>0&&q.events?.length))return;
 // Protect both taps of the head chime (100 ms) and the return from
 // the knife gesture (450 ms), even if the next round grazes a body.
 const now=q.frame??Math.round(q.time*20),floor=Math.max(1,q.eventFloor??0);
 const hit=Math.round(p.hitAt*20),kill=Math.round(p.killAt*20);
 const head=hit>=Math.max(floor,now-2)&&hit<=now;
 const close=kill>=Math.max(floor,now-9)&&kill<=now;
 if(!head&&!close)return;
 const first=head&&close?Math.min(hit,kill):head?hit:kill;
 for(let i=q.events.length-1;i>=0;i--){
  const e=q.events[i],at=Math.round(e.at*20);
  if(at<first)break;
  if(e.owner!==p.id||e.predicted)continue;
  if(head&&at===hit&&(e.kind===103||e.kind===105))return 'head';
  if(close&&at===kill&&e.kind===104&&e.weapon===17)return 'close';
 }
}

// The street device keeps its compressor and the same 64-source limit.
// Match the donor's 0.44 master through Aftershock's 0.862 master. The
// recycled stereo panner applies -3 dB per ear to centered mono sources.
// A source without a donor panner went to both ears at full level.
const trim=.44/.862,center=trim*Math.SQRT2;
export function gunReports(ac,bus,play,material,roomForTail){
 const phone=compactStreet(),clips=gunTakes(ac,phone),rand=clips.rand;
 const output=localField(ac,bus);
 const space={walls:[],faces:[]};
 let serial=0;
 function voice(now,clip,delay,level,speed,side,group='local'){
  const scale=side===undefined&&clip.numberOfChannels===1?center:trim;
  // Don't feed the low shelf back into the mix with every wall return.
  return play(clip,delay,level,speed,side??0,group,now,undefined,undefined,group==='tail'?bus:output,scale);
 }
 return function fire(s,w,tier,v,where,d,pan,lastReport=-Infinity){
  const pulse=w?.energy==='comet'||w?.baseName==='MOSS COMET'||w?.baseName==='SUNSPOT';
  const cue=w?.id===15||w?.baseName==='SUNSPOT'?'sun':'launch';
  const now=ac.currentTime;
  if(where){
   const {grid,room}=spaceAt(s,phone,space);
   const at=d/343,across=room!==roof(grid,where,room);
   // Reserve one source per other survivor before adding decorative
   // layers. A crowded phone must still hear distinct nearby shooters.
   const reserve=Math.max(0,Math.min(8,(s.outbreak?.players?.length||1)-2));
   const far=across||d>18;
   const shot=clips.shot(v.bank,true,far||!pulse);
   const speed=v.speed*rand(.97,1.03),level=(across?.29:.65)/(1+.078*d);
   const attack=far?shot.distant:pulse?clips.pulse(cue):d>6?shot.slap:shot.direct;
   voice(now,attack,at,level,speed,pan,'peer');
   if(!phone&&!across&&d<14&&v.note&&roomForTail(true,reserve))
    voice(now,clips.vane(v),at,level*.72,1,pan,'peer');
   if(roomForTail(true,reserve))voice(now,clips.field(v.bank,room),at+(room?.012:.043)+.001*d,.37/(1+.038*d),speed,undefined,'peer');
   return;
  }
  let delay=w?.beatDelay||0;
  if(pulse){
   const speed=v.speed*(1+.034*tier)*rand(.974,1.028);
   // A crowded mix still gets the dry pulse on time, without a terrain
   // survey or a cold stereo field competing with the trigger.
   const field=roomForTail(false)&&spaceAt(s,phone,space);
   const clip=field?clips.launch(cue,field.room?0:field.range<15?1:2):clips.pulse(cue);
   voice(now,clip,delay,rand(.93,1),speed);
   if(tier)voice(now,clips.upgrade(tier),delay+.002,.69,rand(.97,1.03));
   return;
  }
  // Several acknowledged rounds can arrive in a single network update.
  // A queued second report must stay on its own beat across updates.
  delay=Math.min(.1,Math.max(delay,lastReport+.025-now));
  const outbreak=s.outbreak,players=outbreak?.players;
  let player;
  if(players){
   for(let i=0;i<players.length;i++){
    if(players[i].id===outbreak.localId){player=players[i];break;}
   }
  }
  const contact=lastContact(outbreak,player),head=contact==='head';
  const close=contact==='close'||player?.hp>0&&(player.hp<28||
   player.attacker>0&&player.hurtAt>0&&outbreak.time>=player.hurtAt&&outbreak.time-player.hurtAt<.43);
  // Use scheduled beats, including queued acknowledgements. Keep the
  // 25 ms catch-up, 50 ms pair and 75–150 ms automatics distinct.
  const gap=now+delay-lastReport;
  const rested=Math.min(1,Math.max(0,(gap-.19)/.26));
  const overlap=Math.min(1,Math.max(0,(.3-gap)/.275));
  const shot=clips.shot(v.bank),speed=rand(.974,1.026)*v.speed*(1-.042*rested-(close?.025:0));
  const level=rand(.95,1.03)-(v.note?.03:0)-(tier?.03:0);
  // A cold take can advance the device clock. Anchor the duck to the
  // same actual start as play(), leaving its bolt recovery untouched.
  const beat=Math.max(ac.currentTime,now+delay);
  const body=voice(now,shot.direct,delay,level*(1+.07*rested-.13*overlap),speed,undefined,'report');
  const sustain=(.57-.32*overlap)*(head?.62:close?.76:1);
  body?.setTargetAtTime?.(level*center*sustain,beat+.019-.005*overlap,.003);
  // Get the close-range punch from contrast, without boosting the
  // peak or masking a bite warning with several loud wall returns.
  const attack=(1-.36*overlap)*(head?.8:1);
  const returns=(.76+.10*rested-.54*overlap)*(close?.62:head?.72:1);
  if(v.note){
   const alternate=w?.pairGap&&w.ammo%2===0;
   voice(now,clips.vane(v),delay,attack*rand(.78,.91),rand(.974,1.026)*(alternate?1.34:1));
  }
  if(tier)voice(now,clips.upgrade(tier),delay+.002,attack*(.57+.044*tier),rand(.97,1.03));
  // Start the muzzle transient before surveying edited terrain. Under
  // source pressure skip the survey entirely, including the brass ray.
  serial=Math.max(serial+1,(player?.gear?.serial||0)+(s.zPendingShots||0));
  if(!roomForTail(false))return;
  const {grid,room,walls,range}=spaceAt(s,phone,space);
  const yaw=s.outbreak?.yaw??s.streetLens?.rotation?.y??0,c=Math.cos(yaw),sn=Math.sin(yaw);
  const damped=material(s.groundMat)==='soft';
  if(room){
   const level=damped?.77:1;
   voice(now,clips.field(v.bank,true),delay+.003+Math.min(.006,range*.001),
    returns*(.53+.57*level),speed*(damped?1.13:.98),undefined,'tail');
  }else{
   const wet=.43+.1*walls.length+.21/(1+.08*range);
   voice(now,clips.field(v.bank,false),delay+.022+Math.min(.121,range*.0038),
    returns*wet,rand(.96,1.04)*(.92+.15*v.speed),undefined,'tail');
  }
  // The stereo field carries catch-up beats. Keep one directional
  // return for rapid fire, then restore the full space between bursts.
  const count=gap<.04?0:gap<.12||close?Math.min(1,walls.length):walls.length;
  for(let i=0;i<count;i++){
   if(!roomForTail(false))break;
   const wall=walls[i];
   const side=(c*wall.x-sn*wall.z)*.92,front=-sn*wall.x-c*wall.z;
   const power=room?(damped?.12*.77:.21):.39+.09*front;
   // Distant facades lose the top of the crack. Detune the return by
   // travel distance so opposite walls don't comb the dry transient.
   const rate=speed*(1-rested*Math.min(.085,wall.d*.004));
   voice(now,wall.d>17||room&&damped?shot.distant:shot.slap,delay+2*wall.d/343,
    returns*power*wall.gain,rate,side,'tail');
  }
  if(!roomForTail(false))return;
  const side=Math.sin(serial*9.72),vy=2.5+side*.33;
  // Outbreak ejects at 1.52 m from a 1.65 m eye. Sample where the
  // case lands, then correct for a jump, crouch or hole in the deck.
  const {x,y,z}=s.streetLens?.at??space;
  let flight=(vy+Math.sqrt(vy*vy+20.2*1.52))/10.1,floor;
  if(grid?.ray&&Number.isFinite(x+y+z))for(let i=0;i<2;i++){
   const right=.13+flight*(1.01+side*.16),back=flight*.237;
   floor=grid.ray(x+right*c+back*sn,y,z-right*sn+back*c,0,-1,0,8,false);
   if(!Number.isFinite(floor?.d))return;
   const corrected=(vy+Math.sqrt(vy*vy+20.2*Math.max(.01,floor.d-.13)))/10.1;
   const moved=Math.abs(corrected-flight)>.04;
   flight=corrected;
   if(!moved)break;
  }
  const ground=material(floor?.m??s.groundMat),soft=ground==='soft'||ground==='soil';
  voice(now,clips.brass(v.bank,soft),delay+flight,rand(.8,1.1),rand(.94,1.07)*(w?.frame?1.17:1),rand(.46,.76),'tail');
 };
}
