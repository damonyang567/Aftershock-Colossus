// The original Last Ride Out retail/print.js wall lettering, silhouettes
// and enamel wear. The garage rack gets a fourth copy for Rivet Sun.
const ink='#08171e',milk='#fff5db';
export const cards=Array.from({length:4},()=>typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1));
const presses=[],lots=['A1','B2','C3','GAR'];
export function quoteCard(a,offer,pattern){
 const slot=a.i,card=cards[slot];
 if(!card)return;
 // No brushes or full pages are allocated until a survivor sees a case.
 const scale=typeof pointer!=='undefined'&&pointer.touch ? .5 : 1;
 const press=presses[slot]||(presses[slot]=signPress(card,896*scale,672*scale,scale<1));
 const action=offer.locked?'LOCKED':offer.owned&&!offer.refill?'OWNED':offer.refill?(offer.full?'FULL':'REFILL'):'BUY';
 const price=action==='BUY'||action==='REFILL'?offer.price:0;
 const brush=press(action,price,pattern,a.costInk);
 if(!brush)return;
 try{
  brush.setTransform(card.width/896,0,0,card.height/672,0,0);
  printCard(brush,896,672,{pattern,color:a.costInk,lot:lots[slot]},{action,price});
 }catch(error){
  if(!['InvalidStateError','RangeError','OperationError','UnknownError','AbortError','QuotaExceededError'].includes(error?.name))throw error;
  presses[slot]=null;
 }
}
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
 let brush=acquire(),lastAction,lastPrice,lastPattern,lastInk,painted=false,misses=0,retryAt=0;
 return (action,price,pattern,color)=>{
  if(brush&&lost(brush)){brush=null;painted=false}
  if(painted&&lastAction===action&&lastPrice===price&&lastPattern===pattern&&lastInk===color)return null;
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
     lastAction=action;lastPrice=price;lastPattern=pattern;lastInk=color;
     painted=true;misses=retryAt=0;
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

function printCard(ctx,w,h,site,{action,price}){
  const {pattern,color}=site;
  const rect=(c,x,y,a,b)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)};
  function disc(c,x,y,r){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  function shape(c,...points){
    ctx.fillStyle=c;ctx.beginPath();
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fill();
  }
  function text(c,size,y,s,width=w-48,x=w/2,face='Arial, sans-serif'){
    ctx.fillStyle=c;ctx.font='900 '+size+'px '+face;
    ctx.textAlign='center';ctx.fillText(s,x,y,width);
  }
  function silhouette(){
    ctx.save();ctx.translate(w/2,214);
    // Keep the Last Light pictograms and fin counts. A pump, twin tubes
    // and a cut-away stock distinguish the garage shotgun from Zipline.
    if(pattern.energy){
      ctx.scale(.84,.84);
      disc(color,0,0,135);disc(ink,0,0,107);
      for(let i=0;i<12;i++){
        ctx.rotate(Math.PI/6);rect(milk,-6,-151,12,42);
      }
      disc(milk,0,0,77);disc(color,0,0,60);disc(ink,-9,0,36);
      for(const s of [-1,1])for(let j=-2;j<=2;j++)rect(color,s*171,j*27-6,s*(177-22*Math.abs(j)),12);
    }else if(pattern.type==='SHOTGUN'){
      shape(milk,-321,-40,139,-40,204,-9,317,-36,317,59,197,24,124,12,-32,12,-32,-13,-321,-13);
      rect(milk,-288,-5,236,18);rect(color,-233,-14,146,48);
      for(let i=0;i<6;i++)rect(ink,-218+i*22,-4,8,30);
      shape(milk,91,7,149,9,183,80,134,80);
      shape(color,-16,-56,120,-56,148,-28,-16,-28);
      rect(ink,16,-16,84,13);rect(milk,-290,-58,20,19);
      for(const side of [-1,1])rect(color,side*346,-25,side*42,10);
    }else{
      const heavy=pattern.frame===1;
      for(const s of [-1,1])for(let j=-1;j<=1;j++)rect(color,s*296,26*j-16,s*(101-21*Math.abs(j)),8);
      ctx.scale(heavy?.84:1,heavy?1.2:1);
      shape(milk,-262,-50,139,-50,163,-24,244,-24,244,16,108,16,120,87,44,87,9,16,-262,16);
      shape(color,-241,-68,93,-68,131,-33,-241,-33);
      shape(ink,45,13,86,13,99,70,70,70);
      for(let i=0;i<pattern.fins;i++){
        const x=-227+41*i;
        shape(ink,x+14,-77,x+32,-77,x+5,23,x-13,23);
      }
      if(!heavy){
        shape(milk,-99,15,-36,15,-55,104,-120,94);
        shape(color,163,-27,273,-55,273,36,167,16);
      }else rect(color,-262,-20,66,27);
      rect(ink,-38,-14,104,10);
    }
    ctx.restore();
  }
  const tint=action==='LOCKED'?'#a6b6bc':color;
  // Screen the lamp into the stock once per quote. Keep abrasion and
  // reflected sky on the pictogram, clear of all lettering and digits.
  rect(ink,0,0,w,h);
  const wash=ctx.createRadialGradient(w/2,196,18,w/2,196,454);
  wash.addColorStop(0,color+'46');wash.addColorStop(1,ink);
  rect(wash,0,66,w,282);
  for(let i=1;i<=128;i++){
    rect(i%3?'#08111839':'#fff4d42e',(i*113.37)%w,72+(i*i*3.31)%274,i%13?3:10,2);
  }
  shape('#fff5df0e',0,66,w,66,w,104,0,292);
  shape('#fff5df0b',0,310,w,122,w,138,0,326);
  silhouette();
  for(const x of [18,w-26]){
    rect(color,x,92,8,62);rect(color,x,278,8,62);
  }
  rect(tint,0,0,w,66);
  shape(ink,0,0,344,0,306,66,0,66);
  text(milk,42,48,'WALL BUY',265,157);
  text(ink,38,46,pattern.type+'   /   '+site.lot,490,607,'monospace');
  text(milk,132,468,pattern.name,w-78);

  // A separate high-contrast price ticket survives texture minification.
  // The action has its own field, so REFILL never squeezes the numerals.
  const base=496;
  rect(tint,0,base,w,h-base);
  rect(milk,0,base,w,6);
  if(price){
    shape(ink,20,518,294,518,258,650,20,650);
    text(tint,63,606,action,196,143);
    text(ink,139,634,String(price),373,487);
    text(ink,72,627,'PTS',165,776);
  }else{
    text(ink,126,630,action,w-170);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const x=w/2+side*(312+34*i);
      shape(ink,x,548,x+18,548,x-4,622,x-22,622);
    }
  }
}
