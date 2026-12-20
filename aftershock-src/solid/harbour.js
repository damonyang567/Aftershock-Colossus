// The opposite quayside is outside the active yard. An open shipping
// channel separates the tower from the long-lens point on the east pier.
import {pen} from './kit.js';
const along=(x,z)=>(x-13.25)*.76754+(z+103.15)*.64099;
const across=(x,z)=>(x-13.25)*.64099-(z+103.15)*.76754;
export function quayside(runs,x0,z0,x1,z1){
 const x=(x0+x1)*.5,z=(z0+z1)*.5;
 const d=along(x,z),p=across(x,z);
 const width=(x1-x0)*.321+(z1-z0)*.384;
 // Leave space for the approaches and the pier foundations.
 if(x1> -58&&x0<304&&Math.abs(z+241.-.083*(x-123))<(z1-z0)*.5+11+(x1-x0)*.0415)return false;
 if(x0<64&&x1> -64&&z0< -51&&z1> -160)return false;
 if(x1>63.74&&x0<181.68&&z0<35.65&&z1> -294)return false;
 if(d>15&&d<256&&Math.abs(p)<width+Math.max(18,(247-d)*.31))return false;
 // To the north-east, only low freight buildings border the estuary.
 // Glazing opposite this opening sees daylight all the way to the water.
 if(x0>181&&z0< -80&&runs.length){
  const cap=(2+Math.floor(3*(.5+.5*Math.sin(z*9.16+x*1.733))))*3.328+.18;
  const shift=runs[0][4]-Math.round(cap*80);
  if(shift>0)for(const r of runs){
   if(r[1]>0)r[1]-=shift;
   r[4]-=shift;
  }
 }
 if(d<8&&Math.abs(p)<width+134&&runs.length){
  // Low waterfront workshops let a strip of sky through the roofline.
  const cap=8.8+Math.abs(p)*.152+(p< -58?7.3:0)+7.1*(.5+.5*Math.sin(x*77.8+z*41.1));
  const shift=runs[0][4]-Math.round(cap*80);
  if(shift>0)for(const r of runs){
   if(r[1]>0)r[1]-=shift;
   r[4]-=shift;
  }
 }
 return true;
}
// Zinc crash beams sit on the existing coping. The warning boards face
// inland, with pairs of black chevrons pointing away from the road axis.
function streetEnd(d,z,r){
 for(const offset of [-r+.15,-1.14,1.14,r-.15]){
  const p=z+offset,high=Math.abs(offset)<2;
  d(64.075,.175,p-.09,64.2375,high?1.55:.95,p+.09,11);
  if(!high)d(64.05,.95,p-.1125,64.25,1.0375,p+.1125,23);
 }
 d(64.0375,.4375,z-r,64.075,.8375,z+r,11);
 for(const y of [.4375,.6875])d(64,y,z-r,64.0375,y+.15,z+r,54);
 for(const side of [-1,1]){
  const p=z+side*(r-.225);
  d(63.975,.6875,p-.125,64,.8375,p+.125,32);
 }
 d(64.025,.8625,z-1.675,64.075,1.6375,z+1.675,56);
 d(64,.9125,z-1.625,64.025,1.5875,z+1.625,23);
 for(const side of [-1,1])for(const start of [.3,1.025])for(let j=-3;j<=3;j++){
  const p=z+side*(start+.0875*(3-Math.abs(j))),y=.95+(j+3)*.0875;
  d(63.975,y,p-.15,64,y+.0875,p+.15,56);
 }
}
function ferryLanding(d,z){
 // A narrow approach opens onto a transverse berth. Board joints run
 // across the stringers on each span, with a darker, wet rubbing beam.
 for(const side of [-1,1]){
  const p=z+side*1.15;
  d(64.3125,-.275,p-.1,72.7,.05,p+.1,40);
  for(let k=0;k<5;k++){
   const x=64.5+2*k;
   d(x-.05,.175,p-.05,x+.05,1.225,p+.05,35);
   if(k%2===0)d(x-.1375,-2.4,p-.1375,x+.1375,-.275,p+.1375,40);
  }
  for(const y of [.65,1.225])d(64.45,y,p-.0375,72.55,y+.075,p+.0375,35);
 }
 for(let i=0;i<28;i++){
  const x=64.3125+i*.3;
  d(x,.05,z-1.3,x+.2875,.175,z+1.3,i%9===3?8:9);
 }
 for(const x of [72.7,74.45,76.2])d(x,-.35,z-6,x+.25,.05,z+6,40);
 for(let i=0;i<40;i++){
  const p=z-6+i*.3;
  d(72.7,.05,p,76.45,.175,p+.2875,i%11===4?8:9);
 }
 for(const side of [-1,1]){
  const p=z+side*5.75;
  d(72.7,-.55,p-.125,76.45,-.35,p+.125,8);
  d(72.75,-2.6,p-.15,73.05,-.55,p+.15,40);
  // Capped piles carry long rubber buffers down through the tide line.
  for(const k of [2,5.75]){
   const u=z+side*k;
   d(76.45,-2.8,u-.1875,76.825,.875,u+.1875,40);
   d(76.425,.875,u-.2125,76.85,1.025,u+.2125,41);
   d(76.825,-1.55,u-.225,77.025,.525,u+.225,37);
   d(77.025,-1.5,u-.1375,77.1125,.475,u+.1375,37);
  }
  // Low rails and cleats leave the middle of the berth open to board.
  for(const x of [72.9,74.325,75.75])d(x-.05,.175,p-.05,x+.05,1.175,p+.05,35);
  for(const y of [.575,1.175])d(72.85,y,p-.0375,75.8,y+.075,p+.0375,35);
  const u=z+side*4.35;
  d(75.75,.175,u-.0875,75.925,.4125,u+.0875,29);
  d(75.7,.4125,u-.3,75.975,.5,u+.3,11);
 }
 // Open-sided ferry shelter, with a folded green roof and cream fascia.
 for(const side of [-1,1]){
  const p=z+side*2.075;
  for(const x of [73.025,75.55])d(x-.075,.175,p-.075,x+.075,2.6,p+.075,35);
  const seat=p-side*.1875;
  for(const x of [73.325,75.25])d(x-.05,.175,seat-.175,x+.05,.575,seat+.175,11);
  d(73.1,.575,seat-.225,75.475,.65,seat+.225,8);
  d(73.1,.825,p-.0375,75.475,1.075,p+.0375,8);
 }
 // A life ring on the shore-facing column, with four reflective bands.
 const post=z+2.075;
 for(let j=0;j<10;j++){
  const y=1.05+j*.075,v=(j-4.5)*.075,r=Math.sqrt(.375**2-v*v);
  if(Math.abs(v)>.2125)d(72.825,y,post-r,72.95,y+.075,post+r,38);
  else{
   const hole=Math.sqrt(.2125**2-v*v),m=j===2||j===7?41:38;
   d(72.825,y,post-r,72.95,y+.075,post-hole,m);
   d(72.825,y,post+hole,72.95,y+.075,post+r,m);
  }
 }
 d(72.575,2.6,z-2.55,76,2.7625,z+2.55,41);
 for(let j=0;j<6;j++){
  const y=2.7625+j*.075;
  d(72.45+.3*j,y,z-2.65,76.125-.3*j,y+.075,z+2.65,35);
 }
}
export function waterfront(){
 const d=pen();
 // One reflecting free surface at high tide. End caps, the pressure-
 // treated rubbing strakes and the piles are separate silhouettes.
 d(64,-4.89,-294,181.51,-1.195,35.701,36)[10]=7;
 for(const x of [64,181.5]){
  const side=x===64?1:-1;
  d(x-.122,-3.7,-294,x+.123,.048,35.74,5);
  for(let k=0;k<42;k++){
   const z=35.7-k*7.84;
   d(x-.304,-.181,z-7.822,x+.308,.177,z,28);
   d(x+.146*side-.074,-.763,z-7.84,x+.146*side+.074,-.526,z,40);
   d(x+.32*side-.216,-2.5,z-.4,x+.32*side+.216,.04,z-.02,40);
   const p=x-.589*side;
   if(k%2===1){
    d(p-.311,-.05,z-.506,p+.311,.2,z+.062,29);
    d(p-.161,.2,z-.38,p+.161,.53,z-.062,29);
    d(p-.247,.52,z-.447,p+.247,.603,z+.041,11);
   }
  }
 }
 for(const z of [-294,35.7]){
  d(64,-4.05,z-.176,181.5,.04,z+.164,5);
  d(63.9,-.21,z-.316,181.6,.136,z+.328,28);
 }
 // Central tide gauge, low concrete dolphins and shore ladders.
 for(const [x,z] of [[68.4,-152],[66.7,-81.4],[67.47,-48.8],[67.19,-43.1],[82.11,29.51],[167.14,18.9],[166.61,28.32],[170.41,-52.38]]){
  d(x-.53,-3.3,z-.481,x+.58,.478,z+.502,5);
  d(x-.766,.453,z-.631,x+.769,.706,z+.711,5);
  d(x-.156,.704,z-.124,x+.13,1.245,z+.144,29);
  d(x-.215,1.24,z-.193,x+.188,1.322,z+.212,11);
  for(const side of [-1,1])d(x+.48,-1.64,z+side*.319-.063,x+.687,.136,z+side*.319+.075,40);
 }
 for(let k=0;k<7;k++){
  const x=64.314,z=-31.84-k*34.4;
  for(const side of [-.306,.306])d(x-.04,-1.92,z+side-.04,x+.05,.735,z+side+.04,23);
  for(let j=0;j<8;j++)d(x,-1.45+j*.312,z-.32,x+.069,-1.382+j*.312,z+.32,23);
 }
 d(183.42,-.19,38.18,198.87,.15,53.49,5);
 d(181.61,-.12,35.88,199.51,.08,38.23,4);
 streetEnd(d,-30,4.25);
 streetEnd(d,0,5.25);
 streetEnd(d,30,4.25);
 ferryLanding(d,-10.9);
 return d.take();
}
