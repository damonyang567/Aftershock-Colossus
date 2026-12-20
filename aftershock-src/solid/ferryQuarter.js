import {notice} from './wayfinding.js';
// A through route from the avenue to the ferry landing. Each building is
// a hollow cuttable shell. Interior furnishings have their own contacts.
import {pen,stock,gauges,bench,cylinder} from './kit.js';
import {raised} from './signmaker.js';
import {tube,hose} from './tubework.js';
import {mountDial,mountTitle} from './clockwork.js';

function close(s,d,tag){
 const runs=stock(gauges(d.take(),'prop'));
 const part=s.add('prop',runs,null,0,{tag});
 // The masonry carries these display sheets directly, without a
 // separate sash object. They can still burst out of the stonework.
 if(runs.some(a=>a[6]===10))part.glazed=true;
 return part;
}

// West-facing clock with a cast bezel, enamel dial, hour studs and hands.
// The lettering and hands stand proud of their backing by whole grid cells.
function clock(d){
 const y=10.1;
 for(let j=-14;j<=14;j++){
  const t=j*.1,a=Math.sqrt(1.46*1.46-t*t);
  d(-a,y+t-.05,4.8,a,y+t+.05,4.94,55);
  if(Math.abs(t)<1.28){
   const r=Math.sqrt(1.28*1.28-t*t);
   d(-r,y+t-.05,4.94,r,y+t+.05,4.98,18);
  }
 }
 for(let j=0;j<12;j++){
  const a=Math.PI*j/6,x=1.1*Math.sin(a),v=y+1.1*Math.cos(a);
  const u=j%3?.038:.074;
  d(x-u,v-.071,4.98,x+u,v+.071,5.038,29);
 }
 d(-.065,y-.146,4.98,.065,y+.965,5.048,29);
 d(-.15,y-.06,4.98,.775,y+.06,5.048,29);
 d(-.104,y-.105,5.048,.104,y+.105,5.107,55);
}

function ferry(s){
 const d=pen(56.7,.15,15.45,3),tubes=[];
 for(const v of [-4.55,4.55]){
  // Two full-height portals share a luminous transom. Waiting rooms
  // have a lower sill than the ticket offices on the service side.
  for(const u of [-7.65,-2.64,2.64,7.65]){
   d(u-.24,0,v-.24,u+.24,6.32,v+.24,51);
   d(u-.31,0,v-.32,u+.31,.76,v+.32,20);
   d(u-.32,5.69,v-.31,u+.32,6.14,v+.31,28);
  }
  for(const u of [-5.14,5.14]){
   d(u-2.27,0,v-.16,u+2.27,.83,v+.16,25);
   d(u-2.27,.83,v-.22,u+2.27,.98,v+.22,28);
   for(let j=-1;j<=1;j++){
    const x=u+j*1.5;
    d(x-.72,.98,v-.025,x+.72,5.72,v+.025,10);
    d(x-.75,.98,v-.082,x-.71,5.72,v+.082,35);
    d(x+.71,.98,v-.082,x+.75,5.72,v+.082,35);
   }
   for(const h of [3.26,4.84])d(u-2.25,h,v-.105,u+2.25,h+.106,v+.105,55);
  }
  d(-7.89,5.72,v-.21,7.89,6.42,v+.21,25);
  d(-2.4,3.12,v-.22,2.4,3.38,v+.22,55);
  for(let j=-2;j<=2;j++){
   const u=j*.96;
   d(u-.48,3.38,v-.087,u-.411,5.72,v+.087,35);
   d(u-.411,3.38,v-.025,u+.48,5.72,v+.025,10);
  }
 }
 for(const u of [-7.67,7.67]){
  d(u-.17,0,-4.55,u+.17,1.21,4.55,25);
  d(u-.2,4.9,-4.55,u+.2,6.42,4.55,25);
  for(let j=-2;j<=2;j++){
   const v=j*1.72;
   d(u-.16,1.21,v-.86,u+.16,4.9,v-.71,28);
   d(u-.025,1.21,v-.71,u+.025,4.9,v+.86,10);
  }
 }
 concourse(d,tubes);
 d(-7.97,6.32,-4.91,7.97,6.57,4.94,6);
 d(-8.04,6.57,-4.96,8.04,6.69,5.01,35);
 for(const side of [-1,1]){
  const u=side*5.22;
  d(u-2.56,6.69,-4.72,u+2.56,7.03,4.74,28);
  d(u-2.66,7.03,-4.8,u+2.66,7.14,4.82,35);
  for(const v of [-3,0,3])d(u-1.98,6.12,v-.08,u+1.98,6.32,v+.08,50);
 }
 // A copper-capped lantern rises directly above the main arch.
 for(const side of [-1,1]){
  const u=side*2.24;
  d(u-.16,6.69,.42,u+.16,12.28,4.8,25);
  for(let k=0;k<3;k++){
   const x=side*(1.73+k*.232);
   d(x-.073,6.69,4.8,x+.073,11.72-k*.29,5.06,28);
  }
 }
 for(const z of [.54,4.68])d(-2.08,6.69,z-.12,2.08,12.28,z+.12,28);
 d(-2.57,12.28,.21,2.57,12.54,5,51);
 for(let i=0;i<6;i++){
  const a=2.53-.328*i,y=12.54+.244*i;
  d(-a,y,2.6-a*.93,a,y+.244,2.6+a*.93,35);
 }
 cylinder(d,0,14.004,2.6,.16,1.81,55,8);
 cylinder(d,0,15.814,2.6,.205,.32,18,8);
 clock(d);
 d(-3.37,3.16,4.77,3.37,3.34,6.57,35);
 d(-3.37,3.34,6.35,3.37,4.3,6.57,33);
 const legend=raised(d,'EAST FERRY',0,3.51,6.57,.6,.218,true);
 ferryPorch(d,tubes);
 baggageRoom(d);
 // The two service boards hang from the outside transoms, in front of
 // the meeting rails. A smashed pane cannot leave a floating label.
 for(const side of [-1,1]){
  const u=side*4.725;
  for(const x of [u-.975,u+.975])fitting(d,x-.032,3.14,4.64,x+.032,3.26,4.736,55,.21,6);
  fitting(d,u-1.175,2.575,4.65,u+1.175,3.14,4.738,35,.158);
  for(const y of [2.575,3.102])fitting(d,u-1.194,y,4.738,u+1.194,y+.038,4.762,55,.326,6);
  legend.push(...raised(d,side<0?'TICKETS':'PARCELS',u,2.675,4.738,.35,.121));
 }
 departureBoard(d,legend);
 mountDial(s,close(s,d,'East Ferry clock hall'),51.9,10.25,15.45,3,true,legend,tubes);
 for(const side of [-1,1]){
  const u=side*5.05;
  for(const z of [-2.48,-.59]){
   // The parcel side trades one of the identical rows of seats
   // for a clear loading aisle and its own movable cart.
   if(side>0&&z< -2){parcelTrolley(s);continue;}
   bench(d,u,0,z,3.17);
   if(side<0&&z< -2){
    // A strapped steamer case on the inner end of the far bench.
    const x=u+.941;
    fitting(d,x-.367,.48,z-.114,x+.367,.934,z+.161,9,.173);
    for(const p of [x-.246,x+.192]){
     fitting(d,p,.48,z+.161,p+.054,.934,z+.176,40,.296);
     fitting(d,p,.934,z-.114,p+.054,.947,z+.176,40,.296);
    }
    for(const p of [x-.133,x+.098])fitting(d,p,.934,z+.019,p+.035,1.016,z+.055,55,.163);
    fitting(d,x-.133,1.016,z+.019,x+.133,1.049,z+.055,40,.415);
   }else if(side>0&&z> -1){
    // A waiting stack of wrapped parcels on the opposite side.
    const x=u-1.0125;
    fitting(d,x-.287,.48,z-.102,x+.287,.768,z+.146,8,.146);
    fitting(d,x-.207,.768,z-.085,x+.161,.911,z+.125,57,.411);
    fitting(d,x-.156,.55,z+.146,x+.026,.65,z+.159,57,.211);
   }
   close(s,d,'Waiting bench');
  }
  ticketCounter(d,u,side);
  d(u-1.79,0,2.01,u+1.79,1.04,2.66,40);
  d(u-1.84,1.04,1.93,u+1.84,1.14,2.77,28);
  for(const offset of [-1.73,0,1.73])d(u+offset-.051,1.14,2.33,u+offset+.051,2.76,2.44,55);
  d(u-1.73,1.38,2.35,u+1.73,2.52,2.388,10);
  d(u-1.85,2.52,2.25,u+1.85,2.76,2.53,35);
  const office=close(s,d,'Ticket office');
  if(side<0)notice(s,office,a=>{
   if(a[2]<801||a[5]>855||a[1]<112||a[4]>175)return 0;
   return a[0]===4324&&a[6]===57?19:a[0]===4323&&a[3]===4324?-19:0;
  });
 }
}

