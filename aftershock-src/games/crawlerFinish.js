import {bays} from './loadingBays.js';
// Static machine axes in the original survey frame. All material
// coordinates survive a pivot, a replay and a trip across town.
const stations=bays.map(([x,z,s])=>"vec4f("+[x,z,[1,0,-1,0][s],[0,-1,0,1][s]].map(a=>a.toFixed(4)).join(",")+")");
export const crawlerFinish=`
fn crawlerCoat(point:vec3f,normal:vec3f,view:vec3f,m:u32,id:u32,code:u32,
 edge:f32,px:f32,g:f32,grit:f32,small:f32,night:f32)->Finish{
 let bayTable=array<vec4f,${stations.length}>(${stations.join(",")});
 let datum=bayTable[(code>>8u)-1u];
 let dir=datum.zw;
 let crossDir=vec2f(-dir.y,dir.x);
 let xz=point.xz-datum.xy;
 let p=vec3f(dot(xz,dir),point.y-(f32(code&255u)-128.)*.0125,dot(xz,crossDir));
 let az=abs(p.z);
 let mm=clamp(px,.001,.056);
 let pose=cityFxFrames[id];
 let front=pose[0].xyz*dir.x+pose[2].xyz*dir.y;
 let side=pose[0].xyz*crossDir.x+pose[2].xyz*crossDir.y;
 let up=pose[1].xyz;
 let top=dot(normal,up);
 let facing=dot(normal,front);
 let key=cityFxHash(floor(p.xz*11.)+floor(p.y*12.)*3.7);
 var n=normal;
 var pigment=vec3f(.022,.025,.027);
 var spec=vec3f(.097,.093,.086);
 var rough=.583;
 var emit=vec3f(0.);
 let steel=vec3f(.208,.211,.197);
 let polish=vec3f(.483,.466,.409);
 let lip=1.-smoothstep(.002,.009+mm*.61,edge);
 let scuff=smoothstep(.28,.57,.69*grit+.34*g+small+.12*key);
 let chip=lip*smoothstep(-.21,.22,grit+.7*small+.28*g);
 let coat=m==31u||m==23u;
 let track=p.y<1.06&&az>.84&&az<1.59&&abs(p.x)<2.04;
 let blade=p.x>2.39;
 if(coat){
  // Baked yellow enamel, oily grime at the edges of seams, exposed
  // primer and finally bare steel on the corners of the push frame.
  pigment=select(vec3f(.815,.337,.018),vec3f(.872,.411,.033),m==23u);
  spec=vec3f(.048);rough=.301+.094*grit;
  let rub=clamp(chip*.88+scuff*.24,0.,1.);
  pigment=mix(pigment*(1.-.31*lip),mix(vec3f(.143,.067,.022),steel,chip),rub);
  spec=mix(spec,polish,rub*.78);rough+=rub*.22;
  // Reflective chevrons wrap the two shoulders of the counterweight.
  if(p.x< -2.11&&facing<-.8&&p.y>.55&&p.y<1.08){
   let v=abs(fract((az-.69*p.y)*2.52)-.5);
   let stripe=1.-smoothstep(.222-mm*1.7,.222+mm*1.7,v);
   let band=smoothstep(.31,.34,az)*(1.-smoothstep(.928,.952,az));
   pigment=mix(pigment,vec3f(.012,.014,.015),stripe*band*(1.-rub));
  }
  // Black enamel identification plate riveted below the rear grille.
  if(p.x< -2.17&&facing<-.9&&p.y>1.18&&p.y<1.376&&az<.347){
   let st=vec2f(p.z,p.y-1.278);
   let q=abs(st);
   let plate=1.-smoothstep(.0,mm,max(q.x-.323,q.y-.081));
   let screw=1.-smoothstep(.006,.012+mm,length(q-vec2f(.293,.052)));
   // The back is seen along +X. Glyphs read left to right along +Z.
   let glyph=vec2f((st.x+.231)/.042,(.063-st.y)/.025);
   let cell=vec2u(clamp(floor(glyph),vec2f(0.),vec2f(10.,4.)));
   let rows=array<u32,5>(0x273u,0x345u,0x275u,0x215u,0x773u);
   let ink=select(0.,1.,((rows[cell.y]>>cell.x)&1u)!=0u&&all(glyph>=vec2f(0.))&&all(glyph<vec2f(11.,5.)));
   let mark=mix(vec3f(.009,.012,.014),vec3f(.729,.693,.55),ink*(1.-smoothstep(.009,.025,px)));
   pigment=mix(pigment,mix(mark,steel,screw),plate);
  }
  // A sealed roof hatch with pressed ribs and an inset rubber gasket.
  if(top>.7&&p.y>3.19){
   let d=abs(vec2f(p.x+.814,p.z))-vec2f(.533,.641);
   let rim=length(max(d,vec2f(0.)))+min(0.,max(d.x,d.y))-.075;
   let seal=1.-smoothstep(.008,.018+mm,abs(rim));
   let groove=fract(p.z*5.3+.5)-.5;
   let rib=(1.-smoothstep(.14,.29,abs(groove)))*(1.-smoothstep(-.136,-.068,rim));
   pigment*=1.-.82*seal-.087*rib;
   n=normalize(n+side*groove*rib*.97+front*sign(p.x+.814)*seal*.13);
  }
 }else if(m==54u){
  pigment=vec3f(.292,.288,.271);spec=vec3f(.55,.54,.51);rough=.209;
 }else if(m==11u){
  pigment=vec3f(.061,.068,.069);spec=vec3f(.209);rough=.467;
 }else if(m==50u||m==18u||m==52u){
  let amber=m==52u;
  let red=m==50u;
  let tint=select(select(vec3f(1.,.945,.78),vec3f(1.,.021,.004),red),vec3f(1.,.27,.008),amber);
  let theta=camera.time*9.42;
  let glint=max(0.,dot(view,front*cos(theta)+side*sin(theta)));
  let beam=select(select(.81+night*4.6,.58+night*1.4,red),.49+9.*pow(glint,12.),amber);
  emit=tint*beam;rough=.172;spec=vec3f(.069);pigment=tint*.32;
 }else if(m==37u){pigment=vec3f(.017,.014,.012);rough=.83;spec=vec3f(.034);}
 if(blade&&!coat){
  // Grinding lines run across the polished cutting lip. The rolled
  // mouldboard catches a continuous highlight across the plate joins.
  let line=cloudN(vec2f(p.z*2.,p.y*94.))-.5;
  let scraped=1.-smoothstep(.36,.92,p.y+.21*g+.105*grit);
  let wear=clamp(.18+.26*line+scraped*.6+chip*.31,0.,1.);
  pigment=mix(vec3f(.074,.072,.065),steel,wear);
  spec=mix(vec3f(.112),polish,wear);rough=.553-.283*wear;
  if(abs(facing)>.86&&p.y>.44&&p.y<1.8){n=normalize(n-up*sign(facing)*(.83*(p.y-1.05)+.049*line));}
 }else if(track){
  let belts=u32(cityFxVelocity[id*2u+1u].w);
  let phase=f32(select(belts&4095u,belts>>12u,p.z>0.))/4096.;
  let step=fract(p.x/.178+select(phase,-phase,p.y>.5));
  let shoe=1.-smoothstep(.024,.08+mm*3.,abs(step-.5));
  let steelEdge=clamp(lip*.56+shoe*.51+.083*grit,0.,1.);
  if(!coat){
   pigment=mix(pigment,steel,.56*steelEdge);rough=.696-.33*steelEdge;
   spec=mix(spec,polish,.67*steelEdge);
  }
  if(top>.8){n=normalize(n+front*sign(step-.5)*shoe*.212);}
 }
 // Abrasion is different on every plate. Dried mud accumulates from
 // below and fine pale dust settles on horizontal surfaces.
 let grime=clamp((.86-.72*p.y+.34*g+.31*grit+.39*small)*.87,0.,.83);
 let dust=clamp(grime+max(0.,top)*(.094+.09*g)+.049*scuff,0.,.87);
 pigment=mix(pigment*(1.+.142*grit+.112*g+.17*small),vec3f(.123,.087,.054)*(.88+.55*key+.34*small),dust);
 return Finish(n,pigment,emit,spec*(1.-dust*.76),mix(rough,.865,dust));
}

// Only the moving draw needs this program. Do not route a track
// shoe through the building, asphalt and passenger-car materials.
fn crawlerSurface(p:vec3f,q:vec3f,geo:vec3f,lightAt:vec3f,m:u32,id:u32,code:u32,axis:u32,bay:vec4f,
 qu:vec3f,qv:vec3f,ground:vec3f)->vec3f{
 let uv=tileCoord(q,axis);
 let px=max(.0004,max(length(tileCoord(qu,axis)),length(tileCoord(qv,axis))));
 let e=min(uv-bay.xz,bay.yw-uv);
 let night=nightfall();
 let view=normalize(camera.at-p);
 let coat=crawlerCoat(q,geo,view,m,id,code,min(e.x,e.y),px,cloudN(uv*1.7)-.5,grainAt(uv.yx,21.13,px),grainAt(uv,137.,px),night);
 // A narrow rolled edge on mechanical parts catches a line of
 // reflected sky. Use the actual cut face and filter below a pixel.
 let frame=cityFxFrames[id];
 let a=select(frame[0].xyz,frame[2].xyz,axis==0u);
 let b=select(frame[1].xyz,frame[2].xyz,axis==1u);
 let bevel=(1.-smoothstep(vec2f(.001),vec2f(.013),e))*sign(uv-.5*(bay.xz+bay.yw));
 let factor=(1.-smoothstep(.006,.026,px))*select(.29,.68,m==23u||m==31u);
 let n=normalize(coat.normal+(a*bevel.x+b*bevel.y)*factor);
 let nv=clamp(dot(n,view),0.,1.);
 let nl=max(0.,dot(n,cityFxSun.xyz));
 let field=mix(gatheredSky(lightAt,geo),gatheredSky(lightAt+geo*.721,geo),.33);
 let powder=ground.z*clamp(.29+.6*geo.y,.08,.97);
 let wet=wetFilm()*smoothstep(.046,.75,field.w)*(1.-powder);
 let rough=mix(coat.rough*(1.-wet*.26),.89,powder);
 let base=mix(coat.base*(1.-wet*.144),vec3f(.337,.294,.247),powder);
 let sun=select(0.,1.,nl>0.)*sunlightPower()*(1.-night*.965);
 var key=0.;
 if(nl>0.&&sun>.0){key=sun*nl*ground.x;}
 let fill=bouncedLight(field,n)+stormLight(geo,field.w)+localLighting(p,n)*mix(.85,1.9,night);
 let halfV=normalize(cityFxSun.xyz+view);
 let exponent=exp2(10.-rough*7.66);
 let fresnel=mix(coat.spec,vec3f(1.),pow(1.-nv,5.));
 let glint=pow(max(.00001,dot(halfV,n)),exponent)*(.019*(exponent+2.));
 let lit=base*(fill+firelight(p,n)+key*vec3f(2.51,1.892,1.309))+key*fresnel*glint*vec3f(1.,.887,.743);
 let ray=reflect(-view,n);
 var reflection=skyWash(ray)*field.w*(1.-.91*night);
 if(rough<.4){reflection=localReflection(p,n,ray,rough);}
 let weight=fresnel*(1.-smoothstep(.16,.777,rough));
 return aerial(lit*(1.-weight)+reflection*weight+coat.emit,p);
}
`;
