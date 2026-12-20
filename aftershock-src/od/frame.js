import {state as s} from '../state.js';
// What every part of the liner is drawn by, the rides with it. The
// city's stone asks it whether a page is aboard.
export const frame=new Float32Array(192);
// A ride is posed again the moment its driver's step moves it, so the
// craft and the eye that follows it are drawn from the same instant:
// never a frame behind the camera, which read as a jittering jet ski.
export function poseRide(r){
 if(s.game!==5||!frame[0]||!r)return;
 frame[4]=r.type==='jet'?10+r.index:r.type==='heli'?14:r.type==='car'?13:0;
 frame[5]=r.yaw||0;
 frame[6]=r.type==='jet'?-(r.roll||0):(r.pitch||0);
 frame[7]=r.type==='jet'?(r.pitch||0):(r.roll||0);
 frame[8]=r.x||0;frame[9]=r.y||0;frame[10]=r.z||0;
 frame[187]=Math.abs(r.speed||0)*3.6;
 gpu.writeBuffer(frame);
}