// Roof ironwork belongs to the shell. Each duct bears directly on
// the slate and the cast downpipe clears both ends of the sign box.
function shopServices(d,brick,h){
 const copper=brick===7,loft=brick===25;
 const sheet=fitting.bind(null,d);
 if(copper){
  // Recessed exhaust throat. The zinc blades span between the jambs;
  // the outer drip projects beyond the vent face.
  for(const side of [-1,1])d(side*1.15-.25,h,4.54,side*1.15+.25,h+1.13,4.7,brick);
  d(-.9,h,4.54,.9,h+.19,4.7,brick);
  d(-.9,h+.97,4.54,.9,h+1.13,4.7,brick);
  sheet(-.9,h+.19,4.54,.9,h+.97,4.59,29,.066);
  for(const side of [-1,1])sheet(side*.855-.045,h+.19,4.59,side*.855+.045,h+.97,4.79,30);
  for(let i=0;i<5;i++){
   const y=h+.242+i*.142;
   sheet(-.81,y,4.59,.81,y+.051,4.8,36,.052);
  }
  sheet(-.99,h+.97,4.7,.99,h+1.032,4.91,11);
 }else if(loft){
  // Battened loft shutter, hung from the right-hand return.
  d(-1.4,h,4.54,1.4,h+1.13,4.7,brick);
  for(let i=0;i<5;i++){
   const x=-.26+i*.24;
   sheet(x,h+.184,4.7,x+.223,h+.946,4.78,i===1?9:8,.36);
  }
  for(const y of [h+.279,h+.761]){
   sheet(-.255,y,4.78,.965,y+.083,4.839,29);
   sheet(.965,y-.04,4.7,1.087,y+.126,4.839,30);
  }
  sheet(-.354,h+.946,4.7,1.105,h+1.013,4.893,36);
 }else{
  // Reclaimed commons under the retained steel lintel. The sealed
  // opening is recessed behind the original clinker face.
  d(-1.4,h,4.54,-.976,h+1.13,4.7,brick);
  d(.424,h,4.54,1.4,h+1.13,4.7,brick);
  d(-.976,h,4.54,.424,h+.168,4.7,brick);
  d(-.976,h+.951,4.54,.424,h+1.13,4.7,brick);
  d(-.976,h+.168,4.54,.424,h+.951,4.646,7);
  sheet(-1.127,h+.951,4.7,.558,h+1.04,4.836,30);
  d(-1.015,h+.089,4.7,.455,h+.168,4.815,20);
 }

 // Service lights on steel stand-offs over the old sign, fed by
 // conduit from one side. Porcelain reflectors need no new lights.
 if(copper){
  for(const u of [-2.18,2.18]){
   sheet(u-.109,5.01,4.68,u+.109,5.28,4.76,30);
   sheet(u-.033,5.113,4.76,u+.033,5.18,5.278,29);
   sheet(u-.094,5.01,5.124,u+.094,5.113,5.31,11);
   sheet(u-.24,4.935,5,u+.24,5.01,5.43,35,.045);
   sheet(u-.17,4.907,5.05,u+.17,4.935,5.38,34);
  }
  sheet(-2.071,5.108,4.68,2.071,5.161,4.731,29);
  sheet(-2.209,5.28,4.68,-2.151,h,4.731,29);
 }else{
  // A slip-on zinc skirt on the sail loft; a replacement section of
  // dark flashing on the older rigging shed.
  for(const side of [-1,1]){
   const a=side*2.68;
   const left=loft&&side<0?-3.742:a-1.28,right=!loft&&side>0?3.742:a+1.28;
   sheet(left,h-.083,4.92,right,h+.15,4.994,loft?36:side<0?11:30,.039);
   for(const dx of [-.89,.43])sheet(a+dx,h-.083,4.994,a+dx+.061,h+.15,5.032,loft?11:36);
  }
 }
 // A brazing flue, paired drying vents and an old forge stack have
 // different heights, widths and rain caps. The throat sits behind
 // the lip of the cowl, with the joint picked out in oxidised steel.
 function flue(x,v,r,top,m){
  const course=(b,t,w,metal)=>sheet(x-w,h+b,v-w,x+w,h+t,v+w,metal,.033);
  course(.15,.285,r+.125,11);
  course(.285,top-.26,r,m);
  course(top-.26,top-.195,r+.045,30);
  course(top-.195,top-.079,r-.032,29);
  course(top-.079,top,r+.115,36);
 }
 if(copper)flue(-2.63,4.13,.294,1.57,36);
 else if(loft){
  flue(2.29,3.74,.19,1.19,36);
  flue(3.055,3.74,.19,1.19,36);
 }else flue(-2.72,3.46,.255,1.99,30);

 // One rainwater head on the outer pier feeds the socketed leader.
 const x=loft?-3.885:3.885;
 sheet(x-.081,0,4.94,x+.081,.48,5.089,29,.136);
 sheet(x-.065,.48,4.87,x+.065,h-.265,5,29,.119);
 for(const y of [.48,1.89,3.89])sheet(x-.086,y,5,x+.086,y+.087,5.04,loft?36:30);
 sheet(x-.12,h-.265,4.87,x+.12,h-.086,5.113,11);
 sheet(x-.143,h-.086,4.87,x+.143,h,5.14,36);
 // Meter and fuse box share the existing armored conduit.
 sheet(-2.49,1.945,4.683,-2.104,2.415,4.814,loft?35:11);
 sheet(-2.435,2.064,4.814,-2.171,2.336,4.86,34);
 sheet(-2.395,2.18,4.86,-2.212,2.252,4.887,56);
 sheet(-2.53,2.415,4.683,-2.076,2.47,4.926,36);
}

