// The roof is the last storey. Everything here is supported by its own
// section of deck, including the water in the open-air baths. The central
// bay stays clear for both orientations of the return stair.
import {floorPen,fit,relative} from './craft.js';
import {deckchair,bottle} from './furniture.js';
import {cylinder} from '../solid/kit.js';
import {cistern} from '../solid/reservoir.js';
import {yAt} from './plan.js';
import {crest} from './streamline.js';

function cornice(s,f){
 const d=floorPen(f,f.floors),sail=f.style==='sail';
 const glass=sail||f.style==='glass'||f.style==='terrace'||f.style==='villa';
 const a=f.a-(sail?.79:.045),b=f.b-.045;
 const trim=f.style==='loft'?43:glass?54:55;
 // The glass stops before the side crowns of the Sail. Each pane is
 // captured between the toe and cap, clear of its immediate neighbours.
 function side(l,h,z,turn,bay,front=false){
  const path=(x,y,u,X,Y,U,m)=>turn?d(u,y,x,U,Y,X,m):d(x,y,u,X,Y,U,m);
  const w=glass?.065:.115;
  const curb=glass?.175:front?.735:.54,cap=glass?1.036:curb+.069;
  path(l,0,z-w,h,curb,z+w,glass?41:f.paint);
  if(glass){
   const n=Math.ceil((h-l)/2.1);
   for(let j=0;j<n;j++){
    const x=l+j*(h-l)/n;
    path(x+.014,curb+.044,z-.018,x+(h-l)/n-.014,cap,z+.018,10);
   }
  }
  path(l,curb,z-w-.019,h,curb+.044,z+w+.019,glass?55:41);
  if(glass)path(l,cap,z-.054,h,cap+.069,z+.054,trim);
  else if(front){
   path(l,cap-.025,z-w,h,cap+.082,z+w,trim);
   if(bay!==1&&!crest(f)){
    const end=bay===2?h-.4:l+.4;
    for(let k=0;k<3;k++){
     const q=end+(bay===2?-1:1)*k*.238;
     path(q-.093,cap+.082,z-w,q+.093,cap+.49-.106*k,z+w,41);
    }
   }
  }
 }
 const off=glass?.084:.134;
 for(const e of [-1,1]){
  const l=e<0?-a:2.55,h=e<0?-2.55:a;
  side(l,h,b-off,false,e+1,true);
  if(!sail)side(l,h,-b+off,false,e+1);
  side(sail?2.65:-b+2*off,b-2*off,e*(a-off),true,e+1);
  fit(s,f,d,f.floors,'trim','Roof coping',e+1,true);
 }
 side(-2.55,2.55,b-off,false,1,true);
 if(!sail)side(-2.55,2.55,-b+off,false,1);
 fit(s,f,d,f.floors,'trim','Roof coping',1,true);
}
function wing(s,f,sign){
 const edge=f.a-(f.style==='sail'?.88:.42);
 const x=sign*(edge+2.69)*.5,w=(edge-2.69)*.5;
 const pen=floorPen(f,f.floors);
 const d=(l,y,z,r,Y,Z,m)=>pen(l+x,y,z,r+x,Y,Z,m);
 const send=(tag,kind='furniture',cut=false)=>fit(s,f,pen,f.floors,kind,tag,sign+1,cut);
 const garden=f.side===1&&f.b>5.5&&(
  f.x===28&&f.style!=='sail'&&(f.style==='deco'||f.use==='hotel')||
  f.name==='HAVANA'||f.name==='ISLANDER');
 return {x,w,d,send,f,sign,tone:f.canopy,depth:f.b-.49,garden};
}
// Short outturned sprays of bougainvillea on the edge of a cedar beam.
// Every bract has a folded, sunlit face with a dark leaf under it.
function vine(d,x,y,z,phase,clusters){
 for(let k=0;k<clusters;k++){
  const u=x+.3875*(k-(clusters-1)*.5),a=.38*Math.sin(phase+k*2.37);
  const lo=y-.231+a*.265,dy=.056*(k%3),tip=y+.057+.11*a;
  const branch=d(u-.186,lo,z-.09,u+.186,tip,z+.059,60);
  branch[8]=.094;
  const spray=d(u-.175,lo-.119,z+.059,u+.177,y-.096,z+.447+.37*a,35);
  spray[10]=1025;spray[8]=.016;
  const bloom=d(u-.159+dy,y-.096,z+.059,u+.124+dy*.32,tip,z+.36+.24*a,38);
  bloom[10]=1025;bloom[8]=.11;
  if(k%2===0){
   const cone=d(u-.1,tip,z-.048,u+.074,tip+.116,z+.17,38);
   cone[10]=1026;cone[8]=.19;
  }
 }
}
// At rooftop distances, use the engine's whole-crown finish, reserved
// for a stand of foliage at rest. Ten sprays make two crossing boughs
// and eight tufts inside the actual cuttable box. Once torn loose, they
// resolve back into individual windblown leaves on the falling branch.
function crown(d,x,y,z,rx,h,rz,material){
 const a=d(x-rx,y,z-rz,x+rx,y+h,z+rz,material);
 a[7]=0x7ff;
 // These boxes enclose airy branches, not a solid mass of leaf tissue.
 a[8]=.017;
}
function planter(p,x,z,w){
 const {d,send,f,garden,sign}=p;
 const show=garden||f.use==='spa'||f.style==='sail';
 if(!show){
  d(x-w,0,z-.31,x+w,.39,z+.31,41);
  d(x-w-.025,.39,z-.335,x+w+.025,.457,z+.335,55);
  d(x-w+.048,.457,z-.267,x+w-.048,.51,z+.267,2);
  for(let k=0;k<4;k++){
   const l=x-w+w*.5*k,m=[58,42,14,58][k];
   d(l+.025,.51,z-.285,l+w*.5-.024,.84+.21*Math.cos(k*2.36+x),z+.285,m);
  }
  send('Sea grape planter');return;
 }
 const b=Math.min(p.w-.17,w*1.35);
 const width=.422;
 // A ballasted limestone trough carries the root ball and anchors the
 // trellis. Its planted core displaces a quarter of the stone.
 d(x-b,0,z-width,x+b,.39,z+width,28)[8]=.75;
 d(x-b-.025,.39,z-width-.025,x+b+.025,.457,z+width+.025,55);
 d(x-b+.048,.457,z-width+.059,x+b-.048,.51,z+width-.059,2);
 const k=f.id+sign;
 // A tree at one corner, a lower bough beside it, then a belt of
 // wind-pruned sea grapes. Different heights keep the skyline broken.
 const centre=x+sign*Math.min(f.a<8?.462:.807,b*.418);
 const h=2.91+.359*(k%4);
 const stem=d(centre-.1125,.51,z-.1875,centre+.1125,h,z+.1125,15);
 stem[10]=2048+769;stem[8]=.32;
 crown(d,centre,h-.85,z-.102,2.654,3.55,2.234,14);
 crown(d,x-sign*b*.32,.51,z,b*1.395,2.955,1.836,58);
 if(garden){
  // A cuttable training wire runs from the tree to the underside of
  // the pergola. The flower canopy belongs to the same rooted plant.
  const {edge,side,u:span}=p.trellis;
  d(centre-.023,2.603,edge-.0625,centre+.023,2.643,z-.1875,55);
  crown(d,side*(span-.68),2.176,edge-.176,1.885,1.747,1.643,14);
  crown(d,-side*(span-.69),2.28,edge-.24,1.873,1.474,1.383,58);
  const u=x-sign*b*.472;
  d(u-.572,.51,z-.071,u+.572,1.851,z+.127,60)[8]=.025;
  vine(d,u,1.851,z+.217,f.id,3);
 }
 send('Sea grape planter');
}
function shade(p,z){
 const {d,w,send,tone,f,garden}=p;
 const u=Math.min(w-.17,2.465),L=1.84;
 for(const e of [-1,1]){
  const q=u*e;
  for(const v of [z-L,z+L]){
   d(q-.113,0,v-.114,q+.113,.201,v+.114,55);
   d(q-.071,.201,v-.071,q+.071,2.527,v+.071,40);
  }
  d(q-.084,2.527,z-L-.21,q+.084,2.71,z+L+.21,9);
  const v=z+e*L;
  d(-u+.084,2.55,v-.082,u-.084,2.706,v+.082,40);
 }
 // Slatted pergolas along Ocean Drive. Some have a rolled-back sail
 // spanning the inner bays. Others are open to the sun, with a vine
 // trailing down a bright outside corner.
 const n=garden?9:15,top=garden?2.885:2.81;
 // A box beam has a lighter core than a solid rafter. The open and
 // canvas-covered spans keep the old load on each set of four feet.
 const core=f.style==='villa'?.967:f.id===3?.74:f.id===9?.913:f.use==='hotel'?.865:.843;
 for(let i=0;i<n;i++){
  const x=-u+2*u*i/(n-1),a=garden?.081:.055;
  const beam=d(x-a,2.71,z-L-.305,x+a,top,z+L+.305,garden?41:9);
  if(garden)beam[8]=core;
 }
 if(garden){
  const edge=z+L+.305;
  const side=f.id%2?1:-1;
  d(-u-.087,2.643,edge-.075,u+.087,2.71,edge,9);
  vine(d,side*(u-.711),2.71,edge+.09,f.id,4);
  p.trellis={edge,side,u};
  vine(d,-side*(u-.711),2.71,edge+.09,f.id+3,4);
  if(f.id%3!==1){
   for(let k=0;k<5;k++){
    const reach=L*(.82+.166*Math.cos(1.5*k+f.id));
    const left=u*(k/4-1)+(side>0?.68*u:.08);
    d(left,top,z-L-.18,left+u*.216,top+.048,z+reach,k%2?39:f.id===3?62:39)[10]=1024;
   }
  }
 }else if(f.style!=='villa'||f.id%2){
  const l=u+.095;
  for(let k=0;k<11;k++){
   const a=-l+k*2*l/11,b=a+2*l/11;
   d(a,2.81,z-L-.12,b,2.853,z+L+.32,k%2?39:tone);
   d(a,2.49+.112*Math.abs(Math.sin(k*1.7)),z+L+.32,b,2.853,z+L+.377,k%2?39:tone);
  }
 }
 for(let i=-1;i<2;i++){
  const x=i*u*.59,h=i?2.22:2.09;
  d(x-.021,h,z+L-.018,x+.021,2.55,z+L+.018,55);
  d(x-.104,h-.134,z+L-.101,x+.104,h,z+L+.101,18);
 }
 send('Teak cabana','awning');
}
function bar(p){
 const {d,send,w,tone}=p,z=-1.46,r=Math.min(1.71,w-.35);
 shade(p,z-.33);
 d(-r,0,z-.39,r,.955,z+.39,40);
 const reeds=p.garden?8:15;
 for(let j=0;j<reeds;j++){
  const l=-r+2*r*j/reeds;
  d(l+.047,.07,z+.39,l+2*r/reeds,.91,z+.442,9);
 }
 d(-r-.074,.955,z-.463,r+.074,1.015,z+.56,55);
 if(p.garden){
  d(-r-.117,1.015,z-.352,r+.117,1.094,z+.468,45);
  d(-r-.052,1.015,z-.498,r+.052,1.094,z-.352,45);
  d(-r-.052,1.015,z+.468,r+.052,1.094,z+.614,45);
 }else d(-r-.117,1.015,z-.498,r+.117,1.094,z+.614,45);
 for(let i=-2;i<=2;i++)bottle(d,r*i*.387,1.094,z-.244,[35,34,23,62,35][i+2]);
 send('Daiquiri bar');
 for(const e of [-1,0,1]){
  const x=e*r*.724,v=z+1.085;
  d(x-.185,0,v-.19,x+.185,.055,v+.19,11);
  d(x-.048,.055,v-.048,x+.048,.727,v+.048,55);
  d(x-.229,.727,v-.218,x+.229,.847,v+.218,e?tone:39);
  send('Bar stool');
 }
}
// A single sloping canvas back held in pitched steel rails. Each sling,
// neck roll and towel still breaks away from its own chair.
function sling(d,x,z,tone){
 for(const e of [-1,1]){
  const a=x+e*.323;
  d(a-.034,0,z-.68,a+.034,.29,z-.61,55);
  d(a-.034,0,z+.58,a+.034,.29,z+.65,55);
  d(a-.034,.29,z-.966,a+.034,.365,z+.94,55);
  const rail=d(a-.028,.365,z-.98,a+.028,.948,z-.35,29);
  rail[10]=6;rail[8]=.014;
 }
 d(x-.289,.29,z-.35,x+.289,.366,z+.93,39)[10]=1024;
 const cloth=d(x-.295,.365,z-.98,x+.295,.928,z-.35,39);
 cloth[10]=1025;cloth[8]=.067;
 d(x-.254,.928,z-1.019,x+.254,1.019,z-.845,39);
 d(x-.296,.366,z+.287,x+.296,.409,z+.637,tone)[10]=1024;
 d(x-.296,.409,z+.337,x+.296,.422,z+.371,41);
 d(x-.296,.409,z+.553,x+.296,.422,z+.588,41);
}
function solarium(p,n){
 const {d,send,w,depth,tone}=p;
 const z=Math.min(p.garden?3.54:2.407,depth-1.387),stride=Math.min(1.42,(2*w-.98)/(n-1));
 for(let i=0;i<n;i++){
  const x=(i-(n-1)*.5)*stride;
  if(p.garden)sling(d,x,z,i%2?46:tone);
  else deckchair(d,x,z,i%2?39:tone);
  send('Sun lounger');
 }
 const x=-stride*(n-2)*.5;
 d(x-.21,0,z-.205,x+.21,.413,z+.205,9);
 d(x-.239,.413,z-.237,x+.239,.471,z+.237,41);
 bottle(d,x-.094,.471,z,35);
 d(x+.01,.471,z-.105,x+.206,.489,z+.129,57);
 send('Drinks table');
}
function daybed(p){
 const {d,send,w,tone}=p;
 const width=Math.min(w-.417,1.821),z=-1.94;
 shade(p,z);
 d(-width,0,z-1.21,width,.263,z+1.21,40);
 d(-width-.017,.263,z-1.24,width+.017,.474,z+1.24,39);
 d(-width,.474,z+.43,width,.528,z+1.177,tone);
 for(const sign of [-1,1]){
  const x=sign*width*.5;
  d(x-width*.45,.474,z-1.12,x+width*.45,.719,z-.596,41);
  d(x-.245,.474,z-.596,x+.245,.767,z-.324,sign<0?62:38);
 }
 send('Terrace daybed');
}
// The porcelain shell stands directly on the deck. Nested chords of
// the basin and its water share one set of stations. More are placed
// at the round ends, so a larger bath can use fewer spans than the old
// three concentric rings. A hole exposes the true water pressure here.
function spa(p,lounge=false){
 const {d,send,x,f,w,depth}=p;
 const z=lounge?-2.976:-1.346;
 const r=Math.min(2.403,w-.273,depth+(lounge?-3.173:-2.52));
 const R=r+.184,H=1.0625,base=.15;
 const n=26;
 for(let j=0;j<n;j++){
  const l=R*Math.sin((j/n-.5)*Math.PI),u=R*Math.sin(((j+1)/n-.5)*Math.PI);
  const v=.5*(l+u),a=Math.sqrt(R*R-v*v),b=Math.sqrt(Math.max(0,r*r-v*v));
  if(!b)d(-a,0,z+l,a,H,z+u,41);
  else{
   d(-a,0,z+l,-b,H,z+u,41);
   d(-b,0,z+l,b,base,z+u,62);
   d(b,0,z+l,a,H,z+u,41);
  }
 }
 const bowl=send('Rooftop plunge pool','tank');
 const [X,Z]=relative(f,x,z);
 // Cover the whole floor with 37 samples across its diameter. The
 // half-cell overhang gives the outer points the same weight as the rest.
 const bath=cistern(bowl,X,yAt(f.floors)+base,Z,r,H-base-.0525);
 bath.floorPitch=(r-.036)/18.5;
 for(let j=0;j<4;j++){
  const h=(j+1)*H/5,v=z+R+.02+(3-j)*.338;
  d(-.864,0,v,.864,h-.044,v+.338,9);
  d(-.881,h-.044,v,.881,h,v+.338,41);
 }
 send('Pool steps');
 for(let j=0;j<4;j++){
  const h=base+(j+1)*(H-base)/5,v=z+r-1.22+j*.264;
  d(-.37,h-.045,v,.37,h,v+.264,41);
  for(const x of [-.314,.314])d(x-.022,base,v+.091,x+.022,h-.045,v+.152,55);
 }
 send('Submerged ladder');
}
// A louvred chiller, cold-return trunk and exposed copper pair.
function chiller(p,z){
 const {d,send,sign}=p;
 for(const k of [-1,1]){
  const q=k*.93;
  d(q-.105,0,z-.74,q+.105,.173,z+.733,29);
 }
 d(-1.211,.173,z-.72,1.211,1.188,z+.72,54)[8]=.019;
 d(-1.094,.277,z+.72,1.094,1.105,z+.746,56);
 for(let k=0;k<8;k++){
  const y=.285+k*.107;
  d(-1.105,y,z+.746,1.105,y+.041,z+.803,36);
 }
 for(const e of [-1,1]){
  const v=e*.573;
  cylinder(d,v,1.188,z,.474,.046,29,10);
  for(let i=-3;i<=3;i++){
   const a=i*.119,r=Math.sqrt(.474**2-a*a);
   d(v+a-.018,1.234,z-r,v+a+.018,1.267,z+r,54);
  }
 }
 d(-.212,.519,z-1.915,.212,.992,z-.72,36)[8]=.034;
 d(-.212,0,z-2.39,.212,.992,z-1.915,36)[8]=.034;
 for(let j=0;j<4;j++){
  const u=z-.819-j*.332;
  d(-.242,.9915,u-.061,.242,1.043,u,54);
 }
 for(const j of [.5,.664]){
  const x=j*sign;
  d(x-.036,.366,z-1.652,x+.036,.43,z-.72,24);
  d(x-.036,0,z-1.724,x+.036,.43,z-1.652,24);
 }
 send('Cooling plant','trim');
}
function generator({d,send}){
 const z=2.215;
 d(-1.329,0,z-.598,1.329,.154,z+.598,11);
 d(-1.246,.154,z-.555,.445,1.201,z+.555,35)[8]=.067;
 d(-1.273,1.201,z-.58,.471,1.258,z+.58,54);
 for(let i=0;i<10;i++){
  const u=-1.131+i*.083;
  d(u,.29,z+.555,u+.048,1.052,z+.591,29);
 }
 d(-.851,1.258,z-.136,-.735,1.688,z-.021,11);
 d(-.886,1.688,z-.178,-.702,1.743,z+.024,29);
 d(-.282,.706,z+.555,.319,1.054,z+.627,54);
 d(-.203,.779,z+.627,.133,.959,z+.642,56);
 d(.184,.781,z+.627,.266,.84,z+.648,53);
 send('Standby generator','trim');
 // The red cylinder itself carries fuel and can trigger another blast.
 cylinder(d,.882,.154,z,.352,.07,29,8);
 cylinder(d,.882,.224,z,.334,.86,17,12);
 cylinder(d,.882,1.084,z,.349,.061,54,8);
 d(.831,1.145,z-.041,.936,1.247,z+.045,55);
 d(.774,1.247,z-.026,.992,1.278,z+.038,32);
 send('Diesel reservoir','prop');
}
// Louvred roof lanterns enclose the radio plant. Twin solar
// canopies follow the roof's actual equipment bays. The middle stair,
// the foot of the antenna and both ends of the roof remain accessible.
// Lantern height, fore and aft shade heights, cap profile, finish,
// and the concrete fraction in the hollow ballast box under the mast.
const crowns={
 ATLANTIC: [5.95,2.84,3.32,[.51,.78,1,.87,.62],56,.64792],
 CHANNEL:  [5.66,3.31,2.75,null,11,.7845],
 BISCAYNE: [6.82,3.08,3.08,[.48,.62,.74,.87,1],11,.61606],
 DELTA:    [7.09,3.2,0,[1,.93,.69,.93,1],56,.68307],
 BRICKELL: [6.59,2.91,0,null,56,.7709],
 FREEDOM:  [5.4,3.43,0,[1,.87,.75,.66,.48],36,.71112],
 METRO:    [5.81,2.78,0,null,11,.81547],
 PEARL:    [5.59,0,3.04,[.74,.93,1,.93,.74],56,.63485]
};
// A folded aluminium screen weighs only as much as its sheet stock.
// Its thickness is carried on the physical pieces after an impact too.
function facing(a,t=.00092){
 a[8]=t*80/Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2]);
}
function lantern({d,send,f,w},z,[high,,,profile,paint,ballast]){
 const r=Math.min(w-.16,3.48),v=1.2625,base=2.1375;
 d(-.594,0,z-.584,.594,.261,z+.584,6)[8]=ballast;
 // The trunk carries the radio feed and projects through the soffit.
 for(const e of [-1,1]){
  const u=e*.54375,t=z+e*.51875;
  facing(d(u-.00625,.261,z-.5125,u+.00625,base,z+.5125,36),.0024);
  facing(d(-.55,.261,t-.00625,.55,base,t+.00625,56),.0021);
 }
 // The two end bays continue to the deck as folded steel piers.
 // Their returns line up with the vent covers and leave both service
 // aisles open on either side of the central feed.
 for(const e of [-1,1]){
  const x=e*r,u=e*r*.60;
  facing(d(x-.00625,0,z-v,x+.00625,base,z+v,11),.00057);
  for(const k of [-1,1]){
   const t=z+k*(v-.19);
   facing(d(e<0?x+.00625:u,0,t-.00625,e<0?u:x-.00625,base,t+.00625,56),.00133);
  }
 }
 facing(d(-r-.113,base,z-v-.19,r+.113,base+.0125,z+v+.19,36),.0015);
 const start=base+.0125;
 let mast=0;
 if(profile){
  // A set of full-depth plate fins carries the stepped flashing. The
  // cover of each vent is independent of the one on the other side.
  const pitch=2*r/profile.length;
  for(let i=0;i<profile.length;i++){
   const a=-r+i*pitch,b=a+pitch,h=start+profile[i]*(high-start);
   if(profile[i]===1)mast=(a+b)*.5;
   facing(d(a,start,z-v,a+.0125,h,z+v,i?36:11),i?.0012:.00048);
   for(const e of [-1,1]){
    const t=z+e*(v-.19);
    facing(d(a+.0125,start,t-.00625,b,h,t+.00625,paint),paint===11?.00042:.00092);
   }
   facing(d(a,h,z-v-.074,b,h+.0125,z+v+.074,54),.0015);
  }
  facing(d(r,start,z-v,r+.0125,start+profile[profile.length-1]*(high-start)+.0125,z+v,11),.00048);
 }else{
  // The studios have a sequence of three setback galleries instead.
  // Box returns stop at the faces so that all four corners stay solid.
  let y=start;
  const steps=f.name==='CHANNEL'?[1,.72,.65]:f.name==='METRO'?[1,.92,.43]:[1,.82,.68];
  for(let j=0;j<3;j++){
   const q=r*steps[j],k=v*steps[j],t=start+(high-start)*(j+1)/3;
   for(const e of [-1,1]){
    const x=e*(q-.00625),u=z+e*(k-.00625);
    facing(d(-q,y,u-.00625,q,t,u+.00625,paint),paint===11?.00042:.00092);
    facing(d(x-.00625,y,z-k+.0125,x+.00625,t,z+k-.0125,11),.00042);
   }
   facing(d(-q-.146,t,z-k-.147,q+.146,t+.0125,z+k+.147,54),.00145);
   y=t+.0125;
  }
 }
 const foot=high+.0125,top=4.6+f.id%4*1.16+3.865;
 for(let j=0;j<3;j++){
  const a=foot+(top-foot)*j/3,b=foot+(top-foot)*(j+1)/3,k=.086-j*.019;
  facing(d(mast-k,a,z-k,mast+k,b,z+k,j===1?41:32),.0054);
 }
 d(mast-.14,top,z-.14,mast+.14,top+.292,z+.14,52);
 send('Radio beacon','trim');
}
function canopy({d,send,w},z,h){
 const a=Math.min(w-.058,3.49),b=1.6875;
 // Four feet occupy the outer corners of the original solar stand.
 // Twin box beams carry the panels and a strip of light under the edge.
 for(const e of [-1,1]){
  const x=e*1.9375,t=z+e*.85;
  for(const k of [-1,1]){
   const v=z+k*.85;
   facing(d(x-.00625,0,v-.291,x+.00625,h-.15,v+.291,36),.00125);
  }
  facing(d(x-.0375,h-.15,z-b,x+.0375,h-.0125,z+b,11),.0014);
  facing(d(-a+.15,h-.1125,t-.0375,-1.975,h-.0125,t+.0375,41),.0032);
  facing(d(1.975,h-.1125,t-.0375,a-.15,h-.0125,t+.0375,41),.0032);
 }
 facing(d(-a,h-.0125,z-b,a,h,z+b,54),.00092);
 for(const sign of [-1,1]){
  const x=sign*(a+.00625),v=z+sign*(b+.00625);
  facing(d(x-.00625,h-.175,z-b,x+.00625,h+.0375,z+b,36));
  facing(d(-a-.0125,h-.175,v-.00625,a+.0125,h+.0375,v+.00625,36));
  facing(d(-1.85,h-.075,v-sign*.0625-.0125,1.85,h-.0125,v-sign*.0625+.0125,18),.001);
 }
 // Full-length photovoltaic modules, each on its own cuttable sheet.
 for(let i=0;i<6;i++)for(let j=0;j<2;j++){
  const x=-a+2*a*i/6,t=z-b+b*j;
  facing(d(x+.021,h,t+.02,x+a/3-.021,h+.0125,t+b-.02,56),.0011);
 }
 send('Solar array','fixture');
}

