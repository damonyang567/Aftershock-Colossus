// The Atlantic beach. All deck heights here are relative to the dry sand.
// A lifeguard tower has two separate lines of support, a raised floor and
// a real lookout. The pier can lose any of its spans out to sea.
import {pen,gauges,stock,letters,cylinder,bench} from '../solid/kit.js';
import {merge,mass} from '../solid/runs.js';
import {valve} from '../solid/reservoir.js';
import {bullnose,type,luminaire} from './craft.js';
import {shadeCloth,fitPad,fitCooler,fitTray} from './linen.js';

function put(s,d,tag,kind='prop',f=null,seat=0,emptyKg=0,seamed=false){
 const pieces=stock(gauges(d.take(),kind));
 // Neighbouring panels of the same dye still need the shared vertex
 // where their curved seam meets the next ring.
 const spans=seamed?pieces:merge(pieces);
 // A hollow shell owns its full collision profile, including after a
 // cut. Scale the gauge of its individual pieces by the empty weight.
 if(emptyKg){
  const fraction=Math.min(1,emptyKg/spans.reduce((sum,a)=>sum+mass(a),0));
  for(const a of spans)a[8]=(a[8]??1)*fraction;
 }
 return s.add(kind,spans,f,seat,{bay:0,tag});
}

// Each quarter-metre swatch carries its parent half-metre band. Even
// after a cut, the remaining corners can find the pole from the centre
// of the surviving rectangle. Keep the profile in step with beachCloth.
function canvasHeight(i,j){
 const x=Math.abs(i),z=Math.abs(j),r=Math.hypot(x,z);
 const edge=(x+.5)**2+(z+.5)**2>25;
 const scale=edge?5/r:1;
 const fold=Math.min(x,z,Math.abs(x-z)*.707107);
 const top=2.5375-(.35*r+.086*fold)*scale*.25;
 return [r<=1?2.375:top-(edge?.1075:.03125),top];
}
let gores;
function courses(){
 const strips=[];
 for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
  if((i+.5)**2+(j+.5)**2>25)continue;
  let low=3,top=0;
  for(let a=i;a<=i+1;a++)for(let b=j;b<=j+1;b++){
   const p=canvasHeight(a,b);low=Math.min(low,p[0]);top=Math.max(top,p[1]);
  }
  // Centre the nine-cell collision layer on the cloth. The convex
  // envelope of a whole pitch would fill its underside with stock.
  const seat=Math.round((low+top)*40-4.5)/80;
  strips.push([i,j,seat,seat+.1125]);
 }
 return strips;
}
export function parasol(s,d,m,style,x,z,y=.15,f=null,level=0){
 cylinder(d,0,0,0,.211,.075,28,5);
 d(-.033,.075,-.033,.033,1.81,.033,m===46||m===35?8:9);
 d(-.057,1.81,-.057,.057,1.926,.057,55);
 d(-.033,1.926,-.033,.033,2.4,.033,9);
 for(const [i,j,low,top] of gores??=courses()){
  const pale=style===2||style===0&&(i<0)!==(j<0);
  const skin=d(i*.25,low,j*.25,(i+1)*.25,top,(j+1)*.25,pale?39:m);
  // The two café parasols face along Z. Beach seating faces east.
  const u=f?i:j,v=f?j:-1-i;
  skin[10]=1028+Math.floor((u+5)/2)+5*Math.floor((v+5)/2);
  skin[8]=.033;
 }
 cylinder(d,0,2.5125,0,.126,.07,style===1?39:55,5);
 d(-.033,2.5825,-.033,.033,2.663,.033,55);
 const n=put(s,d,'Striped parasol','awning',f,level,32,true);
 shadeCloth(s,n,m,style,x,z,y);
}

