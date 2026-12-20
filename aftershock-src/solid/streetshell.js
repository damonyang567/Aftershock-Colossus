// A corner has three pours. A valve has a foot, barrel, flange, bonnet,
// sleeve, wrench nut and three separately capped outlets. Fit each part
// only to the exact material and complete set of cells which support it.
// Coordinates below are in the original 1/80 m lattice, before posing.
import {writeRun,decodeRun,U} from './runs.js';
import {cutStone} from './mineral.js';

function section(){
 const points=[],faces=[];
 function point(x,y,z,u,v,w){
  const k=127/Math.hypot(u,v,w);
  return points.push([x,y,z,Math.round(u*k),Math.round(v*k),Math.round(w*k)])-1;
 }
 function panel(a,b,c,d,m,marks=0){
  // Orient once in the pattern. Mirrored corners reverse on assembly.
  const A=points[a],B=points[b],C=points[c],D=points[d];
  const x=C[0]-A[0],y=C[1]-A[1],z=C[2]-A[2],u=D[0]-B[0],v=D[1]-B[1],w=D[2]-B[2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  if(nx*A[3]+ny*A[4]+nz*A[5]<0){const t=b;b=d;d=t;}
  faces.push([a,b,c,d,m,marks]);
 }
 return {points,faces,point,panel};
}
const R=113,reach=255,lip=.85;
function seal(q,p){
 const a=p(0,0),b=p(lip,12),c=p(R/2,12);
 q.panel(a,p(0,12-lip),p(lip*.293,12-lip*.293),b,20);
 q.panel(a,b,p(15,12),c,20);
 q.panel(a,c,p(R,12),p(R,0),21);
}
function quadrant(sealed){
 const q=section(),n=24,rows=[];
 // A rounded arris, then the 15-cell granite band and concrete infill.
 const profile=[[0,0,1,0],[0,12-lip,1,0],[lip*.293,12-lip*.293,1,1],[lip,12,0,1],[15,12,0,1]];
 for(let i=0;i<=n;i++){
  const a=i*Math.PI/(2*n),x=-Math.cos(a),z=-Math.sin(a);
  const row=profile.map(([inset,h,rad,up])=>q.point(R+(R-inset)*x,h,R+(R-inset)*z,x*rad,up,z*rad));
  row.push(q.point(R+R*x,0,R+R*z,0,-1,0));
  if(i)for(let j=0;j<4;j++)q.panel(rows[i-1][j],row[j],row[j+1],rows[i-1][j+1],20);
  rows.push(row);
 }
 const top=q.point(R,12,R,0,1,0),base=q.point(R,0,R,0,-1,0);
 // The concrete is flat. A fan needs only the two end stations that
 // meet the warning strip, without another entire concentric course.
 q.panel(q.point(R/2,12,R,0,1,0),rows[0][4],rows[1][4],top,21);
 for(let i=1;i<n-1;i+=2)q.panel(top,rows[i][4],rows[i+1][4],rows[i+2][4],21);
 q.panel(q.point(R,12,R/2,0,1,0),top,rows[n-1][4],rows[n][4],21);
 for(let i=0;i<n;i+=2)q.panel(base,rows[i][5],rows[i+1][5],rows[i+2][5],21);
 // Open a common joint only while both pours are present.
 if(sealed)for(const k of [0,n]){
  const p=(x,y)=>k?q.point(R,y,x,1,0,0):q.point(x,y,R,0,0,1);
  seal(q,p);
 }
 return q;
}
function apron(swap,sealed){
 const q=section();
 const p=(x,y,z,a,b,c)=>swap?q.point(z,y,x,c,b,a):q.point(x,y,z,a,b,c);
 // The two fans lose crossfall at the landing. The warning mat lies
 // on the same grade as the ramp. No horizontal ledges between rows.
 const xs=[R,125,137.5,230.2,243,reach];
 const gain=x=>x<=137.5?(x-R)/(137.5-R):x>=230.2?(reach-x)/(reach-230.2):1;
 const h=(x,z)=>12-11*gain(x)*(1-z/R);
 const zs=[lip,15,R/2,R];
 for(let i=1;i<xs.length;i++){
  const x=xs[i-1],X=xs[i],slope=11*(gain(X)-gain(x))/(X-x);
  const row=t=>[x,X].map(a=>{
   const z=t===15?15+(R/12-15)*gain(a):t;
   return p(a,h(a,z),z,slope*(1-z/R),1,-11*gain(a)/R);
  });
  const lower=(a,t)=>p(a,t? h(a,0)-lip:0,0,0,0,-1);
  const rim=a=>p(a,h(a,0)-lip*.293,lip*.293,slope,.707,-.707);
  let r=row(zs[0]);
  q.panel(lower(x,false),lower(X,false),lower(X,true),lower(x,true),20);
  q.panel(lower(x,true),lower(X,true),rim(X),rim(x),20);
  q.panel(rim(x),rim(X),r[1],r[0],20);
  for(let j=1;j<zs.length;j++){
   const s=row(zs[j]),pad=j===2&&i===3;
   q.panel(r[0],r[1],s[1],s[0],pad?22:j===1?20:21,pad?7<<8:0);
   r=s;
  }
  q.panel(p(x,0,0,0,-1,0),p(X,0,0,0,-1,0),p(X,0,R,0,-1,0),p(x,0,R,0,-1,0),21);
  q.panel(p(x,0,R,0,0,1),p(X,0,R,0,0,1),p(X,12,R,0,0,1),p(x,12,R,0,0,1),21);
 }
 for(const x of sealed?[R,reach]:[reach]){
  seal(q,(z,y)=>p(x,y,z,x===R?-1:1,0,0));
 }
 return q;
}

// Surface of revolution. The two seals have separate axial normals.
// An outlet's centreline is exactly 33 cells above the foot of the pipe.
function turn(n,profile,axis=0){
 const q=section(),end=profile.length-1,dir=axis<0?-1:1;
 const point=(r,h,c,s,d,e)=>{
  if(!axis)return q.point(r*c,12+h,r*s,d*c,e,d*s);
  if(axis===2)return q.point(r*c,45+r*s,h,d*c,d*s,e);
  return q.point(dir*h,45+r*s,r*c,dir*e,d*s,d*c);
 };
 let last;
 for(let j=0;j<=end;j++){
  const [h,r,tilt,m]=profile[j],a=tilt*Math.PI/180;
  const ring=[],flat=[];
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n,c=Math.cos(t),s=Math.sin(t);
   ring.push(point(r,h,c,s,Math.cos(a),Math.sin(a)));
   if(!j||j===end)flat.push(point(r,h,c,s,0,j?1:-1));
  }
  if(last)for(let i=0;i<n;i++){
   const k=(i+1)%n;
   q.panel(last[i],last[k],ring[k],ring[i],m,(axis?512:0)|(Math.round(r)<<5));
  }
  if(flat.length)for(let i=1;i<n-2;i+=2)q.panel(flat[0],flat[i],flat[i+1],flat[i+2],m);
  last=ring;
 }
 return q;
}
// Wrench flats are planar with a tapered shoulder. A five-sided head
// operates the valve, whereas the hose plugs take six-sided spanners.
function nut(n,axis,h,H){
 const q=section(),dir=axis<0?-1:1;
 const point=(r,j,y,c,s,w)=>{
  // Split one pentagon flat in two to tile its end with two exact quads.
  const half=n===5&&j===5,t=(half?4.5:j%6)*2*Math.PI/n;
  const radius=half?r*Math.cos(Math.PI/n):r,x=radius*Math.cos(t),z=radius*Math.sin(t);
  if(!axis)return q.point(x,y+12,z,c,w,s);
  if(axis===2)return q.point(x,z+45,y,c,s,w);
  return q.point(dir*y,45+z,x,dir*w,s,c);
 };
 // The operating nut has a relieved stem, a ferrule, five full wrench
 // flats and a chamfered crown with a recessed centre punch. The small
 // hose nuts have only the two chamfers at the ends of their flats.
 const levels=axis?[[h,2.02],[h+.28,2.21],[H-.35,2.21],[H,1.83]]:
  [[62,2.45],[62.34,2.45],[62.48,1.73],[62.94,1.73],[63.2,2.18],
   [65.03,2.18],[65.81,1.53],[66,1.19],[66,.69],[65.81,.52]];
 for(let i=0;i<6;i++){
  const a=(Math.min(i,n-1)+.5)*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a);
  for(let j=1;j<levels.length;j++){
   const [low,r]=levels[j-1],[high,R]=levels[j],w=high-low;
   const f=(k,b)=>point(levels[k][1],b,levels[k][0],w*c,w*s,(r-R)*Math.cos(Math.PI/n));
   q.panel(f(j-1,i),f(j-1,i+1),f(j,i+1),f(j,i),!axis&&j===3?29:55);
  }
 }
 for(const j of [0,levels.length-1]){
  const f=i=>point(levels[j][1],i,levels[j][0],0,0,j?1:-1);
  q.panel(f(5),f(0),f(1),f(2),55);q.panel(f(5),f(2),f(3),f(4),55);
 }
 return q;
}
function bolts(){
 const q=section();
 for(const x of [-10,10])for(const z of [-6,6]){
  const bolt=turn(6,[[51,1.13,0,29],[52.67,1.13,0,29],[53,.85,62,29]]);
  const start=q.points.length;
  for(const p of bolt.points){p[0]+=x;p[2]+=z;q.points.push(p);}
  for(const face of bolt.faces){for(let i=0;i<4;i++)face[i]+=start;q.faces.push(face);}
 }
 return q;
}
function outlet(axis){
 const d=axis===2?18:16,r=axis===2?7:6;
 return turn(12,[[8,r-1,0,32],[d-3.3,r-1,0,32],[d-3,r,-42,29],[d-2,r,0,29],
  [d-.36,r,0,32],[d+.12,r-.39,32,32],[d+1,r-1,65,32]],axis);
}
function valve(){
 // Uniform angular stations keep the tangent error equal at the spring
 // and at the narrow crown. The final ring lands on the original seal.
 const crown=Array.from({length:8},(_,i)=>{
  const t=Math.asin(10/11)*i/7;
  return [51+11*Math.sin(t),11*Math.cos(t),t*180/Math.PI,32];
 });
 return [
  turn(16,[[0,14,0,29],[4.75,14,0,29],[5.23,15,-31,32],[6.68,15,0,32],[7.16,12,56,32],[9,12,0,32]]),
  turn(20,[[9,10,0,32],[46,10,0,32]]),
  turn(20,[[46,11,0,32],[47.74,11,0,32],[48.26,13,-46,32],[50.62,13,0,32],[51,12.62,61,32]]),
  turn(32,crown),
  turn(16,[[61,4,0,29],[61.39,4,0,29],[61.62,3.61,48,29],
   [61.85,3.61,0,55],[62,3.25,55,55]]),
  nut(5,0,62,66),
  outlet(-1),outlet(2),outlet(1),
  nut(6,-1,17,19),nut(6,2,19,21),nut(6,1,17,19),bolts()
 ];
}
const walk=[quadrant(false),apron(false,false),apron(true,false)];
const brokenWalk=[quadrant(true),apron(false,true),apron(true,true)];
const plug=valve();
function pattern(valves,mask){return valves?plug:mask===7?walk:brokenWalk;}

