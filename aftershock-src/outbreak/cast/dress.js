import {stageRide} from './safeDraw.js';
// The same Last Ride Out actor motion, wardrobe fitting and 62 pose rows.
// Keep this camera visitor separate from the simulation and from the other
// player's replica. A room change must not leave a second portrait behind.
import {bellRig,ringBells,hideBells} from './bellMotion.js';
import {placement} from '../visual/placement.js';
import {animate,advanceGait,makeRows,bindAnchors} from './actorMotion.js';
import {attachGeometry} from './actorContact.js';
import {fitHeadwear} from './wardrobe/phoneHats.js';
import {channels,layout} from './wardrobe/layout.js';
import {sharedBytes} from './wardrobe/atlas.js';
import {farError} from './wardrobe/far.js';
import {fitted,wardrobe,sharedGeometry,nearTable,compactActors,wardrobeEdition,detailBuffer,assemble} from './wardrobe/load.js';
import {prepareArt,releaseArt,fitOutbreak,weatherStreet} from './art/outfit.js';
import {castDraw} from './castDraw.js';
import {residents} from './resident.js';
import {landCast} from '../visual/falls.js';
import {budget} from './focus.js';
import {crossingGuard,crossingPose,hideGuard} from './guardMotion.js';
import {beginIce,fitIce,finishIce,hideIce} from './coatMotion.js';
import {bindPoses,freePoses} from '../combat/poseContact.js';

// This mutable table must retain its identity across frames. A function
// provider holds a picture of the first pose when the camera comes up.
const batch=castDraw(layout);
const sheets=()=>batch;
const streetSoles=new Uint8Array(5809*4);
const heights=new Uint8Array(streetSoles.buffer,0,23232);
export const buffers={castGeometry:sharedGeometry(),castNearGeometry:nearTable,castPose:batch.poseBytes,streetSoles};