// A shallow peaked canopy on four teak legs. Pleats gather into ties
// at the posts, leaving the long sides and the view to the ocean open.
function cabana(s,d,m,design){
 const trim=m===35?62:35,teak=design===2?8:9;
 const front=1.2625,back=-1.0375;
 for(const sign of [-1,1]){
  const x=sign*1.3375;
  for(const z of [back,front]){
   d(x-.05,0,z-.057,x+.05,.112,z+.057,55);
   d(x-.05,.112,z-.044,x+.05,1.011,z+.044,teak);
   d(x-.05,1.011,z-.066,x+.05,1.095,z+.066,m);
   d(x-.05,1.095,z-.044,x+.05,2.196,z+.044,teak);
   const dir=z===back?1:-1;
   for(const [b,t,reach] of [[.078,.435,.315],[.435,.813,.232],[.813,1.011,.151],[1.011,1.095,.162],[1.095,1.42,.205],[1.42,1.75,.303],[1.75,1.978,.432],[1.978,2.196,.585]]){
    const x0=x-sign*.06875,a=z-dir*.045,c=z+dir*reach;
    const pleat=d(x0-.01875,b,Math.min(a,c),x0+.01875,t,Math.max(a,c),b===1.011?m:39);
    pleat[8]=.055;pleat[10]=1024;
   }
  }
  d(x-.05,2.196,back-.047,x+.05,2.302,front+.047,9);
 }
 for(const z of [back,front])d(-1.2875,2.196,z-.044,1.2875,2.302,z+.044,9);
 // Broad stripes share a shallow pitch and a level scalloped hem.
 for(let j=-6;j<=6;j++){
  const a=(j-.5)*.225,b=a+.225,k=Math.abs(j);
  // Pairs of woven stripes, a tipped border or a broad centre block.
  const dyed=design===0?k%4<2:design===1?k===6||k===4:k<=2||k===6;
  const color=dyed?m:39;
  const low=2.302+.025*(6-Math.abs(j)),top=low+(j?.0375:.0125);
  const roof=d(a,low,back-.08,b,top,front+.08,color);
  roof[8]=.048;
  roof[10]=j<0?1054:j>0?1055:1024;
  for(const z of [back-.105,front+.08]){
   const skirt=d(a,2.1375,z,b,top,z+.025,color);
   skirt[8]=.052;skirt[10]=roof[10];
  }
  const lip=front+.08;
  const lobe=d(a+.0125,2.075,lip,b-.0125,2.1125,lip+.025,color);
  lobe[8]=.052;lobe[10]=1024;
  const tip=d(a+.05,2.05,lip,b-.05,2.075,lip+.025,color);
  tip[8]=.052;tip[10]=1024;
 }
 for(const z of [back-.105,front+.08]){
  const welt=d(-1.4625,2.1125,z,1.4625,2.1375,z+.025,trim);
  welt[8]=.052;welt[10]=1024;
 }
 put(s,d,'Beach cabana','awning',null,0,75);
}
// A woven runner, a folded bath sheet and a rolled hand towel. The fold
// is on the outer side of the lounger so it never meets the drinks table.
function towel(d,u,v,style,base,band){
 const side=Math.sign(u);
 if(style===1){
  const z=v+.61;
  const x=u+side*.043;
  // Binding at either end follows the full cross section of the roll.
  for(let j=0;j<5;j++){
   const y=.4+j*.03,h=Math.sqrt(.075**2-((j-2)*.03)**2);
   d(x-.215,y,z-h,x+.215,y+.03,z+h,base)[10]=1024;
   for(const e of [-1,1]){
    const a=x+.226*e;
    d(a-.011,y,z-h,a+.011,y+.03,z+h,band)[10]=1024;
   }
  }
  return;
 }
 const drape=style===2,z=v+(drape?.175:.493);
 const mid=u+side*(drape?.064:-.032),w=drape?.308:.222;
 // A wide field of dye and two fine woven borders at the foot.
 const edge=z+(drape?.492:.224),end=edge+.12;
 const panel=(a,b,color)=>d(mid-w,.4,a,mid+w,.425,b,color)[10]=1024;
 panel(z,edge,base);
 panel(edge,edge+.0375,band);
 panel(edge+.0375,edge+.0625,base);
 panel(edge+.0625,edge+.075,band);
 panel(edge+.075,end,base);
 if(drape){
  const a=u+side*.372;
  d(a-.0125,.21,z,a+.0125,.4,end,base)[10]=1024;
  d(a-.0125,.181,z,a+.0125,.21,end,band)[10]=1024;
 }else{
  d(mid-w+.018,.425,z+.022,mid+w-.018,.45,z+.158,base)[10]=1024;
 }
}
function chaise(s,d,x,z,u,v,cloth,accent,style,rise){
 for(const sign of [-1,1]){
  const x=u+.34*sign;
  for(const z of [-.63,.71])d(x-.021,0,z+v-.027,x+.021,.265,z+v+.027,8);
  d(x-.023,.265,v-.956,x+.023,.325,v+.949,9);
  const hinge=u+.361*sign;
  d(hinge-.018,.325,v-.451,hinge+.018,.405,v-.389,55);
  const cord=u+.34375*sign;
  d(cord-.00625,.3625,v-.35,cord+.00625,.3875,v+.903,cloth===39?46:39)[10]=1024;
 }
 // Recess the foot crosspiece to cast a narrow shadow under the
 // cushioned lip. The nose and the neck roll use the same sewn pitch
 // as the back so each one has a continuous, independently cuttable edge.
 d(u-.316,.272,v+.855,u+.316,.325,v+.917,8);
 d(u-.3375,.325,v-.375,u+.3375,.4,v+.925,cloth)[10]=1024;
 d(u-.3125,.3,v+.925,u+.3125,.4,v+1.0125,cloth)[10]=1027;
 let y=.4;
 for(let j=0;j<6;j++){
  const z=v-.375-j*.1125;
  const w=j<4?.3375:j===4?.325:.3;
  const next=y+rise+(j===4?.025:j===5?-.0375:0);
  const ink=j<4?cloth:j===4?accent:style===1?cloth:accent;
  d(u-w,y-.075,z-.1125,u+w,next,z,ink)[10]=1027;
  y=next;
 }
 if(style)towel(d,u,v,style,accent,cloth===accent?39:cloth);
 const n=put(s,d,'Teak chaise','furniture',null,0,17);
 fitPad(s,n,x,z,u,v,cloth,accent,style,rise);
}
function cooler(d,x,y,z,m){
 d(x-.21,y,z-.14,x+.21,y+.258,z+.14,m)[8]=.18;
 d(x-.226,y+.258,z-.153,x+.226,y+.313,z+.153,41);
 for(const a of [-.223,.223])d(x+a-.015,y+.167,z-.064,x+a+.015,y+.221,z+.064,34);
 d(x-.046,y+.208,z+.14,x+.046,y+.293,z+.174,29);
}
function pair(s,x,z,i,m,style){
 const d=pen(x,.15,z,1);
 if(style===3)cabana(s,d,m,i%3);
 else parasol(s,d,m,style,x,z);
 for(const k of [-1,1]){
  const n=i*11+k*3;
  const u=.718+.036*Math.sin(n*.879),v=.326+.273*Math.cos(n*.723);
  const cloth=i%3===0?46:i%7===3&&k<0?35:39;
  const accent=cloth!==39?39:k<0?m===38?46:35:i%3===1?38:62;
  const fold=(i*2+(k>0?1:0))%5;
  chaise(s,d,x,z,u*k,v,cloth,accent,fold===4?0:fold,Math.round(5.7+1.8*Math.sin(n))/80);
 }
 if(i%3===0){
  cooler(d,0,0,.635,m);
  fitCooler(s,put(s,d,'Beach cooler','furniture'),x,z,m);
 }else{
  d(-.139,0,.481,.139,.055,.755,9);
  d(-.04,.055,.576,.04,.389,.656,55);
  d(-.232,.389,.406,.232,.427,.821,9);
  const book=i%2?.075:-.102,glass=i%2?-.118:.112;
  const zglass=i%4?.604:.698;
  d(book-.077,.427,.48,book+.077,.456,.727,i%2?46:38);
  d(book-.064,.456,.491,book+.077,.469,.717,57);
  cylinder(d,glass,.427,zglass,.054,.183,i%4?34:35,4);
  d(glass-.009,.61,zglass-.01,glass+.009,.703,zglass+.01,i%2?38:39);
  fitTray(s,put(s,d,'Drinks and paperback','furniture'),x,z,glass,zglass,i%4?34:35,i%2?38:39);
 }
}

