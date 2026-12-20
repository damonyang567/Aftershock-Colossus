import {marinaWGSL} from './marinaWake.js';
import {sunsetSeaWGSL} from './sunsetSea.js';
// The reef is stationary under the moving surface. Fine coral heads, pale
// channels and broad shelves each have their own scale and colour response.
export const blueSurface=`
 let grainFade=1.-smoothstep(150.,580.,dist);
 // Long gravity waves carry the glassy, shorter capillaries. At eye
 // height those small ripples break up both the reflected horizon and the
 // white hull. Their wavelengths stay fixed in the moving water.
 var silk=vec2f(speck,eddy);
 let silkDetail=1.-smoothstep(.018,.113,seaFootprint);
 if(silkDetail>0.&&dist<43.){
  let rippledUV=vec2f(drift.x*.842-drift.y*.54,drift.x*.54+drift.y*.842);
  let thread=odWind(rippledUV*vec2f(9.17,17.7)+vec2f(speck*1.47,eddy*1.3)+t*vec2f(.69,-.71));
  let cap=.5+.27*thread.z-.23*thread.y;
  silk=mix(silk,vec2f(thread.x,cap),silkDetail*(1.-smoothstep(14.,43.,dist)));
 }
 let fine=(silk-.5)*.093*silkDetail*(1.-smoothstep(6.,36.,dist));
 // The near face of a crest is steeper than the sheltered dip behind it.
 let crest=smoothstep(.02,.77,.86*wave.w+.49*(eddy-.5)+.29*(breakers-.5));
 let groundEye=clamp(dot(eye,up),0.,1.);
 let closeSea=(1.-smoothstep(.18,.82,groundEye))*(1.-smoothstep(.16,1.72,seaFootprint))*(1.-smoothstep(14.,57.,dist));
 let top=1.+.482*crest*closeSea;
 let slopeVec=(wave.yz*top+chop*(1.+.24*closeSea)+fine)*(1.-smoothstep(175.,820.,dist));
 let n=normalize(up-vec3f(slopeVec.x,0.,slopeVec.y));
 let r=reflect(-eye,n);
 let facing=clamp(dot(eye,n),0.,1.);
 let skyRad=odLagoonSky(odWorldDir(r,c.sea.xyz),1.65);
 let blueSun=odLagoonSun(c.sea.xyz);
 var mirror=skyRad*vec3f(.197,.477,.704)/(1.+.53*dot(skyRad,vec3f(.22,.69,.09)));
 if(zombieNight()){
  // Choppy facets see the same moving horizon as the camera, with the
  // loss of saturation confined to the narrow grazing-angle lobe.
  mirror=skyRad*vec3f(1.31,.947,.942)/(1.+.42*dot(skyRad,vec3f(.22,.69,.09)));
 }
 // Bend the ray as it enters the sea at a refractive index of 1.333.
 // A bed hit is in ship coordinates, so a change of view reveals parallax.
 // Filter capillaries on the way down to keep distant coral heads legible.
 let bedN=normalize(up-vec3f(slopeVec.x,0.,slopeVec.y)*(.95-.32*smoothstep(20.,119.,dist)));
 let into=refract(-eye,bedN,.7502);
 let bed=uv+into.xz*(3.29/max(.48,-dot(into,up)));
 let islandReach=dot(uv,uv);
 var bank=10000.;
 // Project the reflected ray onto the same island ellipses as the terrain.
 // A short wave should interrupt an island reflection, not the horizon.
 let above=dot(r,up);
 let reflectLand=above> -.03&&above<.395&&dist<265.&&groundEye<.42;
 let checkBank=islandReach>30000.&&islandReach<1290000.;
 var treeLine=0.;
 if(checkBank||reflectLand){
  let along=(r-up*above).xz;
  for(var id=0u;id<odIsleCount;id++){
   let b=odAtolls[id];let invRadius=1./b.zw;let q=(uv-b.xy)*invRadius;
   if(checkBank&&dot(q,q)<3.4){
    bank=min(bank,odCoastRange(id,b,q));
   }
   if(reflectLand){
    let route=along*invRadius;
    let towards=-dot(route,q);
    if(towards>0.){
     let closest=towards/max(.00000001,dot(route,route));
     let crossed=q+route*closest;
     let span=max(0.,1.-dot(crossed,crossed));
     let h=odPeaks[id]*span*span*(.52+.31*current);
     let edge=smoothstep(.06,.36,span)*(1.-smoothstep(.41*h,2.+h,above*closest));
     treeLine=max(treeLine,edge);
    }
   }
  }
  if(bank<15.){
   // Incoming crests cross the shelf at 2.8 m/s. A slower film
   // retreats between waves, leaving torn foam along the rock face.
   let swash=bank+1.58*(current-.5)+.76*(breakers-.5)+.52*wave.w;
   let phase=fract(.1*swash+.28*t+.5)-.5;
   let resolved=1.-smoothstep(.63,4.7,seaFootprint);
   let front=1.-smoothstep(.021,.135+.044*(1.-resolved),abs(phase));
   let aerated=1.-smoothstep(.016,.33,abs(phase-.13));
   let cycle=fract(.28*t+.08*(breakers-.5));
   let ebb=smoothstep(0.,.67,cycle)*(1.-smoothstep(.67,1.,cycle));
   let shore=1.-smoothstep(.35,5.9,abs(swash+.83*wave.w-1.31*ebb));
   let fringe=smoothstep(-.07,.46,eddy+.39*(speck-.5)*resolved);
   let spill=(.74*front+.29*aerated)*resolved*(1.-smoothstep(4.,15.,bank));
   foam+=shore*(.22+.69*eddy)+spill*(.21+.77*fringe)*(.42+.84*breakers);
  }
  let reflectedGreen=vec3f(.016,.06,.048)+vec3f(.084,.12,.054)*eddy;
  let fadeLand=(1.-smoothstep(135.,265.,dist))*smoothstep(-.03,.012,above)*(1.-smoothstep(.25,.395,above))*(1.-smoothstep(.33,.42,groundEye));
  mirror=mix(mirror,reflectedGreen,.82*treeLine*fadeLand);
 }
 // Two long spurs descend from the reef rim. Sand between them stays
 // bright at high sun. The keel has a continuous deep shipping channel.
 let bedUV=vec2f(.79*bed.x-.61*bed.y,.61*bed.x+.79*bed.y);
 let finger=cloudN(bedUV*vec2f(.024,.043)+current*.46);
 let slope=cloudN(bed*.0083+vec2f(.27*finger,.18*current));
 let shelfAxis=bed.x-.13*bed.y+27.*(slope-.5)+9.*(finger-.5);
 let ribbon=1.-smoothstep(.16,1.14,length(vec2f((shelfAxis-102.)*.0135,(bed.y+58.)*.00546)));
 let west=1.-smoothstep(.11,1.06,length(vec2f((shelfAxis+143.)*.0103,(bed.y-142.)*.0072)));
 let spit=1.-smoothstep(.08,1.,length(vec2f((shelfAxis+155.)*.0096,(bed.y+191.)*.0126)));
 let nearLand=1.-smoothstep(6.,93.,bank);
 let dredged=smoothstep(31.,69.,abs(bed.x)+max(0.,abs(bed.y)-143.)*.42);
 let shelf=max(nearLand,max(max(ribbon,west),.79*spit)*dredged);
 let depthBand=clamp(shelf+.185*(finger-.48)+.137*(current-.53),0.,1.);
 let floorLight=smoothstep(.071,1.03,depthBand);
 let ocean=mix(vec3f(.00012,.014,.042),vec3f(.0007,.078,.154),smoothstep(.18,.91,.78*slope+.22*finger));
 let driftBand=1.-.57*smoothstep(110.,201.,-bed.y)*(1.-smoothstep(86.,177.,abs(bed.x)));
 var water=ocean*driftBand;
 if(floorLight>.002){
  // Windward ridges and sheltered sand channels are fixed to the bed.
  // Turning the smaller lobes across the reef avoids a rectangular grid.
  let reefUV=vec2f(.92*bed.x+.392*bed.y,-.392*bed.x+.92*bed.y);
  let reefShape=odWind(reefUV*vec2f(.176,.215)+vec2f(.78*current,.73*finger));
  let coral=reefShape.x;
  let garden=1.-smoothstep(.13,1.04,length((bed-vec2f(108.,-83.))*vec2f(.043,.027)));
  var colony=.548*coral+.294*current+.158*finger+.184*garden;
  var polyps=.5;
  var light=1.;
  var rim=0.;
  var pale=0.;
  var shadow=0.;
  if(floorLight>.02&&dist<392.&&seaFootprint<2.66){
   let detail=cloudN(bedUV*.552+vec2f(.68*coral,.74*current));
   let pores=odWind(bed*1.52+vec2f(.83*detail,.61*coral));
   let resolved=(1.-smoothstep(173.,392.,dist))*(1.-smoothstep(.55,2.66,seaFootprint));
   let micro=resolved*(1.-smoothstep(.17,.79,seaFootprint));
   polyps=mix(.5,.51*detail+.49*pores.x,resolved);
   colony+=.212*(detail-.5)*resolved+.159*(pores.x-.5)*micro;
   // A tilted cap has a bright seaward shoulder and a dark undercut.
   // Only the highest, least submerged colonies return warm wavelengths.
   let tilt=dot(reefShape.yz,vec2f(-.396,.482))*resolved;
   let facet=(.45*(pores.z-pores.y)+.86*(pores.x-.5))*micro;
   let shoulder=1.-smoothstep(.032,.177,abs(colony-.578));
   light=clamp(.875+1.31*tilt+.73*facet+.58*(polyps-.5),.196,2.23);
   rim=shoulder*max(.0,tilt+.37*facet);
   pale=smoothstep(.611,.841,colony+.104*facet+.034*tilt)*smoothstep(.73,.997,depthBand)
       *smoothstep(.173,.514,groundEye)*resolved;
   shadow=shoulder*smoothstep(.017,.412,-tilt+.12-facet*.26);
  }
  // Filigree at the reef edge, with the small heads disappearing before
  // they become individual flashing pixels in a distant aerial shot.
  let filigree=(polyps-.5)*(.16+.14*floorLight);
  let reef=smoothstep(.448,.666,colony+filigree);
  let sand=mix(vec3f(.00023,.146,.179),vec3f(.0024,.376,.334),.15+.37*finger+.246*current+.234*polyps);
  let stone=mix(vec3f(.00024,.017,.028),vec3f(.002,.082,.091),.28*coral+.72*polyps);
  let topsoil=mix(vec3f(.011,.069,.059),vec3f(.116,.139,.071),smoothstep(.23,.785,polyps));
  let rock=mix(stone,topsoil,pale)*light+vec3f(.009,.093,.086)*rim;
  let substrate=mix(sand,rock,reef)*(1.-.45*shadow)*(.8+.4*polyps);
  // Red is lost first. Blue light returns from the deeper step beyond
  // the green sand, making a narrow sapphire border along the drop-off.
  let transmissionReef=vec3f(floorLight*floorLight,floorLight,floorLight*(1.537-.537*floorLight));
  water=mix(water,substrate,transmissionReef);
  if(dist<125.&&shelf>.14&&facing>.19){
   let ray=sin(vec3f(3.31*bed.x,3.93*bed.y,2.19*bed.x-2.54*bed.y)+vec3f(.71,-.67,.42)*t+vec3f(4.7*coral,2.8*polyps,4.2*finger));
   let hi=max(ray.x,max(ray.y,ray.z));
   let mid=ray.x+ray.y+ray.z-hi-min(ray.x,min(ray.y,ray.z));
   let focus=1.-smoothstep(.013,.197,hi-mid);
   water+=vec3f(.012,.097,.083)*focus*floorLight*(1.-.73*reef)*(1.-smoothstep(46.,125.,dist))*smoothstep(.19,.71,facing);
  }
 }
 var shade=1.-.39*(1.-smoothstep(.03,8.,hull));
 if(abs(p.x)<138.&&abs(p.z)<255.&&p.y<48.){
  // Clip the reflected ray against both flanks and the bow together.
  // This keeps the reflection continuous across the centre of the prow.
  let rayDir=select(vec2f(-1.),vec2f(1.),r.xz>=vec2f(0.));
  let invR=1./max(abs(r.xz),vec2f(.00001));
  let midRay= -p.xz*rayDir;
  let enterBox=(midRay-vec2f(28.85,176.3))*invR;
  let leaveBox=(midRay+vec2f(28.85,176.3))*invR;
  var travel=max(enterBox.x,enterBox.y);
  var endRay=min(leaveBox.x,leaveBox.y);
  if(p.z< -88.||p.z+r.z*max(0.,travel)< -109.){
   let angle=vec4f(.853,.374,.853,.374);
   let hand=vec4f(1.,1.,-1.,-1.);
   let entry=hand*p.x-angle*p.z;
   let incident=hand*r.x-angle*r.z;
   let support=(vec4f(148.27,75.28,148.27,75.28)-entry)/max(vec4f(.00001),abs(incident));
   let front=select(vec4f(-1.e6),-support,incident<vec4f(0.));
   let back=select(support,vec4f(1.e6),incident<vec4f(0.));
   travel=max(travel,max(max(front.x,front.y),max(front.z,front.w)));
   endRay=min(endRay,min(min(back.x,back.y),min(back.z,back.w)));
  }
  let altitude=p.y+r.y*travel;
  let edgeFade=(1.-smoothstep(112.,138.,abs(p.x)))*(1.-smoothstep(213.,255.,abs(p.z)));
  let within=edgeFade*smoothstep(-2.,2.,endRay-travel)*(1.-smoothstep(37.,48.,altitude))*
    smoothstep(-2.,1.4,altitude)*smoothstep(-1.,.3,travel);
  let decks=smoothstep(14.,19.,altitude);
  // Reflections travel farther than the detail they carry. Fade the
  // alternating decks into a soft blue-grey on longer, choppier paths.
  let line=abs(fract(altitude*.317+.18)-.5);
  let windows=mix(.61,1.-smoothstep(.152,.431,line),1.-smoothstep(9.,34.,travel))*decks;
  let broadside=mix(vec3f(.004,.026,.072),vec3f(.29,.415,.453),smoothstep(1.3,3.4,altitude));
  let echo=mix(broadside,vec3f(.025,.091,.137),windows*.91);
  mirror=mix(mirror,echo,within*.91);
  // Clip a ray toward the sun against both ends of the hull. The
  // projected footprint shortens as the ship disappears under water.
  let invSun=1./max(vec2f(.0001),abs(blueSun.xz));
  let proj=-p.xz*sign(blueSun.xz);
  let edgeA=(proj-vec2f(28.,177.))*invSun;
  let edgeB=(proj+vec2f(28.,177.))*invSun;
  let low=max(0.,max(edgeA.x,edgeA.y));
  let high=min((44.-p.y)/max(.08,blueSun.y),min(edgeB.x,edgeB.y));
  let place=p.xz+blueSun.xz*mix(low,high,.4);
  let nose=max(0.,-place.y-103.);
  let tail=max(0.,place.y-147.);
  let occlusion=smoothstep(-.03,7.,high-low)*
    (1.-smoothstep(21.,31.,abs(place.x)+.00425*nose*nose+.0077*tail*tail));
  shade*=1.-.56*occlusion;
  if(p.x>17.&&p.x<51.&&abs(p.z-112.)<25.&&abs(p.y)<3.){
   // The two-metre-deep loading well has a pale substrate. The only
   // patch of reflected sky inside the canopy is the opening to sea.
   let aperture=(1.-smoothstep(27.,50.,p.x))*(1.-smoothstep(12.5,24.,abs(p.z-112.)))*
                (1.-smoothstep(.58,2.9,abs(p.y)));
   let awning=aperture*(1.-smoothstep(26.,32.,p.x));
   let rippled=cloudN(bed*vec2f(2.54,4.3)+vec2f(.49,-.56)*t+1.24*eddy);
   // The broad exterior spray does not break against the sheltered quay.
   // Keep a ridden craft's own wake in the launch well.
   let nearbyJet=smoothstep(.25,5.,abs(c.ride.w))*(1.-smoothstep(1.,14.,length(uv-c.ride.xy)));
   foam*=1.-.982*awning*(1.-.71*nearbyJet);
   let micro=cloudN(uv*vec2f(8.61,14.11)+vec2f(1.15,-1.23)*t+1.32*speck);
   let shimmer=smoothstep(.664,.832,.22*rippled+.38*micro+.14*speck+.26*silk.y+.118*wave.w);
   let lightPath=sin(vec3f(bed.x*4.2+bed.y*2.3,bed.y*7.17,bed.x*8.42-bed.y*1.44)+
                      vec3f(.88,-.74,.96)*t+vec3f(2.7*eddy,2.31*current,2.73*rippled));
   let ridge=max(lightPath.x,max(lightPath.y,lightPath.z));
   let caustic=1.-smoothstep(.017,.303,2.*ridge-lightPath.x-lightPath.y-lightPath.z+
                        min(lightPath.x,min(lightPath.y,lightPath.z)));
   let aqua=mix(vec3f(.00035,.055,.079),vec3f(.007,.477,.528),smoothstep(.236,.78,.56*rippled+.44*eddy))
             +vec3f(.051,.294,.232)*caustic*(.24+1.05*micro)+vec3f(2.13,2.55,2.684)*shimmer*shimmer;
   water=mix(water,aqua,aperture);
   let roofAt=p.xz+r.xz*((8.46-p.y)/max(.11,r.y));
   let pitchZ=abs(fract((roofAt.y-98.456)/4.298+.5)-.5)*4.298;
   let pitchX=min(abs(roofAt.x-20.82),abs(roofAt.x-27.29));
   let lamps=1.-smoothstep(.1,.55,length(vec2f(pitchX,pitchZ)));
   let rails=1.-smoothstep(.013,.18,min(abs(roofAt.x-19.33),abs(roofAt.x-28.54)));
   let roof=(1.-smoothstep(27.8,30.,roofAt.x))*(1.-smoothstep(16.,19.,abs(roofAt.y-113.5)));
   let ceiling=vec3f(.041,.176,.21)*(.55+.86*rippled)+vec3f(4.8,3.46,1.84)*(lamps+rails*.47);
   let opening=vec3f(.044,.225,.34)+vec3f(.82,1.07,1.18)*smoothstep(.64,.9,rippled+.2*wave.w);
   mirror=mix(mirror,mix(opening,ceiling,roof),.92*awning);
   let dockAt=p.xz+r.xz*(.39/max(.072,r.y));
   let dockGap=abs(fract((dockAt.y-104.)*.125)-.5)*8.;
   let fender=(1.-smoothstep(1.03,1.31,dockGap))*(1.-smoothstep(4.59,4.95,abs(dockAt.x-22.52)));
   let edgeGap=abs(fract((p.z-104.)*.125)-.5)*8.;
   let edge=(1.-smoothstep(1.08,1.63,edgeGap))*(1.-smoothstep(4.55,5.1,abs(p.x-22.52)));
   // Dark hull at the waterline, then a broken orange cowl reflected
   // just beyond it. The empty berth remains empty when a rider departs.
   let lane=clamp(floor((p.z-100.)*.125),0.,2.);
   let occupied=select(1.,0.,abs(c.land.y-lane-1.)<.3);
   let centre=vec2f(23.,104.+8.*lane);
   let hullDist=length((p.xz-centre)*vec2f(.463,1.195));
   let ski=occupied*(1.-smoothstep(.85,1.25,hullDist));
   let cowling=p.xz+r.xz*(.51/max(.094,r.y));
   let stripe=length((cowling-centre)*vec2f(.544,1.52));
   let paint=occupied*(1.-smoothstep(.66,1.1,stripe));
   let echoPaint=mix(vec3f(.019,.04,.054),vec3f(1.06,.198,.022),.32+.68*rippled);
   mirror=mix(mirror,echoPaint,.86*paint*awning);
   mirror=mix(mirror,vec3f(.013,.035,.048),.87*max(fender,ski)*awning);
   shade=mix(shade,.92-.54*max(edge,ski),awning);
   water+=awning*(paint*vec3f(.091,.018,.002)+vec3f(.027,.081,.074)*(micro-.46));
   water+=vec3f(.14,.34,.39)*awning*max(edge,ski)*smoothstep(.62,.82,speck);
   ${marinaWGSL}
  }
 }
 // A broad, cool lobe follows the sky. Short facets produce narrow
 // sun flashes in its centre and broken highlights on the crest line.
 let flash=clamp(dot(r,blueSun),0.,1.);
 let steep=length(slopeVec);
 let steepness=smoothstep(.042,.197,steep);
 let glitterFilter=1.-smoothstep(.12,.57,seaFootprint);
 let dusk=nightfall();
 // Broaden the reflected disc as capillary waves become smaller than a
 // pixel. Keep the same integrated highlight as it spreads over the sea.
 let turbulence=.48*silk.x+.18*silk.y+.34*speck;
 let glints=smoothstep(.49,.823,mix(eddy,turbulence,glitterFilter)+.14*(breakers-.5));
 let widthSun=.00119+.0097*(1.-glitterFilter);
 let pointSun=widthSun/(widthSun+1.-flash);
 let discSun=pointSun*pointSun*(.0078/widthSun);
 let aureole=.037/(1.037-flash);
 let glint=discSun*(.31+2.65*glints)+aureole*aureole*(.13+.78*glints);
 // A tilted face looking below the horizon sees another wave. Let its
 // dark back separate the lit, fast-moving lip from the next trough.
 let viewEdge=1.-facing;
 let edge2=viewEdge*viewEdge;
 let fresnel=.0204+.913*edge2*edge2*viewEdge;
 let clearRay=smoothstep(-.085,.037,above);
 let dayMirror=mirror*vec3f(.55,.966,.957)*(.157+.843*clearRay);
 let ridgeLight=smoothstep(.025,.38,facing)*closeSea*crest;
 let waveFace=clamp(.47+2.43*dot(n-up,blueSun)+.28*wave.w,.0,1.);
 let depthTint=vec3f(.0002,.087,.081)*(.21+.86*waveFace);
 let scattered=vec3f(.0002,.169,.126)*crest*(.14+.99*steepness)*(.25+.87*viewEdge)
              +vec3f(.001,.193,.137)*ridgeLight*(.39+.99*speck);
 let bodyLight=clamp(.86+.285*wave.w+.56*(eddy-.5)+.63*(waveFace-.5),.22,1.61);
 let bodySea=water*mix(vec3f(.84,1.,1.06),vec3f(.26,.82,.87),closeSea)+depthTint*closeSea;
 let colour=mix(bodySea*bodyLight+scattered,dayMirror,fresnel);
 // An overcast strip at the waterline stretches across the facets that
 // see it. A few sun-facing facets produce a much finer, white flash.
 let sideFlash=clamp(.62+.63*dot(blueSun.xz,r.xz),.19,1.);
 let horizonBand=1.-smoothstep(.009,.067+.028*(1.-glitterFilter),abs(above-.041));
 let litCrest=smoothstep(.015,.135,steep)*(.4+.6*crest);
 let streak=horizonBand*litCrest*(.27+.73*sideFlash)*(.13+1.14*glints)*glitterFilter;
 let glimmerSignal=.53*silk.x+.17*silk.y+.30*speck+.083*(breakers-.5)+.079*(eddy-.5);
 let fleck=smoothstep(.688,.848,glimmerSignal)*smoothstep(.052,.177,steep)*(.39+.61*sideFlash);
 let fizz=mix(.032*glints*steepness,fleck,glitterFilter)*(1.-smoothstep(94.,217.,dist))*(1.-.48*smoothstep(.26,.58,groundEye));
 // The broad solar corridor is resolved by groups of neighbouring slopes,
 // rather than one independent, high-energy sparkle on every wave pixel.
 let pathN=normalize(eye+blueSun);
 let skyFacet=dot(pathN,n);
 let facetLight=smoothstep(.846,.999,skyFacet)*smoothstep(.44,.73,glints+.15*crest);
 let broad=facetLight*facetLight*(.27+1.38*speck);
 let gleam=(vec3f(1.,.932,.82)*(glint+broad)+vec3f(.75,.954,1.1)*streak+
            vec3f(.987,1.031,1.073)*fizz*fizz*(3.87+3.16*crest))*sunlightPower();
 var surface=mix(colour+gleam,vec3f(.78,.961,1.088)*(.80+.36*eddy),clamp(foam,0.,.99))*shade;
 if(zombieNight()){
  let fire=obGlow();
  let ember=1.-smoothstep(.616,.765,dusk);
  let silver=smoothstep(.786,.997,dusk);
  let key=vec3f(1.43,.417,.076)*ember+vec3f(.143,.278,.51)*silver;
  let blue=mix(vec3f(.014,.038,.119),vec3f(.395,.352,.475),fire);
  let trail=key*((glint*.71+.315*broad)*(.35+.65*clearRay)+.53*streak);
  let bodyAtDusk=bodySea*bodyLight+scattered;
  let reflected=mirror*mix(.37,.88,viewEdge)*(.19+.81*clearRay);
  let dark=mix(bodyAtDusk*blue,reflected,fresnel)+trail;
  surface=mix(dark,vec3f(.78,.961,1.088)*(.8+.36*eddy)*blue,clamp(foam,0.,.99))*shade;
 }else{
  ${sunsetSeaWGSL}
  surface*=mix(vec3f(1.),vec3f(.036,.067,.133),dusk);
 }
 if(dot(eye,up)<0.){surface=mix(vec3f(.003,.122,.163),surface,.27);}
 return vec4f(mix(surface,aerial(surface,p),.46*smoothstep(97.,850.,dist)),1.);
`;
