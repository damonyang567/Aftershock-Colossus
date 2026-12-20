// Last Ride Out's original base dial, its copper filaments and retained
// drawing surfaces. No image allocation until someone's first call.
// Spawn keeps the original canvas as the texture source. First request
// its brush at the reserved size. Resizing the same canvas for the first
// visible quote resets its drawing state and retains that brush.
function signPress(page,w,h,printed=false){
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
  if(painted&&key===last)return null;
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

// A fixed drawing has no changing price or timer. Hold just the source
// until its first active draw. A lost brush invalidates its one impression.
function fixedSign(page,w,h,printed,draw){
 let request;
 let revision=0,used=false,misses=0,after=0;
 function update(){
  if(after&&performance.now()<after)return;
  if(!request)request=signPress(page,w,h,printed);
  const pen=request(revision);
  if(!pen)return;
  try{
   // Rebuild the whole image, including transparent edges and state.
   if(used)page.width=w;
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

const tau=Math.PI*2;
function glow(c,width){
  c.shadowBlur=12;c.shadowColor='#ff7916';
  c.strokeStyle='#ff6516b8';c.lineWidth=width+5;c.stroke();
  c.shadowBlur=0;c.strokeStyle='#fff3b7';c.lineWidth=width;c.stroke();
}

// Ten finger holes and a hang-up switch, split by live copper veins.
// Both maps are drawn once, without consuming the encounter's random stream.
function dial(c){
  c.translate(256,256);
  const scorch=c.createRadialGradient(0,0,0,0,0,253);
  for(const [at,color] of [[0,'#1c0f0cee'],[.76,'#38160bb0'],[.9,'#d649194f'],[1,'#af361500']])
    scorch.addColorStop(at,color);
  c.fillStyle=scorch;c.fillRect(-256,-256,512,512);
  c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    c.moveTo(Math.cos(a)*224,Math.sin(a)*224);
    c.arc(0,0,224,a,a+.595);
    c.moveTo(Math.cos(a)*175+18,Math.sin(a)*175);
    c.arc(Math.cos(a)*175,Math.sin(a)*175,18,0,tau);
  }
  c.moveTo(116,0);c.arc(0,0,116,0,tau);
  glow(c,2.8);
  c.beginPath();
  for(let i=0;i<13;i++){
    const a=i*tau/13;
    c.moveTo(81*Math.cos(a),81*Math.sin(a));
    for(let j=1;j<=10;j++){
      const r=81+j*15+4*Math.sin(j*i+1),u=a+.075*Math.sin(i*41+j*17);
      c.lineTo(r*Math.cos(u),r*Math.sin(u));
      if(j===7||j===4){
        c.lineTo((r+13)*Math.cos(u-.17),(r+13)*Math.sin(u-.17));
        c.moveTo(r*Math.cos(u),r*Math.sin(u));
      }
    }
  }
  glow(c,1.35);
  c.beginPath();c.moveTo(-67,-3);
  c.bezierCurveTo(-60,-69,60,-69,67,-3);
  c.lineTo(34,-3);c.lineTo(30,-23);c.quadraticCurveTo(0,-33,-30,-23);
  c.lineTo(-34,-3);c.closePath();c.fillStyle='#ffd882';c.fill();
  c.font='bold 48px monospace';c.textAlign='center';c.fillText('BASE',0,55);
}
function filaments(c){
  c.beginPath();
  for(let i=0;i<20;i++){
    const x=26+i*51,h=68+142*(.5+.5*Math.sin(i*53+2));
    c.moveTo(x,256);
    for(let j=1;j<=11;j++){
      const t=j/11;
      c.lineTo(x+6*Math.sin(i*8+j*3)+13*Math.sin(t*3+i),255-t*h);
    }
    c.moveTo(x-24,253);c.quadraticCurveTo(x,229,x+25,253);
  }
  glow(c,1.6);
  for(let i=0;i<140;i++){
    const a=Math.abs(Math.sin(i*37+6));
    c.fillStyle=i%4?'#ffab45bb':'#fff5ce';
    c.fillRect((i*73)%1024,247-235*a*a,1.8,2+i%5);
  }
}

const tasks=[];
function sheet(w,h,paint){
 if(typeof OffscreenCanvas==='undefined')return null;
 const page=new OffscreenCanvas(1,1);
 tasks.push(fixedSign(page,w,h,false,c=>{c.lineJoin=c.lineCap='round';paint(c);}));
 return page;
}
export const plate=sheet(512,512,dial),wire=sheet(1024,256,filaments);
export function impression(){for(const paint of tasks)paint();}
