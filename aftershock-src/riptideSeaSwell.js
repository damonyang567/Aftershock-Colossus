// Cross seas with a longer fetch past the bridge. The wind ripples fade
// first with distance, leaving the larger swells visible from the ridge.
export const swellCode = `
fn ripSwell(p:vec2f, t:f32, dist:f32, shore:f32)->vec4f {
 if(dist>=420.){return vec4f(0.,1.,0.,0.);}
 let q=p-vec2f(.24,.43)*t;
 let breeze=ripNoise(q*vec2f(.32,.125));
 // Only the long swell and a soft wash remain in the distance.
 let far=smoothstep(87.,146.,dist);
 var horizon=vec4f(0.,1.,0.,0.);
 if(dist>87.){
  let roll=cos(dot(p,vec2f(.425,1.101))-3.402*t+1.84*breeze+.31);
  let gain=1.-smoothstep(146.,420.,dist);
  let slope=(vec2f(.016,.039)*roll+vec2f(.026,-.019)*(breeze-.5))*gain;
  horizon=vec4f(normalize(vec3f(-slope.x,1.,-slope.y)),(.045+.16*breeze)*(1.-smoothstep(.0,1.4,shore))*gain);
  if(dist>=146.){return horizon;}
 }
 let crosswind=ripNoise(vec2f(.37*p.x-.25*p.y,.56*p.y+.38*p.x)-t*vec2f(-.077,.33));
 let fetch=.78+.42*smoothstep(4.,106.,p.y)+.30*breeze;
 let dx=vec4f(.36,-.77,.64,-.23);
 let dz=vec4f(.933,.639,.768,.973);
 let waveNumber=vec4f(1.18,2.31,5.48,10.93);
 let phase=(dx*p.x+dz*p.y)*waveNumber-vec4f(3.402,4.760,7.332,10.355)*t
          +vec4f(2.59,2.86,4.83,4.63)*breeze+vec4f(1.23,-1.17,2.37,2.59)*crosswind;
 let fade=1.-smoothstep(vec4f(180.,98.,64.,28.),vec4f(530.,340.,170.,81.),vec4f(dist));
 // Sharper crests and flatter troughs, most pronounced on short waves.
 let height=sin(phase);
 let waveCos=cos(phase);
 let sw=waveCos*fade*vec4f(.032,.026,.029,.022)*(1.+height*vec4f(.32,.44,.59,.66));
 var slope=vec2f(dot(sw,dx),dot(sw,dz))+vec2f(breeze-.5,crosswind-.5)*.034;
 var grain=crosswind;
 if(dist<61.){
  let a=ripNoise(q*vec2f(2.64,5.22)+vec2f(crosswind,breeze));
  let b=ripNoise(vec2f(p.x*5.14-p.y*3.2,p.y*2.4+p.x*1.6)-t*vec2f(-1.65,.67));
  let close=1.-smoothstep(12.,61.,dist);
  slope+=(vec2f(a,b)-.5)*(.098*close);
  grain=mix(grain,.58*a+.42*b,close);
  // Wind wrinkles refract the sky in short, broken facets. Feeding them
  // through the normal keeps glints tied to the sun and camera direction.
  if(dist<26.){
   let drift=(a-.5)*(b-.5)*3.8+.32*height.w;
   let ripple=cos(vec2f(16.2*p.x+37.7*p.y,47.9*p.y-34.1*p.x)
                  +vec2f(5.3*a+3.7*b,4.7*b-3.1*a)+vec2f(5.4,-4.1)*drift-vec2f(19.9,24.2)*t);
   let rippleGain=(1.-smoothstep(5.,26.,dist))*(.19+.65*smoothstep(.14,.9,breeze));
   slope+=vec2f(.010*ripple.x-.012*ripple.y,.023*ripple.x+.016*ripple.y)*rippleGain;
   grain+=.085*(ripple.x+ripple.y)*rippleGain;
  }
 }
 // Flecks of aerated water run along the lip only where swells overlap.
 let peak=dot(height.xyz,vec3f(.42,.27,.31));
 let lip=smoothstep(.71,.98,height.w)*
         (1.-smoothstep(.055,.49,abs(waveCos.w+1.58*(grain-.5))));
 let breaking=smoothstep(.56,.93,peak+.48*(grain-.5)+.29*(breeze-.5));
 var foam=breaking*(.025+.52*lip*fade.w*smoothstep(.27,.76,grain))*fetch*(1.-smoothstep(18.,73.,dist));
 if(shore<4.8){
  var fine=grain;
  if(dist<79.){
   fine=mix(ripNoise(p*2.83+vec2f(.54,-.61)*t),grain,smoothstep(32.,79.,dist));
  }
  // Old foam drifts with the flow. Fresh patches form where a crest
  // reaches the wall. Neither one traces a fixed ring around the shore.
  let exposure=min(1.,smoothstep(62.,86.,abs(p.x))+.74*smoothstep(108.,139.,p.y));
  let runup=1.+exposure*(.23+.62*crosswind);
  let advance=.5+.27*height.x+.16*height.z+.07*height.y;
  let reach=(.86+1.32*advance+.94*(breeze-.5))*runup;
  let wet=1.-smoothstep(.015,max(.12,reach),shore);
  let contact=1.-smoothstep(.0,.10+.29*fine,shore/runup);
  let eddy=.36*fine+.29*grain+.23*breeze+.12*advance;
  let patches=smoothstep(.37,.76,eddy);
  var bubbles=.12;
  if(dist<45.){
   let cells=ripNoise(q*6.7+vec2f(fine*1.3,crosswind*2.1));
   let froth=smoothstep(.38,.81,cells+.40*(grain-.5));
   let thread=1.-smoothstep(.008,.086,abs(cells+.38*(fine-.5)-.57));
   bubbles=mix(.64*froth+.32*thread,.12,smoothstep(15.,45.,dist));
  }
  let falling=wet*(.17+.73*patches)*(.22+.78*bubbles);
  let hit=contact*(.16+.30*patches)+wet*wet*advance*(.17+.37*fine);
  foam+=(falling+hit)*(.75+.52*exposure)*(1.-smoothstep(3.7,4.8,shore));
 }
 return mix(vec4f(normalize(vec3f(-slope.x*fetch,1.,-slope.y*fetch)),clamp(foam,0.,.95)),horizon,far);
}
`;
