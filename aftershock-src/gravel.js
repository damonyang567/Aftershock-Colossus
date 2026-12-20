import {granules} from './stage.js';
import {coastalShift} from './solid/limits.js';
import {clasts} from './shapes.js';
import {pebbleSize,pebbleSlots} from './solid/orders.js';
export const buffers={cityFxGranules:granules,cityFxClasts:clasts};
export const shader=`
var<storage,read> cityFxGranules:array<u32>;
var<storage,read> cityFxClasts:array<vec4f>;
// A grain and the place of its body. One material lookup selects both the
// shape and its true contact plane. A full turn in the packed angle must
// also loop in pitch.
struct Grain{at:vec3f,basis:mat3x3f,row:u32,four:u32,kind:u32,lift:f32,scale:f32,seed:f32,tone:vec3f,sleep:bool,live:bool}
fn grainOf(i:u32)->Grain{
 let a=cityFxGranules[i*3u];let b=cityFxGranules[i*3u+1u];let c=cityFxGranules[i*3u+2u];
 let origin=select(45056.,${(176-coastalShift)*256}.,cityFxPaint[196].x==4.);
 let size=f32(c&65535u)/16384.;let m=(b>>16u)&63u;
 let sleep=(c>>31u)!=0u;let idx=(c>>17u)&select(16383u,8191u,cityFxPaint[196].x==102.);
 let style=cityFxClasts[m];let kind=u32(style.x);
 let seed=fract(f32(idx)*.6180339887);
 let yaw=f32(b>>24u)*.0245436926+6.2831853*seed;
 let cy=cos(yaw);let sy=sin(yaw);
 let co=select(cy*cy-sy*sy,1.,sleep);let si=select(2.*sy*cy,0.,sleep);
 let axis=vec3f(cy,0.,-sy);let up=vec3f(sy*si,co,cy*si);
 var g:Grain;
 g.at=(vec3f(f32(a&65535u),f32(b&65535u),f32(a>>16u))-vec3f(32768.,4096.,origin))/256.;
 if(cityFxPaint[196].x==102.){
  g.at.x=f32(((a&65535u)<<2u)|((b>>22u)&1u)|((c>>15u)&2u))/256.-512.;
  g.at.z=f32(((a>>16u)<<2u)|((b>>23u)&1u)|((c>>29u)&2u))/256.-512.;
 }
 g.basis=mat3x3f(axis,up,cross(axis,up));
 let shape=64u*kind+(idx&63u);g.row=64u+shape*29u;g.four=${64+pebbleSlots.length/2*pebbleSize}u+shape*5u;g.kind=kind;g.lift=style.y*size;g.scale=min(style.z,size*style.w);
 g.seed=seed;g.tone=cityFxPaint[m].rgb;g.sleep=sleep;g.live=(c&65535u)!=0u;
 return g;
}
fn grainPoint(g:Grain,q:vec4f)->vec3f{return g.at+g.basis*(q.xyz*g.scale-vec3f(0.,g.lift,0.));}
// Corner 'c' of face 'j' of a grain. From 28 on it is drawn as four faces.
fn grainRow(g:Grain,j:u32,c:u32)->vec4f{
 return cityFxClasts[select(g.row+min(j+c,28u),g.four+((j+c)&3u),j>=28u)];
}
// How far a corner of a grain stands out: dust lies in the hollows.
fn grainCrest(g:Grain,q:vec4f)->f32{
 // The two fans of a shard meet at its honed rim.
 if(g.kind==5u){return select(0.,1.,dot(q.xz,q.xz)>.001);}
 let shoulder=select(select(.303,.11,g.kind==3u||g.kind==4u||g.kind==8u),.053,g.kind>=6u&&g.kind<=7u);
 return select(1.,smoothstep(-.014,shoulder,q.y),g.sleep);
}
// One pixel of a grain, see looseView.js.
fn grainLook(face:u32,l:Lens)->Loose{
 let g=grainOf(face>>5u);let j=face&31u;
 let qa=grainRow(g,j,0u);let qb=grainRow(g,j,1u);let qc=grainRow(g,j,2u);
 let h=hitFace(l,grainPoint(g,qa),grainPoint(g,qb),grainPoint(g,qc));
 let at=h.at;let dx=h.dx;let dy=h.dy;
 // The provoking corner fixes a unique axis and shade for each facet.
 let plane=u32(qa.w)>>2u;let shade=qa.w-f32(plane<<2u);
 let paint=select(g.tone*shade,vec3f(.43,.388,.336),shade>2.)*(.761+.489*fract(g.seed*11.71));
 let corners=vec3f(grainCrest(g,qa),grainCrest(g,qb),grainCrest(g,qc));
 let crest=dot(corners,h.w);
 let v=normalize(camera.at-at);
 var n=select(h.n,-h.n,dot(h.n,v)<0.);
 let kind=g.kind;
 let green=kind==6u;let metal=kind==4u;let timber=kind==3u;let glass=kind==5u;
 let body=mat3x3f(qa.xyz,qb.xyz,qc.xyz)*g.scale;
 let pt=body*h.w;let px=body*h.wx;let py=body*h.wy;
 let shift=vec2f(g.seed,fract(g.seed*164.73))*17.;
 let uv=select(select(pt.zy,pt.xy,plane==1u),pt.xz,plane==2u)+shift;
 let ux=select(select(px.zy,px.xy,plane==1u),px.xz,plane==2u);
 let uy=select(select(py.zy,py.xy,plane==1u),py.xz,plane==2u);
 let layer=select(select(select(1,6,kind==1u),4,metal),5,timber);
 // Long fibres in worn wood, torn pores in rubble, smooth glass.
 let stretch=select(vec2f(1.57),vec2f(.54,2.83),timber);
 let sheet=textureSampleGrad(patinaMap,repeatSampler,uv*stretch,layer,ux*stretch,uy*stretch).rgb;
 let work=textureSampleGrad(reliefMap,repeatSampler,uv*stretch,layer,ux*stretch,uy*stretch).rgb;
 let encoded=textureLoad(reliefMap,vec2i(4,4),7,0).r<.35;
 let material=select(pow(max(sheet,vec3f(.00001)),vec3f(2.2)),sheet,encoded);
 let raw=select(work,sqrt(max(work,vec3f(.00001))),encoded);
 let width=max(length(dx),length(dy));
 let sharp=1.-smoothstep(.009,.065,width);let fine=1.-smoothstep(.0028,.023,width);
 let spread=select(1.16,.36,timber||metal);
 let fleck=cityFxHash(floor(uv*279.))-.5;
 let cloud=cloudN(uv*13.3);
 let dust=powderAt(at);
 let wear=(.17+.28*max(0.,n.y))*dust;
 var base=mix(paint,vec3f(.301,.264,.221)*(.71+.58*cloud),wear);
 if(!green&&!glass){
  let tex=raw.xy-.5;
  let tangent=vec3f(tex.x,tex.x*.55-tex.y*.71,tex.y);
  n=normalize(n+(tangent-n*dot(tangent,n))*sharp*spread);
  let grain=clamp(dot(material,vec3f(.74,1.71,.45)),.18,1.82);
  let binder=cityFxHash(floor(uv*98.3)+19.);
  let hair=abs(cloud-.464+.081*(binder-.5)+.039*fleck);
  let fracture=(1.-smoothstep(.006,.037,hair))*sharp;
  let dusting=(.858+.265*cloud+.48*fleck*fine);
  base*=mix(1.,grain,select(.42,.66,timber))*dusting*(1.-select(.37,.08,metal||timber)*fracture);
 }
 if(green){base=mix(paint,vec3f(.183,.151,.074),.14+dust*.64);}
 let rimWidth=clamp(.91*(abs(dot(corners,h.wx))+abs(dot(corners,h.wy))),.022,.37);
 return Loose(at,n,base,vec3f(crest,smoothstep(1.-rimWidth,1.-rimWidth*.13,crest),f32(kind)));
}
fn grainLight(k:Loose,sh:f32,field:vec4f,around:vec3f)->vec3f{
 let n=k.n;let crest=k.more.x;let glass=k.more.z==5.;
 let sun=vec3f(1.56,1.393,1.18)*sunlightPower()*max(0.,dot(n,cityFxSun.xyz))*sh;
 var color=k.base*(around*(.28+.72*crest)+sun*(.42+.58*crest)*mix(1.,.129,nightfall()));
 if(glass||k.more.z==4.){
  let v=normalize(camera.at-k.at);
  let mirrorDir=reflect(-v,n);let f=pow(1.-max(.0,dot(n,v)),4.);
  let spark=pow(max(0.,dot(mirrorDir,cityFxSun.xyz)),select(79.,217.,glass))*sh*(1.-nightfall());
  let sky=skyWash(mirrorDir);
  if(glass){
   let flash=vec3f(.448,.677,.704)*(.082+sh*.277)*mix(1.,.146,nightfall());
   color=.137*color+sky*(.135+.76*f)*vec3f(.77,1.,.973)+spark*vec3f(4.7,4.4,4.2);
   color+=k.more.y*(flash+sky*.312);
  }else{color+=sky*field.a*(.023+.23*f)+spark*vec3f(.632,.589,.536);}
 }
 return color;
}
`;