function workshop(s,z,sign,brick,enamel,height){
 const d=pen(56.72,.15,z,3),tubes=[];
 // Butt the wall, stone return and plinth at the corner. Avoid carving
 // both walls and the granite into slivers at every crossing.
 for(const u of [-3.68,3.68]){
  d(u-.14,0,-4.63,u+.14,height,4.51,brick);
  d(u-.21,.48,4.51,u+.21,height,4.87,brick===25?51:28);
  d(u-.31,0,4.51,u+.31,.48,4.94,20);
 }
 for(const v of [-4.51,4.51]){
  const end=v>0?3.47:3.54;
  d(-end,0,v-.12,-1.96,3.39,v+.12,brick);
  d(1.32,0,v-.12,end,.87,v+.12,brick);
  d(1.32,.87,v-.19,end,1,v+.19,28);
  // Stop each sheet at the steel. Letting the whole plate cross the
  // stone return split it in depth and reflected the street twice.
  const pitch=(end-1.39)/3;
  for(let k=0;k<=3;k++){
   const x=1.32+k*pitch;
   d(x,1,v-.068,x+.07,3.39,v+.068,11);
   if(k<3)d(x+.07,1,v-.025,x+pitch,3.39,v+.025,10);
  }
  // Keep the original front lintel courses above the roller door.
  if(v>0){
   d(-end,3.39,4.63,end,height,4.68,brick);
   d(-3.54,3.39,4.34,3.54,height,4.51,brick);
   d(-end,3.39,4.51,end,height,4.63,brick);
  }else d(-end,3.39,v-.17,end,height,v+.17,brick);
 }
 loadingDoor(d,brick,height);
 shopWindow(d,brick);
 if(brick===7){copperRack(d,tubes);pipeBench(d,tubes);}
 d(-3.57,3.48,4.68,3.57,4.38,4.9,enamel);
 const legend=raised(d,sign,0,3.67,4.9,.525,.196);
 d(-3.8,4.4,4.68,3.8,4.49,5.02,brick===7?55:brick===25?24:30);
 d(-3.8,3.34,4.68,3.8,3.45,5.48,enamel);
 for(const side of [-1,1]){
  const u=1.87*side;
  d(u-1.79,3.27,5.19,u+1.79,3.34,5.34,18);
  const x=side*2.68;
  d(x-1.28,height,-4.86,x+1.28,height+.15,4.92,43);
  d(side*1.46-.06,height+.15,-4.7,side*1.46+.06,height+1.13,4.7,47);
  // One continuous exterior glazing cap. Its inside edge meets the
  // pane instead of running another narrow post through the glass.
  for(const v of [-4.62,-2.31,0,2.31,4.62])d(side*1.54-.02,height+.15,v-.056,side*1.54+.02,height+1.13,v+.056,11);
 }
 d(-1.4,height,-4.7,1.4,height+1.13,-4.54,brick);
 shopServices(d,brick,height);
 d(-1.64,height+1.13,-4.85,1.64,height+1.27,4.82,36);
 mountTitle(s,close(s,d,sign),3,legend,tubes);
 // Independent bench, vice and stock. Leave the loading bay open.
 for(const x of [1.59,3.19])for(const v of [-2.68,1.47])d(x-.064,0,v-.064,x+.064,1.03,v+.064,11);
 d(1.39,1.03,-2.88,3.39,1.16,1.67,9);
 d(1.48,1.16,1.18,1.98,1.38,1.56,30);
 for(const u of [1.48,1.88])d(u,1.38,1.11,u+.1,1.56,1.6,11);
 if(brick===7){
  drillPress(d);
  // Vice screw, feed lever, red hand grip and a battered stock box.
  fitting(d,1.674,1.235,1.56,1.774,1.336,1.772,54);
  fitting(d,1.699,1.186,1.772,1.749,1.51,1.822,11);
  fitting(d,1.66,1.51,1.744,1.79,1.578,1.843,40);
  fitting(d,1.336,2.247,.666,1.548,2.311,.749,54);
  fitting(d,1.319,1.865,.68,1.381,2.275,.742,11);
  fitting(d,1.3,1.801,.661,1.4,1.968,.762,32);
  fitting(d,2.32,1.16,-1.261,3.106,1.421,-.742,35,.184);
  fitting(d,2.285,1.421,-1.297,3.142,1.482,-.706,11,.129);
  for(const x of [2.48,2.893])fitting(d,x,1.356,-.742,x+.086,1.421,-.69,55);
  for(const [x,w,z] of [[1.612,.814,-2.435],[2.062,.776,-2.178],[2.426,.519,-1.885]]){
   fitting(d,x,1.16,z,x+w,1.234,z+.171,24,.125);
  }
 }else for(let k=0;k<5;k++)d(2.2,1.16,-2.42+k*.42,3.27,1.29,-2.09+k*.42,k%2?9:8);
 close(s,d,'Bench and vice');
}
export function ferryQuarter(s){
 ferry(s);
 workshop(s,40.3,'SAIL LOFT',25,35,4.82);
 workshop(s,48.56,'COPPER WORKS',7,33,5.86);
 workshop(s,56.82,'RIGGING',26,32,5.21);
}

