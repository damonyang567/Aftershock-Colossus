// Room-facing pens. +Z is towards the viewer, Y starts at the supporting
// surface. Thin shells keep their real outside profile in a contact or cut.
import {cylinder} from '../../solid/kit.js';

// A paint swatch can also specify the colour of the room's soft goods.
// Give those pieces the nearest cloth so they can tear and burn.
const textile=m=>m===35?60:m===33||m===63?46:m;

function round(d,x,y,z,r,h,m,fill,steps=5){
 cylinder((a,b,c,A,B,C)=>{d(a,b,c,A,B,C,m)[8]=fill;},x,y,z,r,h,m,steps);
}

export function coffeeMaker(d,enamel){
 // Warming plate, water reservoir with a level strip and the overhanging
 // filter drawer. The pot actually fits into the void under the basket.
 d(-.1375,0,-.175,.1375,.0375,.175,37)[8]=.17;
 d(-.125,.0375,-.1625,.125,.3125,-.05,enamel)[8]=.055;
 d(-.1375,.1125,-.1375,-.125,.275,-.1,47);
 d(-.125,.3125,-.1625,.125,.3875,.15,enamel)[8]=.063;
 d(-.1375,.3875,-.175,.1375,.4125,.1625,56)[8]=.09;
 d(-.125,.3125,.15,.125,.3875,.1625,54)[8]=.14;
 d(-.075,.325,.1625,.0375,.375,.175,56)[8]=.1;
 d(-.0625,.3375,.175,.0125,.3625,.1875,62);
 d(.075,.3375,.1625,.1,.3625,.175,32);
 d(-.0875,.25,-.025,.0875,.3125,.125,56)[8]=.09;
 d(-.025,.225,.0375,.025,.25,.075,54)[8]=.09;
 // A narrow neck above the belly, with a steel collar and pouring lip.
 // The dark brew seats on the plate. The clear portion stops at the lid.
 round(d,0,.0375,.0625,.1,.0125,29,.14,3);
 round(d,0,.05,.0625,.0875,.075,19,.72);
 round(d,0,.125,.0625,.0875,.05,47,.065,3);
 round(d,0,.175,.0625,.075,.0125,54,.086,3);
 round(d,0,.1875,.0625,.0625,.025,56,.12,3);
 d(-.0375,.1875,.125,.0375,.2125,.175,54)[8]=.075;
 for(const y of [.0625,.1625])d(.0875,y,.05,.15,y+.025,.0875,56)[8]=.12;
 d(.1375,.0875,.05,.1625,.1625,.0875,56)[8]=.15;
}

export function toaster(d,enamel){
 d(-.1625,0,-.1,.1625,.025,.1,37)[8]=.13;
 d(-.1875,.025,-.1125,.1875,.1625,.1125,enamel)[8]=.038;
 d(-.175,.1625,-.1,.175,.1875,.1,54)[8]=.065;
 // Recessed front lever, crumb tray, browning dial and two dark slots.
 d(-.125,.0375,.1125,.125,.05,.125,54)[8]=.14;
 d(-.15,.0625,.1125,-.125,.15,.125,37);
 d(-.1625,.125,.125,-.1125,.15,.15,56)[8]=.18;
 d(.0875,.075,.1125,.15,.1375,.1375,56)[8]=.15;
 d(.1125,.1,.1375,.125,.1375,.15,41);
 for(const z of [-.0625,.025])d(-.125,.1875,z,.125,.2,z+.0375,29)[8]=.12;
 d(-.1,.2,-.0625,.075,.25,-.025,63)[8]=.105;
 d(-.0875,.25,-.0625,.0625,.2625,-.025,8);
}