// Fitted orange life ring with four reflective bindings. The opening
// through the centre is a true cut in its cross-section.
function ring(d,x,y,z){
 const r=.324,step=r/8;
 for(let i=-8;i<8;i++){
  const h=(i+.5)*step,w=Math.sqrt(r*r-h*h),a=Math.sqrt(Math.max(0,.187**2-h*h));
  const tint=Math.abs(h)<.061?39:38;
  const layer=(u,v,m)=>d(x+u,y+step*i,z,x+v,y+step*(i+1),z+.089,m);
  if(a){layer(-w,-a,tint);layer(a,w,tint);}
  else{
   if(Math.abs(h)>.18){layer(-w,-.066,38);layer(-.066,.066,39);layer(.066,w,38);}
   else layer(-w,w,38);
  }
 }
}
function board(d,x,z,m){
 // Saturated rail, pale deck and a narrow contrasting stringer.
 for(let i=0;i<19;i++){
  const w=.27*Math.sqrt(1-((i-8.1)/11)**2);
  const lo=i*.1,hi=lo+.1;
  d(x-w,lo,z,x+w,hi,z+.076,m);
  d(x-w+.033,lo,z+.076,x+w-.033,hi,z+.089,i===5||i===6?m:39);
 }
 d(x-.013,0,z+.089,x+.013,1.9,z+.103,m);
}
function flag(d,x,y,z,m){
 // A narrow hoist and a fluttering, tapered fly above the roofline.
 d(x-.03,y,z-.03,x+.03,y+3.572,z+.03,54);
 d(x-.052,y+3.572,z-.052,x+.052,y+3.649,z+.052,55);
 for(let i=0;i<18;i++){
  const t=i/18,wave=.135*Math.sin(t*8.4),dip=.091*Math.sin(t*7.1)-.187*t;
  const top=y+3.51+dip-.155*t;
  d(x+.031+i*.083,top-.735+.384*t,z+wave-.0375,x+.031+(i+1)*.083,top,z+wave+.0375,i?m:41)[8]=.034;
 }
}
function steps(s,f,d,top,n,start,pitch){
 for(let j=0;j<n;j++){
  const y=top*(j+1)/n,z=start+j*pitch;
  d(-.9,y-.118,z,.9,y,z+pitch,9);
  if(j)d(-.89,y-top/n-.118,z,.89,y-.118,z+.068,8);
  else d(-.89,0,z,.89,y-.118,z+.068,8);
  for(const side of [-1,1]){
   const u=side*.828;
   if(j===0||j%3===2||j===n-1)d(u-.033,y,z+.063,u+.033,y+.912,z+.132,41);
   d(u-.04,y+.912,z,u+.04,y+.995,z+pitch,41);
   if(j+1<n)d(u-.04,y+.995,z+pitch-.046,u+.04,y+.937+top/n,z+pitch,41);
  }
 }
 put(s,d,'Beach access steps','stair',f,1);
}
function rescue(s,z,index,m,trim){
 const f=s.frame('Ocean Rescue '+index),d=pen(76,.15,z,1);
 const H=1.925;f.fitted=true;f.x=76;f.z=z;
 for(const x of [-1.575,1.575])for(const v of [-1.3625,1.3625]){
  d(x-.136,0,v-.136,x+.136,H-.225,v+.136,8);
  d.send(s,'post',f,0,0,{strength:13e6,tag:'Lifeguard stilt'});
 }
 for(const v of [-1.3625,1.3625])d(-2.594,H-.225,v-.148,2.594,H-.087,v+.148,8);
 for(const v of [-2.154,0,2.154])d(-2.594,H-.225,v-.073,2.594,H-.087,v+.073,8);
 for(let i=-13;i<13;i++)d(i*.2,H-.087,-2.23,(i+1)*.2-.0125,H,2.23,9);
 d.send(s,'slab',f,1,0,{tag:'Lifeguard deck'});
 // Capped perimeter beam. A broad opening faces the landing of the steps.
 for(const e of [-1,1]){
  const side=2.6375*e;
  d(side-.0375,H-.228,-2.24,side+.0375,H,2.24,m);
  for(let j=-3;j<=3;j++){
   const v=.709*j;
   d(2.51*e-.038,H,v-.038,2.51*e+.038,H+.91,v+.038,41);
  }
  d(2.51*e-.06,H+.91,-2.187,2.51*e+.06,H+1,2.187,41);
  for(const h of [.34,.67])d(2.51*e-.019,H+h,-2.125,2.51*e+.019,H+h+.038,2.125,54);
  for(const sign of [-1,1]){
   const v=2.125*sign,k=sign<0?.9:0;
   const l=e<0?-2.453:k,r=e<0?-k:2.453;
   d(e*1.34-.037,H,v-.037,e*1.34+.037,H+.91,v+.037,41);
   for(const h of [.34,.67])d(l,H+h,v-.024,r,H+h+.038,v+.024,54);
   d(l,H+.91,v-.06,r,H+1,v+.06,41);
  }
 }
 // The narrow steel knees rise from the seaward and inland posts.
 // Form short sections so the physical outline follows the pressed rail.
 for(const x of [-1.575,1.575])for(const e of [-1,1]){
  for(let j=0;j<4;j++){
   const a=e*(1.5+j*.1625),b=a+e*.1625,y=H-.225-(4-j)*.1375;
   const knee=d(x-.0375,y-.075,Math.min(a,b),x+.0375,y+.1375,Math.max(a,b),29);
   knee[10]=e===1?5:6;
   knee[8]=.055;
  }
 }
 d(-2.582,H-.228,2.23,2.582,H,2.294,m);
 put(s,d,'Lookout rails','trim',f,1);
 ring(d,1.34,H+.605,2.186);
 flag(d,-2.51,H+1,2.125,index===5?38:23);
 put(s,d,'Warning flag and buoy','fixture',f,1);
 steps(s,f,d,H,11,-2.23-11*.301,.301);
 for(const x of [-1.38,1.38])for(const v of [-.975,.975]){
  d(x-.068,H,v-.068,x+.068,H+2.443,v+.068,41);
  d.send(s,'post',f,1,0,{strength:12e6,tag:'Cabin upright'});
 }
 // A waist-high wall under wraparound ocean-facing glass with a door
 // directly in front of the stair. Small horizontal reveals cast shadows.
 for(const e of [-1,1]){
  const x=e*1.38;
  d(x-.066,H,-.909,x+.066,H+.869,.909,m);
  d(x-.079,H+.869,-.909,x+.079,H+.954,.909,41);
  d(x-.041,H+.954,-.909,x+.041,H+2.261,.909,10);
  d(x-.056,H+2.261,-.909,x+.056,H+2.443,.909,trim);
  d(e<0?-1.312:.755,H,-1.041,e<0?-.755:1.312,H+2.443,-.909,m);
  d(x-.076,H+.196,-.909,x+.076,H+.269,.909,41);
  d(e*.659-.028,H+.946,.913,e*.659+.028,H+2.261,1.037,41);
 }
 d(-1.312,H,.909,1.312,H+.869,1.041,m);
 d(-1.312,H+.869,.909,1.312,H+.954,1.132,41);
 d(-1.312,H+.954,.943,1.312,H+2.261,1.007,10);
 d(-1.312,H+2.261,.909,1.312,H+2.443,1.041,trim);
 d(-.755,H+2.205,-1.041,.755,H+2.443,-.909,41);
 d(-1.312,H+.153,1.041,1.312,H+.241,1.067,41);
 d(-1.312,H+.307,1.041,1.312,H+.346,1.067,trim);
 put(s,d,'Ocean Rescue cabin','sash',f,1);
 d(-.374,H+.384,1.041,.374,H+.861,1.074,41);
 d(-.071,H+.426,1.074,.071,H+.821,1.106,32);
 d(-.213,H+.561,1.074,.213,H+.69,1.106,32);
 put(s,d,'Rescue cross','trim',f,1);
 for(let i=0;i<2;i++)board(d,-1.576+i*.608,2.295,i?23:62);
 put(s,d,'Rescue boards','furniture',f,0,27);
 const spy=pen(76,.15+H,z,1);
 // A bench with a radio, hand mic, binoculars and a medical cooler.
 spy(-1.195,.77,.459,1.195,.825,.905,9);
 for(const x of [-1.063,1.063])spy(x-.045,0,.505,x+.045,.77,.845,40);
 spy(-1.047,.825,.53,-.687,1.033,.788,29);
 spy(-1.005,.884,.5,-.84,.969,.53,53);
 spy(-.781,.912,.478,-.737,.956,.53,54);
 spy(-.734,1.033,.682,-.708,1.47,.708,29);
 for(const x of [.601,.74])spy(x-.054,.825,.48,x+.054,.94,.723,56);
 spy(.655,.861,.577,.686,.92,.639,55);
 cooler(spy,-.973,0,-.51,38);
 spy(.781,0,-.654,1.208,.4,.196,9);
 spy(.775,.4,-.671,1.221,.494,.215,39);
 put(s,spy,'Lookout equipment','furniture',f,1,38);
 // A gallery roof. Each rescue house has its own silhouette and paint.
 const top=H+2.443;
 bullnose(d,0,top,0,4.417,.14,3.611,.431,41,6);
 d.send(s,'slab',f,2,0,{tag:'Rescue roof'});
 // Each station has its own broad sun visor. The butterfly, bowed
 // and pitched profiles share a rolled ivory edge and painted soffit.
 const paint=index===5?62:index===7?38:27;
 for(let j=-13;j<13;j++){
  const x=j*.18,t=Math.abs((j+.5)/13);
  const rise=index===5?.412*t*t:index===7?.236*(1-t*t):.507*(1-t);
  const y=top+.273+rise,v=1.978-.443*Math.max(0,(t-.73)/.27)**2;
  // The raised visor is a thin, closed shell on two cross ribs.
  if(j===-13||j===12||j===-5||j===4)d(x,top+.14,-v,x+.18,y,v,paint);
  else{
   d(x,top+.14,-v,x+.18,y,-v+.052,paint);
   d(x,top+.14,v-.052,x+.18,y,v,paint);
  }
  d(x,y,-v-.013,x+.18,y+.052,v+.013,41);
  d(x,y+.052,-v+.036,x+.18,y+.098,v-.036,trim);
 }
 for(const e of [-1,1]){
  const b=pen(76,.15,z,e>0?1:3);
  b(-1.601,top-.208,1.835,1.601,top+.14,1.961,trim);
  letters(b,'RESCUE '+index,0,top-.157,1.961,.0375,41,1,.025);
  put(s,b,'Rescue sign','fixture',f,2);
 }
 d(-1.16,top+.763,-.757,-1.104,top+1.62,-.701,54);
 d(-1.149,top+1.62,-.746,-1.114,top+2.46,-.711,29);
 d(-1.17,top+2.46,-.768,-1.094,top+2.533,-.689,52);
 d(-1.186,top+.198,-.786,-1.076,top+.763,-.676,54);
 put(s,d,'Canopy and antenna','fixture',f,2);
}

