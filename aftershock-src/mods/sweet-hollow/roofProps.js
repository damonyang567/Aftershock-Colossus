// Install after the houses, outside map.js's cached scenery pass. All the
// roof hardware belongs to the frame carrying it, including the two wings.
import {pen,stock,gauges,cylinder} from '../../solid/kit.js';
import {cell,S,merge,properties,subtract} from '../../solid/runs.js';
import {cistern} from '../../solid/reservoir.js';
import {pitchedRoof} from './pitchedRoof.js';

// Positions in metres, shop drawings in 12.5 mm cells. The pressings have
// a contact envelope thick enough to cut, but only weigh their sheet gauge.
function drawing(s,f,seat,bay,x,y,z,side=0){
 const p=pen(x,y,z,side);
 function d(l,b,k,r,t,h,m,gauge){
  const a=p(l*S,b*S,k*S,r*S,t*S,h*S,m);
  if(gauge!=null)a[8]=gauge;
  if(m===55)a[10]=6; // polished brass
  return a;
 }
 d.send=(tag,pitch=0,kind='trim')=>{
  const runs=merge(stock(gauges(p.take(),'fixture')));
  const n=s.add(kind,runs,f,seat,{bay,tag});
  // Surface nets follow the *remaining* hollow stock after a hit.
  if(pitch){n.surface=pitch*S;n.stock=true;n.blend=true;}
  return n;
 };
 return d;
}

// Scan-convert the pierced sheet in elevation. Each plume, the comb and
// even the gap between the legs survive as actual edges in the lattice.
function sheet(d,outline,near,far,m){
 const ys=outline.map(p=>p[1]);
 for(let y=Math.min(...ys);y<Math.max(...ys);y++){
  const cuts=[];
  let [u,v]=outline[outline.length-1];
  for(const [x,h] of outline){
   if((h>y)!==(v>y))cuts.push(Math.round(u+(x-u)*(y+.5-v)/(h-v)));
   u=x;v=h;
  }
  cuts.sort((a,b)=>a-b);
  for(let j=0;j<cuts.length;j+=2)if(cuts[j]<cuts[j+1])d(cuts[j],y,near,cuts[j+1],y+1,far,m);
 }
}

function rooster(d){
 // A pair of raised cheeks over the spun sheet, with the wing echoed on
 // both faces so the vane also reads from the rear garden.
 sheet(d,[[-15,72],[-16,77],[-13,79],[-9,76],[-4,77],[1,80],[4,86],
  [6,91],[10,94],[15,94],[18,91],[24,89],[18,87],[17,83],[15,81],
  [16,75],[14,69],[10,65],[5,63],[-2,63],[-9,66]],-1,1,55);
 sheet(d,[[5,91],[4,97],[8,95],[10,100],[13,96],[17,99],[18,94],[16,92]],-1,1,24);
 sheet(d,[[14,87],[19,86],[20,82],[18,79],[15,81]],-1,1,24);
 // Three recurved sickles, with daylight between their tips.
 sheet(d,[[-8,75],[-14,85],[-20,89],[-26,89],[-32,86],[-36,80],[-34,80],[-31,82],
  [-26,83],[-20,81],[-14,74]],-1,1,55);
 sheet(d,[[-11,74],[-22,80],[-28,79],[-33,75],[-36,68],[-35,63],
  [-31,71],[-26,74],[-21,74],[-13,69]],-1,1,55);
 sheet(d,[[-12,71],[-21,72],[-27,69],[-30,63],[-29,57],[-25,64],[-20,66],[-11,66]],-1,1,55);
 for(const k of [-2,1]){
  sheet(d,[[-14,75],[-5,75],[3,77],[8,75],[7,71],[2,68],[-5,68],[-10,71]],k,k+1,24);
  d(13,89,k,15,91,k+1,29);
  const v=k<0?-3:2;
  sheet(d,[[-9,74],[2,75],[5,73],[0,71],[-5,71]],v,v+1,55);
 }
 for(const x of [-6,4]){
  d(x,56,-1,x+2,66,1,55);
  d(x-2,55,-1,x+6,57,1,55);
 }
 // The arrow sits on its own bearing, above the stationary compass.
 d(-51,53,-1,44,56,1,55);
 sheet(d,[[40,47],[56,54],[40,62],[40,60],[43,55],[40,49]],-1,1,55);
 for(const x of [-54,-46])sheet(d,[[x,47],[x+6,47],[x+12,54],[x+6,62],[x,62],[x+5,54]],-1,1,55);
}