export function coffeeCup(d,x,y,z,glaze){
 // Trace the contour once, all the way from the foot to the lip. The
 // centre is coffee, so a chipped side exposes the fill at any height.
 const b=y+.0125,t=y+.1125;
 d(x-.0375,y,z-.0375,x+.0375,b,z+.0375,glaze)[8]=.32;
 for(const s of [-1,1]){
  const u=x+s*.04375,v=z+s*.03125,w=z+s*.04375;
  d(u-.00625,b,z-.025,u+.00625,t,z+.025,glaze)[8]=.27;
  d(x-.05,b,v-.00625,x+.05,t,v+.00625,glaze)[8]=.22;
  d(x-.0375,b,w-.00625,x+.0375,t,w+.00625,glaze)[8]=.22;
 }
 d(x-.0375,b,z-.025,x+.0375,y+.1,z+.025,19)[8]=.76;
 // Both roots touch the wall and there is daylight through the handle.
 for(const h of [.025,.0875])d(x+.05,y+h,z-.0125,x+.0875,y+h+.0125,z+.0125,glaze)[8]=.28;
 d(x+.0875,y+.025,z-.0125,x+.1,y+.1,z+.0125,glaze)[8]=.28;
}

// A raised lip around an open well. Each return shares a face with the
// next, including where the short end chords turn into the wider sides.
export function dishRim(d,r,h,m,fill){
 const a=r*.375,b=r*.75,c=r*.875;
 for(const sign of [-1,1]){
  const rim=(x,z,X,Z)=>{
   const p=sign<0?d(-X,0,-Z,-x,h,-z,m):d(x,0,z,X,h,Z,m);
   p[8]=fill;
  };
  rim(-b,b,b,r);
  rim(r*.5625,a,c,b);
  rim(b,-a,r,a);
  rim(r*.5625,-b,c,-a);
 }
}

export function fruitBowl(d,glaze){
 // A footed platter with a hollow rim. Chords meet edge to edge, so
 // shooting the apples doesn't leave a second, solid bowl behind them.
 const band=glaze===34?33:34;
 round(d,0,0,0,.1,.025,glaze,.067,3);
 round(d,0,.025,0,.1625,.025,band,.058,3);
 round(d,0,.05,0,.2125,.025,glaze,.065);
 dishRim((x,y,z,X,Y,Z,m)=>d(x,y+.075,z,X,Y+.075,Z,m),.225,.0375,glaze,.06);
 const fruit=(x,y,z,m,h)=>{
  // The produce finish gives the peel its highlight. Keep solid apples
  // out of the foliage pass, even the green ones.
  const skin=(a,b,c,A,B,C)=>{
   const piece=d(a,b,c,A,B,C,m);
   piece[8]=m===59?.72:.115;
   if(m!==59)piece[10]=5;
  };
  cylinder(skin,x,y,z,.0625,h,m,3);
  skin(x-.0375,y+h,z-.0375,x+.0375,y+h+.025,z+.0375);
  d(x,y+h+.025,z,x+.0125,y+h+.05,z+.0125,15);
 };
 fruit(-.0625,.075,-.0625,32,.075);fruit(.0625,.075,-.0625,59,.0625);
 fruit(.0625,.075,.0625,31,.075);fruit(-.0625,.075,.0625,glaze===34?59:32,.05);
 fruit(0,.175,0,glaze===34?32:31,.075);
 d(-.05,.275,-.0125,0,.2875,.0125,14);
}

// Running bond on a thin mortar bed. The top two courses stop at the
// hood. Each cut tile is a solid with a single cell of exposed grout.
export function backsplash(d,width,hood,h,H,accent){
 d(0,0,0,width,h,.0125,45);
 d(0,h,0,hood,H,.0125,45);
 const tile=width/5;
 for(let j=0;j<6;j++){
  const top=j>=4,end=top?hood:width;
  const y=top?h+(j-4)*(H-h)/2:j*h/4;
  const Y=y+(top?(H-h)/2:h/4);
  for(let u=j%2?-tile/2:0;u<end-.025;u+=tile){
   const x=Math.max(u,0),X=Math.min(end,u+tile);
   d(x,y,.0125,X-.0125,Y-.0125,.025,j===2?accent:34)[8]=.67;
  }
 }
}

