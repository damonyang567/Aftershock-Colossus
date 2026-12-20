// The original portraits and clothing share their image sources with the
// phone draws. This program has a single direct pass, explicit mip levels
// and no secondary cameras, shadow gathers, derivatives or light lists.
export const textures={};
export const surface=`
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.uv.x,1.-c.uv.y);
 let d=camera.at-c.at;
 let range2=dot(d,d);
 let v=d*inverseSqrt(max(.00001,range2));
 let n0=c.axis*inverseSqrt(max(.00001,dot(c.axis,c.axis)));
 let n=select(-n0,n0,dot(n0,v)>=0.);
 let lod=clamp(.16*sqrt(range2)-.38,0.,4.);
 let tint=max(c.dye,vec3f(.015));
 let shade=clamp(c.pigment,vec3f(.06),vec3f(1.48));
 var color=vec3f(0.);
 var extra=vec3f(0.);
 if(c.part<.5){
  // The four base studies live in the original two by two sheet.
  // The two alternate takes use a tightly trimmed four by two sheet.
  let face=textureSampleLevel(castInfected,repeatSampler,uv,lod).rgb;
  let cell=uv*2.;
  let local=fract(cell)*627.-vec2f(128.,80.);
  let edge=min(local,vec2f(400.,512.)-local);
  let code=floor(c.traits.w/32.);
  let take=code-4.*floor(code*.25);
  let id=floor(cell.x)+2.*floor(cell.y);
  let crop=clamp(local,vec2f(2.),vec2f(398.,510.));
  let chart=(crop+vec2f(400.*id,512.*step(1.5,take)))/vec2f(1600.,1024.);
  let other=textureSampleLevel(castUnderstudy,repeatSampler,chart,lod).rgb;
  let blend=step(.5,take)*smoothstep(.009,.035,c.local.z)*smoothstep(1.,23.,min(edge.x,edge.y));
  let ink=mix(face,other,blend);
  let tag=c.pigment.r;
  let tone=fract(c.traits.w);
  let fringe=smoothstep(.055,.093,c.local.y+.39*abs(c.local.x)-.07*c.local.z);
  let scalp=max(fringe,smoothstep(.135,.193,tag)*(1.-smoothstep(.26,.30,tag)));
  let hair=select(.52*scalp,scalp,c.traits.z>2.);
  let strand=textureSampleLevel(castFiber,repeatSampler,vec2f(c.local.x*6.2+c.local.y*2.2,c.local.z*1.7+c.local.y*1.2),0,lod).a;
  let fibres=vec3f(.043,.033,.03)*(.28+tone*tone)*(.21+1.56*strand);
  let skin=ink*ink*tint*clamp(c.pigment.b*1.76,.14,.96);
  color=mix(skin,fibres,max(hair,step(.795,tag)));
  // The donor models leave the eye sockets black on the face sheet.
  // Fit the original lid curves in head space. The high detail mesh
  // has a seam through each socket where the UV chart skips the iris.
  let left=c.local.x<0.;
  let upper=select(select(-.45,.5,left),select(-1.15,1.45,left),cell.x>1.);
  let lower=select(select(-2.2,-2.75,left),select(.95,-.50,left),cell.x>1.);
  let center=select(upper,lower,cell.y>1.);
  let off=vec2f(abs(c.local.x*1000.)-32.5,c.local.y*1000.-center);
  let u=off.x*.068;
  let arc=1.-u*u;
  let dy=off.y-u*(1.36-1.24*u);
  let gap=min(3.87*arc-dy,4.46*arc+dy);
  let shape=smoothstep(-.36,1.22,gap)*step(.056,c.local.z)*step(-.415,tag)*(1.-step(.011,tag));
  let iris=length(off);
  let eye=mix(vec3f(.005),vec3f(.075,.113,.095),smoothstep(2.3,3.25,iris));
  let lens=eye*(1.-.57*smoothstep(4.08,5.,iris));
  let globe=mix(lens,vec3f(.29,.255,.218),smoothstep(5.1,6.2,iris));
  color=mix(color,globe*(.28+.51*smoothstep(0.,3.6,gap))*(1.-.47*abs(u)),shape);
  extra+=vec3f(.38,.47,.52)*shape*(1.-smoothstep(.1,1.09,length(off-vec2f(select(-1.55,1.55,left),1.39))));
 }else if(c.part<1.5){
  let arm=textureSampleLevel(castKnit,repeatSampler,uv,lod).rgb;
  color=arm*arm*tint*shade*vec3f(2.55,3.37,3.55);
 }else if(c.part<3.5){
  let fabric=textureSampleLevel(castWardrobe,repeatSampler,uv,lod).rgb;
  color=fabric*shade*tint*vec3f(.81,.93,1.22);
  if(c.part>2.5 && c.traits.w<4.){color=tint*mix(vec3f(.42,.57,.74),vec3f(1.26),fabric)*shade.r;}
 }else if(c.part<4.5){
  color=textureSampleLevel(castBuckskin,repeatSampler,uv,lod).rgb*shade*tint;
 }else if(c.part<5.5){
  // Only the red vertex channel stores fabric occlusion. The green
  // and blue channels are fitting weights, not visible dye.
  color=textureSampleLevel(castSelvedge,repeatSampler,uv,lod).rgb*shade.r*tint*vec3f(.80,.95,1.18);
 }else{
  let grain=textureSampleLevel(strainPlate,repeatSampler,c.uv,0.).rgb;
  let row=c.traits.w;
  if(row<57.5){
   // Rows 53 to 56 are fur, claws, and self-lit eyes and jaws.
   color=c.dye*shade*select(vec3f(1.),grain,row<54.5);
   if(row>55.5){return vec4f(c.dye,1.);}
  }else{
   // On armour the three tint channels encode density, heat and
   // signed variant. Only the cracks carry emissive light.
   let acid=c.dye.z>0.;
   let p=c.uv-vec2f(.5,0.);
   let ash=textureSampleLevel(strainPlate,repeatSampler,p*vec2f(3.1,.83),0.).r;
   let cuts=vec2f(20.*p.y+2.29*sin(6.283*p.x)+.97*cos(6.283*p.x),25.13*p.x+2.3*sin(5.*p.y+15.*abs(c.dye.z)));
   let grit=grain.r-.74;
   let line=abs(sin(select(.5*cuts.x+.785,cuts.y,acid)+grit*.72+(ash-.75)*1.17));
   let edge=smoothstep(.105,.28,p.y)*(1.-smoothstep(.74,.965,p.y));
   let torn=edge*(1.-smoothstep(.024,.24,line))*clamp(.47+1.25*grit,.07,1.);
   let base=select(vec3f(.058,.033,.029),vec3f(.088,.129,.036),acid);
   let seam=select(vec3f(.118,.028,.012),vec3f(.153,.24,.039),acid);
   color=mix(seam,base,smoothstep(.04,.51,line))*c.dye.x*(.4+.78*ash+.66*grit);
   extra=select(vec3f(1.,.134,.018),vec3f(.27,.62,.021),acid)*(torn*(.87+c.dye.y*3.8)+c.dye.y*.015);
  }
 }
 // Both sky colors are evaluated without linking either world renderer.
 let dusk=obGlow();
 let beam=mix(vec3f(-.506,.31,-.864),vec3f(.49,.145,-.872),dusk);
 let key=mix(vec3f(.28,.43,.8),vec3f(1.51,.79,.37),dusk);
 let fill=mix(vec3f(.215,.29,.49),vec3f(.582,.475,.451),dusk);
 let rim=1.-clamp(dot(v,n),0.,1.);
 let shadeLight=fill*(1.+.32*n.y)+key*max(0.,dot(beam,n)+.085);
 let edgeLight=rim*rim*(.018+.037*max(0.,n.y)+rim*rim*.46*max(0.,dot(beam,n)));
 let rgb=color*shadeLight+extra+edgeLight*mix(vec3f(.5,.69,1.),vec3f(1.,.71,.55),dusk);
 return vec4f(max(rgb,vec3f(0.)),1.);
}`;
