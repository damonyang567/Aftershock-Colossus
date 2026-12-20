// A slow solver can return several physics ticks together. Follow the
// confirmed motion between them, without predicting a future collision
// or sending any display state back into the simulation. Each display
// transform must still be a true rigid map, even a long way from zero.
export function between(out,bounds,a,b,next,changed,t,stop){
 const size=Math.min(stop,a.length,b.length);
 for(let j=16;j<size;j+=16){
  const i=j>>2;
  if(changed[j>>4]||a[j+15]<.5||b[j+15]<.5)continue;
  const x=next[i],y=next[i+1],z=next[i+2];
  // The diagonal and skew part of R1 * transpose(R0) give its
  // relative quaternion. Use the shortest arc through the two poses.
  const X=a[j],Y=a[j+1],Z=a[j+2],U=a[j+4],V=a[j+5],W=a[j+6],D=a[j+8],E=a[j+9],F=a[j+10];
  const l=b[j],m=b[j+1],n=b[j+2],u=b[j+4],v=b[j+5],w=b[j+6],d=b[j+8],e=b[j+9],f=b[j+10];
  const trace=1+X*l+Y*m+Z*n+U*u+V*v+W*w+D*d+E*e+F*f;
  // There is no unambiguous short movement for a near half turn.
  if(trace<.02)continue;
  const q=Math.sqrt(trace);
  let r=(n*Y+w*V+f*E-m*Z-v*W-e*F)*t/q;
  let s=(l*Z+u*W+d*F-n*X-w*U-f*D)*t/q;
  let h=(m*X+v*U+e*D-l*Y-u*V-d*E)*t/q;
  const k=2*(1-t)+t*q;
  const inv=2/(r*r+s*s+h*h+k*k);
  const xx=1-inv*(s*s+h*h),xy=inv*(r*s-h*k),xz=inv*(r*h+s*k);
  const yx=inv*(r*s+h*k),yy=1-inv*(r*r+h*h),yz=inv*(s*h-r*k);
  const zx=inv*(r*h-s*k),zy=inv*(s*h+r*k),zz=1-inv*(r*r+s*s);
  // The centre of mass travels on the chord. Rotating a translated
  // world origin instead would swing distant floors through a wall.
  const px=x-b[j+12],py=y-b[j+13],pz=z-b[j+14];
  const L=l*px+m*py+n*pz,M=u*px+v*py+w*pz,N=d*px+e*py+f*pz;
  const ax=a[j+12]+X*L+U*M+D*N,ay=a[j+13]+Y*L+V*M+E*N,az=a[j+14]+Z*L+W*M+F*N;
  if((ax-x)**2+(ay-y)**2+(az-z)**2>64)continue;
  const cx=ax+t*(x-ax),cy=ay+t*(y-ay),cz=az+t*(z-az);
  bounds[i]=cx;bounds[i+1]=cy;bounds[i+2]=cz;
  out[j]=xx*X+xy*Y+xz*Z;out[j+1]=yx*X+yy*Y+yz*Z;out[j+2]=zx*X+zy*Y+zz*Z;
  out[j+4]=xx*U+xy*V+xz*W;out[j+5]=yx*U+yy*V+yz*W;out[j+6]=zx*U+zy*V+zz*W;
  out[j+8]=xx*D+xy*E+xz*F;out[j+9]=yx*D+yy*E+yz*F;out[j+10]=zx*D+zy*E+zz*F;
  out[j+12]=cx-out[j]*L-out[j+4]*M-out[j+8]*N;
  out[j+13]=cy-out[j+1]*L-out[j+5]*M-out[j+9]*N;
  out[j+14]=cz-out[j+2]*L-out[j+6]*M-out[j+10]*N;
 }
}
// Retain a fragment's material, size and identity. A split, compaction
// or new occupant of the same slot always starts at its own location.
export function grains(out,a,b,t,size,slots=null,wide=false){
 const end=Math.min(a.length,b.length,size);
 if(wide===2){
  if(slots){
   for(let j=0;j<slots.length;j++){
    const i=slots[j]*3;
    if(i<end)metroGrain(out,a,b,t,i);
   }
  }else for(let i=0;i<end;i+=3)metroGrain(out,a,b,t,i);
  return;
 }
 if(wide){
  if(slots){
   for(let j=0;j<slots.length;j++){
    const i=slots[j]*3;
    if(i<end)wideGrain(out,a,b,t,i);
   }
  }else for(let i=0;i<end;i+=3)wideGrain(out,a,b,t,i);
  return;
 }
 if(slots){
  for(let j=0;j<slots.length;j++){
   const i=slots[j]*3;
   if(i<end)grain(out,a,b,t,i);
  }
 }else for(let i=0;i<end;i+=3)grain(out,a,b,t,i);
}
// Each component is repacked into an integer field. Above half a
// unit, truncating after the offset is exact over this bounded range.
// Preserve Math.round for wrapped negative spin and the representable
// value just below .5, which would otherwise round up when adding .5.
function rounded(v){return v>=.5?(v+.5)|0:Math.round(v);}
function grain(out,a,b,t,i){
 const u=a[i],v=b[i],l=a[i+1],m=b[i+1];
 if(u===v&&l===m)return;
 const f=a[i+2];
 if(((f^b[i+2])&2147483647)||((l^m)&16711680))return;
 const x=u&65535,z=u>>>16,y=l&65535;
 const dx=(v&65535)-x,dz=(v>>>16)-z,dy=(m&65535)-y;
 if(dx*dx+dy*dy+dz*dz>4194304)return;
 const r=l>>>24,diff=(((m>>>24)-r+128)&255)-128;
 out[i]=rounded(x+dx*t)|(rounded(z+dz*t)<<16);
 out[i+1]=rounded(y+dy*t)|(m&16711680)|(rounded(r+diff*t)<<24);
 if(!(f>>>31))out[i+2]&=2147483647;
}
// In a 512 m district the top two bits of the material byte contain
// the low X and Z bits. Interpolate in the original 1/256 m units so
// crossing an odd coordinate never masquerades as a material change.
function wideGrain(out,a,b,t,i){
 const u=a[i],v=b[i],l=a[i+1],m=b[i+1];
 if(u===v&&l===m)return;
 const f=a[i+2];
 if(((f^b[i+2])&0x7fffffff)||((l^m)&0x3f0000))return;
 const x=(u&65535)*2+((l>>>22)&1),z=(u>>>16)*2+((l>>>23)&1),y=l&65535;
 const dx=(v&65535)*2+((m>>>22)&1)-x,dz=(v>>>16)*2+((m>>>23)&1)-z,dy=(m&65535)-y;
 if(dx*dx+dy*dy+dz*dz>4194304)return;
 const r=l>>>24,diff=(((m>>>24)-r+128)&255)-128;
 const X=rounded(x+dx*t),Z=rounded(z+dz*t);
 out[i]=(X>>>1)|((Z>>>1)<<16);
 out[i+1]=rounded(y+dy*t)|(m&0x3f0000)|((X&1)<<22)|((Z&1)<<23)|(rounded(r+diff*t)<<24);
 if(!(f>>>31))out[i+2]&=0x7fffffff;
}
// Both low bits are position data. Neither a move between cells nor
// crossing an address boundary changes the identity of a flying chip.
function metroGrain(out,a,b,t,i){
 const u=a[i],v=b[i],l=a[i+1],m=b[i+1],f=a[i+2],g=b[i+2];
 if(u===v&&l===m&&f===g)return;
 if(((f^g)&0x3ffeffff)||((l^m)&0x3f0000))return;
 const x=(u&65535)*4+((l>>>22)&1)+((f>>>15)&2);
 const z=(u>>>16)*4+((l>>>23)&1)+((f>>>29)&2),y=l&65535;
 const dx=(v&65535)*4+((m>>>22)&1)+((g>>>15)&2)-x;
 const dz=(v>>>16)*4+((m>>>23)&1)+((g>>>29)&2)-z,dy=(m&65535)-y;
 if(dx*dx+dy*dy+dz*dz>4194304)return;
 const r=l>>>24,diff=(((m>>>24)-r+128)&255)-128;
 const X=rounded(x+dx*t),Z=rounded(z+dz*t);
 out[i]=(X>>>2)|((Z>>>2)<<16);
 out[i+1]=rounded(y+dy*t)|(m&0x3f0000)|((X&1)<<22)|((Z&1)<<23)|(rounded(r+diff*t)<<24);
 out[i+2]=(g&0x3ffeffff)|((X&2)<<15)|((Z&2)<<29)|(f&g&0x80000000);
}
// Keep the previous pose until the display consuming it has drawn.
// A retired id invalidates its slot at the change. Count and stamp
// at index zero also guard a reset to a much smaller district.
export function keepPoses(poses,stamp,count,mask,stride,out=poses){
 const slot=(2+(stamp&3))*stride,at=out===poses?slot:0;
 if(out===poses)poses.copyWithin(slot,0,count*16);
 else out.set(poses.subarray(0,count*16));
 for(let i=1;i<count;i++)if(mask[i])out[at+i*16+15]=0;
 out[at]=count;out[at+1]=stamp;
 return slot;
}
export function copyGrains(out,src,slots,count){
 if(!slots){out.set(count===src.length?src:src.subarray(0,count));return;}
 for(let j=0;j<slots.length;j++){
  const i=slots[j]*3;
  out[i]=src[i];out[i+1]=src[i+1];out[i+2]=src[i+2];
 }
}
export class Exposure{
 constructor(cap,stream=null){
  this.mask=new Uint8Array(cap);this.cut=new Uint8Array(cap);
  this.poses=new Float32Array(cap*16);this.centres=new Float32Array(cap*4);
  this.stream=stream;this.dust=stream?.dust;this.wide=false;
  this.period=0;this.span=0;this.seconds=0;this.since=0;this.moving=false;
  this.limit=0;this.count=0;
 }
 // A faster display can show the in-between frames. Normal single
 // tick operation costs no extra copy or interpolation.
 schedule(a,b,poses,grit,dt,hard,slots=null){
  const ticks=b.stats.tick-(a?.stats.tick||0);
  const direct=hard||!a||b.boot||!b.busy||ticks<1||ticks>8||a.resetTick!==b.resetTick;
  // In a collapse eight solved steps can arrive much farther apart
  // than eight display frames. Measure their arrival period and use
  // the whole interval for motion, always between confirmed poses.
  const late=!direct&&b.stats.behind>5&&(ticks>=2||b.preview);
  const observed=Math.min(.32,this.since);
  this.period=late?(this.period ? .64*this.period+.36*observed:observed):0;
  this.span=direct?0:Math.min(late ? .32:.108,Math.max(ticks/60,this.period));
  this.since=0;this.seconds=0;
  this.moving=this.span>dt+.0002;
  if(!this.moving)return;
  this.limit=a.transforms.length;
  this.count=a.gravel?.length||0;
  this.poses.set(poses.subarray(0,this.limit));
  if(this.count)copyGrains(this.dust,grit,slots,this.count);
  this.cut.set(this.mask);
 }
 draw(dt,poses,grit,goal,slots=null,onlyGrains=false){
  this.seconds+=dt;
  const t=this.span>0?Math.min(1,this.seconds/this.span):1;
  this.moving=t<.999;
  const b=goal.bounds;
  if(!this.moving)return b;
  if(!onlyGrains){
   this.centres.set(b);
   between(poses,this.centres,this.poses,goal.transforms,b,this.cut,t,this.limit);
  }
  if(goal.gravel&&this.count){
   // paint has already copied this endpoint into the display buffer.
   if(!this.wide&&!slots&&grit===this.stream.grit&&goal.gravel.length>=12288){
    this.stream.mix(Math.min(this.count,goal.gravel.length)/3,t);
   }else grains(grit,this.dust,goal.gravel,t,this.count,slots,this.wide);
  }
  return onlyGrains?b:this.centres.subarray(0,b.length);
 }
}

