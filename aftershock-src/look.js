import {breeze} from './breeze.js';
import {canopyRows} from './spans.js';
import {pavementUpdate} from './illumination.js';
import {state as s} from './state.js';
// A physical world-space sun in the shadow pass and the sky. All live
// compounds are transformed here too, including after their second cut.
export const buffers={leafSprings:()=>canopyRows*48};
export const textures={treeWind:{format:'rgba16float',size:[256,canopyRows/256,1]},streetGap:{format:"depth16unorm",size:[1792,1792]},stratus:{source:"cdn/value.d98bb18150ad54e41727105e755a3e5e173855818499ae52760267997a898392.png"}};
// Its depth goes in 65536 steps of .1 mm, inside its reader's own bias.
const groundView=(view,out)=>{
 out.at.space=1;out.at.x=s.waterfront&&s.game!==102?12:(s.pavementX||0);
 // The near plane sits 6.25 mm below the club paving. A bearing
 // on the finished surface remains in view, the supporting slab does not.
 out.at.y=s.game===102&&s.pavementDeck?46.34375:2.;out.at.z=s.game===102?(s.pavementZ||0):s.waterfront?-102:s.south?76:0;
 out.rotation.x=1.570796327;out.rotation.y=0;out.rotation.z=0;
 out.size.x=104;out.size.y=104;out.size.z=6.;out.fov=0;
};
export const passes=[
 {label:"Air passing through the crowns",shader:"deflect",ahead:true,target:"treeWind",count:()=>!s.curtain.open||breeze.asleep&&passes[0].ran?0:breeze.n},
 {label:"Ground clearance",shader:"clearance",ahead:true,target:"streetGap",times:pavementUpdate(),camera:groundView}];