// The shallow metalwork uses its sheet or tube weight when cut loose.
// Coordinates are in the building's own frame. Positive Z faces the street.
function fitting(d,x,y,z,X,Y,Z,material,gauge=.073,finish=0){
 const q=d(x,y,z,X,Y,Z,material);
 q[8]=gauge;
 if(finish)q[10]=finish;
}
// The sign box returns to the wall at both ends. A weather cap, two
// narrow brass rules and swept corner braces frame the raised lettering.
function ferryPorch(d,tubes){
 const metal=(l,b,k,r,t,f,m=55,g=.14)=>fitting(d,l,b,k,r,t,f,m,g,m===55?6:0);
 metal(-3.425,4.3,4.9,3.425,4.3625,6.65,35,.057);
 metal(-3.425,4.2625,6.57,3.425,4.3,6.6375);
 metal(-3.4125,3.15,6.57,3.4125,3.2375,6.6375);
 for(const h of [3.4,4.1875])metal(-3.3,h,6.57,3.3,h+.025,6.6);
 metal(-3.3625,3.025,6.025,3.3625,3.1625,6.25,35,.08);
 metal(-3.3625,3.025,6.25,3.3625,3.0625,6.3);
 for(const side of [-1,1]){
  const trim=(a,y,z,b,Y,Z,m,g)=>side<0?metal(-b,y,z,-a,Y,Z,m,g):metal(a,y,z,b,Y,Z,m,g);
  trim(3.2375,3.3375,4.9125,3.3625,4.3,6.35,33,.065);
  trim(3.3625,3.15,4.8875,3.4125,3.2375,6.57);
  trim(3.3625,4.2625,4.9125,3.4125,4.3,6.57);
  trim(3.2625,3.425,6.57,3.3,4.1875,6.6);
  for(let i=-1;i<=1;i++)trim(2.775+Math.abs(i)*.1,3.7875+i*.1,6.57,3.1375,3.825+i*.1,6.6125);
  const x=side*2.825;
  d(x-.1625,0,5.975,x+.1625,.425,6.3,20);
  metal(x-.15,.425,5.9875,x+.15,.525,6.2875,29);
  metal(x-.1125,.525,6.025,x+.1125,.6,6.25);
  tube(d,tubes,x,.6,6.1375,.0875,2.1375,0,false,35);
  metal(x-.1125,2.7375,6.025,x+.1125,2.825,6.25);
  metal(x-.15,2.825,5.9875,x+.15,2.9375,6.2875,29);
  metal(x-.2125,2.9375,5.9625,x+.2125,3.025,6.3125);
  // The brace socket sits against the shaft, and the upper end seats
  // on the header. Each turned piece can be damaged independently.
  trim(2.575,2.3,6.0625,2.7375,2.4125,6.2125,55,.24);
  tube(d,tubes,side*2.65,2.4125,6.1375,.0375,.6125,-side*.65,false,55);
 }
 // Opal panels suspended in a bronze coffer under the canopy.
 for(const x of [-2.125,0,2.125]){
  metal(x-1.025,3.125,4.9125,x+1.025,3.1625,5.9625,28,.21);
  metal(x-.825,3.075,5.2375,x+.825,3.125,5.6375,29);
  fitting(d,x-.775,3.0375,5.2875,x+.775,3.075,5.5875,18,.061,3);
  for(const u of [x-.475,x+.4375])metal(u,3.0125,5.2625,u+.0375,3.0375,5.6125);
 }
}

