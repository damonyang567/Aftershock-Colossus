// Use a fresh run object on each restart and loadGhost(run.game) once.
// On live frames, recordGhostSample(run, elapsed, ...s.playerPos, yaw) and
// pass sampleGhost(opponent, elapsed) to ghostDelta(s.playerPos, pose).
// On a successful save reply, call saveGhost(run.game, run, run.finalMs, res.prevPb).
const stepMs=200, maxSamples=1800, limitMs=stepMs*maxSamples;
const stride=4, cm=100, angleUnits=32768/Math.PI, turn=2*Math.PI;
const validMap=map=>Number.isSafeInteger(map)||typeof map==='string'&&map.trim().length>0;
const coordinate=n=>Number.isFinite(n)&&Math.abs(n)<=0x7fffffff/cm;
const key=map=>'aftershock_ghost_'+map;

function wrap(a){
 a%=turn;
 return a>Math.PI?a-turn:a< -Math.PI?a+turn:a;
}

// Fixed ticks make time implicit. Each pose costs four integers, with no
// per-frame objects, time stamps or storage writes in the recording loop.
function append(samples,x,y,z,yaw){
 samples.push(Math.round(x*cm),Math.round(y*cm),Math.round(z*cm),Math.round(wrap(yaw)*angleUnits));
}

// Returns true when at least one 5 Hz sample was added. Interpolate across
// the frame that straddles each tick so a slow frame never shifts the clock.
export function recordGhostSample(state,tMs,x,y,z,yaw){
 if(!state||!Number.isFinite(tMs)||tMs<0||!coordinate(x)||!coordinate(y)||
    !coordinate(z)||!Number.isFinite(yaw))return false;
 const r=state.ghostRecording;
 yaw=wrap(yaw);
 if(!r){
  if(tMs>=limitMs)return false;
  const samples=[];
  append(samples,x,y,z,yaw);
  state.ghostRecording={samples,startMs:tMs,timeMs:tMs,x,y,z,yaw};
  return true;
 }
 const samples=r.samples, before=samples.length;
 if(tMs<=r.timeMs||before>=maxSamples*stride||r.timeMs>=limitMs)return false;
 for(let t=r.startMs+before/stride*stepMs;t<=tMs&&t<limitMs;t+=stepMs){
  const u=(t-r.timeMs)/(tMs-r.timeMs);
  append(samples,r.x+(x-r.x)*u,r.y+(y-r.y)*u,r.z+(z-r.z)*u,r.yaw+wrap(yaw-r.yaw)*u);
 }
 r.timeMs=tMs;r.x=x;r.y=y;r.z=z;r.yaw=yaw;
 return samples.length!==before;
}

// Validate once on load. A damaged or obsolete replay can be replaced by
// the next PB. A storage read error must never overwrite an unknown best.
function decode(raw){
 if(!raw||raw.length>100000)return null;
 let ghost;
 try{ghost=JSON.parse(raw);}catch{return null;}
 if(ghost?.version!==1)return null;
 const {timeMs,startMs,samples}=ghost;
 if(!Number.isFinite(timeMs)||timeMs<=0||!Number.isFinite(startMs)||startMs<0||
    startMs>=limitMs||startMs>timeMs||!Array.isArray(samples)||!samples.length||
    samples.length%stride||samples.length>maxSamples*stride||
    samples.length/stride>1+Math.ceil((timeMs-startMs)/stepMs))return null;
 for(let i=0;i<samples.length;i++){
  const max=i%stride===3?32768:0x7fffffff;
  if(!Number.isInteger(samples[i])||Math.abs(samples[i])>max)return null;
 }
 return ghost;
}

const cache=new Map();

export function loadGhost(map,onLoad){
 if(!validMap(map))return null;
 const name=key(map);
 if(cache.has(name)){
  const cached=cache.get(name);
  if(onLoad&&cached)onLoad(cached);
  return cached;
 }
 if(typeof storage!=='undefined'&&storage?.read){
  try{
   storage.read(name).then(raw=>{
    const g=decode(raw);
    if(g){
     const cur=cache.get(name);
     if(!cur||g.timeMs<cur.timeMs)cache.set(name,g);
     onLoad?.(cache.get(name));
    }
   },()=>{});
  }catch{}
 }
 return null;
}

