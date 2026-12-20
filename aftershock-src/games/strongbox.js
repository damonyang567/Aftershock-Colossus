// The Meridian bearer-bond strongbox. The master suite is converted only
// by the heist: no random draws, site edits or material allocations at boot.
// Bounds, wheel, glazing and sill targets use world metres.
export const vaultSite={
 frame:'Meridian Hotel',seat:5,bay:10,
 bounds:[-1.05,17.45,-9.95,.35,19.60,-8.90],
 room:[-2.20,17.45,-12.65,2,20.6625,-8.45],
 window:[-1.6625,18,-8.575,1.4625,20.4625,-8.35],
 pane:[.083,18.604,-8.45],aim:[-.35,19,-8.90],breach:[.18,17.90,-8.12]
};
export function vaultDesk(n){
 return n.frame?.name===vaultSite.frame&&n.seat===vaultSite.seat&&n.bay===vaultSite.bay&&
  n.kind==='furniture'&&n.tag==='writing desk';
}

// Local integer cutting plans, 80 cells per metre. The door is +Z.
// Each metal profile has its own sheet gauge, including the ornamental
// stampings. The panels meet face-to-face and share no occupied volume.
const BLACK=56,IRON=29,STEEL=11,NICKEL=54,GREEN=35,BRASS=55,GILT=65,LIGHT=66;
function bench(){
 const runs=[];
 function d(x,y,z,X,Y,Z,material,gauge=1){
  const m=material===GILT?BRASS:material===LIGHT?18:material;
  const a=[x-28,y+1396,z-796,X-28,Y+1396,Z-796,m];
  if(gauge!==1)a[8]=gauge;
  if(material===GILT)a[10]=5;
  else if(material===BRASS)a[10]=6;
  else if(material===LIGHT)a[10]=4;
  runs.push(a);
 }
 // Four mitred rails. The full-width ends own the corners.
 function rail(x,y,z,X,Y,Z,t,m,g){
  d(x,y,z,X,y+t,Z,m,g);d(x,Y-t,z,X,Y,Z,m,g);
  d(x,y+t,z,x+t,Y-t,Z,m,g);d(X-t,y+t,z,X,Y-t,Z,m,g);
 }
 // Contiguous like-coloured cells of a relief become one horizontal
 // course. Merge identical courses above one another as well.
 function strike(cx,cy,z,Z,w,h,pixel,gauge,emit=d){
  let prev=new Map();
  for(let j=-h;j<h;j++){
   const next=new Map();
   let last=0,left=-w;
   for(let i=-w;i<=w;i++){
    const m=i<w?pixel(i+.5,j+.5):0;
    if(m===last)continue;
    if(last){
     const key=((left+w)*512+i+w)*128+last;
     let a=prev.get(key);
     if(a)a[4]++;
     else{emit(cx+left,cy+j,z,cx+i,cy+j+1,Z,last,gauge);a=runs[runs.length-1];}
     next.set(key,a);
    }
    left=i;last=m;
   }
   prev=next;
  }
 }
 return {d,rail,strike,runs};
}