// Checked baggage on the waterside wall. A high cornice and luggage
// shelf bear on stiles in front of the glazing. Keep the door to the pier
// open and the walkway behind the benches clear.
function baggageRoom(d){
 const put=(l,b,k,r,t,f,m=40,g=.31)=>fitting(d,l,b,k,r,t,f,m,g,m===55?6:0);
 put(3.025,0,-4.325,7.225,.175,-3.875,29,.083);
 put(3.025,.175,-4.325,7.225,3.1375,-4.2375);
 put(3.025,.175,-4.2375,7.225,.775,-3.975);
 for(const x of [3.025,4.35,5.825,7.15]){
  put(x,.775,-4.2375,x+.075,3.1375,-3.8875);
  put(x,.175,-3.975,x+.075,.775,-3.925,8);
 }
 for(const [x,X] of [[3.1,4.35],[4.425,5.825],[5.9,7.15]]){
  for(const y of [.775,1.6,2.45]){
   put(x,y,-4.2375,X,y+.075,-3.875,8);
   put(x,y+.0375,-3.875,X,y+.075,-3.85,55,.22);
  }
  put(x,2.525,-4.2375,X,3.1375,-4.2,35,.133);
  put(x+.1625,2.8,-4.2,X-.1625,2.85,-4.175,55,.19);
  put(x+.1125,3.05,-4.025,X-.1125,3.1375,-3.9125,18,.054);
 }
 put(2.9875,3.1375,-4.325,7.2625,3.2375,-3.8125);
 put(2.9875,3.1375,-3.8125,7.2625,3.1875,-3.775,55,.18);
 // Unequal valises, canvas straps and paper claim tickets.
 for(const [x,y,w,h,m] of [[3.15,.85,.95,.55,38],[4.55,.85,1.175,.6625,8],
   [6.0125,.85,.5875,.5875,35],[6.675,.85,.3625,.4875,9],[3.2125,1.675,.65,.575,63],
   [4.5375,1.675,.9375,.325,35],[4.6125,2,.75,.275,39],[6.225,1.675,.825,.5,40]]){
  put(x,y,-4.2125,x+w,y+h,-3.9,m,.206);
  for(const u of [.19,.77])put(x+w*u,y,-3.9,x+w*u+.0375,y+h,-3.8875,m===38?40:8,.26);
  put(x+w*.35,y+h*.45,-3.9,x+w*.35+.1125,y+h*.45+.0875,-3.875,57,.21);
  if(w>.75&&h>.4)put(x+w*.33,y+h,-4.075,x+w*.66,y+h+.05,-4,29,.2);
 }
 // A hand-printed steamer advertisement in the east-side window.
 // Each colour is supported by the previous layer of printed stock.
 const ink=(l,b,r,t,m,u=7.5625)=>put(u,b,l,u+.0125,t,r,m,.144);
 put(7.6,1.2125,-2.4125,7.6375,3.8875,-.875,40);
 put(7.5875,1.325,-2.3125,7.6,3.775,-.975,39,.195);
 ink(-2.225,1.45,-1.0625,3.6375,33,7.575);
 ink(-2.225,1.45,-1.0625,2.1625,35);
 for(let j=-4;j<=4;j++){
  const r=.325*Math.sqrt(1-j*j/22);
  ink(-1.575-r,2.9625+j*.0625,-1.575+r,3.025+j*.0625,63);
 }
 ink(-2.125,2.2375,-1.1625,2.4,56);
 ink(-2.05,2.1625,-1.225,2.2375,32);
 ink(-2.0375,2.4,-1.3375,2.5125,39);
 ink(-1.925,2.5125,-1.4125,2.6125,41);
 for(const v of [-1.875,-1.625]){
  ink(v,2.6125,v+.1,2.7,32);ink(v,2.7,v+.1,2.7375,29);
 }
 for(const [v,y,w] of [[-2.1125,1.85,.5],[-1.875,1.975,.7],[-1.7,1.725,.375]])
  ink(v,y,v+w,y+.0375,39,7.55);
 for(const v of [-2.4125,-.95])put(7.5375,1.2125,v,7.6,3.8875,v+.075,55,.14);
 for(const v of [-3.3625,.075,1.7875]){
  // Roller shades stop at different heights above the loading aisle.
  const y=v<0?2.225:v<1?2.6125:3.15;
  put(7.5625,y,v-.75,7.6,4.9,v+.75,46,.129);
  put(7.5125,y-.0875,v-.7625,7.6,y,v+.7625,40,.26);
 }
}
function concourse(d,tubes){
 // A level granite saddle and brass nosings meet both jambs. The
 // glazed leaves stand open against the reveals, clear of the route.
 d(-2.33,0,4.15,2.33,.025,4.91,20);
 for(const z of [4.15,4.861])fitting(d,-2.33,.025,z,2.33,.0375,z+.049,55,.61,6);
 // The brass edges retain a recessed scraper and a pair of worn runners.
 // The brass bridge down the middle leaves the hinge line unobstructed.
 fitting(d,-2.05,0,2.034,2.05,.0125,4.15,29,.193);
 for(const x of [-2.05,-.038,1.974])fitting(d,x,.0125,2.034,x+.076,.025,4.15,55,.337,6);
 for(const x of [-1.974,.038]){
  fitting(d,x,.0125,2.034,x+1.936,.025,3.692,48,.61);
  for(let j=0;j<5;j++){
   const z=3.692+j*.093;
   fitting(d,x,.0125,z,x+1.936,.025,z+.056,37,.596);
  }
 }
 for(const x of [-2.295,1.982])fitting(d,x,.025,4.2,x+.313,.0375,4.861,29,.266);
 for(const side of [-1,1]){
  const x=side*2.29;
  const leaf=(y,z,Y,Z,m,g)=>fitting(d,x-.04,y,z,x+.04,Y,Z,m,g);
  leaf(.074,3.212,2.897,3.304,35);
  leaf(.074,4.407,2.897,4.499,35);
  leaf(.074,3.304,.424,4.407,55,.032);
  leaf(2.762,3.304,2.897,4.407,35);
  d(x-.0125,.424,3.304,x+.0125,2.762,4.407,10);
  fitting(d,x-.0625,1.037,3.23,x+.0625,1.112,4.483,55);
  fitting(d,x-.11,.802,3.217,x+.11,1.352,3.261,55);
  // Two stand-offs leave a finger gap behind the vertical pull.
  const grip=side*2.15;
  for(const y of [.817,1.467]){
   fitting(d,Math.min(x,grip)-.025,y,3.269,Math.max(x,grip)+.025,y+.06,3.344,55,.182,6);
  }
  tube(d,tubes,grip,.877,3.306,.025,.59,0,false,55);
  for(const y of [.303,2.533]){
   fitting(d,Math.min(x,side*2.41),y,4.399,Math.max(x,side*2.41),y+.155,4.508,55);
  }
  // Finish 3 gives each opal fitting its own live feed, including
  // the sconces, pendants and display lights. The opal tube sits
  // outside the masonry, between two bronze castings.
  const a=side*2.64;
  fitting(d,a-.145,1.41,4.79,a+.145,2.762,4.86,29);
  fitting(d,a-.094,1.566,4.86,a+.094,2.589,5.012,18,.064,3);
  for(const y of [1.487,2.589])fitting(d,a-.126,y,4.86,a+.126,y+.079,5.046,55,.073,6);
  for(const y of [1.451,2.668])fitting(d,a-.092,y,4.86,a+.092,y+.036,5.011,35);
  for(const x of [a-.094,a,a+.094])fitting(d,x-.0125,1.566,5.012,x+.0125,2.589,5.038,55,.136,6);
  // The high street blinds stop under the transom and cast real
  // shadows across the waiting room. Only the outer lights are shaded.
  for(const j of [0,1]){
   const u=side*(5.14+j*1.5),low=(side>0?[3.82,3.442]:[4.525,4.07])[j];
   fitting(d,u-.694,low,4.416,u+.694,4.84,4.4625,46,.071,6);
   fitting(d,u-.704,low-.039,4.377,u+.704,low,4.432,40,.356);
  }
  // Long pendant fittings make the depth of the open hall legible.
  const u=side*1.417;
  fitting(d,u-.018,3.077,.84,u+.018,6.32,.877,55,.193);
  fitting(d,u-.209,2.994,.66,u+.209,3.077,1.062,35);
  fitting(d,u-.164,2.716,.705,u+.164,2.994,1.017,18,.046,3);
  fitting(d,u-.174,2.684,.697,u+.174,2.716,1.029,55);
 }
}
function ticketCounter(d,u,side){
 // A staff aisle separates the pay desk from a physical ticket rack.
 // The end return joins them, leaving access from the concourse.
 const end=u+side*1.732;
 fitting(d,end-.046,0,.228,end+.046,2.52,2.01,40,.28);
 fitting(d,u-1.72,0,.228,u+1.72,2.483,.31,35,.113);
 fitting(d,u-1.72,.071,.31,u+1.72,1.074,.624,40,.107);
 for(const y of [1.074,1.567,2.067,2.465])d(u-1.687,y,.31,u+1.687,y+.05,.654,9);
 for(const x of [-1.632,-.522,.657,1.594])d(u+x,1.124,.31,u+x+.038,2.465,.631,40);
 // Unequal stacks of timetables, route wallets and parcel boxes.
 const stock=side<0?[35,57,63,40,33,57,32,8,57]:[57,40,57,35,33,63,9,57,32];
 for(let j=0;j<stock.length;j++){
  const row=Math.floor(j/3),x=u+[-1.542,-.407,.764][j%3],y=[1.124,1.617,2.117][row];
  const h=[.267,.118,.334,.15,.29,.183,.3,.141,.244][side<0?j:8-j];
  fitting(d,x,y,.346,x+.408+.147*((j+row)%3),y+h,.606,stock[j],.257);
  if((j+row)%2===0)d(x+.084,y+.035,.606,x+.259,y+.086,.625,57);
 }
 // Face the glass with a pool of warm light and a lower transaction
 // slot. One booth has closed its metal screen for the afternoon.
 fitting(d,u-1.58,2.462,2.416,u+1.58,2.52,2.516,18,.06,3);
 if(side>0){
  fitting(d,u+.061,1.219,2.4,u+1.665,2.52,2.45,36,.041,5);
  fitting(d,u+.061,1.167,2.39,u+1.665,1.219,2.463,55);
  // Interlocking laths on the closed wicket. Leave the bronze
  // letter slot and returned lip above the waiting packages.
  for(let i=0;i<10;i++){
   const y=1.2875+i*.125;
   fitting(d,u+.1,y,2.45,u+1.625,y+.025,2.475,30,.16);
  }
  fitting(d,u+.3875,1.775,2.475,u+1.325,2.125,2.5125,35,.15);
  fitting(d,u+.475,1.85,2.5125,u+1.2375,2.05,2.5375,55,.2,6);
  fitting(d,u+.5375,1.9125,2.5375,u+1.175,1.9875,2.55,56,.25);
  fitting(d,u+.4875,1.85,2.5375,u+1.225,1.8875,2.625,55,.17,6);
 }
 for(const j of [-1,1]){
  if(side>0&&j>0)continue;
  const p=u+j*.866;
  fitting(d,p-.254,1.14,2.391,p+.254,1.177,2.737,55);
  fitting(d,p-.194,1.177,2.45,p+.194,1.191,2.683,29);
  const k=p+.375;
  fitting(d,k-.163,1.14,1.996,k+.163,1.415,2.315,33,.113);
  fitting(d,k-.128,1.415,2.166,k+.128,1.623,2.246,29);
  fitting(d,k-.097,1.456,2.246,k+.097,1.587,2.257,41);
 }
 if(side>0){
  // The open end of the parcels counter holds two tied packages.
  // They occupy the window ledge, leaving the payout trays clear.
  for(const [a,y,w,h,m] of [[.31,1.14,.638,.271,8],[.393,1.411,.414,.196,63],[1.022,1.14,.391,.387,40]]){
   const x=u+a;
   fitting(d,x,y,2.498,x+w,y+h,2.759,m,.163);
   fitting(d,x+w*.68,y,2.759,x+w*.68+.028,y+h,2.778,39,.258);
   fitting(d,x+.048,y+.065,2.759,x+.209,y+.143,2.771,57,.119);
  }
 }else{
  // A timetable in a freestanding oak frame, on the public side.
  const x=u-.049;
  fitting(d,x-.41,1.14,2.493,x+.41,1.209,2.756,40,.55);
  fitting(d,x-.369,1.209,2.568,x+.369,2.077,2.635,40,.43);
  fitting(d,x-.338,1.244,2.635,x+.338,2.043,2.648,57,.159);
  fitting(d,x-.338,1.92,2.648,x+.338,2.043,2.661,33);
  for(let j=0;j<4;j++){
   const y=1.34+j*.151;
   fitting(d,x-.276,y,2.648,x-.21,y+.068,2.661,[32,35,33,63][j]);
   fitting(d,x-.142,y+.014,2.648,x+.247-.048*(j%3),y+.055,2.661,11);
  }
 }
 const v=u-(side<0?.21:1.493);
 fitting(d,v-.125,1.14,1.963,v+.125,1.181,2.139,55);
 fitting(d,v-.022,1.181,2.027,v+.022,1.746,2.075,55,.22);
 fitting(d,v-.196,1.746,1.94,v+.196,1.827,2.161,18,.073,4);
 fitting(d,v-.242,1.827,1.921,v+.242,1.917,2.189,35);
}

