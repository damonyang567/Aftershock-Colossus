import {floorPen,fit,relative} from './craft.js';
import {floorHeight as H,yAt} from './plan.js';
import {cylinder} from '../solid/kit.js';
import {hash} from '../solid/matter.js';
import {raised} from '../solid/signmaker.js';
import {mountTitle} from '../solid/clockwork.js';

export const ribAt=(f,i)=>-f.b+1.4+9.4*Math.pow(i/f.floors,3.05);

// In this coordinate system +x always points down Ocean Drive. The
// balcony rounds that end of each tower, then sweeps back to the rib.
// The outer concrete, recessed floor and rail all share cutting stations.
export function sailDeck(s,f,i){
 const pen=floorPen(f,i),dir=f.side===1?-1:1,a=f.a,z=f.b;
 const d=(x,y,k,X,Y,K,m)=>pen(dir===1?x:-X,y,k,dir===1?X:-x,Y,K,m);
 const turn=(u,y,k,U,Y,K,m)=>d(k,y,u,K,Y,U,m);
 const fraction=i/f.floors,phase=i*.245+(dir<0?0:2.71);
 const start=ribAt(f,i+.33)+.66,reach=2.55-.8*fraction+.24*Math.sin(phase);
 // Leave the first fascia and its projecting hotel letters fully clear.
 const lip=i===1?1.315:i===2?1.49:1.715+.28*Math.cos(phase),inset=.16,rail=.05;
 // The back of the taper meets the flat slab, the forward edge curves
 // up to the glazed corner. The pale band continues around the nose.
 function slab(draw,l,r,from,to){
  draw(l,-.225,from,r,-.05,to,34);
  draw(l,-.05,from,r,0,to-.075,28);
  draw(l,-.05,to-.075,r,0,to,34);
 }
 function pane(draw,l,r,k){
  draw(l,0,k,r,.998,k+rail,10);
  draw(l,.998,k,r,1.062,k+rail,54);
 }
 function side(draw,a,b,from,edge,n,far){
  let last=0;
  for(let j=0;j<n;j++){
   const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n;
   const to=from+(j===n-1?far:edge((j+.5)/n)),k=to-inset;
   slab(draw,l,r,from,to);
   pane(draw,l,r,k);
   if(j){
    const lo=Math.min(k,last),hi=Math.max(k,last);
    if(hi-lo>rail)draw(l-.019,0,lo+rail,l+.019,1.062,hi,54);
   }else{
    // Return from the glass to the solid wall at the start of the run.
    draw(l,0,from,l+.05,.998,k,10);
    draw(l,.998,from,l+.05,1.062,k,54);
   }
   if(j%2===1){
    const x=(l+r)*.5;
    draw(x-.025,0,k-.047,x+.025,.998,k,55);
   }
   last=k;
  }
 }
 // The cantilever at the end is attached to the end bay, so the front
 // terrace can survive if a blast strips the return from the tower.
 side(turn,start,z,a,t=>reach+.48*Math.sin(Math.PI*t)-1.45*Math.pow(1-t,3),10,reach);
 turn(-z+.18,-.214,a,start,0,a+.24,34);
 fit(s,f,pen,i,'trim','Sail veranda',dir+1,true);
 side(d,-a+.13,a,z,t=>lip+.48*Math.sin(Math.PI*t)+.24*Math.sin(2*Math.PI*t)*Math.sin(phase)
  -.83*Math.pow(1-t,10),18,lip);
 // Partition the quarter-ellipse at its tangents. Both adjoining sections
 // of the handrail meet end to end, with no pane doubled at a mitre.
 const n=8;
 for(let j=0;j<n;j++){
  const p=Math.PI*.5*j/n,q=Math.PI*.5*(j+1)/n;
  const l=a+reach*Math.sin(p),r=a+reach*Math.sin(q);
  slab(d,l,r,z,z+lip*Math.cos((p+q)*.5));
  const x=a+(reach-inset)*Math.sin(p),X=a+(reach-inset)*Math.sin(q);
  const v=z+(lip-inset)*Math.cos(p),V=z+(lip-inset)*Math.cos(q);
  pane(d,x,X,v);
  pane(turn,j===n-1?V:V+rail,v+rail,X);
 }
 fit(s,f,pen,i,'trim','Sail veranda',1,true);
}

