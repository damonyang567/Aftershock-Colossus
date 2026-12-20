// Draws of neighbouring areas of 16 m, each a run of rows in one table
// under one box, which all cameras cull by. Only what changed is written.
export class Draws{
 // 'key' is the property with the run's 'start' and 'count'. 'pad' is how
 // far, on both sides together, a row reaches out of its area, and 'floor'
 // the lowest it goes.
 constructor(show,key,pad,floor){
  this.show=show;this.key=key;this.pad=pad;this.floor=floor;this.views=[];this.used=0;
 }
 range(slot,start,count,l,r,b,f,top,shiftZ){
  const tile=this.wide===2?64:this.wide?32:16;
  const x=(l+r+1)*tile*.5-8*tile,z=(b+f+1)*tile*.5-(this.wide?8*tile:176)+shiftZ;
  const w=(r-l+1)*tile+this.pad,d=(f-b+1)*tile+this.pad;
  const y=(this.floor+top)*.5,h=top-this.floor,t=this.views[slot];
  if(!t){this.views[slot]=this.show([1,x,y,z],[w,h,d],start,count);return;}
  const v=t[this.key];
  if(v.count!==count)v.count=count;
  if(v.start!==start)v.start=start;
  if(t.at.x!==x)t.at.x=x;
  if(t.at.y!==y)t.at.y=y;
  if(t.at.z!==z)t.at.z=z;
  if(t.size.x!==w)t.size.x=w;
  if(t.size.y!==h)t.size.y=h;
  if(t.size.z!==d)t.size.z=d;
 }
 finish(m){
  for(let i=m;i<this.used;i++)this.views[i][this.key].count=0;
  this.used=m;
 }
}
