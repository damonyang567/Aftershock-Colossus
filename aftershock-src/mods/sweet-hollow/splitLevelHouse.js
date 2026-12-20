// Sweet Hollow • side split. The street is south (+Z). Dimensions are in
// metres, including the finished floor heights above the road datum.
import {pen, stock, gauges, sash} from '../../solid/kit.js';
import {slateProfile} from '../../solid/slate.js';
import {cell,S} from '../../solid/runs.js';
import {pitchedRoof} from './pitchedRoof.js';

const grade=.15, low=.325, main=1.725, upper=3.125, ceiling=2.6, attic=.1;
const split=-1.4, toe=1, going=.30, rise=.175;

// Each wing has its own rectangular frame at its own bearing heights so both
// diaphragms engage the plate and articulated-bay collapse solvers.
function shell(site,westSite){
 const {s,draw}=site,d=draw();
 for(const west of [true,false]){
  const f=west?westSite.f:site.f;
  const x=west?-9.2:split,X=west?split:9.2,z=west?-5.4:-5.6,Z=west?4.8:5.6;
  const floor=west?main:upper,roof=floor+ceiling+attic;
  if(west){
   // Continuous strip footings under the brickwork, open earth between.
   for(const b of [z,Z-.375])d(x,grade,b,X,low,b+.375,6);
   for(const a of [x,X-.375])d(a,grade,z+.375,a+.375,low,Z-.375,6);
  }else{
   d(x,grade,z,X,low-.0375,Z,6);
   d(x,low-.0375,z,X,low,-1.2,8);
   d(x,low-.0375,-1.2,2.475,low,Z,45);
   d(2.475,low-.0375,-1.2,X,low,Z,5);
  }
  d.send(s,'slab',f,0,0,{tag:west?'Crawl space footing':'Family room and garage'});
  const piers=west?[x,-5.3,X-.225]:[x,2.475,5.725,X-.225];
  for(let pi=0;pi<piers.length;pi++){
   const a=piers[pi],bay=Math.min(pi,piers.length-2);
   for(const b of [z,Z-.225]){
    d(a,low,b,a+.225,floor-.2,b+.225,7);
    d.send(s,'post',f,0,bay,{strength:west?3.6e6:2.2e6});
    d(a,floor,b,a+.225,floor+ceiling,b+.225,41);
    d.send(s,'post',f,1,bay,{strength:west?1.2e6:1.0e6});
   }
  }
  function floorBay(a,b,A,B,finish){
   d(a,floor-.2,b,A,floor-.175,B,12);
   // Expose real timber and empty pockets when a round opens the floor.
   // Rim beams also close every exposed side of the stair aperture.
   for(const edge of [b,B-.15])d(a,floor-.175,edge,A,floor-.0375,edge+.15,8);
   const bays=Math.ceil((A-a-.1)/1.25);
   for(let j=0;j<=bays;j++){
    const joist=a+j*(A-a-.1)/bays;
    d(joist,floor-.175,b+.15,joist+.1,floor-.0375,B-.15,8);
   }
   d(a,floor-.0375,b,A,floor,B,finish);
  }
  if(west){
   for(const [bi,a,A] of [[0,x,-5.3],[1,-5.3,X]]){
    floorBay(a,z,A,Z,9);
    d.send(s,'slab',f,1,bi,{tag:'Oak living floor'});
   }
   // Brick skirt, with the long walls between the corner piers.
   for(const b of [z,Z-.225]){
    d(x+.225,low,b,-5.3,floor-.2,b+.225,7);
    d(-5.075,low,b,X-.225,floor-.2,b+.225,7);
   }
   for(const a of [x,X-.225])d(a,low,z+.225,a+.225,floor-.2,Z-.225,7);
   for(const a of [-8.5,-2.6]){
    d(a,.69,Z,a+.61,.95,Z+.025,29);
    for(let i=0;i<3;i++)d(a+.025,.74+i*.075,Z+.025,a+.585,.765+i*.075,Z+.05,36);
   }
   d.send(s,'wall',f,0,0,{tag:'Brick plinth'});
  }else{
   // Split the bedroom deck by structural bay while keeping the entire
   // 2.40 x 3.55 stairwell open through every layer.
   floorBay(x,z,2.475,-1.4,45);
   floorBay(toe,-1.4,2.475,2.15,9);
   floorBay(x,2.15,2.475,Z,9);
   d.send(s,'slab',f,1,0,{tag:'Bedroom floor around stairwell'});
   floorBay(2.475,z,2.9,-1.4,45);
   floorBay(2.9,z,5.725,-1.4,9);
   floorBay(2.475,-1.4,5.725,2.15,9);
   floorBay(2.475,2.15,5.725,Z,9);
   d.send(s,'slab',f,1,1,{tag:'Bedroom floor'});
   floorBay(5.725,z,X,Z,9);
   d.send(s,'slab',f,1,2,{tag:'East bedroom floor'});
  }
  const spans=west?[[x,-5.3],[-5.3,X]]:[[x,2.475],[2.475,5.725],[5.725,X]];
  for(let bi=0;bi<spans.length;bi++){
   const [a,A]=spans[bi];
   d(a,floor+ceiling,z,A,floor+ceiling+.025,Z,12);
   d(a,floor+ceiling+.025,z,A,roof,Z,8)[8]=.32;
   d.send(s,'slab',f,2,bi,{tag:'Ceiling joists'});
  }
 }
 // Where the two wings meet, the common wall stops against the ends of
 // the stairwell. Its high tie is flush with the living room ceiling.
 const f=site.f;
 const returns=[[-5.375,-1.4],[2.15,5.375]];
 for(const [z,Z] of returns)d(split,low,z,-1.175,upper-.2,Z,8);
 d.send(s,'wall',f,0,0,{tag:'Foyer and den returns'});
 for(const [z,Z] of returns){
  d(split,upper,z,-1.175,upper+ceiling,Z,49);
  d(split-.0375,main,Math.max(z,-5.175),split,main+.125,Math.min(Z,4.575),41);
 }
 d(split,main+ceiling,-1.4,-1.175,upper+ceiling,2.15,49);
 d.send(s,'wall',f,1,0,{tag:'Stair hall returns'});
}

// Material 46, finish six is the engine's woven Venetian blind, including
// individual slats and ladder tapes. Hang it behind the movable sash, with
// an actual weighted bottom rail and headbox. Drop varies by room.
function blind(d,a,b,head,drop){
 const y=head-drop;
 d(a,head-.075,-.225,b,head,-.15,41);
 const shade=d(a+.025,y,-.2125,b-.025,head-.075,-.1875,46);
 shade[8]=.095;shade[10]=6;
 d(a+.0125,y-.0375,-.225,b-.0125,y,-.175,41);
}
function windowUnit({s,f},d,bay,seat,[a,b,y,h,drop,shutters]){
 const c=cell((a+b)/2)*S,m=cell((y+h)/2)*S;
 // A thin apron under the sill, flat side casings and a projecting
 // drip cap. The two sash tracks meet just behind the outside stop.
 d(a-.05,y-.0875,0,b+.05,y-.05,.025,41);
 d(a-.0875,y-.05,0,b+.0875,y,.0875,41);
 d(a,y,-.2625,b,y+.0375,.025,41);
 d(a,h-.0375,-.15,b,h,0,41);
 d(a-.05,h,0,b+.05,h+.05,.0375,41);
 d(a-.075,h+.05,0,b+.075,h+.075,.0625,41);
 for(const x of [a-.05,b])d(x,y,0,x+.05,h,.0375,41);
 for(const x of [a,b-.0375])d(x,y,-.15,x+.0375,h,0,41);
 d(c-.025,y,-.15,c+.025,h,-.0125,41);
 d(a,m-.025,-.125,b,m+.0125,-.025,41);
 d(a,y,-.1125,b,m,-.0875,10);
 d(a,m,-.0875,b,h,-.0625,10);
 blind(d,a,b,h,drop);
 // The two louvred fields sit behind the perimeter stiles. Narrow
 // relief on the face catches the sun without a second solid panel.
 if(shutters)for(const x of [a-.4125,b+.0875]){
  const X=x+.325;
  for(const u of [x,X-.025])d(u,y,0,u+.025,h,.0375,35)[8]=.25;
  for(const [v,V] of [[y,y+.0375],[m-.025,m+.025],[h-.0375,h]])
   d(x+.025,v,0,X-.025,V,.0375,35)[8]=.25;
  for(const [v,V] of [[y+.0375,m-.025],[m+.025,h-.0375]]){
   d(x+.025,v,0,X-.025,V,.0125,60);
   const count=Math.round((V-v)/.075);
   for(let j=0;j<count;j++){
    const l=v+(V-v)*j/count;
    d(x+.025,l,.0125,X-.025,l+.05,.025,35)[8]=.19;
   }
  }
 }
 sash(s,d,f,seat,bay);
}

