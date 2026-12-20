// Two seconds of launch poses cover the longest droplet flight (1.36 s).
// Keep only complete 1/32 s samples. Interpolate across missed ticks so
// an airborne packet always reads the same immutable launch conditions.
export const sprayHistory=new Float32Array(64*8);
let sourceRide=null,lastTime=0,lastX=0,lastZ=0,lastFX=0,lastFZ=0,lastSpeed=0,lastTurn=0;
export function recordSpray(r,now){
 if(!r){sourceRide=null;return;}
 const tick=Math.floor(now*32);
 const fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw),turn=r.steer||0;
 const reset=r!==sourceRide||now<lastTime||now-lastTime>.25;
 if(reset){sourceRide=r;sprayHistory.fill(0);}
 const first=reset?tick:Math.floor(lastTime*32)+1;
 for(let j=first;j<=tick;j++){
  const k=(j&63)*8,part=reset?1:(j/32-lastTime)/(now-lastTime);
  sprayHistory[k]=lastX+(r.x-lastX)*part;
  sprayHistory[k+1]=lastZ+(r.z-lastZ)*part;
  sprayHistory[k+2]=lastFX+(fx-lastFX)*part;
  sprayHistory[k+3]=lastFZ+(fz-lastFZ)*part;
  sprayHistory[k+4]=lastSpeed+(r.speed-lastSpeed)*part;
  sprayHistory[k+5]=lastTurn+(turn-lastTurn)*part;
  sprayHistory[k+6]=j;sprayHistory[k+7]=1;
 }
 if(first<=tick){
  if(reset||(first&63)>(tick&63))gpu.writeBuffer(sprayHistory);
  else gpu.writeBuffer(sprayHistory,(first&63)*8,(tick-first+1)*8);
 }
 lastTime=now;lastX=r.x;lastZ=r.z;lastFX=fx;lastFZ=fz;lastSpeed=r.speed;lastTurn=turn;
}

// Fit a circle through the historical point at each wave's travel time,
// tangent to the ski today. Interpolate the resulting bend on the sea grid
// so the fragment shader needs no history reads. Keep live steering beside
// the bow and when the rider has just started or reversed.
export const wakeBend=`
fn odWakeBend(rel:vec2f,ride:vec4f,turn:f32,t:f32)->f32{
 let speed=abs(ride.w);
 let span=7.+1.34*speed;
 let d2=dot(rel,rel);
 if(speed<=2.||d2>=span*span){return turn;}
 let age=clamp(sqrt(d2)/speed,.125,1.56);
 let stamp=(t-age)*32.;
 let tick=floor(stamp);
 if(tick<0.){return turn;}
 let a=2u*(u32(tick)&63u);
 let b=(a+2u)&127u;
 let past=odSpray[a+1u];
 if(past.w<.5||past.z!=tick||odSpray[b+1u].z!=tick+1.||past.x*ride.w<=0.){return turn;}
 let delta=mix(odSpray[a].xy,odSpray[b].xy,fract(stamp))-ride.xy;
 let side=vec2f(cos(ride.z),-sin(ride.z))*sign(ride.w);
 let curve=2.*dot(side,delta)/max(.04,dot(delta,delta));
 let rate=(1.32+.88*min(1.,speed/9.))/(1.+.024*speed);
 let weight=smoothstep(.125,.34,age)*smoothstep(2.,6.,speed);
 return mix(turn,clamp(curve*speed/rate,-1.5,1.5),weight);
}
`;

