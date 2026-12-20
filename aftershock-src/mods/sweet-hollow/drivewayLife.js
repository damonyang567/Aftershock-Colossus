// Sweet Hollow Court. Layout in metres, small profiles in 12.5 mm cells.
// Local +Z points out to the street. Each object has its own cuttable stock.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,merge,mass} from '../../solid/runs.js';
import {sine,cosine} from '../../solid/scalar.js';

function grid(x,y,z,side=0){
 const p=pen(cell(x)*S,cell(y)*S,cell(z)*S,side);
 const d=(a,b,c,A,B,C,m)=>p(a*S,b*S,c*S,A*S,B*S,C*S,m);
 d.take=p.take;
 return d;
}

// A thin pressed shell still occupies a full cell in the contact grid.
// Weigh the finished, mitred object, retaining the gauge on every fragment.
function place(s,d,tag,kg,kind='prop'){
 const parts=merge(stock(gauges(d.take(),'prop')));
 const scale=Math.min(1,kg/parts.reduce((sum,a)=>sum+mass(a),0));
 for(const a of parts)a[8]=(a[8]??1)*scale;
 s.add(kind,parts,null,0,{tag});
}

function welcome(s,x,y,z,side,field,existing=false){
 const d=grid(x,y,z,side),ink=field===63?37:39;
 // Inlay the lettering into the pile. On the Cape, Craftsman and ranch
 // the house already supplies the backing and finished perimeter.
 const top=(u,v,w,U,V,W,m)=>d(u,w,-V,U,W,-v,m);
 letters(top,'WELCOME',0,-7,0,2,ink,1,1);
 for(const k of [-1,1]){
  const v=k*16;
  d(-41,0,v-1,41,1,v+1,ink);
  for(const u of [-43,43])d(u-1,0,v-2,u+1,1,v+2,ink);
 }
 d(-46,0,-20,46,1,20,field);
 if(!existing){
  d(-49,0,-23,49,1,23,37);
  d(-51,-1,-25,51,0,25,37);
 }
 place(s,d,'WELCOME • woven door mat',existing?.55:2.1);
}

// A turned foot, stepped flare, glazed band and rolled lip around a
// recessed well of dark compost. The two cultivars have different habits.
function planter(s,x,y,z,seed,hydrangea,glaze){
 const d=grid(x,y,z,seed%4);
 for(const [h,H,r,m] of [[0,2,15,glaze],[2,5,12,glaze],[5,11,13,glaze],
  [11,17,14,glaze],[17,22,15,glaze],[22,24,16,39],[24,27,16,glaze],
  [27,30,18,glaze],[30,31,15,2]])cylinder(d,0,h,0,r,H-h,m,10);
 cylinder(d,0,30,0,18,2,glaze,12,16);
 // Separate courses keep the shadows under the leaf tips and avoid
 // cutting a dense tangle of unseen branches into hundreds of slivers.
 cylinder(d,0,31,0,12,5,42,8);
 cylinder(d,0,36,0,19,5,14,10);
 for(let j=0;j<11;j++){
  const a=seed+j*2*Math.PI/11,u=cosine(a),v=sine(a);
  const X=Math.round(20*u),Z=Math.round(20*v),h=31+(j*7+seed)%5;
  d(X-4,h,Z-4,X+4,36,Z+4,42);
  d(X-3,36,Z-3,X+3,39+j%3,Z+3,j%3?14:58);
 }
 // Stagger rings of florets. The tall central cluster breaks the
 // skyline, with the lower, more open flowers spilling over the pot.
 const rings=hydrangea?[[1,0,58],[6,15,49]]:[[1,0,53],[6,10,48],[12,19,43]];
 for(const [n,r,base] of rings)for(let j=0;j<n;j++){
  const a=seed*.74+(j+.5)*2*Math.PI/n;
  const u=Math.round(r*cosine(a)),v=Math.round(r*sine(a)),h=base+(seed+j*5)%3;
  const layer=(w,l,b,t,m)=>d(u-w,b,v-l,u+w,t,v+l,m);
  layer(2,2,41,h,42);
  if(hydrangea){
   const cool=seed%3!==0,bloom=cool?62:39;
   // Opposing leaf blades just below each flower head.
   layer(5,3,43,46,j%2?14:58);
   layer(3,6,46,48,14);
   layer(5,5,h,h+3,cool?36:57);
   layer(7,5,h+3,h+8,bloom);
   for(const k of [-1,1]){
    const b=v+(k<0?-7:5);
    d(u-4,h+4,b,u+4,h+8,b+2,39);
   }
   // Four petals around a paler central rosette.
   for(const k of [-1,1])for(const l of [-1,1]){
    const p=u+k*3,q=v+l*3;
    d(p-3,h+8,q-3,p+3,h+10+(j+k*l+3)%3,q+3,k===l?39:bloom);
   }
   layer(3,3,h+11,h+13,39);
  }else{
   const gold=(j+seed)%4!==0;
   layer(3,3,h,h+2,gold&&seed%2===0?23:38);
   layer(4,2,h+2,h+4,gold?23:38);
   for(const k of [-4,2])d(u-2,h+2,v+k,u+2,h+4,v+k+2,gold?23:38);
   layer(2,2,h+4,h+6,gold?39:23);
  }
 }
 place(s,d,hydrangea?'Potted hydrangea • mopheads':'Potted mums • double blooms',hydrangea?16:13);
}

