import {breeze} from './breeze.js';
import {combustion,feed} from './games/vapour.js';
import {current,binJets,condense,maxJets,jetBins,advanceHeads} from './solid/suspension.js';
// Dust and soot transported by a compressible velocity field. A source
// lives in metres, pushes the air in its own direction and carries heat.
// Bin sources into eight-cell neighborhoods. An empty room needs no air steps.
import {sequence,fines} from './solid/matter.js';
import {movingSpanCount} from './stage.js';
import {state as city} from './state.js';
import {send} from './send.js';
// Spawn infers the texture dimension here before a player exists.
// Keep the three axes literal. fit() still sizes the mobile volumes.
const grid=[128,48,96],tracks=[128,48,192];
const flow={size:grid,format:'rgba16float'};
// Two independent material coordinates, refreshed half a period apart.
// Storing the two volumes in one texture keeps the pressure pass small.
const paths={size:tracks,format:'rgba16float'};
// Cells of the lit cloud, and of the near air before the eye. A phone's
// picture of the smoke is half a desk's: so are these and the moving air,
// before any of them is made. Apple's GPU lays each slice of a volume in
// tiles of 64 by 32 such cells and takes a begun tile whole: 96 by 36 took
// the room of 128 by 64, so a phone's volumes are whole tiles. The long side
// of the columns lies along the long side of the glass, see columnSpot.
const cloud=[256,96,192],columns=[256,144,49];
let phoneAir=false,airTier=0;
function fit(){
 if(pointer.touch)phoneAir=true;
 const tier=city.vrSmallVolumes?2:phoneAir?1:0;
 if(tier===airTier)return;
 const visor=tier===2,phone=tier===1;
 grid[0]=tracks[0]=visor?64:128;
 grid[1]=tracks[1]=tier?32:48;
 grid[2]=visor?48:phone?64:96;
 tracks[2]=grid[2]*2;
 cloud[0]=visor?128:phone?192:256;cloud[1]=tier?64:96;cloud[2]=visor?96:phone?128:192;
 columns[0]=tier?64:256;columns[1]=visor?64:phone?128:144;
 // A resized field has no usable history. Keep the actual queued blasts.
 clear=true;airTier=tier;
}
const cells=a=>a[0]*a[1]*a[2];
const injectors=new Float32Array(5*4+maxJets*12);
let r=sequence(978763);
// What the GPU alone holds of the sources, their bins and the street's
// dust, see send.js.
const sources=new Float32Array(0),bins=new Uint32Array(0),ash=new Uint32Array(0);
const bedDust=new Uint32Array(160*292+1);
let lay=false,priorBed=null,settling=0,driftTime=0;
// Only the previous footprint can still hold powder outside the
// new one. Begin with the full table to establish its GPU length.
let bedStart=0,bedEnd=bedDust.length;
function prepareBed(dt,reset){
 lay=false;
 const q=city.fallout;
 if(!q)return;
 if(priorBed!==q||reset){
  priorBed=q;driftTime=0;settling=0;
  const first=q[0],metro=city.game===102,stride=metro?160:96,header=metro?2:1;
  const x=metro?first&65535:first&255,y=metro?first>>>16:(first>>>8)&255;
  const w=metro?q[1]&65535:(first>>>16)&255,h=metro?q[1]>>>16:first>>>24;
  const start=h?1+y*stride+x:bedDust.length,end=h?1+(y+h-1)*stride+x+w:1;
  const lo=reset||bedDust[0]?0:Math.min(bedStart,start);
  const hi=reset?bedDust.length:Math.min(bedDust.length,Math.max(bedEnd,end));
  bedDust.fill(0,lo,hi);
  for(let i=0;i<h;i++){
   const offset=1+(i+y)*stride+x;
   for(let j=0;j<w;j++){
    const v=q[header+i*w+j];bedDust[offset+j]=v;
    if((v&65535)!==(v>>>16))settling=1;
   }
  }
  // A failed transfer leaves an unknown prefix on the renderer.
  // Refresh every row on the next new snapshot in that case.
  bedStart=0;bedEnd=bedDust.length;
  if(lo<hi)send(ash,bedDust,lo,hi-lo);
  bedStart=start;bedEnd=end;lay=true;return;
 }
 if(!settling||city.playing)return;
 driftTime+=dt;
 const step=Math.min(32,Math.floor(driftTime*8));
 if(step!==bedDust[0]){
  bedDust[0]=step;send(ash,bedDust,0,1);lay=true;
  if(step===32)settling=0;
 }
}
export const buffers={rayGate:()=>96*54*8+32*12*24*4+cells(cloud)/16,cityFxAsh:ash,airSources:sources,airBins:bins,flowSpace:()=>48,airWalls:()=>cells(grid)*4};
export const textures={
 dustBounds:{size:[96,54,1],format:'rgba16float'},
 driftAir:flow,driftGas:flow,flowAir:flow,flowGas:flow,eddyField:flow,
 driftTrace:paths,flowTrace:paths,
 airUsed:{size:[32,12,24],format:'rgba8unorm'},
 airGrain:{size:[40,40,40],format:'rgba8unorm'},
 airParcel:{size:cloud,format:'rgba16float'},
 dustView:{size:.46,format:'rgba16float'},
 airColumns:{size:columns,format:'rgba16float'},
 streetPowder:{size:[576,960],format:'rgba8unorm'},
 dustEddies:{size:[48,48,48],format:'rgba8unorm'}
};
// Zero means no active volume. Keep the serial across resets so the
// first impact at the same time in two rounds cannot be mistaken for one.
let airSequence=0;
let target=0,duration=0,delta=0,elapsed=0,clear=true,live=false,pulse=0;
let lowX=0,lowY=0,lowZ=0,highX=0,highY=0,highZ=0;
let bake=true,sculpt=true;
const count=()=>target;
const tracePowder=()=>lay?1:0;
// Use the same conservative world-space bound as the imaging passes.
// A distant lens looking across the basin doesn't pay for near air.
function nearColumns(){
 if(!live||city.vrDirect)return 0;
 const x=city.viewerX,y=city.viewerY,z=city.viewerZ;
 if(x==null)return columns[0]*columns[1];
 const dx=Math.max(0,injectors[4]-x,x-injectors[8]);
 const dy=Math.max(0,injectors[5]-y,y-injectors[9]);
 const dz=Math.max(0,injectors[6]-z,z-injectors[10]);
 return dx*dx+dy*dy+dz*dz<556.110724?columns[0]*columns[1]:0;
}
export const passes=[
 {label:'Eddy seeds',shader:'eddySeeds',ahead:true,target:'dustEddies',count:()=>{if(!bake||!city.curtain.open)return 0;bake=false;return 48*48*48;}},
 {label:'Light on the eddies',shader:'buildEddies',ahead:true,target:'airGrain',count:()=>{if(!sculpt||!city.curtain.open)return 0;sculpt=false;return 64000;}},
 {label:'Reset pressure boundaries',shader:'eraseAirWalls',ahead:true,count},
 {label:'Moving faces in the airflow',shader:'fillAirWalls',ahead:true,count:()=>target&&city.parts.size?movingSpanCount():0},
 {label:'Air transport',shader:'carryAir',ahead:true,target:['driftAir','driftGas','driftTrace'],count},
 {label:'Pressure and scattering',shader:'pressAir',ahead:true,target:['flowAir','flowGas','eddyField','flowTrace'],count},
 {label:'Empty air',shader:'airRange',ahead:true,target:'airUsed',count:()=>target?32*12*24:0},
 {label:'Fallout',shader:'collectPowder',ahead:true,target:'streetPowder',times:tracePowder},
 {label:'Light in the cloud',shader:'scatterCells',ahead:true,target:'airParcel',count:()=>live?Math.ceil(cells(cloud)/8):0},
 {label:'Light through the near air',shader:'lightColumn',ahead:true,target:'airColumns',count:nearColumns},
 {label:'Locate visible air',shader:'surveyCloud',ahead:true,count:()=>live?cells(cloud)/64:0},
 {label:'Depth of the plume',shader:'fixCloud',ahead:true,target:'dustBounds',count:()=>live?96*54:0},
 {label:'Obscurants',shader:'throughAir',ahead:true,target:'dustView',times:()=>live?1:0}
];
// Queue sources in their original order. Condensation can be busy
// enough for tens of thousands of parcels between two displays.
const queued=[];
const breezeFlow=typeof current==="function"?current():null;
let jets=breezeFlow?.jets||new Float64Array(12*1024),queuedEnd=0;
// Each row carries position and velocity, then radius, life, age,
// release time, spin, swell, curl, foot, total mass and released fraction.
let fronts=breezeFlow?.fronts||new Float64Array(16*512),heads=0; // End offset of the live rows.
// An exceptionally large pressure wave can outgrow the native arrays.
// Once it recedes, return to them without discarding live parcels.
// Leave half of the array free to avoid copying back and forth.
function restoreFlow(){
 if(!breezeFlow)return;
 if(jets!==breezeFlow.jets&&queuedEnd<=breezeFlow.jets.length/2)jets=breezeFlow.jets;
 if(fronts!==breezeFlow.fronts&&heads<=breezeFlow.fronts.length/2){
  if(heads)breezeFlow.fronts.set(fronts.subarray(0,heads));
  fronts=breezeFlow.fronts;
 }
}
// The moving grid covers the volume around active sources. Remember
// recent emission points so a second hit across the district expands
// the region without translating or erasing the previous cloud.
let originX=-40,originZ=-30,metres=1,fromX=-40,fromZ=-30,priorScale=1;
const sites=new Map();
function notice(x,y,z){
 const i=Math.floor(x/12),j=Math.floor(z/12),key=i+256*j;
 let a=sites.get(key);
 if(!a)sites.set(key,a={x:i*12+6,z:j*12+6,y:0,t:0});
 a.y=Math.max(a.y,y);a.t=elapsed;
}
function volume(){
 fromX=originX;fromZ=originZ;priorScale=metres;
 let x0=1e6,z0=1e6,x1=-1e6,z1=-1e6,y=0;
 for(const [key,a] of sites){
  if(elapsed-a.t>18){sites.delete(key);continue;}
  x0=Math.min(x0,a.x-6);x1=Math.max(x1,a.x+6);z0=Math.min(z0,a.z-6);z1=Math.max(z1,a.z+6);y=Math.max(y,a.y);
 }
 if(x0>x1)return;
 if(!clear&&x0>=originX+10&&x1<=originX+80*metres-10&&z0>=originZ+9&&z1<=originZ+60*metres-9&&y<=30*metres-2)return;
 let u=0,v=0,k=1;
 if(z0< -59){u=16;v=-104;k=1.6;}
 if(x0<u-40*k+8||x1>u+40*k-8)u=4*Math.round((x0+x1)/8);
 if(z0<v-30*k+8||z1>v+30*k-8)v=4*Math.round((z0+z1)/8);
 k=Math.max(k,Math.ceil(8*Math.max((y+4)/30,(x1-x0+26)/80,(z1-z0+24)/60))/8);
 if(!clear)k=Math.max(metres,k);
 metres=k;originX=u-40*k;originZ=v-30*k;
}
function front(x,y,z,dx,dy,dz,s,dust,life,dose=0){
 // The first pulse of pressure carries a rolling head of dense
 // material. It entrains air, spreads and releases the remaining fines.
 const speed=Math.hypot(dx,dz);
 const near=1./(1.+.021*Math.max(0.,y-5.)**2);
 const spin=(.78+r()*.52)*Math.min(9.16,.51*speed),swell=.71+r()*.71;
 const foot=near*Math.min(1.,speed/8.2);
 // A fast ground current starts by travelling outwards. Only a
 // fraction of it curls past the front as a rising lobe.
 const curl=dose ? .58+r()*.719 : .39+r()*.69;
 const yieldMass=dose||dust*s*s*s*(4.35+life*2.85)*(.37+.63*foot);
 if(heads===fronts.length){
  const grown=new Float64Array(fronts.length*2);
  grown.set(fronts);fronts=grown;
 }
 const a=fronts,i=heads;heads+=16;
 a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=dx;a[i+4]=dy;a[i+5]=dz;
 a[i+6]=s;a[i+7]=life*(.84+.388*foot);a[i+8]=0;a[i+9]=0;
 a[i+10]=spin;a[i+11]=swell;a[i+12]=curl;a[i+13]=foot;
 a[i+14]=yieldMass;a[i+15]=0;
}
function add(x,y,z,radius,dx,dy,dz,speed,dust,soot,heat,roll=0){
 if(city.game===102?x< -424||x>303||z< -418||z>391||y>133:
    x< -91||x>91||z< -186||z>93||y>79)return;
 if(queuedEnd===jets.length){
  const grown=new Float64Array(jets.length*2);
  grown.set(jets);jets=grown;
 }
 const j=queuedEnd;queuedEnd+=12;
 jets[j]=x;jets[j+1]=Math.max(.38,y);jets[j+2]=z;jets[j+3]=radius;
 jets[j+4]=dx;jets[j+5]=dy;jets[j+6]=dz;jets[j+7]=speed;
 jets[j+8]=dust;jets[j+9]=soot;jets[j+10]=heat;jets[j+11]=roll;
}
// Vents follow the exposed edges of a floor, including their rotation.
// The flow through a small set of openings has more speed and throw than
// air escaping among open interior bays. Air is drawn into the rolling
// front and turns upwards as it meets the pavement.
function vent(e,thrust){
 const port=e.outlets;if(!port)return;
 const span=Math.sqrt(port.area);
 for(const face of port.edges){
  const {nx,ny,nz,ux,uy,uz}=face;
  const n=Math.max(1,Math.min(5,Math.round(face.span/2.14)));
  const floor=1./(1.+.0153*Math.max(0,face.y-3.)**2);
  for(let j=0;j<n;j++){
   const pos=face.span*((j+.14+.72*r())/n-.5);
   const x=face.x+ux*pos+.317*nx,y=face.y+uy*pos,z=face.z+uz*pos+.317*nz;
   const v=(.76+.48*r())*port.speed;
   const vy=ny*v-.146*e.dy+.49*r();
   const spread=Math.min(2.48,.619+.144*span)*(.845+.32*r());
   const strength=(.043+1.27*floor)*thrust*(.72+.81*r());
   add(x,y,z,spread,v*nx,vy,v*nz,1.08,strength,0,.006,Math.min(5.7,v*.53));
   if(r()<Math.min(.94,(.052+1.11*floor)*thrust+.02)){
    const duration=Math.min(5.02,1.82+r()*1.59+.075*v)*(.74+.26*floor);
    front(x,y,z,nx*v,vy*.63+.35,nz*v,spread,.254*strength,duration);
   }
  }
 }
}
// Fine material produced by actual moving contacts, including later
// strikes by plates and the gravel bed. The available dose follows
// irreversible work. Splitting one release over more jets divides the
// dose between them; their integrated yield is independent of radius.
function attrition(batch){
 for(let i=0;i<batch.length;i+=7){
  const work=batch[i],x=batch[i+1],y=batch[i+2],z=batch[i+3];
  const u=Math.min(29,batch[i+4]),vx=batch[i+5],vz=batch[i+6];
  const bed=1./(1.+.088*Math.max(0.,y-2.1)**2);
  const q=work*.000103*(.004+.996*bed*bed);
  const radius=Math.min(4.43,.548+Math.cbrt(work)*.0181);
  const speed=Math.min(21,u*.79+1.37)*(.5+.5*bed);
  const effective=1.-Math.exp(-work/119000);
  const launch=effective*.913*(.27+.73*bed);
  const spent=launch<.012?0:launch;
  const total=q/(radius*radius*radius);
  const horizontal=Math.hypot(vx,vz);
  const bias=horizontal/Math.max(1.,u+horizontal);
  const follow=.26+.42*bias;
  if(work>1573)notice(x,y,z);
  add(x,y+.27,z,radius,vx*follow,speed*(.053+.128*bed),vz*follow,speed*.48,total*(1.-spent),0.,0.,speed*.21);
  if(!spent)continue;
  const n=work>1970000?5:work>586000?3:work>151000?2:1;
  const begin=r()*6.2832;
  for(let k=0;k<n;k++){
   const angle=begin+6.2832*(k+.41*r())/n;
   const rate=(.829+.34*r())*speed;
   const dx=Math.cos(angle)*rate+vx*follow,dz=Math.sin(angle)*rate+vz*follow;
   const dy=rate*((.31+.452*r())*bed+.052*(1.-bed));
   const width=radius*(.815+.51*r());
   const life=.859+effective*1.36+r()*.46+1.68*bed;
   front(x,y+.21,z,dx,dy,dz,width,0.,life,q*spent/n);
  }
 }
}
export function disturb(e){
 if(e.k===24){attrition(e.dust);return;}
 const {x,y,z,k,dx,dy,dz,p}=e;
 if(k===1||k===10||k===21||k===44)breeze.impact(x,y,z,k===21?.59:p);
 if(k>=43&&k<=45){
  notice(x,y,z);feed(e,add,r);return;
 }
 if(k===17||k===21||k===23||k===1||k===6||k===16||k===3&&p>.78&&fines[e.m])notice(x,y,z);
 if(k===23&&e.slot){
  const [span,opening,ux,uy,uz,relative]=e.slot;
  // Use the speed through the opening, not the absolute speed of
  // the falling facade. The two portions share one finite dose.
  const v=relative??Math.sqrt(dx*dx+dy*dy+dz*dz);
  const count=Math.max(1,Math.min(5,Math.ceil(span/2.21)));
  const entrain=v*v/(v*v+17.64);
  const radius=1.028+Math.min(.52,opening*.186);
  const mass=p*entrain*(.038+3.61*Math.min(1.,v*.112))/count;
  for(let j=0;j<count;j++){
   const at=((j+.19+r()*.62)/count-.5)*span;
   const flow=.74+.332*r();
   const u=x+at*ux,h=y+at*uy,w=z+at*uz;
   const travel=Math.min(.11,0.524/Math.max(.1,v));
   const carried=mass*(v>1.72?0.718:0);
   const initial=(mass-carried)/(radius*radius*radius);
   add(u+dx*travel,h+dy*travel,w+dz*travel,radius,dx*flow,dy*flow-.22,dz*flow,.64,initial,0,.003,Math.min(4.3,v*.46));
   if(carried)front(u,h,w,dx,dy-.38,dz,radius,0.,0.823+.42*r(),carried);
  }
 }else if(k===17){
  pulse=Math.min(3,pulse+p*1.05);
  // A hard stop close to the bed confines the air under a slab.
  // A collision several storeys up mostly vents into free space.
  // Impact energy arrives compressed into p so undo most of that
  // curve when estimating the mass of fines suspended at the edges.
  const stop=Math.min(1,dy*.143);
  const floor=1/(1+.436*Math.pow(Math.max(0,y-1.86),1.93));
  const thrust=Math.min(1,p*p*7.58)*(.32+.68*stop);
  const discharge=thrust*(.088+floor*.912)*(e.outlets?.48:1);
  vent(e,thrust);
  const count=Math.min(23,Math.max(5,Math.round((dx+dz)*1.59)));
  for(let i=0;i<count;i++){
   const angle=(i+r())*6.283/count,ax=Math.sin(angle),az=Math.cos(angle);
   const f=.86/Math.max(Math.abs(ax),Math.abs(az));
   const v=Math.min(14.4,dy*(.93+floor*.72)+1.14)*(.74+r()*.49);
   const u=x+dx*ax*f,w=z+dz*az*f,height=y+.074+r()*.27;
   const reach=.594+.23*stop+.37*r()+floor*(.57+.27*r());
   const vy=(r()-.42)*.79*stop-.14*dy*(1.-floor);
   add(u,height,w,reach,ax*v,vy,az*v,.53+.54*floor,discharge*(.72+r()*.99),0,.003,Math.min(4.75,v*.39)*floor);
   if(r()<Math.min(.79,.812*floor*thrust))front(u,height,w,ax*v,.187+r()*.47,az*v,reach,.396*discharge,2.25+r()*1.7);
  }
 }else if(k===21){
  for(let i=0;i<4;i++){
   const a=(i+r())*1.571,u=Math.sin(a),w=Math.cos(a);
   const v=6.04+r()*4.89;
   add(x+u*.75,y+(r()-.17)*.49,z+w*.75,.66+p*.26,u*v*1.33,1.24,w*v*1.33,1.14,.212+r()*.22,.012,.026);
   if(i%2)front(x+u*.57,y,z+w*.57,u*v*1.22,.79,w*v*1.22,.63,.118,.34+r()*.19);
  }
 }else if(k===1){
  const f=4.6+2.1*p;const open=(dx||dy||dz)?1:.64;
  add(x,y,z,Math.max(.83,p*1.13),-dx*3,1.86-dy*3,-dz*3,f,.24*open,.122*open,.62);
  for(let i=0;i<5;i++){
   const a=r()*6.283,q=r()*.63+.37;
   const u=Math.sin(a)*q-dx*.31,w=Math.cos(a)*q-dz*.31,v=(r()-.25)*1.2;
   add(x+u*p*.83,y+v*p*.68,z+w*p*.83,.77+p*.42,u*f,v*f*.66,w*f,3.2,(.137+r()*.21)*open,.053*open,.18);
  }
 }else if(k===6&&r()<.66){
  add(x,y+.46,z,.87+p*.38,.24,2.16+.86*p,.2,.38,.003,.215*p,1.26);
 }else if(k===16&&r()<.45){
  add(x,y+.3,z,.72,.15,2.2,.15,.45,.002,.14,.95);
 }else if(k===3&&p>.78&&fines[e.m]){
  const near=1/(1+Math.max(0,y-1.73)*.94);
  const yieldMass=Math.min(1.64,(p-.61)**1.53)*fines[e.m];
  add(x,y+.071,z,.51+Math.min(2.51,p)*(.13+.18*near),0,(near-.52)*.79,0,.63,.079*yieldMass*(.17+.83*near),0,.004);
 }
}
export function airStep(dt,reset){
 fit();
 if(breeze.before(dt,reset,live,injectors,city.rainRate||0))gpu.writeBuffer(breeze.feed,0,8+8*breeze.feed[2]);
 elapsed+=dt;delta+=dt;target=0;
 prepareBed(dt,reset);
 if(reset){
  r=sequence(978763);elapsed=0;delta=0;
  pulse=0;duration=0;clear=true;sites.clear();queuedEnd=heads=0;restoreFlow();
  injectors.fill(0);injectors[3]=1;send(sources,injectors,0,20);
 }
 if(dt>0&&heads){
  const span=Math.min(dt,.084);
  // The native front track trims at the old city's edge. The wide
  // district uses the same reference integrator with its own bounds.
  const end=city.game!==102&&fronts===breezeFlow?.fronts&&jets===breezeFlow.jets?
   breezeFlow.advance(heads/16,queuedEnd/12,span):-1;
  if(end===-1)heads=advanceHeads(fronts,heads,span,add);
  else{heads=(end&65535)*16;queuedEnd=(end>>>16)*12;}
 }
 if(queuedEnd)duration=Math.max(duration,9.2+5.63*pulse);
 pulse*=Math.exp(-dt*.105);
 if(duration<=0){
  if(live){live=false;clear=true;injectors[0]=0;send(sources,injectors,0,20);}
  delta=0;return;
 }
 if(delta<.025&&!queuedEnd)return;
 if(clear){lowX=lowY=lowZ=1e4;highX=highY=highZ=-1e4;}
 if(queuedEnd)volume();
 else{fromX=originX;fromZ=originZ;priorScale=metres;}
 if(jets===breezeFlow?.jets&&(city.game!==102||queuedEnd<=12*maxJets))breezeFlow.mix(queued,queuedEnd/12);
 else condense(queued,jets,queuedEnd/12,city.game===102);
 live=true;target=cells(grid);duration-=delta;

 for(let j=0;j<queued.length;j++){
  const a=queued[j],x=a[0],y=a[1],z=a[2];
  // Filter subcell releases over the finite support of a voxel.
  const size=Math.min(7,Math.sqrt(a[3]*a[3]+.179*Math.max(0,metres*metres-1)));
  const ratio=a[3]/size;
  a[3]=size;a[8]*=ratio*ratio*ratio;a[9]*=ratio*ratio*ratio;a[10]*=ratio*ratio;
  injectors.set(a,20+j*12);
  lowX=Math.min(lowX,x-size-1.5);highX=Math.max(highX,x+size+1.5);
  lowY=Math.min(lowY,y-size-1.5);highY=Math.max(highY,y+size+1.5);
  lowZ=Math.min(lowZ,z-size-1.5);highZ=Math.max(highZ,z+size+1.5);
 }
 const expand=Math.min(.08,delta)*10.5;
 lowX-=expand;lowZ-=expand;highX+=expand;highZ+=expand;highY+=expand;lowY-=expand*.38;
 airSequence=(airSequence&0x7fffff)+1;
 injectors[0]=airSequence;injectors[1]=Math.min(delta,.084);injectors[2]=elapsed;injectors[3]=clear?1:0;
 injectors[4]=Math.max(originX,lowX);injectors[5]=Math.max(0,lowY);injectors[6]=Math.max(originZ,lowZ);
 injectors[7]=Math.min(1,duration/5.1);
 injectors[8]=Math.min(originX+80*metres,highX);injectors[9]=Math.min(30*metres,highY);injectors[10]=Math.min(originZ+60*metres,highZ);
 injectors[11]=queued.length;
 injectors[12]=originX;injectors[13]=0;injectors[14]=originZ;injectors[15]=metres;
 injectors[16]=fromX;injectors[17]=0;injectors[18]=fromZ;injectors[19]=priorScale;
 send(sources,injectors,0,20+queued.length*12);
 if(queued.length)send(bins,jetBins,0,binJets(queued,originX,originZ,metres));
 restoreFlow();queuedEnd=0;delta=0;clear=false;
}
export const shader=`
var<storage,read> airSources:array<vec4f>;
var<storage,read> airBins:array<u32>;
// Origin and cell scale of the gas that is actually in flowAir. A frame
// can reuse a source packet. Reapplying its change of space to a volume
// already in that space drains the cloud and shifts it a second time.
// [0] is its box, [1] the completed source header, and [2] the
// decision for this display. One dispatch writes the decision before
// transport and pressure run. Neither reads a value it is updating.
var<storage,read_write> flowSpace:array<vec4f>;
var<storage,read_write> airWalls:array<atomic<u32>>;
const standardAir=vec3f(80.,30.,60.);
fn airMin()->vec3f{return airSources[3].xyz;}
fn airSpan()->vec3f{return standardAir*airSources[3].w;}
fn powderLo()->vec2f{return select(vec2f(-72.,-168.),vec2f(-410.,-404.),cityFxPaint[196].x==102.);}
fn powderSpan()->vec2f{return select(vec2f(144.,240.),vec2f(720.,788.4),cityFxPaint[196].x==102.);}
// A device with no room for a volume holds it at half its width and
// height, or a quarter. So every pass counts the cells its volume has, and
// a cell is as long along each axis as its count says.
fn airCell(n:vec3u)->vec3f{return airSpan()/vec3f(n);}
// Keep each group inside one jet bin. Nearby cells share all the
// external sources and most of the pressure stencil's neighbours.
// Moving walls use the linear address of wallSlot independently.
fn airIndex(i:u32,n:vec3u)->vec3u{
 // A reduced phone volume can be 18 or 9 cells high. When a
 // four-cell tile would lose the last rows, enumerate whole planes.
 if(((n.x|n.y|n.z)&3u)!=0u){return vec3u(i%n.x,(i/n.x)%n.y,i/(n.x*n.y));}
 let tile=i/64u;let m=n/4u;
 let home=vec3u(tile%m.x,(tile/m.x)%m.y,tile/(m.x*m.y))*4u;
 return home+vec3u(i%4u,(i/4u)%4u,(i/16u)%4u);
}
fn wallSlot(v:vec3u,n:vec3u)->u32{return v.x+n.x*(v.y+n.y*v.z);}
fn eddySeeds(i:u32){
 let cell=vec3u(i%48u,(i/48u)%48u,i/2304u);
 let p=vec2f(cell.xy)+vec2f(17.631,73.32)*f32(cell.z);
 // Periodic distances to eddy centres. At render time they can be
 // stretched into rolling lobes without 27 neighbour tests per ray step.
 let point=(vec3f(cell)+.5)/6.;
 // Store the lobe and the light reaching it in a single trilinear
 // sample. The sun direction is shared by the fog and its shadows.
 let toward=normalize(cityFxSun.xyz+vec3f(0.,1.26,0.))*.185;
 var d2=4.;var sunD=4.;
 for(var z=-1;z<=1;z++){for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){
  let b=floor(point)+vec3f(f32(x),f32(y),f32(z));
  let k=fract((b+8.)*.125)*8.;
  let id=k.xy+vec2f(18.63,32.27)*k.z;
  let seed=vec3f(cityFxHash(id),cityFxHash(id+3.42),cityFxHash(id-1.974));
  let d=point-b-(.09+.82*seed);
  d2=min(d2,dot(d,d));sunD=min(sunD,dot(d+toward,d+toward));
 }}}
 let core=clamp(1.-sqrt(d2)*1.035,0.,1.);
 let skyCore=clamp(1.-sqrt(sunD)*1.035,0.,1.);
 textureStore(dustEddies_next_,cell,vec4f(cityFxHash(p),cityFxHash(p.yx+14.343),skyCore,core));
}
// Accumulation and the last suspended fraction are sent in the same
// compact patch. Shape it around the roughness of the road, keeping
// detail stable in world space through a rewind or a camera move.
var<storage,read> cityFxAsh:array<u32>;
fn ashCell(i:i32,j:i32)->vec4f{
 if(cityFxPaint[196].x==102.){
  return unpack4x8unorm(cityFxAsh[u32(1+clamp(j,0,291)*160+clamp(i,0,159))]);
 }
 return unpack4x8unorm(cityFxAsh[u32(1+clamp(j,0,159)*96+clamp(i,0,95))]);
}
fn collectPowder(p:Pixel)->vec4f{
 let world=powderLo()+p.uv*powderSpan();
 let at=p.uv*select(vec2f(96.,160.),vec2f(160.,292.),cityFxPaint[196].x==102.)-.5;
 let base=vec2i(floor(at));
 let a=ashCell(base.x,base.y);
 let b=ashCell(base.x+1,base.y);
 let c=ashCell(base.x,base.y+1);
 let d=ashCell(base.x+1,base.y+1);
 if(a.z+b.z+c.z+d.z<.0001){return vec4f(0.);}
 let frac=fract(at);
 let haze=mix(mix(a,b,frac.x),mix(c,d,frac.x),frac.y);
 let left=1.-f32(cityFxAsh[0])*.03125;
 let settled=mix(haze.zw,haze.xy,left*left);
 let coarse=cloudN(world*vec2f(.121,.212));
 let wave=cloudN(world*vec2f(.42,.62)+coarse*1.83);
 let grit=cloudN(world*1.72+1.733);
 let imprint=(coarse-.5)*.38+(wave-.5)*.43+(grit-.5)*.166;
 let rail=1.-smoothstep(.12,.84,settled.x);
 let stamp=1.+imprint*(.54+1.29*rail);
 let tone=clamp(settled*stamp,vec2f(0.),vec2f(1.));
 return vec4f(tone.x,mix(tone.x,tone.y,.37),tone.y,0.);
}
fn powderAt(p:vec3f)->f32{
 let uv=(p.xz-powderLo())/powderSpan();
 let edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>.498||p.y>19.){return 0.;}
 let coat=textureSampleLevel(streetPowder,linearSampler,uv,0.);
 let fine=mix(mix(coat.r,coat.g,smoothstep(.1,2.45,p.y)),coat.b,smoothstep(2.56,8.5,p.y));
 return fine*(1.-smoothstep(.446,.498,edge))*(1.-smoothstep(7.3,19.,p.y));
}
fn airborneShade(p:vec3f)->f32{
 if(airSources[0].x<.5){return 1.;}
 let q=(p-airMin())/airSpan();
 if(any(q<vec3f(0.))||any(q>vec3f(1.))){return 1.;}
 let dir=cityFxSun.xyz/airSpan();
 let one=textureSampleLevel(flowGas,linearSampler,q+dir*1.06,0.).z;
 let two=textureSampleLevel(flowGas,linearSampler,q+dir*3.78,0.).z;
 let three=textureSampleLevel(flowGas,linearSampler,q+dir*7.67,0.).z;
 return exp(-(one*.77+two*.99+three*1.34)*airSources[1].w);
}
// Pressure boundaries in the same moving frame as the gas. Inverse-map
// cell centres to each member's local box to avoid filling the broad
// empty corners of a tilted slab. Keep the largest projected obstruction
// and its actual moving face when thin members share one air cell.
fn eraseAirWalls(i:u32){
 let stamp=airSources[0];
 let advance=stamp.x>.5&&any(stamp!=flowSpace[1]);
 if(i==0u){flowSpace[2]=select(vec4f(0.),stamp,advance);}
 if(advance){atomicStore(&airWalls[i],0u);}
}
fn fillAirWalls(i:u32){
 if(flowSpace[2].x<.5){return;}
 let piece=blockerSpan(i+u32(cityFxShutter[1].y));
 let body=(piece.w>>8u)&8191u;
 if(body==0u){return;}
 let ends=gridEnds(piece.xyz);let lo=ends[0];let hi=ends[1];
 let b=(hi-lo)*.5;
 let n=textureDimensions(flowAir);let cell=airCell(n);
 let size=max(cell.x,max(cell.y,cell.z));
 let projected=4.*max(max(b.y*b.z,b.x*b.z),b.y*b.x)/(size*size);
 if(projected<.029){return;}
 let mat=cityFxFrames[body];
 let A=mat[0].xyz;let B=mat[1].xyz;let C=mat[2].xyz;
 let mid=(mat*vec4f((lo+hi)*.5,1.)).xyz;
 let reach=abs(A)*b.x+abs(B)*b.y+abs(C)*b.z;
 let origin=airMin();
 let lower=max(vec3i(0),vec3i(floor((mid-reach-origin)/cell)));
 let upper=min(vec3i(n),vec3i(ceil((mid+reach-origin)/cell)));
 if(any(upper<=lower)){return;}
 let scale=min(1.,projected);
 let r=vec3f(dot(abs(A),vec3f(1.)),dot(abs(B),vec3f(1.)),dot(abs(C),vec3f(1.)))*(.57*size);
 for(var k=lower.z;k<upper.z;k++){
  for(var j=lower.y;j<upper.y;j++){
   for(var l=lower.x;l<upper.x;l++){
    let index=vec3i(l,j,k);
    let p=origin+(vec3f(index)+.5)*cell-mid;
    let h=(abs(vec3f(dot(A,p),dot(B,p),dot(C,p)))-b)/r;
    let distance=max(h.x,max(h.y,h.z));
    if(distance>=1.){continue;}
    let major=select(select(2u,1u,h.y>=h.z),0u,h.x>=max(h.y,h.z));
    let opacity=u32(65535.*scale*clamp(1.25-distance,0.,1.));
    let entry=(opacity<<16u)|(major<<13u)|body;
    atomicMax(&airWalls[wallSlot(vec3u(index),n)],entry);
   }
  }
 }
}
fn wallImpulse(i:u32,at:vec3f,air:vec3f,dt:f32)->vec4f{
 let entry=atomicLoad(&airWalls[i]);
 if(entry==0u){return vec4f(air,0.);}
 let body=entry&8191u;
 let normal=cityFxFrames[body][(entry>>13u)&3u].xyz;
 let speed=cityFxVelocity[body*2u].xyz+cross(cityFxVelocity[body*2u+1u].xyz,at);
 let relative=speed-air;
 let approach=dot(relative,normal);
 let slip=relative-normal*approach;
 let weight=f32(entry>>16u)/65535.;
 let transfer=1.-exp(-dt*weight*(41.+abs(approach)*1.61));
 // The normal motion sweeps out the air in front of a floor.
 // Tangential drag is smaller on a sliding sheet.
 let next=air+transfer*(normal*approach+.103*slip);
 return vec4f(next,weight);
}
// Transport a suspended mineral fraction with a positive, conservative
// donor flux. The three signed components together can remove at most
// the dust present in the donor. Fine grains settle through the gas.
// A donor flux spreads the dust by half a cell's width. Where a volume
// is coarser than 62.5 cm, leaning part of the way to the dust beyond the
// face leaves only the spread of that width, so the cloud stays as dense.
// The last number is how far above its own density a donor may give
// without giving more than it holds.
fn fineWind(a:vec4f,dt:vec3f)->vec4f{
 let rate=(a.xyz-vec3f(0.,.292,0.))*dt;
 let whole=dot(abs(rate),vec3f(1.));
 return vec4f(rate/max(1.,whole),clamp(1./max(.01,whole),1.,1.5));
}
fn mixedFines(donor:vec3f,beyond:vec3f,lean:vec3f,most:vec3f)->vec3f{
 return min(donor*most,mix(donor,beyond,lean));
}
const cycleSpeed=.534;
fn pathUV(q:vec3f)->vec3f{
 let edge=1./f32(textureDimensions(flowTrace).z);
 return vec3f(q.xy,.5*clamp(q.z,edge,1.-edge));
}
fn carryAir(i:u32){
 if(flowSpace[2].x<.5){return;}
 let n=textureDimensions(driftAir_next_);let cell=airIndex(i,n);
 if(cell.z>=n.z){return;}
 let secondTrack=vec3u(0u,0u,n.z);let grain=airCell(n);
 let tc=(vec3f(cell)+.5)/vec3f(n);
 let p=airMin()+tc*airSpan();
 if(any(p<airSources[1].xyz)||any(p>airSources[2].xyz)||coverAt(p)>.5){
  textureStore(driftAir_next_,cell,vec4f(0.));
  textureStore(driftGas_next_,cell,vec4f(0.,0.,0.,-1.));
  textureStore(driftTrace_next_,cell,vec4f(0.));
  textureStore(driftTrace_next_,cell+secondTrack,vec4f(0.));return;
 }
 let stepDt=airSources[0].y;let tm=airSources[0].z;
 // Read only here. All cells finish transport before the pressure pass
 // records the new space, including on a wholly empty first cell.
 let saved=flowSpace[0];
 let old=select(airSources[4],saved,saved.w>0.);
 let same=all(airSources[3]==old);
 var a=vec4f(0.);var gas=vec4f(0.);var trail=vec4f(0.);var other=vec3f(0.);var previousDust=0.;
 if(airSources[0].w<.5){
  let before=select((p-old.xyz)/(standardAir*old.w),tc,same);
  let prev=textureSampleLevel(flowAir,linearSampler,before,0.);
  if(all(before>=vec3f(0.))&&all(before<=vec3f(1.))){previousDust=prev.w;}
  let backtrace=before-prev.xyz*(stepDt/(standardAir*old.w));
  a=textureSampleLevel(flowAir,linearSampler,backtrace,0.);
  gas=textureSampleLevel(flowGas,linearSampler,backtrace,0.);
  // On a translated grid interpolate pressure from the same field
  // used for its gradient. On a fixed grid we load that cell below.
  if(!same){gas.z=textureSampleLevel(eddyField,linearSampler,backtrace,0.).w;}
  if(any(backtrace<vec3f(0.))||any(backtrace>vec3f(1.))){a=vec4f(0.);gas=vec4f(0.);}
  if(a.w+gas.x>.001){
   let track=pathUV(backtrace);
   trail=textureSampleLevel(flowTrace,linearSampler,track,0.);
   other=textureSampleLevel(flowTrace,linearSampler,track+vec3f(0.,0.,.5),0.).xyz;
  }
 }
 var vel=a.xyz;
 var dust=previousDust;
 var soot=gas.x*exp(-.253*stepDt);
 var heat=gas.y*exp(-1.17*stepDt);
 // Split the pressure and velocity steps. Apply the old pressure
 // gradient here, before measuring the new divergence. Advancing
 // both from the old state pumps energy into the shortest waves.
 // Curl and pressure use the same six neighbours, even in clear air.
 if(airSources[0].w<.5&&same){
  let u=vec3i(cell);
  let lo=max(u-1,vec3i(0));let hi=min(u+1,vec3i(n)-1);
  let v=textureLoad(eddyField,u,0);
  let xp=textureLoad(eddyField,vec3i(hi.x,u.yz),0);
  let xm=textureLoad(eddyField,vec3i(lo.x,u.yz),0);
  let yp=textureLoad(eddyField,vec3i(u.x,hi.y,u.z),0);
  let ym=textureLoad(eddyField,vec3i(u.x,lo.y,u.z),0);
  let zp=textureLoad(eddyField,vec3i(u.xy,hi.z),0);
  let zm=textureLoad(eddyField,vec3i(u.xy,lo.z),0);
  let gradP=vec3f(xp.w-xm.w,yp.w-ym.w,zp.w-zm.w);
  vel-=gradP*(.5*stepDt/grain);
  gas.z=v.w;
  if(a.w+gas.x>.004){
   // Return some of the circulation lost to interpolation. A jet
   // needs this most while rapidly rolling into the surrounding air.
   let gradient=vec3f(length(xp.xyz)-length(xm.xyz),length(yp.xyz)-length(ym.xyz),length(zp.xyz)-length(zm.xyz))*(grain.z/grain);
   let normal=gradient*inverseSqrt(dot(gradient,gradient)+.0001);
   let young=1.-smoothstep(.46,3.71,trail.w);
   let strength=min(.699+young*.894,(3.11+young*6.62)/(.2+length(v.xyz)));
   vel+=stepDt*cross(normal,v.xyz)*strength;
  }
 }
 let breeze=smoothstep(1.6,37.,p.y);
 let windSpeed=mix(vec3f(.61,.022,.29),vec3f(2.26,-.06,-.746),breeze);
 let turbulence=sin(p.yzx*1.77+tm*2.04+sin(p.zxy*.72-tm*.76));
 vel+=(windSpeed-vel)*((.181+.158*breeze)*stepDt);
 vel+=turbulence*min(1.,(dust+soot)*4.)*stepDt*vec3f(2.263,1.916,2.263);
 vel.y+=stepDt*(6.3*heat+min(1.,soot)*1.24-min(.61,dust*.132));
 if(airSources[2].w>0.){
  let k=cell*vec3u(16u,6u,12u)/n;
  // A source narrower than a cell is spread over one, its mass kept.
  let spread=.179*(dot(grain,grain)/(3.*.390625)-airSources[3].w*airSources[3].w);
  let range=airBins[k.x+16u*k.y+96u*k.z];
  let off=range&65535u;
  var injection=vec3f(0.);var admission=0.;
  for(var j=0u;j<(range>>16u);j++){
   let id=airBins[off+j];
   let idx=2u+3u*id;
   let center=airSources[idx];let direction=airSources[idx+1u];let fuel=airSources[idx+2u];
   let d=p-center.xyz;let r2=dot(d,d);
   let reach=center.w*center.w+max(0.,spread);
   if(r2>=reach){continue;}
   let w=1.-r2/reach;let held=center.w*center.w/reach;
   let strength=w*w*(1.+.34*turbulence.x)*held*sqrt(held);
   admission+=w;injection+=(direction.xyz+d*(direction.w*inverseSqrt(.074+r2)))*w;
   if(fuel.w>0.){
    let dir=direction.xz*inverseSqrt(.01+dot(direction.xz,direction.xz));
    let radial=dot(dir,d.xz);
    let spin=vec3f(-d.y*dir.x,radial,-d.y*dir.y);
    injection+=spin*(fuel.w*w/center.w);
   }
   dust+=fuel.x*strength;soot+=fuel.y*strength;heat+=fuel.z*strength;
  }
  if(admission>0.){
   let speed=injection/max(.003,admission);
   vel=mix(vel,speed,min(.87,admission*.824));
  }
 }
 // Dense powdered masonry hugs the ground. Inflow from different
 // floors cannot add unlimited upward velocity in the same cell.
 let loft=1.-exp(-dust*3.74);
 let rolling=length(vel.xz);
 let upwash=min(6.6,rolling*.417)*smoothstep(.041,.272,dust);
 vel.y=mix(vel.y,min(vel.y,3.62+upwash+1.34*turbulence.y+.236*max(0.,p.y-1.)),loft);
 let wall=wallImpulse(wallSlot(cell,n),p,vel,stepDt);
 vel=wall.xyz;
 // Turn the downward motion of an approaching floor into a ground
 // current. The pressure correction picks the open side of each cell.
 if(cell.y==0u){vel.y=max(.083,vel.y*.674);}
 vel*=min(1.,25.*inverseSqrt(dot(vel,vel)+.001));
 // Follow two views of the same air parcel. Each of them is replaced
 // only while invisible. A steady current then carries the texture
 // with it indefinitely, without stretching the field into ribbons.
 let drift=(vel-vec3f(.66,0.,.22))*stepDt;
 let phase=fract(tm*cycleSpeed);
 let first=select(trail.xyz,vec3f(0.),phase<stepDt*cycleSpeed);
 let second=select(other,vec3f(0.),fract(phase+.5)<stepDt*cycleSpeed);
 let fade=smoothstep(.0007,.006,dust+soot);
 textureStore(driftTrace_next_,cell,vec4f((first+drift)*fade,min(4.,trail.w+stepDt)*fade));
 textureStore(driftTrace_next_,cell+secondTrack,vec4f((second+drift)*fade,0.));
 // Round explicitly. Some storage-texture conversions truncate the
 // fine fraction twice a step, making dust vanish faster on fast PCs.
 textureStore(driftAir_next_,cell,vec4f(vel,quantizeToF16(min(3.6,dust))));
 textureStore(driftGas_next_,cell,vec4f(min(3.4,soot),min(3.,heat),gas.z,wall.w));
}
fn pressAir(i:u32){
 if(flowSpace[2].x<.5){return;}
 if(i==0u){flowSpace[0]=airSources[3];flowSpace[1]=airSources[0];}
 let n=textureDimensions(flowAir_next_);let cell=airIndex(i,n);let id=vec3i(cell);
 if(cell.z>=n.z){return;}
 let secondTrack=vec3u(0u,0u,n.z);let grain=airCell(n);
 let g=textureLoad(driftGas,id,0);
 let trail=textureLoad(driftTrace,id,0);
 textureStore(flowTrace_next_,cell,trail);
 if(g.w<0.){
  textureStore(flowTrace_next_,cell+secondTrack,vec4f(0.));
  textureStore(flowAir_next_,cell,vec4f(0.));textureStore(flowGas_next_,cell,vec4f(0.));textureStore(eddyField_next_,cell,vec4f(0.));return;
 }
 let a=textureLoad(driftAir,id,0);
 let stepDt=airSources[0].y;
 // Extend velocity and pressure continuously across open edges.
 // Outside the grid there is no suspended material to flow back in.
 let lo=max(id-1,vec3i(0));let hi=min(id+1,vec3i(n)-1);
 let xm=vec3i(lo.x,id.yz);let xp=vec3i(hi.x,id.yz);
 let ym=vec3i(id.x,lo.y,id.z);let yp=vec3i(id.x,hi.y,id.z);
 let zm=vec3i(id.xy,lo.z);let zp=vec3i(id.xy,hi.z);
 let l=textureLoad(driftAir,xm,0);let r=textureLoad(driftAir,xp,0);
 let u=textureLoad(driftAir,yp,0);let b=textureLoad(driftAir,ym,0);
 let f=textureLoad(driftAir,zp,0);let h=textureLoad(driftAir,zm,0);
 let gx=(r.xyz-l.xyz)*(.5/grain.x);let gy=(u.xyz-b.xyz)*(.5/grain.y);let gz=(f.xyz-h.xyz)*(.5/grain.z);
 let curl=vec3f(gy.z-gz.y,gz.x-gx.z,gx.y-gy.x);
 let div=gx.x+gy.y+gz.z;
 let s=textureLoad(driftGas,xm,0);let t=textureLoad(driftGas,xp,0);
 let w=textureLoad(driftGas,yp,0);let m=textureLoad(driftGas,ym,0);
 let o=textureLoad(driftGas,zp,0);let v=textureLoad(driftGas,zm,0);
 // Advance acoustic pressure, with an explicit step bounded by
 // the current cell width. A descending sheet makes a pressure
 // maximum below the sheet and draws a wake down from above.
 let lambda=stepDt/grain;
 let stiffness=min(396.,.509/max(.0004,dot(lambda,lambda)/3.));
 let pressure=clamp(mix(g.z,(s.z+t.z+w.z+m.z+o.z+v.z)/6.,.284)-stepDt*stiffness*div,-124.,124.)*exp(-stepDt*2.69);
 textureStore(eddyField_next_,cell,vec4f(curl,pressure));
 var vel=mix(a.xyz,(l.xyz+r.xyz+u.xyz+b.xyz+f.xyz+h.xyz)/6.,min(.186,stepDt*1.61*1.171875*airSources[3].w*airSources[3].w/dot(grain,grain)));
 vel=select(vel,max(vel,vec3f(0.)),vec3f(s.w,m.w,v.w)<vec3f(0.));
 vel=select(vel,min(vel,vec3f(0.)),vec3f(t.w,w.w,o.w)<vec3f(0.));
 let tc=(vec3f(cell)+.5)/vec3f(n);
 // Optical depth across the broad sky dome, separate from the
 // narrower sun beam. Attenuation at the valley between billows is
 // dominated by the whole column, not just the next ray sample.
 let haze=textureLoad(driftTrace,id+vec3i(secondTrack),0).xyz;
 var skyDepth=0.;
 if(a.w+g.x>.001){
  let inv=vec3f(1.)/airSpan();
  skyDepth=textureSampleLevel(driftAir,linearSampler,tc+vec3f(.1,1.45,.27)*inv,0.).w*1.96
   +textureSampleLevel(driftAir,linearSampler,tc+vec3f(-.84,3.84,-.78)*inv,0.).w*2.58
   +textureSampleLevel(driftAir,linearSampler,tc+vec3f(1.76,7.66,.19)*inv,0.).w*4.11
   +textureSampleLevel(driftAir,linearSampler,tc+vec3f(-2.64,13.6,1.35)*inv,0.).w*4.25;
 }
 textureStore(flowTrace_next_,cell+secondTrack,vec4f(haze,skyDepth));
 let up=cityFxSun.xyz/airSpan();
 let shade=textureSampleLevel(driftAir,linearSampler,tc+up*1.05,0.).w
  +textureSampleLevel(driftAir,linearSampler,tc+up*2.36,0.).w*.83
  +textureSampleLevel(driftAir,linearSampler,tc+up*4.12,0.).w*1.02
  +textureSampleLevel(driftAir,linearSampler,tc+up*7.04,0.).w*.84
  +textureSampleLevel(driftGas,linearSampler,tc+up*1.38,0.).x*1.31;
 // Seven zero donors make every mineral flux exactly zero. Keep
 // the velocity, pressure, soot, heat, tracks and sun attenuation
 // even here: air moves ahead of the dust it will carry.
 if(all(vec4f(a.w,l.w,r.w,b.w)==vec4f(0.))&&all(vec3f(u.w,f.w,h.w)==vec3f(0.))){
  textureStore(flowAir_next_,cell,vec4f(vel,0.));
  textureStore(flowGas_next_,cell,vec4f(g.xy,0.,exp(-shade*1.14)));return;
 }
 // Use paired fluxes on shared faces. A closed wall returns
 // the outbound amount. At the ground it joins the powder coating.
 let lean=max(vec3f(0.),.5-.3125*airSources[3].w/grain);
 let here=vec3f(a.w);let below=vec3f(l.w,b.w,h.w);let above=vec3f(r.w,u.w,f.w);
 let wl=fineWind(l,lambda);let wb=fineWind(b,lambda);let wh=fineWind(h,lambda);
 let wr=fineWind(r,lambda);let wu=fineWind(u,lambda);let wf=fineWind(f,lambda);
 let fromLow=vec3f(wl.x,wb.y,wh.z)*mixedFines(below,here,lean,vec3f(wl.w,wb.w,wh.w));
 let fromHigh=vec3f(wr.x,wu.y,wf.z)*mixedFines(above,here,lean,vec3f(wr.w,wu.w,wf.w));
 // Never manufacture a second donor at an open boundary. A
 // clamped neighbour would copy the same dust back in every step.
 let inflow=select(vec3f(0.),max(vec3f(0.),fromLow),cell>vec3u(0u))-
   select(vec3f(0.),min(vec3f(0.),fromHigh),cell+1u<n);
 let into=dot(inflow,vec3f(1.));
 let wind=fineWind(a,lambda);
 let outward=wind.xyz*mixedFines(here,select(below,above,wind.xyz>vec3f(0.)),lean,vec3f(wind.w));
 let lowOpen=vec3f(s.w,m.w,v.w)>=vec3f(0.);
 let highOpen=vec3f(t.w,w.w,o.w)>=vec3f(0.);
 let leave=select(vec3f(0.),max(outward,vec3f(0.)),highOpen)-select(vec3f(0.),min(outward,vec3f(0.)),lowOpen);
 let fine=clamp(a.w+into-dot(leave,vec3f(1.)),0.,5.2);
 // Filter the optically active dust with its mass. Empty cells have
 // no age and must not make their settled neighbours opaque again.
 // Keep the full physical mineral load for transport on the next step.
 let dust=quantizeToF16(fine*exp(-.049*stepDt));
 let lift=smoothstep(3.4,17.9,airMin().y+tc.y*airSpan().y);
 // Fines remain visible after the heavy fraction has settled.
 // Turbulent air carries a higher fraction back into suspension.
 let churn=smoothstep(.7,4.1,dot(vel,vel));
 // The visible channel stores extinction per metre. Water, soot
 // and the transported mass in flowAir are not multiplied by it.
 let fineExtinction=3.78;
 let suspended=dust*fineExtinction*(1.-(.826-.195*churn)*smoothstep(1.018,3.89,trail.w))*(1.-.65*lift);
 textureStore(flowAir_next_,cell,vec4f(vel,dust));
 textureStore(flowGas_next_,cell,vec4f(g.xy,suspended,exp(-shade*1.14)));
}
// rayGate holds two range words per screen tile, one empty age per
// surveyed volume and a separate occupancy word per lighting brick.
var<storage,read_write> rayGate:array<atomic<u32>>;
// Each four-cell region owns a one-cell halo. One filtered sample
// averages a non-negative 2x2x2 cube. Even a single corner just over
// the optical cut-off keeps the whole region alive for a traced ray.
fn airRange(i:u32){
 if(flowSpace[2].x<.5){return;}
 let brick=vec3u(i%32u,(i/32u)%12u,i/384u);
 let base=vec3f(brick)*4.;
 var peak=0.;
 for(var z=0;z<=4;z+=2){
  for(var y=0;y<=4;y+=2){
   for(var x=0;x<=4;x+=2){
    let coord=(base+vec3f(f32(x),f32(y),f32(z)))/vec3f(128.,48.,96.);
    let gas=textureSampleLevel(flowGas,linearSampler,coord,0.);
    peak=max(peak,gas.x+gas.z);
   }
  }
 }
 // G marks a completed full-size survey. An uninitialised mask
 // or an oversized gas field cannot certify an empty lighting block.
 let gDims=textureDimensions(flowGas);
 let aligned=all(gDims<=vec3u(128u,48u,96u))&&all(gDims>=vec3u(32u,12u,24u))&&
  all(textureDimensions(airUsed_next_)==vec3u(32u,12u,24u));
 let occupied=select(0.,1.,peak>.00129);
 // A survey advances only when the field does. Lighting runs at
 // least once per survey, often several times. Clear both available
 // images after the last non-empty result before skipping any stores.
 // A resize, invalid grid, first frame or flow reset starts over.
 let stable=aligned&&occupied==0.&&flowSpace[2].w<.5;
 let previous=atomicLoad(&rayGate[10368u+i]);
 let age=select(0u,min(previous+1u,3u),stable);
 atomicStore(&rayGate[10368u+i],age);
 textureStore(airUsed_next_,brick,vec4f(occupied,select(0.,1.,aligned),select(0.,1.,age==3u),occupied));
}

// Lobes of entrained air, their folded boundaries and the smaller
// curls just inside that boundary all follow the same material path.
fn rollingCloud(p:vec3f)->mat2x4f{
 // The broad curl carries smaller eddies through the atmosphere.
 // At eight lobes per tile the three remaining scales resolve
 // about 3.38 m, 1.13 m and 43 cm. No camera coordinate enters here.
 let roll=textureSampleLevel(dustEddies,repeatSampler,p*.008568,0.).xyz-.5;
 let fold=textureSampleLevel(dustEddies,repeatSampler,p*.01764+roll*.021,0.).xyz-.5;
 let coarse=p*.03696+roll*.024+fold*.011;
 let crest=textureSampleLevel(dustEddies,repeatSampler,coarse,0.);
 let curved=p*.11088+roll*.064+fold*.028+(crest.xyz-.5)*.011;
 let billow=textureSampleLevel(dustEddies,repeatSampler,curved,0.);
 let fine=textureSampleLevel(dustEddies,repeatSampler,p*.28812+fold*.113+(billow.xyz-.5)*.023,0.);
 let relief=(crest.w-.505)*1.57+(billow.w-.476)*1.17+(fine.w-.489)*.92;
 let warp=(roll*3.73+fold*1.64+(crest.xyz-.5)*.65)*.881;
 // Integrate the shadow of the same deformed lobe seen by the
 // camera. The slope faces the broad sky and a smaller sun disk.
 let skyC=crest.z;let skyB=billow.z;let skyF=fine.z;
 let slope=vec3f(crest.w-skyC,billow.w-skyB,fine.w-skyF);
 let face=dot(slope,vec3f(.998,.791,.48));
 return mat2x4f(vec4f(warp,relief),vec4f(face,skyC,skyB,skyF));
}

// Integrate incoming colour and extinction once along a pencil
// of nearby rays. The column remembers the light at every depth,
// so a thin upright and the wall behind it see different lengths of
// air at the resolution of the eye. Beyond it each ray continues
// through the distant cloud, at the original sample spacing.
const fogRange=22.582;
// The depth between two slices of the columns.
const slice=.46875;
fn besideCloud()->bool{
 // A constrained headset integrates the existing lit cells all the way
 // to the eye. Both the survey and the resolve must use the same split,
 // or near smoke is either lost entirely or left over from an older pose.
 if(rayShift[0].w< -1.5){return false;}
 let d=max(vec3f(0.),max(airSources[1].xyz-mainCamera.at,mainCamera.at-airSources[2].xyz));
 return dot(d,d)<fogRange*fogRange;
}
// All smoke samples on this ray share a light list. Expanding
// each source by 1 mm protects grazing contacts at the grid edge.
fn mistLights(p:vec3f,ray:vec3f,start:f32,end:f32)->u32{
 var bits=0u;
 if(end<=start){return bits;}
 for(var i=0u;i<u32(flashes[0].x);i++){
  let light=flashes[1u+i*2u];
  let delta=light.xyz-p;
  let d=delta-ray*clamp(dot(delta,ray),start,end);
  if(dot(d,d)<(light.w+.001)*(light.w+.001)){bits|=1u<<i;}
 }
 return bits;
}
${combustion}
// Henyey-Greenstein relative to isotropic scattering (mean one over
// the sphere). The ray points away from the eye, so +1 looks into
// the sun. A narrow diffraction peak rides on a broad backward lobe.
fn airPhase(cosine:f32)->f32{
 const g=vec2f(.72,-.32);
 let d=1.+g*g-2.*g*clamp(cosine,-1.,1.);
 return dot(vec2f(.72,.28)*(1.-g*g),inverseSqrt(d*d*d));
}
struct AirLight{sun:vec3f,sky:vec3f,phase:f32}
// Evaluate the angular response once per column or occupied far cell.
// Only the collimated part of the sky keeps the sharp forward peak.
fn airLighting(ray:vec3f)->AirLight{
 let cover=cloudCover();
 let night=nightfall();
 let sun=mix(vec3f(1.36,1.222,1.051)*(1.-.57*cover),vec3f(.092,.144,.24),night);
 let sky=mix(mix(vec3f(.157,.246,.369),vec3f(.405,.486,.59),cover),vec3f(.014,.026,.046),night);
 if(cover>=1.){return AirLight(sun,sky,1.);}
 // Follow the visible disc on the listing ship and at survival dusk.
 let trim=rayShift[2];
 var cosine=dot(ray,cityFxSun.xyz);
 if(trim.w>.5){
  cosine=dot(odWorldDir(ray,trim.xyz),odEveningSun(trim.x));
 }else if(zombieNight()){
  cosine=dot(ray,obKeyLight());
 }
 let phase=mix(1.,airPhase(cosine),(.415-.31*night)*(1.-cover));
 return AirLight(sun,sky,phase);
}
fn litAir(q:vec3f,uvw:vec3f,ray:vec3f,light:AirLight,width:f32,lights:u32,gas:vec4f)->vec4f{
  let optical=gas.z+gas.x;
  if(optical>.011){
   let air=textureSampleLevel(flowAir,linearSampler,uvw,0.);
   let t=airSources[0].z;
   let wind=vec3f(.66,0.,.22)*t;
   let attenuation=smoothstep(.011,.046,optical);
   let speed=length(air.xyz-vec3f(.66,0.,.22));
   let surge=smoothstep(2.41,6.18,speed);
   let fringe=min(min(uvw.x,1.-uvw.x),min(uvw.z,1.-uvw.z));
   let veil=smoothstep(.0,.071,min(fringe,(1.-uvw.y)*.814));
   // Thin mineral haze scatters light once. Analytically integrate
   // that path before reserving the self-shadowed layers for dense
   // billows. Their optical ranges overlap to avoid a visible seam.
   let structured=smoothstep(.054,.10,optical+2.*gas.x);
   let projection=project(q,cityFxDepth_camera);
   let sunSide=sunTap(projection-vec3f(0.,0.,.001));
   var spill=vec3f(0.);
   if(lights!=0u){
    let flash=maskedFirelight(q,-ray,lights);
    // Cancel the blue flash spectrum (.15 red to 2.5 blue). Only
    // soot within a warm light's falloff picks up the ember glow.
    let ember=clamp(flash.r-.06*flash.b,0.,1.)*min(1.,gas.x*(3.+gas.y));
    spill=flash*.061+vec3f(.142,.066,.013)*ember;
   }
   if(nightfall()>.001&&q.y<24.){
    spill+=nightfall()*passingLight(q,-ray,ray,vec3f(0.),1.,0.,true);
   }
   var mist=vec4f(0.);
   if(structured<1.){
    let fleck=textureSampleLevel(dustEddies,repeatSampler,(q-wind)*.059,0.);
    let grain=.56+.84*fleck.w;
    let opticalDepth=width*optical*attenuation*veil*(.31+.61*surge)*grain*airSources[1].w;
    if(opticalDepth>.000083){
     let normal=clamp(.44+1.45*(fleck.w-fleck.z),.16,1.);
     let incident=light.sky*(.64+.61*gas.w)+light.sun*(light.phase*normal*gas.w*sunSide);
     let mineral=vec3f(.804,.694,.567)-vec3f(.647,.562,.443)*(gas.x/optical);
     let alpha=1.-exp(-opticalDepth);
     mist=vec4f((incident*mineral+spill*max(.35,gas.w))*alpha,alpha);
    }
    if(structured<=0.){return mist;}
   }
   let suspended=gas.z/max(.0001,air.w);
   let track=pathUV(uvw);
   let shortPath=textureSampleLevel(flowTrace,linearSampler,track,0.);
   let maturity=smoothstep(.5,3.28,shortPath.w);
   let longPath=textureSampleLevel(flowTrace,linearSampler,track+vec3f(0.,0.,.5),0.);
   let blend=smoothstep(.218,.782,1.-abs(2.*fract(t*cycleSpeed)-1.));
   // The coarse solver already advects all the suspended mass.
   // Only the residual must distort its surface. Full displacement
   // a second time smears short features along the wake of a jet.
   // Both texture chains start independently during a crossfade.
   // At either endpoint only one history contributes.
   let older=q-wind-longPath.xyz*.32;
   let newer=q-wind-shortPath.xyz*.32;
   var surface=vec4f(0.);var detail=vec4f(0.);
   if(blend>0.&&blend<1.){
    let first=rollingCloud(older);
    let second=rollingCloud(newer);
    surface=mix(first[0],second[0],blend);
    detail=mix(first[1],second[1],blend);
   }else{
    let lobe=rollingCloud(select(older,newer,blend>=1.));
    // Preserve the original interpolation from zero at the short endpoint.
    surface=select(lobe[0],mix(vec4f(0.),lobe[0],blend),blend>=1.);
    detail=select(lobe[1],mix(vec4f(0.),lobe[1],blend),blend>=1.);
   }
   // A decelerating current loosens the dark mineral cores into
   // a finer veil. Keep the advancing edge crisp while it is fed.
   let age=maturity*(.63+.37*(1.-smoothstep(1.34,5.5,speed)));
   // Secondary vortices follow the material path of each plume.
   // Project them once per illuminated parcel, before integration,
   // so two sightlines through the same parcel see the same folds.
   let drift=mix(older,newer,blend)+surface.xyz*.49;
   let billow=textureSampleLevel(airGrain,repeatSampler,drift*.053,0.);
   let noise=.462+surface.w*(1.29-.492*age)+.391*(billow.x-.429);
   let clump=smoothstep(.101,.908,noise);
   let grain=clamp(.306+1.482*noise,.18,1.84);
   let warp=uvw+surface.xyz/airSpan();
   let mined=textureSampleLevel(flowAir,linearSampler,warp,0.).w;
   let warpedLight=textureSampleLevel(flowGas,linearSampler,warp,0.).w;
   let mass=mix(air.w,mined,.96-.21*age);
   let plume=(.144+.211*age)*mass*attenuation;
   let rolling=mass*clump*smoothstep(.0056,.038,mass*grain)*(.44+grain*1.41)*attenuation;
   // Fast currents re-entrain their fine load. The wall of a large
   // collapse can still billow while calm powder falls out quickly.
   let jet=1.+surge*(1.84+1.38*age);
   let density=((plume+rolling)*suspended*jet+gas.x*grain*attenuation)*veil;
   if(density<.00066){return mist*(1.-structured);}
   let tr=exp(-width*density*.472*airSources[1].w);
   let grey=min(.94,gas.x*1.57/max(.001,air.w+gas.x));
   // Measure the slope of the illuminated boundary at the deformed
   // point. A sun-facing lobe catches warm rim light. A hollow looks
   // into the adjacent lobe and receives only multiply scattered sky.
   let lift=vec3f(0.,1.78,0.)/airSpan();
   let sunRay=cityFxSun.xyz*(1.47/airSpan());
   let loft=textureSampleLevel(flowAir,linearSampler,warp+lift,0.).w;
   let ahead=textureSampleLevel(flowAir,linearSampler,warp+sunRay,0.).w;
   let domePath=textureSampleLevel(flowTrace,linearSampler,pathUV(warp)+vec3f(0.,0.,.5),0.).w;
   let depthSum=max(.0,(.67*domePath+.33*longPath.w)+loft*1.4-.17*air.w);
   let exposed=clamp((mass-loft)/(.059+mass+loft),-.92,.95);
   let influence=(1.-.91*age)*smoothstep(.006,.075,mass);
   let ridge=smoothstep(-.256,.314,detail.x+.166*exposed+.16*(mass-ahead));
   let crest=mix(mix(smoothstep(-.25,.214,surface.w+.15*exposed),ridge,influence),billow.y,.32-.153*age);
   let cavity=max(0.,dot(detail.yzw,vec3f(.94,.59,.27))-.913);
   let dome=1./(1.+2.12*depthSum+influence*cavity*4.24);
   // pressAir already stored Beer transmission T along the light path.
   // Use T² for the narrow beam and T for the shorter diffuse path.
   // Only the intercepted fraction 1-T² can scatter again. Absorbing
   // soot returns much less of it than a bright mineral cloud.
   let beer=mix(gas.w,warpedLight,.64);
   let beam=beer*beer;
   let powder=(1.-beam)*beer*(.91-.72*grey);
   let direct=beam*light.phase*(.10+.90*crest*crest);
   let bounce=powder*(.34+.66*crest);
   // Skylight reaches into the lee independently of the sun. Preserve
   // the slate colour under a deep column and pale wind-scoured crests.
   let skyOpen=.23+dome*(.76+.39*exposed+.16*age);
   let skyLight=light.sky*(skyOpen*(.49+.77*crest));
   let daylit=skyLight+light.sun*(sunSide*(direct+bounce));
   let mineral=vec3f(.63,.518,.415)+vec3f(.345,.381,.422)*(.39*crest+.61*dome);
   var rgb=daylit*mix(mineral,vec3f(.145,.132,.126),grey);
   if(gas.y>.031){rgb+=incandescent(gas.x,gas.y,noise,crest,dome,detail.x);}
   rgb+=spill*max(.35,beer);
   return mix(mist,vec4f(rgb*(1.-tr),1.-tr),structured);
  }
 return vec4f(0.);
}
// Where in the columns a place of the picture stands, and back. On a phone
// held upright 128 by 128 of them were twice as wide as they were tall.
fn columnSpot(uv:vec2f,size:vec2u)->vec2f{
 return select(uv.yx,uv,(size.x>size.y)==(mainCamera.resolution.x>=mainCamera.resolution.y));
}
fn lightColumn(i:u32){
 // Assign each group of 32 adjacent workers to an 8 by 4 tile.
 // Swap the two local row bits with the five horizontal tile bits.
 // The pixel address, integration phase and order along each ray stay fixed.
 let wide=textureDimensions(airColumns_next_).xy;let row=wide.x;
 if(i>=wide.x*wide.y){return;}
 let address=(i&7u)|((i>>2u)&(row-8u))|((i*(row/8u))&(row*3u))|(i&~(row*4u-1u));
 let slot=vec2u(address%row,address/row);
 let uv=columnSpot((vec2f(slot)+.5)/vec2f(wide),wide);
 let scr=vec2f(uv.x*2.-1.,1.-uv.y*2.);
 let aspect=mainCamera.resolution.x/mainCamera.resolution.y;
 let ray=normalize(mainCamera.forward+(mainCamera.up*scr.y+mainCamera.right*scr.x*aspect)*tan(mainCamera.fov*.5));
 let eyePt=mainCamera.at;let invRay=1./(ray+vec3f(.000001));
 let lo=(airSources[1].xyz-eyePt)*invRay;let hi=(airSources[2].xyz-eyePt)*invRay;
 let mn=min(lo,hi);let mx=max(lo,hi);
 let nearT=max(.082,max(mn.x,max(mn.y,mn.z)));
 let farT=min(fogRange,min(mx.x,min(mx.y,mx.z)));
 let illumination=airLighting(ray);
 // A phone's column covers more of the picture than a desk's, and takes one
 // step a slice: .47 m, where a cell of its flow is .63 m and more.
 let steps=select(3u,1u,row<=128u);let width=slice/f32(steps);
 let phase=.27+.46*cityFxHash(vec2f(slot));
 var light=vec4f(0.);
 textureStore(airColumns_next_,vec3u(slot,0u),light);
 let lights=mistLights(eyePt,ray,nearT,farT);
 let freq=vec3f(32.,12.,24.);
 let init=(nearT-.082)/width;
 let stop=(farT-.082)/width;
 var pos=phase+max(0.,ceil(init-phase));
 let side=select(vec3f(0.),vec3f(1.),ray>vec3f(0.));
 let shift=2.5*airSources[3].w/width*invRay;
 for(var j=1u;j<=48u;j++){
  let end=min(stop,f32(j*steps));
  // When completely outside the active volume a whole depth range
  // carries the same light. Keep the original quadrature phase.
  for(var k=0u;k<steps;k++){
   if(pos>=end||light.w>.994){break;}
   let p=eyePt+ray*(.082+pos*width);
   let uvw=(p-airMin())/airSpan();
   let brick=clamp(vec3i(floor(uvw*freq)),vec3i(0),vec3i(31,11,23));
   if(textureLoad(airUsed,brick,0).x<.5){
    let gap=(vec3f(brick)+side-uvw*freq)*shift;
    pos+=max(1.,ceil(min(gap.x,min(gap.y,gap.z))-.00023));
   }else{
    let parcel=textureSampleLevel(flowGas,linearSampler,uvw,0.);
    light+=(1.-light.w)*litAir(p,uvw,ray,illumination,width,lights,parcel);
    pos+=1.;
   }
  }
  textureStore(airColumns_next_,vec3u(slot,j),light);
 }
}
fn columnLight(uv:vec2f,d:f32)->vec4f{
 let z=clamp((d-.082)/slice,0.,48.);
 return textureSampleLevel(airColumns,linearSampler,vec3f(columnSpot(uv,textureDimensions(airColumns).xy),(z+.5)/49.),0.);
}
// Integrate a source function, not an RGB fog layer. The same
// cell is allowed to cut off at different depths along different rays.
// Resolve the small eddies and their self-shadow once, in material
// space. The integration below moves these lobes with the breeze.
fn buildEddies(i:u32){
 let cell=vec3u(i%40u,(i/40u)%40u,i/1600u);
 let s=(vec3f(cell)+.5)/40.;
 let roll=textureSampleLevel(dustEddies,repeatSampler,s,0.);
 let fold=textureSampleLevel(dustEddies,repeatSampler,s*2.+(roll.xyz-.5)*.032,0.);
 let fine=textureSampleLevel(dustEddies,repeatSampler,s*4.+(roll.xyz-.5)*.065+(fold.xyz-.5)*.047,0.);
 let eddies=dot(vec3f(roll.w-.483,fold.w-.484,fine.w-.485),vec3f(1.44,1.13,.87));
 let slope=dot(vec3f(roll.w-roll.z,fold.w-fold.z,fine.w-fine.z),vec3f(1.38,1.03,.85));
 let visible=smoothstep(-.431,.472,slope+.138*eddies);
 let volume=clamp(.51+eddies*1.194,.048,1.);
 let density=pow(volume,1.27);
 let brightness=clamp(.498+((visible-.5)*.738+.081*eddies)*1.19,.103,.941);
 textureStore(airGrain_next_,cell,vec4f(density,brightness,0.,1.));
}
// Include the last partial brick in both the writer and the reader.
// Otherwise its occupancy aliases the next depth slice.
fn cloudBricks(n:vec3u)->vec3u{return (n+vec3u(3u))/4u;}
fn scatterCells(i:u32){
 let cells=textureDimensions(airParcel_next_);
 let bricks=cloudBricks(cells);
 let standard=all(cells==vec3u(256u,96u,192u));
 var start=vec3u(0u);
 if(standard){
  // One invocation spans the eight depths sharing this exact survey.
  // Read the mask only once. Previously 4.7 million stores were made
  // every frame, even with a single small cloud above one doorway.
  if(i>=589824u){return;}
  start=vec3u(i&255u,(i>>8u)%96u,(i/24576u)*8u);
  let mask=textureLoad(airUsed,start>>vec3u(3u),0);
  if(mask.y>mask.x){
   if(mask.z<.5){
    for(var z=0u;z<8u;z++){textureStore(airParcel_next_,start+vec3u(0u,0u,z),vec4f(0.));}
   }
   return;
  }
 }
 for(var group=0u;group<4u;group++){
  var first=start+vec3u(0u,0u,2u*group);
  if(!standard){
   // On smaller devices the grid sizes need not divide evenly.
   // Use exactly the original offsets, including the last short row.
   let index=4u*i+group;
   if(index>=cells.x*cells.y*(cells.z/2u)){break;}
   let row=index/cells.x;
   first=vec3u(index%cells.x,row%cells.y,2u*(row/cells.y));
   // Each 32x12x24 survey brick covers <=4 flowGas texels per axis with
   // 27 trilinear averages including its one-cell halo, on both desktop
   // (256x96x192) and mobile (192x64x128). All densities are nonnegative,
   // so an empty brick has no source sample above 8*.00129 < .011.
   let b0=(first*vec3u(32u,12u,24u))/cells;
   let m0=textureLoad(airUsed,b0,0);
   if(m0.y>m0.x){
    let b1=((first+vec3u(0u,0u,1u))*vec3u(32u,12u,24u))/cells;
    var skip=all(b0==b1);
    if(!skip){let m1=textureLoad(airUsed,b1,0);skip=m1.y>m1.x;}
    if(skip){
     textureStore(airParcel_next_,first,vec4f(0.));
     textureStore(airParcel_next_,first+vec3u(0u,0u,1u),vec4f(0.));continue;
    }
   }
  }
  // Start both existing reads together after the empty-brick test.
  // Each lane still shades its own centre and tests its own extinction.
  let uv0=(vec3f(first)+.5)/vec3f(cells);
  let uv1=(vec3f(first+vec3u(0u,0u,1u))+.5)/vec3f(cells);
  let gas0=textureSampleLevel(flowGas,linearSampler,uv0,0.);
  let gas1=textureSampleLevel(flowGas,linearSampler,uv1,0.);
  var flags=0u;
  for(var lane=0u;lane<2u;lane++){
   let cell=first+vec3u(0u,0u,lane);
   let uvw=select(uv0,uv1,lane==1u);
   let parcel=select(gas0,gas1,lane==1u);
   if(parcel.x+parcel.z<=.011){textureStore(airParcel_next_,cell,vec4f(0.));continue;}
   let q=airMin()+uvw*airSpan();
   let diff=q-mainCamera.at;let ray=diff*inverseSqrt(max(1.e-5,dot(diff,diff)));
   let illumination=airLighting(ray);
   let lights=mistLights(q,ray,0.,.001);
   let layer=litAir(q,uvw,ray,illumination,.2,lights,parcel);
   // Derive per-metre coefficients from a 20 cm reference segment.
   // Interpolate emission weighted by extinction. Empty neighbours
   // must not darken the illuminated edge of a cloud.
   let rate=-log(max(.000001,1.-layer.w))*5.;
   textureStore(airParcel_next_,cell,vec4f(layer.rgb*(rate/max(.00001,layer.w)),rate));
   // Keep the exact occupied extent on each axis of each 4x4x4 block.
   if(rate>0.){flags|=(1u<<(cell.x&3u))|(16u<<(cell.y&3u))|(256u<<(cell.z&3u));}
  }
  if(flags!=0u){
   let brick=first>>vec3u(2u);
   let band=19584u+brick.x+bricks.x*(brick.y+bricks.y*brick.z);
   atomicOr(&rayGate[band],flags);
  }
 }
}
// Project only occupied blocks, expanded by a full interpolation
// radius on each side. A cell with zero extinction has no effect.
const laneSize=vec2f(96.,54.);
fn surveyCloud(i:u32){
 let occupied=atomicExchange(&rayGate[19584u+i],0u);
 if(occupied==0u){return;}
 let cells=textureDimensions(airParcel);let bricks=cloudBricks(cells);
 let brick=vec3u(i%bricks.x,(i/bricks.x)%bricks.y,i/(bricks.x*bricks.y));
 let flags=(vec3u(occupied)>>vec3u(0u,4u,8u))&vec3u(15u);
 let first=vec3f(countTrailingZeros(flags));
 let last=vec3f(vec3u(31u)-countLeadingZeros(flags));
 // Memory fallback can shrink width and height independently of
 // depth. Project the occupied cells at their actual world positions.
 let unit=standardAir/vec3f(cells)*airSources[3].w;
 let origin=airMin()+vec3f(brick)*(4.*unit);
 let mid=origin+(first+last+1.)*(.5*unit)-mainCamera.at;
 let r=(last-first+2.07)*(.5*unit);
 let z=dot(mid,mainCamera.forward);
 let radius=length(r)+.07;
 let distanceToCell=length(mid);
 let lo=distanceToCell-radius;
 let hi=distanceToCell+radius;
 let dz=dot(r,abs(mainCamera.forward))+.001;
 if(z+dz<.0){return;}
 if(besideCloud()&&hi<fogRange){return;}
 // Boxes behind the eye or far out to the side must not force
 // every sightline to cross a dust bank it cannot reach.
 let q=vec2f(dot(mid,mainCamera.right),-dot(mid,mainCamera.up));
 let extent=vec2f(dot(r,abs(mainCamera.right)),dot(r,abs(mainCamera.up)))+.001;
 let aspect=mainCamera.resolution.y/mainCamera.resolution.x;
 let scale=vec2f(aspect,1.)*(.5/tan(mainCamera.fov*.5));
 if(any((abs(q)-extent)*scale>vec2f(.501*(z+dz)+.006))){return;}
 var a=vec2u(0u);
 var b=vec2u(95u,53u);
 if(z>dz+.012){
  let v0=(q-extent)*scale;
  let v1=(q+extent)*scale;
  let nearUV=.5+min(v0/(z-dz),v0/(z+dz));
  let farUV=.5+max(v1/(z-dz),v1/(z+dz));
  if(any(nearUV>vec2f(1.001))||any(farUV<vec2f(-.001))){return;}
  a=vec2u(clamp(floor(nearUV*laneSize-.012),vec2f(0.),laneSize-1.));
  b=vec2u(clamp(floor(farUV*laneSize+.012),vec2f(0.),laneSize-1.));
 }
 let start=65535u-min(65535u,u32(max(0.,lo)*8.));
 let end=min(65535u,u32(ceil(hi*8.)));
 for(var y=a.y;y<=b.y;y++){
  for(var x=a.x;x<=b.x;x++){
   let k=(x+96u*y)*2u;
   atomicMax(&rayGate[k],start);atomicMax(&rayGate[k+1u],end);
  }
 }
}
fn fixCloud(i:u32){
 let a=65535u-atomicExchange(&rayGate[i*2u],0u);
 let b=atomicExchange(&rayGate[i*2u+1u],0u);
 // Round outwards even when an interval exceeds half precision.
 let limits=vec2f(f32(a)*.125-.5,f32(b)*.125+.5);
 textureStore(dustBounds_next_,vec3u(i%96u,i/96u,0u),vec4f(limits,0.,1.));
}
fn throughAir(p:Pixel)->vec4f{
 let gate=textureLoad(dustBounds,vec3u(vec2u(p.uv*laneSize),0u),0).xy;
 if(gate.y<=gate.x){return vec4f(0.);}
 let scr=vec2f(p.uv.x*2.-1.,1.-p.uv.y*2.);
 let aspect=mainCamera.resolution.x/mainCamera.resolution.y;
 let ray=normalize(mainCamera.forward+(mainCamera.up*scr.y+mainCamera.right*scr.x*aspect)*tan(mainCamera.fov*.5));
 let eyePt=mainCamera.at;let invRay=1./(ray+vec3f(.000001));
 let lo=(airSources[1].xyz-eyePt)*invRay;let hi=(airSources[2].xyz-eyePt)*invRay;
 let mn=min(lo,hi);let mx=max(lo,hi);
 let localAir=besideCloud();
 let nearT=max(select(.082,fogRange,localAir),max(mn.x,max(mn.y,mn.z)));
 let farT=min(depth(p.uv),min(mx.x,min(mx.y,mx.z)));
 if(nearT>=farT||nearT>=gate.y||farT<=gate.x){return vec4f(0.);}
 var remaining=1.;
 if(localAir){remaining=1.-columnLight(p.uv,fogRange).w;}
 if(remaining<.006){return vec4f(0.);}

 // Clip to occupied cells for the short march, leaving the original
 // integration and sample phase unchanged on all other displays.
 let direct=rayShift[0].w< -1.5;
 let begin=select(nearT,max(nearT,gate.x),direct);
 let finish=select(farT,min(farT,gate.y),direct);
 let steps=select(168,52,direct);
 let width=max(.2,(finish-begin)/f32(steps));
 // Keep independent stationary integration phases. A linear pixel
 // sequence leaves regular bands across an oblique density front.
 let offset=.13+.74*cityFxHash(vec2f(p.px.xy));
 var light=vec3f(0.);var transmission=1.;
 // The source already includes advected fine structure and
 // self-shadow. Each step needs only one filtered volume sample.
 let origin=(eyePt-airMin())/airSpan();
 let delta=ray/airSpan();
 // Resolve the smaller curls along the actual ray. All the thick
 // sections along the path can contribute, including two separate
 // plumes with an empty street between them. A single estimated
 // surface here would slide from one cloud to the other.
 let wind=vec3f(.66,.185,.22)*airSources[0].z;
 let seed=(eyePt-wind)*.073;
 let trail=ray*.073;
 var dist=begin+offset*width;
 var curl=vec2f(1.);
 var follow=-1.;
 // Never change the pitch or phase of a surviving ray. Advance
 // empty samples with the very same fp32 additions, including the
 // last fractional step. A farther plume is in the same interval.
 var j=0;
 for(;j<steps&&dist<gate.x;j++){dist+=width;}
 for(;j<steps;j++){
  if(dist>=min(farT,gate.y)||transmission*remaining<.013){break;}
  let uvw=origin+delta*dist;
  let parcel=textureSampleLevel(airParcel,linearSampler,uvw,0.);
  if(parcel.a<.000001){dist+=width;continue;}
  if(dist>=follow){
   let fold=textureSampleLevel(airGrain,repeatSampler,seed+trail*dist,0.);
   let contrast=smoothstep(.0026,.094,parcel.a);
   curl=vec2f(1.)+contrast*(fold.xy-vec2f(.452,.521))*vec2f(.946,.992);
   follow=dist+max(.562,width*2.46);
  }
  let tr=exp(-parcel.a*width*curl.x);
  light+=parcel.rgb*(transmission*(1.-tr)*curl.y/max(.00001,parcel.a));transmission*=tr;
  dist+=width;
 }
 return vec4f(light,1.-transmission);
}
// The dust before a place of the picture: the light that it sends to the eye,
// and how much of what lies behind it hides. Extinction and incoming radiance
// are combined in scene light. Bright sky seen through a cloud must not turn
// into a grey patch of paint.
fn dustBefore(uv:vec2f)->vec4f{
 if(airSources[0].x<.5){return vec4f(0.);}
 let f=textureSampleLevel(dustView,linearSampler,uv,0.);
 if(!besideCloud()){return f;}
 let limit=depth(uv);
 let localAir=columnLight(uv,limit);
 return localAir+select(vec4f(0.),f*(1.-localAir.w),limit>=fogRange);
}
`;
