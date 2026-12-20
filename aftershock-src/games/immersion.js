import {wake} from '../solid/motion.js';
import {V} from '../solid/runs.js';

// A still waterline is a stable support. Once a piece is disturbed,
// gravity expires this one-step bearing and lift is evaluated again.
const waterSeat={stamp:0,loose:false};
// Use displaced solid volume for lift. The rotated waterline enclosing
// that volume determines how much is submerged, even on a tumbling plank.
// Forces are applied once per fixed step, including during room catch-up.
export function immerse(b,h,back,dir){
 if(b.part||b.hinge||b.bolts||b.onRail||b.sockets||b.fieldOwner!=null)return;
 const r=b.r;
 const half=Math.max(.075,Math.abs(r[1])*b.hx+Math.abs(r[4])*b.hy+Math.abs(r[7])*b.hz);
 const depth=h-b.y-(r[1]*b.ox+r[4]*b.oy+r[7]*b.oz)+half;
 if(depth<=0)return;
 const wet=Math.min(1,.5*depth/half);
 const ratio=Math.min(2.35,1000*b.cells*V/b.kg);
 const pulse=Math.max(0,1-Math.max(0,back)/34);
 const push=pulse*pulse*Math.min(1,Math.sqrt(1700/b.kg));
 if(b.sleep){
  if(push<.14&&(ratio*wet<1.015||b.grounded))return;
  wake(b);
 }
 const side=dir<2?(dir?-1:1)*Math.sign(b.x):0;
 const stream=side?2.28:dir===2?10.8:-6.2;
 const drag=Math.min(.104,(.026+.061*push)*Math.min(1.3,Math.sqrt(ratio)))*wet;
 b.vx+=(8.2*side*push-b.vx)*drag;
 b.vz+=(stream*push-b.vz)*drag;
 const tumble=1-drag*.8;
 b.wx*=tumble;b.wy*=tumble;b.wz*=tumble;
 // The leading edge lifts the upstream end, then leaves only hydrostatic
 // lift and drag. Settled floating pieces can sleep like grounded ones.
 const rise=push*wet*Math.max(0,1-back/10);
 b.wx+=stream*.0026*rise;b.wz-=side*.021*rise;
 const quiet=!push&&ratio>1&&ratio*wet>.94&&Math.abs(b.vy)<.32&&
  Math.abs(b.prevY-b.y)<.00069&&
   b.vx*b.vx+b.vz*b.vz<.0016&&b.wx*b.wx+b.wy*b.wy+b.wz*b.wz<.004;
 if(quiet){
  b.afloat=(b.afloat||0)+1;
  if(b.afloat>=24){
   b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;
   b.support=waterSeat;b.stamp=0;b.grounded=1;b.braces=null;b.sleep=true;b.afloat=0;return;
  }
 }else if(b.afloat)b.afloat=0;
 b.vy+=.1635*ratio*wet+rise*.19-(b.vy+.13)*Math.min(.19,(.091+.021*Math.abs(b.vy))*wet);
}
