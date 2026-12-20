// Sweet Hollow • five-bay, side-gabled Colonial. The datum is the middle
// of the principal block. The carriage wing has its own shorter frame.
import {pen,stock,gauges,cylinder} from '../../solid/kit.js';
import {cell,S,merge} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {
 coffeeMaker,toaster,coffeeCup,fruitBowl,backsplash,teaTowel,fridgeNotes,
 coastalPrint,shoreStudy,fireLog,pillow,library,houseplant,coffeeTable,
 closet,bedRug,mirror,toiletries,towelBar
} from './interiorDetails.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {readingLamp} from '../../solid/suites.js';

const floor=.6, storey=3.15, ceiling=2.9, upper=floor+storey, eave=upper+storey;
const foot=2.25, tread=.3, rise=.175, steps=17, landing=foot-steps*tread;
const left=-1.7, right=.025;
const axes=[-6.6875,-1.85,1.85,6.6875], rows=[-4.8875,.5,4.8875];

// Fit profiles in lattice coordinates, after applying the gauge of the
// original stock. A mitre, recessed jamb or stud must own its cells once.
function fit(s,d,f,kind,seat,bay,tag,against){
 const pieces=stock(gauges(d.take(),kind),against);
 return s.add(kind,kind==='wall'||kind==='trim'||kind==='sash'?merge(pieces):pieces,f,seat,{bay,tag});
}
function post(s,d,f,level,bay,x,z,h,bearings,r=.1125,strength=2.8e6){
 // Painted timber is also the exposed jamb of a framed wall bay.
 d(x-r,0,z-r,x+r,h,z+r,41);
 const p=d.send(s,'post',f,level,bay,{strength});
 bearings.push(p.bounds);
}
function structure(s,f,l){
 const d=pen(f.x,floor+l*storey,f.z),bearings=[];
 for(let j=0;j<3;j++)for(let i=0;i<4;i++)
  post(s,d,f,l,Math.min(i,2)+3*Math.min(j,1),axes[i],rows[j],ceiling,bearings,j===1&&(i===1||i===2)?.1:.1125,l?1.6e6:2.8e6);
 // The centre bays wrap the actual opening. Nothing bridges the
 // well, including the plaster ceiling and finished flooring.
 const X=[-6.8,-1.85,1.85,6.8],Z=[-5,.5,5];
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const bay=3*j+i,x=X[i],z=Z[j],u=X[i+1],v=Z[j+1];
  if(!l){
   d(x,-.45,z,u,-.05,v,20)[8]=.36;
   d(x,-.05,z,u,0,v,bay===2?45:9);
   d.send(s,'slab',f,0,bay,{tag:'Stone foundation'});
  }
  function joists(a,b,A,B){
   d(a,ceiling,b,A,ceiling+.025,B,12);
   d(a,ceiling+.025,b,A,storey-.0375,B,8)[8]=.37;
   d(a,storey-.0375,b,A,storey,B,l?8:bay===2?45:9);
  }
  if(!l&&i===1){
   const first=j?z:landing,last=j?foot:v;
   joists(x,first,left,last);joists(right,first,u,last);
   if(j)joists(x,foot,u,v);else joists(x,z,u,landing);
  }else joists(x,z,u,v);
  d.send(s,'slab',f,l+1,bay,{tag:l?'Attic deck':'Oak floor and joists'});
 }
 return bearings;
}

// Double-hung six-over-six. The applied bars lie in two thin planes
// against the glass. Upper and lower lights have separate glass sheets.
function windowBay(s,f,l,d,x,low,high,bay,shutters,curtains,lift,tilt){
 const a=x-.65,b=x+.65,L=a+.075,R=b-.075,m=(low+high)/2;
 for(const u of [a-.075,R])d(u,low+.075,-.225,u+.15,high,.075,41);
 d(L,m-.0375,-.15,R,m+.0375,-.0875,41);
 d(L,high-.075,-.15,R,high,.0125,41);
 for(const y of [low+.075,m+.0375]){
  const top=y+(high-low)*.5-.1125;
  d(L,y,-.1125,R,top,-.0875,10);
  d(L,(top+y)/2-.0125,-.05,R,(top+y)/2+.0125,-.025,41);
 }
 for(const u of [x-.2,x+.175])d(u,low+.075,-.0875,u+.025,high-.075,-.05,41);
 d(L,m-.0375,-.05,R,m+.0375,.0125,41);
 // A single through sill projects to both the interior and the street.
 d(a-.0875,high,0,b+.0875,high+.1,.0875,41);
 d(a-.1375,high+.1,0,b+.1375,high+.1375,.125,41);
 d(a-.075,low,-.30,b+.075,low+.075,.15,41);
 d(a,low-.0875,-.25,b,low,-.225,41);
 d.send(s,'sash',f,l,bay,{tag:'Divided light sash'});
 if(shutters){
  // Each shutter has its own jamb. A surviving post may hold only one.
  for(const u of [a-.525,b+.1]){
   d(u,low,.025,u+.425,high,.0875,35);
   for(const y of [low+.0875,m+.0375])
    d(u+.05,y,.0875,u+.375,y+(high-low)*.5-.125,.1125,60);
   d(u+.1625,low+.125,.1125,u+.2625,low+.15,.1375,29);
   d.send(s,'trim',f,l,bay,{tag:'Bottle-green shutter'});
  }
 }
 // Fluted casing, backband and a returned cap on the room face. Leave
 // the glass, sash and dressing on separate carriers when a pane breaks.
 for(const u of [a-.075,b-.025]){
  d(u,low+.075,-.2625,u+.1,high,-.225,41);
  const bead=u+(u<x?0:.075);
  d(bead,low+.075,-.275,bead+.025,high,-.2625,41);
 }
 d(a-.075,high,-.2625,b+.075,high+.0875,-.225,41);
 d(a-.1125,high+.0875,-.3,b+.1125,high+.125,-.225,41);
 for(const u of [a-.1375,b+.075])d(u,low,-.3,u+.0625,low+.075,-.225,41);
 venetianBlinds(d,L,low+.0875,R,high,-.15,.075,{lift,tilt},41,46);
 if(curtains){
  // The hooks ride a bronze rod. Fabric opens out above and below
  // each tieback, with alternating pleats and a slightly uneven hem.
  d(x-.825,high+.125,-.375,x+.825,high+.1625,-.3375,55);
  for(const dir of [-1,1]){
   const fold=(a,y,z,b,Y,Z,m)=>dir<0?d(x-b,y,z,x-a,Y,Z,m):d(x+a,y,z,x+b,Y,Z,m);
   fold(.7,high+.125,-.3375,.75,high+.1625,-.225,55);
   fold(.825,high+.1125,-.4,.875,high+.175,-.3125,55);
   const linen=(u,v,y,Y,k)=>{
    const z=k%2?-.3875:-.3625;
    const cloth=fold(u,y,z,v,Y,z+.0375,39);
    cloth[8]=.054;cloth[10]=7;
   };
   for(let j=0;j<3;j++)linen(.575+j*.075,.65+j*.075,.125+.0125*j,high+.125,j);
   const fan=dir<0?.1125:.0875;
   for(let j=0;j<2;j++){
    const u=.575-j*fan;
    linen(u-fan,u,1.4375+.4625*j,high+.125,j+1);
    linen(u-fan,u,.125,.775-.3625*j,j+1);
   }
   fold(.5625,.975,-.4125,.8125,1.025,-.3875,l?46:60)[8]=.14;
  }
 }
 d.send(s,'trim',f,l,bay,{tag:curtains?'Casing, gathered linen and Venetian blind':'Casing and Venetian blind'});
}

