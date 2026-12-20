// Film response, bloom for genuinely hot surfaces, contact shadows from
// paired horizon taps and dithered light scattering along the camera ray.
export const shader=`
fn exposure(luminance:f32)->f32{
 // A sky that is not shown yet is no darkness to open the eye to.
 return mix(1.,clamp(pow(.168/max(.002,luminance),.43),.714,2.73),cityHere());
}
fn eyeSeconds(brighter:bool)->f32{return select(1.07,.42,brighter);}
fn tonemap(color:vec3f)->vec3f{
 // AgX-inspired inset crosstalk + 35mm filmic shoulder: preserves deep shadow
 // depth and midtone chroma while rolling hot highlights smoothly to white.
 let rgb=max(vec3f(0.),color);
 let inset=vec3f(
  dot(rgb,vec3f(.865,.105,.030)),
  dot(rgb,vec3f(.045,.905,.050)),
  dot(rgb,vec3f(.025,.075,.900)));
 let gray=dot(inset,vec3f(.2126,.7152,.0722));
 let c=mix(inset,vec3f(gray),.28*smoothstep(.75,4.2,gray));
 let film=c*(2.28*c+.105)/(c*(2.26*c+.695)+.285);
 let outset=vec3f(
  dot(film,vec3f(1.145,-.118,-.027)),
  dot(film,vec3f(-.052,1.102,-.050)),
  dot(film,vec3f(-.026,-.084,1.110)));
 let hiFade=1.-smoothstep(.55,.96,dot(film,vec3f(.2126,.7152,.0722)));
 return clamp(mix(film,outset,.85*hiFade),vec3f(0.),vec3f(1.));
}
// White balance is set by the canvas of the awnings, not the blue water.
// Preserve hue at the dark edge of a coloured surface. Only a narrow
// reflection identified in the linear samples can reach the hot shoulder.
fn odFilmStock(photo:vec3f,glint:f32)->vec3f{
 let p=max(vec3f(0.),photo);
 let y=dot(p,vec3f(.2126,.7152,.0722));
 let floorRGB=min(p.r,min(p.g,p.b));
 let peak=max(p.r,max(p.g,p.b));
 let toe=1.-smoothstep(.005,.124,y);
 let silk=smoothstep(.245,.739,y)*(1.-smoothstep(.735,1.,y));
 let purity=(peak-floorRGB)/max(.057,peak);
 let amount=(.195-.145*smoothstep(.49,.98,purity))*(1.-.66*toe);
 let retain=min(amount,.62*floorRGB/max(.0001,y-floorRGB));
 let dye=p+(p-y)*retain;
 // Raise reflected mids while retaining the steel and glass highlights.
 let bounce=.034*smoothstep(.004,.13,y)*(1.-smoothstep(.13,.62,y));
 let print=dye*vec3f(1.014,.999,.989)*(.967+.072*silk+.038*toe)+vec3f(1.,.982,.931)*bounce;
 // At grazing angles thin bright contours are reflected sky. Compress
 // the extra energy into the remaining display headroom, not solid white.
 let light=glint*smoothstep(.20,.738,y);
 let soft=max(vec3f(0.),1.-print);
 return print+soft*(.412*light+.027*silk);
}
// Film sees a surface through the dust before it, and the glow as far.
fn filmThroughDust(light:vec3f,bloomLight:vec3f,dust:vec4f,iris:f32)->vec3f{
 return tonemap(light*(1.-dust.w)+dust.rgb*iris)+bloomLight*(1.-dust.w);
}
fn bloom(color:vec3f)->vec3f{
 // Soft shoulder in scene radiance. A bright skyline stays crisp
 // while a hard reflection, a brake lamp, neon or a flare can spill.
 let peak=max(color.r,max(color.g,color.b));
 let knee=smoothstep(1.08,3.15,peak);
 return min(vec3f(1.95),color*(.148*knee*max(0.,1.-1.02/max(.01,peak))));
}
// Work in the camera's existing square-root radiance. Classifying
// detail here keeps tiny specular peaks in the sample before the film
// shoulder. Only a resolved edge needs the two along-edge readings.
fn developedAt(uv:vec2f)->vec3f{
 return textureSampleLevel(developed,linearSampler,uv,0.).rgb;
}
// A brief focus pull during hip fire. Use the existing developed colour
// and replace the ordinary sharpening pass only on distant pixels. The
// depth check keeps the gun, lens housing, hands and flying brass sharp.
fn obNearFocus(uv:vec2f,v:vec3f,pull:f32)->vec3f{
 let size=vec2f(textureDimensions(developed));
 let span=(.002+.008*pull)*(.96+(.5-uv.y)*.52)*vec2f(size.y/size.x,1.);
 let spin=mat2x2f(-.737369,-.67549,.67549,-.737369);
 var tap=vec2f(.6,-.8);
 var total=v*v;
 for(var i=0u;i<8u;i++){
  tap=spin*tap;
  let sample=developedAt(uv+tap*span*sqrt((f32(i)+.55)/8.));
  total+=sample*sample;
 }
 let linear=mix(v,sqrt(total/9.),smoothstep(0.,.52,pull));
 return linear*linear;
}
fn resolveFilm(uv:vec2f,day:f32,pitch:f32,coast:bool)->vec3f{
 let px=1./vec2f(textureDimensions(developed));
 let v=developedAt(uv);
 let pull=obLensPulse();
 if(pull>.005&&depth(uv)>.3){return obNearFocus(uv,v,pull);}
 // Sample a rotated cross. At .84 by .216 the four bilinear
 // footprints cover all nine source pixels. Each axis neighbour
 // contributes four times as much as a corner, keeping a thin wire
 // continuous through a bend. At night retain the original diagonals.
 let reach=mix(vec2f(.81),vec2f(.84,.216),day);
 let offset=px*reach;
 let other=px*vec2f(reach.y,-reach.x);
 let a=developedAt(uv-offset);
 let b=developedAt(uv+other);
 let c=developedAt(uv-other);
 let d=developedAt(uv+offset);
 let Y=vec3f(.221,.693,.086);
 let y=vec4f(dot(a,Y),dot(b,Y),dot(c,Y),dot(d,Y));
 let centre=dot(v,Y);
 let hi=max(centre,max(max(y.x,y.y),max(y.z,y.w)));
 let lo=min(centre,min(min(y.x,y.y),min(y.z,y.w)));
 let delta=hi-lo;
 let contrast=delta/(hi+.117);
 let local=(a+b+c+d)*.25;
 // Optical transfer through the pixel. Preserve the centre of fine
 // lines. Let a distant wire share its light across the lens even
 // when it is too faint to cross the high-contrast threshold.
 let response=v-local;
 let guard=.009+.094*centre;
 let peak=max(abs(response.r),max(abs(response.g),abs(response.b)));
 let gain=min(.61*(1.-smoothstep(.159,.535,contrast)),guard/max(peak,.0001));
 let radius=.278+min(.129,pitch*5.6);
 // A blanket low pass on the coast erased the weave in a canopy and
 // the grain of wet stone. Reuse the existing centre and neighbours,
 // and restore only weak, resolved contrasts. A subpixel railing,
 // bright reflection or distant palm keeps the same antialiasing.
 var focus=-radius;
 if(coast){
  let resolved=clamp(1.304-6.7*contrast-13.*pitch,0.,1.);
  focus=mix(-radius,.167*gain,resolved);
 }
 var result=v+response*mix(gain,focus,day);
 if(contrast>.278){
  let da=y.w-y.x;let db=y.y-y.z;
  let axis=vec2f(reach.y*da-reach.x*db,-reach.x*da-reach.y*db)*(1./.81);
  let power=dot(axis,axis);
  let edgeTrust=smoothstep(.13,2.33,power/(delta*delta+.0001));
  var along=local;
  if(edgeTrust>0.||day<1.){
   let span=px*axis*inverseSqrt(max(.00001,power))*mix(.822,.889,day);
   along=(developedAt(uv-span)+developedAt(uv+span))*.5;
  }
  // Tangential support suppresses the stair step on oblique edges.
  // Share less light across a clean straight than at a junction.
  let edgeMix=.42*(1.-day);
  let inner=mix(local,along,edgeMix+(1.-edgeMix)*edgeTrust);
  let weight=smoothstep(.278,.63,contrast)*mix(.13+.278*edgeTrust,.183+.237*edgeTrust,day);
  result=mix(result,inner,weight);
 }
 let r=max(result,vec3f(0.));
 return r*r;
}
// Reconstruct a neighbourhood in metres. A flat wall at a steep angle
// has no occlusion. An intersecting wall or the bottom of a hanging
// beam blocks part of the hemisphere even when both surfaces face away
// from the sun.
fn horizonDepth(uv:vec2f,delta:vec2f,p:vec3f,r:vec3f,n:vec3f,spread:vec3f,range:f32)->f32{
 let hit=depth(uv+delta);
 let v=normalize(r+spread)*hit-p;
 let l2=dot(v,v)+.000001;
 let t=clamp(1.-l2/(range*range),0.,1.);
 return max(0.,dot(v,n)*inverseSqrt(l2)-.048)*t;
}
fn nearVisibility(uv:vec2f,r:vec3f,d:f32,n:vec3f,extent:f32,eyeCos:f32)->f32{
 let resolution=vec2f(textureDimensions(depth));
 let physical=max(.00047,extent*d/(length(r)*resolution.y));
 let span=min(1.51,.471+d*.0234);
 // A wall can block at most one side of each angular slice. Integrate
 // the nearer and farther horizons together. The wider search discovers
 // the gradual penumbra beyond the joint, including in close-ups.
 let masonry=(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.)&&!zombieNight();
 let stride=clamp(span/(physical*select(2.3,1.96,masonry)),3.1,select(27.,43.,masonry));
 let tight=1.321+select(.0963,.052,masonry)*stride;
 let shallow=max(physical*4.63,span*select(.423,.5,masonry));
 let oblique=.544+.704*eyeCos;
 let ray=normalize(r)*d;
 var cover=0.;
 let phase=(cityFxHash(floor(uv*resolution))-.5)*select(.31,.21,masonry)+.118;
 // Use the lens jitter to rotate two perpendicular pairs through the
 // history. The first moving view still gets both axes in one frame.
 let turn=select(0.,.78539816,rayShift[0].x<0.);
 // One sine/cosine pair. Advance the sample axis by 90 degrees.
 var dir=vec2f(cos(phase+turn),sin(phase+turn));
 for(var j=0;j<2;j++){
  // Depth is a nearest-texel fetch. Use the ray of the actual sample
  // on both sides of the pair, including when resolution changes.
  let nearTap=round(dir*tight);
  let farTap=round(dir*stride);
  let deltaA=nearTap/resolution;let deltaB=farTap/resolution;
  let pathA=(mainCamera.right*nearTap.x-mainCamera.up*nearTap.y)*(extent/resolution.y);
  let pathB=(mainCamera.right*farTap.x-mainCamera.up*farTap.y)*(extent/resolution.y);
  let perpendicular=vec2f(-dir.y,dir.x);
  dir=perpendicular;
  for(var i=0;i<2;i++){
   let sign=1.-f32(i)*2.;
   let a=horizonDepth(uv,deltaA*sign,ray,r,n,pathA*sign,shallow);
   let b=horizonDepth(uv,deltaB*sign,ray,r,n,pathB*sign,span);
   let peak=max(a,b);let low=min(a,b);
   if(masonry){
    // A more distant point behind the first hit cannot shadow the
    // same incident directions again. Keep the facing correction
    // bounded as the wall turns away from the eye. Two fully
    // blocked half-slices leave 0.55^1.39 of the light after resolve.
    let h=peak*oblique;
    cover+=min(.15,(.55*h+.016*low)/(1.+2.24*h));
   }else{cover+=.7*peak+.3*low;}
  }
 }
 return 1.-min(.74,cover*select(.4875,1.5,masonry));
}
// Accumulate the contact term with the surface itself. Sampling the
// fresh depth a second time at display would make sills sparkle.
// The centre of this exact depth sample must be on an upward-facing
// surface at the supporting slab's height. A hole has no such pixels.
fn soleVisibility(p:vec3f,n:f32)->f32{
 let k=vec2u(vec2i(floor(p.xz*2.)))&vec2u(31u);
 let column=u32(rayShift[4u+(k.x>>2u)][k.x&3u]);
 let row=u32(rayShift[12u+(k.y>>2u)][k.y&3u]);
 var boots=column&row&1048575u;
 var cover=0.;
 while(boots!=0u){
  let i=20u+firstTrailingBit(boots)*2u;
  boots&=boots-1u;
  let c=rayShift[i];let v=p-c.xyz;
  if(abs(v.y)>.024||dot(v.xz,v.xz)>.234) {continue;}
  let a=rayShift[i+1u];
  let q=vec2f(dot(v.xz,a.xy)*5.67,dot(v.xz,vec2f(-a.y,a.x))*a.z);
  let r=dot(q,q);
  let profile=max(vec2f(0.),1.-r*vec2f(1.,.34));
  let weight=c.w*(1.-smoothstep(.008,.024,abs(v.y)));
  cover=max(cover,dot(profile*profile,vec2f(.40,.188))*weight);
 }
 return 1.-cover*smoothstep(.84,.97,n);
}
fn contactExposure(uv:vec2f,d:f32)->vec2f{
 let screen=vec2f(uv.x*2.-1.,1.-uv.y*2.);
 let aspect=mainCamera.resolution.x/mainCamera.resolution.y;
 let extent=2.*tan(mainCamera.fov*.5);
 let r=mainCamera.forward+(mainCamera.up*screen.y+mainCamera.right*screen.x*aspect)*extent*.5;
 let ray=normalize(r);
 let viewPoint=ray*min(1000.,d);
 // Two output pixels can share a depth sample during a scale change.
 // Only that pair needs another neighbour to recover its tangent.
 var dx=dpdx(viewPoint);var dy=dpdy(viewPoint);
 let texel=1./vec2f(textureDimensions(depth));
 let angular=extent*texel.y;
 if(dot(dx,dx)<1.e-14){
  dx=normalize(r+mainCamera.right*angular)*depth(uv+vec2f(texel.x,0.))-viewPoint;
 }
 if(dot(dy,dy)<1.e-14){
  dy=normalize(r-mainCamera.up*angular)*depth(uv+vec2f(0.,texel.y))-viewPoint;
 }
 let basis=cross(dx,dy);
 let unit=basis*inverseSqrt(max(.000000000000001,dot(basis,basis)));
 let n=select(unit,-unit,dot(ray,unit)>0.);
 // The screen footprint determines whether a joint can still be
 // resolved. A long lens can see a sill or a column from across the bay.
 let footprint=extent*d/(length(r)*mainCamera.resolution.y);
 if(d>.156&&d<490.&&footprint<.161){
  let visible=mix(nearVisibility(uv,r,d,n,extent,max(0.,-dot(ray,n))),1.,smoothstep(.096,.161,footprint));
  if(d>rayShift[3].z&&d<rayShift[3].w&&n.y>.84){
   let sole=soleVisibility(mainCamera.at+viewPoint,n.y);
   // Keep the strongest of the two estimates. Don't stack shadows.
   return vec2f(min(visible,sole),max(0.,visible-sole));
  }
  return vec2f(visible,0.);
 }
 return vec2f(1.,0.);
}
// Water absorbs red light first. Limit the path through it by the
// actual depth of the object in view and the distance to the air.
fn drowned(view:vec3f,ray:vec3f,meters:f32,below:f32)->vec3f{
 let path=min(min(32.,meters),below/max(.008,ray.y));
 let tr=exp(-vec3f(.357,.142,.097)*path);
 let p=camera.at+ray*min(18.,meters);
 let q=p.xz-p.y*vec2f(.42,.25);
 let t=camera.time;
 let a=sin(dot(q,vec2f(2.4,3.5))-t*1.83+sin(q.y*5.4+t));
 let b=sin(dot(q,vec2f(-4.3,2.8))+t*1.29+a*1.24);
 let net=1.-smoothstep(.018,.38,abs(a+.57*b));
 let cone=smoothstep(.628,.716,ray.y+.016*a);
 let sun=pow(max(0.,dot(ray,cityFxSun.xyz)),19.);
 let light=(1.-.92*nightfall())*exp(-below*.217);
 let distanceFade=1.-smoothstep(2.,11.,meters);
 let lit=view*(1.+.55*net*light*distanceFade);
 let scatter=vec3f(.024,.301,.335)*(.19+light*(.74+.72*max(0.,ray.y)+1.25*sun));
 let pool=mix(scatter,lit,tr);
 let roof=below<meters*ray.y+.19;
 // Looking up, refraction exposes a window of bright sky. The rest
 // of the ceiling returns the darker colour of the water below.
 let through=mix(pool*vec3f(.59,.8,.81),pool+light*vec3f(.13,.245,.23),cone);
 return mix(view,select(pool,through,roof),smoothstep(0.,.14,below));
}
fn wetGlass(view:vec3f,uv:vec2f,aspect:f32,wet:f32)->vec3f{
 let t=1.-wet;
 let pane=vec2f(uv.x*aspect,uv.y)*11.;
 let grid=vec2f(pane.x,pane.y-2.45*t*t);
 let tile=floor(grid);
 let seed=cityFxHash(tile);
 if(seed<.68){return view;}
 let phase=fract(seed*47.16);
 let p=(fract(grid)-vec2f(.34+.32*phase,.35+.3*fract(seed*71.)))*vec2f(1.,.83-.26*t);
 let size=(.04+.121*phase*phase)*sqrt(wet);
 let d=dot(p,p)/(size*size+.00001);
 if(d>1.14){return view;}
 let rim=smoothstep(.28,.97,d);
 let q=clamp(uv-p*(.014+.085*rim),vec2f(.001),vec2f(.999));
 let bend=tonemap(scene(q).rgb*eyeOpen_());
 let gleam=smoothstep(.46,.73,d)*(1.-smoothstep(.76,1.12,d))*max(0.,-p.y-p.x*.43)/size;
 return mix(view,bend*(1.-.24*rim)+vec3f(.24,.31,.33)*gleam,wet*(1.-smoothstep(.88,1.14,d)));
}
// The film buffer stores square-root radiance. Measure detail there so
// a polished balustrade cannot drive the shadow beside it below black.
// Four diagonal samples serve both local contrast and specular isolation.
fn odPrint(uv:vec2f,iris:f32,bloomLight:vec3f)->vec3f{
 let h=vec2f(1.31)/vec2f(textureDimensions(developed));
 let v=developedAt(uv);
 let pull=obLensPulse();
 if(pull>.005&&depth(uv)>.3){
  let light=obNearFocus(uv,v,pull)*iris;
  return odFilmStock(filmThroughDust(light,bloomLight,dustBefore(uv),iris),0.);
 }
 let a=developedAt(uv-h);
 let b=developedAt(uv+vec2f(h.x,-h.y));
 let c=developedAt(uv+vec2f(-h.x,h.y));
 let d=developedAt(uv+h);
 let Y=vec3f(.221,.693,.086);
 let q=vec4f(dot(a,Y),dot(b,Y),dot(c,Y),dot(d,Y));
 let centre=dot(v,Y);
 let low=min(min(q.x,q.y),min(q.z,q.w));
 let high=max(max(q.x,q.y),max(q.z,q.w));
 let residual=centre-dot(q,vec4f(.25));
 let spread=(high-low)/max(.107,high+.047);
 let sharpness=.875*(1.-smoothstep(.134,.574,spread));
 let threshold=.007+centre*.074;
 let scale=1.+clamp(residual*sharpness,-threshold,.98*threshold)/max(.047,centre);
 let spec=smoothstep(.018,.285,residual/(centre+.088));
 let glint=spec*(1.-.86*smoothstep(.19,.75,spread));
 // At a silhouette soften only along its tangent. A slim isolated
 // reflection has no stable tangent and keeps its full response.
 var focused=v*scale;
 if(spread>.51){
  let axis=vec2f((q.z+q.w)-(q.x+q.y),(q.x+q.z)-(q.y+q.w));
  let power=dot(axis,axis);
  let span=h*axis*inverseSqrt(.00001+power)*.625;
  let along=(developedAt(uv-span)+developedAt(uv+span))*.5;
  let trust=smoothstep(.23,2.44,power/((high-low)*(high-low)+.0001));
  focused=mix(focused,along,.43*trust*smoothstep(.51,.85,spread));
 }
 let energy=focused*focused*iris;
 let photo=filmThroughDust(energy,bloomLight,dustBefore(uv),iris);
 return odFilmStock(photo,glint);
}
// A single continuous exposure curve for Ocean Drive. Floor, walls,
// sky and reflections use the same negative. Meter in scene light,
// before the shoulder, to keep the difference between white stucco
// and a much brighter reflection in its window. The limits of the
// response are exactly zero and one, with no upper clipping point.
fn miamiFilm(sceneLight:vec3f,bloomLight:vec3f,dust:vec4f,iris:f32,day:f32,falloff:f32,surfaceDay:f32)->vec3f{
 let visible=1.-dust.w;
 let energy=max(vec3f(0.),sceneLight*visible+dust.rgb*iris);
 let y=dot(energy,vec3f(.2126,.7152,.0722));
 // Use one luminance shoulder for daylight and colour convergence.
 // Begin at the same exposure as the clouds, but give bright stucco,
 // reflected sun and white water more of the last display stop.
 let t=clamp((y-.83)*(.381679389+.53*surfaceDay),0.,1.);
 let shoulder=t*t*(3.-2.*t);
 // Cool sky in the shadows, warm sun on the facade. Let the
 // neutral axis meet daylight again near the top of the curve.
 let mid=day*(1.-shoulder);
 let shade=mid*(1.-smoothstep(.028,.294,y));
 let emulsion=mix(energy,vec3f(y),.023+.092*mid+.235*shoulder);
 let white=vec3f(.996,1.002,1.003)+vec3f(.061,.012,-.034)*day
          +vec3f(.14,.001,-.156)*coastGold()+vec3f(-.142,.015,.197)*shade;
 let v=emulsion*white*falloff;
 // Even at full sun the denominator's slope stays above the
 // numerator's. A bright reflection tends to white without clipping.
 let dusk=1.-day;
 let slope=.285+.022*dusk-.159*surfaceDay*shoulder;
 var print=v*(v+(.027+.019*dusk))/(v*(v+slope)+(.146-.020*dusk));
 // Dark recesses retain soft reflected light. Keep silhouettes and
 // the bright crest of a breaker fixed while separating the midtones.
 print+=day*print*(1.-print)*(.145-.306*shade);
 // Bloom is already in display light. Leave the geometry and dust
 // behind it visible, including the edge of a white backlit cloud.
 let glow=clamp(bloomLight,vec3f(0.),vec3f(1.))*visible;
 print+=(1.-print)*glow;
 if(nightfall()>.65){
  let level=dot(print,vec3f(.2126,.7152,.0722));
  let shadow=.005/(.005+level);
  let gain=smoothstep(.65,1.,nightfall())*(1.-smoothstep(.014,.04,level));
  print*=1.+2.6*gain*shadow*shadow;
 }
 return print;
}
fn obSceneBeforeJet(c:vec3f,uv:vec2f)->vec3f{
 let iris=eyeOpen_();
 let instant=max(vec3f(0.),scene(uv).rgb)*iris;
 let bloomLight=c-tonemap(instant);
 // The ship has a separate sun and its own occlusion field. Do not
 // march a second ray through the dormant city's shadow texture.
 let ship=rayShift[2];
 if(ship.w>.5){
  let view=odPrint(uv,iris,bloomLight)*cityStreet();
  if(ship.w<=1.){return view;}
  let ndc=vec2f(2.*uv.x-1.,1.-2.*uv.y);
  let ratio=camera.resolution.x/camera.resolution.y;
  let viewRay=camera.forward+(camera.up*ndc.y+camera.right*ndc.x*ratio)*tan(camera.fov*.5);
  return drowned(view,odWorldDir(normalize(viewRay),ship.xyz),depth(uv),ship.w-1.);
 }
 let d=depth(uv);
 let screen=vec2f(uv.x*2.-1.,1.-uv.y*2.);
 let aspect=camera.resolution.x/camera.resolution.y;
 let extent=2.*tan(camera.fov*.5);
 let miami=cityFxPaint[196].x==102.;
 let town=(cityFxPaint[196].x==2.||cityFxPaint[196].x==101.||miami)&&!zombieNight();
 let day=select(0.,clamp(1.5-2.*nightfall(),0.,1.),(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.)&&!zombieNight());
 let pitch=d*(extent/camera.resolution.y);
 // Under load, take the street light straight from this eye's scene.
 // Keep the colour grade, smoke, hot weapon flashes and waterline.
 let direct=rayShift[0].w< -1.5;
 var radiance=instant;
 if(!direct){radiance=resolveFilm(uv,day,pitch,miami)*iris;}
 let r=camera.forward+(camera.up*screen.y+camera.right*screen.x*aspect)*extent*.5;
 let ray=normalize(r);
 var beam=cityFxSun.xyz;
 if(zombieNight()){
  beam=obKeyLight();
 }
 let facing=max(0.,dot(ray,beam));
 let cosine2=facing*facing;
 let cosine4=cosine2*cosine2;
 let sunward=cosine4*cosine4;
 // Street exposure pushes a bright cloud bank onto the flat end of the
 // film curve. Meter the sky before tonemapping, leaving the buildings,
 // lamps and bloom at street exposure. Fade in beyond the distant skyline.
 var surfaceDay=day;
 if(town&&day>0.&&d>530.){
  let sky=day*smoothstep(530.,850.,d);
  surfaceDay-=sky;
  let glare=mix(.34*sunward,.58,smoothstep(.3,1.,cloudCover()));
  let luminance=dot(radiance,vec3f(.2126,.7152,.0722));
  radiance*=1.-sky*glare*max(0.,1.-.2/max(.2,luminance));
 }
 let dust=dustBefore(uv);
 let radius=dot(screen,screen);
 let vignette=1.-radius*(.053+.021*radius);
 var photo=vec3f(0.);
 if(miami){photo=miamiFilm(radiance,bloomLight,dust,iris,day,vignette,surfaceDay);}
 else{photo=filmThroughDust(radiance,bloomLight,dust,iris);}
 if(!direct&&sunward>.035&&d>1.){
  let jitter=cityFxHash(floor(uv*camera.resolution));
  let span=min(d,48.);
  var scatter=0.;
  // Both sun maps are orthographic, so the ray in shadow space is
  // straight with a constant step. Project just its two ends. All eight
  // depth comparisons still see both moving and standing geometry.
  let a=project(camera.at,cityFxDepth_camera);
  let b=project(camera.at+ray*span,cityFxDepth_camera);
  let step=(b-a)*.125;
  let first=a+step*jitter-vec3f(0.,0.,.0004);
  for(var j=0;j<8;j++){
   scatter+=sunTap(first+f32(j)*step);
  }
  // Warm light scattered through the first block. A cloudier sky
  // cuts the direct beam as well as the light reaching the masonry.
  let beamPower=.718-.592*cloudCover();
  var shafts=mix(vec3f(1.,.583,.304)*beamPower,vec3f(.082,.14,.24),nightfall());
  if(zombieNight()){
   shafts=vec3f(.922,.384,.13)*(1.-smoothstep(.619,.768,nightfall()))+
    vec3f(.061,.10,.173)*smoothstep(.786,1.,nightfall());
  }
  // The shaft is already in display light. Leave its energy on a
  // bright cloud in the shoulder of the film, just as for the disk.
  // This keeps detail on the sun-facing side of a roof and a sign.
  let veil=shafts*scatter*sunward*span*.00049;
  let light=dot(photo,vec3f(.2126,.7152,.0722));
  let kept=1.-day*(.18+.81*smoothstep(.072,.887,light));
  photo+=veil*(kept*(1.-dust.w));
 }
 if(miami){
  if(ship.w<0.){return drowned(photo,ray,d,-ship.w)*cityStreet();}
  return photo*cityStreet();
 }
 // Preserve neutral whites. The darkest parts of the frame carry
 // a little more of the sky and a sunward veil stays warm.
 let level=dot(photo,vec3f(.2126,.7152,.0722));
 // With a day exposure the channels carry little independent colour
 // close to black. Keep their luminance, then recover colour as the
 // signal grows. Give middle reflectances room without opening the
 // shutter on white masonry, clouds or the sun.
 var daylight=vec3f(0.);
 if(day>0.){
  let sensor=max(0.,level);
  let signal=sensor/(sensor+.042);
  let floorMix=1.-signal;
  let mid=1.-smoothstep(.146,.493,level);
  let dark=floorMix*floorMix;
  // Resolve the top stop in one place. A second shoulder here
  // turned a hot reflection and pale stone the same shade of grey.
  let emulsion=.796+signal*(.265+.377*mid);
  // Return the lost fill as exposure of the material itself. Keep
  // the black point at zero and preserve the bright end of the curve.
  let scale=emulsion*(1.-dark*(.262+.384*signal));
  // Open shade gets blue light from the sky and warm light from
  // nearby masonry. In the last stop it is the imbalance between
  // those sources, rather than the paint, that shows through.
  // Taper the correction off before the middle greys. A lit wall,
  // badge or lamp retains its own colour. Keep the neutral axis fixed.
  let chroma=photo-vec3f(level);
  let toe=1.-smoothstep(.008,.049,sensor);
  let daylightBlue=clamp((photo.b-photo.r)*1.85/(sensor+.004),0.,1.);
  let paper=(1.-.97*dark)*(1.-.83*toe*daylightBlue);
  let dye=1.+.109*smoothstep(.018,.084,sensor)*(1.-smoothstep(.29,.6,sensor));
  let exposed=(vec3f(level)+chroma*(paper*dye))*scale;
  let blue=max(0.,exposed.b-max(exposed.r,exposed.g))*(.91*floorMix);
  // Adapt to the warm sun falling on a neutral wall. Shaded blues
  // and strongly coloured paint retain their own chromaticity.
  let lit=exposed+vec3f(.0722,.0722,-.9278)*blue;
  let warm=clamp(lit.r-lit.b,0.,.43*max(0.,sensor));
  let neutral=1.-smoothstep(.22,.61,abs(lit.r-lit.b)/(max(0.,level)+.008));
  let balanced=lit+vec3f(-.213,.028,.35)*(warm*neutral);
  // Lift middle reflectances with a common exposure so paint
  // keeps its hue. Leave deep creases and bright glints alone.
  let room=max(0.,1.-max(balanced.r,max(balanced.g,balanced.b)));
  let lift=smoothstep(.009,.066,sensor)*(1.-smoothstep(.134,.362,sensor));
  let recovery=.484+.417*lift;
  daylight=balanced*(1.+recovery*room);
  // Reserve the last part of the shoulder for light sources. The same
  // factor on all three channels keeps pale paint and sunlit cloud
  // boundaries from acquiring a yellow fringe at the display limit.
  let peak=max(daylight.r,max(daylight.g,daylight.b));
  let excess=max(0.,peak-.957);
  daylight*=1.-excess*excess/max(.0001,peak*(.043+excess));
  if(day==1.){
   let view=max(daylight*vignette,vec3f(0.));
   return view*cityStreet();
  }
 }
 let toe=1.-smoothstep(.026,.211,level);
 let paper=smoothstep(.247,.737,level)*(1.-smoothstep(.7,.986,level));
 let chroma=photo-vec3f(level);
 // Printer lights roll off near black and white. The low end is
 // cooler in open shade, with more separation in the middle stops.
 // In daylight the sky and the direct light have already set the
 // colour of the shade and highlights. Reduce the extra colour cast
 // in the print and the chroma response under very low exposure.
 let bias=1.-.72*day;
 let neutral=vec3f(1.)+vec3f(-.038,.004,.016)*(toe*bias)+vec3f(.044,.012,-.029)*(paper*bias);
 let stock=photo*neutral*(1.-(.125+.07*day)*toe*(1.-.78*nightfall())+.023*paper);
 if(cityFxPaint[196].x==4.){
  // Keep sunlit stucco warm and let the open sky edge into shade.
  let mid=smoothstep(.044,.59,level);
  let dye=mix(vec3f(.871,.968,1.041),vec3f(1.082,1.023,.938),mid);
  let slope=.89+.193*smoothstep(.094,.56,level);
  // Pale reflected skylight separates distant slopes without washing
  // the black point out of the quay or tinting the sky itself.
  let air=smoothstep(55.,390.,d)*(1.-smoothstep(530.,850.,d));
  let pigment=stock+chroma*(.048-.082*air);
  let bay=mix(pigment*dye*slope,vec3f(.44,.59,.73),.104*air);
  let view=max(mix(bay,stock+.03*chroma,nightfall())*vignette,vec3f(0.));
  let water=cityFxWeather[4].w;
  if(water>0.){return drowned(view,ray,d,water);}
  if(water<-.001){return wetGlass(view,uv,aspect,-water);}
  return view;
 }
 let saturation=(.031-.06*day)-(.076+.115*day)*toe;
 var print=stock+saturation*chroma;
 if(day>0.){print=mix(print,daylight,day);}
 // Preserve separation in dark paint at night without opening the iris
 // on lamps or lifting true black. Scale all three channels together.
 if(town&&nightfall()>.65&&level<.04){
  let shadow=.005/(.005+max(0.,level));
  let gain=smoothstep(.65,1.,nightfall())*(1.-smoothstep(.014,.04,level));
  print*=1.+2.6*gain*shadow*shadow;
 }
 let view=max(print*vignette,vec3f(0.));
 return view*cityStreet();
}

// Last Ride Out composites the jet after the world is developed. Screen
// coordinates come from the moving, weapon-specific gas card. Read depth
// only inside those bounds, so the hand and sight occlude the real plume.
fn obJetGrain(p:vec2f)->f32{
 var q=fract(p.xyx*vec3f(.1031,.1030,.0973));q+=vec3f(dot(q,q.yzx+33.33));
 return fract((q.x+q.y)*q.z);
}
fn obJetField(p:vec2f)->f32{
 let a=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(obJetGrain(a),obJetGrain(a+vec2f(1.,0.)),f.x),mix(obJetGrain(a+vec2f(0.,1.)),obJetGrain(a+1.),f.x),f.y);
}
// finish.js uses five enamel palettes, plus the plain uncoated layer.
fn obJetPalette(tier:f32)->vec3f{
 if(tier<.5){return vec3f(1.,.62,.344);}
 if(tier<1.5){return vec3f(.64,.235,1.19);}
 if(tier<2.5){return vec3f(.055,1.17,1.72);}
 if(tier<3.5){return vec3f(1.95,.14,.048);}
 if(tier<4.5){return vec3f(.39,1.63,.095);}
 return vec3f(2.1,1.32,.26);
}

// Expand the original 234 mm receiver and 474 mm muzzle planes using
// their actual independent positions. Only the receiver lights the hand.
fn obCometResolve(base:vec3f,uv:vec2f,card:vec4f)->vec3f{
 let size=vec2f(textureDimensions(developed));
 let shape=vec2f(size.x/size.y,-1.);
 let c=(uv-obJetCentre())*shape*card.x;
 let p=(uv-card.zw)*shape*card.y;
 let cc=dot(c,c);let rr=dot(p,p);
 if(min(cc,rr)>=1.){return base;}
 let shot=obJetPaint();
 let rgba=u32(shot.z);
 let tint=vec3f(vec3u(rgba,rgba>>8u,rgba>>16u)&vec3u(255u))/255.;
 var colour=base;
 if(cc<.95){
  let power=max(0.,-obLensPulse());
  colour+=tint*.39*power*exp(-cc*6.)*(1.-smoothstep(.42,.95,cc));
 }
 if(rr>=.951||depth(uv)<.30){return colour;}
 let age=shot.x;
 let a=atan2(p.y,p.x)+shot.y+age*14.;
 let r=sqrt(rr);
 let beam=.5+.5*cos(7.*a+sin(11.*a));
 let hot=exp(-rr*75.);
 let rays=pow(beam,9.)*exp(-r*4.);
 let rim=exp(-110.*abs(r-.11-age*3.7));
 let fade=(1.-smoothstep(.018,.118,age))*(1.-smoothstep(.56,.975,r));
 let power=fade*(hot+2.*rays+.7*rim+.67*exp(-r*4.8));
 return colour+min(vec3f(1.),tint+hot)*min(power,1.);
}

fn obJetResolve(base:vec3f,uv:vec2f)->vec3f{
 let card=obJetWindow();
 if(card.x==0.){return base;}
 if(card.x<0.){return obCometResolve(base,uv,card);}
 let p=(uv-obJetCentre())*card.xy;
 if(max(abs(p.x),abs(p.y))>1.||depth(uv)<.30){return base;}
 let tuning=obJetPaint();
 let age=card.z;let variant=tuning.x;
 let hot=max(1.-smoothstep(.016,.059,card.w),smoothstep(.17,.91,tuning.z));
 let v=vec2f(p.x+.093*p.y+.035,p.y-.028)*vec2f(.89,1.1);
 let radius=length(v);if(radius>.83){return base;}
 let flow=v*5.6+vec2f(variant*4.7,-age*9.);
 let n=obJetField(flow)*.56+obJetField(flow*2.9)*.29+obJetField(flow*8.1)*.15;
 let angle=atan2(v.y,v.x)+variant+.36*(n-.5);
 let jet=.5+.5*cos(5.*angle+.86*sin(3.*angle+variant));
 let rib=pow(jet,4.);let filament=pow(rib,4.);
 let extent=.65+.35*smoothstep(0.,.022,age);
 let edge=(.17+.145*rib+.30*filament+.29*(n-.43))*extent;
 let gas=(1.-smoothstep(edge-.111,edge+.079,radius))*(.65+.35*n)*(1.-smoothstep(.19,.76,radius));
 let core=1.-smoothstep(.053,.181,radius/extent-.084*(n-.44)-.091*rib);
 let flare=exp(-radius*5.1)*(.61+rib*1.49)+filament*(1.-smoothstep(.19,.65,radius))*.46;
 let ember=mix(vec3f(1.,.186,.029),vec3f(1.,.588,.127),n);
 let amber=select(ember,obJetPalette(tuning.y),tuning.y>.5);
 let fire=mix(amber,vec3f(1.3,1.15,.94),core+.29*filament*(1.-core));
 let opacity=max(core,gas)*hot;
 let smoke=smoothstep(.27,.77,n)*(1.-smoothstep(.065,.69,radius))*.29*(1.-smoothstep(.037,.245,age));
 let light=fire*opacity*opacity+amber*flare*flare*hot*hot;
 let alpha=smoke+(1.-smoke)*opacity;
 let flame=light*vec3f(1.18,1.07,.98)+vec3f(.49,.453,.407)*smoke*smoke;
 return base*(1.-alpha*.90)+flame;
}

// Last Ride Out blocks.js. The wound layer is composited in display sRGB.
fn bwRimStop(rgb:vec3f,alpha:f32)->vec4f{
 return vec4f(rgb*(alpha/65025.),alpha/255.);
}
fn bwRimLayer(bg:vec3f,uv:vec2f,size:vec2f,ink:f32)->vec3f{
 let radius=length(uv-.5)*1.41421356;
 let a=bwRimStop(vec3f(108.,21.,9.),25.);
 let b=bwRimStop(vec3f(174.,33.,15.),166.);
 let c=bwRimStop(vec3f(78.,12.,9.),255.);
 var rim=mix(vec4f(0.),a,clamp((radius-.43)/.12,0.,1.));
 rim=mix(rim,b,clamp((radius-.55)/.26,0.,1.));
 rim=mix(rim,c,clamp((radius-.81)/.18,0.,1.));
 let x=min(uv,1.-uv)*size/(size.y*.045);
 // Each component rounds to 1 by 10. Skip the saturated tail so a
 // GPU exponential cannot overflow and black out the center on a hit.
 let s=.79788456*(x+.044715*x*x*x);
 var fraction=vec2f(1.);
 if(s.x<10.){fraction.x=.5+.5*tanh(s.x);}
 if(s.y<10.){fraction.y=.5+.5*tanh(s.y);}
 let mask=round(255.*(1.-fraction.x*fraction.y))*(.6/255.);
 // The source gradient quantizes premultiplied RGB on an ordered
 // eight-pixel grid. Opacity and the shadow mask round separately.
 let pixel=vec2u(floor(uv*mainCamera.resolution));
 let spread=(pixel&vec2u(1u))*16u+(pixel&vec2u(2u))*2u+(pixel&vec2u(4u))/4u;
 let dither=(f32(spread.x+2u*spread.y)-31.5)/64.;
 let coverage=round(rim.a*255.);
 let bytes=vec4f(min(vec3f(coverage),round(rim.rgb*255.+dither)),coverage);
 let layer=round(bytes*(1.-mask)+vec4f(97.,12.,6.,255.)*mask);
 let alpha=round(layer.a*ink);
 if(alpha==0.){return bg;}
 let front=round(layer.rgb*ink);
 return (front+round(round(bg*255.)*((255.-alpha)/255.)))/255.;
}

fn post(c:vec3f,uv:vec2f)->vec3f{
 let scene=obJetResolve(obSceneBeforeJet(c,uv),uv);
 let wash=obHurtWash();
 if(!isMainCamera||wash<=0.||!zombieNight()){return scene;}
 // Preserve the transparent centre in linear light, including very bright flares.
 let delta=uv-.5;
 if(dot(delta,delta)<.09&&camera.resolution.x>=camera.resolution.y*.75){return scene;}
 let linear=clamp(scene,vec3f(0.),vec3f(1.));
 let bg=select(1.055*pow(linear,vec3f(1./2.4))-.055,12.92*linear,linear<=vec3f(.0031308));
 let ink=bwRimLayer(bg,uv,mainCamera.resolution,wash);
 return select(pow((ink+.055)/1.055,vec3f(2.4)),ink/12.92,ink<=vec3f(.04045));
}
`;
