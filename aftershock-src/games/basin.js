import {inlet,publishWater,localLevel as level} from './tideTable.js';
// One metre cells around the river, marina and flooded quays. A disturbance
// belongs to the water it touched, even after its source has moved on.
const cells=128*256,limit=8;
const drive=new Float32Array(16+limit*4+12*8);
export const basinBuffers={ripInlet:inlet,ripDrive:drive,ripCells:()=>cells*16};
export const basinTextures={ripGrain:{size:[512,512,1],format:"rgba8unorm"},ripSurface:{size:[128,256,1],format:"rgba16float"}};
let work=0,life=0,serial=0,reset=-1,lastAge=-1,priorCount=0,impacts=0;
// CPU only. Retain one packed pose, never a reference to a recycled
// display packet. The existing eight GPU sources also feed the spray.
const prior=new Float32Array(8192*4),crowns=new Float32Array(limit*2);
const jets=[];
let seedGrain=false,seeded=false;
let west=0,east=0,north=0,south=0;
// Expand the active rectangle faster than the wave speed. The outer
// skirt holds dry walls and the two extra samples needed at the edge.
function include(x,z,r){
 west=Math.min(west,x-r);east=Math.max(east,x+r);
 north=Math.min(north,z-r);south=Math.max(south,z+r);
}
function extent(newRun,flush,dt,age,boat){
 if(newRun){west=north=Infinity;east=south=-Infinity;}
 else{const r=dt*11;west-=r;east+=r;north-=r;south+=r;}
 if(boat)include(boat.x,boat.z,11);
 for(let i=0;i<impacts;i++)include(drive[16+4*i],drive[17+4*i],Math.min(12,crowns[2*i+1]+4));
 if(age>=0&&age<20){
  const z=Math.min(106,12*age-96);
  include(0,z,27);
 }
 // Clear stale texels once, without making the next ripple carry a
 // whole-basin dispatch rectangle for the rest of its lifetime.
 if(flush||!Number.isFinite(west)){drive[12]=0;drive[13]=128;work=cells;return;}
 const x0=Math.max(0,Math.floor((west+64)/8)*8);
 const z0=Math.max(0,Math.floor((north+100)/8)*8);
 const width=Math.min(128,Math.ceil((east+64)/8)*8)-x0;
 const height=Math.min(256,Math.ceil((south+100)/8)*8)-z0;
 drive[12]=x0+128*z0;drive[13]=width;
 work=width*height;
}
const count=()=>work;
export const basinPasses=[
 {label:"Water grain",shader:"ripSeed",target:"ripGrain",count:()=>{if(!seedGrain||seeded)return 0;seeded=true;return 512*512;}},
 {label:"Water momentum",shader:"ripAdvance",count},
 {label:"Water surface",shader:"ripPublish",target:"ripSurface",count}
];
export function jetCount(){return jets.length;}
function strike(x,z,h,r,p,below=false){
 if(!(p>.08&&r>0)||Math.abs(x)>62||z< -98||z>153||!Number.isFinite(x+z+h+r+p))return;
 // Coalesce a cluster before it reaches the momentum pass. Otherwise
 // eight fragments of one slab can saturate a single trough and crowd
 // out a second impact elsewhere in the basin.
 let slot=impacts,weak=0;
 for(let k=0;k<impacts;k++){
  const i=16+4*k,dx=drive[i]-x,dz=drive[i+1]-z;
  const reach=Math.min(r,crowns[2*k+1]);
  if(dx*dx+dz*dz<.25*reach*reach){
   if(p<=Math.abs(drive[i+3]))return;
   slot=k;break;
  }
  if(Math.abs(drive[i+3])<Math.abs(drive[19+4*weak]))weak=k;
 }
 if(slot===limit){
  if(p<=Math.abs(drive[19+4*weak]))return;
  slot=weak;
 }else if(slot===impacts)impacts++;
 const i=16+slot*4;
 drive[i]=x;drive[i+1]=z;drive[i+2]=1/(r*r);drive[i+3]=below?-p:p;
 crowns[slot*2]=h;crowns[slot*2+1]=r;
}
function crown(slot,x,z,p){
 const h=crowns[slot*2],r=crowns[slot*2+1];
 for(const q of jets)if(q.age<.16&&(q.x-x)**2+(q.z-z)**2<r*r){
  if(q.p<p){q.p=p;q.r=r;q.h=h;}
  return;
 }
 if(jets.length>=12)jets.shift();
 jets.push({x,z,h,r,p,age:0,id:serial*13+slot});
}
function impactsAt(s,dt,a){
 for(const e of s.effects){
  if(e.k!==1&&e.k!==10&&e.k!==3&&e.k!==5)continue;
  const h=level(e.x,e.z,a);
  if(h< -2)continue;
  const blast=e.k===1||e.k===10;
  const strength=Math.min(1.65,e.p*(blast?.68:.39));
  const reach=blast?2+e.p:1.14;
  const depth=h-e.y;
  const p=strength*(1-Math.abs(depth)/reach);
  // Depth spreads the blast over a wider patch. A submerged charge
  // heaves the surface up first, while falling rubble punches it down.
  const below=blast&&depth>.12;
  if(p>.1)strike(e.x,e.z,h,1.65+1.53*p+(below?.42*depth:0),p,below);
 }
 const b=s.bounds;
 if(!b||b.length<8){priorCount=0;return;}
 if(priorCount&&!s.stats.awake&&!s.moving&&a===lastAge&&b.length===priorCount)return;
 const n=Math.min(b.length,priorCount),minDrop=dt*1.45;
 for(let i=4;i<n;i+=4){
  const y=b[i+1],was=prior[i+1],drop=was-y;
  if(drop<minDrop||y>11||was< -2)continue;
  const r=b[i+3];
  if(r<.16||Math.abs(prior[i+3]-r)>.01)continue;
  const dx=b[i]-prior[i],dz=b[i+2]-prior[i+2];
  // A reused body number or a seek is not a water entry.
  if(dx*dx+dz*dz+drop*drop>(2+dt*145)**2)continue;
  const x=b[i],z=b[i+2],h=level(x,z,a);
  const reach=Math.min(r*.52,2.8),end=y-reach-h;
  if(h< -2||end>=0)continue;
  const from=level(prior[i],prior[i+2],lastAge),start=was-reach-from;
  if(from< -2||start<0)continue;
  // Intersect the swept lower edge with the advancing waterline. Fast
  // debris leaves the crown at entry, not at its next underwater pose.
  const t=start/(start-end);
  const p=Math.min(1.58,drop/dt*.076*Math.min(1.6,Math.sqrt(r)));
  strike(prior[i]+dx*t,prior[i+2]+dz*t,from+(h-from)*t,1.43+Math.min(2.1,r*.63),p);
 }
 priorCount=Math.min(prior.length,b.length);
 prior.set(b.length>prior.length?b.subarray(0,priorCount):b);
}
export function updateBasin(s,dt){
 seedGrain=s.game===4;
 const a=s.status?.tide?.age??-1;
 const valid=s.game===4&&s.ready;
 const routed=publishWater();
 const recent=valid&&a>=0&&(a<20||a*60<(s.status?.tide?.last??-1)+52);
 const clear=!valid||reset!==s.resetTick||a<lastAge-.3;
 reset=s.resetTick;
 const running=life>0;
 if(clear){jets.length=0;life=0;priorCount=0;s.swash=null;s.waterSound=null;}
 const step=Math.min(.05,Math.max(.001,dt||1/60));
 for(let i=jets.length-1;i>=0;i--){
  const q=jets[i];q.age+=step;
  if(q.age>1.86)jets.splice(i,1);
 }
 impacts=0;
 if(valid)impactsAt(s,step,a);
 lastAge=a;
 const boat=valid?s.marinaRide:null;
 const moving=boat&&!boat.flying&&Number.isFinite(boat.x+boat.z+boat.speed+boat.yaw)&&Math.abs(boat.speed)>.36;
 if(valid&&s.swash){
  const q=s.swash;s.swash=null;
  strike(q.x,q.z,q.h,1.21+q.p,q.p);
 }
 if(boat?.splash){
  const q=boat.splash;boat.splash=null;
  strike(q.x,q.z,q.h,2.54+q.p,1.2*q.p);
 }
 if(impacts){
  const eye=s.streetLens?.at;
  let best=0,loudest=-1;
  for(let j=0;j<impacts;j++){
   const i=16+4*j,x=drive[i],z=drive[i+1],p=Math.abs(drive[i+3]);
   crown(j,x,z,p);
   // Match seaAudio's distance attenuation when choosing the one voice.
   const gain=eye&&impacts>1?p/(1+.084*Math.sqrt((eye.x-x)**2+(eye.z-z)**2)):p;
   if(gain>loudest){best=i;loudest=gain;}
  }
  s.waterSound={x:drive[best],z:drive[best+1],p:Math.abs(drive[best+3]),t:time.now};
 }
 if(moving||impacts||recent)life=7;
 else life=Math.max(0,life-step);
 work=life>0||running?cells:0;
 if(valid)drive[15]=time.now;
 if(!work){
  // Long swell is analytic. An idle sea needs no compute dispatch.
  // A late join may start with a completely still flood. Its time and
  // wet streets must be visible even before anyone disturbs the water.
  if(valid){
   if(drive[1]!==Math.fround(a)||drive[14]!==+routed){
    drive[1]=a;drive[14]=+routed;drive[8]=drive[10]=drive[11]=0;
    gpu.writeBuffer(drive,0,16);
   }else gpu.writeBuffer(drive,15,1);
  }
  return;
 }
 extent(!running||clear,!life||clear&&running,step,a,moving?boat:null);
 serial=(serial+1)%1000000;
 drive[0]=step;drive[1]=a;drive[2]=impacts;drive[3]=serial+1;
 drive[4]=moving?boat.x:0;drive[5]=moving?boat.z:0;
 drive[6]=moving?-Math.sin(boat.yaw):0;drive[7]=moving?-Math.cos(boat.yaw):0;
 drive[8]=moving?boat.speed:0;drive[9]=clear||!running?1:0;
 drive[10]=Math.min(1,life*.5);drive[11]=jets.length;drive[14]=routed?1:0;
 let i=48;
 for(const q of jets){
  drive[i++]=q.x;drive[i++]=q.h;drive[i++]=q.z;drive[i++]=q.age;
  drive[i++]=q.r;drive[i++]=q.p;drive[i++]=q.id;drive[i++]=0;
 }
 gpu.writeBuffer(drive,0,i);
}
export const basinCode=`
// Bake lattice values once. The filtered fetch interpolates the same
// cubic curve at every scale, including around the wrap at the edge.
fn ripSeed(i:u32){
 let cell=vec3u(i&511u,i>>9u,0u);
 let p=vec2f(cell.xy)-256.;
 textureStore(ripGrain_next_,cell,vec4f(cityFxHash(p)));
}
fn ripNoise(p:vec2f)->f32{
 let f=fract(p);
 let uv=(floor(p)+f*f*(3.-2.*f)+256.5)/512.;
 return textureSampleLevel(ripGrain,repeatSampler,vec3f(uv,.5),0.).x;
}
var<storage,read> ripDrive:array<vec4f>;
var<storage,read_write> ripCells:array<vec4f>;
var<storage,read> ripInlet:array<u32>;
// The route atlas is updated only on the first arrival at a street.
// Negative coverage is never inferred from colour or from camera depth.
fn ripPath(cell:vec2i,side:f32,tick:f32)->vec4f{
 let pos=clamp(cell,vec2i(0),vec2i(45,185));
 let word=ripInlet[u32(pos.y)*96u+u32(pos.x)+select(0u,48u,side>0.)];
 if(word==0u){return vec4f(0.);}
 let behind=(tick+1.-f32(word&32767u))*.2;
 let axis=word>>15u;
 let dir=select(vec2f(select(side,-side,axis==1u),.21),vec2f(0.,select(1.,-1.,axis==3u)),axis>=2u);
 return vec4f(behind,dir,1.);
}
fn ripBank(p:vec2f)->bool{
 return ripDrive[3].z>0.&&abs(p.x)>=18.&&p.y>= -98.&&p.y<88.;
}
// Smooth the flow between cell centres. Empty neighbours contribute
// to shoreline coverage, never to the travel time of a wet neighbour.
fn ripReach(p:vec2f,age:f32)->vec4f{
 let side=sign(p.x);
 let bank=max(0.,abs(p.x)-14.);
 let delay=p.y+bank*(.48+.007*bank)+.14*abs(p.x);
 let raw=vec4f(12.*age-96.-delay,side*(.14+select(0.,.48+.014*bank,bank>0.)),1.,1.);
 if(!ripBank(p)){return raw;}
 let page=vec2f(abs(p.x)-18.5,p.y+97.5);
 let c=vec2i(floor(page));let f=fract(page);
 let t=age*60.;
 let a=ripPath(c,side,t);let b=ripPath(c+vec2i(1,0),side,t);
 let d=ripPath(c+vec2i(0,1),side,t);let e=ripPath(c+vec2i(1,1),side,t);
 let m=mix(mix(a,b,f.x),mix(d,e,f.x),f.y);
 if(m.w<.001){return vec4f(-100.,0.,0.,0.);}
 return vec4f(m.xyz/m.w,smoothstep(.26,.74,m.w));
}
// Height and velocity evolve on the same grid. A normal is published
// once per cell, so the final image needs just one filtered lookup.
fn ripIndex(j:u32)->u32{
 let region=vec2u(ripDrive[3].xy);
 return region.x+(j/region.y)*128u+j%region.y;
}
fn ripAdvance(j0:u32){
 let i=ripIndex(j0);
 let info=ripDrive[0];let mode=ripDrive[2];
 let cell=vec2i(i32(i&127u),i32(i>>7u));
 let p=vec2f(cell)-vec2f(63.5,99.5);
 let stamp=ripCells[i].w;
 if(stamp==info.w){return;}
 let bank=max(0.,abs(p.x)-14.);
 var back=12.*info.y-96.-p.y-bank*(.48+.007*bank)-.14*abs(p.x);
 var push=vec2f(0.,1.);
 if(ripBank(p)){
  let path=ripPath(vec2i(vec2f(abs(p.x)-18.,p.y+98.)),sign(p.x),60.*info.y);
  back=select(-100.,path.x,path.w>0.);push=path.yz;
 }
 let over=info.y>=0.&&back>0.;
 let pier=all(abs(vec2f(abs(p.x)-12.,abs(p.y-36.)-4.35))<vec2f(.94));
 if(mode.z<=0.||p.y< -98.||(!over&&abs(p.x)>18.&&p.y<88.)||(pier&&back<3.)){
  ripCells[i]=vec4f(0.,0.,-1.,info.w);return;
 }
 let dt=info.x;
 let start=mode.y>0.;
 let uv=vec3i(cell,0);
 let centre=textureLoad(ripSurface,uv,0);
 let h=select(centre.z,0.,start);
 let a=textureLoad(ripSurface,uv+vec3i(-1,0,0),0);
 let b=textureLoad(ripSurface,uv+vec3i(1,0,0),0);
 let c=textureLoad(ripSurface,uv-vec3i(0,1,0),0);
 let d=textureLoad(ripSurface,uv+vec3i(0,1,0),0);
 // Reflect at the quay and piers. Radiation fades into the open bay.
 let wet=vec4f(a.w,b.w,c.w,d.w)>=vec4f(0.);
 let faces=select(vec4f(h),vec4f(a.z,b.z,c.z,d.z),wet);
 let lap=select(dot(faces,vec4f(1.))-4.*h,0.,start);
 let old=select(ripCells[i].y,0.,start);
 var speed=old+(72.*lap-1.37*old)*dt;
 var foam=select(max(0.,centre.w),0.,start);
 let drift=select(.24,3.7*(1.-smoothstep(8.,57.,back))+.57,over);
 if(!start){
  let upwind=select(select(c.w,d.w,push.y<0.),select(a.w,b.w,push.x<0.),abs(push.x)>.5);
  foam=mix(foam,select(foam,upwind,upwind>=0.),dt*drift);
 }
 foam*=1.-dt*.83;
 // The surge wraps around pier footings and throws water back at each
 // quay. The returning waves collide freely with pressure from the boat.
 if(over&&back<9.){
  let quay=abs(abs(p.x)-17.5);
  let foot=abs(p.x)-12.;
  let deflect=max(1.-smoothstep(.2,2.2,quay),1.-smoothstep(.5,3.4,length(vec2f(foot,abs(p.y-36.)-4.35))));
  // White water runs against the actual impassable faces. A gap opened
  // after the river has settled sends a secondary surge into the room.
  let edge=select(0.,.73,any(!wet)&&!start);
  let punch=max(deflect,edge)*(1.-smoothstep(0.,7.,back));
  speed+=dt*39.*punch*(1.-.43*back);
  foam+=dt*3.9*punch;
 }
 if(abs(mode.x)>.36&&all(abs(p-ripDrive[1].xy)<vec2f(6.))){
  let boat=ripDrive[1];
  let v=p-boat.xy;
  let x=abs(dot(v,vec2f(-boat.w,boat.z)));
  let z=dot(v,boat.zw)*sign(mode.x);
  let throttle=smoothstep(.36,16.,abs(mode.x));
  let under=(1.-smoothstep(.23,1.9,x))*(1.-smoothstep(.64,3.4,abs(z)));
  let bow=(1.-smoothstep(.1,1.7,abs(x-1.28)))*(1.-smoothstep(.1,2.4,abs(z-2.)));
  speed+=dt*throttle*(49.*bow-38.*under);
  foam+=dt*throttle*(6.*bow+15.*under);
 }
 for(var j=0u;j<u32(info.z);j++){
  let source=ripDrive[4u+j];let dxy=p-source.xy;
  let r2=dot(dxy,dxy)*source.z;
  let cap=max(0.,1.-r2);
  // A compact centre and its return rim displace equal volumes.
  // Negative sources are blasts from below the surface.
  speed+=source.w*12.*cap*cap*(4.*r2-1.);
  foam+=abs(source.w)*cap;
 }
 let border=min(64.-abs(p.x),156.-p.y);
 let soak=1.-dt*6.*(1.-smoothstep(0.,8.,border));
 let vel=clamp(speed*soak,-8.,8.);
 let y=clamp((h+vel*dt)*soak,-.85,.85);
 foam+=dt*max(0.,abs(vel)-.84)*.71;
 ripCells[i]=vec4f(y,vel,min(1.,foam),info.w);
}
fn ripPublish(j0:u32){
 let i=ripIndex(j0);
 let at=vec3u(i&127u,i>>7u,0u);
 let m=ripCells[i];
 if(m.z<0.){textureStore(ripSurface_next_,at,vec4f(0.,0.,0.,-1.));return;}
 let a=ripCells[select(i-1u,i,at.x==0u)];
 let b=ripCells[select(i+1u,i,at.x==127u)];
 let c=ripCells[select(i-128u,i,at.y==0u)];
 let d=ripCells[select(i+128u,i,at.y==255u)];
 let h=select(vec4f(m.x),vec4f(a.x,b.x,c.x,d.x),vec4f(a.z,b.z,c.z,d.z)>=vec4f(0.));
 textureStore(ripSurface_next_,at,vec4f(.5*(h.xz-h.yw),m.x,m.z));
}
fn ripField(p:vec2f)->vec4f{
 let fade=ripDrive[2].z;
 if(fade<=0.||abs(p.x)>=64.||p.y< -98.||p.y>=156.){return vec4f(0.);}
 let uv=(p+vec2f(64.,100.))/vec2f(128.,256.);
 let v=textureSampleLevel(ripSurface,linearSampler,vec3f(uv,.5),0.);
 return vec4f(v.xyz,max(0.,v.w))*fade;
}
`;
