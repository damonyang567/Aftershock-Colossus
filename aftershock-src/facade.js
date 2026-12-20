// The city as the eye sees it: a pixel of the picture of faces
// (coverage.js) is painted once, whatever stands behind it and however
// many small faces meet there. A face is one side of a span or a piece of
// a cut's skin (skinFaces.js). Its own rows and the ray through the pixel say
// the exact point, so no corner carries it here. "street" is the finished
// look, see cityPaint.js, and "sun" what it asks first. The rest is the first
// look, in the light of the mirrors: a program for each kind of face, in
// firstLook below. Together they are made in a tenth of the time of the other
// and draw until that is ready, see looks.js.
export function facade(paint,look=firstLook[paint]){
 const sun=paint==="sun",early=paint==="atlas",street=early||paint==="street";
 // Only these hold a round bough, a stretched cloth or a sloped iron.
 const bent=!look||look.bent;
 return `${look?.tools||""}
// The light of a face in a pixel, where a ray one meter deep meets it.
// The cache needs a zero for standing architecture. Only the final
// draw converts that flag into coverage for the display. Actors, wet
// ground and freshly exposed edges stay live in both paths. A first look
// answers -1 in the fourth where another kind paints this part of the face.
${street?"// Past the 1 of what stays live comes the share of it that water shows.\n":""}fn ${paint}Face(px:vec2i,mark:u32,ray:vec3f${street?",ground:vec3f":""}${early?",code:u32":""}${paint==="street"?",district:f32":""})->vec4f{
 let seen=faceOf(mark);let fitted=(seen>>31u)!=0u;
 var entry=vec4u(0u);var skin:Skin;var plate=vec4u(0u);var id=0u;
 if(fitted){plate=hullAt(0u,seen&2147483647u);skin=skinOf(plate);id=skin.body;}
 else{entry=sightSpan((seen-1u)>>2u);id=(entry.w>>8u)&8191u;}
 ${!look?"":`// A fitted face gets its material from the skin, a regular span from the
 // low seven bits: there is no street-only unpack step here.
 let stock=select(entry.w&127u,skin.mat,fitted);
 let wear=select(entry.w>>21u,skin.marks,fitted);
 let ground=(mark&0xe000000u)==0x4000000u;`}
 // The ray and the eye in the frame in which the face was cut.
 let eye=camera.at;
 var pose=mat3x3f(1.,0.,0.,0.,1.,0.,0.,0.,1.);var shift=vec3f(0.);
 if(id>0u){let t=cityFxFrames[id];pose=mat3x3f(t[0].xyz,t[1].xyz,t[2].xyz);shift=t[3].xyz;}
 let from=(eye-shift)*pose;let way=ray*pose;
 var far=0.;var q=vec3f(0.);
 var normal=vec3f(0.);var axis=0u;var m=0u;var key=0u;
 ${!street?"":`// How far the face runs in a pixel, and what its material is by.
 let tall=2.*tan(camera.fov*.5)/eyePixels().y;
 let wx=camera.right*tall*pose;let wy=-camera.up*tall*pose;
 var qu=vec3f(0.);var qv=vec3f(0.);var marks=0u;var bay=vec4f(0.);`}
 if(fitted){
  // One of the two faces on either side of the line from corner 0 to 2.
  axis=skin.axis;m=skin.mat;
  let base=hullBase(seen&2147483647u);let corner=plate&vec4u(1048575u);
  let a=hullAt(base,corner.x);let b=hullAt(base,corner.z);
  let pa=bitcast<vec3f>(a.xyz);let line=bitcast<vec3f>(b.xyz)-pa;
  far=keptRange(px);
  var t=hullAt(base,corner.y);
  let one=cross(line,bitcast<vec3f>(t.xyz)-pa);
  if(dot(one,cross(line,from+way*far-pa))<=0.){t=hullAt(base,corner.w);}
  let edge=bitcast<vec3f>(t.xyz)-pa;let plane=cross(line,edge);
  let slope=dot(way,plane);
  if(abs(slope)>1e-12){far=dot(pa-from,plane)/slope;}
  q=from+way*far;
  let wide=1./max(1e-24,dot(plane,plane));
  let v=clamp(dot(cross(q-pa,edge),plane)*wide,0.,1.);
  let w=clamp(dot(cross(line,q-pa),plane)*wide,0.,1.-v);
  let u=1.-v-w;
  normal=skinNormal(skin,a.w)*u+skinNormal(skin,b.w)*v+skinNormal(skin,t.w)*w;
  ${!street?"":`marks=skin.marks;
  bay=skinTone(skin,a.w)*u+skinTone(skin,b.w)*v+skinTone(skin,t.w)*w;
  let turn=select(0.,1./slope,abs(slope)>1e-12);
  qu=(wx-way*(dot(wx,plane)*turn))*far;
  qv=(wy-way*(dot(wy,plane)*turn))*far;`}
  ${look?"":`let flat=plane*sqrt(wide);
  normal=mix(normal,select(-flat,flat,dot(flat,normal)>0.),select(.243,.013,skin.curved||(skin.profile&&(skin.marks&4096u)!=0u)));`}
 }${look?.cast?"":`else{
  axis=(seen-1u)&3u;let m0=entry.w&127u;
  let ends=gridEnds(entry.xyz);let lo=ends[0];let hi=ends[1];
  let pressed=pressedOut(entry.w)>0.;
  normal=select(vec3f(0.),vec3f(1.),vec3u(0u,1u,2u)==vec3u(axis));
  ${!bent?"":`let profile=entry.w&0xffe000ffu;
  let iron=profile==0xa7e0001du||profile==0xc7e0001du;
  let cloth=clothProfile(entry.w);
  if(cloth!=0u&&axis==1u){normal=clothNormal(lo,hi,cloth,(lo+hi)*.5);}
  if(iron&&axis==1u){
   let rise=max(0.,(hi.y-lo.y)-(hi.z-lo.z));
   normal=normalize(vec3f(select(rise,-rise,profile==0xa7e0001du),hi.x-lo.x,0.));
  }`}
  let high=dot(from-(lo+hi)*.5,normal)>0.;
  normal*=select(-1.,1.,high);
  if(!pressed){
   let plane=select(lo[axis],hi[axis],high);
   far=(plane-from[axis])/way[axis];
   q=from+way*far;q[axis]=plane;
   ${!street?"":`qu=(wx-way*(wx[axis]/way[axis]))*far;
   qv=(wy-way*(wy[axis]/way[axis]))*far;`}
  }else{
   // A pressed row lies in no plane of the grid.
   far=keptRange(px);q=from+way*far;
   ${!street?"":`var stemDistance=0.;`}
   ${!bent?"":`if(cloth>=4u&&cloth<29u&&axis==1u){normal=clothNormal(lo,hi,cloth,q)*select(-1.,1.,high);}
   if(m0==15u&&!iron){
    // A round bough: the light turns about its centreline.
    let bough=entry.w>>21u;let a=(bough>>8u)&3u;
    if(a==3u){
     let rings=coastPalmEnds(lo,hi,bough);
     if(rings[0].w>0.){
      // Project the winning sample onto the round stem. Solve in
      // its leaning frame so the grain stays still as the eye moves.
      let rise=rings[1]-rings[0];
      let slope=rise.xz/rise.y;
      let ring=rings[0]+rise*clamp((q.y-rings[0].y)/rise.y,0.,1.);
      let v=way.xz-slope*way.y;
      let off=q.xz-ring.xz;
      let aa=max(1.e-9,dot(v,v));let b=dot(off,v);
      let inside=max(0.,ring.w*ring.w-dot(off,off));
      let dt=min(.5,(sqrt(b*b+aa*inside)+b)/aa);
      let radial=off-dt*v;
      if(dot(radial,radial)>1.e-8){
       q-=dt*way;
       normal=normalize(vec3f(radial.x,-dot(slope,radial),radial.y));
       ${!street?"":`if(axis!=1u&&hi.y-lo.y<.61&&cityFxPaint[196].x==102.){stemDistance=far-dt;}`}
      }
     }
    }else{
     let along=select(vec3f(0.),vec3f(1.),vec3u(0u,1u,2u)==vec3u(a));
     let b=(a+1u)%3u;let d=(a+2u)%3u;
     var bend=vec3f(0.);bend[b]=(f32(bough&15u)-8.)*.0125;bend[d]=(f32((bough>>4u)&15u)-8.)*.0125;
     let rim=vec3f(.0125,.025,.0125);
     let lean=clamp(bend,min(lo-hi+rim,vec3f(0.)),max(hi-lo-rim,vec3f(0.)));
     let t=clamp((q[a]-lo[a])/(hi[a]-lo[a]),0.,1.);
     let wide=max(hi-lo-abs(lean),vec3f(.0125));
     let off=(q-(lo+hi)*.5-lean*(t-.5))/wide*2.*(1.-along);
     let cap=select(0.,select(-.52,.52,high),a==axis);
     normal=normalize(off+along*(cap-dot(lean/max(.0125,hi[a]-lo[a]),off)));
    }
   }`}
   ${!street?"":`if(stemDistance>0.){
    // On the round sides of a palm the ray has already been
    // projected onto the wood. Differentiate that contact in its
    // tangent plane. Adjacent bark spans no longer change the
    // grain filter by sharing (or not sharing) a depth sample.
    let incidence=way/min(-.125,dot(way,normal));
    qu=(wx-incidence*dot(wx,normal))*stemDistance;
    qv=(wy-incidence*dot(wy,normal))*stemDistance;
   }else{
    // Its own neighbours in the picture say how it runs.
    let x=vec2i(1,0);let y=vec2i(0,1);
    var dx=0.;var dy=0.;
    if(textureLoad(cityKeys,px+x,0).x==mark){dx=keptRange(px+x)-far;}else if(textureLoad(cityKeys,px-x,0).x==mark){dx=far-keptRange(px-x);}
    if(textureLoad(cityKeys,px+y,0).x==mark){dy=keptRange(px+y)-far;}else if(textureLoad(cityKeys,px-y,0).x==mark){dy=far-keptRange(px-y);}
    qu=wx*(far+dx)+way*dx;qv=wy*(far+dy)+way*dy;
   }`}
  }
  // What the tag of a span says is read by the side of it one sees.
  key=(m0<<2u)|axis|select(0u,512u,high);
  ${!sun?"":`// The short returns on the Deco bows stand in for a continuous
  // skin. Test the sun at the lip of that same strip so the riser
  // cannot cast a vertical shadow on its own finish.
  if(axis==2u&&id==0u&&q.x>35.31&&q.x<37.73&&cityFxPaint[196].x==102.&&
     (m0==55u||m0==54u||promenadeRender(q,m0))){
   let face=oceanProfile(q,normal);
   if(face.x>.001){normal=face;q.x=hi.x;}
  }`}
  ${!street?"":`bay=stoneSpan(axis,entry.xyz,m0);
  m=barMetal(q,m0,entry);marks=stoneWear(key,entry.w,id);`}
 }`}
 let p=pose*q+shift;let n=pose*normal;
 ${!street?"":`var lighting=p;
 if(id>0u){
  let prev=(cityFxFrames[8192u+id]*vec4f(q,1.)).xyz;
  let drift=prev-p;
  if(dot(drift,drift)<19.36){lighting=prev;}
 }`}
 var light=vec3f(0.);
 ${sun?`let out=normalize(n);
 light=vec3f(0.,1.,powderAt(p));
 if(dot(out,cityFxSun.xyz)>-.1){light.x=diskLight(p,out)*airborneShade(p);}
 let receiver=select((p.y<.159),(abs(p.y-43.35)<.006),streetGap_camera.at.y>40.);
 if(receiver&&out.y>.8){light.y=pavementLight(p);}
 // An ordinary sample returns 0 or 1 below. A machine's code takes
 // precedence over its material, just as in the old street pass.
 if(!fitted&&id>0u&&(entry.w&128u)==0u){
  let drive=cityFxVelocity[id*2u].w;
  if(u32(drive)>0u){return vec4f(light,-drive);}
 }
 if(select(entry.w&127u,m,fitted)>=64u){return vec4f(light,2.);}`:look?`var out=normalize(n);
 ${look.light}
 light=aerial(light,p);`:early?`if(code>0u){
  light=crawlerSurface(p,q,n,lighting,m,id,code,axis,bay,qu,qv,ground);
 }else{
  light=towerSurface(p,q,n,m,axis,bay,ground);
 }`:`light=streetSurface(p,q,n,m,axis,marks,bay,lighting,pose*qu,pose*qv,qu,qv,ground,fitted&&skin.profile,district);`}
 // Being made of triangles doesn't imply motion. Let the film
 // keep coverage of a fixed lamp, arch or sign just as it does the
 // wall supporting it. Fresh break surfaces, moving skins and wet
 // ground continue to supply a live sample.
 let anchoredSkin=fitted&&!skin.fresh&&(cityFxPaint[196].x==2.||cityFxPaint[196].x==102.)&&!zombieNight();
 return vec4f(light,select(${look?"fixedWallCoverage()":"0."},1.${street?"+streetWater":""},(fitted&&!anchoredSkin)||p.y<.24||id>0u));
}
`;
}