// Each section keeps its original packed rows. A missing, singed or
// shortened row invalidates its own section. Chains and ribs stay stock.
function patternOf(runs,x,z,a,b,c,d,valves,black=false){
 const groups=Array.from({length:valves?13:3},()=>[]);
 let shared=0;
 for(const q of runs){
  const dx=(q[0]+q[3])*.5-x,dz=(q[2]+q[5])*.5-z;
  const u=a*dx+c*dz,v=b*dx+d*dz;
  let k;
  if(!valves){
   const l=u-(q[3]-q[0])*.5,r=v-(q[5]-q[2])*.5;
   k=l>=R?1:r>=R?2:0;
   // Compression may have joined a concrete strip across two pours.
   // Both must survive before either can replace that common stock.
   if(!k&&l+q[3]-q[0]>R)shared|=3;
   if(!k&&r+q[5]-q[2]>R)shared|=5;
  }else if(q[6]===55||q[10]&512){
   k=q[1]>=74?5:(q[6]===55?9:6)+(Math.abs(u)>Math.abs(v)?u<0?0:2:1);
  }else if(q[10]>=2048){
   const y=q[1]-12;
   k=y>=61?4:y>=51?3:y>=46?2:y>=9?1:0;
  }else if(q[1]===63&&q[6]===29)k=12;
  else continue;
  const rows=groups[k];writeRun(rows,rows.length,q);
 }
 return {street:true,x,z,a,b,c,d,valves,black,shared,groups:groups.map(g=>new Uint32Array(g))};
}
export function cornerProfile(runs,x,z,sx,sz){
 return patternOf(runs,Math.round(x*U),Math.round(z*U),sx,0,0,sz,false);
}
export function valveProfile(runs,x,z,black){
 const t=z<0?0:x>15?-1:1;
 return patternOf(runs,Math.round(x*U),Math.round(z*U),1-Math.abs(t),t,-t,1-Math.abs(t),true,black);
}
export function looseValve(raw,forms){
 const m=raw[3]&127;
 if(m!==29&&m!==30&&m!==32&&m!==55)return null;
 const p=decodeRun(raw,0);
 for(const form of forms)if(Math.abs(p[0]-form.x)<=22&&Math.abs(p[2]-form.z)<=22)return streetSkin(raw,form);
 return null;
}
export function streetSkin(raw,form,refine=false){
 const {x,z,a,b,c,d,valves,black,groups}=form;
 // Send fractional stone to the asynchronous fracture pass. It carves
 // the damaged part and joins the other two pours to its result.
 if(!valves&&!refine)for(let i=1;i<raw.length;i+=4)if(raw[i]<1073741824&&cutStone(raw[i+2]))return null;
 const used=new Uint8Array(raw.length/4),slots=[];
 let vertices=0,faces=0,mask=0,count=0;
 for(let k=0;k<groups.length;k++){
  const rows=groups[k];if(!rows.length||rows.length>raw.length)continue;
  let j=0;
  for(let i=0;i<raw.length&&j<rows.length;i+=4){
   if(raw[i]===rows[j]&&raw[i+1]===rows[j+1]&&raw[i+2]===rows[j+2]&&
      !((raw[i+3]^rows[j+3])&0xffe000ff)){slots[j/4]=i/4;j+=4;}
  }
  if(j!==rows.length)continue;
  mask|=1<<k;
  for(let i=0;i<j/4;i++)used[slots[i]]=k+1;
 }
 if((mask&form.shared)!==form.shared)mask&=~form.shared;
 if(!mask)return null;
 const shapes=pattern(valves,mask);
 for(let k=0;k<groups.length;k++)if(mask&(1<<k)){
  count+=groups[k].length;vertices+=shapes[k].points.length;faces+=shapes[k].faces.length;
 }
 const shade=new Uint32Array(count),other=new Uint32Array(raw.length-count);
 let wa=0,wb=0;
 for(let i=0;i<raw.length;i++){
  if((mask<<1)&(1<<used[i>>2]))shade[wa++]=raw[i];else other[wb++]=raw[i];
 }
 const body=(raw[3]>>8)&8191,flip=a*d-b*c<0;
 // See skinFaces.skinOf. The high three bits belong to the material, the
 // low twenty to the address of the fourth corner.
 const smooth=0x80000000,enamel=0x40000000,slab=0x20000000;
 const points=new Float32Array(4*vertices),words=new Uint32Array(points.buffer),quads=new Uint32Array(4*faces);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 let v=0,f=0;
 for(let k=0;k<groups.length;k++)if(mask&(1<<k)){
  const start=v/4,shape=shapes[k];
  for(const [u,h,t,n,r,s] of shape.points){
   points[v]=(x+a*u+b*t)/U;points[v+1]=h/U;points[v+2]=(z+c*u+d*t)/U;
   words[v+3]=((a*n+b*s)&255)|((r&255)<<8)|(((c*n+d*s)&255)<<16);
   for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],points[v+i]*U);hi[i]=Math.max(hi[i],points[v+i]*U);}
   v+=4;
  }
  for(const [l,j,h,t,m,marks] of shape.faces){
   const [,,,n,r,s]=shape.points[l],nx=a*n+b*s,nz=c*n+d*s;
   const axis=Math.abs(r)>=Math.max(Math.abs(nx),Math.abs(nz))?1:Math.abs(nx)>Math.abs(nz)?0:2;
   const side=axis*2+((axis===0?nx:axis===1?r:nz)>0?1:0);
   const hdr=(black&&m===32?29:m)|(side<<7)|((body>>12)<<11);
   quads[f++]=(start+l)|(hdr<<20);quads[f++]=(start+(flip?t:j))|((body&4095)<<20);
   quads[f++]=(start+h)|(marks<<20);
   quads[f++]=(start+(flip?j:t))|(valves?smooth|enamel:slab);
  }
 }
 return {points,quads,lo,hi,shade,other};
}