function cabinet({d,rail,strike}){
 // Recessed feet, steel skid, shadow line and the two projecting caps.
 for(const side of [-1,1])for(const z of [2,47]){
  const x=side*41;
  d(x-9,0,z,x+9,4,z+14,IRON,.36);
  d(x-10,4,z-1,x+10,5,z+15,BRASS,.10);
 }
 d(-55,5,0,55,7,66,IRON,.28);
 d(-56,7,0,56,8,67,BRASS,.12);
 d(-54,8,0,54,12,65,BLACK,.21);
 d(-54,12,0,54,13,65,GILT,.09);
 d(-53,13,0,53,15,64,IRON,.27);
 d(-53,161,0,53,163,64,IRON,.24);
 d(-54,163,0,54,164,65,BRASS,.11);
 d(-55,164,0,55,168,66,BLACK,.21);
 d(-56,168,0,56,169,67,GILT,.09);
 d(-54,169,0,54,172,64,IRON,.22);
 // Armoured rear and cheeks. The back is finished too, for a crane
 // extraction or a case that turns over on its way to the street.
 d(-52,15,1,52,161,2,BLACK,.91);
 rail(-49,20,0,49,156,1,1,BRASS,.08);
 for(const side of [-1,1]){
  const rib=(x,y,z,X,Y,Z,m,g)=>d(side>0?x:-X,y,z,side>0?X:-x,Y,Z,m,g);
  rib(50,15,2,52,161,60,BLACK,.85);
  rib(46,15,54,50,161,60,STEEL,.28);
  rib(46,15,60,52,161,64,IRON,.44);
  rib(47,15,64,51,161,65,BLACK,.66);
  rib(47,15,65,48,161,66,GILT,.08);
  // Pairs of gilt hairlines frame the flank panels.
  rib(52,20,11,53,21,52,BRASS,.12);
  rib(52,155,11,53,156,52,BRASS,.12);
  for(const z of [11,51])rib(52,21,z,53,155,z+1,BRASS,.12);
  for(const z of [3,53])for(const y of [15,146]){
   rib(52,y,z,55,y+15,z+7,IRON,.29);
   rib(55,y+3,z+2,56,y+7,z+5,GILT,.21);
   rib(55,y+9,z+2,56,y+13,z+5,NICKEL,.20);
  }
  // The building's crown and archers' fletching, repeated as an
  // inlaid side seal. It stays readable with the door turned away.
  const flank=(z,y,x,Z,Y,X,m,g)=>rib(x,y,side>0?32-Z:32+z,X,Y,side>0?32-z:32+Z,m,g);
  strike(0,95,52,53,18,54,(x,y)=>{
   const u=Math.abs(x),h=Math.abs(y),arc=u*1.45+h;
   if(arc<25&&arc>22.5)return BRASS;
   if(h<10&&u<9&&(u>6||Math.abs(y-u*1.75+4)<1.85))return GILT;
   if(h>27&&u<12&&h<54-u*2.15&&Math.floor(u/2)%2===0)return u<3?GILT:BRASS;
   return 0;
  },.075,flank);
  // Fluted corner pilasters and paired hinge barrels.
  for(const y of [22,133]){
   rib(46,y,66,52,y+21,69,BRASS,.29);
   rib(47,y+2,69,51,y+19,71,BLACK,.39);
   for(const k of [3,16])rib(48,y+k,71,50,y+k+2,72,GILT,.35);
  }
 }
 // Three racks. The middle opening has its own red velvet display tray.
 for(const y of [51,99,132])d(-50,y,2,50,y+1,54,STEEL,.17);
 for(const y of [52,100,133])for(const x of [-40,-13,14]){
  d(x,y,7,x+22,y+8,33,57,.52);
  d(x+6,y+8,7,x+11,y+9,33,38,.21);
  d(x+6,y,33,x+11,y+8,34,38,.21);
 }
}

function inspection({d,rail}){
 // Red lacquer backing and oxblood lining are real stock. A cut from
 // either face can spill the stacks out of the armoured inspection slit.
 d(-35,57,35,35,58,56,IRON,.28);
 d(-35,58,35,35,89,36,38,.14);
 d(-35,58,36,-34,89,56,38,.14);d(34,58,36,35,89,56,38,.14);
 d(-34,58,36,34,62,56,38,.09);
 d(-35,89,35,35,90,56,IRON,.17);
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
  const x=-30+8*j+i*16,y=62+6*j;
  d(x,y,39,x+13,y+4,54,GILT,.66);
  d(x+1,y+4,40,x+12,y+6,53,BRASS,.69);
  d(x+4,y+1,54,x+9,y+3,55,BRASS,.29);
 }
 // The high-security glass is set back behind two crossing steel stops.
 d(-32,62,58,32,85,60,10,.71);
 for(const x of [-21,19])d(x,62,60,x+2,85,64,NICKEL,.55);
 rail(-35,59,65,35,88,67,3,BRASS,.23);
 rail(-33,61,67,33,86,68,1,GILT,.11);
}

