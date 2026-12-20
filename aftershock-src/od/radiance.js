// Analytic, metre-scale reflection probes. Project the reflected ray onto
// the relevant room, not a single sky colour glued to the viewer's head.
export const radianceWGSL = `
// Separate the warm solar beam, the blue sky hemisphere, and the reflected
// ground hemisphere. In the lee of the vessel the upward-facing sky stays
// cool, but the undersides pick up the colour of the deck or the sea.
fn odDayLight(p:vec3f,n:vec3f,sun:vec3f,base:vec3f,ao:f32,shadow:f32,weather:f32,outboard:f32)->vec3f{
 let up=clamp(n.y*.5+.5,0.,1.);
 let h=clamp((p.y-44.)*.138,0.,1.);
 let skyView=up*(1.16-.16*up);
 let lower=1.-skyView;
 let sunlight=max(0.,dot(n,sun))*(1.-shadow);
 let tilt=max(0.,n.x*.873-n.z*.487);
 let face=clamp(1.-n.y*n.y,0.,1.);
 let contact=ao*(.38+.62*ao);
 let room=mix(vec3f(.174,.094,.05),vec3f(.135,.142,.177),skyView);
 // Below decks the local fittings supply the rest of the light.
 // Skip the exterior response for the whole room in a single branch.
 if(weather<=0.){
  return base*(room*contact+vec3f(1.44,1.21,.95)*sunlight*(.61+.39*ao));
 }
 let openSky=mix(vec3f(.135,.215,.365),vec3f(.21,.335,.55),skyView);
 let blue=openSky*(.82+.18*tilt);
 // Horizontal wood sends a broad, warm reflected lobe toward nearby
 // verticals. The overhanging flumes pick up more of the blue hemisphere.
 let wood=vec3f(.41,.235,.124)*(.85-.44*h);
 let lagoon=vec3f(.044,.286,.326);
 let ocean=max(outboard,smoothstep(136.,174.,abs(p.z)));
 var reflected=mix(wood,lagoon,ocean)*lower;
 if(p.y>44.&&p.y<52.&&p.z> -24.&&p.z<30.){
  let edge=max(abs(p.x-2.)-10.9,abs(p.z-3.5)-22.4);
  let nearPool=(1.-smoothstep(.0,6.8,edge))*(1.-h*.66);
  let pool=vec3f(.025,.313,.354)*(.35+.65*lower);
  reflected=mix(reflected,pool,nearPool*(.38+.53*lower));
 }
 let outdoor=blue*skyView+reflected+vec3f(.024,.027,.036);
 var indirect=mix(room,outdoor,weather);
 // The upper balcony recesses see sky only in a narrow outward cone.
 // Occlusion falls away continuously at the open edge of each veranda.
 if(p.y>14.5&&p.y<44.&&abs(p.x)>23.4&&p.z> -142.){
  let recess=1.-smoothstep(25.2,28.9,abs(p.x));
  let high=smoothstep(14.5,16.,p.y)*(1.-smoothstep(42.65,44.,p.y));
  indirect*=1.-high*(.16+.53*recess)*(.74-.26*n.y);
 }
 // Grazing sea light is carried up the curved flank of the ship. Let a
 // shaded overhang go dark instead of tinting all verticals equally.
 if(p.y<27.&&p.y>0.&&(abs(p.x)>26.55||p.z< -142.||p.z>166.||(p.z< -126.&&abs(p.x)>23.))){
  let elevation=smoothstep(.8,15.,p.y);
  let lip=1.-smoothstep(.0,3.7,abs(p.y-14.73));
  indirect*=1.-.36*lip*face;
  // Water fills the shadow side. Keep the sun-facing paint warm.
  let wash=face*(1.-elevation)*weather;
  indirect+=mix(vec3f(.023,.162,.174),vec3f(.102,.158,.128),sunlight)*wash;
 }
 // Refracted light running under the pool's white shade sails and
 // across the low stainless uprights, attenuated over the short path
 // between water and the underside. It wanes with the falling pool.
 if(p.y>44.75&&p.y<53.5&&p.z> -22.&&p.z<34.&&abs(p.x-2.)<21.){
  let nearPool=1.-smoothstep(1.,9.5,max(abs(p.x-2.)-10.,abs(p.z-3.5)-21.));
  let facing=smoothstep(-.63,.96,-n.y);
  let airGap=1.-smoothstep(46.,53.5,p.y);
  let damp=1.-smoothstep(.13,3.58,odFrames[0].y);
  let under=nearPool*facing*airGap*damp*smoothstep(44.75,45.61,p.y);
  if(under>.01){
   let t=camera.time*.72;
   let q=p.xz+vec2f(.16,-.31)*p.y;
   let waves=sin(q.x*2.66-q.y*.79-t)+sin(q.y*3.07+t*.53+.51*sin(q.x*2.4-t*.39));
   let lens=1./(1.+waves*waves*38.);
   indirect+=vec3f(.027,.18,.171)*under*(.43+1.2*lens);
  }
 }
 let sunEnergy=mix(vec3f(1.52,1.24,.94),vec3f(1.92,1.52,1.08),weather);
 let beam=sunEnergy*sunlight*(.54+.46*ao);
 let horizon=vec3f(.081,.047,.024)*tilt*face*(1.-.68*shadow);
 return base*((indirect+horizon*weather)*contact+beam);
}

// Shallow rays see the sky in the swell. Looking down through the
// surface brings out the turquoise body colour. Broaden the reflected
// sun along its bearing, without sampling waves on individual rail pixels.
fn odDaySea(r:vec3f,sun:vec3f,w:f32)->vec3f{
 let down=max(0.,-r.y);
 let water=mix(vec3f(.004,.109,.202),vec3f(.008,.444,.474),smoothstep(.035,.74,down));
 let sheen=1.-smoothstep(.0,.17+w,down);
 let sea=mix(water,vec3f(.278,.527,.743),.76*sheen*sheen);
 let across=r.x*sun.z-r.z*sun.x;
 let axis=max(0.,1.-dot(r.xz,sun.xz)-down*sun.y);
 let path=.009/(.006+w+axis+3.2*across*across);
 return sea+vec3f(1.,.863,.622)*path;
}

// Seven bays in od/engine.js. Stop at the end rows even if a grazing
// reflection would land several compartments beyond the bulkhead.
fn odMillRow(z:f32)->f32{
 return 28.9+7.5*clamp(round((z-28.9)/7.5),0.,6.);
}
fn odMillGap(z:f32)->f32{
 return abs(z-odMillRow(z));
}
// Project once per fixture height. XY is the blue louvre hit in ship XZ,
// ZW the lower amber lamp. All three finishes use the same two planes.
const odMillLouvreY:f32=4.008;
const odMillLampY:f32=3.674;
fn odMillCeiling(p:vec3f,r:vec3f)->vec4f{
 let slope=r.xz/max(.035,r.y);
 let rise=max(vec2f(0.),vec2f(odMillLouvreY,odMillLampY)-p.y);
 return p.xzxz+slope.xyxy*rise.xxyy;
}
fn odRadiance(p:vec3f,r:vec3f,rough:f32,open:bool)->vec3f{
 let a=clamp(rough,0.,1.);
 let w=.008+.16*a*a;
 let b=abs(p.x);
 let sun=normalize(vec3f(.58,.77,-.36));
 let glassHall=p.z< -73.&&p.z> -130.&&p.y>33.8&&b<22.;
 let exposed=max(max(smoothstep(39.,44.,p.y),smoothstep(21.,27.,b)),max(smoothstep(133.,145.,-p.z),smoothstep(154.,176.,p.z)));
 if(exposed<.99&&!glassHall){
  // Softbox reflections from the closest ceiling bay. Project the
  // footprint in world space so the light travels across curved rails.
  let casino=p.y>15.&&p.y<26.&&p.x< -5.&&abs(p.z)<25.;
  if(p.z>26.&&p.z<77.&&p.y<4.28&&b<16.85){
   // The twin cyan louvres and the amber pipe lamps are 7.5m apart.
   // Use their real positions so polished engine covers and wet plating
   // catch the same lights and don't reflect the passenger ceiling.
   let top=odMillCeiling(p,r);
   let reach=clamp((odMillLouvreY-p.y)/max(.035,r.y),0.,42.);
   let row=odMillGap(top.y);
   let footprint=.11+w+.031*reach;
   let aperture=max(abs(abs(top.x)-6.45)-2.,row-2.15);
   let panel=(1.-smoothstep(-footprint,footprint,aperture))*smoothstep(.02,.21,r.y);
   let slats=abs(fract(row/.87+.5)-.5);
   let grid=mix(.86,1.-.53*smoothstep(.29,.44,slats),1.-smoothstep(3.,12.,reach));
   let lamp=max(abs(abs(top.z)-10.8)-1.16,odMillGap(top.w)-.23);
   let amber=(1.-smoothstep(-footprint,footprint,lamp))*smoothstep(.01,.16,r.y);
   let pipe=1.-smoothstep(.02,.085+w,abs(r.y+.13+.13*r.x));
   let shell=mix(vec3f(.022,.026,.033),vec3f(.142,.173,.191),smoothstep(-.66,.35,r.y));
   let machinery=vec3f(.28,.53,.87)*panel*grid+vec3f(1.,.46,.142)*amber;
   return shell+machinery*(2.25/(1.+2.75*a))+vec3f(.498,.201,.061)*pipe;
  }
  let ceiling=select(floor((p.y+.25)/3.5)*3.5+3.22,22.8,casino);
  let q=p.xz+r.xz*clamp((ceiling-p.y)/max(r.y,.055),.25,18.);
  let tile=abs(fract(q*vec2f(.207,.168))-.5);
  let edge=max(tile.x,tile.y);
  let strip=(1.-smoothstep(.013,.026+w,abs(edge-.43)))*smoothstep(.04,.42,r.y);
  let spot=(1.-smoothstep(.014,.065+w,length(tile)))*smoothstep(.01,.23,r.y);
  let warm=vec3f(1.,.61,.29);
  let body=select(vec3f(.118,.073,.042),vec3f(.11,.024,.024),casino);
  let interior=body*(.44+smoothstep(-.75,.73,r.y))+
      warm*((.68*strip+3.8*spot)/(1.+a*3.1)+.12*smoothstep(.5,.92,r.y));
  // Daylight leaks through balcony windows, but not the engine room.
  let opening=smoothstep(.23,.82,r.x*sign(p.x))*smoothstep(5.,22.,b)*smoothstep(11.,24.,p.y);
  let dark=mix(interior,vec3f(.42,.63,.83),opening*.84+exposed*.12);
  if(exposed<.02){return dark;}
  let outside=mix(odDaySea(r,sun,w),vec3f(.67,.83,1.),smoothstep(-.008-w,.022+w,r.y));
  return mix(dark,outside,exposed);
 }
 // Analytic fit to the sky's split-sum irradiance. The stretched sun
 // reflection comes from the same vector as the directional shadow map.
 // Filter the clouds enough to keep curved polished steel stable in motion.
 let axis=max(0.,1.-dot(r,sun));
 let glow=.024/(axis+.016+.063*a);
 let hot=.00172/(axis+.00008+.014*a*a);
 let zenith=1.-exp(-max(.0,r.y)*4.47);
 let sky=mix(vec3f(.493,.713,1.079),vec3f(.012,.129,.511),zenith);
 // Match the soft cloud layer used for the ocean reflection. Rougher
 // surfaces integrate out the individual clouds at this angular scale.
 var cloud=0.;
 if(a<.19&&r.y>.008&&r.y<.46){
  let bearing=r.xz*(2.5833/(r.y+.152))+vec2f(2.27,19.34);
  let puff=cloudN(bearing);
  cloud=.52*smoothstep(.34,.84,puff)*smoothstep(.008,.057,r.y)*(1.-smoothstep(.15,.46,r.y));
  cloud*=1.-smoothstep(.09,.19,a);
 }
 let sunlight=vec3f(1.,.827,.534)*(glow+hot);
 var air=mix(sky,vec3f(1.51,1.57,1.64),cloud)+sunlight;
 // Resolve the actual streaks of cloud in the curved cockpit and
 // boarding ladder. These polished, close-up surfaces fill only a small
 // part of the screen. The water and the deck use the filtered lobe.
 if(open&&a<.095&&r.y>.018&&p.y>44.&&p.y<48.&&
    ((p.z>146.&&p.z<153.&&b<2.3)||(p.x>12.82&&p.x<13.64&&p.z> -17.6&&p.z< -16.18))){
   air=odLagoonSky(r,0.)+sunlight;
 }

 var env=air;
 if(r.y<.043+w){
  let horizon=(1.-smoothstep(.002,.031+w,abs(r.y-.012)))*(.16+.46*glow)/(1.+5.*w);
  env=mix(odDaySea(r,sun,w),air,smoothstep(-.008-w,.022+w,r.y))+vec3f(.892,.926,1.)*horizon;
 }
 // From outboard, a ray back towards the ship can meet the painted
 // flank before reaching the water. Fade the flat fit at the curved ends.
 let inward=-r.x*sign(p.x);
 if(b>26.55&&inward>.001&&(r.y<0.||p.y<15.)&&p.y>0.){
  let run=(b-26.55)/inward;
  let hit=p.yz+run*r.yz;
  let blur=.18+min(3.,w*run);
  let side=smoothstep(-blur,blur,hit.x)*(1.-smoothstep(14.73-blur,14.73+blur,hit.x));
  let hull=side*smoothstep(-142.,-126.,hit.y)*(1.-smoothstep(148.,166.,hit.y));
  let paint=mix(vec3f(.27,.405,.495),vec3f(1.31,1.197,1.024),max(0.,sign(p.x)*sun.x)*1.7);
  let view=smoothstep(.02,.22,run)*smoothstep(.001,.055,inward);
  let above=smoothstep(14.,15.,p.y)*smoothstep(-.04,0.,r.y);
  env=mix(env,paint,hull*view*(1.-above)*smoothstep(0.,.5,p.y));
 }
 // The H, aiming ring, matte deck and orange windsock are visible in
 // convex cockpit glazing. They stay at the ship when the craft lifts.
 if(p.y>44.22&&p.z>136.&&p.z<165.&&b<9.&&r.y< -.005){
  let reach=(p.y-44.05)/max(.006,-r.y);
  let q=abs(p.xz+r.xz*reach-vec2f(0.,150.));
  let radius=length(q);
  let rim=max(max(q.x,q.y)-15.,(q.x+q.y-21.2)*.707);
  let width=.041+.016*reach+w;
  let upright=max(abs(q.x-2.51)-.64,q.y-4.2);
  let beam=max(q.x-1.87,q.y-.66);
  let marking=1.-smoothstep(-width,width,min(upright,beam));
  let circle=1.-smoothstep(.25-width,.25+width,abs(radius-9.74));
  let apron=mix(vec3f(.021,.117,.145),vec3f(1.46,1.32,1.06),marking);
  let paint=mix(apron,vec3f(1.4,.736,.095),circle);
  let deck=mix(paint,vec3f(.439,.258,.123),smoothstep(-width,width,rim));
  env=mix(env,deck,1.-smoothstep(17.,25.,radius));
 }
 if(glassHall){
  let t=clamp((52.-p.y)/max(.1,r.y),0.,38.);
  let q=(p.xz+vec2f(0.,101.5)+t*r.xz)*.165;
  let g=abs(fract(vec2f(q.x+q.y,q.x-q.y)+.5)-.5);
  let mullion=1.-smoothstep(.006,.027+2.*w,min(g.x,g.y));
  let lens=mix(env,vec3f(.19,.22,.24),.6*mullion*(1.-a));
  return mix(vec3f(.56,.364,.208),lens,smoothstep(-.26,.15,r.y));
 }
 if(p.y>=43.84&&p.z> -80.&&p.z<141.){
  if(r.y< -.0001){
   let d=max(.018,p.y-44.)/max(.001,-r.y);
   let q=p.xz+d*r.xz;
   let k=abs(q-vec2f(2.,3.5))-vec2f(7.1,18.6);
   let water=1.-smoothstep(3.5-w,4.1+w,length(max(k,vec2f(0.))));
   // Important in the upright legs of the boarding ladder. A shallow
   // reflected ray can cross an anodized drain rail, a shadow, teak, and
   // finally the far handrail within a few degrees of turning the eye.
   let gap=abs(fract(q.x*6.75+.5)-.5);
   let detail=1.-smoothstep(.085,.42,a);
   let caulk=(1.-smoothstep(.012,.032+w,gap))*(1.-smoothstep(1.,5.,d))*detail;
   // A reflected pixel high above the deck spans several planks. Fade
   // the mottled near field rather than aliasing it along the flumes.
   let nearField=(1.-smoothstep(2.,7.,d))*(1.-smoothstep(45.5,47.5,p.y))*detail;
   let shade=mix(.61,smoothstep(-.34,.49,sin(1.4*q.x+.93*q.y)+.25*sin(q.y*3.6)),nearField);
   let colour=mix(vec3f(.184,.106,.056),vec3f(.793,.441,.194),shade)*(.99-.65*caulk);
   let lip=abs(length(max(k,vec2f(0.)))-4.10);
   let strip=1.-smoothstep(.019,.112+w,lip);
   let channel=1.-smoothstep(.012,.028+w,abs(lip-.16));
   let teak=mix(colour,vec3f(.81,.92,1.13),strip*nearField)*(1.-.81*channel*nearField);
   let wood=mix(teak,vec3f(.012,.595,.642),water);
   // Filter the deck edge over the reflected footprint. At grazing
   // angles let the sea and sky meet without a hard line of timber.
   let spread=w*min(d,24.);
   let coverage=1.-smoothstep(26.-spread,28.+spread,abs(q.x));
   let deck=coverage*(1.-smoothstep(135.,162.,abs(q.y)));
   env=mix(env,wood,deck*smoothstep(.0001,.009+w,-r.y));
   if(p.x>12.94&&p.x<18.5&&p.z> -22.&&p.z<26.&&r.x< -.02){
    // First intersection with the outer acrylic face, including the
    // rounded forward corner. Keep the breakaway bay unobstructed.
    let dz=max(0.,abs(p.z-3.5)-18.6);
    let run=(9.1+sqrt(max(0.,15.21-dz*dz))-p.x)/r.x;
    let wall=p.zy+run*r.zy;
    let keep=smoothstep(-19.,-18.92,wall.x)*(1.-smoothstep(25.92,26.,wall.x));
    let solid=select(0.,keep,wall.x< -14.||wall.x> -7.);
    let seal=1.-smoothstep(.017,.054+w,abs(wall.y-45.287));
    let turquoise=mix(vec3f(.009,.103,.131),vec3f(.03,.65,.76),smoothstep(44.03,45.26,wall.y));
    let glass=turquoise+vec3f(1.38,1.42,1.47)*seal;
    let y=smoothstep(44.,44.02,wall.y)*(1.-smoothstep(45.32,45.34+w,wall.y));
    env=mix(env,glass,solid*y*smoothstep(.01,.09,run));
   }
  }
  if(r.y>.001&&p.z> -32.&&p.z<36.){
   if(r.z>.13&&p.z<23.7&&p.y<60.){
    // Fit the leading arcs of the two flumes at their actual heights.
    // One correction along the reflected ray follows their bend without
    // marching through the full scene or baking a static deck image.
    let iz=1./r.z;
    let az=vec2f(23.71,29.19);
    let x=p.x+r.x*iz*(az-p.z)-vec2f(5.1,1.);
    let z=az+x*x*vec2f(.022,.015);
    let atX=p.x+r.x*iz*(z-p.z);
    let atY=p.y+r.y*iz*(z-p.z);
    let h=atY-vec2f(50.82,58.6)-atX*vec2f(.062,-.055)+vec2f(0.,.0031*atX.y*atX.y);
    let end=abs(atX-vec2f(8.,1.))-vec2f(19.,21.);
    let blur=.16+a*.86;
    let cover=(vec2f(1.)-smoothstep(vec2f(1.63-blur),vec2f(1.63+blur),abs(h)))*
      (vec2f(1.)-smoothstep(vec2f(-1.8),vec2f(1.8),end));
    let sheen=vec2f(1.)-smoothstep(vec2f(0.),vec2f(.42+blur),abs(h-.78));
    let wash=1.-smoothstep(.23,.82,a);
    env=mix(env,vec3f(1.38,.225,.014)*(.72+.19*h.x)+vec3f(.68,.46,.32)*sheen.x,cover.x*wash);
    env=mix(env,vec3f(.018,.56,.64)*(.77+.13*h.y)+vec3f(.48,.82,.91)*sheen.y,cover.y*wash);
   }
   // Intersect the starboard palm walk. Depth increases the reflected
   // footprint. One projected row gives real parallax to narrow stems,
   // planters and fronds without launching rays through the mesh.
   if(p.x>7.&&p.x<21.&&p.y<47.5&&abs(r.x)>.016){
    let first=p.z+(18.7-p.x)*r.z/r.x;
    let tree=select(select(vec3f(18.85,15.48,50.36),vec3f(18.73,3.08,49.38),first<9.28),
                    select(vec3f(18.81,-5.93,49.91),vec3f(17.92,-12.37,48.57),first< -10.03),first< -1.425);
    let ray=(tree.x-p.x)/r.x;
    if(ray>.03&&ray<31.){
     let q=p.zy+r.zy*ray;
     let z=q.x-tree.y;
     let height=q.y-tree.z;
     let blur=.045+w+ray*(.008+.017*a);
     let cover=1.-smoothstep(-blur,blur,max(abs(z)-.56,abs(q.y-44.42)-.42));
     let bark=1.-smoothstep(.111-blur,.166+blur,abs(z+.075*(q.y-44.8)));
     let stem=bark*smoothstep(44.43,44.84,q.y)*(1.-smoothstep(.12,.4,height));
     let arc=height-.96+.29*z*z;
     let top=abs(arc+.18*sin(z*4.8))+.14*abs(z);
     let leaves=(1.-smoothstep(.39,1.4+blur,top))*(1.-smoothstep(2.14,3.12,abs(z)));
     let rib=.41+.35*sin(19.*z+height*7.46)+.11*sin(height*46.3+z*14.3);
     let palm=mix(vec3f(.028,.043,.009),vec3f(.26,.36,.036),clamp(rib,0.,1.));
     let rim=1.-smoothstep(.012,.054+blur,abs(q.y-44.796));
     let planter=vec3f(.77,.729,.684)+vec3f(1.97,1.54,.74)*rim;
     env=mix(env,vec3f(.073,.036,.016),stem);
     env=mix(env,palm,leaves*(.42+.58*clamp(rib*2.6,0.,1.)));
     env=mix(env,planter,cover);
    }
   }
   // The projecting ivory canopy across the pool and the polished band
   // beneath it show up in wet decking and the curved pool handrails.
   let h=(48.37-p.y)/max(.001,r.y);
   let d=abs(p.xz+h*r.xz-vec2f(-16.5,17.25))-vec2f(1.52,3.6);
   let radius=length(max(d,vec2f(0.)));
   let trim=1.-smoothstep(.06,.24+w,abs(radius-2.69));
   let canopy=(1.-smoothstep(2.55-w,2.85+w,radius))*smoothstep(.01,.33,h);
   env=mix(env,vec3f(.76,.52,.31)+vec3f(.72,.72,.64)*trim,canopy);
  }
 }
 return env;
}
`;
