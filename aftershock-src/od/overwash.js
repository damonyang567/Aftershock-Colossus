// Every strip is constructed in the live gravity frame of the listing ship.
// Draw only in flood water. A multiple of 224 keeps the jet spray sequence
// unchanged as these extra ocean instances enter or leave the render.
export const overwashCount=224*18;
export const overwashWGSL=`
var<storage,read> odBreakLog:array<vec4f>;
fn odLaunchTrim(birth:f32,t:f32,trim:vec3f)->vec3f{
 let clock=t*8.;
 let sampleTime=birth*8.;
 let tick=floor(sampleTime);
 let i=u32(i32(tick)&31);
 let a=odBreakLog[i].xyz;
 // The most recent interval is still open. Use the live pose at its end.
 if(tick>=floor(clock)){
  return mix(a,trim,clamp((sampleTime-tick)/max(.0001,clock-tick),0.,1.));
 }
 return mix(a,odBreakLog[(i+1u)&31u].xyz,sampleTime-tick);
}
fn odBreakBeam(z:f32)->f32{
 let taper=clamp((-z-104.)/78.,0.,1.);
 let stern=clamp((z-147.)/35.,0.,1.);
 return 28.96*(1.-taper*taper*(.49+.51*taper)) - 12.*pow(stern,6.);
}
fn odScourSeed(n:f32)->vec4f{
 let a=fract((n+1.13)*vec4f(.1031,.11369,.13787,.09983));
 let b=a+dot(a,a.wzxy+29.31);
 return fract((b.xxyz+b.yzzw)*b.zywx);
}
fn odFloatRise(p:vec2f,t:f32,sink:f32,riding:bool)->f32{
 return odSeaRise(p,t,sink,riding,distance(camera.at.xz,p));
}
// Fit one plane through the water under the four quarters. Long hulls
// bridge short chop while loose boards follow it. Convert the two height
// differences to slopes along the gravity frame of the listing ship.
fn odRaftPlane(spot:vec2f,beam:vec3f,keel:vec3f,upY:f32,small:bool,t:f32,sink:f32,riding:bool)->vec3f{
 let arm=select(vec2f(1.48,3.42),vec2f(.29,.81),small);
 let across=arm.x*beam.xz;
 let along=arm.y*keel.xz;
 let a=odFloatRise(spot+across+along,t,sink,riding);
 let b=odFloatRise(spot-across+along,t,sink,riding);
 let c=odFloatRise(spot+across-along,t,sink,riding);
 let d=odFloatRise(spot-across-along,t,sink,riding);
 let slope=vec2f((a+c)-(b+d),(a+b)-(c+d))*(.25*upY)/arm;
 return vec3f(.25*(a+b+c+d),slope);
}
struct OdBreakFrame{
 trim:vec3f,launch:vec3f,lift:vec3f,runoff:vec3f,fw:vec3f,force:f32,litSide:f32,washSide:f32
}
struct OdBreakPoint{at:vec3f,amount:f32,detail:vec3f}
fn odBarrel(u:f32,h:f32,t:f32,b:OdBreakFrame)->OdBreakPoint{
 let z=-182.+u*65.;
 let side=odBreakBeam(z)*b.washSide;
 let y=odMean(vec2f(side,z),b.launch);
 // The bow shoulder hits a train of broad crests. Water climbs the
 // face, overturns and falls back on the seaward side of the barrel.
 let arch=smoothstep(.016,.224,u)*(1.-smoothstep(.405,.925,u));
 let power=b.force*smoothstep(2.,15.,y)*(1.-smoothstep(29.,44.,y))*smoothstep(0.,.076,u)*(1.-smoothstep(.812,1.,u));
 let swell=sin(.302*z-1.58*t+.89*b.washSide);
 let pulse=.851+.164*swell+.103*sin(.689*z+2.46*t+1.13*b.washSide);
 let crown=1.07+arch*(7.05+9.56*(1.-b.litSide));
 let bend=sin(2.32*h);
 let shape=.081*sin(1.17*z-3.42*t+b.washSide)+.074*sin(.827*z+1.77*t+h);
 let height=power*crown*(bend*pulse+h*shape);
 let charge=normalize(b.runoff-b.fw*(1.-smoothstep(0.,.695,u))*.91);
 let across=power*(9.11-17.86*h+11.52*h*h*h+1.14*swell+shape*3.16)*(.65+.48*arch);
 let pos=vec3f(side,odMean(vec2f(side,z),b.trim),z)+charge*across+b.lift*(height-.53);
 return OdBreakPoint(pos,power*(.12+.88*arch),vec3f(pulse,arch,shape));
}
`;
export const overwashVertex=`
  let lift=normalize(vec3f(trim.y,1.,-trim.z));
  let washSide=select(-1.,1.,(waterCell&1u)==0u);
  let force=smoothstep(1.,13.8,trim.x);
  let runoff=normalize(vec3f(washSide,-trim.y*washSide,0.));
  let fw=cross(runoff,lift)*washSide;
  let litSide=clamp(.52-trim.y*washSide*2.6,.18,1.);
  // Swept foam hugs the actual bow taper. The displaced front follows
  // the sinking end, so the stern can be dry while the bow goes under.
  if(waterCell<1024u){
   let along=(f32((waterCell/2u)%128u)+q.x)/128.;
   let width=(f32(waterCell/256u)+q.y)*.25;
   let z=-181.5+359.*along;
   let edge=odBreakBeam(z);
   let low=odMean(vec2f(washSide*edge,z),trim);
   let alive=smoothstep(-8.,2.4,low)*(1.-smoothstep(41.,58.,low));
   let depth=smoothstep(2.,22.,low);
   let drum=sin(z*.27-2.65*t)+.5*sin(z*.685+1.82*t);
   let point=vec3f(washSide*edge,low,z);
   let reach=(4.75+depth*8.+2.1*drum)*force*(.76+.41*litSide);
   let out=runoff*max(.005,alive)*(-.95+width*reach);
   let crest=(.62+.44*drum+.27*sin(1.02*z+2.1*t))*force;
   // The breaker rises along gravity. The underlying grid displacement
   // is vertical in ship coordinates, evaluated at the displaced crest.
   let h=.062+max(.04,crest)*sin(3.14159265*width);
   o.at=point+out+lift*h;
   o.at.y+=odFloatRise(o.at.xz,t,trim.x,odSea_jetLane(k)>0.);
   o.land=vec4f(z,width,alive*force,9.);
   o.ride=vec4f(washSide,drum,depth,0.);
   return o;
  }
  // Water from the pool gallery pours over the rail. Individual stream
  // lines accelerate with gravity. They disappear into the heaving sea.
  if(waterCell<1792u){
   let id=waterCell-1024u;
   let u=(f32((id/2u)%64u)+q.x)/64.;
   let turn=(f32(id/128u)+q.y);
   // The first strip is the deck, the next four are accelerating water.
   // The last strip starts just under the impact line and fans back up.
   let phase=clamp((turn-1.)*.25,0.,1.);
   let d=phase*(.79+.21*phase);
   let z=u*59.-32.;
   let lip=vec3f(washSide*27.81,44.23,z);
   let head=(lip.y-odMean(lip.xz,trim))*lift.y;
   let edge=smoothstep(.018,.221,u)*(1.-smoothstep(.744,.989,u));
   let load=smoothstep(3.,11.,trim.x)*smoothstep(.021,.122,-trim.y*washSide);
   if(load<.001){o.at=camera.at-camera.forward;o.land.w=10.;return o;}
   // At every point sample the state when this parcel left the rail.
   // This carries ribbons of heavy runoff down the arc at their true speed.
   let vy=.39;
   let seconds=(vy+sqrt(vy*vy+19.62*max(.012,head+.24)))/9.81;
   let age=d*seconds;
   let birth=t-age;
   let wave=.56*sin(.301*z+birth*1.32)+.29*sin(z*.86-birth*1.47)+.22*sin(1.96*z+.91*birth);
   let course=cloudN(vec2f(.144*z+14.51,.316*birth));
   let amount=load*edge*smoothstep(-.52,.69,wave+.13+course*.56)*smoothstep(-1.7,3.4,head);
   let x=age*(2.04+.38*wave+course*1.37)+1.15*sin(min(1.,age*1.98)*1.57);
   let y=.054+age*(vy-4.905*age);
   o.at=lip+runoff*x+lift*y+fw*d*(.42*wave+.21*sin(z*1.77+birth*1.72));
   if(turn<.5){
    let offset=select(8.98,13.05,washSide>0.);
    o.at=vec3f(washSide*offset,44.074+.052*course,clamp(z,-15.1,21.2));
   }
   // Both rows of the splash start at the same heaving impact line.
   // Leave the flight clock and all upstream curtain rows unchanged.
   if(turn>4.5){
    o.at.y+=odFloatRise(o.at.xz,t,trim.x,odSea_jetLane(k)>0.);
   }
   if(turn>5.5){
    let jet=cloudN(vec2f(z*.79,t*2.27));
    let energy=smoothstep(.1,18.,head)*(.19+.81*amount);
    let kick=(.89+2.78*jet)*energy;
    o.at+=runoff*(1.87+1.82*course)+fw*(jet-.5)*1.37+lift*(.41+kick);
   }
   o.land=vec4f(z,age,amount,10.);
   o.ride=vec4f(washSide,select(select(d,2.,turn>5.5),-1.,turn<.5),head,wave);
   return o;
  }
  // The two shoulders of the bow form a breaking, hollow barrel.
  // Each row turns outward under the lip so that even an edge-on view
  // sees thickness, a dark trough and a separate spray crown.
  if(waterCell<2368u){
   let id=waterCell-1792u;
   let u=(f32((id/2u)%48u)+q.x)/48.;
   let h=(f32(id/96u)+q.y)/6.;
   let breaker=OdBreakFrame(trim,trim,lift,runoff,fw,force,litSide,washSide);
   let lip=odBarrel(u,h,t,breaker);
   o.at=lip.at;
   o.land=vec4f(-182.+u*65.,h,lip.amount,11.);
   o.ride=vec4f(washSide,lip.detail);
   return o;
  }
  // Spray leaves in short, coherent jets. Use a fixed duration for each
  // jet, so changing trim cannot scrub a flying droplet backwards in time.
  if(waterCell<3360u){
   let seed=odScourSeed(f32(waterCell));
   let surge=waterCell<2912u;
   let group=odScourSeed(f32(waterCell/16u)+washSide*71.31);
   let stream=fract(group.x+.106*(seed.x-.5));
   let z=select(mix(-139.,147.,seed.x),-181.6+stream*46.3,surge);
   let side=odBreakBeam(z)*washSide;
   let level=odMean(vec2f(side,z),trim);
   let arch=smoothstep(.0,.256,stream)*(1.-smoothstep(.49,1.,stream));
   let plume=surge&&seed.w>.73;
   let crest=select(.62+3.87*seed.z,1.6+arch*(1.23+5.31*group.z+4.16*seed.z),surge);
   let rate=inverseSqrt(.81549*crest);
   let phase=t*rate+group.y+.29*(seed.y-.5);
   let birth=(floor(phase)-group.y-.29*(seed.y-.5))/rate;
   let launch=odLaunchTrim(birth,t,trim);
   let sea=odMean(vec2f(side,z),launch);
   let power=smoothstep(1.,13.8,launch.x);
   let gain=power*smoothstep(-3.,8.,sea)*(1.-smoothstep(select(38.,29.,surge),select(50.,43.,surge),sea));
   if(gain<=0.){o.at=camera.at-camera.forward;o.land.w=13.;return o;}
   let life=fract(phase);
   let bounce=4.*life*(1.-life);
   let start=vec3f(side,level,z);
   let jet=normalize(runoff-fw*(1.-stream)*.95);
   var origin=start+jet*(.63+seed.y*1.71);
   if(surge){
    // The rising shoulder sheds spray just before it curls over. Rebuild
    // row three at emission, including the mesh's linear station spacing.
    let light=clamp(.52-launch.y*washSide*2.6,.18,1.);
    let breaker=OdBreakFrame(trim,launch,lift,runoff,fw,power,light,washSide);
    let station=(z+182.)*(48./65.);
    let a=odBarrel(floor(station)/48.,.5,birth,breaker);
    let b=odBarrel((floor(station)+1.)/48.,.5,birth,breaker);
    let u=fract(station);
    let breaking=smoothstep(.07,.34,mix(a.amount,b.amount,u));
    origin=mix(origin,mix(a.at,b.at,u),breaking);
   }
   // The fixed period gives g*T*T/2 = 4*crest. Weaker launches fall
   // back early. Differentiate both wind drift and lift for the streak.
   let base=dot(origin-start,lift);
   let impulse=4.*crest*sqrt(gain)-base;
   let rise=life*(impulse-4.*crest*life);
   let acc=jet*(2.13+6.4*seed.w)+fw*(4.73*group.w-1.98+3.36*life);
   let pt=origin+acc*life+lift*rise;
   let radius=select(.32,select(1.82,.79,plume),surge);
   let sz=radius*(.62+.71*seed.y)*gain*smoothstep(0.,.27,min(bounce,(base+rise)/crest));
   let uv=q*2.-1.;
   let arc=acc+fw*(3.36*life)+lift*(impulse-8.*crest*life);
   let axis=vec2f(dot(arc,camera.right),dot(arc,camera.up));
   let line=axis*inverseSqrt(max(.0001,dot(axis,axis)));
   let spread=line*uv.y*(1.13+.59*seed.x)+vec2f(line.y,-line.x)*uv.x;
   o.at=pt+sz*(camera.right*spread.x+camera.up*spread.y);
   o.land=vec4f(uv,seed.z,13.);
   o.ride=vec4f(seed.x,life,seed.w,select(.0,clamp(bounce*.51+gain*crest*.049,.0,1.),surge));
   return o;
  }
 if(waterCell>=3360u){
  // Six rescue shells, then four pieces of flotsam from each broken cradle.
  // The release coordinate is on the ship, so the lower side lets go first.
  let bit=waterCell-3360u;
  let fragmentary=bit>=528u;
  let item=select(0u,(bit-min(528u,bit))/6u,fragmentary);
  let id=select(bit/88u,item/4u,fragmentary);
  let panel=select(bit%88u,bit%6u,fragmentary);
  let side=select(1.,-1.,id>=4u);
  let moor=array<f32,6>(-99.,-45.,39.,103.,-79.,66.)[id];
  let lostLift=odMean(vec2f(side*29.62,moor),trim)-13.;
  if(lostLift<=0.){
   o.at=camera.at-camera.forward;o.land=vec4f(0.,0.,0.,12.);return o;
  }
  let seed=cityFxHash(vec2f(f32(id)+1.7,select(5.31,f32(item)+1.31,fragmentary)));
  let fade=smoothstep(0.,1.54,lostLift);
  let drift=1.-exp(-.051*lostLift);
  let az=3.24*seed+f32(id)*2.71;
  let span=select(1.,.36+.69*seed,fragmentary);
  let across=fade*3.42+(18.+35.*seed)*drift*span;
  let sweep=(seed-.46)*39.*drift+sin(az+t*.56)*.74;
  let spot=vec2f(side*(30.42+across),moor+sweep);
  let spin=select(0.,.18,fragmentary);
  let turn=(seed-.47)*3.77*drift+.118*sin(t*.43+az)+spin*t;
  let tangent=vec2f(sin(turn),cos(turn));
  let longitudinal=normalize(vec3f(tangent.x,dot(tangent,vec2f(-trim.y,trim.z)),tangent.y));
  let lateral=cross(lift,longitudinal);
  let plane=odRaftPlane(spot,lateral,longitudinal,lift.y,fragmentary,t,trim.x,odSea_jetLane(k)>0.);
  let anchor=vec3f(spot.x,odMean(spot,trim)+plane.x,spot.y);
  let normalAxis=normalize(lift-lateral*plane.y-longitudinal*plane.z);
  let keelAxis=normalize(longitudinal+lift*plane.z);
  let beamAxis=cross(normalAxis,keelAxis);
  var local=vec3f(0.);
  var paint=vec3f(1.,.113,.003);
  var band=0.;
  if(!fragmentary){
   if(panel<84u){
    // Rounded chines, black rubbing strake, reflective piping, a sloped
    // smoke-glass belt and a low orange canopy with a convex closed crown.
    let row=panel/12u;
    let course=row+u32(q.y);
    let theta=f32((panel%12u+u32(q.x))%12u)*.5235987756;
    let p2=vec2f(cos(theta),sin(theta));
    let lip=sign(p2)*pow(abs(p2),vec2f(.57));
    let beam=array<f32,8>(.75,1.94,2.02,2.05,1.91,1.51,1.05,0.)[course];
    let stem=array<f32,8>(4.64,6.18,6.32,6.33,6.16,5.51,4.88,0.)[course];
    let y=array<f32,8>(-1.07,.31,.47,.56,1.,1.66,1.96,2.13)[course];
    let flare=1.-.15*abs(lip.y)*abs(lip.y);
    local=vec3f(lip.x*beam*flare,y,lip.y*stem);
    band=f32(row);
    if(row==0u){paint=vec3f(.72,.054,.006);}
    if(row==1u){paint=vec3f(.013,.018,.023);}
    if(row==2u){paint=vec3f(1.19,1.08,.91);}
    if(row==4u){paint=vec3f(.008,.039,.079);}
    if(row==6u){paint=vec3f(1.51,.212,.008);}
   }else{
    let dir=select(-1.,1.,panel>=86u);
    let high=panel%2u==1u;
    local=vec3f((q.x-.5)*1.31,0.,dir*(2.36+.56*q.y));
    local.y=2.17-.034*abs(local.z)+select(0.,.013,high);
    if(high){local.x*=.72;local.z=dir*(2.46+.36*q.y);}
    paint=select(vec3f(1.08,1.04,.92),vec3f(.115,.075,.037),high);
    band=7.;
   }
  }else{
   // A pair of long teak slats, a white bench cushion and the torn
   // vermilion cover of a tender. Thin faces still close on all six sides.
   let kit=item%4u;
   let uv=q*2.-1.;
   let faceSide=select(-1.,1.,(panel&1u)>0u);
   let boxPos=select(select(vec3f(uv,faceSide),vec3f(uv.x,faceSide,uv.y),panel<4u),
                     vec3f(faceSide,uv),panel<2u);
   let timber=kit<2u;
   let size=select(vec3f(.43,.125,.97),vec3f(.102,.063,1.54),timber);
   local=boxPos*size*(.66+.55*seed);
   local.x+=local.z*.082*seed;
   local.y+=.049;
   paint=select(select(vec3f(1.22,.988,.78),vec3f(1.05,.105,.011),kit==3u),
                vec3f(.47,.189,.052)*(.55+.8*seed),timber);
   band=select(8.,9.,timber);
  }
  o.at=anchor+fade*(beamAxis*local.x+normalAxis*local.y+keelAxis*local.z);
  o.land=vec4f(paint,12.);o.ride=vec4f(local,band);
  return o;
 }

  o.at=camera.at-camera.forward;
  return o;
`;
export const overwashSurface=`
  if(camera.at.y<odMean(camera.at.xz,c.sea.xyz)-.22){discard;}
  let t0=c.sea.w;
  let glint=smoothstep(.1,12.,c.sea.x);
  let sunsetDirection=odEveningSun(c.sea.x);
  let backlight=pow(max(0.,dot(odWorldDir(normalize(p-camera.at),c.sea.xyz),sunsetDirection)),7.);
  let skyLight=mix(vec3f(1.),vec3f(.46,.57,.65)+vec3f(.84,.36,.072)*backlight,glint);
  let light=1.-nightfall()*.91;
  let cap=mix(vec3f(.894,1.19,1.36),vec3f(.841,.851,.886),glint)*skyLight;
  let blue=vec3f(.008,.114,.141)*skyLight;
  if(c.land.w>12.5){
   let uv=c.land.xy;
   let age=c.ride.y;
   let d=dot(uv,uv);
   if(d>1.){discard;}
   // A ragged, dense core sheds droplets. Light is strongest on the
   // windward rim and falls into blue-green pockets behind the spray.
   let coord=uv*vec2f(1.83,1.19)+c.ride.xx*29.7;
   let fluff=cloudN(coord);
   let mist=cloudN(coord*3.89+fluff*1.72+age*.81);
   let air=cloudN(coord*18.1+mist*2.62+fluff*1.15);
   let water=.41*fluff+.32*mist+.27*air;
   let sparse=smoothstep(.59,.964,c.ride.z);
   let edge=water-.219-.438*d-.186*sparse-.038*age;
   if(edge<0.){discard;}
   let milk=smoothstep(.294,.983,water+.057*uv.y+.024*d+.321*c.ride.w-.12);
   let ambient=vec3f(.074,.178,.228)*skyLight;
   let lit=cap*(.737+.28*mist+.19*c.land.z)+vec3f(.164,.093,.042)*glint;
   let colour=mix(ambient,lit,milk);
   let pin=smoothstep(.72,.972,air)*(.038+.138*sparse);
   return vec4f((colour+vec3f(.78,.673,.51)*pin)*light,1.);
  }
  if(c.land.w>11.5){
   let warm=vec3f(1.19,.74,.46)*max(0.,dot(c.normal,odLagoonSun(c.sea.xyz)));
   let sheen=pow(max(0.,dot(reflect(normalize(p-camera.at),c.normal),odLagoonSun(c.sea.xyz))),40.);
   var paint=c.land.xyz;
   if(abs(c.ride.w-4.)<.1){
    let rib=1.-smoothstep(.052,.089,abs(fract(c.ride.z*.885+.5)-.5));
    paint=mix(paint,vec3f(1.08,.117,.008),rib);
   }
   return vec4f((paint*(vec3f(.365,.454,.541)+warm)+sheen*.62)*light,1.);
  }
  let k=c.land.z;
  if(k<.015){discard;}
  let h=c.land.y;
  let falling=c.land.w>9.5&&c.land.w<10.5;
  let crest=c.land.w>10.5;
  var along=vec2f(c.land.x*.61-t0*.91,h*4.9-t0*1.71);
  if(falling){
   let z=c.land.x;
   let progress=c.ride.y;
   if(progress>1.){
    // Rising water fans toward the camera in small, short-lived clumps.
    // Leave slots between the jets and break the top into loose spume.
    let liftOff=progress-1.;
    let uv=vec2f(z*.93+1.64*c.ride.w,liftOff*1.86-t0*3.28);
    let lobes=cloudN(uv);
    let beads=cloudN(uv*3.62+vec2f(lobes*2.73,t0*.58));
    let fleck=cloudN(uv*11.43+beads*2.16);
    let spray=.37*lobes+.36*beads+.27*fleck;
    if(spray+.21*k<.241+.73*liftOff){discard;}
    let rim=smoothstep(.35,.79,spray+.21*liftOff);
    let froth=mix(vec3f(.021,.193,.27)*skyLight,cap*(.83+.63*fleck),rim);
    return vec4f((froth+vec3f(.91,.62,.35)*smoothstep(.79,.96,fleck))*light,1.);
   }
   // A cut through the curtain has large rivers of coherent water, then
   // narrow cords and streaks. Advect the texture with time of flight,
   // stretching the streaks naturally near the bottom of the drop.
   let feed=min(.0,progress);
   let parcel=h-t0+feed*2.07;
   let width=z*.64+.18*c.ride.w+.13*sin(1.82*parcel+.97*z);
   along=vec2f(width,parcel*.85+.081*sin(width*2.5+parcel*3.1));
  }
  if(crest){
   // Warp the large flowing lobes before resolving their thin aerated
   // threads. Whitewater collects under the lip and where it lands.
   let span=vec2f(c.land.x*.223-t0*.437,h*3.87-t0*1.17);
   let roll=cloudN(span+vec2f(1.08*c.ride.w,.33*c.ride.y));
   let lace=cloudN(span*vec2f(3.64,2.58)+vec2f(1.21*roll,1.79*roll));
   let streak=cloudN(span*vec2f(11.37,8.72)+vec2f(1.99*lace,1.61*roll));
   let grain=cloudN(span*vec2f(29.1,25.8)+streak*2.88+lace*.56);
   let bubbles=.32*roll+.245*lace+.24*streak+.195*grain;
   let lip=smoothstep(.25,.82,h+.23*(roll-.5));
   let foot=1.-smoothstep(.04,.32,h+.112*(lace-.5));
   let edge=1.-smoothstep(.075,.346,h+.184*(roll-.5));
   let volume=.071+.75*k+.56*(bubbles-.5)-.564*smoothstep(.767,.981,h)-.592*edge;
   if(volume<.042+.252*grain+.19*streak){discard;}
   let foam=lip*.296+foot*.099+bubbles+.19*(grain-.5);
   let pocket=1.-smoothstep(.01,.162,abs(lace+.34*(streak-.5)-.49));
   let white=smoothstep(.521,.862,foam+.113*pocket);
   let body=mix(vec3f(.004,.033,.048),vec3f(.018,.236,.277),clamp(.12+roll*.66+.41*lip+.19*streak,0.,1.));
   let rim=cap*(.337+.41*lace+.27*grain+.38*lip);
   let froth=mix(body*skyLight,rim,white);
   let spray=vec3f(.162,.125,.083)*lip*glint*smoothstep(.19,.74,streak);
   return vec4f((froth+spray)*light,1.);
  }
  let clump=cloudN(along);
  let cells=cloudN(along*2.91+clump*1.47);
  let speck=cloudN(along*8.67+cells*2.21+.76*clump);
  let fine=cloudN(along*21.+speck*1.83);
  let textureValue=.38*clump+.29*cells+.22*speck+.11*fine;
  var charge=k*(.89-.74*h);
  if(falling){
   let d=max(.0,c.ride.y);
   let jet=.22*clump+.49*cells+.29*speck;
   charge=k*(.715-.251*d)+.29*(jet-.5);
   if(c.ride.y<0.){charge=max(charge,.66*smoothstep(.075,.43,k)*smoothstep(-1.,-.84,c.ride.y));}
  }
  let air=textureValue+.49*charge+.142*speck;
  if(air<.728+.12*(.34-fine)){discard;}
  let fringe=1.-smoothstep(.012,.138,abs(cells+.27*(speck-.5)-.529));
  let spume=smoothstep(.49,.831,textureValue+.058*fringe+.159*(fine-.5)+.056*charge);
  let white=cap*(.68+.37*speck+.34*fine);
  var colour=mix(blue,white,spume);
  if(falling){
   let d=max(.0,c.ride.y);
   let aeration=smoothstep(.028,.91,d);
   let thread=1.-smoothstep(.016,.114,abs(.67*cells+.33*speck-.47));
   let glass=mix(vec3f(.004,.078,.121),vec3f(.069,.408,.449),clump)*skyLight;
   let fringes=thread*(.24+.3*fine)+.39*smoothstep(.62,.91,speck);
   let pulp=smoothstep(.22,.88,.38*cells+.30*clump+.18*speck+.26*aeration);
   // Clear sheets turn to milky foam as their entrained air expands.
   let froth=cap*(.79+.37*speck+.13*fine);
   colour=mix(glass,froth,clamp(.08+.77*pulp+.2*aeration,0.,1.));
   colour+=cap*fringes*(.34+.76*k)+vec3f(.26,.184,.102)*backlight*thread;
   if(c.ride.y<0.){
    let edge=smoothstep(-.24,-.04,c.ride.y);
    let glaze=pow(1.-clamp(abs(dot(normalize(p-camera.at),up)),0.,1.),4.);
    colour=mix(glass*.65,colour,clamp(edge*.87+.124*(fringe+fine)+.18*glaze,0.,1.));
   }
  }
  return vec4f(mix(colour,aerial(colour,p),.42)*light,1.);
`;