function face(b){
 const {d,rail,strike}=b;
 // The armoured leaf and its black enamel skin enclose the opening.
 function leaf(z,Z,m,g){
  d(-46,15,z,46,62,Z,m,g);d(-46,85,z,46,161,Z,m,g);
  d(-46,62,z,-32,85,Z,m,g);d(32,62,z,46,85,Z,m,g);
 }
 leaf(56,63,STEEL,.292);leaf(63,65,BLACK,.25);
 rail(-45,16,65,45,160,66,2,BRASS,.13);
 rail(-42,19,65,42,157,66,1,GILT,.085);
 // A cast pin at every corner of the door and its outside armouring.
 for(const side of [-1,1])for(const y of [24,152]){
  const x=side*37;
  d(x-3,y-3,65,x+3,y+3,66,BRASS,.26);
  d(x-2,y-2,66,x+2,y+2,67,NICKEL,.41);
  d(x-1,y-1,67,x+1,y+1,68,IRON,.66);
 }
 inspection(b);
 // The stepped hotel monogram between two gilt sunburst wings.
 strike(0,40,65,66,39,17,(x,y)=>{
  const u=Math.abs(x);
  if(u<13){
   if(Math.abs(y)+u*1.22>15.5)return 0;
   if(Math.abs(y)+u*1.22>13.5)return BRASS;
   if(y>=-6&&y<=6&&((u>=4&&u<=6)||Math.abs(y-u*1.5+2)<1.45))return GILT;
   return 0;
  }
  const k=Math.floor((y+9)/4);
  return k>=0&&k<5&&(y+9)%4<2&&u>12+Math.abs(k-2)&&u<24+3*k?GILT:0;
 },.078);
 // Long nickel handle on a pair of flared escutcheons.
 for(const y of [98,131]){
  d(32,y-4,65,40,y+4,67,BRASS,.28);
  d(34,y-2,67,38,y+2,75,NICKEL,.49);
 }
 d(34,96,75,38,133,79,NICKEL,.31);
 d(33,102,79,39,127,80,BRASS,.16);
 d(34,103,80,38,126,81,NICKEL,.28);
 d(35,105,81,37,124,82,BLACK,.36);
 for(const y of [98,128])d(33,y,79,39,y+3,80,GILT,.23);
}

function wheel({d,strike}){
 const cy=124;
 function circle(z,Z,r,m,g){
  strike(0,cy,z,Z,r,r,(x,y)=>x*x+y*y<r*r?m:0,g);
 }
 // A graduated index ring behind eight open spokes, with a solid axle.
 strike(0,cy,65,66,30,30,(x,y)=>{
  const r=Math.hypot(x,y);
  if(r<24||r>30)return 0;
  if(r<25.2||r>29)return BRASS;
  return Math.cos(Math.atan2(y,x)*32)>(r<26.8?.05:.76)?GILT:0;
 },.094);
 circle(65,67,12,IRON,.30);circle(67,69,10,GILT,.16);
 circle(69,72,6,STEEL,.61);
 strike(0,cy,72,76,24,24,(x,y)=>{
  const r=Math.hypot(x,y);
  const h=Math.min(Math.abs(x),Math.abs(y),Math.abs(Math.abs(x)-Math.abs(y))*.7071);
  if(r<=8||r<=24&&r>=20)return BRASS;
  if(r<20&&h<1.6)return NICKEL;
  return 0;
 },.29);
 circle(76,78,8,BLACK,.42);circle(78,80,7,BRASS,.29);
 circle(80,82,5,IRON,.28);circle(82,84,4,GILT,.28);
}

export function vaultArt(){
 const b=bench();
 cabinet(b);face(b);wheel(b);
 return b.runs;
}

