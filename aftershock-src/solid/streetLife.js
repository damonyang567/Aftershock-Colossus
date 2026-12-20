// Meridian's two outer avenues. Install after the lots and horizon, while
// the Builder still owns the street. Southgate pours the middle of 67th.
import {sign,hang} from './signFittings.js';
import {pen,letters,bench,cylinder,stock,gauges} from './kit.js';
import {box,count,dims,merge,properties,subtract,U,S} from './runs.js';
import {sequence} from './matter.js';
import {hydrant} from './streetworks.js';
import {slateProfile} from './slate.js';

const curb=68.5,opposite=75.5;
const streets=[[-34.275,-25.6875],[-5.3125,5.3125],[25.725,34.525],[64,71]];
const overlaps=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];

function fit(s,d,tag,kind='prop',profile=kind,brace=null){
 const rows=gauges(d.take(),profile);
 for(const a of rows){
  // A bolted stone shoe is solid. The painted rails, chair tubes and
  // stamped supports enclose air, even where they are solid for contact.
  if(a[6]===20)a[8]=1;
  if(kind==='furniture'&&(a[6]===11||a[6]===29))a[8]=.1;
  if(kind==='trim'&&a[6]===35)a[8]=.28;
 }
 const body=merge(stock(rows));
 return s.add(kind,brace?brace.concat(body):body,null,0,{tag});
}

// Cut only the replaced strips out of the scenic model. Keep the ferry
// pier, bollards and rubbing strakes together at the new water's edge.
function setback(s){
 if(!s.far)return;
 const west=box(-78,-6,-48,-64,100,82),east=box(63.05,-6,-48,78,100,82);
 const far=[],scrap=[];
 let quay=false;
 for(const a of s.far){
  if(overlaps(a,west))subtract(a,west,far,scrap);
  else if(overlaps(a,east)){
   if(a[0]>=east[0]&&a[3]<=east[3]&&a[2]>=east[2]&&a[5]<=35.75*U){
    // The old bollard shoes project 90 cm back from the quay.
    const b=a.slice();b[0]+=14.9*U;b[3]+=14.9*U;far.push(b);quay=true;
   }else subtract(a,east,far,scrap);
  }else far.push(a);
 }
 if(quay)far.push(box(78,-3.7,-48,78.6,.15,35.7,20));
 s.far=far;
}

// Work in distances from the centre of town. The short crosswalk across
// each side street is inboard of the elevated's western pier at x = -68.
function extension(s,side,cuts){
 const d=pen();
 const draw=(x,y,z,X,Y,Z,m)=>d(side>0?x:-X,y,z,side>0?X:-x,Y,Z,m);
 function pour(tag){
  const rows=d.take(),bounds=dims(rows);
  const local=cuts.filter(a=>overlaps(a,bounds));
  const pieces=local.length?stock(rows,local):rows;
  if(pieces.length)s.add('road',pieces,null,0,{tag,pinned:true}).paving=true;
 }
 for(let z=-48;z<82;z+=16){
  const end=Math.min(z+16,82);
  draw(64,-1.875,z,78,-1.5375,end,1);
  draw(64,-1.5375,z,78,-.275,end,2);
  draw(64,-.275,z,78,-.0875,end,16);
  draw(64,-.0875,z,78,0,end,4);
  pour('Avenue roadbed');
 }
 // A one-metre drop apron with a detectable warning strip. The rounded
 // corners and each ramp share their actual collision and visible stock.
 function ramp(p){
  for(let j=0;j<6;j++){
   const a=j/6,b=(j+1)/6,h=(j+1)*.025;
   const q=p(a,1.25,b,3.125,h,j===0?20:j<3?22:21);
   if(j===1||j===2)q[10]=7;
  }
 }
 function end(z,dir){
  const pad=(x,a,X,b,h,m)=>draw(x,0,z+(dir>0?a:-b),X,h,z+(dir>0?b:-a),m);
  const inside=(a,b,c,e,h,m)=>pad(curb-c,b,curb-a,e,h,m);
  for(let j=0;j<8;j++){
   const u=(j+.5)/8,v=1-Math.sqrt(1-(1-u)**2);
   const lip=1-Math.sqrt(Math.max(0,.8125**2-(1-u)**2));
   inside(j/8,v,(j+1)/8,lip,.15,20);
   if(lip<1)inside(j/8,lip,(j+1)/8,1,.15,21);
  }
  const outside=(a,b,c,e,h,m)=>pad(opposite+a,b,opposite+c,e,h,m);
  for(const p of [inside,outside]){
   p(0,1,.1875,1.25,.15,20);p(.1875,1,1,1.25,.15,21);
   ramp(p);
  }
  outside(0,0,.1875,1,.15,20);outside(.1875,0,1,1,.15,21);
  outside(1,0,2.5,3.125,.15,21);
  ramp((a,b,c,e,h,m)=>inside(b,a,e,c,h,m));
  for(const [a,b] of [[1,1.25],[3.125,4.5]]){
   inside(a,0,b,.1875,.15,20);inside(a,.1875,b,1,.15,21);
  }
  inside(1,1,4.5,3.125,.15,21);
  pour('Granite corner and lowered curb');
  for(let j=0;j<8;j++){
   const x=curb+.225+j*.875;
   pad(x,1.25,x+.425,3.125,S,22);
  }
  const x=dir*side<0?curb+.25:72.15;
  pad(x,3.65,x+3.1,3.975,S,22);
  pour('Avenue crossing');
 }
 for(let i=0;i<=streets.length;i++){
  const a=i?streets[i-1][1]:-48,b=i<streets.length?streets[i][0]:82;
  const z=i?a+3.125:a,Z=i<streets.length?b-3.125:b;
  if(i)end(a,1);
  if(i<streets.length)end(b,-1);
  draw(64,0,z,curb-.1875,.15,Z,21);draw(curb-.1875,0,z,curb,.15,Z,20);
  draw(opposite,0,z,opposite+.1875,.15,Z,20);draw(opposite+.1875,0,z,78,.15,Z,21);
  const start=i?a+4.15:side>0?a+1.75:a;
  for(const x of [71.825,72.0625])draw(x,0,start,x+.1125,S,i<streets.length?b-4.15:b,23);
  if(!i&&side>0)draw(curb+.25,0,a+1.4,opposite-.25,S,a+1.65,22);
  // Narrow gutter inlets just upstream of the corner ramps.
  if(i<streets.length){
   const v=b-4.85;
   draw(curb,0,v,curb+.3125,S,v+.625,29);
   for(let j=0;j<=8;j++)draw(curb+.0125,S,v+j*.075,curb+.3,2*S,v+j*.075+.025,11);
  }
  pour('Avenue sidewalk and centre lines');
 }
 for(const [z,Z] of streets){
  draw(opposite,0,z,opposite+.1875,.15,Z,20);
  if(side<0&&z===streets[0][0]){
   // The railway can be installed later. Return the granite around
   // the 1.55 x 3.025 m shoe at (-78, -29.125), leaving a level path.
   draw(opposite+.1875,0,z,77.075,.15,Z,21);
   draw(77.075,0,z,78,.15,-30.7875,21);
   draw(77.075,0,-27.4625,78,.15,Z,21);
   draw(77.075,0,-30.7875,77.225,.15,-27.4625,20);
   draw(77.225,0,-30.7875,78,.15,-30.6375,20);
   draw(77.225,0,-27.6125,78,.15,-27.4625,20);
  }else draw(opposite+.1875,0,z,78,.15,Z,21);
  const n=Math.round((Z-z)/.95),pitch=(Z-z)/n;
  for(let j=0;j<n;j++){
   const v=z+(j+.5)*pitch;
   draw(65.375,0,v-.2125,67.125,S,v+.2125,22);
  }
  const mid=(z+Z)*.5;
  draw(64.45,0,side>0?mid+.175:z+.275,64.7875,S,side>0?Z-.275:mid-.175,22);
  pour('Cross street crossing');
 }
}