// Local origin at the top front of the oven pull.
export function teaTowel(d,accent){
 d(0,0,-.0625,.3,.025,.025,39)[8]=.055;
 const cloth=d(0,-.4,0,.3,0,.025,39);
 cloth[8]=.055;cloth[10]=7;
 for(const y of [-.3625,-.3125])d(0,y,.025,.3,y+.025,.0375,textile(accent))[8]=.073;
}

export function fridgeNotes(d,x,y,z){
 // A strip of photobooth prints pinned beside a ruled grocery list.
 d(x,y,z,x+.125,y+.2875,z+.0125,57)[8]=.035;
 for(let i=0;i<3;i++){
  const v=y+.0125+i*.0875;
  d(x+.0125,v,z+.0125,x+.1125,v+.075,z+.025,[33,60,63][i])[8]=.04;
  d(x+.0375,v,z+.025,x+.0875,v+.05,z+.0375,39)[8]=.06;
 }
 d(x+.05,y+.2625,z+.0125,x+.0875,y+.3,z+.05,32)[8]=.19;
 d(x+.175,y+.05,z,x+.3625,y+.3,z+.0125,57)[8]=.035;
 for(let j=0;j<4;j++)d(x+.2,y+.0875+j*.0375,z+.0125,x+(j%2?.3:.3375),y+.1+j*.0375,z+.025,33)[8]=.025;
 d(x+.225,y+.2625,z+.0125,x+.3125,y+.3,z+.0375,35)[8]=.19;
}

// A walnut frame, narrow gilt fillet, paper mat and a painted coastal
// scene. Compose in a 48 by 24 field on successive one-cell planes.
export function coastalPrint(d,w,h,lighthouse){
 const a=w*.5;
 d(-a,0,0,a,h,.0375,40)[8]=.11;
 d(.05-a,.05,.0375,a-.05,h-.05,.05,55)[8]=.004;
 d(.0625-a,.0625,.05,a-.0625,h-.0625,.0625,57)[8]=.1;
 const dx=(w-.3)/48,dy=(h-.3)/24;
 function paint(x,y,X,Y,m,layer=0){
  const z=.0625+.0125*layer;
  d((x-24)*dx,.15+y*dy,z,(X-24)*dx,.15+Y*dy,z+.0125,m)[8]=.029;
 }
 paint(0,0,48,9,lighthouse?33:35);
 paint(0,9,48,24,lighthouse?49:63);
 for(const [x,y,u] of [[13,17,7],[17,18,5],[23,20,10],[40,19,4]])
  paint(x,y,x+u,y+1,39,1);
 for(const [x,y,u] of [[3,6,9],[8,4,7],[12,2,7]])
  paint(x,y,x+u,y+1,39,1);
 if(lighthouse){
  // Montauk Point, the lantern above the keeper's cottage and bluff.
  paint(16,7,19,8,39,1);
  paint(19,0,48,4,8,1);paint(24,4,48,8,46,1);paint(28,8,48,10,60,1);
  paint(33,10,39,13,41,1);paint(34,13,38,16,38,1);paint(34,16,38,19,41,1);
  paint(33,19,39,20,29,1);paint(35,20,37,22,55,1);paint(34,22,38,23,29,1);
  paint(39,10,46,13,39,1);paint(38,13,47,14,38,1);paint(40,14,45,15,38,1);
  for(const x of [35,40,43])paint(x,11,x+1,12,33,2);
  paint(10,11,11,15,40,1);paint(7,9,14,10,40,1);
  paint(11,10,14,12,41,1);paint(11,12,13,14,41,1);
 }else{
  // Late sun, reflected light and two gaff-rigged boats on the Sound.
  paint(38,6,45,7,39,1);paint(42,4,47,5,39,1);
  paint(23,2,36,3,39,1);
  paint(5,12,12,17,39,1);paint(6,11,11,12,39,1);paint(6,17,11,18,39,1);
  paint(5,7,12,8,63,1);paint(7,3,11,4,63,1);paint(9,1,13,2,63,1);
  for(const [x,y,n] of [[30,5,7],[18,8,3]]){
   paint(x-n,y-1,x+n,y,40,1);paint(x-n+2,y-2,x+n-2,y-1,38,1);
   paint(x,y,x+1,y+2*n+1,40,1);
   for(let i=0;i<n;i++){
    paint(x+1,y+i*2,x+1+n-i,y+i*2+2,41,1);
    if(i<n-1)paint(x-n+i+1,y+i*2,x,y+i*2+2,39,1);
   }
  }
 }
}

