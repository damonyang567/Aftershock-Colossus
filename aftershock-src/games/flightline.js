// The two flocks are part of the shared street. Only the time they
// scattered has to travel with the game. A rewind or a new arrival
// can reconstruct every wing stroke, without sending bird poses.
const nearRoost=r=>(r.x-7)**2+r.y*r.y+r.z*r.z<1764;
// Historical rows only exist for a continuous sequence of actual
// solver steps. Match the first post-step flight that alarmFlock saw,
// including when a later launch had already scattered the birds.
export function flightAlarm(w,rows,now){
 const a=w.state,offset=now-w.tick;
 for(let i=1;i<rows.length;i++){
  const q=rows[i],at=q.at-offset;
  if(a.flockAt<=at)return;
  if(nearRoost(q.round)){a.flockAt=at;a.streetOffset=offset;return;}
 }
}
export function alarmFlock(w){
 const a=w.state,s=w.solver;
 if(a.flockAt!==undefined)return;
 // Loud launches and impacts travel both ways along King Street.
 // A distant detonation beyond the harbour leaves these birds alone.
 const rounds=s.rounds;
 for(let j=0;j<rounds.length;j++){
  const r=rounds[j];
  if(nearRoost(r)){a.flockAt=w.tick;return;}
 }
 if(a.block||a.hands.size||a.job||a.patrol.rides.size){
  a.flockAt=w.tick;return;
 }
 for(let j=s.effectStart;j<s.effects.length;j++){
  const e=s.effects[j],k=e.k;
  if(k!==1&&k!==4&&k!==7&&k!==9&&k!==14&&k!==17&&k!==21&&k!==26&&k!==48)continue;
  const reach=k===1||k===4||k===21?62:k===14?14:24;
  if((e.x-7)**2+(e.y-1.6)**2+e.z*e.z<reach*reach){a.flockAt=w.tick;return;}
 }
}
// Feet rest on the real road and the brass leading edge of the marquee.
// Individual turn, size, plumage and response delay stay fixed on replay.
const home=[
 [12.56,4.47,2.84,.052],[13.18,4.74,1.23,.114],[13.53,4.11,-1.31,.036],
 [11.65,4.22,2.62,.179],[14.12,5.02,-.56,.143],[12.26,5.22,.53,.211],
 [14.77,4.56,-2.04,.082],[10.84,4.74,.28,.267],
 [-2.54,-6.062,.78,.206],[-2.02,-6.062,-.88,.178],[-1.12,-6.062,1.07,.124],
 [-.69,-6.062,-1.24,.257],[.14,-6.062,.57,.157],[1.38,-6.062,-1.17,.096],
 [1.97,-6.062,.76,.316],[3.02,-6.062,.3,.063]
];
const tau=2*Math.PI;
const wrap=a=>a>Math.PI?a-tau:a< -Math.PI?a+tau:a;
const unit=x=>Math.max(0,Math.min(1,x));
function ease(x){const v=unit(x);return v*v*(3-2*v);}
const num=(i,j)=>((Math.imul(i+39,1831677+j*40193)^(317245+j*23039))&65535)/65536;
// Street feeding patches, in metres from each bird's launch line.
// The offset within a bout separates walkers, feeders and sentinels.
// Each pair of trips returns to the same spot without any mutable timers.
const patches=[
 // dx, dz, offset, seconds, steps, time feeding, size, plumage tint, value
 [ .06,-.17,.39,3.37,4,.53,1.04,0,.69],
 [ .02,-.14,1.02,3.81,6,.30,.93,.18,.98],
 [ .27,-.35,1.52,4.17,4,.48,1.08,0,1.24],
 [ .19,-.17,.73,4.66,6,.18,.94,.02,.84],
 [ .21, .41,.31,4.42,4,.46,1.01,.69,.94],
 [ .18, .01,1.84,3.98,4,.31,.89,.06,.57],
 [ .22,-.11,.08,3.68,6,.39,1.07,0,.63],
 [-.16, .16,1.58,4.31,4,.42,.96,.23,1.05]
];
export const roosts=home.map(([x,z,heading,lag],i)=>{
 const r=num(i,1),w=num(i,8),k=num(i,14),phase=tau*num(i,11);
 const high=i>=8;
 const [dx,dz,offset,seconds,steps,feed,size,pied,shade]=patches[i]||
  [0,0,phase,3.29+2*r,0,0,.91+.17*num(i,4),i===10?.68:i===8?.21:0,.69+.53*r];
 const step=.046+.012*w,run=step*steps*size;
 const y=high?4.075:0;
 const rudder=.155+.09*w;
 return {i,x,z,heading,lag:lag+.05,r,w,k,phase,high,y,
  floor:y+.104*size,air:y+.104*(.917+.162*num(i,4)),
  pied,shade,size,poise:.159*k-.047,reach:.004+.032*k,
  dx,dz,offset,rate:1/seconds,steps,step,feed,
  runX:Math.sin(heading)*run,runZ:Math.cos(heading)*run,
  tailCos:Math.cos(rudder),tailSin:Math.sin(rudder),swaySin:Math.sin(phase)};
});
// Each step starts with one foot ahead, fixed to the asphalt. The other
// foot passes it, airborne, then lands one stride ahead. Thrust the head
// forward late in the step, holding it still while the body catches up.
function browse(out,b,clock,rest,drift){
 const lap=b.offset+clock*b.rate,n=Math.floor(lap),f=lap-n;
 const side=(n&1)?-1:1;
 if(b.high){
  // Stay on the narrow marquee. Some tuck their heads to comb a wing,
  // others stand erect and follow the traffic below.
  const tuck=ease((f-.24)*8)*ease((.76-f)*9);
  out.looking=side*rest*(.72*ease(5*f)+.94*tuck-.72*ease((f-.82)*6));
  out.peck=rest*tuck*(.16+.33*b.w);
  out.pitch+=rest*(b.poise-.13*tuck);
  out.thrust=-.021*tuck*rest;
  return;
 }
 const walking=f<.26;
 const progress=walking?f/.26:1;
 const along=(progress-.5)*side;
 out.x+=(b.dx+b.runX*along)*drift;
 out.z+=(b.dz+b.runZ*along)*drift;
 const turn=ease((f-.815)/.185);
 out.turn+=Math.PI*(side===1?turn:1-turn);
 if(!rest)return;
 let peck=0;
 out.split=.5*b.step*rest;
 if(walking||f>.815){
  const beat=walking?progress*b.steps:4*turn;
  const j=Math.floor(beat),t=beat-j,plant=(j&1)?-1:1;
  const contact=ease(t),arc=4*t*(1-t);
  out.lift=.021*arc*plant*rest;
  if(walking){
   out.shift=b.step*(contact-t)*rest;
   out.split=plant*b.step*(.5-contact)*rest;
   const lean=rest*ease(Math.min(beat,b.steps-beat)*1.7);
   out.thrust=b.step*(ease((t-.39)*2.8)-t+.14)*lean;
   out.pitch-=lean*(.078+.034*arc);
  }
  out.looking=rest*(.38*side-.76*side*turn);
 }else{
  const seek=f-.26;
  // A low search, several sharp contacts and a pause to swallow.
  const low=ease(seek*14)*ease((b.feed-seek)*15);
  const pulse=seek*(6.3+b.w*2.2),v=pulse-Math.floor(pulse);
  peck=low*(.66+.34*ease(1-Math.abs(v-.48)*3.1));
  out.looking=rest*side*(1-peck)*(.38-1.34*ease((seek-.19)*10)+1.34*ease((f-.734)*13));
 }
 out.pitch+=rest*(b.poise*(1-peck)-(.18+.068*b.r)*peck);
 out.peck=rest*peck;
}
// Intentionally smooth through the moment of takeoff. The initial
// leg push precedes the first deep downstroke. Once clear, the wing
// beats become shallower and brief glides carry the flock over the roofs.
export function flightLine(out,b,age,idle=0){
 const t=age-b.lag,P=b.phase,q=b.k;
 out.size=b.size;
 out.x=b.x;out.y=t<0?b.floor:b.air;out.z=b.z;
 out.turn=b.heading;out.bank=0;out.pitch=0;
 out.peck=0;out.looking=0;out.flex=0;out.retract=0;out.beat=0;out.glide=0;
 out.thrust=0;out.split=0;out.shift=0;out.lift=0;
 out.fade=1;out.pitching=0;
 if(t<-.067){browse(out,b,idle,1,1);return out;}
 const rise=ease((t+.067)*7.54);
 // Hold the takeoff footprint, then join the shared flight line once
 // above the street. There is no snap back to the centre of a patch.
 if(t<.75&&(!b.high||rise<1)){
  const drift=1-ease(t/.75);
  if(t>=0)out.y+=(b.floor-b.air)*drift;
  browse(out,b,idle-(t+.067),1-rise,drift);
 }
 if(rise<1)out.y-=.021*Math.sin(rise*Math.PI)*(1-ease(t*24));
 out.pitch+=rise*.031*Math.sin((idle*(1.31+.37*b.r)+P)*1.43);
 out.flex=ease((t+.035)*7.8);
 out.retract=ease((t-.032)*3.75);
 const fly=Math.max(0,t);
 const freq=5.06+1.01*b.w;
 const beat=tau*(freq*fly+.361*(1-Math.exp(-7.35*fly)))+.471;
 const glide=ease((.5+.5*Math.sin(fly*2.663+P)-.61)*3.71)*ease((fly-1.33)*1.4);
 out.beat=beat;out.glide=glide;
 // Integrate acceleration to cruise speed. The birds at road level
 // fly up the open avenue. The ones on the hotel's canopy turn into
 // the cross street, passing above the cuttable lighting columns.
 const cruise=10.13+1.96*b.r;
 const acceleration=Math.exp(-3.21*fly);
 const track=cruise*(fly-(1-acceleration)*.267);
 const speed=cruise*(1-.85707*acceleration);
 const climb=(b.high?4.87:5.64)+1.09*q;
 const leap=climb*fly-1.087*(1-Math.exp(-2.8*fly));
 const taper=Math.max(0,fly-7);
 const lift=leap-climb*(taper-2.4*(1-Math.exp(-taper/2.4)));
 const sway=P+1.73*fly;
 const wave=Math.sin(sway),drift=Math.cos(sway);
 const turn=wave-b.swaySin;
 const bob=.0163*Math.sin(beat-.94)*(1-glide)*out.retract;
 let vx,vz;
 if(b.high){
  const r=5.45+2.03*b.r,spring=Math.exp(-track/r);
  const side=.135+.244*b.w;
  out.x+=track-r*(1-spring)+.315*turn;
  out.z+=r*(1-spring)+track*side;
  vx=speed*(1-spring)+.545*drift;
  vz=speed*(spring+side);
 }else{
  const fan=(q-.5)*.061;
  const arc=(13.76-b.x)*.756;
  const spring=Math.exp(-1.43*fly);
  out.x+=arc*(1-spring)+.591*turn+fan*track;
  // Bank over the water before reaching the radio tower. Integrating
  // the turn by distance keeps the nose tangent through the entire arc.
  const along=Math.max(0,track-46),r=22+4*b.r;
  const yaw=Math.min(1.21,along/r),coast=along-r*yaw;
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  out.x+=r*(1-cs)+sn*coast;
  out.z-=track-along+r*sn+cs*coast;
  vx=arc*1.43*spring+1.022*drift+(fan+sn)*speed;vz=-cs*speed;
 }
 out.y+=lift+bob;
 const bearing=Math.atan2(vx,vz);
 // Pick a turn direction once against the avenue. Wrapping against a
 // moving tangent can flip a bird facing away from its escape route.
 if(t<.14){
  const avenue=b.high?0:Math.PI;
  out.turn+=(wrap(avenue-out.turn)+wrap(bearing-avenue))*ease((t+.055)*5.21);
 }else out.turn=b.heading+wrap(bearing-b.heading);
 out.pitch+=ease(t*12)*(.33*Math.exp(-.452*fly)+.083+Math.cos(beat)*.043*(1-glide));
 out.bank=out.retract*(.149*wave+(b.high ? .42 : -.24)*Math.exp(-.91*fly));
 out.pitching=rise;
 if(!b.high)out.bank-=.434*ease((track-42)*.22)*(1-ease((track-70)*.18));
 out.fade=1-ease((fly-11)*.315);
 return out;
}
