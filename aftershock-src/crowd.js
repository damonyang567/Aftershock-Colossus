import {state as s} from './state.js';
import {driver,stride} from './games/gait.js';
import {people} from './shapes.js';
import {figure} from './figure.js';
import {send} from './send.js';
import {standby,aside} from './standby.js';
// Three traffic seats in Meridian or up to four occupied, open-top
// cars in Miami. An empty seat costs no pose or draw. Each driver
// follows the shell's exact display transform, even during a jump.
export const schema={full:'u32',row:'u32'};
export const pointerEvents='none';
export const local=true;
export const pipeline={topology:'triangle-strip'};
export const vertexCount=9560;
export const instances="crowd_full";
const seats=4;
const folk=Array.from({length:seats},(_,row)=>standby(
 spawn({crowd:{full:0,row},company:{out:0,plain:0,row},at:[aside,5,1,-4],size:[5,5,5]}),t=>t.company.out));
// How many rows of a glass a person has who is drawn in full. A phone's
// picture has half the rows of its glass.
const tall=pointer.touch?260:150;
const frames=new Float32Array(seats*stride),joints=new Float32Array(0);
export const buffers={pedestrianPlate:people,pedestrianFrames:joints};
const put=(o,k,v)=>{if(o[k]!==v)o[k]=v;};
// The person in row n of the frames stands here, and those behind the last
// of them nowhere.
function shows(n,x,y,z){
 const t=folk[n],lens=s.streetLens,a=lens.at,d=Math.hypot(x-a.x,y-a.y,z-a.z);
 const full=canvas.height*1.8>=tall*d*2*Math.tan(lens.camera*.5)?1:0;
 put(t.at,'x',x);put(t.at,'y',y);put(t.at,'z',z);
 put(t.crowd,'full',full);put(t.company,'plain',1-full);put(t.company,'out',1);
}
function ends(n){
 for(let i=n;i<folk.length;i++){
  put(folk[i].company,'out',0);put(folk[i].crowd,'full',0);
 }
}
export function step(t){
 if(t.crowd.row)return;
 s.pavementWalkers=0;
 if(!s.ready||s.syncing||(s.game!==2&&s.game!==102)||s.zombies||s.loading||s.entering){ends(0);return;}
 const wheels=s.finishes&&s.status?.road?.seats;
 if(!wheels?.length){ends(0);return;}
 const epoch=Math.max(0,s.resetTick||0);
 const start=s.status?.refugeAt??-1;
 const tick=s.playing&&Number.isFinite(s.streetTick)?s.streetTick:time.now*60;
 const now=Math.max(0,(tick-epoch)/60),alarm=start<0?-1:Math.max(0,(start-epoch)/60);
 let n=0;
 for(let i=0;i+2<wheels.length&&i<3*seats;i+=3){
  const slot=wheels[i],body=wheels[i+1],who=wheels[i+2],at=body*4;
  if(slot<0||16*slot+15>=s.finishes.length||who<0||who>2)continue;
  if(body&&!(s.bounds?.[at+3]>0))continue;
  driver(frames,n*stride,s.finishes,slot,body,who,now,alarm);
  if(body)shows(n,s.bounds[at],s.bounds[at+1],s.bounds[at+2]);
  else shows(n,s.finishes[slot*16],1,s.finishes[slot*16+1]);
  n++;
 }
 ends(n);
 if(!n)return;
 send(joints,frames,0,n*stride);
}
export const shader=figure({table:'pedestrianPlate',corners:9560,row:'crowd_row(k)',views:`fn fragment(c:VertexOutput)->vec4f{return streetLight(c);}
`});
