// Bow pressure peels outwards along the tubes. Two diverging ridges
// outlast the bright, short-lived froth tossed up under the helmsman.
export const wakeCode=`
fn ripWake(p:vec2f,t:f32,boat:vec4f,speed:f32)->vec3f{
 let v=abs(speed);
 if(v<.18){return vec3f(0.);}
 let fwd=boat.zw*sign(speed);
 let side=vec2f(-fwd.y,fwd.x);
 let rel=p-boat.xy;
 let x=dot(rel,side);
 let w=abs(x);
 let d=select(1.65,3.65,speed>0.)-dot(rel,fwd);
 let run=8.+v*1.54;
 if(d< -.64||d>run||w>4.95+.39*d){return vec3f(0.);}
 let throttle=smoothstep(.18,4.6,v)*(.65+.35*smoothstep(3.,13.,v));
 let boost=smoothstep(5.,23.,v);
 let age=max(0.,d);
 let swell=throttle*(1.-smoothstep(run*.32,run,d));
 let turnOn=smoothstep(-.56,.29,d);
 let shoulder=1.-exp(-1.91*age);
 let spread=.42+1.11*shoulder+age*(.345-.079*boost);
 let thick=.23+.25*shoulder+.019*age+.17*boost;
 // Break up the pressure crest at three scales. Use a boat-relative
 // frame for the roll and a world-space frame for the drifting eddies.
 let uv=vec2f(x,d);
 let roll=ripNoise(uv*vec2f(2.3,1.47)-t*vec2f(.82,4.3));
 let curl=ripNoise(p*1.76+fwd*t*.93);
 let eddy=vec2f(x-sign(x)*age*.29,d);
 let grit=ripNoise(eddy*vec2f(22.1,11.3)-vec2f(2.31,21.21)*t);
 let chop=.54*roll+.30*curl+.16*grit;
 let ridge=(w-spread)/thick+(chop-.5)*1.64;
 let sheet=1.-smoothstep(.05,1.26,abs(ridge));
 let strand=1.-smoothstep(.025,.29,abs(ridge-1.34+.56*(curl-.5)));
 let spray=1.-smoothstep(.28,2.75,abs(ridge));
 let plume=1.-smoothstep(.44,7.5,age);
 let swirl=ripNoise(eddy*vec2f(8.92,5.71)+vec2f(2.8*roll,2.6*curl-11.7*t));
 let bubbles=smoothstep(.37,.73,.48*swirl+.52*grit);
 let lace=1.-smoothstep(.012,.078,abs(.66*swirl+.34*chop-.46));
 let holes=smoothstep(.21,.48,.61*swirl+.39*grit);
 let bow=sheet*(.16+.47*holes+.39*lace)+strand*(.14+.7*bubbles)
         +spray*(plume*(.41*bubbles+.26*lace)+.095*roll);
 // The outer lip runs ahead of the spray and curls back down the hull.
 // Flecks outside that lip indicate the falling ends of the jets.
 let lip=ridge-1.96-.36*roll;
 let arc=1.-smoothstep(.017,.19,abs(lip));
 let drops=smoothstep(.64,.83,grit)*smoothstep(.29,.66,swirl);
 let splash=plume*(arc*(.09+.49*lace+.33*bubbles)
            +(1.-smoothstep(.19,1.27,abs(lip)))*drops*.92);
 // Interrupted transverse waves and aerated propeller wash aft.
 let astern=smoothstep(4.25,5.59,d);
 let exhaust=astern*(1.-smoothstep(.22,.65+.092*age,w+.68*(chop-.5)));
 let phase=(4.9-1.7*boost)*age-1.72*w+1.65*roll-2.8*t;
 let ripple=sin(phase);
 let inner=1.-smoothstep(-2.3,-.65,ridge);
 let broken=inner*astern*smoothstep(.76,1.,ripple)*(.09+.59*lace);
 let streak=1.-smoothstep(.023,.36,abs(w-.53-.097*age+.43*(curl-.5)));
 let wash=exhaust*(.12+.42*bubbles+.33*lace)+astern*streak*(.19+.51*holes);
 let foam=swell*turnOn*((.78+.32*boost)*bow+broken+wash+splash);
 let lateral=sheet*(.18*ridge+.28*(curl-.5))+.15*strand+.081*arc+.11*spray*(grit-.5);
 let along=.14*sheet+.053*inner*astern*ripple+.14*exhaust*(grit-.5);
 return vec3f(swell*turnOn*(side*sign(x)*lateral+fwd*along),min(foam,1.));
}
`;