// Openings use local horizontal coordinates and an outward-facing pen.
// Run whole courses above and below the openings, splitting only at
// reveals. The unbroken corner boards cover the ends of the laps.
function elevation(s,f,l,side,openings,bearings,tag){
 const long=side%2===0,edge=long?6.8:5,half=long?edge:4.775;
 const x=side===1?6.8:side===3?-6.8:0,z=side===0?5:side===2?-5:0;
 const d=pen(f.x+x,floor+l*storey,f.z+z,side);
 const cut=(lo,hi,y,Y,fn,margin=0)=>{
  let start=lo;
  for(const [a,b,bottom,top] of openings){
   if(b<=lo||a>=hi||top+(bottom?.1375:0)<=y||bottom>=Y)continue;
   const m=bottom?(y>=top?.0625:0):margin;
   if(a-m>start)fn(start,a-m);
   start=b+m;
  }
  if(start<hi)fn(start,hi);
 };
 let at=-half;
 for(const [a,b,low,top] of openings){
  d(at,0,-.225,a,ceiling,0,49);
  if(low)d(a,0,-.225,b,low,0,49);
  d(a,top,-.225,b,ceiling,0,49);
  at=b;
 }
 d(at,0,-.225,half,ceiling,0,49);
 // Butt the skirting and crown against the perpendicular walls.
 const cross=l?.55:-.5;
 const walls=long?[[-6.525,-2],[-1.7,1.7],[2,6.525]]:
  side===1?[[-half,cross-.15],[cross+.15,half]]:[[-half,half]];
 for(const [u,v] of walls){
  cut(u,v,0,.125,(a,b)=>d(a,0,-.25,b,.125,-.225,41),.0875);
  d(u,2.8,-.275,v,ceiling,-.225,41);
 }
 if(side===1&&!l){
  // Only the last returns of the common wall face the weather.
  for(const a of [-5,4.85])d(a,0,0,a+.15,storey,.0625,41);
  for(const a of [-4.85,4.2125])d(a,0,0,a+.6375,storey-.05,.025,41);
 }else{
  for(let j=0;j<15;j++){
   const y=.1375+j*.1875;
   cut(-edge+.15,edge-.15,y,y+.0375,(a,b)=>d(a,y,0,b,y+.0375,.025,12),.1375);
  }
  cut(-edge+.15,edge-.15,0,.1375,(a,b)=>d(a,0,0,b,.1375,.05,41),.1375);
  for(const a of [-edge,edge-.15])d(a,0,0,a+.15,storey,.0625,41);
  d(-edge+.15,ceiling,0,edge-.15,storey,.0375,41);
 }
 fit(s,d,f,'wall',l,openings[0]?.[4]??0,tag,bearings);
 for(const [a,b,low,top,bay,curtains] of openings){
  if(!low)continue;
  // Privacy glass gets a deeper drop. Daylight remains between real
  // blades even in the bath. Opposite rooms tip their slats differently.
  const key=(bay+side*3+l*2+Math.round((a+7)*4))%5;
  const lift=low>1.2?.22:(curtains?.68:.39)+key*.05;
  const tilt=[-.56,.34,0,-.32,.62][key];
  windowBay(s,f,l,d,(a+b)/2,low,top,bay,side===0,curtains,lift,tilt);
 }
}
function shell(s,f,l,posts){
 const light=(x,bay,drape=false,low=.8)=>[x-.725,x+.725,low,2.45,bay,drape];
 const south=[light(-5.325,3,true),light(-2.85,3,true),l?light(0,4):[-1.275,1.275,0,2.675,4],
              light(2.85,5,true),light(5.325,5,true)];
 elevation(s,f,l,0,south,posts,'South clapboards');
 elevation(s,f,l,2,
  [light(-4.3,2,false,l?1.35:1.125),light(0,1),light(4.3,0,true)],posts,'Garden wall');
 elevation(s,f,l,3,
  [light(-3.05,0),light(3.05,3)],posts,'West gable wall');
 elevation(s,f,l,1,
  l?[light(-2.65,5),light(2.65,2,false,1.35)]:[[.85,2.45,0,2.4,2]],posts,'Carriage wall');
}

// A cased opening on both faces of each partition. A single plate over
// the lintels gives the crown a continuous seat through the hall.
function partition(s,f,l,d,start,end,gaps,posts,bay){
 let a=start;
 function wall(b){
  d(a,0,-.1,b,2.4,.1,49);
  const cross=l?-.55:.5;
  if(bay===2&&a<cross&&cross<b){
   d(a,0,-.125,cross-.15,.1375,-.1,41);
   d(cross+.15,0,-.125,b,.1375,-.1,41);
  }else d(a,0,-.125,b,.1375,-.1,41);
  d(a,0,.1,b,.1375,.125,41);
 }
 for(const [x,X] of gaps){
  wall(x-.0875);
  for(const u of [x-.0875,X])d(u,0,-.1375,u+.0875,2.4,.1375,41);
  d(x-.1375,2.4,-.15,X+.1375,2.5,.15,41);
  a=X+.0875;
 }
 wall(end);
 d(start,2.4,-.1,end,ceiling,.1,49);
 if(bay===2){
  const cross=l?-.55:.5;
  d(start,2.7875,-.15,cross-.15,ceiling,-.1,41);
  d(cross+.15,2.7875,-.15,end,ceiling,-.1,41);
 }else d(start,2.7875,-.15,end,ceiling,-.1,41);
 d(start,2.7875,.1,end,ceiling,.15,41);
 if(!l&&bay===0){
  // Bring the stair wall flush with the skirt and the cut floor edge.
  d(landing,.1375,-.15,foot,2.7875,-.1,49);
  d(landing,0,-.15,foot,.1375,-.125,41);
 }
 fit(s,d,f,'wall',l,bay,'Cased partition',posts);
}
function partitions(s,f,l,posts){
 const y=floor+l*storey;
 for(const k of [-1,1]){
  const gaps=k<0?[[-4.5,-3.05],[2.65,4.4]]:[l?[-4.35,-2.75]:[-3.975,-2.05],[2.65,4.4]];
  partition(s,f,l,pen(f.x+k*1.85,y,f.z,3),-4.775,4.775,gaps,posts,k<0?0:2);
 }
 partition(s,f,l,pen(f.x,y,f.z+(l?-.55:.5)),1.95,6.575,l?[]:[[2.375,4.1]],posts,5);
}

// The runner is let into the oak. Its top and turned nose replace the
// corresponding pieces of tread, preserving every rise and going.
function stairRunner(d,left,right,z,end,h,rise){
 const nose=end-.0125;
 d(left,0,z,right,h-.05,nose,41)[8]=.083;
 if(h>rise)d(left,0,nose,right,h-rise,end,41)[8]=.083;
 d(left,h-.05,z,right,h-.0125,nose,9);
 for(const [x,X,m] of [[left,-1.45,9],[-1.45,-1.375,60],[-1.375,-1.35,39],
   [-1.35,-.4,48],[-.4,-.375,39],[-.375,-.3,60],[-.3,right,9]]){
  d(x,h-.0125,z,X,h,end,m);
  d(x,h-rise,nose,X,h-.0125,end,m===9?41:m);
 }
}

function sconce(d){
 d(-.0625,0,0,.0625,.275,.0375,55);
 d(-.025,.05,.0375,.025,.0875,.1875,55);
 d(-.0375,.0875,.125,.0375,.1625,.2,55);
 for(let j=0;j<3;j++){
  const r=.1125-j*.0125,y=.1625+j*.075;
  d(-r,y,.1625-r,r,y+.075,.1625+r,18)[10]=4;
 }
 d(-.0875,.3875,.075,.0875,.4125,.25,55);
}

function staircase(s,f){
 const d=pen(f.x,floor,f.z);
 // 18 rises, 17 solid oak treads. The last rise is the face of the
 // landing. Painted risers also enclose the space beneath the stair.
 for(let i=0;i<steps;i++){
  const z=foot-(i+1)*tread,h=(i+1)*rise;
  stairRunner(d,left,right,z,z+tread,h,rise);
  for(const t of [.075,.225])d(right-.05,h,z+t-.0125,right-.0125,h+.875,z+t+.025,41);
  d(right-.0875,h+.875,z,right,h+.95,z+tread,40);
  if(i+1<steps)d(right-.0875,h+.95,z,right,h+rise+.875,z+.05,40);
 }
 function newel(x,y,z){
  d(x-.075,y,z-.075,x+.075,y+.99,z+.075,41);
  d(x-.1,y+.99,z-.1,x+.1,y+1.05,z+.1,40);
  d(x-.0625,y+1.05,z-.0625,x+.0625,y+1.1125,z+.0625,9);
 }
 newel(0,0,foot+.075);newel(.125,storey,landing+.075);
 d(-.0625,steps*rise+.875,landing-.05,.05,storey+.95,landing+.05,40);
 fit(s,d,f,'stair',0,1,'Oak stair with bound wool runner');
 // Space the sconces between the gallery pictures, clear of the rail.
 for(const [z,y] of [[.775,2.1125],[-.575,3.3375],[-2.25,4.325]]){
  const l=y>storey?1:0;
  const lamp=pen(f.x+(l?-1.75:left),floor+y,f.z+z,1);
  sconce(lamp);
  lamp.send(s,'fixture',f,l,1,{tag:'Brass stair sconce'});
 }
 // The guard sits on the solid rim of the opening, clear of the
 // top step. Leave the full depth of the north landing for the turn.
 newel(.125,storey,foot+.075);
 for(let i=1;i<=27;i++){
  const z=landing+.0875+i*.18125;
  d(.1,storey+.075,z-.021,.15,storey+.925,z+.021,41);
 }
 d(.075,storey+.925,landing+.15,.175,storey+.9875,foot,40);
 d(.075,storey,landing+.15,.175,storey+.075,foot,9);
 for(let i=0;i<10;i++){
  const x=-1.625+i*.175;
  d(x-.025,storey+.075,foot+.05,x+.025,storey+.925,foot+.1,41);
 }
 d(left,storey+.925,foot+.025,.05,storey+.9875,foot+.125,40);
 d(left,storey,foot+.025,.05,storey+.075,foot+.125,9);
 fit(s,d,f,'trim',1,4,'Gallery balustrade');
}