// The north end of the east avenue looks straight out over the basin.
// A galvanized crash beam and two low pedestrian rails mark the drop.
function quayEnd(s){
 const d=pen(72,0,-47.8);
 for(const [a,b,y,n] of [[-7.925,-3.525,.15,3],[-3.475,3.475,0,4],[3.525,5.925,.15,2]]){
  for(let j=0;j<=n;j++){
   const u=a+.125+(b-a-.25)*j/n;
   d(u-.1,y,-.1,u+.1,y+.075,.1,29);
   d(u-.0625,y+.075,-.0625,u+.0625,y?1.2:.9,.0625,11);
   if(y)d(u-.075,1.2,-.075,u+.075,1.25,.075,35);
  }
  if(y){
   for(const h of [.5,.825,1.1375])d(a,h,.0625,b,h+.05,.1125,35);
   fit(s,d,'Quayside railing','trim');
  }else{
   d(a,.4125,.0625,b,.8375,.1,11);
   for(const h of [.4125,.6875])d(a,h,.1,b,h+.15,.1375,54);
   for(const k of [-1,1]){
    const u=k*3.125;
    d(u-.15,.7,.1375,u+.15,.825,.15,32);
   }
   d(-1.425,.8375,.0625,1.425,1.5625,.1375,56);
   d(-1.375,.8875,.1375,1.375,1.5125,.15,23);
   for(const k of [-1,1])for(let j=-3;j<=3;j++){
    const u=k*(.25+(3-Math.abs(j))*.0875),h=1.1625+j*.0875;
    for(const offset of [0,.6125])d(u+k*offset-.1,h,.15,u+k*offset+.1,h+.0875,.1625,56);
   }
   fit(s,d,'Waterfront crash beam','prop','fixture');
  }
 }
}

