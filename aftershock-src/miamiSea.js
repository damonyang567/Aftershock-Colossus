import {state as s} from './state.js';
import {tide} from './miami/card.js';
import {cascadeShader} from './miami/cascade.js';
// The causeways and islands share a continuous body of water. A narrow
// pitch where the rollers turn into surf, much larger cells offshore.
// Keep the hanging sky pool and its four glass sides in the same draw.
export const schema={count:'u32',anchor:'u32',level:'f32'};
export const local=true;
export const pointerEvents='none';
export const instances='miamiSea_count';
export const pipeline={topology:'triangle-strip'};
export const vertexCount=336;
const strips=215,limit=6;
// Ripple records, then the pool pressure history and eight live or trailing lobes.
const waves=new Float32Array((1+limit*2+1+16+8*2)*4);
// The same rows and longitudes are visited every frame. Precompute the
// phase of two crossing wind seas, the turning angle on the shelf and
// the drift along the breaker. This also replaces the branching grid
// lookup and the two trigonometric bends formerly done at every crest.
// Keep the sea flat through the entire far shore (877 m). If the
// horizon starts rising in the bay, its slope hides whole floors
// from aircraft and makes the upper stories float over open water.
// Move the existing control points, keeping the strip count unchanged.
const offing=920;
const coast=new Float32Array((216+216+168)*4);
for(let row=0;row<216;row++){
 const z=row<4?[-1180,-offing,-340,-260][row]:row<=212?row*2.25-252:[340,offing,1180][row-213];
 const a=z*.069,b=z*.121;
 const rim=Math.min(1,Math.max(0,(Math.abs(z+10)-152)/9)),j=4*row;
 coast[j]=z;
 coast[j+1]=92+2.8*Math.sin(a)+1.63*Math.sin(b);
 coast[j+2]=.1932*Math.cos(a)+.19723*Math.cos(b);
 coast[j+3]=1-rim*rim*(3-2*rim);
 const k=j+216*4;
 const along=.73*Math.sin(.127*z+.23)+.425*Math.sin(.267*z)+.195*Math.sin(.522*z+2.67);
 coast[k]=.032*z+along;
 coast[k+1]=-.297*z+.62*Math.sin(.106*z+2.13)+.39*Math.sin(.416*z+.35);
 // Refract to an 8.9 m wavelength over the sand. Anchor the phase
 // inside the transition strip so the offshore tail keeps moving inland.
 coast[k+2]=29.25+.368*(coast[j+1]-92)+.032*z+24*(.368-.705)+.89*along+.19*Math.sin(.785*z);
 coast[k+3]=.44*Math.sin(.567*z)+.22*Math.sin(.241*z+.85)+.31*Math.sin(.824*z+3.5);
}
for(let col=0;col<168;col++){
 const x=col<4?[-1180,-offing,-354,-313][col]:col<=94?4*col-296:col<=145?80+.55*(col-94):col<=164?110+5*(col-146):[340,offing,1180][col-165];
 const u=Math.min(1,Math.max(0,(x-77)/31)),j=(432+col)*4;
 coast[j]=x;
 coast[j+1]=29.25+.368*(x-92)+.62*Math.sin(.095*x+.73)+.47*Math.sin(.231*x+.72);
 coast[j+2]=.159*x+.7+.83*Math.sin(.13*x+1.75)+.18*Math.sin(.293*x);
 coast[j+3]=u*u*(3-2*u);
}
export const buffers={miamiWaves:waves,miamiCoast:coast};

// A 64 KiB periodic patch of capillary slopes (RG), long pressure
// variations (B) and distance to a wave caustic (A). Each field is a
// different scale. Two wind directions sample them under the swells.
// Build just once at module load. No extra passes or per-frame uploads.
function littoral(){
 const tile=new Uint8Array(128*128*4),sine=new Float32Array(128);
 for(let i=0;i<128;i++)sine[i]=Math.sin(i*Math.PI/64);
 const xx=new Float32Array(64),zz=new Float32Array(64);
 let seed=1198427;
 function jitter(){
  seed=(Math.imul(seed,1664525)+1013904223)|0;
  return .08+.84*(seed>>>0)/4294967296;
 }
 for(let i=0;i<64;i++){xx[i]=jitter();zz[i]=jitter();}
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const k=(y*128+x)*4;
  // Integer wave vectors meet even across the wrap. Stationary
  // phases at different bearings meet only briefly as the patch moves.
  const a=sine[(5*x+3*y+9)&127],b=sine[(2*x-7*y+31)&127];
  const c=sine[(3*x+8*y+54)&127],d=sine[(9*x-2*y+104)&127];
  const u=sine[(2*x+4*y+98)&127],v=sine[(5*y-x+25)&127];
  const m=sine[(15*x+7*y+53)&127],n=sine[(8*x-17*y+27)&127];
  const l=sine[(24*x-5*y+13)&127],r=sine[(5*x+29*y+7)&127];
  tile[k]=Math.max(0,Math.min(255,128+28*a+41*d+16*c+26*m+18*n+17*l));
  tile[k+1]=Math.max(0,Math.min(255,128+17*a-35*b+32*c-9*d+14*m-29*n+19*r));
  tile[k+2]=Math.max(0,Math.min(255,128+42*u+34*v+26*b+18*c+13*d+10*n));
  // The two closest refracted wavefronts focus light into bright
  // arcs where their optical paths converge. Retain the distance
  // instead of a one-texel line so a distant footprint can filter it.
  const px=x/16+.17*a+.063*c,py=y/16+.156*b+.071*d;
  const ix=Math.floor(px),iy=Math.floor(py);
  let first=8,next=8;
  for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const h=(i&7)+8*(j&7),dx=px-i-xx[h],dy=py-j-zz[h];
   const q=dx*dx+dy*dy;
   if(q<first){next=first;first=q;}else if(q<next)next=q;
  }
  tile[k+3]=Math.min(255,(Math.sqrt(next)-Math.sqrt(first))*325);
 }
 return tile;
}