// Local +Z faces out. The same opening punches both skins and both
// mouldings. Door and bay units supply their own joinery in the void.
// Openings are [left, right, sill, head, optional blind drop, shutters].
function elevation(site,side,plane,floor,a,b,bay,holes,inside=49){
 const {s,f,draw}=site,seat=floor===low?0:1;
 const d=side%2?draw(plane,floor,0,side):draw(0,floor,plane,side);
 for(const [l,r,y,h] of holes)d(l,y,-.3,r,h,.15,1);
 const voids=d.take(),brick=seat===0;
 d(a,0,-.225,b,ceiling,brick?-.125:-.05,inside);
 if(brick)d(a,0,-.125,b,ceiling,0,7);
 else{
  // Alternating 12.5 mm reveals throw thin shadows along the lap edges.
  // Stock 9 already draws 144 mm courses. Double the exposed relief
  // on the street. On the sides, three courses share a backing board.
  const courses=side===0?12:6;
  for(let j=0;j<courses;j++)d(a,j*ceiling/courses,-.05,b,(j+1)*ceiling/courses,j%2?-.0125:0,9);
 }
 const end=side%2?.0375:0;
 d(a+end,0,-.2625,b-end,.125,-.225,inside===8?40:41);
 d(a+end,ceiling-.0875,-.2625,b-end,ceiling,-.225,41);
 s.add('wall',stock(gauges(d.take(),'wall'),voids),f,seat,{bay,tag:brick?'Face brick':'Cedar clapboards'});
 for(const opening of holes)if(opening[4])windowUnit(site,d,bay,seat,opening);
}

function outside(site,westSite){
 const {draw,s,f}=site;
 // Lower brick storey. The garage has a separate outside service door.
 elevation(site,0,5.6,low,-1.175,2.475,0,[[-.8,2.1,0,2.375]]);
 elevation(site,0,5.6,low,2.7,5.725,1,[[2.875,5.55,0,2.375]]);
 elevation(site,0,5.6,low,5.95,8.975,2,[[6.125,8.8,0,2.375]]);
 elevation(site,1,9.2,low,-5.375,5.375,2,[[-.925,.675,0,2.375],[2.2,4.2,.85,2.275,.54]],8);
 elevation(site,2,-5.6,low,-2.475,1.175,0,[[-2.3,.9,0,2.375]],8);
 elevation(site,2,-5.6,low,-5.725,-2.7,1,[[-5.2,-3.225,.825,2.275,.425]],8);
 elevation(site,2,-5.6,low,-8.975,-5.95,2,[[-8.4,-6.425,.825,2.275,.82]],8);

 // Paired upstairs windows follow the rhythm of the two garage bays.
 for(const [i,a,b,l,r,drop] of [[0,-1.175,2.475,-.425,1.725,.55],[1,2.7,5.725,3.375,5.05,.89],[2,5.95,8.975,6.625,8.3,.37]]){
  elevation(site,0,5.6,upper,a,b,i,[[l,r,.775,2.25,drop,true]]);
  const bath=i===0;
  elevation(site,2,-5.6,upper,-b,-a,i,[[-r,-l,bath?1.325:.775,2.25,bath?.72:i===1?.46:.74]]);
 }
 elevation(site,1,9.2,upper,-5.375,5.375,2,[[-.425,1.175,.8,2.25,.31]]);
 elevation(westSite,0,4.8,main,-8.975,-1.625,0,[[-7.75,-2.85,.475,2.35]]);
 elevation(westSite,3,-9.2,main,-5.175,4.575,0,[[-2.15,.075,.8,2.25,.55]]);
 elevation(westSite,2,-5.4,main,1.625,8.975,0,[[1.8,4.725,0,2.375],[5.525,7.475,1.075,2.3,.39]]);
 const d=draw();
 // Continuous belt courses cover the floor edges and turn the corners.
 for(const [x,X,z,Z,y,fr] of [[-9.2,split,-5.4,4.8,main,westSite.f],[split,9.2,-5.6,5.6,upper,f]]){
  d(x,y-.2,Z,X,y,Z+.075,41);
  d(x,y-.2,z-.075,X,y,z,41);
  d(x,y-.075,Z+.075,X,y,Z+.1125,28);
  const side=x===split?X:x-.075;
  d(side,y-.2,z,side+.075,y,Z,41);
  d.send(s,'trim',fr,1,0,{tag:'Water table'});
 }
}

function roof(site,west){
 const {s,f,draw}=site;
 const d=draw(),y=(west?main:upper)+ceiling+attic,steps=west?12:15;
 // A whole number of grid cells per course keeps the end boards and
 // the tile undersides coincident at every house placement.
 const ridge=west?-.3:0,course=west?.4625:.4,half=steps*course;
 const x=west?-9.65:-1.825,X=west?split:9.65;
 const bay=west?0:1;
 // Use Meridian's intact pitched skin. The underlying courses remain
 // individually cuttable, even at the gable and along the projecting eave.
 for(const sign of [-1,1]){
  for(let i=0;i<steps;i++){
   const z=ridge+sign*i*course,Z=z+sign*course;
   const h=y+(steps-1-i)*.1;
   d(x,h,Math.min(z,Z),X,h+.125,Math.max(z,Z),13)[8]=.085;
   d(x,h+.125,Math.min(z,Z),X,h+.1625,Math.max(z,Z),13);
  }
  const part=d.send(s,'roof',f,2,bay,{tag:west?'Living wing tiles':'Bedroom wing tiles'});
  part.stock=true;
  part.surface=slateProfile(part,steps,y,.1,sign);
  part.surface.verge=41;
 }
 // The fitted underside goes through the centre of each course. The
 // final half rise reaches the ridge above the last physical board.
 const {band,send}=pitchedRoof(site);
 const top=y+steps*.1,r=(steps-.5)*course;
 for(const edge of west?[-9.2]:[split,9]){
  band(y,top-.1,steps-1,[edge,ridge-r,edge+.2,ridge+r],[edge,ridge,edge+.2,ridge],9,.24,top-.05);
  const v=edge===9?9.2:edge-.05;
  d(v,y+.175,ridge-.4,v+.05,y+.8,ridge+.4,41);
  for(let i=0;i<6;i++)d(v+(edge===9?.05:-.025),y+.25+i*.0875,ridge-.325,v+(edge===9?.075:0),y+.3+i*.0875,ridge+.325,11);
 }
 send('wall',2,bay,'Cedar gable infill');
 d(x,top+.0625,ridge-.1375,X,top+.15,ridge+.1375,26);
 d(x,top+.15,ridge-.075,X,top+.1875,ridge+.075,26);
 d.send(s,'trim',f,2,bay,{tag:'Ridge and attic louvres'});
 for(const sign of [-1,1]){
  const z=ridge+sign*half;
  const reach=west?.45:.4;
  const a=sign>0?z-reach:z,b=sign>0?z:z+reach;
  d(x,y-.2,a,X,y,b,41)[8]=.24;
  const lip=sign>0?z:z-.1375;
  d(x,y-.0875,lip,X,y+.025,lip+.1375,36)[8]=.07;
  d(x,y+.025,lip,X,y+.0625,lip+.1375,41);
  const u=west?-9.1375:9.0375;
  const face=sign>0?a+.125:b-.225;
  d(u,low,face,u+.1,y-.25,face+.1,41)[8]=.095;
  d(u,y-.25,a,u+.1,y-.2,b,41)[8]=.095;
  d(u,low-.0875,a,u+.1,low,b,36)[8]=.085;
 }
 d.send(s,'trim',f,2,bay,{tag:'Boxed eaves and rainwater goods'});
}

