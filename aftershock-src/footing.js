// The point supporting the lower sphere of the player capsule belongs
// to a piece of steel, not to the street. Move it with the last two
// displayed poses, even when several video frames use one physics step.
const clamp=(v,k)=>Math.max(-k,Math.min(k,v));
export class Footing{
 constructor(){this.pose=new Float32Array(16);this.clear();}
 clear(){
  this.piece=null;this.id=0;this.epoch=-1;
  this.vx=this.vy=this.vz=this.airX=this.airZ=0;
  this.x=this.y=this.z=0;this.drop=false;
 }
 touch(s,poses,id,x,y,z){
  const b=s.parts.get(id),j=id*16;
  if(!b||!poses[j+15]){this.clear();return;}
  this.id=id;this.piece=b;this.epoch=s.resetTick;
  const v=s.deckVelocity,i=id*8;
  // The motion packet gives an affine field, not just the velocity
  // of the centre. The end of a tumbling slab moves faster.
  if(v&&i+6<v.length){
   const a=v[i+4],c=v[i+5],d=v[i+6];
   this.vx=clamp(v[i]+c*z-d*y,38);
   this.vy=clamp(v[i+1]+d*x-a*z,24);
   this.vz=clamp(v[i+2]+a*y-c*x,38);
  }else this.vx=this.vy=this.vz=0;
  this.airX=this.airZ=0;this.drop=false;
  for(let k=0;k<16;k++)this.pose[k]=poses[j+k];
 }
 release(){
  if(!this.id)return 0;
  this.id=0;this.piece=null;
  this.airX=this.vx;this.airZ=this.vz;
  return this.vy;
 }
 next(s,m,p,dt){
  const id=this.id,j=id*16,n=this.pose;
  if(!id)return false;
  this.drop=s.resetTick!==this.epoch||s.parts.get(id)!==this.piece||!m[j+15];
  if(this.drop)return false;
  const x=p.x-n[12],y=p.y+.238-n[13],z=p.z-n[14];
  const u=x*n[0]+y*n[1]+z*n[2],v=x*n[4]+y*n[5]+z*n[6],w=x*n[8]+y*n[9]+z*n[10];
  // Difference of the two transforms. A held or sleeping pose must
  // give exactly zero, including far from the grid origin.
  const a=this.x=(m[j]-n[0])*u+(m[j+4]-n[4])*v+(m[j+8]-n[8])*w+(m[j+12]-n[12]);
  const b=this.y=(m[j+1]-n[1])*u+(m[j+5]-n[5])*v+(m[j+9]-n[9])*w+(m[j+13]-n[13]);
  const c=this.z=(m[j+2]-n[2])*u+(m[j+6]-n[6])*v+(m[j+10]-n[10])*w+(m[j+14]-n[14]);
  // A roof can fall out from under the player or be blasted away.
  // A fresh body reusing the id, a replay cut or a large impulse
  // cannot transport a rider across an intervening building.
  const reach=Math.min(2.56,.29+(Math.hypot(this.vx,this.vy,this.vz)+6)*dt*1.76);
  this.drop=!(a*a+b*b+c*c<=reach*reach)||b<Math.min(0,this.vy)*dt*1.8-.118;
  return !this.drop;
 }
}
