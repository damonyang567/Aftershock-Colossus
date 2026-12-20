import {buffers as packet} from './outbreak/camera/rig.js';
export const buffers=packet;
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const detailRange=[1,1];
export const vertexCount=96;
export const instances='tableau_count';
import {textures as finishMaps} from './outbreak/camera/art.js';
export const textures=finishMaps;
export const pipeline={cullMode:'back'};
// Original Last Ride Out camera mesh, steel and leather response, enamel,
// shells, upgraded emitters and cloth. Native depth keeps the weapon in
// front without reserving another full-size display for each eye.
export const opticsWGSL=`
var<storage,read> cameraMesh:array<vec4u>;
var<storage,read> bwFrontForms:array<vec4f>;
var<storage,read> bwFrontPackets:array<vec4u>;
var<storage,read> bwFrontLight:array<vec4f>;
// Read a block of 48 original indices as a base and a shared pattern.
// Unsigned addition reverses the unsigned differences, including wraparound.
struct BwWeaponCorner {position:vec4f,normal:vec4f,paint:vec4f}
fn bwCameraVertex(offset:u32)->BwWeaponCorner{
 let book=cameraMesh[0];
 let step=offset/48u;
 let anchor=cameraMesh[2u+(step>>2u)][step&3u];
 let delta=cameraMesh[book.x+12u*(anchor>>18u)+(offset%48u)/4u][offset&3u];
 let vertexId=(anchor&262143u)+delta;
 let pair=cameraMesh[book.y+(vertexId>>1u)];
 let refPair=select(pair.xy,pair.zw,(vertexId&1u)!=0u);
 let position=cameraMesh[book.z+(refPair.x&262143u)];
 let normal=cameraMesh[book.w+((refPair.x>>18u)|((refPair.y&7u)<<14u))];
 let paint=cameraMesh[cameraMesh[1].x+(refPair.y>>3u)];
 return BwWeaponCorner(bitcast<vec4f>(position),bitcast<vec4f>(normal),bitcast<vec4f>(paint));
}
fn bwAxis(a:vec3f)->vec3f{return a/max(1.e-15,dot(a,a));}

// The original lens is independent of world FOV. Project its 12–2900 mm
// depth interval into the first 5–17 cm of camera space. The mapping is
// monotone; carry its reciprocal through interpolation to preserve every
// material coordinate, including the moving slide and scope glass.
fn obOpticWeight(p:vec3f)->f32{return 1./(168.+6.*max(0.,-p.z));}
fn obOpticWorld(p:vec3f)->vec3f{
 let lens=bwFrontLight[8];
 let scale=tan(.5*camera.fov)/max(.01,tan(.5*lens.x));
 let ratio=max(1.,camera.resolution.x)/max(1.,camera.resolution.y)/max(.1,lens.y);
 return camera.at+camera.right*p.x*scale*ratio+camera.up*p.y*scale-camera.forward*p.z;
}
fn bwGrain(p:vec2f)->f32{
 var q=fract(p.xyx*vec3f(.1031,.1030,.0973));q+=vec3f(dot(q,q.yzx+33.33));
 return fract((q.x+q.y)*q.z);
}
fn bwField(p:vec2f)->f32{
 let a=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(bwGrain(a),bwGrain(a+vec2f(1.,0.)),f.x),mix(bwGrain(a+vec2f(0.,1.)),bwGrain(a+1.),f.x),f.y);
}
// finish.js uses five enamel palettes, plus the plain uncoated layer.
fn bwGlowPalette(tier:f32)->vec3f{
 if(tier<.5){return vec3f(1.,.62,.344);}
 if(tier<1.5){return vec3f(.64,.235,1.19);}
 if(tier<2.5){return vec3f(.055,1.17,1.72);}
 if(tier<3.5){return vec3f(1.95,.14,.048);}
 if(tier<4.5){return vec3f(.39,1.63,.095);}
 return vec3f(2.1,1.32,.26);
}
`;
export const shader=`
${opticsWGSL}
struct VertexOutput {at:vec3f,bwModel:vec3f,bwPN:vec3f,bwTint:vec3f,bwSpec:vec3f,bwView:vec3f,weight:f32}

fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 if(!isMainCamera||camera.fov<=0.||f32(i)>=bwFrontLight[8].z){c.at=camera.at-camera.forward;return c;}
 let q=bwFrontPackets[i];
 let offset=q.x+select(0u,v.vertexIndex,v.vertexIndex<q.y);
 let sample=bwCameraVertex(offset);
 let p=sample.position;let n=sample.normal;let t=sample.paint;
 let f=q.z*4u;
 let a=bwFrontForms[f].xyz;let b=bwFrontForms[f+1u].xyz;let d=bwFrontForms[f+2u].xyz;
 c.bwModel=p.xyz;c.bwView=a*p.x+b*p.y+d*p.z+bwFrontForms[f+3u].xyz;
 c.bwPN=bwAxis(a)*n.x+bwAxis(b)*n.y+bwAxis(d)*n.z;
 c.bwTint=t.rgb;c.bwSpec=vec3f(p.w,n.w,f32(q.w));

 c.weight=obOpticWeight(c.bwView);
 c.bwView*=c.weight;c.bwModel*=c.weight;c.bwTint*=c.weight;c.bwPN*=c.weight;c.bwSpec*=c.weight;
 c.at=obOpticWorld(c.bwView);
 return c;
}
fn bwEnamel(st:vec2f,tier:f32)->vec4f{
 if(tier<=.5){return vec4f(0.);}
 var body=vec3f(.168,.035,.31);var rim=vec3f(.016,.31,.337);
 var q=st;
 if(tier>4.5){
   body=vec3f(.29,.031,.116);rim=vec3f(.85,.432,.064);
   q=vec2f(q.x+.55*q.y,q.y-.55*q.x)*.81;
 }else if(tier>3.5){
   body=vec3f(.009,.182,.082);rim=vec3f(.14,.51,.022);
   q=vec2f(q.x-.7*q.y,q.y+.26*q.x)*vec2f(.71,1.83);
 }else if(tier>2.5){
   body=vec3f(.31,.009,.026);rim=vec3f(.66,.083,.008);
   q=vec2f(q.x+.4*q.y,q.y-.6*q.x)*1.52;
 }else if(tier>1.5){
   body=vec3f(.016,.095,.32);rim=vec3f(.039,.51,.72);
   q=vec2f(q.x,q.y+.25*q.x)*vec2f(.58,1.68);
 }
 let band=bwField(q*.018+1.43*bwField(q*.009)+.085*bwField(q*.107));
 let enamel=mix(body*.105,body,smoothstep(.31,.47,band));
 return vec4f(mix(enamel,rim,smoothstep(.49,.59,band)),band);
}
// The Comet and the blade use the same coating and grain as other props.
// Their emitter lights the finished surface, before display transfer.
fn bwEmitterLight(rgb:vec3f,p:vec3f,normal:vec3f,local:vec3f,coat:vec3f,material:f32)->vec3f{
 let tint=bwFrontLight[12].xyz;
 let power=bwFrontLight[12].w;
 let emitter=bwFrontLight[13].xyz;
 let n=normalize(normal);
 if(material>3.5&&material<4.5){
  let edge=1.-max(0.,dot(n,normalize(-p)));
  let ripple=.5+.5*sin(local.y*.32+local.z*.16+power*9.);
  return tint*(.79+.38*ripple+.48*power)+.3*edge*edge+.65*step(.78,coat.r);
 }
 let r=emitter-p;
 let falloff=1./(1.+dot(r,r)*.0000625);
 let lambert=max(0.,dot(n,normalize(r)));
 return rgb+tint*power*falloff*(.092+.8*lambert)*(.18+rgb);
}

// The horizontal seam wraps. Clamp near the two poles at each selected mip.
fn bwSightSky(uv:vec2f,level:f32)->vec3f{
 if(textureDimensions(obOpticProbe).x<=1u){return vec3f(.125,.147,.18);}
 return textureSampleLevel(obOpticProbe,repeatSampler,vec2f(uv.x,1.-uv.y),level).rgb;
}
fn bwMetalSky(uv:vec2f,lod:f32)->vec3f{
 let base=floor(lod);
 let h=textureDimensions(obOpticProbe).y;
 let radius=.5/f32(max(1u,h>>u32(base)));
 let edge=.5/f32(max(1u,h>>u32(base+1.)));
 if(uv.y>=edge&&uv.y<=1.-edge){return bwSightSky(uv,lod);}
 let low=bwSightSky(vec2f(uv.x,clamp(uv.y,radius,1.-radius)),base);
 let high=bwSightSky(vec2f(uv.x,clamp(uv.y,edge,1.-edge)),base+1.);
 return mix(low,high,lod-base);
}
// Both cloth and leather retain their own camera archive colours. The
// player suit has separate textile dye, shared only by the other tools.
struct BwTableauInk {bwView:vec3f,bwModel:vec3f,bwPN:vec3f,bwTint:vec3f,bwSpec:vec3f}
fn bwForegroundPigment(c:BwTableauInk)->vec4f{
 let p=c.bwView;let coord=c.bwModel;let tintV=c.bwTint;let spec=c.bwSpec.xy;
 var n=normalize(c.bwPN);let v=normalize(-p);let kind=floor(spec.x+.5);
 let l=normalize(bwFrontLight[0].xyz);
 let horizon=bwFrontLight[1].xyz;let east=bwFrontLight[2].xyz;let energy=c.bwSpec.z>2.5;
 let burst=select(bwFrontLight[1].w,0.,energy);
 let cloth=select(0.,1.,kind==2.);let leather=select(0.,1.,kind==3.);let brass=select(0.,1.,kind==5.);
 let soft=max(cloth,leather);let steel=select(0.,1.,kind==1.);
 var q=vec2f(coord.z+.82*coord.x,coord.y-.47*coord.x+.22*coord.z);
 if(cloth>.5){q=vec2f(.8*coord.z-.56*coord.x-.27*coord.y,.82*coord.x+.57*coord.z);}

 let uv=q*vec2f(.00197,-.00197);
 let scuff=vec2f(q.x*.00044,q.x*.00106-q.y*.0036);
 let brush=q*vec2f(.00061,-.0054);
 var coarse=textureSample(obOpticCoarse,repeatSampler,uv*.62).xy-.5;
 var polish=textureSample(obOpticPolish,repeatSampler,uv*.87).r-.54;
 var pores=textureSample(obOpticPores,repeatSampler,uv*(1.6+soft*.27)).xy-.5;
 var drag=textureSample(obOpticPolish,repeatSampler,brush).r-.54;
 var stroke=textureSample(obOpticPolish,repeatSampler,scuff).r;
 if(textureDimensions(obOpticCoarse).x<=1u){coarse=vec2f(0.);}
 if(textureDimensions(obOpticPores).x<=1u){pores=vec2f(0.);}
 if(textureDimensions(obOpticPolish).x<=1u){polish=0.;drag=0.;stroke=.54;}
 let weave=vec2f(q.x+.37*q.y,q.y-.37*q.x)*4.7;
 let weaveSpan=length(fwidth(weave));
 let tier=bwFrontLight[0].w;
 let glaze=bwEnamel(q,tier);
 let ridge=1.-smoothstep(.004,.025+fwidthFine(glaze.w),abs(glaze.w-.487));
 let mottle=bwField(.021*q+.5*bwField(.05*q))-.5;
 let tooth=pores.x+pores.y;
 let scratch=smoothstep(.593,.65,stroke)*smoothstep(-.17,.22,mottle)*steel;
 let oil=clamp(.46+3.2*polish+.95*mottle+drag*1.5,0.,1.);
 let wear=spec.y*smoothstep(-.09,.22,polish+.32*mottle+.49*drag)*(1.-soft);
 var rough=clamp(.57-.254*steel+.21*soft-.36*brass+polish*1.24+.145*mottle+.5*drag-.17*wear+steel*(oil-.5)*.185,.14,.92);
 let delta=coarse*(1.23+soft*2.)+pores*(.54-.26*steel+soft*.56);
 let t=normalize(cross(n,select(vec3f(1.,0.,0.),vec3f(0.,1.,0.),abs(n.y)<.94)));let b=cross(n,t);
 let shadow=1.;
 n=normalize(n+delta.x*t+delta.y*b);
 let nl=max(dot(n,l),0.);let nv=max(dot(n,v),.001);
 let r=reflect(-v,n);let h=normalize(l+v);let nh=max(0.,dot(n,h));let vh=max(0.,dot(v,h));
 var base=tintV*(.73+.82*polish+(.12+.15*soft)*mottle+tooth*(.86+soft*.71)+.94*steel*drag);
 base*=mix(vec3f(1.),vec3f(.73,.87,1.05),steel*(1.-step(.5,bwFrontLight[0].w)));
 base=mix(base,vec3f(.23,.225,.204),wear*.41+scratch*.35);
 var seam=0.;
 if(tier>.5&&soft+brass<.5){
   base=mix(glaze.rgb,vec3f(.52,.26,.088),spec.y*.38)*(1.+tooth*.49);
   rough*=.76;seam=ridge;
 }
 let a=rough*rough;let k=(rough+1.)*(rough+1.)*.125;let f=nh*nh*(a*a-1.)+1.;
 let distribution=a*a/(3.14159*f*f);let visibility=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
 var f0=mix(vec3f(.031-soft*.012),vec3f(.043)+.92*base,steel);
 f0=mix(f0,vec3f(.86,.452,.115),brass);
 let fresnel=f0+(1.-f0)*pow(max(0.,1.-vh),5.);
 let sun=vec3f(1.,.749,.494);
 let direct=sun*(base*(1.-.65*brass-.18*steel)+fresnel*distribution*visibility*2.17)*nl*shadow*3.45;
 let ray=vec3f(dot(r,east),dot(r,horizon),dot(r,cross(east,horizon)));
 let lookup=vec2f(.5+atan2(ray.x,ray.z)*.159155,.5+asin(clamp(ray.y,-1.,1.))*.31831);
 var env=bwMetalSky(lookup,2.35+rough*6.88);
 let skylight=smoothstep(-.12-rough*.31,.25+rough*.55,ray.y);
 env=env*(.64+2.9*skylight)+vec3f(.095,.133,.19)*skylight;
 env+=sun*exp(-abs(ray.y-.11)*6.)*pow(max(0.,dot(r,l)),4.)*1.35;
 let skyFill=mix(vec3f(.093,.067,.048),vec3f(.72,.83,.97),smoothstep(-.64,.92,dot(n,horizon)));
 var indirect=base*skyFill*(1.-brass*.83);
 let fres=f0+(max(vec3f(1.-rough),f0)-f0)*pow(max(0.,1.-nv),5.);
 indirect+=env*fres*(1.-rough*.81)*(1.-soft*.61)*(.51+.49*shadow);
 let thread=sin(weave.x)*sin(weave.y)*(1.-smoothstep(1.5,4.,weaveSpan));
 if(soft>.5){
   indirect+=vec3f(.042,.037,.029)*pow(max(0.,1.-nv),3.)*(.32+tooth+.22*cloth);
   indirect*=1.+thread*.26+polish*2.6;
 }
 var light=(direct+indirect)*mix(vec3f(1.),vec3f(.22,.31,.49),nightfall())*(1.+steel*(.15*tooth+1.36*drag+1.06*polish)+soft*(.5*tooth+1.8*polish));
 let bounce=select(bwFrontLight[3].xyz,bwFrontLight[13].xyz,energy)-p;
 let tint=bwGlowPalette(tier);
 light+=seam*tint*(.72+burst);
 let reflected=tint*burst*min(3.,82000./(dot(bounce,bounce)+7200.))*(.022+base*1.85+pow(max(0.,dot(r,normalize(bounce))),11.))*(.11+max(0.,dot(n,normalize(bounce))));
 light=max(light+reflected,vec3f(0.));
 var rgb=light*(1.+.16*light)/(1.+light);
 // Last Ride Out's viewmodel has its own exposure. Here both the
 // ship's glossy film and the town's eye adaptation will be applied
 // afterwards. Compress the bright finish while keeping dark engraving,
 // lit inserts, muzzle light and the Vesper seams in their own range.
 let ink=dot(rgb,vec3f(.2126,.7152,.0722));
 let blueHour=smoothstep(.62,1.,nightfall());
 let gain=mix(.187+.339/(1.+34.*ink*ink),.46+.085/(1.+12.*ink),blueHour);
 let key=mix(vec3f(.904,.973,1.084),vec3f(1.),blueHour);
 // Transfer the directional reflection separately. The muzzle's
 // incidence and distance now brighten the barrel and the near hand
 // without changing the exposure of the entire gun on every shot.
 var highlight=vec3f(0.);
 if(burst>.001){
  let baseLight=max(vec3f(0.),light-reflected);
  highlight=max(vec3f(0.),rgb-baseLight*(1.+.16*baseLight)/(1.+baseLight));
 }
 rgb=mix(rgb*gain*key+.72*highlight,rgb,clamp(.77*seam,0.,1.));
 if(kind==4.){
   let inlay=select(tintV,mix(tintV,tint,.82),tier>.5);
   rgb=inlay*(1.42+.85*burst)+.13*burst;
 }
 if(energy){return vec4f(bwEmitterLight(rgb,p,c.bwPN,coord,tintV,spec.x),1.);}

 // The high-detail contact resolve identifies the donor's brass by
 // material, independently of the paint or the lighting on each side.
 return vec4f(rgb,select(1.,.875,spec.x>4.5&&bwFrontLight[15].w>1.5));
}
fn fragment(c:VertexOutput)->vec4f{
 let inv=1./max(1.e-8,c.weight);
 return bwForegroundPigment(BwTableauInk(c.bwView*inv,c.bwModel*inv,c.bwPN*inv,c.bwTint*inv,c.bwSpec*inv));
}
`;
