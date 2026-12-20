import {mass} from './runs.js';
import {works} from './coach.js';

// Van stock has three finishes per registration. The other profile-29
// keys already belong to the aircraft (0) and rail equipment (26+).
// Keep passenger registrations, patrol identity and lamp wiring stable.
export function vanPress(s,x,z,side){
 const draw=works(x,0,z,side),frames=s.vanForms||(s.vanForms=[]);
 const slot=frames.length/4;
 if(slot>=8)return draw;
 frames.push(x,z,...[[1,0],[0,-1],[-1,0],[0,1]][side]);
 const panel=(l,b,k,h,t,f,m,area)=>{
  const a=draw(l,b,k,h,t,f,m,area);
  if(a&&m!==47&&m!==46&&m!==8&&m!==17){
   const type=a[9]?1:l>=1.04?9:17;
   a[10]=2048+29+(type+slot)*32;
  }
  return a;
 };
 return Object.assign(panel,draw);
}

// Fleet disc wheels. Spend the fine rows at the tread shoulders and
// the bead. The flat part of the sidewall can span several courses.
export function discWheel(d,x,z,index){
 const tyres=[],steel=[],k=Math.sign(z);
 d.bundle(index+1);
 function section(u,b,v,t,l,h,m){
  const a=z+k*l,c=z+k*h;
  const p=d(x+u,b,Math.min(a,c),x+v,t,Math.max(a,c),m);
  (m===37?tyres:steel).push(p);
 }
 const r=.446,bead=.259;
 const bands=[0,.0125,.025,.05,.075,.125,.15,.1875,.2,.2125,.225,.25,.3125,.375,.446];
 for(let j=1;j<bands.length;j++){
  const low=bands[j-1],high=bands[j],y=r-(low+high)*.5;
  const w=Math.sqrt(r*r-y*y),h=Math.sqrt(Math.max(0,bead*bead-y*y));
  const shoulder=low<.0125?.104:low<.05?.125:.135;
  for(const upper of [false,true]){
   const b=upper?2*r-high:low,t=upper?2*r-low:high;
   // Only the loaded bottom course is flat. Its tread rectangle is
   // also the physical contact used by cuts, probes and the mirror.
   if(!upper&&low===0)section(-.089,b,.089,t,-.116,.116,37);
   else if(!h)section(-w,b,w,t,-shoulder,shoulder,37);
   else{
    section(-w,b,-h,t,-shoulder,shoulder,37);
    section(h,b,w,t,-shoulder,shoulder,37);
    // The rolled lip stands proud of the recessed steel dish.
    const inner=Math.sqrt(Math.max(0,.231*.231-y*y));
    section(-h,b,-inner,t,-.054,.128,54);
    section(inner,b,h,t,-.054,.128,54);
    if(inner)section(-inner,b,inner,t,-.028,.089,36);
   }
  }
 }
 // Vents and wheel nuts are in the turned dish finish. The old
 // duplicate square covers enclosed every hole and consumed 64 spans.
 // Oil cap on the driven rear axle. The front bearing cap is shallower.
 section(-.074,r-.05,.074,r+.05,.089,.128,54);
 section(-.05,r-.074,.05,r+.074,.089,.128,54);
 section(-.045,r-.045,.045,r+.045,.128,x<0?.154:.141,11);
 section(-.068,r-.061,.068,r+.061,-.319,-.028,29);
 d.weigh(tyres,26.1);d.weigh(steel,33.75);
 d.bundle(0);
}

// Draw cuttable folds, gaskets and fittings from the weight of a stock
// blank. Measure that blank on the same lattice as the truck, including
// the half-cell offsets of rotated vehicles. Only the formed parts ship.
export function pressShop(d,x,z,side){
 const blank=works(x,0,z,side);
 let kg=0;const parts=[];
 const form=(...args)=>{
  const a=d(...args);parts.push(a);return a;
 };
 form.sheet=(...args)=>{kg+=mass(blank(...args));};
 form.finish=()=>{
  let used=0;for(const a of parts)used+=mass(a);
  for(const a of parts)a[8]*=kg/used;
  parts.length=0;kg=0;
 };
 return form;
}

