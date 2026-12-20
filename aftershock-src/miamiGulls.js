// Two little colonies of laughing gulls feed above the tideline. Brown
// pelicans follow the line of the breakers in a staggered slipstream.
// Only poses change. A burst, a near miss or a walker flushes the sand.
import {state as s} from './state.js';
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const instances='miamiGulls_count';

const roost=[
 [82.27,30.56,.44,.116],[83.41,31.63,1.04,.059],[81.66,32.69,-.22,.149],
 [82.76,35.57,2.38,.204],[82.51,-96.06,1.23,.053],[81.19,-94.52,1.86,.141],[83.09,-93.67,.82,.221]
];
const birds=17,firstPelican=13;
const flight=new Float32Array(24*birds),flush=new Float64Array(roost.length);
const ramp=t=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a);};
const run=(x,y,z)=>x*x+y*y+z*z;
const {sin,cos,atan2,exp}=Math;
const alarmed=new Float64Array(3);
let epoch=-1,elapsed=0,flushed=0;

// The two species share anatomical landmarks, not a recoloured body.
// A pelican's gular pouch extends to its long hooked bill, the heels of
// its wings are broader and its dark primary feathers splay at the tips.
function skin(pelican){
 const data=[];
 let bone=0;
 const v=(p,c)=>data.push(p[0],p[1],p[2],bone,c[0],c[1],c[2],1);
 const tri=(a,b,c,m)=>{v(a,m);v(b,m);v(c,m);};
 const quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m);};
 const ivory=[.874,.867,.796],charcoal=[.022,.026,.03],eye=[.003,.004,.006],silver=[.402,.46,.516];
 const mantle=pelican?[.205,.176,.144]:silver,under=pelican?[.088,.078,.068]:ivory;
 const jet=pelican?[.055,.05,.048]:charcoal;
 const crown=pelican?[.83,.691,.375]:charcoal;
 const bill=pelican?[.58,.353,.136]:[.48,.031,.017];
 const pouch=pelican?[.255,.161,.13]:[.267,.019,.012];
 const leg=pelican?[.075,.066,.052]:[.147,.039,.026];
 const leading=pelican?[.394,.364,.32]:[.564,.59,.627];
 const wingBar=pelican?[.126,.113,.102]:ivory;
 // Longitudinal sections from uropygium to culmen. The head and bill
 // turn together, with a short rotating collar to keep the neck closed.
 const body=pelican?[
  [-.19,.033,.002,.002],[-.135,.023,.053,.036],[-.058,.01,.078,.056],
  [.015,.005,.078,.063],[.073,.014,.066,.065],[.094,.048,.039,.048],
  [.103,.081,.033,.031],[.126,.087,.034,.034],[.15,.084,.022,.028],
  [.169,.071,.023,.022],[.23,.067,.019,.021],[.296,.061,.011,.011],
  [.323,.057,.007,.007],[.327,.047,.001,.001]
 ]:[
  [-.155,.018,.001,.001],[-.096,.013,.036,.03],[-.039,.005,.051,.047],
  [.019,0,.054,.055],[.068,.006,.045,.053],[.086,.033,.031,.041],
  [.102,.061,.036,.036],[.126,.066,.036,.036],[.143,.064,.027,.026],
  [.155,.061,.017,.012],[.174,.061,.011,.009],[.193,.06,.008,.008],
  [.202,.059,.004,.006],[.204,.055,.001,.001]
 ];
 let prev;
 for(let j=0;j<body.length;j++){
  const [z,y,r,h]=body[j],row=[];
  for(let k=0;k<8;k++){
   const a=(k+.5)*Math.PI*.25;
   row.push([r*sin(a),y+h*cos(a),z]);
  }
  if(j>4)bone=2;
  if(prev)for(let k=0;k<8;k++){
   const l=(k+1)%8,back=k===7||k===0||k===6,top=k<2||k>4;
   const c=j>9?(top?bill:pouch):j>5?(back||!pelican?crown:ivory):back?mantle:under;
   quad(prev[k],prev[l],row[l],row[k],c);
  }
  prev=row;
 }
 for(const sign of [-1,1]){
  // Laughing gulls carry a broken white orbital ring on the black hood.
  bone=2;
  const x=sign*(pelican?.0325:.0345),y=pelican?.092:.07,z=pelican?.128:.125;
  const cap=(r,dx,c,first,last)=>{
   const dot=k=>[x+dx*sign,y+r*sin(k*Math.PI*.25),z+r*cos(k*Math.PI*.25)];
   for(let i=first;i<last;i++)tri([x+dx*sign,y,z],dot(i),dot(i+1),c);
  };
  cap(.0079,.0005,pelican?[.805,.607,.24]:ivory,0,4);
  cap(.0063,.0005,pelican?[.805,.607,.24]:ivory,5,7);
  cap(.0047,.0013,eye,0,8);
  bone=0;
  for(let i=0;i<4;i++){
   const tail=t=>[sign*t*.079,.025+.007*t,-.229+.026*t*t-(pelican?.016:0)];
   const a=i*.25,b=a+.25;
   quad([sign*.039*a,.015,-.08],[sign*.039*b,.015,-.08],tail(b),tail(a),i===3?wingBar:under);
  }
  // A short shin and webbing tuck back flat under the tail in flight.
  bone=3;
  const foot=sign*.017;
  quad([foot-.003,-.037,.012],[foot+.003,-.037,.012],[foot+.002,-.136,-.004],[foot-.002,-.136,-.004],leg);
  quad([foot,-.037,.015],[foot,-.037,.009],[foot,-.136,-.007],[foot,-.136,-.001],leg);
  tri([foot,-.136,-.009],[foot-.012,-.138,.027],[foot+.013,-.138,.028],leg);
  bone=1;
  // The shoulder leads the wrist. A cambered leading edge, a ridge of
  // coverts and a thin light bar are separate strips of the same wing.
  const rows=pelican?[
   [.025,.026,.084,-.14],[.124,.034,.087,-.142],[.253,.049,.092,-.118],
   [.364,.044,.074,-.116],[.443,.035,.053,-.111],[.519,.03,.013,-.095],[.555,.021,-.032,-.043]
  ]:[
   [.025,.021,.073,-.094],[.128,.036,.076,-.081],[.253,.054,.099,-.042],
   [.354,.037,.061,-.055],[.435,.019,.018,-.074],[.512,.014,-.05,-.102],[.559,.009,-.124,-.127]
  ];
  let last;
  for(let j=0;j<rows.length;j++){
   const [a,b,f,h]=rows[j],m=sign*a;
   const q=[[m,b,f],[m,b+.011,f*.63+h*.37],[m,b-.006,f*.13+h*.87],[m,b-.012,h]];
   if(last)for(let k=0;k<3;k++){
    const ink=j>4?jet:k===2?wingBar:k===1?mantle:leading;
    quad(last[k],last[k+1],q[k+1],q[k],ink);
   }
   last=q;
  }
  for(let j=0;j<5;j++){
   const a=.402+.025*j,b=.031-.003*j,h=(pelican?-.065:-.043)-.012*j;
   const end=(pelican?.101:.056)-.006*j;
   const u=a+end,v=h-(pelican?.074:.047)+.008*j;
   quad([sign*a,b,h],[sign*(a+.031),b,h+.02],[sign*(u+.013),b-.016,v+.009],[sign*u,b-.018,v],jet);
  }
 }
 return data;
}
const gull=skin(false);
export const vertexCount=gull.length/8;
export const buffers={miamiBirdSkin:new Float32Array(gull.concat(skin(true))),miamiBirdFlight:flight};

