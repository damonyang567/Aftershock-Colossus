// The rain is part of a viewer's weather choice, like the position
// of their lens. It never creates a command on the demolition clock.
import {sequence} from '../solid/matter.js';
export const drops=24576, splashes=2048;
const capacity=448;
export const lightning=new Float32Array(capacity*8);
function arbor(aim,distance,seed,x,z){
 const random=sequence(seed);
 let count=0;
 const step=(a,b,r,w)=>{
  if(count===capacity)return;
  if(r){
   const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
   const d=length*(r<4?.38:.247);
   const m=a.map((v,k)=>(v+b[k])*.5+(random()-.5)*d*(k===1?.48:1.4));
   step(a,m,r-1,w);
   step(m,b,r-1,w);
  }else{
   const i=count++*8;
   lightning.set(a,i);lightning[i+3]=w*(.78+.45*random());
   lightning.set(b,i+4);lightning[i+7]=w;
  }
 };
 const dx=Math.sin(aim),dz=Math.cos(aim);
 const end=[x-distance*dx,1.5,z-distance*dz];
 const top=[end[0]+dz*19,235,end[2]-dx*19];
 step(top,end,7,1);
 for(let i=0;i<10;i++){
  const row=8*(42+Math.floor(random()*77));
  const a=Array.from(lightning.subarray(row,row+3));
  const spread=(random()>.5?1:-1)*(8+random()*31);
  const b=[a[0]+dz*spread,(.22+random()*.59)*a[1],a[2]-dx*spread];
  step(a,b,5,.14+random()*.28);
 }
 return count;
}
export class Storm{
 constructor(){this.time=0;this.sequence=0;this.level=0;this.film=0;this.age=100;this.next=0;this.wet=false;this.lit=0;}
 advance(s,dt,volume,levels,reduce=false){
  const on=!!s.storm;
  if(!on&&!this.wet&&!this.film&&!this.level)return false;
  if(on&&!this.wet){this.time=0;this.next=3.05;this.age=100;}
  this.wet=on;
  this.time+=dt;this.age+=dt;
  this.level+=((+on)-this.level)*(1-Math.exp(-dt*(on?1.24:1.96)));
  this.film+=((+on)-this.film)*(1-Math.exp(-dt*(on?.66:.28)));
  if(!on){if(this.level<.004)this.level=0;if(this.film<.004)this.film=0;}
  const view=s.streetLens,at=view?.at;
  if(at&&on&&this.time>=this.next){
   const seed=701+this.sequence++*1747,random=sequence(seed);
   const yaw=view.rotation.y,direction=yaw+(this.sequence===1?.167:(random()-.5)*1.07);
   const distance=208+random()*149;
   this.age=this.time-this.next;this.next+=8.71+random()*7.92;
   levels[8]=-Math.sin(direction);levels[9]=.292;levels[10]=-Math.cos(direction);
   this.lit=reduce?0:arbor(direction,distance,seed,at.x,at.z);
   if(this.lit)gpu.writeBuffer(lightning,0,8*this.lit);
   s.thunder={sequence:this.sequence,distance,pan:Math.sin(yaw-direction)};
  }
  const t=this.age;
  // One decaying pulse, with an optional gentler sound-only setting.
  const flash=on&&!reduce&&t<.86?(1-Math.exp(-t*63))*(.86*Math.exp(-t*9.8)+.38*Math.exp(-t*4.8)):0;
  levels[6]=this.level;levels[7]=this.film;
  levels[11]=flash;
  levels[12]=this.time;levels[13]=.176+.052*Math.sin(this.time*.75);
  levels[14]=t;levels[15]=t<.41&&on&&!reduce?this.lit:0;
  s.rainRows=(this.level>0?drops+splashes:0)+levels[15];
  s.rainRate=this.level;
  // Sample the same roof column that shades a drop. A step through
  // a doorway should damp the high hiss before the distant thunder.
  s.exposed=1;
  if(at){
   const north=at.z< -48,scale=north?2:2.6666667;
   const x=Math.floor(at.x*scale)+128,z=Math.floor(at.z*scale)+(north?352:128);
   if(x>=0&&x<256&&z>=0&&z<256){
    const base=4*(x+z*256+(north?65536:0));
    const y=Math.max(0,Math.floor(at.y*(north?2:4)));
    for(let i=y>>>5;i<4;i++){
     const mask=i===(y>>>5)?0xffffffff<<(y&31):0xffffffff;
     if(volume[base+i]&mask){s.exposed=.1;break;}
    }
   }
  }
  return true;
 }
}
