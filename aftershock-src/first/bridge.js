// The red bent at Eighth has a bolted splice above the plinth. Check
// a wheel's side load independently of the tutorial's hit detector.
// The bearing can let go under a heavy broadside. A miss, a light
// scrape, or a strike beyond the neighbouring span cannot break it.
import {breakBent} from '../games/railway.js';
import {impulse,rhs} from '../solid/motion.js';
import {signals,signalY,signalZ} from './avenue.js';
// The two housings sit between vertical stiffeners. Draw them into the
// actual span stock so they tear loose with the web when a shoe fails.
export function warningLights(d,x){
 for(const center of signals){
  const u=center-x;
  if(u<0||u>10)continue;
  const y=signalY;
  d(u-.3625,y-.1875,1.5375,u+.3625,y+.1875,1.6625,29);
  d(u-.375,y-.20,1.6625,u+.375,y+.20,1.7125,23);
  d(u-.36,y-.1875,1.7125,u+.36,y+.1875,1.725,11);
  for(const offset of [-.175,.175]){
   const a=u+offset;
   d(a-.15,y+.1125,1.725,a+.15,y+.15,1.9875,29);
   d(a-.15,y-.0625,1.725,a-.1375,y+.1125,1.925,29);
   d(a+.1375,y-.0625,1.725,a+.15,y+.1125,1.925,29);
   for(let i=-5;i<5;i++){
    const h=.025*Math.sqrt(25-(i+.5)**2);
    d(a-h,y+i*.025,1.725,a+h,y+(i+1)*.025,1.8875,51);
   }
  }
 }
}
export function litSpans(s,line){
 if(line.phase!==1||line.down)return 0;
 let mask=0;
 for(let i=0;i<signals.length;i++){
  const x=signals[i],span=line.spans.find(p=>p.x<=x&&p.x+10>x);
  if(!span||span.failed||span.n.loose)continue;
  if(!span.n.stamp){mask|=3<<(i*2);continue;}
  for(let k=0;k<2;k++)if(s.field.at(x+(k?1:-1)*.175,signalY,signalZ-.125)?.owner===span.n)mask|=1<<(i*2+k);
 }
 return mask;
}
const pulse=.062,bolts=8,diameter=.014,shear=132e6;
const capacity=bolts*Math.PI*.25*diameter**2*shear*pulse;
export function testSplice(s,line,p){
 for(const car of line.cars){
  const b=car.body,h=b?.hit;
  if(!b?.onRail||!h||!Number.isFinite(h.other)||h.other<100||!Number.isFinite(h.x)||!h.pressure||!h.nz)continue;
  const share=1-Math.abs(h.x-p.x)/10;
  if(share<=0)continue;
  const load=Math.abs(h.nz)*h.pressure*share;
  if(load<=capacity*(p.left??1))continue;
  const post=breakBent(s,p);
  if(!post)return;
  // Exchange side momentum at the shoe. Cap it at the impulse that
  // brings the two points to the same velocity, even on a corner hit.
  const x=Math.max(b.x-4.53,Math.min(b.x+4.53,p.x));
  const ax=x-b.x,ay=8.255-b.y,az=-29.125-b.z;
  const bx=p.x-post.x,by=6.5-post.y,bz=-29.125-post.z;
  const slip=b.vz+b.wx*ay-b.wy*ax-(post.vz+post.wx*by-post.wy*bx);
  const inv=rhs(b,ax,ay,az,0,0,1)+rhs(post,bx,by,bz,0,0,1);
  const j=Math.max(-load,Math.min(load,slip/Math.max(.000001,inv)));
  impulse(b,ax,ay,az,0,0,-j);
  impulse(post,bx,by,bz,0,0,j);
  s.emit(32,p.x,6.5,-29.125,1.4,11,0,-2,j*post.inv);
  return;
 }
}