// Three chords of bark, a strip of split heartwood and exposed end grain.
// The narrow portion underneath rests on the irons or on the lower pair.
export function fireLog(d,x,y,z,length,burnt=false){
 const a=x-length/2,b=x+length/2;
 d(a,y,z-.05,b,y+.025,z+.05,19);
 d(a,y+.025,z-.0625,b,y+.1,z+.0625,burnt?19:15);
 d(a,y+.1,z-.0375,b,y+.125,z+.0375,burnt?15:9);
 for(const u of [a-.0125,b])d(u,y+.025,z-.05,u+.0125,y+.1,z+.05,burnt?15:8);
 d(x-.175,y+.05,z+.0625,x+.1125,y+.075,z+.075,burnt?15:8);
}

// Viewed towards +X. The front is stepped in from the boxing seam,
// with a woven band or a small centre button on the crown.
export function pillow(d,x,y,z,w,m,stripe){
 const r=w/2;
 m=textile(m);
 d(x-.125,y,z-r,x,y+.325,z+r,m)[8]=.082;
 const face=d(x-.1625,y+.025,z-r+.025,x-.125,y+.3,z+r-.025,m);
 face[8]=.064;
 if(m===39||m===46)face[10]=7;
 d(x-.1,y+.325,z-r+.0375,x,y+.3625,z+r-.0375,m)[8]=.081;
 if(stripe){
  for(const u of [z-r+.0625,z+r-.0875])d(x-.175,y+.025,u,x-.1625,y+.3,u+.025,39)[8]=.13;
 }else d(x-.175,y+.1375,z-.025,x-.1625,y+.1875,z+.025,m===46?39:46)[8]=.13;
}