// A zero previous PB means a first finish. Check the cached best as well
// in case another run finished while the leaderboard request was pending.
export function saveGhost(map,state,finalMs=state?.finalMs,prevPb=state?.prevPb??0){
 const r=state?.ghostRecording;
 if(!validMap(map)||!r||!Number.isFinite(finalMs)||finalMs<=0||finalMs<r.timeMs||
    !Number.isFinite(prevPb)||prevPb<0||prevPb&&finalMs>=prevPb)return false;
 try{
  const name=key(map), best=cache.get(name);
  if(best&&finalMs>=best.timeMs)return false;
  const {startMs}=r;
  let samples=r.samples;
  // Keep the precise finish pose between ticks without mutating the run.
  if(r.timeMs===finalMs&&finalMs<=limitMs&&samples.length<maxSamples*stride&&
     finalMs>startMs+(samples.length/stride-1)*stepMs){
   samples=samples.slice();
   append(samples,r.x,r.y,r.z,r.yaw);
  }
  const ghost={version:1,timeMs:finalMs,startMs,samples};
  cache.set(name,ghost);
  if(typeof storage!=='undefined'&&storage?.write){
   storage.write(name,JSON.stringify(ghost)).catch?.(()=>{});
  }
  return true;
 }catch{return false;}
}

// Constant-time seeking in either direction. Hold the endpoints, but hide
// a truncated run after six minutes instead of inventing a finish location.
export function sampleGhost(ghost,tMs){
 if(!ghost?.samples?.length||ghost.samples.length%stride||!Number.isFinite(tMs)||
    !Number.isFinite(ghost.startMs)||!Number.isFinite(ghost.timeMs)||ghost.timeMs>limitMs&&tMs>=limitMs)return null;
 const {samples:a,startMs,timeMs}=ghost, last=a.length-stride;
 const t=Math.max(0,Math.min(tMs,timeMs)-startMs);
 const i=Math.max(0,Math.min(Math.floor(t/stepMs)*stride,last-stride)), j=Math.min(i+stride,last);
 const from=i/stride*stepMs, span=Math.min(stepMs,timeMs-startMs-from);
 const u=span>0?Math.min(1,(t-from)/span):0;
 const dx=(a[j]-a[i])/cm,dy=(a[j+1]-a[i+1])/cm,dz=(a[j+2]-a[i+2])/cm;
 const yaw=a[i+3]/angleUnits+wrap((a[j+3]-a[i+3])/angleUnits)*u;
 const hz=span>0?1000/span:0;
 return {x:a[i]/cm+dx*u,y:a[i+1]/cm+dy*u,z:a[i+2]/cm+dz*u,yaw:wrap(yaw),
  vx:dx*hz,vy:dy*hz,vz:dz*hz};
}

// Free-roam demolition has no course line. Project onto the PB's direction
// of travel, so strafing or aiming sideways doesn't reverse the lead. At
// rest, use Spawn's facing direction (yaw zero looks north along -Z).
// Accept XYZ arrays or objects. Positive deltaMeters means the player leads.
export function ghostDelta(playerPos,ghostPos){
 if(!playerPos||!ghostPos)return null;
 const {x=ghostPos[0],y=ghostPos[1],z=ghostPos[2],yaw=ghostPos[3]??0,vx=0,vy=0,vz=0}=ghostPos;
 const dx=(playerPos.x??playerPos[0])-x,dy=(playerPos.y??playerPos[1])-y,dz=(playerPos.z??playerPos[2])-z;
 const distanceMeters=Math.hypot(dx,dy,dz),speed=Math.hypot(vx,vy,vz);
 const deltaMeters=speed>0?(dx*vx+dy*vy+dz*vz)/speed:-dx*Math.sin(yaw)-dz*Math.cos(yaw);
 if(!Number.isFinite(distanceMeters)||!Number.isFinite(deltaMeters))return null;
 const gap=Math.abs(deltaMeters);
 const label=gap<.05?'Level with PB':gap.toFixed(1)+' m '+(deltaMeters>0?'ahead of PB':'behind PB');
 return {x,y,z,distanceMeters,deltaMeters:deltaMeters||0,label};
}
