export const bridgeFinish = `
// The broad light-map penumbra is sampled separately. Follow the toe of
// the plinth here, including its recessed middle and clipped outer corners.
fn odBridgeFoot(x:f32,z:f32)->f32{
 let a=abs(x);
 if(z< -135.7&&a>6.6){
  return odFootFalloff(max(abs(a-9.18)-2.15,abs(z+136.6)-.575));
 }
 if(z< -136.45){
  if(x< -2.62){
   return odFootFalloff(max(abs(abs(x+4.53)-1.254)-.36,abs(z+139.84)-.19));
  }
  if(z> -138.18){
   return odFootFalloff(sqrt(odFootRadius2(x-1.165,z+137.35))-.44);
  }
  let u=a/.916;
  let v=(z+139.27)/.916;
  let rear=.52+.135417*max(0.,u-.53)+.013134*max(0.,u-1.01);
  let cheek=max(.75*(u-2.37)-.662*(v+.64),.646*(u-2.39)+.763*(v-.79));
  let edge=max(max(u-2.52,-v-.64),max(v-rear,cheek));
  return odFootFalloff(.916*edge);
 }
 let stepEdge=max(a-4.675,abs(z+133.49)-2.685);
 let chart=max(abs(a-6.65)-2.085,abs(z+121.9)-.905);
 let counter=max(abs(a-8.71)-4.145,abs(z+113.781)-.403);
 return odFootFalloff(min(stepEdge,min(chart,counter)));
}
// Broaden subpixel phosphor lines while preserving the area of the
// original Lorentzian. In close views the machined scale stays sharp.
fn odHelmTrace(q:f32,w:f32,pixel:f32)->f32{
 let width2=w*w+.17*pixel*pixel;
 return w*sqrt(width2)/(q*q+width2);
}
// The two flush LCD repeaters have separate sweep angles. Their dim
// cyan phosphor trace trails off behind the rotating range line. One test
// of the box the glass lies in: behind several, one inside another, the
// driver of a Pixel 10 refuses the program.
fn odHelmRadar(p:vec3f,n:vec3f,v:vec3f,base:vec3f,m:u32)->vec4f{
 let panel=vec2f(p.y-29.899,p.z+139.207);
 let uv=vec2f(p.x-sign(p.x)*1.47,dot(panel,vec2f(.8,-.6))-.348);
 let depth=dot(panel,vec2f(.6,.8))-.016;
 if(!(all(abs(vec3f(uv,depth))<vec3f(.585,.291,.017))&&n.y>.51&&n.y<.69&&n.z>.71&&(m==9u||m==12u))){return vec4f(0.);}
 let d=length(uv);
 let angle=camera.time*1.03+sign(p.x)*1.37;
 let sweep=vec2f(cos(angle),sin(angle));
 let line=dot(sweep,vec2f(-uv.y,uv.x));
 let ray=dot(sweep,uv);
 let pixel=min(.018,2.*distance(camera.at,p)*tan(.5*camera.fov)/(max(1.,camera.resolution.y)*max(.28,dot(n,v))));
 let trail=smoothstep(.0,.018,ray)*smoothstep(-.004,.002,line)*max(0.,1.-line*7.4);
 let beam=odHelmTrace(line,.0029,pixel)*smoothstep(-.003,.004,ray);
 let shineLCD=(.45*trail*trail+.92*beam)*(1.-smoothstep(.228,.24,d));
 let scan=odHelmTrace(odRoomRepeat(d,.059),.0016,pixel)*(1.-smoothstep(.238,.242,d));
 let vial=odRoomShine(abs(uv.x)-.394,.1)*odRoomShine(abs(uv.y)-.234,.043);
 let reticle=odHelmTrace(odRoomRepeat(uv.x,.025),.0034,pixel)*odRoomShine(abs(uv.y)-.242,.008);
 let glass=odRoomShine(uv.x-.81*uv.y+.4*reflect(-v,n).x,.082);
 return vec4f(base*vec3f(.56,.61,.52)+vec3f(.0,.91,.72)*(shineLCD+.177*scan+.39*vial*reticle)
   +vec3f(.001,.009,.013)+vec3f(.32,.63,1.)*(glass*.018),1.);
}
// Reflections live in bridge coordinates so they stay attached to the real
// curved light shelf, windscreen and controls as the ship rolls.
fn odHelmFinish(p:vec3f,n:vec3f,v:vec3f,base:vec3f,color:vec3f,m:u32)->vec3f {
 let x=abs(p.x);
 if(p.z>= -131.6||x>=11.){return color;}
 let eye=distance(camera.at,p);
 if(eye>=21.){return color;}
 let radar=odHelmRadar(p,n,v,base,m);
 // The transition to the chart room crosses a continuous teak tread.
 let near=(1.-smoothstep(11.,21.,eye))*(1.-smoothstep(-133.4,-131.6,p.z));
 let r=reflect(-v,n);
 let warm=vec3f(1.,.521,.201);
 let blue=vec3f(.32,.63,1.);
 let a=1.-clamp(dot(n,v),0.,1.);
 let grazing=a*a*a;
 let y=p.y-29.;
 let daylight=1.-smoothstep(8.,11.,x);
 let reach=clamp((3.47-y)/max(.075,r.y),0.,13.);
 let bay=p.xz+r.xz*reach;
 let ring=bay.y+142.29-.037*bay.x*bay.x;
 let band=(odRoomShine(ring,.049)+odRoomShine(ring-1.21,.072))*smoothstep(.03,.21,r.y);
 let gleam=odRoomShine(odRoomRepeat(bay.x-.42,1.68),.098)*odRoomShine(ring+.41,.15);
 // Narrow specular streaks of the sunlit forward windows on rolled edges.
 let reflection=warm*(1.76*band+3.52*gleam);
 let shine=odRoomShine(dot(r,vec3f(.87,.08,.43))-.031,.035);
 let kicker=max(0.,dot(n,vec3f(-.76,.48,.43)));
 var rgb=color;
 if(m==2u){
   let brass=smoothstep(.035,.26,base.r-base.b);
   let spec=mix(vec3f(.86,.93,1.),vec3f(1.,.596,.231),brass);
   let strip=odRoomShine(r.x+.4*r.z-.041*p.x+.25,.041)+.37*odRoomShine(r.y+.15*r.x-.29,.063);
   let fold=odRoomShine(r.x+.6*r.z-.48,.11);
   let room=vec3f(.19,.26,.34)*smoothstep(.1,.88,r.y)+warm*.27*smoothstep(.18,.85,-r.y);
   rgb=color*(.22+.17*brass+.14*grazing)+spec*(room+reflection*.83+warm*(strip*2.53+shine*2.57)+blue*.34*fold);
   if(y>3.07){
     let arch=p.z+141.95-.037*p.x*p.x;
     let lampFalloff=odRoomShine(odRoomRepeat(p.x-.42,1.68),.102);
     let flare=lampFalloff*odRoomShine(arch-.91,.28);
     let jewel=odRoomShine(arch+.33,.166)+odRoomShine(arch-.859,.15);
     let seam=odRoomShine(odRoomRepeat(p.x,1.68),.007);
     let blueMetal=vec3f(.044,.087,.146)*(.9+.8*shine)*(.42+.58*n.z);
     let panel=smoothstep(-.21,-.04,arch)*(1.-smoothstep(.65,.81,arch));
     let ripple=odRoomShine(arch+.05*p.x-.23,.031)*odRoomShine(p.x-1.34,2.24);
     let sheen=blueMetal+warm*(.31*flare+.26*jewel+1.96*strip+.24*fold*fold);
     let brushed=rgb*vec3f(.15,.17,.21)+sheen;
     let lacquer=vec3f(.008,.027,.057)+brushed*vec3f(.29,.39,.5)+warm*(.015+.7*flare+1.34*ripple);
     rgb=mix(brushed,lacquer,panel)*(1.-.86*seam);
   }
   if(y<3.08&&p.z< -140.8){
     let pin=smoothstep(.87,1.2,y)*odRoomShine(y-2.41,.053)*odRoomShine(p.x+2.79,.24);
     rgb=rgb*.46+warm*(.086+.58*shine+pin*6.4);
   }
 } else if(m==4u&&y<.54&&n.y>.86){
   // The filtered grain, end plugs and caulk already come from odTeak.
   // Keep the light fan continuous across the polished command walk.
   let doorX=p.x-.67*max(.0,p.z+139.84)+4.53;
   let halo=odRoomShine(doorX,.54)*(1.-smoothstep(-135.3,-132.8,p.z));
   let fan=odRoomShine(doorX-.02,.198)*odRoomShine(p.z+138.4,1.425);
   let dark=1.-smoothstep(2.13,2.65,x);
   let shadow=1.-.42*dark*(1.-smoothstep(-138.46,-137.87,p.z));
   let doorGlow=odRoomShine(doorX-.15,.04)*odRoomShine(p.z+138.05,1.6);
   rgb=(color*vec3f(.6,.48,.38)+warm*(.59*halo+2.13*fan)+vec3f(2.96,2.28,1.69)*doorGlow+reflection*(.05+.037*grazing))*shadow;
 } else if(m==4u){
   let polish=odRoomShine(dot(r,vec3f(.58,.334,.742))-.19,.038);
   rgb=color*vec3f(.91,.57,.31)+warm*(.014+.086*kicker+.494*polish+1.46*grazing*shine)+reflection*.21;
 } else if(m==11u){
   let rim=pow(max(0.,dot(r,vec3f(-.369,.414,-.831))),16.);
   rgb=color*vec3f(.4,.66,.9)+blue*(.011+.037*kicker)+reflection*(.026+.21*grazing)
     +warm*(.13*rim+.34*grazing*kicker)+vec3f(.084,.118,.16)*shine*.24;
   if(p.z> -137.84&&p.z< -136.52&&p.x>.56&&p.x<1.77){
     let welt=odRoomShine(odRoomRepeat(y-.764,.24),.008);
     let contour=odRoomShine(abs(p.x-1.165)-.279,.037);
     let roll=smoothstep(.052,.41,abs(p.x-1.165));
     let stitch=smoothstep(.004,.009,odRoomRepeat(p.x*.85+p.z*.741,.024));
     rgb=rgb*(1.-.28*roll-.41*welt+.31*contour)+vec3f(.017,.025,.041)*contour+warm*.082*welt*stitch;
   }
 } else if(m==9u||m==12u){
   let counter=1.-smoothstep(2.56,2.62,x);
   let apron=1.-smoothstep(1.02,1.42,abs(p.z+139.22));
   let helm=counter*apron*(1.-smoothstep(1.44,1.55,y));
   let dark=1.-smoothstep(.04,.24,base.r);
   let spill=odRoomShine(p.x+2.52,.199)*odRoomShine(y-.62,.65)*odRoomShine(p.z+139.16,.83);
   let trim=odRoomShine(y-.084,.15);
   let lacquer=reflection*(.032+.165*grazing)+warm*((.058+.16*grazing)*shine+.035*kicker);
   rgb=color*(.46+.22*dark)+base*(warm*(.29*kicker)+blue*.048);
   rgb+=lacquer+warm*helm*(.92*spill+.046*trim)+blue*helm*.033*max(0.,n.y);
   if(helm>.1&&n.y>.96&&abs(y-.871)<.003){
     let gauge=distance(p.xz,vec2f(0.,-139.108));
     let wheel=abs(x-1.426);
     let shift=length(max(vec2f(0.),abs(p.xz-vec2f(.68,-138.94))-vec2f(.222,.124)));
     let buttons=length(max(vec2f(0.),vec2f(wheel-.44,abs(p.z+139.026)-.1)));
     let occlusion=min(min(buttons,shift),gauge-.19);
     let port=odRoomShine(p.x+2.41,.086)*odRoomShine(p.z+139.06,.714);
     rgb=rgb*(.19+.81*smoothstep(-.03,.084,occlusion))+warm*(.83*port+.024*shine);
   }
   if(y>3.08){
     let cove=odRoomShine(p.z+141.1-.037*p.x*p.x,.158)+odRoomShine(p.z+142.28-.037*p.x*p.x,.16);
     let beam=odRoomShine(odRoomRepeat(p.x-.42,1.68),.112);
     rgb=rgb*.4+warm*(.02+1.17*cove+beam*.4*odRoomShine(p.z+140.66-.037*p.x*p.x,.60))+blue*.086*shine;
     let score=odRoomShine(odRoomRepeat(p.x,1.68),.009);
     rgb*=1.-score*.62;
   }
   if(helm>.1&&n.z>.63&&y<.72&&base.r>.34){
     let line=odRoomShine(x-1.026,.004)+odRoomShine(x-2.04,.005);
     let edge=odRoomShine(x-2.24,.1);
     let vent=1.-smoothstep(.0,.08,max(abs(x-1.4)-.251,abs(y-.39)-.157));
     rgb=(rgb*vec3f(.88,.79,.84)+warm*(.36*edge+.037*odRoomShine(x-.68,.22)))*(1.-.84*line)*(1.-.68*vent);
     rgb*=(1.-.46*smoothstep(.452,.651,y))*(.61+.39*smoothstep(.022,.479,y));
     rgb+=warm*.27*odRoomShine(x-2.307,.018)*odRoomShine(y-.47,.24);
     rgb*=1.+.085*(odSoftField(p.xy*vec2f(57.,5.))-.5);
   }
   // Remove heat through a pair of grilles on the forward cabinet face.
   if(helm>.1&&n.z<-.78&&p.z< -139.71){
     let rail=abs(x-1.308);
     let aperture=max(rail-.507,abs(y-1.124)-.151);
     let vent=1.-smoothstep(-.006,.01,aperture);
     let louver=odRoomShine(odRoomRepeat(y,.042),.005);
     let grille=vec3f(.002,.006,.012)+vec3f(.09,.126,.148)*louver;
     let rib=odRoomShine(aperture,.005);
     let slots=odRoomShine(odRoomRepeat(x,.864),.006)*smoothstep(.09,.17,y);
     rgb=mix(rgb*(1.-slots*.78),grille,vent)+vec3f(.123,.127,.149)*rib;
     let seam=odRoomShine(abs(y-.626),.004);
     rgb*=1.-seam*.71;
   }
   if(helm>.1&&base.r<.13&&n.y>.18&&y>.83){
     let speckle=odSoftField(p.xy*138.+p.z*vec2f(177.,-103.));
     let grain=(speckle-.5)*(.22+.23*grazing);
     rgb=rgb*(.69+grain)+vec3f(.0,.009,.016);
   }
   if(x>2.73&&x<3.71&&p.z< -139.37&&p.z> -139.78){
     let key=odRoomShine(x-3.23,.147)*odRoomShine(y-1.644,.53);
     let rose=odRoomShine(x-3.189,.125)*odRoomShine(y-1.644,1.28);
     let wallGrain=odSoftField(p.xy*vec2f(94.,36.))-.5;
     rgb=rgb*(.71+wallGrain*.063)+warm*(key*.49+rose*.17);
     rgb*=.58+.42*smoothstep(0.,.14,y);
   }
   if(radar.w>0.){rgb=radar.xyz;}
 }
 let luma=dot(rgb,vec3f(.23,.66,.11));
 // Preserve the black enamel in the jambs and the angular highlights of
 // the brass fittings. The room applies its common response after this.
 let film=mix(vec3f(luma),rgb,1.115)*(.89+.24*smoothstep(.018,.12,luma)+.62*smoothstep(.26,.88,luma));
 return mix(color,max(vec3f(0.),film),near*daylight);
}
`;