// Two eight-riser flights into a common tiled landing. The wall linings
// replace the soil right down to the foundation. No intact road below
// the stair noses and no hidden slab across the mouths of the well.
function subway(s,x,z){
 const d=pen(x,0,z,2);
 d(-1.05,-1.5375,-1.2,1.05,-1.3,1.2,6);
 d(-1.05,-1.3,-1.2,1.05,-1.25,1.2,45);
 for(const sign of [-1,1]){
  const u=sign*1.1375;
  d(u-.0875,-1.5375,-3.6,u+.0875,-1.1,3.6,20);
  d(u-.0875,-1.1,-3.6,u+.0875,-.4,3.6,34);
  d(u-.0875,-.4,-3.6,u+.0875,-.2875,3.6,35);
  d(u-.0875,-.2875,-3.6,u+.0875,-.2625,3.6,55);
  d(u-.0875,-.2625,-3.6,u+.0875,.15,3.6,34);
  d(u-.1125,.15,-3.6,u+.1125,.275,3.6,20);
 }
 d.send(s,'wall',null,0,-1,{tag:'Subway tiled landing'});
 // A shallow fare machine against the tile, with a recessed coin
 // return and backlit screen. Keep 1.8 m clear across the landing.
 d(.95,-1.25,-.375,1.05,.15,.375,11);
 d(.9375,-1.175,-.3375,.95,.15,.3375,36);
 d(.925,-.5375,-.275,.9375,.075,.275,33);
 d(.9125,-.25,-.2125,.925,.025,.2125,50);
 for(let i=0;i<3;i++){
  const y=-.1875+i*.075;
  d(.9,y,-.1625,.9125,y+.025,.0875+i*.025,33);
 }
 d(.9,-.475,-.225,.925,-.325,.025,56);
 d(.8875,-.425,-.1625,.9,-.3875,-.0375,53);
 d(.9,-.475,.1,.925,-.325,.225,31);
 d(.8875,-.4125,.1125,.9,-.3875,.2125,56);
 d(.9125,-.7875,-.2,.9375,-.625,.2,56);
 d(.8875,-.7875,-.2,.9125,-.75,.2,54);
 fit(s,d,'Subway fare machine','prop','fixture');
 for(const sign of [-1,1]){
  const flight=pen(x,0,z,sign>0?2:0);
  for(let j=0;j<8;j++){
   const v=3.3-.3*j,y=.15-.175*(j+1);
   flight(-1.05,-1.5375,v,1.05,y-.05,v+.3,5);
   flight(-1.05,y-.05,v,1.05,y,v+.05,23);
   flight(-1.05,y-.05,v+.05,1.05,y,v+.3,20);
  }
  flight.send(s,'stair',null,0,-1,{tag:'Subway granite flight'});
  // The handrail rises one riser per tread, outside the 1.8 m aisle.
  for(const k of [-1,1]){
   const u=k*.95;
   for(let j=0;j<8;j++){
    const v=1.2+j*.3,y=-.35+j*.175;
    flight(u-.025,y,v,u+.025,y+.0625,v+.3,54);
    flight(u-.025,y+.0625,v+.25,u+.025,y+.2375,v+.3,54);
    if(j===0||j===2)flight(Math.min(u,k*1.05),y,v+.1,Math.max(u,k*1.05),y+.05,v+.15,29);
   }
   flight(u-.025,1.05,3.55,u+.025,1.1125,3.75,54);
   flight(Math.min(u,1.05*k),1.05,3.55,Math.max(u,1.05*k),1.1125,3.6,29);
   fit(s,flight,'Subway handrail','trim');
  }
 }
 for(const k of [-1,1]){
  const u=k*1.1375;
  // Painted castings with a continuous bronze cap, low kick rail and
  // a second set of short spindles in the frieze.
  for(const [y,Y,w,m] of [[.275,.3625,.05,35],[.9625,1.0125,.0375,29],
   [1.1625,1.225,.0625,35],[1.225,1.25,.05,55]]){
   const l=y<.4625?3.4:3.4375;
   d(u-w,y,-l,u+w,Y,l,m);
  }
  for(let j=0;j<41;j++){
   const v=(j-20)*.1675,w=j%10?.01875:.05;
   d(u-w,.3625,v-w,u+w,1.1625,v+w,35);
   if(j%5===0)d(u-.05625,1.0125,v-.05625,u+.05625,1.1375,v+.05625,35);
  }
  for(const v of [-1.675,0,1.675]){
   d(u-.0625,1.25,v-.0625,u+.0625,1.325,v+.0625,35);
   d(u-.0375,1.325,v-.0375,u+.0375,1.375,v+.0375,55);
  }
  fit(s,d,'Subway cast-iron balustrade','trim');
 }
 for(const side of [2,0]){
  const gate=pen(x,0,z,side);
  for(const k of [-1,1]){
   const u=k*1.1375;
   for(const [a,b,w,m] of [[.275,.4625,.125,29],[.4625,.525,.1125,55],[.525,2.45,.0875,35],
    [2.45,2.5375,.1125,29],[2.5375,3.1375,.0875,35],[3.1375,3.225,.1375,29],[3.225,3.3,.0875,55]]){
    gate(u-w,a,3.525-w,u+w,b,3.525+w,m)[8]=.15;
   }
   for(const [a,r,h,m] of [[3.3,.1375,.075,18],[3.375,.1875,.1,18],[3.475,.1875,.125,35],[3.6,.125,.0625,35]]){
    cylinder(gate,u,a,3.525,r,h,m,6);
   }
  }
  gate(-1.05,2.55,3.45,1.05,3.075,3.6,56);
  gate(-1.05,3.075,3.4,1.05,3.1375,3.7,35);
  gate(-1.05,3.025,3.6,1.05,3.0625,3.625,41);
  gate(-1.04,2.5375,3.5,1.04,2.55,3.6,50);
  const name=sign(gate,'SUBWAY',-.2,2.6375,3.6,.045,41,1,.025);
  const back=(a,b,c,A,B,C,m)=>gate(-A,b,-C,-a,B,-c,m);
  letters(back,'EXIT',0,2.675,-3.45,.0375,41,1,.0125);
  for(const u of [-.6875,.6875]){
   back(u-.025,2.675,-3.45,u+.025,2.95,-3.4375,41);
   for(let j=1;j<=3;j++)for(const k of [-1,1]){
    const v=u+.0375*k*j,h=2.9125-.0375*j;
    back(v-.025,h,-3.45,v+.025,h+.05,-3.4375,41);
   }
  }
  for(let j=-4;j<=4;j++){
   const w=Math.sqrt(.1875**2-(.04*j)**2);
   gate(.775-w,2.775+j*.04,3.6,.775+w,2.815+j*.04,3.625,side?33:32);
  }
  letters(gate,side?'A':'8',.775,2.7,3.625,.025,41,1,.0125);
  hang(s,fit(s,gate,'Subway entrance and globe lights','prop','fixture'),side,name);
 }
}