// The chine pushes a continuous curling sheet out of each side. Once the
// sheet breaks up, move small droplets on separate ballistic paths. All 224
// quads share the sea's existing moving-only draw and the ski's live heading.
export const wakeVertex=`
 let wi=i%224u;
 let hand=select(-1.,1.,(wi&1u)==0u);
 if(wi<96u){
  let speed=abs(o.ride.w);
  let power=smoothstep(.35,20.,speed);
  let f=vec2f(-sin(o.ride.z),-cos(o.ride.z))*sign(o.ride.w);
  let across=vec2f(-f.y,f.x);
  let side=across*hand;
  let turn=clamp(odSea_wakeTurn(k),-1.,1.);
  let loadSide=1.-.237*hand*turn*power;
  let skiSwell=odSwell(o.ride.xy,t);
  let boat=odMean(o.ride.xy,trim)+skiSwell.x;
  // A travelling bulge rolls out from the chine, then flattens aft.
  if(wi<64u){
   let u=(f32((wi/2u)%16u)+q.x)*.0625;
   let h=(f32(wi/32u)+q.y)*.5;
   let pulse=sin(19.*u-11.*t+hand*2.6)*sin(7.*u+7.8*t);
   let arch=4.*u*(1.-u);
   let crest=arch*(1.47-.95*u)*(.86+.17*pulse)*loadSide;
   let run=1.96-3.53*u-.42*h*arch;
   let width=.314+u*(.47+.49*power)+crest*(.039+1.27*h*h)*power;
   let spot=o.ride.xy+f*run+side*width;
   let y=mix(boat,odMean(spot,trim)+odSwell(spot,t).x,1.-.25*h)
        -.096+h*power*(.091+1.36*crest);
   o.at=vec3f(spot.x,y,spot.y);
   o.land=vec4f(u,h,hand,2.25);
   return o;
  }
  // Two curved strips meet along the nozzle stream. The horizontal
  // distance and launch height rise together with the impeller speed.
  let thrust=power*step(.01,o.ride.w);
  let age=(f32((wi-64u)/2u)+q.x)*.0625;
  let back=(1.9+5.26*power)*age;
  let phase=t*9.3-age*4.2;
  let spread=.085+age*(1.28+.31*sin(phase*1.5));
  let drift=back*(.051*sin(phase*.79)-.229*turn*age);
  let spot=o.ride.xy-f*(2.17+back)+across*drift+side*q.y*spread;
  let crest=4.*age*(1.-age);
  let top=.83+.11*sin(phase)+.057*cos(3.73*phase);
  let lift=crest*top*(1.-.82*q.y)-.19*age;
  let nozzle=skiSwell.x-.045*power+.024-1.61*dot(f,skiSwell.yz);
  let y=odMean(spot,trim)+mix(nozzle,odSwell(spot,t).x,age);
  o.at=vec3f(spot.x,y+thrust*lift,spot.y);
  o.land=vec4f(age,q.y,hand,2.45);
  if(thrust<=.005){o.at=camera.at-camera.forward;}
  return o;
 }
 let key=fract(vec4f(f32(wi)+2.)*vec4f(.1031,.1030,.0973,.1099));
 let spun=key+dot(key,key.wzxy+33.33);
 let seed=fract((spun.xxyz+spun.yzzw)*spun.zywx);
 // A fixed emission clock prevents the room age from multiplying
 // changes in throttle or steering. Shorter arcs land before the next
 // launch. Each packet retains the speed and banking at its own birth.
 let peak=.46+1.35*seed.z;
 let jetPeak=.52+1.17*seed.z;
 let period=sqrt(.8154944*1.237*max(peak,jetPeak));
 let birth=(floor(t/period+seed.y)-seed.y)*period;
 let age=t-birth;
 let tick=floor(birth*32.);
 let slot=2u*(u32(max(0.,tick))&63u);
 let drive=odSpray[slot+1u];
 if(drive.w<.5||drive.z!=tick){o.at=vec3f(0.);return o;}
 let pose=odSpray[slot];
 let speed=abs(drive.x);
 let power=smoothstep(.35,20.,speed);
 let f=pose.zw*sign(drive.x);
 let across=vec2f(-f.y,f.x);
 let side=across*hand;
 let turn=clamp(drive.y,-1.,1.);
 let loadSide=1.-.237*hand*turn*power;
 let stern=wi>=184u&&drive.x>.01;
 let top=power*select(peak*loadSide,jetPeak,stern);
 let life=age*inverseSqrt(.8154944*max(.0001,top));
 if(life>=1.||life<=0.||power<=.001){o.at=vec3f(0.);return o;}
 let rise=4.*life*(1.-life);
 let origin=pose.xy+f*(speed*(birth-tick/32.));
 var travel=side*(.73+1.89*seed.z)*power*loadSide-f*(1.29+2.15*seed.w);
 var source=origin+f*(1.98-.42*seed.z)+side*(.43+.27*seed.y);
 if(stern){
  source=origin-f*2.17+side*.086;
  travel=-f*(2.34+power*(2.69+3.54*seed.w))+side*(.21+1.68*seed.x)*power
         -across*(turn*1.76*power);
 }
 // Carry forward momentum with air drag, then settle into the current
 // water plane. Neither a hard turn nor braking can rotate old spray.
 let carry=f*(speed*age);
 let spot=source+carry*(1.-.17*age)+travel*life;
 let y=odMean(spot,trim)+odSwell(source,birth).x*(1.-life)+.082+rise*top;
 let packet=seed.x>.17||stern;
 let size=select(.0021+.006*seed.w*seed.w,.036+.072*seed.w,packet)*power*smoothstep(.022,.28,rise)*select(1.,1.79,stern);
 let uv=q*2.-1.;
 let tangent=travel+f*(speed*sqrt(.8154944*top)*(1.-.34*age));
 let arc=vec3f(tangent.x,(4.-8.*life)*top,tangent.y);
 let axis=vec2f(dot(arc,camera.right),dot(arc,camera.up));
 let streak=axis*inverseSqrt(max(.0001,dot(axis,axis)));
 let offset=streak*(uv.y*select(1.61+1.49*seed.x,1.48,packet))+vec2f(-streak.y,streak.x)*uv.x;
 o.at=vec3f(spot.x,y,spot.y)+size*(camera.right*offset.x+camera.up*offset.y);
 o.land=vec4f(uv,seed.x,select(2.,1.8,packet));
 return o;
`;

