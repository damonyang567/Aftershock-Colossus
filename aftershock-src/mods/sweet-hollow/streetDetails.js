// Sweet Hollow Court. Stations are in metres. The small profiles below are
// in whole 12.5 mm cells so the rims, lettering and hardware share edges.
import {pen,stock,gauges,letters,cylinder} from '../../solid/kit.js';
import {cell,S,merge} from '../../solid/runs.js';
import {hydrant,legend} from '../../solid/streetworks.js';
import {reconnect} from '../../solid/joints.js';

// The ranch lays a second course of sod. Read its actual top so the same
// pieces also seat on a terrain-only build, without sinking into the lawn.
function lawn(s,x,z){
 const u=cell(x),v=cell(z);
 let y=cell(.15);
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[4]<=y||u<b[0]||u>=b[3]||v<b[2]||v>=b[5])continue;
  for(const a of n.peek())if(a[6]===3&&a[4]>y&&u>=a[0]&&u<a[3]&&v>=a[2]&&v<a[5])y=a[4];
 }
 return y;
}
function grid(x,y,z,side=0){
 const p=pen(x,y*S,z,side);
 const d=(a,b,c,A,B,C,m)=>p(a*S,b*S,c*S,A*S,B*S,C*S,m);
 d.take=p.take;
 return d;
}
function finish(s,d,tag,gauge='prop',kind='prop'){
 return s.add(kind,merge(stock(gauges(d.take(),gauge))),null,0,{tag});
}

// Extend the city's highway alphabet with a wider W and the missing
// capitals. A word space takes four cells instead of a whole letter.
function highway(d,text,y,z){
 let x=1;
 for(const c of text)x-=c===' '?2:c==='W'?7:6;
 for(const c of text){
  if(c===' '){x+=4;continue;}
  const ink=(l,b,r,t)=>d(x+l,y+b,z,x+r,y+t,z+1,22);
  const stroke=(l,b,_,r,t)=>{
   const h=cell(b);
   if(c!=='C'||h<4||h>=12||l<5*S)ink(cell(l),h,cell(r),cell(t));
  };
  if(c==='W'){
   ink(0,9,2,16);ink(10,9,12,16);
   ink(1,4,3,9);ink(9,4,11,9);
   ink(2,0,4,4);ink(8,0,10,4);
   ink(4,2,5,7);ink(7,2,8,7);ink(5,6,7,10);
   x+=2;
  }else if(c==='H'){
   ink(0,0,2,16);ink(8,0,10,16);ink(2,7,8,9);
  }else if(c==='L'){
   ink(0,0,2,16);ink(2,0,10,2);
  }else if(c==='P'){
   ink(0,0,2,16);ink(2,14,8,16);ink(2,6,8,8);
   ink(8,8,10,14);ink(7,13,8,14);ink(8,14,9,15);
   ink(7,8,8,9);ink(8,7,9,8);
  }else legend(stroke,c==='C'?'O':c,0,0,0,10,16,22,2);
  x+=12;
 }
}