// A lifting shutter, steel guides, recessed threshold and switch box
// share the shop's cuttable shell. A long pendant lights the work aisle.
function loadingDoor(d,brick,height){
 fitting(d,-1.959,2.86,4.42,1.32,3.39,4.59,36,.022,5);
 fitting(d,-1.959,2.78,4.41,1.32,2.86,4.638,29,.062);
 for(const x of [-1.992,1.352])fitting(d,x-.042,0,4.63,x+.042,3.34,4.716,11);
 if(brick===7){
  // Recessed runners carry the shutter wheels. The steel wear strips
  // and the rubber weather seal stop against the two upright guides.
  fitting(d,-1.96,0,4.16,1.32,.0125,4.812,29,.171);
  for(const x of [-1.908,1.126])fitting(d,x,.0125,4.16,x+.142,.025,4.812,11,.26);
  for(const z of [4.16,4.713])fitting(d,-1.766,.0125,z,1.126,.025,z+.099,54,.21,6);
  fitting(d,-1.766,.0125,4.259,1.126,.025,4.713,30,.219);
  for(const x of [-1.156,.197])fitting(d,x,.025,4.259,x+.319,.0375,4.713,36,.139);
  fitting(d,-1.766,.025,4.629,1.126,.0375,4.69,37,.454);
 }else fitting(d,-1.96,0,4.16,1.32,.025,4.812,54,.154);
 fitting(d,-2.323,.287,4.63,-2.281,3.34,4.683,29,.126);
 fitting(d,-2.486,1.241,4.683,-2.127,1.727,4.821,11);
 fitting(d,-2.432,1.31,4.821,-2.18,1.662,4.84,63,.123);
 fitting(d,-2.361,1.398,4.84,-2.255,1.514,4.918,32,.145);
 const y=brick===7?2.554:2.688;
 for(const x of [-1.027,.429])fitting(d,x-.017,y+.129,1.524,x+.017,height+1.13,1.564,11,.112);
 fitting(d,-1.237,y+.038,1.407,.643,y+.129,1.681,brick===7?35:11);
 fitting(d,-1.169,y,1.453,.571,y+.038,1.635,18,.094,3);
 // Keep daylight visible through the service exit.
 fitting(d,-1.96,brick===7?2.27:2.61,-4.572,1.32,3.39,-4.467,36,.026,5);
 fitting(d,-1.96,brick===7?2.196:2.536,-4.599,1.32,brick===7?2.27:2.61,-4.44,11);
}
function shopWindow(d,brick){
 // Extend the sill into the shop. A metal rack bears on it, just
 // behind the glass, with an open gap above the highest shelf.
 d(1.382,.94,3.862,3.463,1,4.32,9);
 for(const x of [1.426,3.372])fitting(d,x,1,3.897,x+.039,2.838,4.272,29,.086);
 for(const h of [1.62,2.231])d(1.465,h,3.87,3.372,h+.045,4.304,9);
 fitting(d,1.465,2.754,4.1,3.372,2.822,4.28,18,.046,3);
 const hem=brick===7?2.871:brick===25?2.368:2.629;
 fitting(d,1.398,hem,4.357,3.468,3.39,4.39,46,.076,6);
 fitting(d,1.398,hem-.04,4.344,3.468,hem,4.39,40,.27);
 // Keep the counter display attached to the same breakable rack.
 const ware=(x,y,X,Y,m,z=3.997,Z=4.22)=>fitting(d,x,y,z,X,Y,Z,m,.046);
 if(brick===7){
  // Kettle with a bail and a stepped spout, saucepan and narrow urn.
  const shell=(...a)=>fitting(d,...a,.038);
  cylinder(shell,1.727,1,4.101,.156,.249,24,3);
  ware(1.544,1.249,1.91,1.287,55);
  for(const x of [1.583,1.827])ware(x,1.287,x+.038,1.453,29,4.074,4.127);
  ware(1.583,1.453,1.865,1.498,40,4.064,4.137);
  ware(1.883,1.116,1.987,1.191,24,4.059,4.14);
  ware(1.948,1.191,2.052,1.275,24,4.059,4.14);
  cylinder(shell,2.338,1,4.101,.172,.177,24,3);
  ware(2.51,1.118,2.825,1.169,29,4.06,4.133);
  cylinder(shell,3.064,1,4.101,.144,.331,24,3);
  ware(2.987,1.331,3.141,1.446,24,4.021,4.174);
  ware(2.945,1.446,3.183,1.487,55);
  // A working beam balance and a brass-trimmed ship's lantern.
  ware(1.737,1.665,2.183,1.73,35);
  ware(1.925,1.73,1.997,2.085,55,4.061,4.148);
  ware(1.539,2.085,2.395,2.132,29,4.061,4.148);
  for(const x of [1.661,2.272]){
   ware(x-.013,1.862,x+.013,2.085,55,4.074,4.137);
   ware(x-.164,1.801,x+.164,1.862,55);
  }
  ware(2.737,1.665,3.119,1.752,32);
  ware(2.799,1.752,3.057,2.027,39,4.016,4.195);
  for(const x of [2.752,3.071])ware(x,1.752,x+.035,2.027,55,4.034,4.16);
  ware(2.737,2.027,3.119,2.089,24);
  ware(2.848,2.089,3.008,2.168,29);
  // Scaled pipe sample with soldered collars and a cut-away elbow.
  ware(1.58,2.276,2.572,2.463,24);
  for(const x of [1.629,2.382])ware(x,2.463,x+.109,2.552,55);
  ware(2.766,2.276,3.008,2.637,24);
  ware(3.008,2.424,3.223,2.637,24);
 }else if(brick===25){
  // Tied bolts of sailcloth. Unbound ends, a shorter stack of
  // folded fabric and a half-empty top shelf under the roller shade.
  for(const [x,h,m] of [[1.487,1.478,39],[1.735,1.525,46],[2.088,1.361,60],[2.371,1.525,39]]){
   ware(x,1,x+.219,h,m);
   ware(x,h-.162,x+.219,h-.106,40,4.22,4.247);
  }
  for(let j=0;j<3;j++){
   const y=1+j*.106;
   ware(2.715+j*.041,y,3.312-j*.015,y+.106,[39,38,46][j]);
  }
  for(const x of [1.581,2.1,2.419,2.983]){
   const h=x>2.9?2.021:2.137;
   ware(x,1.665,x+.26,h,x<2.4?39:60);
   ware(x+.087,h,x+.174,h+.063,9,4.06,4.153);
  }
  ware(1.792,2.276,2.884,2.42,46);
 }else{
  // Paint cans, capped signal oil bottles and a short cleated
  // toolbox. Leave open patches of the planks between each group.
  for(const [x,y,m] of [[1.566,1,33],[2.026,1,35],[2.497,1,32],[2.894,1.665,11]]){
   ware(x,y,x+.292,y+.298,m);
   ware(x-.018,y+.298,x+.31,y+.334,54);
  }
  for(const x of [1.61,1.803,2.314]){
   ware(x,1.665,x+.149,1.944,35);
   ware(x+.044,1.944,x+.105,2.101,35,4.049,4.139);
   ware(x+.035,2.101,x+.114,2.143,32,4.036,4.152);
  }
  ware(1.648,2.276,2.711,2.489,30);
  ware(1.608,2.489,2.751,2.548,11);
  for(const x of [1.77,2.523])ware(x,2.345,x+.065,2.53,55,4.22,4.248);
 }
}
function copperRack(d,tubes){
 // Open-ended plumbing stock bears on the bin floor. The two rows
 // fan out above the restraint, with different lengths and bores.
 fitting(d,-3.341,.052,4.63,-2.561,.691,4.721,35);
 fitting(d,-3.341,0,4.63,-2.561,.052,5.188,11);
 for(const x of [-3.341,-2.609])fitting(d,x,.052,4.721,x+.048,.708,5.188,29);
 for(const [x,z,r,h,lean] of [[-3.15,4.836,.0625,2.432,-.175],[-2.96,4.82,.0375,1.636,-.071],
   [-2.765,4.865,.05,2.071,.198],[-3.136,5.027,.05,1.307,-.166],
   [-2.982,5.078,.0625,1.859,.149],[-2.761,5.006,.05,1.036,.116]]){
  tube(d,tubes,x,.05,z,r,h,lean);
 }
 for(const y of [.121,.41,.64])fitting(d,-3.341,y,5.188,-2.561,y+.063,5.22,35,.157);
 fitting(d,-3.201,.402,5.22,-2.719,.512,5.243,41,.086);
 for(const x of [-3.174,-2.782])fitting(d,x,.441,5.243,x+.029,.471,5.258,55);
 // The short cutoffs are kept across a two-tier cradle. The rear
 // crosspiece sits against the wall below the switch box conduit.
 for(const y of [0,.2])fitting(d,-2.55,y,4.63,-2.0625,y+.075,5.247,40,.57);
 for(const x of [-2.55,-2.1])fitting(d,x,.075,4.722,x+.0375,.442,5.247,11,.183);
 for(const [x,y,h] of [[-2.4375,.1375,.643],[-2.3,.1375,.512],[-2.1625,.1375,.694],
   [-2.396,.3375,.53],[-2.226,.3375,.636]]){
  tube(d,tubes,x,y,4.749,.0625,h,0,true);
 }
}
// A brazing station and three risers occupy the narrow pier beside
// the rear roller door. Keep the through aisle open to the street.
function pipeBench(d,tubes){
 // Coiled torch hose on a single hook beside the pressure risers.
 hose(d,tubes,-2.886,1.912,-3.927,.31875,.03125);
 fitting(d,-2.946,2.14,-4.242,-2.839,2.207,-3.854,55,.18);
 fitting(d,-2.617,1.273,-3.942,-2.567,1.932,-3.88,32,.142);
 fitting(d,-2.631,1.208,-3.953,-2.553,1.316,-3.868,55,.172);
 for(const y of [1.293,2.495])fitting(d,-3.42,y,-4.39,-2.069,y+.081,-4.242,11,.219);
 for(const [x,r,h] of [[-3.223,.086,2.812],[-2.872,.064,3.176],[-2.333,.083,2.714]]){
  fitting(d,x-r,0,-4.242,x+r,h,-4.242+2*r,24,.104);
  for(const y of [1.362,2.565])fitting(d,x-r-.032,y,-4.242+2*r,x+r+.032,y+.096,-4.194+2*r,55,.13,6);
  fitting(d,x-r-.027,h,-4.253,x+r+.027,h+.116,-4.214+2*r,24,.136);
 }
 for(const x of [-3.391,-2.225])fitting(d,x,0,-3.977,x+.093,1.038,-3.385,11,.109);
 fitting(d,-3.451,1.038,-4.39,-2.073,1.158,-3.332,40,.582);
 fitting(d,-3.342,1.158,-3.891,-2.926,1.439,-3.459,35,.119);
 fitting(d,-3.342,1.439,-3.891,-2.926,1.494,-3.459,55,.061);
 fitting(d,-2.745,1.158,-3.777,-2.237,1.257,-3.441,24,.303);
}
function drillPress(d){
 // A cast-iron pillar drill bolts to the workbench behind the vice.
 fitting(d,1.437,1.16,.322,2.086,1.231,.976,29,.218);
 fitting(d,1.762,1.231,.423,1.884,2.344,.541,54,.248);
 fitting(d,1.548,2.173,.541,2.03,2.418,1.036,35,.182);
 fitting(d,1.514,2.418,.387,2.075,2.51,1.053,35,.164);
 fitting(d,1.666,2.017,.81,1.87,2.173,.969,11,.317);
 fitting(d,1.748,1.836,.855,1.785,2.017,.904,54,.47);
 fitting(d,1.455,1.606,.541,2.029,1.687,1.036,29,.206);
 fitting(d,1.604,1.687,.776,1.918,1.776,.981,24,.091);
}

