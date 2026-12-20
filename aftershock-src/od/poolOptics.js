// A second view of the basin, traced analytically through the acrylic or
// the rippling free surface. Distances and tile spacing are in ship metres.
export const poolOptics = `
fn odLidoTiles(q:vec2f,foot:f32)->vec3f{
 let a=q*21.20;
 let k=floor(a);
 let rnd=fract(k.xyx*vec3f(.1031,.103,.0973));
 let seed=rnd+dot(rnd,rnd.yzx+33.33);
 let fleck=fract((seed.x+seed.y)*seed.z);
 let chip=fract((seed.x+seed.z)*seed.y);
 let f=fract(a)-.5;
 let aa=min(.161,.0138*foot);
 let margin=max(abs(f.x),abs(f.y));
 let seam=smoothstep(.463-aa,.503+aa,margin);
 let bevel=smoothstep(.404-aa,.466+aa,margin)*(1.-seam);
 // The backing shows through the hand-cut glass. A sliver of gold
 // catches on the sloping lip of the brighter tesserae.
 let tile=mix(vec3f(.001,.055,.102),vec3f(.049,.562,.667),fleck*fleck);
 let fire=chip*chip;
 let glaze=tile+vec3f(.003,.145,.168)*fire+vec3f(.033,.114,.137)*bevel*(f.x-f.y);
 let pearl=max(0.,fleck+chip-1.70);
 let detail=mix(glaze,vec3f(.078,.381,.429),.5*seam)+vec3f(4.6,3.8,2.1)*pearl*pearl;
 return mix(detail,vec3f(.021,.244,.329),smoothstep(8.,23.,foot));
}
// Model the folds of the refracted wavefront. The determinant of its
// curvature tensor vanishes on a caustic. A second, finer lobe splits
// the ridge and produces hot cusps where two families of ripples meet.
fn odLidoFold(st:vec2f,t:f32,foot:f32)->vec2f{
 let a=st*vec2f(10.98,12.71);
 let w=sin(a.yx*vec2f(.636,.562)+t*vec2f(.91,-.73)+sin(a*.374-t*.41));
 let low=a+.56*w+.168*sin(a*1.74+w.yx*1.13+t*.81);
 let q=low+.105*sin(low.yx*3.97-.96*t+w*.63);
 let z=sin(q.x*vec4f(.964,.219,.762,-.62)+q.y*vec4f(.267,.995,-.799,-.99)+vec4f(.986,-1.263,.819,-.68)*t);
 let xx=1.+dot(z,vec4f(.98,.046,.46,.211));
 let yy=1.+dot(z,vec4f(.059,.94,.521,.608));
 let xy=dot(z,vec4f(.229,.202,-.472,.364));
 let delta=xx*yy-xy*xy;
 let width=.019+.0049*min(29.,foot);
 let thin=.093*width/(width*width+delta*delta);
 let veil=.0092/(.051+delta*delta);
 let broken=sin(1.74*low.x-1.21*low.y+t*1.31)+sin(.61*low.x+1.92*low.y-t*.96+w.x);
 let lace=.007/(.008+broken*broken);
 let arc=thin*(.66+.42*w.x*w.x+.63*lace)+veil+.178*lace;
 let focus=mix(arc,.071,smoothstep(9.,29.,foot));
 return vec2f(focus,clamp(.45+.195*w.y+.18*z.z-.17*delta,.0,1.));
}
// The slides, bar and shade masts are on different sides of the basin.
// Project the reflection onto each facade only inside its angular span.
fn odLidoReflections(p:vec3f,ray:vec3f,sky:vec3f,blur:f32)->vec3f{
 var image=sky;
 if(ray.y<0.){return image;}
 if(ray.z>.25&&ray.y<.40){
  let at=p.xy+ray.xy*((29.6-p.z)/ray.z);
  let col=abs(at.x-vec3f(-5.785,6.67,8.11));
  let span=min(col.x,min(col.y,col.z));
  let foot=1.-smoothstep(49.28,50.13,at.y);
  let ring=1.-smoothstep(.044,.17+blur,abs(at.y-47.15));
  let post=1.-smoothstep(.32,.48+blur,span);
  let edge=1.-smoothstep(.054,.215+blur,abs(span-.215));
  let shade=vec3f(.13,.223,.274)+vec3f(2.18,1.984,1.71)*edge;
  image=mix(image,shade*(1.-.74*ring),post*foot);
 }
 if(ray.x< -.23&&ray.y<.50){
  let at=p.zy+ray.zy*((-13.27-p.x)/ray.x);
  let span=abs(at.x-17.25);
  if(span<6.67&&at.y<49.9){
   // The stepped band of ivory, brass and walnut reflects in narrow
   // strips, with the globes farther back under the shaded overhang.
   let wing=max(0.,span-3.6);
   let y=at.y-.088*wing*wing;
   let back=(1.-smoothstep(5.23,6.25+blur,span))*(1.-smoothstep(48.38,48.63+blur,y));
   let post=1.-smoothstep(.067,.17+blur,abs(span-3.56));
   let trim=1.-smoothstep(.084,.24+blur,abs(y-48.11));
   let counter=1.-smoothstep(.051,.14+blur,abs(y-45.86));
   let lamp=p.zy+ray.zy*((-14.69-p.x)/ray.x);
   let bulb=abs(fract((lamp.x-17.25)*.457+.5)-.5)*2.19;
   let dist2=dot(vec2f(bulb,lamp.y-47.13),vec2f(bulb,lamp.y-47.13));
   let amber=(1.-smoothstep(4.21,5.03,abs(lamp.x-17.25)))*.125/(.037+dist2+blur*.091);
   let wood=mix(vec3f(.132,.042,.016),vec3f(.011,.266,.235),1.-smoothstep(45.53,45.82,y));
   let bar=wood+vec3f(2.05,.79,.137)*amber+vec3f(2.72,2.16,1.68)*(trim+post)+vec3f(2.,1.31,.52)*counter;
   image=mix(image,bar,back);
  }
  // These tapering poles are forward of the bar. A ray sees a thin
  // bright strip on one side and a blue occluded edge on the other.
  let z=p.z+ray.z*((vec2f(-13.95,-12.06)-p.x)/ray.x)-vec2f(7.12,20.74);
  let axis=select(z.x,z.y,abs(z.y)<abs(z.x));
  let mast=1.-smoothstep(.074,.156+blur,abs(axis));
  image=mix(image,mix(vec3f(2.81,2.78,2.53),vec3f(.314,.535,.65),smoothstep(-.06,.08,axis)),mast);
 }
 return image;
}
// Tiny air pockets collect on the acrylic and join narrow rising
// streams. The chamber coordinate follows the curved face, so a stream
// keeps its place as the observer walks around a corner.
fn odLidoWetFace(along:f32,y:f32,t:f32,line:f32,rangeM:f32,colour:vec3f)->vec3f{
 if(rangeM>13.){return colour;}
 let under=max(.0,line-y);
 let aa=.001+.00076*rangeM;
 let near=1.-smoothstep(5.,13.,rangeM);
 let curl=1.-smoothstep(.001,.006+aa,abs(under-.018));
 let toe=1.-smoothstep(.002,.012+aa,abs(under-.028));
 let edge=colour*(1.-.28*toe*near)+vec3f(.36,.78,.72)*curl*near;
 if(rangeM>10.||under<.012){return edge;}
 let stream=along*4.53;
 let lane=floor(stream);
 let seed=fract((lane+.31)*.75487767);
 let drift=fract(stream)-(.277+.446*fract(seed*13.68));
 if(abs(drift)>.203||seed<.27){return edge;}
 let height=y*11.1-t*(.34+.97*seed);
 let index=floor(height);
 let hash=fract(vec3f(index,lane,index+lane)*vec3f(.1031,.103,.0973));
 let f=hash+dot(hash,hash.yzx+33.33);
 let cell=fract((f.xxy+f.yzz)*f.zyx);
 let uv=vec2f((drift-.212*(cell.x-.5))*.22075,(fract(height)-.27-.46*cell.y)*.09009);
 let radius=.0018+.0052*cell.z*cell.z;
 let d=length(uv);
 let body=1.-smoothstep(max(0.,radius-aa),radius+aa,d);
 let b=uv/radius;
 let shine=1.-smoothstep(.11,.85+aa/radius,length(b-vec2f(-.24,.46)));
 let rim=clamp(.68*d/radius-.51*b.y,.0,1.);
 let glint=colour*(.43+.47*rim)+vec3f(.16,.53,.59)*rim+vec3f(1.83,2.09,2.18)*shine;
 let fade=(1.-smoothstep(5.5,10.,rangeM))*smoothstep(.012,.059,under);
 return mix(edge,glint,body*fade*min(1.,radius/aa));
}
// Separated beads gather on the inside of the sheet as the level
// drops. The narrow dark edge and sunlit meniscus resolve only up close.
fn odLidoBeads(p:vec3f,n:vec3f,age:f32,rangeM:f32,colour:vec3f)->vec3f{
 if(age<.16||age>16.||rangeM>11.){return colour;}
 let along=select(p.x,p.z,abs(n.x)>.71);
 let q=vec2f(along*14.,p.y*8.);
 let column=floor(q.x);
 let rate=fract((column+.13)*.6457);
 let slide=.045*age+rate*rate*(1.-exp(-.46*age))*2.05;
 let uv=q+vec2f(.0,slide);
 let k=floor(uv);
 let a=fract(k.xyx*vec3f(.1031,.103,.0973));
 let b=a+dot(a,a.yzx+33.33);
 let hashBead=fract((b.xxy+b.yzz)*b.zyx);
 let centre=mix(vec2f(.21),vec2f(.79),hashBead.xy);
 let local=fract(uv)-centre;
 let off=local*vec2f(1.,1.42);
 let r=.036+.104*hashBead.z*hashBead.z;
 let d=length(off)/r;
 let aa=.105+.067*rangeM;
 let body=1.-smoothstep(1.-aa,1.+aa,d);
 let near=(1.-smoothstep(4.,11.,rangeM))*(1.-smoothstep(6.,16.,age))*smoothstep(.16,.68,age);
 let flash=length(off/r-vec2f(-.29,.41));
 let shine=1.-smoothstep(.06,.44+aa,flash);
 let rim=smoothstep(.58,.89,d)*max(.0,-off.y/r);
 let bead=colour*(.69+.54*rim)+vec3f(1.85,1.94,2.)*shine;
 return mix(colour,bead,body*near*smoothstep(.17,.62,hashBead.z));
}
fn odPool(origin:vec3f,n:vec3f,v:vec3f,t:f32,elapsed:f32,env:vec3f,shade:f32,m:u32)->vec3f{
 var pane=m==1u;
 var p=origin;
 let level=45.25-1.21*(1.-exp(-max(0.,elapsed-.12)*.63));
 // Above the draining waterline, send the eye ray through the
 // newly exposed acrylic to the moving surface behind it. Reuse
 // its actual shading and reflection path for continuity at the gap.
 var line=level;
 if(pane){
  line+=.013*sin(3.27*p.x+2.42*p.z+t*1.63)+.009*sin(5.61*p.z-1.71*p.x-t*2.24);
  if(p.y>line){
   let dryRun=clamp((p.y-level)/max(.0001,v.y),0.,62.);
   let contact=p.xz-v.xz*dryRun;
   let wallQ=abs(contact-vec2f(2.,3.5))-vec2f(7.1,18.6);
   if(v.y<.001||length(max(wallQ,vec2f(.0)))>3.89){
    // A ray that misses the basin passes through the dry, clear sheet.
    // Leave its physical seals and waterline, showing actual scenery
    // beyond the rim rather than projecting a false opaque far wall.
    if(p.y>line+.012&&p.y<45.289){discard;}
    let trim=exp(-114.*abs(p.y-line));
    return env*vec3f(.59,.86,.91)+vec3f(.49,1.03,.98)*trim;
   }
   p=vec3f(contact.x,level,contact.y);
   pane=false;
  }
 }
 let toEye=length(camera.at-p);
 let sunLit=1.-shade*.79;
 let r=p.xz-vec2f(2.,3.5);
 let axis=clamp(r,vec2f(-7.1,-18.6),vec2f(7.1,18.6));
 let radial=(r-axis)/max(.0001,length(r-axis));
 let outN=vec3f(radial.x,0.,radial.y);
 let glassN=select(-outN,outN,dot(outN,v)>0.);
 // Oblique wave families shear one another so a distant reflection
 // breaks up into patches instead of marching in parallel bands.
 let ripple=sin(p.x*vec2f(1.37,-1.79)+p.z*vec2f(.91,1.62)+t*vec2f(.92,-1.28));
 let q=p.xz+.16*ripple+.056*sin(p.zx*4.25+t*.67+ripple);
 let wav=sin(q.x*vec4f(3.07,-4.7,8.9,11.3)+q.y*vec4f(3.51,2.46,6.17,-8.3)+t*vec4f(1.87,2.34,-3.05,3.52));
 let cap=sin(q.y*vec2f(21.,32.)+q.x*vec2f(-23.,13.)+wav.zy*1.89+t*vec2f(-4.61,4.28));
 let footprint=toEye/max(.08,abs(v.y));
 let capillary=1.-smoothstep(7.,72.,footprint);
 let swell=1.-smoothstep(35.,224.,footprint);
 let crossWave=vec2f(.69*wav.x-.81*wav.y,.76*wav.x+.54*wav.y);
 let small=vec2f(.77*wav.z+.83*wav.w,.62*wav.z-.71*wav.w);
 var slope=ripple*.015+crossWave*(.016+.022*swell)+small*(.005+.018*swell)+cap*.014*capillary;
 // The first pressure pulse travels back through the basin. Its origin
 // is the actual shot position and it decays as the free surface drops.
 if(elapsed>.0&&elapsed<6.5&&!pane){
  let source=p.xz-vec2f(13.,clamp(odFrames[45].x,-14.,-7.));
  let radius=max(.007,length(source));
  let lag=radius-4.77*elapsed;
  let decay=(1.-smoothstep(2.4,6.49,elapsed))*exp(-.19*abs(lag))*(1.-smoothstep(.0,1.06,lag));
  let wave=sin(lag*3.74+.48*wav.x)+.53*sin(lag*6.69-.91*elapsed);
  slope+=source*(.17*wave*decay/radius);
 }
 let waveN=normalize(vec3f(slope.x,1.,slope.y));
 // At the grazing limit a microfacet with a negative incident cosine
 // is hidden by its neighbour. Limit the slope to that horizon.
 let faceN=select(-waveN,waveN,v.y>=0.);
 let visibleN=normalize(faceN+v*max(.0,.012-dot(faceN,v)));
 let normal=select(visibleN,glassN,pane);
 let ray=refract(-v,normal,.7502);
 let depthM=max(0.,p.y-42.8);
 let along=clamp(depthM/max(.055,-ray.y),0.,21.);
 let aperture=vec2f(10.94,22.44)-sign(ray.xz)*r;
 let exits=aperture/max(abs(ray.xz),vec2f(.0001));
 let run=max(.015,min(along,min(exits.x,exits.y)));
 let hit=p+ray*run;
 let wallUV=vec2f(select(hit.x,hit.z,exits.x<exits.y),hit.y-42.8);
 let atWall=run+.001<along;
 let uv=select(hit.xz,wallUV,atWall);
 let waterDepth=max(.0,level-hit.y);
 let lensCoord=uv+vec2f(.42,-.25)*waterDepth;
 let tint=odLidoTiles(uv,toEye+run+select(.33*footprint,0.,pane));
 let delta=hit.xz-vec2f(2.,3.5);
 let radius=length(delta);
 var enamel=tint;
 if(!pane&&!atWall&&radius>9.1){
  // Match the porcelain border and its narrow aqua centre course to
  // the geometry seen by a swimmer below the surface.
  let border=abs(max(abs(delta.x)-9.35,abs(delta.y)-18.75));
  let stripe=1.-smoothstep(.012,.053,border);
  let trim=mix(vec3f(.003,.179,.276),vec3f(.006,.58,.68),stripe);
  enamel=mix(enamel,trim,1.-smoothstep(.15,.22,border));
 }
 if(!atWall&&radius<5.32){
  // The compass under the surface repeats the actual gold and navy inlay.
  let theta=atan2(delta.x,-delta.y+.00001)*2.546479;
  let spoke=floor(theta+.5);
  let phase=theta-spoke;
  let axisID=u32(abs(spoke));
  let tip=select(select(4.6,3.77,(axisID&3u)!=0u),2.72,(axisID&1u)!=0u);
  let side=abs(phase)*2.;
  let extent=tip/(1.+side*(tip/1.32-1.));
  let star=1.-smoothstep(extent-.052,extent+.052,radius);
  let gold=vec3f(.65,.54,.29);
  let dark=vec3f(.009,.064,.105);
  let face=select(dark,select(vec3f(.72,.79,.68),gold,(axisID&1u)!=0u),phase>0.);
  enamel=mix(vec3f(.036,.314,.43),face,star);
  enamel=mix(enamel,gold,1.-smoothstep(.425,.49,radius));
  enamel=mix(enamel,dark,1.-smoothstep(.278,.328,radius));
  let rim=select(vec3f(.012,.261,.31),gold,fract(theta*2.)>.5);
  enamel=mix(enamel,rim,smoothstep(4.71,4.82,radius));
  enamel=mix(enamel,dark,smoothstep(5.11,5.18,radius));
 }
 let transmission=exp(-vec3f(.49,.117,.084)*run);
 let scatter=vec3f(.001,.196,.246);
 let clarity=1.-smoothstep(10.,32.,toEye+run);
 var water=mix(scatter,enamel,transmission)*(.43+.57*sunLit);
 if(!pane&&clarity>.002){
  let lens=odLidoFold(lensCoord*.89,t,toEye+run);
  let shine=(.21+.79*capillary)*sunLit*clarity;
  water*=1.+(.47*lens.y-.22)*shine;
  water+=vec3f(.27,1.411,1.027)*lens.x*shine*(.27+.73*exp(-.22*run));
 }
 // Intersect the refracted ray with each ladder's submerged rung plane.
 // The starboard ladder follows the curved glass rather than the deck axis.
 let bent=p.x>2.;
 let legN=select(vec2f(-1.,0.),vec2f(.921061,-.389418),bent);
 let centre=select(vec2f(-8.464,12.75),vec2f(9.1,-15.1)+legN*3.364,bent);
 let incidence=dot(ray.xz,legN);
 let ladderD=dot(centre-p.xz,legN)*sign(incidence)/max(.0001,abs(incidence));
 let ladder=p+ray*ladderD;
 let dz=abs(dot(ladder.xz-centre,vec2f(-legN.y,legN.x)));
 var ladderImage=vec4f(.0);
 if(ladderD>.0&&ladderD<run&&dz<.55&&ladder.y>43.23&&ladder.y<level+.02){
  let band=abs(dz-.48);
  let rung=abs(fract((ladder.y-43.36)/.27+.5)-.5);
  let bar=(1.-smoothstep(.079,.128,rung))*(1.-smoothstep(.475,.49,dz))*(1.-smoothstep(45.,45.03,ladder.y));
  let rails=1.-smoothstep(.038,.05,band);
  let chrome=vec3f(.19,.55,.61)+vec3f(.59,.77,.85)*exp(-130.*abs(band-.026));
  ladderImage=vec4f(chrome,max(rails,bar)*exp(-.18*ladderD));
 }
 let eyeCos=clamp(dot(normal,v),0.,1.);
 let e1=1.-eyeCos;let e2=e1*e1;let fres=e2*e2*e1;
 let mirror=reflect(-v,normal);
 let sun=normalize(vec3f(.58,.77,-.36));
 let warm=vec3f(1.,.89,.70);
 let spec=pow(max(0.,dot(mirror,sun)),245.);
 if(pane){
  // Unroll the full perimeter along the actual radiused corners.
  let alongWall=sign(r.x)*(abs(axis.x)+18.6-axis.y+3.9*atan2(abs(outN.x),outN.z));
  let depth=clamp((line-p.y)*.82,0.,1.);
  // A submerged edge is rendered behind the glass, not painted onto it.
  // Trace across a shallow tiled rebate, then down onto the sunlit trough.
  let tangent=dot(ray.xz,vec2f(radial.y,-radial.x));
  let inc=max(.18,abs(dot(ray,glassN)));
  let shelfRun=clamp((p.y-44.023)/max(.04,-ray.y),0.,5.);
  let backRun=1.14/inc;
  let atSill=min(shelfRun,backRun);
  let behind=alongWall+tangent*atSill;
  let sill=smoothstep(-.04,.04,backRun-shelfRun);
  let proj=vec2f(behind,mix(p.y+ray.y*atSill,44.023+inc*atSill-1.14,sill));
  let glassFoot=toEye/max(.41,eyeCos);
  let airLine=abs(p.y-line);
  let edge=exp(-167.*airLine);
  // The horizontal shelf occupies fewer pixels per metre than the
  // upright wall. Filter both the mosaic and its light at that angle.
  let shelfScale=clamp(inc/max(.18,-ray.y),1.,3.);
  let paneFoot=glassFoot*mix(1.,shelfScale,sill);
  let facet=odLidoTiles(proj,paneFoot);
  let low=1.-smoothstep(.043,.19,p.y-44.046);
  let lateral=smoothstep(.33,.96,eyeCos);
  let sheen=smoothstep(.14,.89,depth);
  let tintWeight=.57+.28*sheen+.068*lateral;
  water=mix(water,facet,tintWeight)*vec3f(.22,.843,.769);
  water*=1.-.16*depth-.19*low;
  let near=1.-smoothstep(8.,24.,toEye);
  if(near>.0){
   // Follow refracted sunlight down and across the rounded acrylic,
   // with wider folds on the ledge than on the upright mosaic.
   let ledge=min(.0,proj.y-44.023);
   let st=vec2f(behind*1.52,proj.y*.91-.30*ledge)+vec2f(-.32,.21)*(level-p.y);
   let light=odLidoFold(st,t,max(8.5,paneFoot));
   let field=.54+.29*sin(behind*1.19+t*.34+.34*ripple.y+sin(p.y*3.1-t*.46))+.17*sin(behind*.72+p.y*1.44+t*.16);
   let strip=smoothstep(.027,.17,depth)*(1.-.28*low);
   let sunPatch=near*sunLit*strip*(.043+1.28*field*field);
   let intensity=light.x*(.74+.98*sill)*sunPatch;
   water*=1.+near*(.56*light.y-.28+.21*field-.16*depth);
   water+=vec3f(.98,4.31,3.55)*(intensity/(1.+.32*intensity));
   water+=vec3f(.003,.037,.021)*strip*near*light.y;
   let cornice=1.-smoothstep(.006,.038,abs(shelfRun-backRun));
   water*=vec3f(1.)+vec3f(.081,.264,.235)*sill-.36*cornice;
   let refraction=sin(behind*11.61+t*.74+sin(p.y*7.21+.82*t))*.017;
   let gleam=1.-smoothstep(.0,.014,abs(p.y-44.129-refraction));
   water+=vec3f(.094,.297,.275)*gleam*sunPatch;
  }
  // The waterline internally reflects the dark trim directly below
  // the bright meniscus. Grazing rays also see the open deck and rail.
  // The submerged rails sit in front of the mosaic, behind the acrylic.
  water=mix(water,ladderImage.rgb,.65*ladderImage.a);
  let film=exp(-48.*abs(p.y-line+.042));
  let glint=smoothstep(.44,.95,wav.z*.48+.54)*smoothstep(.44,.92,depth);
  let glass=water*(1.-.51*film)+vec3f(.017,.029,.025)*glint;
  return odLidoWetFace(alongWall,p.y,t,line,toEye,mix(glass,env,.032+.52*fres)+edge*vec3f(.39,.87,.79)+warm*spec*sunLit*2.);
 }
 // Broken reflections of the sunlit coaming and sky grazing the pool.
 let reflected=odRadiance(p,mirror,.083+.18*(1.-swell),true);
 let area=odLidoReflections(p,mirror,reflected,.045+.29*(1.-swell));
 let sky=mix(vec3f(.002,.048,.072),area,smoothstep(-.026,.127,mirror.y));
 water=mix(water,ladderImage.rgb,ladderImage.a);
 water*=vec3f(.68,1.27,1.16);
 let glare=exp(-abs(mirror.y-.096)*95.);
 let skyline=mix(vec3f(.009,.227,.375),sky,vec3f(.73,.924,.945));
 let sparkle=pow(.5+.5*wav.z*cap.x,7.)*smoothstep(.027,.21,mirror.y);
 let track=1.-smoothstep(.004,.052,abs(mirror.y-.095+.027*wav.w));
 let ribbon=track*track*(.23+1.19*wav.z*wav.z);
 let sheen=skyline+warm*(glare*(.54+1.23*mix(.5,cap.x*cap.x,capillary))*(.36+.64*swell)+3.26*sparkle*capillary+1.63*ribbon*swell);
 let ember=smoothstep(.12,.57,area.r-area.b);
 let edgeLoss=1.-.28*smoothstep(71.,265.,footprint);
 let coat=mix(water,sheen,.028+.666*fres*edgeLoss+.162*ember);
 let result=coat+warm*sunLit*(spec*6.3+.13*pow(max(0.,dot(mirror,sun)),22.));
 if(m==1u){
  let grazing=1.-min(1.,abs(dot(n,v)));
  let g2=grazing*grazing;
  let film=exp(-144.*abs(origin.y-line));
  let clearPane=mix(result*vec3f(.86,.971,.99),env,.054+.39*g2*g2*grazing)+vec3f(.37,.77,.76)*film;
  return odLidoBeads(origin,n,elapsed,distance(camera.at,origin),clearPane);
 }
 return result;
}
`;
