import {firstDraw} from './facade.js';
// A single opaque city draw for headsets under load. The normal visibility
// buffer still supplies each eye's exact silhouette, moving face and depth.
// Write its current colour directly. This needs neither a pixel from the
// previous pose nor the six separate material passes of the flat view.
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const vertexCount=3;
export const pipeline={topology:'triangle-list'};
export const shader=firstDraw('headset',{
 past:'false',bent:true,
 tools:`
fn vrLiveLight(p:vec3f,n:vec3f)->f32{
 if(dot(cityFxSun.xyz,n)<=0.){return 0.;}
 // The near and far maps include the standing and the released spans.
 // Use their filtered comparisons once per map, even on moving debris.
 let offset=n*.025+cityFxSun.xyz*.032;
 let a=project(p+offset*(3072./f32(textureDimensions(cityFxDepth).x)),cityFxDepth_camera);
 if(max(abs(a.x-.5),abs(a.y-.5))<.493&&a.z>.001&&a.z<.999){
  let b=project(p+offset*(3072./f32(textureDimensions(stirDepth).x)),stirDepth_camera);
  return min(textureSampleCompareLevel(cityFxDepth,shadowSampler,a.xy,a.z),
         textureSampleCompareLevel(stirDepth,shadowSampler,b.xy,b.z));
 }
 let d=project(p+offset*(11520./f32(textureDimensions(districtDepth).x)),districtDepth_camera);
 if(max(abs(d.x-.5),abs(d.y-.5))>=.498||d.z<.001||d.z>.999){return .73;}
 let e=project(p+offset*(11520./f32(textureDimensions(districtStir).x)),districtStir_camera);
 return min(textureSampleCompareLevel(districtDepth,shadowSampler,d.xy,d.z),
          textureSampleCompareLevel(districtStir,shadowSampler,e.xy,e.z));
}
`,
 light:`
 let kind=(mark>>25u)&7u;
 let solar=vrLiveLight(p,out);
 let gain=plainLight(out,solar);
 let span=max(.0001,2.*tan(camera.fov*.5)*far/eyePixels().y);
 if(kind==1u){
  light=towerPaint(p,out,key,entry,gain);
 }else if(stock==57u&&waySheet(wear)){
  light=wayColour(q,axis,wear,span/max(.12,abs(way[axis])))*gain;
 }else if(stock==57u&&lyricPaper(q,axis)){
  light=lyricInk(q,span/max(.12,abs(way.x)))*gain;
 }else{
  if(fitted){light=cityFxPaint[stock].rgb*gain;}
  else{light=stockPaint(p,q,key,entry,id,gain);}
  if(stock==18u&&id==0u&&!fitted&&((wear>>8u)&7u)==3u){
   // Keep powered lanterns legible from the promenade. The housing stays
   // in shadow and the lens goes dark as soon as the lamp breaks free.
   light+=mix(vec3f(2.76,.922,.129),vec3f(4.46,1.89,.395),nightfall());
  }else if(ground){
   // One measured surface grain plus a filtered expansion joint. Sampling
   // in body space makes the material follow a released slab.
   let uv=tileCoord(q,axis);
   let road=stock==4u;
   let scale=select(.202,.41,road);
   let layer=select(2,0,road);
   let pixel=max(.0001,span/max(.15,abs(dot(way,normal))));
   let g=textureSampleLevel(patinaMap,repeatSampler,uv*scale+vec2f(.047,.321),layer,
       max(0.,log2(pixel*scale*f32(textureDimensions(patinaMap).x)))).g;
   let grit=clamp((g-.5)*2.38,-.42,.49);
   let coast=cityFxPaint[196].x==102.;
   if(road&&(avenueFace(q,axis)||(coast&&axis==1u&&abs(q.y)<.0007))){
    // Read the original lane layout in the moving slab's coordinates.
    // The same grain breaks up the paint and the asphalt in both eyes.
    let foot=vec2f(.52*pixel);
    let st=q.xz+vec2f(.017,.031)*grit;
    let grain=clamp(.5+grit,0.,1.);
    var plan:StreetCourse;
    if(coast){plan=atlanticCourse(st,grit,grain,grit,pixel,foot);}
    else{plan=boulevard(st,foot,grit,grain);}
    let lane=plan.markings;
    let chip=avenuePaint(plan,grain,grit*.74,0.,pixel);
    let pavement=select(vec3f(.126,.129,.133),vec3f(.204,.191,.173),coast);
    let aggregate=pavement*(.725+.49*plan.aggregate+.65*grit)*(.762+.238*lane.z);
    light=mix(aggregate,chip.rgb,chip.a)*gain*(1.-.25*wetFilm());
   }else{
    let joint=abs(fract(uv/1.525+.5)-.5)*1.525;
    let edge=min(joint.x,joint.y);
    let seam=select(0.,(1.-smoothstep(.003,.013+pixel,edge))*min(1.,.018/pixel),stock==21u);
    let damp=select(0.,1.-smoothstep(.026,.31,edge),stock==21u);
    let pour=select(vec3f(1.),vec3f(1.72,1.59,1.54),stock==20u||stock==21u);
    light*=pour*(1.+grit)*(1.-.55*seam-.13*damp);
   }
  }else if(stock==32u||stock==15u){
   // Coat of the Red Span and the palm trunks on the quay. Stay in
   // the original material frame all the way through a collapse.
   let steel=stock==32u;
   let scale=select(.4,1.68,steel);
   let g=textureSampleLevel(patinaMap,repeatSampler,tileCoord(q,axis)*scale,
    select(5,3,steel),max(0.,log2(span*scale*f32(textureDimensions(patinaMap).x)))).g;
   light*=clamp(1.+(g-.5)*select(1.8,.92,steel),.61,1.53);
   if(steel){light=light*vec3f(1.22,1.15,1.01)+vec3f(.012,.011,.008)*gain;}
  }else if(kind==3u||kind==4u||stock==7u||stock==25u||stock==26u){
   let shine=max(.0,dot(reflect(normalize(ray),out),cityFxSun.xyz));
   let sparkle=shine*shine;let lobe=sparkle*sparkle*sparkle*sparkle;
   light+=vec3f(.34,.31,.26)*solar*lobe*lobe*lobe*(1.-nightfall());
  }
 }`
});