function solar(s,x,y,z,bronze){
 const d=grid(x,y,z),metal=bronze?55:56;
 const band=(w,b,t,m)=>d(-w,b,-w,w,t,w,m);
 band(2,0,2,metal);band(1,2,22,29);band(2,22,24,metal);
 band(4,24,26,metal);band(5,26,27,56);
 for(const u of [-4,3])for(const v of [-4,3])d(u,27,v,u+1,34,v+1,metal);
 band(4,27,34,18);
 band(6,34,36,metal);band(5,36,37,56);
 // Four blue-black cells in the bezel on top of the solar collector.
 for(const a of [-4,1])for(const b of [-4,1])d(a,37,b,a+3,38,b+3,33);
 place(s,d,'Solar garden path light',.43);
}

// The flagstaff leans out of its socket at a 5:2 pitch. Keep successive
// bands face-connected along the pleats so a round can shear the fly.
function flag(s,x,y,z,side,phase){
 const d=grid(x,y,z,side);
 d(-5,-8,0,5,8,2,29);
 for(const u of [-3,3])for(const v of [-6,6])d(u-1,v-1,2,u+1,v+1,3,55);
 d(-3,-4,2,3,4,8,29);
 d(-4,-1,4,4,2,7,54);
 for(let j=0;j<73;j++){
  const v=5+j,h=Math.round(j*2.5),H=Math.round((j+1)*2.5),r=j<7?3:2;
  d(-r,h,v-r,r,H,v+r,j<6?29:j===6?55:54);
 }
 d(-3,183,75,3,185,81,55);
 d(-4,185,74,4,191,82,55);d(-2,191,76,2,193,80,55);
 // Thirteen stripes. The canton occupies the first seven, with nine
 // alternating rows of six and five little white embroidered stars.
 for(let i=0;i<16;i++){
  const u=2+8*i,sag=Math.round(8*(i/15)**2+2*sine(i*.51));
  const fold=Math.round(3*(sine(i*.64+phase)-sine(phase)));
  for(let j=0;j<13;j++){
   const h=110+5*j-sag,v=49+2*j+fold,blue=i<6&&j>=6;
   const cloth=d(u,h,v,u+8,h+5,v+3,blue?33:j%2?39:38);
   cloth[8]=blue?.002:.025;
  }
  if(i>=6)continue;
  for(let row=0;row<9;row++){
   if(row%2&&i===5)continue;
   const p=u+(row%2?7:3),b=32+Math.round(row*3.75);
   const h=110+b-sag,v=49+2*Math.floor(b/5)+fold;
   // Stitch both faces so the reverse flag also reads from the porch.
   for(const face of [v-1,v+3]){
    d(p-1,h,face,p+2,h+1,face+1,39)[8]=.022;
    d(p,h-1,face,p+1,h+2,face+1,39)[8]=.022;
   }
  }
 }
 place(s,d,'American flag • angled porch bracket',2.45,'trim');
}

// Rubber tyre, inset wheel disc, pressed hub and axle cap. The pen's
// vertical cylinder is turned onto the axle, with its lowest chord at grade.
function wheel(d,x,z,r,w,paint,hub){
 const disc=(a,b,R,m)=>cylinder((u,h,v,U,H,V)=>d(x+u,r+v,z+h,x+U,r+V,z+H,m),
  0,a,0,R,b-a,m,2*R);
 for(const k of [-1,1]){
  const layer=(b,t,R,m)=>disc(k<0?-t:b,k<0?-b:t,R,m);
  layer(w,w+1,Math.round(r*.69),paint);
  layer(w+1,w+2,Math.round(r*.39),hub);
 }
 disc(-w,w,r,37);
}

