// Bedrock pigment stays fixed to the bay. Fine sand ripples and
// convergence lines give way to broad shoals as the eye climbs.
export const reefCode = `
fn ripReef(p:vec2f,t:f32,shallow:f32)->vec3f{
 // The sandbar contours cross the current. Each octave follows a
 // different bearing, so the breaks never trace the noise lattice.
 let turn=mat2x2f(vec2f(.835,.55),vec2f(-.55,.835));
 let shelf=ripNoise((turn*p)*vec2f(.107,.072)+vec2f(3.82,7.21));
 // The submerged shelf also gives the channel its broad variation.
 let abyss=mix(vec3f(.0012,.028,.056),vec3f(.002,.077,.094),shelf);
 if(shallow<=0.){return abyss;}
 let tideMark=ripNoise((turn*turn*p)*.293+vec2f(shelf*2.6,-shelf*1.83));
 let depthFade=clamp(shallow+shallow*(1.-shallow)*(1.06*(shelf-.5)+.55*(tideMark-.5)),0.,1.);
 let blue=mix(abyss,vec3f(.002,.185,.187),depthFade*(.24+.76*depthFade));
 if(depthFade<.27){return blue;}
 let proximity=1.-smoothstep(26.,84.,length(camera.at.xz-p)+abs(camera.at.y)*.7);
 let relief=ripNoise((turn*p)*vec2f(1.43,.87)+vec2f(tideMark*1.38,-shelf*.89));
 // Fade the fine limestone before individual facets become subpixel.
 var detail=0.;
 if(proximity>0.){
  detail=proximity*(ripNoise((turn*p)*3.58+vec2f(relief*1.43,tideMark*1.69))-.5);
 }
 let field=.38*(1.-shelf)+.42*tideMark+.20*relief+.24*detail;
 let coral=smoothstep(.31,.73,field);
 let shoal=smoothstep(.27,.98,depthFade);
 let sand=mix(vec3f(.002,.221,.22),vec3f(.048,.475,.338),smoothstep(.59,1.,depthFade));
 let lit=clamp(.65*shelf+.35*relief+.46*detail,0.,1.);
 let stone=mix(vec3f(.001,.067,.078),vec3f(.017,.217,.179),lit);
 let bed=mix(sand,stone,coral)*(.86+.28*relief+.33*detail);
 var tint=mix(blue,bed,shoal);
 if(proximity*shoal>.01){
  // Intersections of three refracted wavefronts light the sand.
  let q=vec3f(3.91*p.x,3.32*p.y,2.76*p.x-2.31*p.y);
  let wave=sin(q+vec3f(t*.79,-t*.64,t*.45)+vec3f(2.7*relief,3.7*tideMark,2.3*relief)+detail);
  let span=max(max(wave.x,wave.y),wave.z)-min(min(wave.x,wave.y),wave.z);
  let mid=wave.x+wave.y+wave.z-3.*min(min(wave.x,wave.y),wave.z)-span;
  let focus=1.-smoothstep(.01,.125,span-mid);
  let crest=focus*focus*(.23+.77*smoothstep(.09,1.2,span));
  tint+=proximity*shoal*(vec3f(.053,.13,.094)*crest*(1.-.51*coral)+tint*(.12*(relief-.5)+.08*detail));
 }
 return tint;
}
`;
