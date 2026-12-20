// The marina uses flush contact surfaces from the quay to every stern.
// Each pier section owns its piles and can be cut independently.
import {pen,stock,gauges,letters,bench} from './kit.js';
function fit(s,d,tag){
 s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag});
}
function pontoon(s,x,z,width,length,index){
 const d=pen(x,.15,z),w=width*.5,quay=width>4;
 for(const sign of [-1,1]){
  const a=sign*(w-.29);
  for(const v of [.39,length-.39]){
   d(a-.13,-3.15,v-.13,a+.13,-.35,v+.13,40);
   d(a-.17,-1.65,v-.17,a+.17,-.94,v+.17,37);
   d(a-.17,-.87,v-.17,a+.17,-.78,v+.17,54);
  }
  d(a-.14,-.35,0,a+.14,-.11,length,8);
  const b=sign*(w-.06);
  d(b-.06,-.305,0,b+.06,-.025,length,quay?51:33);
  d(b-.06,-.025,0,b+.06,0,length,quay?45:41);
 }
 d(.12-w,-.11,0,w-.12,-.05,length,quay?20:40);
 if(quay){
  // Salt-stained waterline under a pale coping and inset courtesy lights.
  d(-w,-2.1,length-.16,w,-1.28,length,20);
  for(let j=0;j<4;j++){
   const u=-w+j*width/4;
   d(u,-1.28,length-.16,u+width/4-.0125,-.34,length,51);
  }
  d(-w,-.34,length-.16,w,-.305,length,55);
  d(.12-w,-.305,length-.16,w-.12,-.11,length,28);
  for(const side of [-1,1]){
   const u=side*1.57;
   if(Math.abs(x+u-29.5)<1.45||Math.abs(x+u-42.5)<1.45)continue;
   d(u-.25,-.61,length,u+.25,-.46,length+.05,33);
   d(u-.19,-.577,length+.05,u+.19,-.49,length+.066,18);
  }
  // Broken-bond limestone with a continuous border around each bay.
  const pitch=(width-.24)/4;
  for(let i=0;i<10;i++){
   const z0=i*length/10;
   for(let k=0;k<4+(i%2);k++){
    const u=.12-w+(k-(i%2)*.5)*pitch;
    d(Math.max(.12-w,u),-.05,z0,Math.min(w-.12,u+pitch)-.0125,0,z0+length/10-.0125,(i*5+k*3+index)%9===0?45:28);
   }
  }
 }else{
  // Recessed brass-edged marker lamps below the rim of each slip.
  for(const sign of [-1,1]){
   const u=sign*(w+.025);
   d(u-.025,-.224,1.85,u+.025,-.092,2.23,55);
   d(u+sign*.0375-.0125,-.2,1.896,u+sign*.0375+.0125,-.116,2.184,18);
  }
  const count=Math.round(length/.191),pitch=length/count;
  for(let i=0;i<count;i++)
   d(.12-w,-.05,i*pitch,w-.12,0,(i+1)*pitch-.0125,(i+index*3)%13===0?8:9);
 }
 s.add('road',stock(d.take()),null,0,{pinned:true,tag:quay?'Limestone promenade':'Teak walkway'});
}
function cleat(s,x,z){
 const d=pen(x,.15,z);
 d(-.115,0,-.24,.115,.046,.24,29);
 for(const k of [-1,1]){
  const v=.12*k;
  d(-.055,.046,v-.044,.055,.159,v+.044,54);
  d(-.038,.157,v*2.17-.056,.038,.195,v*2.17+.056,54);
 }
 d(-.062,.138,-.27,.062,.198,.27,54);
 fit(s,d,'Mooring cleat');
}
function channelLamp(s,x,z,signal){
 const d=pen(x,.15,z);
 d(-.14,0,-.14,.14,.075,.14,29);
 d(-.097,.075,-.097,.097,.68,.097,33);
 d(-.125,.68,-.125,.125,.753,.125,55);
 d(-.09,.753,-.09,.09,.99,.09,signal);
 for(const a of [-.09,.09])for(const b of [-.09,.09])d(a-.016,.753,b-.016,a+.016,.99,b+.016,29);
 d(-.138,.99,-.138,.138,1.061,.138,33);
 d(-.094,1.061,-.094,.094,1.106,.094,55);
 fit(s,d,'Fairway lamp');
}
// Face-mounted lifebuoy. The opening passes all the way through.
function rescue(s,x,z){
 const d=pen(x,.15,z,2);
 d(-.15,0,-.15,.15,.125,.15,29);
 d(-.073,.125,-.078,.073,1.58,.078,41);
 d(-.43,1.35,.078,.43,1.408,.16,54);
 for(let i=0;i<34;i++){
  const t=(i-17)*.025,b=t+.0125;
  const w=Math.sqrt(.425*.425-b*b),r=Math.sqrt(Math.max(0,.26*.26-b*b));
  const m=Math.abs(b)>.14&&Math.abs(b)<.267?41:38;
  d(-w,t+.98,.16,-r,t+1.005,.286,m);
  d(r,t+.98,.16,w,t+1.005,.286,m);
 }
 d(-.23,1.58,-.12,.23,1.99,.12,32);
 d(-.04,1.646,.12,.04,1.925,.134,41);
 d(-.14,1.746,.12,.14,1.825,.134,41);
 fit(s,d,'Life ring');
}
function berth(s,x,label){
 const d=pen(x,.15,95.92,2);
 d(-.211,0,-.2,.211,.126,.2,33);
 d(-.175,.126,-.15,.175,.868,.15,41);
 d(-.191,.868,-.158,.191,.992,.158,18);
 d(-.206,.992,-.17,.206,1.061,.17,33);
 d(-.168,.48,.15,.168,.771,.17,33);
 letters(d,label,0,.5375,.17,.025,41,1,.025);
 for(const u of [-.085,.085]){
  d(u-.052,.273,.15,u+.052,.378,.177,11);
  d(u-.035,.291,.177,u+.035,.361,.194,62);
 }
 fit(s,d,'Berth '+label);
}
function guard(s,x){
 const d=pen(x,.15,88.4);
 for(let j=0;j<=4;j++){
  const v=j*1.9;
  d(-.12,0,v-.12,.12,.12,v+.12,33);
  d(-.07,.12,v-.07,.07,1.06,v+.07,41);
  d(-.093,1.06,v-.093,.093,1.127,v+.093,55);
  if(j===4)continue;
  for(let i=0;i<24;i++){
   const a=i/24,b=(i+1)/24;
   const p=.96-.87*a*(1-a),q=.96-.87*b*(1-b);
   d(-.026,Math.min(p,q)-.021,v+1.9*a,.026,Math.max(p,q)+.021,v+1.9*b,39);
  }
 }
 fit(s,d,'Rope rail');
}
function shade(s,x){
 const d=pen(x,.15,90.7);
 for(const u of [-1.91,1.91])for(const v of [-1.15,1.15]){
  d(u-.117,0,v-.117,u+.117,.264,v+.117,28);
  d(u-.066,.264,v-.066,u+.066,2.64,v+.066,41);
  d(u-.088,2.47,v-.088,u+.088,2.55,v+.088,55);
 }
 for(const u of [-1.91,1.91])d(u-.085,2.64,-1.51,u+.085,2.747,1.51,9);
 for(const v of [-1.15,1.15])d(-2.09,2.55,v-.08,2.09,2.64,v+.08,9);
 for(let i=0;i<15;i++){
  const a=(i-7.5)*.29,m=i%2?39:33;
  for(let j=0;j<10;j++){
   const v=(j-5)*.321,y=3.027-Math.abs(j-4.5)*.061;
   d(a,y,v,a+.29,y+.074,v+.321,m);
  }
  for(const v of [-1.605,1.565])d(a,2.54,v,a+.29,2.754,v+.04,m);
 }
 fit(s,d,'Marina cabana');
 for(const u of [-1.14,1.14])bench(d,u,0,-.81,1.28);
 fit(s,d,'Oak bench');
}
function planter(s,x,z,phase){
 const d=pen(x,.15,z);
 d(-.24,0,-.65,.24,.07,.65,51);
 d(-.29,.07,-.71,.29,.4,.71,13);
 d(-.32,.4,-.75,.32,.46,.75,63);
 d(-.29,.46,-.72,.29,.49,.72,2);
 d(-.23,.49,-.69,.23,.675,.69,42);
 for(let j=0;j<9;j++){
  const a=j*2.39+phase,u=.21*Math.cos(a),v=(j-4)*.152;
  const h=.75+.13*Math.sin(1.8*a);
  d(u-.128,.49,v-.126,u+.128,h,v+.126,j%3?14:58);
  d(u-.07,h,v-.074,u+.07,h+.091,v+.074,j%4?38:39);
  d(u-.031,h+.091,v-.03,u+.031,h+.109,v+.03,23);
 }
 fit(s,d,'Terracotta flower trough');
}
function signalMast(s,x,z,colour){
 const d=pen(x,.15,z);
 d(-.21,0,-.21,.21,.112,.21,28);
 d(-.146,.112,-.146,.146,.426,.146,33);
 d(-.158,.426,-.158,.158,.494,.158,55);
 d(-.067,.494,-.067,.067,5.21,.067,41);
 d(-.043,5.21,-.043,.043,6.38,.043,54);
 d(-.091,6.38,-.091,.091,6.53,.091,55);
 d(-.136,.82,-.014,-.111,6.3,.014,39);
 d(-.155,6.278,-.028,.052,6.32,.028,55);
 d(-.156,.781,-.043,-.067,.849,.043,55);
 // Tapered yacht-club pennants, striped across their hoist.
 for(let j=0;j<20;j++){
  const u=.043+j*.125,v=Math.sin(j*.44)*.104;
  const h=.592-j*.027,y=5.74-.16*j/20+.034*Math.cos(j*.42);
  d(u,y-h,v-.036,u+.125,y+h,v+.036,j>=4&&j<8?39:colour);
 }
 fit(s,d,'Yacht club pennant');
}
// Bright stainless swim ladders with teak anti-slip treads and a clear
// gap down the middle for the swimmer approaching from the fairway.
function ladder(s,x){
 const d=pen(x,.15,115);
 for(const sign of [-1,1]){
  const u=sign*.45;
  d(u-.08,0,-.355,u+.08,.05,-.195,55);
  d(u-.032,.05,-.31,u+.032,.59,-.24,54);
  d(u-.032,-2.24,.195,u+.032,.59,.265,54);
  for(let j=0;j<9;j++){
   const v=j/9,y=.59+.135*Math.sin(Math.PI*v),h=.59+.135*Math.sin(Math.PI*(v+1/9));
   d(u-.032,Math.min(y,h),-.31+j*.064,u+.032,Math.max(y,h)+.061,-.31+(j+1)*.064,54);
  }
 }
 for(let j=0;j<7;j++){
  const y=-.253-.306*j;
  d(-.418,y-.05,.154,.418,y,.306,54);
  d(-.394,y,.167,.394,y+.019,.293,9);
 }
 fit(s,d,'Bathing ladder');
}
// Lines terminate on the yacht cap rail. The lowest part of the
// catenary sits outside the deck, clear of the boarding path.
function mooring(s,x,z,sign){
 const hull=x+6.5*sign,beam=hull===23?3.04:hull===36?3.47:2.94;
 const d=pen(x,0,z),end=6.5-beam+.08;
 const height=t=>.321+.431*t-.88*t*(1-t);
 for(let j=0;j<24;j++){
  const a=j/24,b=(j+1)/24,v=sign*(.988+(end-.988)*a),w=sign*(.988+(end-.988)*b);
  d(Math.min(v,w),Math.min(height(a),height(b))-.027,-.028,Math.max(v,w),Math.max(height(a),height(b))+.027,.028,39);
 }
 const u=sign*end;
 d(u-.055,.67,-.14,u+.055,.705,.14,55);
 d(u-.03,.705,-.125,u+.03,.765,-.05,54);
 d(u-.03,.705,.05,u+.03,.765,.125,54);
 fit(s,d,'Braided mooring line');
}
export function docks(s){
 for(let j=0;j<8;j++)pontoon(s,18+4.75*(j+.5),88,4.75,8.5,j);
 for(const x of [29.5,42.5]){
  for(let j=0;j<4;j++){
   const v=96.5+j*4.625;
   pontoon(s,x,v,2.35,4.625,j);
   for(const a of [-1,1]){
    cleat(s,x+.926*a,v+1.14);
    if(j===1||j===2)mooring(s,x,v+.98,a);
    const d=pen(x+1.3*a,.15,v+2.81);
    d(-.1,-1.53,-.119,.1,-.14,.119,37);
    d(-.117,-.5,-.136,.117,-.425,.136,41);
    d(-.117,-1.3,-.136,.117,-1.225,.136,41);
    d(-.125,-.195,-.065,.125,-.123,.065,54);
    fit(s,d,'Rubber fender');
   }
  }
  ladder(s,x);
  channelLamp(s,x-.92,114.65,52);
  channelLamp(s,x+.92,114.65,53);
  rescue(s,x-.91,97.025);
  shade(s,x);
  for(const sign of [-1,1])planter(s,x+2.36*sign,90.7,sign);
 }
 guard(s,18.22);guard(s,55.78);
 signalMast(s,18.95,93.9,38);signalMast(s,55,93.9,33);
 for(let i=0;i<3;i++){
  const x=23+i*13;
  berth(s,x-3.09,'0'+(i+1));channelLamp(s,x+3.12,96.17,18);
 }
}