function entrance(s){
 // The west face reads from The Approach. A folded zinc channel has
 // real punch-outs between its flanges, a breakaway shoe and two bolts.
 const d=grid(-35,12,-7.2,3);
 d(-5,0,-4,5,7,4,11);
 for(const x of [-3,2])d(x,7,-3,x+1,205,2,36);
 for(let y=7;y<205;y+=6){
  d(-2,y,1,2,y+4,2,36);
  for(const x of [-2,1])d(x,y+4,1,x+1,y+6,2,36);
 }
 // The folded edges step by exactly one cell at 45 degrees. A thin
 // aluminium back, white inset border and rolled red lip on the front.
 function octagon(r,z,m){
  const corner=Math.round(r*Math.SQRT2);
  for(let j=-r;j<r;j++){
   const w=Math.min(r,corner-Math.max(j,-j-1));
   d(-w,164+j,z,w,165+j,z+1,m);
  }
 }
 octagon(31,2,54);octagon(31,3,32);octagon(30,4,22);octagon(28,5,32);
 highway(d,'STOP',156,6);
 for(const y of [144,184]){
  d(-2,y-1,6,2,y+1,7,36);
  d(-1,y-1,7,1,y+1,8,54);
 }
 // Both legends are raised on the outside of the blade. Mirror the
 // return in its own local frame so it reads correctly on the way out.
 d(-8,205,-3,8,209,3,54);
 d(-89,209,-1,89,235,1,35);
 for(const x of [-90,89])d(x,210,-1,x+1,234,1,35);
 for(const sign of [-1,1]){
  const face=(x,y,z,X,Y,Z,m)=>sign>0?d(x,y,z,X,Y,Z,m):d(-X,y,-Z,-x,Y,-z,m);
  for(const y of [210,233])face(-88,y,1,88,y+1,2,22);
  for(const x of [-89,88])face(x,211,1,x+1,233,2,22);
  highway(face,'SWEET HOLLOW CT',214,1);
 }
 // Each face occupies a different depth. No all-pairs trimming pass
 // is needed for the hundreds of short strokes on the two legends.
 s.add('mast',merge(gauges(d.take(),'fixture')),null,0,{tag:'SWEET HOLLOW CT • STOP'});
}

// Three primary conductors on porcelain pins and a heavier, lower
// communications messenger on an offset clamp. Heights are absolute.
const lines=[[-78,790,2],[0,790,2],[78,790,2],[-17,554,3]];
const verge=7.25,stations=[-38,-12,12,38];
function utility(s,x,transformer){
 const d=grid(x,0,verge),foot=lawn(s,x,verge);
 for(const [lo,hi,r,m] of [[foot,38,14,40],[38,220,13,8],[220,458,12,8],[458,652,11,8],[652,757,10,8]])
  cylinder(d,0,lo,0,r,hi-lo,m,8);
 // The crossarm bears on the sawn end. Two steel knee straps butt
 // against its lower edge. Alternate the climbing irons up the shaft.
 d(-6,757,-92,6,769,92,8);
 for(const k of [-1,1]){
  for(let i=0;i<12;i++){
   const z=k*(10+4*i);
   d(-2,709+i*4,z-3,2,714+i*4,z+3,36);
  }
  d(-7,761,k*59-2,7,765,k*59+2,54);
 }
 for(let j=0;j<8;j++){
  const k=j%2?1:-1,y=267+j*33;
  d(-2,y,k<0?-23:9,2,y+2,k<0?-9:23,11);
  d(-2,y+2,k*22-1,2,y+5,k*22+1,36);
 }
 d(-4,114,-14,4,128,-12,56);
 d(-3,117,-15,3,125,-14,23);
 d(-4,548,-19,4,554,-9,11);
 for(const [z,y,w] of lines){
  if(y===790){
   d(-2,769,z-2,2,776,z+2,11);
   for(const [b,t,r] of [[776,779,6],[779,781,3],[781,784,6],[784,786,3],[786,790,4]])
    cylinder(d,0,b,z,r,t-b,34,4);
  }
  d(-4,y,z-1,4,y+w,z+w-1,29);
 }
 if(transformer){
  // Two saddles hold the oil can clear of the wood. Crimped zinc
  // seams, cooling ribs and a porcelain high-side bushing above the lid.
  // Concealed dielectric oil core (mat 17) detonates when breached or ignited.
  for(const y of [602,651])d(-6,y,-22,6,y+5,-9,11);
  cylinder(d,0,600,-42,18,56,17,12);
  for(const [y,h,r,m] of [[592,4,24,54],[596,65,23,36],[661,3,25,11],[664,4,26,54],[668,2,23,36]])
   cylinder(d,0,y,-42,r,h,m,14);
  for(let j=-2;j<=2;j++){
   const x=6*j;
   d(x-1,604,-68+Math.abs(j),x+1,650,-59,54);
  }
  d(-6,626,-69,6,632,-68,11);
  for(const x of [-11,11]){
   d(x-2,670,-44,x+2,685,-40,34);
   for(const y of [672,677,682])d(x-5,y,-47,x+5,y+2,-37,34);
   d(x-1,685,-43,x+1,690,-41,24);
  }
  d(-12,690,-43,-10,707,-41,24);
  d(-12,705,-83,-10,707,-43,24);
  d(-12,707,-83,-10,791,-81,24);
  d(-10,789,-83,1,791,-81,24);
  d(-1,790,-81,1,791,-79,24);
  // The secondary lead bends back to the distribution riser.
  d(10,690,-43,12,696,-41,24);
  d(10,694,-41,12,696,-4,24);
  d(10,654,-6,12,694,-4,24);
  d(8,654,-6,10,658,-4,11);
 }
 finish(s,d,transformer?'Utility pole • transformer':'Utility pole','prop','mast');
}

