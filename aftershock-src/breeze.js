// Small shock fronts arrive before the dust. Register each once,
// as it travels through the trees, even during slow-motion playback.
// The volume used here is the one that has FINISHED transport. The
// next pressure pass can move it without moving yesterday's samples.
const limit=12;
export class Wind{
 constructor(){
  this.feed=new Float32Array(8+limit*8);
  this.fronts=[];this.n=0;this.age=0;this.epoch=0;
 }
 impact(x,y,z,p){
  if(!(p>.04))return;
  const kick=Math.min(2.8,p),list=this.fronts;
  const pulse={x,y,z,kick,r:0};
  if(list.length<limit){list.push(pulse);return;}
  // Prefer a close strong front over the weak tail of a distant one.
  let n=-1,q=kick;
  for(let i=0;i<limit;i++){
   const a=list[i],w=a.kick/(1+.018*a.r*a.r);
   if(w<q){q=w;n=i;}
  }
  if(n>=0)list[n]=pulse;
 }
 before(dt,reset,active,air,rain){
  const f=this.feed,list=this.fronts;
  if(reset){this.epoch++;this.age=0;list.length=0;active=false;}
  if(active||list.length||rain>.0001)this.age=2;
  // Always clear the display once after the last flex. A sleeping
  // tree needs no spring evaluation until the next gust.
  const wake=this.age>0;
  const h=Math.max(0,Math.min(.084,dt));
  if(!wake&&this.asleep&&!reset)return false;
  this.asleep=!wake;
  f[0]=h;f[1]=this.epoch;f[2]=list.length;f[3]=wake?1:0;
  f[4]=air[12];f[5]=air[13];f[6]=air[14];f[7]=active?air[15]:0;
  let keep=0;
  for(let i=0;i<list.length;i++){
   const p=list[i],k=8+8*i;
   f[k]=p.x;f[k+1]=p.y;f[k+2]=p.z;f[k+3]=p.kick;
   f[k+4]=p.r;p.r+=343*h;f[k+5]=p.r;
   if(p.r<8+7*p.kick)list[keep++]=p;
  }
  list.length=keep;
  this.age=Math.max(0,this.age-h);
  return true;
 }
}
export const breeze=new Wind();