// The original rail stock also supplies the two cast axles, drive
// line and suspension. All are real parts carried by the same chassis.
// The spindle reaches 565 mm from the centreline, touching each knuckle.
export function truckFrame(draw,x,z,side){
 const f=pressShop(draw,x,z,side);
 for(const k of [-1,1]){
  const d=flank(f,k),beam=k*.55;
  f.sheet(-3.13,.342,beam-.09,2.96,.781,beam+.09,11,335);
  // Folded longitudinal channels. Keep the original top seat and
  // outer flanges, and leave an undercut beside the web.
  d(-3.13,.342,.46,2.96,.38,.64,11,25);
  // A heavier web between the axle seats makes up for the mass
  // transferred to the ends. The outer gauge tapers toward the horns.
  d(-3.13,.38,.498,-1.25,.743,.602,11,279);
  d(-1.25,.38,.498,1.125,.743,.602,11,326);
  d(1.125,.38,.498,2.96,.743,.602,11,269);
  d(-3.13,.743,.46,2.96,.781,.64,11,97);
  for(const a of [-1.994,1.989]){
   // A spring pack bears against its saddle at the axle and rises
   // to the frame hangers on either side. The lower leaf is shorter.
   d(a-.523,.314,.499,a+.523,.342,.593,11,37);
   d(a-.331,.289,.506,a+.331,.314,.586,11,39);
   d(a-.091,.264,.481,a+.091,.289,.606,29,52);
   d(a-.079,.289,.606,a+.079,.506,.694,29,54);
  }
  d(-2.045,.389,.147,-1.942,.491,.498,29,84);
  // Outboard drop ends of the front axle and steering tie-rod.
  d(1.934,.25,.398,2.044,.302,.612,29,64);
  d(1.916,.232,.383,2.062,.261,.459,29,45);
  d(1.785,.275,.574,1.94,.3125,.66,11,34);
  // Chassis horns carry the low splash shield behind the bumper.
  d(2.692,.315,.416,3.0125,.486,.489,11,49);
  d(2.869,.367,.493,3.0125,.494,.754,37,9);
  d(2.899,.407,.754,3.0125,.511,.865,37,9);
 }
 f(1.934,.221,-.398,2.044,.274,.398,29,61);
 f(1.791,.278,-.574,1.831,.305,.574,11,42);
 // Rear axle with the differential housing and its inspection flange.
 f(-2.142,.285,-.147,-1.827,.559,.147,29,595);
 f(-2.111,.235,-.109,-1.873,.285,.109,29,39);
 f(-2.171,.328,-.188,-2.142,.511,.188,29,46);
 f(-1.827,.367,-.066,1.31,.481,.066,11,38);
 f(1.31,.327,-.185,1.984,.562,.185,29,57);
 // Pressed engine sump and its rolled leading edge. The cooling
 // aperture over it remains open behind the two mounting brackets.
 f(2.058,.339,-.317,2.822,.479,.317,29,35);
 f(2.133,.285,-.241,2.749,.339,.241,29,39);
 f(2.776,.357,-.447,2.919,.396,.447,11,26);
 f(2.919,.385,-.493,3.0125,.494,.493,11,23);
 f(2.981,.36,-.493,3.0125,.385,.493,37,9);
 f.finish();
}

// Mirror a fitting across the truck centreline, preserving ordered ends.
function flank(draw,k){
 return (a,b,l,c,e,h,m,g)=>draw(a,b,k>0?l:-h,c,e,k>0?h:-l,m,g);
}

export function cabDoor(draw,k,side){
 const d=flank(draw,k);
 // The door wraps around the front wheel. Its lower return and the
 // rubber liner follow the same lip, with daylight under the step.
 d(1.095,.975,.916,2.875,1.475,1.036,35,23.7);
 d(1.095,.644,.916,1.513,.975,1.036,35,21);
 d(2.475,.644,.916,2.875,.975,1.036,35,21);
 for(const rear of [-1,1]){
  const left=rear<0;
  for(const [y,t,reach] of [[.644,.744,.45],[.744,.825,.409],[.825,.9,.34],[.9,.95,.239],[.95,.975,.129]]){
   const u=1.99+rear*reach;
   d(left?1.512:u,y,.916,left?u:2.475,t,1.036,35,17);
   d(left?u-.05:u,y,1.036,left?u:u+.05,t,1.061,37);
  }
 }
 d(1.811,.975,1.036,2.169,1.013,1.061,37);
 d(1.125,.506,.781,1.499,.554,1.039,11);
 d(1.142,.637,1.068,1.471,.65,1.081,37);
 d(1.117,.29,.788,1.155,.555,1.022,37);
 // Flush door-edge seals, the pull cup and a metal lever.
 d(1.207,.681,1.036,1.226,1.475,1.05,56);
 d(2.693,.688,1.036,2.712,1.475,1.05,56);
 d(1.21,1.391,1.036,2.7,1.415,1.05,36);
 d(1.314,1.184,1.036,1.548,1.272,1.054,56);
 d(1.337,1.221,1.054,1.52,1.258,1.087,54);
 // A fixed quarter light and the drop glass meet a slim division bar.
 d(1.142,1.475,.901,1.312,2.305,.992,35);
 d(1.312,1.475,.936,2.756,1.525,.991,37);
 d(1.312,2.2625,.936,2.6375,2.3,.991,37);
 d(1.312,1.525,.936,1.35,2.2625,.991,37);
 d(2.385,1.525,.934,2.423,2.2625,.981,56);
 const mark=side%2?5:7;
 d(1.35,1.525,.942,2.385,2.2625,.967,47,16)[10]=mark;
 for(let j=0;j<4;j++){
  const y=1.5+j*.2;
  d(2.423,Math.max(1.525,y),.942,2.759-j*.05,Math.min(2.2625,y+.2),.967,47,16)[10]=mark;
 }
 // Two bracket arms stand clear of the door. The split mirror turns
 // its polished surface aft, with a small convex section at the foot.
 for(const y of [1.6125,2.0875]){
  d(2.5625,y-.025,.935,2.725,y+.047,1.024,56);
  d(2.608,y,1.024,2.667,y+.035,1.241,11);
 }
 d(2.608,1.636,1.209,2.66,2.1,1.249,11);
 d(2.549,1.665,1.133,2.672,2.08,1.293,56);
 d(2.563,1.643,1.15,2.657,2.101,1.275,56);
 d(2.531,1.812,1.15,2.549,2.056,1.276,54);
 d(2.531,1.689,1.15,2.549,1.785,1.276,36);
 d(2.672,1.756,1.147,2.685,1.788,1.286,23);
}