function vane(s,f,x,y,z,turn){
 const d=drawing(s,f,2,turn?0:1,x,y,z);
 // True compass bearings. In Sweet Hollow north is -Z. The uprights
 // of each letter bear on the rod, even after the cap has been cut.
 const glyphs={
  N:[[0,0,2,12],[7,0,9,12],[2,7,4,10],[3,4,6,8],[5,2,7,5]],
  S:[[0,0,9,2],[7,2,9,6],[0,5,7,7],[0,7,2,10],[0,10,9,12]],
  E:[[0,0,2,12],[2,0,9,2],[2,5,7,7],[2,10,9,12]],
  W:[[0,3,2,12],[2,0,4,4],[4,3,6,8],[6,0,8,4],[8,3,10,12]]
 };
 d(-6,0,-6,6,2,6,24);
 d(-4,2,-4,4,6,4,55);
 d(-2,6,-2,2,53,2,29);
 for(const [b,t,r] of [[6,9,4],[9,12,6],[12,18,8],[18,21,6],[21,24,4],[39,42,3],[42,48,5],[48,51,3]])
  cylinder(d,0,b,0,r,t-b,55,6);
 d(-33,25,-1,33,27,1,55);
 d(-1,25,-33,1,27,33,55);
 for(const [c,u] of [['N',-27],['S',27],['E',27],['W',-27]]){
  for(const [a,b,A,B] of glyphs[c]){
   if(c==='E'||c==='W')d(u-4+a,b+27,-1,u-4+A,B+27,1,55);
   else d(-1,b+27,u+4-A,1,B+27,u+4-a,55);
  }
 }
 rooster(turn?(a,b,k,A,B,K,m)=>d(-A,b,-K,-a,B,-k,m):d);
 d.send('Brass rooster weathervane');
}

// Saddle, rubber flashing and opposed hold-downs. Stay inside the narrow
// flat of each ridge, clear of both the stepped stock and the fitted tiles.
function saddle(d){
 d(-14,0,-5,14,2,5,37);
 d(-14,2,-5,14,4,5,36);
 for(const i of [-12,9])d(i,4,-2,i+3,6,2,11);
 d(-5,4,-4,5,9,4,11);
}

function yagi(d,high){
 const top=high?117:91;
 saddle(d);
 d(-2,9,-2,2,top,2,36);
 d(-3,top-8,-3,3,top,3,11);
 // A west-pointing boom. Decreasing director spans, an insulated folded
 // dipole and a second vertical tier of reflectors behind the feed.
 d(-83,top,-2,58,top+4,2,54);
 for(let i=0;i<(high?8:6);i++){
  const x=-81+i*(high?12:16),r=21+i*2;
  d(x-1,top+4,-r,x+1,top+6,r,54);
  d(x-2,top+4,-3,x+2,top+7,3,11);
  for(const z of [-r-1,r])d(x-1,top+4,z,x+1,top+6,z+1,56);
 }
 d(17,top+4,-4,30,top+9,4,56);
 for(const x of [19,27])d(x-1,top+6,-40,x+1,top+8,40,54);
 for(const v of [-40,38])d(20,top+6,v,26,top+8,v+2,54);
 d(49,top-16,-2,52,top+20,2,11);
 for(const a of [-16,2,18])d(49,top+a,-51,52,top+a+2,51,54);
 // Coax clips, balun and a drip loop below the folded element.
 d(20,top-5,-4,28,top,4,29);
 d(23,top-14,2,25,top-5,4,37);
 d(3,top-14,2,23,top-12,4,37);
 d(2,6,2,4,top-12,4,37);
 for(const h of [12,top-20])d(-3,h,-3,5,h+3,5,11);
 d.send('Rooftop Yagi TV antenna');
}