// slateSkin fits along world Z. Keep both ridges parallel, with a
// shallower pitch against the house below the upstairs window sills.
function roof(s,f,garage=false){
 const base=garage?3.5:eave,l=garage?1:2,d=pen(f.x,base,f.z);
 const half=garage?4.15:5,end=garage?3.4:6.8,rake=end+.4;
 const n=garage?13:27,run=garage?.35:.2,step=.1,D=n*run;
 const west=garage?-end+.05:-end; // Clear the common wall's projecting trim.
 for(const side of [-1,1]){
  const bay=side<0?0:3;
  // Exactly two runs per course, ridge first. The stock seats at the
  // high edge of the fitted soffit so the gable boards close against it.
  function pitch(x,X,first=0,fascia=false){
   const drop=fascia?.15:0;
   for(let i=first;i<n;i++){
    const z=side*i*run,Z=side*(i+1)*run,a=Math.min(z,Z),b=Math.max(z,Z);
    const h=(n-i-.5)*step-drop;
    d(x,h,a,X,h+.1,b,fascia?41:8)[8]=fascia?1:.45;
    d(x,h+.1,a,X,h+(fascia?.15:.125),b,fascia?41:13);
   }
   const part=d.send(s,fascia?'trim':'roof',f,l,bay,{tag:fascia?'Rake fascia':'Tile and timber roof deck'});
   part.surface=slateProfile(part,n-first,base-drop,step,side);
  }
  pitch(west,rake);
  pitch(rake-.15,rake-.05,0,true);
  if(!garage){
   // A separate verge starts at the flue cheek. A single variable-width
   // panel would either bridge the stack or lose the western overhang.
   pitch(-rake,-end,3);
   pitch(-rake+.05,-rake+.15,3,true);
  }
  const g=side>0?d:(x,y,z,X,Y,Z,m)=>d(x,y,-Z,X,Y,-z,m);
  const x0=garage?west:-rake+.15,x1=rake-.15;
  // Boxed eaves, bed mould, projecting fascia and a folded zinc gutter.
  g(x0,-.15,half+.0625,x1,0,D-.075,41);
  g(x0,0,D-run,x1,.05,D-.075,41);
  g(x0,-.225,half+.0625,x1,-.15,half+.175,41);
  g(x0,-.175,D-.075,x1,.05,D-.025,41);
  g(x0,-.125,D-.025,x1,-.0375,D+.1125,36)[8]=.09;
  g(x0,-.0375,D+.075,x1,.0125,D+.1375,54);
  g(x0,-.05,D-.0375,x1,-.0375,D+.075,36);
  for(const x of garage?[end-.1125]:[-end+.1125,end-.1125]){
   g(x-.05,-base+.3,half+.0625,x+.05,-.225,half+.15,36)[8]=.072;
   g(x-.05,-.225,half+.175,x+.05,-.15,D+.0625,36)[8]=.09;
   g(x-.05,-.225,D,x+.05,-.125,D+.075,36)[8]=.09;
   g(x-.0625,-base+.2125,half+.0625,x+.0625,-base+.3,half+.35,36)[8]=.085;
   for(const h of [-base+.7,-.65])g(x-.0625,h,half+.15,x+.0625,h+.05,half+.175,54);
  }
  fit(s,d,f,'trim',l,bay,'Box cornice and rainwater goods');
 }
 for(const side of [-1,1]){
  const x=side<0?west:end-.175;
  for(let j=0;j<n;j++){
   const r=Math.min(half,(n-j)*run);
   d(x,j?(j-.5)*step:0,-r,x+.175,(j+.5)*step,r,12);
  }
  if(side>0){
   const h=garage?.25:.75;
   d(end,h,-.4625,end+.05,h+.7375,.4625,41);
   d(end+.05,h+.075,-.3875,end+.075,h+.65,.3875,29);
   for(let j=0;j<7;j++)d(end+.075,h+.1+j*.075,-.3875,end+.1125,h+.1375+j*.075,.3875,41);
   d(end+.05,h+.65,-.4875,end+.15,h+.725,.4875,41);
  }
  d.send(s,'wall',f,l,side<0?0:2,{tag:side>0?'Gable and louvred vent':'Gable infill'});
 }
 // Seat the cap on the tile stock. At the steeper pitch the fitted
 // slope still laps its outer edge by just over 5 mm.
 const crest=(n-.5)*step+.125;
 d(west,crest,-.0875,rake,crest+.0875,.0875,26);
 d.send(s,'roof',f,l,1,{tag:'Ridge cap'});
}
function chimney(s,f){
 const d=pen(f.x,0,f.z);
 d(-7.65,.15,-1.15,-6.8,.6,1.15,20);
 d(-7.6,.6,-1.075,-6.85,3.05,1.075,7);
 for(let i=0;i<5;i++){
  const r=1-.0875*i;
  d(-7.575+i*.025,3.05+i*.1375,-r,-6.8375,3.1875+i*.1375,r,7);
 }
 d(-7.45,3.7375,-.6,-6.8375,upper,.6,26);
 d.send(s,'wall',f,0,0,{tag:'Chimney breast'});
 d(-7.45,upper,-.6,-6.85,eave,.6,7);
 d.send(s,'wall',f,1,0,{tag:'Brick flue'});
 d(-7.45,eave,-.6,-6.8,10.05,.6,7);
 d(-7.5,10.05,-.65,-6.75,10.15,.65,26);
 d(-7.55,10.15,-.7,-6.7,10.25,.7,7);
 d(-7.5,10.25,-.65,-6.75,10.35,.65,28);
 for(const z of [-.3,.3]){
  d(-7.3,10.35,z-.175,-6.95,10.625,z+.175,13);
  d(-7.325,10.625,z-.2,-6.925,10.675,z+.2,26);
  d(-7.2625,10.675,z-.1375,-6.9875,10.6875,z+.1375,19);
 }
 d.send(s,'wall',f,2,0,{tag:'Corbelled cap and chimney pots'});
}

function lantern(d,x,y,z){
 d(x-.0875,y+.0625,z,x+.0875,y+.3375,z+.075,29);
 d(x-.1,y,z+.075,x+.1,y+.05,z+.30,29);
 d(x-.0875,y+.05,z+.0875,x+.0875,y+.3375,z+.2875,18);
 for(const u of [x-.1,x+.075])d(u,y+.05,z+.2875,u+.025,y+.3375,z+.3125,29);
 d(x-.125,y+.3375,z+.05,x+.125,y+.4,z+.325,29);
 d(x-.075,y+.4,z+.1,x+.075,y+.45,z+.275,29);
 d(x-.025,y+.45,z+.15,x+.025,y+.5125,z+.2125,55);
}
function entrance(s,f){
 const d=pen(f.x,floor,f.z+5);
 d(-1.275,2.35,-.225,1.275,2.425,.0875,41);
 d(-1.275,2.425,-.1,1.275,2.675,-.075,10);
 for(let j=-3;j<=3;j++)d(j*.35-.025,2.425,-.075,j*.35+.025,2.675,0,41);
 for(const sign of [-1,1]){
  const g=sign>0?d:(x,y,z,X,Y,Z,m)=>d(-X,y,z,-x,Y,Z,m);
  g(.875,0,-.225,.95,2.35,.075,41);
  g(1.2,0,-.225,1.275,2.35,.075,41);
  g(.95,0,-.175,1.2,.4875,.05,41);
  g(.95,.4875,-.1,1.2,2.35,-.075,10);
  for(let j=1;j<5;j++)g(.95,.4875+j*.37,-.075,1.2,.525+j*.37,0,41);
  g(1.275,0,0,1.4125,2.675,.0875,41);
  // Both leaves are swung fully back. Keep brass and panel mouldings
  // out of the central 1.5 m even at the handle.
  g(.8625,0,.075,.925,2.3375,.95,35);
  for(const v of [.15,.55])for(const [y,Y] of [[.15,.825],[.9675,1.75],[1.875,2.2125]])
   g(.8375,y,v,.8625,Y,v+.325,60);
  g(.8125,.9,.8,.8375,1.125,.9,55);
  g(.7625,.975,.8125,.8125,1.05,.8875,55);
  lantern(d,sign*1.5375,1.5,.025);
 }
 d.send(s,'sash',f,0,4,{tag:'Open double doors, sidelights and transom'});
 // Tension rods and shirred sheers in the two narrow fixed lights.
 for(const x of [-1.2,.95]){
  for(const u of [x-.05,x+.25])d(u,.4875,-.2625,u+.05,2.35,-.225,41);
  for(const y of [.4875,2.3])d(x,y,-.1875,x+.25,y+.05,-.1,55);
  for(let j=0;j<5;j++){
   const z=j%2?-.175:-.1625;
   const sheer=d(x+j*.05,.5375,z,x+(j+1)*.05,2.3,z+.025,39);
   sheer[8]=.04;sheer[10]=7;
  }
 }
 d(-1.275,2.675,-.2625,1.275,2.75,-.225,41);
 venetianBlinds(d,-1.275,2.425,1.275,2.675,-.1,.075,{lift:.57,tilt:.34});
 d.send(s,'trim',f,0,4,{tag:'Sidelight sheers and transom blind'});
}
function porch(s,f){
 const d=pen(f.x,floor,f.z+5);
 d(-2.025,-.45,0,2.025,-.0875,2.125,20);
 d(-2.075,-.0875,0,2.075,0,2.125,28);
 for(let i=0;i<2;i++){
  const h=-.15-i*.15,z=2.125+i*.375,r=1.35+i*.1125;
  d(-r,-.45,z,r,h-.0625,z+.375,7);
  d(-r-.05,h-.0625,z,r+.05,h,z+.375,28);
 }
 d(-1.1,-.45,2.875,1.1,-.425,6.5,21);
 for(const x of [-1.15,1.1])d(x,-.45,2.875,x+.05,-.425,6.5,7);
 d.send(s,'stair',f,0,4,{tag:'Bluestone stoop and brick-edged walk'});
 for(const x of [-1.75,1.75]){
  const block=(r,b,t,m=41)=>d(x-r,b,1.7375-r,x+r,t,1.7375+r,m);
  block(.2375,0,.1125,28);block(.2,.1125,.2625);block(.175,.2625,.325);
  block(.125,.325,2.4625,12);
  // Projecting fillets leave full-height flutes on all four faces.
  for(const a of [-.125,-.0375,.0625])for(const v of [-.15,.125]){
   d(x+a,.325,1.7375+v,x+a+.0625,2.4625,1.7625+v,41);
   d(x+v,.325,1.7375+a,x+v+.025,2.4625,1.8+a,41);
  }
  block(.1625,2.4625,2.55);block(.2,2.55,2.625);block(.25,2.625,2.7125);
  d(x-.05,.125,.0625,x+.05,.2125,1.55,41);
  d(x-.0625,.875,.1125,x+.0625,.95,1.6125,41);
  for(let j=0;j<9;j++)d(x-.025,.2125,.125+j*.1625,x+.025,.875,.175+j*.1625,41);
  fit(s,d,f,'trim',0,4,'Fluted porch column and railing');
 }
 d(-2,2.7125,.0625,2,2.8375,2.0125,41);
 d(-2.0625,2.8375,.0625,2.0625,2.9125,2.0625,28);
 d(-2.125,2.9125,.0625,2.125,2.9875,2.0625,41);
 // The little street-facing pediment pitches across X. Use the formed
 // iron section from walkup.js. Its depth sets the gauge of the slope.
 // The deeper front edge laps the end grain of the gable boards.
 for(let i=0;i<7;i++){
  const x=i*.3,h=2.9875+(6-i)*.1;
  if(i<6)d(-x-.3,h-.1,1.95,x+.3,h,2.05,12);
  for(const a of [x,-x-.3])for(let j=0;j<=16;j++){
   const z=.0625+j*.125,front=j===16;
   const sheet=d(a,h-(front?.1:0),z,a+.3,h+.225,z+(front?.225:.125),29);
   // Folded seams alternate with plain pans. Keep adjacent profiles
   // distinct when a cut recompresses the remaining stock.
   sheet[8]=front?.035:j%2?.026:.022;
   sheet[10]=a<0?5:6;
  }
 }
 d(-.25,3.0875,2.05,.25,3.4125,2.0875,41);
 for(let i=0;i<4;i++)d(-.1875,3.1375+i*.0625,2.0875,.1875,3.1625+i*.0625,2.1125,35);
 d.send(s,'roof',f,1,4,{tag:'Portico pediment'});
}