// A box bay with glazed returns, a deep window seat and a broad undivided
// centre light. The side sashes can open without moving the picture pane.
function pictureBay({s,f,draw}){
 const d=draw(0,main,4.8),a=-7.75,b=-2.85;
 d(a,.1,0,b,.4125,.65,8)[8]=.18;
 d(a-.0875,.4125,0,b+.0875,.475,.7375,41);
 d(a-.0875,2.35,0,b+.0875,2.4375,.725,41);
 d(a-.1625,2.4375,0,b+.1625,2.5,.8,24)[8]=.07;
 for(const x of [a+.12,-5.425,b-.37]){
  d(x,-.3,.1125,x+.25,.1,.2,41);
  d(x,-.125,.2,x+.25,.1,.425,41);
 }
 d(a,.475,-.45,b,.5375,0,9);
 d(a+.1,.475,0,b-.1,.5375,.55,9);
 for(let i=0;i<3;i++){
  const u=a+.125+1.55*i;
  d(u,.5375,-.4,u+1.525,.625,.475,39);
 }
 d.send(s,'trim',f,1,0,{tag:'Copper hood and window seat'});
 for(const x of [a,b-.0625]){
  for(const z of [0,.5875])d(x,.475,z,x+.0625,2.35,z+.0625,41);
  d(x+.025,.475,.0625,x+.05,2.35,.5875,10);
  d(x,1.9375,.0625,x+.0625,1.975,.5875,41);
 }
 for(const [l,r,drop] of [[a+.0625,-6.65,.74],[-6.5875,-4,.28],[-3.9375,b-.0625,.59]]){
  if(l>a+.0625)d(l-.0625,.475,.55,l,2.35,.65,41);
  d(l,.475,.55,r,.525,.65,41);
  d(l,1.9375,.5625,r,1.975,.65,41);
  d(l,2.3,.5625,r,2.35,.65,41);
  if(r-l<1.1)d(l,1.2375,.5625,r,1.275,.6375,41);
  else for(const x of [-5.7375,-4.875])d(x,1.975,.575,x+.025,2.3,.625,41);
  d(l,.525,.575,r,2.3,.6,10);
  const inner=draw(0,main,5.5);
  blind(inner,l,r,2.35,drop);
  inner.send(s,'trim',f,1,0,{tag:'Bay Venetian'});
 }
 sash(s,d,f,1,0);
 for(const x of [a,b-.25]){
  for(let i=0;i<4;i++){
   const u=x+i*.0625;
   const fold=d(u,.625,-.3125-(i%2)*.025,u+.0625,2.35,-.2625-(i%2)*.025,39);
   fold[8]=.06;fold[10]=7;
  }
 }
 d(a,2.35,-.35,b,2.4125,-.225,40);
 d.send(s,'trim',f,1,0,{tag:'Pleated linen'});
}

function slider({s,f,draw},x,X,y,z,seat){
 const d=draw(0,y,z),c=(x+X)/2;
 for(const u of [x,X-.0625])d(u,0,0,u+.0625,2.375,.225,41);
 d(x+.0625,2.3,0,X-.0625,2.375,.225,41);
 // The moving leaf is parked over the fixed light on the inside track.
 const a=seat?x+.0625:c,b=seat?c:X-.0625;
 for(const v of [.05,.1375]){
  d(a,0,v,b,.1,v+.05,54);
  d(a,2.2125,v,b,2.3,v+.05,54);
  for(const u of [a,b-.05])d(u,.1,v,u+.05,2.2125,v+.05,41);
  d(a+.05,.1,v+.0125,b-.05,2.2125,v+.0375,10);
 }
 const u=seat?b-.05:a;
 d(u,.9,.1875,u+.05,1.25,.275,29);
 d.send(s,'sash',f,seat,seat?0:1,{tag:seat?'Kitchen deck slider':'Den patio slider'});
}

// The front door stands open against its jamb. The rough opening is
// wider than the stops and lever hardware.
function entry(site){
 const {draw,s,f}=site;
 const d=draw(0,low,5.6);
 for(const a of [-.8,-.325,1.525,2])d(a,0,-.225,a+.1,2.375,0,41);
 for(const a of [-.7,1.625]){
  d(a,0,-.1875,a+.375,.475,-.025,35)[8]=.19;
  for(const y of [.475,1.075,1.675])d(a,y,-.1375,a+.375,y+.05,-.0625,41);
  d(a,.525,-.1125,a+.375,2.3,-.0875,10);
 }
 d(-.8,2.3,-.225,2.1,2.375,0,41);
 d(-.225,.0125,-1.475,-.15,2.3,-.1125,35)[8]=.085;
 for(const z of [-1.375,-.7625]){
  for(const [a,b] of [[.125,.75],[.8625,1.475],[1.5875,2.1375]])d(-.15,a,z,-.125,b,z+.5,35)[8]=.15;
 }
 d(-.125,.8875,-1.4,-.0625,1.125,-1.3375,55);
 d(-.0625,.9875,-1.425,.0125,1.0375,-1.25,55);
 s.add('sash',stock(gauges(d.take(),'sash')),f,0,{bay:1,tag:'Open six-panel front door and sidelights'});

 // Iron balustrades and square columns under a shallow pediment.
 d(-.925,-.175,0,2.225,0,1.55,5);
 d(-.8,-.175,1.55,2.1,-.15,1.975,21);
 for(const x of [-.725,2.025]){
  d(x-.1,0,1.175,x+.1,2.475,1.375,41);
  for(const y of [0,2.325])d(x-.1375,y,1.1375,x+.1375,y+.15,1.4125,41);
  for(let j=0;j<6;j++){
   const z=.075+.1875*j;
   d(x-.025,0,z,x+.025,.9,z+.0375,29);
  }
  d(x-.0375,.9,0,x+.0375,.9625,1.175,29);
  d(x-.0875,1.575,.05,x+.0875,1.875,.2125,18)[8]=.05;
  for(const y of [1.5125,1.875])d(x-.1125,y,0,x+.1125,y+.0625,.2375,29);
 }
 d(-1,2.475,0,2.3,2.6,1.625,41)[8]=.23;
 d(-1.15,2.6,.1125,2.45,2.6375,1.8125,41)[8]=.32;
 d(.5125,3.2,.1125,.7875,3.275,1.8125,26);
 s.add('trim',stock(gauges(d.take(),'trim')),f,0,{bay:1,tag:'Stoop and portico'});
 // Hollow pediment. The raking cornice has the same pitch as the tiles,
 // with a closed soffit over the columns and a recessed painted tympanum.
 const {band,send}=pitchedRoof(site,low);
 for(const [z,Z,mat] of [[5.7125,7.35,13],[7.35,7.4125,41]]){
  band(2.6375,3.2,15,[-1.15,z,-1.0125,Z],[.5125,z,.65,Z],mat,.26);
  band(2.6375,3.2,15,[2.3125,z,2.45,Z],[.65,z,.7875,Z],mat,.26);
 }
 for(const z of [5.7125,7.2875])
  band(2.6375,3.2,15,[-1.0125,z,2.3125,z+.0625],[.65,z,.65,z+.0625],41,.42);
 send('roof',0,1,'Portico tiles and raking cornice');
}