function dish(d,face){
 saddle(d);
 d(-2,9,-2,2,57,2,36);
 d(-5,52,-3,5,64,13,11);
 for(const x of [-7,5])d(x,55,2,x+2,61,8,54);
 // The pressed reflector is a shallow paraboloid canted south and up.
 // Two-cell chords and a half-cell bias keep neighbouring samples joined
 // across the rolled lip. The 6.5-cell sag puts the focus at the feed.
 for(let y=-34;y<34;y+=2)for(let x=-32;x<32;x+=2){
  const q=((x+1)/32)**2+((y+1)/34)**2;
  if(q>1)continue;
  const z=12+2*Math.round((6.5*q-.13*(y+1)+.5)/2),lip=q>.85;
  d(x,60+y,z,x+2,62+y,z+(lip?6:4),lip?36:face);
 }
 // Offset feed arm clears the bottom edge of the bowl. The dark boot
 // and porcelain radome point back towards the optical centre.
 d(-2,16,2,2,20,44,54);
 for(let i=0;i<10;i++)d(-2,16+2*i,44+2*i,2,22+2*i,46+2*i,54);
 d(-4,38,57,4,46,65,29);
 d(-5,42,51,5,52,60,54);
 d(-6,41,48,6,53,51,34);
 d(-4,9,-4,0,47,-2,37);
 d.send('Offset satellite dish and feed',2);
}

// The existing houses have different clay liners. Seat each pot on its
// own rim. The Tudor's liners are already round and open at the top.
function flue(d,id){
 const tudor=id===3,cowl=id===2||tudor;
 const r=id===1?14:12,neck=r-3,bore=neck-4,h=tudor?4:id===1?17:12;
 if(!tudor){
  // A stepped brick plinth surrounds the soot-black throat. Leave room
  // under the first course for the Colonial's projecting char insert.
  const b=id===1?1:0;
  if(b)for(const k of [-r,11])d(-r,0,k,r,1,k+3,26,1);
  for(const k of [-r,bore]){
   d(-r,b,k,r,4,k<0?-bore:r,7,.82);
   d(k,b,-bore,k<0?-bore:r,4,bore,26,.82);
  }
  d(-bore,b,-bore,bore,b+2,bore,19,1);
 }
 const clay=(...a)=>d(...a,.72);
 const ring=(bottom,top,radius,m,hole=bore)=>cylinder(clay,0,bottom,0,radius,top-bottom,m,radius,hole);
 const foot=tudor?0:4;
 ring(foot,foot+3,r,26);
 ring(foot+3,h,neck,13);
 ring(h,h+3,r-1,tudor?26:7);
 // The blackened inner lip on the uncapped stacks has a through bore.
 if(!cowl)ring(h+3,h+5,neck,19);
 if(cowl){
  // Four open smoke ports under a weather cap, with real daylight
  // through the cage and a projecting drip lip around the top.
  const bar=tudor?13:29;
  for(const i of [-9,6])for(const j of [-6,3])d(i,h+3,j,i+3,h+12,j+3,bar,tudor?.8:.13);
  ring(h+12,h+14,r+1,tudor?26:29,0);
  ring(h+14,h+16,r-2,tudor?13:36,0);
  if(!tudor)d(-3,h+16,-3,3,h+18,3,24,.11);
 }
 d.send(cowl?'Vented chimney flue pot':'Rolled brick chimney flue pot',2);
}

