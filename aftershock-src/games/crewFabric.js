import {crewFallback} from './crewPortraitFallback.js';

// A single seamless mask for the human rig. Woven grain, fine grit,
// broad abrasion and the pressed number are independent channels.
// This is generated once and does not depend on any survival assets.
function makeCrewDetail(){
 const pixel=new Uint8Array(256*256*4);
 const grain=new Uint8Array(256*256);
 let seed=573121;
 for(let i=0;i<65536;i++)grain[i]=(seed=Math.imul(seed,1664525)+1013904223|0)>>>24;
 const val=(x,y)=>grain[((y&255)<<8)+(x&255)];
 const sat=x=>Math.min(1,Math.max(0,x));
 const ramp=(x,a,b)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
 const atlas=(x,y,shift)=>{
  const u=x>>shift,v=y>>shift,s=1<<shift;
  const tx=(x&(s-1))/s,ty=(y&(s-1))/s;
  const i=tx*tx*(3-2*tx),j=ty*ty*(3-2*ty),mask=255>>shift;
  const e=(u+1)&mask,w=(v+1)&mask;
  return (val(u,v)*(1-i)+val(e,v)*i)*(1-j)+(val(u,w)*(1-i)+val(e,w)*i)*j;
 };
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const k=(y*256+x)*4;
  const a=grain[k>>2],b=val(x+1,y),c=val(x,y+1);
  pixel[k]=.68*a+.16*b+.16*c;
  pixel[k+1]=.62*atlas(x,y,2)+.38*atlas(x,y,1);
  pixel[k+2]=.52*atlas(x,y,5)+.30*atlas(x,y,4)+.18*atlas(x,y,3);
 }
 // Preserve the twelve thumbnail portraits in alpha rows 0..83 until
 // the full-resolution face array arrives, including offline starts.
 crewFallback(pixel);
 // A cut in the shell or rubbed-away paint at an edge should read as
 // local wear, never a pattern drawn across the whole front of a face.
 const pick=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>8)/16777216;
 for(let i=0;i<487;i++){
  const x=pick()*255,y=90+pick()*98,r=pick()*6.28318;
  const dist=1+pick()**3*11;
  const fade=.09+pick()*.77;
  const u=Math.cos(r),v=.52*Math.sin(r);
  for(let j=0;j<dist;j++){
   const a=Math.floor(x+u*j),b=Math.floor(y+v*j);
   if(a<=0||a>=255||b<90||b>=190)continue;
   const k=(b*256+a)*4+3;
   pixel[k]=Math.max(pixel[k],Math.round(255*fade*(.52+.48*pick())*(1-j/dist)));
  }
 }
 // Painted operations numbers are individual drawn outlines. The glyphs
 // occupy 22 by 40 mask texels each, with a gap before the next digit.
 const strokes=[
  [[8,3,14,3,18,7,18,32,14,36,8,36,4,32,4,7,8,3]],
  [[5,10,12,3,12,36],[6,36,18,36]],
  [[4,10,4,7,8,3,14,3,18,7,18,13,4,32,4,36,18,36]],
  [[4,3,18,3,18,5,10,17,14,17,18,21,18,32,14,36,8,36,4,32,4,30]],
  [[14,3,3,25,19,25],[15,16,15,36]],
  [[18,3,5,3,4,19,8,16,14,16,18,20,18,32,14,36,8,36,4,32,4,30]],
  [[15,3,5,18,4,23,4,32,8,36,14,36,18,32,18,22,14,18,9,18,5,21]],
  [[4,7,4,3,18,3,18,6,8,36]],
  [[8,3,14,3,18,7,18,14,14,18,8,18,4,14,4,7,8,3],[8,18,4,22,4,32,8,36,14,36,18,32,18,22,14,18]],
  [[7,36,17,21,18,16,18,7,14,3,8,3,4,7,4,17,8,21,13,21,17,18]],
 ];
 for(let c=0;c<10;c++){
  for(const line of strokes[c])for(let j=0;j<line.length-2;j+=2){
   const x=line[j],y=line[j+1],dx=line[j+2]-x,dy=line[j+3]-y;
   const rr=1/(dx*dx+dy*dy);
   for(let b=Math.max(0,Math.min(y,y+dy)-3);b<=Math.min(39,Math.max(y,y+dy)+3);b++){
    for(let a=Math.max(0,Math.min(x,x+dx)-3);a<=Math.min(21,Math.max(x,x+dx)+3);a++){
     const u=a-x+.5,v=b-y,t=sat((u*dx+v*dy)*rr);
     const r2=(u-dx*t)**2+(v-dy*t)**2;
     const k=((b+204)*256+a+24*c+8)*4;
     const mark=(1-ramp(r2,2.9,7.7))*(227+.105*pixel[k]);
     pixel[k+3]=Math.max(pixel[k+3],mark);
    }
   }
  }
 }
 return pixel;
}
export const textures={crewDetail:{source:makeCrewDetail(),size:[256,256],format:'rgba8unorm'}};
export const crewFabric=`
fn crewBadge(p:vec3f,id:f32,px:f32)->vec3f{
 let q=vec2f(-p.x/.064,(1.698-p.y)/.034);
 let field=max(abs(q.x),abs(q.y));
 let border=1.-smoothstep(.019,.041,abs(field-.418));
 let ink=vec3f(.009,.012,.013);
 if(px>=.006){return ink;}
 let paper=vec3f(.487,.451,.35);
 let number=10.+id-90.*floor(id/90.);
 let ten=floor(number*.1);
 let digit=select(ten,number-ten*10.,q.x>0.);
 let grid=vec2f((q.x-select(-.151,.151,q.x>0.))/.266,q.y/.694)+.5;
 let page=vec2f(8.+digit*24.,204.)+clamp(grid,vec2f(.01),vec2f(.99))*vec2f(22.,40.);
 let mark=textureSampleLevel(crewDetail,repeatSampler,page/256.,clamp(log2(max(.9,px*800.)),0.,1.5)).a;
 let valid=1.-smoothstep(.486,.545,max(abs(grid.x-.5),abs(grid.y-.5)));
 return mix(ink,paper,max(mark*valid,border*.64)*(1.-smoothstep(.0017,.006,px)));
}
// Garment rest space is used only to place pigment and contact shadows.
// The key light and reflections use the posed surface and camera direction.
fn crewContact(p:vec3f,limb:u32,m:u32)->f32{
 let x=abs(p.x);
 let y=p.y;
 if(limb==0u){
  let front=1.-smoothstep(-.102,-.053,p.z);
  let collar=1.-smoothstep(.042,.194,x+.68*max(0.,1.427-y));
  let belt=1.-smoothstep(.01,.048,abs(y-.991-p.x*.069));
  var a=1.-.48*collar-.33*belt;
  if(m==23u||m==11u){
   let strap=abs(x-(.069+.041*smoothstep(1.087,1.371,y)));
   let web=1.-smoothstep(.011,.031,strap);
   let zip=1.-smoothstep(.004,.026,x);
   let bag=max(abs(p.x+.118)-.04,abs(y-1.227)-.067);
   let tuck=(1.-smoothstep(-.009,.016,bag))*smoothstep(-.206,-.14,p.z);
   a*=1.-front*(.31*web+.29*zip+.37*tuck);
  }
  if(y>1.394){a*=1.-.51*smoothstep(1.401,1.468,y);}
  return clamp(a,.27,1.);
 }
 if(limb==1u||limb==2u){
  let boot=.52+.48*smoothstep(.006,.146,y);
  let inseam=smoothstep(.425,.81,y)*(1.-smoothstep(.012,.099,x));
  let fold=1.-smoothstep(.014,.093,abs(y-.78));
  let guard=(1.-smoothstep(.058,.118,abs(y-.457)))*(1.-smoothstep(-.066,-.013,p.z));
  return boot*(1.-.57*inseam)*(1.-.24*fold)*(1.-select(.06,.365,m==11u)*guard);
 }
 if(limb==3u||limb==4u){return .71+.29*smoothstep(-.12,.205,p.z);}
 if(limb==8u||limb==9u){return .77+.23*smoothstep(-.08,.21,p.z);}
 if(limb==11u||limb==12u){return .641+.347*smoothstep(.006,.035,x);}
 if(limb==5u){
  let neck=1.-smoothstep(1.486,1.534,y);
  let brim=smoothstep(1.599,1.657,y+.23*x);
  return select(.79+.21*smoothstep(1.573,1.678,y),1.-.42*neck-.37*brim,m==104u||m==105u);
 }
 return .96;
}
fn crewSurface(c:VertexOutput)->vec3f{
 let p=c.tailoring;
 let m=u32(round(c.paint));
 let limb=c.joint;
 let id=floor(c.identity+.5);
 let shell=limb==5u;
 let kit=limb==6u||limb==7u||limb==10u;
 let face=m==104u||m==105u;
 let leg=limb==1u||limb==2u;
 let sleeve=limb==3u||limb==4u||limb==8u||limb==9u;
 let radio=limb==0u&&m==60u&&p.z<-.194&&abs(p.x+.118)<.019&&abs(p.y-1.253)<.008;
 let tape=m==54u&&!kit&&!shell;
 let fabric=!kit&&!shell&&!radio&&(m==11u||m==23u||m==29u||m==46u||m==56u||m==60u);
 let local=c.original*inverseSqrt(max(.000001,dot(c.original,c.original)));
 let pc=select(p,p*vec3f(1.,1.,.307),sleeve);
 let plane=pc.xy+pc.z*vec2f(.72,-.631);
 let dx=dpdx(c.at);
 let dy=dpdy(c.at);
 let px=sqrt(max(.00000001,.5*(dot(dx,dx)+dot(dy,dy))));
 let near=1.-smoothstep(.0012,.0048,px);
 let readable=1.-smoothstep(.003,.014,px);
 // Fade the individual threads before the coarser abrasion. At the
 // sampling cutoff the detail contribution is already exactly zero.
 let patina=textureSampleLevel(crewDetail,repeatSampler,plane*.653,0.).rgb;
 var fine=vec3f(.5);
 if(px<.009){fine=textureSampleLevel(crewDetail,repeatSampler,plane*2.47,0.).rgb;}
 let threads=1.-smoothstep(.00075,.0021,px);
 let grain=(fine.r-.5)*threads;
 let weather=(patina.b-.5)*1.43;
 let rub=(fine.g-.5)*(1.-smoothstep(.0025,.009,px));
 let skin=mix(vec3f(.168,.074,.041),vec3f(.71,.405,.261),fract(id*.61803+.13));
 var albedo:vec3f;
 var kind=0.;
 // Pigments are linear reflectances. Dyed nylon stays darker than the
 // high points of the same material when the weave turns toward the sun.
 if(face){albedo=crewFaceTint(c,id,skin,px);}
 else if(limb==7u&&m>=106u&&m<=108u){
  albedo=c.original;kind=select(5.,3.,m==108u);
 }else if(m>=67u&&m<=103u){
  let gun=crewArmPaint(m,suit_finish(c.thing));
  albedo=gun.rgb;kind=gun.w;
 }else if(m==11u&&!kit){albedo=vec3f(.018,.031,.045);}
 else if(m==23u){albedo=select(vec3f(.396,.047,.024),vec3f(.028,.036,.041),shell);}
 else if(m==29u){albedo=vec3f(.010,.014,.017);}
 else if(m==37u){albedo=vec3f(.0077,.009,.010);}
 else if(m==46u){albedo=select(vec3f(.022,.020,.017),vec3f(.038,.030,.023),leg);}
 else if(m==56u){albedo=vec3f(.013,.021,.025);}
 else if(tape){
  // The silver patch is cut across woven nylon. Its glass-bead return
  // changes with the angle of the light instead of reading as white paint.
  let q=vec2f(p.x,p.y-.194*p.z);
  let rib=abs(fract((q.y+.481*q.x)*134.)-.5);
  let ribbing=(1.-smoothstep(.044,.134+px*53.,rib))*readable;
  let stain=clamp(.32+weather+rub,.0,1.);
  albedo=mix(vec3f(.224,.242,.229),vec3f(.138,.147,.129),stain)*(.973+.43*grain-.31*ribbing);
 }
 else if(m==60u){albedo=vec3f(.009,.014,.021);}
 else if(m==61u){albedo=vec3f(.078,.094,.107);}
 else if(m==62u){albedo=skin*.48;}
 else if(m==63u){albedo=vec3f(.153,.089,.038);}
 else if(m==64u){albedo=vec3f(.407,.042,.013);}
 else if(m==65u){albedo=vec3f(.008,.017,.021);}
 else if(m==66u){albedo=crewBadge(p,id,px);}
 else{albedo=cityFxPaint[min(m,59u)].rgb;}
 // A Vesper upgrade retains the selected frame. Keep the original
 // rubber, brass, optic and grip colours. Only coat receiver panels.
 if(limb==7u&&(m==107u||m==108u||m==97u||(m>=78u&&m<=95u))){
  let step=suit_finish(c.thing);
  let gun=suit_held(c.thing);
  if(step>.5&&gun>0.&&gun<=17.&&gun!=13.&&gun!=3.){
   let dye=crewVesper[min(4u,u32(step)-1u)];
   albedo=select(mix(albedo,dye,.51),dye,m==108u);
  }
 }
 var finish=0u;
 if(limb==6u){
  finish=u32(armory_finish(c.thing)+.5);
  if(m==59u||((m==29u||m==11u)&&finish>0u)){albedo=armoryShell(finish);}
  if(m==76u){
   kind=0.;
   albedo=min(armoryBand(finish),vec3f(1.));
  }
  // Wrap the original launcher inscription in both directions, using
  // the same coordinates and ink as the weapon in the owner's hands.
  let along=-p.z;
  if(m==59u&&along>.38&&along<.543&&px<.013){
   let arc=-.075*atan2(abs(p.x-.229),p.y-1.458+.00001);
   let u=select(along,.896-along,p.x>.229);
   let coat=clamp(.824+.31*grain-.17*rub+.21*weather,.29,1.);
   albedo=tubeStamp(albedo,vec2f(u,arc),clamp(px*496.,.128,5.5),coat*readable);
  }
 }
 let glass=kind==4.||m==65u;
 let metal=(limb==6u&&m==59u&&(finish==1u||finish==5u))||kind==1.||kind==5.||kind==6.||m==61u||m==63u||m==36u;
 let rubber=kind==7.||m==37u;

 var relief=0.;
 if(fabric){
  // The rear rescue panel belongs to the same flotation jacket. Carry
  // the assigned fabric colour over from the two front chambers.
  let width=abs(p.x);
  let panelEdge=max(width-.116,max(1.073+.312*width-p.y,p.y-1.371+.129*width));
  let rear=limb==0u&&m==56u&&p.z>.108&&panelEdge<.003;
  let photo=crewClothPhoto(p,local,limb,select(m,23u,rear),id,px);
  let photoMix=clamp(photo.a,0.,1.);
  // Preserve the dark identity of the webbing and the russet vest.
  var dye=photo.rgb;
  if(!rear&&(m==11u||m==60u||m==29u||m==56u)){
   // A linear-light shoulder retains the photographed stitch and
   // wrinkle contrast without relighting the photographed sheen.
   let high=max(0.,dot(dye,vec3f(.245,.61,.145))-.022);
   dye*=1./(1.+high*7.25);
   if(m==11u){dye=mix(dye,vec3f(.024,.036,.047),.176);}
  }
  albedo=mix(albedo,dye,photoMix);
  var weave=0.;
  if(near>0.&&m!=46u){
   weave=.07*(patina.g-.5)*near;
   if(threads>0.){
    let warp=sin(plane.x*1935.+2.51*patina.g)*sin(plane.y*2194.+fine.g);
    weave+=warp*.069*threads;
   }
   if(m==29u||m==60u){weave+=.085*sin(p.y*1150.+p.z*64.)*near;}
  }
  albedo*=max(.37,1.+.24*weather+.18*rub+.38*grain+weave);
  let worn=select(.0,1.-smoothstep(.075,.454,p.y),leg);
  let dust=clamp(.103+.32*weather+.16*rub+.26*grain,.0,.39);
  albedo=mix(albedo,vec3f(.146,.113,.081),worn*dust);
  if(rear){
   let x=abs(p.x);
   let trim=1.-smoothstep(-.009,-.002,panelEdge);
   let edge=1.-smoothstep(.0009,.0025+px,abs(panelEdge+.01));
   let thread=(1.-smoothstep(.0004,.0012+px,abs(panelEdge+.006)))*near;
   let dash=smoothstep(.13,.32,abs(fract((p.y+p.x)*124.)-.5));
   let line=.054+.032*clamp((p.y-1.225)*9.,-1.,1.);
   let web=1.-smoothstep(.012,.017+px,abs(x-line));
   let seam=1.-smoothstep(.001,.004+px,abs(p.y-1.21-.36*x));
   let binding=vec3f(.012,.018,.021)*(.92+.46*grain+.58*weather+1.69*thread*dash);
   albedo=mix(binding,albedo*.809,trim);
   albedo*=1.-.37*edge-.37*web-.45*seam;
   let lower=abs(p.y-1.161-.424*x);
   let strip=max(lower-.011,abs(x-.071)-.027);
   let tape=1.-smoothstep(-.001,.0006+px,strip);
   let rib=1.-smoothstep(.043,.155+px*45.,abs(fract((p.y+.533*x)*138.)-.5));
   albedo*=1.-.34*(1.-smoothstep(.0007,.002+px,abs(strip-.001)));
   albedo=mix(albedo,vec3f(.303,.315,.292)*(.906+.5*grain+.39*weather-.33*rib*near),tape);
   let badge=vec2f(p.x,p.y-1.309);
   let border=max(abs(badge.x)-.064,abs(badge.y)-.033);
   if(border<.009&&px<.014){
    let tag=crewBadge(vec3f(-badge.x/2.1,1.698+badge.y/2.1,0.),id,px/2.1);
    let weight=(1.-smoothstep(-.002,.001+px,border))*(1.-smoothstep(.007,.014,px));
    albedo=mix(albedo,tag*vec3f(1.035,1.061,1.109)*(.939+.39*grain+.11*weather),weight);
   }
  }
  relief=.00032*log2(.004+dot(albedo,vec3f(.28,.57,.15)))+.00028*grain;
 }else if(!face){
  let wear=clamp(.54*weather+.5*rub+.45*grain-.119,0.,.41);
  albedo*=.984+.16*weather+.173*grain+.146*rub;
  let polished=select(.039,.16,metal);
  albedo=mix(albedo,vec3f(.31,.285,.243),wear*polished*readable);
  relief=select(.00021,.000074,metal||glass)*rub;
  if(kind==2.){albedo*=1.+.121*(patina.g-.5)+.18*grain;}
  if(m==99u&&near>0.){
   // The softened circular recess covers 23.8% of each rubber cell.
   // Retain its mean shade when the individual pits are subpixel.
   var pit=.238*near;
   if(threads>0.){
    let q=(p.yz+vec2f(-.17,.47)*p.x)*281.;
    let st=fract(q+vec2f(.5*floor(q.y),0.))-.5;
    pit+=(.762-smoothstep(.157,.384,length(st)))*threads;
   }
   albedo*=1.-.37*pit+.45*grain;
   relief-=.00034*pit;
  }
  if(threads>0.&&(m==97u||m==98u||m==101u)){
   let slide=select(p.zy,p.yz,m==101u)+vec2f(.12,.502)*p.x;
   let brush=textureSampleLevel(crewDetail,repeatSampler,slide*vec2f(.124,2.41),0.).r-.5;
   albedo*=1.+.38*brush*threads;
   relief+=.000082*brush*threads;
  }
  if(leg&&p.y<.152&&m==37u){
   let toe=smoothstep(.09,.203,-p.z);
   let chalk=smoothstep(.27,.637,patina.g+.19*grain);
   albedo+=vec3f(.023,.018,.011)*toe*chalk;
   relief+=.00012*grain;
  }
  if(shell&&m==23u){
   let x=abs(p.x);
   let ramp=1.-smoothstep(.002,.009,px);
   let along=p.y+.343*p.z;
   let badge=max(x-.034,abs(p.y-1.698)-.018);
   let slot=abs(x-.036+.051*p.z);
   let shade=1.-smoothstep(.0007,.0045+px,slot);
   let crown=smoothstep(1.701,1.736,p.y);
   let seam=1.-smoothstep(.0008,.0036+px,abs(along-1.671));
   let edge=(1.-smoothstep(.0008,.005+px,badge))*(1.-smoothstep(-.096,-.07,p.z));
   let uv=vec2f(.5+3.39*p.x+.83*p.z,clamp(.355+(1.787-p.y)*1.99,.357,.735));
   let scar=textureSampleLevel(crewDetail,repeatSampler,uv,0.).a;
   let brine=smoothstep(.41,.67,patina.b+.22*rub);
   let salt=(.038+.29*brine)*scar*near;
   let burnt=vec3f(.171,.151,.123);
   albedo*=.92+.56*weather+.27*grain+.23*rub;
   albedo*=1.-.49*edge-.29*shade*crown-.16*seam*smoothstep(.047,.083,x);
   albedo+=burnt*(salt+(.034+.034*brine)*ramp*(seam+shade*crown));
   relief+=.000073*(grain+rub)-.000128*scar-.00089*shade*crown;
  }
 }
 // Evaluate derivatives before any material returns. Self-lit details
 // need the same atmospheric pass but no shadow taps or scene lighting.
 let reliefX=dpdx(relief);
 let reliefY=dpdy(relief);
 if(kind>=3.&&kind<4.){return albedo*(kind-2.);}
 if(radio){
  let cell=vec2f((p.x+.134)*29.,(p.y-1.253)*71.);
  let strip=step(.31,fract(cell.x*7.))*step(cell.y,cell.x+.18)*step(-.35,cell.y);
  return vec3f(.014,.038,.046)+vec3f(.074,.528,.331)*strip*near;
 }
 if(m==53u){return vec3f(.24,1.65,1.224);}
 if(m==18u){return vec3f(1.823,1.362,.765);}
 if(limb==6u&&m==76u&&finish>=2u&&finish<=4u){return armoryBand(finish);}
 // Reconstruct a small, view-independent bump from projected weave and
 // photo relief. Reject silhouette derivatives so outlines stay stable.
 let surface=c.n*inverseSqrt(max(.000001,dot(c.n,c.n)));
 let sx=cross(dy,surface);
 let sy=cross(surface,dx);
 let det=dot(dx,sx);
 let slope=sign(det)*(reliefX*sx+reliefY*sy)/max(.00000001,abs(det));
 let bump=clamp(slope,vec3f(-.176),vec3f(.176))*readable;
 let n=crewUnit(surface-bump);
 let delta=camera.at-c.at;
 let v=delta*inverseSqrt(max(.000001,dot(delta,delta)));
 let nv=clamp(dot(n,v),.001,1.);
 let horizon=1.-nv;
 let grazing=horizon*horizon*horizon;
 let cavity=clamp((c.paint-f32(m))*(1./.44),0.,1.);
 let contact=crewContact(p,limb,m);
 let ambientOcclusion=contact*(1.-.858*cavity);
 var light=cityFxSun.xyz;
 var direct:vec3f;
 var fill:vec3f;
 if(zombieNight()){
  let dusk=obGlow();
  light=obKeyLight();
  direct=mix(vec3f(.246,.39,.717),vec3f(1.91,.73,.325),dusk);
  let twilight=mix(vec3f(.143,.207,.335),vec3f(.382,.325,.296),dusk);
  fill=twilight*(.89+.35*n.y);
 }else{
  let dark=nightfall();
  let sun=vec3f(1.69,1.505,1.306)*sunlightPower();
  direct=sun*(1.-dark);
  let sky=daylightIrradiance(n)*.82+vec3f(.084,.076,.072)*(1.-n.y);
  fill=sky*mix(1.,.22,dark);
 }
 let open=sunlit(c.at,surface);
 direct*=open;
 if(face){direct*=crewSkinLight(p,local,px);}
 let flash=firelight(c.at,n);
 let nl=clamp(dot(n,light),.0,1.);
 let sum=v+light;
 let h=sum*inverseSqrt(max(.00001,dot(sum,sum)));
 let nh=clamp(dot(n,h),0.,1.);
 let vh=clamp(dot(v,h),0.,1.);
 let hemi=fill*ambientOcclusion;
 var wrap=select(.035,.13,fabric);
 if(face){wrap=.28;}
 let diffuse=max(0.,(dot(n,light)+wrap)/(1.+wrap));
 let sunFace=direct*(mix(.28,1.,contact)*(1.-.81*cavity*cavity));
 var colour=albedo*(hemi+sunFace*diffuse+flash);
 // A compact, bounded GGX highlight. The lens receives a separate sky
 // reflection. Nylon stays broad and soft in the same light as the gun.
 var rough=select(.65,.82,fabric);
 if(m==46u||shell||rubber){rough=.547;}
 if(face){rough=.565;}
 if(metal){rough=select(.408,.56,kind==5.);}
 if(kind==6.){rough=.338;}
 if(glass){rough=.229;}
 rough=clamp(rough+.113*rub+.094*weather,.21,.93);
 let a=rough*rough;
 let a2=a*a;
 let d=1.+nh*nh*(a2-1.);
 let k=(rough+1.)*(rough+1.)*.125;
 let vis=1./max(.003,4.*mix(nv,1.,k)*mix(nl,1.,k));
 let ndf=.318309886*a2/max(.00001,d*d);
 let base=select(select(.033,.014,fabric),.071,glass);
 let f0=select(vec3f(base),min(vec3f(.53),albedo*.77+vec3f(.054)),metal);
 let rim=1.-vh;
 let rim2=rim*rim;
 let fres=mix(f0,vec3f(1.),rim2*rim2*rim);
 let shine=min(2.65,ndf*vis*nl);
 colour+=sunFace*fres*shine;
 colour+=hemi*(f0*(.17+.38*(1.-rough))+.064*grazing)*(1.-.53*rough);
 if(fabric){
  let velvet=vec3f(.55,.661,.779)*grazing*(.013+.036*nl)*ambientOcclusion;
  colour+=velvet*(.3+.62*fill.y+.31*direct.y);
 }
 if(face){
  let under=smoothstep(1.596,1.651,p.y+.17*abs(p.x));
  let cheek=(1.-under)*(1.-smoothstep(.064,.095,abs(p.x)));
  colour+=albedo*vec3f(.069,.028,.015)*cheek*(fill.x+.72*nl*direct.x);
 }
 // Pavement, deck and sky remain visible to a face or a sleeve even
 // when the key light is behind the wearer. Base the reflected light
 // on the light reaching the surface so it recedes in sun and fire.
 if(fabric||face||(shell&&m==23u)){
  let source=dot(hemi+sunFace*diffuse+flash,vec3f(.26,.61,.13));
  let shade=1.-smoothstep(.185,.761,source);
  let blue=smoothstep(.562,.978,nightfall());
  let upper=.854+.146*n.y;
  let bounce=mix(vec3f(.219,.208,.203),vec3f(.055,.076,.116),blue);
  let halo=select(.63+.32*ambientOcclusion,.77+.23*ambientOcclusion,face);
  var reflected=albedo*bounce;
  if(!face){
   let fibre=select(.44,1.,sleeve||m==46u);
   let clothSky=mix(vec3f(.0061,.0082,.0109),vec3f(.0016,.0029,.0048),blue);
   reflected+=clothSky*fibre*(.83+.54*grazing);
  }
  colour+=reflected*(shade*halo*upper);
 }
 if(glass){
  let lens=select(vec2f(0.),(p.xy-vec2f(.219,1.073))*62.5,m==96u);
  let radius=clamp(dot(lens,lens),0.,1.);
  let ray=crewUnit(reflect(-v,n)+vec3f(.167*lens.x,.264*lens.y,0.));
  let sky=skyWash(ray);
  let ground=vec3f(.023,.036,.038)*(1.-.73*nightfall());
  let coating=mix(vec3f(.33,.237,.071),vec3f(.063,.278,.334),smoothstep(.47,.86,nv));
  colour+=mix(ground,sky,smoothstep(-.16,.143,ray.y))*coating*(.25+.9*grazing);
  colour*=1.-.695*radius*radius;
  let arc=1.-smoothstep(.014,.195,abs(radius-.811));
  colour+=vec3f(.043,.102,.087)*arc*max(0.,lens.y+.22)*readable*(fill.y+.29*direct.y);
 }
 if(tape){
  let returnLobe=pow(max(0.,dot(light,v)),8.);
  let beads=.59+.48*grain+.24*weather;
  colour+=vec3f(.176,.179,.162)*pow(nv,6.)*beads*ambientOcclusion*(.47+1.78*returnLobe*direct.y+.63*flash.y);
 }
 return colour;
}
fn fragment(c:VertexOutput)->vec4f{
 return vec4f(aerial(max(crewSurface(c),vec3f(0.)),c.at),1.);
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn inPool(c:VertexOutput)->vec4f{return fragment(c);}
fn throughFold(c:VertexOutput)->vec4f{if(!beyondFold(c.at)){discard;}return fragment(c);}
`;
