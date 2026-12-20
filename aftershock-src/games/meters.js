// All dial locations are in the original recording room. Trim a
// screen or break a switch and the surviving labels stay registered.
import {glyph} from '../solid/kit.js';
const rows=Array.from({length:7},(_,i)=>[...'ON AIR'].reduce((w,c)=>w*32+(glyph[c]?.[i]||0),0));
export const meters=`
fn signalBox(u:vec2f,px:f32)->f32{
 let q=u*vec2f(77.,73.)+vec2f(17.5,3.5);
 let ij=vec2u(clamp(floor(q),vec2f(0.),vec2f(34.,6.)));
 let line=array<u32,7>(`+rows.map(a=>a+'u').join(',')+`)[6u-ij.y];
 let bit=29u-(ij.x-ij.x/6u);
 let ink=select(.0,1.,((line>>bit)&1u)!=0u&&ij.x%6u<5u);
 let value=mix(ink,.27,smoothstep(.006,.018,px));
 return value*bankMask(u,vec2f(.227,.048),px*.47);
}
fn faceInk(at:vec2f)->vec3f{
 let tc=(at+vec2f(1026.5,.5))/vec2f(2048.,1024.);
 let rgb=textureSampleLevel(streetImprint,linearSampler,tc,0.).rgb;
 return rgb*rgb;
}
fn panelInk(q:vec3f,m:u32,px:f32,old:vec3f)->vec3f{
 let room=studioGroup(q);
 if(room.z!=2u){return old;}
 let b=(studioAddress(q)-vec3f(room))*vec3f(7.75,4.175,7.75);
 let hand=select(-1.,1.,((room.x+room.y)&1u)==0u);
 let x=b.x-3.875+.475*hand;
 let y=b.y;let z=b.z-4.975;
 if(m==37u&&abs(z+.025)<.002){
  let uv=vec2f((x-sign(x)*1.1125)/.325+.5,(1.6375-y)/.5125);
  return faceInk(vec2f(3.,652.)+uv*vec2f(234.,367.))+.016;
 }
 if(m==35u&&abs(y-.9125)<.002){
  let uv=vec2f(x/1.725+.5,(z+.1125)/.6);
  return mix(faceInk(vec2f(7.,291.)+uv*vec2f(1008.,350.)),vec3f(.103,.125,.154),smoothstep(.009,.047,px));
 }
 if(m==56u&&abs(z+.1875)<.002){
  let uv=vec2f((x-hand*2.5)/.55+.5,(1.95-y)/1.8375);
  return faceInk(vec2f(242.,651.)+uv*vec2f(155.,371.));
 }
 if(m==41u&&abs(z+2.)<.002){
  let uv=vec2f(x/1.825+.5,(2.6375-y)/.725);
  let colour=faceInk(vec2f(404.,652.)+uv*vec2f(612.,368.));
  return select(colour,colour.bgr,room.y%3u==0u);
 }
 if(m==46u&&abs(z+2.0625)<.002){
  let cut=abs(fract(x/.06875)-.5);
  let wood=mix(vec3f(.072,.047,.032),vec3f(.194,.109,.049),fract(7.7241*floor(x/.06875)));
  let radius=clamp(px*5.,.052,.28);
  let reeds=1.-smoothstep(.327-radius,.357+radius,cut);
  let lamella=mix(.68,reeds,1.-smoothstep(.019,.053,px));
  return mix(vec3f(.013,.016,.017),wood,lamella);
 }
 if(m==33u&&abs(z+.2375)<.002){return vec3f(.0031,.005,.009);}
 return old;
}
fn signalRoom(b:vec3f,index:vec3u,n:vec3f,m:u32,px:f32)->vec3f{
 let hand=select(-1.,1.,((index.x+index.y)&1u)==0u);
 let x=b.x-3.875+.475*hand;
 let y=b.y;let z=b.z-4.975;
 let w=max(.00076,px*.5);
 let t=mainCamera.time;
 let bank=f32(index.x+index.y*4u);
 if(m==35u&&n.y>.995&&abs(y-.9125)<.002){
  let ch=(x+.8625)*13.91304;
  let u=fract(ch)-.5;
  let seed=fract(sin(floor(ch)*13.306+bank)*912.73);
  let cue=bankMask(vec2f(u*.071875,z-.419),vec2f(.015,.009),w);
  return select(vec3f(.9,.091,.023),vec3f(.116,.697,.27),seed>.77)*cue;
 }
 if(n.z<.995){return vec3f(0.);}
 if(m==32u&&abs(z+.2125)<.002){
  let d=vec2f(x-2.5*hand,y-2.09375);
  return vec3f(1.86,.026,.007)+vec3f(4.2,2.02,1.45)*signalBox(d,px);
 }
 if(m==56u&&abs(z+.1875)<.002){
  // Patch field, recorder and limiter stacked in the rack.
  let s=x-2.5*hand;
  let course=(1.95-y)/1.8375*10.;
  let row=floor(course);let h=fract(course)-.5;
  let led=bankMask(vec2f(fract((s+.23)*39.)-.5,h)*vec2f(.02564,.16667),vec2f(.008,.008),w);
  let response=smoothstep(-.15,.0,s)*(1.-smoothstep(.183,.225,s));
  let lit=step(.1,sin(row*29.31+floor(39.*s)*3.+bank+.54*sin(4.8*t)));
  let readout=bankMask(vec2f(s+.16,h/5.44),vec2f(.057,.026),w)*select(.12,1.,fract(row*.267)>.49);
  return led*response*lit*vec3f(.126,1.14,.437)+readout*vec3f(.251,.58,.84);
 }
 if(m==35u&&abs(z+.0375)<.002){
  let r=(y-.925)/.0875;
  let col=(x+.8)*30.;
  let level=.56+.27*sin(5.46*t+floor(col)*.394+bank)+.127*sin(t*14.+col*.23);
  let gap=1.-smoothstep(.27,.48,abs(fract(col)-.5));
  return gap*(1.-smoothstep(level-.071,level+.052,r))*mix(vec3f(.135,1.51,.43),vec3f(2.179,.512,.061),smoothstep(.58,.726,r));
 }
 if(m!=33u||abs(z+.2375)>.002){return vec3f(0.);}
 let uv=vec2f((x-sign(x)*.425)/.775+.5,(1.5375-y)/.4375);
 let fade=1.-smoothstep(.006,.034,px);
 let chrome=faceInk(vec2f(select(2.,512.,x>.0),2.)+uv*vec2f(505.,284.));
 let dim=mix(vec3f(.061,.115,.16),chrome,fade);
 let track=.17+.787*fract(t*.106+bank*.347);
 if(x<.0){
  let line=bankMask(vec2f(uv.x-track,uv.y-.533),vec2f(.0018,.376),w*1.37);
  return dim*1.163+line*vec3f(1.25,.54,.236);
 }
 let at=vec2f((uv.x-.066)/.89,(.84-uv.y)/.673);
 if(any(at<vec2f(0.))||any(at>vec2f(1.))){return dim;}
 let col=at.x*30.;
 let u=abs(fract(col)-.5);
 let j=floor(col);
 let ht=.462+.171*sin(4.7*t+j*.39+bank)+.123*sin(t*12.1+j*1.716)+.125*sin(j*8.76+t*.53)-.097*at.x;
 let lamp=mix(vec3f(.085,.669,.457),vec3f(1.173,.557,.061),smoothstep(.626,.687,at.y));
 let meter=(1.-smoothstep(ht,ht+.023,at.y))*(1.-smoothstep(.297,.428,u));
 let scan=1.-smoothstep(.319,.481,abs(fract(at.y*32.)-.5));
 let peak=bankMask(vec2f(u*.022,(at.y-ht-.075)*.3),vec2f(.0087,.0018),w);
 return dim+lamp*mix(.274,meter*(.293+.707*scan),fade)+vec3f(.714,.642,.398)*peak;
}
`;
