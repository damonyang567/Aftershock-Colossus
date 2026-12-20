// The port uses local coordinates in metres. The stock seaway vertex shader
// applies the same northward offset to the bridge, moving cars and these
// approach walls. This file has no collision bodies or world-space ceiling.
import {yard} from '../../aftershock-src/port/yard.js';
import {RANGE} from './rig.mjs';
import {planeRadius} from './pressureFront.mjs';
const concrete=[.302,.299,.27],coping=[.485,.455,.391],basalt=[.115,.13,.128],
      deck=[.141,.148,.154],iron=[.081,.177,.19],tire=[.043,.05,.06],
      amber=[1,.53,.12,2],red=[.95,.06,.022,2],lit=[.94,.89,.71,2];
const cargo=[[.056,.153,.219],[.518,.101,.071],[.094,.249,.206],[.679,.318,.063],[.43,.428,.407]];
// Coastal islands are beyond the opposite open sea, never over the city.
// Geometry is deliberately low resolution at this range. The port's rock
// and tree shader provides the smaller wind-cut ridges on each triangle.
function horizon(d){
  const {face,box,tube,steel}=d;
  // Long mountain ridges fold around a narrow channel. The flanks vary
  // independently so the shoreline does not repeat the distant silhouette.
  for(const [x,z,r,h,seed] of [[-691,1424,531,100,1],[539,1461,512,95,2],
    [-176,1693,695,153,3],[-202,1267,178,34,4],[295,1212,154,29,5]]){
    const segments=h>60?93:44;
    const point=(j,k)=>{
      const t=2*j/segments-1,side=k/5-1;
      const u=x+r*t,v=z+side*r*.289+r*(.041*Math.sin(6*t+seed)+.074*Math.cos(3*t+2*seed));
      const sx=t+side*.106;
      const peaks=.78+.198*Math.cos(6.14*sx+seed)+.134*Math.cos(13.24*sx-3*seed)
        +.091*Math.cos(26.5*sx+seed)+.039*Math.sin(48.3*sx+seed*17)+.022*Math.cos(92.1*sx);
      const nose=.16*Math.sin(11*sx+seed+side)+.089*Math.cos(19*sx+side*3);
      const body=Math.max(0,1-Math.pow(Math.min(1,Math.abs(side+nose*.62)),1.13));
      const bank=(1-t*t)*Math.min(1,1.9*(1-Math.abs(side)));
      const y=h*bank*(.132+peaks*body+.033*Math.sin(46*side+17*t))-7.23;
      return [u,y,v];
    };
    let old=Array.from({length:11},(_,k)=>point(0,k));
    for(let j=1;j<=segments;j++){
      const col=Array.from({length:11},(_,k)=>point(j,k));
      for(let k=0;k<10;k++){
        const coat=[.53+.24*Math.sin(j/7.2),.35+seed*.58,.5+.35*Math.cos(j+seed),24];
        face(old[k],old[k+1],col[k+1],null,coat);
        face(col[k+1],col[k],old[k],null,coat);
      }
      old=col;
    }
  }
  // Small coaster at anchor. Hard chine hull, bridge, holds and loading booms.
  const z=1086;
  const hull=[[.048,.075,.089],[.218,.041,.025]],white=[.643,.638,.54];
  for(let s of [-1,1]){
    for(const [y0,y1,color] of [[-2.4,.32,1],[.32,5.4,0]]){
      const run=y=>[[-46+y*.44,y,z+7*s],[34,y,z+7*s],[44+y*.69,y,z]];
      const a=run(y0),b=run(y1);
      face(a[0],b[0],b[1],a[1],hull[color]);face(a[1],b[1],b[2],a[2],hull[color]);
    }
    box(-33,12.04,z+s*6.21,13.02,1.44,.23,iron);
    box(-28,13.53,z+s*6.62,.55,.66,.54,s>0?red:[.123,.81,.49,2]);
    // Inset wheelhouse glass, a night watch, and a string of deck hatches.
    for(let i=-2;i<=2;i++){
      const glass=i===1||i===-2?[.32,.255,.156,2]:[.085,.125,.136,1];
      box(-32.46+i*2.29,12.07,z+s*6.36,1.54,.94,.15,glass);
      box(-32.46+i*2.29,8.55,z+s*6.27,1.05,.83,.13,i%2?iron:[.12,.074,.031,2]);
    }
    for(let k=0;k<8;k++)box(-22+k*7.41,5.82,z+s*6.72,.148,.98,.145,iron);
    box(4,6.25,z+s*6.72,52.23,.145,.16,iron);
    for(const u of [-22,.22,29.9])box(u,6.41,z+s*6.73,.59,.28,.37,[.434,.267,.112,2]);
  }
  box(-5,5.14,z,78,.66,14,coping);
  face([34,5.4,z+7],[47.726,5.4,z],[34,5.4,z-7],null,coping);
  face([-47.056,-2.4,z-7],[-43.624,5.4,z-7],[-43.624,5.4,z+7],[-47.056,-2.4,z+7],hull[0]);
  box(-32.5,9.07,z,12.7,7.27,12.45,white);
  box(-32.5,13.08,z,13.48,.87,13.4,white);
  box(-38.4,15.89,z,3.28,5.44,5.69,hull[1]);
  box(-38.4,18.91,z,3.67,.84,5.78,tire);
  box(-34.15,14.1,z,2.45,1.33,1.86,iron);
  box(-34.15,17.83,z,.28,7.58,.29,lit.slice(0,3));
  box(-34.15,19.14,z,.26,.175,5.5,iron);
  box(-34.15,21.83,z,.5,.57,.5,lit);
  box(39.87,6.82,z,.25,2.98,.25,iron);
  box(39.87,8.52,z,.6,.52,.6,lit);
  for(let j=0;j<5;j++){
    const x=-17.8+10.64*j;
    for(let k=-1;k<=1;k++)for(let n=0;n<=((k+j+6)%3);n++){
      box(x,6.683+2.43*n,z+3.61*k,10.29,2.43,3.53,cargo[(j+2*n+k+6)%5]);
    }
  }
  for(let x of [-25,31]){
    tube([x,5.4,z],[x,22.28,z],.74,coping,6,.26);
    steel([x,15,z],[x+12,16.72,z],.52,white,.91);
    steel([x,21,z],[x+12,16.72,z],.24,iron);
    box(x,22.56,z,.84,.56,.84,amber);
  }
}
export function approaches(m){
  const port=yard(m),{box,steel,rail,tube}=port;
  horizon(port);
  // Trim the two real arch ribs, in the same local space as the cars.
  const blue=[.068,.311,.367,2];
  for(const side of [-1,1]){
    const led=j=>{
      const u=j/16,t=1-u*u,h=72*u;
      return [123+h,21.85+t*38.35,-241+.083*h+side*(9.109-.65*t)];
    };
    for(let j=-16;j<16;j++)steel(led(j),led(j+1),.276,blue,.322);
    for(let j=-6;j<=6;j++){
      const x=j*23.4;
      box(123+x,22.03,-241+.083*x+side*9.01,.55,.47,.55,amber);
    }
  }
  const surface=(x,z,w,d,y,th,c)=>box(x,y-th*.5,z,w,th,d,c);
  // The shoreline was composed from two meshes in the original camera
  // range. Restore the apron underneath the detached sheds and crane.
  surface(0,-338,654,36.6,-.109,4,basalt);
  surface(317,5,77,644,-.087,4,deck);
  surface(230.1,-36,98,158,.002,3.8,concrete);
  surface(181.58,-36,.98,158,.11,.11,coping);
  for(let k=0;k<14;k++)surface(194.25,37-k*11,.21,5,.014,.012,lit.slice(0,3));
  for(let j=0;j<4;j++){
    const z=20-38.6*j;
    surface(214.7,z,25.6,29,10.86,10.86,[.228,.244,.242,16]);
    surface(214.7,z,26.48,29.77,11.39,.53,iron);
    for(let n=-2;n<=2;n++){
      surface(214.7,z+5.9*n,17.33,2.31,11.64,.25,[.207,.272,.31,1]);
      box(201.885,3.17,z+5.9*n,.12,6.34,4.44,cargo[(j+n+3)%5]);
      box(201.34,6.8,z+5.9*n,1.19,.34,4.9,iron);
    }
    for(let k=0;k<4;k++)for(let n=0;n<=k%3;n++){
      box(241+k*4.62,1.34+2.68*n,z,2.57,2.68,12,cargo[(j+k+n)%5]);
    }
  }
  // A T-shaped transfer pier connects the luffing crane to the west ramp.
  surface(-36,-175.3,73,16.4,0,1.04,deck);
  surface(-65,-206.4,14.4,45.8,.1,1.38,concrete);
  surface(-65,-229,14.4,4.3,1.6,1.5,basalt);
  for(const s of [-1,1]){
    for(let n=0;n<8;n++){
      const x=-4-n*9.42,z=-175.3+s*7.81;
      box(x,-1.56,z,1.4,3.54,1.11,basalt);
      box(x,.48,z,1.52,.54,1.2,n%2===0?coping:iron);
    }
    for(let n=0;n<5;n++)box(-65+s*6.45,-1.62,-186-n*9.9,1.05,3.85,1.86,basalt);
  }
  for(let j=0;j<4;j++){
    for(let n=0;n<=j%2;n++)box(-24-j*8.52,1.28+2.56*n,-179.81,8.1,2.56,2.5,cargo[(j+n)%5]);
  }
  for(const side of [-1,1]){
    // Join a 17.06 m wide bridge deck with grade .083 in plan, ending
    // in a descending ramp. The portal encloses the traffic turn-around.
    const base=123+side*163,axis=-241+.083*(base-123);
    const X=t=>base+side*t,Z=t=>axis+.083*side*t;
    const back=-356,front=axis+32,west=side<0;
    const edge=west?6:3,limit=west?81:69;
    const width=limit+edge,a=X((limit-edge)*.5),b=(front+back)*.5;
    surface(a,b,width,front-back,1.18,5.4,basalt);
    surface(a,b,width+.18,front-back+.13,1.56,.38,concrete);
    surface(a,front,width+.2,.66,1.97,.41,coping);
    surface(X(-edge),b,.64,front-back,1.965,.405,coping);
    for(let k=0;k<width-4;k+=6.75){
      const x=X(k-1);
      box(x,.25,front+.44,.65,3.47,.5,k%3<1?iron:tire);
      box(x,2.12,front-.65,.65,1.12,.66,tire);
      box(x,2.73,front-.65,.77,.12,.83,coping);
    }
    for(let z=front-4;z>back;z-=8.4)box(X(-edge-.46),.04,z,.51,3.46,.79,tire);
    // Sloped face runs beside the existing bridge abutment. A covered
    // ramp makes the original deck disappearing through the apron plausible.
    for(const sign of [-1,1]){
      const from=[X(-8.8),6.36,Z(-8.8)+sign*10.6];
      const to=[X(1.2),5.88,Z(1.2)+sign*10.6];
      steel(from,to,2.22,concrete,11.38);
      rail([from[0],12.28,from[2]],[to[0],11.9,to[2]],.42,coping);
      box(X(9.6),9.93,Z(9.6)+sign*10.22,21.6,16.74,2.9,concrete);
      box(X(-1.03),10.53,Z(-1.03)+sign*10.26,1.82,17.95,2.76,coping);
    }
    surface(X(9.4),Z(9.4),22.6,23.45,19.44,1.28,iron);
    surface(X(9.4),Z(9.4),23.49,24.01,19.86,.42,coping);
    box(X(8.83),9.93,Z(8.83),.26,16.71,18.01,tire);
    for(const d of [-5.1,5.1])box(X(-1.98),18.68,axis+d,.22,.43,1.51,lit);
    for(const x of [2,18])for(const sign of [-1,1]){
      box(X(x),20.74,Z(9)+sign*10,.29,1.75,.29,iron);
      box(X(x),21.79,Z(9)+sign*10,.48,.35,.48,red);
    }
    // Access road to the riverfront terminal, a transit shed and a
    // container staging area. Keep the water lane clear for the ferry.
    surface(X(28),b,11,front-back-1.3,1.601,.04,deck);
    for(let z=front-6;z>back+5;z-=9){
      surface(X(28),z,.18,4,1.625,.025,coping);
      for(const side of [-1,1])surface(X(28+side*5.06),z,.15,8.994,1.625,.025,coping);
    }
    const shed=west?X(53):X(48),az=axis-43;
    surface(shed,az,25,36,14,12.44,[.291,.234,.193,12]);
    surface(shed,az,25.74,36.68,14.65,.65,coping);
    for(let k=-2;k<=2;k++)box(shed+4.7*k,6.19,az+18.09,3.88,9.26,.2,iron);
    for(let j=0;j<3;j++)for(let k=0;k<5;k++){
      const x=X(41+12*j),z=front-6-4*k;
      for(let l=0;l<(j*4+k*5+(west?0:1))%4;l++)box(x,2.885+2.65*l,z,11.3,2.65,2.89,cargo[(j+3*k+2*l)%5]);
    }
    for(let row=0;row<4;row++){
      const u=X(3),v=front-3-37*row;
      if(v<=back+6||Math.abs(v-axis)<14)continue;
      tube([u,1.56,v],[u,15.58,v],.21,iron,5,.149);
      box(u,15.73,v,.65,.52,3.1,iron);
      box(u-.3*side,15.74,v,.13,.33,2.8,amber);
    }
  }
}

