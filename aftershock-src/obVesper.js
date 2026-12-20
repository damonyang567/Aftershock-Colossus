// Last Ride Out marketMachine.js and retail/machineFinish.js. One press,
// the current slot and the shared prize atlas. The aftershock launcher
// follows the six original wall and starter weapons in the indexed stream.
import {pressStream} from './outbreak/visual/press/press.js';
import {loadAtlas} from './outbreak/visual/press/mounted.js';
import {offerAtlas,offerWGSL} from './outbreak/visual/parcel/offerAtlas.js';
import {flap,drive} from './outbreak/visual/press/cycle.js';
export const schema={compact:"bool",groups:"u32"};
export const vertexCount=96;
export const instances="obVesper_groups";
export const local=true;
export const pointerEvents="none";
export const bounds=[2.6,3.4,2.6];
export const detailRange=[1,1];
export const pipeline={cullMode:"back"};
export const buffers={obPressControls:drive,obPressFixtures:pressStream,obPressWeapons:loadAtlas,bwOfferArt:offerAtlas};
export const textures={
 obPressGas:{source:"cdn/value.e02b25bc1b791e68902ef8840041886e75a2d8968c6149f1995491ee2dfa699b.webp"},
 obPressPlate:{source:"cdn/value.d5974a4c6dd9114482a98a75a008b63c48cbc171201c5607b4910db6021515a6.webp"},
 obPressFlap:{source:flap}
};
export const shader=offerWGSL+`
var<storage,read> obPressControls:array<vec4f>;
var<storage,read> obPressFixtures:array<u32>;
var<storage,read> obPressWeapons:array<u32>;
fn obPressLoadRow(start:u32)->vec3f{
 return bitcast<vec3f>(vec3u(obPressWeapons[start],obPressWeapons[start+1u],obPressWeapons[start+2u]));
}
fn obPressLoadSample(i:u32,prize:f32)->BwOfferSample{
 if(prize>1.5){
  let j=368764u+9u*i;
  return BwOfferSample(obPressLoadRow(j),obPressLoadRow(j+3u),vec4f(obPressLoadRow(j+6u),8.));
 }
 if(prize>.5){return bwOfferSample(i);}
 // The non-prize models use the same twelve-corner layout as Gale.
 let run=214743u+2u*(i/12u);
 let refInk=obPressWeapons[run+1u];
 var pair=obPressWeapons[run];
 if(i%12u!=0u){pair+=obPressWeapons[308363u+11u*(refInk&65535u)+(i%12u)-1u];}
 let ink=refInk>>16u;
 return BwOfferSample(obPressLoadRow(3u*(pair&131071u)),obPressLoadRow(155427u+3u*(pair>>17u)),vec4f(obPressLoadRow(214527u+3u*ink),8.));
}
fn obPressVector(start:u32)->vec3f{
 return bitcast<vec3f>(vec3u(obPressFixtures[start],obPressFixtures[start+1u],obPressFixtures[start+2u]));
}
fn obPressTurn(p:vec2f,a:f32)->vec2f{return p*cos(a)+vec2f(-p.y,p.x)*sin(a);}
fn obPressPrice(p:vec2f,price:i32)->f32{
 let glyphs=array<u32,16>(31599u,11415u,29671u,29647u,23497u,31183u,31215u,29257u,31727u,31695u,31716u,29842u,31183u,31140u,23407u,18727u);
 let q=p*vec2f(142.,-130.)+vec2f(select(15.5,7.5,price==0),2.5);
 let cell=vec2i(floor(q));let i=cell.x/4;let x=cell.x%4;
 if(cell.x<0||i>7||x==3||cell.y<0||cell.y>4||i==4){return 0.;}
 var glyph:i32;
 if(price==0){
  if(i>3){return 0.;}
  glyph=min(13+i,15);
 }else if(i<4){glyph=price/vec4i(1000,100,10,1)[i]%10;}
 else{glyph=5+i;}
 let lit=f32((glyphs[glyph]>>u32(14-cell.y*3-x))&1u);
 return lit*(1.-smoothstep(.31,.56,length(fract(q)-.5)));
}
fn obPressGrain(p:vec2f)->f32{
 var q=fract(p.xyx*vec3f(.1031,.1030,.0973));q+=vec3f(dot(q,q.yzx+33.33));
 return fract((q.x+q.y)*q.z);
}
fn obPressField(p:vec2f)->f32{
 let a=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(obPressGrain(a),obPressGrain(a+vec2f(1.,0.)),f.x),mix(obPressGrain(a+vec2f(0.,1.)),obPressGrain(a+1.),f.x),f.y);
}
// finish.js uses five enamel palettes, plus the plain uncoated layer.
fn obPressGlowPalette(tier:f32)->vec3f{
 if(tier<.5){return vec3f(1.,.62,.344);}
 if(tier<1.5){return vec3f(.64,.235,1.19);}
 if(tier<2.5){return vec3f(.055,1.17,1.72);}
 if(tier<3.5){return vec3f(1.95,.14,.048);}
 if(tier<4.5){return vec3f(.39,1.63,.095);}
 return vec3f(2.1,1.32,.26);
}
fn obPressEnamel(st:vec2f,tier:f32)->vec4f{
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
 let band=obPressField(q*.018+1.43*obPressField(q*.009)+.085*obPressField(q*.107));
 let enamel=mix(body*.105,body,smoothstep(.31,.47,band));
 return vec4f(mix(enamel,rim,smoothstep(.49,.59,band)),band);
}
struct VertexOutput {at:vec3f,p:vec3f,n:vec3f,base:vec3f,mark:vec3f}
fn vertex(v:VertexInput,k:Thing,group:u32)->VertexOutput{
 var c:VertexOutput;
 let i=group*96u+v.vertexIndex;
 let cut=vec4u(obPressControls[6]);
 if(i>=cut.w){
  let load=obPressControls[5];
  let corner=i-cut.w;
  if(corner>=u32(load.y)){return c;}
  let h=obPressLoadSample(u32(load.x)+corner,load.z);
  let travel=obPressControls[2];let work=obPressControls[4];
  let body=vec3f(h.point.z,h.point.y,-h.point.x)*travel.y+vec3f(travel.z,0.,0.);
  let localP=vec3f(body.x,obPressTurn(body.yz,work.w))*work.z+vec3f(0.,work.xy);
  c.at=toWorld(localP/8.,k);c.p=h.point;c.base=h.tint.rgb;c.mark=vec3f(8.,.39,4.);
  c.n=worldNormal(vec3f(h.axis.z,obPressTurn(vec2f(h.axis.y,-h.axis.x),work.w)),k);
  return c;
 }
 let part=u32(i>=cut.x)+u32(i>=cut.y)+u32(i>=cut.z);
 let slot=select(part+1u,u32(obVesper_compact(k)>.5),part==0u);
 let corner=i-vec4u(0u,cut.xyz)[part];
 // Full and phone share the same Vesper paint, mark and vector tables.
 let first=array<u32,5>(254599u,327480u,350588u,350606u,352712u);
 let pair=obPressFixtures[first[slot]+(corner>>1u)];
 let id=(pair>>((corner&1u)*16u))&65535u;
 let fields=obPressFixtures[158051u+id];
 let finish=(obPressFixtures[222416u+(id>>1u)]>>((id&1u)*16u))&65535u;
 var p=obPressVector(3u*(fields&65535u));var n=obPressVector(105129u+3u*(fields>>16u));
 c.p=p;c.base=obPressVector(157878u+3u*(finish&255u));
 let mark=157959u+2u*(finish>>8u);
 c.mark=vec3f(bitcast<vec2f>(vec2u(obPressFixtures[mark],obPressFixtures[mark+1u])),f32(part));
 if(part==1u){
  let angle=obPressControls[0].w;
  p=vec3f(obPressTurn(p.xy,angle)+vec2f(.393,1.661),p.z+.407);
  n=vec3f(obPressTurn(n.xy,angle),n.z);
 }else if(part==2u){
  p.z+=obPressControls[1].w;
 }else if(part==3u){
  let angle=obPressControls[2].w;
  if(obPressControls[3].w<=0.){p=vec3f(0.);}
  p=vec3f(p.x,obPressTurn(p.yz,angle))+vec3f(-.66,2.26,.27);
  n=vec3f(n.x,obPressTurn(n.yz,angle));
 }
 c.at=toWorld(p/8.,k);
 c.n=worldNormal(n,k);
 return c;
}
fn obPressCoat(p:vec3f,normal:vec3f,dye:vec3f,spec:vec2f,view:vec3f)->vec3f{
 let soft=obPressControls[5].w;
 let t=obPressControls[0].x*(1.-soft);
 let power=obPressControls[0].y*(1.-.38*soft);let night=nightfall();
 let upgrade=obPressControls[1].xyz;let travel=obPressControls[2].xyz;
 let front=obPressControls[3].xyz;
 let glow=obPressGlowPalette(upgrade.y);
 let k=floor(spec.x+.5);
 var base=dye;var N=normalize(normal);let V=normalize(view);

 let uv=vec2f(p.x+.707*p.z,p.y-.52*p.z);
 let grain=obPressGrain(floor(uv*398.))-.5;
 let drag=obPressGrain(floor(uv*vec2f(64.,746.)))-.5;
 let patina=(obPressGrain(floor(uv*141.))-.5)*.25;
 let pit=vec2f(grain,drag)*.17;
 let orange=vec2f(drag,grain)*.13;
 let tangent=normalize(cross(N,select(vec3f(1.,0.,0.),vec3f(0.,1.,0.),abs(N.y)<.97)));
 let metal=f32(k==1.);
 let rough=clamp(spec.y+patina*.86+drag*.35,.075,.91);
 var bump=(.28*pit+.16*orange)*(.31+rough*2.2);
 if(k==3.){bump*=.085;}
 N=normalize(N+tangent*bump.x+cross(N,tangent)*bump.y);
 let R=reflect(-V,N);

 let panorama=daylightIrradiance(R)*mix(.11,.053,rough);
 let env=panorama*(.42+3.65*smoothstep(-.15,.44,R.y));
 let L=normalize(cityFxSun.xyz);
 let nl=max(0.,dot(N,L));let nv=max(.001,dot(N,V));
 let xy=p.xy-vec2f(-.147,1.45);
 let rim=length(xy);
 let right=vec3f(front.z,0.,-front.x);
 let offset=vec2f(dot(right,V),V.y);
 var q=xy/.341;let r=length(q);
 q-=clamp(offset,vec2f(-.72),vec2f(.72))*.115*(1.-smoothstep(.12,1.,r));
 let a=atan2(q.y,q.x);
 var drift=.04*sin(3.*a+1.72*t+.9*sin(r*7.+t))+.027*sin(8.*a-t*.85+r*6.);
 drift*=smoothstep(.18,.42,r)*(1.-smoothstep(.87,1.,r))*smoothstep(.03,.18,abs(q.x)+max(0.,q.y));
 q+=vec2f(-q.y,q.x)*drift*(1.+power*.76);
 let gasUV=clamp(vec2f(.5)+q*vec2f(.5,-.5),vec2f(.0008),vec2f(.9992));
 let inkUV=clamp(vec2f(.5+p.x/1.2,1.-(p.y-.12)*.5),vec2f(.001),vec2f(.999));
 var gas=textureSample(obPressGas,repeatSampler,gasUV).rgb;
 var ink=textureSample(obPressPlate,repeatSampler,inkUV).rgb;
 let d=p.z*travel.y+travel.z-travel.x;
 let tier=select(upgrade.y,upgrade.x,d>0.);
 let coat=obPressEnamel(vec2f(p.z+.82*p.x,p.y-.47*p.x+.22*p.z),tier);
 let seam=1.-smoothstep(.004,.025+fwidth(coat.w),abs(coat.w-.487));
 if(k==3.){
  gas=pow(gas,vec3f(2.15))*(1.38+power*1.65+.26*sin(9.*a+t*4.+r*4.));
  let twinkle=smoothstep(.07,.22,r)*pow(.5+.5*cos(a*11.+t*4.),6.);
  gas=mix(gas,glow*dot(gas,vec3f(.48,.88,.54)),power*.74);
  gas+=power*glow*.39*exp(-abs(r-.23)*8.)*(.12+twinkle);
  let edge=smoothstep(.81,1.,r);
  gas*=1.-smoothstep(.996,1.004,r);
  let reflectance=env*(.003+.029*edge+.17*pow(1.-nv,4.))*(1.-night*.81);
  return gas+reflectance+vec3f(.002,.001,.003)*edge;
 }
 if(k==2.){
  let panel=p.xy-vec2f(.393,1.395);
  if(abs(panel.x)<.115&&abs(panel.y)<.031&&dot(N,front)>.9){
   return vec3f(.006,.019,.022)+(.48*glow+.38)*obPressPrice(panel,i32(upgrade.z));
  }
  let enamel=smoothstep(.013,.092,min(ink.g,ink.b)-ink.r);
  ink=mix(ink,vec3f(.68,.734,.724)*dot(ink,vec3f(.18,.51,.31)),enamel);
  base=mix(base,pow(ink,vec3f(2.2)),smoothstep(.54,.91,dot(N,front)));
 }
 if(k>=4.&&k<=6.){
  let lampOn=select(select(1.-power,power,k==5.),1.,k==4.);
  return base*(.19+lampOn*(.81+2.45*nv*nv))+.12*env;
 }
 if(k==7.){return mix(base,glow*1.35,power);}
 if(k==8.){
  let pigment=select(coat.rgb+seam*obPressGlowPalette(tier)*.72,base,tier<.5);
  let scan=(glow+.2)*exp(-abs(d)*97.)*power;
  return pigment*(.38+.49*N.y+.32*power)+env*.068+scan;
 }
 var shadow=.71+.29*smoothstep(.04,.9,p.y);
 if(p.z<.36&&p.y>.57&&p.y<1.04){shadow*=.13+.55*smoothstep(.06,.36,p.z);}
 if(p.z<.411&&p.y>1.06){shadow*=.46+.54*smoothstep(.35,.412,rim);}
 let scuff=clamp(.98+patina*1.14+drag*.64+pit.y*.81+orange.x*.74,.52,1.39);
 base*=scuff;
 let F0=mix(vec3f(.038),base*.86,metal);
 let F=F0+(1.-F0)*pow(1.-nv,5.);
 let H=normalize(V+L);
 let nh=max(0.,dot(N,H));let a2=pow(rough,4.);
 let den=nh*nh*(a2-1.)+1.;
 let D=a2/(3.14159*den*den);
 let smith=pow(rough+1.,2.)*.125;
 let G=.25/((nv*(1.-smith)+smith)*(nl*(1.-smith)+smith));
 let sky=mix(vec3f(.27,.212,.173),vec3f(.67,.81,.99),smoothstep(-.71,.85,N.y));
 let lamp=vec3f(1.,.865,.713)*1.16;
 let diff=base*(1.-metal*.86)*(sky+lamp*nl);
 let gleam=F*env*(1.-rough*.67)+lamp*F0*D*G*nl;
 var rgb=(diff+gleam)*shadow*mix(vec3f(1.),vec3f(.19,.24,.4),night);
 let halo=exp(-abs(rim-.332)*19.);
 let cavity=exp(-abs(p.y-.84)*7.)*(1.-smoothstep(.47,.575,abs(p.x)));
 rgb+=(vec3f(.024,.005,.039)+glow*power*.23)*halo*(.31+abs(N.y));
 let bay=smoothstep(.597,.68,p.y)*(1.-smoothstep(.984,1.023,p.y))*(1.-smoothstep(.5,.55,abs(p.x)));
 let wash=exp(-abs(p.z-.27)*7.)*(.18+.82*max(N.y,0.));
 let flare=exp(-abs(p.x-travel.x)*43.);
 rgb+=mix(vec3f(1.,.42,.12),glow,power)*bay*(.032+.31*wash)*(.15+base);
 rgb+=glow*power*cavity*(.09+base)*(.15+.35*max(N.y,0.)+flare);
 rgb*=1.-.74*exp(-abs(abs(p.x)-.28)*63.-abs(p.y-.678)*87.)*bay;
 let stains=smoothstep(.05,.164,patina-.63*drag);
 rgb*=1.-stains*.37*(.4+.6*smoothstep(.15,.44,p.z));
 rgb+=vec3f(1.,.52,.13)*exp(-length(p.xy-vec2f(.32,1.512))*45.)*.145;
 return max(vec3f(0.),rgb*(1.+.18*rgb)/(1.+rgb*.81));
}
fn fragment(c:VertexOutput)->vec4f{
 let ink=textureSample(obPressFlap,linearSampler,vec2f(c.mark.x,1.-c.mark.y)).rgb;
 let level=obPressControls[3].w;
 let coat=obPressCoat(c.p,c.n,c.base,c.mark.xy,camera.at-c.at);
 return vec4f(aerial(select(coat,ink*level,abs(c.mark.z-3.)<.5),c.at),1.);
}
`;