// Two shallow banks of sashes sit in the deep, continuously cast brow.
// Each vertical joint has a dark compression seal and a narrow metal cap.
const bays=[0,.176,.367,.561,.743,.893,1];
const cheeks=1.375;
// Secondary hotel signs on the beach. The paint stays with its actual
// panel and its fragments. Solana retains its separate wood and ruby die.
const stripHotel=f=>f.x===28&&f.style==='deco'&&f.name!=='SOLANA';

// Cast concrete sunbreaks turn the outside corner above the top suites.
// In order, the tower height, parapet height, return, eyebrow projection,
// then the offset and rise of the last step on the hotel sign. The two
// core fractions keep each roof and upper façade at its original load
// as their hollow castings grow wider or taller.
const crests={
 SOLANA:   [2.65,.675,.65,1.05,3.48,.29,.91522,.567],
 CRESCENT: [3.15,.425,.84,.995,2.78,.14,.97555,.50257],
 LUCIA:    [2.08,.825,.56,.925,4.39,.38,.83574,.68269],
 MARLIN:   [3.05,.575,.86,1.14,3.12,.23,.82597,.48386],
 SURF:     [2.17,.425,.54,.98,3.81,.345,.90182,.60482],
 VISTA:    [2.45,.55,.69,.975,3.83,.31,.93022,.45469],
 CABANA:   [2.49,.675,.58,.94,4.23,.315,.8738,.57156]
};
export const crest=f=>crests[f.name];
export function bows(s,f,i){
 const d=floorPen(f,i),z=f.b,n=bays.length-1;
 const swell=f.name==='SOLANA'?.64:.46+.07*(f.id%3);
 const depth=u=>.0625+swell*Math.sin(Math.PI*Math.pow(u,.82))**.76;
 const pitch=f.a-cheeks,cap=i===f.floors-1&&crest(f);
 const length=cap?pitch+cap[2]:pitch,top=cap?H+cap[1]:H-.225;
 const lip=cap?2.875:2.9375;
 // The outboard quarter ellipse runs tangentially into a broad sweep.
 // Use exactly the same stations to cut the hollow return and its skin.
 const line=cap?u=>{
  const k=Math.max(0,1-length*(1-u)/(cap[2]+.79));
  return .0625+cap[3]*(1-.84*(1-u)**6)*Math.sqrt(1-k*k);
 }:depth;
 // The sign hangs on the lobby wall between the wings. Each floor
 // carries its own masonry and return flanges behind the metal blade.
 d(-cheeks,0,z-.18,cheeks,H-.225,z,f.paint);
 d(-cheeks,-.225,z,cheeks,-.175,z+.22,f.paint);
 for(const e of [-1,1]){
  const x=e*(cheeks-.0625);
  d(x-.0625,-.175,z,x+.0625,H-.225,z+.22,f.paint);
 }
 fit(s,f,d,i,'trim','Deco pier');
 for(const e of [-1,1]){
  const span=(l,y,k,r,t,K,m)=>d(e>0?l:-r,y,z+k,e>0?r:-l,t,z+K,m);
  let previous=0;
  for(let j=0;j<n;j++){
   const a=cheeks+pitch*bays[j],b=cheeks+pitch*bays[j+1];
   const face=.125+.185*depth((bays[j]+bays[j+1])*.5);
   const l=a+(j?.03125:.1625),r=b-(j===n-1?.225:.03125);
   if(!j)span(a,.6875,-.18,l,2.8,face+.05,f.paint);
   else{
    const front=Math.max(previous,face);
    // A pair of 4 mm rubber seals line the hollow carrier. Their
    // combined mass equals 3.5 mm of the dark cladding material.
    const back=Math.min(previous,face)-.075;
    const gasket=span(a-.03125,.6875,back,l,2.8,front-.0125,56);
    gasket[8]=.0035/(front-.0125-back);
    span(a-.01875,.6875,front-.0125,a+.01875,2.8,front+.0125,54);
   }
   if(j===n-1)span(r,.6875,-.18,b,2.8,face+.05,f.paint);
   for(const [y,t] of [[.6875,.725],[2.375,2.4],[2.7625,2.8]])
    span(l,y,face-.075,r,t,face,54);
   span(l,.725,face-.05,r,2.375,face-.025,10);
   span(l,2.4,face-.05,r,2.7625,face-.025,10);
   const shade=hash(f.id*7+i,j,e);
   if(shade>.32&&shade<.84){
    const count=5+Math.round((shade-.32)*23),x=l+.029,X=r-.029;
    for(let k=0;k<count;k++){
     const y=2.29-k*.065;
     span(x,y,face-.161,X,y+.0125,face-.117,k===count-1?55:41);
    }
    for(const p of [x+.131,X-.131])
     span(p-.009,2.29-(count-1)*.065,face-.187,p+.009,2.36,face-.161,39);
   }else if(shade<=.32){
    const fold=span(l+.027,.777,face-.202,l+(r-l)*(.225+shade),2.716,face-.136,39);
    fold[8]=.06;fold[10]=7;
   }
   previous=face;
   if(j===2||j===n-1)fit(s,f,d,i,'sash','Window bay',e+1);
  }
  // A continuous plaster spandrel closes against the slab at the inside.
  // Its outer lip has a dark drip groove and a deep sunshade overhead.
  span(cheeks,0,-.18,f.a,.6875,0,f.paint);
  span(cheeks,2.8,-.18,f.a,H-.225,0,f.paint);
  // Each half of the sill and each half of the head is its own casting.
  // The match includes every return, wear bit and fixing. A missing
  // or cut piece exposes the actual surviving stock in that half only.
  const [x,Z]=relative(f,0,z),forms=[];
  const steps=16;
  for(let panel=0;panel<2;panel++){
   const lower=[],upper=[];
   for(let k=0;k<steps/2;k++){
    const j=panel*steps/2+k,u=station(j/steps),v=station((j+1)/steps);
    const l=cheeks+pitch*u,r=cheeks+pitch*v,reach=depth((u+v)*.5);
    const cavity=j===0||j===steps-1?0:Math.max(0,Math.round((reach-.1125)*80)/80);
    lower.push(span(l,-.225,cavity,r,.5625,reach+.0375,f.paint));
    if(i===1&&cavity)lower.push(span(l,-.225,0,r,-.1625,cavity,f.paint));
    lower.push(span(l,.5625,0,r,.5875,reach+.175,54));
    const sill=span(l,.5875,0,r,.6875,reach+.175,41);
    if(stripHotel(f))sill[10]=7;
    lower.push(sill);
    const x=cap?cheeks+length*u:l,X=cap?cheeks+length*v:r,h=cap?line((u+v)*.5):reach;
    // The projecting roof is a closed hollow section with a turned
    // toe, a 50–62 mm facing and a 25 mm weather cap. Both end walls stay.
    const back=cap&&j&&j!==steps-1?Math.round((h-(f.name==='SURF'?.025:.0125))*80)/80:cavity;
    upper.push(span(x,2.8,0,X,lip,h+.3,41));
    upper.push(span(x,lip,back,X,top,h+.0375,f.paint));
    if(i===f.floors-1&&back)upper.push(span(x,top-(cap?.025:.0625),0,X,top,back,f.paint));
   }
   for(const stock of [lower,upper]){
    if(cap&&stock===upper)for(const a of upper)a[8]=cap[6];
    const die=stock===upper?mould(f,length,line,e,panel,true,top,lip):mould(f,pitch,depth,e,panel,false);
    forms.push({x,y:yAt(i),z:Z,stock,die});
   }
  }
  const node=fit(s,f,d,i,'trim','Deco brows',e+1);
  mountTitle(s,node,f.side,[],forms);
 }
}

