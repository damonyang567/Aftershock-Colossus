// The five windows share one continuous view of a reef, with the incident
// ray bent as it enters the water. All distances in the scene are metres.
export const loungeWGSL = `
fn odLoungeFinish(p:vec3f,n:vec3f,v:vec3f,base:vec3f,m:u32,interior:vec3f,t:f32)->vec3f {
  let r=reflect(-v,n);
  let brass=vec3f(1.,.533,.167);
  let ocean=vec3f(.046,.59,.73);
  let z=p.z+67.5;
  let bay=odRoomRepeat(z-2.5,5.);
  // Reflections wrap around the bevels and the sill. The strips only
  // reach as far into the room as the pressure glass itself.
  if(p.x<24.81&&p.x>7.64&&p.y< -2.84&&p.y> -3.95&&abs(z)>2.09&&abs(z)<14.11){
    let table=select(vec2f(11.45,10.4),vec2f(20.95,5.99),p.x>16.4);
    let q=vec2f(p.x,abs(z))-table;
    let radius=length(q);
    if(radius<.126&&m==0u){
      return brass*(.81+2.89*max(.0,dot(n,v)))+vec3f(.37,.22,.114);
    }
    if(radius<.75&&m==8u){
      let glass=length(vec2f(q.x-.22,abs(q.y)-.32));
      let contact=min(glass-.08,radius-.11);
      let beam=odRoomShine(radius,.51);
      return (interior*(.56+.34*beam)+brass*.51*beam)*(.21+.79*smoothstep(-.04,.089,contact));
    }
    if(radius<.54&&m==9u){
      let shine=odRoomShine(r.x-r.z*.4-.29,.09);
      return vec3f(.31,.071,.012)+brass*shine*1.24+ocean*.29*(1.-max(.0,dot(n,v)));
    }
    if(radius>1.04&&radius<2.43&&(m==10u||m==11u)){
      let hair=odSoftField(p.zy*127.+p.x*42.);
      let side=smoothstep(-.82,.89,n.y-.17*n.z);
      let beam=odRoomShine(radius-1.44,.42);
      let seam=odRoomShine(radius-1.91,.12);
      return interior*(.51+.49*side-.28*seam+.12*hair)+base*brass*(.075+.29*beam)*side;
    }
  }
  if(p.x>27.45&&abs(z)<12.62&&m==2u){
    let metal=select(vec3f(.93,.97,.98),vec3f(1.,.637,.281),base.r>base.b);
    let rim=odRoomShine(r.y-.18*r.z-.105,.043);
    let pin=odRoomShine(r.x+.42*r.z+.18,.065);
    let join=1.-.49*odRoomShine(bay,.25);
    let upper=smoothstep(-.33,.68,r.y);
    let strip=mix(vec3f(.035,.049,.06),ocean*.84,upper)*join;
    return metal*(strip+vec3f(.93,.85,.732)*(rim*1.34+pin*.79))+interior*.61;
  }
  if(m==0u&&abs(p.y+3.974)<.002&&abs(z+.14)<.97&&p.x>25.1&&p.x<27.5){
    let q=p.xz-vec2f(26.43,-67.64);
    let radius=length(q);
    let waves=sin(radius*43.-t*12.4+.22*sin(q.x*13.+t*4.71));
    let swell=sin(radius*21.-t*8.3+.43*cos(q.y*9.-t*1.69));
    let slope=(q/max(.02,radius))*(.19*waves+.098*swell)/(1.+radius*2.15);
    let rr=reflect(-v,normalize(vec3f(slope.x,1.,slope.y)));
    let w=p.yz+(28.85-p.x)*rr.yz/max(.037,rr.x);
    let frame=odRoomRepeat(w.y+80.,5.);
    let window=smoothstep(-3.57,-3.31,w.x)*(1.-smoothstep(-.44,-.25,w.x))*smoothstep(.084,.26,frame);
    let caustic=odRoomShine(w.x+3.72,.059)*smoothstep(.23,.6,rr.x);
    let crest=odRoomShine(waves-.84,.111)*odRoomShine(radius,.38);
    return vec3f(.008,.035,.039)+ocean*(.029+window*.54)+vec3f(.62,.88,.94)*(caustic+.58*crest);
  }
  if(p.y>.065){
    let porthole=odRoomShine(p.x-26.4,3.67)*(1.-smoothstep(11.7,13.2,abs(z)));
    let ripple=odSoftField(p.xz*vec2f(.91,.74)+vec2f(.19,-.23)*t);
    let folds=odSoftField(p.xz*vec2f(2.74,1.93)+vec2f(.31,.22)*t+ripple*.75);
    let scatter=odRoomShine(ripple+.41*folds-.615,.057);
    let grain=odSoftField(p.xz*vec2f(50.6,1.61));
    let trim=odRoomShine(bay-.157,.149);
    let light=odRoomShine(p.x-21.,3.38)*odRoomShine(abs(z)-5.99,2.14);
    let oiled=interior*(select(.92,1.,m==2u)+select(.133,.33,n.y< -.92)*(grain-.5))*(1.-.46*trim);
    return oiled+ocean*porthole*(.034+.136*scatter)+brass*(.058*light+.078*trim*light);
  }
  if(p.x>27.85&&abs(z)<12.61&&m==9u){
    let frame=smoothstep(.02,.16,bay);
    let sill=min(abs(p.y+.3),abs(p.y+3.5));
    let edge=odRoomShine(sill-.12,.19);
    return interior*(.39+.43*frame)+ocean*(.038+.105*edge+.043*frame);
  }
  if(p.z> -51.77&&p.x>15.37&&p.x<25.04&&p.y> -2.67&&p.y<.29){
    let y=odRoomRepeat(p.y+2.63,.87);
    let groove=.5+.5*cos(143.*p.x);
    let led=odRoomShine(y-.106,.13);
    let glass=odRoomShine(r.z-.63*r.x+.18,.071);
    if(p.z> -50.94){return interior*.56+brass*(.22+.78*groove)*(.034+.42*led);}
    return interior*(.69+.39*led)+vec3f(.88,.79,.65)*(.73*glass+.17*led);
  }
  return interior;
}
fn odReefSeed(cell:vec2f)->vec3f{
  let a=fract(vec3f(cell.xyx)*vec3f(.1031,.103,.0973));
  let b=a+dot(a,a.yzx+33.33);
  return fract((b.xxy+b.yzz)*b.zyx);
}
fn odReefSchool(q:vec2f,t:f32,water:vec3f,fade:f32)->vec3f{
  let uv=vec2f(q.x-t*.32,q.y+.21*sin(q.x*.84+t*.62))*vec2f(1.37,3.28);
  let seed=odReefSeed(floor(uv));
  let local=(fract(uv)-.5+(seed.xy-.5)*.51)/(seed.z*.53+.49);
  let u=local.x;
  let beat=cos(t*(8.4+2.1*seed.x)+seed.y*62.+u*6.);
  let v=local.y+(.12+.16*seed.y)*u-(.006+.055*(1.-smoothstep(-.22,.08,u)))*beat;
  let trunk=(u-.023)*(u-.023)*44.+v*v*28.;
  let tail=max(max(-u-.237,u+.081),abs(v)+u*1.32+.137);
  let cover=(1.-smoothstep(.005,.036,min(tail,(trunk-1.)*.074)))*smoothstep(.32,.5,seed.z);
  let sides=vec3f(.011,.114,.14)*(.65+1.14*seed.y)+vec3f(.35,.69,.68)*(1.-smoothstep(.01,.086,abs(v+.039)))*seed.x;
  let eye=1.-smoothstep(.008,.026,length(vec2f(u-.106,v-.042)));
  let iridescent=1.-smoothstep(.002,.026,abs(v+.021+.55*(u-.072)*(u-.072)));
  let scale=sides*(.67+.49*smoothstep(-.18,.069,v))*(1.-.91*eye);
  return mix(water,scale+vec3f(.096,.28,.22)*iridescent*seed.y,fade*cover);
}
// Silhouette of a slowly banking eagle ray. A tapered foil wraps over
// the leading edge of the pectoral fins as they sweep upward.
fn odReefRay(q:vec2f,t:f32,water:vec3f)->vec3f{
  let bank=sin(t*.229-.17);
  let local=q-vec2f(-3.52+1.16*bank,2.02+.165*cos(t*.61));
  let x=local.x*.745;
  let y=local.y+(.035+.14*bank)*local.x;
  let u=abs(x);
  let wing=u*u*(.36*cos(t*1.67-.9*u)-.061)-.068*sin(u*4.57);
  let h=y-wing;
  let fin=.203*max(0.,1.-u)*(1.-.37*u)+.021;
  let skin=max(u-1.,abs(h)-fin);
  let body=length(vec2f(x*1.59,h-.01))-.257;
  let head=length(vec2f(x*1.55,h+.106))-.235;
  let tailZ=h-.15;
  let tail=max(max(-tailZ,tailZ-.48),abs(x+.13*tailZ+.14*tailZ*tailZ)-.017+.015*tailZ);
  let shape=min(tail,min(min(body,head),skin));
  let upper=smoothstep(-.11,.12,h);
  let front=1.-smoothstep(-.012,.014,shape);
  let edge=1.-smoothstep(.002,.037,abs(shape));
  let skinUV=47.*vec2f(x,h);
  let spot=odReefSeed(floor(skinUV));
  let dotUV=fract(skinUV)-.5+.44*(spot.yz-.5);
  let fleck=(1.-smoothstep(.07,.254,length(dotUV)))*smoothstep(.43,.85,spot.x)*smoothstep(.013,.126,h);
  let underside=mix(vec3f(.026,.21,.255),vec3f(.002,.039,.088),upper);
  let dorsal=vec3f(.1,.48,.54)*(edge*.95+fleck*.65);
  let mouth=1.-smoothstep(.015,.027,length(vec2f(.22*x,.01+h+.19-3.*x*x)));
  let pupil=1.-smoothstep(.009,.02,length(vec2f(abs(x)-.136,h+.04)));
  return mix(water,(underside+dorsal)*(1.-.82*mouth-.73*pupil),front*.94);
}
fn odLoungeWindow(p:vec3f,v:vec3f,colour:vec3f,t:f32)->vec3f {
  let window=vec2f(p.z+67.5,p.y+3.5);
  let ray=-v.zy*inverseSqrt(max(.01,1.77778-dot(v.zy,v.zy)));
  let d=window+ray*4.21;
  let h=smoothstep(-2.,3.47,d.y);
  let arc=d.x+.48*d.y+.17*t;
  let wave=odSoftField(vec2f(.83*arc+.2*sin(t*.37),.115*d.y+t*.12));
  let broad=odSoftField(vec2f(2.57*arc+.23*wave,.12*d.y-t*.17));
  let fine=odSoftField(vec2f(7.43*arc+.9*broad,.4*d.y-.27*t));
  let shafts=smoothstep(.28,.84,.52*wave+.35*broad+.13*fine);
  // The same folds that split the sun shafts focus thin, slanting
  // ribbons of light. A weaker second line trails each bright fold.
  let grain=odSoftField(vec2f(d.x*3.7+fine,d.y*19.+d.x*3.2+2.3*broad-.34*t));
  let fold=grain+.27*wave+.14*fine-.79;
  let stria=1.-smoothstep(.012,.087,min(abs(fold),1.9*abs(fold+.145)));
  let sheen=(.48*smoothstep(.56,.95,grain+.24*wave)+stria*(.19+.44*shafts))*smoothstep(1.85,4.02,d.y);
  let abyss=mix(vec3f(.001,.012,.042),vec3f(.001,.19,.325),h);
  var water=abyss+vec3f(.096,.665,.654)*(shafts*(.1+.61*h)+.84*sheen)+
    vec3f(.08,.39,.336)*smoothstep(1.73,3.96,d.y);
  let farRock=odSoftField(vec2f(d.x*.52,2.31))+.42*odSoftField(vec2f(d.x*2.76,9.6));
  let rockCover=1.-smoothstep(.07,.18,d.y-farRock+.36);
  water=mix(water,vec3f(.003,.071,.097)*(.52+shafts),.74*rockCover);
  let farShoal=window+ray*5.98;
  let density=1.-smoothstep(.41,1.05,abs(farShoal.y-2.13-.48*sin(farShoal.x*.8)));
  if(density>0.&&rockCover<1.){
    water=odReefSchool(farShoal*1.51,t*.53,water,.54*density*(1.-rockCover));
  }
  let q=window+ray*.94;
  // Fan roots tuck into the shelf. Fold the flared crown around its
  // nearest curved rib, then comb fine, ascending pinnae off both sides.
  // Composite behind the swimmers to keep their silhouettes clear.
  if(q.y>.08&&q.y<1.54){
    let cell=floor(q.x*.61+.36);
    let sprout=fract((cell+17.31)*(cell+3.71)*vec3f(.153,.263,.419));
    let rise=(q.y-.08)*(.68+.68*sprout.x*sprout.x);
    let span=(.044+rise*(.66+.26*rise))*(.49+.45*sprout.z);
    let offset=fract(q.x*.61+.36)-.5+.24*(sprout.y-.5);
    let axis=offset*1.639+rise*(.54*(sprout.z-.5)-.36*(sprout.y-.5)*rise);
    if(rise<1.&&abs(axis)<span){
      let lateral=axis/span;
      let rib=lateral*(4.1+2.1*sprout.z)+(.63-sprout.x)*rise*rise;
      let stalk=floor(rib+.5);
      let bud=fract(stalk*.618+sprout.z);
      let gap=abs(rib-stalk+(.5-bud)*rise*.43);
      let tip=.99-.34*lateral*lateral-.18*bud+.085*lateral;
      let taper=smoothstep(.0,.17,tip-rise);
      let spine=1.-smoothstep(.018,.091+.07*taper,gap);
      let barb=abs(fract(rise*(13.+6.*bud)-gap*(1.53-.57*gap)+.37*bud)-.5);
      let plume=(1.-smoothstep(.055,.24,barb))*(1.-smoothstep(.21,.49,gap));
      let veil=(.085+.78*plume+.83*spine)*smoothstep(.0,.065,tip-rise-.11*gap)*
        (1.-smoothstep(.76,1.,abs(lateral)))*smoothstep(.0,.13,rise);
      let pigment=mix(vec3f(.49,.039,.21),vec3f(.92,.265,.063),sprout.y);
      let fan=pigment*(.32+.49*rise+.36*shafts)+vec3f(.45,.26,.15)*(.52*spine+.48*(1.-taper));
      water=mix(water,fan,min(.92,veil));
    }
  }
  let rayUV=window+ray*2.64;
  if(abs(rayUV.x+3.52)<2.6){water=odReefRay(rayUV,t,water);}
  let nearShoal=window+ray*1.84;
  let shoal=1.-smoothstep(.23,.56,abs(nearShoal.y-1.31-.78*sin(nearShoal.x*.72+.35*t)));
  if(shoal>0.){
    water=odReefSchool(vec2f(-nearShoal.x,nearShoal.y),t*.64,water,.85*shoal);
  }
  // The original crest cannot exceed 1.443 m. Skip the five mineral
  // fields above it and resolve the smallest polyps only on solid rock.
  if(q.y<1.46){
    let reef=odSoftField(q*vec2f(.85,1.21));
    let relief=reef*.49+odSoftField(q*vec2f(2.12,3.74))*.31;
    let coral=odSoftField(q*vec2f(7.87,6.48)+relief*2.8);
    let stone=odSoftField(q*vec2f(33.83,24.26)+coral*4.6);
    let crest=.17+.22*cos(q.x*2.22)+relief+.16*coral+.093*stone;
    let depthInRock=crest-q.y;
    if(depthInRock> -.009){
      let anemone=odSoftField(q*vec2f(56.,59.)+stone);
      let caps=smoothstep(.39,.66,coral)*smoothstep(.23,.61,stone);
      let speck=smoothstep(.54,.83,anemone)*smoothstep(.39,.78,stone);
      // Amethyst hollows, malachite plates and ruby or amber polyp beds.
      let algae=mix(vec3f(.038,.019,.104),vec3f(.009,.344,.268),smoothstep(.19,.68,relief));
      let polyps=mix(vec3f(.74,.042,.177),vec3f(.99,.415,.045),smoothstep(.34,.68,reef));
      let ledge=mix(algae,polyps,caps)*(.24+.69*stone+.32*anemone);
      let lip=1.-smoothstep(.0,.126,depthInRock);
      let sunward=1.-smoothstep(.08,.66,depthInRock);
      let light=.29+.64*shafts+.36*sunward+.41*lip;
      let catchLight=stria*sunward*(.13+.57*shafts);
      let vein=ledge*light+vec3f(.59,.78,.62)*(catchLight*(.19+.81*stone)+.26*speck+.1*lip);
      water=mix(water,vein,smoothstep(-.009,.007,depthInRock));
    }
  }
  // Marine snow drifts across the separate planes. Reflected light from
  // the overhead halo is caught on the inner face of the thick window.
  let plankton=(window+ray*.67)*vec2f(16.,11.)+vec2f(t*.073,t*.31);
  let seed=odReefSeed(floor(plankton));
  let flake=(fract(plankton)-.28-.44*seed.xy)*vec2f(1.,1.28);
  let snow=dot(flake,flake);
  let reach=.0023+.0061*seed.x;
  let core=1.-smoothstep(.0,reach,snow);
  let haze=1.-smoothstep(.0,4.7*reach,snow);
  let glint=(.83*core*core+.17*haze)*smoothstep(.58,.96,seed.z)*
    (.36+.64*seed.x)*(.28+.42*h+.39*shafts);
  let gl=p.xz+vec2f(v.x,-v.z)*max(0.,-.31-p.y)/max(.05,-v.y);
  let halo=length(vec2f(gl.x-20.95,abs(gl.y+67.5)-5.99));
  let fixture=odRoomShine(halo-1.34,.081)*smoothstep(.035,.16,-v.y);
  let panel=abs(fract((p.z+67.5)*.2+.5)-.5)*5.;
  let frame=min(min(window.y-.13,3.07-window.y),2.322-panel);
  let seal=smoothstep(.0,.16,frame);
  let edgeShine=odRoomShine(frame-.021,.011);
  return water*(.46+.54*seal)+vec3f(.38,.82,.9)*(glint*.68+.21*edgeShine)+vec3f(1.,.68,.36)*fixture*.29+colour*.029;
}
`;