function volleyball(s,z){
 const d=pen(75,.15,z);
 for(const sign of [-1,1]){
  const x=4.53*sign;
  d(x-.047,0,-.047,x+.047,2.78,.047,54);
  d(x-.092,0,-.092,x+.092,1.78,.092,62);
  d(x-.091,1.505,-.106,x+.091,1.588,.106,41);
  d(4*sign-.029,0,-8,4*sign+.029,.016,8,39);
  d(-3.97,0,sign*7.991-.03,3.97,.016,sign*7.991+.03,39);
  d(x-.069,2.78,-.069,x+.069,2.86,.069,31);
 }
 d(-4.508,2.349,-.029,4.508,2.43,.029,39);
 d(-4.438,1.439,-.028,4.438,1.491,.028,39);
 for(let i=-21;i<=21;i++)d(i*.208-.009,1.491,-.01,i*.208+.009,2.349,.01,35);
 for(let i=0;i<5;i++)d(-4.484,1.556+i*.172,-.01,4.484,1.581+i*.172,.01,35);
 put(s,d,'Volleyball court','prop',null,0,37);
 for(let i=0;i<7;i++){
  const r=.119*Math.sqrt(1-((i-3)/3.51)**2);
  cylinder(d,1.953,i*.034,-5.261,r,.034,[31,39,33,39,62,39,31][i],6);
 }
 put(s,d,'Beach ball','furniture',null,0,.28);
}