// A reflected ray never requests the moon disc, stars or cloud volumes.
// Give the shade-only pass just the common prefix, with the identical arithmetic.
const duskBase=` let d=vec3f(direction.x,max(0.,direction.y),direction.z);
 let sun=obSolar();
 let moon=obLunar();
 let night=smoothstep(.664,.937,nightfall());
 let fire=obGlow();
 let clouds=cloudCover();
 let sunward=clamp(dot(d,sun),0.,1.);
 let lunar=clamp(dot(d,moon),0.,1.);
 let axis=clamp(dot(d.xz,vec2f(.49,-.872)),0.,1.);
 let west=axis*axis*axis*axis;
 let halo=1./(1.+76.*(1.-sunward));
 let ice=1./(1.+125.*(1.-lunar));
 let y=d.y;
 let haze=exp(-y*4.52);
 let belt=exp(-y*11.8);
 let sunset=fire*(1.-.77*clouds);
 let daylight=1.-night;
 // A cold violet layer between the last red light and the deep upper sky.
 let zenith=mix(vec3f(.0021,.0053,.019),vec3f(.013,.039,.141),daylight);
 let bank=mix(vec3f(.024,.059,.138),vec3f(.121,.116,.267),daylight);
 let rose=vec3f(.467,.075,.011)+vec3f(2.14,.356,.019)*west;
 var skyColor=zenith+haze*bank+sunset*(rose*haze+vec3f(.975,.264,.018)*belt);
 let glare=vec3f(.211,.389,.646)*ice*(.148+.26*ice);
 let shore=vec3f(.119,.054,.027)*belt*(.32+.68*west);
 skyColor+=night*(glare+shore);
 skyColor+=sunset*vec3f(2.71,.558,.035)*(.84*halo+.66*halo*halo+.33*west*haze);
`;
export const shader=`
struct Bending{wood:vec4u,flex:vec3f,epoch:f32,velocity:vec3f}
var<storage,read_write> leafSprings:array<Bending>;
// Ten leaf sprays on one short branch share a hinge. Solve the
// damped spring analytically, once, before the sun and mirror views: they
// all read the displacement from the texture.
fn deflect(i:u32){
 let wood=cityFxGreen[i];let body=(wood.w>>8u)&8191u;
 let ends=gridEnds(wood.xyz);
 let mid=(ends[0]+ends[1])*.5;
 var p=mid;
 if(body!=0u){p=(cityFxFrames[body]*vec4f(mid,1.)).xyz;}
 let info=branchAir[0];let before=branchAir[1];
 let phase=cityFxHash(mid.xz+mid.y*2.37);
 var air=vec3f(0.);
 if(before.w>0.){
  let uv=(p-before.xyz)/(standardAir*before.w);
  if(all(uv>vec3f(0.))&&all(uv<vec3f(1.))){
   let flow=textureSampleLevel(flowAir,linearSampler,uv,0.).xyz;
   // Quiet air already drives the ambient movement on the sprays.
   air=flow*smoothstep(.68,2.13,length(flow));
  }
 }
 let gust=cityFxWeather[3].x*2.73-dot(mid.xz,vec2f(.39,.057));
 let draught=downpour()*(1.9+.73*sin(gust)+.61*sin(1.71*gust+mid.y));
 air+=vec3f(.64,-.16,.35)*draught;
 let top=smoothstep(.25,3.9,p.y);
 let force=air*(.233*top*inverseSqrt(14.1+dot(air,air)));
 var x=vec3f(0.);var v=vec3f(0.);
 let old=leafSprings[i];
 if(old.epoch==info.y&&all(old.wood==wood)){x=old.flex;v=old.velocity;}
 let a=4.29+phase*1.93;let w=11.4+4.6*phase;
 let dt=info.x;let b=exp(-a*dt);
 let c=b*cos(w*dt);let sn=b*sin(w*dt)/w;
 let y=x-force;
 x=force+y*c+(v+a*y)*sn;
 v=v*c-(a*v+(a*a+w*w)*y)*sn;
 for(var j=0u;j<u32(info.z);j++){
  let shot=branchAir[2u+j*2u];
  let interval=branchAir[3u+j*2u];
  let r=p-shot.xyz;let d=length(r);
  let reach=8.+7.*shot.w;
  if(d<=interval.x||d>interval.y||d>reach){continue;}
  // A sheltered crown sees a weaker impulse. Slower air coming
  // round corners still acts on it through the transport volume.
  let wall=max(coverAt(p-r*.31),max(coverAt(p-r*.51),coverAt(p-r*.76)));
  let strength=shot.w*6.46*(1.-smoothstep(2.,reach,d))/(1.+.117*d);
  // Apply only the time since this front actually reached the twig.
  // Otherwise a low frame rate bends the far side of a crown early.
  let elapsed=clamp((interval.y-d)/343.,0.,dt);
  let impulse=r*(top*strength*mix(1.,.11,wall)/max(.47,d));
  let residual=exp(-a*elapsed);
  let respond=residual*sin(w*elapsed)/w;
  x+=impulse*respond;
  v+=impulse*(residual*cos(w*elapsed)-a*respond);
 }
 // A short plastic stop at full travel. Remove outward velocity,
 // never the returning or tangential component of the branch.
 if(dot(x,x)>.103684){
  let n=normalize(x);x=n*.322;v-=n*max(0.,dot(n,v));
 }
 leafSprings[i]=Bending(wood,x,info.y,v);
 textureStore(treeWind_next_,vec3u(i&255u,i>>8u,0u),vec4f(x,1.));
}
// Filled by the same bearing as both orthographic views in sunMaps.
// Four numbers and never a bare vec3f: Safari's compiler writes a uniform of
// three as __unpack(...), Metal knows no such function and the sky is lost.
var<uniform> cityFxSun:vec4f;
// Fitted ramps and their fractured replacements must agree about what
// counts as ground. The painted tactile pad is the receiver itself.
// Recording it as an obstacle would give the pad zero clearance.
fn abovePavement(m:u32,height:f32)->bool{
 // Miami's sand and turf (including inlaid lobby floors) are the
 // receiver. Their intact and cut faces must never hide a chair foot.
 if(camera.at.y>40.&&(m==12u||m==28u)&&height<43.356){return false;}
 let beach=cityFxSun.x>0.&&(m==44u||m==3u);
 let terrain=beach||m==1u||m==2u||m==4u||m==16u||(m>=20u&&m<=23u);
 return m<64u&&(!terrain||height>.159);
}
// Filter a visibility response, never a depth. A missing texel next to
// a ground contact represents open light, not an elevated wheel.
fn clearanceWeights(f:vec2f)->vec4f{
 return vec4f(1.-f.x,f.x,f.x,1.-f.x)*vec4f(f.y,f.y,1.-f.y,1.-f.y);
}
fn pavementLight(p:vec3f)->f32{
 let q=project(p,streetGap_camera);
 let extent=max(abs(q.x-.5),abs(q.y-.5));
 var fade=smoothstep(.452,.495,extent);
 // Fade the extra street at dusk before the old night view returns.
 if(abs(streetGap_camera.at.x)==26.&&abs(p.x)>47.){
  fade=max(fade,smoothstep(.452,.495,abs(p.x)/104.)*smoothstep(.32,.645,nightfall()));
 }
 if(fade>=1.){return 1.;}
 let uv=q.xy*1792.-.5;
 let live=textureGather(streetGap,nearestSampler,q.xy);
 let gap=select(vec4f(6.),abs(live-q.z)*6.,(live>vec4f(.00001))&(live<vec4f(.99999)));
 let press=1.-smoothstep(vec4f(.007),vec4f(.078),gap);
 let weights=clearanceWeights(fract(uv));
 let tread=dot(press,weights);
 // A single gathered footprint is enough for the continuous rail
 // shoe and cupboard plinths. The open gallery keeps its skylight.
 if(streetGap_camera.at.y>40.){
  let cover=dot(weights,1.-smoothstep(vec4f(.018),vec4f(.73),gap));
  return mix(max(.035,(1.-.68*cover)*(1.-.85*tread)),1.,fade);
 }
 // Keep each bilinear footprint overlapping the centre and its two
 // neighbours. At 2.1 cells their support separated on a thin post:
 // the paving could brighten at its foot and darken again farther out.
 // A 79 mm radius still clears the shoulder of a bike tyre.
 var v=vec2f(.965925826,.258819045);
 var nearFoot=0.;
 var occlusion=0.;
 for(var i=0;i<6;i++){
  let sampleUV=q.xy+v*(1.36/1792.);
  let g=textureGather(streetGap,nearestSampler,sampleUV);
  let valid=(g>vec4f(.00001))&(g<vec4f(.99999));
  let d=abs(g-q.z)*6.;
  let weight=select(vec4f(0.),clearanceWeights(fract(sampleUV*1792.-.5)),valid);
  nearFoot+=dot(weight,1.-smoothstep(vec4f(.007),vec4f(.126),d));
  occlusion+=dot(weight,1./(1.+6.1*d*d));
  v=vec2f(.5*v.x-.866025404*v.y,.866025404*v.x+.5*v.y);
 }
 // A thin, low obstacle can cover only a fraction of one filtered
 // footprint. Preserve that fraction instead of squaring it away.
 // At full coverage the floor still receives diffuse light from the
 // sides. A pressed tread keeps its sharply defined bearing patch.
 let blocked=min(6.,occlusion);
 // An undercarriage blocks a wide part of the bright coastal sky.
 // Use the measured footprint so the darkness goes with the wheels
 // when the body rolls, lifts or breaks apart.
 let coast=cityFxSun.x>0.;
 let ambient=(1.-blocked*(.222-.0124*blocked))*(1.-select(0.,.084,coast)*blocked);
 let sweep=min(1.,nearFoot*select(1./2.65,1./2.18,coast));
 let cover=mix(.867*sweep*(1.58-.58*sweep),1.,tread);
 let light=max(.005,ambient*(1.-.985*cover));
 return mix(light,1.,fade);
}
// A planar surface has an exact receiving plane. Keep the old
// normal allowance on rounded profiles whose shade normal bends
// independently of the mesh that casts the shadow.
fn sunAllowance(n:vec3f)->f32{
 let flat=max(abs(n.x),max(abs(n.y),abs(n.z)));
 return select(1.,1.-smoothstep(.96,.9999,flat),cityFxSun.x>0.);
}
// The 512 m district texels are already as wide as a rooftop's
// penumbra. Compare the four depths at the true receiver plane before
// filtering them, rather than offsetting the whole building.
fn shoreBlock(map:texture_depth_2d,q:vec3f,slope:vec2f,span:vec3f)->vec3f{
 let dim=f32(textureDimensions(map).x);
 let cell=span.x/dim;
 let grid=q.xy*dim-.5;
 let f=fract(grid);
 let d=slope*cell;
 let z=textureGather(map,nearestSampler,(floor(grid)+1.)/dim);
 let gaps=(q.z-z)*span.y+vec4f(d.y,d.x+d.y,d.x,0.)-dot(d,f);
 let lit=select(vec4f(0.),vec4f(1.),gaps<=vec4f(span.z+cell*.078));
 return vec3f(dot(lit,clearanceWeights(f)),max(max(gaps.x,gaps.y),max(gaps.z,gaps.w)),cell);
}
// How far a reader of a map of the sun stands off its surface, and how far
// apart its taps lie, are measured in that map's own cells.
fn districtSun(p:vec3f,n:vec3f)->f32{
 let cell=2560./f32(textureDimensions(districtDepth).x);
 let offset=(n*.105+cityFxSun.xyz*.133)*sunAllowance(n);
 let q=project(p+offset*cell,districtDepth_camera);
 let edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.5||q.z<.002||q.z>.998){return .73;}
 let coarse=2560./f32(textureDimensions(districtStir).x);
 let r=project(p+offset*coarse,districtStir_camera);
 var s=0.;
 if(cityFxSun.x>0.){
  let slope=vec2f(dot(n,districtDepth_camera.right),-dot(n,districtDepth_camera.up))/max(.28,dot(n,cityFxSun.xyz));
  let span=vec3f(512.,590.,.013);
  s=min(shoreBlock(districtDepth,q,slope,span).x,shoreBlock(districtStir,r,slope,span).x);
 }else{
  let d=vec2f(.000244,.000093);
  s=min(fourTaps(districtDepth,q-vec3f(0.,0.,.000033)*cell,d*cell),fourTaps(districtStir,r-vec3f(0.,0.,.000033)*coarse,d*coarse));
 }
 return mix(s,.73,smoothstep(.46,.5,edge));
}
fn fourTaps(map:texture_depth_2d,q:vec3f,d:vec2f)->f32{
 let v=vec2f(-d.y,d.x);
 return .25*(textureSampleCompareLevel(map,shadowSampler,q.xy+d,q.z)+textureSampleCompareLevel(map,shadowSampler,q.xy-d,q.z)+
  textureSampleCompareLevel(map,shadowSampler,q.xy+v,q.z)+textureSampleCompareLevel(map,shadowSampler,q.xy-v,q.z));
}
// One look at the near sun, for a point in the air: past what stands and
// past what moves.
fn sunTap(q:vec3f)->f32{
 return min(textureSampleCompareLevel(cityFxDepth,shadowSampler,q.xy,q.z),textureSampleCompareLevel(stirDepth,shadowSampler,q.xy,q.z));
}
// The first look and phones keep their four-read ceiling. One gather
// handles open sun and close contact. For high blockers the remaining
// three samples reach out to the same source as the full street.
fn shoreSketch(map:texture_depth_2d,q:vec3f,slope:vec2f)->f32{
 let h=shoreBlock(map,q,slope,vec3f(98.,164.,.004));
 let spread=min(.21,.00465*h.y);
 if(h.x>=1.||spread<=.55*h.z){return h.x;}
 let a=vec2f(.77425260,.15694877)*spread;
 let b=vec2f(-.52304792,.59204803)*spread;
 let dx=vec3f(a/98.,dot(a,slope)/164.);
 let dy=vec3f(b/98.,dot(b,slope)/164.);
 let z=q.z-((abs(slope.x)+abs(slope.y))*h.z+.003)/164.;
 let rays=textureSampleCompareLevel(map,shadowSampler,q.xy+dx.xy,z+dx.z)+textureSampleCompareLevel(map,shadowSampler,q.xy+dy.xy,z+dy.z)
  +textureSampleCompareLevel(map,shadowSampler,q.xy-(dx.xy+dy.xy),z-(dx.z+dy.z));
 return mix(h.x,rays/3.,.73*smoothstep(.55,1.73,spread/h.z)*smoothstep(0.,.08,1.-h.x));
}
// The far maps are asked in one place: a compiler lays what is asked down
// again wherever it is asked.
fn sunlit(p:vec3f,n:vec3f)->f32{
 let cell=3072./f32(textureDimensions(cityFxDepth).x);
 let offset=(n*.021+cityFxSun.xyz*.027)*sunAllowance(n);
 let q=project(p+offset*cell,cityFxDepth_camera);
 let edge=max(abs(q.x-.5),abs(q.y-.5));
 let beyond=edge>.5||q.z<.001||q.z>.999;
 var s=0.;
 if(!beyond){
  let coarse=3072./f32(textureDimensions(stirDepth).x);
  let r=project(p+offset*coarse,stirDepth_camera);
  if(cityFxSun.x>0.){
   let slope=vec2f(dot(n,cityFxDepth_camera.right),-dot(n,cityFxDepth_camera.up))/max(.28,dot(n,cityFxSun.xyz));
   s=min(shoreSketch(cityFxDepth,q,slope),shoreSketch(stirDepth,r,slope));
  }else{
   let d=vec2f(.000239,.000112);
   s=min(fourTaps(cityFxDepth,q,d*cell),fourTaps(stirDepth,r,d*coarse));
  }
 }
 if(beyond||edge>=.458){s=mix(s,districtSun(p,n),select(smoothstep(.458,.498,edge),1.,beyond));}
 return s;
}
// Shadow penumbrae are proportional to the distance from the occluder.
// A shoe against the sidewalk stays sharp under a soft rooftop shadow.
// Correct the receiver depth across the filter on oblique walls.
fn diskLight(p:vec3f,n:vec3f)->f32{
 let pad=sunAllowance(n);
 let q=project(p+n*(.017*pad)+cityFxSun.xyz*(.019*pad),cityFxDepth_camera);
 let edge=max(abs(q.x-.5),abs(q.y-.5));
 let beyond=edge>.498||q.z<.001||q.z>.999;
 var s=0.;
 if(!beyond){
  let coarse=3072./f32(textureDimensions(stirDepth).x);
  let r=project(p+(n*.017+cityFxSun.xyz*.019)*(coarse*pad),stirDepth_camera);
  if(cityFxSun.x>0.){
   let slope=vec2f(dot(n,cityFxDepth_camera.right),-dot(n,cityFxDepth_camera.up))/max(.28,dot(n,cityFxSun.xyz));
   // Moving shadows cannot remove any more light behind an opaque
   // standing wall. Reuse the work saved here for the gallery contact.
   s=shoreDisk(cityFxDepth,q,slope);
   if(s>0.){s=min(s,shoreDisk(stirDepth,r,slope));}
  }else{
   s=min(diskTaps(cityFxDepth,q,n),diskTaps(stirDepth,r,n));
  }
 }
 if(beyond||edge>=.458){s=mix(s,districtSun(p,n),select(smoothstep(.458,.498,edge),1.,beyond));}
 return s;
}
fn shoreWeight(gap:vec4f,bias:f32,x:vec2f,y:vec2f)->f32{
 return dot(select(vec4f(0.),vec4f(1.),gap<=vec4f(bias)),x.xyyx*y.yyxx);
}
// Measure the separation in metres at each texel centre. A single
// comparison depth for an entire footprint detaches wheel shadows
// and loses thin trim in the low, oblique light on the beach.
fn shoreDisk(map:texture_depth_2d,q:vec3f,slope:vec2f)->f32{
 let dim=f32(textureDimensions(map).x);
 let cell=98./dim;
 let grid=q.xy*dim-.5;
 let f=fract(grid);
 // Centre each gather explicitly. Filtering precision can otherwise
 // cross a texel boundary before the analytic weights do.
 let uv=(floor(grid)+1.)/dim;
 let d=slope*cell;
 let plane=vec4f(d.y,d.x+d.y,d.x,0.)-dot(d,f);
 let a=(q.z-textureGather(map,nearestSampler,uv,vec2i(-1,-1)))*164.+plane-(d.x+d.y);
 let b=(q.z-textureGather(map,nearestSampler,uv,vec2i( 1,-1)))*164.+plane+(d.x-d.y);
 let c=(q.z-textureGather(map,nearestSampler,uv,vec2i(-1, 1)))*164.+plane+(d.y-d.x);
 let e=(q.z-textureGather(map,nearestSampler,uv,vec2i( 1, 1)))*164.+plane+(d.x+d.y);
 let upper=max(max(a,b),max(c,e));
 let gap=max(max(upper.x,upper.y),max(upper.z,upper.w));
 let bias=.004+cell*.078;
 if(gap<=bias){return 1.;}
 // The sun subtends a radius of 0.266 degrees. Reuse the same 16
 // depths for both the blocker search and the full near penumbra.
 let spread=min(.225,.00465*gap);
 let radius=spread/cell;
 if(radius<=1.45&&all(min(min(a,b),min(c,e))>vec4f(bias))){return 0.;}
 let inner=vec4f(c.z,e.w,b.x,a.y);
 let contact=dot(select(vec4f(0.),vec4f(1.),inner<=vec4f(bias)),clearanceWeights(f));
 if(radius<=.5){return contact;}
 let lo=.25*(1.-f)*(1.-f);
 let hi=.25*f*f;
 let l=vec2f(lo.x,.5-hi.x);let r=vec2f(.5-lo.x,hi.x);
 let t=vec2f(lo.y,.5-hi.y);let u=vec2f(.5-lo.y,hi.y);
 let wide=shoreWeight(a,bias,l,t)+shoreWeight(b,bias,r,t)+shoreWeight(c,bias,l,u)+shoreWeight(e,bias,r,u);
 let shade=mix(contact,wide,smoothstep(.5,1.5,radius));
 if(radius<=1.45){return shade;}
 // Only distant blockers need light outside this footprint.
 let v=vec2f(.931,.365)*(.775*spread);
 let w=vec2f(-v.y,v.x);
 let dx=vec3f(v/98.,dot(v,slope)/164.);
 let dy=vec3f(w/98.,dot(w,slope)/164.);
 let z=q.z-((abs(slope.x)+abs(slope.y))*cell+.003)/164.;
 let rays=textureSampleCompareLevel(map,shadowSampler,q.xy+dx.xy,z+dx.z)+textureSampleCompareLevel(map,shadowSampler,q.xy-dx.xy,z-dx.z)
  +textureSampleCompareLevel(map,shadowSampler,q.xy+dy.xy,z+dy.z)+textureSampleCompareLevel(map,shadowSampler,q.xy-dy.xy,z-dy.z);
 // Let the last sliver of a blocker leave the gather continuously.
 return mix(shade,.25*rays,.68*smoothstep(1.45,3.,radius)*smoothstep(0.,.04,1.-wide));
}
fn diskTaps(map:texture_depth_2d,q:vec3f,n:vec3f)->f32{
 let coord=vec2i(q.xy*vec2f(textureDimensions(map)));
 let depth4=vec4f(textureLoad(map,coord+vec2i(1,1),0),
    textureLoad(map,coord+vec2i(-1,1),0),
    textureLoad(map,coord+vec2i(-1,-1),0),
    textureLoad(map,coord+vec2i(1,-1),0));
 let gaps=clamp((q.z-depth4)*164.-.037,vec4f(0.),vec4f(31.));
 let gap=dot(gaps,vec4f(1.))/max(1.,dot(smoothstep(vec4f(.02),vec4f(.26),gaps),vec4f(1.)));
 let radius=min(.146,sqrt(.00048+.000036*gap*gap));
 let dz=vec2f(dot(n,cityFxDepth_camera.right),-dot(n,cityFxDepth_camera.up))*(radius/(164.*max(.28,dot(n,cityFxSun.xyz))));
 let disk=array<vec2f,8>(vec2f(-.207,-.107),vec2f(.323,.261),vec2f(-.457,.453),vec2f(.361,-.552),
  vec2f(-.791,-.361),vec2f(.783,-.032),vec2f(-.111,.876),vec2f(-.189,-.906));
 var litFraction=0.;
 for(var j=0;j<8;j++){
  let tap=disk[j];
  let z=q.z+clamp(dot(tap,dz),-.0016,.0016)-.000031;
  litFraction+=textureSampleCompareLevel(map,shadowSampler,q.xy+tap*(radius/98.),z);
 }
 return litFraction*.125;
}
fn cityFxHash(p:vec2f)->f32{
 var a=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
fn cloudN(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let a=f*f*(3.-2.*f);
 // Each X pair and Y pair shares the same first hash step. The two
 // diagonal corners contain all six values. Keep cityFxHash's four
 // dot products and add the offsets before summing the two channels.
 let scale=vec3f(.1031,.1030,.0973);
 let lo=fract(i.xyx*scale);let hi=fract((i+1.).xyx*scale);
 let u=lo.yzx+33.33;let v=hi.yzx+33.33;
 let shift=vec4f(dot(lo,u),dot(vec3f(hi.x,lo.y,hi.z),vec3f(u.x,v.yz)),
                 dot(vec3f(lo.x,hi.y,lo.z),vec3f(v.x,u.yz)),dot(hi,v));
 let x=vec2f(lo.x,hi.x).xyxy+shift;let y=vec2f(lo.y,hi.y).xxyy+shift;
 let z=vec2f(lo.z,hi.z).xyxy+shift;
 let h=fract((x+y)*z);
 return mix(mix(h.x,h.y,a.x),mix(h.z,h.w,a.x),a.y);
}
fn ridgeH(p:vec2f)->f32{
 let rot=mat2x2f(vec2f(.79,.61),vec2f(-.61,.79));
 var q=p;var c=cloudN(q)*.504;
 q=rot*q*2.076+vec2f(12.);c+=cloudN(q)*.261;
 q=rot*q*2.055+vec2f(6.);c+=cloudN(q)*.137;
 q=rot*q*2.04+vec2f(1.);c+=cloudN(q)*.069;
 return c+cloudN(q*2.04)*.035;
}
// Two measured upper hemispheres share a radiance atlas. At full
// cover the sky, specular image, sun and diffuse lobes change together.
// The pole, cloud bank and solar centre stay aligned to the sun used
// for occlusion. The source is radiance encoded with a fourth-root curve.
// The GPU can draw before a newly joined player has the radiance
// atlas. Match its haze, sun and overcast instead of exposing an
// uninitialised image, including in the windows and river.
fn earlyLight(dir:vec3f)->vec3f{
 let y=max(0.,dir.y);
 let p=dir.xz*(1.593/(y+.227))+vec2f(3.12,13.37);
 let ice=cloudN(p)*.68+cloudN(p*2.46)*.32;
 let bloom=smoothstep(.267,.712,ice);
 let bank=mix(vec3f(.862,.973,1.145),vec3f(1.87,1.741,1.644),bloom);
 let clear=mix(vec3f(.248,.483,.852),vec3f(.071,.214,.491),smoothstep(.04,.68,y));
 let day=mix(vec3f(1.286,1.329,1.382),mix(clear,bank,bloom),smoothstep(.011,.227,y));
 let overcast=vec3f(.82,1.096,1.513)*(.582+.868*ice);
 let rain=cloudCover();
 return mix(day,overcast,rain*(.046+.954*rain*rain));
}
fn panorama(dir:vec3f,lod:f32)->vec3f{
 let height=clamp(dir.y,0.,1.);
 let y=asin(height);
 // Use the same photographic bearing and height as the direct sky.
 let solar=dot(dir.xz,select(vec2f(-.13359934,.99103543),vec2f(.79560162,.60582016),cityFxSun.x>0.))*inverseSqrt(max(.0001,dot(dir.xz,dir.xz)));
 let incidence=smoothstep(-.21,.957,solar);
 let day=select(1.-nightfall(),0.,zombieNight());
 let longitude=atan2(dir.x,dir.z);
 let uv=skyPlateUV(.5+longitude*.15915494,y,solar,incidence,day);
 let tap=textureSampleLevel(stratus,linearSampler,uv,lod).rgb;
 if(textureDimensions(stratus).x<=2u||max(tap.r,max(tap.g,tap.b))<.00002){return earlyLight(dir);}
 var clear=vec3f(0.);
 var sky=cloudCover();
 if(cityFxSun.x>0.){
  let hot=max(0.,solar);
  clear=coastRadiance(tap,height,hot*hot*hot*hot,coastGold());
  sky=skyCoverWeight(sky);
 }else{
  let skyRad=pow(max(tap,vec3f(.0001)),vec3f(1.81))*airCoefficients().w;
  // Aerosols veil more of the sunward sky. To the north, carry the
  // actual cloud contours lower before they fade into cool skylight.
  let fog=vec3f(1.31,1.322,1.379)+day*mix(vec3f(-.128,-.067,.014),vec3f(.163,.093,.012),incidence);
  let clearHeight=.248-day*(.094-.054*incidence);
  let air=mix(fog,skyRad*vec3f(1.035,1.,.941),smoothstep(.012,clearHeight,dir.y));
  let silver=dot(air,vec3f(.2126,.7152,.0722));
  // Light from the blue hemisphere fills the undersides of white
  // cloud. Preserve the native contrast of deep blue gaps and hot rims.
  let blue=smoothstep(.063+.026*day,.421+.041*day,(air.b-air.r)/max(.12,silver));
  let cloudLight=smoothstep(.498,1.734,silver);
  let fill=.171*day*(1.-blue)*(1.-cloudLight);
  let bank=mix(air,vec3f(silver)*vec3f(.982,.981,.993),.068)*(.802+.269*cloudLight+fill);
  // Warm the sunlit fringe and leave blue radiance between clouds.
  let scattering=pow(max(0.,dot(dir,cityFxSun.xyz)),6.);
  let tint=mix(vec3f(1.,.989,.973),vec3f(1.182,.984,.741),scattering);
  clear=bank*mix(tint,vec3f(.504,.694,.947),blue);
 }
 // The cloud break in the diffuse survey is to the east.
 if(sky<=0.){return clear;}
 let overcastU=fract(.5+(longitude-1.9021)*.15915494);
 let mist=textureSampleLevel(stratus,linearSampler,vec2f(overcastU,.5+.5*clamp(.932-y*.578,.008,.936)),lod).rgb;
 let grey=pow(max(mist,vec3f(.0001)),vec3f(1.81))*12.23;
 var cover=grey*vec3f(.936,1.234,1.589)*(.777+.266*smoothstep(.006,.242,y));
 let rain=downpour();
 if(rain>.0){
  // A low bank crosses the upper hemisphere. The clear gap over
  // the channel supplies the cold strip on windows and wet pavement.
  let belt=dir.xz/(max(.0,dir.y)+.093);
  let at=vec2f(.073,-.026)*stormTime();
  let q=cloudN(belt*.875+at);
  let r=cloudN(belt*2.931+at*2.47+q*.41);
  let cloud=smoothstep(.193,.931,q*.59+.41*r);
  let greySky=dot(grey,vec3f(.272,.6,.128));
  let vapour=mix(vec3f(.21,.292,.361),vec3f(.919,1.107,1.208),cloud);
  let heavy=vec3f(.607,.794,.956)*pow(max(.01,greySky),1.814)*vapour;
  cover=mix(cover,mix(vec3f(.614,.761,.844),heavy,smoothstep(.017,.29,dir.y)),rain);
 }
 // Keep the sunny cloud boundaries until the weather closes in.
 return mix(clear,cover,select(sky*(.046+.954*sky*sky),sky,cityFxSun.x>0.));
}
// First three bands of the two upper hemispheres above. Each panorama
// is integrated in solid angle and convolved with max(dot(n,w),0)/pi.
// The ground hemisphere comes from the live radiance field. The direct
// solar disc is removed from the clear coefficients and shadowed below.
fn daylightIrradiance(n:vec3f)->vec3f{
 let x=n.x;let y=n.y;let z=n.z;let yy=3.*y*y-1.;let d=x*x-z*z;
 // Rotate the clear-sky coefficients with the atlas. The overcast
 // survey stays fixed while the low clear sun lights the east front.
 let bearing=select(vec2f(.79668890,.60438960),vec2f(-.13181839,.99127388),cityFxSun.x>0.);
 let east=bearing.x*x-bearing.y*z;
 let south=bearing.y*x+bearing.x*z;
 let clear=vec3f(.44230,.56321,.76199)-vec3f(.14121,.16414,.19275)*east
  +vec3f(.49257,.60938,.80575)*y+vec3f(.20593,.22022,.22771)*south
  -vec3f(.14539,.15991,.17524)*east*y+vec3f(.23567,.24453,.24119)*y*south
  -vec3f(.10231,.10789,.10797)*east*south+vec3f(.02463,.02248,.01990)*yy
  -vec3f(.03948,.03989,.03424)*(east*east-south*south);
 // A lit beach and bright stucco feed the ground-facing hemisphere.
 // The cosine integral vanishes on a roof looking straight up. The
 // live sky aperture attenuates it with the rest of the diffuse light.
 let coast=cityFxSun.x>0.;
 let skylight=clear*select(vec3f(.452,.472,.514),vec3f(.316,.335,.344),coast);
 let day=skylight+select(vec3f(0.),vec3f(.117,.049,.012),coast)*(1.-y);
 // The overcast survey contributes nothing on a clear day. Skip its
 // entire convolution for the common case, for paint and mirrors alike.
 let cover=cloudCover();
 if(cover==0.){return max(vec3f(0.),day);}
 let soft=vec3f(.51931,.75856,1.08743)+vec3f(.13622,.16106,.16444)*x
  +vec3f(.52606,.78182,1.14695)*y-vec3f(.16096,.21065,.26012)*z
  +vec3f(.10881,.13055,.13688)*x*y-vec3f(.12561,.16581,.20884)*y*z
  -vec3f(.07323,.09008,.09810)*x*z+vec3f(-.00288,.00292,.01762)*yy
  +vec3f(.01981,.02359,.02327)*d;
 let clouds=soft*vec3f(1.734,1.223,.878);
 return max(vec3f(0.),mix(day,clouds,cover*cover));
}
// A diffuse ceiling of light and a narrow image of the channel. Use
// the same bearing on paint, glass and the wind-ruffled harbour.
fn stormLight(n:vec3f,openness:f32)->vec3f{
 if(lightningFlash()<=0.){return vec3f(0.);}
 let beam=normalize(cityFxWeather[2].xyz+vec3f(0.,.39,0.));
 let cone=max(.0,dot(n,beam));
 let soft=clamp(.39+.66*n.y,.0,1.);
 return vec3f(.619,.803,1.23)*(openness*lightningFlash()*(.74*soft+1.66*cone));
}
fn stormMirror(r:vec3f)->vec3f{
 if(lightningFlash()<=0.){return vec3f(0.);}
 let lobe=clamp(dot(r,normalize(cityFxWeather[2].xyz)),0.,1.);
 let gleam=.49*pow(lobe,5.)+2.16*pow(lobe,34.)+2.34*pow(lobe,522.);
 return vec3f(.611,.772,1.)*(.128+gleam)*smoothstep(-.27,.14,r.y)*lightningFlash();
}
fn skyWash(dir:vec3f)->vec3f{
 if(zombieNight()){
  let h=1.-smoothstep(.0,.62,dir.y);
  let west=max(0.,dot(dir.xz,vec2f(.49,-.872)));
  let cold=mix(vec3f(.004,.011,.031),vec3f(.041,.068,.119),h);
  let late=vec3f(.083,.095,.19)+h*(vec3f(.296,.137,.126)+vec3f(.57,.212,.068)*west*west);
  return mix(cold,late,obGlow())*mix(.27,1.,smoothstep(-.16,.019,dir.y));
 }
 let sun=max(dot(dir,cityFxSun.xyz),0.);
 let h=mix(vec3f(.914,.951,1.036),vec3f(.154,.371,.748),max(0.,dir.y));
 let day=(h+vec3f(.489,.396,.294)*pow(sun,5.))*mix(.28,1.,smoothstep(-.15,.025,dir.y));
 let skyFill=daylightIrradiance(dir)*(.74-.14*max(0.,dir.y));
 let diffused=mix(.63*day+.37*skyFill,skyFill+vec3f(.16,.175,.211),cloudCover());
 return mix(diffused,diffused*vec3f(.021,.043,.088),nightfall());
}
// The same horizon appears over the town, through the liner's portholes
// and in the moving sea. Phase is the shared survival clock, never wall
// time, so pause, reconnect and an idle lobby cannot move either disc.
fn obGlow()->f32{return 1.-smoothstep(.54,.86,nightfall());}
fn obSolar()->vec3f{return normalize(vec3f(.49,.145-.29*(1.-obGlow()),-.872));}
fn obKeyLight()->vec3f{
 return normalize(mix(obSolar(),obLunar(),smoothstep(.709,.845,nightfall())));
}
fn obLunar()->vec3f{
 let climb=smoothstep(.644,1.,nightfall());
 return normalize(vec3f(-.506,-.064+.374*climb,-.864));
}
// The polar projection keeps stars still as the camera turns and covers
// the pole without a seam. Integrate a subpixel star over its pixel cone.
fn obStarlight(d:vec3f,pixel:f32)->vec3f{
 let scale=94./(1.+d.y);
 let place=d.xz*scale;
 let cell=floor(place);
 let key=cityFxHash(cell);
 if(key<.948){return vec3f(0.);}
 let centre=.17+.66*vec2f(cityFxHash(cell+4.37),cityFxHash(cell+38.72));
 let diff=(fract(place)-centre)/scale;
 let size=clamp((key-.948)*19.23,0.,1.);
 let radius=.00036+.00071*size*size*size;
 let extent=radius*radius+.235*pixel*pixel;
 let intensity=max(0.,1.-dot(diff,diff)/extent*.32);
 let flux=intensity*intensity*intensity*radius*radius/extent;
 return mix(vec3f(.34,.54,.83),vec3f(1.,.822,.52),cityFxHash(cell+21.))*(.16+size*size*.79)*flux;
}
// Crater fields are resolved only inside the moon. Dot products give
// true angular distances rather than a stretched disc near the horizon.
fn obMoonFace(d:vec3f,moon:vec3f,pixel:f32)->vec3f{
 let radius=.0188;
 let tangent=normalize(vec3f(-moon.z,0.,moon.x));
 let uv=vec2f(dot(d,tangent),dot(d,cross(tangent,moon)))/radius;
 let r=dot(uv,uv);
 let aa=min(.44,.91*pixel/radius);
 let rim=1.-smoothstep(1.-aa,1.+aa,r);
 let rock=cloudN(uv*2.77+3.73);
 let dust=cloudN(uv*10.45+rock*.67);
 let basins=smoothstep(.29,.648,rock*.65+dust*.35);
 let rimLight=clamp(.35+.59*sqrt(max(0.,1.-r))-.13*uv.x,0.,1.);
 let albedo=(1.-.69*basins+.14*(dust-.5))*(.36+.77*rimLight);
 return vec3f(1.17,1.394,1.61)*albedo*rim;
}
fn obDuskReflection(direction:vec3f)->vec3f{
${duskBase} return skyColor;
}
fn obDuskSky(direction:vec3f,detailSky:bool)->vec3f{
${duskBase} if(!detailSky){
  return skyColor;
 }
 let pixel=max(.00023,camera.fov/max(1.,camera.resolution.y));
 if(night>.005&&y>.057){skyColor+=obStarlight(d,pixel)*night*smoothstep(.057,.293,y);}
 if(lunar>.99955&&moon.y>-.022){skyColor+=obMoonFace(d,moon,pixel)*smoothstep(-.02,.075,moon.y);}
 if(sunward>.99945&&sun.y>-.024){
  let offset=(d-sun)*vec3f(1.,1.066,1.);
  let dist=length(offset);
  let disc=1.-smoothstep(.014-.59*pixel,.014+.59*pixel,dist);
  skyColor+=vec3f(22.,11.72,3.01)*disc*sunset*smoothstep(-.022,.047,sun.y);
 }
 // Project a broken bank of trade-wind cumulus on a cylindrical shell.
 // The cap, translucent rim and dark body use the same weather cells.
 let roll=1.-fire+.66*night;
 let sweep=vec2f(.19,-.35)*roll;
 let shell=d.xz*(22.36-17.1*y)+sweep;
 let broad=cloudN(.44*shell+vec2f(7.31,-2.53));
 let wisps=cloudN(shell*1.63+vec2f(.7,.5)*broad);
 let noise=cloudN(shell*4.71+wisps*.83);
 let fine=cloudN(shell*13.7+noise*.81);
 let edge=.28*(broad-.5)+.21*(wisps-.5)+.093*(noise-.5)+.041*(fine-.5);
 if(y>.004&&y<.46){
  let longitude=atan2(d.x,d.z)*.159154943+.5;
  let h=y+.116*edge;
  let flank=longitude*17.+.32*(wisps-.5)+.094*(noise-.5)+.056*roll;
  let base=odBankRelief(vec2f(flank,(h-.015-.035*broad)*5.54),17.);
  let spires=odBankRelief(vec2f(3.*flank-.57,(h-.067-.096*base.x-.032*broad)*8.22),51.);
  let shoulder=spires.x*(.32+.68*smoothstep(.07,.66,base.x));
  let height=max(base.x*.66,shoulder)+.19*(wisps-.38);
  let notch=.29*halo+.12*ice;
  let threshold=.182+notch-.121*clouds;
  let mask=height+edge-threshold;
  let opacity=smoothstep(-.074,.061,mask)*smoothstep(.012,.077,h)*(1.-smoothstep(.298,.45,h));
  let slant=mix(base.yz,spires.yz,smoothstep(-.13,.12,shoulder-base.x));
  let rim=1.-smoothstep(.0,.235,mask);
  let tilted=slant.x*dot(d.xz,vec2f(.872,.49));
  let light=clamp(.44+.41*slant.y+.28*tilted+.83*edge+.23*(noise-.5),0.,1.);
  let inside=mix(vec3f(.009,.017,.043),vec3f(.112,.083,.211),daylight);
  let scattering=inside*(.59+.93*light+.18*(fine-.5));
  let under=vec3f(.637,.175,.038)*(.19+.83*west)*(.24+.94*light);
  let peach=vec3f(1.49,.565,.107)*(.27+.83*west+halo)*(.38+.76*light);
  let silver=vec3f(.112,.176,.268)*night*(.23+.82*ice)*(.37+light);
  let cloud=scattering+sunset*under+(sunset*peach+silver)*rim*rim;
  let lowCloud=cloudN(vec2f(shell.x+shell.y*.74,y*31.5)+wisps*.71);
  let thin=smoothstep(.431,.766,.63*lowCloud+.28*wisps+.09*fine);
  let farBank=thin*smoothstep(.004,.032,y)*(1.-smoothstep(.028,.105,y));
  skyColor=mix(skyColor,cloud*(.76+.41*thin)+sunset*vec3f(.32,.064,.018),.66*farBank);
  skyColor=mix(skyColor,cloud,opacity);
 }
 // High, wind-combed streamers. Keep the star field partly visible
 // through their thin edges. No extra sky pass or animated noise.
 if(y>.102){
  let plane=d.xz/(.147+y);
  let brush=vec2f(.84*plane.x+.54*plane.y,.54*plane.x-.84*plane.y);
  let q=brush*vec2f(1.36,4.92)+vec2f(13.4,3.76)+sweep;
  let high=cloudN(q+vec2f(0.,.84*broad));
  let tendril=cloudN(q*vec2f(2.62,3.91)+high*1.4);
  let veil=smoothstep(.49,.856,.61*high+.29*tendril+.10*wisps)*smoothstep(.102,.266,y);
  let cool=mix(vec3f(.023,.047,.105),vec3f(.211,.217,.369),daylight);
  let contrail=cool+sunset*vec3f(.758,.207,.046)*(.38+.68*west);
  skyColor=mix(skyColor,contrail,.56*veil);
 }
 if(clouds>.001){
  let overcast=mix(vec3f(.034,.05,.085),vec3f(.219,.233,.277),daylight);
  skyColor=mix(skyColor,overcast*(.43+broad+.37*wisps),clouds*(.32+.51*clouds));
 }
 return skyColor+vec3f(.56,.713,1.)*lightningFlash();
}
fn cityFxAir(dir:vec3f)->vec3f{
 if(zombieNight()){return obDuskReflection(dir);}
 let d=max(dot(dir,cityFxSun.xyz),0.);
 let high=panorama(dir,0.);
 let day=high+sunlightPower()*vec3f(1.,.788,.496)*(.273*pow(d,13.)+.86*pow(d,155.)+39.*smoothstep(.999955,.999989,d));
 var skyLight=mix(day,high*vec3f(.012,.023,.044)+vec3f(.001,.003,.016),nightfall());
 if(lightningFlash()>0.){
  let d=max(.0,dot(dir,normalize(cityFxWeather[2].xyz)));
  let flare=lightningFlash()*(.281+1.38*pow(d,5.)+3.65*pow(d,32.));
  skyLight+=vec3f(.56,.713,1.)*(high+.19)*flare;
 }
 return skyLight;
}
// Rotate the photo sky and its mirror together. White cloud edges keep
// the late sun, while open patches retain the blue overhead.
fn odLagoonSun(trim:vec3f)->vec3f{
 let up=normalize(vec3f(trim.y,1.,-trim.z));
 let east=normalize(vec3f(1.,-trim.y,0.));
 if(zombieNight()){
  // Refracted light, islands and spray see the same horizon as the sea.
  let axis=obKeyLight();
  return east*axis.x+up*axis.y+cross(east,up)*axis.z;
 }
 return normalize(east*.58+up*.77-cross(east,up)*.36);
}
// Trade-wind cumulus grow from a common condensation height. The scalloped
// outline, sun-facing shoulder and blue-grey base share the same relief.
// Longitude repeats exactly at the back of the sphere.
fn odBankRelief(q:vec2f,period:f32)->vec3f{
 let i=floor(q.x);
 var top=vec3f(0.);
 for(var j=-1;j<=1;j++){
  let a=i+f32(j);
  let k=a-period*floor(a/period);
  let seed=cityFxHash(vec2f(k,17.31+period));
  let g=cityFxHash(vec2f(k,31.8));
  let x=q.x-a-.25-.53*g;
  let y=q.y-.14-.24*seed;
  let radius=.235+.423*seed;
  let h=(vec2f(x*.93,y)*vec2f(1.,1.12))/radius;
  let mass=(1.-dot(h,h))*(.58+.42*seed);
  let delta=mass-top.x;
  let w=smoothstep(-.17,.17,delta);
  let edge=max(0.,.17-abs(delta));
  top=vec3f(max(top.x,mass)+1.47*edge*edge,mix(top.yz,h,w));
 }
 return top;
}
fn odLagoonSky(direction:vec3f,lod:f32)->vec3f{
 if(zombieNight()){return obDuskReflection(vec3f(direction.x,abs(direction.y),direction.z));}
 let d=vec3f(direction.x,abs(direction.y),direction.z);
 let sun=clamp(dot(d,normalize(vec3f(.58,.77,-.36))),0.,1.);
 let solar=pow(sun,7.);
 let air=1.-exp(-d.y*4.46);
 let hot=pow(max(0.,.849*d.x-.528*d.z),5.);
 let horizon=mix(vec3f(.555,.779,1.093),vec3f(1.49,1.23,.892),.52*hot);
 let dome=mix(horizon,vec3f(.019,.183,.638),air);
 let blue=dome*mix(vec3f(1.),vec3f(.51,.87,1.13),smoothstep(.055,.37,d.y));
 var fair=blue;
 let a=d.xz*(3.27/(d.y+.152));
 // Warm reflected light from the windward bank. Keep the direction
 // in lagoon space so the colour stays with the clouds as the ship rolls.
 let inland=max(0.,dot(d,normalize(vec3f(.567,.295,.769))));
 let silver=pow(inland,19.);
 let haze=vec3f(1.12,.754,.37)*solar*.37+vec3f(1.,.492,.192)*silver*(.82+1.4*pow(inland,76.));
 // A low frequency, blurred reflection is sufficient for moving water.
 if(lod>.5){
  let puff=cloudN(a*.79+vec2f(2.27,19.34));
  let bank=smoothstep(.48,.79,puff)*(1.-smoothstep(.15,.43,d.y));
  return mix(blue,vec3f(1.4,1.49,1.58),.61*bank)+haze;
 }
 if(d.y>.011&&d.y<.61){
  let lon=atan2(d.x,d.z)*.159154943+.5;
  let side=dot(d.xz,vec2f(.846,-.533));
  let bearing=dot(d.xz,vec2f(.53,.85));
  // Sample the body of the cloud on a cylindrical shell. The old flat
  // projection compressed all its detail into stripes along the horizon.
  let shell=d.xz*(23.1-20.7*d.y);
  let broad=cloudN(shell*.49+vec2f(13.86,-2.7));
  let pebble=cloudN(shell*1.53+vec2f(.47,-1.56)+broad*.69);
  let rolls=cloudN(shell*3.95+pebble*.81);
  let noise=cloudN(shell*10.62+rolls*.81);
  let noise2=cloudN(shell*29.44+noise*1.12);
  let erosion=.17*(broad-.50)+.153*(pebble-.5)+.088*(rolls-.5)+.048*(noise-.5)+.021*(noise2-.5);
  let h=d.y+.154*erosion;
  let bank=odBankRelief(vec2f(lon*19.+.11*(pebble-.5)+.045*(rolls-.5)+.15,(h-.056)*3.99),19.);
  // Small updrafts form on the shoulders of deeper banks. Their lit
  // sides break the silhouette and their bases shade the layer below.
  let towers=odBankRelief(vec2f(lon*57.-.19+.056*(noise-.5),(h-.079-.117*bank.x-.059*broad)*8.15),57.);
  let strong=smoothstep(.11,.72,bank.x+.39*(broad-.5));
  let cap=towers.x*(.265+.735*strong);
  let remote=smoothstep(.014,.059,h)*(1.-smoothstep(.068,.132,h));
  let farMix=smoothstep(.35,.65,.51*broad+.37*pebble+.12*rolls+erosion)*remote;
  fair=mix(fair,mix(vec3f(.616,.792,1.03),vec3f(2.1,2.04,2.),smoothstep(.022,.089,h+erosion*.29)),.86*farMix);
  let base=.054+.017*broad+.016*pebble;
  let bed=smoothstep(base-.022,base+.035,h);
  let lobes=mix(bank.x,cap,smoothstep(-.09,.09,cap-bank.x));
  let mask=lobes+erosion*.93-.143;
  let density=smoothstep(-.039,.049,mask)*bed;
  let shoulder=smoothstep(-.31,.35,cap-.87*bank.x)*smoothstep(.035,.4,cap);
  let slope=mix(bank.yz,towers.yz,shoulder*.89);
  let ridge=.84*slope.y+.54*slope.x*bearing+.17*side;
  let light=clamp(.414+ridge*.69+1.13*erosion+.19*(rolls-.5)+.091*(noise-.5),0.,1.);
  let baseTone=mix(vec3f(.234,.333,.49),vec3f(.553,.671,.923),smoothstep(.042,.181,h));
  let top=mix(vec3f(.455,.59,.824),vec3f(3.74,3.56,3.31),light*light);
  let fluff=mix(baseTone,top,smoothstep(.047,.182,h+.067*ridge+.071*erosion));
  let rim=1.-smoothstep(.0,.174,mask);
  let edge=vec3f(1.28,1.18,1.06)*rim*(.05+.43*light+.91*solar);
  let shadow=.93+.101*noise+.049*noise2-.21*shoulder*(1.-light);
  fair=mix(fair,fluff*shadow+edge*(1.+silver*2.3),density*(1.-smoothstep(.37,.55,d.y)));
 }
 if(d.y>.12){
  let scud=vec2f(.73*a.x+.68*a.y,.68*a.x-.73*a.y);
  let iris=cloudN(scud*vec2f(1.66,.49)+vec2f(7.17,4.67));
  let cirrus=cloudN(scud*vec2f(6.84,1.48)+iris*1.4);
  let veil=smoothstep(.53,.834,.62*iris+.38*cirrus)*smoothstep(.12,.43,d.y)*(1.-.83*smoothstep(.23,.49,d.y));
  fair=mix(fair,vec3f(1.6,1.52,1.48),.198*veil);
 }
 if(downpour()>.001){return mix(fair+haze,panorama(d,lod),downpour());}
 return fair+haze;
}
// A squall front crosses the lagoon as the hull settles. The cloud edge,
// rescue lights and solar track all take the same input, including on a
// late join or a reversal by the ship's bilge pumps.
fn odEveningSun(sink:f32)->vec3f{
 if(zombieNight()){return obKeyLight();}
 let k=smoothstep(.1,12.,sink);
 return normalize(mix(vec3f(.58,.77,-.36),vec3f(-.197,.081,.977),k));
}
fn odSquall(q:vec2f)->f32{
 let r=mat2x2f(vec2f(.81,.586),vec2f(-.586,.81));
 let a=cloudN(q);
 let b=cloudN(r*q*2.18+a*.55);
 let c=cloudN(q*5.71+vec2f(1.7*b,a));
 let e=cloudN(r*q*13.29+c*1.24);
 let f=cloudN(q*33.16+e*.97);
 return .44*a+.27*b+.16*c+.088*e+.042*f;
}
fn odLagoonHour(direction:vec3f,lod:f32,sink:f32)->vec3f{
 if(sink<=.1){return odLagoonSky(direction,lod);}
 let strength=smoothstep(.1,12.,sink);
 let d=vec3f(direction.x,abs(direction.y),direction.z);
 let sun=odEveningSun(sink);
 let beam=clamp(dot(d,sun),0.,1.);
 let point=max(0.,1.-beam);
 let band=exp(-d.y*6.9);
 let veil=exp(-abs(d.y-sun.y)*12.);
 let bearing=max(0.,dot(normalize(d.xz+vec2f(.00001)),normalize(sun.xz)));
 let glow=pow(bearing,8.);
 let heart=pow(bearing,36.);
 let horizon=mix(vec3f(.219,.272,.344),vec3f(2.41,.454,.073),glow);
 let upper=mix(vec3f(.019,.042,.085),vec3f(.244,.099,.067),glow);
 var back=mix(upper,horizon,band);
 back+=vec3f(2.7,.623,.062)*glow*veil+vec3f(.76,.497,.190)*heart*veil;
 if(lod>.5){
  return mix(odLagoonSky(d,lod),back+vec3f(1.,.53,.18)*(.015/(.00198+point)),strength);
 }
 let ws=vec2f(.022,-.004)*camera.time;
 let plane=d.xz/(.096+d.y);
 let q=plane*vec2f(1.131,1.728)+vec2f(17.31,-13.9)+ws;
 let soft=odSquall(q*.608);
 let wrack=odSquall(q*2.71+soft*1.75);
 let micro=cloudN(q*64.34+wrack*2.6);
 let density=.78*soft+.22*wrack+.052*(micro-.5);
 let threshold=.249+.143*glow+.22*heart+.11*band;
 let top=smoothstep(.006,.18,d.y);
 let shade=smoothstep(threshold-.082,threshold+.079,density)*top;
 // Fine, wind-swept edges catch the sun. Flatten a second broken
 // layer into the horizon and let the rain taper off above the sea.
 let thin=odSquall(d.xz*vec2f(6.3,4.4)+vec2f(2.3,d.y*42.)+ws*.71);
 let belt=smoothstep(.51,.715,thin+.15*(wrack-.5))*smoothstep(.006,.074,d.y)*(1.-smoothstep(.16,.37,d.y));
 let gap=1.-smoothstep(.0,.18,abs(density-threshold));
 let silver=vec3f(3.7,1.03,.22)*glow*(.16+1.18*veil)*gap*gap;
 let mass=mix(vec3f(.009,.019,.038),vec3f(.149,.184,.249),clamp(.89-2.87*(density-threshold)+.72*(wrack-.5)+.15*(micro-.5),0.,1.));
 let lit=mass+vec3f(.83,.27,.084)*glow*band*(.63+wrack);
 let visible=clamp(shade+.82*belt,0.,1.);
 var sky=mix(back,lit+silver,visible);
 let streaks=cloudN(vec2f(242.*d.x+92.*d.z+19.*d.y,d.y*2.71)+ws);
 let shower=smoothstep(.48,.68,soft)*(.54+.46*streaks)*(1.-smoothstep(.08,.32,d.y))*(1.-glow);
 sky=mix(sky,vec3f(.113,.142,.169),.78*shower);
 let edge=vec3f(1.,.452,.117)*(.0158/(.00229+point)+.143*pow(beam,11.));
 let disc=vec3f(52.,32.,12.)*smoothstep(.999908,.999982,beam);
 let slit=exp(-abs(d.y-sun.y)*184.)*pow(beam,21.);
 sky+=(edge+disc+vec3f(1.3,.44,.087)*slit)*(1.-.867*visible);
 if(strength>=.9999){return sky;}
 return mix(odLagoonSky(direction,lod),sky,strength);
}
fn sky(d:vec3f)->vec3f{
 let trim=rayShift[2];
 if(zombieNight()){
  if(trim.w<.5){return obDuskSky(d,true)*citySky();}
  let world=odWorldDir(d,trim.xyz);
  let evening=obDuskSky(world,true);
  let deep=mix(vec3f(.002,.018,.046),vec3f(.017,.102,.167),smoothstep(-.36,.96,world.y));
  return mix(evening,deep,smoothstep(2.55,6.4,trim.w))*citySky();
 }
 if(trim.w<.5){return cityFxAir(d)*citySky();}
 let ray=odWorldDir(d,trim.xyz);
 let sun=max(0.,dot(d,odLagoonSun(trim.xyz)));
 let atoll=odLagoonHour(ray,0.,trim.x);
 let halo=vec3f(1.,.793,.517)*sunlightPower()*(.28*pow(sun,14.)+1.42*pow(sun,110.)+46.*smoothstep(.999936,.999985,sun));
 let daylight=mix(atoll+halo*(1.-smoothstep(.1,9.,trim.x)),atoll*vec3f(.018,.034,.072),nightfall());
 let depthBelow=trim.w-1.;
 let ocean=mix(vec3f(.002,.034,.067),vec3f(.031,.225,.296),smoothstep(-.36,.96,ray.y));
 return mix(daylight,ocean,smoothstep(1.55,5.4,depthBelow))*citySky();
}
fn aerial(rgb:vec3f,p:vec3f)->vec3f{return aerialFrom(rgb,p,camera.at);}
fn aerialFrom(rgb:vec3f,p:vec3f,observer:vec3f)->vec3f{
 let d=p-observer;let far=length(d);
 let optics=airCoefficients();
 let reach=max(0.,far-8.);
 if(optics.y<0.){
  if(reach<=0.){return rgb;}
  // The optical depth of a layer whose density decays as 1/(1+z/h)^2
  // integrates exactly along the ray using the two endpoint heights.
  let level=(1.+.033*max(0.,p.y))*(1.+.033*max(0.,observer.y));
  let mu=max(0.,dot(d,cityFxSun.xyz))/far;
  let m2=mu*mu;let m4=m2*m2;
  let glow=optics.w*m4*(.42+.68*m4);
  let c=coastScatter();
  let colour=c.rgb+vec3f(1.,c.w,.29)*glow;
  // A gradual change in humidity across the bay separates successive
  // islands with no distance threshold. Only one extinction calculation.
  let depthRate=reach*optics.x-optics.y+optics.z*(1.+glow)/level;
  let seen=mix(colour,rgb,exp2(-reach*depthRate));
  return aerialRain(seen,p,observer,reach);
 }
 let rayDir=d/max(.0001,far);
 let a=max(0.,dot(rayDir,cityFxSun.xyz));
 // The first 48 m also receive shafts from the live shadow field in
 // grade.js. Separate those from the longer path through clean air.
 let clearDay=optics.x;
 let distant=clearDay*smoothstep(28.,178.,far);
 // Rayleigh cool-blue in-scattering away from the sun + two-lobe Mie
 // golden-amber forward glow toward the solar disc.
 let a2=a*a;let a4=a2*a2;
 let mieBroad=a4*a*sunlightPower()*(1.-.32*distant);
 let mieCore=a4*a4*a4*sunlightPower()*(1.-.25*distant);
 let rayleigh=mix(vec3f(.45,.61,.81),vec3f(.36,.55,.84),clamp(rayDir.y*1.4,0.,1.));
 let dayAir=rayleigh+vec3f(.96,.64,.28)*mieBroad*.78+vec3f(1.18,.82,.42)*mieCore*.65;
 var air=mix(dayAir,vec3f(.022,.038,.078),nightfall());
 if(zombieNight()){
  let west=max(0.,dot(d.xz,vec2f(.49,-.872))/max(.01,far));
  let ember=vec3f(.341,.158,.193)+vec3f(.73,.217,.044)*west*west;
  air=mix(vec3f(.024,.044,.097),ember,obGlow());
 }
 // For density proportional to (20 + height)^-2, the mean along
 // a straight segment is the geometric mean at its endpoints. This
 // keeps a rising sightline from shedding haze behind a lower roof.
 let height=(1.+.05*max(0.,p.y))*(1.+.05*max(0.,observer.y));
 let path=reach*mix(1.,1.2/height,clearDay);
 let low=1.-.568*(1.-clearDay)*smoothstep(6.,43.,(p.y+observer.y)*.5);
 let layer=(1.-exp(-path*optics.y))*(.096+.135*mieBroad)*low;
 // A thin, long path still separates successive blocks above the
 // street layer, even when the observer looks away from the sun.
 let column=.000185+smoothstep(240.,560.,far)*.00035+nightfall()*.00138+optics.z*distant;
 let k=1.-exp(-reach*column-layer);
 return aerialRain(mix(rgb,air,k),p,observer,reach);
}
fn aerialRain(base:vec3f,p:vec3f,observer:vec3f,reach:f32)->vec3f{
 let density=downpour();
 if(density<=.0){return base;}
 // Most spray hangs over moving traffic. It thins above the roofs,
 // where the outlines of the far towers are still visible through rain.
 let roadMist=1.-smoothstep(.35,23.,.62*p.y+.38*observer.y);
 let farRain=(1.-exp(-reach*(.00318+.00501*roadMist)))*density;
 let wetAir=mix(vec3f(.249,.335,.386),vec3f(.014,.026,.049)+roadMist*vec3f(.014,.021,.025),nightfall());
 let light=wetAir+vec3f(.43,.63,1.)*lightningFlash()*.55;
 return mix(base,light,farRain);
}
struct Lit{color:vec3f,at:vec3f,normal:vec3f}
fn lit(s:Lit)->vec4f{return vec4f(aerial(s.color*(.43+max(0.,dot(s.normal,cityFxSun.xyz))*sunlit(s.at,s.normal)),s.at),1.);}
`;