export function glazing(d,form){
 // Re-form the old screen blank as sixteen 50 mm courses. Each moves
 // back one lattice unit, so both the drawing and the pane share a
 // true 1-in-4 rake. The two posts are solid, independently cuttable.
 for(let j=0;j<23;j++){
  const x=2.861-.0071*j,y=1.54+j*.033;
  form.sheet(x,y,-.918,x+.049,y+.033,.918,47,9);
  for(const k of [-1,1])form.sheet(x-.067,y,k*.914-.059,x+.067,y+.033,k*.914+.059,35,14.34);
 }
 for(let j=0;j<16;j++){
  const x=2.875-j*.0125,y=1.5+j*.05;
  d.wind(form(x,y,-.8875,x+.05,y+.05,.8875,47,12.2),true);
  for(const k of [-1,1]){
   const f=flank(form,k);
   f(x-.116,y,.8875,x+.048,y+.05,.9875,35,14.34);
   f(x+.015,y,.8725,x+.058,y+.05,.9,37,4.2);
  }
 }
}

export function cabRoof(form){
 // A pressed roof rolls down to a narrow gutter and an overhanging
 // brow. Three centre identification lamps sit between the clearances.
 form(1.081,2.3,-.9875,2.747,2.372,.9875,35,23);
 form(1.122,2.372,-.949,2.698,2.433,.949,35,18);
 form(1.196,2.433,-.865,2.628,2.46,.865,35,14);
 form(2.747,2.3,-.903,2.816,2.348,.903,35);
 form(2.747,2.281,-.906,2.805,2.3,.906,56);
 for(const k of [-1,1]){
  const d=flank(form,k);
  d(1.11,2.306,.9875,2.676,2.335,1.008,36);
  d(1.202,2.448,.624,2.569,2.475,.666,35);
 }
 for(const z of [-.782,-.149,0,.149,.782]){
  form(2.636,2.375,z-.061,2.717,2.431,z+.061,56);
  form(2.717,2.386,z-.045,2.739,2.423,z+.045,23);
 }
}

function headlight(d){
 // Each lamp has a rubber mounting, a pressed reflector and deep-set
 // main and high beams. The fluted amber turn lens wraps the corner.
 d(3.0125,.763,.494,3.056,1.125,.93,56);
 d(3.056,.803,.521,3.072,1.099,.907,36);
 d(3.072,.881,.533,3.086,1.082,.894,11);
 d(3.072,.817,.537,3.091,.855,.894,23);
 for(const [z,r] of [[.639,.086],[.807,.069]]){
  for(const [low,high,w] of [[-1,-.62,.61],[-.62,.62,1],[.62,1,.61]]){
   d(3.086,.981+low*r,z-w*r,3.099,.981+high*r,z+w*r,54);
  }
  d(3.099,.981-r*.52,z-r*.74,3.112,.981+r*.52,z+r*.74,22);
  d(3.112,.957,z-.0375,3.124,1.006,z+.0375,50);
 }
 d(3.038,.836,.93,3.062,1.092,.969,23);
 d(2.965,.86,.969,3.038,1.074,.992,23);
 d(2.894,.89,.992,2.965,1.045,1.017,23);
}

