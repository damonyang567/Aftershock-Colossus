export const hullPaintWGSL=`
// A broad, cold transfer of sea light over the flared shell. The moving
// reflected ridges decrease rapidly above the load line. Projection follows
// the bow, so neither welds nor ripples acquire a seam at the stem.
fn odHullPaint(p:vec3f,n:vec3f,v:vec3f,colour:vec3f,base:vec3f,t:f32)->vec3f{
 let enamel=smoothstep(.29,.65,min(base.x,base.z));
 if(enamel<.02){return colour;}
 let bow=smoothstep(138.,164.,-p.z);
 let height=p.y;
 let plate=p.z+.38*abs(p.x);
 let reach=length(camera.at-p);
 let edge=1.-clamp(dot(n,v),0.,1.);
 let sea=1.-smoothstep(2.,17.8,height);
 let rise=smoothstep(3.5,23.4,height);
 let nose=smoothstep(.32,.69,-n.z);
 let glaze=smoothstep(.11,.76,-n.y+.18*bow);
 let shade=mix(.785,.505,bow)*(.88+.17*nose-.19*glaze);
 let upper=mix(.96,.42,smoothstep(13.2,26.,height));
 let tint=mix(vec3f(.83,.902,1.041),vec3f(.76,.86,.961),rise);
 var steel=colour*tint*shade*mix(1.,upper,bow)+vec3f(.033,.049,.067)*base;
 // Slight oil-canning between the longitudinal frames breaks up the reflected
 // ocean. The tide seams stay fixed while water light moves across them.
 let q=vec2f(plate,height);
 let rib=sin(plate*2.87+.15*sin(height*1.6));
 let wide=odSoftField(q*vec2f(.65,.31)+vec2f(.36,-.11));
 let bend=.26*rib+.82*wide;
 let course=(height-.38+.042*bend)*.317;
 let shaft=plate*.091+.5*floor(course);
 let a=abs(fract(vec2f(shaft,course)+.5)-.5);
 let fw=min(.075,.002+reach*.000125);
 let seam=1.-smoothstep(.0,fw+.005,min(a.x*2.2,a.y));
 let weld=1.-smoothstep(.001,fw+.008,abs(fract(course+.488)-.5));
 let bead=mix(.035,.125,1.-smoothstep(18.,119.,reach));
 steel*=1.+.048*(bend-.4)+bead*(weld-.9*seam);
 let crown=pow(max(0.,1.-abs(n.z+.48)),6.)*(.26+.74*bow);
 steel+=vec3f(.061,.077,.089)*crown*base*(.56+.44*bend);
 if(sea>.001){
  let uv=vec2f(plate*.83+.062*height,.526*height);
  let wave=odSoftField(uv+vec2f(-.34*t,.12*t));
  let flow=odSoftField(uv*vec2f(2.13,1.84)+vec2f(wave+.3*t,-.09*t+1.51*wave));
  let band=sin(6.7*wave+7.1*flow+.66*height);
  let lace=pow(max(.0,band),8.)*(.26+.74*flow);
  let gloss=vec3f(.066,.105,.138)*(.34+wave*.45+.77*lace);
  let glitter=vec3f(.124,.137,.143)*lace*glaze;
  steel+=base*sea*(gloss+glitter)*(.63+.37*bow);
 }
 // The hawse shield throws a long soft shadow over salt streaks beneath
 // the anchor. Its two drainage slots line up with the cast-metal lips.
 if(p.z< -144.&&height<13.5){
  let d=p.z+153.5;
  let fog=odSoftField(vec2f(d*3.27,height*.629));
  let runoff=odSoftField(vec2f(d*16.3+.11*fog,height*.36));
  let slot=abs(abs(d+.025*fog)-1.19);
  let drain=(1.-smoothstep(.046,.224,slot))*(.25+.75*runoff);
  let rimShadow=(1.-smoothstep(1.14,1.91,abs(d-.14)))*smoothstep(4.67,6.38,height);
  let sheer=(1.-smoothstep(.0,1.96,abs(d)))*(.39+.61*runoff);
  let streak=smoothstep(3.36+1.28*fog,5.86,height)*(1.-smoothstep(5.95,6.26,height));
  let anchors=streak*(.14*sheer+.31*drain+.28*rimShadow);
  let port=min(min(abs(d+6.5),abs(d+4.5)),min(abs(d-2.5),abs(d-7.5)));
  let wall=smoothstep(10.72+1.35*fog,12.66,height)*(1.-smoothstep(12.71,12.9,height));
  let leaks=(1.-smoothstep(.46,.85,port))*wall*(.025+.15*runoff);
  steel*=1.-vec3f(.77,.89,.96)*(anchors+leaks);
  // Elongated specular breakup in the descending flare of the side. The
  // reflection is brighter here because it sees the full sunlit wake.
  let apron=smoothstep(4.2,13.1,-d)*(1.-smoothstep(.8,12.2,height));
  let caustic=pow(smoothstep(.26,.95,fog+.26*runoff),2.);
  steel+=base*vec3f(.147,.162,.169)*apron*caustic;
 }
 let lip=.05*edge*edge*edge;
 return mix(colour,steel+vec3f(.63,.76,.87)*lip,enamel);
}
`