// A row is measured between two uprights. Turn the entire still life,
// including the flat books, so the short end alternates between shelves.
const bindings=[60,38,40,57,33,46,63,48,39,35,40,46];
const spineWidths=[.05,.0875,.0625,.1,.075,.0375,.0875];
function archive(d,x,X,y,m){
 const mid=(x+X)/2;
 d(x,y,.05,X,y+.225,.3,m)[8]=.18;
 d(x-.0125,y+.225,.05,X+.0125,y+.2625,.3125,m)[8]=.26;
 d(mid-.0625,y+.1,.3,mid+.0625,y+.1375,.3125,57)[8]=.12;
}
function titles(d,l,r,y,seed){
 const set=seed%2?(x,b,z,X,t,Z,m)=>d(l+r-X,b,z,l+r-x,t,Z,m):d;
 const wide=r-l>1,style=seed%5;
 let end=r;
 if(style===0||style===3){
  // Cloth archive box with an overhanging lid and a paper label.
  const x=r-(wide?.4:.325),m=style?46:60;
  archive(set,x,r,y,m);
  end=x-.05;
 }else if(style===1){
  // A small seascape on a deep frame, sitting on the shelf itself.
  const x=r-.3;
  set(x,y,.1625,r,y+.25,.2125,40)[8]=.28;
  set(x+.025,y+.025,.2125,r-.025,y+.225,.225,57)[8]=.14;
  set(x+.05,y+.1125,.225,r-.05,y+.2,.2375,63)[8]=.02;
  set(x+.05,y+.05,.225,r-.05,y+.1125,.2375,33)[8]=.02;
  set(x+.175,y+.1375,.2375,x+.2125,y+.175,.25,39);
  end=x-.0375;
 }else{
  // Stagger the atlases so a strip of each cover shows above the pages.
  const w=wide?.375:.2875;
  for(let j=0;j<3;j++){
   const v=y+j*.0625,x=r-w+.0125*(j%2),z=.3125-.025*(j%2);
   set(x,v,.075,x+w-.025,v+.0625,z,bindings[(seed+3*j)%bindings.length])[8]=.22;
   set(x+.0125,v+.0125,z,x+w-.0375,v+.05,z+.0125,57);
  }
  end=r-w-.025;
 }
 // A matching edition with two foil rules, then mixed paperbacks.
 // The middle volume is pulled slightly forward, clear of both neighbours.
 for(let u=l,j=0;u<end-.0375;j++){
  const k=seed+j,series=j<3&&style!==1;
  const w=series?.075:spineWidths[k%spineWidths.length];
  const X=Math.min(end,u+w),z=series?(j===1?.3125:.3):.2625+.0125*((3*j+seed)%5);
  const h=series?.3:.1875+.025*((3*k+Math.floor(j/2))%6);
  const m=series?[60,40,33][seed%3]:bindings[(seed*3+j*5)%bindings.length];
  set(u,y,.0625,X,y+h,z,m)[8]=m===33||m===35||m===63?.105:.72;
  if(series&&j===1){
   for(const v of [.0625,.2375])set(u,y+v,z,X,y+v+.0125,z+.0125,55)[8]=.025;
  }else if(!series&&X-u>=.0625&&j%3===0){
   set(u+.0125,y+h-.0875,z,X-.0125,y+h-.05,z+.0125,m===57?40:39)[8]=.09;
  }
  u=X;
 }
}

export function library(d,w,seed=0){
 // Long runs need real dividers. Each shelf ends at the cheek it bears
 // on, with no second slab inside the partition when a bay is shot out.
 const b=w/2,bays=w>3?3:w>1.75?2:1,pitch=(w-.05)/bays;
 d(-b,.1375,-.025,b,2.225,.0375,40)[8]=.15;
 d(.05-b,0,.0375,b-.05,.1,.3,40);
 d(-b,.1,.0375,b,.625,.3375,8)[8]=.11;
 const door=w/(2*bays);
 for(let i=0;i<bays*2;i++){
  const u=i*door-b,x=i%2?u+.0625:u+door-.0625;
  d(u+.0125,.1375,.3375,u+door-.0125,.6,.3625,9);
  d(u+.05,.175,.3625,u+door-.05,.5625,.375,8);
  const pull=d(x-.0125,.4125,.375,x+.0125,.525,.4125,55);
  pull[8]=.19;pull[10]=6;
 }
 for(let j=0;j<=bays;j++){
  const u=j*pitch-b;
  d(u,.625,.0375,u+.05,2.225,.3375,8)[8]=.46;
  if(j===bays)break;
  const centre=bays===3&&j===1;
  if(centre){
   // In the wide built-ins, leave a double-height opening for a print.
   const art=(x,y,z,X,Y,Z,m)=>d(x,y,z+.0375,X,Y,Z+.0375,m);
   shoreStudy(art,u+.1375,1.2625,pitch-.225,.7875,seed%6);
  }
  for(let i=0;i<(centre?2:4);i++){
   const y=.625+i*.4;
   d(u+.05,y,.0375,u+pitch,y+.05,.3375,9)[8]=.45;
   if(centre&&i===1)continue;
   if(centre||bays>1&&(i+j)%2===0){
    // Paired document boxes and a few ledgers between them. The filing
    // shelves alternate with the open book shelves across a divider.
    const l=u+.075,r=u+pitch-.025,w=(r-l-.2125)/2;
    archive(d,l,l+w,y+.05,i?60:46);
    archive(d,r-w,r,y+.05,i?46:60);
    for(let k=0;k<3;k++){
     const x=l+w+.025+.05*k;
     d(x,y+.05,.0625,x+.05,y+.3625,.3-.0125*(k%2),bindings[(seed+k+i)%bindings.length])[8]=.17;
    }
   }else titles(d,u+.0625,u+pitch-.0125,y+.05,seed+i+j*7);
  }
 }
 d(-b-.025,2.225,-.025,b+.025,2.3,.375,40)[8]=.31;
}