// The carriage doors share a moulded-panel pattern. Four sections of
// the west leaf have travelled back along their overhead tracks.
function carriageDoors(s,f){
 const d=pen(f.x,.15,f.z+4.15);
 for(const c of [-1.65,1.65]){
  for(const a of [c-1.475,c+1.375])d(a,0,0,a+.1,2.775,.1,41);
  d(c-1.475,2.775,0,c+1.475,2.9,.1125,41);
  if(c<0){
   for(const x of [c-1.325,c+1.275]){
    d(x,2.75,-2.65,x+.05,2.825,-.225,11);
    d(x,2.75,-.225,x+.05,2.775,-.125,11);
    d(x,2.825,-2.625,x+.05,3.1,-2.575,11);
   }
   d(c-1.375,2.825,-2.5,c+1.375,2.9,-.225,41);
   d(c-.1,2.9,-2.525,c+.1,3.1,-2.25,29);
  }
  const low=c<0?2.3:0;
  d(c-1.375,low,-.125,c+1.375,low+.05,-.025,37);
  for(let j=0;j<(c<0?1:5);j++){
   const y=low+.05+j*.55,Y=j===4||c<0?2.775:y+.55;
   if(j===4){
    d(c-1.375,y,-.125,c+1.375,y+.075,-.025,41);
    d(c-1.375,Y-.075,-.125,c+1.375,Y,-.025,41);
    for(let k=0;k<4;k++){
     const x=c-1.375+k*.6875;
     d(x,y+.075,-.125,x+.075,Y-.075,-.025,41);
     d(x+.075,y+.075,-.0875,x+.625,Y-.075,-.0625,47);
     d(x+.625,y+.075,-.125,x+.6875,Y-.075,-.025,41);
    }
   }else{
    d(c-1.375,y,-.125,c+1.375,Y,-.0375,49);
    for(let k=0;k<4;k++){
     const x=c-1.375+k*.6875;
     d(x+.05,y+.05,-.0375,x+.6375,Y-.05,0,41);
    }
   }
  }
  d(c-.125,low+.1625,-.0375,c+.125,low+.2125,.05,29);
 }
 lantern(d,0,1.725,.025);
 fit(s,d,f,'sash',0,0,'Carriage doors and overhead tracks');
 // The closed sectional door carries a shallow privacy blind on its
 // glazed section. Everything fits between the two panel hinges.
 for(const x of [.275,2.9625])d(x,2.3,-.1625,x+.0625,2.775,-.125,41);
 for(const y of [2.25,2.725])d(.3375,y,-.1625,2.9625,y+.05,-.125,41);
 venetianBlinds(d,.3375,2.3,2.9625,2.725,-.125,.0625,{lift:.42,tilt:-.35});
 d.send(s,'trim',f,0,0,{tag:'Carriage glazing trim and Venetian blind'});
}
function garage(s,main){
 const f=s.frame('Sweet Hollow carriage wing');
 f.x=main.x+10.2;f.z=main.z;f.fitted=true;
 const d=pen(f.x,.15,f.z),posts=[];
 for(const z of [-4.0375,4.0375])for(const x of [-3.2875,0,3.2875])
  post(s,d,f,0,x>0?1:0,x,z,3.1,posts,.1125,1.1e6);
 for(const i of [0,1]){
  const x=i?0:-3.4;
  d(x,-.15,-4.15,x+3.4,0,4.15,5);
  d.send(s,'slab',f,0,i,{tag:'Garage floor'});
  d(x,3.1,-4.15,x+3.4,3.125,4.15,12);
  d(x,3.125,-4.15,x+3.4,3.35,4.15,8)[8]=.42;
  d.send(s,'slab',f,1,i,{tag:'Garage ceiling'});
 }
 d(-3.4,0,-4.15,3.4,3.1,-3.925,49);
 d(3.175,0,-3.925,3.4,3.1,3.925,49);
 for(const [a,b] of [[-3.4,-3.025],[-.275,.275],[3.025,3.4]])d(a,0,3.925,b,2.775,4.15,49);
 d(-3.4,2.775,3.925,3.4,3.1,4.15,49);
 for(const z of [-4.15,4]){
  d(3.4,0,z,3.4625,3.35,z+.15,41);
  const v=z<0?-4.2125:4.15;
  for(const x of [-3.4,3.25])d(x,0,v,x+.15,3.35,v+.0625,41);
 }
 for(const [a,b] of [[-3.25,-3.125],[-.175,.175],[3.125,3.25]])d(a,0,4.15,b,2.9,4.175,41);
 for(let j=0;j<16;j++){
  const y=.1375+j*.1875;
  d(-3.25,y,-4.175,3.25,y+.0375,-4.15,12);
  d(3.4,y,-4,3.425,y+.0375,4,12);
  if(y>2.9)d(-3.25,y,4.15,3.25,y+.0375,4.175,12);
 }
 d(-3.25,3.1,4.15,3.25,3.35,4.2,41);
 d(-3.25,3.1,-4.2,3.25,3.35,-4.15,41);
 d(3.4,3.1,-4,3.45,3.35,4,41);
 fit(s,d,f,'wall',0,0,'Carriage wing clapboards',posts);
 carriageDoors(s,f);roof(s,f,true);
 // Full-height passage into the north kitchen aisle. The third riser
 // is a landing flush to the tile through the full depth of the jamb.
 d(-3.4,0,-2.6,-2.65,.45,-.7,5);
 for(let j=0;j<2;j++){
  const a=-2.65+j*.325;
  d(a,0,-2.6,a+.325,.3-j*.15,-.7,21);
 }
 for(const z of [-2.55,-.85])d(-3.4,.45,z,-3.325,2.85,z+.1,41);
 d(-3.4,2.85,-2.6,-3.325,2.95,-.7,41);
 d.send(s,'stair',f,0,0,{tag:'Kitchen landing'});
 // Take the wearing course all the way to the sidewalk. Both axles
 // now sample the same top face when the map parks the family SUV.
 const apron=12.375;
 d(-3.2,0,4.25,3.2,.025,apron,4);
 d(-3.025,0,4.15,-.275,.025,4.25,4);
 for(const x of [-3.325,3.2])d(x,0,4.25,x+.125,.025,apron,20);
 d.send(s,'slab',f,0,-1,{tag:'Driveway apron'});
 // Maple bench, iron vice, tool board, salvaged paint and storage.
 for(const x of [-1.55,1.425])for(const z of [-3.8125,-3.2625])d(x,0,z,x+.0875,.875,z+.0875,11);
 d(-1.65,.875,-3.875,1.6,.975,-3.125,9);
 const board=pen(f.x,.15,f.z);
 board(-1.5,1.125,-3.925,1.45,2.125,-3.8625,8);
 board(-1.45,1.875,-3.8625,1.4,1.925,-3.775,29);
 for(let i=0;i<6;i++){
  const x=-1.2+i*.3,y=1.325+.075*(i%3);
  board(x,y,-3.775,x+.05,1.95,-3.725,54);
  board(x-.0125,y-.1,-3.7875,x+.0625,y,-3.7125,i%2?32:33);
 }
 board.send(s,'trim',f,0,0,{tag:'Hanging tools'});
 d(-1.35,.975,-3.5125,-.925,1.075,-3.225,33);
 for(const x of [-1.35,-1.025])d(x,1.075,-3.5125,x+.1,1.2125,-3.225,11);
 d(.5,.975,-3.725,1.275,1.225,-3.275,32);
 d(.475,1.225,-3.75,1.3,1.275,-3.25,29);
 d(.75,1.275,-3.55,1.025,1.35,-3.45,11);
 d.send(s,'furniture',f,0,0,{tag:'Workbench and tools'});
 // Red lawnmower fuel can tucked beneath the workbench.
 d(-1.25,0,-3.75,-.875,.3875,-3.45,17);
 d(-1.125,.3875,-3.65,-1,.4625,-3.55,23);
 d.send(s,'prop',f,0,0,{tag:'Garage petrol can'});
 for(const z of [-3.6,-1.1])for(const x of [2.6,3.075])d(x,0,z,x+.0625,2.125,z+.0625,11);
 for(let j=0;j<4;j++){
  const y=.25+j*.525;
  d(2.6,y,-3.5375,3.1375,y+.0625,-1.1,9);
  for(let k=0;k<3;k++){
   const z=-3.4+k*.7375;
   if(j===2&&k===1)continue;
   d(2.675,y+.0625,z,3.075,y+.3+(k%2)*.1,z+.5125,[46,35,36,8][(k+j)%4]);
   d(2.65,y+.1375,z+.1375,2.675,y+.2125,z+.35,57);
  }
 }
 d.send(s,'furniture',f,0,1,{tag:'Steel shelving'});
 for(const x of [-1.65,1.65]){
  d(x-.125,3.025,-1,x+.125,3.1,.8,54);
  d(x-.1,2.9875,-.975,x+.1,3.025,.775,50);
 }
 d.send(s,'fixture',f,1,0,{tag:'Garage strip lights'});
}

