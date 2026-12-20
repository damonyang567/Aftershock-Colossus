import {state as s} from './state.js';
import {terrainTile,terrainTiles} from './riptide/terrainTiles.js';
import {quay} from './port/quay.js';
import {shore} from './port/shore.js';
import {yard} from './port/yard.js';
import {acrossBay} from './miami/farBay.js';
import {crossing} from './port/crossing.js';
import {packet} from './port/packet.js';
import {standby,aside} from './standby.js';
// Outside the relief yard. All lighting, depth and reflections use the
// same section geometry. Physical game bodies in the yard stay separate.
export const schema={coast:"u8",tile:"u8"};
export const local=true;
export const pointerEvents="none";
export const attributes={plateN:"float32x3",livery:"float32x3",service:"float32x2"};
// Separate the ferry and bridge so the full shipping lane does not
// keep both in view. Include the entire route of each moving part.
const district=terrainTiles.length+1;
export function mesh(m,lod,thing){
 const coast=thing?.seaway.coast;
 if(coast===255)return;
 if(coast>=250&&coast<=252){acrossBay(m,coast);return;}
 if(coast===254){
  for(const [x,z] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]])
   m.vertex(x*1180/2048,-.84/2048,z*1180/2048,0,1,0,0,0,0,31,0);
  return;
 }
 if(coast&&coast<district){terrainTile(m,coast-1);return;}
 const d=yard(m);
 if(coast===district)packet(d);
 else if(coast===district+1)shore(d);
 else if(coast===district+2)quay(d);
 else crossing(d);
}
const shown=t=>t.seaway.coast!==255;
function harbour(tile,at,size){
 standby(spawn({seaway:{coast:tile,tile},at,size}),shown);
}
harbour(0,[aside,123,32,-241],[388,88,66]);
harbour(district,[aside,123,0,-102],[112,60,242]);
harbour(district+1,[aside,35,83,-453],[1950,720,1800]);
harbour(district+2,[aside,89,30,-73],[216,80,236]);
for(let i=0;i<terrainTiles.length;i++){
 const {x,z,w,d,low,top}=terrainTiles[i];
 standby(spawn({seaway:{coast:255,tile:i+1},at:[aside,x,(top+low)/2,z],size:[w,top-low,d]}),shown);
}
export function step(t,dt){
 const tile=t.seaway.tile;
 if(tile>=250&&tile<=254){
  const kind=s.game===102?tile:255;
  if(t.seaway.coast!==kind)t.seaway.coast=kind;
  return;
 }
 // Capsize, Sweet Hollow and Miami supply their own horizons. Retire the
 // harbour, including the bridge, passenger ferry and office district.
 const island=tile>0&&tile<district;
 const pick=s.game===5||s.game===101||s.game===102||island!==(s.game===4)?255:tile;
 if(t.seaway.coast!==pick)t.seaway.coast=pick;
}
export const shader=`
// Air/water interface, shared with the lagoon. Keep the fifth power
// explicit. The same Schlick term applies to the sky and to a sun facet.
fn seaSchlick(cosine:f32)->f32{
 let g=1.-clamp(cosine,0.,1.);
 let g2=g*g;
 return .02+.98*g2*g2*g;
}
// Beer-Lambert transmission through coastal water. One exponential
// gives the red, green and blue extinction rates in a 6 to 1 to 2 ratio.
fn seaTransmission(metres:f32)->vec3f{
 let green=exp2(-.105*metres);
 let blue=green*green;
 return vec3f(blue*blue*blue,green,blue);
}
// GGX distribution times Schlick and the fast correlated Smith
// visibility, including projected irradiance. Alpha is the slope width.
fn seaGGX(n:vec3f,v:vec3f,l:vec3f,nv:f32,nl:f32,alpha:f32)->f32{
 let sum=v+l;
 let h=sum*inverseSqrt(max(.000001,dot(sum,sum)));
 let nh=clamp(dot(n,h),0.,1.);
 let a2=alpha*alpha;
 let d=1.+(a2-1.)*nh*nh;
 let visibility=.5*nl/max(.0001,mix(2.*nv*nl,nv+nl,alpha));
 let specular=.31830989*a2*seaSchlick(dot(v,h))*visibility;
 return min(12.,specular/(d*d));
}
// Four neighbouring lattice values at once. The waterline and wake
// need a moving, continuous grain without four separate float hashes.
fn seaGrain(p:vec2f)->f32{
 let cell=dot(floor(p),vec2f(845.,719.));
 let f=fract(p);let u=f*f*(3.-2.*f);
 let k=fract((cell+vec4f(0.,845.,719.,1564.))*(1./8192.));
 let h=fract(k*(k+19.19)*63.71);
 let row=mix(h.xz,h.yw,u.x);
 return mix(row.x,row.y,u.y);
}
// Bow points along local +z. Both the wake and the superstructure
// follow the derivative of the route, including through the turn.
fn channelRun(t:f32)->vec4f{
 let a=t*.0418-1.638;
 let s=sin(a);let c=cos(a);
 return vec4f(123.+28.3*c,-102.+94.*s,normalize(vec2f(-28.3*s,94.*c)));
}
fn harbourWake(at:vec2f,t:f32)->vec4f{
 let p=channelRun(t);
 let d=at-p.xy;
 if(dot(d,d)>7500.){return vec4f(0.);}
 let dir=p.zw;
 let side=vec2f(dir.y,-dir.x);
 let x=dot(d,side);let y=dot(d,dir);
 let a=abs(x);let behind=17.2-y;
 if(behind< -2.||a>36.){return vec4f(0.);}
 // A fine white cap breaks against each shoulder. Propeller wash
 // trails the stern inside the longer, opposing wave trains.
 let wash=seaGrain(vec2f(x*.914,y*.354+t*.641));
 let ripple=seaGrain(at*1.926-vec2f(.27,.519)*t);
 let hull=smoothstep(-18.23,-12.41,y)*(1.-smoothstep(9.41,18.1,y))*(1.-smoothstep(3.24,7.88,a));
 let trace=-15.73-y;
 let tail=clamp(.25*trace+.25,0.,1.)*(1.-smoothstep(8.,64.,trace));
 let stream=tail*(1.-smoothstep(1.78,4.19+max(0.,trace)*.122,a))*(.21+wash*.79);
 // Kelvin cusp (tan 19.47 degrees). Use the same broken lip for
 // the two sloping faces and the aerated strip between them.
 let offset=a-(behind*.35355339+1.18)+.83*(ripple-.5)+.47*(wash-.5);
 let span=clamp(.16*behind+.09,0.,1.)*(1.-smoothstep(13.,76.,behind));
 let lip=max(0.,1.-abs(offset)*.54);
 let crest=lip*lip*span;
 let slope=(side*sign(x)+dir*.35355339)*(-.39*offset*crest);
 let air=clamp(.13+1.43*ripple-.38*wash,0.,1.);
 return vec4f(slope,(.81*crest+.64*stream)*air,hull);
}
struct VertexOutput{at:vec3f,paint:vec4f,n:vec3f,local:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;

 let t=camera.time;
 let run=floor(v.service.y);
 // World-space vertices preserve shared edges exactly across tile boundaries.
 // Collapse an outgoing mesh to its own origin during a game switch.
 var p=v.at*2048.;
 let bank=seaway_coast(k);
 if(bank>=250.&&bank<=252.){
  // The far mainland uses the harbour's world-space mesh and glazing.
  // It has no motion, so its mirror and its primary view agree.
  o.at=select(camera.at-camera.forward,p,cityFxPaint[196].x==102.);
  o.n=v.plateN;o.local=p;o.paint=vec4f(v.livery,v.service.x);
  return o;
 }
 if(v.service.x==31.){
  // The scene already has one mirror per window orientation. In their
  // lens the camera height is unchanged, unlike the road or shadow maps.
  let glass=!isMainCamera&&abs(camera.at.y-mainCamera.at.y)<.61;
  o.at=select(camera.at-camera.forward,p,glass&&seaway_coast(k)==254.&&cityFxPaint[196].x==102.);
  o.n=v.plateN;o.local=p;o.paint=vec4f(v.livery,v.service.x);
  return o;
 }
 if(seaway_coast(k)==255.||cityFxPaint[196].x==5.||cityFxPaint[196].x==101.||cityFxPaint[196].x==102.){p=toWorld(vec3f(0.),k);}
 let obj=p;
 var n=v.plateN;
 if(run==1.){
  let course=channelRun(t);
  let dir=course.zw;
  let side=vec2f(dir.y,-dir.x);
  let roll=.0214*sin(1.39*t+.36);
  let pitch=.0087*cos(1.091*t);
  let axis=normalize(vec3f(side.x,roll,side.y));
  let base=normalize(vec3f(dir.x,pitch,dir.y));
  let up=normalize(cross(base,axis));
  let along=cross(axis,up);
  let rot=mat3x3f(axis,up,along);
  p=rot*p+vec3f(course.x,-1.195+.069*sin(t*1.677+.313),course.y);
  n=rot*n;
 }else if(run>=2.){
  let s=select(1.,-1.,run==3.);
  let centre=322.*(fract(t*(.0427+.0039*s)+fract(v.service.y))-.5)*s;
  let extension=abs(centre+p.x);
  let rise=1.12*clamp((extension-72.)/28.,0.,1.)+4.19*clamp((extension-100.)/31.,0.,1.)+4.39*clamp((extension-131.)/32.,0.,1.);
  p=vec3f(123.+centre+p.x,21.453-rise+p.y,-241.+.083*(centre+p.x)+p.z);
 }
 o.at=p;o.paint=vec4f(v.livery,v.service.x);o.n=n;o.local=obj;
 return o;
}
// Wind-cut fir stands divide the shale outcrops. All texture
// coordinates are anchored to the folded land, including in the river.
fn soundBanks(p:vec3f,normal:vec3f,fold:vec3f,cloud:f32,night:f32)->vec3f{
 let n=normalize(normal);
 let a=p.xz+vec2f(.57,-.26)*p.y;
 let run=cloudN(a*vec2f(.043,.019)+vec2f(14.,-9.));
 let seam=cloudN(vec2f(p.x+p.y*.41,p.z-.21*p.x)*vec2f(.102,.027));
 let small=cloudN(a*.396);
 if(cityFxPaint[196].x==4.){
  // The large folds guide the fractured edges. Local drainage reveals
  // dark seams and leaves a warm, narrow face along each upper edge.
  let rib=cloudN(vec2f(.52*p.x+.36*p.z-.24*p.y,.66*p.y+.29*p.z)+2.34*small);
  let fracture=abs(2.*rib-1.);
  let exposed=1.-abs(n.y)+.33*seam+.29*(small-.5)+.24*(run-.5);
  let ledge=smoothstep(.41,.74,exposed+.12*fracture);
  let woodland=smoothstep(.22,.78,.48*run+.31*small+.21*rib);
  let pine=mix(vec3f(.009,.027,.019),vec3f(.114,.173,.043),woodland);
  let granite=mix(vec3f(.066,.075,.084),vec3f(.331,.288,.223),.41*seam+.37*small+.22*run);
  let occlusion=.68+.32*smoothstep(.016,.19,fracture+.12*small);
  let relief=.64+.46*small+.34*fracture+.14*run;
  let skyFill=vec3f(.285,.384,.521)*(.44+.52*abs(n.y));
  let beam=vec3f(1.11,.882,.641)*sunlightPower()*max(0.,dot(n,cityFxSun.xyz)+.46*(rib-.49));
  let lit=mix(pine,granite,ledge)*relief*occlusion*mix(skyFill+beam,vec3f(.033,.058,.087),night);
  return aerial(lit,p);
 }
 let crest=clamp(.59*fold.r+.396*run+.32*(seam-.5),0.,1.);
 let broken=smoothstep(.164,.741,1.-n.y+.574*crest+.39*(small-.5)-.176);
 let band=fract(.092*p.y-.026*p.x+.04*p.z+.53*seam+.082*small+.103*fold.b);
 let rock=vec3f(.226,.211,.186)*(.748+.38*band+.074*small);
 let wooded=vec3f(.044,.093,.066)*(.364+1.096*run+.85*small);
 let cover=mix(wooded,rock,broken);
 let light=.5+.485*run+.355*seam+.548*crest;
 let fill=vec3f(.322,.424,.613)*(.662+.448*n.y);
 let sun=sunlightPower()*max(0.,dot(n,cityFxSun.xyz)+.489*(seam-.5));
 let day=cover*light*(fill+vec3f(.868,.697,.527)*sun);
 let fall=mix(day,cover*vec3f(.034,.062,.097),night);
 let pool=1.-smoothstep(5.,86.,p.y+.11*p.z+84.+13.*run);
 let mist=clamp(.322+.236*pool+.146*fold.g+.078*cloud+.217*downpour()-.087*crest,.221,.921);
 let haze=mix(vec3f(.589,.691,.833),vec3f(.016,.025,.049),night);
 return mix(fall,haze,mist);
}
fn pointerInk(q:vec2f,a:f32,l:f32)->f32{
 let dir=vec2f(sin(a),cos(a));
 return length(q-clamp(dot(q,dir),-.131,l)*dir);
}
// Brass chapter ring. Radial coordinates keep the Roman figures and
// minute marks in register on all four faces, including over the water.
fn hourMetal(t:f32,r:f32,pixel:f32)->f32{
 let ix=u32(floor(12.5+t))%12u;
 let code=array<u32,12>(23u,1u,5u,21u,9u,2u,6u,22u,86u,13u,3u,7u)[ix];
 let count=f32((33u-countLeadingZeros(code))/2u);
 let x=(fract(t+.5)-.5)*4.91+count*.5;
 let y=(r-.641)*6.81;
 let glyph=(code>>(2u*u32(clamp(floor(x),0.,3.))))&3u;
 let u=abs(fract(x)-.5);
 let bar=select(u-.102,abs(u-select(.683*abs(y),.351*(y+.5),glyph==2u))-.087,glyph>=2u);
 let serif=abs(abs(y)-.46)-.056;
 let ink=min(bar,max(serif,u-select(.31,.462,glyph!=1u)));
 let a=pixel*6.12;
 let sdf=max(max(-x,x-count),max(ink,abs(y)-.524));
 return 1.-smoothstep(-a,a,sdf);
}
fn keelClock(p:vec3f,n:vec3f,coat:vec3f,night:f32)->vec3f{
 let along=select(p.x-178.,-(p.z+536.),abs(n.x)>.5);
 let q=vec2f(along*sign(n.x+n.z),p.y-131.3275)/6.31;
 let aa=clamp(length(p-camera.at)*.000078,.006,.131);
 let r=length(q);
 let t=atan2(q.x+.00001,q.y)*1.9098593;
 let stone=cloudN(q*vec2f(41.9,5.63));
 let streak=cloudN(q*vec2f(68.3,2.29));
 let metal=vec3f(.404,.258,.093)*(.739+.49*stone)*(.866-.366*q.y+night*.416);
 let edge=vec3f(.029,.026,.022);
 let fluted=.5+.5*cos(t*18.84956);
 let rimLight=1.-smoothstep(.013,.041+aa,abs(r-.946));
 let bolt=1.-smoothstep(.016,.022+aa,length(vec2f(fract(t*2.+.5)-.5,r-.946)));
 let ring=mix(edge,metal*(.844+.414*fluted)+bolt*.385,rimLight);
 let band=1.-smoothstep(.002,.011+aa,min(abs(r-.855),abs(r-.998)));
 let chapter=1.-smoothstep(.0,.005+aa,min(abs(r-.539),abs(r-.743)));
 let tick=abs(fract(t*5.+.5)-.5);
 let hour=abs(fract(t+.5)-.5);
 let rise=select(.771,.731,hour<.1);
 let ticks=(1.-smoothstep(.041-aa,.086+aa,tick))*(1.-smoothstep(.825,.841+aa,r))*smoothstep(rise-aa,rise,r);
 let minute=8.+camera.time*(1./60.);
 let thin=pointerInk(q,minute*.104719755,.775)-.026;
 let thick=pointerInk(q,(600.+minute)*.008726646,.477)-.039;
 let hands=1.-smoothstep(-aa,aa,min(thin,min(thick,r-.083)));
 let detail=1.-smoothstep(.023,.048,aa);
 let figures=mix((1.-smoothstep(.048,.112+aa,hour))*smoothstep(.542-aa,.58+aa,r),hourMetal(t,r,aa),detail);
 let ink=clamp(max(figures,hands)+detail*(.91*ticks+.635*chapter),0.,1.);
 let bevel=smoothstep(.614,.901,r);
 let enamel=vec3f(.929,.826,.641)*(.56+night*.482)*(.741+.163*stone+.133*streak)*(1.-.539*bevel);
 let face=mix(enamel,edge,ink);
 let dial=mix(face,ring+metal*band,smoothstep(.814-aa,.851+aa,r));
 let wash=vec3f(.28,.156,.059)*night*(.241+smoothstep(.694,1.232,abs(q.x)))*(.67+.41*streak);
 let grout=1.-smoothstep(.016,.036+aa,abs(fract(q.y*6.2)-.5));
 let reveal=1.-smoothstep(.012,.067+aa,abs(r-1.047));
 let wall=(coat*(.712+.287*streak)+wash)*(1.-reveal*.637)*(1.-grout*.176);
 return mix(dial,wall,smoothstep(1.008-aa,1.018+aa,r));
}
fn seawayLight(v:VertexOutput)->vec4f{
 let p=v.at;
 let view=normalize(camera.at-p);
 let n=select(-v.n,v.n,dot(view,v.n)>0.);
 let x=round(v.paint.w);let base=v.paint.xyz;
 let cloud=cloudCover();let night=nightfall();
 if(x==24.){return vec4f(soundBanks(p,v.n,base,cloud,night),1.);}
 if(x==26.){
  // Snow reflects skylight on the lee slopes. Keep separate silhouettes
  // at the distant passes rather than washing them out with city smog.
  let r=vec2f(p.x+.46*p.z-.26*p.y,p.y+.31*p.x);
  let run=cloudN(r*vec2f(.29,.084));
  let vein=cloudN(r*vec2f(.73,.42)+run);
  let ice=smoothstep(.23,.62,base.b+.25*(run-.5)+.13*(vein-.5));
  let key=max(0.,dot(n,normalize(vec3f(-.67,.49,.58))));
  let shade=vec3f(.17,.28,.47)+vec3f(1.17,1.04,.87)*key*sunlightPower();
  let rim=mix(vec3f(.78,.89,1.04),vec3f(1.08,1.04,.99),ice);
  let relief=base*rim*mix(shade,vec3f(.042,.072,.14),night)*(.46+.58*run+.43*vein);
  let mist=mix(vec3f(.32,.48,.66),vec3f(.015,.025,.059),night);
  let veil=(.08+.31*smoothstep(270.,860.,length(p-camera.at)))*(1.-.67*ice)*(1.12-.28*smoothstep(49.,132.,p.y));
  return vec4f(mix(relief,mist,veil),1.);
 }
 let nV=max(0.,dot(n,view));let slope=max(.0,dot(n,cityFxSun.xyz));
 let fill=mix(vec3f(.207,.218,.244),vec3f(.503,.532,.571),clamp(.49+.48*n.y,0.,1.));
 let sun=sunlightPower()*slope*vec3f(1.09,.916,.731)*districtSun(p,n);
 let light=mix(sun+fill*(.837+.297*cloud),vec3f(.021,.033,.057)*(1.+.35*n.y),night);
 // Fabrication marks are too small to resolve on the far shore.
 // Use the same work for broad bays, mechanical floors and the
 // reflected light of the low warehouses opposite the offices.
 var radiance=base*light;
 var waterline=2.;
 if(x==25.){
  // Granite follows two oblique fracture planes. Shade the recess
  // and the exposed sunward lip separately to avoid uniform striping.
  let uv=vec2f(.73*p.x+.58*p.z-.24*p.y,p.y+.19*p.z+.31*p.x);
  let fold=cloudN(uv*vec2f(.148,.081));
  let cleft=cloudN(uv*vec2f(.89,.32)+vec2f(2.49,-1.83)*fold);
  let fine=seaGrain(vec2f(2.42*uv.x+.76*uv.y,1.75*uv.y-.58*uv.x)+cleft);
  // The reservoir stands at 42 m, the coves at -1.2 m.
  let level=select(-1.2,42.,p.z< -150.&&abs(p.x)<74.&&p.y>37.);
  waterline=p.y-level+.38*(cleft-.5);
  let joint=cleft-.47+.23*(fine-.5);
  let fissure=1.-smoothstep(.013,.114,abs(joint));
  let edge=smoothstep(.012,.1,joint)*(1.-smoothstep(.1,.24,joint));
  let mineral=mix(vec3f(.57,.645,.763),vec3f(1.22,1.07,.88),smoothstep(.23,.76,fold));
  let grain=(.47+.36*cleft+.64*fine+.15*fold)*(1.-.49*fissure);
  let bounce=vec3f(.35,.25,.137)*edge*(.19+slope)*sunlightPower()*(1.-night);
  radiance=base*mineral*(grain*light+bounce);
 }else if(x==27.){
  // Low needles sit in cool shade. Open sprays catch the amber light
  // through the crown, even when the far side of a bough faces us.
  let uv=vec2f(p.x+.71*p.z-.28*p.y,p.y*.91-.47*p.z+.19*p.x);
  let whorl=cloudN(uv*vec2f(1.29,2.84));
  let needle=cloudN(vec2f(5.72*uv.x+2.02*uv.y,7.5*uv.y-1.31*uv.x)+whorl);
  let crown=smoothstep(.29,.76,.54*whorl+.46*needle);
  let openSky=clamp(.53+.47*v.n.y,0.,1.);
  let backlight=max(0.,dot(-view,cityFxSun.xyz));
  let amber=vec3f(.79,.469,.091)*(.26+.53*openSky+.66*backlight*backlight);
  let glow=amber*crown*crown*sunlightPower()*(1.-night);
  let shadow=mix(vec3f(.17,.26,.34),vec3f(1.21,1.12,.91),crown);
  radiance=base*(light*shadow*(.65+.55*openSky)+glow);
 }else if(x==9.){
  let uv=vec2f(p.x+p.z,p.y+.27*p.z);
  let fleck=cloudN(uv*3.59);
  let tile=select(1.,.91+.09*cos(uv.x*19.),base.r>base.g*2.&&abs(n.y)>.45);
  radiance=base*light*tile*(.86+.28*fleck);
 }else if(x>=33.&&x<=36.&&cityFxPaint[196].x==102.){
  // Measure a return along its tangent, not along one of the world
  // axes. Keep the handedness of the original face in a reflection.
  let kind=u32(x)-33u;
  let at=vec2f(dot(p.xz,vec2f(-v.n.z,v.n.x)),p.y);
  let px=max(.003,length(p-camera.at)*camera.fov/max(1.,camera.resolution.y));
  let walls=biscayneNorth(p,at,vec4f(base.xy,-6.,base.z),n,light,biscaynePaint(kind),kind,px,max(.11,nV),-view);
  radiance=walls*mix(.54+.46*smoothstep(6.,59.,p.y),1.,night);
 }else if(x>=64.){
  let axis=select(2u,0u,abs(n.x)>.5);
  let rect=vec4f(base.xy,-6.,base.z);
  let walls=highriseFrom(p,axis,u32(x),n,rect,light,camera.at);
  // Down at the wharf, the service lane receives less sky than the
  // top storeys. Preserve the colour temperature of the inhabited bays.
  let yardShade=.578+.422*smoothstep(8.,62.,p.y);
  radiance=walls*mix(yardShade,1.,night);
 }else if(x==21.){
  radiance=keelClock(p,v.n,radiance,night);
 }else if(x==22.){
  let ridge=select(p.x-178.,p.z+536.,abs(n.x)>.5);
  let crease=abs(fract(ridge*.702)-.5);
  let patina=cloudN(vec2f(ridge*2.63,p.y*.273));
  let rib=1.-smoothstep(.021,.126,crease);
  let high=smoothstep(140.,145.,p.y)*(1.-smoothstep(145.,162.,p.y));
  let lamp=mix(vec3f(.087,.197,.141),vec3f(.281,.495,.313),high);
  radiance=(base*light+lamp*night)*(.47+.742*patina+.17*ridge*.059)*(1.-.48*rib);
 }else if(x==23.){
  let yard=cloudN(p.xz*vec2f(.062,.031));
  let apron=cloudN(p.xz*vec2f(.16,.182));
  radiance*=.463+.57*yard+.294*apron;
 }else if(x<9.){
  let fading=cloudN(v.local.xz*.917+vec2f(v.local.y*.294,.431*v.local.y));
  let run=seaGrain((v.local.xz+v.local.y*.095)*vec2f(4.5,7.1));
  radiance=base*(.761+.271*fading+.11*run)*light;
  if(x>.5&&x<1.5){
   let r=reflect(-view,n);
   let sky=skyWash(r);
   let glaze=sky*vec3f(.163,.246,.294);
   radiance=mix(base*light*.41,glaze,.39+.42*pow(1.-nV,3.7));
   radiance+=vec3f(.661,.416,.182)*night*(.19+.83*fading);
  }else if(x==4.){
   // Match the lights at even nodes on the tied arch. Give each
   // side a small pool of reflected light along the underside.
   let h=p.x-123.;
   let u=clamp(round(h*(7./72.)),-6.,6.)/7.;
   let side=sign(p.z+241.-.083*h);
   let y=21.45+(1.-u*u)*38.35;
   let loc=vec3f(123.+72.*u,y+.266,-241.+.083*72.*u+side*(9.109-.65*(1.-u*u)));
   let vLight=p-loc;
   let gain=(1.04+.69*max(0.,-n.y))/(1.+.152*dot(vLight,vLight));
   radiance+=vec3f(.212,.474,.493)*night*gain*(.751+.279*fading);
  }else if(x>1.5){
   radiance+=base*(.961+night*10.3);
  }else{
   waterline=p.y+1.2+.38*(fading-.5);
   let r=reflect(-view,n);
   let sheen=pow(max(0.,dot(r,cityFxSun.xyz)),32.);
   radiance+=sun*sheen*(.077+.133*(1.-nV));
  }
 }
 // The channel is deeper than the city bowl. At these distances a
 // low salt haze softens the next shore and separates its roof planes.
 // Miami's air already integrates humidity and the sunrise along
 // the entire ray. A second grey veil drowned the far bank and
 // bleached the lights after dark. Keep that layer on the cold coast.
 if(cityFxPaint[196].x==102.){return vec4f(aerial(radiance,p),1.);}
 let span=length(p-camera.at);
 let veil=smoothstep(212.,864.,span)*(.317-.135*smoothstep(15.,182.,p.y));
 let sky=mix(vec3f(.439,.583,.715),vec3f(.017,.028,.042),night);
 // The draining film on the coves and pilings shares the horizon,
 // including in the planar mirror. Its thin optical path is fixed.
 let wet=1.-smoothstep(.04,1.23,waterline);
 let film=mix(radiance*vec3f(.52,.66,.63),sky,seaSchlick(nV));
 radiance=mix(radiance,film,wet);
 return vec4f(mix(aerial(radiance,p),sky,veil),1.);
}
fn districtCast(v:VertexOutput)->bool{return v.paint.w!=31.;}
fn inPool(v:VertexOutput)->vec4f{
 return seawayLight(v);
}
fn inWindow(v:VertexOutput)->vec4f{
 if(v.paint.w==31.){
  // Across the bay, a gap between the towers returns blue water
  // instead of the road material used beneath other reflected streets.
  let p=v.at;
  let view=normalize(camera.at-p);
  let shoal=seaGrain(p.xz*vec2f(.079,.044));
  let ripple=seaGrain(p.xz*vec2f(.64,.31)+vec2f(.31,-.167)*camera.time);
  let shelf=smoothstep(65.,93.,p.x)*(1.-smoothstep(100.,148.,p.x+12.*shoal));
  let bed=mix(vec3f(.005,.104,.122),vec3f(.068,.436,.361),shelf)*(.79+.39*shoal);
  let facing=clamp(view.y+(ripple-.5)*.093,.005,1.);
  let light=mix(bed,vec3f(.549,.719,.896),seaSchlick(facing));
  let sunset=vec3f(.791,.38,.14)*coastGold()*smoothstep(.62,.99,ripple);
  let colour=mix(light+sunset,vec3f(.008,.02,.041),nightfall());
  return vec4f(aerial(colour,p),1.);
 }
 return seawayLight(v);
}
fn fragment(v:VertexOutput)->vec4f{let c=seawayLight(v);return vec4f(c.rgb*citySky(),c.a);}
`;
