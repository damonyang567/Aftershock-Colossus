// The port faces the deep channel. A crane, the suspended load, the
// castings under each box and the pier carrying it are all cuttable.
import {pen,cylinder,letters,stock} from '../solid/kit.js';
import {properties} from '../solid/runs.js';
import {valve} from '../solid/reservoir.js';
import {islands} from '../solid/lattice.js';

const origin=-136.5,deck=.15,signs=[-1,1];
function folded(d,weight){
 const runs=stock(d.take());
 if(weight){
  const skin=weight/properties(runs).kg;
  for(const a of runs)a[8]=skin;
 }
 return runs;
}
// Each strip of wharf has its own pile caps. The crane stands on the
// broad central strip of each dock. The shorter strips carry the stacks.
function apron(s,z0,z1,name){
 const f=s.frame(name),z=(z0+z1)/2,b=(z1-z0)/2,d=pen(origin,0,z);
 f.fitted=true;
 const spacing=b>4.6?b-1.8:b-.6125;
 for(const x of [-6.25,0,6.25])for(const k of [-spacing,spacing]){
  d(x-.52,-3.8,k-.52,x+.52,-3.55,k+.52,1);
  d.send(s,'road',null,0,-1,{pinned:true,tag:'Pile cap'});
  d(x-.36,-3.55,k-.36,x+.36,-.53,k+.36,6);
  d(x-.46,-.53,k-.46,x+.46,-.36,k+.46,6);
  d.send(s,'post',f,0,0,{strength:15e6,tag:'Wharf pile'});
 }
 d(-8.5,-.36,-b,8.5,.08,b,6);
 d(-8.5,.08,-b,8.5,deck,b,5);
 d(-8.5,-.59,-b,-8.28,-.36,b,30);
 const n=d.send(s,'slab',f,1,0,{tag:'Port apron'});
 n.girder=1.05;
 // Painted wheel stops and a sacrificial band of rubber at water level.
 d(-8.45,deck,-b,-8.06,.315,b,23);
 for(let v=-b+.22;v<b-.24;v+=.74)d(-8.45,.315,v,-8.06,.33,v+.21,56);
 d(-8.67,-1.51,-.34,-8.5,.095,.34,11);
 for(let j=0;j<3;j++)d(-8.92,-1.35,j*.2-.28,-8.67,.043,j*.2-.12,37);
 for(const x of [-7.78,7.19])d(x,deck,-b,x+.082,.163,b,22);
 d.send(s,'trim',f,1,0,{tag:'Wharf fender'});
 return f;
}