// Street-facing display: folded paper sitting on real projecting trays.
// Mastheads, portraits, columns and the brass retaining wires stand at
// different depths so the covers don't read as one coloured panel.
function magazines(d){
 const covers=[33,38,57,35,63,41,32,62,56];
 for(let j=0;j<3;j++){
  const y=.1125+j*.2875,v=1.25-j*.1125;
  d(-1.8,y,.725,.875,y+.0375,v+.05,40);
  d(-1.8,y+.0375,v,.875,y+.1,v+.025,55);
  for(let i=0;i<9;i++){
   const x=-1.7625+i*.2875,h=y+.2875+((i*7+j)%3)*.0125;
   const m=covers[(i+2*j)%9],ink=m===41||m===57||m===62?56:41;
   d(x,y+.0375,v-.0875,x+.25,h,v-.025,57);
   d(x,y+.0375,v-.025,x+.25,h,v,m);
   d(x+.025,h-.0625,v,x+.225,h-.025,v+.0125,ink);
   if((i+j)%3){
    d(x+.025,y+.1125,v,x+.125,h-.0875,v+.0125,covers[(i+j+4)%9]);
    d(x+.15,h-.1125,v,x+.225,h-.0875,v+.0125,ink);
   }else d(x+.05,y+.1,v,x+.2,h-.1,v+.0125,ink);
  }
 }
}

function newsstand(s,x,z,side){
 const d=pen(x,.15,z,side);
 for(const u of [-1.9,1.9])for(const v of [-1.05,.95]){
  d(u-.0875,0,v-.0875,u+.0875,.2,v+.0875,29);
  d(u-.0625,.2,v-.0625,u+.0625,2.525,v+.0625,35);
  d(u-.0875,2.4,v-.0875,u+.0875,2.525,v+.0875,55);
 }
 // An open end beside the register. The opposite end has a deep sill,
 // a recessed two-light window and a partly lowered Venetian blind.
 d(-1.8375,0,-1.1125,1.8375,2.525,-1,35);
 d(-1.8375,0,-1,1.8375,.1375,-.95,40);
 d(1.85,0,-1,1.9625,.8125,.8875,35);
 d(1.8,.8125,-1,2.0125,.9,.8875,55);
 d(1.8125,2.275,-1,1.9875,2.525,.8875,35);
 for(const v of [-.975,-.075,.85])d(1.8625,.9,v,1.95,2.275,v+.05,29);
 for(const v of [-.925,-.025])d(1.8875,.9,v,1.9125,2.275,v+.875,10);
 for(const v of [-.775,.6875])d(1.775,1.7,v,1.8,2.375,v+.025,40);
 for(let j=0;j<9;j++){
  const h=1.7125+j*.0625;
  d(1.8,h,-.925,1.8625,h+.025,.85,39);
 }
 d(1.775,1.675,-.925,1.8625,1.7125,.85,8);
 // Rear news files, a warm oak counter, and a register with a paper roll.
 for(const h of [.95,1.45,1.95]){
  d(-1.76,h,-1,1.75,h+.05,-.7875,9);
  for(let j=0;j<11;j++){
   const u=-1.7125+.3125*j,t=h+.3+.025*((j*7)%4);
   const m=[57,40,63,33,57,38][(j+2*Math.round(h*2))%6];
   d(u,h+.05,-.9875,u+.275,t,-.8125,m);
   d(u+.025,t-.075,-.8125,u+.25,t-.0375,-.8,m===57?33:41);
   if(j%2)d(u+.05,h+.1,-.8125,u+.15,t-.1,-.8,55);
  }
 }
 d(-1.8375,0,.6125,1.8375,1,.725,35);
 d(-1.8375,0,.725,1.8375,.0875,.9875,29);
 d(-1.85,1,.5375,1.85,1.075,1.15,9);
 d(-1.85,1,1.15,1.85,1.075,1.175,55);
 for(let j=0;j<3;j++){
  const u=.9875+j*.275;
  d(u,.0875,.725,u+.2,.9625,.7625,55);
  d(u+.025,.1125,.7625,u+.175,.9375,.7875,35);
 }
 d(1.1,1.075,.625,1.6375,1.2,1.0375,29);
 d(1.175,1.2,.8125,1.5625,1.425,.9875,36);
 d(1.225,1.2875,.9875,1.5125,1.3875,1,56);
 d(1.25,1.325,1,1.375,1.35,1.0125,53);
 d(1.4,1.425,.85,1.5125,1.5125,.875,57);
 for(let i=0;i<4;i++){
  const u=-1.6+i*.6,h=1.15+.025*(i%3);
  d(u,1.075,.625,u+.5,h,1.0625,57);
  d(u+.1875,1.075,1.0625,u+.2375,h,1.075,33);
  d(u+.025,h,.975,u+.475,h+.0125,1.025,56);
  d(u+.1875,h,.625,u+.2375,h+.0125,.975,33);
  d(u+.1875,h,1.025,u+.2375,h+.0125,1.075,33);
 }
 magazines(d);
 // Hemmed zinc roof, rolled copper drip and a striped pull-out awning.
 d(-2.075,2.525,-1.2,2.075,2.6375,1.1125,29);
 d(-2.04,2.6375,-1.175,2.04,2.975,1.1125,35);
 d(-2.1375,2.975,-1.25,2.1375,3.05,1.2,24);
 d(-2.0875,3.05,-1.225,2.0875,3.0875,1.15,36);
 for(let i=-4;i<=4;i++)d(i*.475-.0125,3.0875,-1.225,i*.475+.0125,3.125,1.15,54);
 d(-1.7,2.4625,.0375,1.7,2.525,.2125,50);
 for(let i=0;i<13;i++){
  const u=-2.03125+i*.3125,m=i%2?39:38;
  for(let j=0;j<4;j++){
   const h=2.575-j*.05,v=1.1125+j*.1375;
   d(u,h,v,u+.3125,h+.0625,v+.1375,m);
  }
  d(u,2.2875,1.6625,u+.3125,2.4875,1.7,m);
 }
 d(-1.125,2.6875,1.1125,1.125,3.225,1.2125,56);
 d(-1.1875,3.225,1.0875,1.1875,3.2875,1.275,55);
 const masthead=sign(d,'NEWS',0,2.7625,1.2125,.055,41,2,.0375);
 hang(s,fit(s,d,'Corner newsstand and magazine racks','prop','fixture'),side,masthead);
}

