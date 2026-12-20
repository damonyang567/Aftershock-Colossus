import {tracks} from './crewCapture.js';
// Four camera rows, sixteen rows of half-metre tile masks and two rows per
// boot for the ten room seats. Only the local camera consumes this.
export const lensWords=240;
const clamp=a=>Math.min(1,Math.max(0,a));
export function soleContact(out,s,eye,grid,surface){
 out[14]=0;out[15]=0;
 if(!s.company||!s.ready||s.syncing||s.playing||s.loading||!s.liveGuests||!eye)return 0;
 out.fill(0,16,80);
 let count=0,near=10,far=0;
 for(const guest of s.liveGuests){
  const q=guest?.suit,a=guest?.at,yaw=guest?.rotation?.y;
  if(!q||!q.linked||q.mine||q.mode!==s.game||q.mode===3||q.tier>1||
     q.weapon===12||q.weapon>14||q.downPose>.01||q.crouch>.84||q.grapple||!a||a.space!==1)continue;
  const x=a.x,y=a.y,z=a.z;
  const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,range=dx*dx+dy*dy+dz*dz;
  const crouch=clamp((q.crouch||0)/.76),pace=clamp(q.pace||0);
  if(!(range<100&&Math.abs(x)+Math.abs(y)+Math.abs(z)<2000&&Number.isFinite(yaw)))continue;
  if(dx*dx+dz*dz+(dy+1.566-.76*crouch)**2<.34)continue;
  const run=q.weapon===11;
  if(run&&q.kick>0)continue;
  const poseRow=(q.capture||0)*32;
  if(poseRow&&tracks[poseRow+7]>.02)continue;
  const lateral=Math.max(-1,Math.min(1,q.crossStep||0));
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  if(!Number.isFinite(lateral+crouch+pace))continue;
  for(let side=-1;side<=1&&count<20;side+=2){
   // Project only a load-bearing sole. Do not synthesize a second gait
   // in the shadow pass or leave a dark footprint after takeoff.
   const i=poseRow+(side<0?8:12);
   const arm=poseRow?tracks[i]:side*(.142+.056*crouch),leg=poseRow?tracks[i+2]:side*(.113-.043*crouch);
   const rock=poseRow?tracks[i+3]:0;
   const roll=Math.max(0,-.185*Math.sin(rock),.093*Math.sin(rock))-.097*(1-Math.cos(rock));
   const lift=poseRow?Math.max(0,tracks[i+1]-.098-Math.max(0,roll)):0;
   if(lift>=.042||Math.abs(rock)>.55)continue;
   const turn=yaw-.093*side-.097*lateral*(poseRow?tracks[poseRow+3]:0.),ax=Math.cos(turn),az=-Math.sin(turn);
   const centre=-.052+.19*rock;
   const px=x+cs*arm+sn*leg-az*centre,pz=z-sn*arm+cs*leg+ax*centre;
   if(y<=surface(s,px,y,pz)+.065)continue;
   // Only static solids immediately under the sole receive this pass.
   // A moving slab, open water or a different deck never substitutes.
   const hit=grid.ray(px,y+.047,pz,0,-1,0,.067,false);
   if(!hit||hit.ny<.94||!(Math.abs(hit.d-.047)<.014))continue;
   const h=y+.047-hit.d,row=80+8*count;
   out[row]=px;out[row+1]=h;out[row+2]=pz;
   out[row+3]=clamp((100-range)/50)*(1-lift/.042)*clamp((.014-Math.abs(hit.d-.047))/.008);
   out[row+4]=ax;out[row+5]=az;out[row+6]=3.58+4*Math.abs(rock);
   const distance=Math.sqrt((px-eye.x)**2+(h-eye.y)**2+(pz-eye.z)**2);
   near=Math.min(near,distance-.50);far=Math.max(far,distance+.50);
   const bit=1<<count++;
   // Intersect one row and one column on the GPU. A wrap can only
   // add an extra candidate, never assign a shadow to a different tile.
   const rx=.311*Math.abs(ax)+.484*Math.abs(az),rz=.311*Math.abs(az)+.484*Math.abs(ax);
   for(let i=Math.floor(2*(px-rx));i<=Math.floor(2*(px+rx));i++)out[16+(i&31)]|=bit;
   for(let j=Math.floor(2*(pz-rz));j<=Math.floor(2*(pz+rz));j++)out[48+(j&31)]|=bit;
  }
 }
 out[14]=near;out[15]=far;
 return count;
}
