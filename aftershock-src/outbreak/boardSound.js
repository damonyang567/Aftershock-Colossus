// Outbreak windows.js boardCue and audio.js board / voice. Use the
// shared noise bed, device and limiter for both wood and the point bell.
import {shipBus} from '../audio.js';
const active=new Set();
let output,device;
const clamp=(a,lo=0,hi=1)=>Math.max(lo,Math.min(hi,a));
export function quietBoards(){
 if(!output)return;
 output.disconnect();
 for(const note of active){
  note.stop();note.onended?.();
 }
 active.clear();output=device=null;
}

export function boardCue(camera,yaw,w,kind,row=0,paid=false){
 const x=w.p[0]-camera.x,z=w.p[1]-camera.z;
 // Preserve the source mix on the same floor. An opening many decks
 // above or below the listener must not sound like a point-blank rip.
 const dy=camera.y==null?0:Math.max(0,Math.abs(camera.y-w.sill-w.h*.5)-1.4);
 const d=Math.hypot(x,z,dy);
 if(d>=36)return;
 const audio=shipBus();
 if(!audio||audio.ac.state!=='running'||!audio.buffer)return;
 if(device!==audio.ac){
  quietBoards();device=audio.ac;
  output=device.createGain();output.gain.value=.51;output.connect(audio.bus);
 }
 const side=(x*Math.cos(yaw)-z*Math.sin(yaw))/(d||1);
 if(kind==='rip'&&w.actor?.entry?.arc)kind='arc';
 if(kind==='reply'&&w.charged)kind='charge';
 board(kind,clamp(1-d/36)**2,clamp(side,-1,1),audio.ac,audio.buffer,row,paid);
}
const notes=[880,1108.73,1318.51];
function board(action,strength,pan,ctx,noise,row,paid){
 const bus=ctx.createStereoPanner?.(),out=bus??output,now=ctx.currentTime;
 if(bus){
  bus.pan.value=.86*pan;
  bus.connect(output);
 }
 let voices=0;
 function voice(type,from,to,duration,volume,delay=0,cutoff=1200,attack=.004,hold=0,local=false){
  const hiss=type==='noise',source=hiss?ctx.createBufferSource():ctx.createOscillator();
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),t=now+delay;
  if(hiss){
   source.buffer=noise;source.loop=true;
  }else{
   source.type=type;
   source.frequency.setValueAtTime(from,t);
   source.frequency.exponentialRampToValueAtTime(to,t+duration);
  }
  filter.type='lowpass';filter.frequency.value=cutoff;
  const level=volume*(local?1:strength);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(level,t+attack);
  if(hold)gain.gain.setValueAtTime(level,t+hold);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(filter).connect(gain).connect(local?output:out);
  voices++;active.add(source);
  source.onended=()=>{
   source.onended=null;active.delete(source);
   source.disconnect();filter.disconnect();gain.disconnect();
   if(!--voices)bus?.disconnect();
  };
  // Each splinter takes a different slice of the same three-second bed.
  if(hiss)source.start(t,.23*row+.079*voices);else source.start(t);
  source.stop(t+duration+.015);
 }
 const wood=.94+.058*row;
 if(action==='knock'){
  voice('noise',0,0,.066,.41,0,2280);
  voice('triangle',346*wood,171,.13,.28,.004,1240);
  voice('sine',146,89,.23,.34,.006,560);
  voice('noise',0,0,.068,.2,.076,3100);
 }else if(action==='strain'){
  // Stick, slip, then pull against the remaining nail until release.
  voice('triangle',327*wood,596*wood,.15,.097,0,2100,.019,.057);
  voice('triangle',460*wood,812*wood,.17,.085,.106,2350,.018,.076);
  voice('noise',0,0,.105,.16,.096,2700);
 }else if(action==='rip'||action==='arc'){
  voice('noise',0,0,.058,.59,0,5100,.002);
  if(action==='arc'){
   // Trade the three splinter voices for a falling buzz and a second crack.
   voice('sawtooth',1480,91,.19,.135,.003,2900,.002,.035);
   voice('square',2360,330,.074,.072,.062,4600,.002);
   voice('noise',0,0,.11,.32,.071,6800,.002);
  }else{
   voice('triangle',246*wood,617*wood,.14,.18,0,1950);
   voice('noise',0,0,.11,.42,.031,3200);
   voice('noise',0,0,.085,.28,.087,4300);
  }
  voice('sine',178*wood,74,.26,.46,.024);
 }else if(action==='nail'||action==='reply'||action==='charge'){
  // Hammer face, low timber resonance, nail seating against the jamb.
  voice('noise',0,0,.081,.46,0,3900,.002);
  voice('triangle',428*wood,93,.17,.38,0,1500,.002);
  voice('sine',157*wood,65,.32,.52,.004,620,.005,.021);
  voice('triangle',735*wood,392*wood,.126,.09,.042,2300,.014,.032);
  voice('noise',0,0,.065,.26,.143,3200);
  voice('triangle',321*wood,154,.16,.25,.143,1280);
  if(action==='charge'){
   voice('sawtooth',166,664,.22,.076,.145,1840,.008,.061);
   voice('noise',0,0,.048,.18,.275,5600,.002);
  }else if(action==='reply'){
   voice('sine',116,49,.39,.36,.145,550);
   voice('noise',0,0,.081,.17,.215,2500);
  }
  if(paid){
   // A short A-major ascent, centred for the survivor who earned it.
   // Keep the fundamental on the very same sample as the hammer.
   const hz=notes[row];
   voice('sine',hz*1.008,hz,.24,.145,0,2700,.003,.023,true);
   voice('sine',hz*2.009,hz*2.002,.135,.053,.005,3850,.003,0,true);
  }
 }else{
  voice('noise',0,0,.09,.37,0,850);
  voice('triangle',162*wood,93,.17,.32);
  voice('noise',0,0,.065,.18,.058,1640);
 }
}