// Corrugated boxes have hollow interiors and separately fitted doors.
// Their pressing gauge comes from the tare, including the plank floor.
function shell(d,m,logo,open,short){
 const a=short?3.025:6.075,n=short?18:37;
 for(const e of signs){
  const rail=(x,y,z,X,Y,Z,paint)=>d(x,y,e>0?z:-Z,X,Y,e>0?Z:-z,paint);
  rail(.18-a,0,1.065,a-.18,.144,1.21,m);
  rail(.18-a,.144,1.089,a-.18,2.45,1.13,m);
  for(let i=0;i<n;i++){
   const c=((i+.5)/n-.5)*(a*2-.36);
   rail(c-.0625,.144,1.13,c+.0625,2.45,1.19,m);
  }
  for(const j of [-a+.32,-.3,a-.92]){
   rail(j,.04,1.21,j+.6,.09,1.23,22);
   rail(j+.3,.04,1.23,j+.6,.09,1.25,32);
  }
  // The raised side stencil sits on a smooth panel over the ribs.
  if(e>0&&logo){
   const p=short?.102:.146,half=(logo.length*3-.5)*p+.15;
   d(-half,.788,1.19,half,.996+7*p,1.206,m);
   letters(d,logo,0,.88,1.206,p,m===34?35:41,1,.025);
  }
 }
 d(.18-a,.034,-1.067,a-.18,.144,1.067,8);
 d(-a+.056,.02,-1.04,-a+.129,2.45,1.04,m);
 for(let k=0;k<8;k++)d(-a,.146,-1.02+k*.253,-a+.056,2.45,-.9+k*.253,m);
 if(open){
  // Both leaves are folded all the way back against the sides.
  for(const e of signs){
   const z=e*1.27;
   d(a-1.09,.09,z-.031,a,2.4,z+.031,m);
   for(const u of [.184,.82]){
    const v=e*1.3375;
    d(a-u,.138,v-.038,a-u+.061,2.327,v+.038,54);
   }
  }
 }else for(const e of signs){
  const c=.52*e;
  d(a-.119,.04,c-.514,a-.047,2.45,c+.514,29);
  d(a-.047,.091,c-.488,a,2.4,c+.488,m);
  for(const u of [-.295,.295]){
   const v=c+u;
   d(a,.162,v-.0375,a+.058,2.35,v+.0375,54);
   d(a+.058,.703,v-.096,a+.101,.754,v+.23,54);
   for(const y of [.194,.82,2.14])d(a,y,v-.07,a+.079,y+.082,v+.07,11);
  }
  if(e>0){
   d(a,.99,c-.136,a+.026,1.311,c+.135,41);
   for(let k=0;k<4;k++)d(a+.026,1.019+.065*k,c-.088,a+.039,1.049+.065*k,c+.089,56);
  }
 }
}
// Four castings and the rigid top rail carry the next container.
// With either end blown out the stack tips, even if the tin survives.
function stack(s,f,z,index,palette,open){
 for(const [i,m] of palette.entries()){
  const seat=i+1,d=pen(origin,deck+i*2.6,z),a=6.075;
  for(const e of signs)for(const t of signs){
   const x=e*(a-.09),k=t*1.13;
   d(x-.09,0,k-.09,x+.09,.167,k+.09,11)[8]=.28;
   d(x-.09,.167,k-.084,x+.09,2.45,k+.084,m)[8]=.104;
   d.send(s,'post',f,seat,0,{strength:10e6,tag:'Container corner'});
  }
  d(-a,2.45,-1.22,a,2.6,-1.044,m);
  d(-a,2.45,1.044,a,2.6,1.22,m);
  d(-a,2.45,-1.044,a,2.51,1.044,m);
  for(let j=0;j<22;j++){
   const x=j*.548-6.021;
   d(x,2.51,-1.044,x+.145,2.54,1.044,m);
  }
  s.add('beam',folded(d,630),f,seat+1,{tag:'Freight rail',bay:0});
  const logo=i===palette.length-1||!i?['MAR','ISLA','OCEAN','BAY','GULF','LINE'][index%6]:'';
  shell(d,m,logo,open&&!i,false);
  s.add('cargo',folded(d,2800),f,seat+1,{tag:'Biscayne freight',bay:0});
  if(open&&!i){
   for(const x of [-4,-2.8,-1.6]){
    for(const h of [0,.825]){
     d(x-.49,.144+h,-.62,x+.49,.969+h,.62,9);
     for(const a of [x-.33,x+.28])d(a,.144+h,-.631,a+.045,.969+h,.631,11);
     d(x+.49,.55+h,-.48,x+.511,.83+h,-.18,57);
    }
    s.add('cargo',folded(d,210),f,seat,{bay:0,tag:'Crated goods'});
   }
  }
 }
}

