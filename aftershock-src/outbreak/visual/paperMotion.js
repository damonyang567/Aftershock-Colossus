import {currentCourse} from '../course.js';
import {placement} from './placement.js';
// Desktop R6 Pinwheel Run. Every visible position comes from the live
// route and game clock. The animation consumes no gameplay random values.
const flight=.42,windowTime=2.45,encore=1.4;
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>1-(1-clamp(t/flight))**2;
const height=(t,r,a,b)=>mix(a,b,r)+.97+3.65*r*(1-r)+.079*Math.sin(7*t);
// Four parameter rows, 138 strip vertices and 132 affine transforms.
const rows=new Float32Array((4+138+132*3)*4);
export const paperBytes=new Uint8Array(rows.buffer);
function vertex(i,x,y,z,w){
 rows[i]=x;rows[i+1]=y;rows[i+2]=z;rows[i+3]=w;
}
function strips(from,p,y0,y1,t,scale,eye){
 const u=(p[1]-from[1])/6.4,v=(from[0]-p[0])/6.4;
 let j=16;
 for(let k=-1;k<=1;k++)for(let i=0;i<=22;i++){
  const s=i/22,age=t-s*.27,r=ease(age),f=t*8-s*7+k;
  const curl=clamp(1.5-2*t)*2.1*s*(1-s)*Math.cos(f+k);
  const offset=scale*(s*(k*.32+.16*Math.sin(f))+curl);
  const x=mix(from[0],p[0],r)+u*offset,z=mix(from[1],p[1],r)+v*offset;
  const y=height(age,r,y0,y1)-s*scale*(1.16-.11*Math.sin(2*f));
  const w=.045*scale*(1-.68*s)*clamp(Math.hypot(eye.x-x,eye.z-z)-.65);
  vertex(j,x-u*w,y-w*Math.sin(f),z-v*w,1);
  vertex(j+4,x+u*w,y+w*Math.sin(f),z+v*w,1);j+=8;
 }
}
function toss(from,to,y,t,win,eye){
 const life=win?encore:.64;
 if(t>=life)return 0;
 const count=win?132:47,fade=clamp((life-t)*3),origin=win?to:from;
 const dx=(to[0]-from[0])/6.4,dz=(to[1]-from[1])/6.4;
 const r=(.18+(win?8.6:3.1)*t)/(1+.68*t);
 for(let i=0;i<count;i++){
  const a=i*2.4;
  const side=Math.sin(a)*r*(.55+.53*(i%7)/6);
  const lead=t*(win?16-3.1*t:13-3*t)+Math.cos(a)*r*.59;
  const h=.98+(win?4.4:3.02)*t+(i*11%21)*.143*t-5.3*t*t;
  const x=origin[0]+dx*lead+dz*side,z=origin[1]+dz*lead-dx*side;
  const size=fade*clamp((Math.hypot(x-eye.x,z-eye.z)-.57)*.68)*(win?1:.77);
  const sx=.059*size,sy=(i%3?.135:.221)*size,sz=.06*size;
  // XYZ Euler order with a separate scale on each local axis.
  const ax=i+t*7,ay=a+t*(5+i%8),az=i*.8-t*6;
  const U=Math.cos(ax),V=Math.sin(ax),C=Math.cos(ay),D=Math.sin(ay),E=Math.cos(az),F=Math.sin(az);
  const j=568+12*i;
  vertex(j,C*E*sx,-C*F*sy,D*sz,x);
  vertex(j+4,(U*F+V*E*D)*sx,(U*E-V*F*D)*sy,-V*C*sz,y+Math.max(.16,h));
  vertex(j+8,(V*F-U*E*D)*sx,(V*E+U*F*D)*sy,U*C*sz,z);
 }
 return count;
}
export function paperPose(w,eye,lag=0,still=false){
 const run=currentCourse(w);
 if(!run||!eye)return null;
 const {leg,points}=run,i=Math.min(2,leg),a=points[i],b=points[i+1];
 const from=[a.x,a.z],p=[b.x,b.z],win=leg===3;
 const t=Math.max(0,(w.frame-run.at)*.05+lag);
 const y0=a.y,y1=b.y;
 const count=still?0:toss(from,p,win?y1:y0,t,win,eye);
 if(win){
  if(!count)return null;
  rows.fill(0,0,16);rows[7]=count;return rows;
 }
 const r=still?1:ease(t),x=mix(from[0],p[0],r),z=mix(from[1],p[1],r);
 const near=clamp((3-Math.hypot(p[0]-eye.x,p[1]-eye.z))/1.65);
 const scale=(1-.35*near)*clamp(t*13)*clamp((windowTime-t)*5+.25);
 vertex(0,x,height(t,r,y0,y1),z,.56*scale);
 vertex(4,still?0:.19*Math.sin(t*5),still?0:3.1*r+2.5*t,3.25*scale,count);
 vertex(8,p[0],y1+.13,p[1],1.02+.04*Math.sin(t*8));
 const c=t>windowTime-.55?0xff875a:leg===2?0xfff2c0:0x68ffdf;
 vertex(12,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,Math.max(1,Math.ceil(64*(1-t/windowTime))));
 if(still)rows.fill(0,16,568);
 else strips(from,p,y0,y1,t,scale,eye);
 return rows;
}
let paper=null,clock=0,frame=-1,stamp=-1;
export function clearPaper(){
 if(placement(paper))destroy(paper);
 paper=null;frame=stamp=-1;
}
export function showPaper(w,eye){
 if(!currentCourse(w)||!eye){if(paper)clearPaper();return;}
 const now=performance.now()*.001,still=typeof me!=='undefined'&&me?.reduceMotion;
 if(frame!==w.frame||stamp!==w.pinwheel.at){frame=w.frame;stamp=w.pinwheel.at;clock=now;}
 // Interpolate within one simulation step. Never animate a missed throw
 // into the next one, run ahead during a pause, or award anything here.
 const pose=paperPose(w,eye,Math.min(.049,Math.max(0,now-clock)),still);
 if(!pose){if(paper)clearPaper();return;}
 if(!placement(paper))paper=spawn({at:[1,0,0,0],'outbreak/visual/relayPaper':true,'outbreak/visual/relayLight':true});
 gpu.writeBuffer(paperBytes,0,(568+12*pose[7])*4);
}