export const wakeMist=`
 let st=c.land.xy;
 if(c.land.w>2.1){
  let jet=c.land.w>2.36;
  let age=st.x;
  let flank=st.y;
  // Both jet faces sample one field, so no seam appears over the arc.
  let band=select(st.x*13.7-c.sea.w*4.6+c.land.z*21.,age*8.6-c.sea.w*9.41,jet);
  let p1=vec2f(band,select(flank*3.2,c.land.z*flank*(1.16+2.87*age),jet));
  let tuft=cloudN(p1);
  let spray=cloudN(p1*3.53+vec2f(tuft*2.3,-c.sea.w*4.4));
  let detail=cloudN(p1*10.8+vec2f(spray*2.8,tuft*2.1));
  let bead=cloudN(p1*49.3+vec2f(detail*1.7,spray*2.7));
  let mask=.23*tuft+.246*spray+.24*detail+.284*bead;
  // Dissolve the stream into slender filaments and separate flecks.
  let thread=1.-smoothstep(.026,.193,abs(.57*detail+.43*spray-.54));
  let cut=select(.165+.545*flank+.236*smoothstep(.56,1.,age),
                 .142+.374*flank+.298*age+.17*smoothstep(.69,1.,age)
                  +smoothstep(.028,.26,age)*(.105+.089*(1.-smoothstep(.0,.18,flank))+.156*(tuft-.5)),jet);
  if(mask+.053*thread<cut){discard;}
  let white=smoothstep(.323,.809,mask+.081*flank+.29*(bead-.5)+.12*(detail-.5)+.043*thread);
  let pocket=select(1.,.57+.47*smoothstep(.23,.76,spray+.13*detail),jet);
  let mixFoam=mix(vec3f(.023,.217,.298),vec3f(1.61,1.69,1.79),white*pocket);
  let gloss=smoothstep(.69,.88,bead)*smoothstep(.22,.63,flank);
  return vec4f((mixFoam+vec3f(2.23,2.11,1.97)*gloss)*(1.-.9*nightfall()),1.);
 }
 if(c.land.w<1.91){
  let grid=st*vec2f(1.5,2.)+vec2f(1.5,2.);
  let cell=floor(grid)+floor(c.land.z*103.)*vec2f(4.,5.);
  let seed=cityFxHash(cell);
  let centre=.19+.62*fract(vec2f(seed*37.4,seed*61.2));
  let uv=(fract(grid)-centre)*vec2f(1.54,.81);
  let radius=.039+.122*seed*seed;
  let q2=dot(uv,uv)/(radius*radius);
  if(q2>1.||seed<.23){discard;}
  let light=.5+.49*seed+.39*q2;
  let fire=1.-smoothstep(.035,.49,q2);
  return vec4f((vec3f(.53,.84,1.07)*light+vec3f(1.32,1.28,1.07)*fire)*(1.-.91*nightfall()),1.);
 }
 let r2=dot(st,st);
 if(r2>1.){discard;}
 let lit=.45+.65*c.land.z+.4*r2;
 let shine=1.-smoothstep(.02,.32,dot(st-vec2f(.26,.38),st-vec2f(.26,.38)));
 return vec4f((vec3f(.66,.98,1.17)*lit+vec3f(1.76,1.66,1.43)*shine)*(1.-.91*nightfall()),1.);
`;