// The first look of the standing city, by what a face is made of. One program
// with all of it in hand had no room for that in the registers of a phone and
// kept it in memory, and from the spring of a poster on it was longer than an
// Adreno of the 600s takes: the street was not there at all. So each kind has
// a program that holds its own paint alone. 'past' says which numbers it
// passes over (faceKind in coverage.js), before the face is worked out, and
// 'light' is what its kind looks like. Boughs, cloth and iron are of the first
// kind alone: that is 'bent', and so is the headset's draw, which holds all
// kinds. What is 'cast' is always a fitted piece. Lamps and print in one
// program took the GPU from an Adreno 650 at every visit.
const none="return vec4f(0.,0.,0.,-1.);";
const plain="let solar=sunlit(p,out);let gain=plainLight(out,solar);";
const span="let span=2.*tan(camera.fov*.5)*far/eyePixels().y;";
const printed="(stock==57u&&(waySheet(wear)||lyricPaper(q,axis)))";
const paved=`let pad=stock==22u&&((wear>>8u)&7u)==7u;
 let strip=!pad&&(stock==22u||stock==23u)&&outerStrip(q);
 let coast=cityFxPaint[196].x==102.;
 let terrazzo=coast&&hotelTerrazzo(stock,(wear>>8u)&7u);
 let coastalRoad=coast&&axis==1u&&stock==4u&&abs(q.y)<.0007;
 let paved=ground&&!terrazzo&&(coastalRoad||strip||(stock==4u&&avenueFace(q,axis))||
    ((stock==20u||stock==21u||pad)&&q.y>=.0&&q.y<=.161&&(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.)));`;
