// Spawn keeps the original canvas as the texture source. First request
// its brush at the reserved size. Resizing the same canvas for the first
// visible quote resets its drawing state and retains that brush.
export function signPress(page,w,h,printed=false){
 const options=printed?{willReadFrequently:true}:undefined;
 const lost=pen=>!pen||("isContextLost" in pen&&pen.isContextLost?.()===true);
 function acquire(){
  try{
   const pen=page.getContext("2d",options);
   return lost(pen)?null:pen;
  }catch{return null}
 }
 let brush=acquire(),last,painted=false,misses=0,retryAt=0;
 return key=>{
  if(brush&&lost(brush)){brush=null;painted=false}
  // A retired texture may have been shrunk while retaining a healthy
  // context. Its old key no longer describes the pixels on that page.
  if(painted&&key===last&&page.width===w&&page.height===h)return null;
  // No timer or worker. Only the owner of an active street display can
  // ask again. A sustained outage uses the elapsed time limit below.
  if(!brush){
   if(retryAt&&performance.now()<retryAt)return null;
   brush=acquire();
  }
  if(brush){
   try{
    if(page.width!==w)page.width=w;
    if(page.height!==h)page.height=h;
    if(page.width===w&&page.height===h&&!lost(brush)){
     last=key;painted=true;misses=retryAt=0;
     return brush;
    }
   }catch{}
  }
  // A failed first impression may be retried at the very next picture.
  // Longer outages back off. Never allocate a replacement for this page.
  brush=null;painted=false;
  if(++misses>1)retryAt=performance.now()+Math.min(2000,125*2**Math.min(4,misses-2));
  return null;
 };
}

// An allocation may fail during a draw as well as when requesting
// the brush. Do not hide programming errors in the drawing routine.
function interruptedPrint(error){
 return ["InvalidStateError","RangeError","OperationError","UnknownError","AbortError","QuotaExceededError"].includes(error?.name);
}

// A failed impression can leave a clip or transform on the stack. Reset
// it in place where possible, without resizing an already full atlas.
function resetPage(page,pen,w){
 if(typeof pen.reset==="function")pen.reset();
 else page.width=w;
}

// A fixed drawing has no changing price or timer. Hold just the source
// until its first active draw. A lost brush invalidates its one impression.
export function fixedSign(page,w,h,printed,draw){
 let request;
 let revision=0,used=false,misses=0,after=0;
 function update(){
  if(after&&performance.now()<after)return;
  if(!request)request=signPress(page,w,h,printed);
  const pen=request(revision);
  if(!pen)return;
  try{
   // Rebuild the whole image, including transparent edges and state.
   if(used)resetPage(page,pen,w);
   used=true;
   // A loss during the copy can leave the destination empty without
   // throwing. Keep it due for a fresh drawing after recovery.
   if(draw(pen)!==false&&!("isContextLost" in pen&&pen.isContextLost?.()===true)){
    misses=after=0;return;
   }
  }catch(error){
   // A brush may be available even when its image storage is not.
   // Let program errors surface normally.
   if(!interruptedPrint(error))throw error;
  }
  revision++;
  if(++misses>1)after=performance.now()+Math.min(2000,125*2**Math.min(4,misses-2));
 }
 return update;
}

// Auto and Max use different artists in the original. The canvas is
// registered only once and its original brush cannot change its policy.
// On a quality change, paint the new version separately, copy the complete
// picture without scaling, and release that temporary surface immediately.
export function profileSign(page,w,h,choose,paint){
 let primary,press,review,copy,target,filled=false,partial=false;
 let desired,failures=0,after=0;
 function clear(){
  const spare=copy;
  review=copy=target=null;
  if(spare){
   try{spare.width=1;spare.height=1}
   catch(error){if(!interruptedPrint(error))throw error}
  }
 }
 function retry(){
  // The brush is reserved before work begins. Drop that reservation if
  // a partial image escaped, even if the next visitor asks for the same key.
  press=null;
  clear();
  if(++failures>1)after=performance.now()+Math.min(2000,125*2**Math.min(4,failures-2));
 }
 function print(now){
  if(!press){
   if(primary===undefined)primary=now;
   press=signPress(page,w,h,primary);
  }
  const brush=press(now);
  if(brush){
   clear();
   // A material with several signs can bind a blank one-pixel sister
   // before its own first draw. Respect the brush already on the page.
   if("getContextAttributes" in brush){
    const prior=brush.getContextAttributes?.()?.willReadFrequently;
    if(typeof prior==="boolean")primary=prior;
   }
   // A profile switch can follow an interrupted primary draw. A leftover
   // clip would also crop a complete replacement copied onto this brush.
   if(partial||filled&&now===primary){
    resetPage(page,brush,w);
    partial=false;
   }
   if(now===primary){
    partial=true;
    paint(brush);
    if(brush.isContextLost?.()===true){retry();return}
    partial=false;filled=true;
    failures=after=0;
    return;
   }
   target=brush;
   copy=new OffscreenCanvas(1,1);
   review=signPress(copy,w,h,now);
  }
  if(!target)return;
  if(now===primary){clear();return}
  if(target.isContextLost?.()===true){retry();return}
  const pen=review(now);
  if(!pen)return;
  paint(pen);
  if(pen.isContextLost?.()===true){retry();return}
  target.save();
  try{
   target.globalCompositeOperation="copy";
   target.drawImage(copy,0,0);
  }finally{target.restore()}
  if(target.isContextLost?.()===true||pen.isContextLost?.()===true){retry();return}
  filled=true;
  failures=after=0;
  clear();
 }
 return ()=>{
  const now=choose();
  if(now!==desired){desired=now;failures=after=0}
  if(after&&performance.now()<after)return;
  try{print(now)}
  catch(error){
   if(!interruptedPrint(error))throw error;
   retry();
  }
 };
}
