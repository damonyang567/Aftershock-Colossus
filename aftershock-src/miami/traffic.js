// The open car on Ocean Drive and the cars in the valet lines use the same
// driving, sheet-metal and section-cutting systems as the rest of the city.
import {valetX,valetZ} from './card.js';
import {car,truck} from '../solid/vehicle.js';
import {works,tyre} from '../solid/coach.js';
import {Part} from '../solid/part.js';
import {environment} from '../solid/conditions.js';
import {stock} from '../solid/kit.js';
import {mass,merge} from '../solid/runs.js';
import {compact,sheet,section,saloonShapes} from '../solid/saloon.js';

// The folded roof sits behind the shoulders, with two low fairings
// and a continuous return to the luggage lid at the back.
const deckX=t=>-1.475+t*1.15;
function deckY(t,z){
 const q=Math.abs(z),a=(q-.382)/.269;
 const bow=Math.max(0,1-a*a);
 return .976-.074*t-.067*(q/.8)**4+.078*t*t*(3-2*t)*bow*bow;
}
// Sweep a raised, tapering fender into the round headlight. Every station
// carries its own tangent, down to the folded chrome bezel, gasket and
// convex fluted glass. The half-width aft of the lamp overlaps the hood.
function lampDie(hand){
 const q=section(),steps=28,tip=.001;
 const profile=[
  [1.04,.831,.123,.044,0],[1.215,.844,.171,.066,0],
  [1.46,.846,.191,.107,0],[1.81,.829,.203,.158,0],
  [2.10,.798,.208,.193,0],[2.30,.777,.197,.196,0],
  [2.383,.766,.183,.184,0],[2.406,.764,.176,.176,0],
  [2.413,.764,.169,.169,56],[2.426,.764,.167,.167,54],
  [2.445,.764,.161,.161,54],[2.453,.764,.151,.151,54],
  [2.45,.764,.142,.142,54],[2.438,.764,.135,.135,56],
  [2.439,.764,.13,.13,50],[2.451,.764,.115,.115,50],
  [2.461,.764,.088,.088,50],[2.469,.764,.059,.059,50],
  [2.473,.764,.028,.028,50],[2.474,.764,tip,tip,50]
 ];
 const rings=profile.map(([x,y,w,h],i)=>{
  const a=profile[Math.max(i-1,0)],b=profile[Math.min(i+1,profile.length-1)];
  return Array.from({length:steps},(_,j)=>{
   const t=j*Math.PI*2/steps,sy=Math.sin(t),cz=Math.cos(t);
   const slope=(b[1]-a[1]+(b[3]-a[3])*sy)*sy+(b[2]-a[2])*cz*cz;
   return q.point([x,y+h*sy,hand*(.629+w*cz)],[-slope,(b[0]-a[0])*sy,hand*(b[0]-a[0])*cz]);
  });
 });
 for(let i=1;i<rings.length;i++)for(let j=0;j<steps;j++){
  const a=rings[i-1],b=rings[i],k=(j+1)%steps;
  q.face(a[j],a[k],b[k],b[j],profile[i-1][4],10);
 }
 return compact(q);
}
// Close a short run of rings. The end plugs carry their own normals.
function surround(q,rows,end,material){
 const n=rows[0].length;
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
  const a=rows[i-1],b=rows[i],k=(j+1)%n;
  q.face(a[j],a[k],b[k],b[j],material(i,j),10);
 }
 for(const i of [0,rows.length-1]){
  const a=rows[i].map(k=>q.point(q.points[k],[0,i?1:-1,0]));
  for(let j=1;j<n-2;j+=2)q.face(a[0],a[j],a[j+1],a[j+2],end,10);
 }
}
// A narrow curved post follows the laminated screen right up to the
// header. Its front bead has a chrome face and a separate rubber return.
function post(c,hand){
 const q=section(),low=Math.round(c.base*80)/80,rise=c.cap-low;
 const rows=[0,.24,.51,.75,.848,.903,.959,1].map(t=>{
  const bow=Math.max(0,(t-.849)/.151);
  const x=c.hood+(c.A-c.hood)*t+.051*t*(1-t)-.048*bow*bow-.039;
  const y=low+rise*t,z=c.W-.107-t*(.12+.046*t);
  const dx=c.A-c.hood+.051*(1-2*t)-.096*bow/.151;
  const dz=-.12-.092*t;
  return [[.046,0,1,0],[.038,.02,.64,.76],[.003,.027,0,1],[-.038,.019,-.59,.81],
   [-.049,0,-1,0],[-.038,-.021,-.56,-.83],[.003,-.026,0,-1],[.038,-.021,.58,-.81]]
   .map(([a,b,nx,nz])=>q.point([x+a,y,hand*(z+b)],[nx,-(dx*nx+dz*nz)/rise,hand*nz]));
 });
 surround(q,rows,54,(i,j)=>j>=3&&j<=5?56:54);
 return compact(q);
}
// Both upholstered backs remain independently cuttable and removable.
function seatBack(hand){
 const q=section();
 const rows=[[.517,-.066,.22,.053,-.14],[.602,-.079,.229,.057,.11],
  [.837,-.129,.223,.056,.23],[.936,-.148,.214,.054,.34],
  [.973,-.158,.192,.043,1.17],[.985,-.161,.152,.018,4]].map(([y,x,w,r,tilt])=>
  [[.82,0,1,0],[1,.68,.99,-.14],[.91,.89,.8,.62],[.04,1,0,1],[-.83,.86,-.84,.54],[-1,.53,-1,0],
   [-1,0,-1,0],[-1,-.53,-1,0],[-.83,-.86,-.84,-.54],[.04,-1,0,-1],[.91,-.89,.8,-.62],[1,-.68,.99,.14]]
   .map(([a,b,nx,nz])=>q.point([x+a*r,y,hand*.382+b*w],[nx,tilt+.043*nx,nz])));
 surround(q,rows,39,()=>39);
 return compact(q);
}
function chromeBumper(hand){
 const rows=[];
 for(let i=0;i<=14;i++){
  const t=1-(1-i/14)**1.5,z=.182+.668*t,x=2.566-.043*t*t-.201*t**6;
  rows.push([[-.055,.321],[-.013,.333],[0,.353],[.004,.391],[-.01,.413],[-.047,.43]]
   .map(([a,y])=>[x+a,y+.021*t*t,hand*z]));
 }
 const q=sheet(rows,[-.036,0,0],10,()=>54,null,{rolled:true});
 const guard=[[.283,.57,-1.2],[.309,1,-.17],[.472,1,.19],[.503,.53,1.7]].map(([y,r,h])=>
  [[1,-.53],[1,.53],[.57,1],[-.63,1],[-1,.48],[-1,-.48],[-.63,-1],[.57,-1]]
   .map(([dx,dz])=>q.point([2.568+.044*r*dx,y,hand*(.497+.026*r*dz)],[dx,h,hand*dz])));
 surround(q,guard,54,(i,j)=>i===2&&!j?56:54);
 return compact(q);
}
// A rolled radiator shell bends back under the headlamps. The polished
// lip, black recessed core and bright teeth are one removable assembly.
function radiator(){
 const q=section();
 const span=[-.427,-.421,-.407,-.38,-.32,-.22,-.11,0,.11,.22,.32,.38,.407,.421,.427];
 const rows=span.map(z=>{
  const t=z/.427,k=t*t,end=k**5,low=.512+.022*k+.064*end,high=.721-.022*k-.045*end;
  const x=2.438-.018*k,side=.084*t;
  return [
   [-.041,low+.01,-1,-.55],[.009,low,.21,-1],[.027,low+.006,.91,-.43],
   [.029,low+.017,.96,.25],[.016,low+.024,.19,1],[0,low+.029,1,.19],
   [0,high-.027,1,-.19],[.017,high-.023,.24,-1],[.032,high-.013,1,-.23],
   [.026,high-.003,.72,.75],[.003,high,.13,1],[-.041,high-.006,-1,.55]
  ].map(([dx,y,nx,ny])=>q.point([x+dx,y,z],[nx,ny,side*nx+(ny>0?.105:.122)*t+end*t*.94]));
 });
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length,chrome=j<4||j>6&&j<11||i===1||i===rows.length-1;
   q.face(a[j],b[j],b[k],a[k],chrome?54:56,10);
  }
 }
 for(const i of [0,rows.length-1]){
  const a=rows[i].map(k=>q.point(q.points[k],[0,0,i?1:-1]));
  for(let j=0;j<5;j++)q.face(a[j],a[j+1],a[10-j],a[11-j],54,10);
 }
 // One continuous crossbar bows out in front of the teeth. Its return
 // is buried under the lip on either end.
 const rail=[-1,-.7,-.35,0,.35,.7,1].map(t=>{
  const x=2.47-.014*t*t,y=.612+.005*t*t,z=.389*t;
  return [[-.024,-.01,-.4,-1],[-.004,-.011,.76,-.65],[0,.004,.98,.2],
   [-.006,.011,.51,.85],[-.024,.009,-.44,1]].map(([a,b,nx,ny])=>q.point([x+a,y+b,z],[nx,ny,.072*t]));
 });
 for(let i=1;i<rail.length;i++)for(let j=0;j<5;j++){
  const a=rail[i-1],b=rail[i],k=(j+1)%5;
  q.face(a[j],a[k],b[k],b[j],54,10);
 }
 // Each tooth has two facets. Its backing is buried inside the core.
 for(let n=-9;n<=9;n++){
  const z=n*.035,t=z/.315,x=2.453-.014*t*t;
  const a=q.point([x-.021,.54+.039*t**6,z-.006],[.25,0,-1]);
  q.point([x+.006,.54+.039*t**6,z],[1,0,0]);
  q.point([x-.021,.54+.039*t**6,z+.006],[.25,0,1]);
  q.point([x-.021,.697-.028*t**4,z-.006],[.25,0,-1]);
  q.point([x+.006,.697-.028*t**4,z],[1,0,0]);
  q.point([x-.021,.697-.028*t**4,z+.006],[.25,0,1]);
  q.face(a,a+1,a+4,a+3,54,10);q.face(a+1,a+2,a+5,a+4,54,10);
 }
 return compact(q);
}
// The small bronze wings follow the actual rolled leading edge, clear
// of the radiator bead. Keep the ornament separate from the bonnet.
function crest(){
 const rows=[-1,-.55,-.18,0,.18,.55,1].map(t=>{
  const a=Math.abs(t),x=2.375-.106*a,y=.757+.026*a,z=t*.152;
  const width=.032-.028*a;
  return [[x-width,y+.002,z],[x,y+.006,z],[x+width*.39,y-.009,z]];
 });
 return compact(sheet(rows,[0,-.018,0],10,()=>55,null,{rolled:true}));
}
function header(){
 const rows=Array.from({length:13},(_,i)=>{
  const t=i/6-1,z=t*.64,x=.379-.055*t*t,y=1.364-.026*t*t;
  return [[x+.011,y-.029,z],[x+.018,y-.014,z],[x+.015,y+.002,z],
   [x+.003,y+.009,z],[x-.035,y+.006,z]];
 });
 return compact(sheet(rows,[-.009,-.012,0],10,(i,j)=>j?54:56,null,{rolled:true}));
}
// Crown the existing hood a further 11 mm between the fenders. Apply
// the same displacement to the inner sheet and transform the normal
// by its slope so the long reflected stripes bend with the pressing.
// Reuse the original topology and only form the four orientations once.
function crownHood(die){
 const q=section(),p=die.points;
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2],n=die.normal[0][i/3];
  const u=Math.max(0,Math.min(1,(x-1.05)/1.32)),v=z/.535;
  const a=4*u*(1-u),b=Math.max(0,1-v*v);
  const lift=.011*a*a*b*b;
  const dx=.088*a*b*b*(1-2*u)/1.32,dz=-.044*a*a*b*v/.535;
  const up=n<<16>>24;
  q.point([x,y+lift,z],[(n<<24>>24)-up*dx,up,(n<<8>>24)-up*dz]);
 }
 const hood=compact(q);
 hood.quads=die.quads;
 return hood;
}
// The die is identical on both sides of the street and across replays.
// Its stable model key keeps the worker cache bounded after a round reset.
const roadsters=[];
let dies;
function speedsterDies(model){
 if(dies)return dies;
 // The closed steel pressing has the same tyre and loaded footprint as
 // the alloy wheel. Its outer dish takes polished chrome on the roadster.
 const shapes=saloonShapes(model,true,new Map());
 shapes[0]=crownHood(shapes[0]);
 const rows=Array.from({length:9},(_,j)=>Array.from({length:25},(_,k)=>{
  const z=(k-12)/15;
  return [deckX(j/8),deckY(j/8,z),z];
 }));
 // The third die now covers a folded top, leaving the cabin completely
 // open. Damage to a single piece retires that die independently.
 shapes[2]=compact(sheet(rows,[0,-.036,0],10,null,null,{rolled:true,liner:true}));
 shapes[11]=radiator();shapes[12]=header();shapes[13]=crest();
 shapes[14]=lampDie(-1);shapes[15]=lampDie(1);
 shapes[22]=chromeBumper(-1);shapes[23]=chromeBumper(1);
 shapes[24]=post(model,-1);shapes[25]=post(model,1);
 shapes[26]=seatBack(-1);shapes[27]=seatBack(1);
 dies=shapes;return dies;
}
function speedsterPart(a,c){
 const id=a[10]&31;
 if(a[10]>>>12)return a[10]>>>12;
 if(id===4)return 3;
 if(id===2||id===3)return a[4]-a[1]<=8?id-1:0;
 if(id===12||id===28)return a[6]!==29&&a[9]?5+a[9]:0;
 if(id===6)return 17;
 if(id===9)return 12;
 if(id===24)return 22;
 const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
 const right=c.u*z-c.v*x>0?1:0,along=c.u*x+c.v*z;
 if(id===21||id===22||id===1&&a[6]===c.paint&&a[4]-a[1]===1)return 4+right;
 if(id===25||id===5)return along>0?10:11;
 if(id===10&&a[6]===54&&along>2.36&&along<2.426&&Math.abs(c.u*z-c.v*x)<.405)return 12;
 if(id===19)return 25+right;
 if(id===15)return 18+right;
 if(id===7||id===8)return 15+right;
 if(id===11||id===27)return 20+right;
 if(id===10&&along<c.tail+.23)return a[4]-a[1]<4?22:20+right;
 if(id===10&&a[6]===56&&along>c.nose-.32&&Math.abs(c.u*z-c.v*x)>.3)return 15+right;
 return 0;
}
function openCabin(d,paint,key){
 // Physical sections of the same twin nacelles drawn by speedsterDies.
 // The bodywork and cabin bulkhead all detach with the car.
 for(let i=0;i<16;i++){
  const a=i/16,b=(i+1)/16;
  for(let j=-16;j<16;j++){
   const z=j*.05,y=deckY((a+b)*.5,z+.025);
   const h=d(deckX(a),y-.05,z,deckX(b),y,z+.05,paint,5.75);
   h[10]=key+4;
  }
 }
 d(-.4,.36,-.756,-.331,.914,.756,11,9);
 d(-.33,.418,-.74,-.307,.884,.74,39,4.5);
 // Keep the header tangent to the screen instead of a flat visor.
 const trim=(...args)=>{const p=d(...args);p[10]=key+10;return p;};
 for(let i=-8;i<8;i++){
  const z=(i+.5)*.08,t=(z/.64)**2,x=.379-.055*t,y=1.364-.026*t;
  trim(x-.038,y-.015,i*.08,x+.014,y+.009,(i+1)*.08,54,5)[10]+=13<<12;
  trim(x-.026,y-.029,i*.08,x+.003,y-.015,(i+1)*.08,56,3)[10]+=13<<12;
 }
 // Small bright teeth sit in front of a recessed, dark radiator.
 for(let i=-9;i<=9;i++){
  const z=i*.035,t=Math.abs(i)/9,x=2.451-.013*t*t;
  trim(x-.019,.543+.037*t**5,z-.006,x+.006,.698-.032*t*t,z+.006,54,3.1)[10]+=12<<12;
 }
 trim(2.446,.602,-.365,2.468,.621,.365,54,5.8)[10]+=12<<12;
 trim(2.46,.612,-.054,2.482,.655,.054,55,3.8);
 for(const k of [-1,1]){
  const group=(k<0?15:16)<<12,bar=(k<0?23:24)<<12;
  const panel=(a,b,z,c,e,Z,m,g)=>{const v=trim(a,b,k>0?z:-Z,c,e,k>0?Z:-z,m,6);v[10]+=g;};
  for(let i=0;i<4;i++){
   const t=(i+.5)*.25,x=2.375-.106*t,y=.757+.026*t;
   panel(x-.036,y-.02,i*.038,x+.016,y+.004,(i+1)*.038,55,14<<12);
  }
  for(let i=0;i<10;i++){
   const t=(i+.5)/10,r=.066+.09*t,h=.904+.062*t+.052*Math.sin(Math.PI*t);
   // Only the outer skin occupies the space over the factory hood.
   panel(1.05+i*.136,h-(i?.042:.061),.629-r,1.186+i*.136,h,.629+r,paint,group);
  }
  panel(2.333,.809,.512,2.394,.957,.746,paint,group);
  for(let j=-13;j<13;j++){
   const y=(j+.5)*.0125,r=Math.sqrt(.168**2-y*y);
   const g=Math.sqrt(Math.max(0,.132**2-y*y)),a=.764+j*.0125;
   if(g){
    panel(2.391,a,.629-r,2.451,a+.0125,.629-g,54,group);
    panel(2.391,a,.629-g,2.472,a+.0125,.629+g,50,group);
    panel(2.391,a,.629+g,2.451,a+.0125,.629+r,54,group);
   }else panel(2.391,a,.629-r,2.451,a+.0125,.629+r,54,group);
  }
  for(let j=0;j<12;j++){
   const t=(j+.5)/12,z=.182+j*.0557,x=2.566-.043*t*t-.201*t**6;
   panel(x-.071,.324,z,x,.427,z+.0557,54,bar);
  }
  // Vertical overriders and swept brightwork over the rocker.
  panel(2.535,.283,.475,2.602,.503,.519,54,bar);
  panel(2.597,.318,.483,2.612,.472,.511,56,bar);
  panel(-1.066,.302,.86,1.052,.33,.888,54,0);
  panel(-1.725,.738,.872,1.723,.754,.896,54,0);
 }
 // Rear-view mirror, handbrake, polished selector and leather armrest.
 d(.216,1.275,-.014,.357,1.343,.014,56,6);
 d(.187,1.215,-.121,.243,1.286,.121,56,4);
 d(.178,1.226,-.112,.187,1.276,.112,54,3);
 d(-.254,.513,-.099,.076,.646,.099,39,7);
 d(.115,.517,.071,.39,.549,.112,37,8);
 d(.322,.517,-.049,.358,.657,-.013,54,4);
 d(.299,.641,-.071,.381,.712,.009,56,8);
 for(const sign of [-1,1]){
  const z=sign*.382;
  // Door inserts, saddle piping, pulls and the narrow polished sill.
  const v=sign*.745;
  d(-.326,.418,v-.03,.818,.816,v+.03,39,5.9);
  d(-.312,.817,v-.02,.814,.846,v+.02,40,4.3);
  d(.229,.67,v-.054,.437,.703,v+.054,54,4.6);
  d(-.317,.854,v-.018,.807,.88,v+.018,54,5.64);
  for(const edge of [-1,1])
   d(-.083,.524,z+edge*.202-.021,.352,.57,z+edge*.202+.021,40,4.6);
 }
}

