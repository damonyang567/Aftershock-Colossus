import {state as s} from './state.js';
import {frame} from './od/frame.js';

// One optical sheet in each opening. Preserve the opaque steelwork and the
// actual view through it. Draw premultiplied radiance with depth testing on.
export const local=true;
export const pointerEvents='none';
export const schema={count:'u32'};
export const instances='odGlazing_count';
export const vertexCount=4;
export const pipeline={topology:'triangle-strip',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
// The glass is cut as somebody first boards the ship, and stands on the
// GPU alone.
const lites=new Float32Array(0);
export const buffers={odLites:lites};
let sheets=0,made=null,making=null;
async function cut(){
 making=lites;
 const {panes}=await import('./od/panes.js');
 // This fresh array belongs to the renderer. It can detach on write.
 const all=panes(),words=all.length;
 gpu.writeBuffer(lites,0,words,all);
 sheets=words/16;made=lites;making=null;
}
spawn({odGlazing:{count:0},at:[1,0,32,0],size:[1560,650,1560]});
export function step(t,dt){
 const aboard=s.game===5;
 if(aboard&&made!==lites&&making!==lites)cut();
 const count=aboard&&made===lites&&frame[0]?sheets:0;
 if(t.odGlazing.count!==count)t.odGlazing.count=count;
}
export const shader=`
var<storage,read> odLites:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,film:vec4f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let j=v.vertexIndex%4u;
 let q=odLites[4u*i+j];
 var o:VertexOutput;
 o.at=q.xyz;
 o.uv=vec2f(f32(j&1u),f32(j>>1u));
 o.film=vec4f(q.w,fract(f32(i)*.618034),0.,0.);
 if(q.w==3.){
  // Use the two edges at this corner. On twisted wing panes the slopes
  // then interpolate continuously across the strip's internal diagonal.
  // All bridge panels rake outwards (abs(unit normal.y) > .18).
  let run=odLites[4u*i+(j^1u)].xyz-q.xyz;
  let rise=odLites[4u*i+(j^2u)].xyz-q.xyz;
  let paneNormal=cross(run,rise);
  o.film=vec4f(o.film.xy,paneNormal.xz/paneNormal.y);
 }
 if(q.w==0.&&q.z< -72.){
  let run=odLites[4u*i+1u].xyz-odLites[4u*i].xyz;
  o.film.z=length(run);
  o.film.w=select(.887,.722,abs(run.y)>.5);
 }
 if(q.w>=2097152.){
  let code=u32(q.w);
  let n=vec3f(vec3u(code,code>>7u,code>>14u)&vec3u(127u))-64.;
  o.film=vec4f(5.,n/63.);
 }
 if(q.w==4.&&odFrames[2].w>.5){o.at=camera.at-camera.forward;}
 return o;
}
// Reflect the nearest gallery on the window, the lift and the stair rails.
// The compartment is a curved cylinder with bands at the real landing
// heights. The reflection follows the ray across the room as the eye moves.
fn odGlassSalon(p:vec3f,r:vec3f,blur:f32)->vec3f{
 let center=vec2f(0.,-101.5);
 let axis=vec2f(.0454545,.0350877);
 let a=(p.xz-center)*axis;
 let b=r.xz*axis;
 let k=dot(a,b);
 let j=max(.000001,dot(b,b));
 let t=max(0.,(-k+sqrt(max(0.,k*k+j*(1.-dot(a,a)))))/j);
 let q=p+r*min(t,75.);
 let band=abs(q.y-41.19)-2.5;
 let side=smoothstep(10.2,17.4,abs(q.x));
 let beam=1.-smoothstep(.24,.36+blur,abs(band));
 let cove=1.-smoothstep(.018,.092+blur,abs(band+.34));
 let post=abs(fract(q.z*.218+q.x*.173+.5)-.5);
 let shadow=1.-smoothstep(.012,.04+blur*.14,post);
 let water=mix(vec3f(.015,.17,.22),vec3f(.024,.35,.55),smoothstep(34.,41.,q.y));
 let air=mix(water,vec3f(.28,.58,.98),smoothstep(42.,45.,q.y));
 let trunk=mix(vec3f(.1,.064,.037),vec3f(.96,.735,.42),smoothstep(.003,.035,post));
 var wall=mix(air,trunk,shadow*.82);
 wall=mix(wall,vec3f(.79,.596,.339),beam*side);
 wall+=vec3f(3.6,1.93,.56)*side*cove;
 let roof=mix(vec3f(.043,.216,.55),vec3f(.858,1.,1.1),smoothstep(.36,.8,r.y));
 let floorHit=p.xz+r.xz*((p.y-34.)/max(.02,-r.y));
 let line=abs(fract(floorHit*.41667+.5)-.5);
 let grout=1.-smoothstep(.002,.018+blur,min(line.x,line.y));
 let lattice=abs(fract((floorHit.xy+vec2f(floorHit.y,-floorHit.x))*.143+vec2f(.09,.7))-.5);
 let shade=1.-smoothstep(.013,.047+blur,min(lattice.x,lattice.y));
 let stone=vec3f(.893,.707,.51)*(1.-.42*shade-.22*grout);
 let room=mix(wall,roof,smoothstep(47.75,49.15,q.y));
 return mix(stone,room,smoothstep(33.7,34.22,q.y));
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;let v=normalize(camera.at-p);
 var face=cross(dpdx(p),dpdy(p));
 let width=max(vec2f(.00001),fwidth(c.uv));
 let kind=round(c.film.x);
 let dome=kind==2.;let bridge=kind==3.;let facade=kind==1.;
 // Avoid subtracting neighbouring world positions at the bow. The
 // bronze casino wall is planar and perpendicular to the ship's X axis.
 if(bridge){face=vec3f(c.film.z,1.,c.film.w);}
 if(kind==7.){face=vec3f(1.,0.,0.);}
 let flatN=face*inverseSqrt(max(1.e-18,dot(face,face)));
 let lift=kind==6.;let tube=kind==5.;
 let rail=kind==0.||kind==4.;
 if(odFrames[3].z>.5){
  let damage=odDamage(p);
  if(damage<0.){discard;}
  if(damage<.99){
   // A tempered pane crumbles into irregular cells round the punchout.
   // This follows the same damage records as the steel and the hit test.
   let a=abs(flatN);
   let plane=select(select(p.xy,p.yz,a.x>a.z),p.xz,a.y>max(a.x,a.z));
   let q=plane*vec2f(13.73,15.41);
   let foam=q+.15*sin(q.yx)+.1*sin(vec2f(q.x+q.y,q.x-q.y)*2.07);
   let scaled=vec2f(foam.x+.47*foam.y,foam.y-.31*foam.x);
   let cell=floor(scaled);
   let dice=fract(37.17*fract(dot(cell,vec2f(.793622,.41821)))+.12681*cell.y);
   let u=abs(fract(scaled)-.5);
   let diagonal=abs(fract(scaled.x+dice*.37+scaled.y)-.5);
   let fracture=max(max(u.x,u.y),diagonal);
   let frost=smoothstep(.402,.49,fracture);
   // Search only the narrow broken rim. The regular scene never runs
   // this loop. Earlier archived cuts still use the same tempered edge.
   var stress=.51;
   let recent=min(40u,u32(odFrames[3].z));
   for(var j=0u;j<recent;j++){
    let ev=odProjection(p,odFrames[4u+j],j);
    let d=p-ev.xyz;
    let d2=dot(d,d);
    if(d2<ev.w*1.18){
     stress=clamp((1.18-d2/max(.0001,ev.w))/.22,0.,1.);
     break;
    }
   }
   if(dice+.15<stress*.87){discard;}
   let split=frost*(.24+.72*stress);
   let web=fract(scaled.x+scaled.y*.36);
   let broken=step(.146,stress)*step(1.-.83*stress,dice+.25*web);
   if(split>.16||broken>.5){
    let core=mix(vec3f(.023,.111,.137),vec3f(.844,1.3,1.45),split);
    let opacity=.265+.34*split+.29*stress;
    return vec4f(core*(.31+.56*dice),opacity);
   }
  }
 }
 let trim=vec3f(odFrames[3].w,odFrames[46].xy);
 let sun=normalize(vec3f(.58,.77,-.36));
 if(tube){
  let normal=normalize(c.film.yzw);
  let incidence=dot(v,normal);
  let theta=abs(incidence);
  let outer=smoothstep(-.08,.23,incidence);
  let r=reflect(-v,normal);
  let world=odWorldDir(r,trim);
  let spec=max(0.,dot(world,sun));
  let shine=vec3f(1.,.91,.76)*(6.4*pow(spec,1350.)+.45*pow(spec,100.));
  // The reflected path length grows rapidly on the shoulders of the
  // acrylic. Keep the centre clear and pick up aquamarine at the edges.
  let graze=clamp(1.-theta,0.,1.);
  let edgeFilm=graze*graze;
  let f=.145+.19*graze+.43*edgeFilm*graze+.075*outer;
  let horizon=1.-smoothstep(.003,.051,abs(world.y-.017));
  let light=mix(vec3f(.004,.124,.217),vec3f(.178,.716,1.15),smoothstep(-.035,.056,world.y));
  // A long reflection of the bright sky wraps continuously through the
  // bend. The fainter second edge comes from the inside of the laminate.
  let shoulder=normal.y-.768+.088*world.x-.051*world.z-.075*v.y+.136*outer;
  let footprint=clamp(.00093*distance(p,camera.at),.002,.055);
  let ribbon=1.-smoothstep(.006+.01*outer,.032+footprint+.026*outer,abs(shoulder));
  let bevel=1.-smoothstep(.003,.014+footprint*.63,abs(shoulder-.069));
  let sheen=1.-smoothstep(.038,.214,abs(shoulder));
  let lower=1.-smoothstep(.006,.044+footprint,abs(normal.y+.83+.068*world.z));
  let opal=mix(vec3f(.19,.92,1.14),vec3f(.73,.68,1.28),smoothstep(-.4,.96,world.x));
  let band=(.58+.42*graze+.32*outer)*(.43*ribbon+.12*bevel+.105*sheen);
  let keel=outer*(1.-smoothstep(-.84,-.16,normal.y));
  // Grazing sunlight picks out the curved shell. A wet trace follows
  // the lower water film and fades smoothly as the flume recedes.
  let wash=1.-smoothstep(.004,.13,abs(world.y+.36));
  let flow=dot(p.xz,vec2f(.72,.55))-.81*camera.time;
  let stripe=abs(normal.y+.697+.038*sin(flow*3.46+sin(flow))+.008*cos(19.*flow));
  let luster=(1.-smoothstep(.004,.026,stripe))*(1.-smoothstep(6.,18.,distance(p,camera.at)));
  let glint=light+vec3f(1.48,2.33,2.56)*horizon+vec3f(.19,.39,.51)*wash;
  var reflection=f*glint+shine+vec3f(.076,.28,.33)*luster+
    band*(opal+vec3f(.96,1.04,1.09)*ribbon)+vec3f(.014,.44,.5)*(.24*lower+.27*edgeFilm+.14*keel);
  var alpha=f+(1.-f)*(band+.21*lower+.09*luster+.16*keel);
  let close=1.-smoothstep(2.6,7.5,distance(p,camera.at));
  if(close>0.&&normal.y<.35){
   // Small attached beads on the inner acrylic, concentrated where the
   // banking water reaches the tube. They remain fixed as riders pass.
   let axis=select(p.x,p.z,abs(normal.x)>.69);
   let pos=vec2f(axis*7.19,p.y*6.4)+vec2f(p.y*.11,axis*.057);
   let cell=floor(pos);
   let bits=fract(cell.xyx*vec3f(.1037,.1031,.0853));
   let hashP=bits+dot(bits,bits.yzx+17.93);
   let key=fract((hashP.xxy+hashP.yzz)*hashP.zyx);
   let dist=fract(pos)-.18-.64*key.xy;
   let radius=.034+.067*key.x*key.y;
   let d=dist/radius;
   let range=dot(d,d);
   let keep=close*(1.-smoothstep(.59,1.19,range))*smoothstep(.018,.19,abs(normal.y-.35))*
        smoothstep(.64,.8,key.z-.295*normal.y);
   let point=d-vec2f(-.32,.38);
   let spark=1.-smoothstep(.01,.286,dot(point,point));
   let shineRim=smoothstep(.25,.86,range)*max(0.,-d.y);
   reflection+=vec3f(.81,1.04,1.18)*keep*(spark*.71+.36*shineRim);
   alpha+=keep*.27*(1.-alpha);
  }
  return vec4f(reflection,alpha);
 }
 let radial=vec3f(p.x*.002066,(p.y-48.64)*.011414,(p.z+101.5)*.00125);
 let outsideAxis=select(vec3f(p.x,0.,p.z+101.5),vec3f(p.x,0.,p.z+119.),bridge);
 let outward=select(outsideAxis,radial,dome);
 let inside=dot(flatN,outward)*dot(flatN,v)<0.;
 let normal=select(-flatN,flatN,dot(flatN,v)>0.);
 var n=normal;
 if(dome){
  let crown=normalize(select(radial,-radial,inside));
  n=normalize(.52*normal+.48*crown);
 }
 let angle=clamp(dot(n,v),0.,1.);
 let grazing=pow(1.-angle,4.4);
 let r=reflect(-v,n);
 let world=odWorldDir(r,trim);
 let uv=min(c.uv,1.-c.uv);
 let diag=abs(c.uv.x+c.uv.y-1.);
 let edge=min(min(uv.x,uv.y),select(1.,diag*.74,dome));
 let footprint=clamp(max(width.x,width.y)*.63,.0004,.12);
 let batch=c.film.y-.5;
 let light=clamp(dot(world,sun),0.,1.);
 let glint=pow(light,1320.)*8.4+pow(light,95.)*.312;
 let hall=p.z< -72.&&p.z> -131.&&abs(p.x)<22.45;
 if(kind==7.&&inside){
  // A bronze double pane reflects the warm cove ribbon on the deck above
  // and the real brass edge of the balcony opposite the port windows.
  let ceiling=(28.5-p.y)/max(r.y,.03);
  let high=p.xz+r.xz*ceiling;
  let delta=abs(high.x+16.27+2.45*sin(.242*high.y));
  let valid=(1.-smoothstep(23.5,24.,abs(high.y)))*smoothstep(.06,.17,r.y);
  let strip=1.-smoothstep(.022,.089+.009*ceiling,abs(delta-3.41));
  let spot=vec2f(delta-2.81,(fract((high.y+.87)/2.07+.5)-.5)*2.07);
  let flash=1.-smoothstep(.018,.155+.003*ceiling,length(spot));
  let landing=p.yz+15.7*r.yz/max(.015,r.x);
  let ledge=1.-smoothstep(.021,.17,abs(landing.x-23.46));
  let warm=vec3f(1.,.436,.125);
  let lantern=valid*(1.17*strip+1.85*flash)+ledge*(1.-smoothstep(23.5,24.,abs(landing.y)))*.81;
  let seam=1.-smoothstep(.008,.032+footprint,edge);
  let glaze=.184+.375*grazing+.025*batch;
  let sky=mix(vec3f(.245,.055,.014),vec3f(.811,.395,.12),smoothstep(16.,20.,p.y));
  let tint=sky*glaze*.54+warm*(.049+.111*lantern);
  return vec4f(mix(tint,vec3f(.081,.032,.012),seam*.36),glaze+.215*seam);
 }
 if(!rail&&!inside&&!lift){
  // Solar-selective laminate, deep blue above the waterline with a
  // sharper, pale sky reflection where the curved roof crosses the horizon.
  let air=odLagoonSky(world,1.15);
  let sea=mix(vec3f(.003,.031,.076),vec3f(.012,.215,.355),smoothstep(.02,.65,-world.y));
  let line=1.-smoothstep(.005,.056,abs(world.y-.008));
  let aqua=mix(vec3f(.041,.807,.951),vec3f(.009,.571,.45),smoothstep(.03,.54,world.y));
  let reflection=mix(sea,air*aqua,smoothstep(-.012,.045,world.y));
  let brightLine=1.-smoothstep(.001,.011,abs(world.y-.036));
  let env=reflection+vec3f(.192,.827,.906)*line+vec3f(.641,1.7,1.49)*brightLine;
  let coat=select(.307,.502,dome)+.162*batch;
  let film=coat+(.92-coat)*grazing;
  let seal=1.-smoothstep(.0,.012+footprint,edge);
  let edgeLight=(1.-smoothstep(.0,.008+footprint,abs(edge-.019)))*(.013/(.013+footprint));
  let flange=vec3f(.32,.66,.88)*edgeLight*(.43+.56*max(0.,world.y));
  let glow=vec3f(1.,.909,.77)*glint;
  // The facets roll into a brighter bevel around each gasket, then
  // pick up the ivory spine on either shoulder of the observation dome.
  let archX=8.43+min(7.45,.0096*(p.z+100.)*(p.z+100.));
  let arch=abs(abs(p.x)-archX);
  let arcGlow=(1.-smoothstep(1.06,2.04,arch))*smoothstep(49.,52.6,p.y);
  let tip=(1.-smoothstep(.001,.022+footprint,abs(edge-.032)))*(.0145/(.0145+footprint));
  let snap=select(vec3f(0.),vec3f(.718,.939,1.04)*(arcGlow*.149+tip*pow(light,11.)*3.4),dome);
  let skyWash=1.-smoothstep(.015,.17,abs(world.y-.146));
  let silverEdge=6.8*tip*pow(max(0.,-world.x*.73-world.z*.58+world.y*.33),9.)+.228*skyWash;
  let chime=select(vec3f(0.),vec3f(.58,1.16,1.34)*silverEdge,dome);
  let lightFilm=env*film;
  // Cobalt-coated upper panes stay navy when they reflect the zenith.
  // A narrow sea-green shoulder stays visible beside the white arches.
  let plated=mix(lightFilm,vec3f(lightFilm.x*.697,lightFilm.y*1.021,lightFilm.z*.812),select(0.,1.,dome));
  let color=plated+vec3f(.0,.004,.008)+glow+flange+snap+chime;
  let opacity=select(.729,.924,dome)+.041*grazing+.055*batch;
  // The forward observation deck has a deeper solar-control coating.
  // Preserve the view from the inside and the true reflected ocean outside.
  let belt=facade&&p.y>39.65&&p.y<43.8;
  let helm=bridge||belt;
  // A raked bridge window catches the approaching sea and pale bow
  // coaming. Its transition bends from the cutwater around both wings.
  let plane=abs(world.y+.55+.09*world.x);
  let gleam=(1.-smoothstep(.007,.064,plane))*smoothstep(.22,.97,abs(world.x));
  let boundary=1.-smoothstep(.01,.12,abs(uv.x-.06));
  let bay=vec3f(.057,.141,.216)*gleam+vec3f(.021,.045,.066)*boundary;
  let deep=vec3f(.001,.004,.007)+env*vec3f(.103,.197,.23)*(.74+.29*batch)+glow+.35*flange+select(vec3f(0.),bay,bridge);
  let optic=select(color,deep,helm);
  return vec4f(mix(optic,vec3f(.005,.021,.027),.5*seal),select(opacity,.878,helm));
 }
 if(hall){
  let bounce=odGlassSalon(p,r,.037);
  let seal=1.-smoothstep(.004,.013+footprint,edge);
  let curve=select(.038,.061,lift);
  let rim=(1.-smoothstep(.0,.009+footprint,abs(edge-curve)))*(.019/(.019+footprint));
  let f=select(select(select(.063,.031,dome),.18,rail),.198,lift)+grazing*.38;
  let tint=select(vec3f(.78,.9,1.),vec3f(.86,.92,.93),rail||lift);
  let amber=vec3f(1.,.794,.416);
  let sealColour=select(vec3f(.015,.057,.086),vec3f(.031,.079,.077),rail||lift);
  let faceTint=select(.112,.187,rail);
  let opacity=select(select(faceTint,.691,dome),.429,lift)+grazing*select(.417,.144,dome)+.057*batch;
  // High-performance solar laminate above the salon selectively
  // absorbs red. The air behind the pane still supplies the cloud detail.
  let filmSlope=clamp(dot(n,normalize(vec3f(.36,-.89,.34))),0.,1.);
  let coating=vec3f(.0,.137,.694)*(.648+.463*batch+.474*smoothstep(.035,.69,-v.y)+.47*filmSlope*filmSlope);
  let body=select(vec3f(.003,.011,.018),coating,dome);
  var colour=bounce*f*tint+body+vec3f(.96,.88,.765)*glint*.33;
  if(dome){
   // Inside reflection from the opposing set of glazing bars. A second
   // faint edge in each pane is the return from the outer laminate.
   let t=(48.58-p.y)/min(-.075,r.y);
   let hit=(p.xz+r.xz*t-vec2f(0.,-101.5))*vec2f(.206,.181);
   let uv2=abs(fract(vec2f(hit.x+hit.y,hit.x-hit.y)+.5)-.5);
   let lens=(1.-smoothstep(.005,.026+footprint,min(uv2.x,uv2.y)))*smoothstep(.16,.38,-r.y);
   let thread=1.-smoothstep(.0,.007+footprint,abs(edge-.078));
   let silver=vec3f(.29,.49,.67)*(lens*.089+thread*.094);
   colour=colour+silver;
  }
  let polish=select(vec3f(.62,.85,1.),amber,lift||rail)*rim*select(.25,.43,lift);
  let seam=seal*select(.44,.781,dome);
  return vec4f(mix(colour+polish,sealColour,seam),mix(opacity,.85,seam));
 }
 // The pool windbreak is laminated, with a blue-green edge revealed
 // between its chrome clips. Mirror the adjacent waterline and ladder.
 if(rail&&abs(p.x-17.55)<.005&&p.z< -14.8&&p.z> -24.5){
  let run=max(.001,-r.x);
  let hit=p.yz+r.yz*(4.55/run);
  let signpost=abs(fract((hit.y+15.)*.5+.5)-.5);
  let vertical=1.-smoothstep(.008,.023,signpost);
  let water=smoothstep(-19.,-18.4,hit.y)*(1.-smoothstep(25.6,26.,hit.y));
  let gap=smoothstep(3.44,3.58,abs(hit.y+10.5));
  let cover=water*smoothstep(44.,44.06,hit.x)*(1.-smoothstep(45.26,45.33,hit.x))*select(1.,gap,odFrames[0].y>=0.);
  let sill=1.-smoothstep(.009,.04,abs(hit.x-45.267));
  let sky=vec3f(.143,.314,.38);
  let deckAt=p.xz+r.xz*((p.y-44.)/max(.01,-r.y));
  let board=abs(fract(deckAt.x*4.)-.5);
  let seam=1.-smoothstep(.005,.047,board);
  let shadow=smoothstep(-.83,.8,sin(deckAt.y*1.7+deckAt.x*4.3));
  let wood=mix(vec3f(.114,.062,.031),sky,.36+.27*shadow)*(1.-.41*seam);
  let pool=mix(vec3f(.013,.165,.243),vec3f(.015,.548,.619),smoothstep(44.,45.4,hit.x));
  let probe=mix(wood,pool+vec3f(.51,.69,.72)*vertical+vec3f(1.4,1.66,1.79)*sill,cover);
  let foot=1.-smoothstep(.003,.025,edge);
  let bevel=1.-smoothstep(.003,.007+footprint,abs(edge-.018));
  let silver=vec3f(.58,.725,.825)*(bevel*.64+glint);
  let cool=mix(vec3f(.008,.083,.103),vec3f(.07,.244,.30),c.uv.y);
  // The life ring and its diagonal bands are 30.4 cm off the panel.
  // Intersect the reflected ray with its mounting plane to preserve parallax.
  let d=p.yz+r.yz*(.304/run)-vec2f(44.613,-16.42);
  let distanceToRing=abs(length(d)-.376);
  let silhouette=(1.-smoothstep(.077,.117,distanceToRing))*smoothstep(.12,.3,-r.x);
  let tape=1.-smoothstep(.067,.098,abs(abs(d.x)-abs(d.y)));
  let orange=mix(vec3f(.821,.115,.012),vec3f(.955,.851,.702),tape);
  let band=1.-smoothstep(.016,.058,abs(length(d)-.39));
  let life=orange*(.54+.31*band+.18*max(0.,d.x));
  let f=.386+.43*grazing;
  let wash=mix(probe*.56+cool*.61,life,silhouette);
  let glass=mix(wash,vec3f(.014,.047,.054),foot*.85);
  return vec4f(f*glass+silver,min(.84,f+.23*foot+.1*bevel));
 }
 if(bridge){
  // The inside of the forward windscreen reflects the actual upper
  // lighting shelf, complete with repeater lamps at 1.68 m spacing.
  let run=clamp((32.56-p.y)/max(.019,r.y),0.,42.);
  let q=p.xz+r.xz*run;
  let off=q.y+141.95-.037*q.x*q.x;
  let widthWorld=.021+.0039*run;
  let hit=smoothstep(.05,.24,r.y)*(1.-smoothstep(9.9,10.7,abs(q.x)));
  let trimGlow=1.-smoothstep(.008,.091+widthWorld,abs(off-.046));
  let dz=abs(fract((q.x-.42)/1.68+.5)-.5)*1.68;
  let lamp=1.-smoothstep(.026,.115+widthWorld,length(vec2f(dz,off+.75)));
  let rim=1.-smoothstep(.003,.023+footprint,edge);
  let blind=1.-smoothstep(.018,.116,uv.y);
  let mount=vec3f(.02,.039,.068)*(.274+.52*c.uv.y);
  let w=.069+.27*grazing+.149*blind+.092*rim;
  let fixtures=vec3f(1.,.545,.263)*hit*(.154*trimGlow+.264*lamp);
  let coating=vec3f(.01,.074,.162)*(blind*.22+rim*.49);
  return vec4f(mount+fixtures+coating,w);
 }
 let env=odRadiance(p,r,.094,true);
 let gasket=1.-smoothstep(.002,footprint+.009,edge);
 let seal=.145*gasket;
 let tint=select(vec3f(.56,.799,.99),vec3f(.81,.946,1.),rail);
 let spec=select(.056,.085,rail)+.41*grazing;
 let absorb=select(.09,.061,rail);
 let opacity=clamp(spec+(1.-spec)*(absorb+.035*batch)+seal,.028,.91);
 let solarTint=vec3f(1.,.89,.72)*glint*.19;
 return vec4f(env*tint*spec+vec3f(.023,.113,.149)*absorb+solarTint+seal*vec3f(.12,.45,.54),opacity);
}

`;
