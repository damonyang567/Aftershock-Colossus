// A formed rivet is a small spherical cap. Intersect the eye ray in
// plate space, so its lit crown moves with the viewer just like the
// collared anchors below. No per-rivet bodies or floating decoration.
export const railEnamel=`
// Test original material coordinates, never the moving world position.
// That leaves the damage word free for soot and pressure as the span folds.
// Slip-resistant lanes and inspection hatches pressed into the roof.
// q is original car stock, so the marks stay with a separated panel.
fn walkingSteel(q:vec3f,m:u32,marks:u32,n:vec3f,px:f32,grit:f32,grain:f32)->mat3x3f{
 let cargo=q.x< -68.;
 let vault=q.x> -56.&&q.x< -43.3;
 let deck=select(select(-37.3375,-49.675,vault),-74.3625,cargo);
 let v=q.x-deck;let z=q.z+29.125;let u=abs(z);
 let st=vec2f(v,z);
 let base=select(select(vec3f(.052,.064,.071),vec3f(.073,.085,.094),vault),vec3f(.346,.388,.396),cargo);
 let heel=cloudN(st*vec2f(.56,2.04)+vec2f(12.8,48.312));
 let dust=cloudN(st*4.33+grit*.17);
 let streak=cloudN(st*vec2f(.332,14.26)+vec2f(.48,4.119));
 let fade=1.-smoothstep(.017,.093,px);
 let fine=1.-smoothstep(.005,.032,px);
 let cut=min(.046,px*.551+.001);
 let rust=vec3f(.306,.098,.031);
 var c=base*(.676+.181*streak+.322*dust+.164*heel+.443*grain);
 let rail=abs(u-.589);
 let line=1.-smoothstep(.022-cut,.022+cut,rail);
 let spine=abs(fract((v+.052)/.91)-.5)*.91;
 let joint=1.-smoothstep(.007-cut,.009+cut,spine);
 let rim=1.-smoothstep(.014-cut,.028+cut,spine);
 let plate=1.-smoothstep(.551-cut,.551+cut,u);
 let slots=abs(fract((v+.0125)*select(2.196,2.17,cargo))-.5);
 let rib=1.-smoothstep(.049-cut*2.,.061+cut*2.,slots);
 let side=abs(u-select(1.107,1.259,cargo||vault));
 let seam=1.-smoothstep(.011-cut,.013+cut,side);
 let fall=clamp(rim+.21*streak+.17*grit,0.,1.);
 c=mix(c,rust,.58*fall*smoothstep(.64,.78,.6*dust+.38*heel));
 c*=1.+(.35*rim-.93*joint)*fade-.64*seam*fade;
 c*=1.+(rib*.33-.16)*(1.-plate)*fade;
 let slats=abs(fract((v+.041)*10.913)-.5);
 let walk=vec3f(.135,.151,.151)*(.83+.34*streak+.323*grain-.19*heel);
 let tee=abs(fract(vec2f(v+z,v-z)*14.81)-.5);
 let grip=(1.-smoothstep(.071,.157+cut*11.,min(tee.x,tee.y)))*fine;
 c=mix(c,walk*(1.+grip*.665-.48*joint*fade+.21*slats),plate);
 // The scuffs are only a few mm across. Suppress them at a glancing angle.
 let rubbed=clamp((.906-.696*streak+.196*dust+.411*grain)*1.123,.25,1.);
 let yellow=vec3f(.899,.445,.035)*(.79+.46*heel+.17*grain);
 let end=select(select(3.99,5.416,vault),5.325,cargo);
 let border=1.-smoothstep(.112-cut,.126+cut,abs(abs(v)-end));
 let bars=select(0.,1.,fract((z+.84*v)*3.24)<.475);
 let hazard=mix(vec3f(.019,.023,.027),yellow,bars);
 c=mix(c,yellow,line*rubbed);
 c=mix(c,hazard,border*rubbed*fade);
 let repeat=abs(fract(.5+v*.713)-.5)/.713;
 let rivet=length(vec2f(repeat,abs(u-.727)));
 let screw=(1.-smoothstep(.018-cut,.022+cut,rivet))*fade;
 c*=1.-.51*(1.-smoothstep(.015,.052+cut,rivet))*fade;
 c=mix(c,vec3f(.362,.316,.247),screw*.73);
 if(vault){
  let h=abs(st)-vec2f(1.641,.419);
  let lip=max(h.x,h.y);
  if(lip<0.){c*=.723;}
  c*=1.-.87*fade*(1.-smoothstep(.014,.031+cut,abs(lip)));
  if(abs(v)<.8){c=mix(c,vec3f(.803,.765,.596),.83*rubbed*wagonType(vec2f(z,v),.18,9u,px));}
 }else if(!cargo&&q.y>12.712&&v>1.38){
  let mask=1.-smoothstep(.883,.904+cut,u);
  c=mix(c,vec3f(.455,.027,.009),mask*rubbed);
  c=mix(c,vec3f(.962,.878,.709),wagonType(vec2f(z,v-2.567),.397,7u,px)*rubbed);
 }else if(!cargo&&abs(v+3.99)<.78&&u<.613){
  let mid=vec2f(v+3.99,z);
  let l=length(mid);
  let bar=1.-smoothstep(.026,.047+cut,abs(l-.505));
  let fan=1.-smoothstep(.49-cut,.496+cut,l);
  let vent=1.-smoothstep(.117,.181+cut*15.,abs(fract((v+.13)*24.4)-.5));
  c=mix(c,vec3f(.012,.016,.018)+vec3f(.097)*vent*fine,fan);
  c=mix(c,vec3f(.281,.273,.221)*(.761+.329*grain),bar);
 }
 var tangent=vec3f(1.,0.,0.);var across=vec3f(0.,0.,1.);
 let id=(marks>>13u)&8191u;
 if(id>0u){tangent=cityFxFrames[id][0].xyz;across=cityFxFrames[id][2].xyz;}
 let tangentBump=(.138*grain+.261*grip-.149*joint+.144*rib*(1.-plate))*fine;
 let normal=normalize(n+tangent*tangentBump+across*(.158*grip+.057*grit+.052*grain)*fine);
 let wet=wetFilm();
 let rough=clamp(.487+.18*heel-.094*grip-.137*screw-.136*wet,.25,.73);
 return mat3x3f(c,normal,vec3f(rough,0.,0.));
}
// The plate is a real piece of each breakable stop. Measure ink in
// the original steel frame so lettering is clipped by the same cuts.
// Rounded counters remain continuous right up to the freight platform.
fn berthStroke(p:vec2f,a:vec2f,b:vec2f)->f32{
 let d=b-a;let u=p-a;
 return length(u-d*clamp(dot(u,d)/dot(d,d),0.,1.));
}
fn berthLetter(uv:vec2f,pier:bool)->f32{
 let glyph=round(uv.x/.264);let p=(uv-vec2f(glyph*.264,0.))/.27;
 let stem=length(vec2f(p.x+.266,max(0.,abs(p.y)-.435)));
 let bar=length(vec2f(max(0.,abs(p.x)-.266),abs(p.y)-.435));
 let middle=length(vec2f(max(0.,abs(p.x)-.231),p.y));
 var gap=2.;
 if((glyph== -3.&&pier)||(glyph== -1.&&!pier)||(glyph==0.&&pier)){
  let turn=p-vec2f(.031,.2175);
  let arc=abs(length(vec2f(max(0.,turn.x),turn.y))-.2175);
  gap=min(stem,max(arc,-p.x-.253));
  if(glyph!= -3.){gap=min(gap,berthStroke(p,vec2f(.007,0.),vec2f(.283,-.435)));}
 }else if(glyph== -2.&&pier){
  gap=length(vec2f(p.x,max(0.,abs(p.y)-.435)));
 }else if(glyph== -1.&&pier){
  gap=min(min(bar,middle),stem);
 }else if(glyph== -3.){
  gap=min(berthStroke(vec2f(abs(p.x),p.y),vec2f(.28,.435),vec2f(0.,.037)),berthStroke(p,vec2f(0.,.037),vec2f(0.,-.435)));
 }else if(glyph== -2.){
  gap=min(berthStroke(vec2f(abs(p.x),p.y),vec2f(0.,.435),vec2f(.304,-.435)),
   berthStroke(p,vec2f(-.188,-.12),vec2f(.188,-.12)));
 }else if(glyph==0.){
  let arc=abs(length(vec2f(max(0.,p.x),max(0.,abs(p.y)-.173)))-.262);
  gap=min(stem,max(arc,-p.x-.26));
 }else if(glyph==2.){
  gap=abs(length(vec2f(p.x,max(0.,abs(p.y)-.196)))-.239);
 }else if(glyph==3.&&pier){
  gap=min(abs(length(p-vec2f(0.,.23))-.207),abs(length(p+vec2f(0.,.215))-.223));
 }else if(glyph==3.){
  gap=min(berthStroke(p,vec2f(.11,.435),vec2f(-.282,-.121)),berthStroke(p,vec2f(-.282,-.121),vec2f(.266,-.121)));
  gap=min(gap,berthStroke(p,vec2f(.128,.435),vec2f(.128,-.435)));
 }
 return .27*(gap-.064);
}
fn railStock(q:vec3f,m:u32)->bool{
 let lateral=abs(q.z+29.125);
 if(lateral>2.44||q.y<0.||q.x< -88.78||q.x>92.78){return false;}
 if(q.y>=8.262&&q.y<13.12&&abs(q.x-2.)>87.06&&lateral<1.89){
  return m==35u||m==32u||m==29u||m==30u;
 }
 if(q.y>8.76){return false;}
 if(m==5u||m==6u){
  return lateral<1.52&&q.y<.71&&abs(q.x-2.-10.*round((q.x-2.)*.1))<.78;
 }
 if(m==22u){return q.y>6.79&&q.y<7.45&&lateral>1.64&&lateral<1.72;}
 if(q.y>8.264){return m==30u&&lateral>1.94;}
 return q.y>=.695&&(m==35u||m==32u||m==23u||m==56u||m==29u||m==30u||m==11u||m==36u);
}
// The two porcelain signs are painted at plate resolution. Measure the
// curved counters and straight stems in letter-height units. Filter them
// together with the hairline border in the camera's material footprint.
fn railLetter(p:vec2f,avenue:bool)->f32{
 if(avenue){
  let h=p-vec2f(-1.01,0.);
  let a=abs(length((h-vec2f(0.,.222))*vec2f(.91,1.))-.201);
  let b=abs(length((h+vec2f(0.,.196))*vec2f(.864,1.))-.227);
  let left=abs(p.x-.14);let right=abs(p.x-1.038);
  let limbs=min(abs(left-.227+.333*p.y),abs(right-.227-.333*p.y));
  let bar=max(abs(p.y+.176),left-.262);
  return min(min(a,b),max(abs(p.y)-.425,min(limbs,bar)))-.075;
 }
 let h=p-vec2f(-.514,0.);
 let bowl=abs(length((h+vec2f(0.,.164))*vec2f(.934,1.))-.262);
 let hook=abs(length((h-vec2f(0.,.148))*vec2f(.97,1.))-.277);
 let spine=max(abs(h.x+.282),abs(h.y+.008)-.081);
 let six=min(bowl,min(spine,max(hook,max(.218-h.y,min(h.x,.274-h.y)))));
 let x=abs(p.x-.477);
 let stem=abs(x-.339);
 let inner=max(abs(x-.164-.353*p.y),-p.y-.386);
 return min(six,max(abs(p.y)-.425,min(stem,inner)))-.075;
}
fn rivetedPlate(q:vec3f,m:u32,axis:u32,geo:vec3f,view:vec3f,basePaint:vec3f,normal:vec3f,
 du:vec2f,dv:vec2f,tu:vec3f,tv:vec3f,px:f32,grain:f32,dings:f32,wide:f32)->mat3x3f{
 let uv=tileCoord(q,axis);
 let dx=q.x-2.-10.*round((q.x-2.)*.1);
 let z=q.z+29.125;let dz=z-sign(z)*.85;
 let side=axis==0u;
 let outboard=select(dx,dz,side);
 let depth=select(dz,dx,side);
 let y=q.y;
 let plinth=m==5u||m==6u;
 let off=vec2f(uv.x+q[axis]*.337,uv.y);
 // Use two scales of the scanned oxidised metal. The old oxide
 // travels down the plate, while exposed chips follow joint edges.
 let v0=vec2f(.573,-.414);let v1=vec2f(-2.187,-2.698);
 let wash=textureSampleGrad(patinaMap,repeatSampler,off*v0,4,du*v0,dv*v0).rgb;
 let bite=textureSampleGrad(patinaMap,repeatSampler,off*v1,4,du*v1,dv*v1).rgb;
 let oxide=wash.r-dot(wash.gb,vec2f(.66,.34));
 let flake=bite.r-dot(bite.gb,vec2f(.67,.33));
 let runoff=cloudN(uv*vec2f(28.,1.621)+vec2f(.72,-.5)*dings);
 let s=select(-1.,1.,du.x*dv.y-du.y*dv.x>0.);
 let t0=tu*dv.y-tv*du.y;let t1=tv*du.x-tu*dv.x;
 let T=t0*inverseSqrt(dot(t0,t0)+1e-24)*s;let B=t1*inverseSqrt(dot(t1,t1)+1e-24)*s;
 if(plinth){
  let splash=1.-smoothstep(.05,.376,y+.107*grain+.125*dings+.132*runoff);
  let stain=smoothstep(.074,.202,oxide+.1*grain+.19*flake);
  let pigment=mix(vec3f(.619,.557,.484),vec3f(.89,.796,.68),runoff);
  // Spalled corners at the casting joint and a rubbed, rounded lip.
  let reach=select(.775,1.5125,side);
  let along=select(dx,z,side);
  let outer=1.-smoothstep(.0,.031+px,reach-abs(along)-.013*grain-.022*dings);
  let crown=1.-smoothstep(.0,.052+px,.7-y-.016*grain-.021*dings);
  let cut=.078*flake+.056*grain+.03*dings;
  var bend=vec2f(outer*sign(along),crown);
  if(axis==1u){
   bend=sign(vec2f(dx,z))*(vec2f(1.)-smoothstep(vec2f(0.),vec2f(.042+px),vec2f(.775,1.5125)-abs(vec2f(dx,z))-cut));
  }
  let cast=normalize(normal+(.66-.29*grain)*(T*bend.x+B*bend.y)+.139*(T*dings+B*grain));
  let stone=basePaint*pigment*(1.-.45*splash-.21*grain)*(1.-.42*stain-.14*outer);
  return mat3x3f(stone,cast,vec3f(.86,.0,.0));
 }
 let jacket=y>.887&&y<4.901;
 let rim=abs(outboard)-select(.394,.244,side);
 let seam=1.-smoothstep(.005,.034+px,abs(rim));
 let pad=1.-smoothstep(.773,1.422,y+.182*dings);
 var pin=vec2f(1.);var radius=.039;
 var joint=0.;var ink=0.;
 let signFace=axis==2u&&z>1.705&&z<1.745&&y>6.675&&y<7.51;
 if(signFace){
  let avenue=m==35u;
  let size=select(vec2f(.875,.31875),vec2f(1.775,.40625),avenue);
  let at=vec2f(dx-5.*sign(dx),y-select(7.11875,7.09375,avenue));
  let h=select(.399,.543,avenue);
  let edge=abs(at)-size+vec2f(.112);
  let rim=length(max(edge,vec2f(0.)))+min(0.,max(edge.x,edge.y));
  let gap=min(abs(rim-.047)-.013,railLetter(at/h,avenue)*h);
  ink=1.-smoothstep(-.68*px,.68*px,gap);
  pin=at-sign(at)*(size-.103);
  radius=.023;
 }else if(jacket&&axis!=1u){
  // Four rows on the safety wraps. Above the splice the rows follow
  // the web. The side returns and the two flat faces have separate gauges.
  let a=abs(depth);
  let face=select(abs(a-.35)<.028,abs(a-.3375)<.004||abs(a-.4375)<.014,side);
  if(face){
   let top=y>=2.1;
   let pitch=select(.303,.287,top);
   let origin=select(1.0125,2.2125,top);
   let row=origin+pitch*round((y-origin)/pitch);
   let rail=select(.249,.1625,side);
   pin=vec2f(outboard-sign(outboard)*rail,y-row);
   if(row>4.64||row<.98){pin.y=1.;}
  }
  joint=max(.97*seam,1.-smoothstep(.002,.043+px,abs(y-2.059)-.043));
 }else if(y>5.25&&y<6.113&&side){
  let u=abs(z);
  let rib=select(select(.525,1.4625,u>.99375),2.1125,u>1.7875);
  pin=vec2f(z-sign(z)*rib,y-(5.335+.171*round((y-5.335)/.171)));
  radius=.031;
  joint=1.-smoothstep(.029,.088+px,abs(pin.x));
 }else if(y>6.61&&y<7.614&&axis==2u&&m==35u&&abs(abs(z)-1.65)<.009){
  let u=fract((q.x-2.)*.1)*10.-.119;
  let offset=u-.977*round(u/.977);
  pin=vec2f(offset,y-(6.696+.206*round((y-6.696)/.206)));
  joint=1.-smoothstep(.065,.145+px,abs(offset));
  radius=.029;
 }else if(axis==1u&&abs(y-6.5)<.007&&m==35u){
  // Countersunk edge rows under the beam, seen from the crossing.
  let rail=z-sign(z)*1.47;
  pin=vec2f(dx-.25*round(dx*4.),rail-.145*sign(rail));
  radius=.029;
  joint=1.-smoothstep(.015,.093+px,abs(pin.y));
 }
 if(y>8.38&&abs(q.x-2.)>87.06&&axis==0u){
  if(m==35u&&abs(z)>1.415&&y<12.38){
   pin=vec2f(z-1.55*sign(z),y-(8.975+.331*round((y-8.975)/.331)));
   radius=.023;
  }else if(m==32u&&y<9.24&&abs(z)<1.39){
   joint=1.-smoothstep(.008,.055+px,min(.25-abs(y-8.975),1.3875-abs(z)));
  }
 }
 let d=length(pin);
 let rimRust=1.-smoothstep(.003,.016+px,abs(d-radius*.954));
 let run=(1.-smoothstep(.004,.035+px,abs(pin.x+.011*dings)))*smoothstep(.003,.039,-pin.y);
 let scars=.82*joint+.58*rimRust+.38*run+.564*pad;
 let wear=smoothstep(.177,.247,.694*oxide+.602*flake+.109*grain+.056*dings+.105*scars);
 let pitting=smoothstep(.142,.224,flake+.064*grain+.032*dings+.059*scars);
 var color=vec3f(.014,.051,.042);
 if(m==32u){
  color=vec3f(.315,.031,.016);
  // Painted on the original steel, even if a broken span rolls.
  if(axis==0u&&abs(abs(q.x-2.)-87.4)<.005&&y<9.23&&y>8.72){
   let u=abs(z);
   let diagonal=abs(fract((u-.883*(y-8.975))/.552)-.5);
   let stripe=(1.-smoothstep(.211-px,.259+px,diagonal))*(1.-smoothstep(.033,.091,px));
   let band=min(.203-abs(y-8.975),1.346-u);
   color=mix(color,vec3f(.687,.637,.502),stripe*smoothstep(-px,px+.003,band));
  }
 }
 if(m==23u){color=vec3f(.528,.243,.022);}
 if(m==56u){color=vec3f(.015,.016,.017);}
 if(m==29u||m==11u||m==36u){color=vec3f(.025,.033,.029);}
 if(m==30u){color=vec3f(.091,.063,.039);}
 if(m==29u&&axis==0u&&abs(abs(q.x-2.)-89.3)<.003&&abs(y-12.7875)<.215&&abs(z)<1.19){
  let plate=vec2f(z*sign(q.x-2.),y-12.7875);
  let ring=abs(plate)-vec2f(1.113,.143);
  let dist=length(max(ring,vec2f(0.)))+min(0.,max(ring.x,ring.y));
  let edge=min(abs(dist-.033)-.005,berthLetter(plate,q.x>2.));
  let albedo=1.-smoothstep(-max(.0007,.605*px),max(.0007,.605*px),edge);
  color=mix(vec3f(.007,.034,.032),vec3f(.84,.818,.721),albedo);
 }
 if(signFace){
  let backing=select(vec3f(.731,.691,.559),vec3f(.009,.047,.036),m==35u);
  let paint=select(vec3f(.009,.011,.012),vec3f(.866,.838,.691),m==35u);
  color=mix(backing,paint,ink);
 }
 let redRust=vec3f(.155,.05,.015)*(.32+.91*runoff+.64*grain);
 let flaking=clamp(.93*wear+.41*pitting*scars,0.,1.);
 color*=.92+.43*grain+.151*dings+.176*(wide-.5)-.262*oxide-.25*joint-.28*pad;
 color*=1.-.162*runoff-.17*run;
 color=mix(color,redRust,flaking);
 color=mix(color,vec3f(.031,.025,.019),pitting*.61);
 var rough=.509+.103*dings+.027*grain+.291*flaking;
 var n=normalize(geo+T*(.112*grain+.043*flake)+B*(.091*dings-.071*oxide));
 if(y<.89&&abs(dx)>.479&&m==29u&&y>.751){
  // Polished flats on the octagonal keeper. Round the exposed corners
  // in the local frame, so the glint stays put if the base comes loose.
  let bolt=vec2f(dx-sign(dx)*.5625,dz-sign(dz)*.3375);
  let a=select(bolt.x,bolt.y,side);
  if(axis!=1u){
   n=normalize(n+T*clamp(a*24.,-.88,.88)+B*.22);
   color*=1.55+.5*grain;
  }else{color*=1.22;}
  rough=.39+.247*flaking;
 }
 if(d<radius*2.68&&px<.067){
  let localView=vec3f(dot(view,T),dot(view,B),dot(view,geo));
  let oc=vec3f(pin,.23*radius);
  let b=dot(localView,oc);let h=b*b-dot(oc,oc)+radius*radius;
  let t=-b+sqrt(max(0.,h));
  let coverage=(1.-smoothstep(.019,.064,px))*(1.-smoothstep(2.17*radius,2.68*radius,d));
  let alpha=smoothstep(-radius*px,radius*px,h)*smoothstep(-px,px,t)*coverage;
  let v=oc+t*localView;
  let capNormal=normalize(geo*max(.001,v.z)+T*v.x+B*v.y);
  let collar=1.-smoothstep(.006,.022+px,d-radius);
  let occlusion=1.-smoothstep(.0,.022+px,length(pin+vec2f(.002,.012))-radius);
  color*=1.-coverage*(.246*collar+.405*occlusion);
  let capColor=mix(color*1.62,redRust,.17*wear);
  color=mix(color,capColor,alpha);
  color*=1.+alpha*(.311*dot(B,capNormal)+.225);
  n=normalize(mix(n,capNormal,alpha));rough=mix(rough,.397+.24*wear,alpha);
 }
 return mat3x3f(color,n,vec3f(rough,0.,0.));
}
`;
