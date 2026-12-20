import {glyph} from '../solid/kit.js';
// Identifiers use the upper five bits of the flat 29 pressing. The
// end domes, the hoop and the drum stay separate cuttable components.
export const tankRoll=`
const vesselPad=vec3f(-62.025,11.1375,-29.125);
fn tankPoint(point:vec3f,lo:vec3f,hi:vec3f,style:u32)->vec3f{
 let p=point-vesselPad;let mid=(lo+hi)*.5-vesselPad;
 var q=p;
 // Map the rim of every course at the shared height, not at its
 // midpoint. Only an intact rim projects. New edges stay where cut.
 let R=1.4125;let y=min(R,abs(p.y));
 let e=sqrt(max(0.,R*R-y*y));
 let half=abs(p.z);
 let original=sqrt(max(0.,R*R-mid.y*mid.y));
 if(style==26u){
  if(abs(half-original)<.099){
   let inner=sqrt(max(0.,1.319*1.319-mid.y*mid.y));
   let outer=abs(half-original)<abs(half-inner);
   let ri=select(1.319,R,outer);
   q.z=sign(p.z)*sqrt(max(0.,ri*ri-y*y));
  }
 }else if(style==27u||style==28u){
  var f=0.;
  if(style==28u){
   let end=(abs(p.x)-4.72)/.065;
   let ring=round(end);
   f=clamp(select(end,ring,abs(end-ring)<.207)*.1,0.,1.);
   let clip=e/R;
   // Both courses pick the smaller count at their shared latitude.
   // Collapse the surplus corners onto the pole so it stays closed
   // where a stepped section loses its last pair of sheets.
   let safeY=min(y+.035,R);
   let count=clamp(floor(sqrt(max(0.,R*R-safeY*safeY))/.141)+1.,1.,10.);
   if(ring>=count){f=clip;}
   q.x=sign(p.x)*(4.725+.65*min(clip,f));
  }
  let z=select(sqrt(max(0.,e*e-R*R*f*f)),0.,R*f>=e-.00001);
  if(half>.021&&((lo.z+29.125)*(hi.z+29.125)<=.0001)){q.z=sign(p.z)*z;}
 }else if(style==29u){
  let skin=select(.0,.046,(p.z-mid.z)*p.z>0.);
  q.z=sign(p.z)*(e+skin);
 }
 return q+vesselPad;
}
`;
const copy=['ARGO','NPRX 031217','18600 L','17','NORTH PIER','3083','2204','BRAKE','603','VAULT'];
// Pre-stamp the seven rows of each word in reading order, including
// the one-column gaps. One indexed load returns any ink bit. Keep the
// immutable masks outside the shader function so all callers share them.
const press=[],heads=[];
for(const word of copy){
 const width=word.length*6-1,start=press.length;
 heads.push((start<<7)|width);
 for(let i=0;i<width*7;i++) {
  const x=i%width,y=6-Math.floor(i/width);
  const row=glyph[word[Math.floor(x/6)]]?.[y]||0;
  const bit=x%6<5?(row>>(4-x%6))&1:0;
  const slot=start+(i>>5);
  press[slot]=((press[slot]||0)|(bit<<(i&31)))>>>0;
 }
}
const stamp=words=>'array<u32,'+words.length+'>('+words.map(x=>x+'u').join(',')+')';
export const tankSkin=`
const wagonHeads=${stamp(heads)};
const wagonPrint=${stamp(press)};
fn wagonType(p:vec2f,cap:f32,word:u32,px:f32)->f32{
 let layoutWord=wagonHeads[word];
 let span=layoutWord&127u;
 let cell=p/vec2f(cap*.125,cap/7.)+vec2f(f32(span)*.5,3.5);
 if(any(cell<vec2f(0.))||cell.y>=7.||cell.x>=f32(span)||px>.264*cap){return 0.;}
 let bit=u32(cell.y)*span+u32(cell.x);
 let print=wagonPrint[(layoutWord>>7u)+(bit>>5u)];
 return f32((print>>(bit&31u))&1u)*(1.-smoothstep(.084,.235,px/cap));
}
fn wagonSkin(baseQ:vec3f,n:vec3f,m:u32,marks:u32,px:f32,grain:f32,wear:f32)->Finish{
 let q=baseQ-vesselPad;let profile=(marks>>5u)&31u;
 let id=(marks>>13u)&8191u;
 let az=abs(q.z);let ax=abs(q.x);
 let navy=vec3f(.012,.031,.056);
 let red=vec3f(.536,.021,.009);
 let pearl=vec3f(.802,.788,.675);
 let ochre=vec3f(.794,.36,.014);
 let ash=vec3f(.019,.021,.024);
 let fuzz=min(.04,.0021+px*.51);
 var p=pearl;var normal=n;var f0=vec3f(.046);var rough=.356;
 // No two printed rectangles overlap. Resolve the word once, then
 // stamp it in the original cylinder coordinates before weld shading.
 var label=0u;
 var at=vec2f(0.);
 var capHeight=0.;
 var dye=pearl;
 var weld=0.;
 if(profile==30u){
  // A refrigerated box car. The floor, corrugated walls, specular
  // roof and fasteners all use the box's own material coordinates.
  let v=q.x+12.3375;
  let onSide=az>1.337;
  let u=select(q.z,v,onSide);
  let top=q.y>1.364;
  let roof=fract(v*2.17);
  let rib=fract((u+.023)*4.29)-.5;
  let rail=max(abs(q.y+.025)-1.218,abs(u)-select(1.19,5.39,onSide));
  let groove=(1.-smoothstep(.052,.072+fuzz,abs(rib*.233)))*.45;
  let bright=.354+.283*smoothstep(-.29,.13,rib)+.068*grain;
  let colour=select(vec3f(.197,.236,.287)*(.87+.22*roof),vec3f(.019,.089,.172)*bright,rail<0.&&!top);
  p=colour*(1.-.183*groove);
  if(top){
   let ridge=1.-smoothstep(.011,.014+fuzz,abs(roof-.5)*.461);
   p*=.77+.32*ridge-.39*smoothstep(.013,.054,abs(roof-.59))*.39;
  }else if(onSide){
   let a=vec2f(v*sign(q.z),q.y);
   if(abs(a.x)<2.68&&abs(a.y-.04)<.47){p=navy;}
   label=4u;at=a-vec2f(0.,.038);capHeight=.451;
   if(abs(abs(a.x)-4.94)<.219&&abs(a.y+.674)<.165){p=ochre;}
  }
  rough=.49;f0=vec3f(.062);
 }else{
  let axial=max(0.,ax-4.725);
  let radial=length(q.yz);
  var cyl=vec3f(sign(q.x)*axial*4.722,q.yz);
  let cap=profile==28u;
  let outer=radial>1.343||cap;
  if(dot(cyl,cyl)>.0001){
   let R=normalize(flightNormal(normalize(cyl),id));
   let facing=dot(n,R);
   if(abs(facing)>.084||cap){normal=select(-R,R,facing>0.||cap);}
  }
  let side=sign(q.z);let theta=atan2(q.y,max(.0001,az));
  let uv=vec2f(q.x*side,theta*1.4125);
  let line=abs(fract(q.x/2.278+.5)-.5)*2.278;
  let belt=abs(ax-2.81);
  let lip=min(line,abs(ax-4.526));
  let welder=1.-smoothstep(.0036,.0062+fuzz,lip);
  let shoulder=1.-smoothstep(.009,.031+fuzz,lip);
  let drip=cloudN(vec2f(uv.x*22.89,uv.y*.571));
  let stain=(.67+.44*drip)*smoothstep(.06,1.781,-uv.y);
  let oxide=smoothstep(.56,.77,drip*.78+.22*grain)*smoothstep(.73,2.1,abs(uv.y));
  p=mix(pearl,vec3f(.252,.184,.107),.41*stain+.49*oxide);
  p*=.925+.077*grain+.099*wear-.25*shoulder;
  if(!outer&&profile==26u){p=vec3f(.022,.027,.033);rough=.72;}
  else if(profile==27u||profile==29u){
   p=select(vec3f(.133,.106,.081),red,profile==29u);
   let edge=abs(belt-.125);
   if(profile==29u){p=mix(p,vec3f(.835,.681,.391),1.-smoothstep(.006,.009+fuzz,edge));}
   p*=.842+.141*grain;
   f0=vec3f(.091);rough=.333;
  }else if(cap){
   let ring=abs(radial-1.124);
   let angle=atan2(q.y,q.z);
   let stud=vec2f(radial-1.257,(fract(angle*4.4563384+.5)-.5)*.282);
   let bolt=1.-smoothstep(.009,.018+fuzz,length(stud));
   p=mix(p,vec3f(.264,.211,.146),bolt);
   p=mix(p,vec3f(.249,.237,.218),1.-smoothstep(.009,.015+fuzz,ring));
   let a=vec2f(-q.z*sign(q.x),q.y);
   if(abs(a.y+.64)<.11){p=mix(p,red,.74);}
   label=3u;at=a-vec2f(0.,.022);capHeight=.708;dye=navy;
  }else if(outer){
   // The sign is painted into the sheet. It cannot float in front
   // of an opening, even after that sheet breaks free and rolls.
   let left=uv.x<0.;
   let x=abs(uv.x);
   let field=vec2f(x-1.641,uv.y-.186);
   if(abs(uv.y+.732)<.043||abs(uv.y+.84)<.014){p=red;}
   if(belt<.22&&belt>.165){p=ash;}
   let copy=vec2f(uv.x+1.578,uv.y-.122);
   let badge=abs(field.x)+abs(field.y);
   if(!left&&badge<.537){
    p=mix(navy,red,smoothstep(.0,.016,field.y+.165));
    if(abs(badge-.458)<.023){p=pearl;}
    let flame=abs(field.x+.061*sin(field.y*15.))+.53*abs(field.y-.071);
    if(flame<.137){p=ochre;}
    label=6u;at=field+vec2f(0.,.228);capHeight=.103;
   }
   // The two lines end at y=-.226 and start at y=-.1385.
   if(left&&x<3.14){
    if(uv.y<-.18){label=4u;at=copy+vec2f(0.,.419);capHeight=.142;dye=red;}
    else{at=copy-vec2f(.112*copy.y,0.);capHeight=.521;dye=navy;}
   }
   if(x>3.14&&x<4.28&&abs(uv.y-.02)<.391){
    if(left){
     let a=uv-vec2f(-3.702,.036);
     p=navy;
     label=3u;at=a;capHeight=.467;
    }else if(uv.y<-.151){p=ochre;}
    else{
     // The lower serial stops at .003 and the upper starts at .1295.
     let upper=uv.y>.06;
     label=select(2u,1u,upper);capHeight=select(.124,.129,upper);
     at=uv-select(vec2f(3.6,-.059),vec2f(3.7,.194),upper);dye=ash;
    }
   }
  }
  weld=.57*welder;
  let edge=flightNormal(vec3f(1.,0.,0.),id);
  normal=normalize(normal+edge*((welder-.32*shoulder)*.061+.014*(grain-.5)));
  rough+=grain*.047+.159*stain+.144*oxide;
 }
 if(capHeight>0.){p=mix(p,dye,wagonType(at,capHeight,label,px));}
 if(profile!=30u){p=mix(p,vec3f(.303,.279,.241),weld);}
 if((marks&1024u)!=0u){p*=.65;rough=.69;}
 return Finish(normal,p,vec3f(0.),f0,rough);
}
`;
