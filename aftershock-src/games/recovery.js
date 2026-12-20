// King Recovery, unit 27. A low-loader parked on Eighth Avenue.
// All dimensions below are whole 12.5 mm courses relative to the rear
// sill, X across the bed, Z toward the cab. The ramp is collision stock.
import {works} from '../solid/coach.js';
import {letters} from '../solid/kit.js';
import {dims,U} from '../solid/runs.js';

const X=15.85,Z=8.95;
const ox=Math.round(X*U),oz=Math.round(Z*U);
const steel=11,bulb=18,amber=23,iron=29,rust=30,yellow=31,red=32;
const cream=34,zinc=36,rubber=37,leather=46,glass=47,white=50,stop=52,chrome=54,black=56;
const signs=[-1,1];
const at=(x,y,z)=>[(ox+x)/U,y/U,(oz+z)/U];

// Horizontal chord lengths, with shared ends on either side of a ring.
function chord(r,h){return Math.round(Math.sqrt(Math.max(0,r*r-h*h)));}
function wheels(d,side){
 for(const z of [84,148,448]){
  const front=z===448,r=front?30:24,rim=front?18:15;
  d(-65,r-5,z-5,65,r+5,z+5,iron,165);
  for(const s of signs){
   const p=side(s);
   // The rear tandem sits below the deck. The power axle terminates
   // in a recessed steel dish with individual wheel nuts and vents.
   for(let j=-r;j<r;j++){
    const h=chord(r,j+.5),b=chord(rim,j+.5),y=r+j;
    p(65,y,z-h,89,y+1,z+h,rubber,155);
    if(!b)continue;
    p(89,y,z-b,91,y+1,z+b,zinc,119);
    const a=chord(rim-2,j+.5);
    if(a)p(91,y,z-a,92,y+1,z+a,iron,54);
    const c=chord(7,j+.5);
    if(c)p(92,y,z-c,94,y+1,z+c,chrome,31);
   }
   for(const [u,v] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const vent=rim-5;
    p(92,r+v*vent-1,z+u*vent-1,93,r+v*vent+1,z+u*vent+1,black);
    p(94,r+v*5-1,z+u*5-1,95,r+v*5+1,z+u*5+1,iron);
    p(94,r+4*u-4*v-1,z+4*v+4*u-1,95,r+4*u-4*v+1,z+4*v+4*u+1,iron);
   }
   p(94,r-3,z-3,96,r+3,z+3,steel);
   if(front){
    for(let j=-35;j<35;j+=2){
     const y=r+chord(35,j+1);
     p(81,y,z+j,93,70,z+j+2,black,18);
    }
    p(67,12,409,90,61,412,rubber);
   }
  }
 }
}
function loading(d,side){
 // Shallow traction courses span the full width. There are no open
 // wheel channels to snag a corner of the safe or a player's feet.
 for(let i=0;i<60;i++){
  const a=Math.round(i*4.4)-264,b=Math.round((i+1)*4.4)-264;
  const low=Math.max(0,i-4);
  d(-23,low,a,23,i+1,b,i%6===4?steel:iron,44);
  for(const s of signs){
   const p=side(s);
   p(23,low,a,88,i+1,b,i%6===4?zinc:steel,49);
   p(88,low,a,94,i+4,b,(i>>2)%2?yellow:black,27);
  }
 }
 // Continuous load floor. The wear strips and lashing pockets are
 // flush or entirely outboard of the 2.2 m clear width.
 d(-88,51,0,88,58,325,steel,59);
 for(const s of signs){
  const p=side(s);
  for(const [a,b,m] of [[0,1,black],[1,27,iron],[27,29,zinc],[73,75,zinc],[75,88,iron]])
   p(a,58,0,b,60,325,m,12);
  // Inlaid guides mark the clear load area. Nothing protrudes above
  // the running surface, even where a box slides across the paint.
  for(const [a,b,k] of [[0,71,73],[71,75,49],[75,94,69],[94,188,73],[188,207,69],[207,211,49],[211,325,73]]){
   p(29,58,a,k,60,b,steel,12);
   if(k<73)p(k,58,a,73,60,b,amber,12);
  }
  p(88,49,0,96,61,325,black,29);
  p(88,61,0,96,62,325,zinc,12);
  for(let j=0;j<7;j++){
   const z=10+45*j;
   p(96,53,z,97,58,z+27,j%2?cream:red,4);
   p(96,53,z+27,97,58,z+34,cream,4);
   // Forged D rings return to the side rail, never into the floor.
   for(const a of [z+7,z+15])p(90,62,a,93,67,a+2,iron,32);
   p(90,67,z+7,93,69,z+17,chrome,31);
  }
  for(const z of [2,84,148,228,306]){
   p(96,48,z,98,53,z+8,iron);
   p(98,49,z+1,99,52,z+7,bulb);
  }
  p(31,32,11,44,51,324,iron,126);
  // Rear outriggers, landing pads and exposed hydraulic cylinders.
  p(44,34,14,87,44,27,steel,89);
  p(72,15,14,84,34,26,yellow,88);
  p(75,4,17,81,15,23,chrome,68);
  p(68,0,11,88,4,29,rubber,129);
  p(58,25,4,93,42,13,black,21);
  for(const z of [62,75,88]){
   p(z-3,26,2,z+3,33,4,stop,5);
   p(z-1,27,1,z+1,32,2,red,4);
  }
  p(63,13,45,88,51,48,rubber);
  p(63,16,43,91,20,45,cream);
  // Stainless toolbox, latch, hinges and a lower tread.
  p(44,23,199,90,49,278,steel,32);
  p(90,25,201,92,47,276,chrome,21);
  p(92,32,233,93,40,245,black);
  p(93,35,235,94,38,243,zinc);
  for(const z of [208,258])p(92,25,z,93,27,z+10,black);
  p(44,26,283,85,46,321,rubber,51);
  for(const z of [286,310])p(85,26,z,87,46,z+4,chrome);
 }
 d(-87,37,0,87,49,4,iron,48);
 d(-70,42,4,70,51,11,steel,83);
 // Hazard chevrons face the driver coming up the ramp.
 d(-75,143,325,75,156,330,black,26);
 for(let j=0;j<5;j++)for(const s of signs){
  const p=side(s);
  for(let k=0;k<6;k++)p(2+j*14+2*k,143+2*k,324,9+j*14+2*k,145+2*k,325,yellow,4);
 }
}
function winch(d,side){
 // A transverse spool under the grille guard. The cable lays behind
 // the fairlead, entirely beyond the clear deck's forward edge.
 d(-58,60,286,58,67,325,black,64);
 for(const s of signs){
  const p=side(s);
  p(32,67,291,39,98,322,yellow,55);
  p(39,73,299,48,89,315,iron,44);
  p(48,76,302,51,86,312,chrome,51);
  for(let i=-18;i<18;i+=2){
   const w=chord(18,i+1);
   p(27,86+i,306-w,32,88+i,306+w,black,23);
  }
  p(19,60,282,25,79,286,iron,37);
  p(16,65,282,19,78,286,chrome,27);
 }
 for(let i=-13;i<13;i+=2){
  const w=chord(13,i+1);
  d(-27,86+i,306-w,27,88+i,306+w,steel,76);
 }
 for(let x=-27;x<27;x+=3){
  d(x,83,292,x+2,89,293,zinc,9);
  d(x,99,301,x+2,100,311,zinc,9);
 }
 d(-16,65,282,16,69,286,chrome,31);
 d(-16,74,282,16,78,286,chrome,31);
 d(-2,69,283,2,73,286,steel,58);
 d(-3,68,286,3,81,291,yellow,26);
 d(-3,81,286,3,86,292,iron,26);
 // Independent stands carry the work lamps and recovery legend.
 for(const s of signs){
  const p=side(s);
  p(75,60,325,85,205,334,black,46);
  p(79,65,323,83,141,325,yellow);
  p(62,178,319,86,199,325,iron);
  p(64,181,317,84,196,319,chrome);
  p(66,183,316,82,194,317,white);
  for(const x of [9,28,47,66])p(x,78,326,x+3,143,330,iron,26);
 }
 d(-75,60,325,75,78,334,steel,37);
 d(-75,156,325,75,177,334,black,33);
 d(-75,201,325,75,205,334,yellow,22);
 for(let j=0;j<5;j++)d(-75,87+j*14,330,75,89+j*14,333,zinc,18);
 letters((x,y,z,X,Y,Z,m)=>d(-X,y,-Z,-x,Y,-z,m,4),'RECOVERY',0,159,-325,2,cream,1,1);
}

