// Cuttable resort furniture. Each piece of sewing stays fitted only
// while its own stock survives. The original swatches hold the shadow,
// the physical weight and the fold positions after the first tear.
import {mountTitle} from '../solid/clockwork.js';
import {turned} from './furniture.js';
import {cell} from '../solid/runs.js';

const covers=new Map(),pads=new Map();
function tool(){
 const points=[],faces=[];
 function point(x,y,z,n,h,k){
  const scale=127/Math.hypot(n,h,k);
  return points.push([x,y,z,Math.round(n*scale),Math.round(h*scale),Math.round(k*scale)])-1;
 }
 function rim(a,b,m,tag=0){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   faces.push([a[i],a[j],b[j],b[i],typeof m==='number'?m:m(i),tag]);
  }
 }
 return {points,faces,point,rim,form:{points,faces}};
}
// Twelve linen gores. A raised seam at each rib, then a shallow catenary
// and a deeper, bound scallop on the free edge. The folds are modelled
// on the underside as well, so they survive a view from a beach chair.
function linen(m,style){
 const key=m*4+style;
 if(covers.has(key))return covers.get(key);
 const d=tool(),count=36;
 const stripe=i=>style===2?39:style===1?m:(i/3|0)%2?m:39;
 const trim=i=>style===2?m:style===1?39:stripe(i);
 const hinge=(radius,y,slope,sag,bow,vertical,underside=false)=>{
  const ring=[];
  for(let i=0;i<count;i++){
   const step=i%3,angle=i*2*Math.PI/count,c=Math.cos(angle),s=-Math.sin(angle);
   const t=step===0?0:step===1?1:-1;
   const r=radius-(step?bow:0);
   const wind=t*(vertical?.078:.176);
   const hand=underside?-1:1;
   ring.push(d.point(r*c,y-(step?sag:0),r*s,(c*slope+s*wind)*hand,
    (vertical?.017:1)*hand,(s*slope-c*wind)*hand));
  }
  return ring;
 };
 const peak=hinge(.051,2.547,.55,.002,.001,false);
 const shoulder=hinge(.54,2.328,.389,.036,.019,false);
 const lip=hinge(1.252,2.102,.289,.039,.045,false);
 const edge=hinge(1.252,2.102,1,.039,.045,true);
 const binding=hinge(1.253,2.054,1,.103,.045,true);
 const base=hinge(1.259,2.036,1,.103,.045,true);
 const back=hinge(1.242,2.101,1,.039,.045,true,true);
 const returnLip=hinge(1.241,2.036,1,.103,.045,true,true);
 const innerHem=hinge(1.241,2.036,0,.103,.045,false,true);
 const outerHem=hinge(1.259,2.036,0,.103,.045,false,true);
 const inside=hinge(1.242,2.086,.289,.039,.045,false,true);
 const insideBend=hinge(.54,2.315,.389,.036,.019,false,true);
 const centre=hinge(.051,2.493,.45,.002,.001,false,true);
 d.rim(shoulder,peak,stripe,0x640);
 d.rim(lip,shoulder,stripe,0x640);
 d.rim(binding,edge,stripe,0x641);
 d.rim(base,binding,trim,0x642);
 d.rim(back,returnLip,stripe,0x643);
 d.rim(innerHem,outerHem,trim,0x642);
 d.rim(insideBend,inside,stripe,0x643);
 d.rim(centre,insideBend,stripe,0x643);
 // A narrow, triangular-section spoke under each sewn ridge.
 for(let j=0;j<12;j++){
  const angle=j*Math.PI/6,c=Math.cos(angle),s=-Math.sin(angle);
  const spoke=(r,y)=>[d.point(c*r-.009*s,y,s*r+.009*c,-s,-.28,c),
   d.point(c*r,y-.016,s*r,0,-1,0),d.point(c*r+.009*s,y,s*r-.009*c,s,-.28,-c)];
  const knuckle=spoke(.542,2.314);
  // A separate flat upper normal keeps the thin metal from going
  // black when viewed over the top of the lower support.
  const stay=(a,b,m)=>{
   const flat=i=>d.point(...d.points[i].slice(0,3),0,1,0);
   d.faces.push([a[0],a[1],b[1],b[0],m],[a[1],a[2],b[2],b[1],m],
    [flat(a[2]),flat(a[0]),flat(b[0]),flat(b[2]),m]);
  };
  stay(spoke(.029,2.486),knuckle,9);
  stay(knuckle,spoke(1.24,2.087),9);
  stay(spoke(.042,1.889),spoke(.528,2.297),55);
 }
 covers.set(key,d.form);
 return d.form;
}
// Turn the pole and finial separately. If the cloth is shot through,
// the intact brass hardware is still round. The stays shade the inside
// of the fabric but never double the weight of the folded steel ribs.
function spindle(profile,n=10){
 const d=tool();
 let before;
 for(const [y,r,slope,material] of profile){
  const ring=[];
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,c=Math.cos(a),s=-Math.sin(a);
   ring.push(d.point(c*r,y,s*r,c,slope,s));
  }
  if(before)d.rim(before,ring,material);
  before=ring;
 }
 // Closed top with a level normal, no bright pinhole at the finial.
 const cap=before.map(i=>d.point(...d.points[i].slice(0,3),0,1,0));
 for(let k=1;k<n-2;k+=2)d.faces.push([cap[0],cap[k],cap[k+1],cap[k+2],profile[profile.length-1][3]]);
 return d.form;
}
const crown=spindle([[2.486,.081,-.78,55],[2.525,.131,-.65,55],
 [2.551,.128,.08,55],[2.57,.048,3,55],[2.579,.031,1,55],
 [2.626,.039,-.16,55],[2.655,.022,1.41,55],[2.662,.009,3,55]],12);
