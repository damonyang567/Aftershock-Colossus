import {roundMap} from './rounds.js';
// The casing and cuff travel with the wrist. Each finger has three
// independently moving links. Dimensions are metres, +Y is dorsal.
// Root X, root Y, root Z, phalanx lengths and neutral spread.
const fingers=[
 [-.037,.003,.086,.044,.025,.022,-.127],
 [-.012,.004,.091,.047,.029,.022,-.026],
 [ .013,.002,.088,.044,.027,.021,.054],
 [ .036,-.003,.079,.036,.022,.019,.189],
 [-.041,-.014,.021,.040,.033,.027,-.955]
];
export const links=fingers;
const clamp=x=>Math.max(0,Math.min(1,x));
function axis(r,j,x,y,z,yaw,tilt,roll){
 const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.cos(tilt),d=Math.sin(tilt),e=Math.sin(roll),f=Math.cos(roll);
 r[j]=x;r[j+1]=y;r[j+2]=z;
 r[j+4]=b*f-a*d*e;r[j+5]=c*e;r[j+6]=-a*f-b*d*e;
 r[j+8]=-b*e-a*d*f;r[j+9]=c*f;r[j+10]=a*e-b*d*f;
 r[j+12]=a*c;r[j+13]=d;r[j+14]=b*c;
}
const gain=[1,.94,.91,.81,1.21];
export const breadth=i=>gain[i];
function bend(r,grip,spread,brace){
 for(let i=0;i<5;i++){
  const t=fingers[i],thumb=i===4;
  let x=t[0],y=t[1],z=t[2],pitch=0;
  const flex=clamp(grip*(.8+i*.088)+.03*i);
  const base=t[6]*spread;
  for(let k=0;k<3;k++){
   const j=16*(1+3*i+k);
   let yaw,roll;
   if(thumb){
    pitch=k===0?-.48-.12*flex:pitch+.24-.13*flex;
    yaw=base*(1-.31*flex)+k*(.418+.283*flex);
    roll=.977+.12*k+.127*flex;
   }else{
    const curl=k===0?.44:k===1?1.17:.77;
    pitch+=(k===0?.186-.039*i-.24*brace:-.032)-flex*curl;
    yaw=base*(1-.46*flex);
    roll=t[6]*1.09;
   }
   axis(r,j,x,y,z,yaw,pitch,roll);
   const length=t[3+k];
   x+=length*r[j+12];y+=length*r[j+13];z+=length*r[j+14];
  }
 }
}
export class Grasp{
 constructor(){
  this.pose=new Float32Array(16*16+12);
  this.on=false;this.last=-1;this.snap=-1;this.close=.54;this.pull=0;this.rise=0;this.pressure=0;
  this.lookX=0;this.lookY=0;this.lagX=0;this.lagY=0;
 }
 update(s,lens,dt,now,ease,aspect){
  const enabled=!!(s.ready&&!s.zombies&&s.tool===9&&roundMap(s.game)&&!s.loading&&!s.syncing&&!s.playing&&!s.scout&&!s.onboard&&!s.driving&&
    !s.guiding&&!s.breaker&&!s.blockView&&!s.runaway&&!s.wing&&!s.airshow&&!s.oilRun&&!s.racing&&!s.entering&&!s.holdCity&&!s.cinema);
  if(!enabled){this.on=false;return false;}
  const q=this.pose;
  const look=lens.eye.look;
  const turn=Number.isFinite(look.turn)?look.turn:0,tilt=Number.isFinite(look.tilt)?look.tilt:0;
  const hand=s.status?.hands?.find(q=>q.owner===s.owner);
  const held=!!hand,hot=!!hand?.armed;
  const mass=held?clamp(Math.log2(1+(hand.payload||hand.kg)/320)*.282):0;
  const load=held?clamp(hand.age/49):0;
  const age=s.thrownAt!=null?now-s.thrownAt:10;
  const kick=age>=0&&age<.67?Math.sin(Math.min(1,age/.173)*Math.PI)*Math.exp(-age*5):0;
  const opening=age>=0&&age<.621?Math.exp(-age*5.1):0;
  if(!this.on||s.resetTick!==this.life||!Number.isFinite(this.lagX+this.lagY)){
   this.rise=0;this.lagX=this.lagY=this.pull=this.pressure=0;
   this.life=s.resetTick;this.lookX=turn;this.lookY=tilt;this.close=.49;
   this.snap=-8;this.armed=false;
  }
  if(this.armed!==hot&&hot)this.snap=now;
  this.armed=hot;this.on=true;
  const click=Math.max(0,now-this.snap);
  const latch=click<.35?Math.sin(click*42)*Math.exp(-click*9.5):0;
  dt=Number.isFinite(dt)?Math.min(.09,Math.max(.001,dt)):1/60;
  const smoothing=1-Math.exp(-dt*12);
  this.rise=Math.min(1,this.rise+dt*5.24);
  this.pull+=((s.carrying?held?.94:.61:0)-this.pull)*smoothing;
  this.pressure+=(load-this.pressure)*(1-Math.exp(-dt*11.45));
  const target=held?.14+.22*mass+.135*load:s.carrying?.06:.54;
  this.close+=(target-this.close)*(1-Math.exp(-dt*(s.carrying?15:10)));
  const f=Math.exp(-dt*13);
  this.lagX=this.lagX*f+.182*Math.max(-.067,Math.min(.067,turn-this.lookX));
  this.lagY=this.lagY*f+.173*Math.max(-.067,Math.min(.067,this.lookY-tilt));
  this.lookX=turn;this.lookY=tilt;
  const push=this.pull,braced=mass*push,coil=this.pressure;
  bend(q,clamp(this.close-.95*opening+.21*latch),1+.39*push+.73*opening-.2*coil,braced);
  const armLift=1-(1-this.rise)**2,breath=Math.sin(now*1.86);
  const bob=Number.isFinite(s.bob)?s.bob:0,walking=Math.min(1,s.walkSpeed/6||0);
  const step=Math.sin(bob)*walking,high=Math.abs(Math.cos(bob))*walking;
  const tremor=braced*(.43*Math.sin(56*now)+.57*Math.sin(41*now));
  const drop=(1-armLift)*.239;
  const x=.226+.019*push+.019*braced+ease*(this.lagX-.008*step-.042*kick+.0012*tremor);
  const y=-.206+.029*push-.019*braced+ease*(this.lagY+.006*high+.0023*breath-.0046*latch+.00103*tremor+.033*kick-drop);
  const z=.444+.056*push-.05*braced+ease*(.108*kick-.009*step-.012*latch);
  const ratio=Math.min(1,aspect*.627);
  const yaw=-.392+.153*push+.193*opening+ease*(this.lagX+.01*step);
  const up=.592-.097*push+.053*braced+ease*(this.lagY+.014*high+.115*kick-.087*latch);
  const roll=-.082+.181*push-.056*braced+ease*(-.044*step-.107*latch+.143*kick);
  axis(q,0,x*ratio,y,z,yaw,up,roll);
  q[3]=ratio;q[7]=ease;q[11]=braced;q[15]=armLift;
  const angle=-1.91+3.81*coil+.037*tremor+.114*latch;
  q[256]=Math.cos(angle);q[257]=Math.sin(angle);q[258]=coil;q[259]=+hot;
  q[260]=Math.tan((lens.camera||1.014)*.5)/.5555;
  q[261]=push;q[262]=opening;q[263]=braced;
  q[264]=Math.min(1,.43+.566*aspect);q[265]=latch;
  return true;
 }
}