// Three replaceable panes and a windbreak. The bench is a separate part,
// so losing a pane never tears the seat or the timetable off the stop.
function shelter(s,x,z,side,route,stops){
 const d=pen(x,.15,z,side);
 for(const u of [-2.1,-.7,.7,2.1]){
  d(u-.1,0,-.8875,u+.1,.1,-.6875,29);
  d(u-.05,.1,-.8375,u+.05,2.5,-.7375,11);
  d(u-.0375,2.425,-.7375,u+.0375,2.5,.975,54);
 }
 for(const u of [-2.1,2.1]){
  d(u-.05,0,.55,u+.05,2.5,.65,11);
  for(const h of [.225,2.3375])d(u-.0375,h,-.7375,u+.0375,h+.0625,.55,54);
 }
 for(const h of [.225,2.3375])d(-2.05,h,-.825,2.05,h+.0625,-.75,54);
 d(-2.25,2.5,-1,2.25,2.5625,1.05,47);
 d(-2.275,2.5,-1.05,2.275,2.6375,-1,36);
 for(const u of [-2.25,2.2])d(u,2.5,-1,u+.05,2.6,1.05,54);
 d(-2.275,2.3875,1.05,2.275,2.6375,1.1375,33);
 d(-2.275,2.6375,1.025,2.275,2.675,1.1625,54);
 d(-1.8625,2.4375,.65,1.8625,2.5,.775,50);
 // A flag above the fascia and a backlit route diagram on the end.
 d(-2.175,2.15,.65,-2.025,3.125,.75,11);
 d(-2.4,2.75,.75,-1.425,3.275,.8125,33);
 d(-2.4,2.75,.8125,-1.425,2.825,.8375,31);
 letters(d,route,-1.9125,2.8875,.8125,.045,41,1,.025);
 d(2.05,.2875,-.7375,2.15,2.3375,.55,33);
 d(2.025,.475,-.65,2.05,2.2,.4625,57);
 d(2,.5375,-.5125,2.025,2.0875,-.4625,32);
 for(let i=0;i<5;i++){
  const y=1.975-i*.325;
  d(1.9875,y,-.55,2,y+.1,-.425,29);
  d(2,y+.075,-.35,2.025,y+.1,.3-i%2*.225,33);
  d(2,y,-.35,2.025,y+.025,.175,11);
 }
 // From the street the route panel carries a waterfront travel print.
 // Lay down the skyline first so the sun sets behind the buildings.
 const poster=(u,y,U,Y,m)=>d(2.1625,y,u,2.175,Y,U,m);
 d(2.15,.3625,-.6625,2.1625,2.2625,.475,41);
 const heights=[1.3125,1.075,1.6125,1.15,1.3875,1.175,.975,1.25];
 for(let i=0;i<heights.length;i++){
  const u=-.6+.125*i;
  poster(u,.8375,u+.125,heights[i],i%3===1?35:33);
 }
 poster(-.3125,1.6125,-.2625,1.7625,33);
 poster(-.3,1.7625,-.275,1.9,33);
 for(let j=-4;j<=4;j++){
  const w=Math.sqrt(.275**2-(j*.0625)**2);
  poster(.0875-w,1.5875+j*.0625,.0875+w,1.65+j*.0625,route==='M4'?31:38);
 }
 for(let j=0;j<3;j++)poster(-.6,.7125-j*.1125,.4,.7875-j*.1125,j?33:62);
 letters(d,stops,0,2.425,1.1375,.025,41,1,.0125);
 fit(s,d,'Glass bus shelter '+route,'prop','fixture');
 for(const u of [-1.4,0,1.4]){
  d(u-.65,.2875,-.8,u+.65,2.3375,-.775,10);
  fit(s,d,'Bus shelter glazing','glass');
 }
 d(-2.1125,.2875,-.7375,-2.0875,2.3375,.55,10);
 fit(s,d,'Bus shelter windbreak','glass');
 bench(d,-.2,0,-.4,2.65);
 fit(s,d,'Slatted waiting bench','furniture');
}