// Open serving windows on both sides of the pier lunch counter.
// The whole roof and its neon sign are carried by the four wood uprights.
function cafe(s,f,x,z,y){
 const d=pen(x,y,z,3);
 for(const u of [-2.17,2.17])for(const v of [-1.8,1.8]){
  d(u-.1,0,v-.1,u+.1,2.85,v+.1,41);
  d.send(s,'post',f,1,0,{strength:12e6,tag:'Pier café post'});
 }
 for(const sign of [-1,1]){
  const u=sign*2.17;
  d(u-.087,0,-1.7,u+.087,.93,1.7,62);
  d(u-.223,.93,-1.7,u+.227,1.028,1.7,41);
  d(u-.071,2.285,-1.7,u+.071,2.85,1.7,35);
  d(u-.079,2.61,-1.7,u+.079,2.676,1.7,18);
  for(let i=0;i<8;i++){
   const v=-1.678+i*.42;
   d(u-.106,0,v,u+.106,.9,v+.032,41);
  }
 }
 d(-2.07,0,-1.907,2.07,2.85,-1.697,62);
 d(-2.07,0,1.697,.691,.93,1.907,62);
 d(-2.07,.93,1.591,.76,1.036,2.22,41);
 d(-2.07,2.285,1.697,2.07,2.85,1.907,35);
 d(1.819,0,1.697,2.07,2.285,1.907,62);
 for(let j=0;j<13;j++){
  const a=-2.067+j*.209;
  d(a,0,1.907,a+.047,.93,1.953,35);
 }
 d(-2.13,2.494,1.908,2.13,2.537,1.975,55);
 put(s,d,'Serving hatch','wall',f,1,648);
 for(let i=-1;i<=1;i++){
  const u=i*.805-.654;
  cylinder(d,u,0,2.624,.171,.046,11,8);
  d(u-.038,.046,2.586,u+.038,.671,2.662,54);
  cylinder(d,u,.671,2.624,.216,.066,55,10);
  cylinder(d,u,.737,2.624,.2,.085,38,10);
 }
 // Open fridge, crockery, coffee machine, condiment bottles and menu.
 d(-2.03,0,-1.687,2.03,.826,-1.093,41);
 d(-2.056,.826,-1.69,2.056,.898,-1.082,54);
 for(let i=-2;i<=2;i++){
  const u=i*.798;
  d(u-.374,.063,-1.093,u+.374,.76,-1.056,i===1?35:9);
  d(u-.091,.653,-1.056,u+.091,.696,-1.01,55);
 }
 d(1.023,.898,-1.664,1.831,.957,-1.187,29);
 d(1.023,.957,-1.664,1.831,1.291,-1.448,54);
 d(1.023,1.291,-1.664,1.831,1.463,-1.198,32);
 for(const u of [1.196,1.627]){
  d(u-.068,1.219,-1.355,u+.068,1.291,-1.265,55);
  cylinder(d,u,.957,-1.315,.062,.103,34,6);
 }
 for(const u of [-1.619,-1.269]){
  for(let j=0;j<4;j++)cylinder(d,u,.898+.039*j,-1.347,.136,.039,34,7);
 }
 for(let i=0;i<3;i++){
  const x=-1.854+i*.119;
  d(x-.046,1.036,1.741,x+.046,1.222,1.833,[31,32,35][i]);
  d(x-.017,1.222,1.77,x+.017,1.269,1.804,41);
 }
 d(-1.294,1.332,-1.696,.747,2.548,-1.609,9);
 d(-1.234,1.387,-1.609,.687,2.49,-1.588,35);
 letters(d,'MENU',-.278,2.164,-1.588,.035,39,1,.025);
 for(let i=0;i<5;i++){
  const h=1.538+i*.119;
  d(-1.022,h,-1.588,-.32+i%3*.156,h+.026,-1.561,39);
  d(.312,h,-1.588,.48,h+.026,-1.561,23);
 }
 for(let i=-1;i<=1;i++)luminaire(d,i*1.276,2.85,1.33,.431,.144);
 put(s,d,'Coffee counter','furniture',f,1,361);
 bullnose(d,0,2.85,0,5.755,.164,5.023,.551,41);
 d.send(s,'slab',f,2,0,{tag:'Fishing pavilion roof'});
 for(let i=-8;i<8;i++){
  const u=.35*i;
  d(u,3.014,-2.311,u+.35,3.086,2.311,i%2?38:39);
  d(u,2.613,2.443,u+.35,2.85,2.573,i%2?38:39);
 }
 d(-2.117,3.086,1.935,2.117,3.894,2.063,35);
 d(-2.167,3.894,1.905,2.167,3.987,2.105,41);
 type(d,'PELICAN',0,3.211,2.063,.525,18,.165);
 put(s,d,'Pelican café sign','awning',f,2,128);
}
function pier(s){
 const z=106,y=.725,left=81.31,pitch=8.96;
 for(let i=0;i<=5;i++){
  const nose=i===5,x=left+i*pitch,w=nose?12.43:pitch,r=nose?5.68:2.414;
  const f=s.frame(nose?'Pelican Café':'Atlantic Pier '+(i+1));
  const d=pen(x,y,z);
  f.fitted=true;f.x=x+w*.5;f.z=z;
  for(const a of [w*.149,w*.851])for(const b of [r-.638,.638-r]){
   // Shore piles bear on the same two-metre courses as the beach.
   // This keeps a blasted pile from uncovering a second layer of sand.
   const row=z+Math.sign(b),lip=92+2.8*Math.sin(row*.069)+1.63*Math.sin(row*.121);
   const u=x+a-.177-lip+8;
   const step=u=>u<0?.15:u<16?.15-.1*(1+Math.floor(u/.8)):u<22?-1.94:-3.81;
   const bed=step(u),low=bed-y+(bed< -3?.213:.091);
   if(bed< -3)d(a-.291,bed-y,b-.291,a+.291,low,b+.291,1);
   else{
    // A footing that straddles a shore step follows that step on the
    // bottom. The timber still bears on its entire flat upper face.
    const next=Math.min(u+.354,.8*(1+Math.floor(u/.8)));
    const edge=a-.177+next-u;
    d(a-.177,bed-y,b-.177,edge,low,b+.177,1);
    if(next<u+.354-.006)d(edge,step(next+.001)-y,b-.177,a+.177,low,b+.177,1);
   }
   d.send(s,'road',null,0,-1,{pinned:true,tag:'Pier footing'});
   d(a-.177,low,b-.177,a+.177,-.325,b+.177,8);
   d.send(s,'post',f,0,0,{strength:14e6,tag:'Timber pile'});
  }
  // Leave air between the joists so a shot can pass through the
  // frame from below. All tread boards still land on multiple joists.
  for(const a of [w*.149,w*.851])d(a-.197,-.325,-r,a+.197,-.192,r,8);
  const beams=nose?15:7;
  for(let j=0;j<beams;j++){
   const v=(j/(beams-1)-.5)*(2*r-.193);
   d(0,-.192,v-.09,w,-.089,v+.09,8);
  }
  const planks=Math.round(w/.188);
  for(let j=0;j<planks;j++)d(j*w/planks,-.089,-r,(j+1)*w/planks-.0125,0,r,j%7===0?8:9);
  const deck=d.send(s,'slab',f,1,0,{tag:'Pier deck'});deck.girder=.71;
  if(!i)steps(s,f,pen(left,.15,z,1),y-.15,3,-1.02,.34);
  for(const e of [-1,1]){
   const v=e*(r-.109);
   for(let j=0;j<8;j++){
    const a=(j+.5)*w/8;
    d(a-.062,0,v-.067,a+.062,1.017,v+.067,8);
    d(a-.087,.808,v-.091,a+.087,.869,v+.091,54);
   }
   for(const h of [.32,.562,.809])d(0,h,v-.024,w,h+.042,v+.024,54);
   d(0,1.017,v-.095,w,1.116,v+.095,41);
   if((i+e)%2===0||nose){
    const a=w*.56;
    d(a-.061,1.116,v-.061,a+.061,3.173,v+.061,35);
    cylinder(d,a,3.173,v,.178,.068,55,7);
    cylinder(d,a,3.241,v,.145,.289,18,8);
    cylinder(d,a,3.53,v,.225,.069,35,8);
    cylinder(d,a,3.599,v,.123,.112,35,6);
   }
   if(nose){
    const a=e<0?-r:2.414,b=e<0?-2.414:r;
    for(let j=0;j<3;j++){
     const p=a+(j+.5)*(b-a)/3;
     d(.062,0,p-.057,.169,1.013,p+.057,8);
    }
    for(const h of [.301,.663,1.013])d(.039,h,a,.19,h+.085,b,41);
   }
  }
  if(nose){
   for(let j=-5;j<=5;j++)d(w-.169,0,j-.053,w-.063,1.013,j+.053,8);
   for(const h of [.301,.663,1.013])d(w-.19,h,-r,w-.039,h+.085,r,41);
  }
  put(s,d,'Pier rails and lanterns','trim',f,1);
  if(i%2)ring(d,w*.3125,.613,-r+.2);
  if(!(i%2)){
   bench(d,w*.291,0,-r+.52,1.96);
   d(w*.291-.86,.403,-r+.302,w*.291+.86,.443,-r+.394,8);
  }
  if(i===1||i===4){
   cooler(d,w*.782,0,r-.719,62);
   const a=w*.814;
   d(a-.024,0,r-.349,a+.024,1.187,r-.301,40);
   d(a-.016,1.187,r-.34,a+.016,2.56,r-.31,56);
   d(a-.059,.608,r-.433,a+.059,.741,r-.344,54);
  }
  put(s,d,'Pier tackle','furniture',f,1,57);
  if(nose){
   cafe(s,f,x+6.784,z,y);
   for(const e of [-1,1]){
    const b=pen(x+6.665,y,z+e*4);
    parasol(s,b,38,e<0?0:1,x+6.665,z+e*4,y,f,1);
    for(const sign of [-1,1]){
     const a=sign*.946;
     b(a-.214,0,-.216,a+.214,.411,.216,9);
     b(a-.248,.411,-.236,a+.248,.492,.236,62);
    }
    for(const sign of [-1,1]){
     const a=sign*.319;
     b(a-.028,0,-.038,a+.028,.747,.038,55);
     b(a-.095,0,-.078,a+.095,.043,.078,55);
     b(sign*.295-.257,.747,-.5,sign*.295+.257,.812,.5,41);
     b(-.038,.747,sign*.269-.231,.038,.812,sign*.269+.231,41);
    }
    put(s,b,'Lunch terrace','furniture',f,1);
   }
  }
 }
}

