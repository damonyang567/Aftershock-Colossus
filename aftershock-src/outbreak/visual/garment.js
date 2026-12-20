// Existing authored artwork from Last Ride Out. These two small
// sheets are independent of the high-detail character renderer.
export const garmentTextures={
 oldTownShirt:{source:"cdn/value.6a94232c9859a30d644f16a15c047c445fcbbe6f7f8b7bab37efaa666aa9e251.webp"},
 oldTownDenim:{source:"cdn/value.1cc2242831c976ac3a4d62a1bae569b012a72ed9bcb886c7244fabfa2c48d5dd.webp"}
};
const shared=`
fn handPigment(id:u32)->vec3f{
 return array<vec3f,4>(vec3f(.31,.194,.153),vec3f(.346,.206,.164),vec3f(.135,.075,.052),vec3f(.28,.158,.129))[id&3u];
}
fn shirtFabric(colour:vec3f,id:u32,kind:f32,runner:bool)->u32{
 // The eight original coat colours map to two apiece per fabric.
 // Face index rotates the result, keeping all sixteen pairings possible.
 let strain=u32(dot(colour,vec3f(32.,32.,8.)))+id;
 return select(strain&3u,select(0u,2u,kind==2.),runner||kind==2.);
}
fn shirtDye(swatch:u32)->vec3f{
 // Linear averages of each pair of front and back panels.
 return array<vec3f,4>(vec3f(.184,.152,.137),vec3f(.044,.052,.059),vec3f(.076,.042,.034),vec3f(.065,.057,.037))[swatch];
}
fn clothPigment(sampled:vec3f,colour:vec3f,kind:f32,runner:bool)->vec3f{
 let variation=vec3f(.81)+min(vec3f(.61),1.72*colour);
 let dye=sampled*select(variation,vec3f(1.51,.755,.214),runner);
 return select(dye,dye*vec3f(.63,.58,.56),kind==5.);
}
`;
const full=`
// Last Ride Out's four shirt fronts occupy the left half of the sheet. The
// right half holds the corresponding worn backs and both sleeve pieces.
// Project in local rest metres. No seam swims as the elbow or knee bends.
fn wardrobePattern(p:vec3f,panel:vec2f,joint:f32,colour:vec3f,kind:f32,damage:f32,scar:f32,ridge:f32,grain:f32,pixel:f32)->vec3f{
 let x=abs(p.x);
 let t=panel.x;let id=u32(panel.y);
 let arm=joint>=8.;let low=joint==9.||joint==11.;
 let leg=joint>1.&&joint<8.;
 let shoe=joint==4.||joint==7.;
 let hand=arm&&t==3.;
 let front=smoothstep(-.035,.036,p.z);
 let near=1.-smoothstep(.006,.021,pixel);
 let rim=p.x*inverseSqrt(dot(p.xz,p.xz)+.000013);
 let noise=(.084*grain+.064*ridge)*near;
 var dirt=.0;
 var dye=colour;
 if(hand){
  // A soft, bruised knuckle and darker finger tips, the same skin as
  // the corresponding face. Colour is tied to the bind pose, not time.
  let skin=handPigment(id);
  let digit=1.5-p.z*55.556;
  let index=clamp(round(digit),0.,3.);
  let across=abs(digit-index);
  let fingers=smoothstep(.328,.363,-p.y);
  let creases=smoothstep(.24,.48,across)*fingers;
  let wrist=smoothstep(.253,.298,-p.y);
  let along=-p.y+.003*(index-1.15)*(index-1.15);
  let tip=smoothstep(.344,.396,along);
  let fold=1.-smoothstep(.001,.004,abs(along-.367-.006*across));
  let back=select(-p.x,p.x,joint==9.)-.003*index;
  let nail=vec2f(across*3.58,(along-.388)*129.);
  let bed=(1.-smoothstep(.65,1.49,dot(nail,nail)))*(1.-smoothstep(.014,.022,back));
  dye=skin*(.54+.42*scar+noise)*(.46+.54*wrist)*(1.-(.41*creases+.19*fold)*near);
  dye*=mix(vec3f(1.),vec3f(.59,.46,.48),tip);
  dye=mix(dye,skin*vec3f(.56,.61,.55),bed*near);
  dirt=.087*tip+.039;
 }else if(shoe){
  let toe=smoothstep(.071,.153,p.z);
  let sole=1.-smoothstep(-.064,-.052,p.y);
  let lace=(1.-smoothstep(.034,.044,x))*smoothstep(-.015,-.001,p.y)
            *smoothstep(.016,.03,p.z)*(1.-smoothstep(.103,.141,p.z));
  let cross=abs(fract((vec2f(p.z)+vec2f(.29,-.29)*x)*48.)-.5);
  let cord=1.-smoothstep(.045,.16,min(cross.x,cross.y));
  dye=vec3f(.051,.031,.021)*(.61+.77*scar+noise+.34*toe);
  dye=mix(dye,vec3f(.014,.013,.012),sole*.95);
  dye+=vec3f(.052,.038,.024)*lace*cord*near;
  dirt=.07;
 }else if(leg||t==1.){
  let calf=joint==3.||joint==6.;
  let length=select(-p.y,.438-p.y,calf);
  let left=select(-1.,1.,joint<5.);
  // Place the side seams outside both legs. A quarter turn along each
  // edge of a diamond keeps the indigo and pocket on the proper side.
  let eighth=.125*p.x/max(.0001,abs(p.x)+abs(p.z));
  let arc=select(sign(p.x)*.25-eighth,eighth,p.z>=0.);
  let around=select(.5-.25*left+left*arc,.25+p.x*.74,t==1.&&joint==0.);
  let coords=vec2f(around,.085+length*.997);
  let lod=clamp(log2(max(1.,pixel*404.)),0.,3.);
  let tint=colour*vec3f(1.08,.99,.86);
  dye=tint;
  if(near>0.&&textureDimensions(oldTownDenim).x>8u){
   let denim=textureSampleLevel(oldTownDenim,repeatSampler,clamp(coords,vec2f(.017,.02),vec2f(.982,.975)),lod).rgb;
   let pigment=denim*vec3f(1.18,1.05,.81);
   dye=mix(tint,pigment*(vec3f(.61,.61,.65)+5.8*tint),near);
  }
  let fade=smoothstep(.52,.92,length);
  let crease=select(0.,1.-smoothstep(.001,.008,abs(p.y+.38+.069*p.z)),calf);
  dye*=1.+noise+.19*(scar-.5)-.31*crease*near;
  dye*=mix(vec3f(1.),vec3f(.55,.49,.432),fade);
  dirt=.028+.051*fade;
 }else if(t==7.&&arm){
  dye=vec3f(.039,.027,.017)*(.44+.71*scar+noise);
 }else{
  let runner=kind==1.||kind==6.;
  let swatch=shirtFabric(colour,id,kind,runner);
  let base=shirtDye(swatch);
  let fold=t==10.;
  let facing=!arm&&!fold&&p.z>=0.;
  let uvx=select(.5+rim*.452,.5+p.x*2.46,facing);
  var uvy=.506+(.244-p.y)*1.45;
  if(fold){
   // Turn the matching lining over the shoulder at the roll.
   uvy=.57+(.53-p.y)*2.31+.089*rim*rim;
  }else if(arm){
   let down=select(.042-p.y,.344-p.y,low);
   uvy=.062+down*1.38;
  }
  let offset=vec2f(f32((swatch&1u)+select(2u,0u,facing)),f32(swatch>>1u));
  let coords=(offset+clamp(vec2f(uvx,uvy),vec2f(.044),vec2f(.956)))*vec2f(.25,.5);
  let lod=clamp(log2(max(1.,pixel*385.)),0.,3.);
  var sampled=base;
  if(near>0.&&textureDimensions(oldTownShirt).x>8u){
   sampled=mix(base,textureSampleLevel(oldTownShirt,repeatSampler,coords,lod).rgb,near);
  }
  // Keep a warm runner colour as a fast read even across the pool.
  dye=clothPigment(sampled,colour,kind,runner);
  let hem=1.-smoothstep(.001,.007,abs(p.y+select(.038,.232,arm)));
  let collar=select(1.-.31*smoothstep(.434,.546,p.y),.93+.07*rim,arm);
  dye*=collar*(.986+.183*(scar-.5)+noise-.25*hem*near);
  if(fold){
   // The stitched edge follows the shallow V of the turned collar.
   let vee=max(0.,.024-.423*x)*clamp((p.z+.005)*12.2,0.,1.);
   let roll=p.y-.564+vee;
   let seam=1.-smoothstep(.0007,.0043,abs(roll));
   let piping=1.-smoothstep(.0001,.0027,abs(roll-.004));
   let shadow=smoothstep(.57,.593,p.y+vee);
   dye*=1.04-.49*shadow+near*(.14*piping-.33*seam);
   dirt=.065;
  }else if(!arm){
   let sides=smoothstep(.119,.182,x);
   dye*=1.-.23*sides;
   let seam=front*(1.-smoothstep(.003,.007,abs(p.x-.006)));
   if(swatch==1u||swatch==2u){
    dye*=1.-.3*seam;
    if(t==7.){dye=mix(dye,vec3f(.093,.073,.054),.76);}
   }
   if(kind>=2.&&kind!=3.&&kind!=5.){
    let strap=1.-smoothstep(.019,.027,abs(x-.104-.103*(p.y-.32)));
    let harness=max(strap,1.-smoothstep(.016,.024,abs(p.y-.17)));
    dye=mix(dye,vec3f(.028,.021,.018)*(.82+scar*.38),harness*.97);
   }
   dirt=.063*smoothstep(.275,.507,p.y);
  }else{
   let cuff=low&&p.y<-.21;
   if(cuff){dye*=.52+.21*scar;}
   dirt=select(.001,.048,cuff);
  }
 }
 let blood=smoothstep(.863,1.03,scar+.25*damage+dirt+.049*max(0.,ridge));
 return mix(max(vec3f(.0015),dye),vec3f(.065,.008,.005)*(.69+.32*scar),blood*.78);
}
`;
const distant=`
// Projected heights here are typically under a hundred pixels. Retain
// the actor's exact shirt, skin and trousers without reading cloth maps.
fn wardrobePattern(p:vec3f,panel:vec2f,joint:f32,colour:vec3f,kind:f32,damage:f32,scar:f32,ridge:f32,grain:f32,pixel:f32)->vec3f{
 let arm=joint>=8.;
 let id=u32(panel.y);
 var dye=colour;
 if(arm&&panel.x==3.){
  dye=handPigment(id)*.69;
 }else if(joint==4.||joint==7.){
  dye=vec3f(.052,.033,.023);
 }else if(panel.x==1.){
  dye=colour*vec3f(1.08,.99,.86);
  if(joint==3.||joint==6.){dye*=.6+.4*smoothstep(-.43,-.066,p.y);}
 }else{
  let runner=kind==1.||kind==6.;
  let swatch=shirtFabric(colour,id,kind,runner);
  dye=clothPigment(shirtDye(swatch),colour,kind,runner);
  if(!arm){
   dye*=1.-.31*smoothstep(.435,.553,p.y);
   if(kind>=2.&&kind!=3.&&kind!=5.){
    let gear=min(abs(abs(p.x)-.104-.103*(p.y-.32)),abs(p.y-.17));
    dye=mix(vec3f(.028,.021,.018),dye,smoothstep(.014,.036,gear));
   }
  }
 }
 let blood=smoothstep(.81,1.03,scar+.25*damage);
 return mix(dye*(.882+scar*.22),vec3f(.054,.008,.006),blood*.63);
}
`;
export function garment(compact){return shared+(compact?distant:full);}