function cafe(s,x,z,side,cloth){
 const d=pen(x,.15,z,side);
 // The cast foot carries the stone top and a continuous umbrella pole.
 cylinder(d,0,0,0,.305,.05,29,8);
 d(-.075,.05,-.075,.075,.675,.075,29)[8]=.14;
 cylinder(d,0,.675,0,.245,.075,55,6);
 cylinder(d,0,.75,0,.535,.025,28,14);
 d(-.025,.775,-.025,.025,2.7625,.025,8)[8]=1;
 d(-.05,2.05,-.05,.05,2.125,.05,55);
 // A saucer, espresso, folded napkin and a little glass of water.
 for(const k of [-1,1]){
  const u=k*.305;
  cylinder(d,u,.775,.075,.0925,.025,34,5);
  cylinder(d,u,.8,.075,.05,.075,34,5);
  d(u-.0375,.875,.0375,u+.0375,.8875,.1125,40);
  d(u-.025,.825,.125,u+.025,.8625,.1625,34);
  d(u-.075,.775,-.2125,u+.0625,.8,-.075,39);
 }
 d(-.0625,.775,.25,.025,.9625,.3375,10);
 // Cut a smaller opening in each octagonal course, leaving one cell
 // of overlap in plan. The canvas is a skin with an open underside.
 const canopy=pen();
 function panel(r,y,Y){
  const w=r*.4125,c=r*.7625;
  canopy(-r,y,-w,r,Y,w,cloth);
  for(const k of [-1,1]){
   canopy(-w,y,k<0?-r:w,w,Y,k<0?-w:r,cloth);
   for(const p of [-1,1]){
    const corner=(a,b,C,D)=>canopy(p<0?-C:a,y,k<0?-D:b,p<0?-a:C,Y,k<0?-b:D,39);
    corner(w,w,c,c);
    if(r>.625){
     corner(c,w,r*.9125,r*.575);
     corner(w,c,r*.575,r*.9125);
    }
   }
  }
  return canopy.take();
 }
 for(let j=-1;j<7;j++){
  const r=1.225-.15*Math.max(0,j),y=2.175+.075*j,Y=y+.075;
  const ring=stock(panel(r,y,Y),panel(r-(j<0?.0375:.1625),y,Y));
  for(const a of ring){
   const bottom=j<0&&a[6]===cloth?y-.05:y;
   d(a[0]*S,bottom,a[2]*S,a[3]*S,Y,a[5]*S,a[6])[8]=.025;
  }
 }
 cylinder(d,0,2.7,0,.235,.0625,cloth,8);
 cylinder(d,0,2.7625,0,.075,.1125,55,5);
 fit(s,d,'Café table and parasol','prop','trim');
 for(const k of [-1,1]){
  const u=k*.875;
  for(const a of [-.175,.175])for(const b of [-.2,.2]){
   const leg=u+a;
   d(leg-.01875,0,b-.01875,leg+.01875,.4375,b+.01875,11);
   if(a*k>0)d(leg-.01875,.4375,b-.01875,leg+.01875,.9125,b+.01875,11);
  }
  for(const b of [-.2,.2])d(u-.1875,.4,b-.025,u+.1875,.4375,b+.025,29);
  for(let j=0;j<4;j++)d(u-.2225+j*.1125,.4375,-.2375,u-.125+j*.1125,.4875,.2375,9);
  for(const y of [.6625,.7875])d(u+k*.175-.025,y,-.2375,u+k*.175+.025,y+.1,.2375,8);
  fit(s,d,'Café chair','furniture');
 }
}

// The two signal circuits are clocked by signalColour in surfaces.js.
// Local +X reaches over the lane, +Z faces the approaching vehicles.
function signal(s,x,z,side,u){
 const d=pen(x,.15,z,side);
 // Use a single sloped steel section between the bolted shoe and arm.
 // Its courses overlap in plan, so a cut or a hot patch can interrupt
 // the fitted face at its own height, including on the reversed masts.
 for(let i=0;i<16;i++){
  const x=.1125+1.4*i/15,y=4.725+i*.0375;
  d(x,y,-.0375,x+.2125,y+.0375,.0375,11);
 }
 const brace=gauges(d.take(),'fixture');
 for(const [y,h,w,m] of [[0,.1,.225,20],[.1,.175,.175,29],[.175,.625,.125,11],
  [.625,.7,.15,29],[.7,5.6,.075,11],[5.6,5.675,.1,29],[5.675,5.8,.0625,54]]){
  d(-w,y,-w,w,h,w,m)[8]=m===20?1:.105;
 }
 for(const y of [1.1,1.4,4.65,5.375])d(-.1125,y,-.1125,.1125,y+.075,.1125,54);
 d(.075,5.325,-.0625,u+.375,5.45,.0625,11);
 d(u+.375,5.3125,-.075,u+.4375,5.4625,.075,54);
 d(.1125,4.65,-.05,.3375,4.725,.05,29);
 d(-.125,1.175,.075,.125,1.4,.175,31);
 d(-.075,1.2125,.175,.075,1.3625,.2,56);
 d(-.05,1.2375,.2,.05,1.3375,.225,54);
 d(u-.05,5.1,-.0625,u+.05,5.325,.0625,29);
 d(u-.225,3.925,-.1375,u+.225,5.15,.125,31);
 d(u-.2,3.95,.125,u+.2,5.125,.15,29);
 for(let k=0;k<3;k++){
  const h=4.15+k*.3875;
  for(let i=-4;i<=4;i++){
   const v=.03125*i,r=Math.sqrt(.14375**2-v*v);
   d(u-r,h+v-.015625,.15,u+r,h+v+.015625,.175,[53,18,52][k])[10]=side%2?6:5;
  }
  // Stepped rain visors, with an open underside and black reveals.
  d(u-.15,h+.15,.15,u+.15,h+.175,.3875,56);
  for(const sign of [-1,1]){
   const a=u+sign*.15;
   d(a-.0125,h,.15,a+.0125,h+.15,.275,56);
   d(a-.0125,h+.0875,.275,a+.0125,h+.15,.3625,56);
   d(u+sign*.2125-.0125,h-.0875,.125,u+sign*.2125+.0125,h+.0375,.1625,54);
  }
 }
 const part=fit(s,d,'Cantilever traffic signals','mast','fixture',brace);
 const edge=(a,j)=>[a[0]*S,a[j]*S,a[2]*S,a[3]*S,a[5]*S];
 const band={first:0,end:brace.length,low:edge(brace[0],1),high:edge(brace[brace.length-1],4)};
 part.stock=true;part.surface=slateProfile(part,{bands:[band]});
}