// A brass-framed sailing board is bolted to the pier facing arriving
// passengers. Each numeral is a set of replaceable enamel bars.
function departureBoard(d,legend){
 const u=-2.792;
 fitting(d,u-.643,.826,-4.311,u+.643,2.367,-4.215,35,.126);
 for(const x of [u-.643,u+.605])fitting(d,x,.826,-4.215,x+.038,2.367,-4.182,55,.178,6);
 for(const y of [.826,1.206,1.553,1.9,2.329])fitting(d,u-.605,y,-4.215,u+.605,y+.038,-4.182,55,.19);
 legend.push(...raised(d,'SAILINGS',u,2.043,-4.215,.175,.12));
 const segments=[63,6,91,79,102,109,125,7,127,111];
 for(const [y,t,colour] of [[1.657,'815',32],[1.309,'845',63],[.962,'930',62]]){
  fitting(d,u-.528,y,-4.215,u-.324,y+.158,-4.193,colour);
  for(const h of [.033,.115])fitting(d,u-.017,y+h,-4.215,u+.013,y+h+.032,-4.197,41);
  for(let i=0;i<3;i++){
   const x=u+[-.219,.097,.325][i],mask=segments[t[i]];
   const bar=(a,b,X,Y)=>fitting(d,x+a,y+b,-4.215,x+X,y+Y,-4.197,41,.339);
   for(const [bit,h] of [[1,.165],[64,.081],[8,0]])if(mask&bit)bar(0,h,.12,h+.021);
   for(const [bit,l,h] of [[2,.102,.102],[4,.102,.021],[16,0,.021],[32,0,.102]]){
    if(mask&bit)bar(l,h,l+.018,h+.062);
   }
  }
 }
}