function span(s,left,right){
 // Split at the clamps, never through an insulator. The engine draws
 // inclined cast iron (finish 5/6) through its cuttable bounding span.
 const len=right-left-.1,sections=32;
 for(const [z,h,w] of lines){
  const d=grid(left+.05,0,verge),a=w===2?233:143;
  const level=t=>h+cell(a*(Math.cosh(len*(t-.5)/a)-Math.cosh(len*.5/a)));
  let y=h;
  for(let j=1;j<=sections;j++){
   const Y=level(j/sections);
   const r=d(cell(len*(j-1)/sections),Math.min(y,Y),z-1,cell(len*j/sections),Math.max(y,Y)+w,z+w-1,29);
   if(y!==Y)r[10]=y<Y?5:6;
   // Only the jacketed strand has mass, not the air above its pitch.
   r[8]=.19*w/(w+Math.abs(y-Y));
   y=Y;
  }
  s.add('trim',d.take(),null,0,{tag:w===2?'Power line':'Telecom line'});
 }
}

// Use the pressure-main castings that hazards looks up by station. Terrain
// has already installed the middle one. A plough marker bolts to the back
// flange as a separate part, so clipping the wand won't rupture the main.
function hydrants(s){
 for(const [x,z] of [[-32,-7.125],[-2,-6.95],[29,-7.125],[-33,7.125],[3,7.125]]){
  if(!s.nodes.some(n=>n.pipe?.x===x&&n.pipe.z===z))hydrant(s,x,z);
  const d=grid(x,12,z,z<0?0:1);
  d(-3,7,-19,3,9,-12,30);
  d(-2,9,-19,2,14,-15,11);
  d(-1,9,-15,1,11,-13,54);
  // Zinc spring, striped fibreglass wand and a two-sided reflector.
  for(let y=14;y<=26;y+=3){
   d(-2,y,-19,2,y+1,-15,36);
   if(y<26)d(-1,y+1,-18,1,y+3,-16,29);
  }
  for(const [b,t,m] of [[27,70,32],[70,79,22],[79,86,32],[86,95,22],[95,99,32]])
   d(-1,b,-18,1,t,-16,m);
  d(-3,99,-18,3,101,-16,32);
  d(-5,101,-18,5,107,-16,32);
  d(-3,107,-18,3,109,-16,32);
  for(const v of [-19,-16])d(-3,102,v,3,106,v+1,23);
  s.add('prop',gauges(d.take(),'fixture'),null,0,{tag:'Hydrant • spring-mounted snow marker'});
 }
}

