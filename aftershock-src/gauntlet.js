import {state as s} from './state.js';
import {lens} from './eye.js';
import {Grasp,links,breadth} from './games/grasp.js';
import {lathe,rounded} from './games/tube.js';
import {standby,aside} from './standby.js';

// A rigger's right glove. The tenons of each gauntlet section sit
// inside its neighbour even with the last two fingers fully curled.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const attributes={graspN:"float32x3",graspPart:"float32x3"};
const body=standby(spawn({gauntlet:false,at:[aside,0,0,0],size:[2,2,2]}),t=>t.gauntlet);
const hand=new Grasp();
export const buffers={loadRig:hand.pose};

export function presentHand(dt){
 const showing=hand.on;
 if(!hand.update(s,lens,dt,time.now,!me?.reduceMotion,canvas.width/Math.max(1,canvas.height))){
  if(showing){body.gauntlet=false;hand.pose[267]=0;gpu.writeBuffer(hand.pose);}
  return;
 }
 if(!showing)body.gauntlet=true;
 const anchor=body.at,v=lens.at;
 if(anchor.x!==v.x||anchor.y!==v.y||anchor.z!==v.z){anchor.x=v.x;anchor.y=v.y;anchor.z=v.z;}
 hand.pose[266]=me?.reduceFlashing?0:1;
 hand.pose[267]=1;gpu.writeBuffer(hand.pose);
}
export function mesh(m){
 let bone=0,sx=1,sy=1;
 const pen={vertex(x,y,z,nx,ny,nz,id,edge){
  const a=nx/sx,b=ny/sy,u=1/Math.hypot(a,b,nz);
  m.vertex(x*sx,y*sy,z+.5,a*u,b*u,nz*u,id,edge,bone);
 }};
 const {turn,block}=lathe(pen,true),{pad}=rounded(pen);
 // Canvas, cowhide, black rubber, enamel, aged steel, copper, nickel,
 // porcelain, oil, exposed glass, light guide, tape and graphite.
 const sock=0,hide=1,gum=2,paint=3,iron=4,wire=5,steel=6,
  ivory=7,oil=8,dial=9,lumen=10,tape=11,graphite=12;
 function raised(z,r,w,id,sides=32,b=.002){
  const a=z-.5*w,d=z+.5*w;
  b=Math.min(b,w*.37);
  turn(0,0,[[a,r-b*1.4,id,.25],[a+b,r,id,1],[d-b,r,id,.79],[d,r-b*1.4,id,.29]],id,sides);
 }
 function bolt(x,y,z,r=.0027){
  turn(x,z,[[y,r*1.28],[y+.00048,r*1.28,steel],[y+.00086,r,iron,1],
   [y+.00152,r,steel,1],[y+.00191,r*.85,iron],[y+.00191,r*.38,oil],[y+.00182,0]],oil,8,1,0,true);
 }
 // Curved hoses have actual section, so the reflected sky travels
 // across the braid as the fingers wrap around the load.
 function hose(a,b,c,r,id,steps=12){
  let ring=null;
  const n=7;
  for(let j=0;j<=steps;j++){
   const t=j/steps,u=1-t,row=[];
   const x=a[0]*u*u+2*b[0]*t*u+c[0]*t*t;
   const y=a[1]*u*u+2*b[1]*t*u+c[1]*t*t;
   const z=a[2]*u*u+2*b[2]*t*u+c[2]*t*t;
   let l=u*(b[0]-a[0])+t*(c[0]-b[0]),h=u*(b[1]-a[1])+t*(c[1]-b[1]),d=u*(b[2]-a[2])+t*(c[2]-b[2]);
   const v=1/Math.hypot(l,h,d);
   l*=v;h*=v;d*=v;
   const k=1/Math.hypot(l,d),p=d*k,q=-l*k;
   for(let i=0;i<n;i++){
    const f=i*6.283185307/n,U=Math.cos(f),V=Math.sin(f);
    const nx=U*p+V*h*q,ny=V*(p*d-q*l),nz=U*q-V*h*p;
    row.push([x+r*nx,y+r*ny,z+r*nz,nx,ny,nz,id,.35,bone]);
   }
   if(ring)for(let i=0;i<n;i++){
    const k=(i+1)%n;
    for(const pt of [row[i],row[k],ring[i],ring[i],row[k],ring[k]])m.vertex(...pt);
   }
   ring=row;
  }
 }
 // The protective sleeve, two layers of binding and a spun copper
 // solenoid. Visible profile changes follow the forearm rather than
 // appearing as rings painted on a tube.
 sy=.89;
 turn(0,0,[[-.404,.081],[-.292,.086],[-.217,.077],[-.179,.083],[-.153,.071],
  [-.148,.074],[-.138,.078],[-.127,.076],[-.115,.068],[-.112,.070],
  [-.107,.073],[-.103,.072],[-.099,.067],[-.076,.061]],sock,26);
 raised(-.151,.078,.011,tape,26,.0013);
 raised(-.097,.071,.009,hide,26);
 sy=.84;
 turn(0,0,[[-.094,.056],[-.087,.066,iron,.76],[-.084,.068,graphite,1],[-.078,.068],
  [-.075,.065],[-.014,.060],[-.005,.061],[.003,.052],[.009,.048]],gum,36);
 raised(-.077,.069,.0077,paint,36);
 raised(-.065,.067,.011,iron,36);
 raised(-.025,.065,.037,graphite,36);
 for(let j=0;j<6;j++)raised(-.058+j*.00446,.0665-.00017*j,.00426,j===4?lumen:wire,36,.00126);
 raised(-.03,.067,.006,steel,36);
 raised(-.017,.066,.016,paint,36);
 raised(-.007,.063,.004,gum,36);
 sx=1;sy=.594;
 turn(0,0,[[-.032,.045],[-.009,.048],[.009,.053],[.032,.055],[.052,.0555],[.071,.053],
  [.083,.047],[.091,.033],[.092,0]],hide,26);
 raised(.016,.055,.009,gum,26);
 // Knuckle bar under a pair of folded side guards.
 sy=1;
 pad(-.001,.017,.068,.097,.018,.033,.007,gum);
 pad(-.001,.025,.069,.085,.009,.022,.0037,graphite);
 for(let i=-1;i<=1;i+=2){
  pad(.042*i,.018,.037,.014,.013,.059,.004,iron);
  pad(.040*i,.024,.034,.012,.011,.05,.004,paint);
  bolt(.04*i,.029,.018,.0021);bolt(.04*i,.029,.051,.0022);
  hose([.037*i,.029,.014],[.062*i,.043,-.007],[.045*i,.037,-.056],.00385,oil);
  hose([.033*i,.030,.012],[.051*i,.046,-.015],[.038*i,.046,-.049],.00223,wire);
  hose([.038*i,.028,.045],[.042*i,.036,.058],[.033*i,.024,.072],.00242,wire,7);
  pad(.036*i,.042,-.035,.011,.012,.018,.0033,iron);
 }
 pad(0,.031,.033,.072,.012,.076,.0051,graphite);
 pad(0,.035,.033,.068,.011,.069,.0042,paint);
 for(const i of [-1,1])for(const z of [.006,.06])bolt(i*.027,.0402,z,.0027);
 // Oil-filled pressure gauge. The graduations, pointer and glass
 // share a single plane. This keeps them stable at grazing angles.
 turn(0,.033,[[.037,.032],[.0409,.032,iron,.28],[.0419,.0308,graphite,.78],[.044,.0308,steel,.55],
  [.0455,.0299,steel,1],[.0461,.0283,wire,.52],[.0461,.0272,oil],[.0457,.0262,oil],[.0452,.0255,dial],[.0452,0]],gum,48,1);
 turn(0,.033,[[.0451,.0028],[.046,.0028,steel,.8],[.0465,.0023,graphite],[.0465,0]],oil,12,1);
 // Five separate light pipes between the working coil and the gauge.
 pad(0,.052,-.021,.057,.012,.017,.003,iron);
 pad(0,.058,-.021,.05,.003,.012,.0012,oil);
 for(let j=0;j<5;j++)pad((j-2)*.0093,.0596,-.021,.007,.0013,.0078,.00046,13+j);
 for(let i=0;i<4;i++){
  const x=links[i][0];
  pad(x,.024,.078,.019,.012,.017,.0041,paint);
  block(x,.0301,.077,.011,.00095,.0025,steel,.42);
 }
 // The gauntlet is flexible leather on its inside and segmented
 // outside. There is no scale-to-zero hide or screen-space sprite.
 for(let i=0;i<5;i++){
  for(let j=0;j<3;j++){
   bone=1+i*3+j;
   const l=links[i][3+j],r=(j===0?.01276:j===1?.0116:.01074)*breadth(i);
   const end=j===2;
   sy=1.041;
   turn(0,0,[[-.83*r,0],[-.69*r,.69*r],[-.29*r,.917*r],[.089*r,r],
    [.29*l,r],[.74*l,r*.938],[.87*l,.859*r],[l,.694*r],[l+.209*r,.391*r],[l+.256*r,0]],hide,12);
   sy=1;
   for(let h=0;h<(j===0?2:1);h++)raised(r*(.071+h*.251),r*1.048,.00275,gum,12,.0007);
   const length=l*(j===0?.687:.64),z=l*(j===0?.61:.621);
   pad(0,r*.845,z,r*1.57,r*.506,length,.0027,graphite);
   pad(0,r*1.07,z,r*1.43,r*.339,length-.0012,.0026,j===1?iron:paint);
   if(end){
    pad(0,r*1.204,z,r*.957,.0019,.0057,.00079,oil);
    block(0,r*1.301,z,r*.79,.00086,.0021,lumen,.21);
   }else{
    for(let h=-1;h<=1;h+=2)block(0,r*1.244,z+h*length*.175,r*.863,.0007,.00168,oil,.19);
    if(j===0)bolt(0,r*1.24,z+length*.334,.00161);
   }
  }
 }
}