// One sliding door is parked over the left bay. A recess, a clothes rail
// and hanging garments occupy the other half. In the ranch, three existing
// drawers form the base of the closet, so its footprint stays the same.
export function closet(d,w,accent,base=0){
 const b=w/2,paint=base?8:41;
 d(-b,base,0,b,2.25,.0375,40)[8]=.24;
 for(const x of [-b,b-.05])d(x,base,.0375,x+.05,2.25,.5125,paint)[8]=.32;
 d(.05-b,base,.0375,b-.05,base+.0875,.5125,8)[8]=.19;
 d(-b-.025,2.25,0,b+.025,2.3125,.575,paint)[8]=.3;
 d(.05-b,1.95,.0375,b-.05,2,.5125,9)[8]=.35;
 // A raised-panel front with a recessed edge pull.
 d(.05-b,base+.0875,.5125,0,2.25,.55,paint)[8]=.32;
 for(const y of [base+.1375,(base+2.25)*.5])
  d(.1125-b,y,.55,-.0625,y+(2.25-base)*.5-.175,.5625,base?9:49)[8]=.22;
 d(-.0625,1.0875,.55,-.025,1.2875,.575,55)[8]=.095;
 // Shirts and coats taper at the shoulders. Each hangs from a hook,
 // with a lapel and hem offset from the garment beside it.
 d(.05-b,1.85,.25,b-.05,1.875,.275,55)[8]=.14;
 const colors=[textile(accent),39,60,46,38,39];
 const n=Math.max(1,Math.floor((b-.0875)/.1375)),pitch=(b-.0875)/n;
 for(let j=0;j<n;j++){
  const x=.025+j*pitch,X=x+pitch-(j%2?.0375:.0125),mid=(x+X)*.5;
  const m=colors[j%colors.length],z=.425+.025*(j%3);
  const y=(base?1.075:.525)+.0875*((j*3+1)%5);
  d(mid-.0125,1.775,.25,mid+.0125,1.85,.275,55)[8]=.08;
  d(x+.0125,1.7,.15,X-.0125,1.775,.3875,m)[8]=.035;
  const coat=d(x,y,.0875,X,1.7,z,m);
  coat[8]=.026;
  if(m===39||m===46)coat[10]=7;
  d(mid-.025,j%2?1.525:1.4125,z,mid+.0125,1.7,z+.0125,m===39?46:39)[8]=.07;
 }
 for(let j=0;j<3;j++){
  const x=.0875+.025*(j%2),y=2+.075*j;
  d(x,y,.1,b-.125,y+.075,.4625,[46,textile(accent),39][j])[8]=.043;
 }
 if(!base)for(const x of [.0875,.2875]){
  d(x,.0875,.1375,x+.15,.125,.4625,37)[8]=.22;
  d(x,.125,.15,x+.15,.2,.45,40)[8]=.15;
  d(x,.2,.15,x+.15,.275,.275,40)[8]=.13;
 }
}

