// The southwest block sits wholly on the existing 15 cm sidewalk.
// u runs north and v runs east. Build at the final lattice coordinates
// so reveals, balcony landings and panes all end at the same joint.
import {sign,hang} from './signFittings.js';
import {pen,stock,gauges} from './kit.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';
function shop(s,z){
 const d=pen(-45.5,.15,z,1);
 function put(tag,kind='prop',gauge=kind){
  const rows=stock(gauges(d.take(),gauge));
  return s.add(kind,rows,null,0,{tag});
 }
 return {d,put};
}
// Both side entrances open onto a shared vestibule.
// One leaf stands at a right angle. The other is hooked back flat
// against the street jamb. Neither projects over the runner.
function entrance(d,side){
 const draw=(x,b,k,u,t,f,m)=>side>0?d(x,b,k,u,t,f,m):d(-u,b,k,-x,t,f,m);
 draw(1.16,0,2.82,2.88,.0125,4.675,38);
 draw(1.16,0,4.675,3.44,.0125,4.81,55);
 for(const x of [1.19,2.795])draw(x,0,2.82,x+.0375,.025,4.675,55);
 draw(1.16,2.44,4.51,3.44,2.5375,4.815,55);
 draw(1.16,2.5375,4.61,3.44,3.22,4.6475,47);
 // The programme entrance has a later three-light transom. Its
 // wider bronze bars use the same glass and original two jambs.
 const lights=side>0?[1.18,1.925,2.6625,3.3975]:[1.18,1.6875,2.2125,2.8125,3.3975];
 for(const x of lights)draw(x,2.5375,4.6475,x+(side>0&&x===1.925?.05:side>0&&x===2.6625?.0625:.04),3.22,4.72,55);
 for(const x of [1.16,2.91,3.365])draw(x,.0125,4.52,x+.075,2.44,4.815,55);
 draw(2.985,.0125,4.59,3.365,2.44,4.635,47);
 const metal=(...p)=>{draw(...p)[8]=.097;};
 if(side<0){
  draw(2.94,.0125,3.55,3.016,2.44,4.52,10);
  for(const x of [3.55,4.4375])draw(2.892,.0125,x,2.94,2.44,x+.0825,55);
  for(const y of [.0125,1.06,2.35])draw(2.892,y,3.6325,2.94,y+(y<.1?.31:.09),4.4375,55);
  // Surface-mounted panic bar, with a bare patch at the push end.
  for(const k of [3.6,4.3625])metal(2.8,1.05,k,2.8875,1.1625,k+.0875,55);
  metal(2.8,1.0875,3.6875,2.8375,1.125,3.975,54);
  metal(2.8,1.0875,3.975,2.8375,1.125,4.3625,55);
 }else{
  // The hinge leaves span the clearance behind the parked door.
  for(const y of [.225,1.2625,2.1875])metal(2.925,y,4.8125,2.975,y+.1125,4.85,55);
  for(const x of [2.9125,3.8])metal(x,.0125,4.85,x+.0875,2.4375,4.925,55);
  for(const [y,t] of [[.0125,.2625],[1.05,1.15],[2.35,2.4375]])
   metal(3,y,4.85,3.8,t,4.925,55);
  for(const [y,t] of [[.2625,1.05],[1.15,2.35]])draw(3,y,4.875,3.8,t,4.9,10);
  metal(3.025,.0375,4.925,3.775,.2375,4.9375,54);
  // A D pull with nickel worn through to brass beneath the hand.
  for(const y of [.8625,1.3]){
   metal(3.8125,y,4.925,3.875,y+.075,4.95,54);
   metal(3.825,y+.025,4.95,3.8625,y+.0625,5.0125,55);
  }
  for(const [y,t,m] of [[.925,1,54],[1,1.1875,55],[1.1875,1.325,54]])
   metal(3.825,y,4.9875,3.8625,t,5.0125,m);
  // Ribbed scraper set a little off centre on the programme side.
  draw(1.5,.0125,4.1125,2.7375,.025,4.6125,37)[8]=.44;
  for(let i=0;i<6;i++){
   const k=4.15+.075*i;
   draw(1.55,.025,k,2.6875,.0375,k+.0375,46)[8]=.38;
  }
 }
 // Dado and a shaded lamp at the edge of the seating bank.
 draw(2.94,0,2.0525,7.2,1.15,2.1725,40);
 draw(2.9125,1.15,2.025,7.2,1.2175,2.2,55);
}
// A light lock under the gallery. The aisle doors open onto two
// walnut wings. Turn behind the booth and pass through their common
// opening, then fan back out along the cross aisle behind the seats.
function vestibule(d){
 // Build from the slab down to the pavement. The outer end of each
 // wing also meets its cast-iron post. The runner stops at the skirting.
 for(const side of [-1,1]){
  const set=(l,b,k,r,t,f,m,gauge,finish=0)=>{
   const a=side>0?d(l,b,k,r,t,f,m):d(-r,b,k,-l,t,f,m);
   a[8]=gauge;if(finish)a[10]=finish;
  };
  set(.9375,0,2.575,3.425,3.2125,2.65,40,.31);
  // Splayed returns catch diagonal daylight at the door jambs.
  // The 1.25 m passage still clears two standing players.
  set(.825,0,2.575,.9375,3.2125,3.4375,40,.24);
  set(.625,0,3.4375,1.0375,3.2125,3.55,40,.24);
  set(.625,0,3.55,1.0375,.1375,3.575,29,.042);
  set(.625,.825,3.55,1.0375,.875,3.575,55,.069,6);
  set(.625,2.4875,3.55,1.0375,2.55,3.575,55,.064,6);
  set(.9375,0,2.65,3.425,.1375,2.7875,29,.042);
  set(.9375,.825,2.65,3.425,.875,2.8,55,.069,6);
  set(.9375,2.4875,2.65,3.425,2.55,2.8,55,.064,6);
  const panels=side<0?[.9375,1.7375,2.5375,3.35]:[.9375,1.5875,2.2375,2.8875,3.3625];
  for(const x of panels)set(x,.1375,2.65,x+(side<0?.075:.0625),.825,2.6875,8,.72);
  // Pleated wall hangings flank a ribbed opal torch. The raised
  // folds share the felt backing, including when cut from the wing.
  set(.9375,.875,2.65,1.0875,2.4875,2.8,40,.22);
  // The left curtain has been drawn back to the weight cord,
  // exposing the matching walnut panelling behind it.
  const edge=side<0?1.7875:1.0875;
  set(edge,.875,2.65,3.425,2.4875,2.675,38,.088);
  if(side<0){
   for(const x of [1.1375,1.7])set(x,.875,2.65,x+.05,2.4875,2.6875,8,.66);
   for(const y of [.95,2.3625])set(1.1875,y,2.65,1.7,y+.05,2.6875,8,.66);
   set(1.7875,.875,2.675,1.875,2.4875,2.7875,38,.034);
   set(1.8875,.9,2.675,1.95,2.4875,2.7625,38,.037);
   set(1.75,1.2875,2.7625,1.775,2.4875,2.7875,46,.34);
   set(1.725,1.1875,2.75,1.8,1.2875,2.8,55,.072,6);
   set(1.7375,1.0375,2.7625,1.7875,1.1875,2.7875,46,.55);
  }
  // The tied curtain packs into broad, uneven flutes. The curtain
  // behind the programme rack hangs in narrower, shallower folds.
  // Start, width and projection are counted in the original cells.
  const folds=side<0?
   [[158,10,8],[171,7,5],[186,13,9],[230,12,7],[245,6,4],[259,12,8]]:
   [[88,8,4],[102,12,7],[122,9,6],[144,7,4],[161,11,8],
    [202,9,6],[216,7,4],[228,13,7],[246,10,5],[262,8,7]];
  for(const [start,width,lip] of folds)
   set(start/80,.875,2.675,(start+width)/80,2.4875,2.675+lip/80,38,.031);
  // One sconce belongs to the old opening. The newer one clears
  // the rack. All four brass parts follow their respective shade.
  const x=side<0?.2125:-.1375,y=side<0?-.1125:0;
  set(2.3125+x,1.175+y,2.675,2.65+x,2.425+y,2.7375,29,.048);
  set(2.4+x,1.4125+y,2.7375,2.5625+x,2.25+y,2.85,18,.055,3);
  for(const t of [1.35,2.25])set(2.3625+x,t+y,2.7375,2.6+x,t+y+.0625,2.875,55,.067,6);
  set(2.4625+x,1.4125+y,2.85,2.5+x,2.25+y,2.8625,55,.102,6);
 }
 d(-.825,2.3625,2.575,.825,3.2125,2.7125,40)[8]=.18;
 d(-.825,2.3125,2.575,.825,2.3625,2.775,55)[8]=.068;
 // Programmes left in the right-hand wall rack. The lip, pockets
 // and uneven paper stacks can be knocked off separately.
 d(1.3625,.875,2.7875,2.1875,.9375,3.0375,40)[8]=.41;
 d(1.3625,.9375,2.8,2.1875,1.2625,2.8375,40)[8]=.49;
 for(const [x,y,z,m] of [[1.3875,1.1875,2.9625,39],[1.65,1.2375,2.8875,63],[1.925,1.1375,2.975,57]]){
  d(x,.9375,2.8375,x+.225,y,z,m)[8]=.41;
 }
 d(1.3625,.9375,3.0125,2.1875,1.025,3.0375,55)[8]=.061;
}
// The clear-laminated sheets sit against the black backboard. Use the
// full cutting envelope but weigh only the paper and its laminate.
// The four narrow brass stops stand proud of the glass on each side.
function film(d,x){
 d(x-.76,.72,4.94,x+.76,2.75,4.965,57)[8]=.086;
 const stop=(l,b,r,t)=>{d(x+l,b,4.94,x+r,t,4.9875,55)[8]=.075;};
 stop(-.785,.695,.785,.72);stop(-.785,2.75,.785,2.775);
 stop(-.785,.72,-.76,2.75);stop(.76,.72,.785,2.75);
}
// A slotted enamel case on the walnut apron. Each tabular figure is
// fastened to its own ivory slip beneath the two brass retaining lips.
function showtime(d,title,fittings){
 const plate=(...p)=>{d(...p)[8]=.072;};
 plate(-.6375,.175,5.9375,.6375,.8125,5.975,55);
 plate(-.6125,.2,5.975,.6125,.7875,5.9875,35);
 const type=(word,x,y,z,h,m)=>{
  const letters=raised(d,word,x,y,z,h,.18);
  for(const g of letters)for(const a of g.stock){
   a[3]=a[0]+1;a[6]=m;a[8]=.126;
  }
  title.push(...letters);
 };
 type('NEXT SHOW',0,.6125,5.9875,.125,41);
 for(const [x,c] of [[-.2875,'7'],[.025,'0'],[.2625,'0']]){
  plate(x-.10625,.25,5.9875,x+.10625,.55,6,41);
  type(c,x,.2875,6,.225,56);
 }
 for(const y of [.2375,.55])plate(-.425,y,5.9875,.425,y+.0125,6.025,55);
 for(const y of [.35,.45]){
  const a=d(-.15,y-.025,5.9875,-.1,y+.025,6.0125,41);a[8]=.14;
  fittings.push({stock:[a],x:a[0]/80,y:y+.15,z:44.125,
   m:41,r:.025,h:.025,lean:0,horizontal:true});
 }
}
function theatre(s){
 const {d,put}=shop(s,44),signs=[];
 // Auditorium, two walk-in entrances and a side exit to the alley.
 d(-7.5,0,-5.1,7.5,8.4,-4.8,7);
 d(-7.5,0,-4.8,-7.2,8.4,4.8,26);
 d(7.2,0,-4.8,7.5,8.4,-2.95,7);
 d(7.2,0,-1.12,7.5,8.4,4.8,7);
 d(7.2,2.48,-2.95,7.5,8.4,-1.12,7);
 d(-1.16,0,4.48,1.16,.26,4.8,20);
 // Leave the entrance paving level all the way into the aisle.
 for(const side of [-1,1]){
  const l=side<0?-7.2:3.44,r=side<0?-3.44:7.2;
  d(l,0,4.48,r,.26,4.8,20);
  d(l,.26,4.48,r,3.22,4.8,26);
  d(l,3.22,4.48,r,8.4,4.8,25);
  const x=side*6.83;
  d(x-.31,0,4.8,x+.31,8.93,5.1,28);
  d(x-.25,8.93,4.83,x+.25,9.22,5.05,55);
  for(const u of [-.15,.15])d(x+u-.034,1,5.1,x+u+.034,8.78,5.15,18);
  // Framed, backlit poster recesses.
  const m=side*4.91;
  d(m-.91,.55,4.8,m+.91,2.92,4.91,55);
  d(m-.84,.62,4.91,m+.84,2.85,4.94,56);
  film(d,m);
  entrance(d,side);
 }
 d(-1.16,.26,4.48,1.16,3.22,4.8,28);
 d(-3.44,3.22,4.48,3.44,4.96,4.8,28);
 d(-3.44,7.31,4.48,3.44,8.4,4.8,28);
 for(let j=0;j<=8;j++){
  const a=-3.44+j*.86;
  d(a-.055,4.96,4.48,a+.055,7.31,4.8,55);
  if(j<8)d(a+.055,4.96,4.66,a+.805,7.31,4.7,47);
 }
 d(-7.63,8.4,-5.2,7.63,8.63,4.96,5);
 d(-7.6,8.63,-5.16,7.6,8.72,4.93,43);
 for(let i=0;i<3;i++){
  const w=5.97-i*1.04;
  d(-w,8.72+i*.47,4.44,w,9.19+i*.47,4.9,28);
  d(-w,9.09+i*.47,4.9,w,9.19+i*.47,4.99,55);
 }
 // Radiating vertical flutes surrounding the raised neon lettering.
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const a=(3.78+j*.5375)*side;
  d(a-.135,4.54,4.8,a+.135,8.34-j*.43,5.02,28);
  d(a-.05,4.75,5.02,a+.05,8.16-j*.43,5.085,52);
 }
 d(-3.55,7.44,4.8,3.55,8.97,5.1,56);
 // Red glass faces on deep, folded metal channels. Their cabinets
 // and the gilded frame remain separate from the apertures below.
 for(const y of [7.49,8.88])d(-3.455,y,5.1,3.455,y+.025,5.1375,55);
 const name=raised(d,'LYRIC',0,7.625,5.1,1.15,.342);
 for(const g of name)for(const a of g.stock){a[3]+=5;a[6]=52;a[8]=.116;}
 signs.push(...name);
 // The shell carries the cantilever. A prop is forbidden to support
 // an awning, so even a pinhole in the old sign shed the whole canopy.
 mountTitle(s,put('Lyric Theatre','wall','prop'),1,signs);
 // The canopy can be knocked down independently of the auditorium.
 d(-6.31,3.28,4.8,6.31,3.49,7.02,29);
 d(-6.31,3.49,4.8,6.31,4.34,7.02,55);
 // A slip-in face for each of the six lamp boxes. The two end
 // pieces stop at the case. Alternate explicit and default full
 // gauge so the batcher keeps physical joints without wear tags.
 const joints=[-6.175,-4.2,-2.1,0,2.1,4.2,6.175];
 for(let j=0;j<6;j++){
  const sheet=d(joints[j],3.59,7.02,joints[j+1],4.24,7.08,50);
  if(j&1)sheet[8]=1;
 }
 const feature=raised(d,'AFTERSHOCK',0,3.6625,7.08,.5,.114);
 for(const g of feature)for(const a of g.stock){a[6]=56;a[8]=.161;}
 // Slide rails above and below the changeable black letters.
 for(const y of [3.6125,4.1875])d(-6.16,y,7.08,6.16,y+.025,7.1175,54);
 const bulbs=[];
 for(const y of [3.32,4.31]){
  d(-6.36,y,6.99,6.36,y+.07,7.11,52);
  for(let j=0;j<36;j++){
   const u=-6.14+.35*j;
   const a=d(u-.049,y-.009,7.11,u+.049,y+.079,7.2,18);
   bulbs.push({stock:[a],x:a[0]/80,y:(a[1]+a[4])/160,z:(a[2]+a[5])/160,
    m:18,opal:true,r:.046875,h:(a[3]-a[0])/80,lean:0,horizontal:true});
  }
 }
 for(let i=0;i<6;i++)d(-5.81+i*2.1,3.22,5.15,-4.68+i*2.1,3.28,6.64,50);
 mountTitle(s,put('Lyric marquee','awning'),1,feature,bulbs);
 // Ticket kiosk between the doorways.
 d(-1.08,0,4.8,1.08,1.01,5.94,40);
 d(-1.19,1.01,4.8,1.19,1.11,6.18,55);
 for(const side of [-1,1]){
  const u=side*1.015;
  d(u-.038,1.11,4.8,u+.038,2.64,5.94,10)[10]=6;
  d(u-.071,1.11,5.94,u+.071,2.64,6.04,55);
 }
 d(-.94,1.45,5.955,.94,2.64,6.005,10)[10]=5;
 d(-1.18,2.64,4.8,1.18,2.94,6.11,29);
 const tickets=raised(d,'TICKETS',0,2.6875,6.11,.2,.205,true);
 for(const side of [-1,1]){
  const x=side*.911;
  for(const y of [2.74,2.8])d(x-.135,y,6.11,x+.135,y+.025,6.1475,55);
  d(x-.015,1.11,5.93,x+.015,2.64,5.955,55);
 }
 // Pass-through tray in the open slot, a ticket dispenser behind
 // the glass and a speaking grille in a bronze bezel.
 d(-.34,1.11,5.735,.34,1.135,6.145,54);
 for(const x of [-.35,.325])d(x,1.11,5.735,x+.025,1.17,6.145,55);
 d(.425,1.11,5.46,.805,1.35,5.85,29);
 d(.45,1.35,5.48,.78,1.407,5.82,56);
 for(let i=0;i<4;i++)d(.46+i*.075,1.407,5.725,.51+i*.075,1.43,5.794,41);
 d(.55,1.407,5.65,.693,1.545,5.685,39);
 // The board, cards and counter lamp sit inside the case. The paper
 // and the shade use their sheet gauges, even on a detached remnant.
 d(-.956,1.11,4.8,.956,2.64,4.8375,40);
 for(const x of [-.9375,-.2625,.65,.9])d(x,1.11,4.8375,x+.0375,2.64,4.875,8);
 const trim=(...args)=>{d(...args)[8]=.081;};
 const paper=(...args)=>{d(...args)[8]=.039;};
 // Two colour-coded ticket rolls share a brass cutter bar. Leave
 // the last three joined stubs hanging from the dispensing slot.
 trim(.45,1.2375,5.85,.775,1.325,5.8625,55);
 trim(.475,1.2625,5.8625,.75,1.3,5.875,56);
 for(const x of [.4875,.625]){
  const count=x<.6?3:1;
  for(let i=0;i<count;i++){
   const y=1.2875-i*.05;
   paper(x,y-.05,5.875,x+.1,y,5.8875,i===1?39:57);
   paper(x+.0125,y-.0375,5.8875,x+.025,y,5.9,x<.6?32:33);
   paper(x+.05,y-.025,5.8875,x+.0875,y-.0125,5.9,63);
  }
 }
 trim(-.85,1.8,4.8375,-.375,2.42,4.875,55);
 d(-.825,1.825,4.875,-.4,2.395,4.9,56)[8]=.087;
 for(let j=0;j<3;j++){
  const y=1.8875+j*.1375;
  paper(-.786,y,4.9,-.6+.03125*(j%2),y+.061,4.9125,57);
  paper(-.527,y,4.9,-.443,y+.065,4.9125,39);
  trim(-.8125,y-.025,4.9,-.4125,y-.0125,4.9375,55);
 }
 paper(-.781,2.2875,4.9,-.436,2.349,4.9125,63);
 trim(-.18,2.2625,4.8375,.59,2.3,4.8875,55);
 for(const [x,y,m] of [[-.15,1.9875,57],[.089,1.8,39],[.374,2.061,57]]){
  paper(x,y,4.85,x+.178,2.2625,4.8625,m);
  trim(x+.059,2.211,4.8625,x+.114,2.2625,4.897,54);
  paper(x+.0125,2.175,4.8625,x+.1625,2.2,4.875,m===39?32:33);
  for(let k=0;k<3;k++){
   const line=2.1375-k*.0375;
   if(line>y+.0125)paper(x+.025,line,4.8625,x+((k===2||k===1&&m===39)?.1:.15),line+.0125,4.875,46);
  }
 }
 // Hinged green banker's lamp and a pair of programme stacks.
 trim(-.8,1.11,5.31,-.519,1.15,5.58,55);
 trim(-.682,1.15,5.419,-.636,1.61,5.463,55);
 trim(-.681,1.59,5.463,-.637,1.627,5.606,55);
 trim(-.825,1.53,5.55,-.493,1.59,5.657,35);
 trim(-.8625,1.475,5.52,-.456,1.53,5.69,35);
 trim(-.82,1.445,5.549,-.494,1.475,5.66,18);
 paper(-.73,1.11,5.654,-.401,1.161,5.913,57);
 paper(-.704,1.161,5.677,-.395,1.175,5.889,38);
 paper(-.742,1.175,5.67,-.447,1.2,5.879,39);
 for(const x of [-.97,-.9,-.83,.83,.9,.97])d(x-.015,.12,5.94,x+.015,.91,5.9775,55);
 for(const y of [.065,.895])d(-1.08,y,5.94,1.08,y+.043,5.99,55);
 const brass=[];
 showtime(d,tickets,brass);
 // The cashier's capped paper cup sits just behind the tray. The
 // sleeve, snap lid and straw remain separate if it gets knocked off.
 for(const [b,t,r,m,gauge] of [
  [1.1125,1.15,.0375,57,.066],[1.15,1.225,.05,32,.009],
  [1.225,1.25,.05,57,.063],[1.25,1.2625,.05625,41,.032],
  [1.2625,1.35,.00625,41,.056],
 ]){
  const a=d(-.275-r,b,5.65-r,-.275+r,t,5.65+r,m);a[8]=gauge;
  brass.push({stock:[a],x:(a[0]+a[3])/160,y:a[1]/80,z:(a[2]+a[5])/160,
   m,r,h:(a[4]-a[1])/80,lean:0,horizontal:false,sides:12});
 }
 for(const [b,f,r,m] of [[6.005,6.0425,.183,55],[6.0425,6.055,.141,29]]){
  const rows=[];
  for(let j=-6;j<6;j++){
   const w=r*Math.sqrt(1-((j+.5)/6)**2);
   rows.push(d(-w,1.825+r*j/6,b,w,1.825+r*(j+1)/6,f,m));
  }
  const a=rows[0];
  brass.push({stock:rows,x:a[0]/80,y:1.975,z:44,
   m,r,h:(a[3]-a[0])/80,lean:0,horizontal:true,sides:20});
 }
 for(let i=-3;i<=3;i++){
  const r=.119-i*i*.005;
  d(-r,1.825+i*.028,6.055,r,1.8375+i*.028,6.0675,55);
 }
 mountTitle(s,put('Box office'),1,tickets,brass);
 // The stage is two normal steps high. The screen, graduated folds of
 // the curtain and the brass footlights fracture with the proscenium.
 d(-5.53,0,-4.8,5.53,.4,-3.11,40);
 d(-5.53,0,-3.11,5.53,.2,-2.85,8);
 d(-5.39,.4,-4.8,5.39,7.53,-4.6,56);
 d(-4.32,1.47,-4.6,4.32,6.68,-4.53,57);
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const a=side*(4.425+j*.175);
  d(a-.0875,.4,-4.6,a+.0875,7.51,-4.35+(j%2)*.17,38);
 }
 for(let i=0;i<11;i++)d(-4.1+i*.8,.4,-3.37,-3.9+i*.8,.52,-3.19,18);
 put('Screen and curtains');
 // Two clear aisles leading from the lobby. Bolt each bank to its
 // own grounded rail so a single hit cannot pull up every seat.
 for(const v of [-1.48,-.21,1.06])for(const u of [-4.03,0,4.03]){
  const backs=[];
  d(u-1.21,0,v-.107,u+1.21,.17,v+.107,29);
  for(let i=-1;i<=1;i++){
   const a=u+i*.82;
   d(a-.087,.17,v-.07,a+.087,.4,v+.07,29);
   d(a-.368,.4,v-.3,a+.368,.56,v+.27,38);
   const back=d(a-.368,.4,v+.27,a+.368,1.16,v+.42,38);
   backs.push({stock:[back],seat:true,m:38,x:back[0]/80,y:back[1]/80,z:(back[2]+back[5])/160,
    depth:(back[3]-back[0])/80,h:(back[4]-back[1])/80,r:(back[5]-back[2])/160});
   d(a-.394,.51,v-.22,a-.33,.75,v+.28,40);
  }
  mountTitle(s,put('Velvet seats'),1,[],backs);
 }
 // A straight stair to the projection gallery. Each tread rises 20 cm.
 for(let i=0;i<17;i++){
  const v=-2.75+i*.3;
  d(-7.2,0,v,-5.81,.2*(i+1),v+.3,40);
  d(-7.2,.2*(i+1),v,-5.81,.2*(i+1)+.013,v+.054,55);
 }
 d(-7.2,3.21,2.35,7.2,3.41,4.48,5);
 for(const x of [-2.025,2.025])d(x-.345,3.182,3.23,x+.345,3.21,3.61,18);
 for(const u of [-6.95,-3.55,3.55,6.95])d(u-.122,0,2.58,u+.122,3.21,2.824,29);
 for(let i=0;i<18;i++)d(-5.62+i*.742,3.41,2.35,-5.56+i*.742,4.38,2.43,29);
 d(-5.62,4.38,2.33,7.2,4.47,2.46,55);
 d(-.46,3.41,2.78,.46,4.41,3.51,29);
 d(-.28,4.41,2.68,.28,4.99,3.55,56);
 d(-.124,4.51,2.42,.124,4.76,2.68,54);
 d(-.1,4.54,2.38,.1,4.73,2.42,50);
 for(const v of [2.95,3.42])d(-.1,4.99,v-.18,.1,5.35,v+.18,29);
 vestibule(d);
 put('Projection gallery');
}
// Two narrower storefronts face the same avenue across the alley. They
// share a roofline but each shop has a separate shell and fittings.
function club(s,z,arcade){
 const {d,put}=shop(s,z);
 const title=arcade?'ARCADE':'CLUB',tone=arcade?33:35,light=arcade?53:52;
 d(-2.35,0,-4.52,2.35,4.6,-4.29,7);
 for(const side of [-1,1]){
  const x=2.24*side;
  d(x-.11,0,-4.29,x+.11,4.6,4.76,arcade?25:26);
  const l=side>0?.86:-2.13,r=side>0?2.13:-.86;
  d(l,0,4.56,r,.59,4.76,43);
  d(l,.59,4.56,r,.7,4.85,55);
  d(l,.7,4.66,r,2.92,4.697,10);
  d(l,.7,4.63,l+.061,2.92,4.76,29);
  d(r-.061,.7,4.63,r,2.92,4.76,29);
  d(l,2.47,4.6,r,2.54,4.76,29);
  d(x-.07,.38,4.76,x+.07,4.31,4.82,light);
 }
 d(-2.13,2.92,4.56,2.13,4.6,4.76,28);
 d(-2.39,2.95,4.76,2.39,3.08,5.84,tone);
 d(-2.18,3.21,4.76,2.18,4.29,4.96,56);
 const lamps=sign(d,title,0,3.37,4.96,.109,light);
 d(-2.43,4.6,-4.59,2.43,4.78,4.82,43);
 d(-2.42,4.78,4.43,2.42,5.04,4.79,28);
 for(let i=0;i<4;i++)d(-1.8,4.51,-3.6+i*2,1.8,4.6,-3.5+i*2,18);
 hang(s,put(title),1,lamps);
 if(arcade){
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const a=side*1.655,v=-3.15+i*1.81;
   const part=(l,b,k,r,t,f,m)=>d(a+(side>0?l:-r),b,v+k,a+(side>0?r:-l),t,v+f,m);
   part(-.47,0,-.48,.47,.11,.48,29);
   part(-.35,.11,-.46,.47,.98,.46,56);
   part(-.53,.98,-.46,.47,1.09,.46,i%2?32:33);
   part(-.16,1.09,-.46,.47,1.95,.46,56);
   part(-.2,1.24,-.34,-.16,1.78,.34,47);
   part(-.2125,1.28,-.29,-.2,1.34,.24,light);
   part(-.42,1.95,-.46,.47,2.14,.46,i%2?52:50);
   part(-.4,1.09,-.18,-.35,1.24,-.13,11);
   part(-.43,1.24,-.21,-.32,1.31,-.1,32);
   put('Arcade cabinet');
  }
 }else{
  d(-2.13,0,-3.87,-1.77,2.95,2.52,40);
  for(let i=0;i<3;i++){
   const y=1.23+i*.51;
   d(-1.77,y,-3.87,-1.49,y+.072,2.52,9);
   for(let j=0;j<14;j++){
    const v=-3.65+j*.44;
    d(-1.69,y+.072,v,-1.54,y+.312,v+.13,(i+j)%3===0?35:30);
    d(-1.64,y+.312,v+.04,-1.59,y+.411,v+.09,55);
   }
  }
  put('Back bar');
  d(-.86,0,-3.37,-.39,1.06,2.23,40);
  d(-.97,1.06,-3.47,-.23,1.17,2.33,28);
  d(-.39,.12,-3.27,-.31,.16,2.14,55);
  for(let j=0;j<5;j++){
   const v=-2.98+j*1.19;
   d(-.39,.12,v,.23,.16,v+.075,55);
   d(.127,0,v-.04,.237,.73,v+.114,29);
   d(-.03,.73,v-.2,.39,.86,v+.28,38);
  }
  put('Club counter');
 }
}
export function lyric(s){
 theatre(s);
 club(s,55.32,true);
 club(s,60.4,false);
}
