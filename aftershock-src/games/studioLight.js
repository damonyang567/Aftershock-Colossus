// The room is the physical space behind the sash. Ceiling fittings
// are recessed in the existing slab and share its cut boundary.
// The last float in each entry is zero when the feed is missing.
import {meters} from './meters.js';
export const studioLight=`
fn inStudios(p:vec3f)->bool{
 return all(p>=vec3f(-2.728,5.297,-115.247))&&all(p<=vec3f(29.222,55.395,-91.051));
}
fn studioAddress(p:vec3f)->vec3f{
 return (p-vec3f(-2.25,5.3,-114.775))/vec3f(7.75,4.175,7.75);
}
fn studioGroup(p:vec3f)->vec3u{
 return vec3u(clamp(floor(studioAddress(p)),vec3f(0.),vec3f(3.,11.,2.)));
}
fn lightBank(index:vec3u)->vec4f{
 return cityFxPaint[209u+index.x+index.z*4u+index.y*12u];
}
// Integral of a rectangular diffuser, down to less than a pixel.
fn bankMask(d:vec2f,r:vec2f,w:f32)->f32{
 let side=clamp((r+w-abs(d))/(w*2.),vec2f(0.),vec2f(1.));
 let j=min(r/w,side);
 return j.x*j.y;
}
${meters}
fn studioLamp(p:vec3f,q:vec3f,n:vec3f,m:u32,px:f32,colour:vec3f,night:f32,finish:u32)->vec3f{
 let index=studioGroup(p);
 let bank=lightBank(index);
 if(bank.a<=0.){return vec3f(0.);}
 let b=(studioAddress(p)-vec3f(index))*vec3f(7.75,4.175,7.75);
 let mount=vec3f(select(2.325,5.425,b.x>3.875),3.892,select(1.789,5.961,b.z>3.875));
 let dist=mount-b;
 let horizontal=length(dist.xz);
 let down=dot(n,normalize(dist+vec3f(.001,.001,0.)));
 let pool=.45+.72/(1.+.32*horizontal*horizontal);
 let accent=.69+.59*max(0.,dist.y*.227);
 let wing=smoothstep(.028,.38,min(b.y,4.175-b.y));
 let level=(.289+.64*max(0.,down))*(.917+.173*wing)*pool*accent;
 let shade=select(.97,.79,m==6u);
 let diffuse=colour*max(.121,level)*shade;
 var energy=diffuse*mix(.87,1.55,night);
 if(n.y<-.984&&m==6u&&abs(b.y-3.9375)<.003){
  let edge=abs(dist.xz);
  let width=clamp(px*.41,.00085,.35);
  let inner=bankMask(edge,vec2f(.334,.85),width);
  let frame=bankMask(edge,vec2f(.397,.914),width);
  let join=1.-smoothstep(.008,.021+width,abs(fract(edge.y*7.07)-.5)*.14);
  let strip=mix(1.-.23*join,.931,smoothstep(.006,.05,width));
  let tube=inner*strip*(.832+.168*smoothstep(0.,.15,.34-edge.x));
  energy+=vec3f(tube*mix(2.93,6.07,night)+.226*frame);
  let tile=abs(fract(b.xz*vec2f(1.6667,.8333))-.5);
  let seam=smoothstep(.484-width*.08,.499,max(tile.x,tile.y));
  energy+=vec3f(.26*(1.-.537*seam)+.93*exp(-1.97*max(0.,horizontal-.312)));
 }else if(m==46u&&finish!=4u){
  // The slats face the street, but light passes through their gaps.
  let l=clamp(.85+.16*sin(q.y*199.8),.43,1.);
  energy+=vec3f(mix(.158,.512,night)*l*(.59+.68*wing));
 }else if(m==49u||m==27u||m==41u||m==5u){
  energy+=colour*mix(.132,.37,night)*smoothstep(.025,.714,b.y);
 }
 if(finish==4u&&index.z==2u&&(m==32u||m==33u||m==35u||m==56u)){
  let k=index.x+index.y*4u;
  let code=u32(select(cityFxPaint[353].y,cityFxPaint[353].z,k>=24u));
  if((code&(1u<<(k%24u)))!=0u){
   return bank.rgb*energy+signalRoom(b,index,n,m,px)*(.72+.394*bank.a);
  }
 }
 return bank.rgb*energy;
}
fn pierLetter(p:vec3f,m:u32)->vec3f{
 let top=p.y-55.4;
 if(top<.48||top>5.78||cityFxPaint[353].x<.5){return vec3f(0.);}
 var energy=vec3f(0.);
 if(p.z> -90.992&&p.z< -90.63&&abs(p.x-13.25)<7.23){
  if(m==29u){energy=vec3f(2.1,2.41,2.51)*select(1.,.63,top>4.12);}
  if(m==33u){energy=vec3f(4.93,.136,.049);}
  if(m==35u){energy=vec3f(.136,1.253,.861);}
  if(m==34u){
   let glow=exp(-2.76*abs(top-2.87));
   energy=.28*glow*mix(vec3f(.69,.873,1.),vec3f(.92,.19,.04),smoothstep(15.,17.,p.x));
  }
 }else if(p.x>29.24&&p.x<29.63&&abs(p.z+103.15)<7.24){
  if(m==41u){energy=vec3f(3.13,2.77,2.33);}
  if(m==29u){energy=vec3f(1.25,1.62,1.78);}
  if(m==32u){energy=vec3f(.571,.028,.008);}
 }
 return energy;
}
`;
