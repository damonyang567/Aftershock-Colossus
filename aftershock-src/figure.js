// A person on the pavement or at a wheel: sixteen rigid joints carry a
// table of corners (games/tailor.js). crowd.js draws those who stand tall
// in the picture, company.js everyone else, and all of them plainly in the
// mirrors, walkerShade.js their shadows. 'row' is the person's place in the
// frames, 'first' may send them away before their corners are worked out,
// 'last' moves a corner, and 'views' are the pictures that the part is in.
export const figure=({table,corners,row,first='',last='',views})=>`
var<storage,read> ${table}:array<vec4f>;
var<storage,read> pedestrianFrames:array<mat4x4f>;
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,@interpolate(flat) dye:vec4f,@interpolate(flat) trim:u32,@interpolate(flat) person:vec2u}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let row=2u*(v.vertexIndex%${corners}u);let entry=u32(${row})*20u;
${first} let p=${table}[row];let a=${table}[row+1u];
 let m=pedestrianFrames[entry+u32(p.w)];
 var o:VertexOutput;
 o.trim=u32(a.w);o.person=vec2u(u32(p.w),u32(pedestrianFrames[entry][2].w));
 var local=p.xyz;var outward=a.xyz;
 // The relaxed hands of a walker reach past the palm. A seated
 // person's fingers wrap inside the steering rim, with the heel
 // of the hand just outside it. Leave the wrist and cuff in place.
 if(o.person.y>=8u&&o.trim==3u&&(p.w==9.||p.w==11.)){
  let side=select(-1.,1.,p.w==11.);
  let palm=smoothstep(.249,.322,-p.y);
  let turn=smoothstep(.322,.4,-p.y);
  local.x+=side*(.026*palm-.059*turn);
  local.y+=.056*turn;
  let axis=normalize(vec2f(1.-turn*1.78,side*turn*(.63+2.61*(1.-turn))));
  outward=vec3f(dot(a.xy,axis),dot(a.xy,vec2f(-axis.y,axis.x)),a.z);
 }
 o.at=(m*vec4f(local,1.)).xyz;o.q=p.xyz;
 o.n=(m*vec4f(outward,0.)).xyz;
 if(o.person.y>=8u){
  let body=u32(pedestrianFrames[entry][0].w);
  if(body!=0u){
   let t=cityFxFrames[body];
   o.at=(t*vec4f(o.at,1.)).xyz;o.n=(t*vec4f(o.n,0.)).xyz;
  }
 }
 o.dye=pedestrianFrames[entry+16u+(o.trim>>2u)][o.trim&3u];
${last} return o;
}
fn streetLight(c:VertexOutput)->vec4f{
 let v=normalize(camera.at-c.at);
 let geo=normalize(c.n);let outward=select(-geo,geo,dot(v,geo)>=0.);
 let fabric=(c.trim==0u||c.trim==1u||c.trim==5u||c.trim==9u||c.trim==10u);
 let skin=c.trim==3u||c.trim==12u;
 let glass=c.trim==8u;
 let q=c.q.xz+c.q.y*vec2f(.713,.937);
 let size=clamp(length(fwidth(q))*.43,.0002,.025);
 let close=min(1.,.0038/size);
 let grain=cityFxHash(floor(q*524.))-.5;
 let rib=sin(221.*q.x)*sin(161.*q.y+q.x*386.);
 let warp=cloudN(q*21.);
 let crease=sin(dot(c.q,vec3f(23.,96.,-34.))+warp*5.);
 let fold=sin(dot(c.q,vec3f(-30.,53.,22.))+warp*2.65);
 let wear=select(.019,.11,fabric);
 let disturbance=wear*(crease*.42+fold*.65+rib*close*.37);
 let n=normalize(outward+vec3f(0.,1.,0.)*disturbance+vec3f(.53,-.68,.631)*grain*wear*close);
 let joint=c.person.x;let id=c.person.y;
 let ax=abs(c.q.x);let y=c.q.y;let z=c.q.z;
 var dye=c.dye.rgb;
 var cavity=1.;
 if(fabric){
  dye*=.769+.423*warp+.075*fold+.047*crease+close*(.212*grain+.076*rib);
  if(joint==0u&&c.trim==0u){
   let front=smoothstep(.053,.101,z);
   let zip=1.-smoothstep(.0027,.004+size,ax);
   let lapel=(y-.37)*.337;
   let hem=1.-smoothstep(.002,.004+size,abs(y+.038));
   let coat=id==2u||id==4u||id==7u;
   let inside=smoothstep(ax,ax+.009+size,lapel)*front;
   let edging=1.-smoothstep(.001,.003+size,abs(ax-lapel-.014));
   let zipColor=select(vec3f(.026,.023,.021),vec3f(.45,.253,.076),id==0u);
   let pocket=1.-smoothstep(.0024,.004+size,abs(y-.079-(ax-.068)*.652));
   let seam=front*pocket*smoothstep(.063,.073,ax)*(1.-smoothstep(.142,.15,ax));
   dye=mix(dye,zipColor,zip*front*(1.-smoothstep(.31,.42,y))*.82);
   dye*=1.-.437*hem-.57*seam;
   dye*=1.-edging*front*select(.123,.428,coat);
   let shirt=select(vec3f(.039,.049,.051),vec3f(.589,.579,.481),id==0u||id==2u);
   dye=mix(dye,shirt,inside);
   if(id>=8u){
    // Woven belt from the outer shoulder to the inner buckle.
    let edge=abs(c.q.x-.553*(y-.245));
    let belt=front*(1.-smoothstep(.021,.024+size,edge));
    let selvedge=1.-smoothstep(.001,.002+size,abs(edge-.017));
    let weave=sin(1305.*y-720.*c.q.x)*close;
    dye=mix(dye,vec3f(.019,.023,.025)*(.81+.74*selvedge+.24*weave+.23*grain),belt);
   }
   if(id==0u){
    let tie=front*(1.-smoothstep(.012,.016+size,ax))*smoothstep(.356,.401,y);
    dye=mix(dye,vec3f(.023,.017,.014),tie);
    let tape=front*(1.-smoothstep(.001,.0023+size,abs(ax-.054)))*smoothstep(.025,.102,y);
    dye=mix(dye,zipColor,tape*.7);
   }
   cavity*=.95-.36*smoothstep(.127,.198,ax)-.21*smoothstep(.467,.545,y);
  }
  if(joint>=8u&&joint<=11u){
   let toward=select(1.,-1.,joint>=10u);
   cavity*=1.-.44*smoothstep(.012,.079,toward*c.q.x);
   if((joint&1u)==1u){cavity*=.73+.27*smoothstep(.003,.112,abs(y));}
  }
  if(c.trim==1u){cavity*=.74+.26*smoothstep(.012,.277,abs(y));}
 }
 if(joint==1u&&skin){
  let lids=exp(-min(26.,pow(abs((ax-.032)*33.),2.)+pow(abs((y-.089)*66.),2.)));
  let brow=smoothstep(.011,.094,y);
  cavity*=(.6+.4*smoothstep(-.04,.019,y))*(1.-.423*lids);
  if(id==0u||id==1u||id==6u||id==7u){cavity*=1.-.48*brow;}
  let beard=id==2u||id==3u||id==6u||id==9u;
  if(beard){
   let chin=smoothstep(-.014,-.001,y)*smoothstep(-.011,.035,z);
   let jaw=chin*(1.-smoothstep(.0,.013,y-.013-ax*.659-grain*.006));
   let lip=(1.-smoothstep(.003,.007,abs(y-.045)))*(1.-smoothstep(.019,.029,ax));
   dye=mix(dye,vec3f(.042,.025,.017),max(jaw,lip)*(.751+grain*.127));
  }
  dye*=.94+.117*warp+.068*grain*close;
 }
 if(c.trim==4u){
  let strands=sin(c.q.x*1012.+c.q.z*601.+sin(y*32.)*7.);
  dye*=.79+.54*warp+.52*grain*close+.271*strands*close;
 }
 if(joint==1u&&c.trim==6u){dye*=.31;}
 let key=sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let fill=daylightIrradiance(n)*(.851-.767*nightfall())+vec3f(.122,.097,.081)*(.91-.64*n.y);
 let wrap=select(.087,.198,skin);
 let dl=max(0.,(dot(cityFxSun.xyz,n)+wrap)/(1.+wrap));
 let dawn=vec3f(1.74,1.487,1.219)*key;
 let grit=mix(.49,1.,smoothstep(.13,.91,c.at.y));
 let base=dye*grit*(fill*cavity+dl*dawn*mix(.52,1.,cavity)+firelight(c.at,n));
 let facing=max(0.,1.-dot(v,n));
 let gloss=select(select(42.,132.,glass),19.,fabric);
 let shine=pow(max(.00001,dot(normalize(v+cityFxSun.xyz),n)),gloss);
 let halo=pow(facing,3.);
 let spec=c.dye.w*cavity*(dawn*shine+fill*(.313+.39*max(0.,n.y))*halo);
 let bounce=select(vec3f(0.),vec3f(.031,.041,.051)*(.44+.8*halo),glass);
 return vec4f(aerial(base+spec+bounce,c.at),1.);
}
${views}`;