function mailbox(s,lot){
 const {id,side,walkX,driveX,driveWidth}=lot;
 // The Colonial's inner apron flares another .75 m. The ranch has a
 // second, easterly walk to its recessed stoop. Keep both cuts clear.
 const toward=Math.sign(walkX-driveX);
 const x=id===4?walkX-2.35:driveX+toward*(driveWidth/2+(id===1?2:1.35));
 const z=Math.sign(lot.z)*7.2,d=grid(x,lawn(s,x,z),z,side);
 const brick=[7,25,26,7][id-1],enamel=[56,33,35,56][id-1];
 const address=[23,25,24,26][id-1];
 // The masonry shader supplies running bond. A water table and two
 // projecting limestone courses throw a shadow across the brass tablet.
 d(-25,0,-25,25,7,25,20);
 const belt=brick===26?7:26;
 d(-23,7,-23,23,12,23,belt);
 d(-21,12,-21,21,18,21,brick);
 d(-22,18,-22,22,24,22,belt);
 d(-21,24,-21,21,60,21,brick);
 d(-22,60,-22,22,66,22,belt);
 d(-23,66,-23,23,69,23,brick);
 d(-23,69,-23,23,73,23,28);
 d(-25,73,-25,25,77,25,28);
 d(-22,77,-22,22,80,22,20);
 // A brick shell around a hollow core. The base and cap stay solid.
 // A strike through one face can expose the cavity and the far wall.
 const masonry=d.take();
 d(-11,12,-11,11,66,11,7);
 const base=stock(masonry,d.take());
 const brass=(l,b,k,r,t,h)=>{d(l,b,k,r,t,h,55)[10]=6;};
 d(-17,32,21,17,54,23,55);
 d(-16,33,23,16,53,24,56);
 letters(brass,String(address),0,36,24,2,55,2,1);
 for(const u of [-15,13])brass(u,42,24,u+2,44,25);
 // Folded floor, rolled hood and two end plates. The cavity continues
 // behind the mail slot to the back plate, even after a side is shot out.
 d(-13,80,-21,13,82,26,11);
 for(const u of [-13,11])d(u,82,-21,u+2,96,26,enamel);
 d(-11,82,-21,11,96,-19,enamel);
 for(const u of [-11,9])d(u,82,24,u+2,96,26,29);
 d(-9,82,24,9,90,26,enamel);
 d(-9,93,24,9,96,26,enamel);
 d(-10,93,26,10,94,29,54);
 d(-9,89,26,9,90,27,29);
 if(id%2){
  d(-8,90,16,8,91,30,57);
  d(4,91,26,7,92,29,33);
 }
 for(let j=0;j<5;j++){
  const w=Math.round(13*Math.sqrt(1-((j+.5)/5)**2)),y=96+2*j;
  d(-w,y,-21,w,y+2,26,enamel);
 }
 const hood=d.take();
 for(let j=0;j<4;j++){
  const w=Math.round(11*Math.sqrt(1-((j+.5)/4)**2));
  d(-w,96+2*j,-19,w,98+2*j,24,11);
 }
 const shell=stock(hood,d.take());
 // A piano hinge, stand-off pull and a brass washer on the flag axle.
 d(-11,80,26,11,82,29,54);
 for(const u of [-8,4])d(u,82,26,u+4,84,27,11);
 for(const u of [-4,2])brass(u,98,26,u+2,100,29);
 brass(-4,98,29,4,100,31);
 brass(13,84,-5,15,89,0);
 d(16,85,-4,17,88,-1,54);
 if(id%2){
  d(15,85,-4,16,113,-1,32);d(15,106,-1,16,113,8,32);
 }else{
  d(15,85,-4,16,88,17,32);d(15,88,10,16,94,17,32);
 }
 s.add('mast',base.concat(merge(gauges(shell.concat(d.take()),'fixture'))),null,0,{tag:'Brick mailbox • '+address});
}