function garage({s,f,draw}){
 const d=draw(0,low,0);
 // One panel door is down, the other travels back on ceiling tracks.
 d(2.875,0,5.425,5.55,1.825,5.5,41)[8]=.2;
 d(2.875,2.25,5.425,5.55,2.375,5.5,41);
 for(let j=0;j<4;j++){
  const a=2.875+j*.675;
  d(a,1.825,5.425,a+.0875,2.25,5.5,41);
  d(a+.0875,1.825,5.45,a+.6125,2.25,5.475,47);
  d(a+.6125,1.825,5.425,a+(j===3?.65:.675),2.25,5.5,41);
  for(let k=0;k<3;k++)d(a+.05,.075+k*.5875,5.5,a+.6125,.56+k*.5875,5.55,41);
 }
 d(4.1,.5,5.55,4.325,.55,5.6,29);
 d.send(s,'sash',f,0,2,{tag:'Panel garage door'});
 for(const x of [6.125,8.7375])d(x,2.375,2.95,x+.0625,2.5,5.375,11);
 d(6.1875,2.4,2.975,8.7375,2.4625,5.375,41)[8]=.25;
 d.send(s,'trim',f,0,3,{tag:'Raised garage door and tracks'});
 for(const x of [4.15,7.4]){
  d(x,2.5,.875,x+.075,2.6,4.95,54);
  d(x-.1375,2.3375,.8,x+.2125,2.5,1.25,29);
  d(x-.075,2.3125,.825,x+.15,2.3375,1.225,50);
  d.send(s,'fixture',f,1,x<5?2:3,{tag:'Garage door drive'});
 }
 for(const z of [-.675,.85])d(8.975,0,z,9.2,2.375,z+.075,41);
 d(8.975,2.3,-.6,9.2,2.375,.85,41);
 // Fold the side leaf all the way back against the outside wall. A
 // 90-degree leaf would foul the straight path through the raised bay.
 d(9.225,.0125,.85,9.3,2.3,2.3,41);
 for(const h of [.225,1.125,2.025])d(9.2,h,.85,9.225,h+.1125,.9625,29);
 d(9.3,.95,2.1125,9.4,1.0375,2.2125,55);
 d.send(s,'wall',f,0,3,{tag:'Garage side entry'});
 d(9.2,-.175,-.85,10.2,-.15,1.075,21);
 d(2.7,-.175,5.6,8.975,-.15,7.1,5);
 d.send(s,'slab',f,0,3,{tag:'Garage aprons'});
 // Back bench, drawer chest, peg rail, bench vice and a pair of shelves.
 d(2.8,0,-.96,3.725,.875,-.375,33)[8]=.04;
 for(let j=0;j<4;j++)d(2.85,.175+j*.175,-.4125,3.675,.2125+j*.175,-.3375,54);
 for(const x of [4,6.625,8.5])d(x,0,-.96,x+.1,.875,-.425,11)[8]=.035;
 d(2.775,.875,-1,8.6625,.9625,-.3375,9);
 d(4.25,.9625,-.6875,4.475,1.1,-.35,11)[8]=.17;
 for(const x of [4.25,4.4])d(x,1.1,-.6875,x+.075,1.2,-.35,11);
 for(const h of [1.525,1.9875])d(5.25,h,-1.05,8.55,h+.05,-.7625,8);
 for(let i=0;i<5;i++){
  const x=5.45+i*.325;
  d(x,1.575,-1.025,x+.225,1.85,-.8,[35,9,33,34,38][i]);
  d(x-.0125,1.85,-1.0375,x+.2375,1.875,-.7875,54);
 }
 s.add('furniture',stock(gauges(d.take(),'furniture')),f,0,{bay:2,tag:'Workshop'});
 d(4.6,0,-.88,4.975,.3875,-.58,17);
 d(4.725,.3875,-.78,4.85,.4625,-.68,23);
 d.send(s,'prop',f,0,2,{tag:'Workshop petrol can'});
}

// Straight parts in a local flight run east. Reversing the pen turns the
// lower flight west and lets both flights share the same full-width landing.
function flight(site,d,count,width,base,deck,tag){
 const {s,f}=site;
 for(let i=0;i<count;i++){
  const x=i*going,y=(i+1)*rise;
  if(deck){
   d(x,y-.05,0,x+going,y,width,9);
   for(const z of [0,width-.1125])d(x,Math.max(0,y-.2625),z,x+going,y-.05,z+.1125,8);
  }else{
   // The riser laps the previous tread. Below it a thin cheek closes
   // the storage void on the exposed side of the flight.
   const bottom=Math.max(-base,y-rise-.0375);
   const cheek=base?width-.0625:0;
   if(bottom> -base)d(x,-base,cheek,x+going,bottom,cheek+.0625,8);
   if(base&&i===count-1)d(x+going-.075,-base,0,x+going,bottom,cheek,40);
   d(x,bottom,0,x+going,y-.0375,width,8)[8]=.35;
   d(x,y-.0375,0,x+going,y,width,9);
  }
  for(const z of deck?[0,width-.0625]:[base?width-.0625:0]){
   const rail=d(x,y+.8,z,x+going,y+.8+rise+.0625,z+.0625,29);
   // The same sloped iron profile as King's exterior stairs.
   rail[8]=.057;rail[10]=base||deck?5:6;
   const newel=i===0||i===count-1,w=newel?.0625:.0375;
   d(x,y,z,x+w,y+.8,z+w,newel||deck?8:41);
  }
 }
 d.send(s,'stair',f,deck?1:0,1,{tag});
}
function stairs(site){
 const {s,f,draw}=site;
 flight(site,draw(toe,low,2.15,2),8,1.775,0,false,'Foyer to living room');
 flight(site,draw(split,main,-1.4),8,1.775,main-low,false,'Living room to bedroom hall');
 const doors=draw(toe,low,0,1);
 for(const a of [-.2625,.575]){
  doors(a,.1125,0,a+.7875,2.4,.0375,8);
  const x=a<0?.4375:.6125;
  doors(x,.925,.0375,x+.05,1.1375,.075,55);
 }
 doors.send(s,'trim',f,0,1,{tag:'Under-stair cupboard'});
 const d=draw(0,upper,0);
 for(const z of [.375,2.025])d(toe,0,z,toe+.1,1,z+.1,40);
 for(let i=1;i<=9;i++){
  const z=.425+i*.16;
  d(toe+.025,0,z,toe+.075,.8875,z+.05,41);
 }
 d(toe,.8875,.475,toe+.1,.975,2.025,9);
 d.send(s,'trim',f,1,1,{tag:'Landing balustrade'});
}

