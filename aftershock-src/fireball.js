// A distant source scarcely brightens a whole road. Its mirror image
// can still burn white in a puddle. Keep source size, hot core and
// the irradiance gathered by rough material separate.
export const fireball=`
// Each texel looks out from the blast, with a full sphere folded onto
// the square. Store increasing optical depths along that ray. A lit
// point in front of a wall stays lit while a room behind it stays dim.
fn burstFold(q:vec2f)->vec2f{
 return (1.-abs(q.yx))*select(vec2f(-1.),vec2f(1.),q>=vec2f(0.));
}
fn burstPath(i:u32){
 let layer=i>>12u;
 let pixel=vec2u(i&63u,(i>>6u)&63u);
 let code=u32(flashes[17u][layer+1u]);
 let source=flashes[code];
 let ball=flashes[code+1u];
 let a=(vec2f(pixel)+.5)*(2./64.)-1.;
 let z=1.-abs(a.x)-abs(a.y);
 let dir=normalize(vec3f(select(a,burstFold(a),z<0.),z));
 // Persistent burners reserve lamp.y for the steady shadow height.
 let centre=vec3f(source.x,select(source.y,ball.y,code>=448u),source.z);
 let origin=(centre-probeCorner())/probeSpan();
 let step=dir/probeSpan();
 var range=vec4f(53.);
 var opacity=0.;
 let begin=max(1.125,ball.z*.845);
 for(var j=0u;j<59u;j++){
  let t=begin+f32(j)*.813;
  let uv=origin+step*t;
  if(any(uv<vec3f(.0))||any(uv>=vec3f(1.))){break;}
  let density=textureSampleLevel(lightSources,linearSampler,uv,0.).a;
  if(density<=.048){continue;}
  opacity+=density-.048;
  range=min(range,select(vec4f(53.),vec4f(t),vec4f(opacity)>=vec4f(.13,.36,.693,1.19)));
  if(opacity>=1.19){break;}
 }
 textureStore(burstStops_next_,vec3u(pixel,layer),range);
}
fn burstOpen(delta:vec3f,d:f32,slice:u32)->f32{
 let n=delta/max(.0001,dot(abs(delta),vec3f(1.)));
 let oct=select(n.xy,burstFold(n.xy),n.z<0.);
 let uv=clamp(oct*.5+.5,vec2f(.0078125),vec2f(.9921875));
 let stops=textureSampleLevel(burstStops,linearSampler,vec3f(uv,(f32(slice)+.5)*.5),0.);
 let edge=.37+d*.031;
 let low=d-1.218-edge;let high=d-.786+edge;
 // Increasing thresholds stay ordered under linear filtering. Only
 // a partial shadow needs the four separate penumbra weights.
 if(stops.x>=high){return 1.;}
 if(stops.w<=low){return 0.;}
 let passThrough=smoothstep(vec4f(low),vec4f(high),stops);
 return dot(passThrough,vec4f(.331,.29,.229,.15));
}
fn burstLight(p:vec3f,n:vec3f,ray:vec3f,base:vec3f,specular:vec3f,roughness:f32,film:f32)->vec3f{
 var color=vec3f(0.);
 let sources=flashes[17u];
 let count=u32(sources.x);
 if(count==0u){return color;}
 let blur=roughness*roughness;
 let dryWidth=.0027+blur*blur*.761;
 let wetWidth=.0019+.087*blur;
 for(var j=0u;j<count;j++){
  let code=u32(sources[j+1u]);
  let source=flashes[code];
  let delta=source.xyz-p;
  let d2=dot(delta,delta);
  if(d2>=2304.){continue;}
  let lamp=flashes[code+1u];
  let dist=sqrt(max(.00001,d2));
  let l=delta/dist;
  let radius2=lamp.z*lamp.z;
  let angular=min(1.,radius2/max(.0001,d2));
  let wrap=min(.5,lamp.z/max(.01,dist));
  let incidence=clamp((dot(l,n)+wrap)/(1.+wrap),.0,1.);
  let power=lamp.x*(1.-smoothstep(34.,48.,dist));
  let hue=mix(vec3f(1.,.206,.043),vec3f(1.,.463,.176),lamp.w);
  let diffuse=(base+.018)*(incidence+.043)*min(1.72,angular*7.95);
  let shadowRay=vec3f(-delta.x,select(-delta.y,p.y-lamp.y,code>=448u),-delta.z);
  let light=burstOpen(shadowRay,dist,j);
  let bounce=diffuse*(.031+.969*light);
  if(light<=0.||incidence<=0.){
   color+=hue*power*bounce;
   continue;
  }
  // Integrate a rough reflected disc. A broader lobe preserves energy
  // by losing peak brightness. The thin coat has its own sharp image.
  let facing=max(.0,dot(ray,l));
  let spread=dryWidth+angular;
  let miss=2.-2.*facing;
  let gain=angular*spread/((miss+spread)*(miss+spread));
  let glaze=wetWidth+angular;
  let wet=film*angular*glaze/((miss+glaze)*(miss+glaze));
  let spec=(specular*gain*(2.82+incidence)+vec3f(wet*3.49))*smoothstep(.0,.128,incidence);
  color+=hue*power*(spec*light+bounce);
 }
 return color;
}
`;
