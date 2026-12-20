// The banks outside the playable shore use the same elevations in the
// main view, mirrors and the first look. Keep their pigment in the roof
// survey too. The shared aerial pass supplies the view-dependent haze.
export const bayElevations=`
fn biscaynePaint(kind:u32)->vec3f{
 // Coquina, bleached coral, then sea green, bronze, silver and blue
 // backing panels. The daylight through the glass is separate.
 if(kind<4u){
  return array<vec3f,4>(vec3f(.019,.062,.112),vec3f(.021,.097,.102),
                        vec3f(.118,.151,.176),vec3f(.097,.072,.056))[kind];
 }
 if(kind<8u){return select(vec3f(.712,.674,.594),vec3f(.658,.533,.417),kind==6u);}
 return array<vec3f,4>(vec3f(.028,.136,.143),vec3f(.131,.098,.071),
                       vec3f(.321,.397,.423),vec3f(.031,.079,.143))[kind&3u];
}
// A lit room ends inside its jambs and above the sill. Bound the
// filter by those dark margins, so two adjacent lamps never share a
// bright edge. Below a pixel, converge to the mean light of a floor.
fn biscayneLamps(grid:vec2f,pixel:vec2f,bay:vec4f)->vec3f{
 let mean=vec3f(.097,.0523,.0284);
 let detail=1.-smoothstep(.24,.89,max(pixel.x,pixel.y));
 if(detail<=0.){return mean;}
 let local=fract(grid)-.5;
 let ramp=min(pixel,vec2f(.4,.48));
 let pane=clamp(.5+(vec2f(.30,.26)-abs(local))/ramp,vec2f(0.),vec2f(1.));
 let key=cityFxHash(floor(grid)+round(bay.xy*4.));
 let live=smoothstep(.405,.785,key);
 let warmth=fract(13.47*key+.17);
 let lamp=mix(vec3f(1.07,.424,.143),vec3f(.764,.692,.538),warmth*warmth);
 let pull=(.47+.66*fract(27.31*key))*(1.+.68*local.y);
 return mix(mean,lamp*(live*pull*pane.x*pane.y),detail);
}
// The overlap of two periodic intervals is a trapezoid. The near
// plateau is the narrower interval, the far one is their overlap
// across the next bay. This includes both neighbours without taps.
fn biscayneSpan(w:vec2f,d:vec2f,p:vec2f)->vec2f{
 let full=w+w;
 let low=max(vec2f(0.),full-(1.-p));
 return clamp(fma(vec2f(.5),p,w-d),low,min(full,p))/p;
}
// Two panes step back together. A full-pane transition on either
// return keeps the wider rhythm visible when individual bars merge.
fn biscayneReturn(u:f32,span:f32)->f32{
 let shoulder=clamp(1.-abs(fma(4.,fract(.25*u),-2.)),-.5,.5);
 return fma(shoulder,clamp(fma(-.8,span,1.6),0.,1.),.5);
}
// Across the outer channel one reflected sky gradient stands in for
// a traced view. A low eye sees sky higher in the tower, a high eye
// sees the shaded waterfront carried up the same unbroken glass.
fn biscayneNorth(q:vec3f,uv:vec2f,bay:vec4f,n:vec3f,light:vec3f,pigment:vec3f,kind:u32,px:f32,grazing:f32,view:vec3f)->vec3f{
 // One profile per skin contains both half-widths, edge finish and pitch.
 let profile=array<vec4f,4>(
  vec4f(.052,.018,.79,1.69),vec4f(.014,.041,.41,2.79),
  vec4f(.021,.079,.56,3.48),vec4f(.094,.026,.726,2.36))[kind];
 let width=max(.1,bay.y-bay.x);
 let size=vec2f(width/max(1.,round(width/profile.w)),3.328);
 let k=(uv-vec2f(bay.x,.15))/size;
 let projected=vec2f(px/grazing,px)/size;
 let period=min(vec2f(1.),projected);
 let local=fract(k)-.5;
 let f=.5-abs(local);
 let edge=biscayneSpan(profile.xy,f,period);
 let dusk=nightfall();
 let key=floor(bay.x);
 var exterior=vec3f(0.);
 if(dusk<1.){
  // Curtains stop inside their frames. The upper loggia sits in the
  // shadow of the projecting deck, with no discontinuity at the sill.
  let detail=1.-smoothstep(.18,.92,max(projected.x*.76,projected.y));
  let rooms=cityFxHash(floor(k*vec2f(.5,1.))+key);
  let shade=mix(.43,rooms,min(1.,6.*min(f.x,f.y))*detail);
  let brow=max(0.,1.-abs(fma(4.,local.y,-1.)))*detail;
  let inset=biscayneReturn(k.x+key,projected.x);
  let recess=1.-dot(vec2f(.39,.33),vec2f(inset,brow));
  let sun=dot(reflect(view,n),cityFxSun.xyz);
  let sky=clamp(fma(vec2f(4.8,3.75),vec2f(view.y,sun),
                   vec2f(fma(.005,q.y,.34),-2.75)),vec2f(0.),vec2f(1.));
  let sheen=vec3f(.054,.147,.224)*(fma(-.53,grazing,.7541)+sky.x);
  let lining=fma(pigment,vec3f(fma(.64,shade,.14)),vec3f(.066,.061,.051)*shade);
  let glazing=fma(lining,light,fma(vec3f(.40,.25,.114),vec3f(sky.y*sky.y),sheen))*recess;
  // Slim vertical fins and broad ivory ledges meet without doubling.
  let trim=mix(profile.z*edge.x,1.,edge.y);
  exterior=mix(glazing,light*vec3f(.807,.757,.65),trim);
 }
 // Daytime aerial perspective is already integrated from the eye to
 // the surface. Only the lamps' existing after-dark veil belongs here.
 if(dusk<.001){return exterior;}
 let mist=smoothstep(vec2f(371.,113.),vec2f(403.,182.),vec2f(-q.z,q.x));
 let salt=dot(vec2f(.103,.13),mist);
 let tint=vec3f(.00518,.01428,.02436)*fma(.65,smoothstep(.15,62.,q.y),.31);
 let detail=1.-smoothstep(.18,.92,max(period.x*.76,period.y));
 let rooms=cityFxHash(floor(k*vec2f(.52,1.))+key);
 let rim=vec3f(.76,.685,.531)*dot(edge,vec2f(.81,1.));
 let lit=fma(pigment,vec3f(fma(.46,mix(.43,rooms,detail),.41)),rim)*light;
 let base=mix(lit,vec3f(.017856,.024928,.0328),salt);
 let panes=vec2f(max(1.,round(size.x*.66)),1.);
 return mix(exterior,base+biscayneLamps(k*panes,period*panes,bay)+tint,dusk);
}
fn biscayneElevation(q:vec3f,axis:u32,m:u32,n:vec3f,bay:vec4f,light:vec3f,observer:vec3f)->Storey{
 let kind=m-64u;
 let pigment=biscaynePaint(kind);
 if(axis==1u||m==69u){return Storey(pigment*light,n,vec3f(0.));}
 let side=axis==0u;let face=select(q,q.zyx,side);let uv=face.xy;
 let ray=q-observer;let dist=length(ray);let view=ray/max(.001,dist);
 let cosine=abs(dot(n,view));let grazing=max(.11,cosine);
 let px=max(.003,dist*camera.fov/max(1.,camera.resolution.y));
 if(kind<4u){return Storey(biscayneNorth(q,uv,bay,n,light,pigment,kind,px,grazing,view),n,vec3f(0.));}
 let extent=max(.0125,bay.y-bay.x);
 let glass=kind>=8u;let style=kind&3u;
 let pitch=select(2.48,vec4f(1.61,1.94,1.83,1.53)[style],glass);
 let size=vec2f(extent/max(1.,round(extent/pitch)),3.328);
 let cell=(uv-vec2f(bay.x,.15))/size;
 let ij=floor(cell);let local=fract(cell)-.5;
 let sight=vec2f(select(view.x,view.z,side),view.y)/grazing;
 let projected=px*sqrt(fma(sight,sight,vec2f(1.)))/size;
 let footprint=min(vec2f(1.),projected);
 // Integrate a repeating aperture over the pixel, including the next
 // pane beyond a thin mullion. One full period converges to its area.
 // Vertical fins shade the turquoise and blue glass. Recessed
 // silver and bronze balconies lie under wider horizontal returns.
 let night=nightfall();
 let retreat=night-1.;
 // The fourth component is the side shade carried by this glass.
 let finish=array<vec4f,4>(
  vec4f(.081,.207,.229,.048),vec4f(.202,.146,.094,.018),
  vec4f(.187,.233,.276,.011),vec4f(.067,.139,.263,.038))[style];
 let reveal=vec2f(finish.w,.056-finish.w);
 let halfWidth=select(vec2f(.302,.318),fma(reveal,vec2f(retreat),vec2f(.459,.413)),glass);
 let coverage=biscayneSpan(halfWidth,abs(local),footprint);
 let opening=coverage.x*coverage.y;
 // Hold leases together across two to four panes. The fabric hangs on
 // a second plane behind the sill and slides visibly with a moving eye.
 let plane=face.z;
 // Small setbacks run through the same stack of apartments. Quantise
 // the authored plane before grouping it so interpolation stays stable.
 let lot=cityFxHash(floor(vec2f(round(plane*80.),bay.x+bay.y)/vec2f(1360.,34.))+.37);
 let count=select(2.,3.+floor(1.92*lot),glass);
 // count and ij.x are integers. The outer floor already removes
 // the fractional part of the stagger, even on the basement level.
 let suite=cityFxHash(vec2f(floor(dot(ij,vec2f(1.,.67))/count),ij.y)+lot*67.);
 let quiet=1.-smoothstep(.23,.84,max(footprint.x*.86,footprint.y));
 let blind=fma(.22/3.328,sight.y,fma(.97,suite,local.y-.56));
 let shade=smoothstep(0.,footprint.y,fma(.5,footprint.y,blind));
 let fabric=mix(.36,shade*fma(.64,fract(suite*5.87),.36),quiet);
 let brow=smoothstep(.13,.48,local.y);
 let lintel=vec2f(brow,min(brow,fma(-4.,local.y,2.)))*quiet;
 let shelter=fma(-.34,lintel.x,1.);
 // Lower-floor bounce, clear height and wall gain share the lot key.
 let facade=fma(vec4f(.1,18.,.199,4.),vec4f(lot),vec4f(.38,12.,.89,0.));
 let lower=fma(facade.x,smoothstep(.3,facade.y,q.y),.57);
 let wall=pigment*(facade.z*shelter);
 let glazing=select(vec3f(.048,.073,.092),vec3f(.012,.037,.056),glass);
 let linings=fma(vec3f(.132,.127,.108),vec3f(fabric),glazing)*shelter;
 // Vertical fins pick up the white deck edge. Set-back suites
 // receive less direct light and see less sky above the balcony.
 let inset=biscayneReturn(cell.x+floor(facade.w),projected.x);
 let recess=fma(retreat,dot(vec2f(.38,.29),vec2f(inset,lintel.y)),1.);
 let jamb=select(0.,fma(3.7,finish.w,.118),glass);
 let alloy=vec3f(.804,.77,.72)*(jamb*retreat*(coverage.x-1.));
 var paint=(mix(wall,linings*recess,opening)+alloy)*light*lower;
 if(night>.001){
  let lamps=biscayneLamps(cell,footprint,bay);
  paint+=night*(lamps+opening*vec3f(.009,.018,.031)+wall*.065);
 }
 // Keep one uninterrupted reflection over the run. Only the silvering
 // varies by suite. At a grazing angle the reveal conceals stone bays.
 let film=select(vec3f(.081,.113,.128),finish.xyz,glass);
 let f=1.-cosine;let f2=f*f;
 let clearView=select(smoothstep(.096,.51,cosine),1.,glass);
 var mirror=mix(film*fma(fma(.42,suite,-.21),quiet,1.),vec3f(.78),f2*f2*f)*(opening*clearView*recess);
 // The river tower's two white arches are continuous across storeys.
 // Follow the curved frame to its terrace without stair-step geometry.
 if(m==73u&&side&&bay.w-bay.z>75.&&extent>14.){
  let t=(q.y-bay.z)/(bay.w-bay.z);
  let u=abs(2.*(uv.x-bay.x)/extent-1.);
  let arc=abs(fma(2.,fract(fma(1.5,t,.25)),-1.));
  let brace=fma(arc,fma(.374,arc,-1.26),u)*(.5*extent);
  let blur=max(.029,px*.59/grazing);
  let width=fma(.24,arc,.41);
  let scale=.5/blur;
  let rib=min(2.*width*scale,clamp(fma(width-abs(brace),scale,.5),0.,1.));
  let pearl=vec3f(.793,.781,.71)*fma(.23,clamp(brace,-.5,.5),.93);
  paint=mix(paint,pearl*(light+vec3f(.098,.112,.164)*night)*lower,rib);
  mirror*=1.-rib;
 }
 return Storey(paint,reflect(view,n),mirror);
}`;
