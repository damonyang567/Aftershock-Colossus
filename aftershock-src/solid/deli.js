// King Street. The front is two separate canvas bays over a common
// storefront. All dimensions refer to the front of one 4.2 m bay.
import {sash,stock,gauges,cylinder} from './kit.js';
import {streetTray,registerFruit} from './harvest.js';
import {mountTitle} from './clockwork.js';
import {kingPieces,hemDrop} from './marketCanvas.js';
import {priceCard} from './priceCards.js';
import {sequence} from './matter.js';
import {seams} from './seams.js';

function send(s,f,d,bay,kind){
 const parts=d.take();
 for(const a of parts){
  if(a[6]===18&&!a[10])a[10]=4;      // Warm shop light.
  if(a[6]===52)a[10]=3;      // Red neon tubing.
  if(kind==='awning'&&a[6]===39)a[10]=5;
  if(kind==='furniture'&&(a[6]===31||a[6]===32||a[6]===38||a[6]===23||a[6]===63||a[6]===57))a[10]=5;
 }
 // Join adjacent strips of the same cloth or ink without closing a gap.
 const runs=stock(gauges(parts,kind));
 return s.add(kind,kind==='awning'?seams(runs):runs,f,0,{bay});
}

// Small Roman capitals, painted on the two lengths of canvas. Keep the
// fine stems, brackets and bowls on the same grid as the cloth so each
// character can be torn with it. Rows go from the baseline upwards.
function gilt(d,c,x){
 const base=2.35,u=.025;
 const line=(a,b,h,k)=>d(x+a*u,base+b*u,1.4,x+h*u,base+k*u,1.4125,39);
 function stem(a){
  line(a,0,a+2.5,14);line(a-1,0,a+3.5,1);line(a-1,13,a+3.5,14);
 }
 if(c==='I')stem(5);
 if(c==='K'||c==='E'||c==='L'||c==='D'||c==='R')stem(1);
 if(c==='E'||c==='L'){
  line(3.5,0,11,1.5);line(10,1.5,11,3.5);
  if(c==='E'){
   line(3.5,12.5,11,14);line(10,10.5,11,12.5);
   line(3.5,6.5,9,8);line(8,5.5,9,9);
  }
 }
 if(c==='T'){
  stem(5);line(0,12.5,12,14);line(0,10.5,1,12.5);line(11,10.5,12,12.5);
 }
 if(c==='N'){
  line(1,0,2.5,14);line(10,0,11.5,14);line(0,0,4,1);line(8.5,13,12.5,14);
  for(let j=0;j<18;j++){
   const y=j*.75;line(9-.58*y,y,11.5-.58*y,y+.75);
  }
 }
 if(c==='D'||c==='R'){
  const b=c==='R'?6:0;
  line(3,b,8,b+1.5);line(3,12.5,8,14);line(9,b+3,11.5,11);
  for(const i of [0,.5,1,1.5,2,2.5]){
   const L=6+Math.min(3,i*1.25),R=8+Math.min(3.5,i*1.8);
   line(L,b+i,R,b+i+.5);line(L,13.5-i,R,14-i);
  }
  if(b){
   for(let j=0;j<12;j++)line(8.5-j*.36,j*.5,11-j*.36,(j+1)*.5);
   line(8.5,0,12,.875);
  }
 }
 if(c==='K'){
  line(8,13,12,14);line(8,0,12,1);
  for(let j=0;j<14;j++)line(2+j*.54,j*.5+6,4.5+j*.54,j*.5+6.5);
  for(let j=0;j<15;j++)line(8.5-j*.4,j*.5,11.5-j*.4,j*.5+.5);
 }
 if(c==='G'){
  line(4,0,9,1.5);line(4,12.5,9,14);line(1,3,3.5,11);
  for(const i of [0,.5,1,1.5,2,2.5]){
   const L=4-Math.min(3,i*1.5),R=6-Math.min(2.5,i);
   line(L,i,R,i+.5);line(L,13.5-i,R,14-i);
  }
  line(8,11,10.5,13);line(10,10,11,14);line(8.5,.5,11,6);line(6.5,5.5,12,7);
 }
 if(c==='S'){
  line(3,0,9,1.5);line(3,12.5,9,14);line(1,9,3.5,13);line(8.5,1,11,5.5);
  for(let j=0;j<11;j++)line(1.5+.63*j,9-.5*j,4.5+.63*j,9.5-.5*j);
  line(8,11,10,13);line(1,0,2,4);line(2,1,4,2.5);line(10,10,11,14);
 }
}
function canopy(s,f,d,bay,j){
 const l=j?-2.1:-2.075,r=j?2.075:2.1;
 // Rail at the wall, outriggers, and sloping canvas cut in overlapping
 // hems. Keep the sign square to a street-level observer.
 d(l,2.8625,.2125,r,2.9625,.3,29);
 d(l,2.9625,.2375,r,3.0875,.3,29)[8]=.027;
 for(const x of [l+.075,r-.125]){
  d(x,2.6875,.2125,x+.05,2.8625,.275,29);
  d(x,2.6875,.275,x+.05,2.7375,1.3625,29);
 }
 d(l,2.675,1.325,r,2.75,1.3625,29);
 // A dozen laps, in four separately tearable lengths of pitched cloth.
 // Their gauge keeps the old sheet weight as the overlaps get broader.
 for(let k=0;k<12;k++){
  const z=.3+k*.0875,y=3.1-.35*k/12;
  const cloth=d(l,k===11?2.75:y-.05,z,r,y,z+.0875,60);
  cloth[8]=k===11?.137:.0685;cloth[10]=6;
 }
 const apron=d(l,2.25,1.35,r,2.775,1.4,60);
 apron[8]=.109;apron[10]=4;
 // One bound scallop per length of cloth. Each of the three cuts has
 // its own cream welt. The curved hem uses just these six pieces.
 for(let k=0;k<6;k++)for(let q=0;q<3;q++){
  const a=l+(r-l)*(3*k+q)/18,b=l+(r-l)*(3*k+q+1)/18;
  const [drop,fold]=hemDrop(j*6+k,(q+.5)/3);
  const h=2.25-drop+.025,z=1.4+.0125*Math.round(fold*80);
  // Keep the upper edge lapped onto the rigid apron even where the
  // free binding is pulled forward. A wider lap has the same dry weight.
  const front=Math.max(1.3875,z),back=Math.min(1.3875,front-(q===0?.05:.0375));
  const cloth=d(a,h,back,b,2.25,front,60);
  cloth[8]=.104*(q===0?4:3)/(cloth[5]-cloth[2]);cloth[10]=3;
  d(a,h-.025,z-(q===0?.0375:.025),b,h,z+.0125,39)[8]=.091;
 }
 const word=j?'EET DELI':'KING STR';
 // Keep the fold in STREET between R and E. Close the side bearings of I.
 const pos=j?[-2.075,-1.725,-1.3625,0,-.825,-.475,-.125,.125]:
  [-.3375,-.075,.175,.5375,0,1.0625,1.425,1.775];
 for(let i=0;i<8;i++)gilt(d,word[i],pos[i]);
 send(s,f,d,bay,'awning').tag='King Street canvas';
 if(!j){
  // Two low-voltage task lights on the underside of the leading rail,
  // aimed at the fruit bins. Their housings come away with the awning.
  for(const x of [-.575,.45]){
   d(x-.01875,2.15,1.275,x+.01875,2.7125,1.325,29);
   d(x-.075,2.0875,1.2,x+.075,2.15,1.325,29);
   d(x-.125,2.0625,1.1125,x+.125,2.0875,1.3375,55);
   d(x-.1,2.0125,1.15,x+.1,2.0625,1.3125,18);
   send(s,f,d,bay,'fixture');
  }
 }
}
function rollgate(s,f,d,bay){
 // The dark entrance and shutter in the last bay have separate heads.
 d(-1.8875,0,-.15,1.8875,.0875,.2,20);
 d(-1.8875,2.475,-.1625,1.8875,3.1375,.15,25);
 d(-1.8875,2.475,.15,1.8875,3.0375,.275,40);
 d(-1.8875,3.0375,.15,1.8875,3.1375,.3375,29);
 for(const x of [-1.8875,-.725,1.775])d(x,.0875,-.15,x+.1125,2.475,.2,29)[8]=.093;
 const reveal=send(s,f,d,bay,'wall');
 d(-1.775,.0875,-.1,-.725,.35,.0375,40);
 d(-1.775,.35,-.05,-.725,2.475,-.025,47);
 for(let k=0;k<6;k++)d(-1.75+k*.1875,.35,0,-1.725+k*.1875,2.475,.05,29);
 for(const y of [.35,1.15,2.125,2.425])d(-1.775,y,-.025,-.725,y+.05,.075,29);
 d(-1.0375,.85,.075,-.9625,1.2,.1375,55);
 sash(s,d,f,0,bay,reveal);
 // One thin, cuttable metal curtain. Filter the rolled grooves on the
 // face to avoid rows alternately disappearing at street distance.
 const gate=d(-.6125,.1125,.05,1.775,2.475,.1125,36);
 gate[8]=.042;gate[10]=5;
 d(-.6125,.0875,.05,1.775,.1125,.15,29);
 send(s,f,d,bay,'trim');
}
// OPEN is one length of bent tubing per stroke. Long straight runs
// keep the hot centre of the light continuous when viewed up close.
function openSign(d){
 const tube=(a,b,c,e)=>d(-1.4+a*.0125,1.6+b*.0125,-.1375,-1.4+c*.0125,1.6+e*.0125,-.1125,52);
 tube(0,4,2,18);tube(13,4,15,18);tube(4,20,11,22);tube(4,0,11,2);
 for(const i of [0,1]){
  const y=2+i;
  for(const x of [2-i,10+i]){
   tube(x,y,x+3,y+1);tube(x,21-y,x+3,22-y);
  }
 }
 tube(20,0,22,22);tube(22,20,32,22);tube(22,9,32,11);
 tube(33,12,35,19);tube(31,19,34,21);tube(31,10,34,12);
 tube(40,0,42,22);tube(42,20,55,22);tube(42,10,53,12);tube(42,0,55,2);
 tube(60,0,62,22);tube(73,0,75,22);
 for(let i=0;i<19;i++){
  const x=61+i*.62;
  tube(x,19-i,x+2.5,20-i);
 }
}
export function delicatessen(s,f,d,bay,j,t){
 if(j===2){rollgate(s,f,d,bay);return;}
 d(-1.8875,0,-.1625,1.8875,.075,.2125,20);
 for(const x of [-1.8875,1.775])d(x,.075,-.1625,x+.1125,2.4625,.2,35);
 d(-1.8875,2.4625,-.1625,1.8875,3.1375,.2125,t.wall);
 d(-1.8875,2.375,.125,1.8875,2.4625,.225,35);
 d(-1.8875,2.425,.225,1.8875,2.45,.2625,55);
 const reveal=send(s,f,d,bay,'wall');
 const left=j?-.475:-1.775;
 d(left,.075,-.125,1.775,.4,.15,35)[8]=.053;
 d(left,.4,-.1375,1.775,.475,.225,55)[8]=.046;
 d(left,2.325,-.05,1.775,2.375,.1,35);
 const a=(1.775-left)/2;
 for(let k=0;k<2;k++){
  const x=left+k*a;
  d(x,.475,-.075,x+.05,2.325,.1,35);
  // The street-facing laminated shop plate has the signwriter's finish.
  d(x+.05,.475,0,x+a,2.325,.025,10)[10]=7;
  d(x+.05,2.05,-.025,x+a,2.0875,.075,55);
  d(x+.05,.475,.025,x+a,.5125,.075,29);
 }
 if(j){
  d(-.55,.075,-.125,-.475,2.375,.15,35);
  d(-1.775,2.15,-.075,-.55,2.225,.1125,55);
  d(-1.775,2.225,0,-.55,2.375,.025,10);
  // Recessed glass leaf standing open against the reveal.
  d(-1.7625,.075,-1.2,-1.7,.3375,-.125,35);
  for(const z of [-1.2,-.1875])d(-1.7625,.3375,z,-1.7,2.15,z+.0625,35);
  d(-1.7625,2.0875,-1.1375,-1.7,2.15,-.1875,35);
  d(-1.75,.3375,-1.1375,-1.725,2.0875,-.1875,10);
  d(-1.7,.925,-1.2,-1.625,1.2125,-1.1375,55);
  d(-1.7625,2.1,-.125,-1.7,2.15,0,55);
 }
 sash(s,d,f,0,bay,reveal);
 canopy(s,f,d,bay,j);
 if(!j){
  // Warm red neon on a black enameled back with a double wire hanger.
  for(const x of [-1.4125,-.475])d(x,1.975,-.175,x+.025,2.4625,-.1375,29);
  d(-1.55,1.5,-.1875,-.3125,1.975,-.1375,56);
  for(const y of [1.525,1.925])d(-1.525,y,-.1375,-.3375,y+.025,-.125,50)[10]=3;
  for(const x of [-1.525,-.3625])d(x,1.55,-.1375,x+.025,1.925,-.125,50)[10]=3;
  openSign(d);
  send(s,f,d,bay,'fixture');
 }
}