function wagon(s,x,z,side){
 const d=grid(x,.15,z,side);
 for(const u of [-24,24]){
  d(u-2,7,-17,u+2,11,17,29);
  d(u-3,11,-11,u+3,16,11,11);
  for(const v of [-17,17])wheel(d,u,v,9,2,41,32);
 }
 d(-34,16,-8,34,18,8,29);
 // Deep drawn steel tub. The side and end returns follow the curved
 // corners all the way up to the rolled rim. Leave the inside hollow.
 for(const [h,H,r] of [[18,20,0],[20,25,1],[25,31,2],[31,33,3]]){
  const w=33+r,l=14+r;
  if(!r)d(-w-3,h,-l,w+3,H,l,32);
  for(const k of [-1,1]){
   const wall=(a,b,c,A,B,C,m)=>k>0?d(a,b,c,A,B,C,m):d(-A,b,-C,-a,B,-c,m);
   wall(-w,h,l-1,w,H,l+1,32);
   wall(w+2,h,-l+2,w+4,H,l-2,32);
   for(const t of [-1,1])wall(w-1,h,t*(l-1)-1,w+3,H,t*(l-1)+1,32);
  }
 }
 for(const k of [-1,1]){
  const face=(a,b,c,A,B,C,m)=>k>0?d(a,b,c,A,B,C,m):d(-A,b,-C,-a,B,-c,m);
  for(const u of [-27,7])face(u,27,17,u+20,28,18,39);
  for(const u of [-22,9])face(u,29,17,u+13,30,18,39);
  // A little cream star between the two speed lines.
  face(-4,28,17,5,29,18,41);
  face(-1,26,17,2,31,18,41);
  for(const u of [-3,2])face(u,25,17,u+2,28,18,41);
  for(const u of [-31,30])face(u,23,16,u+1,24,17,54);
 }
 // Pivoting drawbar and open D-grip, propped against its steering stop.
 d(24,10,-3,43,13,3,29);d(40,10,-4,43,14,4,36);
 for(let j=0;j<18;j++){
  const u=41+j;
  d(u,13+j*3,-1,u+3,16+j*3,1,56);
 }
 d(57,67,-6,61,70,6,56);
 for(const v of [-6,4])d(57,70,v,61,78,v+2,56);
 d(57,78,-6,61,81,6,37);
 place(s,d,'Little red wagon • steel tub and pull handle',8.4);
 // A loose sand pail rides on the steel floor. The hollow mouth, wire
 // bail and little spade can come away from the wagon independently.
 const p=grid(x,.4,z,side);
 cylinder(p,-17,0,0,8,2,23,10);
 for(const [b,t,r] of [[2,8,8],[8,14,9],[14,19,10],[19,21,11]])
  cylinder(p,-17,b,0,r,t-b,23,2*r,r-2);
 for(const k of [-1,1]){
  const u=-17+k*11;
  p(u-1,16,-1,u+1,26,1,54);
  for(let j=0;j<5;j++){
   const v=u-j*k;
   p(v-1,26+j,-1,v+1,27+j,1,54);
  }
 }
 p(-24,31,-1,-10,32,1,54);p(-21,31,-2,-13,33,2,62);
 p(-20,2,2,-14,10,4,62);
 for(let j=0;j<8;j++)p(-18+j,10+3*j,2,-16+j,13+3*j,4,62);
 p(-13,34,2,-7,36,4,62);
 for(const u of [-13,-9])p(u,36,2,u+2,40,4,62);
 p(-13,40,2,-7,42,4,62);
 place(s,p,'Sand pail and spade',.62);
}

function scooter(s,x,z,side,paint,high){
 const d=grid(x,.15,z,side),h=high?72:63;
 for(const u of [-23,23]){
  wheel(d,u,0,5,1,paint,54);
  for(const v of [-4,3])d(u-2,4,v,u+2,7,v+1,11);
  d(u-1,4,-4,u+1,6,4,54);
 }
 d(-17,4,-5,14,6,5,paint);d(-16,6,-4,12,7,4,37);
 for(const u of [-13,-10,-7])d(u,7,-3,u+1,8,3,54);
 // Rear brake arcs over the wheel. A folding hinge carries the raked
 // headset, sliding aluminium tube and quick release.
 for(const v of [-4,3]){
  d(-23,4,v,-17,6,v+1,paint);
  d(21,7,v,24,13,v+1,paint);
 }
 d(-20,6,-3,-17,10,3,36);d(-25,10,-3,-18,11,3,36);
 d(-27,9,-2,-25,11,2,32);
 for(let j=0;j<4;j++)d(13+2*j,5+2*j,-3,17+2*j,8+2*j,3,54);
 d(20,12,-4,25,16,4,paint);d(21,13,-5,24,15,5,29);
 for(let j=0;j<6;j++)d(21-j,16+j*5,-2,25-j,21+j*5,2,paint);
 d(15,46,-3,21,49,3,29);d(14,47,-4,17,48,-2,54);
 d(17,49,-1,19,h,1,54);
 d(16,h-2,-3,20,h+1,3,paint);d(17,h-1,-16,19,h+1,16,54);
 for(const v of [-17,10]){
  d(16,h-2,v,20,h+2,v+7,37);
  d(16,h-2,v<0?-18:17,20,h+2,v<0?-17:18,paint);
 }
 d(15,h-5,2,17,h-2,4,55);
 for(let j=0;j<4;j++)d(-8,j,-9+j,-6,j+1,-6+j,11);
 d(-8,3,-5,-6,5,-3,11);
 place(s,d,'Kids’ kick scooter • '+(high?'aqua':'marigold'),3.2);
}