// A die follows the outside return, not the centres of the physical
// courses. Successive faces share both the endpoint and its tangent.
// The two room wings use opposite winding, even when the hotel turns.
const station=t=>.5-.5*Math.cos(Math.PI*t);
const moulds=new WeakMap();
function mould(f,pitch,depth,e,panel,upper,ceiling,lip){
 let dies=moulds.get(f);
 if(!dies){dies=[];moulds.set(f,dies);}
 const key=(ceiling>H?8:0)+(e>0?4:0)+2*panel+Number(upper);
 if(dies[key])return dies[key];
 const points=[],faces=[],steps=6;
 const sample=j=>{
  const u=station(Math.max(0,Math.min(1,j/(steps*2))));
  return [cheeks+u*pitch,depth(u)];
 };
 const stations=[];
 for(let i=0;i<=steps;i++){
  const j=i+panel*steps,[u,d]=sample(j);
  const [l,p]=sample(j-.5),[r,q]=sample(j+.5);
  const h=-e*(q-p)/(r-l),v=127/Math.hypot(1,h);
  stations.push({x:u*e,d,n:[Math.round(h*v),0,Math.round(v)]});
 }
 const point=(i,y,z,n)=>points.push([stations[i].x,y,z,...n])-1;
 function face(a,b,c,d,m,front=e>0){
  faces.push(front?[a,b,c,d,m]:[a,d,c,b,m]);
 }
 // Each horizontal course terminates at a true return. A change in
 // colour along one plane needs no extra lip or overlaid strip.
 const bands=upper?[[2.8,lip,.3,41],[lip,ceiling,.0375,f.paint]]:
  [[-.225,.5625,.0375,f.paint],[.5625,.5875,.175,54],[.5875,.6875,.175,41]];
 function edge(y,Y,r,R,m){
  const upright=y!==Y;
  if(!upright&&(!r||!R)){
   // The inner arris is straight. Fan a level soffit from that corner
   // to the curved edge, retaining all six outer tangent stations.
   const n=[0,R?-127:127,0],at=(i,z)=>point(i,y,z,n);
   const end=stations[steps].d+(R||r),origin=at(0,0);
   const lip=[at(steps,0),at(steps,end*.5)];
   for(let i=steps;i>=0;i--)lip.push(at(i,stations[i].d+(R||r)));
   for(let i=0;i<lip.length-1;i+=2)face(origin,lip[i],lip[i+1],lip[i+2],m,R?e>0:e<0);
   return;
  }
  let a,b;
  for(let i=0;i<=steps;i++){
   const {d,n}=stations[i];
   const normal=upright?n:[0,R>r?-127:127,0];
   const c=point(i,y,r?d+r:0,normal),h=point(i,Y,R?d+R:0,normal);
   if(i){
    face(a,c,h,b,m);
    // The fitted edge inherits the enamel on the underlying row.
    if(upright&&!upper&&m===41&&stripHotel(f))faces[faces.length-1][5]=7<<8;
   }
   a=c;b=h;
  }
 }
 let back=0;
 for(const [y,Y,r,m] of bands){
  if(back!==r)edge(y,y,back,r,r>back?m:41);
  edge(y,Y,r,r,m);
  for(const i of [0,steps]){
   const n=[(i?e:-e)*127,0,0],z=stations[i].d+r;
   face(point(i,y,0,n),point(i,y,z,n),point(i,Y,z,n),point(i,Y,0,n),m,i?e<0:e>0);
  }
  back=r;
 }
 const bottom=bands[0][0],top=bands[bands.length-1][1],normal=[0,0,-127];
 edge(top,top,back,0,upper?f.paint:41);
 face(point(0,top,0,normal),point(steps,top,0,normal),
      point(steps,bottom,0,normal),point(0,bottom,0,normal),f.paint);
 return dies[key]={points,faces,planar:true};
}