function antenna(p,z){
 const {d,send,f}=p;
 if(crowns[f.name])return lantern(p,z,crowns[f.name]);
 const y=4.6+f.id%4*1.16;
 d(-.594,0,z-.584,.594,.261,z+.584,6);
 d(-.158,.261,z-.158,.158,y,z+.158,11);
 for(let i=0;i<3;i++){
  const h=y-1.7-i*.748;
  d(-1+i*.08,h,z-.084,-.158,h+.071,z+.084,54);
  d(.158,h,z-.084,1-i*.08,h+.071,z+.084,54);
  for(const e of [-1,1]){
   const x=e*(1-i*.08);
   d(x-.044,h-.286,z-.062,x+.044,h+.342,z+.062,34);
  }
 }
 for(let i=0;i<5;i++){
  const h=y+i*.773;
  d(-.071,h,z-.069,.071,h+.773,z+.069,i%2?41:32);
 }
 d(-.14,y+3.865,z-.14,.14,y+4.157,z+.14,52);
 send('Radio beacon','trim',true);
}
function collectors(p,z){
 const {w,d,send,f}=p;
 const crown=crowns[f.name];
 if(crown)return canopy(p,z,crown[z<2?1:2]);
 const n=w>2.8?3:2;
 for(let j=0;j<n;j++){
  const x=(j-(n-1)*.5)*1.419;
  for(const k of [-1,1]){
   const u=x+k*.52;
   d(u-.047,0,z-.92,u+.047,.58,z+.91,54);
  }
  d(x-.682,.58,z-1.11,x+.682,.658,z+1.11,54);
  for(let i=0;i<3;i++)for(let k=0;k<5;k++){
   const q=x-.639+i*.431,v=z-1.071+k*.428;
   d(q,.658,v,q+.411,.704,v+.41,33);
  }
 }
 send('Solar array','fixture');
}
function court(p){
 const {d,w,depth,send}=p;
 const a=Math.min(w-.22,2.737),b=Math.min(depth-1.032,5.03);
 d(-a-.15,0,-b-.471,a+.15,.049,b+.471,35);
 d(-a,.049,-b,a,.068,b,33);
 for(let i of [-1,1]){
  const k=i*(a-.045),z=i*(b-.045),u=i*(b-1.391);
  d(k-.045,.068,-b,k+.045,.081,b,22);
  d(-a+.09,.068,z-.045,a-.09,.081,z+.045,22);
  d(-a+.09,.068,u-.035,a-.09,.081,u+.035,22);
  d(-.033,.068,Math.min(u,z)+.045,.033,.081,Math.max(u,z)-.045,22);
  const q=i*(a+.066);
  d(q-.032,.049,-.039,q+.032,.978,.039,29);
 }
 for(let j=0;j<10;j++){
  const y=.122+j*.079;
  d(-a-.04,y,-.018,a+.04,y+.023,.018,56);
 }
 d(-a-.04,.912,-.038,a+.04,.971,.038,39);
 send('Pickleball court','trim',true);
}
// One Bay's upper landing remains open below the helideck. An outside
// stair reaches the apron, with a second return wide enough to turn on.
function helideck(s,f){
 const d=floorPen(f,f.floors),H=3.65,r=6.08;
 const send=(tag,kind,slot,cut=false)=>fit(s,f,d,f.floors,kind,tag,slot,cut);
 for(const e of [-1,1]){
  const x=e*4.43;
  for(let i of [-1,1]){
   const z=i*4.16;
   d(x-.226,0,z-.225,x+.226,H-.52,z+.225,11);
   d(x-.437,H-.52,z-.449,x+.437,H-.301,z+.449,54);
  }
  d(x-.243,H-.301,-r,x+.243,H-.155,r,11);
  send('Helipad support','trim',1+e);
 }
 // Separate plate and paint sections follow a sheared-off edge.
 for(let j=-16;j<16;j++){
  const l=j*r/16,h=(j+1)*r/16,t=(h+l)*.5;
  const q=Math.min(r,10.04-Math.abs(t));
  d(-q,H-.155,l,q,H-.034,h,54)[8]=.17;
  d(-q,H-.034,l,q,H,h,43);
  for(const e of [-1,1]){
   const x=e*(q-.17);
   d(x-.089,H,l,x+.089,H+.022,h,23);
  }
 }
 send('Octagonal helideck','trim',1,true);
 // Gold perimeter and international white H. No floating letters.
 cylinder(d,0,H,0,4.523,.024,23,46,4.24);
 for(const e of [-1,1]){
  const x=e*1.146;
  d(x-.345,H,-2.173,x+.345,H+.026,2.173,22);
  for(const z of [-5.828,5.828]){
   const u=e*3.744;
   d(u-.13,H,z-.13,u+.13,H+.095,z+.13,11);
   d(u-.085,H+.095,z-.085,u+.085,H+.209,z+.085,53);
  }
  const v=e*5.62;
  for(const z of [-3.689,3.689]){
   d(v-.074,H,z-.074,v+.074,H+.116,z+.074,11);
   d(v-.059,H+.116,z-.059,v+.059,H+.239,z+.059,e>0?52:53);
  }
 }
 d(-.801,H,-.348,.801,H+.026,.348,22);
 send('Landing lights','fixture',1);
 const x=r+.819,step=H/20;
 for(let k=0;k<20;k++){
  const z=3.727-k*.285,y=step*(k+1);
  d(x-.784,Math.max(0,y-step-.047),z-.285,x+.784,y-.046,z,54);
  d(x-.784,y-.046,z-.285,x+.784,y,z,43);
 }
 // Smooth black handrail. The 75 mm tube follows the 20 risers,
 // with each stanchion fastened to its outside face.
 const q=x+.701;
 for(let k=0;k<=20;k+=4){
  const z=3.727-k*.285,y=step*(k+1)+.7325;
  const u=z+(k===20?.036:-.036);
  d(q+.0375,step*Math.min(k+1,20),u-.025,q+.08,y+.053,u+.025,54);
  if(k===20)break;
  const rail=d(q-.0375,y,z-1.14,q+.0375,y+step*4+.075,z,29);
  rail[10]=f.side===1?6:5;
  rail[8]=4*.0035*(.075-.0035)*Math.hypot(1.14,step*4)/(.075*1.14*(step*4+.075));
 }
 const end=3.727-20*.285;
 d(r,H-.17,end-1.625,x+.784,H,end,43);
 for(const a of [r+.09,x+.691]){
  d(a-.062,0,end-1.503,a+.062,H-.17,end-1.379,11);
 }
 d(x+.677,H,end-1.587,x+.748,H+.909,end,10);
 d(x+.659,H+.909,end-1.587,x+.775,H+.99,end,54);
 d(r,H,end-1.587,x+.677,H+.909,end-1.514,10);
 d(r,H+.909,end-1.607,x+.659,H+.99,end-1.496,54);
 send('Helipad stair','stair',2);
}
export function roof(s,f){
 cornice(s,f);
 if(f.name==='ONE BAY'){helideck(s,f);return;}
 // No two adjacent terraces use the same silhouette. Split loose
 // furniture from the fabric and fittings it stands beside.
 const left=wing(s,f,f.id%2?-1:1),right=wing(s,f,-left.sign);
 const garden=f.use==='resort'||f.use==='hotel'||f.use==='jazz'||f.use==='cafe'||f.use==='gelato';
 if(f.style==='sail'||f.use==='spa'){
  spa(left);
  bar(right);
  solarium(right,3);
  planter(left,0,-left.depth+.53,1.409);
 }else if(garden||f.style==='villa'){
  if(f.use==='cafe'||f.use==='jazz'||f.id%3===0)bar(left);
  else daybed(left);
  if(f.id%4===1&&f.b>6)court(right);
  else{
   solarium(right,right.w>2.9?3:2);
   if(right.garden)spa(right,true);
   else if(f.id%3===1)collectors(right,-2.07);
   else planter(right,0,-right.depth+.849,right.w-.416);
  }
  if(f.b>5.5)planter(left,0,left.depth-1.009,left.w*.685);
 }else{
  chiller(left,-.91);
  if(f.id%2||f.style==='loft')generator(left);
  else collectors(left,2.299);
  if(f.use==='studio'||f.style==='glass'){
   antenna(right,-1.891);
   if(f.floors>9)collectors(right,1.975);
  }else if(f.id%5===0||f.name==='SPORT')court(right);
  else{
   collectors(right,-1.962);
   if(f.id%3)collectors(right,1.68);
   else generator(right);
  }
 }
}