const firstLook={
 stone:{past:"kind!=0u&&kind!=2u&&kind!=5u",bent:true,light:`${paved}
 if(paved||${printed}){${none}}
 let tag=clothTag(entry.w);
 let resort=coast&&fitted&&resortWeave(wear);
 let canvas=coast&&(tag!=0u||resort);
 let finish=(wear>>8u)&7u;
 let plaster=coast&&promenadeRender(q,stock)&&(finish<5u||stripPiece(q,wear));
 var lens=0u;
 if(coast&&(stock==18u||stock==52u||stock==50u)&&finish<5u){lens=hotelGlass(q,stock);}
 if(coast&&fitted&&(finish==5u||finish==6u)&&(stock==18u||stock==52u||stock==53u)&&(wear&4096u)==0u){
  light=signalColour(stock,wear,q.y)*max(.054,pow(max(.01,-dot(out,ray)),.39))+vec3f(.004,.006,.007);
 }else if(lens!=0u){
  // Fitted lettering ordinarily skips stockPaint. The glass is the
  // light source, so it needs neither a sky lookup nor a sun test.
  let circuit=wear|(id<<13u)|select(0u,2048u,id>0u);
  if(hotelPowered(p,circuit)){
   let pitch=2.*tan(camera.fov*.5)*far/max(1.,eyePixels().y);
   light=hotelGlow(lens,out,pitch,nightfall(),q.z);
  }else{light=cityFxPaint[stock].rgb*.033;}
 }else{
 var cloth=vec4f(0.);
 if(resort){
  let swatch=wear&7u;
  if(swatch==7u){cloth=vec4f(.67,.485,.274,0.);}
  else if(swatch>=5u){
   let pitch=2.*tan(camera.fov*.5)*far/max(1.,eyePixels().y);
   cloth=stripedCloth(q,stock,cityFxPaint[stock].rgb,swatch,pitch,0.,0.);
  }else{cloth=vec4f(saltWash(parasolDye(stock),swatch)*.974,0.);}
 }else if(canvas&&tag>2u&&tag!=29u){
  cloth=vec4f(saltCanvas(stock,cityFxPaint[stock].rgb,0.,0.),0.);
 }else if(canvas){
  let pitch=2.*tan(camera.fov*.5)*far/max(1.,eyePixels().y);
  let uv=tileCoord(q,axis);
  cloth=linenDye(q,stock,cityFxPaint[stock].rgb,pitch,cloudN(uv*1.7),grainAt(uv,137.,pitch));
  if(id==0u&&axis==select(1u,0u,tag==29u)){out=linenFace(select(tag,3u,tag==29u),out,cloth.w);}
 }else if(coast&&id==0u&&!fitted&&(stock==55u||plaster||stock==54u)){
  out=oceanProfile(q,out);
 }
 ${plain}
 if(canvas){light=cloth.rgb*gain;}
 else if(coast&&fitted&&(wear&0x80017f8u)==0x8000650u){light=gardenPaint(wear)*gain;}
 else if(fitted||plaster||(coast&&stock==55u)){
  light=cityFxPaint[stock].rgb*gain;
  if(!fitted&&p.y<.3){light*=.73;}
 }else{light=stockPaint(p,q,key,entry,id,gain);}
 if(coast&&!canvas){
  // Use the same pigment and broad lime wash during the first look.
  // Finer mineral grain only resolves once the street is ready.
  if(terrazzo){
   if(sailFloor(q,axis,stock)&&(!fitted||!skin.fresh)){
    let span=tan(camera.fov*.5)*far/max(1.,eyePixels().y);
    let foot=span*(vec2f(1.)+abs(way.xz)/max(.024,abs(way.y)));
    let tile=sailInlay(q.xz,foot,stock==28u,vec3f(.42,.357,.283),0.);
    light=tile.color*gain;
   }else{light=vec3f(.668,.609,.5)*gain;}
  }else if(stock==46u&&((wear>>8u)&7u)==5u){
   light=vec3f(.352,.126,.043)*gain;
  }else if(plaster&&finish==7u){
   light=stripEnamel(q.z,stock==41u)*gain;
  }else if(plaster){
   let uv=tileCoord(q,axis);
   let face=cloudN(uv*vec2f(2.37,3.51)+vec2f(7.1,-4.32))-.5;
   light*=promenadePigment(stock)*(1.+select(.176,.09,stock==41u)*face);
   if(fitted&&skin.profile&&stock!=41u&&axis!=1u&&q.x>35.19&&q.x<36.27&&q.y>3.524){
    let drop=fract((.7125-q.y)/3.6)*3.6;
    light*=1.-(.19+.12*face)*(1.-smoothstep(.004,.206,drop));
   }else if(stock==41u&&q.y<3.42&&out.y<-.5){
    light*=vec3f(1.26,1.03,.79);
   }
  }else if(stock==15u){
   let radius=2.*tan(camera.fov*.5)*far/max(1.,eyePixels().y);
   light=palmBarkCoast(q,radius)*gain;
  }else if(stock==55u){
   light*=oceanAlloy(oceanSash(q));
   if(q.x>34.95&&q.x<37.9&&q.y>.16&&q.y<3.47){
    let sky=ray.y-2.*out.y*dot(ray,out);
    light*=vec3f(1.195,.981,.71)*(.87+.62*smoothstep(-.2,.17,sky));
   }
  }else if((stock==44u||stock==16u)&&q.x>=68.99&&q.y<.151&&abs(q.z+10.)<156.01){
   let grain=cloudN(q.xz*1.73);
   let shore=q.x-92.-2.8*sin(q.z*.069)-1.63*sin(q.z*.121)+.56*(grain-.5);
   let damp=smoothstep(-5.24,-1.48,shore);
   let rim=1.-smoothstep(.039,.226,abs(shore+4.31));
   light*=vec3f(1.332,1.371,1.426)*(.927+.149*grain+.091*rim);
   light*=mix(vec3f(1.),vec3f(.524,.466,.422),damp);
  }
 }
 }`},
 tower:{past:"kind!=1u",light:`${plain}
 light=towerPaint(p,out,key,entry,gain);`},
 paving:{past:"kind!=2u",light:`${paved}
 if(!paved){${none}}
 ${plain}
 ${span}
 let slope=dot(way,normal);
 if(strip){
  // Fold two long passes of the roller into a broad wear field.
  // No extra scan, noise hash, derivative or texture fetch.
  let passes=abs(fract(q.xz*vec2f(.238,.371)+q.zx*vec2f(.126,-.092))-.5);
  let broad=passes.x+passes.y;
  let coat=laidStripe(q,axis,stock==23u,span/max(.02,abs(slope)),broad,broad-.5,0.);
  light=coat.rgb*gain*(1.-wetFilm()*(.164+.185*broad));
 }else{
  let incidence=way*(sign(slope)/max(.02,abs(slope)));
  let wx=(camera.right*pose)*span;let wy=(-camera.up*pose)*span;
  let du=tileCoord(wx-incidence*dot(wx,normal),axis);
  let dv=tileCoord(wy-incidence*dot(wy,normal),axis);
  light=firstPaving(q,axis,stock,du,dv,gain,fitted&&skin.profile,id==0u&&out.y>.93)*loadedTread(p);
 }`,tools:`
// Phones keep the first look. Read the road at its original material
// position so a lifted section keeps its paint and a crater stays bare.
fn firstPaving(q:vec3f,axis:u32,m:u32,du:vec2f,dv:vec2f,gain:vec3f,ramp:bool,level:bool)->vec3f{
 let uv=tileCoord(q,axis);
 let foot=max(vec2f(.001),.53*(abs(du)+abs(dv)));
 let px=max(foot.x,foot.y)*1.67;
 let coast=cityFxPaint[196].x==102.;
 let road=m==4u;
 let layer=select(2,0,road);
 let scale=select(1./4.962,1./2.44,road);
 let sampleUV=uv*scale+vec2f(.047,.321);
 var grit:f32;
 if(coast){
  // Opposing slopes in the same relief scan cancel the mean, in
  // linear and sRGB. Spend the saved lookup on the live reflection.
  // On the road, a long grazing footprint erases the small stones
  // well before the cracks. Keep the relief within half a mip of it.
  let footprint=scale*select(1.,.737,road);
  let relief=textureSampleGrad(reliefMap,repeatSampler,sampleUV,layer,du*footprint,dv*footprint).rg;
  grit=clamp((relief.x-relief.y)*select(1.74,3.12,road)*inverseSqrt(max(.28,relief.x+relief.y)),-.47,.47);
 }else{
  let pore=textureSampleGrad(patinaMap,repeatSampler,sampleUV,layer,du*scale,dv*scale).g;
  let mean=textureSampleLevel(patinaMap,repeatSampler,vec2f(.5),layer,9.).g;
  grit=clamp((pore-mean)*3.6,-.47,.47);
 }
 // Every channel of the wear mask fades to zero by 81 mm.
 var marks=vec4f(0.);
 if(px<.081){marks=streetGrain(uv,px);}
 // The first look uses the same saw cuts. Spend the old four-hash
 // cloud and staggered stone course on the measured pour instead.
 if((m==20u||m==21u)&&cityFxPaint[196].x==2.&&q.z>= -64.&&
     abs(q.x)<=78.&&(q.z<=64.||q.z>=71.||abs(q.x)>72.)&&q.y>=-.0002&&q.y<=.1505){
  if((axis!=1u&&m==21u)||(axis==1u&&q.y<.1495&&!ramp)||q.y<.0005){
   return cityFxPaint[m].rgb*(.799+.231*grit)*gain;
  }
  let along=select(vec2f(foot.x),foot,axis==1u);
  let cut=walkPour(q,along,m==20u,true,grit);
  let verge=1.-smoothstep(.021,1.15,abs(cut.w));
  let wear=.692+.266*(cut.y-.5)+.361*grit;
  let soak=.268*marks.r+.216*cut.z+verge*(.043+.174*verge+.106*grit);
  var color=cityFxPaint[m].rgb*(wear*(.346+.654*cut.x)*(1.-soak));
  if(axis==1u){color=leafFall(color,marks,verge);}
  else if(m==20u){color*=.61+.52*clamp(q.y*6.667+.19*grit,0.,1.);}
  return color*gain*(1.-wetFilm()*(.18+.116*cut.z));
 }
 let broad=cloudN(atlanticSurvey(uv,coast&&road));
 // Exposed high spots interrupt the thin film. Keep their relief
 // separate from the broad basin visible in the reflected building.
 let g=select(.702*(broad-.5)+.298*grit,.292*(broad-.5)-.708*grit,coast&&road);
 let rain=wetFilm();
 if(road){
  var plan:StreetCourse;
  if(coast){
   plan=atlanticCourse(q.xz+vec2f(.017,.031)*grit,g,broad,grit,px,foot);
  }else{plan=boulevard(q.xz+vec2f(.017,.031)*grit,foot,g,broad);}
  let tread=plan.markings.z;
  let gutter=1.-smoothstep(.02,.79,plan.markings.w);
  var repair=vec2f(0.);
  if(!coast){repair=roadRepair(q.xz,foot,g,grit);}
  let age=smoothstep(.222,.776,.38*broad+.62*plan.aggregate+.122*g);
  var color=mix(select(vec3f(.082,.086,.09),vec3f(.149,.139,.128),coast),
                select(vec3f(.175,.174,.17),vec3f(.256,.238,.217),coast),age);
  let sediment=curbSediment(plan.markings.w,gutter,g,grit,px);
  color*=max(.4,1.+.616*grit+.14*g)*(.762+.238*tread)*(1.-.342*repair.x-sediment);
  let split=max(marks.r,repair.y);
  var paint=0.;
  if(coast||avenueFace(q,axis)){
   if(max(plan.markings.x,plan.markings.y)>0.){
    let scatter=.263*g+.649*grit-.851*marks.g*(.67+.33*tread)-.24*repair.x;
    let ink=avenuePaint(plan,broad,scatter,split,px);
    paint=ink.a;
    color=mix(color,ink.rgb,paint);
   }
   if(!coast){color=avenueIron(color,q.xz,foot,grit);}
  }
  color*=1.-.522*split-.21*marks.g;
  color=leafFall(color,marks,gutter);
  if(coast){
   let height=atlanticRain(plan.markings,gutter,broad,g,grit)+.127*rain+.154*nightfall()-.132*max(.0,grit)-.061*marks.g;
   let wet=smoothstep(.493,.761,height);
   color*=mix(vec3f(.948,.969,.989),vec3f(1.055),paint)*(1.-.34*wet);
   let lit=color*gain*(1.-rain*(.164+.185*broad+.079*gutter));
   if(!level){return lit;}
   let film=smoothstep(.615,.799,height)*(1.-marks.b*gutter);
   return atlanticQuickFilm(lit,q,film,grit);
  }
  return color*gain*(1.-rain*(.164+.185*broad+.079*gutter));
 }
 // Broom-finished slabs, dressed kerb blocks and truncated tactile dots.
 let slab=m==21u;
 let joint=course(uv,select(1.38,1.525,slab),select(.735,1.525,slab),select(1.,0.,slab),select(.0035,.0074,slab),px);
 let verge=streetVerge(q.xz);
 let recess=1.-smoothstep(.004,.063+.19*px,joint.z+.024*grit);
 var color=cityFxPaint[m].rgb*(.758+.18*(joint.y-.5)+.197*g+.371*grit);
 let splash=.025+.182*verge+.179*g+.116*grit+.101*recess;
 color*=(.5+.5*joint.x)*(1.-.174*recess-splash*verge-.268*marks.r);
 if(m==22u){
  let ij=fract(q.xz/.061)-.5;
  let dome=(1.-smoothstep(.14,.24,length(ij)))*(1.-smoothstep(.009,.042,px));
  color=vec3f(.537,.437,.319)*(.93+.131*grit+ij.y*1.68*dome);
 }
 if(axis==1u&&q.y>.001){color=leafFall(color,marks,verge);}
 if(coast&&slab&&q.x>=35.1&&q.x<=38.001&&abs(q.z+10.)<=156.001&&q.y>=-.0001&&q.y<.151){
  if(axis==1u&&q.y>.001){
   let damp=smoothstep(.351,.693,broad+.18*recess+.126*g+.17*verge)*(.49+.51*smoothstep(35.2,37.15,q.x+.35*g));
   color*=vec3f(.996,.694,.604)*(1.-.302*damp);
   if(q.x>37.64){color=atlanticKerb(color,q,axis,foot,g,grit,marks.g);}
   if(level){return atlanticQuickFilm(color*gain*(1.-rain*(.18+.116*recess)),q,.87*damp,grit);}
  }else if(axis==0u&&q.x>37.999){color=atlanticKerb(color,q,axis,foot,g,grit,marks.g);}
 }
 return color*gain*(1.-rain*(.18+.116*recess));
}
`},
 // One look at the sun and one air for both: with two, a Pixel 10 of
 // September 2026 was half a minute at this program and then refused it.
 coach:{past:"kind!=3u",light:`let view=-normalize(ray);
 ${span}
 var coat=quickEnamel(q,out,view,stock,select(stoneWear(key,entry.w,id),wear,fitted),span);
 // On an unbroken pressing the actual die carries the highlight.
 if(fitted){coat.normal=panelFinish(coat.normal,out,wear,m);}
 out=coat.normal;
 ${plain}
 light=quickClearcoat(p,view,coat,gain,solar,select(0u,stock,bodyPanel(wear)));`},
 fitting:{past:"kind!=4u",cast:true,light:`${plain}
 ${span}
 light=quickClearcoat(p,-normalize(ray),fixtureCoat(q,out,m,wear,span,nightfall()),gain,solar,0u);`},
 // The quick material path keeps the same plate and lettering.
 print:{past:"kind!=5u",light:`if(!${printed}){${none}}
 ${plain}
 ${span}
 if(waySheet(wear)){light=wayColour(q,axis,wear,span/max(.12,abs(way[axis])))*gain;}
 else{light=lyricInk(q,span/max(.12,abs(way.x)))*gain;}`}
};
// The draw of one kind: the whole glass, past every pixel of another.
export const firstDraw=(paint,look=firstLook[paint])=>facade(paint,look)+`
struct VertexOutput{@builtin(position) to:vec4f}
struct Painted{@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{return VertexOutput(fullscreen(v.vertexIndex));}
fn fragment(c:VertexOutput)->Painted{
 let px=vec2i(c.to.xy);
 let mark=textureLoad(cityKeys,px,0).x;let kind=(mark>>25u)&7u;
 // A discarded pixel runs on as a helper, on an Adreno through all that
 // follows. So it returns as well, and what is not of this kind costs one test.
 if(!ofCity(mark)||${look.past}){discard;return Painted();}
 let color=${paint}Face(px,mark,pixelRay(vec2f(px)+.5));
 if(color.a<0.){discard;}
 return Painted(color,textureLoad(cityKeyDepth,px,0));
}
`;
