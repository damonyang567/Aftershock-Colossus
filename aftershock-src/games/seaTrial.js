import {swell} from './groundSwell.js';
import {localLevel,localBack} from './tideTable.js';

function sea(x,z,age,t){
 const h=localLevel(x,z,age);
 return h> -1.16?h:-1.2+swell(x,z,t);
}
// Probe both gunwales as well as fore, aft and keel. Surface chop
// doesn't enter the helm directly. It first has to move the hull.
export function ride(b,dt,age,t){
 const x=-Math.sin(b.yaw),z=-Math.cos(b.yaw),u=b.x,v=b.z;
 const bow=sea(u+2.55*x,v+2.55*z,age,t);
 const aft=sea(u-1.41*x,v-1.41*z,age,t);
 const left=sea(u+z,v-x,age,t),right=sea(u-z,v+x,age,t);
 const h=sea(u,v,age,t),speed=Math.abs(b.speed)/23;
 const back=localBack(u,v,age);
 const target=Math.max(h-.09,.49*h+.22*bow+.155*aft+.0675*(left+right))+.056*speed;
 const pitch=Math.max(-.20,Math.min(.31,(bow-aft)*.236+.047*speed));
 const bank=Math.max(-.22,Math.min(.22,(right-left)*.415));
 b.roll=(b.roll||0)+(bank-(b.roll||0))*(1-Math.exp(-dt*6.8));
 b.shock=Math.max(0,(b.shock||0)-dt*3.7);
 // A run square into the bore carries the boat clear of the crest.
 // Derive the kick from actual rise and closing speed. Crossing with
 // the flow or already behind the front cannot relaunch a boat.
 const climb=(target-(b.surface??target))/Math.max(.001,dt);
 b.surface=target;
 if(!b.flying&&age>0&&back>=-.5&&back<4&&climb>4)b.lift=Math.max(b.lift||0,climb);
 if(b.lift&&back>=2.65&&!b.flying){
  const approach=-z*b.speed;
  if(approach>4&&back<8&&b.lift>5&&h>2){
   b.flying=true;b.heave=Math.min(6.25,1.9+.145*approach+.052*b.lift);
   b.y=Math.max(target,b.y);b.speed*=.88;
  }
  b.lift=0;
 }
 if(b.flying){
  b.y+=dt*(b.heave-5.6*dt);b.heave-=11.2*dt;
  if(b.heave<0&&b.y<=target){
   b.flying=false;
   b.shock=Math.min(1,-b.heave*.138);
   b.splash={x:u+.87*x,z:v+.87*z,h,p:1.42*b.shock};
   b.y=target-.12*b.shock;b.heave=1.47*b.shock;b.speed*=1-.09*b.shock;
  }
 }else{
  const offset=b.y-target,k=14,decay=Math.exp(-dt*k),delta=(b.heave||0)+k*offset;
  b.heave=(delta*(1-k*dt)-k*offset)*decay;
  b.y=Math.max(h-.17,target+(offset+delta*dt)*decay);
 }
 const ideal=b.flying?b.heave*.029:pitch-.054*b.shock;
 b.trim=(b.trim||0)+(ideal-(b.trim||0))*(1-Math.exp(-dt*8));
}