// The taper of a truss web is stored with its parent steel. A narrow
// diagonal has its true section and mass even in a steeply pitched stay.
function brace(d,x,y,u,v,z,h){
 const steps=Math.ceil(Math.max(u-x,Math.abs(v-y))/2.3);
 for(let i=0;i<steps;i++){
  const l=x+(u-x)*i/steps,r=x+(u-x)*(i+1)/steps;
  const bottom=y+(v-y)*i/steps,top=y+(v-y)*(i+1)/steps;
  const q=d(l,Math.min(bottom,top),z-h*.5,r,Math.max(bottom,top)+h,z+h*.5,29);
  q[8]=.32*h*Math.hypot(r-l,top-bottom)/((r-l)*(Math.abs(top-bottom)+h));
  q[10]=v>y?5:6;
 }
}
function deckhand(d,x,q,z,m){
 // Hoist cab with an open rear entry, a wraparound windscreen,
 // a sprung seat, dark glazing, drive console and suspended task light.
 d(x-1.6,q-2.7,z-1.15,x+1.6,q-2.54,z+1.15,m);
 d(x-1.6,q-.14,z-1.15,x+1.6,q,z+1.15,m);
 for(const e of signs){
  const a=z+e*1.085;
  for(const k of [-1.525,-.41,.64,1.525]){
   d(x+k-.056,q-2.54,a-.065,x+k+.056,q-.14,a+.065,m);
  }
  d(x-1.46,q-2.54,a-.043,x+1.46,q-1.98,a+.043,m);
  d(x-1.46,q-1.98,a-.026,x+1.46,q-.14,a+.026,47);
  d(x-1.58,q-2.54,z+e*.845-.189,x-1.524,q-.14,z+e*.845+.189,m);
 }
 d(x-1.58,q-2.54,z-.66,x-1.52,q-2.14,z+.66,m);
 d(x-1.58,q-2.14,z-.66,x-1.52,q-.14,z+.66,10);
 d(x-.13,q-2.54,z-.12,x+.13,q-2.03,z+.12,29);
 d(x-.41,q-2.03,z-.34,x+.38,q-1.91,z+.34,56);
 d(x+.26,q-1.91,z-.34,x+.38,q-1.27,z+.34,56);
 d(x-1.26,q-2.54,z-.77,x-.934,q-1.78,z+.77,11);
 d(x-1.184,q-1.78,z-.59,x-.957,q-1.518,z+.59,56);
 d(x-.957,q-1.745,z-.51,x-.935,q-1.58,z+.51,53);
 d(x-.82,q-.21,z-.15,x+.55,q-.14,z+.15,50);
}
function suspended(s,f,z,h,drop,m){
 const x=origin-12.85,base=h-.4-drop-3.12;
 const d=pen(x,base,z,1);
 shell(d,m,'VIA',false,true);
 for(const a of signs)for(const b of signs){
  const l=a*2.935,k=b*1.13;
  d(l-.09,0,k-.09,l+.09,2.45,k+.09,m);
 }
 d(-3.025,2.45,-1.22,3.025,2.6,1.22,m);
 const load=folded(d,2520);
 // All four tendons are part of the same falling load. A shot across
 // the spreader or the cable bundle detaches it from the overhead beam.
 for(const a of signs){
  d(2.8*a-.15,2.6,-1.195,2.8*a+.15,2.925,1.195,31);
  d(-2.95,2.925,.703*a-.131,2.95,3.12,.703*a+.131,31);
  for(const b of signs){
   const l=1.773*a,k=.703*b;
   d(l-.049,3.12,k-.049,l+.049,3.12+drop,k+.049,29);
   d(l-.139,3.12,k-.123,l+.139,3.42,k+.123,56);
  }
 }
 // The center equalizer makes a clear rocket target from both shores.
 const y=3.12+drop*.5;
 d(-1.955,y-.198,-.795,1.955,y+.198,.795,31);
 d(-.334,y-.34,-.869,.334,y+.34,.869,32);
 for(const a of signs)for(let j=-5;j<=5;j++){
  if(Math.abs(j)<2)continue;
  const x=j*.33;
  d(x-.069,y-.198,a*.811-.017,x+.069,y+.198,a*.811+.017,56);
 }
 s.add('cargo',load.concat(folded(d,1315)),f,2,{tag:'Suspended load',bay:0});
}
function gantry(s,f,z,id,h,m){
 const d=pen(origin,0,z),front=-14.5,back=10.5,span=4.6;
 for(const x of [-5.5,5.5])for(const t of signs){
  const k=span*t;
  d(x-.75,deck,k-.98,x+.75,.545,k+.98,29)[8]=.115;
  d(x-.653,.545,k-.8,x+.653,1.122,k+.8,m)[8]=.105;
  d(x-.415,1.122,k-.415,x+.415,h,k+.415,m)[8]=.07;
  d.send(s,'post',f,1,0,{strength:11e6,tag:'Gantry leg '+id});
  for(const side of signs)for(const v of [-.482,.482]){
   const u=x+side*.79;
   d(u-.04,.192,k+v-.189,u+.04,.54,k+v+.189,36);
  }
  for(let i=0;i<4;i++){
   const q=1.15+i*.515;
   for(let j=0;j<8;j++){
    const v=x-.413+j*.103;
    d(v,q+j*.0375,k+t*.445-.03,v+.103,q+j*.0375+.189,k+t*.445+.03,56);
   }
  }
  for(let i=1;i<=4;i++){
   const y=i*h/5;
   for(const e of signs){
    const a=k+e*.454;
    d(x-.499,y-.106,a-.039,x+.499,y+.106,a+.039,36);
    if(x*e>0)d(x+.453*e-.039,y-.106,k-.415,x+.453*e+.039,y+.106,k+.415,36);
    else for(const t of signs)d(x+.453*e-.039,y-.106,k+.33*t-.085,x+.453*e+.039,y+.106,k+.33*t+.085,36);
   }
  }
  s.add('trim',folded(d,286),f,1,{bay:0,tag:'Portal wheelhouse'});
 }
 for(const e of signs){
  const k=e*span;
  d(-5.085,6.65,k-.237,5.085,7.02,k+.237,m);
  brace(d,-5.085,7.02,.0,13.9,k,.223);
  brace(d,0,13.9,5.085,7.02,k,.223);
  d(-5.085,14.125,k-.168,5.085,14.424,k+.168,m);
  brace(d,-5.085,h-.37,.0,14.424,k,.215);
  brace(d,.0,14.424,5.085,h-.37,k,.215);
  for(const y of [6.65,14.125])d(e*5.5-.245,y,-4.185,e*5.5+.245,y+.37,4.185,m);
 }
 // Rungs and rest platforms up the landside leg.
 for(const k of [4.29,4.91])d(6.158,1.13,k-.039,6.235,h,k+.039,11);
 for(let j=3;j<(h-.46)/.328;j++){
  const q=.402+.328*j;
  d(6.17,q,4.329,6.221,q+.042,4.871,54);
  if(j%6===3&&Math.abs(q-h*2/5)>.2)d(5.915,q,4.29,6.159,q+.084,4.91,11);
 }
 s.add('trim',stock(d.take()).map(a=>{a[8]??=.105;return a;}),f,2,{tag:'Gantry bracing',bay:0});

 // The solid bottom chords seat on all four portal legs. The lattice
 // above them is braced by a narrow pair of backstays on each side.
 for(const e of signs){
  const k=e*span;
  d(front,h,k-.44,back,h+.649,k+.44,m);
  d(front,h+2.81,k-.217,back,h+3.085,k+.217,m);
  for(let i=0;i<=12;i++){
   const x=front+.08+(back-front-.16)*i/12;
   d(x-.08,h+.649,k-.117,x+.08,h+2.81,k+.117,m);
   if(i<12)brace(d,x+.08,h+(i%2?2.65:.649),x+(back-front-.16)/12-.08,h+(i%2?.649:2.65),k,.16);
  }
  const apex=h+12.4;
  d(-5.825,h+3.085,k-.322,-5.175,apex,k+.322,m);
  d(-5.824,apex,k-.321,-5.176,apex+.58,k+.321,34);
  d(-5.677,apex+.58,k-.17,-5.323,apex+.86,k+.17,52);
  for(const x of [front+.27,-9.98])brace(d,x,h+3.085,-5.825,apex-.125,k+(x< -10?-.09:.09),.125);
  for(const x of [3.18,back-.38])brace(d,-5.175,apex-.125,x,h+3.085,k+(x>6?-.09:.09),.125);
  for(const x of [front+.28,-7.31,.26,6.52,back-.29]){
   d(x-.159,h-.15,k-.232,x+.159,h,k+.232,18);
  }
 }
 d(-5.83,h+11.93,-4.278,-5.17,h+12.4,4.278,m);
 for(const x of [front+.18,-9.6,-5.5,-1.72,2.68,5.5,back-.215]){
  d(x-.18,h,-4.16,x+.18,h+.649,4.16,m);
 }
 d(-14,h-.4,-5.05,-11.69,h,5.05,11);
 // The outboard hoist shaft and keeper guards.
 for(const e of signs){
  const k=e*4.61;
  d(-13.726,h-.443,k-.65,-11.97,h-.4,k+.65,31);
  d(-13.488,h-.658,k-.518,-12.2,h-.443,k+.518,56);
 }
 const truss=stock(d.take());
 for(const a of truss)a[8]??=.077;
 s.add('beam',truss,f,2,{bay:0,tag:'Container crane '+id});
 suspended(s,f,z,h,id===3?10.11:5.4,id===3?32:35);

 // High service walk with a rail above and below the worker's waist.
 d(-11.3,h+.134,5.04,8.325,h+.322,6.35,11);
 for(let i=0;i<17;i++){
  const x=-11.26+i*1.22;
  d(x-.034,h+.322,6.25,x+.034,h+1.39,6.316,31);
 }
 for(const y of [h+.814,h+1.39])d(-11.295,y,6.245,8.325,y+.063,6.327,31);
 d(-11.21,h-.199,4.14,-7.68,h,6.35,11);
 d(-11.21,h,5.04,-7.68,h+.134,6.35,11);
 deckhand(d,-9.45,h-.199,5.18,m);
 // Ventilated generator house and cast counterweight.
 d(5.34,h+.649,-4.16,10.4,h+.955,4.16,11);
 d(5.54,h+.955,-3.986,10.21,h+3.414,3.986,34);
 for(let i=0;i<22;i++){
  const k=-3.795+i*.349;
  d(10.21,h+1.32,k,10.29,h+2.85,k+.18,11);
 }
 for(let j=0;j<4;j++)d(5.473,h+3.414+.33*j,-3.88,10.273,h+3.744+.33*j,3.88,j===3?m:5);
 d(-5.94,h+.649,4.725,4.98,h+2.526,4.85,33);
 letters(d,'PORT MIAMI',-.482,h+.952,4.85,.178,34,1,.0375);
 s.add('trim',folded(d,33400),f,2,{bay:0,tag:'Control cab and ballast'});
}

