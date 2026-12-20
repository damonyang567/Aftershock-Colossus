// Water light in world space, paint and droplets in mould coordinates.
export const skiWGSL=`
// A seven-segment LCD with a slanted stroke and mitred line ends. Only
// fragments landing on the recessed instrument glass evaluate this code.
fn odSpeedGlyph(digit:u32,uv:vec2f,aa:f32)->f32{
 let masks=array<u32,10>(63u,6u,91u,79u,102u,109u,125u,7u,127u,111u);
 let bits=masks[min(9u,digit)];
 let p=vec2f(uv.x-.205*uv.y,uv.y);
 let a=abs(p);
 let hor=select(64u,select(8u,1u,p.y>0.),a.y>.5);
 let vert=select(select(16u,32u,p.y>0.),select(4u,2u,p.y>0.),p.x>0.);
 let dx=abs(a.x-.53);let dy=min(a.y,abs(a.y-1.));
 let h=max(dy-.111,a.x+.84*dy-.492);
 let w=max(dx-.103,abs(a.y-.5)+.91*dx-.456);
 let line=min(select(1.,h,(bits&hor)!=0u),select(1.,w,(bits&vert)!=0u));
 return 1.-smoothstep(-aa,aa,line);
}
fn odKph(u:vec2f,aa:f32)->f32{
 let q=vec2f(u.x-.135*u.y,u.y);
 let k=max(abs(q.x+3.04)-.112,abs(q.y)-1.);
 let leg=max(max(-q.x-3.07,q.x+1.72),abs(abs(q.y)-.792*(q.x+3.03))-.14);
 let stem=max(abs(q.x+.62)-.116,abs(q.y)-1.);
 let apertureP=abs(vec2f(q.x+.097,q.y-.525));
 let bowl=abs(max(apertureP.x-.562,apertureP.y-.385)+.109*max(apertureP.x+apertureP.y-.51,0.))-.106;
 let rail=max(abs(abs(q.x-2.31)-.64)-.116,abs(q.y)-1.);
 let bar=max(abs(q.x-2.31)-.64,abs(q.y)-.107);
 return 1.-smoothstep(-aa,aa,min(min(k,leg),min(min(stem,bowl),min(bar,rail))));
}
fn odGauge(uv:vec2f,speed:f32,dist:f32)->vec3f{
 // Rounded display cut-out. The arcs are speed-linked, including at
 // idle and at the three-digit boost speed.
 let sp=u32(clamp(floor(speed+.5),0.,999.));
 let a=abs(uv);
 let q=vec2f(uv.x,uv.y-.015)/.0315;
 let aa=clamp(dist*.032,.023,.36);
 var num=0.;
 if(sp>=100u){
  num=max(num,odSpeedGlyph(sp/100u,q+vec2f(1.61,0.),aa));
  num=max(num,odSpeedGlyph(sp/10u%10u,q,aa));
  num=max(num,odSpeedGlyph(sp%10u,q-vec2f(1.61,0.),aa));
 }else if(sp>=10u){
  num=max(odSpeedGlyph(sp/10u,q+vec2f(.825,0.),aa),odSpeedGlyph(sp%10u,q-vec2f(.825,0.),aa));
 }else{num=odSpeedGlyph(sp,q,aa);}
 let label=odKph((uv+vec2f(0.,.04))/.0108,aa*2.7);
 let arcs=vec2f(a.x-.092,uv.y);
 let edge=.67*arcs.x+.041-a.y;
 let radius=length(arcs);
 let rim=1.-smoothstep(.002,.004,abs(radius-.082));
 let radial=1.-smoothstep(.003,.005,abs(radius-.069));
 let inner=1.-smoothstep(.002,.0038,abs(radius-.055));
 let aperture=smoothstep(-.004,.003,edge-.032);
 let fill=smoothstep(-.008,.004,speed*.000957-.045-uv.y);
 let band=aperture*(rim*.89+radial*.85+.69*inner);
 let halo=exp(-dot(uv*vec2f(7.5,12.3),uv*vec2f(7.5,12.3)));
 let hot=vec3f(.02,1.46,2.19);
 let racing=mix(hot,vec3f(2.5,.2,.025),smoothstep(91.,111.,speed)*smoothstep(.01,.044,uv.y));
 let aqua=vec3f(.007,.053,.081)*halo+vec3f(.002,.009,.018);
 let lit=vec3f(.63,1.62,2.53)*(num+.74*label)+racing*band*(.28+.83*fill);
 let sunband=smoothstep(.034,.077,uv.y+.06*uv.x);
 let glass=vec3f(.049,.119,.157)*sunband+vec3f(.002,.035,.048)*(1.-smoothstep(.022,.073,abs(uv.x-.17*uv.y)));
 return aqua+lit+glass;
}
// A bead casts a dark crescent as it focuses the sun onto the enamel.
// Its silhouette broadens before it becomes smaller than a pixel. The
// reflected pin of light lies opposite the caustic on the lower rim.
fn odSkiDew(uv:vec2f,blur:f32,fall:f32)->vec2f{
 let cell=floor(uv);
 let a=fract(cell.xyx*vec3f(.1031,.11369,.13787));
 let b=a+dot(a,a.yzx+33.33);
 let seed=fract((b.xxy+b.yzz)*b.zyx);
 let r=.038+.191*seed.y*seed.y;
 let centre=fract(uv)-.5+.45*(seed.xz-.5);
 let z=centre/r;
 let d=z*vec2f(1.,1.-.31*fall*seed.y);
 let r2=dot(d,d);
 let fade=smoothstep(blur*.61,blur*1.74+.023,r);
 let soft=clamp(blur/r,.041,.68);
 let body=1.-smoothstep(.75-soft,1.04+soft,r2);
 let reflection=d-vec2f(-.34,.37);
 let glint=1.-smoothstep(.017,.127+.38*soft,dot(reflection,reflection));
 let lip=(1.-smoothstep(.016,.19+soft*.33,abs(r2-.69)))*max(0.,.81*d.x-.98*d.y);
 let tail=fall*smoothstep(.83,.96,seed.y)*smoothstep(.54,1.,z.y)*(1.-smoothstep(1.29,1.78,z.y));
 let streak=tail*(1.-smoothstep(.06,.29+soft*.24,abs(z.x-.12*z.y)));
 return fade*vec2f(.81*body+.27*streak,body*(glint*(2.64-1.85*soft)+.76*lip+.024)+.11*streak);
}
fn odSkiDetail(lp:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,env:vec3f,shade:f32,dist:f32,m:u32,tag:u32)->vec3f{
 let local=lp-vec3f(23.,0.,104.+(f32(tag)-10.)*8.);
 if(m==0u){
  let speed=select(0.,odFrames[46].w,u32(odFrames[1].x)==tag);
  if(dist<9.5){return odGauge(vec2f(local.z,local.y-1.242),speed,dist);}
  return vec3f(.005,.058,.099);
 }
 let r=reflect(-v,n);
 if(m==1u){
  // Convex mirrors pick up a thin band of ocean at their lower edge.
  let side=abs(local.z)-.661;
  let h=(local.y-1.212)*3.4+.19*r.y+.078-.073*side;
  let u=side*3.6+r.z*.5;
  let cloud=odSoftField(vec2f(u*5.6,h*11.3));
  let ridge=.015+.146*odSoftField(vec2f(u*4.1,.86))+.036*odSoftField(vec2f(u*15.2,.38));
  let flecks=odSoftField(vec2f(u*29.,h*122.));
  let distant=(1.-smoothstep(.002,.028,h-ridge))*smoothstep(-.003,.009,h);
  let water=mix(vec3f(.008,.061,.087),vec3f(.046,.23,.30),smoothstep(-.25,0.,h))*(.44+.79*flecks);
  let sky=mix(vec3f(.61,.8,.96),vec3f(.08,.19,.37),smoothstep(.0,.37,h));
  let island=vec3f(.011,.051,.034)*(.6+1.42*flecks)+vec3f(.022,.051,.071);
  let high=mix(sky,vec3f(.925,.964,.989),.69*smoothstep(.46,.93,cloud));
  let ambient=mix(mix(water,high,smoothstep(-.003,.014,h)),island,distant);
  return mix(ambient,env,.185)+vec3f(.018,.023,.034);
 }
 if(dist>16.){return colour;}
 let coat=m==9u;
 let rubber=m==12u||m==10u;
 let seat=m==11u;
 if(!coat&&!rubber&&!seat){return colour;}
 let orange=smoothstep(.16,.65,base.r-base.g);
 let face=clamp(dot(n,v),0.,1.);
 let f=1.-face;
 let fres=f*f*f;
 let sky=smoothstep(-.22,.82,r.y);
 let pin=1.-smoothstep(.003,.051,abs(r.y-.32-.205*r.x));
 let rail=1.-smoothstep(.003,.025,abs(r.y-.412+.08*r.z));
 let gloss=select(select(.31,.53,seat),1.,coat);
 let glint=vec3f(1.28,1.19,1.07)*(.6*pin+.15*rail)*(.34+.66*sky)*gloss;
 let shadeTint=mix(vec3f(.52,.58,.66),vec3f(1.13,.87,.29),orange);
 var c=colour*shadeTint+base*orange*vec3f(.14,.16,.04);
 c=mix(c,vec3f(c.r,.115*c.r+.25*c.g,.009*c.r+.17*c.b),.77*orange);
 let shine=max(0.,dot(r,normalize(vec3f(.58,.77,-.36))));
 let light=max(.14,1.-.81*shade);
 // The same grain drives the pigment and the sparse copper flakes below
 // the clear coat. Foreshortened flakes merge back into the enamel.
 var pores=0.;
 var uv=vec2f(0.);
 let fine=1.-smoothstep(1.2,3.4,dist);
 if(dist<3.9&&(!coat||dist<2.75)){
  let optics=local.x>.042&&local.x<.36&&local.y>1.003;
  let cap=vec2f(local.z,local.y-.52*local.x);
  let fairing=select(local.xz+local.y*vec2f(-.574,.816),cap,optics);
  uv=select(fairing,vec2f(local.x+.76*local.y,local.z+.21*local.y),m==10u);
  pores=odSoftField(uv*vec2f(229.,185.))-.5;
  if(coat){
   let resolved=1.-smoothstep(.75,2.75,dist*(1.+2.*f*f));
   let enamel=orange*smoothstep(.02,.07,base.g);
   let flake=smoothstep(.203,.427,pores)*enamel*light*(.017+.126*shine*shine);
   c+=(c*.115*pores+vec3f(1.,.49,.102)*flake)*resolved;
  }
 }
 c+=glint*(.32+.68*light)+env*(.018+.135*fres+.059*sky)*gloss;
 // Invert the hull pass's view ray after the ride transform. Use the two
 // dominant sea phases and the same tilted water plane as the rider.
 let world=camera.at-v*dist;
 let trim=odFrames[46].xy;
 let height=world.y-odFrames[3].w+trim.x*world.x-trim.y*world.z;
 let exposure=.22+.78*clamp((abs(world.x)-21.)/18.,0.,1.);
 if(height<.34+.208*exposure){
  let swell=.137*sin(dot(world.xz,vec2f(.19,.12))+1.81*camera.time)
           +.071*sin(dot(world.xz,vec2f(-.18,.43))+2.42*camera.time);
  let wl=height-exposure*swell;
  let under=1.-smoothstep(.056,.315,wl);
  let volume=smoothstep(-.09,.068,wl);
  c*=1.-under*(.688-.317*volume);
  if(wl>-.09&&wl<.34&&dist<12.){
   // Short, broken streaks in the reflected sea. Limit the projection
   // near the horizon and broaden the solar core as it recedes.
   let speed=select(0.,odFrames[46].w,u32(odFrames[1].x)==tag);
   var net=.24;
   if(speed<68.){
    let seaRay=world.xz+r.xz*max(0.,wl)/max(.38,-r.y);
    let ripple=odSoftField(seaRay*vec2f(4.7,8.6)+vec2f(.787,-.663)*camera.time);
    let crest=abs(ripple-.526+.085*r.y);
    net=mix(1.-smoothstep(.009,.089+.009*dist,crest),.24,smoothstep(12.,68.,speed));
   }
   let sheen=volume*(1.-smoothstep(.055,.34,wl))*(1.-smoothstep(5.,12.,dist));
   let solar=smoothstep(.36,.96,dot(r,vec3f(.563,-.747,-.349)));
   let flash=net*net*(.043+.57*solar)*light*(.31+.69*gloss)*(.38+.62*fres);
   c+=sheen*(vec3f(.008,.055,.068)*(.23+.85*net)+vec3f(1.,.91,.69)*flash);
  }
 }
 let glossLine=abs(r.y-.415-.263*r.x+.109*r.z);
 let rimSheen=(1.-smoothstep(.002,.029,glossLine))+.41*(1.-smoothstep(.01,.153,glossLine));
 let sunDisk=pow(shine,145.)*3.7+pow(shine,21.)*.109;
 let coatLight=vec3f(1.04,.963,.87)*(light*sunDisk+.61*rimSheen*(.4+.6*light));
 c+=gloss*(coatLight+vec3f(.05,.095,.12)*fres*(1.-sky));
 c*=1.-.184*orange*(1.-sky);
 if(dist<10.4){
  // A fixed projection in mould space follows the craft as it banks.
  // Use a separate projection for the grips to avoid long streaks.
  let panel=vec2f(local.x+.54*local.z,local.y+.59*local.z-.08*local.x);
  let helm=vec2f(local.z-.43*local.x,local.y+.73*local.x+.087*local.z);
  // The #ff7111 shoulder has green channel 28/63 before linearisation.
  // Project across its slope on both sides, excluding the flat nose cap.
  let bevel=coat&&orange>.8&&abs(base.g-.19753)<.005&&local.x>.22&&local.x<1.879;
  let shoulder=vec2f(local.x,local.z-.54*sign(local.z)*local.y);
  let surface=select(select(panel,helm,local.y>1.02||m==10u),shoulder,bevel);
  let blur=dist*(1.+.85*f*f);
  let dew=odSkiDew(surface*17.3,.019*blur,.86);
  let wet=(1.-smoothstep(3.7,10.4,dist))*select(1.,.53,seat);
  let reflection=(.45+.4*sky+.29*light)*select(.62,1.,coat);
  c=c*(1.-dew.x*.71*wet)+vec3f(.93,1.03,1.07)*dew.y*wet*reflection;
  if(dist<3.9){
   var mist=surface*vec2f(48.,54.)+vec2f(7.92,.29);
   var gather=select(1.,.61,seat);
   // The upper orange bevel in the bay loft ends at 61%
   // of the half-beam. Reuse the mist sample along that rolled edge.
   if(bevel){
    let x=local.x;
    let beam=min(min(.39+.475*(x-.22),.58+.03704*(x-.62)),
                 min(.59-.24242*(x-.89),min(.51-.38857*(x-1.22),.374-.61613*(x-1.57))));
    let inset=abs(local.z)-.61*beam;
    mist=vec2f(x*34.+sign(local.z)*7.2,(inset-.012)*31.+.5);
    gather=.52+1.02*(1.-smoothstep(.009,.045,inset));
   }
   let haze=odSkiDew(mist,.045*blur,.11);
   let spray=(1.-smoothstep(1.,3.9,dist))*(1.-dew.x)*gather;
   c=c*(1.-haze.x*.53*spray)+vec3f(.81,.94,1.)*haze.y*spray*reflection*.76;
  }
 }
 if(dist<3.9){
  if(!coat){c*=1.+pores*.48*fine;}
  if(seat){
   let rib=abs(fract((local.x+.265*local.z*local.z)*22.)-.5);
   c*=1.-.29*(1.-smoothstep(.0,.08,rib))*fine;
  }
  if(m==10u){
   // Dense ballistic-knit with an embossed grip and a damp, near-black edge.
   let matUV=vec2f(local.z+.123*local.y,local.x-.58*local.y);
   let weave=abs(fract(matUV*vec2f(228.,188.)+pores*.17)-.5);
   c*=.8+1.43*(weave.x-.25)*(weave.y-.25);
   let underArm=1.-smoothstep(.034,.111,abs(local.z+.49));
   let sideBand=abs(local.z+.45-.055*sin(12.*local.x));
   let thread=(1.-smoothstep(.0007,.0021,sideBand))*smoothstep(.36,.58,fract(186.*local.x));
   let slate=vec3f(.036,.044,.052);
   let arm=smoothstep(-.32,-.18,local.x)*smoothstep(.974,1.15,local.y);
   let ridge=1.-smoothstep(.0,.014,abs(sideBand-.03));
   c+=arm*(vec3f(.31,.139,.048)*thread+slate*(.37+.74*ridge)*underArm);
   let jacket=1.-smoothstep(.29,.335,abs(local.z));
   let seam=(1.-smoothstep(.002,.006,abs(abs(local.z)-.103)))*jacket;
   c+=vec3f(.116,.051,.019)*seam*smoothstep(.915,1.09,local.y);
   c*=.85+.15*smoothstep(.72,1.2,local.y);
   // Textured finger guards follow the knuckles into the curve of the bar.
   if(local.x>.11&&local.y>1.255){
    let finger=clamp(round((-local.z-.412)/.038),0.,3.);
    let centre=vec2f(.225-.012*finger,-.412-.038*finger);
    let d=abs(local.xz-centre)/vec2f(.038,.0165);
    let guard=max(d.x-.57,0.)*2.27;
    let radius=guard*guard+d.y*d.y;
    let raised=1.-smoothstep(.6,1.07,radius);
    let edge=1.-smoothstep(.015,.22,abs(radius-.89));
    c=c*(1.-.32*raised)+vec3f(.039,.049,.062)*raised*(.74+.25*pores)+vec3f(.097,.08,.065)*edge;
   }
   let rim=pow(1.-max(0.,dot(n,v)),3.)*.088;
   c+=vec3f(.38,.49,.67)*rim;
  }else if(rubber){
   let grip=abs(local.z)>.385&&local.y>1.15;
   if(grip){
    let grooves=abs(fract(uv*vec2f(136.,162.))-.5);
    c*=.68+.46*smoothstep(.064,.22,min(grooves.x,grooves.y))*fine;
   }
  }
 }
 return mix(c,colour,smoothstep(12.,16.,dist));
}
`;
