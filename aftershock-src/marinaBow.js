// Driver's RIB. The gunwales, deck and instrumentation all share a
// waterline transform. Keep the angular sweep of the bow in real metres.
import {yard} from './port/yard.js';
import {state as s} from './state.js';
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const attributes={ribNormal:'float32x3',ribColour:'float32x3',ribPart:'float32x2'};
const pose=new Float32Array(12);
export const buffers={marinaBowPose:pose};
let yaw=0;
export function step(t,dt){
 dt=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;
 const b=s.marinaRide;
 if(s.game!==4||!b||!Number.isFinite(b.x+b.y+b.z+b.yaw)){
  if(t.marinaBow)t.marinaBow=false;
  return;
 }
 if(!t.marinaBow){t.marinaBow=true;yaw=b.yaw;pose[5]=0;}
 t.at.x=b.x;t.at.y=b.y;t.at.z=b.z;
 const diff=b.yaw-yaw;
 const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(diff),Math.cos(diff))/Math.max(.005,dt)));
 yaw=b.yaw;
 pose[0]=b.x;pose[1]=b.y;pose[2]=b.z;pose[3]=yaw;
 pose[4]=Math.min(1,Math.abs(b.speed||0)/23);
 pose[5]+=(steer-pose[5])*(1-Math.exp(-dt*9));
 pose[6]=b.age||0;pose[7]=(b.speed||0)/23;
 pose[8]=b.trim||0;pose[9]=b.roll||0;
 pose[10]=s.status?.tide?.age??-1;pose[11]=b.shock||0;
 gpu.writeBuffer(pose);
}
const orange=[.98,.112,.009],rubber=[.022,.027,.034],aluminium=[.255,.303,.338,1],white=[.59,.61,.58],graphite=[.048,.063,.074],ink=[.005,.009,.013],amber=[1,.47,.018,2],cyan=[.15,.92,1,2];
export function mesh(m){
 let forward=0;
 const {box,tube,face,part,steel,join}=yard({vertex(x,y,z,...rest){
  m.vertex(x,y,z-forward/2048,...rest);
 }});
 // Rounded injection-moulded housings. Use a shallow chamfer on the
 // upper rim so it catches a narrow line of reflected sky.
 function shell(x,y,z,w,h,d,c,r=.037){
  function edge(dy,inset){
   const points=[];
   for(let i=0;i<4;i++){
    const sx=i===0||i===3?1:-1,sz=i<2?1:-1;
    for(let j=0;j<=4;j++){
     const a=(i+j/4)*Math.PI*.5;
     points.push([x+sx*(w*.5-r)+(r-inset)*Math.cos(a),y+dy,z+sz*(d*.5-r)+(r-inset)*Math.sin(a)]);
    }
   }
   return points;
  }
  const bevel=Math.min(r*.38,h*.27);
  const a=edge(-h*.5,0),b=edge(h*.5-bevel,0),k=edge(h*.5,bevel);
  join(a,b,c);join(b,k,c);
  for(let j=2;j<k.length;j++){
   face(k[0],k[j-1],k[j],null,c);
   face(a[0],a[j-1],a[j],null,c);
  }
 }
 // The inflated horseshoe turns continuously around the stem. Each
 // ring has its own tangent and the outer rubbing strake follows it.
 const curve=[[-1.04,.29,1.38],[-1.04,.29,0],[-1.04,.32,-1],[-1.01,.36,-1.55],[-.94,.42,-2.14],[-.81,.54,-2.66],[-.63,.62,-3.02],[-.43,.69,-3.26],[-.2,.72,-3.4],[0,.73,-3.43]];
 curve.push(...curve.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z]));
 const rings=curve.map(([x,y,z],i)=>{
  const a=curve[Math.max(i-1,0)],b=curve[Math.min(i+1,curve.length-1)];
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  return Array.from({length:32},(_,k)=>{
   const t=k*Math.PI/16;
   const radius=k===0||k===1||k===31?.351:.332;
   return [x+radius*Math.cos(t)*dz/length,y+radius*Math.sin(t),z-radius*Math.cos(t)*dx/length];
  });
 });
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i];
  for(let j=0;j<32;j++){
   const k=(j+1)%32;
   const c=j<2||j>=30||j>15&&j<27?rubber:j===2||j===29?white:orange;
   face(a[j],a[k],b[k],b[j],c);
   if(i%3===0)tube(b[j],b[k],.009,graphite,5,.009,false,false);
  }
  for(const j of [7,9]){
   const p=a[j],q=b[j];
   tube([p[0],p[1]+.017,p[2]],[q[0],q[1]+.017,q[2]],.013,rubber,7);
   if(i%2===0)tube([q[0],q[1]-.02,q[2]],[q[0],q[1]+.042,q[2]],.04,graphite,10);
  }
 }
 for(const a of [-1,1]){
  for(let j=0;j<3;j++){
   const z=-.28-.61*j,x=a*1.037,y=.64+j*.029;
   const p=[x,y+.104,z],q=[x,y+.104,z-.31];
   tube(p,q,.024,graphite,12);
   for(const u of [p,q])tube(u,[x,y-.04,u[2]],.029,rubber,12);
  }
 }
 box(0,.138,-.52,1.78,.15,3.91,graphite);
 box(0,.304,-2.51,1.43,.22,.89,white);
 box(0,.413,-2.55,1.32,.042,.7,graphite);
 for(let i=-7;i<=7;i++)box(.083*i,.44,-2.55,.071,.024,.655,rubber);
 box(0,.557,-3.02,.9,.24,.53,white);
 box(0,.718,-3.04,.72,.09,.4,graphite);
 tube([-.304,.887,-3.1],[.304,.887,-3.1],.037,aluminium,16);
 for(const x of [-.16,.16])tube([x,.76,-3.1],[x,.9,-3.1],.049,aluminium,14);
 // Each fleck breaks from the chine, arcs outward and falls back
 // into the water. Phase is different on each side of the boat.
 for(let i=0;i<84;i++){
  const a=i%2?1:-1;
  const x=a*(1.12+.24*Math.sin(i*8.41)),z=-2.12+.51*Math.sin(i*4.731);
  const y=.31+.21*Math.sin(i*3.725),r=.009+.006*Math.cos(i*7.1);
  part(i+3);
  face([x-r,y,z],[x,y+r*2,z+r],[x+r,y,z],[x,y-r*2,z-r],[.72,.91,1,3]);
 }
 part(0);
 forward=.12;
 // A coaming with brushed metal instrumentation, two analog dials
 // and a recessed marine plotter, protected by a grab bar.
 shell(0,.6,-.951,1.001,.88,.48,[.18,.207,.216],.069);
 shell(0,1.026,-.922,1.068,.318,.417,graphite,.056);
 box(0,1.104,-.706,.976,.202,.039,ink);
 shell(0,1.207,-.957,1.089,.059,.509,rubber,.054);
 // Recessed gasket, slotted drain mat and hinged orange dry-box lid.
 shell(0,1.24,-.945,1.015,.012,.406,ink);
 shell(.19,1.25,-.933,.534,.016,.337,graphite,.026);
 shell(.19,1.259,-.933,.502,.005,.303,rubber,.022);
 for(let i=0;i<12;i++)box(-.037+i*.041,1.264,-.932,.014,.006,.26,graphite);
 shell(-.275,1.249,-.924,.342,.013,.308,orange,.025);
 shell(-.275,1.258,-.924,.321,.009,.283,rubber,.02);
 for(const x of [-.385,-.169]){
  tube([x-.038,1.267,-1.07],[x+.038,1.267,-1.07],.012,aluminium,10);
  for(const z of [-1.036,-.816])tube([x,1.262,z],[x,1.267,z],.009,aluminium,8);
 }
 box(-.275,1.264,-.782,.08,.016,.035,aluminium);
 for(let i=-1;i<=1;i++)steel([-.32+i*.043,1.265,-.883],[-.274+i*.043,1.265,-.963],.017,i===1?orange:white,.003);
 for(const x of [-.51,.51]){
  tube([x,1.15,-.971],[x,1.327,-1.04],.021,aluminium,12);
  tube([x,1.327,-1.04],[.86*x,1.361,-1.04],.021,aluminium,12);
 }
 tube([-.44,1.361,-1.04],[.44,1.361,-1.04],.021,aluminium,16);
 // Textured centre grip with swaged collars and a pair of foot seals.
 tube([-.177,1.361,-1.04],[.177,1.361,-1.04],.025,rubber,18);
 for(const side of [-1,1]){
  for(const k of [.181,.194])tube([side*(k-.005),1.361,-1.04],[side*(k+.005),1.361,-1.04],.026,k>.19?orange:ink,16);
  tube([side*.51,1.203,-.991],[side*.51,1.25,-1.01],.034,ink,16,.025);
 }
 for(const x of [-.332,-.134]){
  tube([x,1.105,-.692],[x,1.105,-.67],.097,rubber,32);
  tube([x,1.105,-.688],[x,1.105,-.661],.091,aluminium,36);
  tube([x,1.105,-.661],[x,1.105,-.657],.088,[.085,.102,.13,1],36,.083);
  tube([x,1.105,-.658],[x,1.105,-.655],.079,[.005,.009,.013,5],36);
  for(let i=-10;i<=10;i++){
   const t=i*.24,u=Math.sin(t),v=Math.cos(t);
   const r=i%2?.066:.056;
   steel([x+r*u,1.105+r*v,-.653],[x+.073*u,1.105+.073*v,-.653],.003,i>6?amber:cyan);
  }
  box(x,1.069,-.652,.05,.024,.002,[.01,.215,.25,6]);
  part(1);
  steel([x,1.105,-.647],[x,1.173,-.647],.005,amber);
  part(0);
  tube([x,1.105,-.652],[x,1.105,-.642],.009,aluminium,12);
 }
 box(.179,1.105,-.682,.336,.19,.018,graphite);
 box(.179,1.105,-.67,.312,.166,.009,[.008,.095,.124,4]);
 for(let j=0;j<3;j++){
  const y=1.04+j*.062;
  tube([.401,y,-.696],[.401,y,-.677],.027,aluminium,18,.023);
  tube([.401,y,-.678],[.401,y,-.65],.021,graphite,18);
  tube([.401,y,-.65],[.401,y,-.646],.017,j?rubber:[.68,.068,.009],18,.015);
  box(.401,y+.009,-.645,.003,.01,.002,j?cyan:amber);
  tube([.451,y,-.69],[.451,y,-.681],.005,j===2?cyan:ink,10);
 }
 for(const x of [-.471,.47])for(const y of [1.021,1.177]){
  tube([x,y,-.687],[x,y,-.681],.007,aluminium,8);
  box(x,y,-.68,.009,.0018,.002,ink);
 }
 // Starboard throttle on a slotted ratchet, with a red safety catch.
 shell(.374,.929,-.656,.214,.133,.224,graphite,.036);
 shell(.374,1.0,-.633,.152,.012,.16,ink,.02);
 box(.374,1.007,-.631,.041,.005,.143,aluminium);
 box(.374,1.012,-.631,.023,.006,.128,ink);
 for(let i=0;i<5;i++)box(.419,1.01,-.577-.027*i,.016,.004,.003,i===4?orange:white);
 part(-1);
 steel([.374,.97,-.634],[.374,1.079,-.634],.022,aluminium,.025);
 tube([.324,1.079,-.634],[.424,1.079,-.634],.025,rubber,18);
 tube([.318,1.079,-.634],[.324,1.079,-.634],.019,orange,16);
 part(0);
 const hub=[-.12,.923,-.532];
 tube([-.12,.915,-.724],hub,.06,graphite,24);
 part(2);
 const wheel=t=>[hub[0]+.181*Math.sin(t),hub[1]+.181*Math.cos(t),hub[2]-.077*Math.cos(t)];
 for(let i=0;i<48;i++){
  const t=i*Math.PI/24;
  tube(wheel(t),wheel(t+Math.PI/24),.019,i===0||i===47?orange:rubber,9);
  if(i%16===8)steel(hub,wheel(t),.029,aluminium,.014);
 }
 tube(hub,[-.12,.938,-.491],.045,aluminium,20);
 tube([-.12,.938,-.49],[-.12,.94,-.484],.036,rubber,20);
 for(let i=0;i<6;i++){
  const t=i*Math.PI/3;
  const x=-.12+.028*Math.cos(t),y=.94+.028*Math.sin(t);
  tube([x,y,-.49],[x,y,-.48],.004,aluminium,6);
 }
 part(0);
}
export const shader=`
var<storage,read> marinaBowPose:array<vec4f>;
struct VertexOutput{at:vec3f,n:vec3f,rgb:vec3f,finish:f32,local:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let t=marinaBowPose[0];let motion=marinaBowPose[1];
 var p=v.at*2048.;
 var localN=v.ribNormal;
 if(v.ribPart.y<-.5){
  let pivot=vec2f(.97,-.754);
  let d=p.yz-pivot;
  let a=-.62*motion.w;
  p=vec3f(p.x,pivot+vec2f(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)));
 }else if(v.ribPart.y>2.5){
  let seed=v.ribPart.y;
  let phase=fract(motion.z*(1.38+.43*sin(seed*2.71))+seed*.61803);
  let lift=4.*phase*(1.-phase);
  p+=vec3f(sign(p.x)*(.26+phase*.8),motion.x*(.82+.45*sin(seed*9.3))*lift-.26,phase*1.86);
  if(motion.x<.22+.18*sin(seed*3.73)){p=vec3f(0.);}
 }else if(v.ribPart.y>1.5){
  let axis=normalize(vec3f(0.,.077,.181));
  let origin=vec3f(-.12,.923,-.652);
  let w=p-origin;
  let a=motion.y*.94;
  p=origin+w*cos(a)+cross(axis,w)*sin(a)+axis*dot(w,axis)*(1.-cos(a));
  localN=localN*cos(a)+cross(axis,localN)*sin(a)+axis*dot(localN,axis)*(1.-cos(a));
 }else if(v.ribPart.y>.5){
  let center=vec2f(select(-.332,-.134,p.x>-.23),1.105);
  let rpm=.105+.855*sqrt(motion.x)+.007*sin(motion.z*32.);
  let angle=2.35-select(motion.x,rpm,p.x>-.23)*4.7;
  let d=p.xy-center;
  p=vec3f(center+vec2f(d.x*cos(angle)-d.y*sin(angle),d.x*sin(angle)+d.y*cos(angle)),p.z);
 }
 let side=vec3f(cos(t.w),0.,-sin(t.w));let aft=vec3f(sin(t.w),0.,cos(t.w));
 let right=normalize(side+vec3f(0.,motion.x*motion.y*.074+marinaBowPose[2].y,0.));
 let upright=cross(aft,right);
 let stern=normalize(aft-upright*marinaBowPose[2].x);
 let basis=mat3x3f(right,cross(stern,right),stern);
 o.at=t.xyz+basis*p;o.n=basis*localN;o.rgb=v.ribColour;o.finish=v.ribPart.x;o.local=p;
 return o;
}
// North-up chart. Keep the boat centred and move the riverbanks and
// the channel limits under it, using the same metres as navigation.
fn ribChart(p:vec2f)->vec3f{
 let b=marinaBowPose[0];
 let uv=(p-vec2f(.179,1.105))*195.;
 let q=b.xz+uv*vec2f(1.,-1.);
 let west=q.x+13.+13.*smoothstep(89.,98.,q.y);
 let east=13.+13.*smoothstep(118.,128.,q.y)-q.x;
 let lighthouse=length(q-vec2f(34.,136.));
 let marker=lighthouse-11.3;
 let fairway=min(min(q.x,50.5-q.x),min(q.y-122.2,126.75-q.y));
 let channelWidth=select(13.,8.34,q.y>25.&&q.y<47.);
 let bank=select(min(west,max(east,fairway)),min(channelWidth-abs(q.x),q.y+79.),q.y<47.);
 let edge=min(min(bank,marker),144.-q.y);
 let grid=abs(fract(q*.1+.5)-.5);
 let ruler=1.-smoothstep(.008,.036,min(grid.x,grid.y));
 let water=mix(vec3f(.018,.14,.21),vec3f(.025,.28,.36),exp(-abs(edge)*.29));
 let land=mix(vec3f(.09,.15,.16),vec3f(.69,.44,.12),exp(-abs(edge)*1.1));
 let ring=1.-smoothstep(.05,.51,abs(length(uv)-9.5));
 var chart=mix(land,water,smoothstep(-.22,.22,edge))+vec3f(.021,.096,.087)*(ruler+ring);
 let age=marinaBowPose[2].z;
 let distance=abs(q.y-36.);
 let span=(1.-smoothstep(.24,1.,abs(distance-4.93)))*(1.-smoothstep(13.,15.,abs(q.x)));
 chart=mix(chart,vec3f(.92,.21,.064),span*select(.95,.38,age>12.));
 if(age>=0.){
  let bore=12.*age-96.-q.y-.14*abs(q.x);
  let mark=1.-smoothstep(.2,1.63,abs(bore-2.4));
  let flooded=smoothstep(.1,2.7,bore)*.34;
  chart=mix(chart,vec3f(.05,.47,.81),flooded);
  chart=mix(chart,vec3f(1.86,.72,.12),mark);
 }
 let berth=vec2f(q.x-clamp(round((q.x-23.)/13.),0.,2.)*13.-23.,q.y-107.);
 let hull=length(berth*vec2f(.61,.134));
 chart=mix(chart,vec3f(.64,.87,.86),1.-smoothstep(.78,1.15,hull));
 chart=mix(chart,vec3f(1.29,.35,.14),1.-smoothstep(.64,1.24,lighthouse));
 let front=vec2f(-sin(b.w),cos(b.w));
 let dy=dot(uv,front);
 let dx=abs(dot(uv,vec2f(front.y,-front.x)));
 let tip=max(dx+.395*dy-1.55,max(-dy-1.7-.62*dx,dy-4.));
 chart=mix(chart,vec3f(.36,1.54,1.37),1.-smoothstep(-.12,.19,tip));
 return chart;
}
// Segmented readouts are drawn on the dial glass. The port gauge
// reports whole knots, the other reports hundreds of engine RPM.
fn ribNumeral(uv:vec2f,num:u32)->f32{
 let masks=array<u32,10>(63u,6u,91u,79u,102u,109u,125u,7u,127u,111u);
 let bits=masks[min(num,9u)];
 let d=abs(uv);
 let v=select(16u,32u,uv.y>0.);
 let h=select(select(8u,1u,uv.y>0.),64u,d.y<.45);
 let side=select(v,select(4u,2u,uv.y>0.),uv.x>0.);
 let a=max(abs(d.x-.43)-.08,abs(d.y-.45)-.34);
 let b=max(d.x-.33,min(abs(d.y-.9),d.y)-.08);
 let dist=min(select(1.,a,(bits&side)!=0u),select(1.,b,(bits&h)!=0u));
 return 1.-smoothstep(-.037,.107,dist);
}
fn fragment(c:VertexOutput)->vec4f{
 let v=normalize(camera.at-c.at);
 let n=normalize(select(-c.n,c.n,dot(c.n,v)>0.));
 let sun=max(0.,dot(n,cityFxSun.xyz))*sunlightPower()*sunlit(c.at,n);
 let day=daylightIrradiance(n)*.68+vec3f(.22,.187,.158)+sun*vec3f(.98,.87,.735);
 let rim=pow(1.-clamp(dot(v,n),0.,1.),4.);
 let steel=c.finish>.5;
 let shine=pow(max(.0001,dot(n,normalize(v+cityFxSun.xyz))),select(46.,162.,steel));
 let reflected=reflect(-v,n);
 let skyMetal=mix(vec3f(.023,.052,.067),skyWash(reflected)*.47,smoothstep(-.24,.27,reflected.y));
 let glint=(skyMetal+vec3f(shine*sun*3.2))*(select(.077,.51,steel)+rim*.47);
 let uv=c.local.xz+vec2f(.33,.71)*c.local.y;
 let pixel=max(length(dpdx(uv)),length(dpdy(uv)));
 let grain=1.+.21*(cityFxHash(floor(uv*566.))-.5)*(1.-smoothstep(.0007,.004,pixel));
 let mottling=cityFxHash(floor(uv*187.))-.5;
 let crease=abs(abs(c.local.x)-.516)+abs(c.local.y-1.242);
 let ridges=abs(fract((c.local.x+.037)/.041+.5)-.5)*.041;
 let mat=all(abs(c.local.xz-vec2f(.19,-1.053))<vec2f(.245,.13))&&c.local.y>1.25&&c.local.y<1.383;
 let groove=select(1.,.63+.37*smoothstep(.007,.017,ridges),mat&&c.local.y<1.263);
 let ao=(1.-.38*exp(-crease*41.))*groove*(1.+mottling*.083);
 let paint=(day*c.rgb*grain*ao+glint)*mix(vec3f(1.),vec3f(.23,.39,.65),nightfall());
 if(c.finish>5.5){
  let speed=marinaBowPose[1].x;
  let port=c.local.x<-.23;
  let value=u32(round(select(7.+53.*sqrt(speed),44.7084*speed,port)));
  let p=(c.local.xy-vec2f(select(-.134,-.332,port),1.069))/.0095;
  let glyph=ribNumeral(vec2f(p.x-select(-.82,.82,p.x>0.),p.y),select(value/10u,value%10u,p.x>0.));
  return vec4f(mix(vec3f(.009,.075,.079),vec3f(.52,1.64,1.49),glyph),1.);
 }
 if(c.finish>4.5){
  let dial=(c.local.xy-vec2f(select(-.332,-.134,c.local.x>-.23),1.105))/.079;
  let reflection=smoothstep(.22,.27,dial.y-dial.x*.34);
  let lip=smoothstep(.79,1.,length(dial));
  return vec4f(vec3f(.007,.014,.024)+vec3f(.021,.039,.054)*reflection+glint*(.047+.18*lip),1.);
 }
 if(c.finish>3.5){return vec4f(ribChart(c.local.xy)+glint*.12,1.);}
 if(c.finish>2.5){return vec4f(day*c.rgb+vec3f(.13),1.);}
 return vec4f(select(paint,c.rgb*1.8,c.finish>1.5),1.);
}`;
