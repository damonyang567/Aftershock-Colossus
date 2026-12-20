// Markings live in the skin, never on a second coplanar face.
export const jetPaint=`
fn stencil09(uv:vec2f,aa:f32)->f32{
 let p=uv-vec2f(.0,.51);
 let digit=p.x>.0;
 let a=vec2f(abs(p.x)-.313,p.y);
 let outer=max(abs(a.x)-.242,abs(a.y)-.495);
 var hole=max(abs(a.x)-.104,abs(a.y)-.34);
 if(digit){
  hole=min(max(abs(a.x)-.104,abs(a.y-.217)-.123),max(a.x-.099,abs(a.y+.219)-.118));
 }
 let clip=abs(a.x)+abs(a.y)-.641;
 return 1.-smoothstep(-aa,aa,max(max(-hole,clip),outer));
}
fn jetSurface(c:VertexOutput)->vec3f{
 let id=u32(round(c.gear.x));let p=c.local;let x=abs(p.x);let z=p.z;
 let plane=id==5u;let vertical=id==13u;let plate=id==1u||id==2u||plane||vertical;
 let edge=id==3u||id==7u||id==8u;
 let t=camera.time;let view=normalize(camera.at-c.at);
 var n=normalize(c.n);
 n=select(-n,n,dot(n,view)>0.);
 let sampleUV=select(vec2f(p.x+.19*p.y,z-.581*x+.3*p.y),vec2f(z,p.y),vertical);
 let texel=clamp(length(fwidth(sampleUV))*.698,.00041,.769);
 let detail=1.-smoothstep(.009,.045,texel);
 let salt=cloudN(sampleUV*182.+53.)-.47;
 let grime=cloudN(sampleUV*vec2f(7.837,3.67)+9.4)-.516;
 let drag=cloudN(sampleUV*vec2f(63.14,6.826)-9.52)-.517;
 let ash=vec3f(.021,.031,.046);let trim=vec3f(.772,.086,.025);
 let chalk=vec3f(.819,.822,.747);
 var coat=array<vec3f,16>(
  ash,vec3f(.311,.367,.397),vec3f(.127,.174,.205),vec3f(.218,.239,.232),
  vec3f(.176,.249,.299),vec3f(.315,.37,.394),vec3f(.022,.027,.034),vec3f(.179,.164,.151),
  vec3f(.032,.021,.019),ash,trim,chalk,trim,vec3f(.134,.171,.204),vec3f(.1),chalk)[min(15u,id)];
 let fw=max(.001,texel);
 if(plate){
  let sidelong=vec2f(z-.51*p.y,x+.687*p.y+.21*z);
  let uv=select(select(sidelong,vec2f(x,z-.711*x),plane),vec2f(z-.711*p.y,p.y),vertical);
  let tile=uv*select(vec2f(1.271,1.62),vec2f(.793,1.161),plane);
  let joint=abs(fract(tile+.5)-.5);
  let groove=min(joint.x,joint.y);
  let lip=1.-smoothstep(.002,.007+texel,groove);
  let screw=length(vec2f(groove-.027,(fract(select(uv.x,uv.y,joint.x<joint.y)*11.3)-.5)*.093));
  let variation=fract(sin(dot(floor(tile),vec2f(78.241,191.824)))*429.39);
  coat*=.944+.087*variation+.144*grime+.096*drag;
  if(plane){
   let a=z-.618*x-.908;
   let tip=abs(x-5.116);
   let chevron=abs(abs(a+.611*abs(x-3.69))-.479);
   let stripe=1.-smoothstep(.086,.097+fw,tip);
   let stripe2=1.-smoothstep(.015,.026+fw,abs(tip-.183));
   let disk=length(vec2f(x-3.708,z-1.961));
   let marker=1.-smoothstep(.028,.035+fw,abs(disk-.405));
   let arrow=(1.-smoothstep(.06,.071+fw,chevron))*(1.-smoothstep(.27,.294,abs(x-3.69)));
   coat=mix(coat,ash,(1.-smoothstep(.491,.52+fw,disk))*.896);
   coat=mix(coat,chalk,clamp(stripe2+marker+arrow,0.,1.));
   coat=mix(coat,trim,stripe);
   coat*=1.-c.gear.y*.12;
  }else if(vertical){
   let cowl=z-.39*p.y;
   let stripe=1.-smoothstep(.051,.063+fw,abs(p.y+z*.19-3.675));
   var uv09=vec2f((z-4.43-(p.y-2.)*.39)*1.34,p.y*1.39-2.189);
   uv09.x*=select(1.,-1.,dpdx(uv09.x)*dpdy(uv09.y)>dpdy(uv09.x)*dpdx(uv09.y));
   let ink=stencil09(uv09,fw*1.57);
   let code=(1.-smoothstep(.024,.032+fw,abs(p.y-1.317)))*(1.-smoothstep(.432,.45+fw,abs(z-4.11)));
   coat=mix(coat,ash,smoothstep(4.118,4.163,cowl)*.58);
   coat=mix(coat,trim,stripe);
   coat=mix(coat,chalk,clamp(ink+code,0.,1.));
  }else{
   let flip=1.-smoothstep(.033,.043+fw,abs(abs(z+1.41)-.078));
   let line=1.-smoothstep(.016,.022+fw,abs(x-.736+.077*z));
   coat=mix(coat,trim,flip*smoothstep(.848,1.29,x));
   coat=mix(coat,chalk,line*(1.-smoothstep(.466,.494,abs(z+1.19))));
  }
  coat*=1.-lip*(.061+.447*detail)-detail*.561*(1.-smoothstep(.004,.008+texel,screw));
 }else if(edge){
  let r=atan2(p.y+.061,x-.874+.00003);
  let groove=smoothstep(.935,.996,cos(r*20.))*(1.-smoothstep(.04,.098,fw));
  coat*=mix(vec3f(.86,1.024,1.16),vec3f(1.21,.81,.59),smoothstep(3.76,5.36,p.z));
  coat*=1.+.036*c.gear.y+.089*grime+.046*sin(r*18.)-.4*groove;
 }
 let ndv=clamp(dot(n,view),0.,1.);
 let fresnel=pow(1.-ndv,4.29);
 let incidence=max(0.,dot(n,cityFxSun.xyz));
 let spec=max(0.,dot(n,normalize(cityFxSun.xyz+view)));
 let eve=nightfall();
 let direct=sunlit(c.at+n*.074,n)*sunlightPower()*vec3f(2.15,1.848,1.57);
 let hemi=mix(vec3f(.312,.427,.593),vec3f(.049,.078,.135),eve)*(.887+n.y*.413);
 let shine=mix(.054,.437,select(0.,1.,edge));
 let sky=reflect(-view,n);
 let fresh=1.+.122*salt*detail+.082*grime;
 let bodyShade=smoothstep(1.17,2.91,x);
 let occlusion=select(1.,mix(.556,1.,bodyShade),plane)*select(1.,mix(.49,1.,smoothstep(.525,1.599,p.y)),vertical);
 var rgb=coat*fresh*(hemi*occlusion+incidence*direct+firelight(c.at,n)*.18);
 rgb+=direct*(pow(spec,select(61.,194.,edge))*shine+pow(spec,11.)*.021);
 rgb+=hemi*(fresnel*.17+select(.0,.056,edge));
 if(id==4u){
  let gold=vec3f(.967,.601,.255);let silver=vec3f(.497,.708,.814);
  rgb=vec3f(.016,.024,.029)+skyWash(sky)*mix(silver,gold,.295+.687*fresnel)*(.366+.528*fresnel);
  rgb+=direct*pow(spec,361.)*1.94;
 }
 if(id==8u||id==9u){
  let radial=length(vec2f(x-.874,p.y+.061));
  let phi=atan2(p.y+.061,x-.874+.00003);
  let ring=1.-smoothstep(.009,.018,abs(radial-.296));
  let slat=.702+.287*cos(20.*phi+sin(t*14.));
  let glow=c.drive.x*(.943+.074*sin(133.*t+p.x*67.));
  if(id==9u){
   rgb=mix(vec3f(15.2,5.79,1.118),vec3f(5.846,.756,.076),smoothstep(.165,.516,radial))*glow*(slat+.61*ring);
  }else{
   rgb+=vec3f(3.63,.445,.061)*glow*slat*(1.-smoothstep(4.88,5.591,z));
  }
 }
 if(id==11u||id==12u){
  let light=select(vec3f(12.1,.161,.026),vec3f(.027,8.91,1.28),p.x>0.);
  let white=vec3f(12.24,10.8,9.16);
  let flash=select(.088,1.,fract(t*1.453)<.106);
  rgb=select(light,white*flash,id==12u||p.y>2.81);
 }
 return rgb;
}
`;
