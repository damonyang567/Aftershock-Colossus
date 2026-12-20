// Twelve 320-pixel portraits and four 384-pixel material swatches, each with its own mip chain.
// Both use the default sRGB view so all shading below is in linear light.
export const textures={
 crewPortrait:{source:"cdn/value.9b8dba0d30ff1ef84aeef55f62af23f0bbe1b6b11e2a2851829e14a057cb9307.webp",cell:[320,320]},
 crewTextile:{source:"cdn/value.a26173d05cbcee93f086c95baaf7b673e3fd6df1719ba1a06077504947469289.webp",cell:[384,384]}
};
export const crewPhoto=`
// Map the pattern in rest coordinates, before posing. Fold around the limb
// without a sliding projection or an extra texture fetch on either seam.
fn crewClothPhoto(p:vec3f,n:vec3f,limb:u32,m:u32,id:f32,px:f32)->vec4f{
 let core=limb==0u;
 let upper=limb==3u||limb==4u;
 let fore=limb==8u||limb==9u;
 let hand=limb==11u||limb==12u;
 let leg=limb==1u||limb==2u;
 let strap=m==29u||m==56u;
 let shell=m==23u;
 let hide=m==46u;
 let pack=core&&((p.z>.149)||(p.z<-.153&&p.y<1.15));
 let collar=core&&m!=23u&&p.y>1.38&&abs(p.x)<.133;
 let tile=select(select(select(select(1,0,strap||pack),2,shell),3,hide),1,collar);
 // A mirrored back panel on the rucksack. The main zip of the jacket
 // runs down its own centreline, independently of the field webbing.
 let side=select(-1.,1.,limb==2u||limb==4u||limb==9u||limb==12u);
 let seed=fract(.617*id+.173*f32(limb));
 var uv=vec2f(p.x*1.86+.50, (1.416-p.y)*2.074);
 var density=825.;
 if(core){
  if(collar){
   uv=vec2f(.32+p.x*1.47+.09*n.x,.53+(1.445-p.y)*2.24);
   density=973.;
  }else if(pack&&!shell){
   uv=vec2f(p.x*2.51+.51,(1.367-p.y)*2.37);
   density=938.;
  }else if(strap){
   uv=vec2f(p.x*2.32+.5,(1.455-p.y)*2.87);
   density=1090.;
  }else if(shell){
   uv=vec2f(p.x*1.91+.426,(1.439-p.y)*1.975);
  }
  // Vary the phase of the weave across the gusset, preserving pockets.
  uv.x+=sign(p.x)*max(0.,abs(n.x)-.59)*.083*(p.z*.9+.57);
 }else if(leg){
  let x=side*p.x-.101;
  // The knee pad breaks the thigh and calf patterns. Each seam
  // follows the outer leg. The fabric should never repeat like wallpaper.
  let thigh=smoothstep(.416,.538,p.y);

  let lateral=clamp(x*3.8,-.437,.437);
  let hem=clamp((p.y-.183)*1.306,0.,.969);
  let roll=side*(.15+.04*seed)*(hem-.55);
  uv=vec2f(.4+lateral*(.735-.076*thigh)+roll+.058*n.x*side, .126+.704*hem+.086*seed+.15*x*side);
  // Keep the flap and knee in their own panels of reinforcement.
  if(strap){
   uv=vec2f(.38+.064*side+(.87*n.x+.65*p.z)*.162+x*1.94,.377+1.802*(p.y-.49)+.021*seed);
  }
  density=1289.;
  if(hide||p.y<.172){
   uv=vec2f(.49+p.z*2.74+x*.8,1.025-p.y*5.46+n.y*.116);
   density=1750.;
  }
 }else if(upper||fore){
  // Arm stations use length fractions, with transverse dimensions in m.
  let radius=select(.083,.072,fore);
  let roll=clamp((p.y*.79+p.x*.38*side)/radius,-1.,1.);
  uv=vec2f(.425+roll*.379+.095*seed,.139+p.z*.669+.089*seed+.09*side*roll);
  if(strap){uv=.103+.796*uv;}
  if(fore){uv.x=1.-uv.x;}
  density=1490.;
 }else if(hand){
  let x=p.x*side; uv=vec2f(.498+7.12*p.z+4.62*x-.09*p.y, .491-8.03*p.y-3.54*p.z+2.04*x);
  density=2360.;
 }else{
  uv=vec2f(p.x+p.z,p.y)*3.53+vec2f(.37,.13);
  density=1270.;
 }
 // Leave a margin around photographic edges. The mirror fold only
 // touches the outermost few threads of the tailored panels.
 uv=.018+.964*(1.-abs(fract(.5*uv)*2.-1.));
 if(tile==0){uv.x=.055+.89*uv.x;}
 let lod=clamp(log2(max(1.,px*density*.84)),0.,7.);
 var sampled=select(vec3f(.022,.034,.047),vec3f(.032,.027,.022),hide);
 if(shell){sampled=vec3f(.372,.047,.024);}
 if(textureDimensions(crewTextile).x>1u){
  sampled=textureSampleLevel(crewTextile,repeatSampler,uv,tile,lod).rgb;
 }
 let cloth=select(vec3f(.86,.886,.905),vec3f(.58,.64,.695),m==60u);
 let leather=vec3f(.69,.736,.77);
 let dye=select(select(select(cloth,leather,hide),vec3f(1.,.92,.90),shell),
    vec3f(.275,.295,.335),collar);
 let coverage=select(select(.78,.61,strap),.84,hide||shell);
 var pigment=sampled*dye;
 // Sun-faded red, international orange, amber and offshore teal
 // make the crew readable at a distance. The same seam detail, edge
 // patina, and fold shadows survive on every dye lot.
 if(shell){
  let runoff=sampled.r;
  let fleece=vec3f(.023,.059,.059)*max(0.,sampled.g-.147*runoff);
  let dyeLot=(u32(id)>>2u)&3u;
  let tint=array<vec3f,4>(vec3f(.95,.125,.063),vec3f(1.11,.276,.046),
   vec3f(.924,.514,.073),vec3f(.072,.381,.456))[dyeLot];
  pigment=mix(pigment,tint*runoff+fleece,.94);
  return vec4f(pigment,.94);
 }
 return vec4f(pigment,coverage);
}
`;