// A portable 48-inch hoop parked on the grass beside the split-level
// drive. Even the front of the ring stops short of the soldier course.
function hoop(s,x,z){
 const d=grid(x,lawn(s,x,z),z,1);
 // Ballast tank, fill plug, axle, wheels and telescoping sleeve.
 d(-24,0,-81,24,4,-4,37);
 d(-27,4,-84,27,10,-3,56);
 d(-25,10,-82,25,13,-5,11);
 d(-14,4,-6,14,10,10,56);
 for(const k of [-1,1]){
  const u=k*19;
  d(u-3,0,-4,u+3,12,6,37);
  d(u-3,2,-6,u+3,10,8,37);
  d(k*22-1,4,-1,k*22+1,8,3,54);
  d(k*12-2,13,-65,k*12+2,15,-18,36);
 }
 cylinder(d,0,13,-69,5,2,37,6);
 d(-5,10,-5,5,18,5,29);
 cylinder(d,0,18,0,4,119,11,6);
 cylinder(d,0,137,0,5,6,37,6);
 cylinder(d,0,143,0,3,137,11,6);
 d(-1,139,-9,1,141,-4,54);d(-5,138,-11,5,142,-9,37);
 for(let j=0;j<5;j++)d(-1,149+6*j,-4,1,151+6*j,-3,56);
 for(const y of [242,274]){
  d(-3,y,2,3,y+5,14,11);
  d(-23,y+2,14,23,y+4,17,11);
 }
 // Rubber channel around the clear sheet and a white bank square.
 for(const k of [-1,1]){
  const u=47*k;
  d(u-2,233,15,u+2,288,20,56);
  d(u-1,233,20,u+1,288,21,36);
  d(22*k-1,244,19,22*k+1,278,20,22);
 }
 for(const y of [230,288]){
  d(-47,y,15,47,y+3,20,56);d(-46,y+1,20,46,y+2,21,36);
 }
 for(const y of [244,276])d(-21,y,19,21,y+2,20,22);
 d(-45,233,17,45,288,19,10);
 // A hinged breakaway plate and a rolled, open orange hoop. Slot 61
 // carries the map's non-emissive enamel, separate from the signal reds.
 d(-11,233,19,11,244,22,11);d(-7,241,22,7,244,31,61);
 d(-9,235,22,9,238,25,54);
 for(const k of [-1,1]){
  d(k*5-1,238,22,k*5+1,241,28,61);
  d(k*8-1,239,22,k*8+1,241,23,54);
 }
 cylinder(d,0,242,49,20,2,61,40,18);
 // Paired cords converge on alternating knots. The open diamonds and
 // throat are air all the way through, including after the rim is hit.
 const radii=[19,16,12,10,10];
 function knot(i,j){
  const a=(i+(j%2)*.5)*Math.PI/4;
  return [Math.floor(radii[j]*Math.cos(a)),49+Math.floor(radii[j]*Math.sin(a))];
 }
 for(let j=0;j<4;j++)for(let i=0;i<8;i++)for(const branch of [0,j%2?1:-1]){
  const [a,b]=knot(i,j),[A,B]=knot(i+branch,j+1);
  let u=a,v=b;
  for(let t=1;t<=4;t++){
   const U=Math.round(a+(A-a)*t/4),V=Math.round(b+(B-b)*t/4),y=242-j*8-t*2;
   d(Math.min(u,U),y,Math.min(v,V),Math.max(u,U)+1,y+2,Math.max(v,V)+1,39)[8]=.09;
   u=U;v=V;
  }
 }
 finish(s,d,'Driveway basketball hoop','fixture');
}

