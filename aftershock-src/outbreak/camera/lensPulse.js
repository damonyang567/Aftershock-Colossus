// The lamp and the reticle use the same authoritative camera pose.
// A shot writes its actual projection into the existing weather buffer.
// No extra bindings, framebuffers or offscreen passes are required.
let meter=null,word=0;
export function bindPulse(values,slot){meter=values;word=slot-1;}
// Last Ride Out surfaceContacts.lines, power/motion.paint and
// weather.shotLight. Use the same shot clock as the hand, including a
// guest's launch. A late host echo cannot restart this light.
const spectrum=[0,0xbd71ff,0x47ccff,0xff5b38,0xafff37,0xffce47];
function flashChannel(c){
 const u=(c&255)/255;
 return u<.04045?u*.0773993808:Math.pow(u*.9478672986+.0521327014,2.4);
}
// Outbreak shotFx.begin and energyView. The weather cone and the two
// clipped surfaces share one linear colour and decay. Only a change of
// finish needs an sRGB conversion. Callers consume the scratch value now.
const flash={};
let pigment,red,green,blue,opening=false;
export function muzzleFlash(w,age,first=w.serial===1){
 const comet=w.energy==='comet';
 if(!(age>=0&&age<(comet?.137:.075))||w.energy&&!comet)return null;
 const color=spectrum[w.tier]||w.light||0xff902b;
 if(color!==pigment){
  pigment=color;
  red=flashChannel(color>>16);green=flashChannel(color>>8);blue=flashChannel(color);
 }
 if(comet){
  const t=Math.max(0,(age-.014)/.123);
  flash.r=red;flash.g=green;flash.b=blue;
  flash.fade=1-t*t*(3-2*t);
 }else{
  // The pale centre lives in the jet. Cool the light on masonry much
  // faster, so the second exposure still shows the colour of the gas.
  const t=Math.min(1,Math.max(0,(age-.005)/.023));
  const hot=(w.frame?.12:.17)*(1-t*t*(3-2*t));
  flash.r=red+(1-red)*hot;
  flash.g=green+(.97-green)*hot;
  flash.b=blue+(.81-blue)*hot;
  // The hand arrives 5 ms into the exposure. Catch that first draw
  // at full power and let only the opening round fill another shutter.
  const left=Math.min(1,(.075-age)/.066);
  flash.fade=left*left*(first?1.34+1.54*(1-left):1);
 }
 return flash;
}
export function shotLight(w){
 if(!meter||meter.length<word+16)return;
 const light=w&&w.serial>0&&!w.cycle&&!w.knifeOnly&&!me?.reduceFlashing?
  muzzleFlash(w,time.now-w.shotAt):null;
 opening=!!light&&!w.energy&&w.serial===1;
 if(!light&&!meter[word+15])return;
 meter[word+12]=light?light.r:0;
 meter[word+13]=light?light.g:0;
 meter[word+14]=light?light.b:0;
 meter[word+15]=light?light.fade*(w.energy?49:w.frame?33:49):0;
 gpu.writeBuffer(meter,word+12,4);
}
// The donor projects a 7.5 ms exposure from the most recent shell.
// Carry those six values on the existing camera upload, only while the
// bounded sampling disc is on screen. The touch mesh has no brass mask.
let movingShell;
export function brassMotion(out,k,active){
 out[k+2]=0;
 const l=movingShell;
 if(!active||!l||!(l[44]>12)||l[63]<1.5||me?.reduceMotion||
    (typeof detail==='number'&&detail<.95)||(typeof pointer!=='undefined'&&pointer.touch))return;
 const x=l[39],y=1-l[43],z=l[44],u=l[45],v=-l[46];
 const reach=l[47]*34/z+.57*Math.hypot(u,v),aspect=l[33];
 if(!(x>=-reach/aspect&&x<=1+reach/aspect&&y>=-reach&&y<=1+reach))return;
 out[k]=x;out[k+1]=y;out[k+2]=z;out[k+3]=reach;
 out[k+4]=u;out[k+5]=v;
}
export function lensPulse(frame,contact=0){
 movingShell=frame?.lighting;
 if(!meter||meter.length<word+11)return;
 const l=frame?.lighting;
 // Two consecutive source planes mark a live Comet discharge. Reuse
 // the rifle's ten words for their exact projections for its 118 ms.
 // A negative first scale distinguishes plasma from burning powder.
 if(l&&frame.count===frame.opaque+2&&!me?.reduceFlashing){
  const i=frame.opaque*4,m=frame.forms,b=frame.batches;
  if(b[i+3]===4&&b[i+7]===5){
   const rear=b[i+2]*16,tip=b[i+6]*16;
   const span=2*Math.tan(l[32]*.5);
   const a=Math.max(1,-m[rear+14])*span,h=Math.max(1,-m[tip+14])*span;
   meter[word+1]=-Math.max(0,l[51]-1);
   meter[word+2]=.5+m[rear+12]/(a*l[33]);
   meter[word+3]=.5-m[rear+13]/a;
   meter[word+4]=-2*a/234;
   meter[word+5]=2*h/474;
   meter[word+6]=.5+m[tip+12]/(h*l[33]);
   meter[word+7]=.5-m[tip+13]/h;
   meter[word+8]=l[11];
   meter[word+9]=l[15];
   // Linear RGB8 fits exactly into one float, regardless of weapon tier.
   meter[word+10]=Math.round(255*l[48])+256*Math.round(255*l[49])+65536*Math.round(255*l[50]);
   gpu.writeBuffer(meter,word+1,10);
   return;
  }
 }
 let card=-1;
 if(l&&l[38]>.001&&!me?.reduceFlashing){
  let i=frame.opaque*4+3;
  if(frame.batches[i]===1)i+=4;
  if(i<frame.count*4&&frame.batches[i]===2)card=frame.batches[i-1]*16;
 }
 // Outbreak focus.js combines inspect and hip-fire blink in a single
 // focal plane. The existing film resolve already protects near geometry.
 // A reload needs only the pull word, even with no muzzle card at all.
 const quiet=!l||me?.reduceMotion||me?.reduceFlashing||
  (typeof pointer!=='undefined'&&pointer.touch)||(typeof detail==='number'&&detail<.95);
 const inspect=quiet?0:l[37]+.12*Math.abs(contact);
 // Let the first flash hit hardest, then clear the distant plane as
 // the stock comes home. At sight lock this is below the resolve cutoff.
 const blink=quiet||card<0?0:.31*(l[38]*(1-l[36]))**2;
 const focus=Math.max(inspect,blink);
 const pull=focus>.005?Math.fround(focus):0;
 if(card<0){
  const clear=meter[word+4]!==0;
  if(!clear&&meter[word+1]===pull)return;
  meter[word+1]=pull;meter[word+4]=0;
  gpu.writeBuffer(meter,word+1,clear?4:1);
  return;
 }
 const m=frame.forms;
 const height=Math.max(1.,-m[card+14])*2*Math.tan(l[32]*.5);
 const scale=Math.max(1.,Math.abs(m[card]));
 // Widen the pressure front across the barrel on ignition. The gas
 // folds back into the authored card before its smoke drifts away.
 // Keep the optical axis clear when aiming down the sights.
 const front=Math.max(0,1-l[67]/.052)*(1-l[36])*(opening?1:.36);
 const factor=height/(scale*(1+.16*front));
 meter[word+1]=pull;
 meter[word+2]=.5+m[card+12]/(height*l[33]);
 meter[word+3]=.5-m[card+13]/height;
 meter[word+4]=factor*l[33]*2/(1+.18*front);
 meter[word+5]=-factor*2;
 meter[word+6]=l[11];
 meter[word+7]=l[67];
 meter[word+8]=l[15];
 meter[word+9]=l[3];
 meter[word+10]=l[38];
 gpu.writeBuffer(meter,word+1,10);
}