// A deep soffit, book-matched bronze fascia, recessed dark reveal and
// rolled upper edge. Only the leading corners are round against the wall.
export function marquee(d,w,z,depth,main){
 const h=main?.102:.078,r=main?.9125:.73;
 const start=z+.0875,end=z+depth+(main?.31:.2275),front=end-r;
 function tray(y,Y,over,m){
  const half=w*.5+over,n=main?16:10;
  d(-half,y,start,half,Y,front,m);
  for(let j=0;j<n;j++){
   const p=Math.PI*.5*j/n,q=Math.PI*.5*(j+1)/n;
   const k=half-(r+over)*(1-Math.cos((p+q)*.5));
   d(-k,y,front+(r+over)*Math.sin(p),k,Y,front+(r+over)*Math.sin(q),m);
  }
 }
 if(main){
  tray(2.93,2.98,.026,41);
  tray(2.98,3.096,0,55);
  tray(3.096,3.132,-.068,54);
  tray(3.132,3.182,.013,55);
  tray(3.182,3.2625,.043,41);
 }else{
  tray(2.93,3.135,0,34);
  tray(3.135,3.2625,.04,41);
 }
 for(const x of [-.38,-.19,0,.19,.38]){
  const at=x*w,k=z+depth*.63;
  cylinder(d,at,2.886,k,h,.044,55,8);
  cylinder(d,at,2.869,k,h*.792,.017,18,8);
 }
}

