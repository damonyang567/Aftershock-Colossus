export const odCabinWGSL = `
const odHotelLevels=array<f32,9>(15.,18.5,22.,25.5,29.,34.,37.,40.5,44.);
const odHotelStations=array<f32,20>(-141.,-130.,-116.,-113.,-101.,-80.,-73.,-67.,-30.,-24.,24.,31.,55.,62.,104.,112.,127.,135.,143.,158.);
const odHotelOffsets=array<f32,9>(0.,-.14,-.18,-.03,.16,.36,.58,.81,1.);
const odHotelTail=array<vec4f,7>(
 vec4f(28.8,158.,1.,0.),vec4f(28.1,168.,.99,.14),vec4f(26.5,174.,.92,.38),
 vec4f(24.,178.,.72,.69),vec4f(19.5,181.,.39,.92),vec4f(15.,182.,.09,1.),vec4f(0.,182.,0.,1.));
// The hotel steps inward at its after end. Project along the actual
// bevelled segment, including the extra setback of the upper levels.
fn odHotelAft(i:u32,inset:f32,depthM:f32)->vec2f{
 let station=odHotelTail[i];
 let aft=clamp((station.y-143.)/31.,0.,1.);
 let taper=vec2f(select(1.+aft*1.05,0.,i==6u),aft*8.);
 return station.xy-inset*taper-depthM*station.zw;
}
fn odCabinWindows(p:vec3f,n:vec3f,v:vec3f,word:u32,shade:f32,dist:f32)->vec3f{
 let floorIndex=(word>>9u)&7u;
 let j=min(24u,(word>>4u)&31u);
 let rooms=max(1.,f32(word&15u));
 let y=p.y-odHotelLevels[floorIndex];
 let hh=odHotelLevels[floorIndex+1u]-odHotelLevels[floorIndex]-.34;
 let guard=(word&4096u)==0u;
 var width=1.;
 var pos=0.;
 var axis=vec2f(0.,1.);
 if(j<18u){
  let z0=odHotelStations[j];
  width=(odHotelStations[j+1u]-z0)/rooms;
  pos=p.z-z0;
 }else{
  let climb=select(clamp((y-.075)/(hh-.075),0.,1.),0.,guard);
  let inset=mix(odHotelOffsets[floorIndex],odHotelOffsets[floorIndex+1u],climb);
  if(j==18u){
   // The very first setback already shortens the side run at station 19.
   width=(15.-inset*(15.*8./31.))/rooms;
   pos=p.z-143.;
  }else{
   let depthM=select(2.52,.175-.2*y,guard);
   let a=odHotelAft(j-19u,inset,depthM);
   let b=odHotelAft(j-18u,inset,depthM);
   let span=length(b-a);
   axis=(b-a)/span;
   width=span/rooms;
   pos=dot(vec2f(abs(p.x),p.z)-a,axis);
  }
 }
 let along=clamp(pos/width,0.,rooms-.0003);
 let bay=floor(along);
 let x=fract(along);
 // Sliding glass returns an attenuated image of the sea under the slab.
 // The position of its horizon varies continuously as the viewer banks.
 let r=reflect(-v,n);
 let noV=clamp(dot(n,v),.08,1.);
 let rim=1.-noV;
 let aa=clamp(.00093*dist/(width*noV),.002,.105);
 let rayY=odWorldDir(r,vec3f(0.,odFrames[46].xy)).y;
 let day=smoothstep(-.025,.046,rayY);
 let line=1.-smoothstep(.0,.048,abs(rayY-.045));
 let water=mix(vec3f(.011,.084,.123),vec3f(.007,.033,.072),smoothstep(-.71,-.045,rayY));
 let glare=mix(water,vec3f(.186,.316,.437),day)+vec3f(.10,.15,.14)*line;
 if(guard){
  let joint=1.-smoothstep(.004,.009+aa,abs(fract(x*2.+.5)-.5));
  let heel=1.-smoothstep(.07,.28,y);
  let cap=smoothstep(.676,.715,y);
  let ocean=mix(vec3f(.039,.116,.147),glare,.55+.36*rim);
  let rail=ocean*(1.05-.43*heel-.20*shade)+vec3f(.121,.118,.079)*smoothstep(.17,.5,y)*(1.-shade);
  var railTint=vec3f(1.);
  if(zombieNight()){railTint=mix(vec3f(.084,.157,.272),vec3f(.58,.332,.275),obGlow());}
  return mix(rail,vec3f(.33,.42,.455),max(.63*joint,.58*cap))*railTint;
 }
 let cell=vec3f(bay+f32(j)*13.,f32(floorIndex),sign(p.x));
 var u=fract(cell*vec3f(.1031,.1030,.0973));
 u+=dot(u,u.yzx+33.33);
 let seed=fract((u.xxy+u.yzz)*u.zyx);
 // Project through the linen to the fitted wall beyond. Work in metres
 // so the furniture stays at the same height under the tall transoms.
 let side=select(1.,-1.,seed.z>.5);
 let viewU=dot(axis,vec2f(sign(p.x)*v.x,v.z));
 let slope=vec2f(viewU*side,v.y)/noV;
 let paneAt=vec2f((x-.5)*side*width,y);
 let linen=paneAt-.37*slope;
 let edge=linen.x/width+.49;
 let opening=.065+.91*seed.x*seed.x;
 let hem=min(edge-opening,.91-edge+.065*seed.y);
 let drape=1.-smoothstep(-aa,.017+aa,hem);
 let flutes=cos(edge*width*21.);
 let pleat=mix(1.,.93+.22*flutes+.097*flutes*flutes,1.-smoothstep(.012,.067,aa));
 let light=1.-smoothstep(.87,.981,seed.z);
 let warm=smoothstep(.743,.828,seed.y);
 let fabric=mix(vec3f(.053,.086,.098),vec3f(.31,.299,.246),seed.z)*pleat;
 let coffers=1.-smoothstep(.74,.98,linen.y/hh);
 let wall=paneAt-1.48*slope;
 let lampAt=wall-vec2f(width*(.145+.115*seed.z),1.47);
 let dwell=lampAt*vec2f(1.25,1.68);
 let pool=warm/(1.+dot(dwell,dwell));
 let bounce=clamp((.5*width-abs(wall.x))*.84,0.,1.);
 var inside=mix(vec3f(.009,.017,.024),vec3f(.114,.102,.076),
   bounce*(.38+.62*seed.y))+vec3f(.305,.137,.033)*pool*pool;
 // Mount a framed print or smoked screen over a walnut console. Its
 // projecting lip, lamp stem and shade share one plane to keep contact.
 let blur=aa*width;
 if(drape<1. && blur<.36){
  let art=wall-vec2f(-.092*width,1.68);
  let border=max(abs(art.x)-min(.17*width,.79),abs(art.y)-.425);
  let printColor=select(vec3f(.047,.106,.119),vec3f(.31,.265,.18),art.y>-.065);
  let panel=select(vec3f(.004,.009,.014),printColor,seed.y>.46);
  let framed=mix(panel,vec3f(.034,.021,.014),smoothstep(-.064-blur,-.064+blur,border));
  let picture=mix(inside,framed,1.-smoothstep(-blur,blur,border));
  let cabinet=max(abs(wall.x-.035*width)-.305*width,abs(wall.y-.72)-.22);
  let wood=select(vec3f(.035,.018,.012),vec3f(.195,.121,.062),wall.y>.875);
  var fitted=mix(picture,wood,1.-smoothstep(-blur,blur,cabinet));
  let stem=max(abs(lampAt.x)-.028,abs(lampAt.y+.30)-.24);
  let hood=max(abs(lampAt.x)-.215+lampAt.y*.29,abs(lampAt.y)-.15);
  let brass=vec3f(.195,.115,.044)*(.037/(.037+blur));
  fitted=mix(fitted,brass,1.-smoothstep(-blur,blur,stem));
  let milk=vec3f(.246,.213,.158)+vec3f(1.37,.65,.22)*warm;
  fitted=mix(fitted,milk,1.-smoothstep(-blur,blur,hood));
  inside=mix(fitted,inside,smoothstep(.12,.36,blur));
 }
 let curtain=fabric*(.56+.26*light)+vec3f(.243,.119,.051)*pool;
 let lintel=.26+.74*coffers;
 let behind=mix(inside,curtain,drape)*lintel;
 let sea=(.28+.49*rim*rim)*mix(glare,water,.67*smoothstep(.61,.96,y/hh));
 // The recessed jamb shades the linen while the glass still catches sky.
 let reveal=smoothstep(.0,.07,min(x,1.-x));
 var window=behind;
 var reflectSea=sea;
 if(zombieNight()){
  // Keep each lamp tied to its own bay. Only its sea reflection fades
  // with the sky, so the passenger rows stay readable from the water.
  let glow=obGlow();
  let occupied=mix(vec3f(.145,.203,.318),vec3f(1.94,1.33,.89),warm);
  window*=mix(occupied,vec3f(.98,.77,.60),.58*glow);
  reflectSea*=mix(vec3f(.044,.079,.148),vec3f(.67,.331,.258),glow);
 }
 let body=window*(.63-.24*rim)*(.48+.52*reveal)+reflectSea*(.76+.24*reveal);
 let jamb=min(abs(x-.5),min(x,1.-x));
 let mullion=(1.-smoothstep(.008,.013+aa,jamb))*(.018/(.018+aa));
 let frame=vec3f(.162,.196,.199)*(.92-.54*shade);
 return mix(body,frame,mullion)*(1.-.47*smoothstep(.87,1.,y/hh));
}
`