// Each 12.5 mm slice of the windscreen remains independently cuttable.
// The ten facets of the open car track the outside of the slim posts.
// Enclosed cars retain three sections and the optical crown in panePoint.
function glass(d,c,key,original){
 const panes=[];
 const lo=Math.round(c.base*80),top=Math.round(c.cap*80);
 const cuts=c.open?[-1,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,1]:[-1,-.4,.4,1];
 for(const dir of [1,-1]){
  if(dir<0&&c.open)continue;
  for(let j=lo;j<top;j++){
   const t=(j+.5-lo)/(top-lo),w=c.W-.124-t*(.12+.046*t);
   const turn=.048*Math.max(0,(t-.849)/.151)**2;
   const x=dir>0?c.hood+(c.A-c.hood)*t+.051*t*(1-t)-turn:c.back+(c.C-c.back)*t-.076*t*(1-t)+turn;
   if(c.open)for(const hand of [-1,1]){
    const z=hand*(w+.017);
    d(x-.072,j/80,z-.026,x+.008,(j+1)/80,z+.026,54,6)[10]=key+19;
    d(x-.088,j/80,z-.019,x-.072,(j+1)/80,z+.019,37,3)[10]=key+19;
   }
   for(let k=1;k<cuts.length;k++){
    const a=cuts[k-1],b=cuts[k],p=x+dir*(.026-.014*(a+b)**2);
    const h=d(p-.019,j/80,a*w,p+.018,(j+1)/80,b*w,47,3.16);
    h[10]=key+(dir>0?17:16);panes.push(h);
   }
  }
 }
 d.weigh(panes,original);
}
function passenger(s,x,z,side,paint,body=''){
 const finishes=s.finishes??=[],key=2048+32*(finishes.length/16);
 const open=body==='open',taxi=paint===31,wagon=body==='estate';
 return car({finishes,add(kind,source,frame,seat,opt){
  const [,,u,v,W,nose,tail,roof,front,rear,A,C,base,cap,back,hood]=finishes.slice(-16);
  const model={W,nose,tail,roof,front,rear,A,C,base,cap,back,hood,paint,open};
  const d=works(x,0,z,side),runs=[];
  if(open){
   // The top of an open car is the cap of the windshield. Store that
   // actual height so the finish follows the car even if slots move.
   finishes[finishes.length-9]=cap;
   d.dark=true;d.skin=(a,type)=>{if(a)a[10]=key+type;return a;};
   let wheel=0;
   for(const at of [rear,front])for(const k of [-1,1])tyre(d,at,k*(W-.113),.327,wheel++);
   runs.push(...d.take());
  }
  let original=0;
  for(const a of source){
   const id=a[10]&31;
   if(open&&(id===4||id===7||id===8||id===12||id===16||id===18||id===19||id===20||id===28))continue;
   // Only the front pair of door pulls survives on the two-seater.
   if(open&&(id===1&&a[6]===56||id===10&&a[6]===54)&&a[1]>=56&&a[4]<=62){
    const along=((a[0]+a[3])/160-x)*u+((a[2]+a[5])/160-z)*v;
    if(along>-.94&&along<-.77)continue;
   }
   if(open&&id===10&&a[6]===56&&((a[0]+a[3])/160-x)*u+((a[2]+a[5])/160-z)*v>2.04)continue;
   if(id===16||id===17){original+=mass(a);continue;}
   if(open&&!a[10]&&a[1]>=30){
    const along=((a[0]+a[3])/160-x)*u+((a[2]+a[5])/160-z)*v;
    // Low-backed ivory buckets in place of the rear bench, modern
    // head restraints and their sliding posts.
    if(along<-.4&&(a[6]===46||a[6]===54||a[6]===37))continue;
    if(along>-.24&&along<-.109&&a[1]>=72&&(a[6]===54||a[6]===37))continue;
    if(a[6]===46){
     a[6]=39;a[8]*=148/215;
     if(a[1]>=42){
      const right=((a[2]+a[5])/160-z)*u-((a[0]+a[3])/160-x)*v>0;
      a[10]=key+10+((right?28:27)<<12);
     }
    }
   }
   runs.push(a);
  }
  glass(d,model,key,original);
  runs.push(...d.take());
  if(open){
   openCabin(d,paint,key);
   runs.push(...merge(stock(d.take(),runs)));
  }
  const n=s.add(kind,runs,frame,seat,open?{...opt,tag:'Ocean Drive roadster'}:opt);
  if(open)n.coach=roadsters[paint]??={model,make:speedsterDies,group:speedsterPart};
  return n;
 }},x,z,side,paint,taxi,wagon);
}