// The freshwater line is part of the shower riser, so a hit in a
// shower opens a local pressure leak. Cutting a board does not.
function shower(s,x,z){
 const d=pen(x,.15,z,1);
 d(-.659,0,-.46,.659,.028,.986,28);
 for(let i=-6;i<=6;i++){
  const u=.099*i;
  d(u-.044,.028,-.462,u+.044,.064,.986,9);
 }
 d(-.52,.064,-.33,.52,1.442,-.284,35);
 for(let j=-3;j<=3;j++){
  const a=j*.145;
  d(a-.067,.064,-.281,a+.067,1.475,-.222,9);
 }
 d(-.57,1.475,-.342,.57,1.529,-.208,41);
 put(s,d,'Shower grate and privacy screen','prop',null,0,146);
 d(-.059,.064,-.061,.059,2.337,.061,54);
 d(-.085,.064,-.095,.085,.18,.095,35);
 d(-.045,2.278,.061,.045,2.337,.523,54);
 cylinder(d,0,2.217,.507,.066,.061,55,6);
 cylinder(d,0,2.173,.507,.151,.044,54,9);
 cylinder(d,0,2.15,.507,.118,.023,35,8);
 for(const y of [.358,1.11]){
  d(-.04,y,.061,.04,y+.076,.157,55);
  d(-.096,y-.018,.157,.096,y+.095,.197,62);
 }
 d(-.023,.277,.061,.023,.334,.264,54);
 const riser=put(s,d,'Freshwater shower','prop',null,0,13);
 valve(riser,x,1.28,z,482);
}

