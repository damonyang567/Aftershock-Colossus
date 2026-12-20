// Last Ride Out 2, signal/reply.js. The two physical cabinets now
// replace the old street-to-street portal. Use their actual elevations.
import {powerPreview} from '../powerLights.js';
import {placement} from './placement.js';
import {buffers} from './powerGlow.js';
const stream=buffers.obPowerSprites;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const flash=t=>smooth(t/.075)*(1-smooth((t-.08)/.55));
const crown=1.86,finish=2.4;
let count=0,display,frame=-1,session,site;
function spark(x,y,z,size,hue,gain){
 if(gain<=.002||count>=stream.length/8)return;
 const i=count++*8;
 stream[i]=x;stream[i+1]=y;stream[i+2]=z;stream[i+3]=size;
 stream[i+4]=hue;stream[i+5]=gain;
}
function garland(w,x,y,z,links,reply,phone){
 const age=reply?w.time-reply.at:0,release=reply?smooth((age-reply.span+.34)/.34):0;
 const bulbs=phone?5:8,loop=phone?4:7;
 for(let j=0;j<links.length;j++){
  const a=links[j],e=a.p.body;
  if(e.dead||e.hp<=0||e.falling)continue;
  const h=e.y+1.43*a.scale-.62*release,beat=age-j*.19;
  for(let i=1;i<=bulbs;i++){
   const u=i/bulbs,k=reply?flash(beat-.18*u):0;
   const sag=Math.sin(Math.PI*u)*((j?.27:-.47)+.29*release);
   spark(x+(e.x-x)*u,y+(h-y)*u-sag,z+(e.z-z)*u,.36+.62*k,k,
    (1-release)*(reply?.5+.48*k:.23+.16*Math.cos(6*w.time-u*4)));
  }
  for(let i=0;i<loop;i++){
   const angle=i/loop*2*Math.PI+w.time*2.8,r=.34*a.scale+.12*release;
   spark(e.x+r*Math.sin(angle),h+.13*Math.sin(angle*2),e.z+r*Math.cos(angle),
    .48+.5*flash(beat),.12*flash(beat),(1-release)*(reply?.77:.36));
  }
  x=e.x;y=h;z=e.z;
 }
}
function braid(t,a,end,phone){
 const sy=a.y+2.018,dy=end.y+2.27-sy,dx=end.x-a.x,dz=end.z-a.z,d=Math.hypot(dx,dz);
 if(d<3||d>54)return;
 const steps=phone?35:63;
 for(let i=0;i<=steps;i++){
  const u=i/steps,at=t-.21-(crown-.21)*u;
  if(at<0)break;
  const answer=flash(t-finish-.97*u),k=Math.max(flash(at),answer);
  const lift=Math.sin(Math.PI*u),phase=10*u-t*1.7;
  const gain=Math.max(answer,(.53+.47*k)*smooth(at/.07)*(1-smooth((t-2.34-u*.83)/.93)));
  for(let side=-1;side<=1;side+=2){
   const width=lift*side*.44*Math.cos(phase);
   spark(a.x+u*dx+width*dz/d,sy+u*dy+lift*(.32+1.85*smooth(u/.58)+side*.38*Math.sin(phase)),
    a.z+u*dz-width*dx/d,.62+.25*u+1.12*k,Math.max(answer,smooth((u-.22)/.69)),gain);
  }
 }
 for(const delay of [finish,finish+.63]){
  const u=(t-delay)/1.04;
  if(u<=0||u>=1)continue;
  const gain=smooth(u/.13)*(1-smooth((u-.43)/.57)),r=1+.48*u;
  for(let i=-4;i<=4;i++){
   const angle=i*.216,width=1.096*r*Math.sin(angle);
   spark(end.x+width*dz/d,end.y+1.2+1.304*r*Math.cos(angle)+.78*u,end.z-width*dx/d,1.68,1,gain);
  }
 }
}
export function clearBraid(){
 if(placement(display))destroy(display);
 display=session=site=null;frame=-1;
}
export function drawBraid(nav,w,p,a,ready,age,lift){
 const on=!!w.powerOn;
 if(!ready&&(!on||!(age>=0&&age<4.1))||typeof me!=='undefined'&&me?.reduceMotion){
  if(session)clearBraid();
  return 0;
 }
 if(frame===w.frame&&session===nav&&site===a)return count;
 frame=w.frame;session=nav;site=a;
 const phone=typeof detail==='number'&&detail<.8;
 const prev=count;
 count=0;
 const si=Math.sin(a.yaw),co=Math.cos(a.yaw);
 const x=a.x-.095*co-.111*si,y=a.y+.311+lift,z=a.z+.095*si-.111*co;
 const reply=on&&nav.powerLights?.reply;
 const links=reply?reply.links:ready&&nav.solo?powerPreview(w,p,nav):null;
 if(links&&(reply||links.length>1))garland(w,x,y,z,links,reply,phone);
 if(on){
  if(age<.93){
   spark(x,y+.046,z,1.15,.08,.92*(1-smooth(age/.38)));
   for(let i=0;i<14;i++){
    const u=i/13,t=age-.21*u,r=.078*Math.sin(Math.PI*u),turn=u*8+age*4;
    spark(x+(a.x-x)*u+r*Math.cos(turn),y+(a.y+2.018-y)*u,z+(a.z-z)*u+r*Math.sin(turn),.41,.12,flash(t));
   }
  }
  if(nav.callSite&&nav.callSite.kind==='lastCall')braid(age,a,nav.callSite,phone);
 }
 if(!count){if(placement(display))destroy(display);display=null;stream.fill(0,0,prev*8);return 0;}
 if(prev>count)stream.fill(0,count*8,prev*8);
 if(!placement(display))display=spawn({at:[1,a.x,a.y,a.z],'outbreak/visual/powerGlow':true});
 gpu.writeBuffer(stream);
 return count;
}