// Woven borders sit beside the carpet field so that the walking surface
// stays level across all five pieces.
function rug(d,x,z,w,h,field,border){
 const a=x-w/2,b=x+w/2,c=z-h/2,e=z+h/2;
 d(a,0,c,b,.025,c+.1125,border);d(a,0,e-.1125,b,.025,e,border);
 for(const u of [a,b-.1125])d(u,0,c+.1125,u+.1125,.025,e-.1125,border);
 d(a+.1125,0,c+.1125,b-.1125,.025,e-.1125,field);
}
function cabinet(d,x,z,w,h,n){
 const mid=x+cell(w*.5)*S;
 d(x+.05,0,z+.025,x+w-.05,.1,z+.4625,40);
 d(x,.1,z,x+w,h,z+.5,8);
 for(let i=0;i<n;i++){
  const y=.1+i*(h-.1)/n;
  d(x+.025,y+.0125,z+.5,x+w-.025,y+(h-.1)/n-.0125,z+.5375,9);
  d(mid-.0875,y+.1125,z+.5375,mid+.0875,y+.15,z+.575,55);
 }
 d(x-.0375,h,z-.025,x+w+.0375,h+.0625,z+.575,40);
}
function chair(d,x,z,dir){
 for(const i of [-1,1])for(const k of [-1,1]){
  const u=x+i*.2,v=z+k*.2;
  d(u-.025,0,v-.025,u+.025,i===dir?.95:.4375,v+.025,40);
 }
 d(x-(dir>0?.2375:.175),.4375,z-.2375,x+(dir>0?.175:.2375),.525,z+.2375,46);
 const a=x+dir*.2;
 d(a-.0375,.825,z-.175,a+.0375,.95,z+.175,9);
 d(a-.025,.525,z-.05,a+.025,.825,z+.05,8);
}
function bouquet(d,x,y,z){
 d(x-.1,y,z-.1,x+.1,y+.1875,z+.1,35);
 d(x-.0625,y+.1875,z-.0625,x+.0625,y+.25,z+.0625,35);
 for(let i=-1;i<=1;i++){
  const u=x+i*.0625,h=y+(i?.3625:.45);
  d(u-.0125,y+.25,z-.0125,u+.0125,h,z+.0125,14);
  d(u-.05,h,z-.05,u+.05,h+.075,z+.05,i?38:39);
 }
}
function ceilingLight(d,x,z){
 d(x-.1625,ceiling-.05,z-.1625,x+.1625,ceiling,z+.1625,55);
 d(x-.125,ceiling-.15,z-.125,x+.125,ceiling-.05,z+.125,18)[10]=4;
}
function foyer(s,f){
 for(let l=0;l<2;l++){
  const d=pen(f.x,floor+l*storey,f.z);
  ceilingLight(d,0,3.55);ceilingLight(d,0,-3.8);
  d.send(s,'fixture',f,l+1,4,{tag:'Brass hall lights'});
  rug(d,.9375,-.125,1.0625,5.375,48,46);
  d.send(s,'furniture',f,l,4,{tag:'Hall runner'});
  for(let j=0;j<3;j++){
   const z=1.45-j*1.35,y=l?1.1:[1.4,2,3.35][j];
   // Small framed landscapes follow the pitch of the stair.
   const x=l?1.75:j===2?-1.75:left;
   const panel=(a,b,v,A,B,V,m)=>l?d(x-V,y+b,z+a,x-v,y+B,z+A,m):d(x+v,y+b,z-A,x+V,y+B,z-a,m);
   shoreStudy(panel,-.425,0,.85,.7,l*3+j);
  }
  d.send(s,'trim',f,l,4,{tag:'Framed landscapes'});
 }
}
function hearth(s,f){
 const d=pen(f.x-6.525,floor,f.z,1);
 d(-1.2375,0,0,1.2375,.1125,.8,20);
 d(-1.125,.1125,-.025,1.125,.2,.6625,26);
 d(-.7,.2,0,.7,1.0625,.0875,19);
 for(const a of [-1.05,.7])d(a,.2,0,a+.35,1.0625,.4875,7);
 d(-1.05,1.0625,0,1.05,1.2875,.4875,7);
 d(-1.125,1.2875,-.05,1.125,1.375,.5375,41);
 d(-1.2125,1.375,-.05,1.2125,1.45,.6,40);
 for(const a of [-.9375,.8])d(a,1.075,.4875,a+.1375,1.2875,.55,41);
 for(const a of [-.5125,.4])d(a,.2,.1,a+.1125,.325,.5625,29);
 fireLog(d,-.025,.325,.2,1.2,true);
 fireLog(d,.025,.325,.3875,1.25);
 fireLog(d,-.0625,.45,.3,1.025);
 for(let i=-3;i<=3;i++)d(i*.175-.0125,.2,.5625,i*.175+.0125,.5125,.6,29);
 d(-.6125,.5125,.5625,.6125,.55,.6,29);
 for(let i=-3;i<3;i++)d(i*.175+.0125,.225,.5625,i*.175+.1625,.2625,.6,29);
 d.send(s,'wall',f,0,0,{tag:'Brick fireplace and grate'});
 // Recessed black glass, thin bezel and a wall bracket above the mantel.
 d(-.35,1.7,-.05,.35,2.25,.05,11);
 d(-.875,1.5375,.05,.875,2.5125,.1125,56);
 d(-.8375,1.5875,.1125,.8375,2.475,.125,47);
 d(.725,1.55,.1125,.775,1.5625,.125,32);
 d.send(s,'fixture',f,0,0,{tag:'Wall-mounted television'});
 houseplant(d,-.9875,1.45,.325,34);
 for(const x of [.825,1.025]){
  const y=x<1?1.6125:1.5375;
  d(x-.075,1.45,.225,x+.075,1.4875,.375,55)[8]=.1;
  d(x-.025,1.4875,.275,x+.025,y,.325,55)[8]=.1;
  d(x-.05,y,.25,x+.05,y+.0375,.35,55)[8]=.1;
  d(x-.025,y+.0375,.275,x+.025,y+.25,.325,39);
  d(x,y+.25,.3,x+.0125,y+.275,.3125,19);
 }
 d.send(s,'furniture',f,0,0,{tag:'Mantel plant and brass candlesticks'});
}
function living(s,f){
 hearth(s,f);
 for(const k of [-1,1]){
  const builtIn=pen(f.x-6.55,floor,f.z+k*1.7625,1);
  library(builtIn,.875,k<0?2:7);
  builtIn.send(s,'furniture',f,0,k<0?0:3,{tag:'Fireside bookcase and bound volumes'});
 }
 const art=pen(f.x-1.95,floor+1.2125,f.z,3);
 coastalPrint(art,2.075,1.1375,true);
 art.send(s,'trim',f,0,3,{tag:'Montauk Point • framed landscape'});
 const d=pen(f.x,floor,f.z);
 rug(d,-3.975,0,3.4,3.9,48,60);
 d.send(s,'furniture',f,0,3,{tag:'Bound wool rug'});
 // Three loose seat and back cushions, rolled ends and piped bolsters.
 d(-3.125,.025,-1.4,-2.375,.2,1.4,40);
 d(-3.2125,.2,-1.45,-2.3,.3125,1.45,46);
 d(-2.475,.3125,-1.275,-2.3,.8875,1.275,46);
 for(let j=0;j<3;j++){
  const z=-1.2625+j*.85;
  d(-3.2125,.3125,z,-2.475,.475,z+.825,39);
  d(-3.225,.4,z,-3.2125,.4125,z+.825,46);
  d(-3.1875,.475,z+.0125,-2.475,.5125,z+.8125,39);
  d(-2.65,.5125,z,-2.475,.925,z+.825,39);
  d(-2.625,.925,z+.025,-2.475,.9875,z+.8,39);
 }
 for(const k of [-1,1]){
  const a=k<0?-1.45:1.275,z=k<0?-1.2375:.9125;
  d(-3.2125,.3125,a,-2.3,.7625,a+.175,46);
  d(-3.25,.7625,a,-2.275,.8125,a+.175,39);
  pillow(d,-2.65,.5125,z+.1625,.325,k<0?60:38,k<0);
 }
 // A folded throw hangs over the garden end of the rolled arm.
 d(-3.175,.8125,-1.475,-2.7375,.85,-1.2625,60);
 d(-3.175,.3125,-1.4875,-2.7375,.8125,-1.45,60);
 for(const y of [.3375,.3875])d(-3.175,y,-1.5,-2.7375,y+.025,-1.4875,39);
 d.send(s,'furniture',f,0,3,{tag:'Linen sofa, striped throw and pillows'});
 d(-5.6,0,-3.225,-4.675,.2,-2.325,40);
 d(-5.625,.2,-3.25,-4.65,.5,-2.3,60);
 d(-5.625,.5,-3.25,-4.65,1.0375,-3.0375,60);
 for(const x of [-5.625,-4.825])d(x,.5,-3.0375,x+.175,.775,-2.3,60);
 d(-5.45,.5,-2.9875,-4.825,.5625,-2.275,46);
 d(-5.31,.5625,-3.0375,-4.925,.9,-2.825,39);
 d.send(s,'furniture',f,0,0,{tag:'Club chair'});
 for(const z of [-.625,.525])d(-4.5875,.025,z,-4.0625,.4,z+.1,40);
 d(-4.6,.15,-.525,-4.05,.2,.525,8);
 d(-4.6875,.4,-.7125,-3.9625,.4625,.7125,9);
 coffeeTable(d,-4.3625,.4625,-.325,33,34);
 d(-4.575,.4625,.1375,-4.5,.4875,.3875,56)[8]=.19;
 for(let j=0;j<5;j++)d(-4.5625,.4875,.1625+j*.0375,-4.5125,.5,.1875+j*.0375,j?36:32)[8]=.11;
 d.send(s,'furniture',f,0,3,{tag:'Oak coffee table'});
 cabinet(d,-3.025,2.075,.65,.575,2);
 readingLamp(d,-2.7,.6375,2.325,3,0);
 d.send(s,'furniture',f,0,3,{tag:'Lamp table'});
 const chest=pen(f.x-4.0875,floor,f.z+4.675,2);
 cabinet(chest,-.4,0,.8,.8375,3);
 bouquet(chest,0,.9,.2625);
 chest.send(s,'furniture',f,0,3,{tag:'Flower chest'});
 ceilingLight(d,-4.2,2.55);ceilingLight(d,-4.2,-2.55);
 d.send(s,'fixture',f,1,3,{tag:'Parlour lights'});
}
// A small sailboat print over the dining-room chair rail. The mat,
// frame and picture face sit on separate planes.
function seascape(s,f){
 const d=pen(f.x+6.575,floor,f.z+2.625,3);
 d(-1.95,.875,0,1.95,.95,.05,41);
 d(-1.1,1.125,0,1.1,2.425,.05,40);
 d(-1.0375,1.1875,.05,1.0375,2.3625,.0625,39);
 d(-.95,1.275,.0625,.95,1.6375,.075,35);
 d(-.95,1.6375,.0625,.95,2.275,.075,33);
 d(-.7375,1.9625,.075,-.5375,2.1625,.0875,63);
 d(-.2125,1.5375,.075,.6875,1.6125,.0875,8);
 d(.1625,1.6125,.075,.1875,2.1875,.0875,55);
 for(let i=0;i<5;i++){
  const h=1.65+.1*i;
  d(.2,h,.075,.625-.0875*i,h+.1,.0875,39);
 }
 d.send(s,'trim',f,0,5,{tag:'Hollow Bay Coast'});
}
// Face each setting towards its chair. The lip sits outside a recessed
// porcelain centre. The cutlery rests on the linen and folded napkin.
function placeSetting(d){
 d(-.2625,0,-.175,.2625,.0125,.175,39)[8]=.064;
 for(const z of [-.1625,.1375])d(-.2625,.0125,z,.2625,.025,z+.0125,60)[8]=.035;
 cylinder((...a)=>{d(...a)[8]=.31;},0,.0125,0,.1375,.0125,34,7);
 cylinder((...a)=>{d(...a)[8]=.26;},0,.025,0,.1375,.0125,34,7,.1125);
 d(-.2375,.0125,-.1125,-.15,.025,.1125,60)[8]=.096;
 d(-.2,.025,-.0375,-.1875,.0375,.1,54)[8]=.19;
 d(-.2125,.025,-.1,-.175,.0375,-.0375,54)[8]=.16;
 d(.175,.0125,-.1125,.2,.025,0,54)[8]=.13;
 d(.175,.0125,0,.2,.0375,.1125,40)[8]=.31;
}
function dining(s,f){
 seascape(s,f);
 const d=pen(f.x,floor,f.z),x=4.35,z=2.65;
 for(const u of [x-.5,x+.4])for(const v of [z-1.075,z+.975]){
  d(u,0,v,u+.1,.6375,v+.1,40);
 }
 d(x-.5,.6375,z-1.075,x+.5,.7125,z+1.075,8);
 d(x-.575,.7125,z-1.175,x+.575,.7875,z+1.175,9);
 for(const k of [-1,1])for(let j=-1;j<=1;j++){
  const v=z+j*.7625,u=x+k*.3625;
  const setting=pen(f.x+u,floor+.7875,f.z+v,k>0?1:3);
  placeSetting(setting);
  setting.send(s,'furniture',f,0,5,{tag:'Linen place setting, china and silverware'});
  chair(d,x+k*.8,v,k);
 }
 bouquet(d,x,.7875,z);
 fit(s,d,f,'furniture',0,5,'Dining table and six ladder-back chairs');
 // A six-light brass chandelier, suspended directly above the table.
 d(x-.15,2.8375,z-.15,x+.15,ceiling,z+.15,55);
 d(x-.025,2.05,z-.025,x+.025,2.8375,z+.025,55);
 d(x-.0375,2.0125,z-.4625,x+.0375,2.05,z+.4625,55);
 for(const v of [z-.4375,z,z+.4375]){
  d(x-.425,2.0125,v-.025,x+.425,2.05,v+.025,55);
  for(const u of [x-.375,x+.375]){
   d(u-.0625,2.05,v-.0625,u+.0625,2.125,v+.0625,55);
   d(u-.0375,2.125,v-.0375,u+.0375,2.3125,v+.0375,18)[10]=4;
  }
 }
 fit(s,d,f,'fixture',1,5,'Six-light chandelier');
}