// Turn a local pair of rectangles into a fitted strip. pitchedRoof uses
// slateProfile, so only intact courses can share a smooth face. Keep the
// unbent lengths as single spans, including the long drops to the lawn.
function profiles(s,f,x,y,z,side){
 const {band,send}=pitchedRoof({s,f},y);
 const X=x-cell(f.x)*S,Z=z-cell(f.z)*S;
 function edge([a,b,A,B]){
  if(side===1)return [X+b*S,Z-A*S,X+B*S,Z-a*S];
  if(side===2)return [X-A*S,Z-B*S,X-a*S,Z-b*S];
  if(side===3)return [X-B*S,Z+a*S,X-b*S,Z+A*S];
  return [X+a*S,Z+b*S,X+A*S,Z+B*S];
 }
 function strip(b,t,foot,head,m,gauge,step=1){
  // Flat spans need one run. On broad fittings two cells of rise
  // per course still leave a full contact face under the next course.
  const n=foot.some((v,i)=>v!==head[i])?Math.ceil((t-b)/step):1;
  band(b*S,t*S,n,edge(foot),edge(head),m,gauge);
 }
 strip.flat=(b,t,rect,m,gauge)=>strip(b,t,rect,rect,m,gauge);
 strip.send=send;
 return strip;
}

// The paired vents fit between the Tudor studs or flank the Colonial
// chimney. Separate pitched blades throw shadows on a recessed screen.
function vent(s,f,x,y,z,side){
 const oak=side===2,w=oak?21:34,h=oak?76:68,trim=oak?40:41;
 const p=profiles(s,f,x,y,z,side);
 const half=j=>oak?Math.min(w,7+h-j):Math.min(w,19+j,19+h-j);
 const cuts=oak?[0,5,h-14,h-5,h]:[0,5,15,h-15,h-5,h];
 for(let i=1;i<cuts.length;i++){
  const b=cuts[i-1],t=cuts[i],l=half(b),r=half(t);
  if(!b||t===h)p(b,t,[-l,0,l,10],[-r,0,r,10],trim,.42);
  else{
   p(b,t,[-l,0,5-l,10],[-r,0,5-r,10],trim,.42,2);
   p(b,t,[l-5,0,l,10],[r-5,0,r,10],trim,.42,2);
   p(b,t,[5-l,0,l-5,2],[5-r,0,r-5,2],29,.017,2);
  }
  p(b,t,[2-l,10,4-l,12],[2-r,10,4-r,12],oak?8:41,.75);
  p(b,t,[l-4,10,l-2,12],[r-4,10,r-2,12],oak?8:41,.75);
 }
 if(oak)p.flat(-3,0,[-w-2,0,w+2,13],8,.78);
 for(let j=6;j+5<=h-5;j+=8){
  const u=Math.min(half(j),half(j+5))-5;
  p(j,j+5,[-u,7,u,10],[-u,2,u,5],oak?8:41,.56,2);
 }
 p.send('trim',2,0,'Attic louver vent • mitered casing and insect screen');
}

function barrel(s,x,grade,z,side,level){
 const d=drawing(s,null,0,-1,x,grade,z,side);
 // Two cedar skids lift the outlet off the sod. The drum has an actual
 // bottom and an empty interior, with a rolled seam at each shoulder.
 for(const u of [-18,10])d(u,0,-19,u+8,8,19,8,1);
 cylinder(d,0,8,0,26,4,24,16);
 // The hoops replace the sheet at their height. All courses share the
 // same inner chords. Round the outer edge outwards so adjacent chords
 // share at least three cells, wider than the surface sampling grid.
 const chords=[[-16,-13,16],[-13,-10,18],[-10,-6,20],[-6,6,22],[6,10,20],[10,13,18],[13,16,16]];
 for(const [b,t,r,m] of [[12,16,28,55],[16,38,26,24],[38,42,28,55],[42,69,26,24],[69,73,28,55]]){
  const corner=Math.ceil(r*Math.SQRT1_2);
  for(const k of [-1,1]){
   for(const [a,A,w] of chords){
    const edge=Math.ceil(Math.sqrt(r*r-((a+A)/2)**2));
    const l=k<0?-edge:w,h=k<0?-w:edge;
    d(a,b,l,A,t,h,m);d(l,b,a,h,t,A,m);
   }
   for(const j of [-1,1])d(k<0?-corner:16,b,j<0?-corner:16,k<0?-16:corner,t,j<0?-16:corner,m);
  }
 }
 cylinder(d,0,73,0,27,3,24,18,12);
 // Lift-out debris grate over the inlet. The open slots look down to the
 // simulated water surface, with no solid disc at the waterline.
 // Offset the bars to catch two surface samples in all four orientations.
 for(const i of [-9,-2,4,10])d(i-2,79,-14,i+2,82,14,29);
 d(-14,76,-15,14,79,-12,55);
 d(-14,76,12,14,79,15,55);
 // A brass hose bibb with a red cross handle and a downturned nozzle.
 d(-5,17,26,5,25,29,55);
 d(-2,19,29,2,23,39,55);
 d(-2,14,35,2,19,39,55);
 d(-3,12,34,3,14,40,55);
 d(-2,23,32,2,30,36,29);
 d(-6,30,32,6,33,36,32);
 d(-2,30,29,2,33,39,32);
 const n=d.send('Copper rain barrel • brass bibb',2.125,'tank');
 cistern(n,x,grade+12*S,z,22*S,level*S);
}

