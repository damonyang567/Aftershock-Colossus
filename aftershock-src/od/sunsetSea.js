// Keep the low sun and both wave trains in the same frame as the sea.
// The two long waves also displace the surface. A sharper second harmonic
// concentrates their reflected light on the windward shoulder.
export const sunsetSeaWGSL=`
 if(c.sea.x>.1){
  let evening=smoothstep(.1,12.,c.sea.x);
  let swellPhase=vec2f(-.073,.279)*uv.x+vec2f(.274,-.158)*uv.y-vec2f(1.668,1.773)*t+vec2f(1.25,.77)*(current-.5);
  let waves=sin(swellPhase);
  let waveFace=cos(swellPhase);
  let reach=smoothstep(28.9,46.,max(abs(uv.x),abs(uv.y)-147.));
  let filterLong=1.-smoothstep(.97,9.4,seaFootprint);
  let fetchUV=vec2f(.077*uv.x+.021*uv.y,-.084*uv.x+.308*uv.y);
  let squall=odWind(fetchUV+vec2f(.091,-.493)*t+vec2f(.44*current,.37*eddy));
  let response=1.-smoothstep(.46,3.7,seaFootprint);
  let facetsWind=vec2f(.044*squall.y-.029*squall.z,.016*squall.y+.084*squall.z);
  // Faster, oblique wave groups outrun their own foam patches.
  let groupPhase=vec2f(.267,-.414)*uv.x+vec2f(.424,.235)*uv.y-vec2f(2.218,2.163)*t+
    vec2f(3.6*current+2.1*breakers,2.3*current+1.8*eddy);
  let group=sin(groupPhase);
  let rake=cos(groupPhase)*response;
  let crossChop=vec2f(.047*rake.x-.046*rake.y,.074*rake.x+.026*rake.y);
  let breaking=waves.x+.38*waves.y+.91*(squall.x-.5)+.29*group.x+.24*group.y;
  let lip=smoothstep(.22,1.31,breaking);
  let roll=waveFace*vec2f(.37,.24)*(1.+.55*waves)*filterLong*(.36+.64*reach);
  let swellSlope=vec2f(dot(roll,vec2f(-.073,.279)),dot(roll,vec2f(.274,-.158)));
  let stormSlope=slopeVec*(1.21+.69*lip)+rollers*.58+facetsWind*response+swellSlope+crossChop;
  let stormN=normalize(up-vec3f(stormSlope.x,0.,stormSlope.y));
  let incident=reflect(-eye,stormN);
  let away=odWorldDir(incident,c.sea.xyz);
  let sunAxis=odEveningSun(c.sea.x);
  let directional=clamp(dot(away,sunAxis),0.,1.);
  let grazing=1.-clamp(dot(stormN,eye),0.,1.);
  let sunAir=odLagoonHour(away,1.65,c.sea.x);
  let airLuma=dot(sunAir,vec3f(.242,.657,.101));
  let skyColour=sunAir/(1.+2.84*airLuma);
  let roughSea=.73+.29*breakers+.26*wave.w+.37*(eddy-.5)+.39*response*(squall.x-.5);
  let deepTint=vec3f(.001,.018,.031)+water*vec3f(.068,.027,.044);
  let swash=clamp(.42*lip+.17*eddy+.18*speck+.14*breakers+.19*response*(squall.x-.5),0.,1.);
  let waveGlow=vec3f(.001,.069,.076)*swash*swash*(.31+.77*steepness);
  let facet=smoothstep(-.16,.18,.128*wave.w+.82*dot(stormSlope,vec2f(.65,-.76)));
  let whiteEdge=(1.-smoothstep(.015,.16,abs(away.y-.043)))*(.18+.82*facet);
  let reflection=(.024+.236*fresnel+.118*grazing)*(.23+.76*swash+.33*steepness);
  let shadowSide=1.-.8*treeLine*(1.-smoothstep(.12,.35,away.y));
  let trough=.77+.23*smoothstep(-.9,.48,breaking);
  let diffuseSea=deepTint*max(.13,roughSea)*(.44+.77*facet)+waveGlow;
  var seaAtDusk=(diffuseSea+skyColour*reflection*shadowSide+vec3f(.048,.072,.085)*whiteEdge)*shade*trough;
  // A low solar altitude stretches the highlight along the optical axis.
  // Broad reflections of the cloud gap surround tiny amber capillary flashes.
  if(directional>.47){
   let across=away.x*sunAxis.z-away.z*sunAxis.x;
   let along=away.y-sunAxis.y;
   let spread=.015+.021*(1.-glitterFilter)+.028*groundEye;
   let dis=across*across/(spread*spread)+along*along*13.8;
   let path=1./(1.+dis);
   let airPath=directional*directional*directional;
   let light=vec3f(1.,.32,.047)*airPath*shadowSide;
   let cap=clamp(.087+.97*swash+.21*steepness+.14*wave.w,0.,1.);
   let facets=mix(.2+.55*breakers,smoothstep(.23,.88,cap),.48+.41*glitterFilter);
   let ribbon=path*path*(.12+4.82*facets*facets)+path*.079;
   let disc=pow(directional,1440.)*(.5+9.4*facets);
   let direct=smoothstep(1.2,8.7,hull)*smoothstep(.16,.84,shade)*smoothstep(-.16,.035,away.y);
   seaAtDusk+=light*direct*(ribbon+disc);
  }
  // Mirror the occupied cabin band, clipped to the ship side. The ray
  // travels through a moving wave normal to the window, so this copper
  // shimmer only appears under the exposed illuminated terraces.
  let wall=abs(p.x)-26.3;
  let inbound=-sign(p.x)*incident.x;
  if(wall>.1&&wall<68.&&inbound>.055&&abs(p.z)<183.){
   let travel=wall/inbound;
   let hit=p.yz+incident.yz*travel;
   let cabinBand=smoothstep(15.,18.,hit.x)*(1.-smoothstep(40.,44.,hit.x));
   let extent=smoothstep(-136.,-111.,hit.y)*(1.-smoothstep(148.,166.,hit.y));
   let ledge=abs(fract((hit.x-15.)/3.5)-.56);
   let curtain=abs(fract((hit.y+2.)/3.72)-.5);
   let room=(1.-smoothstep(.057,.297,ledge))*(1.-smoothstep(.111,.461,curtain));
   let shine=.017+.345*room*(.19+.81*squall.x);
   let reach=(1.-smoothstep(4.,58.,travel))*cabinBand*extent;
   seaAtDusk+=vec3f(1.,.332,.055)*shine*reach;
  }
  // A ragged cap tears along one shoulder of a travelling wave. The
  // interrupted line and the trailing spindrift share that crest phase.
  let tear=.63*(squall.x-.5)+.53*(eddy-.5)+.46*(speck-.5);
  let segment=cloudN(fetchUV*vec2f(3.28,2.61)+vec2f(.22,-1.27)*t+vec2f(eddy,speck));
  let shard=(segment-.5)*response;
  let crestArc=waveFace.x-.41*waveFace.y+tear+.45*(breakers-.5)+.35*rake.x+.13*rake.y+.67*shard;
  let edgeWidth=.012+.051*smoothstep(.19,1.31,seaFootprint);
  let lace=1.-smoothstep(edgeWidth,.186+edgeWidth,abs(crestArc));
  let sheet=smoothstep(-.19,.05,crestArc)*(1.-smoothstep(.042,.49,crestArc));
  let comb=smoothstep(.62,1.29,breaking+.39*(current-.5)+.61*shard);
  let broken=smoothstep(.225,.70,.22*breakers+.36*eddy+.42*speck);
  let foamLine=comb*(.59*lace+.31*sheet)*(.17+.93*broken+.84*max(0.,shard));
  let trails=comb*smoothstep(.067,.51,crestArc)*(1.-smoothstep(.48,1.,crestArc));
  let lather=1.-smoothstep(.019,.153,abs(eddy-.51+.28*(speck-.5)+.21*wave.w));
  let thinLine=1.-smoothstep(.019,.185,abs(crestArc-.46+.27*shard));
  let laceTail=smoothstep(.35,.82,breaking+.28*group.x)*thinLine*lather;
  let streak=(foamLine+.34*trails*lather+.33*laceTail)*(.58+.42*reach)*(1.-smoothstep(.56,4.1,seaFootprint));
  let surge=clamp(foam+streak,0.,.998);
  let sunsetWhite=vec3f(.398,.521,.636)+vec3f(1.,.254,.034)*pow(directional,13.)*.92;
  seaAtDusk=mix(seaAtDusk,sunsetWhite*(.55+.66*eddy)*shade,surge);
  surface=mix(surface,seaAtDusk,evening);
 }
`;
