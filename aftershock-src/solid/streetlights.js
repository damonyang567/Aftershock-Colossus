// A bent tube, a spun casting and a shallow refractor. Reuse the fitted
// surface draw, including its normal, pose and material paths. The stock
// below each fitting still owns all hits, shadows, lights and fractures.
import {writeRun} from './runs.js';
import {signalGroup,signalProfiles} from './signals.js';

function profile(){
 const points=[],quads=[];
 // Rings run counterclockwise as seen from the positive end of the axis.
 function ring(n,point,m=11,join=true){
  const start=points.length;
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n,v=point(Math.cos(t),Math.sin(t));
   const k=127/Math.hypot(v[3],v[4],v[5]);
   for(let j=3;j<6;j++)v[j]=Math.round(v[j]*k);
   points.push(v);
   if(join){
    const a=start+i,b=start+(i+1)%n;
    quads.push([a-n,b-n,b,a,m]);
   }
  }
  return start;
 }
 function cap(a,n,high,m,axis=1){
  // A cap uses the flat face normal, never the radial normals of its rim.
  const side=2*axis+(high?1:0);
  for(let i=1;i<n-2;i+=2)quads.push(high?[a,a+i,a+i+1,a+i+2,m,side]:[a,a+i+2,a+i+1,a+i,m,side]);
 }
 // An oval spun about Y. The normal follows the tangent of the ellipse,
 // so the long sides of a stamping do not reflect like a circular disc.
 function oval(n,levels){
  for(let i=0;i<levels.length;i++){
   const [y,x,z,centre,rise,m]=levels[i],flat=Math.sqrt(1-rise*rise);
   const a=ring(n,(c,s)=>{
    const k=flat/Math.hypot(c/x,s/z);
    return [x*c,y,centre-z*s,k*c/x,rise,-k*s/z];
   },m,i>0);
   if(!i||i===levels.length-1)cap(a,n,i>0,m);
  }
 }
 return {points,quads,ring,cap,oval};
}
function upright(narrow){
 const p=profile();
 // The joint surfaces meet on the unrounded bending planes. The
 // collars, access door and bolted base are independently breakable.
 const y=narrow?3.5625:.8875,Y=narrow?6.0875:5.9875;
 const r=narrow?.051:.074,R=narrow?.044:.042;
 p.oval(12,[[y,r,r,0,(r-R)/(Y-y),11],[Y,R,R,0,(r-R)/(Y-y),11]]);
 return p;
}
function plinth(narrow){
 const p=profile();
 // The hatch remains in the cuts. Turn only the cast sleeve around it.
 const courses=narrow?[[.2375,.09,-.2],[.29,.09,.12],[.311,.075,.34],
  [.685,.075,-.14],[.705,.0875,-.16],[.727,.084,.39],[.75,.055,.91]]:
  [[.2375,.136,-.16],[.288,.136,.12],[.321,.117,.2],[.714,.117,-.08],
   [.731,.124,-.26],[.769,.124,.18],[.806,.109,.46],[.861,.096,.4],[.8875,.079,.81]];
 p.oval(12,courses.map(([y,r,t])=>[y,r,r,0,t,29]));
 return p;
}
function kingShaft(){
 const p=profile();
 p.oval(10,[[.75,.05,.05,0,0,29],[3.485,.05,.05,0,-.06,29],
  [3.506,.0625,.0625,0,-.18,29],[3.5625,.0625,.0625,0,.5,29]]);
 return p;
}
// The sloped concrete bed and iron shoe stay at the 237.5 mm foot
// joint. A cut through the four exposed nuts need not disturb the shoe.
function footing(narrow){
 const p=profile(),r=narrow?.15:.214,t=narrow?.125:.183;
 p.oval(16,[
  [.15,r,r,0,.57,20],[.1875,t,t,0,.36,20],
  [.2375,t-.001,t-.001,0,.3,29]
 ]);
 return p;
}
function anchors(narrow){
 const q=profile(),seat=narrow?.074:.114,r=narrow?.0125:.0175;
 // Weathered steel flanks and a small zinc face catch light separately.
 for(const x of [-seat,seat])for(const z of [-seat,seat]){
  const a=q.ring(6,(c,s)=>[x+r*c,.2375,z-r*s,c,.08,-s],11,false);
  const b=q.ring(6,(c,s)=>[x+.83*r*c,narrow?.2625:.275,z-.83*r*s,c,.47,-s],11);
  q.cap(a,6,false,11);q.cap(b,6,true,36);
 }
 return q;
}
function collars(){
 const p=profile();
 for(const y of [2.81,3.577,4.16,5.815]){
  p.oval(8,[[y,.076,.076,0,-.35,29],[y+.048,.076,.076,0,.35,29]]);
 }
 p.oval(8,[
  [5.988,.069,.069,0,-.24,29],[6.103,.069,.069,0,-.15,29],
  [6.116,.081,.081,0,-.19,29],[6.14,.081,.081,0,.33,29],
  [6.158,.049,.049,0,.51,29],[6.194,.047,.047,0,.35,29],
  [6.205,.026,.026,0,.42,36],[6.237,.023,.023,0,.78,36]
 ]);
 return p;
}
function arm(){
 const p=profile();
 // Sweep a circular section perpendicular to the measured centreline.
 // A common ring is shared on both sides of each station, including
 // through the change in gauge. No interior faces interrupt the bend.
 for(let i=0;i<=12;i++){
  const t=(i/12)*1.019-.019,s=1-t;
  const y=5.92+1.081*(1-s*s*s)+.061*t,z=.0485+2.568*t;
  const slope=(3.243*s*s+.061)/2.568,up=1/Math.sqrt(1+slope*slope);
  const u=Math.max(0,Math.min(1,(t-.203)/.228)),r=.045-.01*u*u*(3-2*u);
  const a=p.ring(8,(c,b)=>[r*c,y+r*b*up,z-r*b*up*slope,c,b*up,-b*up*slope],11,i>0);
  if(!i||i===12)p.cap(a,8,i>0,11,i?2:1);
 }
 return p;
}
function casting(){
 const p=profile();
 // A rolled socket, a dark lower rim below the domed cast-aluminium
 // housing and a convex lens. The enclosed lamp keeps material 50.
 for(const [z,w,h,m] of [[2.573,.044,.044,11],[2.67,.044,.044,11],
   [2.691,.091,.059,29],[2.836,.092,.062,29]]){
  const a=p.ring(8,(c,s)=>[w*c,7.065+h*s,z,c*h,s*w,0],m,z!==2.573);
  if(z===2.573||z===2.836)p.cap(a,8,z>2.7,m,2);
 }
 p.oval(16,[
  [6.982,.161,.339,3.148,-.95,29],
  [6.992,.178,.37,3.148,-.48,29],
  [7.009,.183,.378,3.148,-.05,29],
  [7.037,.182,.376,3.148,.13,11],
  [7.092,.165,.347,3.14,.49,11],
  [7.136,.116,.259,3.118,.88,11],
  [7.155,.053,.141,3.115,.99,11]
 ]);
 p.oval(12,[
  [6.953,.076,.127,3.217,-.997,50],
  [6.959,.135,.209,3.217,-.93,50],
  [6.971,.149,.227,3.217,-.33,50],
  [6.988,.148,.226,3.217,0,50]
 ]);
 return p;
}
// Build the surfaces once. On publication only, quarter-turn and
// translate their shared points into the original unposed coordinates.
function fit(part,body,mask,shade,other,forms){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 let vertices=0,faces=0;
 for(let i=0;i<forms.length;i++)if(mask&(1<<i)){vertices+=forms[i].points.length;faces+=forms[i].quads.length;}
 const points=new Float32Array(4*vertices),words=new Uint32Array(points.buffer),quads=new Uint32Array(4*faces);
 let v=0,f=0,neck=null;
 for(let i=0;i<forms.length;i++)if(mask&(1<<i)){
  const start=v/4,shape=forms[i],turn=shape.side??part.side;
  const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn];
  // Only a complete tube above a separate socket can bend. Its first
  // ring and first side face identify the narrow yielding section.
  if(body&&(i===0&&!(mask&32)||i===7&&!(mask&64))){
   const sides=i===0?12:10;
   neck={at:v,face:f+4*(sides/2-1),sides,x:part.x,z:part.z};
  }
  for(let j=0;j<shape.points.length;j++){
   const p=shape.points[j],x=p[0],y=p[1],z=p[2],u=p[3],w=p[4],t=p[5],tone=p[6];
   points[v]=part.x+c*x+s*z;points[v+1]=y;points[v+2]=part.z-s*x+c*z;
   words[v+3]=((c*u+s*t)&255)|((w&255)<<8)|(((c*t-s*u)&255)<<16)|(tone<<24);
   for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],points[v+k]*80);hi[k]=Math.max(hi[k],points[v+k]*80);}
   v+=4;
  }
  for(let j=0;j<shape.quads.length;j++){
   const p=shape.quads[j],a=p[0],b=p[1],h=p[2],d=p[3],m=p[4],cap=p[5];
   const normal=shape.points[a];
   const nx=c*normal[3]+s*normal[5],ny=normal[4],nz=c*normal[5]-s*normal[3];
   const axis=Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz))?1:Math.abs(nx)>Math.abs(nz)?0:2;
   let side=axis*2+((axis===0?nx:axis===1?ny:nz)>0?1:0);
   if(cap!==undefined)side=cap<2?(s?4:0)|((cap&1)^+(c-s<0)):cap<4?cap:(s?0:4)|((cap&1)^+(s+c<0));
   const hdr=m|(side<<7)|((body>>12)<<11);
   quads[f++]=(start+a)|(hdr<<20);quads[f++]=(start+b)|((body&4095)<<20);
   const phase=shape.circuit&&(m===18||m===52||m===53)?5+(part.side&1):0;
   quads[f++]=(start+h)|(phase<<28);quads[f++]=(start+d)|(cap===undefined?2147483648:0);
  }
 }
 return {points,quads,lo,hi,shade,other,neck};
}
// Match only complete, unmodified sets of original runs. A changed
// material, cut, missing strip or different order leaves that section to
// its remaining voxels. Never bridge a fracture or light a missing lens.
const stamp=(d,i)=>d[i]*65536+(d[i+2]&65535);
// The dies contain no world, pose or damage state. Retain them across
// rounds, including a replay rebuild in the same worker.
let dies;
export function streetlights(posts){
 if(!posts.length)return null;
 const forms=dies??=[upright(false),arm(),casting(),upright(true),collars(),plinth(false),plinth(true),kingShaft(),
  footing(false),anchors(false),footing(true),anchors(true),...signalProfiles(profile)];
 const byId=new Map(),loose=new Map();
 for(const n of posts){
  const groups=Array.from({length:forms.length},()=>[]),part={x:n.pole.x,z:n.pole.z,side:n.pole.side,groups};
  const raw=new Uint32Array(4),narrow=n.pole.tube<60;
  const blade=n.pole.blade==='KING ST'?(narrow?21:19):n.pole.blade==='8 AVE'?20:-1;
  byId.set(n.id,part);
  for(const a of n.peek()){
   if(a[9]<21)continue;
   writeRun(raw,0,a);
   loose.set(stamp(raw,0),part);
   let which=-1;
   if(a[9]===21)which=(narrow?10:8)+(a[6]===54?1:0);
   else if(a[9]===23)which=a[10]>=2048?1:2;
   else if(a[9]===22){
    if(a[6]===11&&a[1]>=70&&a[4]<=490)which=narrow?3:0;
    else if(!narrow&&a[1]>=225&&(a[6]===29||a[6]===36))which=4;
    else if(a[6]===29&&a[4]<=(narrow?60:71)&&a[1]!==32)which=narrow?6:5;
    else if(narrow&&a[6]===29&&a[1]>=60&&a[4]<=285)which=7;
   }
   else if(a[9]===24||a[9]===25)which=signalGroup(part,a,blade);
   if(which>=0)groups[which].push(raw[0],raw[1],raw[2],raw[3]);
  }
 }
 return p=>{
  const data=p.data,end=p.n*4,body=p.id>1000000?p.id-1000000:0;
  const part=body?loose.get(stamp(data,0))||loose.get(stamp(data,end-4)):byId.get(p.id);
  if(!part)return null;
  let mask=0,count=0;
  const used=new Uint8Array(p.n),slots=[];
  for(let k=0;k<part.groups.length;k++){
   const src=part.groups[k];
   if(!src.length||src.length>end)continue;
   let j=0;
   for(let i=0;i<end&&j<src.length;i+=4){
    if(data[i]===src[j]&&data[i+1]===src[j+1]&&data[i+2]===src[j+2]&&
     ((data[i+3]^src[j+3])&0xffe000ff)===0){slots[j/4]=i/4;j+=4;}
   }
   if(j!==src.length)continue;
   mask|=1<<k;count+=j;
   for(let i=0;i<j/4;i++)used[slots[i]]=1;
  }
  if(!mask)return null;
  const shade=new Uint32Array(count),other=new Uint32Array(end-count);
  let a=0,b=0;
  for(let i=0;i<end;i++){
   if(used[i>>2])shade[a++]=data[i];else other[b++]=data[i];
  }
  return fit(part,body,mask,shade,other,forms);
 };
}
