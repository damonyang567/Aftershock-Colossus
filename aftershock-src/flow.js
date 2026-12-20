// The simulation supplies volume, velocity and free-surface slope.
// Stretched droplets, sheets of running water and the open reservoir
// share a draw. Only sub-packet spray and capillary ripples are optical.
import {state as s} from './state.js';
import {drops,splashes} from './games/squall.js';
import {send} from './send.js';
import {wet} from './memory.js';
import {DROPS,TILES} from './solid/wire.js';
import {PITCH} from './solid/drainage.js';
import {U} from './solid/runs.js';
import {standby,aside,citySpan} from './standby.js';
export const schema={count:'u32',front:'u32'};
export const local=true;
export const pointerEvents='none';
export const instances='flow_count';
// Reuse the shared diagonal of the two triangles in every instance.
export const vertexCount=4;
const feed=new Float32Array(0);
export const buffers={spillway:feed};
export const pipeline={topology:'triangle-strip',depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
const view=standby(citySpan(spawn({flow:{count:0,front:0},at:[aside,0,13,0],size:[352,184,380]})),t=>t.flow.count);
let prev=null,oldRows=0,sheet=null;
// The simulation shares corner heights. Share slopes and splash intensity
// there too, so sunlight and foam don't outline individual drainage cells.
// Keep four same-floor neighbours after the original rows, in the same
// buffer. A zero is dry, otherwise the value is one plus the tile index.
const places=new Map(),keys=[],added=[];
// Match Drainage's column and floor spacing. Overlapping floors can
// have independent water levels at the very same x and z.
const stride=2048,offsets=[-1,1,-stride,stride];
let links=null,low=Infinity,high=-1;
function changedLink(i){
 low=Math.min(low,i);high=Math.max(high,i);
}
function linkTile(i,key,add){
 if(add)places.set(key,i);else places.delete(key);
 changedLink(i);
 for(let side=0;side<4;side++){
  const j=places.get(key+offsets[side]);
  links[i*4+side]=add&&j!==undefined?j+1:0;
  if(j===undefined)continue;
  links[j*4+(side^1)]=add?i+1:0;
  changedLink(j);
 }
}
function shoreline(tiles){
 if(!tiles){
  if(keys.length){places.clear();keys.length=0;links=null;}
  return;
 }
 if(!links)links=new Float32Array(TILES*4);
 // Retire old positions before reusing slots, including on a rewind.
 const first=wet.first,end=Math.min(tiles,wet.last+1);
 for(let i=tiles;i<keys.length;i++)if(keys[i]!=null)linkTile(i,keys[i],false);
 keys.length=tiles;
 for(let i=first;i<end;i++)if(wet.rows[i]){
  const k=i*8;
  const key=sheet[k+3]<0?Math.floor(sheet[k]/PITCH)+stride*Math.floor(sheet[k+2]/PITCH)+stride*stride*Math.round(sheet[k+1]*U):null;
  if(keys[i]===key)continue;
  if(keys[i]!=null)linkTile(i,keys[i],false);
  keys[i]=key;
  if(key!=null)added.push(i);
 }
 for(const i of added)linkTile(i,keys[i],true);
 added.length=0;
 const stop=Math.min(tiles,high+1);
 if(stop>low)send(feed,links,low*4,(stop-low)*4,(DROPS+TILES)*8);
 low=Infinity;high=-1;
}
export function step(t,dt){
 const rows=s.rainRows||0;
 if(s.water===prev&&s.pools===sheet&&wet.last<0&&(!sheet||sheet.length===keys.length*8)){
  if(rows!==oldRows)t.flow.count+=rows-oldRows;
  oldRows=rows;return;
 }
 oldRows=rows;
 // Tanks and airborne parcels come first. Keep all seven spray
 // lanes in order, then draw each surface tile with just one quad.
 const front=s.water?s.water.length/8:0,tiles=s.pools?s.pools.length/8:0;
 t.flow.front=front;t.flow.count=7*front+tiles+rows;
 if(front&&s.water!==prev)send(feed,s.water,0,s.water.length);
 // An update to this file begins with none of them on the GPU.
 if(tiles>keys.length)wet.mark(keys.length,tiles);
 prev=s.water;sheet=s.pools;
 shoreline(tiles);
 // The tiles that changed, and the still ones between two of them where
 // those cost less than a second transfer.
 const end=Math.min(tiles,wet.last+1);
 for(let i=wet.first;i<end;){
  let to=i+1;
  for(let k=to;k<end&&k-to<=512;k++)if(wet.rows[k])to=k+1;
  send(feed,sheet,i*8,(to-i)*8,DROPS*8);
  i=to;while(i<end&&!wet.rows[i])i++;
 }
 wet.rows.fill(0);wet.first=Infinity;wet.last=-1;
}
export const shader=`
var<storage,read> spillway:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,flowInfo:vec4f,values:vec4f}
var<storage,read> stormFilaments:array<vec4f>;
// Overlapping volumes, one close enough to cross the near plane,
// the other reaching across the street. Wrap only the far boundaries.
fn rainDice(id:u32)->vec4f{
 var v=id*vec4u(3251u,4871u,12829u,17011u)+vec4u(1393u,79591u,1963u,3481u);
 v=(v^(v>>vec4u(16u)))*vec4u(0x7feb352du);
 v=(v^(v>>vec4u(15u)))*vec4u(0x846ca68bu);
 return vec4f((v^(v>>vec4u(16u)))&vec4u(16777215u))*(1./16777216.);
}
// Test the entire swept drop before looking up lamps or roofs. The
// farthest possible shutter endpoint is 17.5 cm from the centre.
// Include the line width as well, so a sliver can cross a lens edge.
fn beyondLens(offset:vec3f,pad:f32)->bool{
 if(camera.fov<=0.){return false;}
 let safe=dot(offset,camera.forward)+pad;
 let height=safe*tan(camera.fov*.5);
 let box=vec2f(height*camera.resolution.x/camera.resolution.y,height)+pad;
 return any(abs(vec2f(dot(offset,camera.right),dot(offset,camera.up)))>box);
}
// On the last half metre of fall and the return arc the beads
// pick up the same light cut off by a bumper, a wall or a shed.
fn streetDropLight(p:vec3f)->vec3f{
 let dusk=nightfall();let up=vec3f(0.,1.,0.);
 let axis=(camera.at-p)*inverseSqrt(max(1.e-8,dot(camera.at-p,camera.at-p)));
 var spill=localLighting(p,up)*.93+firelight(p,up)*.41;
 if(dusk>.001){
  spill+=passingLight(p,up,axis,vec3f(0.),1.,0.,true)*(dusk*3.63);
 }
 let air=mix(vec3f(.907,.963,1.02),vec3f(.229,.301,.389),dusk);
 return air+min(spill,vec3f(2.317))+lightningFlash()*vec3f(.826,1.,1.12);
}
fn rainVertex(i:u32,uv:vec2f)->VertexOutput{
 var o:VertexOutput;o.uv=uv;
 o.at=camera.at-camera.forward;
 let t=stormTime();
 if(i>=${drops+splashes}u){
  // A world-space ribbon per branch. Buildings and the bridge can
  // eclipse the channel. The flash through cloud is a separate light.
  let addr=(i-${drops+splashes}u)*2u;
  let a=stormFilaments[addr];let b=stormFilaments[addr+1u];
  let dir=normalize(b.xyz-a.xyz+vec3f(.00001));
  let r=normalize(cross(camera.forward,dir)+camera.right*.00001);
  let width=.74+.516*a.w;
  o.at=select(a.xyz,b.xyz,uv.y>0.)+r*width*uv.x+.197*dir*uv.y;
  o.values=vec4f(-103.,a.w,b.w,cityFxWeather[3].z);
  return o;
 }
 if(i>=${drops}u){
  // A 48 x 48 patch with the four unused 8 x 8 corners removed.
  // The view follows the player, the centres remain fixed in the road.
  let id=i-${drops}u;
  let bank=(id&511u)>>5u;
  let line=vec2i(i32(id%48u)-24,i32(id/48u)-16);
  let wing=vec2i(i32(id&31u)-16,i32(bank)+select(-24,8,bank>=8u));
  let cell=floor(camera.at.xz*2.537)+vec2f(select(line,wing,id>=1536u));
  var strike=rainStrike(cell,t*1.757);
  let arriving=strike.z>.886;
  if(strike.z>.238&&!arriving){return o;}
  let until=(1.-strike.z)/1.757;
  if(arriving){strike=rainStrike(cell,t*1.757+1.);}
  let xz=(cell+.304+strike.xy)/2.537;
  let q=vec3f(xz.x,.007,xz.y);
  let d=distance(camera.at,q);
  if(d>8.48||d<.4||exposedToSky(q+vec3f(0.,.445,0.))<.5){return o;}
  let size=fract(dot(strike.xy,vec2f(17.316,5.617)));
  let wet=1.-smoothstep(3.65,8.48,d);
  if(arriving){
   let velocity=vec3f(.209,-1.,.086)*(6.63+3.61*size);
   let previous=q-velocity*until;
   let width=max(.0016+.0011*size,camera.fov*d*.86/camera.resolution.y);
   if(beyondLens(previous-camera.at,.083+width)){return o;}
   let side=normalize(cross(previous-camera.at,velocity)+.00001*camera.right);
   let shutter=min(until,.0076);
   o.at=previous+velocity*uv.y*shutter+side*uv.x*width;
   o.values=vec4f(-101.,wet*min(1.,.0034/width)*(.44+.41*size)*(1.-smoothstep(.039,.0648,until)),size,0.);
   o.flowInfo=vec4f(streetDropLight(previous),1.);
   return o;
  }
  if(beyondLens(q-camera.at,.086)){return o;}
  let age=strike.z/.238;
  let lift=.022+.024*size;
  let spread=.034+.022*size;
  let windage=.011*age;
  o.at=q+camera.right*(uv.x*spread)+vec3f(windage,(uv.y+1.)*.5*lift,.38*windage);
  o.values=vec4f(-102.,age,wet,size);
  o.flowInfo=vec4f(streetDropLight(q+vec3f(0.,.028,0.)),d*camera.fov/camera.resolution.y/spread);
  return o;
 }
 let dice=rainDice(i);
 let wind=cityFxWeather[3].y;
 let far=i>=16384u;
 let span=select(vec3f(19.,13.,19.),vec3f(55.,27.,55.),far);
 let velocity=vec3f(.209+.073*(dice.z-.5),-1.,.086+.074*(dice.x-.5))*(6.52+3.9*dice.w);
 let rest=(dice.xyz-.5)*span;
 let loc=rest+velocity*t;
 let point=loc+round((camera.at-loc)/span)*span;
 let offset=point-camera.at;
 let dist=length(offset);
 let end=select(10.37,28.6,far);
 let fade=(1.-smoothstep(end*.672,end,dist))*smoothstep(.49,2.15,dist);
 if(fade<.008||dot(camera.forward,offset)<.115||point.y< -.46){return o;}
 let radius=max(.00157+.00185*dice.z,dist*camera.fov*.964/camera.resolution.y);
 if(beyondLens(offset,.186+radius)||exposedToSky(point+vec3f(.0,.176,.0))<.5){return o;}
 let side=normalize(cross(offset,velocity)+.00001*camera.right);
 let trail=velocity+vec3f(wind*7.1-1.26,0.,.20);
 let shutter=.0083+.0075*dice.y;
 o.at=point+uv.x*side*radius+trail*shutter*uv.y;
 let density=fade*min(1.,.00365/radius)*(.31+.69*dice.w);
 let dusk=nightfall();
 var light=mix(vec3f(.543,.627,.678),vec3f(.153,.24,.317),dusk);
 if(dist<13.){light+=min(vec3f(1.43),localLighting(point,-camera.forward))*.59;}
 light+=lightningFlash()*vec3f(.91,1.02,1.157);
 o.values=vec4f(-101.,density,dice.z,0.);
 o.flowInfo=vec4f(light,1.);
 return o;
}
fn rainImage(uv:vec2f,a:vec4f,light:vec4f)->vec4f{
 if(a.x< -102.5){
  let r=abs(uv.x);
  let pulse=exp(-a.w*(11.-a.z*6.39))*a.y;
  let core=exp(-r*r*(56.-a.z*26.));
  let halo=exp(-r*3.74);
  let col=vec3f(.614,.759,1.)*(6.61*core+halo*1.27)*pulse;
  return vec4f(col,0.);
 }
 if(a.x< -101.5){
  // Short-lived ejecta, each with its own lateral speed and ballistic
  // arc. The lower rim collapses well before the last beads return.
  let p=vec2f(uv.x,(uv.y+1.)*.5);
  let u=a.y;let r=.073+min(.096,light.w*.63);
  let seed=fract(a.w*vec2f(14.391,23.837));
  let t=u*(.81+.19*seed.x);
  let x=select(-1.,1.,a.w>.5);
  let top=vec2f(x*(seed.y-.5)*t,3.66*t*(1.-t));
  let left=vec2f(-(.06+u*(.47+.36*seed.x)),max(0.,2.7*u*(.48+.39*seed.y-u)));
  let right=vec2f(.083+u*(.56+.29*seed.y),max(0.,2.96*u*(.52+.3*seed.x-u)));
  let ha=(p-top)*vec2f(1.,.65);let hb=p-left;let hc=p-right;
  let drops=vec3f(dot(ha,ha),dot(hb,hb),dot(hc,hc));
  let beads=dot(1.-smoothstep(vec3f(0.),r*r*vec3f(1.4,.85,.96),drops),vec3f(.91,.74,.63));
  let arc=.074+.51*sqrt(u);
  let lip=abs(p.x)/arc;
  let base=max(0.,1.-dot(vec2f(lip,p.y*4.8),vec2f(lip,p.y*4.8)));
  let mist=base*base*max(0.,1.-2.5*u);
  let age=(1.-smoothstep(.26,1.,u))*smoothstep(0.,.053,u);
  let alpha=(beads*.457+mist*.314)*(.59+.41*a.w)*age*a.z*downpour();
  return vec4f(light.xyz*alpha,alpha*.68);
 }
 let edge=1.-smoothstep(.076,1.,abs(uv.x));
 let tip=smoothstep(.0,.78,1.-abs(uv.y));
 let alpha=downpour()*edge*(.154+.846*tip)*a.y*.455;
 return vec4f(light.xyz*alpha,alpha*.57);
}
fn flowLinks(tile:u32)->vec4u{
 return vec4u(spillway[${2*(DROPS+TILES)}u+tile]);
}
fn vertex(v:VertexInput,t:Thing,k:u32)->VertexOutput{
 let rows=select(0u,${drops+splashes}u,downpour()>0.)+u32(cityFxWeather[3].w);
 if(k<rows){
  let ix=v.vertexIndex%4u;
  return rainVertex(k,vec2f(f32(ix&1u),f32(ix>>1u))*2.-1.);
 }
 let index=k-rows;
 let front=u32(flow_front(t));
 let airborne=index<front*7u;
 let i=select(${DROPS}u+index-front*7u,index/7u,airborne);
 let a=spillway[2u*i];let b=spillway[2u*i+1u];
 let j=v.vertexIndex%4u;
 let uv=vec2f(f32(j&1u),f32(j>>1u))*2.-1.;
 let packet=a.w>0.&&a.w<9.;
 let spray=select(0u,index%7u,airborne);
 var outP=a.xyz;var data=b;
 var attr=vec4f(a.w,a.y,0.,0.);
 if(packet){
  let side=normalize(cross(camera.forward,b.xyz)+camera.right*.0031);
  let longAxis=normalize(cross(side,camera.forward));
  let lane=f32(spray);
  let index=floor(b.w/8.);
  let k=floor(b.w-index*8.);
  let age=fract(b.w)/.12;
  let seed=cityFxHash(vec2f(index+1.,lane*7.46+1.));
  let phase=cityFxHash(vec2f(index+31.,lane*3.128+5.823));
  let angle=6.283*phase;
  let size=select(1.,1.33,k==2.);
  let mist=clamp(age*.82,.0,1.);
  var width=a.w*mix(.76,.23,mist);
  var lengthwise=width+min(.27,length(b.xyz)*.0175);
  attr.z=seed;attr.w=age;
  if(spray!=0u){
   let ring=sqrt(seed)*a.w*(.69+mist*6.81);
   outP+=side*ring*sin(angle)+longAxis*ring*cos(angle)+b.xyz*(phase-.5)*.019;
   width=a.w*(.054+.243*seed)*(1.-.62*mist);
   lengthwise=width*1.33+min(.074,length(b.xyz)*(.0027+.0047*phase));
   attr.w=-.001-age;
  }
  outP+=side*width*size*uv.x+longAxis*lengthwise*size*uv.y;
 }else if(spray==0u&&a.w!=0.){
  if(!airborne){
   // Take a centred difference across the corner, using a one-sided
   // slope at the water's edge. The opposite tile can also supply a
   // missing sample at an inside corner of the advancing front.
   let links=flowLinks(i-${DROPS}u);
   let sx=j&1u;let sz=2u+(j>>1u);
   let x=links[sx];let z=links[sz];
   var diag=0u;var speed=a.w;var count=1.;
   var across=vec2f(b[j]);
   if(x!=0u){
    let row=2u*(${DROPS-1}u+x);
    across.x=spillway[row+1u][j];speed+=spillway[row].w;count+=1.;
    diag=flowLinks(x-1u)[sz];
   }
   if(z!=0u){
    let row=2u*(${DROPS-1}u+z);
    across.y=spillway[row+1u][j];speed+=spillway[row].w;count+=1.;
    if(x==0u){diag=flowLinks(z-1u)[sx];}
   }
   if(diag!=0u){
    let row=2u*(${DROPS-1}u+diag);
    speed+=spillway[row].w;count+=1.;
    if(x==0u){across.x=spillway[row+1u][j^2u];}
    if(z==0u){across.y=spillway[row+1u][j^1u];}
   }
   let width=select(vec2f(1.),vec2f(2.),vec2u(x|diag,z|diag)!=vec2u(0u));
   let slope=uv*(across-vec2f(b[j^1u],b[j^2u]))/width;
   data=vec4f(slope,min(1.,(4.-count)*.5),0.);
   attr.x=speed/count;
   attr.z=select(0.,uv.x,x==0u);attr.w=select(0.,uv.y,z==0u);
  }
  let span=select(${PITCH*.5},a.w-10.,a.w>9.);
  let depth=b[j];
  outP+=vec3f(uv.x*span,.0028+depth,uv.y*span);
 }
 var o:VertexOutput;
 o.at=outP;o.uv=uv;o.flowInfo=data;o.values=attr;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 if(c.values.x< -100.){return rainImage(c.uv,c.values,c.flowInfo);}
 let uv=c.uv;let vel=c.flowInfo;
 let w=c.values.x;let pos=c.at;
 let t=camera.time;
 let delta=camera.at-pos;
 let dist=max(.001,length(delta));
 let V=delta/dist;
 var N=vec3f(0.,1.,0.);
 var alpha=.51;var foam=0.;var depthM=.12;
 var normalCut=0.;var fineGrain=.5;
 let jet=w>0.&&w<9.;
 if(jet){
  let f=c.values.z;let age=abs(c.values.w);
  let drops=c.values.w<0.;
  let froth=seaGrain(uv*vec2f(4.13,2.7)+f*13.);
  let edge=dot(uv,uv)+.36*(froth-.5);
  alpha=(1.-smoothstep(.24,1.,edge))*(.34+.29*f);
  if(!drops){alpha*=.87-.56*smoothstep(.17,1.72,age);}
  let up=normalize(cross(camera.forward,vel.xyz)+camera.right*.003);
  let across=cross(up,camera.forward);
  N=normalize(V+up*(uv.x+froth-.5)*1.73+across*(uv.y*.47+.64*f-.32));
  foam=smoothstep(1.,11.,length(vel.xyz))*(.12+.66*froth);
  if(drops){foam=.54+.41*f;}
  fineGrain=froth;
 }else{
  if(w>9.&&dot(uv,uv)>1.){discard;}
  let d=max(0.,pos.y-c.values.y-.0028);
  depthM=select(d,1.35,w>9.);
  let v=select(-w,0.,w>9.);
  // Analytic multi-scale capillary wavelets + seaGrain: crisper micro-normals, zero extra textures.
  let capFade=1.-smoothstep(14.,58.,dist);
  let ph=vec4f(5.4,-7.9,14.3,-21.7)*pos.x+vec4f(6.7,9.2,-12.8,-17.4)*pos.z-vec4f(3.8,5.1,7.9,10.6)*t;
  let wv=cos(ph)*vec4f(.016,.013,.010*capFade,.007*capFade);
  let capSlope=vec2f(dot(wv,vec4f(.63,-.65,.75,-.78)),dot(wv,vec4f(.78,.76,-.66,-.63)));
  let fine=seaGrain(pos.xz*14.6-vec2f(t*1.6,-t*1.2));
  let q=capSlope*(1.+2.8*v)+(fine-.5)*.038*capFade;
  let grad=vel.xy*${1/PITCH};
  N=normalize(vec3f(q.x-grad.x,1.,q.y-grad.y));
  let fres=seaSchlick(abs(dot(V,N)));
  var mask=smoothstep(.00039,.0029,d+.0015*(fine-.5));
  if(vel.z>0.){
   // Feather dry sides only. At a corner both sides converge on the
   // same coverage, including where three wet squares meet.
   let dry=select(vec2f(0.),vec2f(1.),uv*c.values.zw>vec2f(0.));
   let fade=smoothstep(vec2f(.27+.22*fine),vec2f(1.),abs(uv));
   mask*=1.-dot(fade*(1.-fade.yx),dry)-fade.x*fade.y*vel.z;
  }
  alpha=select((.24+.58*fres+smoothstep(.015,.182,d)*.16)*mask,.78,w>9.);
  foam=v*(.24+.48*fine)+smoothstep(.86,1.,dot(uv,uv))*select(0.,.22*fine,w>9.);
  normalCut=1.;fineGrain=fine;
 }
 let night=nightfall();
 let day=sunlightPower()*(1.-night);
 let nv=clamp(abs(dot(V,N)),.02,1.);
 let nl=clamp(dot(N,cityFxSun.xyz),0.,1.);
 let refl=reflect(-V,N);
 var light=skyWash(refl);
 if(!jet&&pos.y<.46&&pos.y>-.21&&stillPool_camera.space==1u){
  // A draining reservoir crosses the street mirror's useful height.
  // Fade its coverage at either limit, keeping the sky in uncovered texels.
  let weight=smoothstep(-.21,-.06,pos.y)*(1.-smoothstep(.22,.46,pos.y));
  let wall=wetRoadSample(pos,refl,.082);
  light=mix(light,wall.rgb,wall.a*weight);
 }
 let sun=sunlit(pos,N);
 // Physically-based Beer-Lambert depth absorption: luminous aquamarine shallows -> deep emerald-teal.
 let pathM=min(12.,(depthM*2.6+.14)/max(.38,nv));
 let trans=seaTransmission(pathM);
 let bedTone=select(vec3f(.12,.38,.41),vec3f(.045,.28,.33),w>9.);
 let deepTone=vec3f(.005,.052,.076);
 var body=mix(deepTone,bedTone,trans);
 // Animated underwater sunlight caustics on sunlit pools, tanks and puddles.
 if(!jet&&day>.01&&dist<42.){
  let bedP=pos.xz+N.xz*(.22+depthM*.65);
  let cw=sin(vec3f(bedP.x*5.2+bedP.y*2.4,bedP.y*6.1-bedP.x*1.9,bedP.x*3.7-bedP.y*4.8)+vec3f(1.3,-1.1,.85)*t+fineGrain*2.4);
  let hi=max(cw.x,max(cw.y,cw.z));
  let mid=cw.x+cw.y+cw.z-hi-min(cw.x,min(cw.y,cw.z));
  let caustic=1.-smoothstep(.018,.24,hi-mid);
  let cFade=(1.-smoothstep(18.,42.,dist))*smoothstep(.004,.04,depthM);
  body+=vec3f(.10,.34,.28)*caustic*trans*cFade*sun*day;
 }
 // Backlit translucent turquoise subsurface scattering on jets & wave lips.
 let back=clamp(dot(-V,cityFxSun.xyz),0.,1.);
 body+=vec3f(.014,.21,.18)*back*back*select(.35,1.15,jet)*sun*day;
 let fill=mix(body*(.58+.52*sun+.25*nl),vec3f(.014,.031,.058),night);
 let fres=select(seaSchlick(nv),.28+.55*seaSchlick(nv),jet);
 var rgb=mix(fill,light,select(clamp(fres+.18,0.,.94),.68,jet));
 // Crisp GGX sun-glitter across capillary ripples and airborne droplets.
 let glintAlpha=select(.12,.042+.06*smoothstep(12.,65.,dist),normalCut>.5);
 let glint=seaGGX(N,V,cityFxSun.xyz,nv,nl,glintAlpha)*sun*day;
 rgb+=glint*vec3f(1.,.91,.74)*select(2.1,3.2,normalCut>.5);
 // Two-tone aerated foam: warm sunlit crests vs cool cerulean sky-lit shadow creases.
 let foamCrown=clamp(.45*fineGrain+.35*nl+.2*min(1.,foam),0.,1.);
 let foamDay=vec3f(.35,.50,.60)*(.74+.36*foamCrown)+vec3f(.72,.64,.52)*clamp(nl+.9*foamCrown-.5,0.,1.)*sun*day;
 rgb=mix(rgb,mix(foamDay,vec3f(.025,.045,.072),night),min(1.,foam));
 rgb+=firelight(pos,N)*.23;
 return vec4f(aerial(rgb,pos)*alpha,alpha);
}
`;