// A cased passage cuts completely through the partition and both skirts.
// The lining takes 75 mm from the rough opening on each side.
function partition(site,d,a,b,l,r,seat,bay,tag,mat=49){
 const {s,f}=site;
 for(const [u,v] of [[a,l],[r,b]]){
  d(u,0,0,v,ceiling,.125,mat);
  if(v-u>.2)for(const z of [-.025,.125])d(u+.1,0,z,v-.1,.1125,z+.025,41);
 }
 d(l,2.375,0,r,ceiling,.125,mat);
 for(const x of [l,r-.075])d(x,0,-.0375,x+.075,2.3,.1625,41);
 d(l,2.3,-.0375,r,2.375,.1625,41);
 d.send(s,'wall',f,seat,bay,{tag});
}
function partitions(site){
 const {s,f,draw}=site;
 const d=draw(0,low,0);
 // Preserve 1.475 m from the foot of the stairs to the garage wall.
 partition(site,draw(2.6,low,0,3),-1.05,5.3375,2.675,4.4,0,2,'Garage to foyer',12);
 d(2.475,0,-1.2,8.9375,ceiling,-1.05,8);
 d(2.475,0,-1.2375,8.9375,.1375,-1.2,40);
 d(2.475,ceiling-.1125,-1.2375,8.9375,ceiling,-1.2,9);
 d.send(s,'wall',f,0,2,{tag:'Panelled media wall'});
 const up=draw(0,upper,0);
 up(2.9,0,-5.3375,3.025,ceiling,-1.525,49);
 up(3.375,0,.65,3.5,ceiling,5.3375,49);
 for(const [x,z,Z] of [[2.875,-5.3375,-1.525],[3.025,-5.3375,-1.525],[3.35,.8,2],[3.5,.8,5.3375]])
  up(x,0,z,x+.025,.1125,Z,41);
 up.send(s,'wall',f,1,2,{tag:'Bedroom partitions'});
 partition(site,draw(0,upper,-1.525),-1.175,2.9625,1.1625,2.8375,1,1,'Bathroom');
 partition(site,draw(0,upper,-1.525),2.9625,8.9375,3.55,5.25,1,2,'Garden bedroom');
 partition(site,draw(0,upper,2.15),-1.175,3.375,1.425,3.125,1,1,'Front bedroom');
 partition(site,draw(0,upper,.65),3.5,8.9375,4.575,6.275,1,3,'East bedroom');
}

function yard(site,deckSite){
 const {s,f,draw}=site,df=deckSite.f,d=draw(0,main,0);
 // Posts land on six concrete shoes in their own deck frame.
 const xs=[-7,-4.45,-1.9];
 for(let i=0;i<xs.length;i++)for(const z of [-8.6,-5.85]){
  const x=xs[i];
  d(x-.05,grade-main,z-.05,x+.2,grade-main+.2,z+.2,5);
  d.send(s,'slab',df,0,Math.min(i,1),{tag:'Deck footing'});
  d(x,grade-main+.2,z,x+.15,-.2375,z+.15,8);
  d.send(s,'post',df,0,Math.min(i,1),{tag:'Cedar deck post',strength:.45e6});
 }
 for(const [bi,a,b] of [[0,-7.1,-4.45],[1,-4.45,-1.55]]){
  for(const z of [-8.6,-5.85])d(a,-.2375,z,b,-.0625,z+.15,8);
  d(a,-.0625,-8.75,b,0,-5.475,9);
  d(a,-.2375,-8.75,b,-.0625,-8.6,8);
  d.send(s,'slab',df,1,bi,{tag:'Raised cedar deck'});
 }
 function guard(x,z,length,turn){
  const rail=draw(x,main,z,turn);
  const n=Math.ceil(length/.17);
  for(let i=0;i<=n;i++){
   const p=i*(length-.0875)/n;
   rail(p,0,0,p+(i%8&&i<n?.0375:.0875),.925,.0875,8);
  }
  rail(0,.925,-.025,length,1,.1125,9);
  rail(0,.15,.0875,length,.225,.1125,8);
  rail.send(s,'trim',df,1,0,{tag:'Deck railing'});
 }
 guard(-7.1,-8.75,5.55,0);
 guard(-1.6375,-5.4,3.2375,1);
 guard(-7.1,-5.55,1.5,1);
 flight(deckSite,draw(-9.8,grade,-8.75),9,1.7,0,true,'Lawn to deck');
 const patio=draw();
 for(let i=0;i<3;i++){
  const x=-1.25+i*1.575;
  patio(x,grade,-8.575,x+1.5625,.2,-5.6,21);
 }
 patio.send(s,'slab',f,0,1,{tag:'Den terrace'});
}

// All freestanding pieces go through the Builder's furniture island split.
// A lamp stays on its table. Separate chairs remain separate bodies.
function furnish({s,f},d,seat,bay,tag){
 d.send(s,'furniture',f,seat,bay,{tag});
}
function lamp(d,x,y,z,tint){
 d(x-.125,y,z-.125,x+.125,y+.0375,z+.125,55);
 d(x-.075,y+.0375,z-.075,x+.075,y+.225,z+.075,tint)[8]=.14;
 d(x-.025,y+.225,z-.025,x+.025,y+.4125,z+.025,55);
 const shade=d(x-.1875,y+.4125,z-.1875,x+.1875,y+.65,z+.1875,18);
 shade[8]=.06;shade[10]=4;
 d(x-.0375,y+.65,z-.0375,x+.0375,y+.6875,z+.0375,55);
}
function cabinet(d,x,z,w,h,count=3){
 d(x+.05,0,z+.025,x+w-.05,.09,z+.4,40);
 d(x,.09,z,x+w,h,z+.4,8);
 const dy=(h-.09)/count;
 for(let i=0;i<count;i++){
  const y=.09+i*dy;
  d(x+.025,y+.0125,z+.4,x+w-.025,y+dy-.0125,z+.4375,9);
  d(x+w*.4,y+dy*.58,z+.4375,x+w*.6,y+dy*.58+.025,z+.4875,55);
 }
 d(x-.025,h,z-.025,x+w+.025,h+.05,z+.4625,40);
}
function books(d,x,y,z,n){
 const colors=[35,39,33,40,38,9,46];
 for(let i=0;i<n;i++){
  const u=x+i*.0625;
  d(u,y,z,u+.0625,y+.2125+(i*7%5)*.025,z+.2,colors[i%7])[8]=.48;
 }
}
function couch(d,x,z,bays,cloth,accent,chaise){
 const end=x+.2+bays*.8;
 d(x+.075,0,z+.1,end+.125,.125,z+.9,40);
 d(x,.125,z,end+.2,.3,z+.95,cloth);
 for(const u of [x,end])d(u,.3,z,u+.2,.7125,z+.95,cloth);
 for(let i=0;i<bays;i++){
  const a=x+.2+i*.8;
  d(a,.3,z,a+.8,.8,z+.1875,cloth);
  d(a+.0125,.3,z+.1875,a+.7875,.5,z+.9375,cloth);
  d(a+.0125,.5,z+.1875,a+.7875,.8875,z+.3625,cloth);
  if(i===0||i===bays-1)d(a+.0875,.5,z+.3625,a+.475,.8125,z+.525,i?accent:39)[8]=.035;
 }
 if(chaise){
  d(end-.8,0,z+.95,end+.2,.3,z+2.2,40);
  d(end-.8,.3,z+.95,end+.2,.5,z+2.2,cloth);
  d(end+.0125,.5,z+.95,end+.2,.68,z+2.2,cloth);
 }
}

