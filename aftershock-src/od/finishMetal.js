// Alloy response is evaluated only for the ship's metal faces. The shared
// probe supplies the broad reflection. Resolve the narrow local highlights
// below at full sharpness and filter them with distance.
export const metalWGSL = `
fn odMetalLine(d:f32,w:f32)->f32{
 let x=d/w;
 return 1./(1.+x*x);
}
fn odMetalEngine(p:vec3f,n:vec3f,r:vec3f,env:vec3f,w:f32)->vec3f{
 // Intersect the reflection with the outboard bulkhead. The repeating
 // uprights, hot caged lamps and catwalk reflect at their true heights.
 let side=select(-1.,1.,r.x>0.);
 let reach=clamp((14.63-p.x*side)/max(.021,abs(r.x)),0.,62.);
 let hit=p.yz+r.yz*reach;
 let dz=abs(fract((hit.y-28.9)/7.5+.5)-.5)*7.5;
 let footprint=.035+min(1.2,w*reach);
 let wall=(1.-smoothstep(3.95,4.27+footprint,abs(hit.x+.38)))*(1.-smoothstep(23.,25.5,abs(hit.y-51.5)))*smoothstep(.03,.23,abs(r.x));
 let column=1.-smoothstep(.19,.32+footprint,dz);
 let lip=odMetalLine(dz-.266,.026+footprint*.31);
 let lamp=odMetalLine(max(0.,dz-.088),.077+footprint)*odMetalLine(max(0.,abs(hit.x+1.06)-.18),.136+footprint);
 let rail=odMetalLine(min(abs(hit.x+1.89),abs(hit.x+2.45)),.054+footprint*.55);
 let grate=odMetalLine(hit.x+3.08,.13+footprint*.25);
 let baffle=.22+.78*smoothstep(.25,1.1,dz);
 let hot=vec3f(1.,.52,.19);
 let local=vec3f(.038,.059,.078)*baffle+vec3f(.52,.407,.272)*column+vec3f(.74,.78,.82)*lip+
   vec3f(1.34,.237,.025)*rail+vec3f(.051,.063,.077)*grate+hot*(lamp*7.6/(1.+2.6*footprint));
 let overhead=odMetalLine(r.y-.52+.09*r.x-.14*r.z,w+.012);
 let gap=odMetalLine(r.y-.34+.13*r.x-.096*r.z,w+.078);
 let bar=odMetalLine(r.y+.19-.053*r.z,w*.63+.009);
 let base=mix(env,local,wall*.89);
 // Keep the broad steel floor muted. Its oily patches are lit separately.
 let deck=smoothstep(.78,.97,n.y)*(1.-smoothstep(-4.85,-2.92,p.y));
 let pipe=1.-abs(n.y);
 let rim=odMetalLine(r.x*.838+r.z*.546+.09+.012*p.x,.019+w);
 let fill=odMetalLine(r.x*.838+r.z*.546-.023+.012*p.x,.093+w);
 let shield=odMetalLine(r.y+.34+.071*r.z,.12+w);
 let sideLamp=pipe*(.27+.73*smoothstep(4.,13.,abs(p.x)));
 let light=hot*(1.39*bar+sideLamp*(2.24*rim+.49*fill));
 let reflected=base*(1.48-.94*gap)*(1.-.56*shield)+vec3f(1.42,1.99,2.84)*overhead+light;
 return reflected*(1.-deck*.56);
}
fn odMetalSalon(p:vec3f,n:vec3f,r:vec3f,env:vec3f,w:f32,dist:f32)->vec3f{
 // Port glazing sits beyond the marble pillars. Warm lights on the
 // polished brass interrupt the cool window reflection as the eye moves.
 let reach=max(0.,p.x+25.9)/max(.04,-r.x);
 let h=p.yz+r.yz*reach;
 let probe=min(.9,.045+w*reach);
 let frame=abs(fract(h.y*.25+.5)-.5)*4.;
 let mullion=smoothstep(.025,.093+probe,frame);
 let cut=(1.-smoothstep(5.,5.7+probe,abs(h.x-22.5)))*(1.-smoothstep(23.,24.,abs(h.y)))*smoothstep(.06,.28,-r.x);
 let glass=mix(vec3f(.048,.086,.154),vec3f(.51,.687,.91),smoothstep(16.85,23.,h.x))*mullion;
 let sunset=vec3f(1.,.436,.126)*odMetalLine(h.x-18.5,1.51)*mullion;
 let open=mix(env,glass+sunset,.76*cut);
 let a=(p.x+19.7)/max(.035,-r.x);
 let slot=odCasinoPillar(p.z+a*r.z);
 let d=smoothstep(.05,.44,-r.x)*smoothstep(.04,.87,a);
 let lamp=odMetalLine(slot,.16+probe)*odMetalLine(max(0.,abs(p.y+a*r.y-18.73)-.58),.158+probe);
 let brass=vec3f(1.,.62,.27);
 let band=odMetalLine(r.y-.41+.11*r.z-.043*r.x,.013+w);
 let soffit=odMetalLine(r.y-.21+.09*r.x,.063+w);
 let muntin=odMetalLine(slot-.52,.17+probe);
 var lit=open*(1.34-.96*soffit)*(1.-.82*d*muntin)+brass*(d*lamp*6.5+band*1.56);
 // Spun steel on the vault is lapped around the spindle. Its two broad
 // highlights rotate with the line of sight, following the brush direction.
 if(p.x< -6.02&&p.x> -7.41&&abs(n.x)>.53){
  let axis=p.yz-vec2f(18.8,select(0.,-5.73*odFrames[0].z,p.x< -6.73));
  let radius=length(axis);
  if(radius<3.1){
   let radial=axis/max(radius,.0005);
   let lobe=dot(radial,normalize(vec2f(.66,.48)+r.yz*.47));
   let fan=odMetalLine(lobe,.22);
   let spin=odMetalLine(lobe,.052);
   let seam=odMetalLine(abs(radius-1.51)-.619,.013);
   let grain=(1.-smoothstep(5.3,18.,dist))*(sin(257.*radius)*.014+sin(146.*radius)*.012);
   lit=lit*(.39+.45*fan+grain)*(1.-.75*seam)+vec3f(.79,.73,.678)*(.053+.48*fan+1.52*spin);
   // Ten locking dogs cast soft shadows on the recessed disc. The marked
   // scale and inlaid central medallion travel with the opening door.
   if(abs(p.x+6.81)<.003 && radius<2.23){
    let turn=radial.x;
    let twice=2.*turn*turn-1.;
    let four=2.*twice*twice-1.;
    let eight=2.*four*four-1.;
    let ten=2.*eight*twice-(4.*twice*twice*twice-3.*twice);
    let f=radius*radius*(1.-clamp(ten,-1.,1.))*.02;
    let width=mix(.106,.16,smoothstep(1.72,1.92,radius));
    let spoke=1.-smoothstep(.38*width*width,4.35*width*width,f);
    let bezel=1.-smoothstep(.74,1.03,radius);
    let recess=smoothstep(2.065,2.23,radius);
    lit*=1.-max(.66*spoke,max(.72*bezel,.79*recess));
   }
   if(abs(p.x+7.33)<.002 && radius<.54){
    let aa=.0017+.00115*dist;
    let scale=1.-smoothstep(.065,.068+aa,abs(radius-.401));
    let lip=min(abs(radius-.47),abs(radius-.328));
    let bezel=min(abs(radius-.284),abs(radius-.106));
    let incised=odMetalLine(lip,.005+aa)+.79*odMetalLine(bezel,.004+aa);
    var tick=0.;
    if(radius>.31&&dist<13.){
     let turns=atan2(axis.y,axis.x)*.159154943;
     let marks=abs(fract(turns*100.+.5)-.5);
     let notch=abs(fract(turns*20.+.5)-.5);
     let lengthMask=select(.425,.382,notch<.073);
     tick=(1.-smoothstep(.053,.11+aa*27.,marks))*smoothstep(lengthMask-aa,lengthMask+aa,radius);
     tick*=1.-smoothstep(6.5,13.,dist);
    }
    let chisel=odMetalLine(abs(radius-.401)-.077,.003+aa);
    let inset=1.-smoothstep(.076,.08+aa,radius);
    let badge=pow(max(0.,1.-abs(axis.x*.84+axis.y*.54)*26.),3.);
    lit*=1.-.82*clamp(incised+scale*(.14+.84*tick),0.,1.);
    lit+=vec3f(1.72,1.44,1.08)*chisel;
    lit=mix(lit,vec3f(.079,.059,.041)+vec3f(1.17,1.12,1.09)*badge,inset);
   }
  }
 }
 return lit;
}
// A separate narrow pair of ceiling lights serves the strongroom. The
// casting bevel and die marks follow the actual two tiers of each stack.
fn odMetalReserve(p:vec3f,n:vec3f,r:vec3f,env:vec3f,gold:f32,w:f32,dist:f32)->vec3f{
 let z=abs(p.z);
 let reach=clamp((21.49-p.y)/max(.03,r.y),0.,18.);
 let q=p.xz+r.xz*reach;
 let width=.044+w*reach;
 let beam=odMetalLine(abs(q.y)-1.6,.12+width)*smoothstep(.03,.24,r.y)*(1.-smoothstep(3.64,4.24,abs(q.x+1.5)));
 let strip=odMetalLine(abs(r.y-.37+.06*r.x)-.13,.035+w);
 let lamp=vec3f(1.,.83,.538);
 let bank=1.-smoothstep(.21,.75,abs(z-2.22));
 var light=env*.37+lamp*(.022+.043*bank+.194*strip+1.16*beam);
 if(gold>.55&&z>1.694&&p.y>16.48&&p.y<18.94&&p.x<2.36&&p.x> -4.66){
  let mould=abs(fract((p.y-16.55)/.91+.5)-.5)*.91;
  if(mould<.0501){
   let edge=odMetalLine(mould-.041,.006)*(1.-abs(n.y));
   return (light*.46+lamp*(.071+.75*edge))*(1.-.68*max(0.,-n.y));
  }
  if(z<1.8){return light;}
  let off=fract((p.y-16.594)/.91)*.91-.006;
  if(off<.516 && off>-.003){
   let upper=off>.292;
   let height=select(.29,.22,upper);
   let h=off-select(0.,.29,upper);
   let u=clamp(h/height,0.,1.);
   let dx=(fract((p.x+4.16)/.86+.5)-.5)*.86;
   let extent=vec2f(select(.39,.32,upper)*(1.-.16*u),.409-.071*u);
   let gap=max(vec2f(0.),extent-abs(vec2f(dx,z-2.22)));
   let bevel=select(min(max(gap.x,gap.y),height-h),min(gap.x,gap.y),n.y>.85);
   let crown=odMetalLine(bevel,.004+.0011*dist);
   let edge=odMetalLine(bevel-.019,.008+.001*dist);
   let fold=odMetalLine(r.x+.67*(u-.6)+dx*.83,.12);
   let occlusion=mix(.16,1.,smoothstep(.0,.106,h));
   let reflectedShelf=odMetalLine(u-.25+.13*r.y-.21*dx,.087);
   let skylight=odMetalLine(u-.73+.29*r.x-.18*dx,.091);
   let panel=odMetalLine(dx+.12*r.x+.03,.045);
   let glancing=odMetalLine(.11+r.z*.35+dx-.22*u,.047+w);
   let variation=.71+.53*fract(floor((p.x+4.16)/.86+.5)*.616+floor((p.y-16.35)/.91)*.39);
   let tint=vec3f(1.,.42,.073)*(.093+.16*u+.077*bank)*variation;
   let polished=vec3f(1.,.628,.198)*(.52*fold+.32*glancing+.83*skylight+.34*panel)*variation;
   let crease=(1.-.81*reflectedShelf)*(1.-.59*edge);
   light=occlusion*(tint+light*.33+polished)*crease+vec3f(1.34,.957,.38)*crown;
   if(dist<5.1&&abs(n.z)>.8){
    // The mint mark is a pair of inset lozenges on the cast face.
    let d=abs(dx)*.56+abs(h-.51*height);
    let rim=odMetalLine(d-.048,.0035)+.58*odMetalLine(d-.036,.002);
    let cut=odMetalLine(d-.042,.0026);
    let detail=1.-smoothstep(3.25,5.1,dist);
    light=light*(1.-.73*rim*detail)+lamp*cut*.73*detail;
   }
  }
 }
 return light;
}
fn odMetal(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,env:vec3f,shade:f32,t:f32)->vec3f{
 let gold=smoothstep(.036,.23,base.r-base.b);
 let steel=(1.-gold)*(1.-smoothstep(.24,.49,base.r));
 let iron=steel*(1.-smoothstep(.056,.245,base.r));
 let facing=clamp(dot(n,v),0.,1.);
 let eye=1.-facing;
 let edge=eye*eye*eye*eye*eye;
 let warm=mix(vec3f(.91,.51,.158),vec3f(1.,.734,.306),smoothstep(.61,.9,base.r));
 let cool=mix(vec3f(.83,.865,.9),vec3f(.569,.618,.661),steel)*(1.-.67*iron);
 let reflectance=mix(mix(cool,warm,gold),vec3f(1.),edge);
 let outside=max(smoothstep(37.5,44.,p.y),smoothstep(20.,25.,abs(p.x)));
 let viewRange=distance(camera.at,p);
 // Project the direction across the machining grooves onto the face.
 // Fade the lay out where a curved fitting changes projection.
 let top=abs(n.y)>.707;
 let axis=select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),top);
 let across=normalize(axis-n*dot(axis,n));
 let lay=smoothstep(0.,.16,abs(abs(n.y)-.707));
 let brush=(.003+.018*gold+.054*steel)*lay;
 let filterWidth=.037*smoothstep(4.,38.,viewRange);
 let fine=.007+.005*gold+.012*steel+filterWidth;
 let blur=fine+.38*brush;
 let engine=p.z>26.25&&p.z<76.75&&p.y<4.33&&p.y> -5.1&&abs(p.x)<16.85;
 let casino=abs(p.z)<24.1&&p.x< -5.9&&p.x> -26.04&&p.y>15.97&&p.y<28.64;
 // Scores tilt the local reflection instead of painting light and dark
 // lines onto it. Leave the vault's own circular machining intact.
 var r=reflect(-v,n);
 let spun=casino&&p.x< -6.02&&p.x> -7.41&&abs(n.x)>.53;
 if(viewRange<5.4&&!spun){
  let footprint=viewRange/max(.14,facing);
  let stroke=dot(p,axis)*367.+p.z*2.5;
  let coarse=sin(stroke)*(1.-smoothstep(1.3,5.4,footprint));
  let grain=sin(stroke*1.873+coarse*1.7)*(1.-smoothstep(.72,2.85,footprint));
  let slope=brush*(.104*coarse+.062*grain);
  r=reflect(-v,normalize(n+across*slope));
 }
 var radiance=env;
 if(engine){
  radiance=odMetalEngine(p,n,r,env,blur);
 }else if(p.x> -5.63&&p.x<2.84&&p.y>15.97&&p.y<21.81&&abs(p.z)<3.1){
  radiance=odMetalReserve(p,n,r,env,gold,blur,viewRange);
 }else if(casino){
  radiance=odMetalSalon(p,n,r,env,blur,viewRange);
 }else{
  // Dark return of the rail and its polished top edge. Reflection bands
  // stay in ship space as the viewer passes either side of the pipe.
  // A slope across the grooves moves the reflected ray along spread.
  // Project it onto each light's short axis. Broader streaks lose peak
  // intensity so the brushed finish doesn't brighten as it roughens.
  let spread=facing*across+dot(across,v)*n;
  let bandAxis=mix(vec3f(.047,1.,.073),vec3f(.031,1.,0.),outside);
  let band=dot(r,bandAxis)-mix(.49,-.17,outside);
  let bandWidth=fine+brush*abs(dot(spread,bandAxis));
  let spec=odMetalLine(band,bandWidth+.01);
  let under=odMetalLine(band+.086,.044+bandWidth);
  let strip=spec*mix(vec3f(2.81,1.71,.73),vec3f(2.21,2.43,2.66),outside)*((.017+.01*gold+.017*steel)/(.01+bandWidth));
  // Elliptical solar reflection in the plane perpendicular to the ray.
  let delta=r-normalize(vec3f(.58,.77,-.36));
  let narrow=.031+fine;
  let wide=narrow+brush*1.55;
  let along=dot(delta,spread);
  let stretch=(wide*wide-narrow*narrow);
  let radial=dot(delta,delta)-along*along*stretch/(narrow*narrow+stretch*dot(spread,spread));
  let lobe=1.+max(0.,radial)/(narrow*narrow);
  let sparkle=(.039/narrow)*(.039/wide)/(lobe*lobe);
  let sun=vec3f(1.,.895,.69)*outside*(1.-shade)*9.2*sparkle;
  let postAxis=vec3f(.842,0.,.54);
  let column=dot(r,postAxis)+.011*p.x;
  let postWidth=fine+brush*abs(dot(spread,postAxis));
  let jamb=odMetalLine(column-.12,.021+postWidth)*((.028+.01*gold+.023*steel)/(.021+postWidth));
  let frame=odMetalLine(column-.023,.072+postWidth);
  let side=(1.-abs(n.y))*(1.-smoothstep(8.,32.,viewRange));
  let lift=mix(vec3f(2.52,1.36,.52),vec3f(2.32,2.56,2.71),outside);
  let roofAxis=vec3f(.42,0.,-.907);
  let roof=dot(r,roofAxis);
  let roofWidth=fine+brush*abs(dot(spread,roofAxis));
  let crossbeam=odMetalLine(roof+.13,roofWidth+.074);
  let skylight=odMetalLine(roof+.22,roofWidth+.023)*((.03+.01*gold+.023*steel)/(.023+roofWidth));
  let arch=(1.-smoothstep(.59,.94,abs(r.y)))*side;
  let bounce=env*(1.-.88*frame*side)*(1.-.82*under)+lift*(jamb*side*(.96-.33*steel));
  let trim=bounce*(1.-.71*crossbeam*arch)+lift*(.78*skylight*arch);
  radiance=(trim+strip)*(1.-.34*shade)+sun;
 }
 let neutral=dot(radiance,vec3f(.27,.62,.11));
 // Preserve coloured reflections at grazing angles as Fresnel tends to white.
 let tinted=mix(radiance,vec3f(neutral),(.31*gold+.11*steel)*(1.-edge));
 let result=mix(tinted*reflectance,colour,(.025+.155*steel)*(1.-edge));
 return max(vec3f(0.),result);
}
`;