// Local +Z follows the wall normal. Heights and offsets are measured at
// the underside of the existing gutter, including the deep ranch soffit.
function rain(s,f,seat,bay,x,z,side,lip,height,grade,level){
 const p=profiles(s,f,x,grade,z,side);
 const top=cell(height-grade),bend=top-16,pipe=16,heel=bend-Math.min(30,lip-pipe);
 const tube=(v,r=4)=>[-r,v-r,r,v+r];
 // A folded hopper widens outwards only, clear of the fascia behind
 // the gutter. The rolled brass edge overhangs the tapered copper pan.
 p.flat(top-3,top,[-10,lip-5,10,lip+7],24,.06);
 p.flat(top-5,top-3,[-12,lip-5,12,lip+9],55,.08);
 p(bend+2,top-5,tube(lip),[-10,lip-5,10,lip+7],24,.052,2);
 p.flat(bend,bend+2,tube(lip,5),30,.08);
 p(heel,bend,tube(pipe),tube(lip),24,.062,2);
 // The collars replace sections of pipe. Stays terminate on the
 // wall face and the end of the shoe is free above the inlet grate.
 let low=114;
 for(const j of [132,Math.round((heel+115)/2),heel-13]){
  p.flat(low,j,tube(pipe),24,.042);
  p.flat(j,j+3,tube(pipe,5),55,.078);
  p.flat(j,j+3,[-2,0,2,pipe-5],29,.065);
  low=j+3;
 }
 p.flat(low,heel,tube(pipe),24,.042);
 p(90,114,tube(40),tube(pipe),24,.06,2);
 p.flat(86,90,tube(40,5),55,.078);
 p.flat(85,86,tube(40,3),29,.08);
 p.send('trim',seat,bay,'Copper downspout and leader head');
 const dx=[0,1,0,-1][side],dz=[1,0,-1,0][side];
 barrel(s,x+.5*dx,grade,z+.5*dz,side,level);
}