const post=[8,9].map(m=>spindle([[0,.204,0,28],[.054,.207,0,28],
 [.078,.075,4,28],[.148,.045,.28,55],[.17,.034,.42,55],[1.802,.033,0,m],
 [1.829,.053,-.74,55],[1.904,.052,0,55],[1.932,.032,.72,55],[2.497,.032,0,9]]));
export function shadeCloth(s,node,m,style,x,z,y){
 const rows=[[],[],[]];
 for(const a of node.peek())rows[a[10]>=1028?0:a[1]>=cell(y+2.5)?1:2].push(a);
 const pieces=[linen(m,style),crown,post[m===35||m===46?0:1]];
 mountTitle(s,node,0,[],pieces.map((marine,i)=>({stock:rows[i],x:cell(x)/80,y:cell(y)/80,z:cell(z)/80,marine})));
}
// Sweep a piped cushion around the real hinge. The crown is a little
// higher at the sides than under the small of the back. Its rounded
// nose follows the same terminal swatch as the boot of the chair.
function cushion(cloth,accent,plain,rise){
 const key=((cloth*64+accent)*2+plain)*16+Math.round(rise*80);
 if(pads.has(key))return pads.get(key);
 const d=tool();
 const turns=[[-1.043,.4+rise*6-.045,.261,0,accent],[-1.026,.4+rise*6-.003,.298,.19,accent],
  [-.959,.4+rise*5+.026,.32,.36,plain?cloth:accent],[-.824,.4+rise*4+.006,.331,rise/.1125,accent],
  [-.594,.4+rise*2-.005,.334,rise/.1125,cloth],[-.408,.409,.336,rise/.17,cloth],
  [-.357,.401,.337,.073,cloth],[.64,.399,.337,0,cloth],[.925,.396,.33,.09,cloth],
  [.984,.386,.309,.44,cloth],[1.01,.358,.283,1.72,cloth]];
 let first,before;
 for(const [z,y,w,slope,m] of turns){
  const ring=[];
  for(const [u,v,n,h] of [[-1,-.044,-1,-.27],[-1,-.022,-1,.15],[-.967,-.008,-.49,.88],[-.898,0,-.059,1],
    [0,-.005,0,1],[.898,0,.059,1],[.967,-.008,.49,.88],[1,-.022,1,.15],[1,-.044,1,-.27],
    [.956,-.067,.66,-.79],[.873,-.074,.076,-1],[-.873,-.074,-.076,-1],[-.956,-.067,-.66,-.79]]){
   ring.push(d.point(w*u,y+v,z,n,h,h*slope));
  }
  if(before)d.rim(ring,before,m,0x644);else first=ring;
  before=ring;
 }
 for(const [ring,sign,m] of [[first,-1,plain?cloth:accent],[before,1,cloth]]){
  const cap=ring.map(i=>d.point(...d.points[i].slice(0,3),0,0,sign));
  if(sign===1)cap.reverse();
  const last=cap.length-1;
  for(let i=1;i<last;i+=2)d.faces.push([cap[0],cap[i],cap[i+1],cap[Math.min(i+2,last)],m,0x644]);
 }
 pads.set(key,d.form);
 return d.form;
}
// A rolled towel hangs a little over its supporting swatches. The
// binding follows the roll, right around both ends, even after a lift.
const towels=new Map();
function bathSheet(style,base,band,sign){
 const key=((base*64+band)*4+style)*2+(sign>0);
 if(towels.has(key))return towels.get(key);
 let cloth;
 if(style===1){
  cloth=turned(12,[[.05,-.236,-65,base],[.068,-.232,-26,band],[.075,-.216,0,band],
   [.075,-.205,0,base],[.073,-.182,0,base],[.076,0,0,base],[.073,.182,0,base],
   [.075,.205,0,band],[.075,.216,0,band],[.068,.232,26,base],[.05,.236,65,base]]);
  for(const p of cloth.points){
   const [x,y,z,a,b,c]=p;
   p[0]=y+sign*.043;p[1]=.468-x*.99;p[2]=z+.61;
   p[3]=b;p[4]=-a;p[5]=c;
  }
  for(const face of cloth.faces)face[5]=0x644;
 }else{
  // A cross section goes over the piping, turns down over the outside
  // rail and curls back under itself. The other towels are folded flat.
  const d=tool(),over=style===2;
  const section=over?
   [[-.246,.414,-.18,.98],[0,.416,0,1],[.248,.42,.04,1],[.313,.413,.27,.96],
    [.352,.389,.75,.66],[.367,.355,1,.07],[.374,.218,1,.06],[.38,.182,1,.14]]:
   [[-.252,.414,-.25,.97],[-.226,.426,0,1],[-.042,.429,0,1],[.171,.425,.07,1],[.19,.416,.33,.95]];
  const z=over?.175:.493,edge=over?.492:.224;
  const stations=over?[[0,base],[.21,base],[edge,base],[edge+.0375,band],[edge+.0625,base],[edge+.075,band],[edge+.12,base]]:
   [[0,base],[.023,base],[.14,base],[.163,base],[edge,base],[edge+.0375,band],[edge+.0625,base],[edge+.075,band],[edge+.12,base]];
  const n=section.length;
  let last;
  for(let k=0;k<stations.length;k++){
   const [a,m]=stations[k],row=[];
   for(const side of [1,-1])for(let j=0;j<n;j++){
    const [x,y,nx,ny]=section[side>0?j:n-1-j];
    const depth=side>0?(!over&&(k===1||k===2)?.023:0):-.019;
    const ripple=.004*Math.sin(1.6*k+5*x);
    row.push(d.point(sign*(x+nx*(depth+ripple)),y+ny*(depth+ripple),z+a,sign*nx*side,ny*side,0));
   }
   if(sign<0)row.reverse();
   if(last){
    // Give the thin selvedges their own tangent at the bend. Sharing
    // opposed top and bottom normals made a black line along the fold.
    const offset=d.faces.length;
    d.rim(row,last,m,0x644);
    for(const e of [0,1]){
     const index=offset+(e?0:n)+n-1;
     const [,,nx,ny]=section[e?n-1:0],hand=e?1:-1;
     const f=d.faces[index];
     for(let j=0;j<4;j++)f[j]=d.point(...d.points[f[j]].slice(0,3),sign*hand*ny,-hand*nx,0);
    }
   }
   if(!last||k===stations.length-1){
    const cap=row.map(i=>d.point(...d.points[i].slice(0,3),0,0,last?1:-1));
    if(last)cap.reverse();
    for(let i=0;i<n-1;i++)d.faces.push([cap[i],cap[i+1],cap[2*n-2-i],cap[2*n-1-i],m,0x644]);
   }
   last=row;
  }
  cloth=d.form;
 }
 towels.set(key,cloth);
 return cloth;
}
export function fitPad(s,node,x,z,u,v,cloth,accent,style,rise){
 const rows=[],sheet=[];
 for(const a of node.peek()){
  if(a[10]===1027||a[10]===1024&&a[1]===cell(.15+.325)&&a[4]===cell(.15+.4))rows.push(a);
  // Exclude the narrow horizontal cord below the seat.
  else if(style&&a[10]===1024&&(a[1]>=cell(.55)||a[1]<cell(.45)))sheet.push(a);
 }
 if(!rows.length)return;
 const center={x:cell(x+v)/80,y:.15,z:cell(z-u)/80};
 const pieces=[{...center,stock:rows,marine:cushion(cloth,accent,style===1,rise)}];
 if(sheet.length)pieces.push({...center,stock:sheet,marine:bathSheet(style,accent,cloth===accent?39:cloth,Math.sign(u))});
 mountTitle(s,node,1,[],pieces);
}

