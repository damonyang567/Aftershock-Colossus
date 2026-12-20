// The transient air volume belongs to the camera. The dust that lands
// on the street belongs to the room, including for a player arriving
// minutes after an impact. Integrate the two settling fractions at the
// same event locations and times on every machine.
const cell=1.5;
const age=t=>t<=0?0:t>=236?1:1-(1-t/236)**3;
const dose=q=>Math.min(255,Math.floor(.5+255*q/(.97+q)));
export class Fallout{
 constructor(wide=false){
  this.wide=wide;
  const w=this.width=wide===2?160:96,h=this.height=wide===2?292:160,size=w*h;
  this.mass=new Float32Array(size);this.high=new Float32Array(size);
  this.loose=new Float32Array(size);this.fine=new Float32Array(size);
  this.when=new Float64Array(size);this.seen=[];this.prev=-1e9;
  this.update=false;this.left=w;this.right=0;this.top=h;this.bottom=0;
 }
 // Spread from a contact, carrying the velocity of both the striking
 // object and the air near the road. The integrated yield stays tied
 // to the lost work even when its footprint grows larger.
 land(x,y,z,q,r,vx,vz,tick){
  if(q<.009||y>(this.wide?112:52))return;
  y=Math.max(0,y);
  const air=Math.min(.862,.144+y*.072);
  // The same footprint is shared with powderAt. Miami uses a larger
  // patch per sample, so measure distance in metres on both axes.
  const w=this.width,h=this.height;
  const cw=this.wide?4.5:cell,ch=this.wide?2.7:cell;
  const x0=(x+(this.wide===2?410:this.wide?266:72)+Math.min(8.,1.19+y*.14)+vx*.196)/cw-.5;
  const z0=(z+(this.wide===2?404:this.wide?242:168)+.51-y*.019+vz*.196)/ch-.5;
  const radius=r/cw,inv=1/(radius*radius);
  const intensity=q*1.276/(r*r);
  // The settled dose is monotone in squared distance from the
  // centre. Clip the zero-dose rim before walking the cell rows.
  // Keep a guard band and the original test at the boundary.
  if(intensity<.00063)return;
  const rim=Math.min(1,1-Math.cbrt(.00063/intensity)+1e-9);
  const reach=radius*Math.sqrt(rim);
  const a=Math.max(0,Math.ceil(x0-reach)),b=Math.min(w-1,Math.floor(x0+reach));
  const tall=this.wide?reach*cw/ch:reach;
  const c=Math.max(0,Math.ceil(z0-tall)),d=Math.min(h-1,Math.floor(z0+tall));
  const travel=60/Math.max(4.3,Math.min(15.,r*.354+2.94));
  const start=tick+Math.min(177,y*6.73);
  for(let j=c;j<=d;j++){
   const dz=this.wide?(j-z0)*ch/cw:j-z0,t=dz*dz*inv;
   for(let i=a;i<=b;i++){
    const dx=i-x0,z2=t+dx*dx*inv;
    if(z2>=rim)continue;
    const amount=intensity*(1-z2)**3;
    if(amount<.00063)continue;
    const k=j*w+i,arrival=start+travel*r*Math.sqrt(z2);
    if(!this.mass[k]){
     this.seen.push(k);
     this.left=Math.min(this.left,i);this.right=Math.max(this.right,i+1);
     this.top=Math.min(this.top,j);this.bottom=Math.max(this.bottom,j+1);
    }
    const f=age(tick-this.when[k]);
    const loose=this.loose[k]*(1-f),waiting=loose+amount;
    this.when[k]=loose?(Math.max(tick,this.when[k])*loose+arrival*amount)/waiting:arrival;
    this.loose[k]=waiting;this.fine[k]=this.fine[k]*(1-f)+amount*air;
    this.mass[k]+=amount;this.high[k]+=amount*air;
    this.update=true;
   }
  }
 }
 add(events,first,tick){
  for(let j=first;j<events.length;j++){
   const e=events[j],p=e.p;
   if(e.k===24){
    const a=e.dust;
    for(let i=0;i<a.length;i+=7){
     const work=a[i],y=a[i+2],speed=a[i+4];
     const bed=1/(1+.065*Math.max(0,y-2.)**2);
     const q=work*.000064*(.03+.97*bed);
     const span=2.56+Math.min(11.6,speed*.61)+Math.min(39,Math.sqrt(work)*.023);
     this.land(a[i+1],y,a[i+3],q,span,a[i+5],a[i+6],tick);
    }
   }else if(e.k===17){
    const r=5.+Math.min(26.,Math.max(e.dx,e.dz)*.82+e.dy*1.47);
    this.land(e.x,e.y,e.z,73*p*p,r,0,0,tick);
   }else if(e.k===1||e.k===21){
    const r=e.k===21?4.63:3.21+2.74*p;
    const q=e.k===21?p*.83:2.16*p*p;
    this.land(e.x,e.y,e.z,q,r,0,0,tick);
   }else if(e.k===23&&p>.033){
    this.land(e.x,e.y,e.z,1.69*p,3.5+Math.min(13,p*2.34),e.dx,e.dz,tick);
   }
  }
 }
 print(tick,force=false){
  if(!force&&(!this.update||tick-this.prev<9))return null;
  this.prev=tick;this.update=false;
  if(!this.seen.length)return new Uint32Array(1);
  const x=this.left,y=this.top,n=this.right-x,m=this.bottom-y;
  const w=this.width,header=this.wide===2?2:1;
  const target=new Uint32Array(header+n*m);
  if(header===2){target[0]=x|(y<<16);target[1]=n|(m<<16);}
  else target[0]=x|(y<<8)|(n<<16)|(m<<24);
  for(const i of this.seen){
   const f=1-age(tick-this.when[i]);
   const now=dose(this.mass[i]-this.loose[i]*f),above=dose(this.high[i]-this.fine[i]*f);
   const last=dose(this.mass[i]),high=dose(this.high[i]);
   target[header+(Math.floor(i/w)-y)*n+i%w-x]=now|(above<<8)|(last<<16)|(high<<24);
   if(now!==last||above!==high)this.update=true;
  }
  return target;
 }
}