// Keep game simulation time for wave travel. Every entry is in global
// world coordinates except the ship route in local port space.
export function waterPulse(c,level=0,radius=c?.wave){
  if(!c?.lastBlast||!(radius>0&&radius<RANGE))return [0,0,0,0];
  const projected=planeRadius(radius,c.lastBlast[1]-level);
  if(!projected)return [0,0,0,0];
  return [c.lastBlast[0],c.lastBlast[2],projected,Math.min(1,(RANGE-radius)/115)];
}

export const harbourWGSL=/* wgsl */`
// Intersect the actual ripple reflection ray with the lamp lines. The
// reflected highlights break at each wave and follow the camera, with no
// transparent copies of the shoreline or of the bridge.
fn shoreLight(at:vec3f,r:vec3f)->vec3f{
  var c=vec3f(0.);
  let shore=select(208.75,272.75,water.deep.w>216.);
  if(abs(r.x)>.04 && abs(at.x)>water.deep.w && abs(at.x)<shore){
    let t=(sign(at.x)*shore-at.x)/r.x;
    if(t>.01&&t<129.){
      let pos=at+r*t;
      if(abs(pos.z)<water.landDepth){
        let gap=(fract((pos.z-4.6)/16.+.5)-.5)*16.;
        let ray=vec2f(gap,pos.y-4.13)/vec2f(.32+.012*t,.67+.029*t);
        c+=vec3f(.68,.322,.082)*exp2(-dot(ray,ray))/(1.+.019*t);
      }
    }
  }
  let crossZ=r.z-.083*r.x;
  if(at.z< -water.landDepth&&abs(crossZ)>.05){
    let t=(-241.-f32(camera.space)+.083*(at.x-123.)-at.z)/crossZ;
    if(t>0.&&t<500.){
      let p=at+r*t;
      let x=p.x-123.;
      if(abs(x)<148.){
        let q=vec2f(x-23.4*round(x/23.4),p.y-22.03)/vec2f(.4+.014*t,.51+.021*t);
        c+=vec3f(.51,.236,.08)*exp2(-dot(q,q));
        if(abs(x)<72.){
          let dh=(p.y-21.85-38.35*(1.-x*x/5184.))/(.55+.021*t);
          c+=vec3f(.028,.193,.247)*exp2(-dh*dh);
        }
      }
    }
  }
  return c;
}
fn salt(q:vec2f)->f32{
  var a=fract(q.xyx*vec3f(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
fn swell(q:vec2f)->f32{
  let i=floor(q);let f=fract(q);let w=f*f*(3.-2.*f);
  return mix(mix(salt(i),salt(i+vec2f(1.,0.)),w.x),mix(salt(i+vec2f(0.,1.)),salt(i+vec2f(1.)),w.x),w.y);
}
// xy = normal slope, z = the breaking part of the crest, w = deep water.
fn harbourSea(p:vec2f,t:f32,px:f32)->vec4f{
  let drift=p+vec2f(t*.61,-t*.44);
  let long=swell(drift*vec2f(.018,.035));
  let mt=mat2x2f(.824,-.567,.567,.824);
  let currents=swell(mt*drift*vec2f(.057,.14)+long*1.38);
  let q=p+vec2f(12.*long+2.*currents,6.1*currents-7.1*long);
  let grain=swell(mt*(q*.63+vec2f(-.77,.24)*t));
  let fine=1.-smoothstep(.46,3.4,px);
  let small=1.-smoothstep(.12,1.7,px);
  let mid=1.-smoothstep(2.1,12.,px);
  let a=sin(dot(q,vec2f(.191,.224))-t*1.06);
  let b=sin(dot(q,vec2f(.385,-.68))+t*1.89+currents*2.8);
  let c=sin(dot(q,vec2f(.56,1.58))-t*2.51+grain*2.1);
  let d=sin(dot(q,vec2f(-1.66,3.1))-t*3.17+grain*3.41);
  var slope=mid*(vec2f(.015,.021)*a+vec2f(.013,-.018)*b
    +fine*vec2f(.014,.031)*(c+(grain-.5)*.8)+small*vec2f(-.015,.021)*d)*(.46+currents);
  let shore=max(abs(p.x)-water.deep.w,abs(p.y)-water.landDepth);
  let near=1.-smoothstep(.16,2.99,shore+grain-.5);
  var foam=near*(.22+.58*grain+.15*sin(shore*3.6-t*1.64))
    +smoothstep(.69,.987,grain)*smoothstep(.44,.87,currents)*fine*.23;
  // Kelvin wake follows the same eccentric course as the passenger ferry.
  let phase=t*.0418-1.638;
  let cs=vec2f(cos(phase),sin(phase));
  let bow=p-vec2f(123.+28.3*cs.x,-102.+94.*cs.y-f32(camera.space));
  if(dot(bow,bow)<9500.){
    let dir=normalize(vec2f(-28.3*cs.y,94.*cs.x));
    let side=vec2f(dir.y,-dir.x);
    let x=dot(bow,side);let z=17.-dot(bow,dir);
    let offset=abs(x)-.349*z-1.72+.9*(grain-.5);
    let width=1.+.04*z;
    let front=smoothstep(-1.,9.,z)*(1.-smoothstep(24.,92.,z));
    let wake=front*(1.-smoothstep(.3,width+1.,abs(offset)));
    let tail=front*smoothstep(25.,38.,z)*(1.-smoothstep(1.,8.,abs(x)));
    slope-=side*sign(x)*.075*wake;
    foam+=(wake*.83+.73*tail)*(.42+.58*grain);
  }
  if(water.pulse.w>0.){
    let delta=p-water.pulse.xy;let radius=length(delta);
    let offset=radius-water.pulse.z+currents*6.-3.;
    let amp=water.pulse.w*(1.-smoothstep(-14.,1.,offset))*
      smoothstep(-142.,-20.,offset);
    let arc=1.-smoothstep(2.,15.,abs(offset));
    slope+=delta/max(.01,radius)*(.18*arc+.07*amp*sin(offset*.45))*water.pulse.w;
    foam+=water.pulse.w*arc*(.4+.6*grain)+.25*amp*grain;
  }
  let depth=mix(.098,.84,smoothstep(1.,128.,shore+long*20.-8.));
  return vec4f(slope,clamp(foam,0.,1.),depth+.16*(long-.5));
}
`;