export const shader=`
var<storage,read> loadRig:array<vec4f>;
struct VertexOutput{at:vec3f,n:vec3f,stock:vec3f,coat:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 if(!isMainCamera||loadRig[66].w<.5){o.at=camera.at-camera.forward;return o;}
 let j=u32(v.graspPart.z+.5)*4u;
 var p=v.at;var n=v.graspN;
 o.stock=p;o.coat=v.graspPart;
 if(j>0u){
  let link=mat3x3f(loadRig[j+1u].xyz,loadRig[j+2u].xyz,loadRig[j+3u].xyz);
  p=loadRig[j].xyz+link*p;n=link*n;
 }
 let grip=mat3x3f(loadRig[1].xyz,loadRig[2].xyz,loadRig[3].xyz);
 let root=loadRig[0].xyz;
 let elbow=vec3f(.36*loadRig[0].w,-.46,.069);
 var arm=root+grip*p*loadRig[66].x;
 let bend=smoothstep(.071,.35,-p.z);
 arm+=bend*(elbow-(root-grip[2]*.35));
 let eye=mat3x3f(camera.right,camera.up,camera.forward);
 o.at=camera.at+eye*vec3f(arm.xy*loadRig[65].x,arm.z)*.577;
 o.n=eye*(grip*n);
 return o;
}
fn gaugeInk(d:f32,aa:f32)->f32{return 1.-smoothstep(-aa,aa,d);}
fn fragment(c:VertexOutput)->vec4f{
 let q=c.stock;let k=u32(c.coat.x+.5);
 let bevel=c.coat.y;let joint=c.coat.z;
 let g=loadRig[64];let press=loadRig[65];let mode=loadRig[66];
 let v=normalize(camera.at-c.at);
 let uv=vec2f(q.x-.38*q.y+.003*joint,q.z+.614*q.y+.011*joint);
 let dx=dpdx(uv);let dy=dpdy(uv);
 let px=max(length(dx),length(dy));let aa=clamp(px*.64,.000096,.0017);
 if(k<3u||k==11u){
  let dye=select(select(select(20u,21u,k==1u),22u,k==2u),23u,k==11u);
  let section=select(.054,.012,joint>.5);
  let across=(abs(atan2(q.x,q.y+.0000001))-1.5707963)*section;
  let seam=vec2f(across,q.z+.07+.014*joint);
  let live=mix(vec3f(.071,1.184,1.616),vec3f(2.62,.152,.021),g.w);
  let glow=select(exp(-abs(q.z+.041)*81.),smoothstep(.003,.024,q.z)*.53,joint>.5);
  return kitSurface(c.at,c.n,q,dye,seam,px,live*glow*(.338*g.z+.207*press.z*mode.z));
 }
 let b=textureSampleGrad(patinaMap,repeatSampler,uv*3.78+vec2f(.417,.16),4,dx*3.78,dy*3.78).rgb;
 let f=textureSampleGrad(patinaMap,repeatSampler,uv*4.33+vec2f(.17,.412),6,dx*4.33,dy*4.33).rgb;
 let grain=grainAt(vec2f(uv.x*.823+.375*uv.y,uv.y),2107.,px);
 let oxide=clamp((b.r-.312)*1.26,-.42,.43);
 let soil=clamp((f.g-.339)*1.97,-.43,.59);
 let chart=array<vec3f,13>(
  vec3f(.064,.054,.041), vec3f(.052,.036,.025), vec3f(.014,.015,.016), vec3f(.678,.158,.019),
  vec3f(.101,.128,.139), vec3f(.497,.185,.058), vec3f(.329,.352,.348), vec3f(.717,.656,.49),
  vec3f(.008,.01,.011), vec3f(.684,.623,.465), vec3f(.096,.079,.036), vec3f(.756,.624,.372),vec3f(.041,.053,.056));
 let steel=k==4u||k==5u||k==6u||k==12u;
 let cloth=k<3u||k==11u;
 let ceramic=k==3u||k==7u;
 let paint=smoothstep(.512,.87,.648*f.r+.222*b.b+.211*soil+.38*bevel+.21*grain);
 let peeling=paint*select(.128,1.,ceramic);
 var albedo=chart[min(k,12u)];
 var cavity=clamp(.81+q.y*4.+bevel*.154,.46,1.);
 var nick=0.;var emission=vec3f(0.);
 let amber=mix(vec3f(.071,1.184,1.616),vec3f(2.62,.152,.021),g.w);
 if(k==3u){
  // Stencilled warning chevrons on the cuff, under chipped enamel.
  if(q.z<-.007&&joint<.5){
   let bar=abs(fract((q.x+q.y*.65-q.z*.75)*67.)-.5);
   albedo=mix(albedo,vec3f(.024,.022,.02),gaugeInk(bar-.219,aa*67.));
  }
  if(joint>.5){
   let bar=gaugeInk(abs(abs(q.x)-.005)-.0007,aa);
   albedo=mix(albedo,vec3f(.876,.733,.491),bar*.81);
  }
 }
 albedo=mix(albedo,mix(vec3f(.052,.041,.032),vec3f(.292,.263,.221),paint),peeling);
 albedo*=clamp(.934+soil*.335+oxide*.291+grain*.238,.34,1.51);
 if(k==9u){
  let u=q.xz-vec2f(0.,.033);let r=length(u);
  let a=atan2(u.x,u.y+.0000001);
  let angle=abs(a);
  let rim=1.-smoothstep(1.91,1.99,angle);
  let fine=abs(fract(6.283777*a+.5)-.5);
  let heavy=abs(fract(1.04711*a+.5)-.5);
  let long=gaugeInk(max((heavy-.074)*.019,.0169-r),aa);
  let short=gaugeInk(max((fine-.121)*.0031,.02065-r),aa);
  let scale=max(long,short)*rim*(1.-smoothstep(.0236,.0242,r));
  let over=smoothstep(1.302,1.38,a);
  let line=gaugeInk(abs(r-.0239)-.00039,aa);
  albedo=mix(albedo,vec3f(.736,.039,.009),over*rim*gaugeInk(abs(r-.0206)-.0026,aa));
  albedo=mix(albedo,vec3f(.032,.033,.032),max(scale,line));
  let t=dot(u,g.yx);let w=dot(u,vec2f(g.x,-g.y));
  let needle=gaugeInk(max(abs(w)-(.00125-.032*t),max(t-.0206,-.005-t)),aa);
  let shadow=gaugeInk(max(abs(w-.0018)-.00104,abs(t-.006)-.012),aa*1.44);
  albedo*=1.-.318*shadow;
  albedo=mix(albedo,vec3f(.751,.044,.009),needle);
  let meter=gaugeInk(max(abs(u.y+.0093)-.00271,abs(u.x)-.0081),aa);
  let dash=gaugeInk(abs(fract(u.x*272.+.5)-.5)-.31,aa*168.);
  albedo=mix(albedo,vec3f(.017,.018,.019),meter);
  emission+=amber*meter*dash*smoothstep(u.x-.0008,u.x+.0008,g.z*.016-.008)*.683;
  cavity=.988-.43*smoothstep(.022,.026,r);
  emission+=vec3f(.391,.226,.091)*albedo*nightfall();
 }
 if(k==10u){
  emission=amber*(.035+.716*g.z+.274*press.z*mode.z);
  albedo*=.24;
 }
 if(k>=13u){
  let led=smoothstep(f32(k-13u),f32(k-13u)+.69,g.z*5.31);
  emission=amber*(led+.15*g.w);
  albedo=vec3f(.012,.021,.023);
 }
 let n=normalize(c.n+camera.forward*(.039*soil+nick+.081*grain)+camera.right*(.044*oxide+.028*grain));
 let facing=clamp(dot(v,n),0.,1.);
 let ray=reflect(-v,n);
 let sky=daylightIrradiance(n);
 let sun=max(.0,dot(n,cityFxSun.xyz))*sunlit(c.at,n)*sunlightPower();
 let diffuse=(vec3f(.219,.185,.146)+sky*vec3f(.814,.832,.804))*cavity+vec3f(1.17,.988,.813)*sun;
 let clean=k==9u||k==6u;
 let power=select(select(select(41.,93.,ceramic),157.,steel),289.,clean);
 let spec=pow(max(.00001,dot(n,normalize(v+cityFxSun.xyz))),power);
 let horizon=mix(vec3f(.143,.113,.101),skyWash(ray),.21+.74*smoothstep(.02,.76,ray.y));
 let reflection=horizon+vec3f(1.16,1.,.87)*sun*spec*(power+2.)*.082;
 let gloss=select(select(.043,.077,ceramic),.224,steel)+.104*peeling;
 let F=mix(gloss,select(.707,.945,clean),pow(1.-facing,5.));
 let rough=clamp(.912+.308*oxide+.43*grain-.26*soil+nick,.14,1.48);
 let tinted=select(vec3f(1.),vec3f(1.36,.714,.395),k==5u);
 var color=(albedo*diffuse+reflection*tinted*F*select(rough,1.,clean)*select(1.,.27,cloth))*cavity;
 color*=mix(vec3f(1.),vec3f(.216,.285,.438),nightfall());
 let spill=select(exp(-abs(q.z+.041)*81.),smoothstep(.003,.024,q.z)*.53,joint>.5);
 color+=burstLight(c.at,n,ray,albedo+.037,vec3f(F),select(.493,.171,steel||clean),.0)*cavity;
 color+=spill*amber*(.042+albedo)*(.338*g.z+.207*press.z*mode.z);
 return vec4f(max(vec3f(.001),color+emission),1.);
}
`;