function lantern(s,x,z){
 const d=pen(x,.15,z);
 // Fluted pedestal, inspection hatch, chased collars and a four-light
 // glazed lantern. The bulb remains visible through the broken panes.
 for(const [y,h,w,m] of [[0,.075,.2,20],[.075,.1625,.175,29],[.1625,.225,.15,55],
  [.225,.675,.1125,29],[.675,.75,.1375,29],[.75,.8,.1,55],[.8,3.275,.0625,29],
  [3.275,3.325,.0875,55],[3.325,3.45,.125,29],[3.45,3.5125,.25,29],
  [4.0875,4.15,.3125,29],[4.15,4.225,.25,35],[4.225,4.3,.175,35],
  [4.3,4.35,.1125,29],[4.35,4.4875,.05,55]]){
  d(-w,y,-w,w,h,w,m);
 }
 for(const k of [-1,1]){
  const u=k*.2;
  for(const v of [-.2,.2])d(u-.025,3.5125,v-.025,u+.025,4.0875,v+.025,29);
  d(u-.0125,3.5125,-.175,u+.0125,4.0875,.175,10);
  d(-.175,3.5125,u-.0125,.175,4.0875,u+.0125,10);
  for(const t of [-.075,.075])d(t-.0125,.225,k*.1125-.0125,t+.0125,.675,k*.1125+.0125,55);
 }
 d(-.0625,.2875,.1125,.0625,.5875,.1375,11);
 d(-.025,.5,.1375,.025,.5375,.15,55);
 d(-.05,3.5125,-.05,.05,3.625,.05,55);
 d(-.1,3.625,-.1,.1,4.0125,.1,18);
 fit(s,d,'Bronze-trimmed streetlamp','mast','fixture');
}

function litterBin(s,x,z){
 const d=pen(x,.15,z);
 cylinder(d,0,0,0,.2875,.0875,29,8);
 cylinder(d,0,.0875,0,.2625,.675,35,10,.2125);
 cylinder(d,0,.7625,0,.3,.075,29,10,.2);
 for(const k of [-1,1]){
  for(const a of [-.15,0,.15]){
   const b=k*(a?.2125:.2625);
   d(a-.01875,.0875,b-.025,a+.01875,.7625,b+.025,29);
   d(b-.025,.0875,a-.01875,b+.025,.7625,a+.01875,29);
  }
  d(k*.25-.025,.8375,-.0625,k*.25+.025,1,.0625,29);
 }
 cylinder(d,0,1,0,.3,.05,35,8);
 cylinder(d,0,1.05,0,.2125,.025,29,6);
 fit(s,d,'Hooded litter bin','prop','fixture');
}

// Compact, pruned street trees. Pack each rising length's two transverse
// offsets in the same bark profile as arbor.js. Foliage runs seed the
// renderer's ten individual sprays and follow their nearest severed limb.
function streetTree(s,x,z,seed){
 const d=pen(x,.15,z),rnd=sequence(seed);
 for(const k of [-1,1]){
  const u=k*.5875;
  d(u-.0375,0,-.625,u+.0375,.05,.625,29);
  d(-.55,0,u-.0375,.55,.05,u+.0375,29);
  d(k*.225-.025,0,-.25,k*.225+.025,.05,.25,29);
  d(-.2,0,k*.225-.025,.2,.05,k*.225+.025,29);
 }
 for(let i=-6;i<=6;i++){
  const u=i*.0875,h=Math.abs(i)<3?.25:0;
  for(const k of [-1,1])d(u-.01875,0,k<0?-.55:h,u+.01875,.0375,k<0?-h:.55,29);
 }
 fit(s,d,'Cast-iron tree grate','prop','trim');
 cylinder(d,0,0,0,.1625,.1875,15,8);
 const h=2.35+rnd()*.4;
 cylinder(d,0,.1875,0,.1125,h-.1875,15,6);
 d(-.075,h,-.075,.075,h+1.8,.075,15);
 const tilt=rnd()*6.28,spread=.75+.25*rnd();
 for(let j=0;j<8;j++){
  const angle=tilt+j*2.39996,dx=Math.cos(angle)*spread,dz=Math.sin(angle)*spread;
  const low=h+j*.15625;
  for(let i=0;i<10;i++){
   const a=i*.0875,b=a+.0875,y=low+i*.1375,r=i<5?.05:.0375;
   const q=d(Math.min(a*dx,b*dx)-r,y,Math.min(a*dz,b*dz)-r,
    Math.max(a*dx,b*dx)+r,y+.1375,Math.max(a*dz,b*dz)+r,15);
   q[10]=2304+8+Math.round(dz*7)+16*(8+Math.round(dx*7));
  }
 }
 const limbs=stock(d.take());
 // Open gaps between tufts. Keep the lower forks clear of walkers.
 for(let j=0;j<7;j++)for(let i=-3;i<=3;i++)for(let k=-3;k<=3;k++){
  const u=i*.3875,v=k*.3875,y=h+.55+j*.3875;
  if((u*u+v*v)/(spread*spread*1.95)+(j-3)**2*.074>1.1-rnd()*.38)continue;
  const r=.1375+rnd()*.025,a=u+.0625*(rnd()-.5),b=v+.0625*(rnd()-.5);
  d(a-r,y,b-r,a+r,y+.3375,b+r,rnd()+.09*j>1.17?58:j<2||rnd()<.3?42:14);
 }
 // Do not split one tuft into dozens of tiny sprays at a fork.
 const leaves=d.take().filter(a=>!limbs.some(b=>overlaps(a,b)));
 s.add('tree',limbs.concat(leaves),null,0,{tag:'Street linden'});
}

// On the ferry approach the paving is already down. Check the complete
// volume before opening it. Only ordinary road stock may be excavated,
// never a building foundation, a fitted corner or another worker's prop.
function excavate(ground,hole){
 const replacements=[],cut=[];
 for(const n of ground){
  if(!overlaps(n.bounds,hole))continue;
  const keep=[],prior=cut.length;
  for(const a of n.peek())subtract(a.slice(),hole,keep,cut);
  if(!keep.length)return false;
  if(cut.length>prior)replacements.push([n,keep]);
 }
 if(cut.some(a=>![2,4,16,21].includes(a[6]))||
    cut.reduce((v,a)=>v+count(a),0)!==count(hole))return false;
 for(const [n,rows] of replacements){
  n.runs=rows;n.data=properties(rows);n.bounds=n.data.bounds;
 }
 return true;
}