function den(site){
 const {draw}=site,d=draw(0,low,0);
 // A run of tongue-and-groove reveals, walnut chair rail and a built-in
 // bookcase follow the back of the stair and the garage partition.
 d(-1.175,0,-1.525,1,ceiling,-1.4,8);
 d(-1.175,.9375,-1.575,1,1.0125,-1.525,40);
 d(-1.175,0,-1.5625,1,.15,-1.525,40);
 for(const x of [2.65,3.025,3.4,6.85,7.225])d(x,.1375,-1.225,x+.025,2.4875,-1.2,40);
 d.send(site.s,'wall',site.f,0,1,{tag:'Den panelling'});
 couch(d,3.325,-4.975,4,46,35,true);
 d(3.6,0,-4.025,5.9125,.025,-2,48);
 d(4.05,.025,-3.375,5.55,.325,-2.675,8);
 d(3.975,.325,-3.4375,5.625,.425,-2.6125,39);
 d(4.425,.425,-3.275,4.8375,.4625,-2.9125,33);
 d(4.4625,.4625,-3.2625,4.8625,.5,-2.95,57);
 furnish(site,d,0,2,'Family sectional and ottoman');

 const tv=draw(5.25,low,-1.2375,2);
 tv(-1.5,0,.025,1.5,.125,.4,40);
 tv(-1.6,.125,0,1.6,.5125,.45,8);
 for(const a of [-1.55,.7]){
  tv(a,.1625,.45,a+.85,.475,.4875,40);
  tv(a+.3125,.4,.4875,a+.55,.425,.5375,55);
 }
 tv(-.625,.2,.45,.625,.4125,.475,56);
 tv(-1.6625,.5125,-.0125,1.6625,.575,.5,40);
 tv(-.4,.575,.075,.4,.6375,.425,29)[8]=.04;
 tv(-.075,.6375,.2,.075,.8,.3,29);
 tv(-1,.8,.1875,1,1.95,.275,56)[8]=.026;
 tv(-.9625,.8375,.275,.9625,1.9125,.2875,47)[8]=.15;
 for(const a of [-1.4625,1.15]){
  tv(a,.575,.075,a+.3125,1.2,.35,40);
  tv(a+.025,.6,.35,a+.2875,1.175,.375,37);
 }
 furnish(site,tv,0,2,'Stereo and television');
 const shelf=draw(8,low,-1.2375,2);
 for(const a of [-.7,.65])shelf(a,0,0,a+.05,2.125,.35,40);
 for(let i=0;i<6;i++){
  const y=.075+i*.4;
  shelf(-.65,y,0,.65,y+.05,.35,8);
  if(i<5)books(shelf,i%2?.225:-.5875,y+.05,.0875,i%2?5:6);
 }
 furnish(site,shelf,0,3,'Walnut bookcase');
 const foyer=draw(-1.1375,low,3.375,1);
 cabinet(foyer,-.625,0,1.25,.75,2);
 lamp(foyer,-.375,.8,.2375,35);
 foyer(-.45,1.2,-.0375,.55,2.15,0,55);
 foyer(-.375,1.275,0,.475,2.075,.025,47);
 furnish(site,foyer,0,1,'Foyer mirror and console');
}

function hearth(site){
 const {s,f,draw}=site,d=draw();
 // The shoulders step out beyond the rake, so the two clay flues do
 // not rely on an overlapping column hidden inside a roof course.
 for(const x of [-10.175,-9.4125])d(x,grade,1.425,x+.1375,4.2,3.275,7);
 for(const z of [1.425,3.1375])d(-10.0375,grade,z,-9.4125,4.2,z+.1375,7);
 for(const [y,h] of [[grade,main-.2],[main,4.2]])d(-9.275,y,1.425,-9.2,h,3.275,7);
 for(let i=0;i<3;i++)d(-10.175,4.2+.1*i,1.5+i*.1,-9.4-i*.125,4.3+.1*i,3.2-i*.1,7);
 d(-10.175,4.5,1.825,-9.65,6.4375,2.875,7);
 d(-10.225,6.4375,1.775,-9.6,6.5375,2.925,26);
 d(-10.25,6.5375,1.75,-9.575,6.6375,2.95,28);
 for(const z of [1.9625,2.425]){
  d(-10.075,6.6375,z,-9.75,6.9125,z+.325,13);
  d(-10.0875,6.9125,z-.0125,-9.7375,6.975,z+.3375,26);
 }
 d.send(s,'wall',f,1,0,{tag:'Corbelled chimney'});
 const fire=draw(-8.9375,main,2.35,1);
 fire(-1.1875,0,0,1.1875,.125,.75,20);
 for(const x of [-1.05,.575])fire(x,.125,0,x+.475,.975,.3875,7);
 fire(-.575,.125,0,.575,.975,.125,19);
 fire(-1.05,.975,0,1.05,1.25,.3875,7);
 fire(-1.15,1.25,0,1.15,1.3375,.475,40);
 fire(-.5375,.125,.2,.5375,.2,.475,29);
 for(let i=0;i<3;i++)fire(-.425,.2+i*.1125,.2875,.425,.3125+i*.1125,.4125,i%2?8:15);
 // A matted coastal print, in a narrow walnut frame above the fire.
 fire(-.825,1.475,-.0375,.825,2.35,0,40);
 fire(-.7625,1.5375,0,.7625,2.2875,.025,39);
 fire(-.6875,1.6125,.025,.6875,2.2125,.0375,36);
 fire(-.6875,1.6125,.0375,.6875,1.875,.05,33);
 fire(-.3875,1.875,.0375,-.225,2.0375,.05,39);
 fire.send(s,'wall',f,1,0,{tag:'Fireplace and Hollow Bay print'});
}

function chair(d,x,z,side){
 for(const u of [x-.225,x+.175]){
  d(u,0,z-.2,u+.05,.45,z+.2,40);
  d(u,.45,z+.2*side-.0375,u+.05,.9,z+.2*side+.0375,40);
 }
 d(x-.2375,.45,z-.1625,x+.2375,.5125,z+.1625,46);
 d(x-.225,.9,z+side*.2-.0375,x+.225,.9875,z+side*.2+.0375,9);
}
function living(site){
 const {draw}=site,d=draw(0,main,0);
 const sofa=draw(-4.125,main,2.475,3);
 couch(sofa,-1.4,0,3,39,33,false);
 furnish(site,sofa,1,0,'Linen sofa');
 d(-7.7125,0,1.125,-5.075,.025,3.825,48);
 for(const z of [1.2,3.7])d(-7.7125,.025,z,-5.075,.0375,z+.05,39);
 for(const z of [1.775,3.075])d(-6.8125,.025,z,-6.2,.3875,z+.075,40);
 d(-6.8875,.3875,1.625,-6.125,.4375,3.3,9);
 d(-6.7125,.4375,2.425,-6.3,.4875,2.925,35);
 d(-6.6625,.4875,2.3875,-6.3375,.525,2.8375,57);
 d(-4.825,0,.4625,-4.4,.55,.8875,40);
 d(-4.9375,.55,.35,-4.2875,.625,1,9);
 lamp(d,-4.6125,.625,.675,33);
 furnish(site,d,1,0,'Cocktail table and reading light');

 const table=draw(-7.1375,main,-.85,1);
 for(const x of [-.7,.575])table(x,0,-.375,x+.125,.725,.375,40);
 table(-.575,.175,-.0625,.575,.3125,.0625,8);
 table(-1,.725,-.5125,1,.8,.5125,9);
 for(const x of [-.525,.525])for(const dir of [-1,1]){
  chair(table,x,dir*.82,dir);
  table(x-.175,.8,dir*.31-.15,x+.175,.825,dir*.31+.15,34);
 }
 table(-.12,.8,-.12,.12,1.0625,.12,35)[8]=.12;
 for(const x of [-.125,.0375])table(x,1.0625,-.075,x+.0875,1.25,.075,x>0?39:38);
 furnish(site,table,1,0,'Trestle table and four chairs');
}

