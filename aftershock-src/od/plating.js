import {roomLight} from './roomlight.js';
import {draws,batchRoom,groups,rooms} from './sorting.js';
// The ship is drawn by several draws and not by one. Her whole look laid
// out is some 370 KB of work, and a phone's driver refuses a program of
// half of that: most Androids showed the bare frame in her place. So each
// draw takes the surfaces that need the same work, and holds no other.
// A room's light is a draw of its own that comes in behind the rest: until
// its program is made the first two draw its surfaces without that light.
const real=x=>{const t=String(x);return t.includes('.')?t:t+'.';};
const corner=(b,k)=>`vec3f(${real(b[k])},${real(b[k+2])},${real(b[k+4])})`;
// What every draw shares: the surface under a pixel, and what lies over it.
export const platingWGSL=`
fn odKind(p:vec3f,tag:u32,m:u32)->u32{
 if(tag==9u||(tag>=23u&&tag<=26u)||tag==31u||tag==5u||m==5u||(m==3u&&(tag==2u||tag==3u))){return 2u;}
 if(m==1u&&p.y>44.04&&p.y<45.31&&all(abs(p.xz-vec2f(2.,3.5))<vec2f(11.03,22.53))){return 2u;}
 if(m==3u&&p.z< -148.&&p.y>27.73&&p.y<27.77){return 2u;}
 if((m==3u||m==7u)&&((p.y>44.&&p.z>26.05)||(p.y>46.&&p.z>22.))){return 2u;}
 return select(1u,0u,m==4u||m==2u);
}
fn odCabin(p:vec3f,tag:u32,m:u32,word:u32)->bool{
 return m==0u&&tag==0u&&(word&0xe000u)==0xa000u&&p.y>15.&&p.y<44.;
}
fn odRoom(p:vec3f,tag:u32,m:u32,word:u32)->u32{
 // One value, and no way out for each room: with those an iPhone 12's
 // compiler took 3 to 5 seconds and over 100 MB for one program of the
 // six, and a full phone ends it there. As one value, a quarter of that.
 var room=0u;
${[...rooms].reverse().map(r=>` room=select(room,${r.id}u,all(p>${corner(r.box,0)})&&all(p<${corner(r.box,1)})${r.more});`).join('\n')}
 return select(room,0u,p.y>48.5||odCabin(p,tag,m,word));
}
struct OdFace{n:vec3f,v:vec3f,base:vec3f,dist:f32,ao:f32,shadow:f32,weather:f32,outboard:f32,damage:f32}
fn odFace(p:vec3f,localP:vec3f,word:u32,tag:u32,m:u32,smoothN:vec4f,crossN:vec3f)->OdFace{
 let toCamera=camera.at-p;let dist=max(.00001,length(toCamera));let v=toCamera/dist;
 let rawN=crossN*inverseSqrt(max(1.e-18,dot(crossN,crossN)));
 let interpolated=select(smoothN.xyz,vec3f(0.),tag==3u&&m==3u);
 let l2=dot(interpolated,interpolated);
 let geom=select(rawN,interpolated*inverseSqrt(max(l2,.000001)),l2>.05);
 let n=select(-geom,geom,dot(geom,v)>0.);
 var damage=1.;
 // A private ride replaces the parked model on this display. Holes at
 // the shared berth must not follow the rider out onto open water.
 let vehicle=select(tag,14u,tag==8u&&localP.y>35.);
 let mounted=vehicle>=10u&&vehicle<=14u&&vehicle==u32(odFrames[1].x);
 if(!mounted&&tag!=9u&&!(tag>=23u&&tag<=28u)&&tag!=2u&&tag!=4u&&tag!=16u){
  let shipSkin=tag==0u||tag==31u;
  damage=odCutDamage(localP,tag,shipSkin&&abs(n.y)>.985,shipSkin);
  if(damage<0.){discard;}
 }
 let sun=normalize(vec3f(.58,.77,-.36));
 let c0=vec3f(f32((word>>11u)&31u)/31.,f32((word>>5u)&63u)/63.,f32(word&31u)/31.);
 let outboard=smoothstep(20.,28.,abs(p.x));
 let weather=max(max(smoothstep(38.,44.,p.y),outboard),smoothstep(137.,171.,abs(p.z)));
 // Move the shadow receiver only on the lit face. Grazing, curved tubes
 // need a wider offset than horizontal teak or they shadow themselves.
 let cosine=dot(n,sun);
 let bias=select(.032,.154,tag==3u||m==2u);
 let shadow=odDeckSun(p,n,odSunCover(p+n*select(.0,bias*(1.29-.72*cosine),cosine>.0)));
 return OdFace(n,v,c0*c0,dist,smoothN.w,shadow,weather,outboard,damage);
}
// The helicopter's shadow on its deck.
fn odRotorShade(p:vec3f)->f32{
 if(p.y>43.98&&p.y<44.07&&p.z>141.&&p.z<159.&&abs(p.x)<7.&&(odFrames[1].x==14.||(u32(odFrames[44].y)&16u)==0u)){
  let heli=odFrames[1].x==14.;
  let center=select(vec3f(0.,44.,150.),odFrames[2].xyz,heli);
  let height=max(0.,center.y-44.);
  let uv=(p.xz-center.xz+vec2f(.75325,-.46753)*(height+.77))/(vec2f(1.78,3.53)+.083*height);
  return 1.-.61*exp(-dot(uv,uv))/(1.+.21*height);
 }
 return 1.;
}
// Cool reef bounce along the curved lower shell. Compression at
// the waterline keeps the white topsides distinct from the boot stripe.
fn odFlank(p:vec3f,n:vec3f,v:vec3f,base:vec3f,topside:vec3f,m:u32,t:f32)->vec3f{
 if(p.y<26.&&p.y>0.&&(abs(p.x)>26.6||abs(p.z)>143.||(p.z< -126.&&abs(p.x)>23.))&&abs(n.y)<.68&&m==9u){
  let h=smoothstep(.8,15.,p.y);
  let reef=vec3f(.055,.52,.55)*(1.-h)*(.35+.65*max(0.,-n.y));
  let chine=clamp(.74+.29*h+.17*n.y,.50,1.07);
  let colour=odHullPaint(p,n,v,topside*chine+reef*base,base,t);
  return mix(colour,topside,smoothstep(25.81,25.90,p.y));
 }
 return topside;
}
fn odOver(f:OdFace,p:vec3f,lit:vec3f,word:u32,m:u32,t:f32)->vec4f{
 var colour=lit;let n=f.n;let v=f.v;
 if(f.damage<.995){
  // Powdered teak, carbon and the rough pale lip of exposed alloy.
  let soot=1.-smoothstep(.16,.94,f.damage);
  let warmth=select(vec3f(.95,.823,.677),vec3f(.96,.631,.36),m==4u);
  colour=mix(colour,colour*warmth+vec3f(.031,.021,.016),soot);
 }
 let sea=odFrames[3];let trim=odFrames[46];
 let under=sea.w-trim.x*p.x+trim.y*p.z-p.y;
 var mist=vec3f(.415,.648,.872);
 // The cruise ship uses its own baked sun, independent of the town.
 // Keep the actual light strips, lit signage and furnished rooms local.
 // Only the sky-facing part of a finish follows the survival sky.
 let lateWatch=zombieNight();
 if(lateWatch){
  let glow=obGlow();
  mist=mix(vec3f(.037,.062,.114),vec3f(.64,.253,.171),glow);
  let cabin=odCabin(p,(word>>16u)&31u,m,word);
  if(m!=5u&&!cabin){
   let open=f.weather;
   let room=mix(vec3f(.77,.74,.75),vec3f(.9,.84,.83),glow);
   if(open==0.){
    colour*=room;
   }else{
    let sky=mix(vec3f(.044,.076,.153),vec3f(.323,.21,.255),glow);
    let light=mix(obLunar(),obSolar(),glow);
    let beam=mix(vec3f(.058,.103,.195),vec3f(.972,.376,.136),glow);
    let key=max(0.,dot(n,light))*(1.-.86*f.shadow)*f.ao;
    colour=colour*mix(room,sky,open)+f.base*beam*(key*open);
   }
   // Lamps on both walls of the fore companionway. Match deckFloor's
   // 2.125 m pitch and actual sloping sockets, not the camera position.
   if(abs(p.x+19.)<3.1&&p.z> -65.3&&p.z< -46.8&&p.y>36.8&&p.y<44.65){
    let z=-63.25+clamp(round((p.z+63.25)/2.125),0.,7.)*2.125;
    let delta=vec3f(abs(p.x+19.)-2.93,p.y-44.47+.388889*(z+65.),p.z-z);
    let lamp=1./(1.+1.83*dot(delta,delta));
    colour+=f.base*vec3f(1.33,.619,.218)*lamp*(.42+.58*max(0.,n.y));
   }
   // Pool tiles hold a low cobalt light after sunset. Let it fall
   // across the wet teak only while water remains behind the glass.
   if(p.y>43.8&&p.y<46.5&&abs(p.x-2.)<17.&&abs(p.z-3.5)<28.){
    let edge=length(max(vec2f(0.),abs(p.xz-vec2f(2.,3.5))-vec2f(7.1,18.6)))-3.9;
    let water=1.-smoothstep(.08,4.1,odFrames[0].y);
    let spill=(1.-smoothstep(0.,4.7,edge))*(1.-smoothstep(44.08,46.3,p.y));
    let wet=select(vec3f(0.),vec3f(.005,.064,.103),edge<.1&&(m==1u||m==3u));
    colour+=(f.base*vec3f(.011,.162,.215)*spill+wet)*water;
   }
  }
 }
 if(sea.w>.1){
  let evening=smoothstep(.1,12.,sea.w)*select(1.,obGlow(),lateWatch);
  let sunset=odEveningSun(sea.w);
  let outside=max(f.weather,smoothstep(19.,28.,abs(p.x)));
  let falloff=select(.26+.74*outside,.0,m==5u);
  let normalAtSea=normalize(vec3f(n.x-trim.x*n.y,n.y+trim.x*n.x-trim.y*n.z,n.z+trim.y*n.y));
  let forwardGlow=max(0.,dot(normalAtSea,sunset));
  let edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  let hot=pow(max(0.,dot(reflect(-v,normalAtSea),sunset)),39.);
  let storm=colour*vec3f(.186,.218,.293);
  let sunBase=select(f.base,vec3f(.026,.043,.061),m==0u&&(word&0xe000u)==0xa000u);
  let lit=sunBase*vec3f(1.07,.327,.081)*forwardGlow*(.21+.79*f.ao);
  let rim=vec3f(.89,.273,.059)*(edge*.22*forwardGlow+hot*1.72);
  colour=mix(colour,storm+lit+rim,evening*falloff);
  colour=odDistress(p,n,v,f.base,colour,m,t,sea.w);
  mist=mix(mist,vec3f(.16,.154,.179),evening);
 }
 if(lateWatch){colour+=f.base*.3183098862*obShotLight(p,n);}
 if(under>0.&&sea.x>.01){
  colour=mix(colour,vec3f(.015,.183,.228),clamp(under*.073,0.,.83));
 }
 // Sea haze catches late light on long lines of sight above the open deck.
 let shore=max(0.,dot(-v,normalize(vec3f(.567,.295,.769))));
 let s2=shore*shore; let s4=s2*s2;
 let scatter=s4*s4*s2*shore*(1.-smoothstep(.1,10.,sea.w))*f.weather;
 let veil=clamp((f.dist-1.25)/(f.dist+18.),.0,1.)*scatter;
 colour+=vec3f(.176,.095,.042)*veil*select(1.,obGlow(),lateWatch);
 let haze=(1.-exp(-max(0.,f.dist-36.)*.00033))*.82;
 return vec4f(mix(max(colour*f.damage,vec3f(0.)),mist,haze),1.);
}
`;
const wood=`if(m==4u){colour=odTeak(p,n,v,base,colour,env,shadow,t);}
 else if(m==2u){colour=odMetal(p,n,v,base,colour,env,shadow,t);}`;