// One cedar corral and two separately destructible wheeled carts. The
// taller side screens conceal the bins from the street, with low gates
// on the driveway side so the contrasting hinged lids are still visible.
function bins(s,x,z,side){
 const d=grid(x,lawn(s,x,z),z,side);
 for(const k of [-1,1]){
  const u=k*66;
  for(const v of [-34,34]){
   d(u-3,0,v-3,u+3,76,v+3,8);
   d(u-4,76,v-4,u+4,79,v+4,9);
  }
  for(let i=0;i<8;i++){
   const h=5+9*i;
   d(u-1,h,-31,u+1,h+7,31,i===1?8:9);
   if(i<5){
    const a=k<0?-63:2;
    d(a,h,34,a+61,h+7,36,(i+k)%4?9:8);
   }
  }
  for(const u of [k*58,k*7])d(u-2,4,31,u+2,51,34,8);
  for(const b of [10,40])d(k*61-5,b,36,k*61+5,b+3,38,29);
  d(k*6-2,39,36,k*6+2,48,39,11);
  d(u-3,75,-31,u+3,78,31,8);
 }
 for(let i=0;i<8;i++)d(-63,5+9*i,-36,63,12+9*i,-34,i===3?8:9);
 d(-63,75,-37,63,78,-31,8);
 finish(s,d,'Slatted cedar bin enclosure');
 for(const k of [-1,1]){
  const a=32*k,m=k<0?56:33,lid=k<0?35:33;
  for(const u of [a-19,a+19]){
   d(u-3,0,-23,u+3,13,-9,37);d(u-3,2,-25,u+3,11,-7,37);
   d(u-4,5,-19,u+4,9,-14,54);
  }
  d(a-16,4,-18,a+16,24,18,m);
  d(a-18,24,-20,a+18,53,20,m);
  d(a-20,53,-22,a+20,78,22,m);
  d(a-22,78,-24,a+22,81,24,37);
  d(a-23,81,-25,a+23,84,25,lid);
  d(a-20,84,-22,a+20,86,22,lid);
  for(const u of [a-15,a+15])d(u-2,86,-18,u+2,87,17,lid);
  d(a-7,81,25,a+7,84,28,37);
  d(a-21,80,-28,a+21,85,-25,29);
  // White return arrows on the recycling cart, a small refuse label
  // on the other. Both sit above the top slat of the corresponding gate.
  if(k>0){
   for(let i=0;i<2;i++){
    const y=62+7*i,t=i?1:-1;
    d(a-6,y,22,a+6,y+2,23,41);
    d(a+t*5-1,y-2,22,a+t*5+1,y+4,23,41);
    d(a+t*7-1,y-1,22,a+t*7+1,y+3,23,41);
   }
  }else d(a-7,66,22,a+7,69,23,54);
  finish(s,d,k<0?'Refuse cart':'Recycling cart','fixture');
 }
}

function edging(s,lot,hand,length){
 const x=lot.walkX+hand*1.5125,z=Math.sign(lot.z)*10.1;
 const d=grid(x,lawn(s,x,z),z,lot.side),dir=hand*(lot.side?-1:1);
 // Narrow fieldstones on a shared bed. Shorter stones return around
 // the end of the flower drift just inside the public sidewalk.
 const colours=[20,16,51,20,44,5];
 const count=Math.ceil(length/.36),size=cell(length);
 d(-5,0,-size,5,2,4,2);
 for(let i=0;i<count;i++){
  const a=Math.round(i*size/count),b=Math.round((i+1)*size/count),k=(i*5+lot.id)%6;
  const w=6+k%3,h=8+k%4;
  d(-w,2,-b,w,h,-a-1,colours[k]);
  d(1-w,h,2-b,w-1,h+2,-a-2,colours[k]);
 }
 for(let i=0;i<3;i++){
  const u=dir*(i*19+9),m=colours[(i+lot.id)%6];
  d(u-10,0,3,u+10,2,13,2);
  d(u-9,2,2,u+9,9,15,m);d(u-8,9,3,u+8,11,13,m);
 }
 finish(s,d,'Fieldstone garden edging');
}

function birdbath(s,x,z){
 const d=grid(x,lawn(s,x,z),z);
 // Turned cast stone with a rolled lip surrounding a recessed pool.
 for(const [y,h,r,m] of [[0,4,16,20],[4,3,14,28],[7,3,11,28],[10,5,9,28],
  [15,24,6,28],[39,4,8,28],[43,3,10,20],[46,4,14,28],[50,3,20,28],
  [53,3,25,28],[56,2,29,28],[58,2,31,20]])cylinder(d,0,y,0,r,h,m,Math.min(16,2*r));
 cylinder(d,0,60,0,32,4,28,32,28);
 cylinder(d,0,60,0,28,2,47,28);
 finish(s,d,'Limestone birdbath');
}