// The deep water is seen edge-on. Filter the breaking face and its lee
// into one footprint, rather than picking the tips of a repeating set of
// sine waves. Each curved packet has a short white lip and a dark trough.
// Independent groups overlap and taper away along the wind. Generated
// once, at load, with no simulation, frame uploads or extra texture taps.
function windSea(){
 const tile=new Uint8Array(256*256*4),slope=new Float32Array(256*256);
 let seed=170443;
 function random(){
  seed=(Math.imul(1664525,seed)+1013904223)|0;
  return (seed>>>0)/4294967296;
 }
 function packets(count,width,length,steep,breaking){
  for(let n=0;n<count;n++){
   const x=256*random(),y=256*random()|0;
   const w=width*(.53+.95*random()),l=length*(.48+1.05*random());
   const lean=1.17*(random()-.5),bend=w*(random()-.5);
   const power=steep*(.44+1.14*random());
   const lip=random()<breaking?(.17+.75*random())*power/steep:0;
   const gap=random()*.64-.32;
   for(let j=-Math.floor(l);j<=l;j++){
    const a=j/l,taper=1-a*a;
    const center=x+j*lean+a*a*bend,row=((y+j)&255)*256;
    const gain=power*taper*taper;
    for(let i=Math.ceil(center-w);i<center+w;i++){
     const u=(i-center)/w,v=1-u*u;
     slope[row+(i&255)]+=gain*u*v*v;
    }
    if(lip>0){
     // The sheared edge and more diffuse outwash break up independently.
     const edge=center+.12*w+.45*(random()-.5),i=Math.floor(edge);
     const foam=lip*Math.max(0,1-2.1*(a-gap)*(a-gap))*(67+178*random());
     const k=4*(row+(i&255)),m=4*(row+((i+1)&255));
     tile[k+3]=Math.min(255,tile[k+3]+(1+i-edge)*foam);
     tile[m+3]=Math.min(255,tile[m+3]+(edge-i)*foam);
    }
   }
  }
 }
 packets(68,16,33,.30,.06);
 packets(394,6.8,15,.55,.28);
 packets(2310,2.8,6,.57,.19);
 for(let h=0;h<slope.length;h++){
  tile[4*h+2]=Math.max(0,Math.min(255,128+255*slope[h]+24*(random()-.5)));
 }
 return tile;
}
export const textures={
 miamiCapillary:{format:'rgba8unorm',size:[128,128],source:littoral()},
 miamiWindSea:{format:'rgba8unorm',size:[256,256],source:windSea()}
};
const history=new Float32Array(8192*4);
let prior=0,reset=-1,written=0;
const rings=[];
function splash(x,y,z,power){
 if(!Number.isFinite(x+y+z+power)||power<.12)return;
 const last=s.waterSound;
 if(power>.3&&(!last||time.now<last.t||time.now-last.t>=.1||power>last.p))s.waterSound={x,y,z,p:power,t:time.now};
 // One collapse makes many pieces. Cluster them at impact and keep
 // the highest impulse, leaving room for independent shots elsewhere.
 let oldest=0;
 for(let i=0;i<rings.length;i++){
  const q=rings[i];
  if(q.age<.21&&Math.abs(q.y-y)<1&&(q.x-x)**2+(q.z-z)**2<4){
   q.p=Math.max(q.p,power);
   return;
  }
  if(q.p/(q.age+.16)<rings[oldest].p/(rings[oldest].age+.16))oldest=i;
 }
 const next={x,y,z,p:power,age:0};
 if(rings.length<limit)rings.push(next);
 else if(power>rings[oldest].p/(1+4*rings[oldest].age))rings[oldest]=next;
}
function animate(dt,vessel){
 for(let i=rings.length-1;i>=0;i--){
  const q=rings[i];q.age+=dt;
  if(q.age>2.45||q.y>40&&(vessel?.broken||!vessel?.level))rings.splice(i,1);
  else if(q.y>40)q.y=41.95+vessel.level;
 }
 // The mover already measures the downward speed at entry and the
 // rhythm of arm strokes. A dive raises a crown, a stroke leaves a wake.
 if(s.swash){
  const q=s.swash;s.swash=null;
  if(Math.abs(tide(q.x,q.h,q.z,vessel)-q.h)<.3)splash(q.x,q.h,q.z,q.p);
 }
 for(const e of s.effects){
  if(e.k!==1&&e.k!==10&&e.k!==3&&e.k!==5)continue;
  const h=tide(e.x,e.y,e.z,vessel);
  const blast=e.k===1||e.k===10,reach=blast?1.9+e.p:1.16;
  const force=Math.min(1.8,e.p*(blast?.76:.34))*(1-Math.abs(e.y-h)/reach);
  if(force>.12)splash(e.x,h,e.z,force);
 }
 const b=s.bounds;
 if(!b||b.length<8)prior=0;
 else if(!prior||s.stats?.awake||s.moving||Math.min(history.length,b.length)!==prior){
  // Use the lower edge of the swept bounding sphere. Reject a reused
  // slot, a seek, or a cold start before estimating the entry velocity.
  const n=Math.min(prior,b.length),minDrop=dt*1.56;
  for(let i=4;i<n;i+=4){
   const y=b[i+1],was=history[i+1],drop=was-y;
   if(drop<minDrop||y>49||was< -2.8)continue;
   const r=b[i+3];
   if(r<.143||Math.abs(history[i+3]-r)>.01)continue;
   const dx=b[i]-history[i],dz=b[i+2]-history[i+2];
   if(dx*dx+dz*dz+drop*drop>(2+140*dt)**2)continue;
   const h=tide(b[i],y,b[i+2],vessel);
   const start=was-Math.min(r*.56,2.7)-h;
   if(start<0||start>=drop)continue;
   const f=start/drop;
   splash(history[i]+dx*f,h,history[i+2]+dz*f,Math.min(1.65,drop/dt*.069*Math.min(1.67,Math.sqrt(r))));
  }
  prior=Math.min(history.length,b.length);
  history.set(b.length>prior?b.subarray(0,prior):b);
 }
}
export function step(t,dt){
 const water=t.miamiSea,active=s.game===102,vessel=s.status?.resort;
 if(!active||!s.ready||reset!==s.flashReset){
  reset=s.flashReset;
  if(active||written)s.waterSound=null;
  if(active)s.swash=null;
  rings.length=0;prior=0;
 }
 if(active&&s.ready)animate(Math.min(.08,Math.max(.001,dt||1/60)),vessel);
 const h=Math.fround(vessel?.broken?0:vessel?.level??1.27);
 if(water.level!==h)water.level=h;
 // The worker's snapshot includes everything still in flight. Replaying
 // a frame or holding it on a high-refresh display never advances a jet.
 const spill=active&&s.ready?vessel?.spill:null;
 const falls=spill?.length>=76?(spill.length-68)>>3:0;
 if(falls)waves.set(spill,52);
 // Leave the nearest 180 metres at their original spacing. Only
 // combine adjacent pairs farther away, on fixed rows of the same sea.
 const anchor=active&&s.vrDirect&&Number.isFinite(s.viewerZ)?
  1+Math.max(0,Math.min(64,Math.round((s.viewerZ+252)/4.5)-22)):0;
 if(water.anchor!==anchor)water.anchor=anchor;
 const n=active?strips-(anchor?64:0)+(h>.012?5:0)+rings.length+falls:0;
 if(water.count!==n)water.count=n;
 if(active&&s.miamiChop!==false)s.miamiChop=false;
 if(!written&&!rings.length&&!falls)return;
 written=rings.length;
 waves[0]=written;
 let lowX=Infinity,lowZ=Infinity,highX=-Infinity,highZ=-Infinity,maximum=0;
 for(let i=0;i<written;i++){
  const q=rings[i],k=4+i*8;
  if(q.y<1)s.miamiChop=true;
  waves[k]=q.x;waves[k+1]=q.y;waves[k+2]=q.z;waves[k+3]=q.age;
  waves[k+4]=q.p;
  // Spare channels in the same upload. The ring is nonzero out to
  // 1/sqrt(.055) metres either side of the pressure front.
  const a=Math.min(1,Math.max(0,(q.age-.04)/2.41)),centre=1+5.8*q.age;
  const reach=Math.min(19,centre+4.265);
  waves[k+5]=centre;waves[k+6]=q.p*(1-a*a*(3-2*a));waves[k+7]=reach*reach;
  lowX=Math.min(lowX,q.x);lowZ=Math.min(lowZ,q.z);
  highX=Math.max(highX,q.x);highZ=Math.max(highZ,q.z);
  maximum=Math.max(maximum,reach);
 }
 if(written){
  waves[1]=.5*(lowX+highX);waves[2]=.5*(lowZ+highZ);
  waves[3]=(.5*Math.hypot(highX-lowX,highZ-lowZ)+maximum+.01)**2;
 }
 gpu.writeBuffer(waves,0,falls?120+8*falls:4+8*written);
}

