// Same voltage at the glass, in the air and on the road. Stagger one
// brief sag and its softer echo per ballast, without waking CPU uploads.
// Splice into both vertex stages so neither shader depends on draw order.
export const lampBallast=`
 let cycle=fract(t*(.125+.015625*lampId)+.381966*lampId);
 let sag=1.-smoothstep(.001,.012,abs(cycle-.314));
 let echo=1.-smoothstep(.0,.006,abs(cycle-.338));
 let voltage=select(1.-.43*sag-.19*echo,1.,steady);
`;

// Last Ride Out 2 festival.js festMilk + festMeter. Keep the warm spot's
// colour ratios, rolling off close flashlight hits before they bleach ink.
export const lampOptics=`
fn festTorch(p:vec3f,n:vec3f)->vec3f{
 let light=obShotLight(p,n);
 return light/(1.+.48*max(light.r,max(light.g,light.b)));
}
fn festMilk(st:vec2f,N:vec3f,V:vec3f,body:vec3f,bulb:vec3f,dark:f32,span:f32,surge:f32,wet:f32,flash:f32)->vec3f{
 let h=st.y;
 let cap=smoothstep(.267,.287,h);
 let waist=1.-smoothstep(.002,.009,abs(h-.28));
 let phase=st.x*30.;
 let flute=(1.-smoothstep(.18,.56,span))*smoothstep(-.16,-.094,h)*(1.-smoothstep(.198,.263,h));
 let prism=vec2f(sin(phase*6.283185),cos(phase*6.283185));
 let facet=normalize(N+cross(vec3f(0.,1.,0.),N)*(.078*flute*prism.x));
 let R=reflect(-V,facet);
 let edge=pow(1.-clamp(dot(facet,V),0.,1.),4.);
 let sky=mix(vec3f(.084,.096,.09),vec3f(.81,.86,.92),smoothstep(-.18,.38,R.y));

 let street=daylightIrradiance(R);
 let mirror=mix(sky,street*(.61+1.68*smoothstep(-.13,.45,R.y)),.69)*(1.-.88*dark)
   +vec3f(.027,.051,.078)*wet*dark*(.31+.69*edge);
 let seam=1.-smoothstep(.001,.005,abs(h-.266));
 let base=smoothstep(-.168,-.075,h);
 let wall=(.61+.39*base)*(1.-.25*seam-.32*waist);
 let ribs=1.+flute*(.027*prism.y+.018*prism.x);
 let mh=(h-.055)/.092;
 let mantle=exp(-mh*mh)*(1.-.65*cap);
 let filament=mix(vec3f(1.,.78,.46),vec3f(1.,.97,.88),clamp(max(0.,surge-1.)*.85,0.,1.));
 let milk=body*ribs*(1.-.36*cap)+(bulb*ribs+filament*mantle*.74*surge)*(1.-.74*cap)*(.58+.42*base)*(1.-.32*edge);
 let through=smoothstep(-.24,.43,-V.y+.81*N.y);
 let inside=mix(vec3f(.21,.24,.224),vec3f(.78,.813,.843),through);
 let core=mix(milk,inside*(1.-.92*dark)+.18*bulb,.64*cap);
 let bolt=vec3f(.56,.72,1.)*flash*(.16+.52*edge)*(1.+.4*wet);
 return mix(core*wall,mirror,min(.85,(.073+.125*cap+.51*edge)*(1.+.34*wet)))+bolt;
}
fn festMeter(c:VertexOutput,N:vec3f,ink:vec3f,span:f32)->vec3f{
 let V=normalize(camera.at-c.at);
 let R=reflect(-V,N);
 let edge=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
 let dark=c.pilot.y;let charge=c.pilot.z;let pulse=c.pilot.w;let standby=c.dye.w;
 let surge=c.glow.a;let wet=wetFilm();let flash=lightningFlash();
 let torch=festTorch(c.at,N);
 let sky=smoothstep(-.28,.54,R.y);
 let env=mix(vec3f(.052,.047,.039),vec3f(.47,.6,.76),sky)*(1.-.84*dark);
 let bolt=vec3f(.52,.68,1.)*flash*(.12+.36*edge)*(1.+.35*wet);
 let kind=c.axis.w;let st=c.chart;let glow=c.dye.rgb;
 if(kind<.5){
  let margin=min(st,1.-st);
  let inset=smoothstep(0.,.052,min(margin.x,margin.y));
  let label=smoothstep(.56,.59,st.y);
  let light=ink*(.58+.42*inset)*(1.-label*(.26+.39*dark));
  return light*(1.-.42*standby*(1.-label))+ink*torch*.17+env*(.029+.19*edge)*(1.+.85*wet)+bolt;
 }
 if(kind<1.5){
  let scatter=.568+.076*N.y+.026*N.z-.02*N.x;
  let body=vec3f(1.,1.012,.927)*scatter*(1.-.84*dark)+torch*.42;
  let overvolt=max(0.,surge-1.);
  let bulbColor=mix(glow,vec3f(1.,.96,.85),clamp(.38*overvolt+.22*pulse,0.,1.));
  let activeLevel=(1.38*smoothstep(.35,.90,dark)+.46*charge+.98*pulse)*surge;
  let pilotEmber=.074*(1.-.55*standby)*smoothstep(.3,.9,dark);
  let outputLevel=max(pilotEmber,activeLevel);
  return festMilk(st,N,V,body,bulbColor*outputLevel*(1.19-.42*edge),dark,span,surge,wet,flash);
 }
 if(kind<2.5){
  let p=st-.5;let r=length(p);
  let ring=smoothstep(.32,.34,r)*(1.-smoothstep(.43,.46,r));
  let sun=1.-smoothstep(.127,.143,r);
  let rays=smoothstep(.3,.75,cos(13.*atan2(p.y,p.x)))*smoothstep(.16,.18,r)*(1.-smoothstep(.24,.26,r));
  let mark=max(ring,max(rays,sun));
  let jewel=max(.18*(1.-.55*standby),min(1.5,surge));
  return env*(.09+.16*edge)*(1.+.7*wet)+glow*(.055+mark*(.86+.38*pulse))*jewel+glow*torch*.28+bolt;
 }
 return ink*(1.-.36*standby)+ink*torch*.14+env*(.045+.25*edge)*(1.+.8*wet)+bolt;
}
`;