export function blade(d,f,i,h){
 const z=f.b,w=f.style==='deco'&&i<f.floors?cheeks:1.045;
 if(i===f.floors&&crest(f))h=crest(f)[0];
 // The lamp housing is folded around a service chase, with a closed
 // soffit over the lobby and a weather cap where the sign steps inward.
 const a=w-.0625;
 d(-w,0,z+.22,w,h,z+.27,41);
 d(-w,0,z+.575,w,h,z+.64,41);
 d(-w,0,z+.27,-a,h,z+.575,41);
 d(a,0,z+.27,w,h,z+.575,41);
 if(i===1)d(-a,0,z+.27,a,.05,z+.575,41);
 if(i===f.floors||i===f.floors-1&&w===cheeks)d(-a,h-.05,z+.27,a,h,z+.575,41);
 const panel=d(-.555,0,z+.64,.555,h,z+.719,f.name==='SOLANA'?40:f.paint);
 if(stripHotel(f)){
  // Bring the hollow face out flush with the bronze return. At the
  // Atlantic approach the original recess hid an entire stem behind it.
  const depth=panel[3]-panel[0];
  panel[3]+=10;panel[8]=depth/(depth+10);panel[10]=7;
 }
 for(const e of [-1,1]){
  const u=e*.588;
  d(u-.026,0,z+.64,u+.026,h,z+.85,55);
  // Raised reeds flank the recessed enamel panel, with a bolder reveal
  // at the edge and a step at the parapet instead of a seam every floor.
  const n=w===cheeks?6:4;
  for(let j=0;j<n;j++){
   const pitch=(w-.625)/n,x=e*(.625+(j+.5)*pitch);
   const y=i===f.floors?h-j*.095:h;
   const reed=d(x-pitch*.29,0,z+.64,x+pitch*.29,y,z+.907-j*.034,41);
   if(j===1&&stripHotel(f))reed[10]=7;
  }
 }
}

export function letter(s,f,d,c,y,pitch){
 // The narrow cast letters on the Solana blade have the same aspect
 // ratio on the intact fitted face and in the individual cut courses.
 const thin=f.name==='SOLANA',sx=thin?.749:1;
 const draw=(x,y,z,X,Y,Z,m)=>d(x*sx,y,z,X*sx,Y,Z,m);
 const title=raised(draw,c,0,y+.105*pitch,f.b+.719,pitch*.76,.12);
 if(thin)for(const g of title){
  g.w=Math.round(g.w*sx);g.a=Math.round(g.a*sx);
 }
 for(const g of title)for(const row of g.stock){
  row[6]=f.paint===27||f.style==='theatre'?52:50;
  row[8]=.085;
  // These opal letters have their own gas. A generic lamp finish would
  // also run the pressure-cracking pass on intact glass.
  if(!stripHotel(f))row[10]=3;
 }
 // Keep the existing cutting rows and their exact mass. Set the type
 // higher and taller within the recess, with extra blank space at the
 // foot of the five-storey Marlin where the palm crowns obscure it.
 let seat=Math.floor((y+.16)/H);
 if(stripHotel(f)){
  const length=f.name.length*pitch,room=f.floors*H+1.17-3.72;
  const sy=Math.min(1.91,room/length),sx=f.paint===63?1.082:1.197;
  const foot=3.72+(room-sy*length)*.76;
  const Y=t=>Math.round((yAt(0)+foot)*80+(t-(yAt(0)+3.52)*80)*sy);
  const Z=t=>Math.round(f.z*80+(t-f.z*80)*sx);
  for(const g of title)for(const a of g.stock){
   const area=(a[5]-a[2])*(a[4]-a[1]);
   a[0]+=10;a[3]+=10;
   a[1]=Y(a[1]);a[4]=Y(a[4]);a[2]=Z(a[2]);a[5]=Z(a[5]);
   a[8]*=area/((a[5]-a[2])*(a[4]-a[1]));
  }
  seat=Math.floor((foot+(y-3.52+pitch*.5)*sy)/H);
 }
 const node=fit(s,f,d,seat,'fixture','illuminated sign');
 if(node&&f.name==='SOLANA'){
  mountTitle(s,node,f.side,title);
  s.dials.fixed.get(node.id).press=true;
 }
}