function handTruck(s,x,z,side){
 const d=grid(x,.15,z,side);
 const turned=(u,h,v,U,H,V,m)=>d(v,h,u,V,H,U,m);
 for(const u of [-17,17]){
  wheel(turned,-8,u,10,3,36,29);
  d(u-1,9,-9,u+1,11,0,11);
 }
 d(-17,9,-9,17,11,-7,11);
 d(-19,0,-1,19,2,21,54);d(-18,0,21,18,1,23,36);
 for(const u of [-13,13]){
  d(u-2,2,-2,u+2,86,2,32);
  d(u-1,4,-3,u+1,75,-2,11);
  for(let j=0;j<6;j++)d(u-2,86+j,-3-j,u+2,87+j,1-j,32);
  d(u-2,89,-18,u+2,93,-6,37);
  d(u-2,89,-19,u+2,93,-18,56);
  d(u-2,7,-10,u+2,15,-2,29);
 }
 for(const y of [17,39,61,82]){
  d(-11,y,-1,11,y+4,2,32);
  for(const u of [-13,13])d(u-1,y+1,2,u+1,y+3,3,54);
 }
 d(-8,39,2,8,43,3,23);d(-5,40,3,5,42,4,56);
 place(s,d,'Moving day • two-wheel hand truck',12.3);
}

function carton(s,x,y,z,side,open,books){
 const d=grid(x,y,z,side),h=books?28:34,w=books?21:25,l=books?15:18;
 // Single-wall corrugated board. Real hand holes under the two short
 // flaps and a dark bottom seam visible between the packing materials.
 d(-w,0,-l,w,1,l,63);
 for(const k of [-1,1]){
  const a=k<0?-w:w-1,b=k<0?-l:l-1;
  d(-w,1,b,w,h,b+1,63);
  d(a,1,1-l,a+1,h-9,l-1,63);
  d(a,h-5,1-l,a+1,h,l-1,63);
  for(const v of [1-l,5])d(a,h-9,v,a+1,h-5,v+l-6,63);
 }
 d(-1,1,1-l,1,2,l-1,8);
 if(open){
  // Crease each flap at a different angle. Adjacent folds share a
  // full edge, even on the low flap splayed towards the driveway.
  for(const k of [-1,1]){
   for(let j=0;j<l;j++){
    const v=k*(l+j),b=h+Math.floor(j*(k>0?.25:.75));
    d(1-w,b,v-1,w-1,b+2,v+1,63);
    const u=k*(w+j),t=h+Math.floor(j*(k>0?.65:-.5));
    d(u-1,t,1-l,u+1,t+2,l-1,63);
   }
  }
  if(books){
   for(let j=0;j<5;j++){
    const u=-17+j*5,H=h+[2,-1,3,1,-3][j],m=[35,38,33,40,60][j];
    d(u,1,-11,u+5,H,9,m);
    d(u+1,H,-10,u+4,H+1,8,57);
    for(const t of [7,18])d(u+1,t,9,u+4,t+1,10,55);
   }
  }else{
   for(let j=0;j<3;j++){
    const b=1+8*j,m=[60,39,46][j];
    d(-18,b,-12,6,b+7,11,m);d(-17,b+7,-11,5,b+8,10,m);
    d(-18,b+2,11,6,b+3,12,39);
   }
   // An enamel jug peeks through folded linen.
   for(const [b,t,r,m] of [[1,22,7,35],[22,26,6,35],[26,33,4,35],[33,35,5,39]])
    cylinder(d,14,b,-2,r,t-b,m,8);
   d(19,13,-3,23,15,-1,35);d(21,15,-3,23,24,-1,35);d(19,24,-3,23,26,-1,35);
  }
 }else{
  d(-2,h,-l,2,h+1,l,46);d(-w,h,-l,w,h+1,l,63);
  for(const v of [-l-1,l])d(-2,h-6,v,2,h+1,v+1,46);
 }
 // Paper inventory label, red room code and paired this-way-up arrows.
 d(-w+3,7,l,w-3,19,l+1,57);
 letters(d,open?(books?'BOOKS':'LINEN'):'STUDY',0,10,l+1,1,37,1,1);
 d(2-w,7,l+1,4-w,19,l+2,38);
 for(const u of [w-12,w-6]){
  d(u,21,l,u+1,26,l+1,40);
  d(u-1,25,l,u+2,26,l+1,40);d(u,26,l,u+1,27,l+1,40);
 }
 place(s,d,'Moving day • '+(open?'open':'taped')+' cardboard box of '+(books?'books':'linen'),books?6.5:3.8);
}