function fuel(s,f,x,z){
 const d=pen(x,deck,z);
 cylinder(d,0,0,0,.326,.049,29,12);
 cylinder(d,0,.049,0,.309,.817,17,16);
 for(const y of [.28,.592,.867])cylinder(d,0,y,0,.325,.036,30,12);
 cylinder(d,0,.903,0,.292,.025,32,12);
 d(.11,.928,.025,.206,.966,.119,55);
 for(let i=-4;i<=4;i++){
  const w=.018+.031*(4-Math.abs(i));
  d(.294,.433+i*.032,-w,.326,.465+i*.032,w,41);
 }
 d(.326,.366,-.013,.34,.398,.013,56);
 d(.326,.421,-.013,.34,.536,.013,56);
 s.add('prop',folded(d,184),f,1,{tag:'Marine fuel',bay:0});
}
function mooring(s,f,z){
 const d=pen(origin-7.14,deck,z);
 d(-.442,0,-.29,.442,.108,.29,29);
 for(const a of [-.21,.21]){
  cylinder(d,a,.108,0,.157,.351,29,8);
  cylinder(d,a,.459,0,.194,.082,31,8);
 }
 s.add('prop',folded(d,132),f,1,{tag:'Mooring bitt'});
}
export function port(s){
 fireboat(s);
 // The gaps between berths line up with the two road bridges.
 for(const [at,rows] of [
  [24,[[3,32,33,34],[3,35,32],[3,36],[13],[3,33,31],[3,35,34,32],[3,32],[3,33,34],[4,35],[4,34,31]]],
  [82,[[3,35,34],[3,32,31,35],[3,54,33],[3,33],[3,34,32],[13],[3,32,35],[3,33,34,36],[3,31,33],[4,35]]]
 ]){
  let edge=at;
  for(const [j,[width,...palette]] of rows.entries()){
   const z=edge+width/2,crane=width===13;
   const f=apron(s,edge,edge+width,crane?'Port crane '+(at===24?'03':'07'):'Freight berth '+at+'-'+(j+1));
   if(crane){
    gantry(s,f,z,at===24?3:7,at===24?23.25:19.625,at===24?31:32);
    for(const side of signs){
     fuel(s,f,-129.674,z+side*4.265);
     fuel(s,f,-130.195,z+side*3.25);
     fuel(s,f,-130.619,z+side*2.12);
     fuel(s,f,-131.52,z+side*.93);
    }
    mooring(s,f,z);
   }else{
    const index=j+(at===24?0:3);
    stack(s,f,z,index,palette,palette.length===1);
    if(j%3===0)mooring(s,f,z);
   }
   edge+=width;
  }
 }
}

