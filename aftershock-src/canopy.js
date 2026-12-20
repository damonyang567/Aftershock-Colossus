import {fitDraw as fit} from './drawBounds.js';
import {S} from './solid/runs.js';
// Boxes of the foliage arena's rows, 256 at a time.
// A tree in another block should cost no wind or blade evaluation for
// a camera which cannot see it. Moving branches follow the poses that
// are actually on the screen, even during replay or a second collapse.
export const group=256;
export class Canopy{
 constructor(most){
  this.rows=[];this.count=0;this.arena=null;this.torn=null;
  this.mark=(lo,hi)=>{
   for(let i=Math.floor(lo/group);i*group<hi;i++)this.rows[i].dirty=true;
  };
  for(let k=0;k<most;k+=group)this.rows.push({dirty:true,moving:[],changed:true});
 }
 // The camera needs these changes before the arena retires its
 // modified pages. A new listener can attach to a populated city.
 watchBounds(notify){
  if(this.notify===notify)return;
  this.notify=notify;
  if(notify&&this.arena)notify(this.arena,true);
 }
 update(arena){
  if(this.arena===arena&&!arena.dirty)return;
  if(this.notify)this.notify(arena,this.arena!==arena);
  const n=arena.count;
  if(this.arena!==arena){this.arena=arena;this.mark(0,n);}
  else{
   arena.changes(this.mark);
   if(n!==this.count&&n%group)this.mark(n-1,n);
  }
  this.count=n;
  for(let k=0;k*group<n;k++){
   const r=this.rows[k];if(!r.dirty)continue;
   this.tear(r);
   r.dirty=false;r.changed=true;r.moving.length=0;
   let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
   const end=Math.min(n,(k+1)*group);
   let last=-1,lanes=0;
   arena.each(k*group,end,(i,src,at)=>{
    const word=src[at+3];if(!word)return;
    // The palm tag is the first rule in shootCount, including on
    // detached ribs. A single other plant requires the ordinary draw.
    if(lanes!==10)lanes=(word&0x60000080)===0x60000080?3:10;
    const id=(word>>8)&8191;
    if(id){
     if(id!==last)r.moving.push(4*id);
     last=id;return;
    }
    const b=src[at+1],a=src[at],c=src[at+2];
    let x0,y0,z0,x1,y1,z1;
    if(b<1073741824){
     x0=((a&524287)-262144)*.125;y0=((b&131071)-65536)*.125;z0=((c&524287)-262144)*.125;
     x1=x0+((a>>>19)+1)*.125;y1=y0+((b>>>17)+1)*.125;z1=z0+((c>>>19)+1)*.125;
    }else{
     x0=(a&65535)-32768;x1=(a>>>16)-32768;
     y0=(b&65535)-32768;y1=(b>>>16)-32768;
     z0=(c&65535)-32768;z1=(c>>>16)-32768;
    }
    if(x0<x)x=x0;if(y0<y)y=y0;if(z0<z)z=z0;
    if(x1>X)X=x1;if(y1>Y)Y=y1;if(z1>Z)Z=z1;
   });
   r.lanes=lanes;
   r.x=x*S;r.y=y*S;r.z=z*S;r.X=X*S;r.Y=Y*S;r.Z=Z*S;
   this.tear(r);
  }
 }
 // What was written is told with the box that the crowns had and have there,
 // so that a kept shadow is drawn again inside it alone.
 tear(r){
  if(!(r.x<=r.X))return;
  const b=this.torn??={x:r.x,y:r.y,z:r.z,X:r.X,Y:r.Y,Z:r.Z};
  b.x=Math.min(b.x,r.x);b.y=Math.min(b.y,r.y);b.z=Math.min(b.z,r.z);
  b.X=Math.max(b.X,r.X);b.Y=Math.max(b.Y,r.Y);b.Z=Math.max(b.Z,r.Z);
 }
 tells(table){
  const b=this.torn;if(!b)return;
  this.torn=null;
  gpu.dirty(table,[1,(b.x+b.X)*.5,(b.y+b.Y)*.5,(b.z+b.Z)*.5],[b.X-b.x+1,b.Y-b.y+1,b.Z-b.z+1]);
 }
 // Use the compact layout only for full groups. Its 768 instances
 // cannot be mistaken for an ordinary draw, always a multiple of ten.
 // A newly attached reader with no classification keeps the full draw.
 sprays(start,n){
  const lanes=this.rows[start/group].lanes;
  return lanes===0?0:lanes===3&&n===group?3*group:10*n;
 }
 // Whether a twig of the group that begins there is on a limb that broke.
 stirs(start){return this.rows[start/group].moving.length>0;}
 fit(t,body){
  const row=this.rows[t.fronds.start/group];
  if(!row.changed&&!row.moving.length)return;
  row.changed=false;
  let {x,y,z,X,Y,Z}=row;
  for(const i of row.moving){
   // The display can sample a later confirmed pose between two
   // updates of these boxes. between() accepts centre travel of up
   // to eight metres. Its rotation preserves the bounding radius.
   const r=body?.[i+3];
   if(!(r>0)){x=y=z=-550;X=Y=Z=550;break;}
   const u=body[i],v=body[i+1],w=body[i+2],pad=r+8.02;
   x=Math.min(x,u-pad);y=Math.min(y,v-pad);z=Math.min(z,w-pad);
   X=Math.max(X,u+pad);Y=Math.max(Y,v+pad);Z=Math.max(Z,w+pad);
  }
  // A live cut can retire the last page before its draw is hidden.
  // Use a conservative box for that handover, never an infinite one.
  if(!(x<=X&&y<=Y&&z<=Z&&Number.isFinite(x+y+z+X+Y+Z))){
   x=y=z=-550;X=Y=Z=550;row.changed=true;
  }
  // The longest .42 m spray reaches .309 m from its origin.
  // Even .037 m of flutter and .322 m of blast deflection fit.
  fit(t,'x',x,X,1);fit(t,'y',y,Y,1);fit(t,'z',z,Z,1);
 }
}