const cloth=`if(m==9u){colour=odVarnish(p,n,v,base,colour,env,shadow);}
 else if(m==6u){colour=odFrond(p,n,v,base,colour,shadow);}
 else if(m==8u||(m>=10u&&m<=12u)){colour=odSoft(p,n,v,m,base,colour,env,shadow,t);}`;
const day='colour=odDayLight(p,n,sun,base,f.ao,shadow,f.weather,f.outboard);';
const glaze=`if(m==1u){
  let glint=pow(max(0.,dot(r,sun)),158.)*(1.-shadow);
  colour=mix(base*.49,env*(.54+.46*f.weather),.285+.68*fres)+glint*3.7;
 }else if(m==3u){
  let wr=sin(p.z*8.+p.y*6.3+t*5.4+sin(p.x*7.-t*4.));
  colour=mix(vec3f(.022,.415,.54),env,.16+.5*fres)+vec3f(.195,.37,.36)*max(.0,wr);
 }else{${day}}`;
const dock='if(room==1u){colour=odDockLight(room,p,n,v,base,colour,m,t);}';
const look=[
 `${day}
 ${wood}
 ${dock}
 if(m==4u&&p.y>43.97&&p.y<44.06&&p.x>12.95&&p.x<21.&&abs(p.z-3.5)<22.8){
  let pool=exp(-.88*(p.x-13.))*(1.-smoothstep(0.,2.4,odFrames[0].y))*(1.-smoothstep(18.,22.8,abs(p.z-3.5)));
  let w=sin(p.x*7.4+t+sin(p.z*7.+t))+sin(p.z*8.7-t*1.3+p.y*6.2+sin(p.x*8.));
  colour+=vec3f(.094,.21,.20)*pool*(.12+.73*pow(1.-min(abs(w),1.),7.))*(1.-shadow);
 }
 colour*=odFloorContact(p,n)*odRotorShade(p);`,
 `${glaze}
 ${cloth}
 if(odCabin(p,tag,m,word)){colour=odCabinWindows(p,n,v,word,shadow,f.dist);}
 if(tag>=10u&&tag<=12u){colour=odSkiDetail(c.localP,n,v,base,colour,env,shadow,f.dist,m,tag);}
 ${dock}
 colour=odFlank(p,n,v,base,colour*odFloorContact(p,n)*odRotorShade(p),m,t);`,
 `let burst=tag==9u||(tag>=23u&&tag<=26u);
 if(tag==31u){
  colour=odRill(p,v,t,shadow,f.dist);
 }else if(burst){
  colour=odBoreFinish(p,n,v,base,env,shadow,tag,m,odFrames[0].y);
 }else if(tag==5u){
  colour=odAtriumGlass(p,n,v,base,env,m,shadow,t);
 }else if((m==3u&&tag==2u)||m==1u){
  colour=odPool(p,n,v,t,odFrames[0].y,env,shadow,m);
 }else if(m==5u){
  colour=base*3.4;
 }else if(m==7u){
  ${day}
  colour=odChuteFoam(p,base,colour,shadow,t);
 }else if(m==3u&&p.z< -148.){
  colour=odSpa(p,v,env,shadow,t);
 }else{
  colour=odChuteWater(p,n,v,base,env,shadow,t,select(vec2f(0.),c.smoothN.xy,tag==3u));
 }
 if(!burst&&m!=5u){colour*=odFloorContact(p,n);}`
];
const names=['','','','odForeLight','odMidLight','odAftLight'];
for(let k=3;k<draws;k++)look[k]=`${glaze}
 ${wood}
 else ${cloth}
 colour=${names[k]}(room,p,n,v,base,colour,m,t)*odFloorContact(p,n);${groups[k-1].includes('salon')?'\n colour=odFlank(p,n,v,base,colour,m,t);':''}`;