function drawFleet(s){
 // The convertible waits at the promenade, leaving the Solana's
 // entrance and cafe clear. Its door is within reach of the crossing.
 passenger(s,valetX,valetZ,3,33,'open');
 passenger(s,39.3375,-19.875,3,31);
 passenger(s,48.65,-4.625,1,34);
 passenger(s,48.575,36.25,1,32,'estate');
 passenger(s,39.4625,-59.5,3,56);
 passenger(s,48.55,-79,1,34,'open');
 passenger(s,39.425,112.5,3,35,'estate');
 // Collins, the yacht club, Bayfront and the bridge to the villa keys.
 passenger(s,7.3625,-5.5,3,31);
 passenger(s,14.55,54,1,32,'open');
 passenger(s,-24.3625,38.75,1,31);
 passenger(s,-41.5,11.4125,2,36,'estate');
 passenger(s,-193.375,-12.25,1,34);
 passenger(s,-200.675,43.25,3,56);
 passenger(s,11.5,-189.375,0,33,'open');
 // The boulevard turnouts and the two bridge approaches are through
 // routes. Keep the complete swept width of the intersection clear.
 passenger(s,-288.4875,-19,1,33,'open');
 passenger(s,-295.6,47,3,34,'estate');
 passenger(s,-334.6,-72,3,31);
 passenger(s,-364.5,-115,1,56);
 passenger(s,-327.5,92,1,32);
 passenger(s,-193.45,-272,1,34);
 passenger(s,49.525,-280,1,33,'open');
 passenger(s,-31.52,-327,3,32,'estate');
 passenger(s,-31.5,334,3,33,'open');
 passenger(s,-200.55,276,3,34);
 passenger(s,-63.4875,232,3,56);
 passenger(s,148.625,279,1,31);
 passenger(s,198.4875,326,3,33,'open');
 passenger(s,252.5,228,1,32);
 // Keep the vans in loading zones, away from the centre of a causeway.
 for(const [x,z,side] of [[-109.1,20.425,0],[-106.2,-46.4,2],[-31.4,95,3],[14.45,-122,1],[-231.6,61,1],[7.55,-69.5,3]])
  truck(s,x,z,side);
}

