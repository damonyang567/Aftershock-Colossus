import {environment} from './conditions.js';
// Crushing at a contact and the fall of loose aggregate are distinct
// from the earlier fracture of a floor. Accumulate the irreversible
// work at its actual location, weighted by the two materials. Store a
// compact spatial distribution for the air simulation on the client.

export class Abrasion{
 constructor(){
  this.slots=null;this.rows=null;this.n=0;this.shift=0;
 }
 // Each row starts with its cell key, then seven weighted sums. A zero
 // slot is empty. Only grow the table when a busy collapse needs it.
 grow(){
  const old=this.rows,size=old?this.slots.length*2:128;
  const slots=this.slots=new Uint32Array(size);
  const rows=this.rows=new Float64Array(size*4);
  this.shift=Math.clz32(size-1);
  if(!old)return;
  rows.set(old);
  for(let p=0;p<this.n*8;p+=8){
   let i=Math.imul(rows[p],0x9e3779b1)>>>this.shift;
   while(slots[i])i=(i+1)&(size-1);
   slots[i]=p+1;
  }
 }
 add(x,y,z,cost,speed,vx,vz){
  if(!(cost>=34&&speed>=1.91&&y>=-.23))return;
  // Gentle contacts carry a load without grinding the two surfaces.
  const gain=1-3.61/(speed*speed),dose=cost*gain*gain;
  const key=Math.floor(x*.4)+1024*(Math.floor(z*.4)+1024*Math.floor(y*.4));
  if(!this.rows||this.n*8===this.rows.length)this.grow();
  const slots=this.slots,rows=this.rows,mask=slots.length-1;
  let i=Math.imul(key,0x9e3779b1)>>>this.shift,p=slots[i];
  while(p&&rows[p-1]!==key){i=(i+1)&mask;p=slots[i];}
  if(!p){
   p=slots[i]=this.n*8+1;rows[p-1]=key;this.n++;
  }
  rows[p]+=dose;rows[p+1]+=dose*x;rows[p+2]+=dose*y;rows[p+3]+=dose*z;
  rows[p+4]+=dose*speed;rows[p+5]+=dose*vx;rows[p+6]+=dose*vz;
 }
 crush(c,work){
  const a=c.a,b=c.other,fines=environment.book.fines;
  const u=fines[a.mat]||0,v=fines[b?b.mat:c.mat]||0;
  const amount=work*(.78*Math.max(u,v)+.22*Math.min(u,v));
  if(amount<34)return;
  const x=a.x+c.ax,y=a.y+c.ay,z=a.z+c.az;
  const upper=b&&c.ny<-.31?b:a;
  const dx=upper===a?c.ax:x-b.x,dy=upper===a?c.ay:y-b.y,dz=upper===a?c.az:z-b.z;
  let vx=upper.vx+upper.wy*dz-upper.wz*dy;
  let vz=upper.vz+upper.wx*dy-upper.wy*dx;
  // Contact velocities are already friction-braked. Recover the direction
  // of the arrested slip from the impulse on the upper surface, even
  // when it stopped dead. Redirect the same dose of suspended material.
  if(c.normal>0){
   const slip=(upper===a?-.5:.5)*c.impact/c.normal;
   vx+=slip*(c.tx??0);vz+=slip*(c.tz??0);
  }
  this.add(x,y,z,amount,c.impact,vx,vz);
 }
 strike(p,floor){
  const amount=environment.book.fines[p.m];
  if(!amount)return;
  // Normal kinetic energy lost with the 0.21 restitution of the bed.
  const work=.5*(1-.21*.21)*p.kg*p.vy*p.vy*amount;
  this.add(p.x,floor,p.z,work,-p.vy,p.vx,p.vz);
 }
 flush(effects){
  if(!this.n)return;
  // Dense rows keep first-contact order regardless of hash collisions.
  const rows=this.rows,end=this.n*8;
  let n=0;
  for(let p=1;p<end;p+=8)if(rows[p]>425)n++;
  if(n){
   const dust=new Float32Array(n*7);let i=0;
   for(let p=1;p<end;p+=8){
    const amount=rows[p];if(amount<=425)continue;
    dust[i++]=amount;
    const inv=1/amount;
    for(let j=1;j<7;j++)dust[i++]=rows[p+j]*inv;
   }
   effects.push({k:24,dust});
  }
  rows.fill(0,0,end);this.slots.fill(0);this.n=0;
 }
}
