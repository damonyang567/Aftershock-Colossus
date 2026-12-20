// Persist only a compressive reaction at a point which is still in
// contact with the same two pieces. A solver started from zero on
// every tick propagates weight only a few layers into a tall pile.
function closest(c){
 const a=c.a,b=c.other,{at:old,n:len}=a.warm;
 let start=a.warmHead;
 while(start<len&&old[start].used)start++;
 a.warmHead=start;
 if(start>=len)return null;
 const ax=c.ax,ay=c.ay,az=c.az,nx=c.nx,ny=c.ny,nz=c.nz;
 let best=null,dist=.0625;
 if(b){
  for(let i=start;i<len;i++){
   const p=old[i];
   if(p.used)continue;
   if(p.a===a){
    if(p.other!==b)continue;
    if(nx*p.nx+ny*p.ny+nz*p.nz<.96)continue;
    const x=p.ax-ax,y=p.ay-ay,z=p.az-az;
    const gap=x*x+y*y+z*z;
    if(gap<dist){best=p;dist=gap;}
   }else{
    if(p.a!==b||p.other!==a)continue;
    if(nx*p.nx+ny*p.ny+nz*p.nz>-.96)continue;
    const x=p.bx-ax,y=p.by-ay,z=p.bz-az;
    const gap=x*x+y*y+z*z;
    if(gap<dist){best=p;dist=gap;}
   }
  }
 }else{
  const owner=c.owner;
  for(let i=start;i<len;i++){
   const p=old[i];
   if(p.used||p.a!==a||p.other!==null||p.owner!==owner)continue;
   if(nx*p.nx+ny*p.ny+nz*p.nz<.96)continue;
   const x=p.ax-ax,y=p.ay-ay,z=p.az-az;
   const gap=x*x+y*y+z*z;
   if(gap<dist){best=p;dist=gap;}
  }
 }
 return best;
}
export function prime(m,impulse){
 const list=m.contacts;
 for(let i=0;i<list.length;i++){
  const c=list[i],a=c.a,b=c.b;
  if(!a.warm.n||c.impact>1.54||!a.parts&&(!b||!b.parts))continue;
  const p=closest(c);if(!p)continue;
  p.used=true;
  const f=p.a===a?1:-1;
  const scale=Math.min(.91,c.cap/p.normal,5.3*c.inv/p.normal);
  const u=f*p.tx,v=f*p.ty,w=f*p.tz;
  const d=u*c.nx+v*c.ny+w*c.nz;
  c.normal=p.normal*scale;
  c.tx=(u-d*c.nx)*scale;c.ty=(v-d*c.ny)*scale;c.tz=(w-d*c.nz)*scale;
  const x=c.nx*c.normal+c.tx,y=c.ny*c.normal+c.ty,z=c.nz*c.normal+c.tz;
  impulse(a,c.ax,c.ay,c.az,x,y,z);
  if(b)impulse(b,c.bx,c.by,c.bz,-x,-y,-z);
 }
 for(let i=0,{all}=m;i<all.length;i++){const a=all[i];if(a.warm.n){a.warm.clear();a.warmHead=0;}}
}
export function storeReaction(c){
 if(c.impact>1.61||!c.a.parts&&!c.b?.parts)return;
 c.a.warm.push(c);
 if(c.b)c.b.warm.push(c);
}