function kitchen(s,f){
 const d=pen(f.x,floor,f.z);
 // The centre of each door sits one cell below the stiles and rails.
 function shaker(x,y,z,X,Y,Z){
  d(x,y,z,X,Y,Z-.0125,41);
  for(const u of [x,X-.075])d(u,y,Z-.0125,u+.075,Y,Z,41);
  for(const v of [y,Y-.075])d(x+.075,v,Z-.0125,X-.075,v+.075,Z,41);
 }
 const tile=pen(f.x+2.125,floor+.95,f.z-4.775);
 backsplash(tile,1.3375,.95,.525,.8125,34);
 tile.send(s,'trim',f,0,2,{tag:'Porcelain subway tile'});
 // Stop the wall cupboards either side of the sink window. All the
 // doors have a shallow recessed edge and latch-side brass pulls.
 d(3.075,0,-4.6875,5.475,.125,-4.2,40);
 d(3.075,.125,-4.725,5.475,.875,-4.1125,8);
 for(let i=0;i<4;i++){
  const x=3.075+i*.6;
  shaker(x+.0125,.15,-4.1125,x+.5875,.85,-4.075);
  const u=x+(i%2?.05:.525);
  d(u,.575,-4.075,u+.025,.7625,-4.025,55);
 }
 for(const [x,X] of [[3.075,3.4625],[5.1375,5.525]]){
  d(x,1.475,-4.775,X,2.5,-4.4125,8);
  shaker(x+.0125,1.5,-4.4125,X-.0125,2.475,-4.3625);
  const u=x<4?X-.0875:x+.05;
  d(u,1.575,-4.3625,u+.0375,1.7375,-4.325,55);
  d(x,2.5,-4.775,X,2.5625,-4.325,41);
 }
 // Split the stone around an actual inset basin and raised mixer.
 d(3.075,.875,-4.7375,5.475,.95,-4.5625,28);
 d(3.075,.875,-4.5625,3.9,.95,-4,28);
 d(4.7,.875,-4.5625,5.475,.95,-4,28);
 d(3.9,.875,-4.125,4.7,.95,-4,28);
 d(3.9,.875,-4.5625,4.7,.8875,-4.125,54);
 d(4.2625,.8875,-4.375,4.3375,.9,-4.3,29);
 d(4.275,.95,-4.65,4.325,1.225,-4.6,54);
 d(4.275,1.225,-4.65,4.325,1.275,-4.375,54);
 d(4.275,1.1625,-4.425,4.325,1.225,-4.375,54);
 d.send(s,'furniture',f,0,2,{tag:'Shaker cabinets and sink'});
 // Enamel cooktop, four hobs, vent hood and a double-door refrigerator.
 d(2.125,0,-4.6875,3.0625,.875,-4.075,54);
 d(2.1,.875,-4.725,3.075,.95,-4,56);
 for(const x of [2.375,2.8])for(const z of [-4.55,-4.2125])
  d(x-.125,.95,z-.125,x+.125,.975,z+.125,11);
 d(2.2375,.1875,-4.075,2.95,.5875,-4.0375,29);
 d(2.2875,.2375,-4.0375,2.9,.5375,-4.0125,47);
 d(2.1875,.625,-4.075,3,.6875,-3.975,11);
 const towel=pen(f.x+2.55,floor+.6875,f.z-3.975);
 teaTowel(towel,60);
 towel.send(s,'trim',f,0,2,{tag:'Green-striped tea towel'});
 for(let j=0;j<4;j++)d(2.2+.225*j,.7625,-4.075,2.3+.225*j,.8375,-4.025,37);
 d(2.125,1.7625,-4.775,3.075,1.9,-4.175,54);
 d(2.275,1.9,-4.775,2.925,2.05,-4.2625,54);
 d(2.4125,2.05,-4.725,2.7875,ceiling,-4.4375,36);
 d(2.3,1.7375,-4.4125,2.9,1.7625,-4.275,18);
 d(5.525,0,-4.7125,6.4625,2.1375,-4,36);
 for(const x of [5.525,6])d(x,.65,-4,x+.4625,2.1125,-3.9375,54);
 for(const x of [5.875,6.075])d(x,.8625,-3.9375,x+.0375,1.8,-3.875,29);
 d(5.525,.0875,-4,6.4625,.625,-3.9375,54);
 d(5.65,.4875,-3.9375,6.3375,.5375,-3.8625,29);
 fridgeNotes(d,6.15,1.325,-3.9375);
 d.send(s,'furniture',f,0,2,{tag:'Range and stainless refrigerator'});
 const brew=pen(f.x+3.3625,floor+.95,f.z-4.4);
 coffeeMaker(brew,56);coffeeCup(brew,.3,0,.125,35);
 brew.send(s,'furniture',f,0,2,{tag:'Drip coffee maker and morning cup'});
 const toast=pen(f.x+5.1375,floor+.95,f.z-4.3375);
 toaster(toast,54);
 toast.send(s,'furniture',f,0,2,{tag:'Two-slice toaster'});
 d(3.4125,0,-2.225,5.0625,.1125,-1.6375,40);
 d(3.35,.1125,-2.275,5.125,.9125,-1.5875,35);
 d(3.2125,.9125,-2.3875,5.2625,1,-1.2875,28);
 for(let i=0;i<3;i++){
  const x=3.6+.6375*i;
  d(x-.2125,0,-1.3375,x+.2125,.0375,-.9125,29);
  d(x-.0375,.0375,-1.1625,x+.0375,.6375,-1.0875,55);
  d(x-.2,.6375,-1.325,x+.2,.725,-.925,9);
  d(x-.15,.2375,-1.3625,x+.15,.275,-1.1625,55);
 }
 d(3.375,1,-2.1,4.05,1.0375,-1.675,9);
 // A stoppered bottle of oil, cut loaf and a bread knife.
 for(const [y,h,r,m] of [[1.0375,.225,.075,35],[1.2625,.05,.05,35],[1.3125,.1,.025,35],[1.4125,.0375,.025,8]])
  cylinder((...a)=>{d(...a)[8]=.15;},3.5125,y,-1.95,r,h,m,3);
 d(3.475,1.1,-1.875,3.55,1.2,-1.8625,57);
 for(let i=0;i<3;i++){
  const x=3.7+i*.0875;
  d(x,1.0375,-1.9375,x+.075,1.0875,-1.775,63)[8]=.15;
  d(x,1.0875,-1.9125,x+.075,1.1125,-1.8,9)[8]=.27;
 }
 d(3.6875,1.0375,-2.05,3.9125,1.05,-2,54)[8]=.14;
 d(3.9125,1.0375,-2.05,4.025,1.0625,-2,40);
 d.send(s,'furniture',f,0,2,{tag:'Stone island and brass stools'});
 const fruit=pen(f.x+4.6875,floor+1,f.z-1.825);
 fruitBowl(fruit,34);
 fruit.send(s,'furniture',f,0,2,{tag:'Porcelain fruit bowl'});
 for(const x of [3.7,4.775]){
  d(x-.1,2.85,-1.975,x+.1,ceiling,-1.775,55);
  d(x-.0125,2.275,-1.8875,x+.0125,2.85,-1.8625,29);
  d(x-.0625,2.2,-1.9375,x+.0625,2.275,-1.8125,55);
  d(x-.125,2.175,-2,x+.125,2.2,-1.75,55);
  for(const [r,y,Y] of [[.125,2.125,2.175],[.1625,2.075,2.125],[.1875,1.95,2.075],[.15,1.9,1.925]])
   cylinder((...a)=>{d(...a)[10]=4;},x,y,-1.875,r,Y-y,18,7);
  cylinder(d,x,1.925,-1.875,.2,.025,55,7);
 }
 d.send(s,'fixture',f,1,2,{tag:'Opal kitchen pendants'});
}

