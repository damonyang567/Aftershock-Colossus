// Use the same light and fog response before and after cladding separates.
export const surfaceLight=/*wgsl*/`
fn h2(x:vec2f)->f32{
 var p=fract(vec3f(x.xyx)*vec3f(.1231,.1039,.1437));
 p+=dot(p,p.zxy+34.38);
 return fract((p.x+p.y)*p.z);
}
fn noise(x:vec2f)->f32{
 let u=floor(x);let d=fract(x);
 let t=d*d*(3.-2.*d);
 return mix(mix(h2(u),h2(u+vec2f(1,0)),t.x),mix(h2(u+vec2f(0,1)),h2(u+vec2f(1,1)),t.x),t.y);
}
fn finishGrain(q:vec2f,pix:f32)->f32{
 let d=1.-smoothstep(.016,.183,pix);
 return .961+.079*noise(q*.77)+d*(h2(floor(q*38.))-.5)*.092;
}
fn campusDiffuse(p:vec3f,n:vec3f,sun:vec3f,sh:f32,day:f32)->vec3f{
 let NdotL=max(0.,dot(n,sun));
 let sky=vec3f(.428,.492,.563)*(.91+.32*n.y);
 let bounce=vec3f(.115,.092,.068)*(1.-n.y);
 let irrad=vec3f(1.38,1.18,1.02)*NdotL*sh;
 let occlusion=.74+.26*smoothstep(-.41,1.8,p.y);
 let artificial=vec3f(.025,.049,.085)*(.82+.25*n.y);
 return mix(artificial,sky+bounce+irrad,day)*occlusion;
}
fn campusAir(outColour:vec3f,p:vec3f,dist:f32,eyeY:f32,haze:f32,day:f32)->vec4f{
 let skyFog=mix(vec3f(.026,.045,.09),vec3f(.49,.631,.76),day);
 let fogDistance=dist*mix(1.,.25,smoothstep(185.,891.,eyeY));
 let beyond=max(0.,max(abs(p.x)-448.,abs(p.z)-720.));
 let skyline=smoothstep(6.,474.,beyond);
 let fog=1.-exp(-max(0.,fogDistance-63.)*(.00139+.002*haze)-skyline*.981);
 let lifted=pow(max(vec3f(.0003),outColour),vec3f(.843));
 return vec4f(mix(lifted,skyFog,fog),1.);
}
`;