function kitchen(site){
 const {draw}=site,d=draw(-6.5,main,-5.1375);
 // The centre of the sink is also the centre of the garden sash. Return
 // the stone around a real recessed bowl, leaving a full aisle to the island.
 d(-1.475,0,.0375,1.55,.1125,.5,40);
 d(-.725,.1125,0,1.55,.7375,.5875,8);
 for(const [u,v] of [[-.725,-.5],[.5,1.55]])d(u,.7375,0,v,.9,.5875,8);
 d(-.5,.7375,0,.5,.9,.1375,54);
 d(-.5,.7375,.525,.5,.9,.5875,54);
 d(-.5,.7375,.1375,.5,.775,.525,54);
 for(const [u,v] of [[-1.5,-.5],[.5,1.6]])d(u,.9,0,v,.9625,.675,20);
 d(-.5,.9,0,.5,.9625,.1375,20);
 d(-.5,.9,.525,.5,.9625,.675,20);
 d(-.0375,.9625,.05,.0375,1.275,.125,54);
 d(-.0375,1.275,.05,.0375,1.3375,.375,54);
 d(-.0375,1.2,.3125,.0375,1.275,.375,54);
 for(let j=0;j<4;j++){
  const u=-.725+j*.5625;
  d(u+.0125,.125,.5875,u+.55,.8875,.625,9);
  const x=u+(j%2?.0875:.4125);
  d(x,.6375,.625,x+.05,.7875,.6625,55);
 }
 // Panel-ready dishwasher, four-burner range, hood and wall cabinets.
 d(-1.475,.1125,0,-.725,.9,.625,54)[8]=.042;
 d(-1.425,.7625,.625,-.775,.825,.6875,29);
 d(-2.375,0,0,-1.5,.8875,.6375,54)[8]=.043;
 d(-2.325,.175,.6375,-1.55,.6625,.675,56);
 d(-2.2625,.2625,.675,-1.6125,.5875,.6875,47);
 d(-2.325,.6875,.6375,-1.55,.75,.725,54);
 d(-2.375,.8875,0,-1.5,.9375,.65,29)[8]=.09;
 for(const x of [-2.1625,-1.725])for(const z of [.175,.475])
  d(x-.1125,.9375,z-.1125,x+.1125,.9625,z+.1125,11);
 d(-2.375,1.7375,0,-1.5,1.8625,.6,54);
 d(-2.2,1.8625,0,-1.675,2.6,.35,36);
 d(-2.2125,1.7125,.4375,-1.6625,1.7375,.525,18);
 for(const x of [-1.5,1.025]){
  d(x,1.4625,-.0375,x+.475,2.4375,.35,8);
  d(x+.025,1.5,.35,x+.45,2.4,.3875,9);
  d(x+.35,1.6125,.3875,x+.3875,1.775,.425,55);
 }
 furnish(site,d,1,0,'Granite galley and range');
 const fridge=draw(-8.9375,main,-3.65,1);
 fridge(-.5375,0,0,.5375,2.125,.7125,36)[8]=.015;
 for(const x of [-.525,.0125]){
  fridge(x,.6125,.7125,x+.5125,2.1125,.7625,54);
  const u=x<0?-.1:.05;
  fridge(u,.85,.7625,u+.05,1.7375,.825,29)[8]=.068;
 }
 fridge(-.525,.0875,.7125,.525,.5875,.7625,54);
 fridge(-.4,.45,.7625,.4,.5125,.825,29)[8]=.068;
 fridge(-.4625,1.025,.7625,-.175,1.4125,.775,11);
 furnish(site,fridge,1,0,'French door refrigerator');
 const island=draw(-5.575,main,-2.95);
 island(-1.175,0,-.35,1.175,.125,.1625,40);
 island(-1.1875,.125,-.375,1.1875,.8875,.225,35)[8]=.052;
 island(-1.275,.8875,-.45,1.275,.975,.45,20)[8]=.39;
 for(const x of [-.8125,0,.8125])island(x-.3375,.2,.225,x+.3375,.8125,.2625,60);
 for(const x of [.025,.8]){
  island(x-.2125,0,.575,x+.2125,.0625,1,29)[8]=.07;
  island(x-.0375,.0625,.75,x+.0375,.67,.825,54);
  island(x-.225,.67,.575,x+.225,.75,1,46);
 }
 island(-1.0625,.975,-.2,-.4875,1.0125,.175,9);
 island(-.9625,1.0125,-.0875,-.8,1.1375,.075,38);
 furnish(site,island,1,0,'Kitchen island and counter stools');
}

function bedroom(site,bay,head,desk,bureau,width,accent){
 const half=width/2;
 head(-half,0,.1125,half,.2875,2.15,40)[8]=.058;
 head(-half-.0625,0,0,half+.0625,1.125,.1125,8);
 head(-half-.1,1.125,-.0125,half+.1,1.1875,.1375,40);
 head(-half+.0625,.75,.1125,half-.0625,1.05,.15,46);
 head(-half-.025,.2875,.1125,half+.025,.575,2.1875,41)[8]=.047;
 for(const x of [-half+.075,.05])head(x,.575,.2,x+half-.125,.725,.675,39);
 head(-half-.05,.575,.7625,half+.05,.6875,2.2125,39);
 head(-half-.0625,.6875,1.625,half+.0625,.7375,2.1375,accent)[8]=.09;
 head(-half-.0625,.7375,1.7125,half+.0625,.7625,1.7625,41);
 const u=bay===1?-half-.4375:half+.4375;
 cabinet(head,u-.275,.075,.55,.5375,1);
 lamp(head,u,.5875,.2875,accent);
 furnish(site,head,1,bay,'Bed, woven runner and nightstand');

 for(const x of [-.6375,.55])desk(x,0,.0375,x+.0875,.725,.55,40);
 desk(-.55,.5,.05,.55,.725,.15,8);
 desk(-.6875,.725,0,.6875,.7875,.5875,9);
 desk(-.225,.7875,.1625,.25,.8125,.5125,57);
 desk(-.3375,.7875,.2375,-.3,.8125,.4875,55);
 books(desk,.3375,.7875,.0625,4);
 chair(desk,0,.9,1);
 furnish(site,desk,1,bay,'Writing desk');
 cabinet(bureau,-.625,.025,1.25,.9);
 bureau(-.4875,.95,0,.4875,2,.05,40);
 bureau(-.4375,1.025,.05,.4375,1.95,.075,47);
 bureau(.2375,.95,.15,.5125,1.025,.3375,accent)[8]=.14;
 furnish(site,bureau,1,bay,'Dresser and mirror');
}
function upstairs(site){
 const {draw}=site;
 const at=(x,z,side=0)=>draw(x,upper,z,side);
 bedroom(site,1,at(-1.1375,3.8875,1),at(1.675,5.3375,2),at(3.3375,4.55,3),1.325,35);
 bedroom(site,2,at(8.9375,-3.475,3),at(4.525,-5.3375),at(3.0625,-4.525,1),1.925,33);
 bedroom(site,3,at(8.9375,3.375,3),at(4.45,5.3375,2),at(3.525,1.775,1),1.575,38);
 const doors=at(7.725,.8125);
 doors(-1.0625,0,0,1.0625,2.45,.5,8)[8]=.062;
 for(const x of [-1.0375,.0125]){
  doors(x,.075,.5,x+1.025,2.3875,.5375,9);
  const u=x<0?-.0875:.05;
  doors(u,.975,.5375,u+.0375,1.225,.6,55);
 }
 furnish(site,doors,1,3,'Wardrobe');
}