// A loaded handcart at the parcel window is its own movable object.
// The case, paper wrapping, leather straps and tie-downs all cut away.
function parcelTrolley(s){
 const d=pen(56.7,.15,15.45,3),tubes=[];
 for(const x of [3.49,4.311]){
  for(const z of [5.026,5.448]){
   tube(d,tubes,x,.125,z,.125,.08,0,true,37);
   tube(d,tubes,x,.125,z+.08,.054,.021,0,true,54);
   fitting(d,x-.051,.122,z-.044,x+.051,.261,z,11,.19);
  }
 }
 fitting(d,3.307,.25,4.837,4.497,.3375,5.62,35,.089);
 fitting(d,3.307,.299,5.62,4.497,.3375,5.648,55,.286);
 for(const z of [4.929,5.523]){
  tube(d,tubes,4.424,.3375,z,.025,.861,0,false,11);
  fitting(d,4.386,1.198,z-.0375,4.462,1.268,z+.0375,55,.279);
 }
 tube(d,tubes,4.424,1.231,4.966,.03125,.519,0,true,40);
 // A maroon leather case under the string-tied carton.
 fitting(d,3.394,.3375,4.951,4.259,.807,5.527,32,.0365);
 for(const x of [3.554,4.036]){
  fitting(d,x,.3375,5.527,x+.05,.807,5.549,40,.257);
  fitting(d,x,.807,4.951,x+.05,.824,5.549,40,.257);
  fitting(d,x-.013,.58,5.549,x+.063,.652,5.566,55,.314);
 }
 fitting(d,3.716,.557,5.527,3.926,.604,5.592,40,.303);
 fitting(d,3.608,.807,5.016,4.012,1.094,5.407,63,.101);
 fitting(d,3.799,.807,5.407,3.824,1.094,5.424,39);
 fitting(d,3.799,1.094,5.016,3.824,1.111,5.424,39);
 fitting(d,3.608,.941,5.407,4.012,.962,5.426,39);
 fitting(d,3.854,.987,5.407,3.986,1.063,5.425,57);
 mountTitle(s,close(s,d,'Parcel trolley'),3,[],tubes);
}