function cab(d,side){
 // Ladder frame, differential, cab mounts and turbo diesel.
 d(-87,51,325,87,60,338,steel,58);
 for(const s of signs){
  const p=side(s);
  for(const z of [84,148])p(32,29,z-5,44,32,z+5,steel,93);
  p(30,42,324,44,51,338,iron,117);
  p(30,42,338,44,61,520,iron,117);
  p(30,35,443,44,42,453,steel,78);
  p(48,32,340,80,61,401,black,61);
  p(80,42,349,83,60,398,steel,24);
  for(const y of [27,45]){
   p(y===27?72:83,y,344,96,y+5,402,iron,36);
   p(96,y+1,344,97,y+4,402,chrome);
   for(let z=349;z<400;z+=7)p(84,y+5,z,95,y+6,z+3,zinc,15);
  }
 }
 d(-29,35,405,29,61,518,steel,218);
 d(-81,61,338,81,70,520,black,44);
 // Rear cab wall, three-piece roof and a clear view of the drum.
 d(-79,70,338,79,128,344,yellow,17);
 d(-79,175,338,79,194,344,cream,12);
 d(-44,128,340,44,175,342,glass);
 for(const s of signs){
  const p=side(s);
  p(44,128,338,79,175,344,cream);
  p(79,70,338,86,121,516,yellow,17);
  p(79,121,338,85,128,512,steel,14);
  p(79,128,338,85,187,355,cream);
  p(79,128,468,85,187,489,cream);
  p(79,187,338,85,194,489,cream);
  // Bonded side windows sit inside real rubber channels.
  p(80,128,355,84,132,468,rubber);
  p(80,183,355,84,187,468,rubber);
  p(80,132,355,84,183,358,rubber);
  p(80,132,465,84,183,468,rubber);
  p(81,132,358,83,183,431,glass);
  p(81,132,435,83,183,465,glass);
  p(80,132,431,84,183,435,black);
  // Two-tone service doors. A return of polished metal catches
  // the light at the belt line and on the stamped door handles.
  p(86,72,340,87,78,514,black);
  p(86,114,340,87,118,514,cream);
  p(86,118,340,87,120,514,chrome);
  for(const z of [350,468])p(86,78,z,87,114,z+1,iron);
  p(86,102,358,88,110,374,rubber);
  p(88,105,360,90,108,373,chrome);
  p(86,82,482,88,99,507,iron);
  for(const y of [85,89,93])p(88,y,484,89,y+2,505,zinc);
  const mark=(x,y,z,X,Y,Z,m)=>p(z,y,s>0?-X:x,Z,Y,s>0?-x:X,m,3);
  letters(mark,'KING',-s*412,96,86,2,black,1,1);
  letters(mark,'24H',-s*412,84,86,1,black,1,1);
  // Cab mirrors with separate heads, glass, arms and rubber boots.
  p(85,129,470,90,145,481,black);
  p(90,134,472,106,138,477,chrome,26);
  p(101,138,472,106,147,477,steel,27);
  p(96,144,477,112,175,484,black,15);
  p(98,147,476,110,171,477,chrome);
  p(98,146,484,110,149,485,amber);
  // Seat base, cushion, headrest, and the exposed mounting posts.
  p(18,70,362,58,83,400,iron,34);
  p(12,83,355,64,96,411,leather);
  p(13,96,354,63,140,365,leather);
  p(33,140,357,40,146,361,chrome);
  p(23,146,353,51,160,365,black);
 }
 // A raked, split front screen and cream pillars. Each glass return
 // shares the adjacent row's end, rather than a duplicate outer pane.
 for(let j=0;j<22;j++){
  const h=128+3*j,z=511-j;
  for(const s of signs){
   const p=side(s);
   p(2,h,z-2,74,h+3,z,glass);
   if(j>=2&&j<7){
    const x=8+11*(j-2);
    p(x,h,z,x+14,h+3,z+2,black,5);
   }
   p(74,h,z-3,79,h+3,z+1,rubber);
   p(79,h,489,85,h+3,z+2,cream);
  }
  d(-2,h,z-3,2,h+3,z+1,black);
 }
 d(-79,70,510,79,128,520,yellow,18);
 d(-79,121,505,79,128,510,black);
 d(-75,99,452,75,119,510,black,26);
 d(-85,194,338,85,199,496,cream,13);
 d(-82,199,341,82,202,492,cream,9);
 d(-78,202,346,78,204,487,cream,7);
 d(-86,186,496,86,192,508,black,23);
 d(-86,192,495,86,194,509,chrome,13);
 for(const x of [-71,-36,0,36,71]){
  d(x-5,186,508,x+5,192,510,iron);
  d(x-4,187,510,x+4,191,511,bulb);
 }
}
function nose(d,side){
 // Recessed radiator with chrome vanes, a split headlamp bowl
 // and amber corner reflectors behind the polished bull bar.
 d(-82,47,520,82,79,536,yellow,47);
 d(-43,56,536,43,69,537,black);
 for(const y of [58,62,66])d(-40,y,537,40,y+1,539,zinc,16);
 for(const s of signs){
  const p=side(s);
  p(48,56,536,59,67,538,iron);
  p(51,59,538,56,64,540,rust);
  for(let j=0;j<6;j++)p(61+2*j,53+3*j,536,69+2*j,56+3*j,537,red,5);
 }
 d(-82,79,520,82,117,529,yellow,21);
 d(-79,117,520,79,122,527,cream);
 d(-47,75,536,47,80,538,chrome,28);
 d(-47,80,529,47,115,534,iron,34);
 for(let i=0;i<7;i++)d(-44,82+4*i,534,44,84+4*i,536,chrome,14);
 d(-9,91,536,9,102,538,black);
 d(-7,95,538,7,98,540,cream);
 for(const s of signs){
  const p=side(s);
  p(49,79,529,82,103,534,black);
  p(51,81,534,80,101,535,chrome);
  for(const x of [52,65])p(x,85,535,x+11,99,537,white);
  p(52,82,535,78,85,537,amber);
  p(82,80,518,85,100,529,amber);
  p(45,37,503,79,61,520,black,55);
  p(47,28,520,76,47,536,iron,105);
  p(69,38,546,84,42,548,white);
  p(34,23,540,41,32,545,rust,68);
 }
 d(-89,32,536,89,47,546,chrome,86);
 d(-89,47,536,89,51,545,rubber,35);
 d(-88,27,536,88,32,540,black);
 d(-16,33,546,16,45,548,black);
 letters(d,'K-27',0,35,548,1,cream,1,1);
}
function beacons(d,side){
 // Four incandescent cartridges under two amber covers with a
 // central black speaker housing. Blink points sit at lens centres.
 for(const s of signs){
  const p=side(s);
  p(43,204,372,57,210,393,iron,41);
 }
 d(-70,210,371,70,212,395,black,22);
 d(-70,212,371,70,213,395,chrome,15);
 d(-18,213,373,18,222,393,iron,17);
 d(-70,222,371,70,224,395,black,22);
 const blink=[];
 for(const s of signs){
  const p=side(s);
  for(const x of [19,44]){
   p(x,213,373,x+24,222,393,amber,9);
   p(x+2,214,372,x+22,221,373,bulb,4);
   p(x+2,214,393,x+22,221,394,bulb,4);
   for(const k of [4,11,18]){
    p(x+k,214,371,x+k+1,221,372,amber,3);
    p(x+k,214,394,x+k+1,221,395,amber,3);
   }
   blink.push(at(s*(x+12),217.5,383));
  }
  p(68,214,375,70,221,391,bulb,4);
 }
 return blink;
}
export function recoveryTruck(){
 const builder=works(X,0,Z,0);
 const d=(x,y,z,u,v,w,m,skin)=>builder(x/U,y/U,z/U,u/U,v/U,w/U,m,skin);
 const side=s=>(x,y,z,u,v,w,m,skin)=>d(s<0?-u:x,y,z,s<0?-x:u,v,w,m,skin);
 wheels(d,side);
 loading(d,side);
 winch(d,side);
 cab(d,side);
 nose(d,side);
 const blink=beacons(d,side);
 const runs=builder.take();
 return {runs,blink,pickup:at(0,60,141),
  bed:[...at(-88,60,0),...at(88,240,282)],
  ramp:[...at(-88,0,-264),...at(88,60,0)],bounds:dims(runs).map(k=>k/U)};
}