// A pair of beach cats stored with their sails up. Each hull has a
// changing beam and raised ends, a laced trampoline and its own rudder.
function beachCat(s,x,z,paint){
 const d=pen(x,.15,z);
 for(const sign of [-1,1]){
  const u=1.039*sign;
  for(let i=0;i<23;i++){
   const v=-2.54+.224*i,t=(i-10.2)/12;
   const w=.194*Math.sqrt(Math.max(.029,1-t*t)),y=.115*t**4;
   d(u-w*.67,y,v,u+w*.67,.163+y,v+.224,41);
   d(u-w,.163+y,v,u+w,.286+y,v+.224,41);
   d(u-w,.286+y,v,u+w,.354+y,v+.224,paint);
   d(u-w,.354+y,v,u+w,.391+y,v+.224,41);
  }
  d(u-.073,.262,2.611,u+.073,.569,2.722,54);
  d(u-.044,.509,2.722,u+.044,.646,3.281,35);
  d(u-.02,.537,1.359,u+.02,.59,2.628,29);
  for(const v of [-.788,1.42])d(u-.107,.39,v-.055,u+.107,.473,v+.055,54);
 }
 for(const v of [-.788,1.42])d(-1.134,.473,v-.056,1.134,.563,v+.056,54);
 d(-.979,.563,-.831,.979,.606,1.445,35);
 for(let j=0;j<22;j++){
  const u=j*.089-.943;
  d(u-.019,.606,-.821,u+.019,.627,-.717,39);
  d(u-.019,.606,1.31,u+.019,.627,1.446,39);
 }
 d(-.049,.606,-.839,.049,5.974,-.739,54);
 d(-.042,1.162,-.739,.042,1.231,1.859,54);
 d(-.074,5.974,-.861,.074,6.05,-.719,55);
 for(let i=0;i<37;i++){
  const t=i/37,y=1.231+t*4.66,tip=-.739+.211+2.352*(1-t**1.72);
  const m=i>32||i<6||i===27?paint:i<10?23:i===13||i===14?35:39;
  d(-.021,y,-.739,.021,y+4.66/37,tip,m)[8]=.039;
  d(-.033,y,tip,.033,y+4.66/37,tip+.067,paint)[8]=.081;
  if(i<30){
   const l=-2.454+1.602*i/30;
   d(-.021,y,l,.021,y+4.66/37,-.839,i>23||i<6?paint:39)[8]=.039;
  }
 }
 put(s,d,'Beach catamaran','prop',null,0,156);
}
function surfRack(s,x,z){
 const d=pen(x,.15,z,1);
 for(const side of [-1,1]){
  const u=side*1.731;
  d(u-.112,0,-.245,u+.111,2.315,-.122,9);
  d(u-.116,0,-.638,u+.116,.169,.49,8);
 }
 for(const y of [.267,1.374])d(-1.81,y,-.12,1.81,y+.108,-.008,9);
 d(-1.824,1.987,-.137,1.824,2.52,.052,35);
 type(d,'SURF',0,2.061,.052,.389,41,.35);
 put(s,d,'Board hire','prop',null,0,145);
 for(let i=0;i<5;i++){
  board(d,(i-2)*.621,-.008,[62,38,23,33,62][i]);
  put(s,d,'Rental board','furniture',null,0,7.5);
 }
}
export function beach(s){
 rescue(s,-113,5,62,35);
 rescue(s,-17,7,38,35);
 rescue(s,63,9,62,32);
 for(const z of [-128.8,-96.8,-38.8,-.8,19.2,52.2,77.2,109.2,132.2])shower(s,70.55,z);
 beachCat(s,77.2,-68.4,38);
 beachCat(s,76.6,-159.7,62);
 surfRack(s,72.14,-68.6);
 volleyball(s,-146);
 volleyball(s,87);
 pier(s);
 // Hotel concessions run in short groups with gaps to the public
 // walks. The inland line has tied-back cabanas. Out by the water the
 // umbrellas sit on the half-metre marks used by the cuttable cloth.
 // Each position specifies its own dye and canopy pattern.
 const pitches=[
  [72,-126,62,0],[71.5,-121,46,2],
  [72.6,-91.4,35,3],[71.4,-86.2,46,3],[72.25,-81.65,35,3],[72,-76,62,2],
  [72,-61,38,0],[71.6,-56.35,38,3],[72.5,-50.5,46,2],
  [71.5,-34.75,46,3],[72.6,-29,46,3],[72,-24,35,0],
  [72.5,1.5,62,1],[71.8,7.3,35,3],
  [72,22,46,2],[71.35,26.45,46,3],[72.65,32.75,35,3],
  [71.7,37.25,62,3],[72.5,43,38,0],
  [72,54,46,2],[71.5,69,62,0],
  [72.6,116.6,38,3],[71.55,122.45,46,3],[72,135,38,2],
  [78,-125.5,46,1],
  [77.5,-92,35,2],[78.5,-87,46,0],[77,-82.5,62,1],[78,-77,35,0],
  [78.5,-60,38,0],[77.5,-55.5,35,2],[78,-50,38,1],
  [77.5,-33,35,0],[78.5,-27.5,46,1],
  [77.5,1,35,2],[78.5,6,62,0],
  [77,23,38,0],[78.5,27.5,62,0],[78,32.5,38,0],
  [77,38.5,62,2],[78.5,43,62,0],
  [77.5,55,46,0],[78,117.5,38,1],[77.5,123,46,2],[78.5,136,38,0]
 ];
 for(let i=0;i<pitches.length;i++){
  const [x,z,dye,style]=pitches[i];
  pair(s,x,z,i,dye,style);
 }
}