const lens={position:null,rotation:null,aspect:1,fov:0,compact:false};
const locals=residents(advanceGait);
const roomSurface={};
const ground=(x,z,p)=>p.floor;
const interior=p=>p?.landingSurface||null;
const quiet=()=>{};
let guard,rows,draw,hats,boundDetail,edition,portrait,lastCheck=-1,ready=false,started=false;
let failedAt=-Infinity,displayTime=-1;
function resetHeadwear(){
 // Auto overwrites only the hat prefix. Restore its original bytes before
 // dropping the fitter, even if the next visit uses a paired controller.
 if(hats&&edition===wardrobeEdition())try{hats(false);}catch{}
}
// If this session has ever used the desktop renderer, keep its lean
// pipeline for the rest of the page, including a later touch or pad.
let useRide=false;
function hide(keepIce=false){
 freePoses();hideGuard();if(!keepIce)hideIce();hideBells();
 if(placement(portrait))destroy(portrait);
 portrait=null;
}
export function clearCast(){
 hide();locals.clear();resetHeadwear();displayTime=-1;
 draw=guard=rows=hats=boundDetail=edition=null;
 lens.position=lens.rotation=null;lastCheck=-1;ready=false;
 if(started)releaseArt();
 started=false;failedAt=-Infinity;
}
// The first guard part is the jacket harness. Return more light as the
// tape turns towards the player. The paddle, gate and signal lamps keep
// their own colours and timings, including the second whistle.
function drawGuard(a,pose,t){
 guard.draw(a,pose,t);
 if(!a)return;
 const v=pose.elements,eye=lens.position;
 const x=eye.x-v[12],y=eye.y-v[13],z=eye.z-v[14];
 const facing=Math.abs(x*v[8]+y*v[9]+z*v[10])/Math.max(.001,Math.hypot(x,y,z)*Math.hypot(v[8],v[9],v[10]));
 // Balance the warm street fill on the near-white centre stripe.
 // The fluorescent borders carry almost no blue and stay yellow.
 const tape=facing*facing;
 crossingPose[16]=1.19+1.94*tape;
 crossingPose[17]=1.29+2.94*tape;
 crossingPose[18]=1.41+4.64*tape;
}
function prepareRows(){
 const {mesh,shoes,detail}=wardrobe();
 const set=makeRows(layout,shoes,channels,mesh.buffer,detail);
 attachGeometry(set,channels,mesh.buffer,detail);
 const fit=fitHeadwear(set,channels,mesh);
 guard=crossingGuard();
 const art=fitOutbreak(set);
 const effects={begin:art.begin,finish:art.finish,strike:quiet,attach:quiet};
 const pose=animate(ground,lens,interior,set,heights,{guard:drawGuard,effects,
  stasisPose(a,matrix){art.start(a);fitIce(a,matrix);}
 });
 boundDetail=detail;hats=fit;draw=pose;rows=set;edition=wardrobeEdition();
}
function check(t){
 // One loader tick even if the map and the renderer ask in the same frame.
 if(lastCheck!==t||!started){
  started=true;lastCheck=t;
  assemble(t);
  ready=prepareArt(!compactActors(),useRide)&&fitted();
 }
 return ready;
}
function recover(t,error){
 hide();resetHeadwear();draw=rows=hats=boundDetail=null;
 if(me?.builds)console.log('Cast paused',String(error));
 failedAt=t;ready=false;
 return false;
}
export function prepareCast(){
 // NVIDIA desks on Windows lose the page's GPU with this cast, drawn by the
 // wear* parts or by rideCast.js (DXGI_ERROR_DRIVER_INTERNAL_ERROR): 45 in
 // 90 hours played in releases 755 to 779, 94 in 75 in 720 to 724, and 1 in
 // 67 while computers drew the procedural cast (735 to 748, one Intel desk
 // aside). Phones keep the cast. This line goes when the cause is mended.
 if(typeof pointer==='undefined'||!pointer.touch)return false;
 const t=time.now;
 if(t>=failedAt&&t<failedAt+2)return false;
 try{return check(t);}catch(error){return recover(t,error);}
}
function write(a,offset,size){gpu.writeBuffer(a,offset,size);}
function projectRide(jobs){
 const pos=placement(portrait);
 if(!pos||!portrait.rideCast){
  if(pos)destroy(portrait);
  portrait=spawn({at:[1,0,0,0],rideCast:{batches:jobs}});
  return;
 }
 if(pos.space!==1)pos.space=1;
 if(portrait.rideCast.batches!==jobs)portrait.rideCast.batches=jobs;
}
function project(group){
 const pos=placement(portrait);
 if(!pos||group.groups.some(g=>!portrait[g.name])){
  if(pos)destroy(portrait);
  const parts={at:[1,0,0,0]};
  for(const g of group.groups)parts[g.name]={batches:group.properties[g.name].batches};
  portrait=spawn(parts);
  return;
 }
 if(pos.space!==1)pos.space=1;
 for(const g of group.groups){
  const v=group.properties[g.name].batches,p=portrait[g.name];
  if(p.batches!==v)p.batches=v;
 }
}
// How many pixels of the picture a meter covers at one meter. A device short of
// time (detail under 1) draws its picture coarser: at .25 a phone's has about as
// many rows as its page has css pixels.
function focalOf(fov){
 return canvas.height*(.5+2*(typeof detail==='number'?Math.min(1,detail):1))/(2*Math.tan(fov*.5));
}
export function renderCast(world,dt,cast,eye,nav){
 // Both drawing paths use the same independent coat crystals. Let
 // the active one update them instead of recreating them at every draw.
 if(!cast.size||!eye?.at||!prepareCast()){
  hide(!!(cast.size&&eye?.at));
  for(const g of cast.values())weatherStreet(g);
  return false;
 }
 try{
  if(!rows||!draw||edition!==wardrobeEdition())prepareRows();
  else if(!boundDetail&&detailBuffer()){
   // A Max stream can arrive mid-stride. Preserve all motion state.
   const common=sharedGeometry().buffer,detail=detailBuffer();
   bindAnchors(rows,channels,detail,sharedBytes);
   attachGeometry(rows,channels,common,detail,true);
   boundDetail=detail;
  }
  lens.position=eye.at;lens.rotation=eye.rotation;
  lens.fov=eye.camera;lens.aspect=canvas.width/Math.max(1,canvas.height);
  lens.compact=compactActors();
  lens.focal=focalOf(eye.camera);
  // How far off, squared, the light bodies' error is no wider than a pixel.
  lens.far=(farError*lens.focal)**2;
  hats(lens.compact);
  // A guest can see one authority sample repeatedly. Advance hair, face,
  // searches and elbows on each local draw, bounded by one quiet bank.
  displayTime=Math.max(world.time,Math.min(displayTime+dt,world.time+.1));
  const actors=locals.update(world,dt,cast,displayTime);
  landCast(actors,nav);
  budget(actors,lens,dt,typeof detail==='number'?detail:1);
  guard.begin();beginIce(world,eye.at.space||1);
  const ringing=world.carillon?.pulse;
  draw(actors,displayTime,roomSurface,ringing?bellRig(world,actors):null,false);
  if(ringing)ringBells(world,eye.at.space||1);
  else hideBells();
  guard.finish(eye.at.space||1);finishIce();
  const group=sheets();
  group.stage(rows,group.properties,write,lens.compact);
  if(useRide){
   const jobs=stageRide(rows,group.pose);
   if(!jobs){hide();return false;}
   projectRide(jobs);
  }else{
   if(rows[52].count)gpu.writeBuffer(streetSoles,0,rows[52].count*242+2*(rows[52].count&1));
   project(group);
  }
  bindPoses(world,actors,draw.trace,lens);
  return true;
 }catch(error){
  // A pressure failure may delay this device's high-detail wardrobe. Return
  // control immediately to the already populated on-deck fallback.
  return recover(time.now,error);
 }
}
