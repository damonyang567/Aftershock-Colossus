// The exhaust, stampings and gear cases live in the original die
// coordinate system. After a cut, every bolt travels with its flange.
export const floorFinish=`
fn underpan(m:u32)->bool{return m==11u||m==29u||m==36u;}
fn undercoat(q:vec3f,frame:vec4f,id:u32,n:vec3f,m:u32,px:f32,grain:f32,r:f32,hit:bool)->Finish{
 let x=q.x;let z=abs(q.z);
 let gearCase=m==29u;
 let silencer=m==36u&&x< -1.29;
 let pipe=m==11u&&abs(q.z-.406)<.036&&q.y<.233&&q.y>.174;
 let sill=abs(z-.493);
 let ceiling=smoothstep(.233,.303,q.y);
 let support=min(abs(abs(x+.006)-1.831),abs(abs(x+.242)-.482));
 let crevice=min(support-.048,sill-.054);
 let shade=1.-ceiling*(.59*(1.-smoothstep(.0,.126,crevice))+.084);
 let rust=clamp(.57+grain*.41+r*.76+select(.0,.25,hit),.0,1.);
 var albedo=mix(vec3f(.046,.055,.066),vec3f(.097,.071,.048),rust*rust);
 var spec=vec3f(.061);
 var rough=.638;
 var bump=vec2f(0.);
 var pad=vec2f(fract((x+.172)*2.91)-.5,sill*2.91)*.3436426;
 if(gearCase){
  // Heavy sand castings, ribbed in the direction of the drive shaft.
  let rings=fract((x+.017)*16.)-.5;
  let raised=1.-smoothstep(.13,.18+px*12.,abs(rings));
  let cap=length(vec2f(x+1.426,q.z));
  let rounding=smoothstep(.129,.187,cap);
  bump.x=.467*raised*sign(rings)+.376*(x+1.426)*(1.-smoothstep(.13,.191,cap));
  bump.y=.32*sign(q.z)*smoothstep(.112,.166,z);
  albedo=vec3f(.101,.103,.096)*(.699+raised*.396+rounding*.118-.233*rust);
  spec=vec3f(.183);
  rough=.521;
  pad=vec2f((fract((x+.046)*7.)-.5)/7.,z-.129);
 }else if(m==36u||pipe){
  // Rolled stainless walls with lapped seams and two clamp straps.
  let mid=select(sign(q.z)*.316,.456,silencer);
  let uv=select((q.z-mid)*select(17.5,7.7,silencer),(q.z-.406)*35.,pipe);
  let shoulder=smoothstep(.61,.98,abs(uv));
  let ring=select(abs(abs(x+1.65)-.1875),abs(fract((x+.204)*1.342)-.5)*.745,pipe);
  let strap=1.-smoothstep(.012,.022+px,ring);
  let corrugation=fract(x*27.66)-.5;
  let rib=(1.-smoothstep(.09,.136+px*24.,abs(corrugation)))*(1.-smoothstep(.004,.028,px));
  albedo=mix(vec3f(.197,.183,.153),vec3f(.152,.155,.157),shoulder);
  albedo*=.97+.17*rib-.48*strap-.18*rust;
  bump=vec2f(sign(corrugation)*rib*.373,clamp(uv,-1.,1.)*select(.153,.866,silencer||pipe));
  spec=mix(vec3f(.446,.397,.32),vec3f(.136),strap);rough=.362+.063*r;
  pad=vec2f(10.);
 }else{
  let ridge=(fract((z-.016)*10.83)-.5);
  let flute=smoothstep(.179,.284,abs(ridge))*(1.-smoothstep(.003,.039,px))*ceiling;
  bump.y=sign(q.z)*sign(ridge)*.37*flute;
  let joint=1.-smoothstep(.0015,.005+px,min(sill,abs(support-.046)));
  albedo*=(.917+.26*flute)*(1.-.481*joint);
  let dust=smoothstep(.436,.822,z)*(.344+.265*grain);
  albedo=mix(albedo,vec3f(.13,.101,.079),dust);
 }
 let dd=length(pad);
 let blur=max(.001,px*.56);
 let nut=(1.-smoothstep(.011,.015+blur,dd))*(1.-smoothstep(.014,.059,px));
 let pit=1.-smoothstep(.017,.024+blur,dd);
 albedo=mix(albedo*(1.-.67*pit),vec3f(.263,.248,.217),nut);
 let flange=clamp(.67+grain*.169+r*.119,.38,1.03);
 let down=surfaceVector(vec3f(0.,-1.,0.),frame,id);
 let curve=surfaceVector(vec3f(bump.x,0.,bump.y),frame,id);
 let normal=normalize(n+curve*max(0.,dot(n,down)));
 return Finish(normal,albedo*flange*shade,vec3f(.0),mix(spec,vec3f(.383),nut),rough-.203*nut);
}
`;