// Keep a whole installation (including its approaches) out of another
// district's frontage. Reserve the subway before pouring any ground.
// Intersections remain clear for the later railway and Southgate passes.
export function streetLife(s){
 const occupied=[],cuts=[],ground=[];
 for(const f of s.frames)if(f.nodes.length)occupied.push(dims(f.nodes.map(n=>n.bounds)));
 for(const n of s.nodes){
  const b=n.bounds;
  if(b[0]>=78*U||b[3]<=-78*U||b[2]>=82*U||b[5]<=-48*U||b[1]>6.4*U)continue;
  if(n.kind==='road'&&n.paving&&n.pinned)ground.push(n);
  if(!n.frame&&b[4]>12)occupied.push(b);
  if(b[0]>=-64*U&&b[3]<=64*U)continue;
  if(b[1]<12)for(const a of n.peek()){
   if(a[1]<12&&(a[0]<-64*U||a[3]>64*U))cuts.push(a.slice());
  }
 }
 function reserve(x,z,rx,rz){
  const lot=box(x-rx,-1.5375,z-rz,x+rx,6.4,z+rz);
  if(Math.abs(x)<64&&!ground.some(({bounds:b})=>b[4]===12&&overlaps(b,lot)))return false;
  if(occupied.some(b=>overlaps(lot,b)))return false;
  occupied.push(lot);
  return true;
 }
 let station;
 for(const [x,z] of [[37.225,14.625],[-67,15.5],[67,15.5],[-67,-15.5],[67,-15.5],[-67,49],[67,49],
  [-67,43.125],[67,43.125],[-67,55.375],[67,55.375]]){
  const hole=box(x-1.225,-1.5375,z-3.6,x+1.225,.15,z+3.6);
  if(cuts.some(a=>overlaps(a,hole))||!reserve(x,z,1.475,5.375))continue;
  if(Math.abs(x)<64){
   if(!excavate(ground,hole)){occupied.pop();continue;}
  }else cuts.push(hole);
  station=[x,z];break;
 }
 setback(s);
 if(s.playArea){
  s.playArea[0]=Math.min(-78,s.playArea[0]);s.playArea[3]=Math.max(78,s.playArea[3]);
 }
 for(const side of [-1,1])extension(s,side,cuts);
 if(reserve(71,-47.7875,6.975,.2125))quayEnd(s);
 if(station)subway(s,...station);

 for(const [x,z,side] of [[4.5,22.05,1],[67,-11.25,3],[-67,-11.25,1],[67,40,3],[-67,40,1],
  [67,57,3],[-67,57,1],[67,78,3],[-67,78,1]]){
  if(!reserve(x,z,1.825,3.375))continue;
  newsstand(s,x,z,side);break;
 }
 for(const [x,places,line,stops] of [
  [-67.125,[-16.5,44,-41,19,57.25],'M8','WEST LOFTS - CIVIC LIBRARY'],
  [67.125,[15.5,51,-41,-19,57.25],'M4','EAST ARCADE - HARBOR MARKET'],
  [-67.125,[56,77,40.5,12,-19],'M6','SOUTH BROWNSTONES']
 ]){
  if(line==='M6'&&reserve(-19.625,24.375,2.75,1.275)){
   shelter(s,-19.625,24.375,0,line,stops);continue;
  }
  for(const z of places)if(reserve(x,z,1.275,2.75)){
   shelter(s,x,z,x>0?1:3,line,stops);break;
  }
 }
 if(reserve(-2,22.375,3.25,1.425)){
  cafe(s,-3.75,22.375,0,38);cafe(s,-.25,22.375,2,60);
 }else for(const [x,z] of [[66.875,41.875],[-66.875,43],[66.875,54],[-66.875,-41],
  [66.875,78],[-66.875,78],[66.875,-18.75],[-66.875,18.75]]){
  if(!reserve(x,z,1.425,3.25))continue;
  cafe(s,x,z-1.75,1,38);cafe(s,x,z+1.75,3,60);break;
 }
 for(const [x,z,side,u] of [[-38.15,-6.1,0,6.9],[49.3,6.1,2,7.1],[67.75,-6.0625,0,6],[-67.75,6.0625,2,6],
  [67.75,24.975,3,7.25],[-67.75,35.275,1,7.25]]){
  const dx=[1,0,-1,0][side]*(u+.45),dz=[0,-1,0,1][side]*(u+.45);
  const arm=box(x+Math.min(dx,0)-.4,4,z+Math.min(dz,0)-.4,x+Math.max(dx,0)+.4,6,z+Math.max(dz,0)+.4);
  if(occupied.some(b=>overlaps(arm,b)))continue;
  if(reserve(x,z,.6,.6))signal(s,x,z,side,u);
 }
 for(const [x,z] of [[-76.125,42.5],[76.125,13.75],[49.25,11.75]]){
  if(!reserve(x,z,.4375,.4375))continue;
  hydrant(s,x,z);s.nodes[s.nodes.length-1].tag='Fire hydrant';
 }
 for(const [x,z] of [[-10.375,23.875],[-67.5,-41.25],[67.5,-19.625],[-67.5,41.5],[67.5,51.75],[-67.5,76.75],[67.5,76.75]]){
  if(reserve(x,z,1.675,1.75))streetTree(s,x,z,Math.round(57*x+983*z));
 }
 for(const [x,z] of [[-6.75,25],[38.875,20.75],[-67.875,-9.625],[67.875,-39.5],[-76.125,15.5],[67.875,9.75],
  [-67.875,48.25],[76.125,42.5],[67.875,59.75],[-76.125,74.875]]){
  if(reserve(x,z,.45,.45))lantern(s,x,z);
 }
 for(const [x,z] of [[1.95,24.875],[-67.875,-12.875],[67.875,19.25],[-67.875,22],[67.875,46.5],[-67.875,60]]){
  if(reserve(x,z,.3875,.3875))litterBin(s,x,z);
 }
}