function bath(site){
 const {draw}=site,d=draw(0,upper,0);
 // Tub with a recessed bowl, end screen, riser and shower head.
 d(-1.125,0,-5.3125,1.075,.15,-4.4,34);
 for(const z of [-5.3125,-4.525])d(-1.125,.15,z,1.075,.5625,z+.125,34);
 for(const x of [-1.125,.925])d(x,.15,-5.1875,x+.15,.5625,-4.525,34);
 d(-1.125,.5625,-4.4625,-.2,2.025,-4.425,10);
 d(-1.125,2.025,-4.475,-.175,2.075,-4.4125,54);
 d(-1.125,.5625,-4.9,-1.075,2.125,-4.85,54);
 d(-1.075,2.075,-4.9,-.825,2.125,-4.85,54);
 d(-.9375,2.0125,-4.9875,-.7125,2.075,-4.7625,54);
 d(-1.075,.65,-4.925,-.8,.7125,-4.825,54);
 furnish(site,d,1,1,'Screened bath');
 const vanity=draw(-1.1375,upper,-2.775,1);
 cabinet(vanity,-.825,0,1.65,.7625,2);
 vanity(-.8875,.8125,0,.8875,.8625,.6,20);
 vanity(-.375,.8625,.1375,.375,.9625,.55,34);
 vanity(-.25,.9625,.2,.25,.975,.475,36);
 vanity(-.0375,.8625,.0375,.0375,1.1125,.1125,54);
 vanity(-.0375,1.1125,.0375,.0375,1.1625,.3,54);
 vanity(-.7,1.25,-.0375,.7,2.075,0,47);
 vanity(-.6125,2.15,-.0375,.6125,2.2125,.075,18);
 furnish(site,vanity,1,1,'Washstand');
 // The pan narrows into a pedestal, with an open seat over the bowl.
 d(2,0,-5.15,2.35,.2125,-4.75,34);
 d(1.95,.2125,-5.225,2.4,.325,-4.5625,34);
 d(1.9125,.325,-5.25,2.4375,.425,-4.5,34);
 d(1.9625,.325,-4.5,2.3875,.425,-4.425,34);
 d(1.85,.425,-5.3125,2.5,.9,-5.0625,34)[8]=.21;
 for(const x of [1.9,2.3375])d(x,.425,-5.0625,x+.1125,.475,-4.5,41);
 for(const z of [-5.0625,-4.55])d(2.0125,.425,z,2.3375,.475,z+.1125,41);
 d(2.0125,.425,-4.95,2.3375,.4375,-4.55,36);
 d(1.8375,.9,-5.325,2.5125,.95,-5.05,34);
 d(1.9375,.7625,-5.0625,2.05,.8125,-5.0125,54);
 d(2.7625,1.35,-3.9875,2.9,1.4,-3.1875,54);
 d(2.725,.775,-3.9375,2.7625,1.4,-3.2375,39);
 furnish(site,d,1,1,'WC and towel bar');
}

// A brass stem and opal glass over each working surface. Only the lights
// over the island and dining table hang below door-head height.
function lighting({s,f,draw},westSite){
 for(const [x,y,z,bay] of [[.725,low,3.45,0],[4.9,low,-3.05,1],[1.45,low,-2.9,0],
   [-6.25,main,2.25,0],[.8,upper,3.8,0],[6,upper,-3.5,2],[5.95,upper,2.9,2],
   [1,upper,-3.15,0],[2,upper,-.425,0],[6.65,upper,-.4,2]]){
  const d=draw(x,y+ceiling,z);
  d(-.25,-.045,-.25,.25,0,.25,55);
  d(-.2125,-.125,-.2125,.2125,-.045,.2125,18);
  d(-.0375,-.1625,-.0375,.0375,-.125,.0375,55);
  d.send(s,'fixture',y===main?westSite.f:f,y===low?1:2,bay,{tag:'Opal ceiling light'});
 }
 for(const [x,z] of [[-6.3,-2.95],[-4.85,-2.95],[-7.1375,-.85]]){
  const d=draw(x,main+ceiling,z),w=z===-.85?.35:.1875;
  d(-.1,-.0375,-.1,.1,0,.1,55);
  d(-.0125,-.5625,-.0125,.0125,-.0375,.0125,55);
  d(-w,-.6125,-w,w,-.5625,w,55);
  d(-w+.025,-.825,-w+.025,w-.025,-.6125,w-.025,18)[10]=4;
  d(-w,-.85,-w,w,-.825,w,55);
  d.send(s,'fixture',westSite.f,2,0,{tag:'Brass pendant'});
 }
}

function finishing(site,westSite,deckSite){
 const {s,f,draw}=site;
 // The window box attaches below the copper-hooded bay. Small clusters
 // are live foliage stock, so the normal leaf pass supplies the stems.
 const d=draw(-5.3,main,5.45);
 d(-2.2,.125,0,2.2,.3375,.2875,35)[8]=.044;
 d(-2.25,.3375,0,2.25,.3875,.325,41);
 for(let i=0;i<13;i++){
  const x=-2.0625+i*.325,y=.525+.0375*(i*7%4);
  d(x,.3875,.1125,x+.2625,y,.3125,i%3?14:58);
  if(i%2)d(x+.05,y,.1375,x+.175,y+.0875,.25,i%5===0?39:38);
 }
 d.send(s,'prop',westSite.f,1,0,{tag:'Geranium window box'});

 // A low garden bench on the sheltered portion of the deck. Its back is
 // below the sink sill, away from the slider and the lawn stair landing.
 const seat=draw(-5.65,main,-5.675,2);
 for(const x of [-.725,.6]){
  seat(x,0,.075,x+.125,.425,.525,8);
  seat(x,.425,0,x+.125,.8625,.075,8);
 }
 for(let j=0;j<4;j++)seat(-.95,.425,.075+.1375*j,.95,.4875,.2+.1375*j,9);
 for(const y of [.6,.75])seat(-.95,y,.075,.95,y+.1,.1375,9);
 furnish(deckSite,seat,1,0,'Cedar garden bench');
 // Framed shoreline studies over the beds. Keep them above the pillows
 // and below the crown, with a different horizon in each room.
 for(const [x,z,side,bay,ink] of [[-1.175,3.8875,1,0,35],[8.975,-3.475,3,2,33],[8.975,3.375,3,2,38]]){
  const art=draw(x,upper,z,side);
  art(-.7125,1.425,0,.7125,2.2125,.0375,40);
  art(-.6625,1.475,.0375,.6625,2.1625,.0625,39);
  art(-.575,1.55,.0625,.575,2.0875,.075,36);
  const horizon=1.625+bay*.0625;
  art(-.575,1.55,.075,.575,horizon,.0875,ink)[8]=.08;
  const sun=-.625+.2875*bay;
  art(sun,1.875,.075,sun+.1125,1.9875,.0875,39);
  art.send(s,'trim',f,1,bay,{tag:'Framed shore study'});
 }
}

export function splitLevelHouse(s,ox=26,oz=-22){
 const f=s.frame('Sweet Hollow Split-Level');
 f.x=ox;f.z=oz;f.fitted=true;
 const fw=s.frame('Sweet Hollow Split-Level · Living wing');
 fw.x=ox-5.3;fw.z=oz-.3;fw.fitted=true;
 const fd=s.frame('Sweet Hollow Split-Level · Cedar deck');
 fd.x=ox-4.45;fd.z=oz-7.2;fd.fitted=true;
 // Resolve sub-cell offsets once. Adjacent pens then share each joint.
 const X=cell(ox)*S,Z=cell(oz)*S;
 const draw=(x=0,y=0,z=0,side=0)=>pen(X+x,y,Z+z,side);
 const site={s,f,draw},westSite={s,f:fw,draw},deckSite={s,f:fd,draw};
 shell(site,westSite);outside(site,westSite);
 roof(westSite,true);roof(site,false);
 pictureBay(westSite);entry(site);garage(site);
 slider(westSite,-4.725,-1.8,main,-5.4,1);
 slider(site,-.9,2.3,low,-5.6,0);
 stairs(site);partitions(site);yard(site,deckSite);
 den(site);hearth(westSite);living(westSite);
 kitchen(westSite);upstairs(site);bath(site);
 lighting(site,westSite);finishing(site,westSite,deckSite);
 return f;
}
