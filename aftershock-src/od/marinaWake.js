// Inside the loading well, optical depth is measured off the ski's
// tapered waterline. The dark shape and the travelling crests disappear
// from the slip together when its driver boards.
export const marinaWGSL=`
   let berthDetail=awning*(1.-smoothstep(.062,.26,seaFootprint));
   if(berthDetail>.001){
    // Broken highlights from the open transom and the overhead lamps.
    let sunStreak=.46*micro+.31*speck+.23*silk.x;
    let silver=smoothstep(.664,.858,sunStreak+.069*wave.w);
    let capillary=smoothstep(.56,.83,.56*micro+.44*rippled);
    let ridgeLine=1.-smoothstep(.015,.116,abs(2.*silk.y-1.+.26*(speck-.5)));
    let dapple=clamp(.54+.63*rippled+.49*(speck-.5)+.16*(silk.x-.5),.31,1.34);
    let bayTone=water*vec3f(.54,1.22,1.19)*dapple+vec3f(.81,1.34,1.52)*silver+
                vec3f(.06,.22,.27)*ridgeLine*capillary;
    water=mix(water,bayTone,berthDetail);
    // Reflections track the actual long rubber fender, rather than
    // appearing as unconnected patches on the gangway's sunny side.
    let beamEdge=abs(edgeGap-1.237);
    let pier=1.-smoothstep(4.47,5.1,abs(p.x-22.52));
    let bead=1.-smoothstep(.008,.094,abs(beamEdge+.051*(micro-.54)));
    let lap=sin(beamEdge*22.-5.42*t+2.5*eddy+.8*speck);
    let pierWake=pier*(1.-smoothstep(.095,.83,beamEdge));
    water+=berthDetail*pierWake*vec3f(.31,.71,.82)*(.6*bead+.38*smoothstep(.5,.99,lap))*(.29+.84*capillary);
    if(occupied>.5&&hullDist<4.7){
     let rel=p.xz-centre;
     // Stern corners are softly rounded, while the keel rises clear of
     // the waterline at the bow. Distance stays in metres on both sides.
     let aftCap=abs(rel.x+.184)-1.58;
     let beam=.712-.098*smoothstep(1.11,1.91,-rel.x)-.39*smoothstep(.32,1.74,rel.x);
     let chine=vec2f(aftCap,abs(rel.y)-beam+.267);
     let shore=length(max(chine,vec2f(0.)))+min(0.,max(chine.x,chine.y))-.267;
     let gap=shore+.058*(micro-.5)+.087*(eddy-.5)+.032*wave.w;
     let focus=berthDetail*(1.-smoothstep(.68,1.97,gap));
     let pressure=1.-smoothstep(.003,.091,abs(gap));
     let rim=1.-smoothstep(.005,.032+min(.043,seaFootprint),abs(gap-.044));
     let dark=1.-smoothstep(.013,.48,gap);
     let pulse=sin(vec2f(23.83,34.6)*gap-vec2f(7.34,9.88)*t+vec2f(2.9*eddy+.84*micro,3.37*rippled+.94*speck)+lane*3.84);
     let ripple=.74*pulse.x+.26*pulse.y;
     let trough=smoothstep(.11,.83,-ripple);
     let crown=smoothstep(.44,.88,ripple);
     let vein=smoothstep(.68,.97,pulse.x)*smoothstep(.26,.87,micro+.19*speck);
     let pool=clamp(1.-.63*dark-.27*trough+.11*crown,.19,1.18);
     let wakeLight=(.13*crown+.64*vein+.28*rim+.035*pressure)*(.25+.75*speck+.51*capillary);
     let reflected=paint*vec3f(.39,.058,.003)*(.21+.82*rippled+.21*crown);
     let splashLight=vec3f(.61,1.06,1.19)*wakeLight+vec3f(2.6,2.7,2.46)*silver*rim;
     water=mix(water,water*pool+reflected+splashLight,focus);
     mirror=mix(mirror,mirror*(.58+.32*crown)+reflected+1.42*splashLight,focus);
    }
   }
`;