// Work down the long axis, even on the narrow bedside runners. The
// stepped lozenge replaces the wool under it, all at one walking height.
export function bedRug(d,a,z,b,Z,accent,thickness=.025){
 const turn=Z-z>b-a,L=turn?Z-z:b-a,W=turn?b-a:Z-z;
 const dye=textile(accent),field=dye===46?39:48;
 const wool=(u,v,U,V,m)=>{
  const piece=turn?d(a+v,0,z+u,a+V,thickness,z+U,m):d(a+u,0,z+v,a+U,thickness,z+V,m);
  piece[8]=thickness===.025?.42:.84;
 };
 const trim=dye===39||field===39?38:39,edge=.0625;
 for(const u of [0,L-.0875])wool(u,0,u+.0875,W,trim);
 for(const v of [0,W-edge])wool(.0875,v,L-.0875,v+edge,dye);
 const step=Math.min(W*.23,L*.1325),start=(L-5*step)*.5;
 wool(.0875,edge,start,W-edge,field);
 wool(L-start,edge,L-.0875,W-edge,field);
 for(let i=0;i<5;i++){
  const u=start+i*step,U=start+(i+1)*step;
  const inset=W*(.15+.1375*Math.abs(i-2));
  wool(u,edge,U,inset,field);
  if(i===2){
   wool(u,inset,U,W*.4,dye);
   wool(u,W*.4,U,W*.6,trim);
   wool(u,W*.6,U,W-inset,dye);
  }else wool(u,inset,U,W-inset,dye);
  wool(u,W-inset,U,W-edge,field);
 }
}

// Silver backing, clear cover and a proud, four-sided metal bezel.
export function mirror(d,b,y,Y,z,metal){
 d(-b,y,z,b,Y,z+.075,40)[8]=.18;
 const a=b-.05;
 for(const x of [-b,a])d(x,y,z+.075,x+.05,Y,z+.1375,metal)[8]=.052;
 for(const v of [y,Y-.05])d(-a,v,z+.075,a,v+.05,z+.1375,metal)[8]=.052;
 d(-a,y+.05,z+.075,a,Y-.05,z+.0875,54)[8]=.12;
 d(-a,y+.05,z+.0875,a,Y-.05,z+.1125,10);
}

export function toiletries(d,y,glaze){
 // Liquid soap, a ribbed tumbler with two brushes and a soap dish.
 d(-.725,y,.2125,-.6,y+.1625,.3375,glaze)[8]=.14;
 d(-.7,y+.1625,.2375,-.625,y+.2,.3125,glaze)[8]=.1;
 d(-.675,y+.2,.2625,-.65,y+.2375,.2875,54)[8]=.14;
 d(-.675,y+.2375,.2625,-.55,y+.2625,.3,54)[8]=.1;
 d(-.725,y+.05,.3375,-.6,y+.1125,.35,39);
 round(d,.6625,y,.25,.075,.1375,34,.105);
 for(const [x,h,m] of [[.6125,.3,33],[.675,.3375,glaze]]){
  d(x,y+.1375,.2375,x+.025,y+h,.2625,m)[8]=.22;
  d(x,y+h-.0625,.2625,x+.025,y+h,.2875,41);
 }
 d(.5125,y,.4125,.7625,y+.025,.55,34)[8]=.17;
 d(.55,y+.025,.4375,.725,y+.075,.525,39);
}

export function towelBar(d,w,accent){
 const b=w/2;
 for(const x of [-b,b-.05]){
  d(x,-.0625,0,x+.05,.0625,.0375,54)[8]=.14;
  d(x,-.0125,.0375,x+.05,.0125,.125,54)[8]=.14;
 }
 d(.05-b,-.0125,.0875,b-.05,.0125,.125,54)[8]=.14;
 for(const [x,X,hem,cloth,trim] of [[.0875-b,-.0125,-.675,39,accent],[.05,b-.0875,-.5,accent,39]]){
  // The folded top joins two leaves on opposite sides of the rail.
  d(x,.0125,.0625,X,.0375,.15,cloth)[8]=.082;
  d(x,hem+.0875,.0625,X,.0125,.0875,cloth)[8]=.061;
  const front=d(x,hem,.125,X,.0125,.15,cloth);
  front[8]=.061;front[10]=7;
  for(const y of [hem+.05,hem+.1])d(x,y,.15,X,y+.025,.1625,trim)[8]=.085;
 }
}

