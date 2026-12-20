// The advancing bore occupies only rows the dam has released water into.
// Adjacent strips evaluate the same integer grid, even where the surge
// curls round a quay and spreads sideways through the low streets.
import {state as s} from './state.js';
export const schema={rows:'u32',seconds:'f32'};
export const local=true;
export const pointerEvents='none';
export const pipeline={topology:'triangle-strip'};
export const instances='tideWave_rows';
export const vertexCount=322;
export function step(t,dt){
 const a=s.game===4?s.status?.tide?.age:-1;
 const w=t.tideWave;
 if(!(a>=0)){
  if(w.rows)w.rows=0;
  if(w.seconds)w.seconds=0;
  return;
 }
 const n=Math.min(340,Math.ceil((10+12*a)/.625));
 if(w.rows!==n)w.rows=n;
 // After the physical surge, idle worlds can stop publishing ticks.
 const seconds=a>=20?Math.max(a,w.seconds+Math.max(0,Math.min(.1,dt||0))):a;
 if(w.seconds!==Math.fround(seconds))w.seconds=seconds;
}
export const shader=`
struct VertexOutput{at:vec3f,waterInfo:vec4f,tilt:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let j=v.vertexIndex%322u;
 let x=(f32(j>>1u)-80.)*.85;
 let z=-99.+.625*f32(i+(j&1u));
 var o:VertexOutput;
 // Keep the actual grid position for clipped vertices so the strip
 // cannot cut across the view. The margin covers the highest dam jet,
 // its forward curl, and both neighbours of any intersecting triangle.
 let offset=vec3f(x,3.,z)-camera.at;
 let safe=dot(offset,camera.forward)+13.;
 let halfHeight=safe*tan(camera.fov*.5);
 let extent=vec2f(halfHeight*camera.resolution.x/camera.resolution.y,halfHeight)+13.;
 if(camera.fov>0.&&(safe<0.||any(abs(vec2f(dot(offset,camera.right),dot(offset,camera.up)))>extent))){
  o.at=vec3f(x,3.,z);
  return o;
 }
 let t=tideWave_seconds(k);
 let field=ripField(vec2f(x,z));
 let ax=abs(x);
 let flow=ripReach(vec2f(x,z),ripDrive[0].y);
 if(flow.w<=0.){
  o.at=vec3f(x,-1.73,z);o.waterInfo=vec4f(-6.,0.,.5,t);return o;
 }
 // The outfall sustains a hydraulic jump long after the first bore.
 let run=z+86.;
 let jet=(1.-smoothstep(4.,19.+max(run,0.)*.24,ax))*(1.-smoothstep(1.,62.,abs(run)));
 let drift=vec2f(x,z-t*7.2);
 let swell=ripNoise(drift*vec2f(.118,.094));
 let churn=ripNoise(vec2f(.34*x+.133*z-.95*t,.198*z-t*1.87-.128*x)+2.*swell);
 let crossPhase=x*.59+z*.31-2.84*t+2.87*swell;
 let rollPhase=z*.87-x*.224-6.94*t+3.4*churn;
 let apron=flow.w*smoothstep(0.,.65,t)*(1.-smoothstep(94.,112.,z))*(1.-smoothstep(63.,68.,ax));
 let undulation=sin(crossPhase)*.131+sin(rollPhase)*.105+(churn-.5)*.47;
 let slope=vec2f(.078,.041)*cos(crossPhase)+vec2f(-.024,.092)*cos(rollPhase);
 let phase=x*.44+t*1.83;
 let back=flow.x+(.42*sin(phase)+1.68*(churn-.5)+1.8*(swell-.5));
 // Every term associated with the front is exactly zero here.
 // Avoid its extra trigonometry on the long stretch of settled water.
 if(back>=46.){
  let residual=.48+.59*swell+jet*2.4;
  o.at=vec3f(x,-1.73+apron*(4.53+field.z+undulation*residual+jet*1.06),z);
  o.waterInfo=vec4f(back,0.,churn,t);
  o.tilt=vec3f(field.xy-residual*slope,field.w);
  return o;
 }
 // A tongue of aerated water spills forward along the bed. Keep the
 // highest part of the bore aligned with the separate spray emitters.
 let shore=1.-smoothstep(.25,5.4,abs(ax-18.));
 let shallows=smoothstep(15.,19.,ax);
 let reach=back+1.86*(swell-.5)+.92*sin(x*1.27+t*2.8);
 let wash=smoothstep(-5.1,.4,reach)*(1.-smoothstep(-.4,2.,back));
 let lip=smoothstep(-1.,2.75,back);
 let tail=1.-smoothstep(3.,26.,back);
 let crest=lip*tail;
 let current=1.-smoothstep(9.,46.,back);
 let curl=back*1.14+sin(crossPhase)*1.5;
 let surge=crest*(2.08+1.93*(churn-.5)+.48*sin(curl)+.29*sin(crossPhase));
 let rebound=shore*(1.-smoothstep(8.,38.,back));
 let energy=.48+.59*swell+current+jet*2.4+.79*rebound;
 let small=undulation*energy;
 let skid=wash*(1.19+1.08*shallows+.71*(churn-.5));
 let clash=crest*rebound*(.53+.64*sin(rollPhase+crossPhase));
 let h=-1.73+apron*(lip*(4.53+field.z+small+jet*1.06)+surge+skid+clash);
 let lipT=clamp((back+1.)/3.75,0.,1.);
 let gradient=lipT*(1.-lipT)*(9.3-1.4*shallows)+.48*crest*cos(curl)+wash*(.29+.26*shallows);
 let faceDir=flow.yz-vec2f(.19*cos(phase),0.);
 let toe=vec2f(x,z)+crest*mix(.71,.29,shallows)*flow.yz;
 o.at=vec3f(toe.x,h,toe.y);
 o.waterInfo=vec4f(back,crest,churn,t);
 o.tilt=vec3f(field.xy*lip+gradient*faceDir-energy*slope,field.w);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;
 let timeFlow=c.waterInfo.w;
 let behind=c.waterInfo.x;
 let crest=c.waterInfo.y;
 let boil=c.waterInfo.z;
 let run=p.z+86.;
 let jet=(1.-smoothstep(4.,19.+max(run,0.)*.24,abs(p.x)))*(1.-smoothstep(1.,62.,abs(run)));
 let quay=1.-smoothstep(.45,4.7,abs(abs(p.x)-18.));
 let urgency=max(jet,1.-smoothstep(5.,41.,behind));
 let delta=camera.at-p;
 let farDist=length(delta);
 let eye=delta/max(.001,farDist);
 // The large eddies carry small, faster filaments. Rotate each octave to
 // keep the underlying grid from showing through the reflected sky.
 let spin=mat2x2f(vec2f(.798,.602),vec2f(-.602,.798));
 // Carry detail over the nearly vertical face instead of projecting
 // the foam straight down from above, which stretches it into stripes.
 let face=(1.-smoothstep(2.7,5.2,behind))*max(0.,5.1-p.y);
 let stream=p.xz+vec2f(.18*face,face*.89)-vec2f(.083*timeFlow,5.91*timeFlow);
 let pool=ripNoise(spin*(stream*vec2f(.106,.078)));
 let q=stream+vec2f(4.1*pool+1.07*boil,2.8*boil-1.9*pool);
 let swirl=ripNoise(q*vec2f(.48,.317));
 let grain=ripNoise(spin*(q*vec2f(1.33,.81))+vec2f(swirl*1.82,.53*timeFlow));
 let spray=ripNoise(spin*spin*(q*vec2f(4.41,3.97))+vec2f(grain*1.67,.91*timeFlow));
 // A second, much finer breakup catches the sun on close swirls.
 // Fade its contribution before the bubbles become subpixel noise.
 let fine=1.-smoothstep(22.,113.,farDist);
 var pearls=0.;
 if(farDist<48.){
  let fizz=cityFxHash(floor((q+vec2f(grain,swirl)*.16)*18.));
  pearls=(fizz-.5)*(1.-smoothstep(9.,48.,farDist));
 }
 let ripple=(spray-.5)*fine+.32*pearls;
 let chop=vec2f(grain+.47*swirl-.735,swirl-.52*grain-.24)+ripple*vec2f(.92,-.84);
 let n=normalize(vec3f(c.tilt.x,1.,c.tilt.y)+vec3f(chop.x,0.,chop.y)*(.22+.24*pool+.47*urgency));
 let reflected=reflect(-eye,n);
 let hemi=normalize(vec3f(reflected.x,abs(reflected.y)+.016,reflected.z));
 let evening=nightfall();
 let litWater=sunlit(p,n)*sunlightPower();
 let nl=clamp(dot(n,cityFxSun.xyz),0.,1.);
 let nv=clamp(dot(eye,n),.02,1.);
 let sun=nl*litWater;
 let gleam=seaGGX(n,eye,cityFxSun.xyz,nv,nl,mix(.045,.14,smoothstep(20.,140.,farDist)))*litWater;
 // Re-use the city's actual reflection, including the state of broken
 // façades and falling bridge members. The crest scatters the image.
 let plane=watcher[6].w;
 let pond=(1.-smoothstep(.64,3.1,abs(plane-p.y)))*(1.-crest);
 var skyLight=vec3f(0.);
 if(pond>.025){
  skyLight=ripMirror(p,eye,reflected,false,evening)*vec3f(.78,.91,.97);
 }
 if(pond<.975){
  let sky=panorama(hemi,1.)*mix(vec3f(.71,.83,.93),vec3f(.028,.046,.082),evening);
  skyLight=mix(sky,skyLight,pond);
 }
 let glancing=seaSchlick(nv)*.90;
 let scattering=clamp(.035+.25*pool+.18*boil+.22*sun+.23*jet+.33*crest+.13*(p.y-2.8),0.,1.);
 let depthTint=mix(vec3f(.001,.043,.059),vec3f(.008,.418,.341),scattering*scattering);
 let back=clamp(dot(-eye,cityFxSun.xyz),0.,1.);
 let transmission=(1.-smoothstep(.6,2.6,abs(behind-1.4)))*(.41+.59*swirl);
 let crestSSS=vec3f(.008,.24,.185)*(transmission+crest*back*back*.85)*litWater;
 let liquid=mix((depthTint*(.73+.63*sun)+crestSSS)*(1.-.86*evening),skyLight,glancing*(.46+.54*litWater));
 // Whitewater forms at the spilling lip and in the outfall. Downstream,
 // islands of bubbles disperse, leaving long stretches of open water.
 let breaking=1.-smoothstep(.25,2.7,abs(behind-3.46+1.86*(swirl-.5)));
 let turbulence=clamp(.45*pool+.23*boil+.24*swirl+.08*grain,0.,1.);
 let island=smoothstep(.45,.78,turbulence+.23*jet+.14*crest);
 let bubbles=grain*.38+swirl*.24+(.5+ripple)*.38;
 let mesh=1.-smoothstep(.007,.058,abs(bubbles-.54));
 let fleck=smoothstep(.59,.85,bubbles+.13*ripple);
 let pockets=smoothstep(.56,.78,turbulence+(.13*grain-.065)+.29*jet+.27*crest);
 let lacing=1.-smoothstep(.016,.089,abs(grain-.51+.21*ripple));
 let toe=(1.-smoothstep(-.5,1.65,behind+.63*grain))*smoothstep(-6.,-2.7,behind);
 let impact=quay*urgency*smoothstep(-1.,.8,behind);
 let foamBed=(.37+.63*smoothstep(1.5,3.9,p.y))*island*(.36*mesh+.91*fleck);
 let patches=pockets*smoothstep(.6,3.6,p.y)*(.34+.68*ripple+.36*grain+.13*lacing);
 let edge=toe*(.32+.51*bubbles+.27*lacing+.27*ripple)+impact*(.15+.42*fleck+.25*mesh);
 let lipFoam=breaking*(.18+1.04*bubbles+.22*mesh+.27*ripple);
 let wash=c.tilt.z;
 let streak=wash*(.23+.62*mesh+.42*lacing+.73*fleck);
 let white=clamp(foamBed+patches+lipFoam+edge+streak,0.,1.);
 let foamCrown=clamp(.4*spray+.35*nl+.25*white+.18*pearls,0.,1.);
 let frothDay=vec3f(.34,.51,.63)*(.68+.42*foamCrown)+vec3f(.86,.76,.62)*clamp(nl+.85*foamCrown-.42,0.,1.)*litWater;
 let froth=mix(frothDay,vec3f(.053,.1,.15),evening);
 let rgb=mix(liquid,froth,white)+gleam*vec3f(3.2,2.85,2.25)*(1.-evening)*(1.-white);
 return vec4f(aerial(rgb,p),1.);
}
`;