export const wakeSurface=`
 // Whitecaps belong to the open sea. These bubbles originate at
 // the hull and travel astern as the ship forces water outboard.
 var foam=0.;
 let sailing=1.-smoothstep(1.5,13.5,c.sea.x);
 if(hull<14.8&&sailing>.001&&abs(p.y)<19.){
  var run=p.z+172.9;
  if(run<22.){run=mix(p.z-odStemZ(p.y),run,smoothstep(12.,22.,run));}
  let across=abs(p.x);
  let lane=sign(p.x)*smoothstep(.0,6.9,run);
  let prow=1.-smoothstep(22.,89.,run);
  let point=smoothstep(.0,7.6,run)*(1.-smoothstep(15.,43.,run));
  let stern=smoothstep(128.,172.,p.z);
  // The raked bow gradually withdraws under the arch. Its pressure
  // field points out along the curved hull normal, not the ship's X axis.
  let a=vec2f(across,run);
  let bearing=vec2f(.755,.655);
  let nose=length(a-bearing*max(0.,dot(a,bearing)));
  let shore=mix(nose,max(hull,0.)*(1.-.22*prow),smoothstep(2.,17.,run));
  let line=run+.22*prow*across;
  // Match the two advancing pressure groups on the raised sheet.
  let group=cloudN(vec2f(.066*p.z-.444*t+1.47*lane,2.36*lane+.073*t));
  let curl=cloudN(vec2f(.166*p.z-.836*t+.51*group,1.83*lane-.14*t));
  let pressure=smoothstep(.15,.83,.63*group+.37*curl+.21*wave.w);
  let dispersal=smoothstep(-2.,7.,run);
  let width=(1.28+.68*prow+.82*point+1.18*stern+1.54*pressure+.75*(curl-.5)+.38*wave.w)*(.45+.55*dispersal);
  let live=sailing*(1.-smoothstep(4.,19.,abs(p.y)))*(1.-smoothstep(10.9,14.75,shore));
  // Shear the sheet into narrow wisps. Coarse foam groups survive at
  // distance, but individual bubbles are filtered to a milky film.
  let swirl=vec2f(line*.237-1.329*t+.24*shore,shore*.78-.154*t+.76*(group-.5)+.77*(eddy-.5));
  let filament=cloudN(swirl+vec2f(.89*breakers,.67*curl));
  let strand=cloudN(swirl*vec2f(3.36,2.85)+vec2f(.76*eddy,1.54*filament));
  let quality=1.-smoothstep(.041,.397,seaFootprint);
  var bead=.5;
  if(quality>.01){
   bead=mix(.5,cloudN(swirl*vec2f(14.8,11.71)+vec2f(2.55*strand,3.21*speck)),quality);
  }
  let warp=.72*(strand-.5)+.62*(filament-.5)+.49*(speck-.5)+.49*(bead-.5);
  let layer=.44*filament+.31*strand+.25*speck+.43*(bead-.5);
  let contour=shore-width+.56*warp+.78*(eddy-.5);
  let wash=1.-smoothstep(.13,1.18,shore/max(.52,width));
  let blade=1.-smoothstep(.026,.68+.47*point+.37*pressure,abs(contour));
  let island=smoothstep(.28,.74,layer+.22*(curl-.5));
  let edge=1.-smoothstep(.019,.105,abs(.64*filament+.36*strand+.12*(speck-.5)-.494));
  let lace=.199*edge+.48*island+.52*smoothstep(.47,.81,layer+.25*warp);
  let thrust=.872+.38*point+.22*stern+.24*prow;
  let surge=.17+.98*smoothstep(.085,.74,.58*pressure+.23*eddy+.19*breakers+.14*wave.w);
  // Open dark pockets behind each crest. Stretched trails detach and
  // curl back toward the ship, fading softly into unbroken sea.
  let milk=wash*(.19+.61*lace)*thrust;
  let fracture=smoothstep(.13,.73,layer+.23*(current-.5)+.34*warp);
  let lip=blade*(.077+.43*lace+.73*fracture)*(.61+.47*pressure+.34*point);
  let seam=1.-smoothstep(.014,.071+.031*quality,abs(layer+.21*(eddy-.5)-.522));
  let veil=1.-smoothstep(1.16,4.6+.84*stern+.61*point,contour+1.28*(group-.5));
  let driftBand=veil*smoothstep(-1.1,.76,contour)*(.19*seam+.38*edge+.42*fracture)*(.26+.79*filament);
  foam+=live*(surge*(milk+lip)+driftBand*(.31+.89*pressure))*smoothstep(-2.66,.4,run+.31*across);
  // The surface just seaward of each white cap slopes away into a
  // dark blue trough. Both normals turn with the incoming crest.
  let backSlope=1.-smoothstep(.08,1.37,abs(contour-1.14-.52*(filament-.5)));
  let shoulder=surge*(.21*blade*(pressure-.24)-.107*backSlope*(.59+.74*strand));
  let seaward=vec2f(sign(p.x)*(.94-.22*prow),-.08-.59*prow);
  chop+=live*seaward*(shoulder+.079*wash*(strand-.5))*(1.-smoothstep(.72,2.1,seaFootprint));
 }
 // Follow the two propellers into a single widening, turbulent plume.
 // Kelvin's deep-water cusp is 19.47 degrees from the direction of travel.
 // Start each wave train on the curved transom, not at the ship's centre.
 if(sailing>.001&&p.z>164.&&p.z<397.&&abs(p.x)<118.&&abs(p.y)<21.){
  let trail=p.z-173.;
  let aft=max(0.,trail);
  let cusp=abs(p.x)-24.6-.35355339*aft;
  if(cusp<10.+.046*aft){
   let drive=sailing*smoothstep(-9.,4.,trail)*(1.-smoothstep(5.,21.,abs(p.y)));
   let washGain=drive*(1.-smoothstep(27.,193.,aft));
   let fanGain=drive*(1.-smoothstep(38.,224.,aft));
   let detail=1.-smoothstep(.22,1.77,seaFootprint);
   let crossFlow=2.96*(current-.5)+1.28*(breakers-.5)+.8*(eddy-.5);
   let merge=smoothstep(17.,128.,aft);
   // The screw centres at +/-11 metres have their own cores. Flow
   // shears along the shoulders and the aerated streams mix downstream.
   let span=abs(p.x+crossFlow*(.36+1.23*merge));
   let width=3.87+.118*aft;
   let axis=(span-11.*(1.-merge))/width;
   let rotor=odWind(vec2f(.319*p.x+1.3*eddy+.49*breakers,
                          .133*trail-1.34*t+.69*current+.36*abs(axis)));
   let swash=rotor.x-.5;
   let jet=abs(axis+.31*swash+.22*(eddy-.5)+.116*rotor.z*detail);
   let vent=1.-smoothstep(.11,1.62,jet);
   let seam=1.-smoothstep(.021,.16,abs(swash+.38*(speck-.5)+.32*(eddy-.5)));
   let grain=.61*swash+.39*(eddy-.5)+.39*detail*(speck-.5);
   let tumble=.19+.39*seam+.65*smoothstep(-.147,.29,grain);
   let froth=vent*(1.16-.34*merge)*tumble;
   let flank=1.-smoothstep(.04,.39,abs(jet-1.11));
   foam+=washGain*(froth+.34*flank*smoothstep(-.04,.28,grain+.15*seam));
   chop+=washGain*vent*detail*(rotor.yz*vec2f(.143,.116)+vec2f(speck-.5,eddy-.5)*.21);
   // A bright broken crest at the outer edge, then weaker, curved
   // alternating slopes. Only the windward peaks spill white water.
   let across=cusp+(.76+.0038*aft)*crossFlow+1.46*swash;
   let shoulder=1.-smoothstep(.24,2.77+.026*aft,abs(across));
   let fan=smoothstep(-19.-.113*aft,-4.,across)*(1.-smoothstep(.05,3.17+.023*aft,across));
   let cycle=across/(7.47+.017*aft)+.086*breakers+.044*swash;
   let tooth=fract(cycle+.5)-.5;
   let peak=1.-smoothstep(.011,.142+.047*(1.-detail),abs(tooth));
   let steep=smoothstep(-.16,.34,grain+.19*wave.w+.23*(breakers-.5));
   foam+=fanGain*(.41*shoulder+.39*fan*peak)*steep*(.34+.85*seam+.39*speck);
   let slope=tooth*(1.-4.*tooth*tooth);
   chop+=fanGain*fan*vec2f(sign(p.x),-.354)*slope*(.58+.21*steep)*(.35+.65*detail);
  }
 }
 if(abs(c.ride.w)>.25){
  let rel=uv-c.ride.xy;
  let speed=abs(c.ride.w);
  let span=7.+speed*1.34;
  if(dot(rel,rel)<span*span){
   let f=vec2f(-sin(c.ride.z),-cos(c.ride.z))*sign(c.ride.w);
   let side=vec2f(-f.y,f.x);
   // In a turn the path behind the rider is a circular arc. Measuring
   // distance along the circle keeps the two bow crests evenly spaced.
   let back=-dot(rel,f);
   var crossTrack=dot(rel,side);
   var d=1.68+back;
   var outward=side;
   if(abs(c.land.x)>.012&&speed>.35){
    let rate=(1.32+.88*min(1.,speed/9.))/(1.+.024*speed);
    // A full-lock racing turn spans 1.98 radians at 31 m/s.
    let curve=clamp(c.land.x*rate/speed,-2./span,2./span);
    let toAxis=vec2f(1.-curve*crossTrack,curve*back);
    let turnLength=max(.0001,length(toAxis));
    d=1.68+atan2(toAxis.y,select(toAxis.x,.0001,turnLength<=.0001))/curve;
    crossTrack=(2.*crossTrack-curve*dot(rel,rel))/(1.+turnLength);
    outward=(side*toAxis.x+f*toAxis.y)/turnLength;
   }
   let w=abs(crossTrack);
   let aft=max(0.,d);
   if(d>-.18&&d<span&&w<1.94+.49*aft){
    // Two slender pressure ridges trail the chines. As their wakes
    // spread, the high and low sides of a turn do not throw equal water.
    let throttle=smoothstep(.35,10.,speed);
    let gain=throttle*smoothstep(-.18,.59,d)*(1.-smoothstep(2.4,span,d));
    let hand=sign(crossTrack);
    let loading=1.-.193*hand*clamp(c.land.x,-1.,1.)*throttle;
    let stretch=.11+.89*smoothstep(.02,5.,aft);
    let age=aft/span;
    // Curl a field attached to the water, not the rapidly turning ski.
    // Its perpendicular gradient rolls both edges into ragged filaments.
    let boil=odWind(uv*vec2f(1.45,1.18)+vec2f(.32,-.28)*t+.53*vec2f(eddy,breakers));
    let spin=vec2f(boil.z,-boil.y);
    let curlX=dot(spin,outward);
    let kink=(.083+.013*aft)*(boil.x-.5)+(.096+.024*aft)*(eddy-.5);
    let rough=.135*curlX+.186*(speck-.5)+.121*wave.w;
    let flutter=kink+rough*stretch;
    let shoulder=.36+.298*aft+.11*stretch*loading;
    let axis=w-shoulder+flutter;
    let width=(.117+.057*aft)*loading*(.73+.58*boil.x);
    let ridge=axis/width;
    let curl=1.-smoothstep(.077,1.56,abs(ridge));
    let lip=1.-smoothstep(.06,.53,abs(ridge-.46+.41*curlX));
    let outer=1.-smoothstep(.06,1.05,abs(ridge-2.03+.81*(eddy-.5)));
    let stern=smoothstep(2.66,3.86,d);
    let stream=crossTrack+(.083+.021*aft)*(eddy-.5)+.092*curlX;
    let jetWidth=(.133+.091*aft)*(.72+.61*eddy);
    let jet=abs(stream)/jetWidth;
    let wash=(1.-smoothstep(.23,1.7,jet))*stern;
    let rope=1.-smoothstep(.037,.39,abs(jet-.71-.41*(boil.x-.5)));
    // Wide sheets tear into streaks along streamlines. Filter the pin
    // bubbles independently, keeping the longer crests at grazing angles.
    let twist=uv+spin*(.183+.143*age)+outward*flutter;
    let cell=cloudN(twist*vec2f(4.27,5.73)+vec2f(-.53,.81)*t);
    let medium=.31*speck+.34*cell+.35*boil.x;
    let threads=1.-smoothstep(.009,.071,abs(medium-.488));
    let fine=1.-smoothstep(.013,.082,seaFootprint);
    var beads=.5;
    if(fine>.001){
     let flecks=cloudN(twist*20.8+vec2f(1.39*cell,-.76*boil.x)+vec2f(-1.4,.7)*t);
     beads+=fine*(flecks-.5);
    }
    let lace=smoothstep(.31,.72,medium+.34*(beads-.5)+.13*wave.w);
    // A torn bubble membrane has an open centre and bright, narrow
    // edges. Millimetre-scale holes merge into a milky haze in the distance.
    let pocket=.58*cell+.33*boil.x+.09*speck+.29*(beads-.5);
    let net=1.-smoothstep(.021,.079,abs(pocket-.415));
    let unbroken=smoothstep(.316,.548,pocket);
    let textureMix=.025+.47*lace*unbroken+.32*threads+.33*beads*unbroken+.58*net;
    let spume=(.73*curl+.54*lip+.31*outer)*loading;
    let chute=.81*wash+.38*stern*rope;
    let cavity=.20*stern*(1.-smoothstep(.12,.86,abs(ridge+1.11)))*lace;
    let veil=.32*stern*wash*(.19+.54*boil.x+.27*cell);
    let air=gain*((spume+chute)*textureMix+cavity+veil);
    // Leave open blue troughs in the foam even when the ridges cross.
    foam+=max(0.,.992-foam)*air*(1.64+air)/(1.+air*(1.46+air));
    chop+=gain*(outward*hand*(.27*ridge*curl+.069*outer)+
      .117*spin*(.73*wash+.53*curl)*(1.-smoothstep(.09,.72,seaFootprint)));
   }
  }
 }
`;