// Ribbed opal wall lantern and a ceramic jardinière at the foot of
// each pier. The transom, open leaf and clear width remain untouched.
export function porch(d,e,z){
 const x=e*2.025,k=z+.115,X=e*2.31,Z=z+.53;
 d(x-.097,1.39,z,x+.097,2.167,z+.067,55);
 cylinder(d,x,1.395,k,.092,.08,55,7);
 cylinder(d,x,1.475,k,.077,.59,18,7);
 cylinder(d,x,2.065,k,.092,.08,55,7);
 for(const side of [-1,1]){
  const u=x+side*.052;
  d(u-.009,1.475,k+.052,u+.009,2.065,k+.082,55);
 }
 cylinder(d,X,0,Z,.221,.043,55,10);
 cylinder(d,X,.043,Z,.239,.159,41,12);
 cylinder(d,X,.202,Z,.257,.171,41,12);
 cylinder(d,X,.373,Z,.279,.152,41,12);
 cylinder(d,X,.525,Z,.292,.039,41,12);
 cylinder(d,X,.564,Z,.252,.024,2,10);
 d(X-.022,.588,Z-.022,X+.022,1.21,Z+.022,8);
 for(let j=0;j<6;j++){
  const theta=j*2.4,u=X+.2541*Math.cos(theta),v=Z+.2541*Math.sin(theta);
  const y=1.21*(.74+.097*j);
  d(u-.16,y-.2057,v-.1677,u+.16,y+.2662,v+.1677,j%2?42:14);
 }
}

export function finials(s,f){
 const d=floorPen(f,f.floors),z=f.b;
 const cap=crest(f);
 if(cap){
  // Each stair of the crown is a folded casing. The tall inner flutes
  // spring from the bracket and the outer steps sit on the roof brow.
  const [h,rise,,,reach,ratio]=cap;
  const edge=[1.045,cheeks,1.815,1.815+(reach-1.815)*.38,reach];
  const tops=[h-.1875,h-.45,rise+(h-rise)*(.19+ratio),rise+(h-rise)*ratio];
  for(const e of [-1,1]){
   const side=(l,y,v,r,Y,V,m)=>d(e>0?l:-r,y,z+v,e>0?r:-l,Y,z+V,m);
   side(1.12,.26,-.064,cheeks,.41,.0525,6);
   for(let j=0;j<4;j++){
    const t=tops[j],front=.535-j*.09;
    const a=side(edge[j],j?rise:.025,.0525,edge[j+1],t,front,j===3?f.paint:41);
    a[8]=cap[7];
    side(edge[j],t,.0525,edge[j+1],t+.0625,front+.045,j<2?55:41);
   }
   side(1.1625,.092,.535,1.2625,h-.1875,.5625,54);
  }
  fit(s,f,d,f.floors,'trim','Crown',1,true);
  return;
 }
 // Sculpted skyline, stepped central blade and horizontal incisions.
 const h=f.style==='theatre'?1.94:1.54;
 for(const e of [-1,1]){
  d(e*1.36-.24,.26,z-.064,e*1.36+.24,.41,z+.0525,6);
  for(let k=0;k<3;k++){
   const l=1.05+k*.2875;
   const x=e*(l+.14375);
   const height=h-.31-k*.305;
   d(x-.14375,.02,z+.0525,x+.14375,height,z+.48,41);
   d(x-.14375,height,z+.0525,x+.14375,height+.061,z+.48,55);
  }
  const a=e*1.9125,b=e*(f.a-.32);
  for(let k=0;k<3;k++)
   d(Math.min(a,b),.077+k*.11,z+.0525,Math.max(a,b),.148+k*.11,z+.278,k?f.paint:41);
 }
 fit(s,f,d,f.floors,'trim','Crown',1,true);
}
