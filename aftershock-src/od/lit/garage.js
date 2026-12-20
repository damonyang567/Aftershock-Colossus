// In the motor deck, trace each reflected sight line against the lamp
// layout and the moving car's broad silhouette. These are local analytic
// probes, so the clear coat works just as well looking back from the lift.
export const garageWGSL=`
fn odCoachReflection(q:vec2f,d:vec2f,haze:f32)->vec4f{
  // Entry and exit heights of a ray through the wheelbase in car space.
  let inv=select(vec2f(-1.),vec2f(1.),d>=vec2f(0.))/max(abs(d),vec2f(.0001));
  let a=(vec2f(-1.03,-2.46)-q)*inv;
  let b=(vec2f(1.03,2.41)-q)*inv;
  let lo=min(a,b);let hi=max(a,b);
  let start=max(lo.x,lo.y);
  let end=min(hi.x,hi.y);
  let h=max(.14,start);
  let pt=q+d*h;
  let nose=1.-smoothstep(-2.5,-1.16,pt.y);
  let canopy=1.-smoothstep(.62,1.23,abs(pt.y-.14));
  let top=.91-.455*nose+.41*canopy;
  let softness=.065+.17*haze+.045*min(1.,h);
  let hit=(1.-smoothstep(-softness,softness,max(h-end,start-top)))*smoothstep(-.03,.1,end);
  let tire=length(vec2f(abs(pt.y)-1.47,h-.383));
  let wheels=(1.-smoothstep(.31,.45,tire))*smoothstep(.56,.97,abs(pt.x));
  let glass=smoothstep(.74,.96,h)*canopy;
  let trim=1.-smoothstep(.13,.26,h);
  let body=vec3f(.71,.114,.008)*(.32+.92*clamp(h,0.,.86));
  let grill=1.-smoothstep(.39,.67,abs(pt.x));
  let inlet=grill*nose*(1.-smoothstep(.31,.49,h));
  let mask=max(max(trim,glass),max(wheels,inlet));
  let chromed=odRoomShine(tire-.211,.049)*wheels;
  let lamp=odRoomShine(h-.407,.063)*smoothstep(.39,.62,abs(pt.x))*nose;
  let rear=smoothstep(2.29,2.40,pt.y)*(1.-smoothstep(.77,.86,abs(pt.x)))*smoothstep(.015,.065,abs(pt.x));
  let tail=odRoomShine(abs(h-.714)-.054,.026+.025*haze)*rear;
  let mirror=mix(body,vec3f(.004,.008,.014),mask)+vec3f(.145,.191,.217)*chromed+vec3f(.67,.8,1.)*lamp+vec3f(.94,.024,.006)*tail;
  return vec4f(mirror,hit);
}
fn odGarageLight(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,m:u32)->vec3f{
  let x=abs(p.x);
  let r=reflect(-v,n);
  let ray=r.xz/max(.042,r.y);
  let rim=1.-clamp(dot(n,v),0.,1.);
  let face=max(n.y,0.);
  let high=.16+.84*face;
  let warm=vec3f(1.,.775,.48);
  let cool=vec3f(.583,.823,1.);
  let silver=vec3f(.82,.945,1.);
  let z=abs(p.z-63.5);
  let centred=p.xz-vec2f(0.,61.);
  let radius=length(centred);
  let centre=odRoomPool(centred*.235);
  let dz=odRoomRepeat(p.z-43.5,5.);
  let bay=odRoomPool(vec2f(max(0.,abs(x-11.5)-.8)*.57,dz*.51));
  let track=odRoomShine(x-4.77,1.85);
  let end=odRoomShine(z-23.,1.64);
  let ambience=colour*vec3f(.43,.53,.631);
  let white=base*select(1.,.24,m==2u);
  // Housing occlusion and the pale return from the underhung strips.
  let corner=min(19.93-x,23.4-z);
  let edge=1.-smoothstep(.015,.48,min(9.96-p.y,p.y-5.));
  let light=white*((cool*(.064+.81*bay+.38*track)+vec3f(1.,.859,.682)*centre*1.07)*high+vec3f(.052,.057,.06));
  var rgb=ambience+light;
  if(p.y>9.12){
    let rib=odRoomRepeat(p.z-41.5,4.);
    let span=1.-smoothstep(1.9,3.8,x);
    let wash=odRoomShine(rib,.52)*span+odRoomShine(x-4.77,.77);
    let faceLight=odRoomShine(radius-3.15,.75);
    let seam=min(odRoomRepeat(x,1.58),odRoomRepeat(p.z-41.5,2.));
    let panel=.77+.23*smoothstep(.002,.028,seam);
    let slot=1.-smoothstep(.07,.24,rib);
    let ao=1.-.36*slot*span*smoothstep(9.83,9.97,p.y);
    let fill=white*(silver*(.084+.565*wash+.68*bay)+warm*faceLight*.89);
    return (rgb+fill)*panel*ao*(.6+.4*smoothstep(0.,1.5,corner));
  }
  // Project ceiling strips and the showcase ring. Suppress beams that
  // continue beyond the shutter or would originate below the floor.
  let gl=p.xz+ray*(9.35-p.y);
  let gx=abs(gl.x);
  let gz=abs(gl.y-63.5);
  let onDeck=smoothstep(.02,.15,r.y)*(1.-smoothstep(22.9,23.65,gz));
  let ringDist=abs(length(gl-vec2f(0.,61.))-3.15);
  let stripDist=abs(gx-4.77);
  let barDist=max(max(0.,gx-2.1),odRoomRepeat(gl.y-41.5,4.));
  let bank=max(0.,abs(gx-11.5)-1.2);
  let bayDist=max(bank,odRoomRepeat(gl.y-43.5,5.));
  let wide=odRoomShine(ringDist,.41);
  let beam=odRoomShine(stripDist,.17);
  let work=odRoomShine(bayDist,.21);
  let crossbar=odRoomShine(barDist,.157)*smoothstep(3.85,4.25,abs(gl.y-61.));
  if(p.y<5.06&&n.y>.63){
    // Microflake epoxy, tyre scuff and a polished turntable inner plate.
    let finish=odSoftField(p.xz*1.94+odSoftField(p.xz*5.6)*.34);
    let near=1.-smoothstep(5.,16.,length(camera.at-p));
    let grit=odSoftField(p.xz*42.);
    let grains=(grit-.5)*near;
    let clean=.755+.245*finish+.135*grains;
    let plate=1.-smoothstep(3.57,3.76,radius);
    let joint=min(odRoomRepeat(p.z-43.5,5.),odRoomRepeat(p.x,2.63));
    let seam=(1.-smoothstep(.004,.025,joint))*(1.-plate);
    let profile=odRoomShine(radius-3.58,.108);
    let trace=odRoomShine(abs(x-1.05),.124)*(.41+.59*finish)*(1.-plate);
    let sheen=(.45+rim*rim*.78)*clean;
    let lacquer=(silver*(beam*.445+.217*crossbar+.28*work)+warm*wide*.52)*onDeck*sheen;
    let foot=1.-.59*(1.-smoothstep(.03,.93,corner));
    let shadowPad=select(1.,.28,m==12u);
    let surface=rgb*(clean-.31*seam-.17*trace)+vec3f(.01,.014,.019)*grains;
    let pool=warm*(.062*profile+.14*odRoomShine(radius-3.58,.044));
    var floorRGB=(surface+lacquer+pool)*foot*shadowPad;
    // Project the soft occlusion of seven parked cars from their actual
    // bays. Fold the search into the two rows, never loop over vehicles.
    if(x>5.8){
      let a=select(select(46.,56.,p.z>51.),select(66.,81.,p.z>73.5),p.z>61.);
      let b=select(select(51.,61.,p.z>56.),76.,p.z>68.5);
      let along=abs(p.z-select(a,b,p.x>0.));
      let side=abs(x-10.63);
      let tire=length(vec2f((side-1.47)*1.45,along-.911));
      let carFoot=max(side-2.16,along-.911);
      let shade=.61*(1.-smoothstep(-.115,.61,carFoot))+.31*(1.-smoothstep(.062,.33,tire));
      let post=length(vec2f(x-15.45,odRoomRepeat(p.z-43.5,10.)));
      let pillar=1.-smoothstep(.28,.88,post);
      let lamp=odRoomPool(vec2f(max(0.,x-8.12)*3.+max(0.,5.4-x)*1.14,(along-.591)*3.1));
      floorRGB=floorRGB*(1.-max(shade,.74*pillar))+warm*.047*lamp;
    }
    let moving=odFrames[1].x==13.;
    let car=select(vec2f(0.,61.),odFrames[2].xz,moving);
    let q=p.xz-car;
    if(dot(q,q)<104.&&r.y>.04){
      let yaw=select(0.,-odFrames[1].y,moving);
      let local=odPair(q,yaw);
      let incident=odPair(ray,yaw);
      let reflected=odCoachReflection(local,incident,finish);
      let cover=reflected.a*(1.-smoothstep(8.,10.,length(q)))*select(.24,1.,m!=2u&&m!=12u&&base.g<.34);
      let intensity=(.135+.091*plate+.093*rim)*clean;
      floorRGB=mix(floorRGB,surface*.49+reflected.rgb*intensity,cover);
      let forward=max(0.,-local.y-2.5);
      let beamWidth=.24+.266*forward;
      let delta=(abs(local.x)-.72-.077*forward)/beamWidth;
      let beams=odRoomShine(delta,1.)*smoothstep(2.42,2.89,-local.y)*(1.-smoothstep(5.8,9.,forward));
      let taper=1./(1.+.35*forward*forward);
      let brake=odRoomPool(vec2f((abs(local.x)-.594)*2.63,(local.y-2.73)*1.49));
      floorRGB+=silver*beams*taper*select(.12,.36,moving)+vec3f(.191,.008,.001)*brake*smoothstep(2.38,2.75,local.y);
    }
    return floorRGB;
  }
  let driving=odFrames[1].x==13.;
  let activeCar=select(vec2f(0.,61.),odFrames[2].xz,driving);
  let dq=p.xz-activeCar;
  let vehicle=dot(dq,dq)<8.46||(x>7.97&&x<13.32&&p.z>44.47&&p.z<82.53);
  if(vehicle&&p.y<6.53&&p.y>5.059){
    // Automotive clear coat and laminated, dark side glass. A second
    // reflected strip follows the curved fender independently of the hood.
    let enamel=m==9u||m==1u;
    let shine=select(.25,1.,enamel||m==2u);
    let panel=odRoomShine(ringDist,.139);
    let blade=odRoomShine(stripDist,.085);
    let lightbox=odRoomShine(r.y-.18+.075*r.x,.039);
    let mid=odRoomShine(r.y-.03-.018*r.x,.017);
    let bright=onDeck*(silver*(.62*blade+.55*crossbar+.48*work)+vec3f(1.,.935,.84)*(.93*panel+.139*wide));
    let row=odRoomShine(odRoomRepeat(p.z+r.z*12.,5.),.78);
    let edgeCoat=cool*(.103+.185*row)*lightbox+warm*.081*mid;
    let coat=(bright+edgeCoat)*shine*(.445+.674*rim*rim);
    let level=smoothstep(5.06,5.94,p.y);
    let gloss=.57+.43*level;
    if(m==1u){
      // The transverse ribs continue across the unlit part of the ring.
      // Their reflection is dimmer and broader than the lamp itself.
      let roof=p.xz+ray*(9.72-p.y);
      let rib=odRoomShine(odRoomRepeat(roof.y-41.5,4.),.137);
      let beamEnd=1.-smoothstep(4.11,4.36,abs(roof.x));
      let ceiling=onDeck*beamEnd*(.012+.053*rib);
      let smoked=mix(vec3f(.002,.005,.008),vec3f(.019,.037,.057),smoothstep(-.06,.84,r.y));
      return smoked+coat*.88+cool*ceiling+vec3f(.067,.106,.147)*rim*rim;
    }
    if(m==9u){
      let pigment=base*(.124+.43*level+.442*face)*(.72+.515*centre+.235*bay);
      let spec=cool*(.019+.063*smoothstep(-.35,.66,r.y))*rim*rim;
      return (pigment+colour*.21+spec+coat)*gloss;
    }
    if(m==2u){
      let machined=odRoomShine(.11-r.y+.082*r.z,.019);
      let side=.81+.19*sin(p.y*21.3);
      return rgb*.84+coat+.042*cool*level+base*((.347+.277*rim)*side+machined*.61);
    }
    return rgb*gloss+coat*.052;
  }
  // Service bays are lit by the upper strip over each number and a cool
  // skirting light. A soft pool of light sits against the rolling shutter.
  let lampY=odRoomShine(p.y-9.078,1.49);
  let lock=odRoomShine(x-19.74,1.52);
  let sidePool=lampY*lock*odRoomShine(dz,1.71);
  let door=odRoomShine(p.y-9.12,1.89)*end;
  let tape=odRoomShine(p.y-5.52,.36)*lock;
  let lamps=silver*(sidePool*1.97+door*.747)+cool*tape*.62;
  let reflectBoard=odRoomPool(vec2f((p.x+2.22)*.297,(p.y-7.367)*1.291))*odRoomShine(p.z-40.38,.69);
  let bright=odRoomShine(x-15.52,1.32)*odRoomShine(p.y-8.37,.73)*end;
  let sky=vec3f(.32,.87,.93);
  rgb+=white*(sky*.22*reflectBoard+silver*.52*bright);
  let stripFill=.38+.62*odRoomShine(odRoomRepeat(x-4.77,6.558),2.28);
  let dark=(1.-.46*edge)*(1.-end*.32*(1.-stripFill));
  let shutter=smoothstep(86.11,86.22,p.z)*(1.-smoothstep(4.68,4.79,x));
  if(shutter>.01){
    let reveal=odRoomRepeat(p.y-5.003,.282);
    let groove=1.-smoothstep(.0,.068,reveal);
    let oil=odSoftField(p.xy*vec2f(1.78,.39));
    rgb*=1.-shutter*(.23*groove+.16*oil);
    rgb+=shutter*vec3f(.025,.036,.046)*odRoomShine(reveal-.063,.019);
  }
  return (rgb+white*lamps+cool*(.018*tape+.036*sidePool)+silver*.017*door)*dark;
}
`;