// One roof window on either side of the ranch ridge. The six courses
// between the sill and head are exactly 16 cells deep and rise four each.
// Cut the ceiling as well as the slate before Builder computes reactions.
function skylight(s,f,x,z,side){
 const roof=f.nodes.find(n=>n.bay===2&&n.tag===(side?'North hip':'Slate hip'));
 const lid=f.nodes.find(n=>n.bay===2&&n.tag==='Truss and plaster ceiling');
 if(!roof||!lid)return;
 const u=cell(x),v=cell(z),y=lid.bounds[1];
 const well=[u-84,y,v-48,u+84,roof.bounds[4],v+48];
 for(const n of [lid,roof]){
  const runs=[],cut=[];
  for(const a of n.peek())subtract(a.slice(),well,runs,cut);
  n.runs=runs;n.data=properties(runs);n.bounds=n.data.bounds;
  s.stock.add(n);
 }
 const d=drawing(s,f,lid.seat,lid.bay,x,y*S,z,side);
 // White reveal, folded zinc curb and stepped copper flashing. Each
 // apron sits on its own uncut tile course.
 function frame(w,h,b,t,r,m,gauge){
  for(const k of [-w,w-r])d(k,b,-h,k+r,t,h,m,gauge);
  for(const k of [-h,h-r])d(r-w,b,k,w-r,t,k+r,m,gauge);
 }
 frame(84,48,0,82,5,41,.36);
 for(let i=0;i<6;i++){
  const a=32-i*16,b=56+i*4;
  for(const k of [-86,84]){
   d(k,b,a,k+2,82,a+16,36,.043);
   const l=k<0?-92:86;
   d(l,b,a,l+6,b+1,a+16,24,.07);
  }
 }
 d(-86,52,48,86,82,50,36,.043);
 d(-86,52,50,86,53,62,24,.07);
 d(-86,80,-50,86,82,-48,36,.043);
 d(-86,80,-60,86,81,-50,24,.07);
 // A rubber rebate under each pane, a raised seam over the centre
 // mullion and a narrow aluminium drip on the outside of the seal.
 frame(88,52,82,85,10,11,.08);
 frame(86,50,85,87,8,37,.28);
 frame(87,51,87,89,6,54,.08);
 d(-3,82,-43,3,87,43,11,.12);
 d(-4,87,-45,4,89,45,54,.08);
 d.send('Skylight • stepped copper flashing and lined well');
 // Separate panes let a shot open one side without breaking its twin.
 for(const l of [-78,3]){
  d(l,85,-42,l+75,87,42,47);
  d.send('Skylight • tinted safety glass',0,'glass');
 }
}

// Air-source condensers on the modern house's level membrane. Keep each
// machine, its rubber feet and the line set on the actual carrying slab.
function condenser(s,slab,x,z){
 const d=drawing(s,slab.frame,slab.seat,slab.bay,x,slab.bounds[4]*S,z,2);
 for(const u of [-36,28]){
  for(const v of [-32,22])d(u,0,v,u+8,4,v+10,37,.7);
  d(u,4,-36,u+8,8,36,11,.14);
 }
 d(-43,8,-37,43,11,37,11,.038);
 // Folded corner rails enclose a hollow coil. The silver louvers are
 // spaced off the darker fins and stop at the removable service panel.
 for(const u of [-41,36])for(const v of [-35,30])d(u,11,v,u+5,66,v+5,54);
 for(const u of [-40,38])d(u,11,-30,u+2,66,30,11,.18);
 d(-36,11,-34,36,66,-32,29,.13);
 for(let u=-32;u<=32;u+=8)d(u-1,13,-35,u+1,64,-34,11);
 d(-36,11,32,15,66,34,29,.13);
 for(let y=15;y<64;y+=6){
  for(const u of [-42,40])d(u,y,-30,u+2,y+2,30,36);
  d(-36,y,34,15,y+2,36,54);
 }
 d(15,11,31,36,66,35,36);
 d(17,15,35,34,61,36,54);
 d(19,47,36,32,55,37,23);
 d(20,49,37,31,51,38,56);
 d(29,26,36,32,35,38,11);
 // Four swept paddles in the open fan throat. A cross brace carries
 // the motor from below, with daylight between the rods of the guard.
 d(-38,50,-2,38,53,2,11);
 cylinder(d,0,53,0,7,9,29,8);
 d(-2,62,-2,2,64,2,55);
 for(const k of [-1,1]){
  d(-5,56,k<0?-24:5,5,58,k<0?-5:24,36);
  d(k<0?-24:5,56,-5,k<0?-5:24,58,5,36);
  d(k<0?-10:5,56,k<0?-21:10,k<0?-5:10,58,k<0?-10:21,36);
  d(k<0?-21:10,56,k<0?5:-10,k<0?-10:21,58,k<0?10:-5,36);
 }
 // The cover and rolled fan lip share chords. No hidden solid lid
 // behind the grille, even after the motor has left the cabinet.
 for(const k of [-1,1]){
  for(const [a,b,w,r] of [[0,6,27,32],[6,12,26,31],[12,18,23,29],[18,24,18,25],[24,28,10,20],[28,32,0,13]]){
   const v=k<0?-b:a,V=k<0?-a:b;
   d(-43,66,v,-w,69,V,54);d(w,66,v,43,69,V,54);
   d(-r,69,v,-w,71,V,11);d(w,69,v,r,71,V,11);
  }
  const end=k<0?-37:32;
  d(-43,66,end,43,69,end+5,54);
  for(const u of [-39,36])d(u,69,end+1,u+3,70,end+4,11);
 }
 for(let i=-4;i<=4;i++){
  const v=i*6,w=Math.round(Math.sqrt(28*28-v*v))+3;
  d(-w,71,v-1,w,72,v+1,36);
 }
 for(const u of [-10,9])d(u,72,-25,u+1,73,25,11);
 // A paired copper liquid line and insulated return turn down through
 // separate ferrules in the weather boot behind the service corner.
 d(12,0,-57,34,3,-43,37,.38);
 for(const u of [18,28]){
  const m=u===18?24:37,r=u===18?1:2;
  d(u-3,3,-53,u+3,6,-47,36);
  d(u-r,6,-50-r,u+r,24,-50+r,m,.23);
  d(u-r,24,-50-r,u+r,24+2*r,-34,m,.23);
 }
 d.send('Rooftop AC condenser • open fan and copper line set',0,'prop');
}