// Full pictures and intermediate poses arrive on different schedules.
// A full picture may be eight ticks newer than the last picture, but
// just one tick newer than the pose on screen. Continue the same motion
// clock through both kinds of update. Never cross a cut or an input.
export class BodyExposure extends Exposure{
 constructor(cap){
  super(cap);this.separate=false;this.left=0;this.speed=0;
 }
 follow(a,b,poses,mask,dt,hard){
  const ticks=b.stats.tick-(a?.stats.tick||0);
  const snap=hard||!a||b.boot||!b.busy||ticks<1||ticks>8||a.resetTick!==b.resetTick;
  // A large moving structure needs continuous motion even when the
  // solver catches up between bursts. Keep its clock through quiet
  // delivery gaps, leaving direct input and all cuts instantaneous.
  const lagged=!snap&&(b.stats.behind>5||b.stats.awake>32||this.period>0&&b.stats.awake>4);
  this.separate=!!b.preview||lagged;
  this.moving=false;
  if(!this.separate||snap){this.since=this.period=this.left=this.speed=0;return;}
  // Estimate the time per completed step, not per message. A single
  // long frame can't turn the following sequence into slow motion.
  const observed=Math.min(.24,Math.max(1/60,this.since/ticks));
  this.period=lagged?(this.period ? .68*this.period+.32*observed:observed):0;
  this.span=ticks/60;
  this.since=this.seconds=0;
  this.moving=lagged||this.span>dt+.0002;
  this.distance=this.left=(lagged?this.left:0)+ticks;
  if(!lagged)this.speed=0;
  if(!this.moving)return;
  this.limit=a.transforms.length;
  this.poses.set(poses.subarray(0,this.limit));
  this.cut.set(mask);
 }
 peek(dt){
  // Evaluate an additional display without committing time to the
  // common clock or copying a second set of body positions.
  const seconds=this.seconds,left=this.left,speed=this.speed;
  const t=this.advance(dt);
  this.seconds=seconds;this.left=left;this.speed=speed;
  return t;
 }
 advance(dt){
  this.seconds+=dt;
  let t=this.seconds/this.span;
  // Track progress in solved ticks. Velocity carries across packet
  // boundaries while the pose stays between two verified states.
  if(this.period){
   const v=1/this.period;
   const wanted=v*Math.max(.65,Math.min(2.5,.635+.226*this.left));
   const rate=this.speed?this.speed+(wanted-this.speed)*(1-Math.exp(-dt*(wanted<this.speed?20:14))):wanted;
   this.speed=rate;
   const ease=Math.min(1.64,.615+this.period*5.45),take=rate*dt;
   const run=Math.max(0,this.left-ease);
   if(take<=run)this.left-=take;
   else this.left=Math.min(ease,this.left)*Math.exp(-(take-run)/ease);
   if(this.left<.004||this.seconds>.76)this.left=0;
   t=1-this.left/this.distance;
  }
  return t;
 }
 render(dt,poses,goal){
  const t=this.advance(dt);
  const b=goal.bounds;
  if(t>=.999){this.moving=false;this.left=0;return b;}
  this.centres.set(b);
  between(poses,this.centres,this.poses,goal.transforms,b,this.cut,t,this.limit);
  return this.centres.subarray(0,b.length);
 }
}

