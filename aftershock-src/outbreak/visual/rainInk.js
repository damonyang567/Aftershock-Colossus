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


// Last Ride Out festival/ink.js, shared one-to-one with the original.
const tau=2*Math.PI,reserved=new Map();
function blank(w,h){
 if(typeof OffscreenCanvas==='undefined')return null;
 const paper=new OffscreenCanvas(1,1);
 reserved.set(paper,signPress(paper,w,h));
 return paper;
}
function press(paper,key){return reserved.get(paper)?.(key)}
export const booth=blank(512,576),clock=blank(256,256);
export function boothPaint(q,won,lit,ready,ticket){
    const c=press(booth,q.label+q.remaining+won);
    if(!c)return;
    c.fillStyle='#111c33';c.fillRect(0,0,512,576);
    c.textAlign='center';
    const type=(text,y,font,color,w=476)=>{c.fillStyle=color;c.font=font;c.fillText(text,256,y,w)};
    c.fillStyle='#ff85c7';c.fillRect(0,0,512,131);
    type('RAIN CHECK',96,'italic 900 78px Georgia, serif','#261934');
    type('BASE   /   BLOOM ARCADE',175,'bold 30px monospace','#ffdfae');
    // A torn ticket, with an ink punch for each paid attempt.
    c.fillStyle=ticket?'#60d4ff':'#ffe8c3';c.fillRect(27,202,458,149);
    for(const x of [27,485]){
      c.fillStyle='#111c33';c.beginPath();c.arc(x,276,17,0,tau);c.fill();
    }
    if(ticket){
      type('FREE DRAW',279,'900 69px Arial, sans-serif','#142439',396);
      type('AT GALE POST',326,'bold 36px monospace','#142439');
      type(q.redeem?'TICKET IN HAND':'TICKET TWIST',432,'900 54px Arial, sans-serif','#60d4ff');
      type(q.redeem?'BACK TO THE STREET':'90s TO REDEEM',504,'bold 37px monospace','#fff3d2');
      return;
    }
    const price=q.price?q.price.toLocaleString('en-US')+' PTS':'SOLD OUT';
    type(won?'REVIVE +1':q.active?'ON THE CLOCK':price,276,'900 65px Arial, sans-serif','#181932',394);
    type(q.active?q.detail:q.limit?'SELF-REVIVE  /  '+q.limit+'s LAP':'NO TICKETS LEFT',325,'bold 31px monospace','#872147',390);
    type(won?'BLOOM RESTORED':q.active?'FOLLOW THE LIGHTS':ready?'SPRINT BOTH CUTS':q.action,419,
      '900 45px Arial, sans-serif',lit?'#81ffdf':'#ffce85');
    type(q.active?'RETURN TO THIS STAND':ready?'BACK HERE ON FOOT':'TWO TRIES PER RUN',467,'bold 31px monospace','#fff3d2');
    for(let j=0;j<2;j++){
      c.fillStyle=j<q.remaining?'#ff85c7':'#354057';c.fillRect(66+196*j,500,184,47);
      c.fillStyle=j<q.remaining?'#191d2f':'#d6d6d6';c.font='bold 27px monospace';
      c.fillText(j<q.remaining?'TICKET':'USED',158+196*j,533);
    }

}

export function clockPaint(remaining){
 const c=press(clock,remaining);
 if(c)drawClock(c,remaining);
}
function drawClock(c,clock){
 c.clearRect(0,0,256,256);
      const accent=clock>4?'#81ffdf':'#ff85c7';
      c.fillStyle=accent;
      c.beginPath();c.moveTo(84,149);c.lineTo(172,149);c.lineTo(128,244);c.fill();
      for(const [radius,color] of [[95,'#111c33'],[84,accent],[69,'#111c33']]){
        c.fillStyle=color;c.beginPath();c.arc(128,99,radius,0,tau);c.fill();
      }
      c.textAlign='center';c.fillStyle='#fff3d2';c.font='900 70px Arial, sans-serif';
      c.fillText(clock+'s',128,121,119);
}