// The four house drawings use world axes, including the two north-facing
// lots. Snap the lot origin once, just as the house builders do. On a
// partial court never leave a rooftop assembly suspended over a bare lot.
export function roofProps(s,lots){
 const frame=(x,z)=>s.frames.find(f=>cell(f.x)===cell(x)&&cell(f.z)===cell(z));
 for(const lot of lots){
  const x=cell(lot.x)*S,z=cell(lot.z)*S,f=frame(x,z);
  if(!f)continue;
  switch(lot.id){
   case 1:{
    vane(s,f,x,9.7625,z,false);
    const garage=frame(x+10.2,z);
    if(garage)dish(drawing(s,garage,1,1,x+11.65,4.9625,z),34);
    for(const sign of [-1,1]){
     vent(s,f,x-6.8,7.325,z+sign*1.675,3);
     flue(drawing(s,f,2,0,x-7.125,10.675,z+sign*.3),1);
    }
    rain(s,f,2,0,x-5.875,z-5,2,35,6.775,.15,52);
    break;
   }
   case 2:{
    yagi(drawing(s,f,2,1,x+5.1,7.5125,z),true);
    const wing=frame(x-5.3,z-.3);
    if(wing){
     for(const off of [2.125,2.5875])flue(drawing(s,wing,1,0,x-9.9125,6.975,z+off),2);
     rain(s,wing,2,0,x-8.525,z+4.8,0,41,4.3375,.15,43);
    }
    break;
   }
   case 3:
    vane(s,f,x-6.6,11.325,z-4.875,true);
    for(const sign of [-1,1])vent(s,f,x-6.6+sign*.4,8.275,z-6.35,2);
    for(const off of [-.4375,0,.4375])flue(drawing(s,f,1,0,x-10.15,12.025,z-2.7+off),3);
    rain(s,f,2,2,x-9.75,z-5.4,3,32,6.575,.15,48);
    break;
   case 4:
    for(const side of [0,2])skylight(s,f,x-.75,z+(side?-4.7:4.7),side);
    yagi(drawing(s,f,1,2,x-3.75,5.0375,z),false);
    dish(drawing(s,f,1,2,x+3.675,5.0375,z),54);
    for(const off of [-4.025,-3.275])flue(drawing(s,f,1,2,x-2.9125,5.725,z+off),4);
    rain(s,f,1,5,x+11.5,z-5.15,1,83,3.025,.175,55);
    break;
  }
 }
 const slab=s.nodes.find(n=>n.tag==='Suite • flat slate membrane roof');
 if(slab)for(const u of [2.5,4.25])condenser(s,slab,slab.bounds[0]*S+u,slab.bounds[5]*S-1.55);
}