// The penthouse is a reversible fit-out, just behind the free case.
// Two shaded green cabinets carry the amber uplights. Clear of both
// existing drape tracks and the full width of the extraction path.
export function vaultRoom(){
 const b=bench(),{d,rail}=b;
 d(-108,0,-5,108,257,-4,GREEN,.16);
 rail(-108,0,-4,108,257,-3,3,BRASS,.077);
 d(-105,3,-4,105,7,-3,BLACK,.21);
 d(-105,250,-4,105,254,-3,BLACK,.21);
 for(const side of [-1,1]){
  const p=(x,y,z,X,Y,Z,m,g)=>d(side>0?x:-X,y,z,side>0?X:-x,Y,Z,m,g);
  p(102,7,-4,105,250,-1,BLACK,.17);
  p(103,7,-1,104,250,0,BRASS,.09);
  p(98,7,-4,100,250,-3,53,.11);
  p(89,7,-4,91,250,-3,GILT,.086);
  // Plush velvet returns, gathered under a solid gilded tieback.
  for(let k=0;k<6;k++){
   const x=84+3*k;
   const back=k%2===0?-3:0;
   p(x,2+k%3,back,x+3,250,back+4,38,.043);
  }
  p(83,79,4,102,85,6,BRASS,.11);
  p(83,81,6,102,83,7,GILT,.065);
  // Recessed mirrored plinth and a vertical, caged opal-glass torch.
  p(62,5,-3,84,228,0,BLACK,.14);
  p(63,9,0,64,222,1,BRASS,.1);
  p(81,9,0,82,222,1,BRASS,.1);
  p(67,19,0,79,94,2,GREEN,.13);
  for(const x of [68,72,76])p(x,23,2,x+1,92,3,BRASS,.12);
  p(70,94,0,76,102,7,BRASS,.16);
  p(67,102,0,79,106,10,IRON,.12);
  p(65,106,0,81,109,12,BRASS,.13);
  p(67,109,0,79,194,9,LIGHT,.027);
  p(65,194,0,81,197,12,BRASS,.13);
  p(67,197,0,79,201,10,IRON,.15);
  p(70,201,0,76,209,7,GILT,.082);
  for(const x of [66,72,79])p(x,109,9,x+1,194,11,BRASS,.12);
  for(const y of [119,183])p(66,y,11,80,y+2,12,GILT,.13);
  // The stepped amber fan is backed by green mirror and brass.
  for(let k=0;k<7;k++){
   const x=k*8,y=242-k*6;
   p(x+1,174,-4,x+7,y,-3,BLACK,.17);
   p(x+1,y-3,-3,x+7,y,0,BRASS,.086);
   p(x+3,178,-3,x+5,y-3,-2,k%2===0?LIGHT:53,.054);
   p(x+1,y,-4,x+7,y+2,-3,53,.095);
  }
  // A single light band under the cornice, above the window reveal.
  p(0,250,-3,102,256,30,BLACK,.045);
  p(0,248,27,102,250,30,BRASS,.073);
  p(0,248,21,102,250,27,LIGHT,.059);
  // Twin lanterns clear the central hoist. Hanging them forward of
  // the wall keeps the green and amber visible above the deep sill.
  p(69,252,30,75,256,69,BLACK,.056);
  p(71,231,60,73,252,62,BRASS,.17);
  p(68,228,57,76,231,65,GILT,.088);
  p(63,224,52,81,228,70,BRASS,.054);
  p(64,218,53,80,224,69,53,.044);
  p(64,216,53,80,218,69,BRASS,.08);
  p(65,184,54,79,216,68,LIGHT,.024);
  for(const x of [64,79])for(const z of [54,67])p(x,184,z,x+1,216,z+1,BRASS,.11);
  p(64,182,53,80,184,69,BRASS,.08);
  p(65,175,54,79,182,68,53,.046);
  p(63,173,52,81,175,70,GILT,.104);
  p(69,171,58,75,173,64,BRASS,.19);
 }
 return b.runs;
}
