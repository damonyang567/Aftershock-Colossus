// The King Street elevated. Separate bents, bearings, spans, and cars.
// A truck checks its own two rails. Cutting one span doesn't switch off
// every wagon; the next axle still has to reach the damaged section.
import {approach,applyBrake,noteStop,runawayReport,drawbar,brakePin} from './runaway.js';
import {followTank,tankStatus} from './flashPoint.js';
import {endPosts} from './endPosts.js';
import {pen,letters} from '../solid/kit.js';
import {mass,S} from '../solid/runs.js';
import {throat} from '../solid/frame.js';
import {openVault,drawGold,lootReport,recoverCars} from './vault.js';
import {limit} from '../solid/matter.js';
const railZ=-29.125,deckY=7.75,head=8.2625;
const first=-88,last=92,pitch=10;
const ivory=41,red=32,ink=29,steel=11,yellow=23,black=56;
function stock(d,kg){
 const runs=d.take();let total=0;
 for(const a of runs)total+=mass(a);
 const t=kg/total;
 for(const a of runs)a[8]=(a[8]??1)*t;
 return runs;
}
function footing(p,x,z){
 // A washer, a chamfered nut and the end of its standing stud.
 p(x-.075,.75,z-.075,x+.075,.775,z+.075,30);
 p(x-.05,.775,z-.0375,x+.05,.85,z+.0375,29);
 for(const v of [-.05,.05])p(x-.0375,.775,z+v-.0125,x+.0375,.85,z+v+.0125,29);
 p(x-.025,.85,z-.025,x+.025,.8875,z+.025,30);
}
function girder(site,x,index){
 const p=pen(x,0,railZ),mark=Math.abs(x-12)<10.1;
 const coat=mark?red:35;
 p(-.775,0,-1.5125,.775,.6625,1.5125,5);
 p(-.7625,.6625,-1.5,.7625,.7,1.5,6);
 for(const m of [-1,1]){
  const z=m*.85;
  p(-.65,.7,z-.5375,.65,.75,z+.5375,ink);
  // Plates seat against each splice without occupying it twice.
  // This also leaves a clean cut face when one flange tears away.
  for(const [b,t] of [[.8875,1.275],[1.3625,2.0125],[2.1,4.6625],[4.75,4.9]]){
   p(-.3375,b,z-.25,.3375,t,z+.25,coat);
   for(const k of [-1,1]){
    const u=z+.3*k;
    p(-.425,b,u-.05,.425,t,u+.05,coat);
    if(b===2.1)for(const v of [-1,1]){
     const a=v*.3875,lip=z+.3625*k;
     p(a-.0375,b,lip-.0125,a+.0375,t,lip+.0125,coat);
    }
   }
  }
  p(-.475,.75,z-.4,.475,.8,z+.4,coat);
  p(-.45,.8,z-.375,.45,.8875,z+.375,coat);
  for(const k of [-1,1])for(const v of [-1,1])footing(p,v*.5625,z+k*.3375);
  // A wrap has four thin leaves around the girder. The steel ends
  // at 34 and 28 grid cells. The painted faces are one cell outside
  // it, and the straps stand clear. Raised round rivets are shaded
  // on the connected plate, without burying square blocks inside it.
  for(const j of [1.275,2.0125,4.6625])p(-.45,j,z-.375,.45,j+.0875,z+.375,ink);
  for(let j=0;j<7;j++){
   const y=.9125+j*.15,end=y+.15,c=j%2?black:yellow;
   for(const [b,t] of [[y,Math.min(end,1.275)],[Math.max(y,1.3625),end]]){
    if(t<=b)continue;
    p(-.4375,b,z-.3625,.4375,t,z-.35,c);
    p(-.4375,b,z+.35,.4375,t,z+.3625,c);
    p(-.4375,b,z-.35,-.425,t,z+.35,c);
    p(.425,b,z-.35,.4375,t,z+.35,c);
   }
  }
 }
 // The lower tie spans the two paint jackets and a wider splice.
 for(const [b,t,reach] of [[1.2,1.275,.4875],[1.275,1.3625,.475],[1.3625,1.4125,.4875]]){
  p(-.1625,b,-reach,.1625,t,reach,coat);
 }
 for(const h of [2.52,4.25])p(-.1625,h,-.5,.1625,h+.208,.5,coat);
 // Transverse headstock. Floor and cap plates project beyond the
 // web, with bearing pads under each of the two running girders.
 p(-.5,4.9,-1.4125,.5,5,1.4125,coat);
 p(-.4,5,-1.6625,.4,5.15,1.6625,coat);
 p(-.525,5.15,-2.2375,.525,5.25,2.2375,coat);
 p(-.35,5.25,-2.175,.35,6.1125,2.175,coat);
 for(const v of [-2.1125,-1.4625,-.525,.525,1.4625,2.1125]){
  for(const k of [-1,1]){
   const a=k*.4125;
   p(a-.0625,5.25,v-.05,a+.0625,6.1125,v+.05,coat);
  }
 }
 p(-.525,6.1125,-2.25,.525,6.2125,2.25,coat);
 p(-.6125,6.2125,-2.275,.6125,6.35,2.275,ink);
 for(const v of [-1.47,1.47]){
  p(-.5,6.35,v-.3,.5,6.3875,v+.3,30);
  p(-.4,6.3875,v-.175,.4,6.4625,v+.175,ink);
  p(-.4625,6.4625,v-.25,.4625,6.5,v+.25,11);
 }
 const n=site.add('trestle',stock(p,9900),null,0,{tag:'Rail pier',pinned:true});
 return {index,x,n,first:n.data.kg,area:throat(n.peek(),.96,5.85).area,stamp:0,failed:false,mark};
}
function span(site,x,index){
 const p=pen(x,0,railZ);
 for(const m of [-1,1]){
  const z=m*1.47;
  // Riveted plate girders, stiffening ribs and a narrow inspection walk.
  p(.008,6.5,z-.214,9.992,6.612,z+.214,35);
  p(.008,6.612,z-.067,9.992,7.613,z+.067,35);
  p(.008,7.613,z-.235,9.992,7.725,z+.235,35);
  for(let j=0;j<11;j++){
   const u=.119+j*.977;
   // Each rib abuts its web. The outer and inner plates have
   // separate ends so neither intersects the deck or the web.
   p(u-.081,6.612,z-.175,u+.081,7.613,z-.067,35);
   p(u-.081,6.612,z+.067,u+.081,7.613,z+.175,35);
  }
  const edge=m*2.0875;
  p(.0125,7.7125,edge-.2875,9.9875,7.7875,edge+.2875,36);
  p(.0125,7.7875,edge-.325,9.9875,7.875,edge+.325,29);
  for(let j=0;j<5;j++){
   const u=.18+j*2;
   p(u-.038,7.875,edge-.0375,u+.038,8.7125,edge+.0375,30);
  }
  const mid=edge+m*.0625;
  p(0,8.25,mid-.025,10,8.2875,mid+.025,30);
  p(0,8.7125,edge-.05,10,8.75,edge+.05,30);
  const track=m*.76;
  p(0,8.025,track-.105,10,8.079,track+.105,30);
  p(0,8.079,track-.044,10,8.191,track+.044,11);
  p(0,8.191,track-.079,10,head,track+.079,54);
 }
 // One continuous 2.5 mm zinc catch sheet spans the flanges. Its
 // collision envelope is two cells deep. The separate stock factor
 // accounts for the folded sheet without adding a second floor.
 p(0,7.725,-1.8,10,7.75,1.8,36)[8]=.1;
 for(const z of [-.65,.65])p(.0125,7.625,z-.0375,9.9875,7.725,z+.0375,11)[8]=.18;
 for(let i=0;i<17;i++){
  const u=(i+.5)*10/17;
  p(u-.11,7.75,-1.7625,u+.11,8.025,1.7625,8);
 }
 for(let i=0;i<5;i++){
  const u=.119+(i*2+.5)*.977;
  p(u-.05,6.95,-1.4,u+.05,7.525,1.4,35);
  p(u-.144,6.875,-1.4,u+.144,6.95,1.4,35);
  p(u-.144,7.525,-1.4,u+.144,7.6125,1.4,35);
 }
 // The enamel, lettering and mounting pins stay on the cut plate.
 if(index%3===0)p(3.23,6.6875,1.65,6.77,7.5,1.7375,35);
 else p(4.125,6.8,1.65,5.875,7.4375,1.7125,22);
 if(site.crossingLights)site.crossingLights(p,x);
 const runs=stock(p,19500);
 if(x===first||x+pitch===last)runs.push(...stock(endPosts(x,railZ,x!==first),1840));
 const n=site.add('viaduct',runs,null,0,{tag:'Elevated track',pinned:true});
 return {x,index,n,failed:false,stamp:0};
}
function disc(d,x,y,z,r,depth,m,steps=20){
 for(let i=0;i<steps;i++){
  const a=(2*(i+.5)/steps-1)*r,u=Math.sqrt(r*r-a*a);
  d(x-u,y+(2*i/steps-1)*r,z-depth*.5,x+u,y+(2*(i+1)/steps-1)*r,z+depth*.5,m);
 }
}
function bogies(d){
 d(-5.78,1.029,-1.376,5.78,1.31,1.376,ink);
 for(const k of [-1,1]){
  d(-5.79,1.31,k*1.322-.095,5.79,1.491,k*1.322+.095,11);
  d(-5.764,1.375,k*1.412-.036,5.764,1.443,k*1.412+.036,23);
  d(k*5.818-.31,.543,-.2,k*5.818+.31,.864,.2,ink);
  const c=k*3.61;
  d(c-1.43,.392,-.788,c+1.43,1.109,.788,11);
  for(const j of [-1,1]){
   const x=c+j*.921;
   // The axle meets the inner face of the zinc hub.
   d(x-.19,.277,-.932,x+.19,.538,.932,11);
   for(const t of [-1,1]){
    disc(d,x,.438,t*.761,.438,.214,29);
    disc(d,x,.438,t*.903,.34,.084,30,16);
    disc(d,x,.438,t*1.02,.192,.176,36,11);
    d(x-.203,.375,t*1.072-.071,x+.203,.923,t*1.072+.071,29);
    d(x-.183,.397,t*1.148-.041,x+.183,.716,t*1.148+.041,11);
   }
  }
  for(const t of [-1,1]){
   const z=t*1.03;
   d(c-1.372,.76,z-.076,c+1.372,.955,z+.076,ink);
   for(let j=0;j<5;j++)d(c-.512,.431+j*.066,z-.076,c+.512,.47+j*.066,z+.076,30);
  }
 }
 d(-1.79,.456,-1.125,1.97,1.044,1.125,29);
 for(let j=0;j<6;j++)d(-1.531+j*.625,.407,-1.15,-1.427+j*.625,1.046,1.15,11);
}
function locomotive(d){
 d(-5.594,1.315,-1.159,2.141,3.76,1.159,red);
 d(-5.67,3.76,-1.26,2.09,3.915,1.26,29);
 d(-4.693,3.915,-.624,-3.335,4.222,.624,11);
 for(const u of [-3.74,-.08,.78])d(u-.193,3.915,-.297,u+.193,4.18,.297,29);
 // Two traction blowers sit above the long hood. Their bell mouths,
 // mesh grilles and rubber vibration mounts are part of the stock.
 // Recess the duct over the small exhaust box instead of overlapping it.
 for(const side of [-1,1]){
  const z=side*.692;
  for(const x of [-.38,.188]){
   d(x-.054,3.915,z-.313,x+.054,4.022,z+.313,29);
   d(x-.084,4.022,z-.337,x+.084,4.084,z+.337,11);
  }
  d(-.509,4.084,z-.334,.295,4.577,z+.334,32);
  for(const t of [-1,1]){
   const g=z+t*.301;
   d(-.545,4.084,g-.033,-.509,4.577,g+.033,29);
   d(-.558,4.577,g-.032,.281,4.623,g+.032,23);
  }
  for(let j=0;j<6;j++)d(-.555,4.101+j*.071,z-.268,-.509,4.136+j*.071,z+.268,11);
  d(-.532,4.577,z-.267,.248,4.619,z+.267,29);
  for(let j=0;j<9;j++)d(-.477+.081*j,4.619,z-.257,-.441+.081*j,4.648,z+.257,11);
 }
 d(-.51,4.18,-.358,.281,4.588,.358,29);
 for(let j=0;j<5;j++)d(-.537,4.182,-.306+j*.123,-.51,4.557,-.258+j*.123,23);
 // Driver's cab with a recessed windscreen and bands round the nose.
 d(1.466,1.491,-1.416,4.01,3.36,1.416,red);
 d(1.54,3.35,-1.378,3.979,4.225,1.378,47);
 d(1.425,4.215,-1.514,4.171,4.41,1.514,ivory);
 d(1.655,4.41,-1.21,3.95,4.553,1.21,29);
 // Cab roof emergency brake and its whip guard. The handle, hose,
 // flange and the keyed brass stop are part of this car's solid.
 d(3.347,4.553,.465,3.891,4.592,1.074,11);
 d(3.424,4.592,.562,3.818,4.836,.976,red);
 d(3.397,4.836,.541,3.844,4.887,.999,23);
 d(3.487,4.887,.647,3.744,4.947,.876,29);
 for(const x of [3.379,3.863])for(const z of [.511,1.026])d(x-.019,4.592,z-.019,x+.019,4.621,z+.019,54);
 for(const x of [3.095,3.931])d(x-.032,4.553,1.112,x+.032,5.139,1.168,23);
 d(3.063,5.139,1.112,3.963,5.203,1.168,23);
 d(4.01,1.391,-1.076,5.512,3.125,1.076,red);
 d(3.998,3.114,-1.146,5.57,3.246,1.146,ivory);
 for(const v of [-1,1]){
  const z=1.415*v;
  for(const a of [1.556,2.247,3.882])d(a-.065,3.33,z-.092,a+.067,4.215,z+.092,red);
  d(3.954,3.307,v*.57-.067,4.072,4.247,v*.57+.067,ink);
  d(1.34,2.05,z-.043,4.067,2.34,z+.043,ivory);
  for(const a of [-2.25,-1.746,-1.24,-.731,-.222,.286,.791]){
   d(a-.19,2.815,1.16*v-.012,a+.19,3.522,1.16*v+.012,ink);
   for(let k=0;k<10;k++)d(a-.19,2.815+k*.071,1.185*v-.013,a+.19,2.842+k*.071,1.185*v+.013,11);
  }
  d(-5.65,2.049,1.164*v-.022,1.45,2.336,1.164*v+.022,ivory);
  d(3.99,2.049,1.083*v-.022,5.54,2.337,1.083*v+.022,ivory);
  for(let j=0;j<13;j++){
   const x=-5.628+j*.586;
   d(x,1.456,z-.028,x+.037,2.337,z+.028,yellow);
  }
  d(-5.67,2.321,z-.028,1.49,2.396,z+.028,yellow);
  d(4.444,1.367,z-.027,5.797,1.481,z+.027,11);
  d(5.564,2.624,v*.719-.146,5.627,2.913,v*.719+.146,29);
  d(5.627,2.668,v*.719-.096,5.687,2.857,v*.719+.096,18);
  for(let j=0;j<4;j++)d(5.447,.564+j*.156,z-.158,5.633,.627+j*.156,z+.158,36);
 }
 d(5.718,.394,-1.423,5.918,1.421,1.423,red);
 for(let k=-9;k<=9;k++)for(let m=0;m<8;m++){
  const x=-1.2975+k*.134+m*.058;
  if(x<=1.372)d(5.919,.484+m*.104,x,5.95,.484+(m+1)*.104,x+.109,(k&3)<2?ivory:32);
 }
 d(5.271,1.452,-.64,5.561,2.017,.64,29);
 letters(d,'603',3.034,2.543,1.421,.079,41,1,.036);
 letters(d,'KING',-4.061,2.698,1.168,.109,ivory,1,.049);
}
// The roof, armour and each load are separate pieces bolted to the
// floor. A cut made before dispatch is still there after the crash.
function armoured(d,site){
 d(-5.51,1.455,-1.414,5.51,1.621,1.414,11);
 for(const v of [-1,1]){
  const x=5.444*v;
  d(x-.081,1.57,-1.32,x+.081,4.168,1.32,11);
 }
 const fixed=stock(d,25120),parts=[];
 function bolt(mass,tag,side,index=-1){
  const n=site.add('rollingStock',stock(d,mass),null,0,{tag,pinned:true});
  parts.push({n,side,index});
 }
 d(-5.57,4.168,-1.485,5.57,4.405,1.485,29);
 // A reinforced anti-climb rail at the forward edge. Its thin web
 // catches a boot without creating a solid invisible wall below it.
 for(const side of [-1,1]){
  for(const z of [side*.374,side*1.33]){
   d(4.774,4.405,z-.087,5.189,4.452,z+.087,11);
   d(4.973,4.452,z-.049,5.065,4.893,z+.049,29);
   d(4.922,4.452,z-.024,4.973,4.727,z+.024,23);
   for(const x of [4.858,5.136])d(x-.024,4.452,z-.024,x+.024,4.481,z+.024,54);
  }
 }
 d(4.946,4.893,-1.383,5.102,5.009,1.383,23);
 d(5.102,4.907,-1.369,5.134,4.991,1.369,11);
 for(let j=0;j<10;j++){
  const z=-1.347+.273*j;
  d(4.921,4.893,z,4.946,5.009,z+.122,29);
  d(4.946,5.009,z,5.102,5.029,z+.122,29);
 }
 bolt(1960,'Vault roof',0);
 for(const v of [-1,1]){
  const z=1.388*v;
  d(-5.446,1.625,z-.061,5.446,4.168,z+.061,29);
  // Steel ribs stop above the door sill and stand proud of both gold bands.
  for(let j=0;j<15;j++){
   const u=j*.743-5.226;
   d(u-.055,1.6375,z-.13,u+.055,4.167,z+.13,11);
   for(let m=0;m<8;m++)d(u-.027,1.926+m*.264,z-.15,u+.027,1.969+m*.264,z+.15,54);
  }
  for(const y of [1.664,3.853])d(-5.511,y,z-.1125,5.512,y+.126,z+.1125,31);
  d(-1.51,1.797,z-.159,1.51,3.841,z+.159,56);
  d(-1.47,1.869,z-.176,1.47,3.705,z+.176,29);
  for(let j=0;j<4;j++)d(-1.39,2.017+j*.44,z-.191,1.39,2.066+j*.44,z+.191,11);
  d(-.115,1.85,z-.198,.115,3.851,z+.198,31);
  if(v===1)for(const u of [-3.407,3.414]){
   d(u-1.618,2.295,1.526,u+1.618,3.498,1.581,29);
   letters(d,'RESERVE',u,2.674,1.587,.069,31,1,.032);
  }
  bolt(2520,'Vault door',v);
 }
 let id=0;
 for(const x of [-3.58,0,3.58])for(const v of [-1,1]){
  const z=v*.607;
  // Inset bars, raised bevels, scuffed pallets, straps and buckles.
  for(const u of [x-.654,x,x+.654])d(u-.071,1.626,z-.396,u+.071,1.749,z+.396,8);
  d(x-.836,1.746,z-.462,x+.836,1.797,z+.462,9);
  for(let k=0;k<5;k++)for(let j=0;j<4;j++){
   const u=x-.767+j*.387,y=1.8+k*.167;
   d(u,y,z-.398,u+.365,y+.122,z+.398,31);
   d(u+.017,y+.122,z-.376,u+.348,y+.161,z+.376,23);
  }
  for(const u of [x-.421,x+.421]){
   d(u-.044,2.625,z-.416,u+.044,2.664,z+.416,29);
   for(const t of [-1,1]){
    d(u-.044,1.761,z+t*.411-.019,u+.044,2.661,z+t*.411+.019,29);
    d(u-.079,2.101,z+t*.442-.019,u+.079,2.224,z+t*.442+.019,54);
   }
  }
  bolt(880,'Bullion',v,id++);
 }
 return {fixed,parts};
}
function pressing(a,profile){
 if(a)a[10]=2048+29+profile*32;
}
function tanker(d){
 // Rolled tank, rounded ends, access platform, straps and a valve cage.
 // Each end collar replaces the last section of shell. The end domes
 // and the two raised red hoops start at the face they meet.
 const seam=4.55,cap=4.722;
 for(let j=0;j<56;j++){
  const y=-1.413+(j+.5)*2.826/56,a=Math.sqrt(1.414**2-y*y);
  const lo=1.45+j*2.825/56,hi=1.45+(j+1)*2.825/56;
  const middle=Math.sqrt(Math.max(0,1.319**2-y*y));
  if(!middle)pressing(d(-seam,lo,-a,seam,hi,a,54),26);
  else{
   pressing(d(-seam,lo,-a,seam,hi,-middle,54),26);
   pressing(d(-seam,lo,middle,seam,hi,a,54),26);
  }
  for(const v of [-1,1]){
   pressing(d(v>0?seam:-cap,lo,-a,v>0?cap:-seam,hi,a,30),27);
   for(let h=0;h<10;h++){
    const b=Math.sqrt(Math.max(0,a*a-(h*.141)**2));if(!b)continue;
    const left=cap+h*.065,right=cap+(h+1)*.065;
    pressing(d(v>0?left:-right,lo,-b,v>0?right:-left,hi,b,54),28);
   }
   const b=2.81*v;
   pressing(d(b-.168,lo,-a-.048,b+.168,hi,-a,32),29);
   pressing(d(b-.168,lo,a,b+.168,hi,a+.048,32),29);
  }
 }
 d(-3.955,2.111,-.707,3.955,3.497,.707,17);
 // Strapped cradles, the walkway and both ladders are welded to the
 // rolling chassis. Leave the handrails clear of the loading hatch.
 for(const v of [-1,1]){
  const x=v*2.81;
  d(x-.267,1.31,-1.218,x+.267,1.464,1.218,11);
  for(const side of [-1,1]){
   const z=.979*side;
   d(x-.259,1.464,z-.117,x+.259,1.747,z+.117,29);
   d(x-.321,1.481,z-.226,x+.321,1.542,z+.226,36);
  }
  const z=v*1.531;
  for(const l of [-.529,.529]){
   d(l-.029,1.419,z-.027,l+.029,4.695,z+.027,30);
   d(l-.03,4.238,v<0?z+.027:.711,l+.03,4.297,v<0?-.711:z-.027,11);
   d(l-.029,4.695,v<0?z-.027:.878,l+.029,4.744,v<0?-.878:z+.027,30);
  }
  for(let j=0;j<11;j++){
   const h=1.622+j*.253;
   d(-.5,h,z-.023,.5,h+.033,z+.023,36);
  }
  for(const t of [-1.37,1.37]){
   d(t-.029,4.382,v*.853-.025,t+.029,5.143,v*.853+.025,36);
   if(v>0)d(t-.029,4.14,-.706,t+.029,4.306,.706,11);
   if(v>0)for(const h of [4.762,5.09]){
    d(t-.026,h,-.828,t+.026,h+.053,.828,36);
   }
  }
  for(const h of [4.751,5.09]){
   for(const l of [-1,1])d(l*.949-.392,h,v*.853-.025,l*.949+.392,h+.053,v*.853+.025,36);
  }
  for(const l of [-.529,.529])d(l-.028,4.382,v*.853-.025,l+.028,5.143,v*.853+.025,36);
  d(-1.45,4.305,.786*v-.078,1.45,4.382,.786*v+.078,23);
 }
 for(let j=0;j<18;j++){
  const a=-1.449+j*.161;
  d(a,4.306,-.707,a+.134,4.365,.707,11);
 }
 d(-.393,4.365,-.375,.393,4.61,.375,11);
 d(-.441,4.61,-.423,.441,4.684,.423,30);
 for(const x of [-.33,.33])for(const z of [-.324,.324])d(x-.053,4.684,z-.053,x+.053,4.723,z+.053,36);
 d(-.067,4.684,-.064,.067,4.841,.064,30);
 d(-.268,4.841,-.047,.268,4.914,.047,32);
 d(-.047,4.841,-.268,.047,4.914,-.047,32);
 d(-.047,4.841,.047,.047,4.914,.268,32);
 d(-4.319,2.289,1.431,-3.122,3.286,1.498,ivory);
 letters(d,'17',-3.719,2.547,1.501,.068,32,1,.025);
}
function freight(d){
 pressing(d(-5.521,1.462,-1.383,5.521,4.252,1.383,34),30);
 for(const v of [-1,1]){
  const z=v*1.401;
  for(let j=0;j<47;j++){
   const u=-5.41+j*.233;
   d(u,1.509,z-.043,u+.087,4.235,z+.043,33);
  }
  for(const h of [1.469,4.16])d(-5.614,h,z-.081,5.615,h+.119,z+.081,11);
 }
 d(-3.77,2.221,1.447,3.77,3.55,1.472,33);
 letters(d,'NORTH PIER',0,2.44,1.479,.124,ivory,1,.036);
}
export function railway(site){
 const pillars=[],spans=[],cars=[];
 for(let x=first,i=0;x<=last;x+=pitch,i++){
  pillars.push(girder(site,x,i));
  if(x<last)spans.push(span(site,x,i));
 }
 for(const [name,form,kg] of [['Locomotive 603',locomotive,63800],['Gold car',armoured,37400],['Fuel tanker',tanker,32600],['Freight car',freight,24600]]){
  const x=-37.34-cars.length*12.34;
  const d=pen(x,head+.0125,railZ);
  bogies(d);
  const vault=form(d,site);
  const n=site.add('rollingStock',vault?vault.fixed:stock(d,kg),null,0,{tag:name,pinned:true});
  cars.push({n,x,name,parts:vault?.parts||[],body:null,off:false,crash:false});
 }
 return {pillars,spans,cars,phase:0,started:0,gold:false,score:0,count:0,loot:[],pull:null,receipts:[],opened:-1,owner:0};
}