// A fireboat is lashed alongside berth 07. Its aft deck sits under the
// spreader. Cutting the hoist lands the freight on planking and steel.
function fireboat(s){
 const cx=-148.65,cz=103.5,d=pen(cx,0,cz);
 const coarse=[];
 function deliver(tag,mass){
  const runs=stock(d.take(),coarse);
  const gauge=mass/properties(runs).kg;
  for(const a of runs)a[8]=gauge;
  coarse.push(...runs);
  // The aft deck planks touch the ship, not each other. A dropped load
  // can tear those planks off without taking every fender with them.
  let first=null;
  for(const piece of islands(runs,0)){
   const n=s.add('cargo',piece,null,0,{tag:'Manta 07 • '+tag});
   if(!first)first=n;
  }
  return first;
 }
 // At midships the tug is parallel-sided. The spoon bow tightens to the
 // forefoot, while the stern stays broad to clear the two drive units.
 const beam=k=>2.13-.019*Math.max(0,-3.1-k)**2-.0718*Math.max(0,k-6.1)**2;
 const sheer=k=>.032*Math.max(0,k-6.1)**2;
 const stations=[-6.1,-5.64,-5.18,-4.72,-4.26,-3.8,-3.1,6.1];
 for(let i=1;i<=48;i++)stations.push(6.1+5.32*i/48);
 for(let j=1;j<stations.length;j++){
  const z=stations[j-1],Z=stations[j],mid=(z+Z)/2,w=beam(mid),a=sheer(mid);
  const bottom=Math.max(.07,.655*w-.133*a);
  d(-bottom,-2.17+a,z,bottom,-1.53+a*.71,Z,56);
  d(-w*.86,-1.53+a*.71,z,w*.86,-1.024+a*.56,Z,30);
  d(-w*.96,-1.024+a*.56,z,w*.96,-.72+a*.56,Z,34);
  d(-w,-.72+a*.56,z,w,-.238+a,Z,32);
  d(-w-.065,-.238+a,z,w+.065,.043+a,Z,37);
  d(-w,.043+a,z,w,.213+a,Z,32);
  d(-w+.08,.213+a,z,w-.08,.263+a,Z,11);
  for(const side of signs){
   const t=(w-.05)*side;
   if(mid>6.1)d(t-.05,.213+a,z,t+.05,.55+a,Z,32);
  }
 }
 // Thick transom push pad and the twin screw guards.
 d(-1.89,-.265,-6.24,1.89,.305,-6.1,37);
 for(const t of signs){
  const x=1.05*t;
  d(x-.187,-1.927,-6.47,x+.187,-1.37,-6.1,29);
  d(x-.35,-2.13,-6.68,x+.35,-1.166,-6.47,30);
  for(let i=0;i<4;i++)d(x-.212,-2.032+i*.197,-6.747,x+.212,-1.947+i*.197,-6.68,55);
 }
 deliver('double chine hull',33500);

 // Cuttable work deck. Leave a clear route from the boarding plate
 // into the wheelhouse and a broad working area under the crane.
 for(let i=0;i<22;i++){
  const x=-1.87+i*.17;
  d(x,.263,-5.86,x+.157,.306,4.095,i%4?8:9);
 }
 for(const side of signs){
  for(const z of [-4.68,-2.26,.44,3.03,5.674]){
   const x=side*(beam(z)+.091);
   for(let i=-6;i<6;i++){
    const k=i*.068+.034,r=Math.sqrt(.418**2-k*k);
    const inner=Math.sqrt(Math.max(0,.195**2-k*k));
    const a=z+k-.034,b=a+.068;
    d(x-.092,-.213-r,a,x+.092,-.213-inner,b,37);
    d(x-.092,-.213+inner,a,x+.092,-.213+r,b,37);
   }
   d(x-.062,-.023,z-.253,x+.062,.25,z-.179,29);
   d(x-.062,.17,z-.253,x+.062*side+.14,.257,z-.179,29);
  }
  for(const z of [-4.93,2.72,5.688]){
   const u=1.953*side;
   d(u-.043,.263,z-.086,u+.043,.77,z+.086,11);
   d(u-.093,.77,z-.227,u+.093,.86,z+.227,34);
  }
 }
 d(1.831,.306,-2.037,1.869,.329,-.795,29);
 d(1.831,.329,-2.037,4.096,.389,-.795,54);
 for(let i=0;i<11;i++){
  const x=1.907+.193*i;
  d(x,.389,-2.037,x+.052,.415,-.795,11);
 }
 deliver('boarding plate and fenders',1940);

 // Pilothouse entry faces the crane. The helm looks down the channel.
 d(-1.5,.263,4.095,1.5,.377,7.504,34);
 for(const side of signs){
  const x=1.437*side;
  d(x-.063,.377,4.095,x+.063,1.24,7.504,34);
  d(x-.035,1.24,4.095,x+.035,2.51,7.504,47);
  for(const k of [4.17,5.226,6.32,7.428])d(x-.063,1.24,k-.072,x+.063,2.51,k+.072,34);
  const u=.98*side;
  d(u-.4,.377,4.095,u+.4,1.304,4.208,34);
  d(u-.4,1.304,4.095,u+.4,2.51,4.208,47);
  d(side*.57-.047,.377,4.095,side*.57+.047,2.51,4.219,34);
  const v=1.124*side;
  d(v-.191,.306,3.543,v+.191,2.99,3.899,56);
  d(v-.23,2.99,3.512,v+.23,3.181,3.93,32);
  d(v-.198,3.181,3.532,v+.198,3.386,3.909,37);
  d(v-.166,3.386,3.56,v+.166,3.496,3.877,29);
  d(v-.131,3.496,3.592,v+.131,3.51,3.845,56);
 }
 d(-1.375,.377,7.391,1.375,1.13,7.504,34);
 d(-1.375,1.13,7.415,1.375,2.51,7.47,10);
 for(const x of [-.455,.455])d(x-.038,1.13,7.372,x+.038,2.51,7.504,34);
 d(-1.585,2.51,4.021,1.585,2.676,7.826,34);
 d(-1.629,2.676,3.963,1.629,2.789,7.854,32);
 d(-1.189,.377,6.711,1.189,1.224,7.39,11);
 for(const x of [-.637,0,.637]){
  d(x-.278,1.224,6.811,x+.278,1.512,7.014,56);
  d(x-.228,1.244,6.784,x+.228,1.47,6.811,33);
  for(let i=0;i<4;i++)d(x+.086*i-.18,1.224,6.727,x+.086*i-.121,1.258,6.783,i===0?53:32);
 }
 d(-.096,.377,5.57,.096,.883,5.769,54);
 d(-.366,.883,5.282,.366,1.039,6.069,56);
 d(-.366,1.039,5.282,.366,1.694,5.415,56);
 for(const e of signs)d(e*.329-.028,1.039,5.393,e*.329+.028,1.25,5.98,11);
 d(-.54,2.442,5.316,.54,2.51,5.55,18);
 deliver('wheelhouse',2990);

 // Radio, running lights and the horn pair above the bridge.
 d(-.104,2.789,4.5,.104,4.52,4.719,34);
 d(-1.088,3.707,4.516,1.088,3.802,4.697,34);
 for(const e of signs){
  d(.956*e-.09,3.802,4.515,.956*e+.09,3.988,4.697,e>0?53:52);
  d(.673*e-.025,3.802,4.545,.673*e+.025,5.46,4.596,29);
 }
 d(-.746,4.52,4.363,.746,4.696,4.857,34);
 d(-.06,4.696,4.544,.06,4.98,4.677,18);
 letters(d,'MANTA 07',0,.512,7.504,.048,56);
 deliver('radar and channel lights',144);
 for(const e of signs){
  const x=e*.692;
  d(x-.092,2.789,6.191,x+.092,3.07,6.424,11);
  for(let i=0;i<7;i++){
   const r=.061+i*i*.003,k=6.124+i*.099;
   d(x-r,3.07-r,k,x+r,3.07+r,k+.099,54);
  }
  d(x-.125,2.945,6.817,x+.125,3.195,6.83,56);
 }
 deliver('bridge horns',29);

 // Aft fire monitor. Tearing it off uncaps the line at the work deck.
 const x=-1.071,z=2.789;
 cylinder(d,x,.306,z,.236,.166,11,12);
 cylinder(d,x,.472,z,.133,.432,32,12);
 d(x-.137,.827,z-.505,x+.137,1.092,z+.13,32);
 d(x-.156,.798,z-.644,x+.156,1.113,z-.505,29);
 d(x-.089,.865,z-1.057,x+.089,1.046,z-.644,54);
 const monitor=deliver('fire monitor',73);
 valve(monitor,cx+x,1.02,cz+z,845);
}
