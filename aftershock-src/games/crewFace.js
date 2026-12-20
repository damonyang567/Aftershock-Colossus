// Per-person iris, brow and lip landmarks. Projecting the unposed
// head keeps each expression locked in motion. Each tile has
// its own mip chain and landmarks in 627-pixel studio coordinates.
export const crewFace=`
// Cast the helmet rim, the tip of the nose and the jaw onto real skin.
// The helmet edge is an inclined ellipse. The penumbra grows as the
// receiving surface separates from the blocker and at long range.
fn crewSkinLight(p:vec3f,ray:vec3f,px:f32)->f32{
 let slope=ray.y+.274*ray.z;
 let reach=max(0.,1.622-p.y-.274*p.z)/max(.035,slope);
 let rim=(p.xz+ray.xz*reach-vec2f(0.,.003))*vec2f(10.31,8.36);
 let blur=.118+min(.64,reach*3.2+px*32.);
 let peak=(1.-smoothstep(1.-blur,1.+blur,dot(rim,rim)))*smoothstep(.015,.088,slope);
 let jaw=p.y<1.516;
 let centre=select(vec3f(0.,1.578,-.103),vec3f(0.,1.527,-.032),jaw);
 let radii=select(vec3f(83.,61.,67.),vec3f(18.7,34.,17.5),jaw);
 let r=(p-centre)*radii;
 let d=ray*radii;
 let t=max(0.,-dot(r,d))/max(.0001,dot(d,d));
 let h=r+t*d;
 let spread=.46+min(1.36,t*8.+px*92.);
 let shadow=smoothstep(.0018,.008,t)*(1.-smoothstep(.93-spread,1.+spread,dot(h,h)));
 // Keep a shallow cheek shadow local and never transfer it to the
 // opposite side of the skull. Fade between the two separate occluders.
 let edge=smoothstep(.0,.018,abs(p.y-1.516));
 let fade=1.-smoothstep(.021,.047,t);
 let amount=select(.57*fade,.741,jaw);
 return 1.-max(.878*peak,amount*shadow*edge);
}
fn crewFaceTint(c:VertexOutput,id:f32,skin:vec3f,px:f32)->vec3f{
 let tile=u32(id)%12u;
 let orbit=array<vec4f,12>(
  vec4f(326.,82.,248.,372.),vec4f(323.5,88.5,249.,370.),vec4f(327.,80.,267.,399.),vec4f(323.,86.,268.,393.),
  vec4f(323.,75.,248.,373.),vec4f(318.,80.,242.,360.),vec4f(326.5,86.5,269.,387.),vec4f(320.,80.,269.,399.),
  vec4f(324.5,76.5,244.,357.),vec4f(321.,79.,241.,360.),vec4f(327.,77.,264.,386.),vec4f(320.,82.,262.,389.))[tile];
 let jaw=array<vec3f,12>(
  vec3f(328.,436.,567.),vec3f(327.,435.,565.),vec3f(330.,462.,568.),vec3f(323.,455.,566.),
  vec3f(326.,431.,548.),vec3f(322.,417.,555.),vec3f(329.,450.,564.),vec3f(322.,454.,565.),
  vec3f(327.,413.,553.),vec3f(324.,414.,541.),vec3f(328.,439.,555.),vec3f(325.,444.,554.))[tile];
 let p=c.tailoring*1000.;
 let x=abs(p.x);let h=1612.-p.y;
 var uv:vec2f;
 var dye=1.;
 var secondary=vec2f(0.);
 var amount=0.;
 // Bias the portrait slightly towards its sharp mip at crew distances.
 // The lower-density ear and nape projections share that same chain.
 var lod=clamp(log2(max(.93,px*852.)),0.,5.);
 if(round(c.paint)==105.){
  // The ear folds around the cartilage instead of borrowing the temple.
  let ear=192.+1.11*(p.z-2.)+.27*(x-80.)-.25*max(0.,h-22.);
  uv=vec2f(orbit.x-sign(p.x)*ear,310.+(h-21.)*1.94);
  dye=mix(.52,.93,smoothstep(77.,83.,x));
  lod=max(0.,lod-.4);
 }else{
  let centre=mix(orbit.x,jaw.x,smoothstep(6.,61.,h));
  let dx=min(x,46.)*(orbit.y/32.)+max(0.,x-46.)*1.94;
  let v=orbit.z+min(h,45.)*((orbit.w-orbit.z)/45.)+
   clamp(h-45.,0.,25.)*((jaw.y-orbit.w)/25.)+max(0.,h-70.)*((jaw.z-jaw.y)/37.);
  uv=vec2f(centre-sign(p.x)*dx,v);
  // Stagger brief upper-lid sweeps without moving the eyebrows or
  // mouth. At a distance leave the filtered eye detail alone.
  if(abs(h)<10.&&x<51.&&x>12.&&p.z< -72.&&px<.005){
   let phase=fract(camera.time*(.234+.037*fract(id*.218))+id*.379)-.5;
   // The upper lid closes faster than it lifts.
   let beat=max(-1.25*phase,.83333*phase);
   if(beat<.022){
    let t=(1.-smoothstep(.002,.022,beat))*(1.-smoothstep(.0031,.005,px));
    let cx=(x-32.)/17.;
    let arch=max(0.,1.-cx*cx);
    let y=h+.084*(x-32.);
    let bottom=4.6*arch+.58;
    let upper=mix(-7.2*arch-1.,bottom,t);
    // Filter the lash across its pixel footprint. Fade the moving
    // shadow with the closing lid so it cannot pop in ahead of the blink.
    let blur=clamp(px*710.,.81,2.);
    let sweep=(1.-smoothstep(.82-.72*blur,.82+.72*blur,y-upper))*smoothstep(-8.6*arch-1.3,-6.*arch-.6,y);
    let cover=sweep*smoothstep(0.,.22,arch);
    let crease=1.-smoothstep(.11,.99+.84*blur,abs(y-upper));
    secondary=vec2f(uv.x,orbit.z+33.+1.19*y);
    amount=cover*smoothstep(.02,.32,t);
    dye*=1.-(.213+(.624-.09*blur)*crease)*amount;
   }
  }
  if(p.z> -72.||h>98.){
   let outer=smoothstep(-71.,-41.,p.z);
   let side=p.x+.55*p.z;
   let seed=textureSampleLevel(crewDetail,repeatSampler,vec2f(side*.009,h*.004),lod).rgb-.5;
   // Bend into a second projection only at the lateral seam. Blend
   // colours, never UVs: the latter drags brows around the temples.
   // Lift the hairline around the pinna and taper out at the nape.
   // Longer sideburns and tied-back cuts use the same portrait sample.
   let temple=select(69.,45.,(tile&2u)!=0u)+8.*(fract(f32(tile)*.381)-.5);
   let burn=temple*smoothstep(-52.,-19.,p.z)-(temple-45.)*smoothstep(-19.,6.,p.z);
   let edge=1641.-burn-78.*smoothstep(3.,62.,p.z)-.13*max(0.,62.-x);
   let cut=smoothstep(edge-13.,edge+10.,p.y+seed.x*5.+seed.y*10.+seed.z*9.)*smoothstep(-54.,-33.,p.z);
   if(cut<1.){
    let neck=smoothstep(99.-37.*outer,117.-34.*outer,h);
    let lower=smoothstep(34.,57.,h);
    // Turn with the mandible before blending down to the collar.
    // Keep the beard on the cheek and the shirt out of the neck.
    let span=clamp(140.+.48*(p.z+26.),110.,146.);
    let cheek=vec2f(centre-sign(p.x)*span,clamp(309.+1.37*h+.32*p.z,276.,461.));
    let jawSide=vec2f(cheek.x,v-.48*(p.z+55.));
    let collar=vec2f(321.-p.x*1.34-.23*p.z,clamp(538.+.44*h+.16*p.z,566.,607.));
    uv=mix(uv,jawSide,outer*lower);
    amount=max(outer*(1.-lower),neck);
    secondary=select(cheek,collar,neck>0.);
    if(amount>=1.){uv=secondary;amount=0.;}
    let tendon=1.-smoothstep(1.,12.,abs(x-.47*(p.y-1428.)-17.));
    dye*=1.+neck*(.14*tendon-.34*(1.-smoothstep(98.,147.,h)))+(.127*seed.x+.14*seed.y)*max(neck,outer);
   }
   if(cut>0.){
    // A single sweep from crown to nape. Folding the same small lock
    // back and forth produces conspicuous zigzags in a rear view.
    let crop=vec2f(321.-p.x*1.52+.19*p.z+seed.z*12.,clamp(11.+.36*h+.08*x+seed.y*9.,6.,56.));
    if(cut<1.){if(amount>.5){uv=secondary;}secondary=crop;amount=cut;}
    else{uv=crop;amount=0.;}
    dye=mix(dye,.64+.41*seed.x+.48*seed.y+.25*seed.z,cut);
   }
  }
 }
 // Some joins see only a one-pixel placeholder. The neutral preview
 // lives in spare alpha in the existing material sheet and uses exactly
 // the same landmarks. Switch to the colour layer as soon as it exists.
 if(textureDimensions(crewPortrait,0).x<16u||textureNumLayers(crewPortrait)<=tile){
  let origin=vec2f(1.+38.*f32(tile%6u),1.+42.*f32(tile/6u));
  let preview=select(uv,secondary,amount>.5);
  let sample=clamp((preview-vec2f(100.,103.))*vec2f(36./444.,40./508.),vec2f(.5),vec2f(35.5,39.5));
  let luma=textureSampleLevel(crewDetail,repeatSampler,(origin+sample)/256.,0.).a*.88542;
  let tone=select(vec3f(1.75,.79,.433),vec3f(1.61,.833,.554),(tile&2u)!=0u);
  return tone*(luma*luma)*dye*select(1.,.14,preview.y<80.);
 }
 let at=clamp(uv/627.,vec2f(.012),vec2f(.983));
 var rgb=textureSampleLevel(crewPortrait,repeatSampler,at,i32(tile),lod).rgb;
 if(amount>0.){rgb=mix(rgb,textureSampleLevel(crewPortrait,repeatSampler,secondary/627.,i32(tile),lod).rgb,amount);}
 return rgb*dye;
}
`;
