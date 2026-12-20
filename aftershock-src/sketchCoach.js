import {firstDraw} from './facade.js';
// The first look of cars and vans.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
export const shader=firstDraw("coach")+`
// The quick view has no street material pass. Shade the visible piece
// here in its original press coordinates, including after it comes loose.
// The four stations are in the spare vehicle bay of the palette.
fn quickCoach(w:u32)->bool{
 if((w&128u)==0u){return false;}
 let m=w&127u;let sheet=(w>>21u)&31u;
 if(m!=15u&&m!=6u&&m!=7u&&m!=25u&&m!=26u&&vanStock(w>>21u)){return true;}
 return sheet>0u&&sheet<29u&&m!=6u&&m!=7u&&m!=15u&&m!=25u&&m!=26u&&
        !(sheet<8u&&m==11u)&&!(sheet==28u&&(m==18u||m==46u))&&
        !(sheet==26u&&(m==11u||m==29u||m==36u));
}
fn quickEnamel(local:vec3f,geo:vec3f,view:vec3f,m:u32,marks:u32,px:f32)->Finish{
 if(vanStock(marks)){return vanCoat(local,geo,view,m,marks,px,0.,0.,nightfall());}
 let slot=(marks>>5u)&31u;let sheet=marks&31u;let id=marks>>13u;
 let broken=(marks&1024u)!=0u;
 let k=64u+4u*slot;let frame=cityFxPaint[k];let fit=cityFxPaint[k+1u];
 let ends=cityFxPaint[k+2u];let sill=cityFxPaint[k+3u];
 if(fit.x<.5){return Finish(geo,cityFxPaint[m].rgb,vec3f(0.),vec3f(0.),1.);}
 let q=patternPoint(local,frame);let z=abs(q.z);let side=sign(q.z);
 let width=fit.x;let taxi=fit.y>2.46;let front=q.x>0.;
 if(sheet==10u&&m==50u&&q.x>2.3&&cityFxPaint[196].x==102.){
  return miamiLamp(q,geo,view,nightfall(),px,id!=0u&&!broken);
 }
 let aa=max(.0015,px*.55);let end=sign(q.x);let axis=select(ends.y,ends.x,front);
 let openCar=miamiOpen(fit,sill);
 if(openCar&&!broken){
  if(sheet==28u&&m==56u){return miamiHub(q,geo,axis,aa);}
  if(sheet==10u&&m==39u){return miamiHide(q,geo,px);}
  if(sheet==10u&&(m==54u||m==55u||m==56u)){return miamiMetal(geo,m);}
 }
 var paint=cityFxPaint[m].rgb;var shine=.087;var glow=vec3f(0.);
 var h=vec3f(0.);let black=vec3f(.005,.006,.008);
 if(m==31u){paint=vec3f(.789,.289,.002);shine=.066;}
 if(m==34u){paint=vec3f(.525,.557,.569);}
 if(m==33u){paint=select(vec3f(.019,.049,.079),vec3f(.008,.133,.151),cityFxPaint[196].x==102.);}
 if(m==32u){paint=vec3f(.361,.014,.008);}
 if(m==35u){paint=vec3f(.008,.047,.043);}
 if(openCar&&m>=32u&&m<=34u){paint=miamiEnamel(m,q.y);shine=.106;}
 if(m==56u){
  if(darkPanel(m,marks)){shine=.119;}else{paint=black;}
 }
 if(sheet==1u||sheet==21u||sheet==22u){
  h=skinSide(q,fit,sill)+doorCrown(q);
  let arch=vec2f(q.x-axis,max(0.,q.y-.333));let r=length(arch);
  if(sheet==21u&&r<.369&&z<width-.021&&q.y>.321){
   return Finish(geo,vec3f(.005,.0055,.006),vec3f(0.),vec3f(0.),.87);
  }
  h+=vec3f(arch,0.)*(1.-smoothstep(.381,.417,r));
  if(m==56u&&slot+1u==u32(cityFxPaint[196].y)&&abs(q.x)<1.23&&q.y<sill.x){
   paint=patrolDoor(q,side,px);
  }
  if(m==31u){
   let a=vec2f(q.x-.39,q.y-.651);
   let disk=1.-smoothstep(.148-aa,.148+aa,length(a));
   let t=min(max(abs(a.x)-.087,abs(a.y-.068)-.022),max(abs(a.x)-.023,abs(a.y+.009)-.086));
   paint=mix(paint,black,disk*smoothstep(-aa,aa,t));
   if(sheet==22u){paint*=1.-.34*pressLine(abs(q.y-.461)-.017,.0028,aa);}
  }
  let fold=select(min(abs(q.x+.159),abs(abs(q.x)-.989)),min(abs(q.x+.327),abs(q.x-.985)),openCar);
  let seam=pressLine(fold,.0048,aa)*smoothstep(.27,.32,q.y);
  paint*=(1.-.84*seam)*(.49+.51*smoothstep(.235,.686,q.y))*(.42+.58*smoothstep(.356,.395,r));
  shine*=1.-.84*seam;
 }else if(sheet>=2u&&sheet<=4u){
  // A hood crosses many little strips. Its tangent is continuous across
  // their vertical returns, so each one reflects the same skyline.
  if(sheet==4u){
   h=coachRoofNormal(q,fit,ends);
  }else{
   let a=clamp((q.x-sill.w)/(fit.y-sill.w),0.,1.);
   let b=clamp((sill.z-q.x)/(sill.z-fit.z),0.,1.);
   let slope=select(-(.038+.26*cubeTerm(b))/(sill.z-fit.z),(.058+.246*a)/(fit.y-sill.w),front);
   let v=z/width;
   h=vec3f(slope,1.,side*(hoodSlope(v)/width+.45*smoothstep(.877,.973,v)));
   paint*=1.-.75*pressLine(z-width*.718,.0046,aa);
  }
 }else if(sheet==12u||sheet==28u){
  let wheel=vec2f(q.x-axis,q.y-.327);
  let r=length(wheel);let radial=wheel/max(.002,r);
  let crown=smoothstep(.289,.338,r);
  if(sheet==12u){
   let wall=z-width+.113;
   h=vec3f(radial*(crown*1.42+.094-.523*(1.-smoothstep(.185,.232,r))),side*sign(wall)*max(.049,1.-crown));
   let band=pressLine(min(abs(r-.261),abs(r-.278)),.0034,aa);
   let foot=1.-smoothstep(.027,.19,q.y);
   h.x*=1.-.62*foot;
   paint=vec3f(.020,.021,.022)*(1.-.52*foot)*(1.-.55*smoothstep(.446,.681,q.y)+.38*band);
   shine=0.;
  }else{
   let phase=wheelPhase(frame,id,axis,side*(width-.113));
   let a=atan2(wheel.y,wheel.x+.000001)+phase.x;
   let aperture=abs(fract(a*1.909859+.25)-.5);
   let d=length(vec2f((r-.129)*1.43,aperture*.093));
   let holes=(1.-smoothstep(.021-aa,.03+aa,d))*(1.-smoothstep(.049,.38,phase.y));
   let rim=pressLine(r-.181,.0094,aa);let cap=1.-smoothstep(.058-aa,.076+aa,r);
   let bolt=pressLine(length(vec2f(r-.044,.058*abs(fract(a*.795775)-.5))),.0083,aa);
   let alloy=select(.0,.37,m==54u);
   paint=vec3f(select(.056+.149*rim,.021+.052*rim,m==56u)+.119*cap+.316*bolt+alloy)*(1.-.935*holes);
   shine=(select(.121+.31*rim,.048+.127*rim,m==56u)+.317*cap+.15*alloy)*(1.-.877*holes);
   h=vec3f(radial*(.71*rim+.691*cap-.283*holes),side);
  }
 }else if(sheet==14u||sheet==23u){
  let signBox=sheet==23u;let top=q.x+.4;
  let face=abs(top)*.469>z;
  let plate=vec2f(-q.z*end,q.y-select(.7135,.3965,front));
  let roof=vec2f(select(top*side,-q.z*sign(top),face),q.y-fit.w-.094);
  let height=select(select(.079,.084,taxi),select(.102,.107,face),signBox);
  let ink=carType(select(plate,roof,signBox),height,px,signBox&&face,slot,taxi,ends.w< -1.2);
  if(signBox){
   paint=mix(black,vec3f(.86,.418,.047),ink);
   glow=vec3f(1.,.504,.056)*ink*(.17+1.29*nightfall());
  }else if(m==22u){
   paint=mix(select(vec3f(.75),vec3f(.825,.414,.05),taxi),black,ink);
   if(cityFxPaint[196].x==102.){paint=miamiPlate(plate,ink,px);}
  }
 }else if(sheet>=16u&&sheet<=20u){
  h=windshield(q,select(select(16u,17u,sheet==19u),18u,sheet==18u),fit,ends,sill).n;
 }else{
  let u=z/(width-.086);h=vec3f(end,.104,side*(.05*u+.416*cubeTerm(u)));
  if(sheet==5u||sheet==25u){
   let y=select(.599,.542,front);
   h.y+=.68*smoothstep(y-.092,y+.011,q.y)-.79*(1.-smoothstep(.228,.345,q.y));
   h.z+=.317*side*smoothstep(.847,1.002,u);
   paint*=(1.-.78*pressLine(q.y-y+.036,.0044,aa))*(.53+.47*smoothstep(.221,.63,q.y));
  }
  if(sheet==15u){
   let fins=airSlot(q,aa);
   paint=black+vec3f(.068,.073,.081)*fins.x+vec3f(.107,.119,.132)*fins.y;
   shine=.018+.107*fins.x+.156*fins.y;
  }
  if(sheet==9u){
   if(taxi&&m==54u){
    paint=vec3f(.132,.149,.165);shine=.713;h=vec3f(0.);
   }else{
    let bars=grilleBars(q,coachEye(view,frame,id),aa);
    paint=black*.64+vec3f(.121,.135,.149)*bars.x+vec3f(.189,.201,.219)*bars.y+vec3f(.043,.048,.054)*bars.z;
    shine=.013+.241*bars.x+.081*bars.z;
    let die=taxiGrille(q.z);
    let shape=select(vec2f(.54,.69),die,taxi);
    let inset=min(min(q.y-shape.x,shape.y-q.y),select(.36,.432,taxi)-z);
    let seal=pressLine(inset-.014,.01,aa);
    let badge=length(vec2f(q.z,(q.y-.652)*2.46));
    let chrome=max(seal,pressLine(badge-.054,.005,aa));
    paint=mix(paint,vec3f(.175,.182,.195),chrome);shine+=.491*chrome;
    glow=vec3f(.132,.146,.161)*(1.-nightfall())*(bars.y*(1.-chrome)+.68*chrome);
    h.y+=.47*seal*sign(q.y-.653);
   }
  }
  if(sheet==7u){
   let start=select(select(.393,.326,ends.w< -1.2),.446,taxi);
   let night=nightfall();
   let optics=lampCup(q,start,width,taxi,frame,id,view,aa,night,broken);
   let cup=optics.coat;
   let edge=select(frontLampEdge(q.z,width,sill.x),taxiLens(q.z),taxi);
   let seal=min(min(q.y-edge.x,edge.y-q.y),min(z-start,width-.102-z));
   let open=smoothstep(.0025-aa,.0064+aa,seal);
   paint=mix(black,vec3f(.921,.952,1.)*cup.x,open);
   shine=.052+.076*cup.w+.241*pressLine(seal-.009,.0026,aa);
   let lampPower=max(night,select(.0,.201,id!=0u&&!broken));
   glow=vec3f(5.58,4.821,3.766)*(1.-smoothstep(.055,.841,cup.z))*lampPower*open;
   glow+=vec3f(.856,.937,1.)*cup.y*(1.-night)*open;
   h.y+=1.42*(q.y-select(.63,.653,taxi));
   h.z+=.116*side*clamp((z-start)*5.1-.726,-1.,1.);
   let bowl=optics.mirror;
   let metal=select(bowl.w,0.,broken)*(1.-smoothstep(.2,.82,night))*open;
   h=mix(h,bowl.xyz,.934*metal);
   shine+=.751*metal;
  }
  if(sheet==8u){
   let optics=markerLens(q,width,view,frame,id,aa,taxi);
   let marker=optics[0];let night=nightfall();
   let intact=select(1.-night,0.,broken);
   h+=optics[1].xyz*intact;
   paint=marker.rgb;shine=mix(.067,optics[1].w,intact);
   glow=marker.rgb*(marker.w*(1.-night)+.029+.37*night);
   if(id==0u&&!broken){glow+=parkedLight(sheet,slot)*(1.+marker.w);}
  }else if(sheet==11u||sheet==27u){
   let reverse=sheet==27u;
   let left=select(select(.45,.511,ends.w< -1.2),.503,taxi);
   let lens=rearLens(q,geo,view,width,left,aa,reverse);
   let pigment=select(vec3f(.586,.008,.002),vec3f(.439,.485,.537),reverse);
   paint=vec3f(.006,.003,.002)+pigment*lens.x;shine=lens.w;
   glow=vec3f(.961,.984,1.)*lens.y*(1.-nightfall())+pigment*lens.x*(.093+.119*nightfall());
   if(!broken){
    if(id==0u){glow+=parkedLight(sheet,slot)*lens.z;}
    else if(!reverse){glow+=vec3f(1.74,.024,.009)*stopPower(slot)*lens.z;}
   }
  }
 }
 if(sheet==12u&&cityFxPaint[196].x==102.&&fit.y>2.37&&fit.y<2.42){
  let occlusion=select(1.,.62+.38*smoothstep(.047,.214,q.y)-.39*smoothstep(.471,.633,q.y),openCar);
  paint=mix(paint,vec3f(.38,.353,.297)*occlusion,miamiWhitewall(q,axis,width,px));
 }
 // Preserve the real rolled edges of the convertible's bezels and fenders.
 if(sheet==10u&&cityFxPaint[196].x==102.){h=vec3f(0.);}
 if(m==54u&&sheet!=28u&&sheet!=9u){paint*=.32;shine=.52;}
 var n=geo;
 if(dot(h,h)>.0001){
  let press=normalize(surfaceVector(h,frame,id));
  if(dot(view,press)>-.06&&dot(geo,press)>-.57){n=press;}
 }
 if(broken){n=normalize(mix(n,geo,.55));paint*=.719;shine*=.48;}
 return Finish(n,paint,glow,vec3f(shine),.21);
}
// One lookup of the street already captured for the windscreen. Keep
// the sky and asphalt available while the six directions fill in.
fn quickClearcoat(p:vec3f,view:vec3f,skin:Finish,gain:vec3f,sun:f32,m:u32)->vec3f{
 let n=skin.normal;
 var light=skin.base*gain+skin.emit;
 if(skin.spec.x<=0.){return light;}
 let r=reflect(-view,n);let grazing=1.-clamp(dot(view,n),0.,1.);
 let g2=grazing*grazing;let f=skin.spec.x+(1.-skin.spec.x)*g2*g2*grazing;
 let cube=cityFxPaint[192];let delta=p-cube.xyz;
 let day=1.-.916*nightfall();
 let horizon=mix(vec3f(.048,.044,.041),vec3f(.72,.78,.86),smoothstep(-.06,.04,r.y));
 var env=mix(horizon,vec3f(.44,.64,.94),smoothstep(.04,.38,r.y))*day;
 if(cube.w>0.&&dot(delta,delta)<58.){
  let hit=silverLookup(r+delta*.064,u32(cube.w));
  if(hit.a>1.1){env=hit.rgb;}
 }
 let sunDot=max(0.,dot(r,cityFxSun.xyz));
 let hot=(pow(sunDot,180.)*.85+pow(sunDot,24.)*.06)*sun*sunlightPower()*day;
 var lacquer=mix(light,env,min(.945,f));
 if(m==31u||m==34u){
  lacquer=bodyReflection(light,env,vec3f(min(.945,f)),n,r,1.-grazing,.151,m==31u,nightfall());
 }
 return lacquer+hot*vec3f(1.06,.88,.66)*(.55+4.25*skin.spec.x);
}
`;