const group=k=>rooms.filter(r=>r.group===k);
const span=list=>`room>=${list[0].id}u&&room<=${list[list.length-1].id}u`;
// Bits of the rooms whose light is made ride in the frame.
const taken=`(room>1u&&(u32(odFrames[46].z)&(1u<<(select(select(2u,1u,room<${group(4)[0].id}u),0u,room<${group(3)[0].id}u))))!=0u)`;
// The text of one draw.
export const plating=k=>`
struct VertexOutput{at:vec3f,localP:vec3f,@interpolate(flat) bits:u32,smoothN:vec4f}
fn vertex(v:VertexInput,k:Thing,idx:u32)->VertexOutput{
 let tri=(odBatches[${k*batchRoom}u+idx]<<5u)+v.vertexIndex/3u;
 if(tri>=u32(odFrames[44].x)){
  var off:VertexOutput;off.at=camera.at-camera.forward;return off;
 }
 let c=odPlate(tri,v.vertexIndex%3u);
 return VertexOutput(c.at,c.localP,c.bits,c.smoothN);
}
${k===0?roomLight('odDockLight',group(1)):k<3?'':roomLight(names[k],group(k-1))}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;let word=c.bits;let t=camera.time;
 let crossN=cross(dpdx(p),dpdy(p));
 let tag=(word>>16u)&31u;
 let m=select(word>>21u,9u,tag==3u&&(word>>21u)==0u);
 // A discarded fragment can keep running as a helper. The derivatives
 // above are complete, so stop before evaluating the other materials.
 let kind=odKind(p,tag,m);
 ${k===2?'if(kind!=2u){discard;return vec4f(0.);}':`let room=odRoom(p,tag,m,word);
 if(${k===0?'odFrames[47].w<.5&&':''}(${k<2?`kind!=${k}u||${taken}`:`kind==2u||!(${span(group(k-1))})`})){discard;return vec4f(0.);}`}
 let f=odFace(p,c.localP,word,tag,m,c.smoothN,crossN);
 let n=f.n;let v=f.v;let base=f.base;let shadow=f.shadow;
 let sun=normalize(vec3f(.58,.77,-.36));
 let fres=pow(1.-clamp(dot(n,v),0.,1.),4.);
 let r=reflect(-v,n);
 var env=vec3f(0.);
 let needWood=m!=4u||(n.y>.96&&(abs(p.y-44.)<.39||abs(p.y-27.)<.004||abs(p.y-29.25)<.253||abs(p.y-.66)<.014));
 if(needWood&&tag!=31u&&m!=0u&&m!=5u&&m!=6u&&m!=7u&&!(m==3u&&tag==2u)){
  env=odRadiance(p,r,select(.28,.082,m==1u||m==2u||m==3u),${k<3});
 }
 var colour:vec3f;
 ${look[k]}
 return odOver(f,p,colour,word,m,t);
}
`;
