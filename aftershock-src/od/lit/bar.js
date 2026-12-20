export const barWGSL = `
fn odBarFinish(p:vec3f,n:vec3f,v:vec3f,base:vec3f,m:u32,litBar:vec3f)->vec3f {
  let r=reflect(-v,n);
  let opal=vec3f(1.,.55,.18);
  let rim=1.-clamp(dot(n,v),0.,1.);
  let slat=odRoomShine(r.x-.45*r.z-.23,.05);
  let glare=odRoomShine(r.x+.713*r.z-.45,.023);
  let height=p.y-45.74;
  let dz=abs(p.z-17.25);
  if(p.x< -17.508&&p.x> -18.105&&height>-.001&&height<1.794&&dz<2.835){
    let row=floor(height/.598);
    let bay=floor((p.z-17.25)/1.41+2.);
    let offset=p.z-17.25-(bay-1.5)*1.41;
    let ix=clamp(round(offset/.327),-1.,1.);
    let number=7.*row+11.*bay+ix+1.;
    let h=.304+floor(fract(number*31./9.+.003)*9.)*.018;
    let rad=.062+floor(fract(number/3.+.001)*3.)*.009;
    let y=(height-.598*row)/h;
    let x=(offset-.327*ix)/rad;
    let reveal=abs(height-.598*row-.045);
    if(m==4u){
      let parity=fract((ix+1.+row)*.5);
      let foot=length(vec2f(p.x+17.71-.09*parity,offset-.327*ix));
      let shadow=smoothstep(rad*.58,rad*1.47,foot);
      let recess=smoothstep(.074,.224,.704-abs(offset));
      let wood=odSoftField(p.zy*vec2f(.61,76.1)+p.x*7.);
      let deck=select(1.,.23+.77*shadow,n.y>.91);
      return litBar*(.53+.24*wood+.23*recess)*deck;
    }
    if(p.x< -18.013){
      let light=odRoomShine(reveal,.174);
      let led=odRoomShine(abs(offset)-.581,.072);
      let fluting=cos(p.z*116.+.33*sin(p.y*21.));
      let mirror=odRoomShine(x-v.z*1.55,1.09)*(1.-smoothstep(.73,1.07,y));
      let lo=vec3f(.048,.009,.002);
      let glow=vec3f(1.65,.49,.084)*(.52*light+.4*led);
      return (lo+glow+litBar*.14)*(.75+.18*fluting-.29*mirror);
    }
    if(abs(x)<1.095&&p.x> -17.82&&p.x< -17.561&&y<1.05&&m!=4u){
      if(m==0u){
        let edge=1.-smoothstep(.008,.025,abs(abs(y-.34)-.115));
        let badgeUV=vec2f(x*.175,y-.347);
        let badge=1.-smoothstep(.065,.078,length(badgeUV));
        let border=odRoomShine(length(badgeUV)-.056,.007);
        let compass=1.-smoothstep(.001,.01,min(abs(badgeUV.x),abs(badgeUV.y)));
        let stamp=(border*.62+compass*.69+odRoomShine(length(badgeUV)-.032,.004))*badge;
        let print=1.-smoothstep(.004,.018,abs(y-.252));
        let lino=vec3f(.84,.618,.328)*(.75-.43*x*x);
        let paper=mix(vec3f(.006,.014,.029),lino,smoothstep(.4,.63,base.r));
        return paper*(1.-.84*badge-.71*print)+opal*(edge*.76+.057*badge+.85*stamp);
      }
      if(m==9u){
        let curve=clamp(1.-x*x,0.,1.);
        let lobe=odRoomShine(r.x-.53*r.z-.61,.101);
        let heel=odRoomShine(y-.062,.032);
        let shoulder=odRoomShine(y-.579,.024);
        let glow=base*vec3f(1.42,1.02,.49)*(.18+1.08*heel+.43*curve);
        let streak=vec3f(.43,.69,.85)*slat+vec3f(1.,.84,.54)*(lobe*1.13+shoulder*.58);
        return (glow+.097*litBar+streak*.75+.087*rim)*(.32+.68*smoothstep(.001,.08,y));
      }
    }
  }
  // Opalescent pendant glass diffuses an amber source behind its brass cage.
  if(m==0u&&p.y>46.73&&p.y<47.49&&p.x> -16.&&p.x< -14.18){
    let hot=max(0.,dot(n,v));
    let rib=sin(p.y*148.+sin(p.z*19.));
    let seed=odSoftField(p.zy*128.);
    let paper=.92+.045*rib+.097*seed;
    return paper*mix(vec3f(.427,.094,.009),vec3f(4.65,1.76,.47),hot*hot)+
      vec3f(1.,.78,.46)*(slat*.4+.29*glare);
  }
  if(m==8u&&p.y>45.859&&p.y<45.883){
    let tap=distance(p.xz,vec2f(-14.93,17.25));
    let vase=distance(p.xz,vec2f(-14.9,14.52));
    let bowl=distance(p.xz,vec2f(-14.51,16.2));
    let drink=length(vec2f(p.x+14.44,min(abs(p.z-15.21),min(abs(p.z-19.06),abs(p.z-18.778)))));
    let cooler=distance(p.xz,vec2f(-14.69,18.135));
    let mask=min(cooler-.146,min(min(tap-.074,vase-.105),min(drink-.061,bowl-.148)));
    let contact=.29+.36*smoothstep(-.01,.064,mask)+.35*smoothstep(.01,.31,mask);
    let reflected=p.xz+r.xz*.153/max(.05,r.y);
    let shine=odRoomShine(length(reflected-vec2f(-14.51,16.2)),.19);
    let gloss=odRoomShine(abs(reflected.x+14.93),.073)*odRoomShine(abs(reflected.y-17.25),.315);
    return (litBar*(1.-.46*shine-.52*gloss)+opal*(shine*.19+.13*gloss))*contact;
  }
  if(abs(p.x+14.44)<.083&&p.y>45.894&&p.y<46.093&&m==9u&&dz>1.42){
    let zap=odRoomShine(r.y-.13,.041);
    let frost=odSoftField(p.zy*vec2f(78.,132.));
    let glint=smoothstep(.69,.88,frost);
    let gradient=smoothstep(45.86,46.12,p.y);
    return litBar*(.64+.38*gradient+.24*frost)+base*.72*gradient+vec3f(.77,.91,.98)*(.39*slat+.42*glare+.33*zap+.17*glint);
  }
  let tileRadius=length(vec2f(p.x+16.5,max(.0,dz-2.35)));
  if(m==9u&&p.y<45.68&&p.y>44.87&&tileRadius>2.101&&tileRadius<2.14&&p.x> -16.52&&dz<4.51){
    let tileSpan=select(dz/.10444,22.5+19.09859*atan2(max(.0,dz-2.35),max(.01,p.x+16.5)),dz>2.35);
    let cut=abs(fract(vec2f(tileSpan,(p.y-44.9)/.154)+.0001)-.5);
    let bevel=smoothstep(.378,.5,max(cut.x,cut.y));
    let glaze=odSoftField(p.zy*vec2f(32.,41.));
    let cutLight=odRoomShine(r.z+.09*(glaze-.5)-.49,.048);
    let grout=vec3f(.14,.26,.213)*(.091+.18*cutLight);
    let led=odRoomShine(p.y-45.68,.109);
    let seat=length(vec2f(odRoomRepeat(dz-.29*v.z,1.025),p.y-45.47));
    let shell=1.-smoothstep(.17,.314,seat);
    return (litBar*(.41+.36*glaze+.5*led)+vec3f(.034,.151,.145)*cutLight+bevel*grout)*(1.-.33*shell);
  }
  if(m==10u&&p.y>45.403&&p.y<45.79){
    let welt=odRoomShine(p.y-45.736,.006);
    let seam=odRoomShine(p.y-45.703,.0032);
    let stitch=sin((p.z+p.x)*247.);
    let cover=.65+.25*max(0.,dot(n,vec3f(.61,.724,-.31)))+.13*smoothstep(45.43,45.76,p.y);
    let stripe=odRoomShine(n.z+.231,.52);
    return litBar*(cover-.163*stripe-.43*welt-.25*seam*max(.1,stitch))+.085*rim;
  }
  if(m==9u&&p.y>44.89&&p.y<48.&&abs(abs(p.z-17.25)-3.34)<.129&&abs(abs(p.x+16.5)-3.225)<.13){
    let rib=odRoomShine(r.x-.37*r.z-.781,.175);
    let stripe=odRoomShine(r.z+.41,.095);
    let shadow=1.-smoothstep(47.31,48.01,p.y);
    return litBar*(.42+.52*shadow)+vec3f(.48,.39,.31)*rib+vec3f(.29,.33,.35)*stripe;
  }
  if(m==1u&&p.y>47.21&&p.x< -16.24){
    return litBar*.48+vec3f(.79,.84,.89)*(.91*glare+.43*slat+.41*rim);
  }
  return litBar;
}
`;