// Measure from the actual doorways, including the offset ranch walk.
// Leave a break in the lamps at each paved link across to a garage.
function frontage(s,{id,x,z,side,walkX}){
 const out=side===2?-1:1;
 const front=v=>z+out*v;
 const house=s.frames.some(f=>f.x===x&&f.z===z);
 function pair(c,w,v,y,glaze){
  for(const k of [-1,1])planter(s,x+c+k*w,y,front(v),id*2+(k>0?1:0),id%2===1,glaze);
 }
 function lights(c,w,stations,y=.15){
  for(const v of stations)for(const k of [-1,1])solar(s,x+c+k*w,y,front(v),id%2===1);
 }
 if(id===1){
  // East shoulder beyond the granite apron. Keep the bin gates, both
  // garage bays and the full width of the darker, flared return free.
  handTruck(s,x+14.05,front(5.3),side);
  carton(s,x+14.925,.15,front(5.15),side,true,false);
  carton(s,x+14.3,.15,front(6.1),side,false,true);
  carton(s,x+14.3,.5125,front(6.1),side,true,true);
  scooter(s,x-4.9,front(12.55),side,62,true);
  pair(0,1.825,7.5,.15,33);
  lights(0,1.3125,[10.65,11.975]);
  if(house){
   welcome(s,x,.6125,front(5.6),side,63);
   flag(s,x+1.75,2.05,front(6.8875),side,0);
  }
 }else if(id===2){
  // The raised bay is east of the stoop. The listed western drive
  // serves the parked sedan, so neither is a place to leave a scooter.
  scooter(s,x+1.95,front(12.55),2,23,false);
  pair(.6,1.775,7.4,.15,35);
  lights(walkX-x,1.325,[10.975,12.025]);
  if(house)welcome(s,walkX,.3375,front(6.1375),side,60);
 }else if(id===3){
  wagon(s,x-5,front(14.5),side);
  pair(-.15,1.55,7.05,.15,28);
  lights(-.15,1.25,[8.05,11.5,13.55]);
  if(house)welcome(s,x-.15,.3125,front(5.8),side,46);
 }else if(id===4){
  const turf=house?.175:.15;
  pair(2.475,1.025,8.2625,house?.3:turf,13);
  lights(2.5,1.225,[11.1,12.8,13.975],turf);
  if(house){
   welcome(s,x+2.5,.325,front(6.775),side,48,true);
   flag(s,x+1.1,1.625,front(8.125),side,1.35);
  }
 }else if(id===5){
  // The public walk reaches almost to the Cape. Use the two gate
  // posts as solar lamp plinths and set the pots in the fence returns.
  pair(0,1.675,6.325,.15,35);
  lights(0,2.1,[6.125],1.35);
  welcome(s,x-.05,.525,front(4.8375),side,48,true);
  flag(s,x+1.65,2.125,front(5.8375),side,2.25);
 }else if(id===6){
  // The Craftsman steps already project into the circular sidewalk.
  // Keep everything up on the deck, inside the two fieldstone piers.
  pair(.225,1.1875,6.425,.6,33);
  lights(.2,1.3375,[6.825],.6);
  welcome(s,x+.45,.625,front(4.8625),side,46,true);
 }
}

export function drivewayLife(s,lots){
 for(const lot of lots)frontage(s,lot);
 // The two houses on the circle are built separately from terrain.lots.
 for(const f of s.frames){
  if(f.name==='Sweet Hollow · Cape Cod')frontage(s,{id:5,x:f.x,z:f.z,side:0});
  if(f.name==='Sweet Hollow Craftsman')frontage(s,{id:6,x:f.x,z:f.z,side:2});
 }
}