// Keep the paperback, cane plinth and tall drink separate. A cut through
// a glass reveals only the glass stock, never the entire drinks table.
const drinks=new Map();
const pedestal=turned(12,[[.119,.003,-40,9],[.136,.022,-2,9],[.131,.049,48,9],
 [.055,.062,48,55],[.033,.087,0,55],[.03,.335,0,55],[.044,.373,-45,55],[.109,.39,-64,55]]);
const tray=turned(16,[[.038,.389,-60,9],[.052,.401,-12,9],[.052,.416,20,9],[.044,.427,65,9]],.179,.155);
function icedTea(m){
 if(!drinks.has(m))drinks.set(m,turned(12,[[.036,.427,-52,41],[.04,.436,0,m],
  [.052,.593,-5,m],[.055,.6,0,41],[.054,.611,64,41],[.048,.613,100,41],[.045,.604,160,38]]));
 return drinks.get(m);
}
function sip(m){
 if(!drinks.has(-m)){
  const straw=turned(6,[[.006,.603,0,m],[.006,.667,0,m],[.006,.679,0,m],[.006,.699,0,m]]);
  for(const p of straw.points){
   p[0]+=p[1]>.675?.016+(p[1]-.675)*.79:(p[1]-.603)*.185;
   if(p[4]===0){
    const a=p[3],b=-a*(p[1]>.675?.79:.185),c=p[5],scale=127/Math.hypot(a,b,c);
    p[3]=Math.round(a*scale);p[4]=Math.round(b*scale);p[5]=Math.round(c*scale);
   }
  }
  drinks.set(-m,straw);
 }
 return drinks.get(-m);
}
export function fitTray(s,node,x,z,u,v,m,ink){
 const stand=[],top=[],cup=[],tube=[];
 for(const a of node.peek()){
  if(a[4]<=cell(.15+.389))stand.push(a);
  else if(a[1]===cell(.15+.389))top.push(a);
  else if(a[1]===cell(.15+.61))tube.push(a);
  else if(a[4]===cell(.15+.61))cup.push(a);
 }
 const at={x:cell(x+.614)/80,y:.15,z};
 const tea={x:cell(x+v)/80,y:.15,z:cell(z-u)/80};
 mountTitle(s,node,1,[],[{...at,stock:stand,marine:pedestal},{...at,stock:top,marine:tray},
  {...tea,stock:cup,marine:icedTea(m)},{...tea,stock:tube,marine:sip(ink)}]);
}
const coolers=new Map(),lid=turned(12,[[.027,.258,-47,41],[.04,.266,0,41],
 [.04,.296,12,41],[.027,.309,62,41],[.016,.313,82,41]],.187,.114);
export function fitCooler(s,node,x,z,m){
 if(!coolers.has(m))coolers.set(m,turned(12,[[.024,.004,-51,m],[.036,.016,-6,m],
  [.045,.223,0,m],[.042,.253,41,m],[.028,.258,82,m]],.167,.098));
 const rows=node.peek(),at={x:cell(x+.635)/80,y:.15,z};
 mountTitle(s,node,1,[],[{...at,stock:rows.filter(a=>a[6]===m&&a[1]===cell(.15)),marine:coolers.get(m)},
  {...at,stock:rows.filter(a=>a[1]===cell(.15+.258)),marine:lid}]);
}
