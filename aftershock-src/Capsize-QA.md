# Capsize Zombies handoff

The Studio team now owns the remaining Aftershock sprint independently. No laptop-side jobs are running. The existing Studio release lead handles production. This handoff records the last private playtests and an unpublished candidate for review.

## What is live

- v591 kept solo tap aim at the trigger press, reduced local hit latency and removed redundant zombie geometry.
- v592 removed an extra cooldown that let only seven of 26 direct wall shots reach destruction. A private test after the update saw the fifth rifle strike reach the deck below and the ninth reach a third deck. Capsize glass, crew impact history, rendering and sound changed together.
- v594 protected the solo opening, improved movement and quick co-op aim, fixed firing while closing a menu with Aim held, and reclaimed bullet holes fully hidden inside rocket damage. Later Studio and engine work has moved the baseline forward.

## Private playtests to repeat

On the initial deck at (21.5,44,-1.5), the reproducible downward point is (21.5712,44,-5.894876). The v592 replay showed four hits each on the Sun deck and two lower Music deck plates. Confirm both visible openings and the next physical contact. Separate zombie interceptions, misses through an open hole and genuine lost shots. A v594 solo player waited over four seconds at 100 HP. A rocket struck the Garden screen at (6.75,44.918,-33.7979), creating 155 moving bodies. Check the first rocket cold and compare later rockets.

The most useful unresolved cases are the cost of a first explosion, long bursts with 150–300 ms delay, rare extra rounds on a stalled host, and damage saturation in long sessions. Two screens in the same private crew room can separate presentation delay from a real disagreement over cover. Preserve the correct backing plate and the original graphics, physics and controls. Video Understanding is available for private gameplay recordings in sessions with the plugin.

## Unpublished proposal for independent review

The diff below is a review copy against ba0e88b524750d35bd59e622cdb0e5e2ee0b9955. It has not been applied to the world. Several affected systems changed later, including the worker architecture and replay. Reconcile individual ideas against the latest code and disregard obsolete hunks. The candidate reduced peak temporary city transfers to 1 MiB, released old replay data before loading the next map, retried rare allocation failures, reused verified empty movement space, and added two glass transoms above the open atrium doors. Those lower exits must remain passable.

On that older baseline 4,113 gameplay checks and 259 ship checks passed. Simulated allocation failures recovered a queued shot once and freed 23,600,000 bytes of prior replay data. The atrium tests covered 100 positions and four two-way penetration tests. These were controlled checks, not measured improvements to overall live FPS. Keep only hunks that pass current gameplay and compatibility tests.