function alarm(){
 // A detonation near a bird already on the wing transfers through its
 // formation in sequence. Use the preceding frame's position to hear it.
 if(elapsed>.1){
  for(let k=0;k<s.effects.length;k++){
   const e=s.effects[k];
   if(e.k!==1&&e.k!==10&&e.k!==21)continue;
   for(let j=7;j<birds;j++){
    const lane=j<10?0:j<firstPelican?1:2,p=j*24;
    if(alarmed[lane]&&elapsed-alarmed[lane]<10)continue;
    if(run(flight[p]-e.x,flight[p+1]-e.y,flight[p+2]-e.z)<33*33)alarmed[lane]=elapsed;
   }
  }
 }
 if(flushed===roost.length)return;
 for(let j=0;j<roost.length;j++){
  if(flush[j])continue;
  const [x,z,,lag]=roost[j];
  let near=!s.fly&&run(x-s.viewerX,s.viewerY-.31,z-s.viewerZ)<19;
  for(let i=s.effects.length-1;!near&&i>=0;i--){
   const e=s.effects[i],d=e.k===1||e.k===21||e.k===10?46:e.k===3||e.k===5?9:0;
   if(d&&run(x-e.x,e.y-.2,z-e.z)<d*d)near=true;
  }
  for(let i=0;!near&&i<s.rounds.length;i++){
   const r=s.rounds[i];
   if(run(x-r.x,r.y-.25,z-r.z)<121)near=true;
  }
  if(near){flush[j]=elapsed+lag;flushed++;}
 }
}
// A curving takeoff blends into a steady offshore orbit. Roll is the
// signed lateral acceleration divided by gravity, not a canned wobble.
function pose(j,t){
 const pelican=j>=firstPelican,seed=j*2.3147+.6;
 const size=(pelican?2.08:1)*(.987+.052*sin(seed*5));
 let x,y,z,vx,vy,vz,ax,az,heading=0,launch=1,burst=0;
 if(j<roost.length){
  const [X,Z,yaw]=roost[j],age=flush[j]?Math.max(0,t-flush[j]):0;
  const a=age+.22*(exp(-age/.22)-1);
  const f=.222+.012*(j%4),rad=16.+j%3*2,dir=j<2||j===4?-1:1;
  const u=f*a,sn=sin(u),cs=cos(u),push=exp(-a*.186);
  const climb=14+j*1.72,reach=25+(j===2?0:j===3?6:j%3*3);
  x=X+40*(1-push)+rad*(1-cs);
  z=Z+dir*reach*sn;
  y=.15+.138*size+(climb+1.13*sin(.53*t+j*.21))*(1-exp(-age*.258));
  vx=7.44*push+rad*f*sn;vz=dir*reach*f*cs;
  vy=climb*.258*exp(-age*.258)+.5989*cos(.53*t+j*.21)*(1-exp(-age*.258));
  ax=-1.38384*push+rad*f*f*cs;az=-dir*reach*f*f*sn;
  heading=yaw;launch=ramp(age*3.9);burst=age>0?1-ramp((age-1.84)*.79):0;
 }else{
  const shore=j>=10,slot=j-(pelican?firstPelican:shore?10:7);
  const f=pelican?.141:shore?.213:-.239;
  const phase=pelican?3.32:shore?4.18:1.22;
  const u=t*f+phase-slot*(pelican?.135:.143)+(pelican?.007:.034)*sin(seed);
  const R=(pelican?25:shore?29:13)+slot*(pelican?.95:1.21);
  const D=(pelican?79:shore?48:32)+slot*(pelican?1.2:.89);
  const sn=sin(u),cs=cos(u),q=t*(pelican?.36:.49)+seed;
  x=(pelican?128:shore?60:-74)+R*sn;
  z=(pelican?-12:shore?7:-19)+D*cs;
  const base=pelican?2.1+.083*slot:shore?23+1.2*slot:19+1.4*slot;
  y=base+(pelican?.54:1.85)*sin(q)+(pelican?2.65*cs*cs:0);
  vx=f*R*cs;vz=-f*D*sn;ax=-R*f*f*sn;az=-D*f*f*cs;
  vy=(pelican?.1944:.9065)*cos(q)-(pelican?5.3*f*cs*sn:0);
  const at=alarmed[pelican?2:shore?1:0];
  if(at){
   const age=Math.max(0,t-at-.077*slot);
   if(age<26){
    const re=exp(-1.48*age),rise=1-re,damp=7*exp(-.37*age);
    y+=rise*rise*damp;
    vy+=damp*rise*(2.96*re-.37*rise);
    burst=ramp(age*4.8)*(1-ramp((age-1.38)*.72));
   }
  }
 }
 const yaw=atan2(vx,vz),speed=Math.sqrt(vx*vx+vz*vz);
 const turn=heading+launch*atan2(sin(yaw-heading),cos(yaw-heading));
 const bank=launch*atan2(vz*ax-vx*az,9.81*speed);
 const pitch=launch*atan2(vy,speed)*.72;
 const co=cos(turn),si=sin(turn),cv=cos(pitch),sv=sin(pitch),a=cos(bank),b=sin(bank);
 // All joint angles are calculated once per individual. The trailing
 // wing of a pelican follows rather than matching the leader's stroke.
 const rhythm=pelican?t*.84-(j-firstPelican)*.38:t*.917+seed;
 const beat=pelican?t*16.8-(j-firstPelican)*1.92:t*(24.7+1.64*cos(seed))+seed;
 const flap=launch*Math.max(burst,ramp((sin(rhythm)-(pelican?.66:.37))*3.3));
 const upper=(pelican?.012:.06)+flap*.683*sin(beat);
 const wrist=(pelican?-.021:-.093)+flap*.94*sin(beat-.74);
 const scan=(1-launch)*(.5*sin(t*1.41+seed)+.25*sin(t*3.78-seed));
 const p=j*24;
 flight[p]=x;flight[p+1]=y-.013*flap*sin(beat);flight[p+2]=z;flight[p+3]=size;
 flight[p+4]=co*a+si*sv*b;flight[p+5]=-cv*b;flight[p+6]=-si*a+co*sv*b;flight[p+7]=launch;
 flight[p+8]=co*b-si*sv*a;flight[p+9]=cv*a;flight[p+10]=-si*b-co*sv*a;flight[p+11]=sin(scan);
 flight[p+12]=si*cv;flight[p+13]=sv;flight[p+14]=co*cv;flight[p+15]=cos(scan);
 flight[p+16]=cos(upper);flight[p+17]=sin(upper);flight[p+18]=cos(wrist);flight[p+19]=sin(wrist);
 flight[p+20]=(1-launch)*ramp((sin(t*1.654+seed)-.73)*4.25);
 flight[p+21]=.91+.087*cos(seed);flight[p+22]=pelican?1:0;
}
export function step(t,dt){
 const alive=s.ready&&s.game===102&&!s.loading&&!s.entering;
 if(!alive||s.flashReset!==epoch){
  epoch=s.flashReset;elapsed=flushed=0;flush.fill(0);alarmed.fill(0);
 }
 if(!alive){if(t.miamiGulls.count)t.miamiGulls.count=0;return;}
 elapsed+=Math.max(0,Math.min(.1,dt||0));
 alarm();
 for(let j=0;j<birds;j++)pose(j,elapsed);
 if(t.miamiGulls.count!==birds)t.miamiGulls.count=birds;
 gpu.writeBuffer(flight);
}

