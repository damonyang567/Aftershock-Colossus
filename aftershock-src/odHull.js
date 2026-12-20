import {sceneryActive} from './games/scenery.js';
import {distressWGSL} from './od/distress.js';
import {spaWGSL} from './od/lit/fore.js';
import {apronWGSL} from './od/lit/apron.js';
import {atriumWGSL} from './od/lit/atrium.js';
import {odCabinWGSL} from './od/lit/cabins.js';
import {hullPaintWGSL} from './od/lit/hull.js';
import {skiWGSL} from './od/lit/bay.js';
import {makeBatches,visibleBatches,drawn,compactView,viewWGSL} from './od/visibility.js';
import {plating,platingWGSL} from './od/plating.js';
import {batchRoom} from './od/sorting.js';
import {finishWGSL} from './od/finish.js';
import {poolOptics} from './od/poolOptics.js';
import {radianceWGSL} from './od/radiance.js';
import {roomLightWGSL} from './od/roomlight.js';
import {breachFX} from './od/breachFX.js';
import {hitGrid,uploadHits,pianoHits,berthHits,faceStart,faceGrid,storeHit,sectionWGSL} from './od/sections.js';
import {installFaces,updateFaces,clearFaces} from './od/cutFaces.js';
import {grid} from './stage.js';
import {state as s} from './state.js';
import {contactWGSL} from './od/shade.js';
export {poseRide} from './od/frame.js';
import {frame} from './od/frame.js';
export const local=true;
export const schema={count:'u32',batches:'u32'};
export const pointerEvents='none';
export const vertexCount=96;
export const pipeline={topology:'triangle-list'};
export const instances='odHull_batches';
// The ship's art and the light on it stand on the GPU alone.
const data=new Float32Array(0),info=new Uint32Array(0),shade=new Float32Array(0);
export const buffers={odBatches:visibleBatches,odVertexInfo:info,odHitGrid:hitGrid,odFrames:frame,odTriangles:data,odLightMap:shade};
let count=0,loadedArt=null,loadedBatches=null,making=null;
// The ship is drawn out as somebody first boards her: nobody else brings her art.
function reserve(){
 // Room for 475136 triangles. Keep three spare bytes per built
 // triangle for sunlight and sorting. Only occupied rows reach the GPU.
 const art=new Float32Array(5701632);
 return art;
}
let builder=null,started=0;
function finish({plates,ordered,orderedInfo,light,n},target){
 if(making!==target||target!==data)return;
 installFaces(plates);
 makeBatches(ordered,n);
 gpu.writeBuffer(shade,0,light.length,light);
 gpu.writeBuffer(data,0,ordered.length,ordered);
 gpu.writeBuffer(info,0,orderedInfo.length,orderedInfo);
 count=n;loadedArt=data;loadedBatches=visibleBatches;making=null;
}
function retire(){
 const peer=builder;
 builder=null;
 if(peer)try{peer.terminate();}catch{}
}
async function localBuild(target,art){
 const {bake}=await import('./od/bake.js');
 if(making===target&&target===data)finish(bake(art?.byteLength?art:reserve()),target);
}
function build(){
 retire();
 const target=making=data;
 let art;
 try{
  const peer=builder=new Worker('liner.js');
  started=Date.now();
  const fallback=()=>{
   if(builder!==peer)return;
   retire();localBuild(target,art);
  };
  peer.onerror=peer.onmessageerror=fallback;
  peer.onmessage=e=>{
   if(builder!==peer)return;
   retire();finish(e.data,target);
  };
  art=reserve();
  peer.postMessage(art,[art.buffer]);
  // Without transfer support both sides would retain the full staging
  // allocation. Retire that path before baking any more buffers.
  if(art.byteLength)fallback();
 }catch{
  retire();localBuild(target,art);
 }
}
spawn({odHull:{count:0,batches:0},at:[1,0,22,0],size:[1600,660,1600]});
// Every draw of od/plating.js after this one, and the file that holds it.
const others=['odTrim','odWater','odFore','odMid','odAft'].map(name=>({name,file:null}));
// A missing finish must not hide the ship or start a new import every
// frame. Keep the daylight pass until both surfaces are ready. Each room
// can light independently, including after a transient loading error.
const files=[
 ()=>import('./odTrim.js'),()=>import('./odWater.js'),
 ()=>import('./odFore.js'),()=>import('./odMid.js'),()=>import('./odAft.js')
];
function bring(i){
 const part=others[i];
 if(part.file||part.busy||part.retry>Date.now())return;
 part.busy=true;
 files[i]().then(file=>{part.file=file;part.busy=false;},()=>{
  part.busy=false;
  part.wait=Math.min(12000,(part.wait||250)*2);
  part.retry=Date.now()+part.wait;
 });
}
bring(0);bring(1);
export function artReady(){
 return count>0&&loadedArt===data&&loadedBatches===visibleBatches;
}
// Keep the exact visible triangle count for view reuse and inspection.
// Each GPU instance consumes one complete visibility list entry.
function setDraw(run,triangles){
 run.count=triangles;run.batches=Math.ceil(triangles/32);
}
export function step(t,dt){
 const b=t.odHull;
 if(s.game!==5){
  if(b.count||b.batches||frame[0]){
   clearFaces();setDraw(b,0);frame[0]=0;gpu.writeBuffer(frame);
   others.forEach(({name})=>{for(const t of having(name))setDraw(t[name],0);});
  }
  return;
 }
 if(!artReady()){
  if(making!==data)build();
  else if(builder&&Date.now()-started>12000){
   // A reclaimed worker may disappear without delivering an error.
   retire();localBuild(data);
  }
  return;
 }
 // Imports and pipelines can finish in any order. Until both surface
 // draws are ready, show the full silhouette with the main daylight
 // pass. Room lighting can take over independently from there.
 if(canvas.drawn!==undefined&&!pipeline.ran)return;
 const active=canvas.drawn===undefined&&sceneryActive(5);
 const made=({file})=>file&&(file.pipeline.ran||active);
 const shared=made(others[0])&&made(others[1]);
 if(!shared){bring(0);bring(1);}
 else if(s.ready&&!s.entering){bring(2);bring(3);bring(4);}
 const rooms=shared?(made(others[2])?1:0)|(made(others[3])?2:0)|(made(others[4])?4:0):undefined;
 if(!s.status?.ship?.hits?.length){clearFaces();frame[189]=0;}
 else frame[189]=updateFaces(grid,faceGrid,(at,n)=>gpu.writeBuffer(hitGrid,faceStart+at,n))?1:0;
 const previous=frame[0]&&b.count===drawn[0]&&b.batches===Math.ceil(drawn[0]/32)?1:0;
 if(compactView(s.streetLens,s.streetLens?canvas.width/canvas.height:1,previous,s.status?.ship,s.odRide,rooms)>=0){
  for(let d=0;d<drawn.length;d++)if(drawn[d])gpu.writeBuffer(visibleBatches,d*batchRoom,Math.ceil(drawn[d]/32));
  setDraw(b,drawn[0]);others.forEach((other,d)=>{for(const t of having(other.name))setDraw(t[other.name],drawn[d+1]);});
 }
 // The final group may be partial. Buffer capacity can exceed the
 // baked triangle count, so test the true end before any vertex fetch.
 frame[176]=count;
 frame[186]=shared?rooms:+(b.count<count);
 frame[191]=shared?0:1;
 const a=s.status?.ship,r=s.odRide;
 frame[0]=1;frame[1]=a?.breach??-1;frame[2]=a?.vault?1:0;frame[3]=a?.lounge??-1;
 frame[4]=r?.type==='jet'?10+r.index:r?.type==='heli'?14:r?.type==='car'?13:0;
 frame[5]=r?.yaw||0;
 // The craft faces +X in its slip. Roll is about this long axis.
 frame[6]=r?.type==='jet'?-(r.roll||0):(r?.pitch||0);
 frame[7]=r?.type==='jet'?(r.pitch||0):(r?.roll||0);
 frame[8]=r?.x||0;frame[9]=r?.y||0;frame[10]=r?.z||0;frame[11]=a?.ringGone?2:a?.rail?1:0;
 frame[12]=a?.flood||0;frame[13]=a?.split||0;frame[14]=Math.min(40,a?.hits?.length||0);frame[15]=a?.sink||0;
 frame[180]=a?.breachZ??-10.5;frame[181]=a?.breachY??44.65;frame[182]=a?.breachSpeed??8.5;
 frame[184]=a?.roll||0;frame[185]=a?.pitch||0;frame[187]=Math.abs(r?.speed||0)*3.6;
 uploadHits(a?.hits,s.zombies);
 // The first two lanes of this vector already hold the piano count
 // and the face mask flag. Only a survival breach can expose marina water.
 frame[190]=s.zombies?1:0;
 frame[188]=pianoHits();frame[177]=a?.gone||0;frame[178]=berthHits();
 for(let i=0;i<frame[14];i++)storeHit(frame,16+i*4,a.hits[i]);
 gpu.writeBuffer(frame);
}
export const shader=`
var<storage,read> odVertexInfo:array<u32>;
var<storage,read> odTriangles:array<vec4u>;
var<storage,read> odFrames:array<vec4f>;
var<storage,read> odLightMap:array<f32>;
fn odSunTap(uv:vec2i,h:f32)->f32{
 let q=clamp(uv,vec2i(0),vec2i(767,2047));
 return smoothstep(.08,.41,odLightMap[u32(q.y*768+q.x)]-h);
}
fn odSunCover(p:vec3f)->f32{
 let uv=(p.xz-vec2f(.75325,-.46753)*p.y)*vec2f(6.,4.8)+vec2f(520.,910.);
 let a=vec2i(floor(uv));let b=fract(uv);
 return mix(mix(odSunTap(a,p.y),odSunTap(a+vec2i(1,0),p.y),b.x),mix(odSunTap(a+vec2i(0,1),p.y),odSunTap(a+vec2i(1,1),p.y),b.x),b.y);
}
struct OdPlate{at:vec3f,localP:vec3f,bits:u32,smoothN:vec4f}
fn odPair(q:vec2f,a:f32)->vec2f{
 let c=cos(a);let s=sin(a);return vec2f(c*q.x+s*q.y,c*q.y-s*q.x);
}
${breachFX}
${viewWGSL}
fn odPlate(i:u32,corner:u32)->OdPlate{
 let a=odTriangles[i*3u+corner];
 let p=bitcast<vec3f>(a.xyz);var q=p;
 let tag=(a.w>>16u)&31u;
 let state=odFrames[0];let elapsed=state.y;let ride=odFrames[1];let rideAt=odFrames[2];let tide=odFrames[3];
 var o:OdPlate;o.bits=a.w;o.localP=p;
 let packedN=odVertexInfo[i*3u+corner];
 var norm=unpack4x8snorm(packedN).xyz;
 if(tag==3u&&(a.w>>21u)==3u){
  // The orange lane and its clear span both have red above 5/31.
  // Carry their route UVs through the unused flat-normal channels.
  let offset=(f32((packedN>>16u)&255u)-128.)/120.;
  let lane=select(7.,12.,((a.w>>11u)&31u)>5u);
  norm=vec3f(lane+offset,98.-f32(packedN&65535u)/256.+.37*p.y,0.);
 }
 o.smoothN=vec4f(norm,f32(packedN>>24u)/255.);
 if((tag==29u&&odFrames[47].z<.5)||(tag>=10u&&tag<=12u&&(a.w>>21u)==10u&&(u32(ride.x)!=tag||distance(camera.at,rideAt.xyz)>3.5))||(tag==1u&&elapsed>=0.)||(tag==17u&&rideAt.w>.5)||(tag==27u&&rideAt.w>1.5)||(tag==19u&&state.w>=0.)||(tag==15u&&tide.x>.01)){
  o.at=camera.at-camera.forward;return o;
 }
 if(tag==9u||tag==4u||tag==16u||(tag>=23u&&tag<=28u)){
  q=odBreach(p,tag,elapsed);
  if(tag==4u&&elapsed>2.426073){
   // Use the same davit release time and rigid rotation as the hull.
   let strike=odFrames[45];
   let offset=clamp(strike.x,-14.,-7.)+10.5;
   let reach=.12+length(vec2f(14.55,offset))/clamp(strike.z,7.,11.8);
   let age=elapsed-reach-2.426073;
   if(age>0.){o.smoothN=vec4f(odTenderTurn(norm,age),o.smoothN.w);}
  }
  if(all(q==vec3f(0.))){o.at=camera.at-camera.forward;return o;}
 }
 if(tag==2u){q.y-=1.21*(1.-exp(-max(0.,elapsed-.12)*.63));}
 if(tag==7u){q.z-=5.73*state.z;}
 if(tag==6u){q.x+=tide.x*13.;}
 if(tag==30u){
  let wind=smoothstep(44.8,49.5,p.y);
  q.x+=wind*(.078*sin(camera.time*1.46+p.z*.4+p.x*.6)+.031*sin(camera.time*2.09+p.x*2.5+p.z*.72));
  q.z+=wind*.033*cos(camera.time*1.64+p.x*.7+p.z*.3);
 }
 if(tag==5u){q.x+=sin(camera.time*1.2+p.y*.3)*(.03+tide.x*.8);}
 if(tag==8u&&p.y<0.){let hub=vec2f(-5.5,-2.72);q=vec3f(hub+odPair(q.xy-hub,camera.time*2.4),q.z);}
 if(tag==8u&&p.y>35.){
  let q0=odPair(q.xz-vec2f(0.,150.),camera.time*select(.7,23.,ride.x==14.));
  q=vec3f(q0.x,q.y,q0.y+150.);
 }
 let part=select(tag,14u,tag==8u&&p.y>35.);
 let removed=u32(odFrames[44].y);
 if((tag==6u&&(removed&32u)!=0u)||
    (part>=10u&&part<=14u&&u32(ride.x)!=part&&(removed&(1u<<(part-10u)))!=0u)){
  o.at=camera.at-camera.forward;return o;
 }
 if(part>=10u&&part<=14u&&u32(ride.x)==part){
  let jet=part<13u;
  let origin=select(select(vec3f(0.,44.,150.),vec3f(0.,5.,61.),part==13u),vec3f(23.,0.,104.+(f32(part)-10.)*8.),jet);
  let local=q-origin;let xy=odPair(local.xy,-ride.w);let yz=odPair(vec2f(xy.y,local.z),-ride.z);
  let xz=odPair(vec2f(xy.x,yz.y),ride.y+select(0.,1.5707963,jet));
  q=rideAt.xyz+vec3f(xz.x,yz.x,xz.y);
  let nxy=odPair(norm.xy,-ride.w);
  let nyz=odPair(vec2f(nxy.y,norm.z),-ride.z);
  let nxz=odPair(vec2f(nxy.x,nyz.y),ride.y+select(0.,1.5707963,jet));
  o.smoothN=vec4f(nxz.x,nyz.x,nxz.y,o.smoothN.w);
 }else if(part>=10u&&part<13u){
  // At a mooring follow the same water plane and four swell phases as
  // the rider. Sample once at the centre so the shell moves rigidly.
  let berth=vec2f(23.,104.+8.*(f32(part)-10.));
  let kx=vec4f(.19,-.18,.55,-.755);
  let kz=vec4f(.12,.43,.48,1.39);
  let phase=kx*berth.x+kz*berth.y+vec4f(1.81,2.42,-3.3,-3.94)*camera.time+vec4f(0.,0.,1.570796,0.);
  let amp=vec4f(.137,.071,.034,.014)*(.22+.78*2./18.);
  let trim=odFrames[46].xy*vec2f(-1.,1.);
  let level=tide.w+dot(trim,berth);
  let afloat=1.-smoothstep(.12,.72,abs(level));
  let slope=cos(phase)*amp;
  let gradient=(vec2f(dot(slope,kx),dot(slope,kz))+trim)*afloat;
  let pivot=q.xz-berth;
  let lift=clamp(level,-.14,.14)+afloat*dot(amp,sin(phase));
  q+=vec3f(-gradient.x*q.y,lift+dot(gradient,pivot),-gradient.y*q.y);
  o.smoothN=vec4f(norm+vec3f(-gradient.x*norm.y,dot(gradient,norm.xz),-gradient.y*norm.y),o.smoothN.w);
 }
 if(tag==21u){
  let base=vec2f(sign(p.x)*11.,-10.);let xy=odPair(q.xy-base,camera.time*2.*sign(p.x));q=vec3f(xy+base,q.z);
 }
 o.at=q;return o;
}

${contactWGSL}
${sectionWGSL}
${radianceWGSL}
${finishWGSL}
${skiWGSL}
${hullPaintWGSL}
${poolOptics}
${spaWGSL}
${apronWGSL}
${atriumWGSL}
${odCabinWGSL}
${distressWGSL}
${roomLightWGSL}
${platingWGSL}
${plating(0)}`;