// A glazed pot with a turned rim. The leaves meet a short central stalk
// at different heights and project beyond the vessel on all four sides.
export function houseplant(d,x,y,z,glaze){
 round(d,x,y,z,.0875,.125,glaze,.09,3);
 round(d,x,y+.125,z,.1,.0375,glaze,.16);
 round(d,x,y+.1625,z,.075,.0125,2,.65,3);
 d(x-.025,y+.175,z-.025,x+.025,y+.35,z+.025,42);
 for(const k of [-1,1]){
  const h=y+(k>0?.2125:.25);
  const leaf=(a,b,c,A,B,C,m)=>k<0?d(x-A,b,z-C,x-a,B,z-c,m):d(x+a,b,z+c,x+A,B,z+C,m);
  leaf(.025,h,-.05,.125,h+.05,.05,k>0?14:58);
  leaf(.125,h-.0375,-.0375,.1875,h+.025,.0375,42);
  leaf(-.0375,h+.025,.05,.0375,h+.0625,.1375,14);
  leaf(-.025,h+.05,.1375,.025,h+.1,.175,58);
  leaf(.025,h+.0875,-.0375,.0875,h+.15,.025,58);
 }
}

// A book open to the photo pages, one folded corner, and a mug on cork.
export function coffeeTable(d,x,y,z,cover,glaze){
 d(x-.1625,y,z-.1875,x+.1625,y+.025,z+.1875,cover)[8]=.12;
 for(const u of [x-.15,x+.0125])d(u,y+.025,z-.175,u+.1375,y+.05,z+.175,57);
 d(x-.1375,y+.05,z-.1375,x-.025,y+.0625,z+.0375,33)[8]=.015;
 d(x-.1375,y+.0625,z-.1125,x-.075,y+.075,z-.025,39)[8]=.03;
 for(const v of [-.1375,-.1,-.0625,.0125,.05])d(x+.025,y+.05,z+v,x+.125,y+.0625,z+v+.0125,46)[8]=.03;
 d(x+.1,y+.05,z+.125,x+.15,y+.0625,z+.175,39);
 round(d,x+.0875,y,z+.6625,.1125,.0125,8,.38);
 coffeeCup(d,x+.0875,y+.0125,z+.6625,glaze);
}

// Small companion prints. Different shorelines share a walnut moulding,
// a linen mat and the same muted paint palette as the larger paintings.
export function shoreStudy(d,x,y,w,h,scene){
 d(x,y,0,x+w,y+h,.0375,40)[8]=.115;
 d(x+.0375,y+.0375,.0375,x+w-.0375,y+h-.0375,.05,57)[8]=.14;
 const mark=(a,b,A,B,m,back=false)=>{
  const u=x+.1,v=y+.1,dx=(w-.2)/24,dy=(h-.2)/16;
  d(u+a*dx,v+b*dy,back?.05:.0625,u+A*dx,v+B*dy,back?.0625:.075,m)[8]=.032;
 };
 const sky=[33,63,38,49,46,35][scene];
 mark(0,6,24,16,sky,true);mark(0,0,24,6,scene%2?33:60,true);
 const sun=scene%3===1||scene===5?4:16;
 mark(sun,10,sun+4,13,39);mark(sun+1,13,sun+3,14,39);
 mark(1,3,6,4,39);mark(13,1,20,2,46);
 if(scene%3===0){
  mark(7,5,15,6,8);mark(10,6,11,13,40);
  for(let i=0;i<3;i++)mark(11,6+i*2,15-i,8+i*2,41);
 }else if(scene%3===1){
  mark(12,5,24,7,46);mark(17,7,20,12,41);
  mark(16,12,21,13,40);mark(18,13,19,14,39);
 }else{
  mark(0,5,24,6,40);mark(0,6,10,7,60);
  for(const u of [2,6,10])mark(u,4,u+1,5,8);
  mark(12,7,20,8,57);
 }
}