// Save just one packed, undamaged drawing. Replays and five-minute resets
// receive new parts and independent physics, without rebuilding 85,000
// wheel, door and glass sections. Never retain a world, pose or live seat.
let drawing;
const copyDrive=d=>({...d,origin:d.origin.slice()});
const copyMass=a=>({...a,bounds:a.bounds.slice()});
export function traffic(s){
 if(s.finishes?.length||s.vanForms?.length||s.parcelPlates||!s.stock?.stamp)return drawFleet(s);
 const density=environment.book.density;
 if(drawing&&drawing.density.every((kg,i)=>kg===density[i])){
  const start=s.stock.stamp(drawing.table);
  if(start<0)return drawFleet(s);
  s.finishes=drawing.finishes.slice();s.vanForms=drawing.vans.slice();
  s.parcelPlates=drawing.plates;
  for(const a of drawing.cars){
   const n=new Part(s.nodes.length,'vehicle',null,0,copyMass(a.data),a,a.base);
   n.from=start+a.from;n.size=a.size;n.table=s.stock;n.drive=copyDrive(a.drive);
   if(a.coach)n.coach=a.coach;
   s.nodes.push(n);
  }
  return;
 }
 const start=s.stock.used,first=s.nodes.length;
 drawFleet(s);
 const cars=s.nodes.slice(first);
 if(cars.some(n=>n.table!==s.stock||!n.drive||n.own))return;
 drawing={density:density.slice(),table:s.stock.drawing(start),finishes:s.finishes.slice(),
  vans:s.vanForms.slice(),plates:s.parcelPlates,
  cars:cars.map(n=>({from:n.from-start,size:n.size,tag:n.tag,base:n.base,
   data:copyMass(n.data),coach:n.coach,drive:copyDrive(n.drive)}))};
}