// Crates are freestanding on the pavement. A split batten exposes
// the fruit below, without sharing a collision volume with the rack.
function fruit(s,f,d,bay,x,layout){
 const melon=layout===5,h=melon?.6625:.8875;
 const slats=melon?3:5;
 for(const u of [x-.475,x+.4125])for(const v of [.425,.975])
  d(u,0,v,u+.0625,h-.05,v+.0625,40);
 for(let i=0;i<slats;i++){
  const y=.0625+(h-.1125)*i/slats,t=y+(h-.1125)/slats-.025;
  d(x-.475,y,.4,x+.475,t,.425,8);
  // The melon flat has old green-painted boards, dark strap shoes
  // and an open handhold. One raw plank patches the lower course.
  const m=melon?(i===0?8:35):i===2?8:9;
  if(melon&&i===2){
   d(x-.475,y,1.0375,x+.475,t-.0875,1.075,m)[8]=.068;
   d(x-.475,t-.0875,1.0375,x-.3375,t-.025,1.075,m)[8]=.068;
   d(x-.475,t-.025,1.0375,x+.475,t,1.075,m)[8]=.068;
   d(x-.125,t-.0875,1.0375,x+.475,t-.025,1.075,m)[8]=.068;
  }else d(x-.475,y,1.0375,x+.475,t,1.075,m)[8]=m===35?.068:.52;
  for(const k of [-.475,.45])d(x+k,y,.4875,x+k+.025,t,.975,melon?8:9);
 }
 d(x-.475,h-.05,.4,x+.475,h,1.075,8);
 d(x-.475,h,.4125,x+.475,h+(melon?.15:.1875),.45,9);
 for(const k of [-.475,.4375])d(x+k,h,.45,x+k+.0375,h+.1,1.0375,8);
 const split=melon?-.25:.2;
 d(x-.475,h,1.0375,x+split,h+.075,1.075,melon?35:9);
 d(x+split,h,1.0375,x+split+.1125,h+.0375,1.075,8);
 d(x+split+.1125,h,1.0375,x+.475,h+.0625,1.075,melon?35:9);
 for(const k of [-.475,.4125]){
  d(x+k,.0625,1.075,x+k+.0625,h,1.1,melon?29:40)[8]=melon?.076:.59;
  for(const y of [.1125,h-.0875])d(x+k+.01875,y,1.1,x+k+.04375,y+.025,1.1125,54)[8]=.064;
 }
 streetTray(d,x,h,.975,melon?35:23,melon?3:31,layout);
 if(!melon)d(x+.25,0,1.075,x+.375,.1125,1.1875,31)[8]=.089;
 priceCard(d,x+(melon?.1375:-.1),h-(melon?.4875:.375),1.075,layout);
 const n=send(s,f,d,bay,'furniture');n.tag='King Street fruit';
}
function displayCase(s,f,d,bay){
 const a=-.35,b=1.725;
 d(a,0,-1.05,b,.13,-.3125,29)[8]=.046;
 d(a,.13,-1.05,b,.425,-.3375,35);
 d(a,.425,-1.075,b,.475,-.3,54);
 for(const y of [.475,.7375,1.0]){
  d(a+.025,y,-1.0375,b-.025,y+.0375,-.4125,41);
  d(a+.025,y+.0375,-.4625,b-.025,y+.0625,-.4125,18);
  // Shallow steel trays, pale cheeses, cured cuts and brown loaves.
  // Each shelf has its own spacing. A few pieces have sold through.
  const stock=y===.475?[[.056,.443,23],[.563,.537,39],[1.273,.302,31],[1.64,.367,23]]:
   y===.7375?[[.116,.443,38],[.705,.623,32],[1.415,.49,40]]:
   [[.067,.553,63],[.705,.313,9],[1.086,.304,63],[1.623,.388,9]];
  for(const [u,w,m] of stock){
   const x=a+u,h=y+(m===31||m===38||m===9?.124:.145);
   d(x,y+.0375,-.945,x+w,y+.0625,-.489,54)[8]=.051;
   const fill=(l,b,r,t,n,front=-.525)=>d(x+l,y+b,-.875,x+r,y+t,front,n)[8]=.172;
   if(y===1.){
    // Split crusts on a tray of long rolls. Leave a pale baked seam
    // between the shoulders and taper both ends into the pan.
    const count=w>.4?3:2,pitch=(w-.0375)/count;
    for(let i=0;i<count;i++){
     const l=.01875+i*pitch,r=l+pitch-.0125;
     fill(l,.0625,r,.1375,m,-.5125-.025*(i%2));
     fill(l+.025,.1375,r-.025,.175,i%2?9:63,-.55);
    }
   }else if(y===.7375){
    // Cut ends face the street, showing a thin cream fat cap and
    // folded butcher paper. Stagger the cuts across the steel tray.
    const c=w*.48;
    fill(.025,.0625,c,.1375,m,-.5375);
    fill(.05,.1375,c-.025,.175,m,-.55);
    fill(c+.0125,.0625,w-.025,.125,m===40?38:32,-.5);
    fill(c+.0375,.125,w-.05,.15,39,-.5125);
   }else{
    // A high rind on the rear wedge, a smaller sample cut from it.
    fill(.025,.0625,w-.025,h-y,m);
    fill(.025,h-y,w*.59,h-y+.05,m===39?23:39,-.5625);
   }
   if(w>.389)d(x+.031,y+.0625,-.45,x+.143,y+.121,-.4125,57);
  }
 }
 for(const x of [a,a+1.0125,b-.05])d(x,.475,-.3875,x+.05,1.225,-.325,55);
 // The case uses low-reflection counter glass. The same cuttable
 // sheet stays just behind the bronze rails.
 d(a,.475,-.4125,b,1.225,-.3875,10)[10]=6;
 d(a,1.225,-1.075,b,1.275,-.3,54);
 d(a+.05,1.2,-.875,b-.05,1.225,-.7875,18);
 d(a+.0625,1.275,-.825,a+.3125,1.42,-.5375,56);
 d(a+.1125,1.42,-.7625,a+.3625,1.6125,-.7125,29);
 send(s,f,d,bay,'furniture');
}
function pantry(s,f,d,bay,x,r){
 d(x,0,.3125,x+1.5625,2.425,.4,40);
 for(const X of [x,x+1.5125])d(X,0,.4,X+.05,2.4,.8,8);
 for(let j=0;j<6;j++){
  const y=.1+j*.375;
  d(x+.05,y,.4,x+1.5125,y+.0375,.825,9);
  // Opal strips above and below the middle warm strip are fed
  // independently. A broken case loses only the lamps it actually held.
  if(j%2===1)d(x+.05,y-.025,.7625,x+1.5125,y,.825,18)[10]=j===3?4:3;
  // Restock in small related groups. Leave gaps at different depths.
  // Bottles, screw-top jars and folded paper packets have distinct
  // shoulders even when their labels shrink below a single pixel.
  const row=(j+bay+(x<1?2:0))%3,Y=y+.0375;
  const m=[35,38,23,33,32,40,63,60,39][(j*2+bay+(x<1?3:0))%9];
  const pieces=row===0?6:row===1?5:7;
  const gap=Math.floor(r()*pieces);
  for(let i=0;i<pieces;i++){
   if(i===gap)continue;
   const pitch=1.45/pieces,mid=x+.056+(i+.5)*pitch;
   const pigment=i<pieces*.55?m:[35,32,63,33,38,39][j];
   const face=.786-.089*r(),h=Y+.165+.041*r();
   if(row===0){
    const w=i<3?.054:.066;
    d(mid-w,Y,face-.125,mid+w,h,face,pigment)[8]=.169;
    d(mid-.026,h,face-.091,mid+.026,h+.091,face-.035,pigment)[8]=.169;
    if(i%2)d(mid-.031,h+.091,face-.098,mid+.031,h+.115,face-.029,55)[8]=.081;
    else d(mid-w,Y+.046,face,mid+w,h-.034,face+.016,57)[8]=.17;
   }else if(row===1){
    const w=i===1?.12:.096;
    d(mid-w,Y,face-.191,mid+w,h-.018,face,pigment)[8]=.163;
    d(mid-w+.013,h-.018,face-.177,mid+w-.013,h+.015,face-.014,i%2?55:35)[8]=.114;
    d(mid-w+.012,Y+.026,face,mid+w-.012,h-.064,face+.016,i<2?57:23)[8]=.184;
   }else{
    const w=.077+.015*r(),top=h+(i<3?.076:.027);
    d(mid-w,Y,face-.16,mid+w,top,face,pigment)[8]=.101;
    d(mid-w+.025,top,face-.101,mid+w-.025,top+.03,face-.058,46)[8]=.12;
    if(i<3)d(mid-.025,Y+.025,face,mid+.025,top-.025,face+.014,39)[8]=.101;
   }
  }
 }
 send(s,f,d,bay,'furniture');
}
export function deliInterior(s,f,d,bay,j){
 const r=sequence(2848+j);
 if(!j)pantry(s,f,d,bay,.275,r);
 pantry(s,f,d,bay,2.025,r);
 // The lit metal pendants hang from the actual joists.
 for(const x of [1.125,j?2.975:3.375]){
  d(x-.01875,2.25,3.10,x+.01875,3.1375,3.15,55);
  d(x-.0875,2.1875,3.0375,x+.0875,2.25,3.2125,55);
  cylinder(d,x,2.125,3.125,.16,.0625,55,7);
  cylinder(d,x,2.0875,3.125,.225,.0375,55,9);
  cylinder(d,x,2.0125,3.125,.2,.075,18,9);
  cylinder(d,x,1.975,3.125,.1375,.0375,18,7);
  send(s,f,d,bay,'fixture');
 }
}
// Fluted green casings wrap the masonry. Bronze ferrules and kick
// plates are surface pieces, independently cut with the assembly.
function pilaster(s,f,d,bay,x,lit){
 d(x-.2125,0,.2125,x+.2125,.175,.3625,20);
 d(x-.2,.175,.2125,x+.2,2.5,.275,35)[8]=.102;
 d(x-.2125,.175,.275,x+.2125,.25,.35,55)[8]=.116;
 for(const u of [-.1875,-.0875,.05,.15])
  d(x+u,.25,.275,x+u+.0375,2.4125,.3125,35)[8]=.144;
 d(x-.2125,2.4125,.275,x+.2125,2.5,.35,55)[8]=.086;
 d(x-.2125,2.5,.2125,x+.2125,2.6375,.325,35)[8]=.134;
 send(s,f,d,bay,'trim');
 if(lit){
  d(x-.05,1.675,.275,x+.05,1.9375,.45,55);
  d(x-.125,1.95,.3875,x+.125,2.0125,.65,29);
  d(x-.0875,1.6875,.45,x+.0875,1.95,.6125,18);
  d(x-.1125,1.65,.4,x+.1125,1.6875,.6375,55);
  for(const a of [-.1,.0875])d(x+a,1.6875,.6,x+a+.0125,1.95,.625,29);
  send(s,f,d,bay,'fixture');
 }
}
// Thin glazed pots. Each cluster meets the rim or a neighboring stem,
// so a cut can take the branches away with the pot that carries them.
function planter(s,f,d,bay,x,green){
 const z=.65;
 cylinder(d,x,0,z,.2,.0625,green?35:40,9);
 cylinder(d,x,.0625,z,.225,.325,green?35:40,10);
 cylinder(d,x,.3875,z,.25,.05,green?35:13,10);
 const pot=d.take();
 for(const a of pot)a[8]=.091;
 const r=sequence(green?228:411);
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
  const X=x+u*.116,Z=z+v*.116,rise=r()*.152+.56-(u*u+v*v)*.018;
  d(X-.05,.4375,Z-.05,X+.05,rise,Z+.05,r()>.36?42:14);
  const a=X+u*.095,b=Z+v*.095,h=rise+.083+r()*.145;
  d(a-.089,rise,b-.089,a+.089,h,b+.089,r()>.49?58:14);
  if(u===0||v===0)d(a-.063,h,b-.063,a+.063,h+.09,b+.063,58);
 }
 s.add('furniture',stock(pot.concat(d.take())),f,0,{bay});
}
export function marketDetails(s,f,d,bay,j){
 if(j<2)pilaster(s,f,d,bay,2.1,j===0);
 if(j===0)pilaster(s,f,d,bay,-2.1,false);
 if(j===0){
  planter(s,f,d,bay,-1.55,true);
  fruit(s,f,d,bay,-.575,4);fruit(s,f,d,bay,.45,5);
 }
 if(j===1)displayCase(s,f,d,bay);
 if(j===2)planter(s,f,d,bay,1.325,false);
}

// Refit the same pieces after a round restores Lincoln's stock drawing.
// The frame keeps its two signboards and fruit racks in frontage order.
export function dressDeli(s,frame){
 let bay=0,tray=4;
 for(const n of frame.nodes){
  if(n.tag==='King Street canvas')mountTitle(s,n,0,[],kingPieces(n,bay++));
  if(n.tag==='King Street fruit')registerFruit(s,n,tray++);
 }
}