function release(s,n,car=null){
 const units=[];
 function load(node,part){
  if(node.loose||!node.runs.length)return;
  s.unpin(node);
  units.push({runs:node.runs,kind:'rubble',object:node.tag,seat:0,bay:-1,
   vehicle:car?.name,...(car?.name==='Fuel tanker'?{saddle:head+1.443}:{}),panel:part?.side,bullion:part?.index});
 }
 load(n,null);
 if(car)for(const t of car.parts)load(t.n,t);
 return units.length?s.add(units):null;
}
function horn(s,q){
 const b=q.cars[0].body;
 if(b)s.emit(29,b.x,b.y,b.z,1,11);
}
function accelerate(b,speed){
 b.sleep=false;b.vx=speed;b.vy=9.81/60;b.vz=0;b.wx=b.wy=b.wz=0;
}
function mount(s,c){
 if(c.body)return c.body;
 const b=c.body=release(s,c.n,c);
 if(!b){c.off=true;return;}
 // Stock resting on intact rail is still supported.
 s.detachedKg-=b.kg;s.fallen-=b.cells;
 b.onRail=true;b.trainHull=true;b.vehicle=true;
 c.h=b.y;c.offset=c.x-b.x;c.origin=b.z;
 return b;
}
export function parkedFuel(s){
 const q=s.site.line,c=q.cars[2];
 // Wait for an actual cut. A ray missing the train never changes
 // a timetable, and a parked wagon does not start a locomotive.
 s.parked=c.n;
 s.mountStock=()=>{
  s.parked=null;
  const b=mount(s,c);if(!b)return;
  q.phase=2;q.dir=-1;q.speed=0;q.started=s.f;
  return b;
 };
}
export function dispatch(w,e){
 const s=w.solver,q=s.site.line;
 if(e.tool===13){
  if(q.phase===1||q.down||q.express)return;
  q.dir=q.phase===2?-q.dir:1;q.phase=1;q.started=s.f;q.speed=(e.special?approach:13.92)*q.dir;
  s.parked=null;
  for(const c of q.cars){
   const b=mount(s,c);
   if(b?.onRail){accelerate(b,q.speed);s.moves.awake++;}
  }
  horn(s,q);return;
 }
 const x=Number.isFinite(e.x)?e.x:12;
 let p=null;
 for(const a of q.pillars)if(!a.failed&&a.mark&&(!p||Math.abs(x-a.x)<Math.abs(x-p.x)))p=a;
 if(!p)return;
 for(const k of [-1,1])s.bombs.push({x:p.x,y:3.258,z:railZ+.845*k,r:1.529,type:3,
  seed:(e.seed+2+k)>>>0,at:s.f+(k===-1?3:6)});
 q.armed=p.index;s.emit(8,p.x,3.26,railZ,1,32);
}
export function breakBent(s,p){
 const n=p.n;p.failed=true;let top=null;
 if(!n.loose){
  // Leave the grounded footing in place. The separated cap cannot
  // support a girder once its section is gone.
  let base=[],loose=[];
  for(const a of n.runs)(a[4]*S<=1.4?base:loose).push(a);
  const kg=n.data.kg,cells=n.data.cells;
  s.edit(n,base);s.detachedKg+=kg-n.data.kg;s.fallen+=cells-n.data.cells;
  if(loose.length)top=s.add([{runs:loose,kind:'rubble',seat:0,bay:-1}]);
 }
 s.emit(19,p.x,5.68,railZ,1.62,11);return top;
}
function dropDeck(s,c,front,rear){
 c.failed=true;
 const b=release(s,c.n);
 if(b)b.wz=front===rear?0:front?-.215:.215;
 s.emit(30,c.x+5,7.23,railZ,1,11);
}
function inspect(s,q){
 for(const p of q.pillars){
  if(p.failed)continue;
  if(p.n.loose){breakBent(s,p);continue;}
  if(p.stamp!==p.n.stamp){
   p.stamp=p.n.stamp;p.left=throat(p.n.runs,.96,5.85).area/p.area;
  }
  if(p.left==null)continue;
  let kg=0;
  for(const i of [p.index-1,p.index]){const v=q.spans[i];if(v&&!v.failed)kg+=v.n.data.kg*.5;}
  for(const c of q.cars){
   if(!c.body||c.off)continue;
   const x=c.body.x+c.offset;
   for(const k of [-3.61,3.61])kg+=c.body.kg*.5*Math.max(0,1-Math.abs(p.x-x-k)/pitch);
  }
  if(p.left<.074||kg>p.left*127000)breakBent(s,p);
 }
 for(const a of q.spans){
  if(a.failed)continue;
  const front=q.pillars[a.index+1].failed,rear=q.pillars[a.index].failed;
  if(front||rear||a.n.loose||a.n.data.kg<12900)dropDeck(s,a,front,rear);
 }
}
function railsAt(s,q,x){
 const span=q.spans[Math.floor((x-first)/pitch)];
 if(!span||span.failed||span.n.loose)return 0;
 if(!span.n.stamp)return 2;
 let hits=0;
 for(const k of [-1,1])if(s.field.at(x,head-.032,railZ+k*.76)?.owner===span.n)hits++;
 return hits;
}
// A fast splinter can hit a train without knocking it off the rails.
// Bound the speed change by a head-on elastic collision. Static stock
// and heavier bodies retain the full closing-speed test.
function hardImpact(b){
 const hit=b.hit;
 if(!hit||!(hit.speed>2.64))return false;
 return !(hit.other<b.kg)||2*hit.other*hit.speed>2.64*(b.kg+hit.other);
}
function derail(s,q,c,tip,alive){
 if(c.off)return;
 c.off=true;q.down=(q.down||0)+1;

 const b=c.body;
 if(!b)return;
 b.onRail=false;
 if(alive){
  s.fallen+=b.cells;s.detachedKg+=b.kg;
  b.sleep=false;
  // A bogie losing its track has no rolling constraint. Its load
  // transfers onto the last axle and creates a pitching moment.
  if(b.fieldOwner==null){
   b.wz+=tip*.58;b.vy-=.188;
   if(tip)b.vz+=(c===q.cars[1]?1:-1)*.77;
  }
 }
 s.emit(30,b.x,b.y,b.z,1.7,11);
}
export function railwayStep(w){
 const s=w.solver,q=s.site.line;
 inspect(s,q);
 if(!q.phase)return;
 let rail=0,active=0;
 recoverCars(s,q);followTank(w);
 const lead=q.cars[0].body;
 if(q.phase===1&&s.f-q.started===124)horn(s,q);
 if(q.phase===1&&lead){
  if(q.express)applyBrake(s,q);
  const end=q.dir===1?79:-38;
  if(!q.down&&q.dir*(end-lead.x)<15)q.speed=q.dir*Math.min(13.92,Math.sqrt(Math.max(0,12.8*q.dir*(end-lead.x))));
  if(q.down)q.speed=q.dir*Math.max(0,Math.abs(q.speed)-.068);
  if(Math.abs(q.speed)<.206)q.speed=0;
 }
 for(const c of q.cars){
  const b=c.body;if(!b)continue;
  const live=s.moves.byID[b.id]===b;
  if(q.express&&q.down&&live&&!c.off)drawbar(s,q,c,derail);
  if(!c.off){
   const x=b.x+c.offset;
   const fore=railsAt(s,q,x+4.53)+railsAt(s,q,x+2.69);
   const aft=railsAt(s,q,x-4.53)+railsAt(s,q,x-2.69);
   if(!live||c.struck||fore<3||aft<3||b.fieldOwner!=null||hardImpact(b)||
      Math.abs(b.y-c.h)>.213||Math.abs(b.vz)>1.08||Math.abs(b.vx-q.speed)>4.13){
    derail(s,q,c,Math.sign(fore-aft),live);
   }else{
    rail++;
    if(q.speed){
     active++;
     accelerate(b,q.speed);b.vy+=limit((c.h-b.y)*8,-.16,.2);b.vz=limit((c.origin-b.z)*7,-.14,.14);
    }else if(!b.sleep){b.vx=b.vy=b.vz=0;b.sleep=true;}
   }
  }
  if(c===q.cars[1]&&c.off&&q.opened<0&&b.fieldOwner==null&&
     (b.y<c.h-2.7||!live||b.kg<32200)){
   openVault(s,q,c,live);
  }
  if(!c.off||c.crash||b.fieldOwner!=null)continue;
  const hit=b.hit;
  if(hit&&hit.speed>(c===q.cars[2]?8.85:6.51)||!live){
   c.crash=true;
   const x=hit?.x??b.x,y=hit?.y??b.y,z=hit?.z??b.z;
   s.emit(31,x,y,z,Math.min(2.8,.8+b.kg/38000),11);
   if(c===q.cars[2]&&!q.ruptured&&q.pipe?.end<0){
    s.touchFire(q.pipe.x,q.pipe.y,q.pipe.z,2);
   }else if(c===q.cars[2]&&!q.ruptured){
    s.emit(45,b.x,b.y+.76,b.z,.82,17,b.vx,b.vy,b.vz);
    q.ruptured=true;
    s.bombs.push({at:s.f+8,seed:41387,x:b.x,y:b.y+.76,z:b.z,r:3.64,type:0,ignite:true});
   }
  }else if(s.f%6===0&&!b.sleep&&b.fieldOwner==null&&Math.abs(b.vx)>3.8){
   s.emit(32,b.x,b.y-1.03,b.z,1,11,b.vx,b.vy,b.vz);
  }
 }
 drawGold(s,q);
 if(q.express)noteStop(s,q);
 if(q.phase===1&&!active){q.phase=q.down?3:2;q.speed=0;}
}
export function railwayStatus(w){
 const s=w.solver,q=s.site.line;
 const train=q.cars.map(c=>c.body&&s.moves.byID[c.body.id]===c.body?c.body.id:0);
 return {...lootReport(s,q),handle:brakePin(s,q),...(q.express?{express:runawayReport(s,q)}:{}),...(q.phase?{tank:tankStatus(s,q)}:{}),phase:q.phase,velocity:q.speed||0,down:q.down||0,gold:!!q.gold,fire:!!q.ruptured,
  elapsed:s.f-q.started,goldX:q.cars[1].body?.x??-50,train,armed:q.armed!=null,missing:q.spans.filter(t=>t.failed).length};
}