```diff
diff --git a/district.js b/district.js
index d77155c..6bd52f1 100644
--- a/district.js
+++ b/district.js
@@ -237,6 +237,9 @@ export class District{
    const o=at[kinds[j]];
    if(o===undefined)continue;
    at[kinds[j]]=o+4;
+   // A row can straddle two initial transfers. Advance its cursor
+   // through the entire source but copy only the requested part.
+   if(o<0||o>=out.length)continue;
    out[o]=src[i];out[o+1]=src[i+1];out[o+2]=src[i+2];out[o+3]=src[i+3];
   }
  }
@@ -267,13 +270,29 @@ export class District{
   }
   this.displaced.clear();
   if(this.begin&&this.base){
-   const out=new Uint32Array(4*this.base);
-   for(const patch of this.fixed.values()){
-    const to=[];
-    for(const row of patch.rows)to[row.kind]=4*row.start;
-    this.words(patch,to,out);
+   // Cap the initial staging allocation at 1 MiB, including on a
+   // recovered draw. Send the far end first so the GPU-only table
+   // reaches its final size without growing for every transfer.
+   for(let end=this.base;end>0;){
+    const start=Math.max(0,end-65536),out=new Uint32Array(4*(end-start));
+    for(const patch of this.fixed.values()){
+     if(patch.rows.length===1){
+      // Unsplit rows already have draw order. Copy only the overlap.
+      const row=patch.rows[0],src=patch.src;
+      const lo=Math.max(start,row.start),hi=Math.min(end,row.start+row.count);
+      if(lo<hi)out.set(hi-lo===row.count?src:src.subarray(4*(lo-row.start),4*(hi-row.start)),4*(lo-start));
+      continue;
+     }
+     let to;
+     for(const row of patch.rows)if(row.start<end&&row.start+row.count>start){
+      if(!to)to=[];
+      to[row.kind]=4*(row.start-start);
+     }
+     if(to)this.words(patch,to,out);
+    }
+    gpu.writeBuffer(this.stock,start*4,out.length,out);
+    end=start;
    }
-   gpu.writeBuffer(this.stock,0,out.length,out);
    this.news.push(0,this.base);
   }
   this.loose.changes((lo,hi)=>this.news.push(2**24+lo,2**24+hi));
diff --git a/memory.js b/memory.js
index f5edabc..8cc0536 100644
--- a/memory.js
+++ b/memory.js
@@ -79,8 +79,14 @@ export class Film{
   this.frames=[];this.size=0;this.cursor=0;this.seconds=0;this.position=0;
   this.savedFly=false;this.active=false;
  }
+ clear(){
+  for(const f of this.frames)this.drop(f);
+  this.frames.length=0;this.size=this.seconds=this.position=this.cursor=0;
+  this.ahead=this.look=this.spare=null;
+  if(this.active){this.active=false;s.fly=this.savedFly;s.playing=0;}
+ }
  append(data,pages){
-  if(data.boot||data.caught||data.resetTick>s.resetTick){for(const f of this.frames)this.drop(f);this.frames.length=0;this.size=0;this.seconds=0;}
+  if(data.boot||data.caught||data.resetTick>s.resetTick)this.clear();
   const last=this.frames[this.frames.length-1];
   const before=[];
   let cost=data.transforms.byteLength+data.bounds.byteLength+data.motion.byteLength+data.effects.length*96+256;
diff --git a/outbreak/navigation.js b/outbreak/navigation.js
index 9171dec..c65f375 100644
--- a/outbreak/navigation.js
+++ b/outbreak/navigation.js
@@ -100,7 +100,7 @@ export class Navigation extends Terrain{
  // list of nearby bodies. Keep insertion order for tied contacts and
  // always use the ordinary reticle for the actual hit, bed and grid.
  bindBodies(state,poses,prepare,deposits){
-  const cast=this.aim,cells=new Map();
+  const cast=this.aim,cells=new Map(),pool=[];
   this.deposits=deposits;
   this.hasLoose=()=>state.parts.size>0;
   const nearby=(x,y,z)=>{
@@ -109,7 +109,7 @@ export class Navigation extends Terrain{
    let parts=cells.get(key);
    if(!parts){
     if(cells.size>=64)return state.parts;
-    parts=[];
+    parts=pool[cells.size]||(pool[cells.size]=[]);
     const v=state.bounds,X=i*4+2,Y=j*4+2,Z=k*4+2;
     for(const b of state.parts.values()){
      const n=b.id*4,r=v[n+3]+5.501;
@@ -126,11 +126,18 @@ export class Navigation extends Terrain{
    const parts=this.aim===local&&Math.hypot(X-x,Math.abs(Y-y)+h,Z-z)<=3.5?nearby(x,y,z):state.parts;
    return openSteel(parts,state.bounds,poses,x,y,z,X,Y,Z,h,prepare);
   };
-  this.beginStep=()=>{
+  // Reuse the bounded scratch lists. Never carry a departed body or
+  // a stale transform into the next writer update.
+  const release=()=>{
+   if(!cells.size)return;
+   for(let i=0;i<cells.size;i++)pool[i].length=0;
    cells.clear();
+  };
+  this.beginStep=()=>{
+   release();
    this.aim=state.parts.size>=32?local:cast;
   };
-  this.endStep=()=>{this.aim=cast;cells.clear();};
+  this.endStep=()=>{this.aim=cast;release();};
  }
  // The crossroads and the starboard pool walk have a wide, level approach
  // along -z. Search out from the assigned spot after a blast or a late join.
diff --git a/outbreak/terrain.js b/outbreak/terrain.js
index 14231bf..cb2bd0a 100644
--- a/outbreak/terrain.js
+++ b/outbreak/terrain.js
@@ -135,10 +135,21 @@ export class Terrain{
  // pass through a door jamb or a diagonal clip through the corner of a wall.
  room(x,y,z,r,margin){
   const grid=this.grid,X=x*U,Z=z*U,R=r*r*U*U,low=(y+margin)*U,high=(y+1.82)*U;
+  // A walk repeats the same clear columns at every fraction of a step.
+  // Only remember complete vertical gaps. An occupied column still needs
+  // the exact shoulder circle, and every structural edit expires the gaps.
+  const base=Math.floor(y+margin),cache=this.gaps||(this.gaps={
+   keys:new Int32Array(256),low:new Float64Array(256),high:new Float64Array(256)
+  });
+  if(cache.revision!==grid.revision){cache.keys.fill(0);cache.revision=grid.revision;}
   for(let i=Math.floor(x-r);i<=x+r;i++)for(let k=Math.floor(z-r);k<=z+r;k++){
-   for(let j=Math.floor(y+margin);j<=y+1.82;j++){
+   const key=bucket(i,base,k),slot=Math.imul(key,2654435761)>>>24;
+   if(cache.keys[slot]===key&&cache.low[slot]===low&&cache.high[slot]===high)continue;
+   let gap=true;
+   for(let j=base;j<=y+1.82;j++){
     const list=grid.table.get(bucket(i,j,k));
     if(!list||list.hi<=low||list.lo>=high)continue;
+    gap=false;
     for(let n=0;n<list.length;n++){
      const a=list[n].a;
      if(a[4]<=low||a[1]>=high||plant(a[6]))continue;
@@ -146,6 +157,7 @@ export class Terrain{
      if(dx*dx+dz*dz<R)return false;
     }
    }
+   if(gap&&grid.revision!==undefined){cache.keys[slot]=key;cache.low[slot]=low;cache.high[slot]=high;}
   }
   return true;
  }
diff --git a/solid/odyssey.js b/solid/odyssey.js
index 7792280..5b0b470 100644
--- a/solid/odyssey.js
+++ b/solid/odyssey.js
@@ -123,5 +123,11 @@ function windowStock(x,z,dx,dz){
   }
   band(43.95,47.58,47);band(47.58,48);
  }
+ // The two side doors open onto the lower terrace. Attach each transom
+ // to its forward neighbour without adding a new construction ID.
+ if(Math.abs(x)===22&&z===-96.5){
+  rows.push(box(x-.145,37.435,-94,x+.145,37.685,-90,11),
+   box(x-.065,37.685,-94,x+.065,47.72,-90,47));
+ }
  return rows;
 }
diff --git a/solid/taskView.js b/solid/taskView.js
index 8cf26f7..1fba8a9 100644
--- a/solid/taskView.js
+++ b/solid/taskView.js
@@ -6,10 +6,14 @@ export function taskView(create,settings={}){
  if(typeof SharedArrayBuffer!=='function'||typeof Atomics!=='object'||typeof Atomics.notify!=='function')return null;
  const slots=[];
  let live=[],generation=-1,serial=0;
- function release(){
+ function release(dispose=false){
   for(const s of live)retire(s);
   live=[];
-  for(const slot of slots)if(slot)slot.group=null;
+  for(const slot of slots)if(slot){
+   slot.group=null;
+   if(dispose)try{slot.worker.terminate();}catch{}
+  }
+  if(dispose)slots.length=0;
  }
  function boot(worker,message){
   release();generation=message.generation;serial=0;
diff --git a/stage.js b/stage.js
index 20b7c7d..42d7574 100644
--- a/stage.js
+++ b/stage.js
@@ -149,7 +149,13 @@ const team=taskView(()=>new Worker("taskPeer.js"));
 // exists. Never restart a running city or reapply an accepted packet.
 let retryCityAt=0,plainBoot=false;
 function deferCity(single){
- if(team)team.release();
+ if(team)team.release(single);
+ if(single){
+  // Optional helpers may still own the previous map's working memory.
+  // They have no live work until a new authoritative city exists.
+  for(const peer of [forecastWorker,parcelWorker])if(peer)try{peer.terminate();}catch{}
+  forecastWorker=parcelWorker=null;
+ }
  if(worker)dismiss();
  if(single)plainBoot=true;
  s.bootRetries=Math.min(6,(s.bootRetries||0)+1);
@@ -161,8 +167,11 @@ function bootCity(){
  let source;
  try{source=worker||hire();}
  catch(error){
-  if(!["TypeError","SecurityError","NotSupportedError","InvalidStateError","QuotaExceededError"].includes(error?.name))throw error;
-  deferCity(false);return false;
+  // A refused Worker allocation can surface as RangeError.
+  // Keep this recovery limited to construction, never simulation code.
+  const pressure=error?.name==="RangeError"||error?.name==="QuotaExceededError";
+  if(!pressure&&!["TypeError","SecurityError","NotSupportedError","InvalidStateError"].includes(error?.name))throw error;
+  deferCity(pressure);return false;
  }
  built=street;
  const retry=()=>{
@@ -180,7 +189,7 @@ function bootCity(){
   if(team&&!plainBoot)team.boot(source,message);
   else source.postMessage(message);
  }catch(error){
-  if(!["TypeError","DataCloneError","InvalidStateError","QuotaExceededError"].includes(error?.name))throw error;
+  if(!["TypeError","DataCloneError","InvalidStateError","QuotaExceededError","RangeError"].includes(error?.name))throw error;
   deferCity(true);return false;
  }
  return true;
@@ -374,6 +383,9 @@ function cancelLead(){
 function switchWorld(){
  // Each world has its own immutable room records. Switching does
  // not reset, pause or delete another player's game.
+ // No replay can cross rooms. Free its old frames before allocating
+ // the next world, even if the device has to retry that allocation.
+ film.clear();received=visible=previous=null;
  flightBuffer.reset();lead.clear();lead.shown=-1;s.pendingReset=null;s.game=s.nextGame;generation++;s.ready=false;s.loading=true;
  s.resetTick=-1;s.syncing=false;s.join=null;s.progress=0;s.playing=0;s.slow=false;
  s.effects.length=0;s.hit=null;s.status=null;s.notice='';s.until=0;
```