export const shader=`
var<uniform> miamiWaves:array<vec4f,46>;
var<uniform> miamiCoast:array<vec4f,600>;
struct VertexOutput{at:vec3f,bank:f32,shape:vec4f}
// Two irregular systems cross the shelf. The first refracts parallel
// to the shore and the second runs obliquely through it. Their overlap
// decides which short pieces of a long wave actually break.
fn miamiRoll(p:vec2f,t:f32,coast:vec4f,d:f32,col:vec4f,drift:vec4f)->vec4f{
 let reach=1.-smoothstep(166.,340.,max(abs(p.x),abs(p.y)));
 let beach=smoothstep(-10.,-5.,d)*(1.-smoothstep(17.,36.,d))*coast.w;
 let front=mix(col.y+drift.x,drift.z+.705*d,beach);
 let along=mix(.032,-.705*coast.z,beach);
 let phase=vec2f(front,col.z+drift.y)+vec2f(1.79,1.562)*t;
 let sw=sin(phase);
 let amp=(.031+.152*col.w+.089*beach)*reach;
 let wave=amp*vec2f(1.,.73-.51*beach);
 let halfSlope=cos(phase)*wave*(1.+vec2f(.57,.31)*sw);
 let h=dot(wave,sw+vec2f(.285,.155)*(sw*sw-.5));
 let slope=halfSlope.x*vec2f(mix(.368,.705,beach),along)+halfSlope.y*vec2f(.159,-.297);
 // A second swell meets each advancing crest out of phase. It opens
 // gaps in the foam and tips the surviving sections towards the sand.
 let breaking=reach*(sw.x+.225*sw.y+.205*drift.w);
 return vec4f(h,-slope,breaking);
}
// The outer circle contains every live wave, including its tails. Most
// of the sea and the entire opposite body of water can skip the loop.
fn miamiRing(p:vec3f)->vec4f{
 let reach=miamiWaves[0];
 let offset=p.xz-reach.yz;
 if(reach.x<.5||dot(offset,offset)>reach.w){return vec4f(0.);}
 var out=vec4f(0.);
 let count=u32(reach.x);
 for(var j=0u;j<count;j++){
  let a=miamiWaves[1u+j*2u];
  let q=p.xz-a.xz;
  let r2=dot(q,q);
  let energy=miamiWaves[2u+j*2u];
  if(r2>energy.w||abs(p.y-a.y)>1.){continue;}
  let dist=sqrt(r2+.002);
  let x=dist-energy.y;
  let lobe=1.-.055*x*x;
  if(lobe<=0.){continue;}
  let gain=energy.z*lobe*lobe;
  let size=select(.31,.056,a.y>40.);
  out+=gain*vec4f(size*cos(x*1.06),.48*sin(x*1.06)*q/dist,.83);
 }
 return out;
}
// Each live impact adds a single strip. Its 56 paired, tapered droplets
// leave in fans and fall back onto the same surface as the pressure ring.
fn miamiJet(id:u32,vtx:u32)->VertexOutput{
 var o:VertexOutput;o.at=camera.at-camera.forward;o.shape=vec4f(0.);o.bank=0.;
 let a=miamiWaves[1u+2u*id];
 if(a.w>1.93){return o;}
 let j=array<u32,6>(0u,0u,1u,2u,3u,3u)[vtx%6u];
 let uv=vec2f(f32(j&1u),f32(j>>1u))*2.-1.;
 let slot=vtx/6u;
 let seed=fract(vec4f(f32(slot)+.013*a.x+.149*a.z)*vec4f(.75487766,.56984029,.41421356,.17320508));
 let age=a.w-.118*seed.w;
 let angle=6.283185*(f32(slot>>2u)+.67*seed.x)/14.;
 let dir=vec2f(cos(angle),sin(angle));
 let k=sqrt(miamiWaves[2u+2u*id].x);
 let speed=k*(3.1+5.26*seed.z);
 let y=age*(speed-4.905*age);
 if(age<0.||y<0.){return o;}
 let path=dir*(.29+k*(.77+2.85*seed.y)*age);
 let size=k*(.027+.057*seed.x)*smoothstep(0.,.3,y)*(1.-smoothstep(1.24,1.93,age));
 let light=.48+.47*seed.y;
 let facet=.65*vec2f(uv.x+uv.y,uv.y-uv.x);
 o.at=a.xyz+vec3f(path.x,y,path.y)+size*(camera.right*facet.x+camera.up*facet.y*(1.+.19*abs(speed-9.81*age)));
 o.shape=vec4f(uv,light,4.);
 return o;
}
// Six strips across the bath replace a single flat lid. Degenerate
// triangles join each pair of strips. Use exactly the same vertices
// along the top of the submerged glass to keep even an impact watertight.
fn miamiBath(i:u32,vtx:u32,level:f32)->VertexOutput{
 let lane=vtx/168u;
 let sample=clamp(vtx%168u,1u,166u)-1u;
 let col=sample>>1u;
 let edge=f32(sample&1u);
 let end=i==4u;
 let u=f32(col)/82.;
 var uv=vec2f(u,(f32(2u*i+lane)+edge)/6.);
 if(i==3u){uv=vec2f(u,f32(lane));}
 if(end){uv=vec2f(f32(lane),f32(min(col,6u))/6.);}
 let p=vec2f(35.7,-67.76)+uv*vec2f(16.6,3.92);
 let t=camera.time;
 let ring=miamiRing(vec3f(p.x,41.95+level,p.y));
 // Low seiche from the short walls and a wind ripple travelling across
 // the long face. Do not cross the 13 cm freeboard or an empty floor.
 let phase=vec2f(1.42*p.x+.7*p.y-3.94*t,1.07*p.x-2.41*p.y+5.08*t);
 let h=min(.115,.35*level);
 let push=ring.x+dot(sin(phase),vec2f(.023,.014));
 let high=41.95+level+clamp(push,-h,h);
 var o:VertexOutput;
 if(i>=3u){
  let y=select(41.95,high,edge>.5);
  o.at=vec3f(p.x,y,p.y);
  o.bank=ring.w;
  o.shape=vec4f(f32(lane),high-y,high-41.95,select(2.5,3.,end));
  return o;
 }
 let slope=cos(phase)*vec2f(.023,.014);
 let grad=slope.x*vec2f(1.42,.7)+slope.y*vec2f(1.07,-2.41);
 o.at=vec3f(p.x,high,p.y);
 o.bank=high-41.95;
 o.shape=vec4f(ring.yz-grad,ring.w,2.);
 return o;
}
${cascadeShader}
// Preserve the four outer rows at each end and all extra strips for
// the pool and its spray. Every retained row reads its original wave.
fn coastSeaRow(index:u32,anchor:u32)->u32{
 if(anchor==0u){return index;}
 let lane=clamp(i32(index)-4,0,144);
 return index+u32(lane-clamp(lane-(i32(anchor)-1),0,80));
}
fn vertex(v:VertexInput,k:Thing,strip:u32)->VertexOutput{
 let anchor=miamiSea_anchor(k);
 let i=strip+select(0u,64u,anchor!=0u&&strip>=151u);
 var o:VertexOutput;
 let vtx=v.vertexIndex%336u;
 if(i>=215u){
  let level=miamiSea_level(k);
  let rows=215u+select(0u,5u,level>.012);
  if(i>=rows){
   let splashCount=u32(miamiWaves[0].x);
   if(i>=rows+splashCount){return miamiFall(i-rows-splashCount,vtx);}
   return miamiJet(i-rows,vtx);
  }
  return miamiBath(i-215u,vtx,level);
 }
 let row=coastSeaRow(i+(vtx&1u),anchor);
 let coast=miamiCoast[row];
 let col=miamiCoast[432u+(vtx>>1u)];
 let x=col.x;
 let p=vec2f(x,coast.x);
 o.at=vec3f(x,-.84,coast.x);o.shape=vec4f(0.);o.bank=x-coast.y;
 let extent=max(abs(p.x),abs(p.y));
 if(extent>=340.){
  // The original square edge fell dozens of pixels below the horizon
  // from the towers. Only the unplayable outermost ring rises to the
  // geometric dip of the horizon, sqrt(2 * eye height / Earth radius).
  // Leave swimmers, the playable shelf and every island at true tide.
  if(extent>1100.&&camera.at.y>-.84){
   let toRim=p-camera.at.xz;
   let dip=sqrt(.00000031392246*(camera.at.y+.84)*dot(toRim,toRim));
   o.at.y=max(-.84,camera.at.y-dip);
  }
  return o;
 }
 let line=o.at-camera.at;
 let forward=dot(line,camera.forward);
 // Reject only a point whose adjacent cells are outside the picture.
 // A 12 m guard covers an inner cell plus a splash, and the outer
 // skirt covers every neighbouring cell where the sea can still move.
 let guard=select(12.,156.,extent>188.);
 if(forward< -guard){return o;}
 let reach=max(0.,forward+guard)*tan(.5*camera.fov);
 if(abs(dot(line,camera.up))>reach+guard||
    abs(dot(line,camera.right))>reach*camera.resolution.x/max(1.,camera.resolution.y)+guard){return o;}
 let roll=miamiRoll(p,camera.time,coast,o.bank,col,miamiCoast[216u+row]);
 let ring=miamiRing(o.at);
 // The shoreward face of a breaker tips forward, exposing a thin
 // translucent lip. Carry its bank coordinate with it through the turn.
 let lead=-1.48*roll.y*max(0.,roll.w+.06)*coast.w;
 o.at.x+=lead;o.bank+=lead;
 o.at.y+=roll.x+ring.x;
 o.shape=vec4f(roll.yz+ring.yz,ring.w,roll.w);
 return o;
}
// Distance to the quay at the closest island, including the five Keys.
// Fold only the interval between the first and last of their centres.
fn miamiQuay(p:vec2f,lip:f32)->f32{
 // For points by Ocean Drive, the new coasts are outside every
 // surf and contact band. Only visit the next four boxes elsewhere.
 if(p.x>77.&&p.x<222.&&abs(p.y+10.)<=156.){return max(0.,lip);}
 let main=vec2f(max(-54.-p.x,lip),abs(p.y+10.)-156.);
 let port=abs(p-vec2f(-111.,0.))-vec2f(17.,126.);
 let west=abs(p-vec2f(-205.,-9.))-vec2f(41.,157.);
 let k=clamp(round((p.x+121.)/45.),0.,4.);
 let keys=abs(p-vec2f(45.*k-121.,-204.))-vec2f(17.,18.);
 let x=max(vec4f(0.),vec4f(main.x,port.x,west.x,keys.x));
 let z=max(vec4f(0.),vec4f(main.y,port.y,west.y,keys.y));
 let h=x*x+z*z;
 var near2=min(min(h.x,h.y),min(h.z,h.w));
 if(p.x< -236.||p.y< -215.||p.y>173.){
  let dx=max(vec4f(0.),abs(vec4f(p.x)-vec4f(-334.,-84.5,-113.5,195.))-vec4f(65.,185.5,188.5,84.));
  let dz=max(vec4f(0.),abs(vec4f(p.y)-vec4f(-16.,-321.5,290.5,287.))-vec4f(214.,72.5,76.5,80.));
  let b=dx*dx+dz*dz;
  near2=min(near2,min(min(b.x,b.y),min(b.z,b.w)));
 }
 return sqrt(near2);
}
// Two short wind seas moving at an angle to the swell. A capillary
// train comes into focus only within a few metres of the observer.
// Average each slope away before it is too small to cover a pixel.
struct MiamiWind{slope:vec2f,air:vec2f,fold:vec2f}
fn miamiPatch(q:vec2f)->vec4f{
 return textureSampleLevel(miamiCapillary,repeatSampler,q,0.);
}
fn miamiRipple(p:vec2f,t:f32,pixel:f32,pool:bool)->MiamiWind{
 if(pixel>=2.07){return MiamiWind(vec2f(0.),vec2f(.5),vec2f(.38));}
 let drift=vec2f(.0317*p.x+.0089*p.y,-.0065*p.x+.0257*p.y);
 let low=miamiPatch(drift+vec2f(.0247,-.0038)*t);
 let a=low.z-.5;
 let spin=mat2x2f(vec2f(.832,.555),vec2f(-.555,.832));
 let middle=1.-smoothstep(.043,.48,pixel);
 var eddy=vec4f(.5,.5,.5,.38);
 if(middle>0.){
  eddy=miamiPatch((spin*p)*vec2f(.092,.067)+vec2f(.056,-.027)*t+(low.xy-.5)*.021);
 }
 let b=(eddy.z-.5)*middle;
 // The pool has a reflected standing wave. In open water use the
 // crossing wind components, avoiding a coherent train of stripes.
 var h=(low.x-low.y)*1.86;
 if(pool){h=cos(1.16*dot(p,vec2f(-.961,.275))-3.373*t+1.84*a-.97*b);}
 let spread=1.-smoothstep(.145,1.18,pixel);
 var ripple=(low.xy-.5)*(.134*spread)+(vec2f(-.0288,.00825)*h)*(1.-smoothstep(.45,2.07,pixel));
 ripple+=((eddy.xy-.5)*spin)*(.162*middle);
 var cells=vec2f(low.w,mix(.38,eddy.w,middle));
 var air=vec2f(a*spread,b);
 if(!pool){
  let resolved=1.-smoothstep(.42,2.07,pixel);
  air=vec2f(a,b+.52*(low.y-.5))*resolved;
 }
 if(pixel<.155){
  let detail=1.-smoothstep(.012,.155,pixel);
  let frost=miamiPatch(vec2f(.214*p.x+.157*p.y,.212*p.y-.185*p.x)+vec2f(.121,-.087)*t+eddy.yz*.031);
  ripple+=(frost.yx-.5)*(.128*detail);
  cells.y=mix(cells.y,frost.w,detail);
  air.y+=.41*(frost.z-.5)*detail;
 }
 let gain=select(.58+.76*smoothstep(78.,122.,p.x),.34,pool)*(.96+.53*air.x);
 return MiamiWind(-ripple*gain,.5+air,cells);
}
// Two moving families of refracted arcs are sheared in opposite
// directions. Their intersections focus more light than a single arc.
// Use the same footprint as the ripples so the net fades into distance.
fn miamiLight(q:vec2f,t:f32,pixel:f32,wind:vec2f)->f32{
 if(pixel>=.23){return 0.;}
 let drift=wind-.5;
 let a=miamiPatch(q*.128+drift*.029+vec2f(.028,-.013)*t);
 let b=miamiPatch(vec2f(.173*q.x-.119*q.y,.155*q.y+.109*q.x)+(a.xy-.5)*.034+vec2f(-.009,.025)*t);
 let edge=1.-smoothstep(vec2f(.003),vec2f(.087+.83*pixel),vec2f(a.w,b.w));
 let lines=dot(edge*edge,vec2f(.62,.48))+.93*edge.x*edge.y;
 // Compensate for the widened filter. Without this a receding pool
 // gets twice as bright as the same water close to the eye.
 let energy=(1.-smoothstep(.023,.23,pixel))/(1.+17.4*pixel);
 return lines*(.35+.91*a.z)*energy;
}
// Behind the cuttable side glazing, the apparent position of the floor
// moves with the eye. At a grazing angle the shorter ray sees the air
// across the bath first. The caustics and the tile seams agree at the rim.
fn miamiPool(p:vec3f,eye:vec3f,dusk:f32,t:f32,depth:f32,end:bool,pixel:f32,spray:f32)->vec3f{
 let q=vec2f(select(p.x,p.z,end),p.y);
 let along=select(eye.x,eye.z,end);
 let cosine=abs(select(eye.z,eye.x,end));
 let field=miamiPatch(q*vec2f(.14,.22)+t*vec2f(.014,.062));
 let edge=1.-smoothstep(.009,.041+1.3*pixel,depth+.03*(field.z-.5));
 let dir=.75*vec2f(along,eye.y);
 let inv=inverseSqrt(max(.42,1.-dot(dir,dir)));
 let light=miamiLight(q-dir*inv*min(2.1,.44+depth),t,pixel,field.xy);
 let fringe=1.-smoothstep(0.,.095,field.w);
 let jade=mix(vec3f(.003,.102,.117),vec3f(.012,.485,.443),exp2(-1.88*depth));
 let glow=vec3f(.014,.381,.435)*(.66+.51*field.z);
 let beam=jade*(.77+.39*field.z+.24*cosine)+vec3f(.36,.81,.63)*light;
 let bubbles=clamp(.19*spray*(.7+fringe)*(.9-depth*.38),0.,.82);
 let foam=vec3f(.49,.806,.842)*(1.-.79*dusk);
 return mix(mix(beam,glow,dusk)+foam*edge,foam,bubbles);
}
fn miamiGlass(p:vec3f,eye:vec3f,n:vec3f,dusk:f32,rough:f32,dist:f32,facet:vec4f)->vec3f{
 let ray=reflect(-eye,n);
 let flat=vec3f(-eye.x,eye.y,-eye.z);
 let forward=min(dot(flat,stillPool_camera.forward),dot(ray,stillPool_camera.forward));
 let plane=(camera.at.y+stillPool_camera.at.y)*.5;
 var layer=vec4f(0.);
 if(forward>.001&&stillPool_camera.space==1u&&abs(plane-p.y)<1.65){
  // Broaden the footprint across the projected skyline, retaining
  // the 30 m parallax correction as the mirror takes turns with glass.
  let warp=(ray-flat)*vec3f(.191,facet.w,.191)+facet.xyz;
  let bend=clamp(warp,vec3f(-.104),vec3f(.104));
  let uv=project(p+30.*flat+(dist+30.)*bend,stillPool_camera).xy;
  let margin=min(uv,1.-uv);
  let weight=smoothstep(.002,.042,min(margin.x,margin.y))*smoothstep(.001,.088,forward);
  if(weight>.001){
   layer=textureSampleLevel(stillPool,linearSampler,uv,0.)*weight;
   if(layer.a>.999){return layer.rgb;}
  }
 }
 // A distant pixel covers many small slopes. Reflecting the full
 // cloud radiance from one normal makes each wave a white stripe.
 // Integrate the broad lobe against the live coastal sky instead.
 // The nearby surface, harbour and roof pool keep the photograph.
 let lobe=smoothstep(54.,80.,p.x)*smoothstep(.033,.078,rough);
 var sky=vec3f(0.);
 if(lobe<1.){
  let hemi=normalize(vec3f(ray.x,abs(ray.y)+rough*.35,ray.z));
  sky=panorama(hemi,1.+8.*rough)*mix(vec3f(.72,.827,.948),vec3f(.021,.043,.086),dusk);
 }
 if(lobe>0.){
  // The warm return follows the same solar azimuth as the open sea.
  // Crosswind facets modulate the grazing light, while the sharp
  // solar image is handled by the shadowed specular lobe below.
  let mu=max(0.,dot(ray.xz,vec2f(.79560162,.60582016)));
  let mu2=mu*mu;
  let air=coastScatter().rgb*vec3f(.713,.816,.485);
  let sun=mix(vec3f(.187,.148,.094),vec3f(.678,.249,.089),coastGold());
  let ripple=dot(facet.xyz,vec3f(9.,-14.,6.));
  let tilt=1.13-.43*abs(ray.y)-.32*eye.y+ripple;
  let wash=air*max(.18,tilt)+sun*(mu2*mu2*(1.-dusk));
  sky=mix(sky,wash,lobe);
 }
 return layer.rgb+sky*(1.-layer.a);
}
// A 1.333 index of refraction. The transmitted ray is never tangent
// to the bottom, even at the horizon. Use a stable bound in broken surf.
fn miamiThrough(eye:vec3f,n:vec3f,nv:f32)->vec3f{
 let cosine=.75*nv;
 return -.75*eye+(cosine-sqrt(.4375+cosine*cosine))*n;
}
// The existing opaque depth includes the sand, hulls, collapsing walls
// and individual pieces of rubble. Accept only positions in or under
// the water. Sampling depth needs no full-resolution colour on phones.
fn miamiSounding(p:vec3f,ray:vec3f,estimate:f32)->f32{
 let at=p+ray*(estimate/max(.33,-ray.y));
 let axial=dot(at-camera.at,camera.forward);
 if(axial<.04){return estimate;}
 let uv=project(at,mainCamera).xy;
 if(any(uv<=vec2f(.001))||any(uv>=vec2f(.999))){return estimate;}
 let hit=keptRange(vec2i(uv*eyePixels()));
 if(hit>0.&&hit<axial+10.){
  let gap=p.y-camera.at.y-(at.y-camera.at.y)*(hit/axial);
  if(gap>=-.01&&gap<estimate+2.){
   let fade=min(uv,1.-uv);
   return mix(estimate,max(0.,gap),smoothstep(.002,.04,min(fade.x,fade.y)));
  }
 }
 return estimate;
}
struct MiamiShelf{rgb:vec3f,depth:f32,slopes:vec2f}
// In the shallows, intersect the refracted ray with the actual slope
// of the sand. Farther out, alternate pale carbonate banks and turtle
// grass before the floor drops away to the blue of the open channel.
fn miamiBed(p:vec3f,ray:vec3f,bank:f32,d:f32,east:f32,t:f32,pixel:f32,wind:MiamiWind,power:f32)->MiamiShelf{
 let lengthen=1./max(.37,-ray.y);
 // A negative distance only makes sense on the uprush. Use the
 // nearest quay round both headlands, not an endless strip of sand.
 let shore=bank+min(0.,d)*(1.-smoothstep(151.,156.,abs(p.z+10.)));
 let floorY=max(.018,(.06+.125*shore+(p.y+.84))/(1.-.125*ray.x*lengthen));
 let shelf=mix(3.8+min(12.,bank*.65),min(13.,floorY),east);
 let near=(1.-smoothstep(4.,10.,bank))*(1.-smoothstep(.14,.32,pixel));
 var depth=shelf;
 if(near>0.){depth=mix(shelf,miamiSounding(p,ray,shelf),near);}
 let q=p.xz+ray.xz*(depth*lengthen);
 let bed=miamiPatch(vec2f(.0067*q.x+.0032*q.y,.0041*q.y-.0021*q.x));
 let drift=bed.z-.5;
 // Sand fans can rise out of the channel, never through the surface.
 let drop=min(1.,.031*bank);
 let channel=mix(vec3f(.006,.043,.063),vec3f(.002,.079,.13),east);
 let blue=channel*(.81+.38*bed.z);
 // Bound the closest fan of sand before sampling it. If even that
 // one is below the blue extinction depth, no bottom light gets out.
 let limit=mix(8.,10.2,east);
 if((depth+drop*(drift*6.-.87))*lengthen>=limit){return MiamiShelf(blue,depth,bed.xy);}
 let fans=miamiPatch(vec2f(.0161*q.x-.0091*q.y,.0234*q.y+.0118*q.x)+bed.xy*.087);
 let metres=max(.01,depth+drop*(drift*6.+1.74*(fans.y-.5)))*lengthen;
 let turquoise=mix(vec3f(.006,.122,.123),vec3f(.007,.295,.234),east);
 let light=1.-smoothstep(1.,limit,metres);
 let scatter=mix(blue,turquoise,light);
 // Once the bottom has vanished from all three transmission bands
 // its grass, sand, caustics and exponential attenuation also vanish.
 if(metres>=4.8){return MiamiShelf(scatter,depth,bed.xy);}
 let grass=smoothstep(.47,.8,.58*bed.z+.42*fans.z+.21*(bed.y-.5));
 let sand=vec3f(.438,.436,.326)*(.86+.22*fans.x+.24*drift);
 let marl=mix(vec3f(.062,.218,.183),sand,east);
 let plate=mix(marl,vec3f(.007,.161,.121),grass*smoothstep(.31,1.62,depth));
 var caustic=0.;
 if(metres<4.5&&power>.01){
  caustic=miamiLight(q,t,pixel,wind.air)*(1.-smoothstep(2.,4.5,metres))*power;
 }
 let bottom=plate+vec3f(.235,.428,.283)*caustic;
 let transmitted=seaTransmission(metres)*(1.-smoothstep(.06,4.8,metres));
 return MiamiShelf(mix(scatter,bottom,transmitted),depth,bed.xy);
}
// The crest throws a thin white edge ahead of a broken wake. Filter the
// holes by their projected width before the fine film can shimmer.
fn miamiFoam(p:vec2f,d:f32,roll:vec2f,bank:f32,depth:f32,pixel:f32,wind:MiamiWind)->f32{
 let peak=roll.x+dot(wind.air-.5,vec2f(.65,.33));
 let whitecap=.552*smoothstep(1.034,1.317,peak)*smoothstep(81.,113.,p.x);
 if(bank>25.){return whitecap;}
 let coast=(1.-smoothstep(152.,159.,abs(p.y+10.)))*smoothstep(-5.,-1.9,d);
 // The trough carries neither a lip nor a wake. Skip its two film
 // profiles unless the wash is still in reach of the wet shoreline.
 let run=peak+2.53*roll.y;
 let deep=depth>=.267;
 if(((coast<=0.)&(bank>1.6))|((max(peak,run)<=.155)&deep)){return whitecap;}
 let width=min(.86,pixel);
 // Pull the advancing lip apart along the two moving ripple fields.
 // Opposite shear opens dark windows in the film behind it.
 let curl=dot(wind.slope,vec2f(1.34,-1.21));
 let film=abs(wind.fold+vec2f(1.21,-2.16)*curl-vec2f(.127,.221));
 let cells=1.-smoothstep(vec2f(.014),vec2f(.094+.097*width),film);
 let lace=mix(dot(cells,vec2f(.597,.652)),.233,smoothstep(.32,.79,width));
 // Peak height decides when a section breaks. Only the narrow strip
 // where the crest pitches forward can carry an unbroken white edge.
 let lip=clamp(1.08-9.6*abs(roll.y+.062+curl),0.,1.)*smoothstep(.378,.897,peak);
 let wake=smoothstep(.155,.955,run);
 let breaker=mix(.95*lip,1.,min(.935,(.917*lace+.063)*wake));
 let surf=mix(breaker,whitecap,smoothstep(11.5,25.,d));
 if(deep){return mix(whitecap,surf,coast);}
 let rim=1.-smoothstep(.014,.021+.037*wind.air.x+.059*width,depth);
 let drift=(1.-smoothstep(.025,.267,depth))*lace;
 let edge=(.539+.301*wind.air.y+.21*lace)*rim;
 return mix(whitecap+.145*drift,max(surf,max(edge,.72*drift)),coast);
}
// At sea beyond the last islands, short ripples and individual windows
// no longer resolve. One filtered wind field replaces mirror projection,
// local and district shadows, the seabed, sky lookup and specular BRDF.
// The colour of the horizon follows sun bearing and the five-minute sky.
fn miamiOffing(p:vec2f,eye:vec3f,dist:f32,t:f32,dusk:f32)->vec3f{
 let nearby=1.-smoothstep(468.,889.,dist);
 let visible=nearby*smoothstep(.002,.061,eye.y);
 var gust=vec4f(.5,.5,.5,0.);
 if(visible>0.){
  // Crossing currents turn the fetch gradually in world space, so the
  // same crest cannot march across the horizon in a straight line.
  let q=vec2f(.00303*p.x-.00157*p.y,.001538*p.y+.000798*p.x);
  let stream=q+q.yx*q.yx*vec2f(.067,-.031);
  gust=textureSampleLevel(miamiWindSea,repeatSampler,stream+vec2f(.0087,-.00046)*t,0.);
  // Resolve cat's paws across a broad fetch. A patch of disturbed
  // water carries streaks of broken specular light across the
  // prevailing wind. Filter them out before they can shimmer.
  let detail=visible*(1.-smoothstep(315.,740.,dist));
  if(detail>0.){
   let chop=vec2f(.0156*p.y+.0063*p.x,.0107*p.x-.0049*p.y);
   let wake=textureSampleLevel(miamiWindSea,repeatSampler,chop+gust.xy*.121+vec2f(-.002,.024)*t,0.);
   gust.z=mix(gust.z,wake.z,.45*detail);
   gust.w=mix(gust.w,3.*wake.w*gust.w,.82*detail);
  }
 }
 let swell=(gust.z-.5)*visible;
 // The air column thickens rapidly just above the geometric dip.
 // Limit that veil where a swimmer sees shallows at the same angle.
 let haze=1./(fma(eye.y,fma(31.,eye.y,6.6),fma(.206,nearby-visible-swell,1.008)));
 // Use the sky's horizontal bearing. The pole is never visible from
 // the sea, so the projected solar lobe can fall off with elevation.
 let mu=max(0.,dot(eye.xz,vec2f(-.79560162,-.60582016)));
 let mu2=mu*mu;
 let sun=mu2*mu2;
 let gold=coastGold();
 let scattered=vec3f(.558,.779,1.025);
 let amber=vec3f(1.146,.782,.924)+vec3f(.78,.237,.155)*sun;
 let veil=mix(scattered,amber,gold);
 let water=vec3f(.013,.079,.143)*(.94+.85*swell)+vec3f(.035,.064,.089)*sun;
 let tint=mix(water,veil,haze*haze);
 let foam=gust.w*visible;
 let white=mix(vec3f(.27,.362,.423),vec3f(.511,.317,.183),gold);
 let day=tint+white*(foam*.64+sun*sun*.121);
 let night=vec3f(.001,.007,.016)+vec3f(.00669,.01392,.0451)*haze;
 return mix(day,night,dusk);
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;
 let t=camera.time;
 let dusk=nightfall();
 if(c.shape.w>3.5){
  if(c.shape.w>4.5){return miamiFallColour(c,dusk);}
  let edge=clamp(1.-.39*dot(c.shape.xy,c.shape.xy),.14,1.);
  return vec4f(mix(vec3f(.913,1.132,1.173),vec3f(.034,.091,.136),dusk)*c.shape.z*edge,1.);
 }
 let delta=camera.at-p;
 let dist=max(.001,length(delta));
 let eye=delta/dist;
 let metre=dist*camera.fov/max(1.,camera.resolution.y);
 if(c.shape.w>2.25){
  let side=miamiPool(p,eye,dusk,t,c.shape.y,c.shape.w>2.75,metre,c.bank);
  return vec4f(aerial(side,p),1.);
 }
 let pool=c.shape.w>1.5;
 let pixel=metre/max(.015,abs(eye.y));
 // The distant sea has no mirror, shadows or contact foam. In
 // the outer districts, keep the full surface around the swimmer
 // and across nearby canals too. Even the end of the longest
 // bridge can resolve the sunlight reflected from the other bank.
 let beyond=max(max(p.x-104.,abs(p.z+12.)-156.),-p.x-242.);
 let offshore=select(0.,smoothstep(58.,164.,beyond)*smoothstep(105.,184.,dist),eye.y>=0.);
 var ocean=vec3f(0.);
 if(offshore>0.){
  ocean=miamiOffing(p.xz,eye,dist,t,dusk);
  if(offshore>=1.){return vec4f(ocean,1.);}
 }
 let wind=miamiRipple(p.xz,t,pixel,pool);
 let attenuation=select(1.-.39*smoothstep(.26,2.24,pixel),1.,pool);
 let gradient=wind.slope+c.shape.xy*attenuation;
 let n=normalize(vec3f(gradient.x,1.,gradient.y));
 let nv=dot(n,eye);
 if(eye.y<-.001&&nv<-.001){
  // From below, the entire sky is squeezed into a 97 degree cone.
  // Outside the critical angle the surface reflects the darker water.
  // The existing underwater grade handles haze along the path to the eye.
  let inside=min(1.,-nv);
  let veil=vec3f(.007,.117,.153)*(.68+.64*wind.air.x)*(1.-.91*dusk);
  var roof=veil;
  if(inside>.663){
   let sky=refract(-eye,-n,1.333);
   let outside=panorama(sky,1.36)*vec3f(.29,.65,.76)*(1.-.93*dusk);
   roof=mix(veil,outside,smoothstep(.663,.743,inside));
  }
  if(pool&&camera.at.y<41.95){
   // The laminated bottom admits the light from the street. Reuse the
   // two refracted wavefronts already sampled for the normal. Their
   // glow dies with the water column and the deck lights take over at dusk.
   let net=1.-smoothstep(vec2f(.006),vec2f(.103+.36*pixel),wind.fold);
   let arcs=dot(net*net,vec2f(.51,.36))*(1.-smoothstep(.061,.49,pixel))/(1.+4.8*pixel);
   let fill=mix(vec3f(.008,.315,.337),vec3f(.006,.243,.352),dusk);
   let jade=fill*(.58+dot(wind.air,vec2f(.59,.25)))+vec3f(.22,.69,.62)*arcs;
   roof=mix(roof,jade,min(1.,c.bank*.82)*(.56+.23*dusk));
  }
  return vec4f(roof,1.);
 }
 let facing=clamp(nv,.02,1.);
 let nl=clamp(dot(n,cityFxSun.xyz),0.,1.);
 var sunshine=.91;
 let district=p-districtDepth_camera.at-districtDepth_camera.forward*295.;
 if(dusk<1.&&dot(district,district)<179776.){
  let local=p-cityFxDepth_camera.at-cityFxDepth_camera.forward*82.;
  if(dot(local,local)>11664.){sunshine=districtSun(p,vec3f(0.,1.,0.));}
  else{sunshine=sunlit(p,vec3f(0.,1.,0.));}
 }
 let power=sunlightPower()*sunshine*(1.-dusk);
 var base=vec3f(.002,.079,.13);
 var foam=c.shape.z*(.32+.75*wind.air.y);
 let ray=miamiThrough(eye,n,facing);
 var facet=vec4f(0.,0.,0.,.367);
 var view=facing;
 if(pool){
  // Stop at the first face of the basin. Draw the mosaic in metres
  // along that face, so the grout bends round the corner underwater.
  let side=sign(ray.xz);
  let edge=(vec2f(8.3,1.96)+side*(vec2f(44.,-65.8)-p.xz))/max(abs(ray.xz),vec2f(.0001));
  let bottom=c.bank/max(.33,-ray.y);
  let reach=min(min(edge.x,edge.y),bottom);
  let hit=p+ray*reach;
  var q=hit.xz;
  if(reach<bottom){q=vec2f(select(hit.x,hit.z,edge.x<edge.y),hit.y);}
  let tile=abs(fract(q*6.25)-.5);
  let clear=1.-smoothstep(.019,.073,pixel);
  let grout=clear*(1.-smoothstep(.011,.027+pixel*4.,min(tile.x,tile.y)));
  let mosaic=mix(.5,miamiPatch((floor(q*6.25)+.5)*.037).z,clear);
  let lamp=vec3f(.008,.324,.401)*(1.+.19*cos(hit.x*1.76));
  let bed=mix(vec3f(.007,.219,.253),vec3f(.029,.558,.536),mosaic);
  let light=miamiLight(q,t,pixel,wind.air);
  let wet=bed*(.62+.7*power)+vec3f(.362,.842,.576)*light*(.23+.77*power);
  base=mix(wet,lamp,dusk)+vec3f(.069,.106,.136)*grout;
  base=mix(vec3f(.009,.238,.327),base,seaTransmission(max(0.,reach)));
 }else{
  let d=c.bank;
  let bank=miamiQuay(p.xz,d);
  if(bank<133.){
   let atlantic=smoothstep(61.,90.,p.x);
   let bed=miamiBed(p,ray,bank,d,atlantic,t,pixel,wind,power);
   let shelf=1.-smoothstep(94.,133.,bank);
   base=mix(base,bed.rgb,shelf);
   foam+=miamiFoam(p.xz,d,c.shape.wx,bank,bed.depth,metre+.43*pixel,wind);
   // A grazing footprint loses the short wind field before its wide
   // reflected facades disappear. Reuse the two longer slope channels
   // already filtered at the refracted position. Transfer only the
   // resolvable band outside the surf, and let it go again at the rim.
   if(bank>25.&&atlantic>0.){
    let band=clamp(min(pixel-.68,5.8-pixel)*.72,0.,1.);
    let windage=band*clamp((bank-25.)*.0625,0.,1.)*atlantic*shelf;
    let chop=(bed.slopes-.5)*(windage*(1.+.39*c.shape.w));
    let lift=dot(chop,eye.xz);
    let across=chop*(.211*eye.y);
    // Suppress the vertical excursion of unresolved facets before
    // projection. Keep their crosswind deflection and grazing glints.
    facet=vec4f(across.x,.016*lift,across.y,.367-.2305*windage);
    view=facing+.102*lift+.049*windage;
   }
  }
  let back=clamp(.12-1.34*dot(eye,cityFxSun.xyz),0.,1.);
  let crest=smoothstep(.003,.028,dot(n.xz,n.xz));
  let scatter=vec3f(.004,.168,.129)*back*back*crest*power;
  base=(base*(.37+.61*power)+scatter)*mix(vec3f(1.),vec3f(.051,.114,.157),dusk);
 }
 let rough=mix(.031,.128,smoothstep(.022,.93,pixel));
 let mirror=miamiGlass(p,eye,n,dusk,rough,dist,facet);
 let fresnel=seaSchlick(view);
 let strength=fresnel*.93+.038*(1.-view);
 let reflection=mix(base,mirror,strength);
 let warm=mix(vec3f(1.,.887,.69),vec3f(1.31,.701,.326),coastGold());
 let spec=seaGGX(n,eye,cityFxSun.xyz,facing,nl,rough);
 let glitter=warm*min(14.,3.07*spec*power);
 let skyFoam=select(vec3f(.439,.481,.502),vec3f(.367,.521,.611),pool);
 let white=skyFoam*(.75+.37*wind.air.x)+power*warm*(.36+.74*nl);
 let spray=mix(white,vec3f(.021,.044,.061),dusk);
 let surface=mix(reflection+glitter,spray,clamp(foam,0.,.99));
 let out=mix(surface,aerial(surface,p),.19+.81*smoothstep(76.,415.,dist));
 return vec4f(mix(out,ocean,offshore),1.);
}
`;