export const shader=`
var<uniform> miamiBirdFlight:array<vec4f,102>;
var<storage,read> miamiBirdSkin:array<vec4f>;
struct VertexOutput{at:vec3f,tint:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let base=i*6u;
 let center=miamiBirdFlight[base];
 let arm=miamiBirdFlight[base+1u];
 let up=miamiBirdFlight[base+2u];
 let nose=miamiBirdFlight[base+3u];
 let joint=miamiBirdFlight[base+4u];
 let feeding=miamiBirdFlight[base+5u];
 let index=(v.vertexIndex%${vertexCount}u+u32(feeding.z)*${vertexCount}u)*2u;
 let skin=miamiBirdSkin[index];
 var p=skin.xyz;
 if(skin.w==1.){
  let span=max(0.,abs(p.x)-.025);
  let humerus=min(.228,span);
  let outer=span-humerus;
  let bend=humerus*joint.xy+outer*joint.zw;
  let air=vec3f(sign(p.x)*(.025+bend.x),p.y+bend.y,p.z-.08*outer*abs(joint.w));
  // Folded primaries lie over the tail and the coverts over the flanks.
  let width=.024+min(.029,span*.395)-.026*smoothstep(.16,.524,span);
  let folded=vec3f(sign(p.x)*width,.019+.583*p.y+.156*p.z,.016-.408*span+.443*p.z);
  p=mix(folded,air,arm.w);
 }else if(skin.w==2.){
  let pivot=vec3f(0.,.022,.069);
  let d=p-pivot;
  let bow=vec3f(d.x,.437*d.y-.899*d.z-.055,.899*d.y+.437*d.z+.034);
  let q=mix(d,bow,feeding.x);
  let look=vec3f(q.x*nose.w+q.z*up.w,q.y,q.z*nose.w-q.x*up.w);
  p=mix(p,pivot+look,smoothstep(.073,.108,p.z));
 }else if(skin.w==3.){
  p=mix(p,vec3f(p.x,-.039-.13*p.z,p.y+.015),arm.w);
 }
 var o:VertexOutput;
 o.at=center.xyz+center.w*(arm.xyz*p.x+up.xyz*p.y+nose.xyz*p.z);
 o.tint=feeding.y*miamiBirdSkin[index+1u].xyz;
 return o;
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{
 let face=c.normal;
 let low=vec3f(.27,.34,.39)+vec3f(.09,.119,.149)*face.y;
 let key=max(0.,.878*dot(face,cityFxSun.xyz)+.122)*sunlightPower();
 let albedo=c.tint*mix(low+key*vec3f(1.28,1.045,.795),vec3f(.036,.063,.107),nightfall());
 return vec4f(aerial(albedo,c.at),1.);
}
`;