function chair(s,x,z,side,paint){
 const d=grid(x,lawn(s,x,z),z,side);
 // Seven splayed stiles, with a higher centre and a raked back. The
 // seat rolls down to the rear rail. Leave daylight between the boards.
 d(-25,22,-15,25,27,-11,paint);
 d(-26,40,-23,26,45,-19,paint);
 for(let j=-3;j<=3;j++){
  const crown=82-j*j,bottom=24;
  for(let i=0;i<8;i++){
   const u=Math.round(j*(6+i/7)),v=-16-2*i;
   const a=bottom+Math.round((crown-bottom)*i/8),b=bottom+Math.round((crown-bottom)*(i+1)/8);
   d(u-2,a,v,u+3,b,v+4,paint);
  }
  const v=3+j*6,y=28+j;
  d(-21,y,v-2,21,y+3,v+3,paint);
 }
 for(const k of [-1,1]){
  const u=k*23;
  d(u-2,0,13,u+2,45,19,paint);
  for(let i=0;i<9;i++){
   const v=-31+6*i,h=i*3;
   d(u-2,h,v,u+2,h+8,v+6,paint);
  }
  d(u-2,23,-15,u+2,32,23,paint);
  d(u-4,45,-23,u+5,48,24,paint);
  d(u-3,45,24,u+4,48,26,paint);
  for(const v of [-20,16])d(u-1,48,v-1,u+1,49,v+1,54);
 }
 finish(s,d,'Adirondack chair','furniture');
}

function lamp(s,x,z){
 const d=grid(x,lawn(s,x,z),z);
 const square=(r,y,h,m)=>d(-r,y,-r,r,y+h,r,m);
 square(14,0,4,20);square(11,4,3,29);square(9,7,3,55);
 square(7,10,15,29);square(6,25,3,55);square(4,28,91,29);
 square(6,119,3,55);square(8,122,4,29);square(13,126,3,29);
 square(5,129,5,55);square(4,134,18,18);
 for(const k of [-1,1]){
  const u=k*10;
  for(const v of [-10,10])d(u-1,129,v-1,u+1,158,v+1,29);
  d(-9,129,u,9,158,u+1,10);
  d(u,129,-9,u+1,158,9,10);
 }
 square(15,158,2,29);
 for(let j=0;j<6;j++)square(14-j*2,160+j*2,2,24);
 square(2,172,4,29);square(3,176,3,55);
 finish(s,d,'Dusk post lantern','fixture','mast');
}

export function streetDetails(s,lots){
 entrance(s);
 for(let i=0;i<stations.length;i++){
  utility(s,stations[i],i===0||i===2);
  if(i)span(s,stations[i-1],stations[i]);
 }
 if(lots.length)hydrants(s);
 for(const lot of lots){
  mailbox(s,lot);
  const {id,driveX,walkX}=lot,inner=Math.sign(driveX-walkX);
  edging(s,lot,-inner,id===4?2.1:3.15);
  if(id!==4)edging(s,lot,inner,id===3?3.65:1.85);
  if(id===1){
   lamp(s,walkX+2.35,-14.325);lamp(s,driveX+4.1,-11.9);
   bins(s,driveX+4.2,-14.2,3);
   birdbath(s,walkX-5.55,-11.825);
  }else if(id===2){
   lamp(s,driveX+3.15,-10.7);
   hoop(s,driveX-3.75,-11.825);
  }else if(id===3){
   lamp(s,walkX+2.35,15.95);lamp(s,driveX+3.25,10.7);
   chair(s,walkX-6.55,13.25,lot.side,41);
   chair(s,walkX-5.3,13.1,lot.side,35);
  }else if(id===4){
   lamp(s,driveX+5.25,11.125);
   bins(s,driveX+5.75,13.15,3);
  }
 }
}

// A low hit on a mast can be eight metres from a lost clamp, outside
// the blast's contact search. Recheck those seats only on a pole edit.
// Gather live neighbours, including new pieces from earlier wire cuts.
export function updateLines({solver:s,state}){
 if(!s.changes.size)return;
 const poles=state.utilityPoles??=s.nodes.filter(n=>n.kind==='mast'&&n.tag.startsWith('Utility pole'))
  .map((n,i)=>({n,x:stations[i],stamp:0}));
 let affected;
 for(const p of poles){
  const stamp=p.n.loose?-1:p.n.stamp;
  if(p.stamp===stamp)continue;
  p.stamp=stamp;
  affected??=new Set();
  for(const [z,y] of lines)s.field.gather(p.x,y*S,verge+z*S,.125,affected);
 }
 if(affected)reconnect(s,affected);
}