// An interpolated display may still differ from its source packet.
// Carry those slots until we land on a confirmed pose. A discontinuity
// or a large edit always publishes the complete snapshot.
export class GrainChanges{
 constructor(table){
  this.table=table;
  this.rows=new Uint16Array(8192);this.count=0;this.full=true;
  this.seen=new Uint8Array(65536);this.stamp=1;
 }
 include(a,b){
  if(this.full||a===b||a&&a.gravel===b.gravel)return;
  const next=a&&a.serial+1===b.serial?b:a&&a.serial===b.serial+1?a:null;
  const ids=next?.gravelSlots||next?.gravelEdit;
  if(!ids||!a.gravel||!b.gravel){this.full=true;return;}
  if(a.gravel.length!==b.gravel.length){
   // Forward journals also name every newly appended row. A rewind
   // across a smaller image needs its preserved tail as a whole.
   if(next!==b||!next.gravelEdit||a.gravel.length>b.gravel.length){this.full=true;return;}
  }
  // Undo and redo swap only values. Both directions retain the exact
  // row addresses, even when a grain lands between pictures.
  const stride=next.gravelSlots?1:4,start=stride===1?0:1;
  const n=b.gravel.length,rows=this.rows,seen=this.seen,stamp=this.stamp;
  if(ids.length-start>stride*rows.length){this.full=true;return;}
  let count=this.count;
  for(let i=start;i<ids.length;i+=stride){
   const slot=ids[i];
   if(slot*3>=n){this.full=true;return;}
   if(seen[slot]===stamp)continue;
   if(count===rows.length){this.full=true;return;}
   seen[slot]=stamp;rows[count++]=slot;
  }
  this.count=count;
 }
 get slots(){
  if(this.full)return null;
  if(this.range?.length!==this.count)this.range=this.rows.subarray(0,this.count);
  return this.range;
 }
 // The display has these slots. 'live': it is on the way to 'source'.
 shown(live,source,next){
  if(live)return;
  this.count=0;this.full=false;
  if(++this.stamp>255){this.stamp=1;this.seen.fill(0);}
  if(next)this.include(source,next);
 }
}