// Back to the local wall, feet towards +Z. The quilt stops short of
// the headboard, with a separate folded throw over the foot of the bed.
function bed(s,f,d,w,cloth,bay){
 const b=w/2,n=w>1.5?2:1;
 for(const x of [-b+.075,b-.175])for(const z of [.225,1.975])d(x,0,z,x+.1,.225,z+.1,40);
 d(-b,.225,.125,b,.4125,2.2375,8);
 d(-b-.075,0,0,b+.075,1.2375,.125,40);
 d(-b+.05,.4875,.125,b-.05,1.125,.175,46);
 d(-b-.1125,1.2375,-.025,b+.1125,1.3125,.15,9);
 d(-b,.4125,.175,b,.6625,2.2375,39);
 for(let j=0;j<n;j++){
  const x=-b+j*w/n;
  d(x+.0875,.6625,.2375,x+w/n-.0875,.8125,.7125,41);
  d(x+.1625,.6625,.7125,x+w/n-.1625,.95,.8625,cloth);
 }
 d(-b-.0375,.6625,.8625,b+.0375,.775,2.2625,39);
 for(const x of [-b-.0375,b])d(x,.3125,.8625,x+.0375,.6625,2.2625,39);
 d(-b-.0375,.775,1.625,b+.0375,.85,2.1375,cloth);
 // Quilted binding wraps down both sides of the folded coverlet.
 for(const z of [1.6875,2.0375]){
  d(-b-.0375,.85,z,b+.0375,.8625,z+.0375,39);
  for(const x of [-b-.05,b+.0375])d(x,.3125,z,x+.0125,.8625,z+.0375,39);
 }
 for(const x of [-b-.0375,b])d(x,.275,.8625,x+.0375,.3125,2.2625,cloth)[8]=.04;
 d.send(s,'furniture',f,1,bay,{tag:n===2?'Oak king bed':'Twin bed'});
}
function primary(s,f){
 const d=pen(f.x,upper,f.z);
 bed(s,f,pen(f.x-6.475,upper,f.z,1),2,60,0);
 const gallery=pen(f.x-6.575,upper,f.z,1);
 for(let j=0;j<3;j++)shoreStudy(gallery,j*.6875-.9875,1.55,.6,.8,j+3);
 gallery.send(s,'trim',f,1,0,{tag:'Shoreline studies over the headboard'});
 for(const z of [-1.5375,1.5375]){
  const t=pen(f.x-6.475,upper,f.z+z,1);
  cabinet(t,-.35,0,.7,.6,2);
  readingLamp(t,0,.6625,.2625,z<0?0:3,1);
  t.send(s,'furniture',f,1,0,{tag:'Nightstand and reading lamp'});
 }
 const linen=pen(f.x-1.975,upper,f.z-1.975,3);
 closet(linen,1.5,33);
 linen.send(s,'furniture',f,1,0,{tag:'Panelled closet, coats and shoes'});
 bedRug(d,-4.15,-1.975,-2.875,1.975,60);
 d.send(s,'furniture',f,1,3,{tag:'Bedroom rug'});
 const chest=pen(f.x-2,upper,f.z,3);
 for(const x of [-1.025,.0375])cabinet(chest,x,0,.9875,.9375,4);
 chest(-.7625,1.1625,-.05,.7625,2.2,.025,40);
 chest(-.675,1.25,.025,.675,2.1125,.05,54);
 chest(-.65,1.275,.05,.65,2.0875,.075,47);
 chest(.55,1,.2375,.825,1.0875,.45,35);
 chest(.575,1.0875,.2625,.8,1.125,.425,55);
 chest.send(s,'furniture',f,1,3,{tag:'Double dresser and looking glass'});
 // Window seat with drawers beneath the north light.
 d(-5.475,0,-4.525,-3.125,.3875,-4.0375,41);
 d(-5.5,.3875,-4.5125,-3.1,.5125,-4.0125,46);
 for(let i=0;i<3;i++){
  const x=-5.425+i*.775;
  d(x,.05,-4.0375,x+.7,.35,-4,49);
  d(x+.3,.1875,-4,x+.4,.225,-3.9625,55);
 }
 // A cushion, paperback and bookmark at the garden window.
 d(-5.275,.5125,-4.5,-4.85,.825,-4.3625,60);
 d(-5.2375,.5375,-4.3625,-4.8875,.8,-4.325,60);
 d(-5.1,.65,-4.325,-5.05,.7,-4.3125,39);
 d(-4.45,.5125,-4.425,-4.2375,.55,-4.125,38);
 d(-4.4375,.55,-4.4125,-4.25,.575,-4.1375,57);
 d(-4.4,.575,-4.375,-4.375,.5875,-4.0875,60);
 d.send(s,'furniture',f,1,0,{tag:'Window seat and paperback'});
 ceilingLight(d,-4.175,2.525);ceilingLight(d,-4.175,-2.525);
 d.send(s,'fixture',f,2,3,{tag:'Bedroom lights'});
}
function secondBedroom(s,f){
 const d=pen(f.x,upper,f.z);
 bed(s,f,pen(f.x+3.075,upper,f.z-.3375),1.25,33,5);
 const print=pen(f.x+3.075,upper,f.z-.45);
 shoreStudy(print,-.575,1.5625,1.15,.8125,0);
 print.send(s,'trim',f,1,5,{tag:'Framed sailboat print'});
 const night=pen(f.x+4.25,upper,f.z-.3375);
 cabinet(night,-.3,0,.6,.5625,2);
 readingLamp(night,0,.625,.275,5,1);
 night.send(s,'furniture',f,1,5,{tag:'Bedside reading lamp and nightstand'});
 const clothes=pen(f.x+6.55,upper,f.z+.875,3);
 closet(clothes,1.275,38);
 clothes.send(s,'furniture',f,1,5,{tag:'Sliding closet and hanging shirts'});
 bedRug(d,3.8625,1.5375,4.9875,3.8625,38);
 d.send(s,'furniture',f,1,5,{tag:'Striped bedside rug'});
 // Study alcove below the east light, with a knee space, task lamp
 // and open notebook. Keep the chair beyond the bedside path.
 for(const z of [1.825,3.4375])d(5.7875,0,z,6.4875,.75,z+.075,8);
 d(5.7375,.75,1.7375,6.4875,.8125,3.575,9);
 d(5.8625,.8125,2.35,6.2875,.8375,2.925,33);
 for(const z of [2.375,2.65])d(5.8875,.8375,z,6.2625,.85,z+.25,57);
 d(6.025,.8125,1.8875,6.2875,.8625,2.15,29);
 d(6.125,.8625,1.975,6.175,1.4375,2.025,55);
 d(5.875,1.4375,1.975,6.175,1.4875,2.025,55);
 d(5.7625,1.3,1.8625,5.9875,1.4375,2.1375,35);
 d(5.8,1.2625,1.9,5.95,1.3,2.1,18);
 chair(d,5.425,2.625,-1);
 fit(s,d,f,'furniture',1,5,'Writing desk and chair');
 const shelves=pen(f.x+5.55,upper,f.z-.425);
 library(shelves,1.575,4);
 shelves.send(s,'furniture',f,1,5,{tag:'Study bookcase and paperbacks'});
 ceilingLight(d,4.3,2);
 d.send(s,'fixture',f,2,5,{tag:'Study light'});
}
function bath(s,f){
 const d=pen(f.x,upper,f.z);
 // Tiled bath apron and hollow porcelain tub with a glass splash screen.
 d(5.45,0,-4.45,6.475,.2,-2.325,34);
 for(const x of [5.45,6.35])d(x,.2,-4.45,x+.125,.6125,-2.325,34);
 for(const z of [-4.45,-2.45])d(5.575,.2,z,6.35,.6125,z+.125,34);
 d(5.9125,.2,-4.2,6.0125,.225,-4.1,54);
 d(5.425,.6125,-4.45,5.5,.675,-2.325,54);
 d(5.45,.675,-4.45,5.475,2.1875,-3.525,10);
 d(5.425,2.1875,-4.45,5.5,2.2375,-3.525,54);
 d(5.9,.6125,-4.3875,5.975,2.275,-4.3125,54);
 d(5.9,2.275,-4.3875,5.975,2.325,-3.975,54);
 d(5.825,2.2125,-4.0875,6.05,2.275,-3.8625,54);
 d(5.775,.825,-4.4375,6.1,.9,-4.2625,54);
 fit(s,d,f,'furniture',1,2,'Bathtub, glass screen and shower');
 const v=pen(f.x+3.35,upper,f.z-.7,2);
 cabinet(v,-.9,0,1.8,.8,3);
 v(-.925,.8625,-.025,.925,.925,.6125,28);
 v(-.4125,.925,.1375,.4125,1,.5625,34);
 v(-.325,1,.1875,.325,1.0125,.5125,54);
 v(-.025,.925,.0375,.025,1.225,.0875,55);
 v(-.025,1.225,.0375,.025,1.275,.30,55);
 mirror(v,.6625,1.3,2.3375,-.05,55);
 toiletries(v,.925,60);
 v(-.5,2.4,-.05,.5,2.5125,.075,55);
 v(-.45,2.4125,.075,.45,2.5,.1125,18)[10]=4;
 v.send(s,'furniture',f,1,2,{tag:'Vanity and bronze-framed mirror'});
 d(5.1375,0,-1.525,5.5125,.325,-.925,34);
 d(5.05,.325,-1.625,5.6,.425,-.9,34);
 d(5.075,.425,-1.625,5.575,.475,-1.075,41);
 d(5.0375,.425,-1.075,5.6125,.9125,-.75,34);
 d(5.0125,.9125,-1.1,5.6375,.95,-.725,41);
 d(5.2375,.95,-.975,5.4125,.975,-.875,54);
 d.send(s,'furniture',f,1,2,{tag:'Porcelain WC'});
 const towels=pen(f.x+1.95,upper+1.25,f.z-1.9375,1);
 towelBar(towels,.975,60);
 towels.send(s,'trim',f,1,2,{tag:'Folded towels on nickel rail'});
 d(4.5125,0,-3.625,5.275,.0125,-2.175,39);
 for(const z of [-3.7375,-2.175])d(4.5125,0,z,5.275,.0125,z+.1125,60);
 d.send(s,'furniture',f,1,2,{tag:'Woven bath mat'});
 ceilingLight(d,4.325,-2.8);
 d.send(s,'fixture',f,2,2,{tag:'Bathroom light'});
}

export function colonialHouse(s,ox=-26,oz=-22){
 const f=s.frame('Sweet Hollow Colonial');
 // Snap once. A half-cell translation must round the same way on
 // both sides of a mitre, including on a rotated pen in the wing.
 f.x=cell(ox)*S;f.z=cell(oz)*S;f.fitted=true;
 for(let l=0;l<2;l++){
  const bearings=structure(s,f,l);
  shell(s,f,l,bearings);
  partitions(s,f,l,bearings);
 }
 staircase(s,f);entrance(s,f);porch(s,f);roof(s,f);chimney(s,f);garage(s,f);
 foyer(s,f);living(s,f);dining(s,f);kitchen(s,f);
 primary(s,f);secondBedroom(s,f);bath(s,f);
 return f;
}
