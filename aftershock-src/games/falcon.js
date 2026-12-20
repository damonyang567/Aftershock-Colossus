// H-09 Kestrel. All dimensions in metres. The hard points used by the
// flight model are also the holes in the pylons here. Flight direction -Z.
import {hull,rack,onWing,flightTime,glide,throttle} from './airlane.js';
export const jetRows=12;
export function buildJet(dst,start){
 let head=start;
 const skin=1,spine=2,rim=3,glass=4,deck=5,soot=6,titanium=7,throat=8,fire=9,
  vermilion=10,nav=11,beacon=12,fin=13,intake=14,mark=15;
 const add=(a,b,u=1)=>[a[0]+b[0]*u,a[1]+b[1]*u,a[2]+b[2]*u];
 const sub=(a,b)=>add(a,b,-1);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
 function vertex(p,n,m,t=0){
  dst[head++]=p[0];dst[head++]=p[1];dst[head++]=p[2];dst[head++]=m;
  dst[head++]=n[0];dst[head++]=n[1];dst[head++]=n[2];dst[head++]=t;
 }
 function tri(a,b,c,m,t=0){
  const n=unit(cross(sub(b,a),sub(c,a)));
  vertex(a,n,m,t);vertex(b,n,m,t);vertex(c,n,m,t);
 }
 function quad(a,b,c,d,m,t=0){tri(a,b,c,m,t);tri(c,d,a,m,t);}
 // Loft independently finished transverse frames, smoothing along their
 // contours. The root and the tip remain capped with flat faces.
 function loft(r,m,N=16,square=1,caps=3){
  const warp=t=>Math.sign(t)*Math.abs(t)**square;
  const rings=r.map(([z,x,y,w,h])=>Array.from({length:N},(_,i)=>{
   const p=i*Math.PI*2/N;
   return [x+w*warp(Math.cos(p)),y+h*warp(Math.sin(p)),z];
  }));
  for(let j=0;j<r.length;j++)for(let i=0;i<N;i++){
   let a=rings[j],u=sub(a[(i+1)%N],a[(i+N-1)%N]);
   let v=sub(rings[Math.min(r.length-1,j+1)][i],rings[Math.max(0,j-1)][i]);
   a[i].n=unit(cross(u,v));
  }
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j];
   for(let i=0;i<N;i++){
    const k=(i+1)%N;
    for(const p of [a[i],a[k],b[k],b[k],b[i],a[i]])vertex(p,p.n,r[j][5]||m,r[j][6]||0);
   }
  }
  for(const j of [0,r.length-1])if(caps&(j?2:1)){
   const [z,x,y]=r[j],a=rings[j];
   for(let i=0;i<N;i++)tri([x,y,z],a[i],a[(i+1)%N],r[j][7]||m);
  }
 }
 function rod(a,b,r,m,k=8){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[0])<.85?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const circle=(p,i)=>add(add(p,u,r*Math.cos(i*2*Math.PI/k)),v,r*Math.sin(i*2*Math.PI/k));
  for(let i=0;i<k;i++){
   const A=circle(a,i),B=circle(a,i+1),C=circle(b,i+1),D=circle(b,i);
   quad(A,B,C,D,m);tri(b,D,C,m);
  }
 }
 // Wing profiles with a separate leading edge, control gap, trailing
 // lip and closeout face. The same section rotated up builds the fins.
 function foil(rows,up,m){
  const slices=rows.map(([x,y,a,b,h,slope=0])=>{
   const p=[];
   for(const [f,l] of [[0,0],[.012,.42],[.095,.836],[.32,1],[.692,.596],[.758,.476],[.767,.321],[.778,.416],[1,.074],[1,-.096],[.69,-.529],[.324,-.732],[.087,-.627],[.012,-.229]]){
    const t=l*h+f*slope;
    p.push([x+up[0]*t,y+up[1]*t,a+(b-a)*f]);
   }
   return p;
  });
  for(let j=1;j<slices.length;j++){
   const a=slices[j-1],b=slices[j];
   for(let i=0;i<a.length;i++){
    const z=(i+1)%a.length;
    quad(a[i],b[i],b[z],a[z],i===5||i===6?soot:i===0||i===13?rim:rows[j][6]||m,i===7?1:0);
   }
  }
  for(const a of [slices[0],slices[slices.length-1]])for(let i=1;i<a.length-1;i++)tri(a[0],a[i],a[i+1],rim);
 }
 // Radome, shoulders, the main pressure hull and the tail sting.
 loft([[-8.51,0,-.224,.017,.017],[-8.19,0,-.193,.14,.126,rim],[-7.5,0,-.123,.337,.307,rim],
  [-6.69,0,-.068,.49,.466,rim],[-6.662,0,-.068,.489,.466,soot],[-6.1,0,-.032,.57,.523],
  [-5.31,0,.011,.683,.602],[-4.13,0,.053,.781,.638],[-2.58,0,.05,.885,.689],
  [-1.51,0,.06,1.021,.709],[-.5,0,.037,1.269,.749],[1.21,0,.041,1.345,.669],
  [2.5,0,.083,1.244,.479],[3.52,0,.1,.99,.321],[4.59,0,.069,.596,.216],
  [5.16,0,.037,.298,.147],[5.89,0,.105,.181,.13,spine],[6.15,0,.109,.062,.07,titanium]],skin,32,.81);
 // Antiglare surround, bubble, seat and the two canopy bows.
 loft([[-5.91,0,.4,.135,.069],[-5.1,0,.49,.493,.201],[-4.28,0,.587,.612,.258],
  [-2.4,0,.63,.671,.259],[-1.07,0,.651,.525,.292],[.72,0,.612,.371,.2],[2.92,0,.477,.281,.124],[4.64,0,.231,.077,.049]],spine,22);
 loft([[-5.41,0,.633,.21,.054],[-5.08,0,.705,.374,.227],[-4.31,0,.776,.491,.477],
  [-3.59,0,.81,.534,.612],[-2.77,0,.827,.529,.64],[-2.2,0,.821,.509,.577],
  [-1.66,0,.796,.472,.453],[-1.06,0,.786,.379,.109]],glass,32,.93);
 for(const [z,y,r,h,w] of [[-4.32,.776,.506,.495,.044],[-2.208,.821,.524,.593,.058],[-1.664,.796,.482,.466,.071]]){
  loft([[z-w,0,y,r,h],[z+w,0,y,r,h]],soot,28,.93,0);
 }
 rod([0,.899,-.8],[0,1.263,-.48],.028,soot);
 rod([0,.747,1.85],[0,1.133,2.11],.031,spine);
 rod([0,1.133,2.11],[0,1.171,2.13],.04,beacon);
 // Wide canted intakes and separated nacelles. Hot exhaust hardware is
 // layered over the cold skins. Every petal has a return and a slot.
 for(const side of [-1,1]){
  const ex=.874*side,ey=-.061;
  const polar=(a,r,z)=>[ex+r*Math.cos(a),ey+r*Math.sin(a),z];
  const nac=[[-3.252,side*.925,-.146,.503,.426,intake,0,soot],
   [-3.159,side*.931,-.139,.546,.486,rim],[-2.819,side*.933,-.137,.589,.586],
   [-1.82,side*.941,-.114,.644,.702],[-.47,side*.948,-.078,.71,.748],
   [.86,side*.92,-.047,.775,.775],[2.13,ex,ey,.792,.796],[3.32,ex,ey,.75,.751],
   [3.576,ex,ey,.742,.742,spine],[3.618,ex,ey,.741,.74,soot],
   [4.251,ex,ey,.702,.701,titanium],[4.347,ex,ey,.69,.693,soot],[4.495,ex,ey,.647,.65,titanium]];
  loft(nac,skin,28,.876,1);
  loft([[4.456,ex,ey,.653,.656],[4.723,ex,ey,.633,.632],[5.356,ex,ey,.546,.547]],soot,40,1,0);
  loft([[4.764,ex,ey,.551,.55,0,0,fire],[5.13,ex,ey,.509,.509],[5.439,ex,ey,.516,.516]],throat,40,1,1);
  for(let i=0;i<20;i++){
   const a=i*Math.PI*.1,b=a+Math.PI*.095,c=a+Math.PI*.0475;
   const p=polar(a,.671,4.496),q=polar(b,.671,4.496),r=polar(a+.009,.559,5.454),t=polar(b-.009,.559,5.454);
   const g=polar(c,.684,4.496),l=polar(c,.583,5.412);
   quad(p,g,l,r,titanium,i%3);quad(g,q,t,l,titanium,i%3);
   quad(r,l,t,polar(c,.518,5.413),rim);
   quad(polar(a+.007,.512,5.426),r,t,polar(b,.512,5.426),titanium);
   const A=polar(a+.117,.691,4.304),B=polar(a+.198,.691,4.304);
   quad(A,B,polar(a+.191,.652,4.859),polar(a+.124,.652,4.859),rim);
   quad(polar(a,.514,5.282),polar(a+.02,.517,5.282),polar(b,.368,4.8),polar(b-.05,.379,4.8),throat);
  }
  loft([[4.766,ex,ey,.146,.146],[5.017,ex,ey,.109,.109],[5.107,ex,ey,.036,.036]],throat,20,1,2);
  for(let i=0;i<4;i++){
   const y=ey-.286+i*.133;
   rod([ex-.411,y,-3.259],[ex+.411,y,-3.259],.018,spine,5);
  }
  // Dorsal fairing, leading extensions and the three stores stations.
  foil([[.5*side,.037,-5.29,2.38,.108],[1.254*side,.163,-3.71,2.71,.122],[2.447*side,.01,-.54,2.311,.094]],[0,1],skin);
  foil([[1.06*side,.008,-2.05,3.431,.216],[1.92*side,.045,-1.394,3.502,.176],
   [3.31*side,.063,-.002,3.31,.131],[4.712*side,.122,1.403,3.231,.082],
   [5.497*side,.178,2.136,3.114,.069],[5.781*side,.188,2.326,3.077,.058,0,vermilion]],[0,1],deck);
  const outer=side*5.757;
  loft([[1.797,outer,.18,.028,.028],[2.253,outer,.189,.069,.074],[3.109,outer,.19,.071,.071],
   [3.5,outer,.199,.031,.031,nav]],spine,10);
  rod([outer,.234,2.258],[outer,.236,2.457],.043,nav);
  // A split horizontal stabilizer and two outward-canted vertical tails.
  foil([[side*1.22,-.009,2.981,5.858,.127,.04],[side*1.782,.036,3.511,6.036,.099,.086],
   [side*3.319,-.142,5.115,5.829,.049,.027]],[0,1],deck);
  foil([[side*.973,.42,.995,5.342,.111],[side*1.24,1.215,1.938,5.523,.098],
   [side*1.806,2.891,3.926,5.69,.061],[side*1.863,3.061,4.095,5.707,.048,0,vermilion]],[.948*side,-.318],fin);
  loft([[3.956,side*1.85,3.012,.032,.039],[4.417,side*1.85,3.012,.082,.091],
   [5.548,side*1.85,3.012,.072,.076],[5.905,side*1.85,3.012,.043,.051,nav]],rim,10);
  // Mainplane actuators, boundary-layer vanes and small service covers.
  for(const x of [1.93,2.81,3.72,4.73]){
   const y=x*.028-.068;
   loft([[2.24,side*x,y,.049,.04],[2.996,side*x,y,.083,.097],[3.55,side*x,y+.04,.027,.039]],spine,8);
  }
  for(let i=0;i<7;i++){
   const z=.76+.155*i;
   const y=.699-.028*Math.abs(z-1.45);
   quad([side*.777,y,z],[side*1.212,y-.074,z],[side*1.207,y-.063,z+.059],[side*.78,y+.022,z+.059],soot);
  }
  for(let i=side>0?1:0;i<6;i+=2){
   const [x,y,z]=rack(i);
   const r=.143,h=.021+Math.abs(x)*.021;
   const front=z-.81,rear=z+.837;
   foil([[x,h,front-.11,rear+.26,r*.81],[x,y+.163,front+.32,rear+.053,r*.588]],[1,0],spine);
   loft([[front,x,y+.169,.037,.019],[front+.21,x,y+.169,.119,.073],
    [rear,x,y+.169,.117,.064],[rear+.23,x,y+.169,.041,.026]],rim,8,.47);
  }
 }
 return (head-start)/8;
}
export function writeJets(s,n,f,first){
 const list=s.status?.sorties,show=s.scout?.jet;
 if(!list&&!show)return n;
 function load(p,age,fire,gear,type,start,count){
  if(n+count>f.length/12||!Number.isFinite(p.x+p.y+p.z+p.dx+p.dy+p.dz+p.bank))return;
  for(let k=start;k<start+count;k++){
   const i=n++*12;
   f[i]=p.x;f[i+1]=p.y;f[i+2]=p.z;f[i+3]=age;
   f[i+4]=p.dx;f[i+5]=p.dy;f[i+6]=p.dz;f[i+7]=p.bank;
   f[i+8]=fire;f[i+9]=gear;f[i+10]=type;f[i+11]=k;
  }
 }
 function wing(p,shells){
  load(p,p.age,throttle(p.age),p.bank,4,first,jetRows);
  for(let i=0;i<6;i++){
   const d=shells?.[i];
   if(d?.end)continue;
   if(!d){
    const [x,y,z]=onWing(p,...rack(i));
    load({...p,x,y,z},0,0,-.03,0,1,7);
   }else{
    const v=glide(d,p.age);
    load(v,d.age,d.gas,d.heat,0,1,7);
   }
  }
 }
 if(show)wing(show);
 if(list)for(const q of list){
  if(q.age>405)continue;
  wing(hull(q.route,flightTime(s,q)),q.flight);
 }
 return n;
}