// The long waterline breaks up the swell. The stem throws the highest fans,
// the straight flanks take smaller intermittent slaps. The carrier samples
// the same hull and swell as the ocean, leaving the loading dock clear.
// Three strips of raised water along each flank, plus broken spray.
const bowRoll=128*3*2;
export const bowCount=bowRoll+480;
export const bowVertex=`
 let lane=select(-1.,1.,(bowCell&1u)==0u);
 let driveForce=1.-smoothstep(1.5,13.5,trim.x);
 if(driveForce<=.001){o.at=camera.at-camera.forward;o.land.w=5.;return o;}
 if(bowCell<${bowRoll}u){
  let sector=bowCell/2u;
  let panel=f32(sector/3u);
  let d=(f32(sector%3u)+q.y)/3.;
  // Spend the short panels on the stem. The same polynomial gives both
  // neighbours the exact same station, including the last transom panel.
  let u=(panel+q.x)*.0078125;
  let stationZ=-172.9+346.9*u*(.309+.691*u*(2.-u));
  let centre=(panel+.5)*.0078125;
  let mid=-172.9+346.9*centre*(.309+.691*centre*(2.-centre));
  let base=odMean(vec2f(lane*29.,mid),trim);
  let behind=dot(vec3f(lane*25.,0.,mid)-camera.at,camera.forward)< -34.;
  if(behind||(lane>0.&&abs(mid-113.)<20.9)||base< -7.5||base>8.5){
   o.at=camera.at-camera.forward;o.land.w=5.5;return o;
  }
  // Move the shared tip and ease back to the fixed side stations.
  var z=stationZ;
  if(stationZ< -150.){
   let tip=odStemZ(odMean(vec2f(0.,-172.9),trim));
   z+=(tip+172.9)*(1.-smoothstep(-163.,-150.,stationZ));
  }
  let fan=smoothstep(-172.9,-169.1,stationZ);
  let mean=odMean(vec2f(lane*29.*fan,z),trim);
  let x=max(0.,31.-odHull(vec3f(lane*31.,mean,z)))*smoothstep(-172.9,-172.,stationZ);
  let wind=odSwell(vec2f(lane*x,z),t);
  let stem=smoothstep(91.,163.,-z);
  let shoulder=smoothstep(-173.,-166.,z)*(1.-smoothstep(-159.,-136.,z));
  let entry=1.-smoothstep(162.,174.,z);
  let abate=driveForce*(1.-smoothstep(2.,7.,abs(mean)));
  // Longer pressure groups advect aft more quickly than the curls
  // breaking off their faces. Blend the port and starboard phases only
  // at the centreline, where both halves must trace the same surface.
  let branch=lane*smoothstep(-172.9,-166.,stationZ);
  let group=cloudN(vec2f(.066*z-.444*t+1.47*branch,2.36*branch+.073*t));
  let curl=cloudN(vec2f(.166*z-.836*t+.51*group,1.83*branch-.14*t));
  let lift=smoothstep(.15,.83,.63*group+.37*curl+.21*wind.w);
  let load=(.22+.45*stem+.46*shoulder)+(.49+.39*stem)*lift+.23*(curl-.5)+.24*wind.w;
  let push=max(.045,load)*entry*abate;
  // A steeper outer face overtakes the inner face as the crest releases.
  // At either edge of the strip the sheet returns under the mean surface.
  let tilt=smoothstep(.18,.87,.41*lift+.59*curl+.22*wind.w);
  let peak=select(select(.073,.89-.32*tilt,d>.1),select(.46+.41*tilt,-.25,d>.86),d>.53);
  let breadth=1.64+.88*stem+.64*shoulder+1.33*lift+.8*(curl-.5)+.29*wind.w;
  let off=(.07+d*max(1.35,breadth)+.23*tilt*(4.*d*(1.-d)))*entry;
  // Follow the outward normal of the hull through the curved forefoot.
  // The common tip has a purely axial normal and no lateral offset.
  let outward=normalize(vec2f(lane*fan,-(1.-fan+fan*stem*(.48+.52*stem))));
  let xy=vec2f(lane*x,z)+outward*off;
  let ripple=wind.x*(1.-smoothstep(32.,113.,distance(camera.at.xz,xy)));
  let y=odMean(xy,trim)+ripple-.103+peak*push-.22*(1.-abate);
  o.at=vec3f(xy.x,y,xy.y);
  o.land=vec4f(z,d,push,5.5);
  return o;
 }
 let station=f32((bowCell-${bowRoll}u)/2u);
 let seed=fract(vec3f(station+lane*7.17)*vec3f(.1031,.103,.0973));
 let twist=seed+dot(seed,seed.yzx+33.33);
 let phase=fract((twist.xxy+twist.yzz)*twist.zyx);
 let index=(station+.12+.76*phase.x)/240.;
 let along=-172.32+341.3*index*(.344+.656*index*(2.-index));
 let flank=vec2f(lane*31.,along);
 let mean=odMean(flank,trim);
 let behind=dot(vec3f(lane*25.,0.,along)-camera.at,camera.forward)< -34.;
 if(behind||(lane>0.&&along>89.&&along<134.)||abs(mean)>=9.9){
  o.at=camera.at-camera.forward;o.land.w=5.;return o;
 }
 let width=31.-odHull(vec3f(flank.x,mean,along));
 let anchor=vec2f(lane*width,along);
 // Sample the pressure at release. A passing trough cannot pull the
 // packet back down or pump it up again halfway through its flight.
 let stem=smoothstep(94.,163.,-along);
 let shoulder=smoothstep(-173.,-167.,along)*(1.-smoothstep(-160.,-136.,along));
 let top=.37+1.32*phase.x*phase.x+.83*stem+.68*shoulder;
 let period=sqrt(.8154944*top);
 let birth=(floor(t/period+phase.z)-phase.z)*period;
 let life=clamp((t-birth)/period,0.,1.);
 let wave=odSwell(anchor,birth);
 let branch=lane*smoothstep(-172.9,-166.,along);
 let group=cloudN(vec2f(.066*along-.444*birth+1.47*branch,2.36*branch+.073*birth));
 let pressure=smoothstep(.08,.82,.67*group+.33*phase.y+.35*wave.w);
 let impact=.09+.16*stem+(.85+.23*shoulder)*pressure;
 let edge=driveForce*(1.-smoothstep(4.,9.9,abs(mean)));
 let u=q.x*2.-1.;
 let rise=q.y;
 // A packet opens as it flies, leaning aft and down toward re-entry.
 let loft=4.*life*(1.-life);
 let widthZ=(.33+1.33*phase.z)*(.66+.74*rise)*(.33+.62*impact)*smoothstep(0.,.32,loft);
 let dz=u*widthZ+rise*(phase.y-.32)*.93+life*(1.67+1.86*phase.y);
 let z=along+dz;
 let x=max(0.,31.-odHull(vec3f(flank.x,mean,z)));
 let offset=.4+.67*phase.x+life*(.48+1.48*phase.z)*impact+.59*rise*loft;
 let xz=vec2f(lane*(x+offset),z);
 let throwHeight=top*loft*impact*edge;
 let ripple=odSwell(xz,t).x*(1.-smoothstep(32.,113.,distance(camera.at.xz,xz)));
 let y=odMean(xz,trim)+ripple-.085+rise*throwHeight-.21*(1.-edge);
 o.at=vec3f(xz.x,y,xz.y);
 o.land=vec4f(u,rise,phase.y,5.);
 return o;
`;
export const bowSurface=`
 let st=c.land.xy;
 let age=c.sea.w;
 let reach=distance(c.at,camera.at);
 let close=1.-smoothstep(19.,97.,reach);
 if(c.land.w>5.25){
  // Swell peaks overturn at different distances along the shoulder.
  // Advect the foam with the ship; shear the top as the lip falls over.
  let span=vec2f(st.x*.331-age*1.27+.76*st.y,st.y*2.38-.18*age);
  let fold=cloudN(span+vec2f(.082*c.at.x,.113*c.at.x));
  let boil=odWind(span*vec2f(2.89,2.26)+vec2f(1.19*fold,.92*fold-.27*age));
  let swirl=boil.x;
  let fleck=cloudN(span*vec2f(9.31,6.87)+vec2f(1.71*swirl,1.58*fold+.31*age));
  var bead=.5;
  if(close>0.){
   bead=mix(.5,cloudN(span*vec2f(26.71,17.44)+vec2f(1.48*fleck,1.68*swirl)),close);
  }
  let push=clamp(c.land.z,.0,1.86);
  let head=.447+.32*(fold-.5)+.19*(swirl-.5);
  let crest=1.-smoothstep(.031,.406,abs(st.y-head));
  let raft=.36*fold+.304*swirl+.242*fleck+.094*bead;
  let edge=raft+.134*crest+.102*(push-.72)-.086*st.y;
  // Water opens into dark pockets, with a thin bright lace at each
  // edge. The individual streams break before the end of the mesh.
  let torn=.154*smoothstep(.68,1.,st.y)+.116*(.5-fleck)+.125*(.5-bead);
  if(edge<.423+torn){discard;}
  let ribs=1.-smoothstep(.009,.084,abs(.68*swirl+.32*fleck+.13*(bead-.5)-.472));
  let relief=clamp(.49+.29*boil.z-.26*boil.y+.28*(fleck-.5),0.,1.);
  let milk=smoothstep(.392,.746,edge+.188*ribs+.244*(bead-.5)+.11*(fleck-.5));
  let lagoon=mix(vec3f(.009,.071,.119),vec3f(.069,.381,.426),crest*.42+.51*relief);
  let froth=vec3f(.86,1.078,1.253)+vec3f(.88,.741,.56)*relief;
  let glaze=mix(lagoon,froth,milk);
  let flash=smoothstep(.766,.967,bead+.21*(fleck-.5)+.137*crest);
  let light=glaze*(.45+.31*crest+.26*relief+.15*ribs)+vec3f(1.44,1.31,1.18)*flash;
  return vec4f(light*(1.-.93*nightfall()),1.);
 }
 // An impact lifts lobes of dense wash first. Above them, stretched
 // threads thin out into isolated glints rather than a solid white fan.
 let sp=vec2f(st.x*(3.67-.48*st.y)+15.9*c.land.z,st.y*2.12-age*1.64);
 let lump=cloudN(sp);
 let threads=cloudN(sp*vec2f(3.76,1.97)+vec2f(1.17*lump,-age*.67));
 let beads=cloudN(sp*vec2f(10.63,8.71)+vec2f(lump*2.28,threads*1.17));
 var grit=.5;
 if(close>0.){
  grit=mix(.5,cloudN(sp*vec2f(27.31,19.86)+vec2f(beads*1.17,lump*1.62)),close);
 }
 let body=.274*lump+.288*threads+.295*beads+.143*grit;
 let veil=st.x*st.x*.487+.534*st.y;
 let air=body+.46*st.y*(beads-.5)+.23*(grit-.5);
 if(air<.207+veil+.164*smoothstep(.77,1.,st.y)){discard;}
 let sparkle=smoothstep(.73,.968,beads+.28*(grit-.5));
 let milk=smoothstep(.286,.794,body+.216*st.y+.21*(threads-.5));
 let oceanLight=mix(vec3f(.024,.162,.211),vec3f(1.45,1.64,1.77),milk);
 let glow=oceanLight*(.52+.29*c.land.z+.42*st.y+.28*threads)+vec3f(1.21,1.12,.89)*sparkle;
 return vec4f(glow*(1.-.93*nightfall()),1.);
`;