export function fascia(form){
 // Three folded corners carry the bumper around to the arch, instead
 // of leaving a full-depth rectangular end panel below the glass.
 form(2.891,.581,-.875,3.0125,1.436,.875,35,27);
 form(2.749,1.436,-.9125,2.9375,1.5,.9125,35,27);
 form(2.9375,1.436,-.85,2.979,1.475,.85,35);
 form(2.935,1.471,-.8625,2.951,1.506,.8625,37);
 form(3.0125,1.369,-.859,3.026,1.411,.859,35);
 // Deep slatted radiator and polished leading edges. A single dark
 // core behind the slats stays in shadow even from the pavement.
 form(3.0125,.744,-.383,3.041,1.335,.383,56);
 form(3.0125,.806,-.434,3.041,1.286,.434,56);
 form(3.0125,.875,-.464,3.041,1.223,.464,56);
 for(let j=0;j<6;j++){
  const y=.781+j*.09,w=[.38,.426,.449,.449,.426,.398][j];
  form(3.041,y,-w,3.066,y+.049,w,29);
  form(3.066,y+.024,-w,3.079,y+.0365,w,36);
 }
 form(3.013,1.334,-.429,3.074,1.356,.429,54);
 form(3.079,1.109,-.083,3.096,1.184,.083,54);
 form(3.096,1.122,-.065,3.109,1.171,.065,35);
 form(3.109,1.14,-.051,3.124,1.153,.051,54);
 // Wrapped bumper with separate dark valance, air slot, rub strip,
 // tow sockets and fog lights. The enamel plate lands in the centre.
 form(3.0125,.485,-.926,3.1125,.75,.926,56,34);
 form(3.1125,.531,-.858,3.162,.709,.858,54,37);
 form(3.1125,.496,-.814,3.144,.531,.814,11);
 form(3.1125,.709,-.891,3.14,.733,.891,37);
 for(const k of [-1,1]){
  const d=flank(form,k);
  d(2.875,.612,.875,2.962,1.435,1.036,35,22);
  d(2.962,.612,.875,3.0125,1.421,.974,35,22);
  d(2.776,1.435,.913,2.928,1.475,1.002,35,22);
  d(2.947,.697,.974,2.978,1.374,1.0125,35);
  d(2.874,.537,.936,3.055,.715,1.028,37);
  d(3.055,.536,.871,3.1125,.708,.989,54);
  d(3.1125,.545,.858,3.14,.681,.935,54);
  d(3.162,.56,.253,3.175,.649,.626,56);
  d(3.175,.584,.287,3.1875,.61,.588,11);
  d(3.162,.574,.7,3.175,.666,.83,11);
  d(3.175,.588,.713,3.1875,.651,.815,54);
  d(3.1875,.603,.737,3.2,.637,.79,50);
  d(2.686,.495,.916,2.875,.645,.998,56);
  headlight(d);
 }
}

// The box has a corner extrusion and a kick rail, with prismatic
// reflectors just above the rub strip. Fit the lamps to the rail and
// the hinges to the rear return so they can tear off independently.
export function cargoTrim(draw,k){
 const d=flank(draw,k);
 d(.945,.866,1.014,1.038,3.247,1.099,54);
 d(-3.195,.953,1.06875,.945,1.014,1.099,36);
 d(-3.19,1.201,1.06875,.949,1.226,1.095,54);
 d(-3.192,3.081,1.06875,.951,3.12,1.095,36);
 for(const x of [-3.04,-1.254,.771]){
  d(x-.064,1.103,1.09375,x+.064,1.179,1.109,56);
  d(x-.048,1.119,1.109,x+.048,1.162,1.123,x< -2?52:23);
 }
 d(-2.514,.187,.747,-2.459,.789,1.045,37);
 d(-2.539,.645,.757,-2.514,.736,1.033,36);
 d(-2.548,.226,.78,-2.514,.254,1.008,54);
 d(-1.417,.572,.71,.813,.631,.785,11);
 for(const x of [-1.406,.687])d(x,.574,.715,x+.086,.789,.791,11);
 d(-1.424,.521,.785,.829,.631,.853,36);
 // Dark gasket between the two rear doors and three hinge straps.
 for(const y of [1.185,2.022,2.909]){
  d(-3.28,y,.801,-3.236,y+.069,1.056,54);
  d(-3.295,y-.031,.968,-3.28,y+.099,1.014,11);
 }
 d(-3.308,1.208,.442,-3.269,1.321,.528,36);
 d(-3.322,1.241,.181,-3.308,1.289,.506,54);
 d(-3.305,1.214,.166,-3.236,1.321,.222,11);
 d(-3.299,.774,.615,-3.224,.961,.975,56);
 d(-3.312,.808,.634,-3.299,.93,.726,22);
 d(-3.312,.808,.738,-3.299,.93,.854,52);
 d(-3.312,.808,.865,-3.299,.93,.958,23);
 d(-3.28,3.058,.811,-3.236,3.122,.959,52);
}
