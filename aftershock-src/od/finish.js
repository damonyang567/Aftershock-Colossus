import {teakWGSL} from './finishTeak.js';
import {softWGSL} from './finishSoft.js';
import {metalWGSL} from './finishMetal.js';

// Finishes operate on the shadowed radiance. Only the thin clear coat sees
// the full sky at grazing angles. Tinted fibre glass retains its hue on the
// underside, where the reflected sun comes through the opposite shell.
export const finishWGSL = `
${teakWGSL}
${softWGSL}
${metalWGSL}
// The arc is too close to the rider to get away with flat orange paint.
// Rounded beads catch a highlight on the sunward edge and cast a fine lip.
fn odBeads(uv:vec2f,dist:f32)->vec2f {
 let lattice=vec2f(uv.x+.34*uv.y,uv.y-.23*uv.x)*vec2f(29.,24.);
 let field=floor(lattice);
 let q=fract(vec3f(field.xyx)*vec3f(.1031,.103,.0973));
 let h=q+dot(q,q.yzx+33.33);
 let seed=fract((h.xxy+h.yzz)*h.zyx);
 let d=(fract(lattice)-.5+(seed.xy-.5)*.56)*vec2f(1.,.81);
 let radius=.021+.207*seed.z*seed.z;
 let a=dot(d,d)/max(.0002,radius*radius);
 let body=(1.-smoothstep(.48,1.24,a))*(1.-smoothstep(1.5,5.7,dist));
 let b=d/max(.02,radius)+vec2f(.3,-.4);
 let glint=1.-smoothstep(.015,.31,dot(b,b));
 return vec2f(body,body*(1.38*glint+.36*smoothstep(.37,.74,a)));
}
// Use the original deck coordinates so droplets do not slide when a craft
// accelerates or banks. Long reflections wrap the moulded hull and fairing.
fn odSkiGloss(localP:vec3f,n:vec3f,v:vec3f,colour:vec3f,env:vec3f,shade:f32,dist:f32)->vec3f {
 let r=reflect(-v,n);
 let pin=1.-smoothstep(.007,.065,abs(r.y-.28-.21*r.x));
 let top=smoothstep(-.15,.62,r.y);
 let paint=smoothstep(.026,.185,max(colour.r,max(colour.g,colour.b)));
 let glaze=.31+.69*paint;
 var c=colour+glaze*((.063+.125*top)*env+vec3f(.48,.55,.63)*pin*(1.-.58*shade));
 if(dist<5.7){
  let bead=odBeads(localP.xz+vec2f(.39,.62)*localP.y,dist);
  let amount=glaze*(.35+.65*smoothstep(.05,.62,abs(n.y)));
  c=c*(1.-bead.x*.4*amount)+vec3f(1.42,1.35,1.22)*bead.y*(.5+.5*top)*amount;
 }
 return c;
}
fn odVarnish(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,env:vec3f,shade:f32)->vec3f {
 let sun=normalize(vec3f(.58,.77,-.36));
 let direct=1.-.88*shade;
 let r=reflect(-v,n);
 let glare=max(0.,dot(r,sun));
 let rim=1.-clamp(dot(n,v),0.,1.);
 let rim2=rim*rim;
 let chroma=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b));
 let flume=smoothstep(.18,.56,chroma)*smoothstep(43.5,45.3,p.y);
 let forward=smoothstep(.16,1.,-dot(v,sun));
 let firm=pow(glare,165.)*2.15+pow(glare,23.)*.14;
 let horizon=1.-smoothstep(.015,.13,abs(r.y-.055));
 if(flume<=.38||p.z<=22.||p.z>=99.2||p.y<=46.){
  let open=smoothstep(35.,44.,p.y);
  let coat=.035+.58*rim2*rim2*rim;
  let pearly=base*vec3f(1.,.78,.52)*(.08+.26*forward)*flume*(.45+.55*direct);
  let bright=env*(.69+.31*open)+vec3f(.91,.88,.79)*horizon*(.26+.52*flume)*open;
  let reflected=mix(colour,bright+colour*.28,coat*(.63+.37*direct));
  return reflected+pearly+vec3f(1.,.909,.73)*direct*firm*(.36+.84*flume)+
    vec3f(.34,.56,.83)*open*flume*(.025+.07*rim2)*smoothstep(.3,.8,r.y);
 }
 let d=distance(camera.at,p);
 let warm=smoothstep(.07,.42,base.r-base.b);
 let gel=mix(vec3f(.017,.61,.8),vec3f(1.,.20,.004),warm);
 let facing=dot(n,sun);
 let lit=smoothstep(-.14,.76,facing)*direct;
 let body=colour*mix(vec3f(.66,.96,1.08),vec3f(1.67,1.17,.216),warm);
 // Coloured light also travels through the translucent glass-fibre shell.
 // The shaded wall sees an amber reflection from the opposite bank.
 let scatter=.058+.12*forward+.054*max(0.,-facing);
 let resin=body*(.64+.71*lit)+gel*scatter;
 let lip=abs(r.y-.46+.09*r.z-.067*r.x);
 let narrow=1.-smoothstep(.004,.043+min(.061,d*.00072),lip);
 let wide=1.-smoothstep(.025,.177,lip);
 let bluelight=vec3f(.75,.893,1.);
 let warmwhite=vec3f(1.03,.884,.69);
 let lamp=mix(bluelight,warmwhite,warm);
 let reflectedSky=mix(env,env*(.18+gel*.82),.53);
 let glaze=(.029+.48*rim2*rim2*rim)*(.67+.33*direct);
 let skyLine=(.24+1.71*lit)*(.072*wide+.574*narrow);
 var finish=mix(resin,reflectedSky+resin*.4,glaze)+lamp*(firm*direct+skyLine+.032*horizon);
 if(d<17.){
  let lane=select(7.,12.,p.x>9.5);
  let dx=p.x-lane;
  let off=abs(dx);
  // The two entry ramps use the same 13 metre ease as the ride spline.
  let reach=clamp((98.-p.z)/13.,0.,1.);
  let plunge=select(2.65,5.35,p.x>9.5)*reach*reach*(3.-2.*reach);
  let h=p.y-61.+plunge;
  let launch=smoothstep(82.7,86.1,p.z)*(1.-smoothstep(98.,98.5,p.z))*
    (1.-smoothstep(1.72,1.92,off))*(1.-smoothstep(1.57,1.87,h))*smoothstep(-.4,-.18,h);
  let nearFit=1.-smoothstep(11.,17.,d);
  let arc=dx*.65+sign(dx)*h*.88;
  let path=vec2f(arc,p.z-.27*plunge);
  var coverage=0.;
  if(launch>0.){
   // The sunlit upper edge and a strip of rushing water are reflected
   // in the clear coat. The reflections break up near the waterline.
   let swash=odSoftField(path*vec2f(6.5,1.4)+vec2f(0.,camera.time*3.74));
   let warp=odSoftField(path*vec2f(33.,9.)+vec2f(swash,camera.time*24.6));
   let grain=odSoftField(path*vec2f(124.,38.)+vec2f(.68*warp,swash));
   let streaks=odSoftField(path*vec2f(87.,4.2)+vec2f(swash,swash+13.65*camera.time));
   let scatterLine=(.042*(swash-.5)+.018*(warp-.5)+.027*(grain-.5))*(1.-smoothstep(.4,1.5,h))+.009*(streaks-.5);
   let elevation=abs(n.x)+scatterLine;
   let lower=abs(elevation-.711+.043*n.x+.114*r.y+.062*r.z-.032*r.x);
   let crown=abs(elevation-.987+.0025*n.x-.009*r.y-.005*r.x);
   let ribbon=smoothstep(.30,.73,.46*warp+.28*streaks+.26*grain);
   let lightBar=(1.-smoothstep(.002,.029,lower))*(.044+1.54*ribbon*ribbon);
   let penumbra=(1.-smoothstep(.015,.099,lower))*.159*(.18+.82*ribbon);
   let topEdge=(1.-smoothstep(.0004,.0045,crown))+.18*(1.-smoothstep(.002,.024,crown));
   let beam=(lightBar+penumbra+(.027+1.16*ribbon*ribbon)*topEdge)*(.067+1.38*lit);
   let hairline=(1.-smoothstep(.001,.061,abs(streaks-.48)))*(.1+.9*ribbon)*(.02+.076*lit);
   let red=mix(vec3f(.024,.49,.75),vec3f(1.,.156,.003),warm);
   let wetLook=(resin+red*(.043+.11*swash))*(.76+.17*warp+.14*streaks)+lamp*(beam+hairline)+
     reflectedSky*(.013+.20*rim2*rim2)+lamp*(.091*skyLine+direct*firm);
   finish=mix(finish,wetLook,launch*nearFit);
   let wash=off+.29*(swash-.5)+.096*(warp-.5);
   if(wash<1.25&&h<.62){
    let wet=(1.-smoothstep(.74,1.25,wash))*(1.-smoothstep(.31,.6,h));
    coverage=launch*wet*nearFit;
   }
  }
  if(p.z<81.&&camera.at.y>44.8&&d<13.&&abs(p.y+1.68*n.y-camera.at.y)<2.1+.20*d){
   // Each translucent roof insert admits a shaft of sun. Project the
   // inside of the tube onto its centreline so the band follows the bend.
   let mid=p.xz+1.68*n.xz;
   let centre=select(vec2f(.1,52.),vec2f(8.,46.),warm>.5);
   let delta=mid-centre;
   let radial=length(delta);
   let axial=atan2(delta.x,select(1.,delta.y,radial>.001))*1.75070437+.21;
   let seam=abs(fract(axial)-.5);
   let sleeve=1.-smoothstep(.038,.091,seam);
   let soft=1.-smoothstep(.072,.34,seam);
   let lipglow=1.-smoothstep(.003,.021,abs(seam-.057));
   let transfer=smoothstep(-.68,.77,-facing);
   let ceiling=smoothstep(-.92,.57,-n.y);
   let inside=(1.-smoothstep(8.,13.,d))*smoothstep(9.,13.,radial)*
    (1.-smoothstep(77.,81.,p.z))*smoothstep(46.3,48.5,p.y);
   let transmission=mix(vec3f(.032,.73,.96),vec3f(1.,.285,.022),warm);
   let halo=(.082+.384*soft+.725*sleeve)*(.23+.77*transfer);
   let lipshine=lamp*lipglow*(.135+.28*transfer);
   let band=transmission*halo+lipshine+lamp*.086*sleeve;
   let reflection=abs(fract(axial+.38*r.y+.13*r.z)-.5);
   let sheen=(1.-smoothstep(.009,.037,reflection))*(.08+.44*rim2);
   let grain=odSoftField(vec2f(axial*17.6,n.y*19.+sin(axial*7.3)));
   let saturateFilm=vec3f(1.)+inside*.21*(grain-.5);
   let graze=abs(n.y-.345+.089*r.x-.072*r.z+.034*(grain-.5));
   let arcLight=1.-smoothstep(.002,.037,graze);
   let glint=lamp*arcLight*(.03+.25*soft+.04*grain);
   finish=finish*(1.-inside*.11)*saturateFilm+inside*(band*ceiling+glint+sheen*transmission);
   // Blend the sheet up the curved side of the tube. Its broken water
   // edge climbs higher against the wall at the outside of each bend.
   if(n.y>.65&&inside>.01){
    let shore=odSoftField(vec2f(axial*11.+select(1.,-1.,warm>.5)*camera.time*2.3,n.y*9.));
    let wetEdge=smoothstep(.65,.863,n.y+.076*(shore-.5)+.031*(grain-.5));
    coverage=inside*wetEdge;
   }
  }
  if(coverage>.002){
   finish=mix(finish,odChuteWater(p,n,v,base,env,shade,camera.time,vec2f(0.)),coverage);
  }
  if(d<6.6){
   // Droplets sit on the mould, while the stream slides underneath.
   // Each carries a dark refracted foot, a caustic and a small sun image.
   let plane=select(select(p.xy,p.zy,abs(n.x)>abs(n.z)),p.xz,abs(n.y)>.7);
   let uv=select(plane,path,launch>.45);
   let lattice=vec2f(uv.x+.218*uv.y,uv.y-.132*uv.x)*vec2f(12.1,14.86);
   let cell=floor(lattice);
   let hash=fract(cell.xyx*vec3f(.1031,.103,.0973));
   let a=hash+dot(hash,hash.yzx+33.33);
   let random=fract((a.xxy+a.yzz)*a.zyx);
   let radius=.019+.169*random.z*random.z;
   let point=(fract(lattice)-.5+.55*(random.xy-.5))*vec2f(.85,1.);
   let m=dot(point,point)/(radius*radius);
   let near=1.-smoothstep(2.1,6.6,d);
   let exposed=near*(1.-coverage);
   let visibility=exposed*smoothstep(.036,.116,radius)*(.39+.61*lit);
   if(m<1.9){
    let z=point/radius;
    let bodyMask=1.-smoothstep(.63,1.28,m);
    let reflection=z-vec2f(.36,-.32);
    let lens=1.-smoothstep(.018,.246,dot(reflection,reflection));
    let drop=1.-smoothstep(.05,.31,abs(m-.77));
    let flux=max(0.,z.y-z.x)*drop;
    finish*=1.-visibility*(.42*bodyMask+.42*drop);
    finish+=visibility*lamp*(2.9*lens+.65*flux+.031*drop);
   }
   if(d<5.7&&p.z>81.){
    let micro=odBeads(uv*.91,d);
    finish+=micro.y*lamp*(.13+.19*lit)*exposed;
   }
  }
 }
 return finish;
}
fn odFrond(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,shade:f32)->vec3f {
 let sun=normalize(vec3f(.58,.77,-.36));
 let d=distance(camera.at,p);
 let direct=1.-.79*shade;
 let incidence=dot(sun,n);
 if(base.r>base.g*1.22){
  // Split fibre bundles run up the trunk. A pair of light and dark shoulders
  // along a curved scar catches the sun above the foot of each old petiole.
  let side=vec2f(p.x+.63*p.z,p.z-.63*p.x);
  let st=vec2f(select(side.x,side.y,abs(n.x)>.77),p.y);
  let husk=odSoftField(st*vec2f(12.1,3.17));
  let scar=fract(6.17*p.y+.29*husk+.18*n.z+.156*n.x);
  let band=smoothstep(.03,.155,scar)*(1.-smoothstep(.89,1.,scar));
  let lip=smoothstep(.085,.19,scar)*(1.-smoothstep(.19,.32,scar));
  let relief=1.-smoothstep(8.,23.,d);
  let grain=odSoftField(st*vec2f(63.,9.37)+husk);
  var fibres=0.;
  if(d<11.){fibres=(odSoftField(st*vec2f(124.2,13.83)+grain*1.8)-.5)*(1.-smoothstep(3.1,11.,d));}
  let rind=1.+.59*(husk-.5)+.76*(grain-.5)+.93*fibres+relief*(.31*lip-.51*(1.-band));
  let bleached=mix(colour,vec3f(dot(colour,vec3f(.28,.61,.11))),.26+.2*husk);
  return (bleached+vec3f(.012,.009,.006))*rind+vec3f(.052,.041,.03)*max(0.,incidence)*direct*lip*relief;
 }
 // The crown is almost opaque at its heart. Light leaves a translucent
 // golden fringe along the thinnest blades, and a cool glint on the cuticle.
 let st=vec2f(p.x+.64*p.y-.35*p.z,p.z-.34*p.y+.17*p.x);
 let cloud=odSoftField(st*vec2f(2.28,2.7));
 let canopy=smoothstep(.12,.88,cloud*.8+.3*shade);
 let near=1.-smoothstep(4.3,18.,d);
 var feather=.0;
 var ribs=.0;
 if(near>0.){
  feather=(odSoftField(st*vec2f(10.71,19.7)+cloud*1.17)-.5)*near;
  // Offset paired veins. Fade before the leaf subtends a single pixel.
  let vein=dot(p,vec3f(31.64,45.7,-23.91))+.42*cloud+.136*feather;
  ribs=((1.-smoothstep(.019,.139,abs(fract(vein)-.5)))-.176)*near;
 }
 let level=.84+.28*cloud+.32*feather+.18*ribs-.19*canopy;
 let green=vec3f(.85,.98,.89);
 let edge=1.-clamp(dot(n,v),0.,1.);
 let through=max(0.,-incidence);
 let amber=vec3f(1.67,1.16,.405);
 let transmission=amber*base*(.076+through*(.45+.62*cloud)+.25*edge*edge);
 let reflected=reflect(-v,n);
 let sunDot=clamp(dot(reflected,sun),0.,1.);
 let wax=(.075*pow(sunDot,14.)+.63*pow(sunDot,116.))*(.79+.78*feather+.32*ribs);
 let gloss=vec3f(.96,.901,.66)*wax+vec3f(.047,.075,.087)*edge*edge*edge*smoothstep(-.06,.73,reflected.y);
 let bounce=vec3f(.198,.136,.046)*base*(.35+.65*cloud);
 return colour*green*level+bounce+direct*(transmission*(1.-canopy*.41)+gloss);
}
fn odChuteWater(p:vec3f,n:vec3f,v:vec3f,base:vec3f,env:vec3f,shade:f32,t:f32,path:vec2f)->vec3f {
 let dist=distance(camera.at,p);
 let close=1.-smoothstep(4.3,16.3,dist);
 let vein=1.-smoothstep(1.7,7.2,dist);
 let warm=smoothstep(.07,.42,base.r-base.b);
 let launch=smoothstep(82.5,86.,p.z)*smoothstep(53.,56.,p.y);
 let x=p.x-select(7.,12.,p.x>9.5);
 let side=abs(x);
 // The film uses continuous route coordinates. Only reflections on
 // the surrounding mould and the separate runout need a local projection.
 let clearSill=base.r>.054&&base.r<.35&&p.y>55.3&&p.y<56.2;
 var flow=vec2f(p.x,p.z+.37*p.y);
 if(path.x>0.){
  flow=path;
 }else if(clearSill){
  let q=p.xz-vec2f(13.,56.);
  flow=vec2f(length(q),-23.*atan2(q.x,q.y));
 }else if(warm>.5&&p.z<69.){
  let q=p.xz-vec2f(8.,46.);
  flow=vec2f(length(q),-21.*atan2(q.y-q.x,-q.x-q.y));
 }else if(warm<.5&&p.z<81.&&p.y>49.9){
  let q=p.xz-vec2f(.1,52.);
  flow=vec2f(length(q),22.*atan2(q.y*.808-q.x*.589,-q.y*.589-q.x*.808));
 }
 let uv=flow+vec2f(0.,3.25*t);
 let roll=odSoftField(uv*vec2f(2.32,1.27));
 let surge=odSoftField(uv*vec2f(5.33,3.95)+vec2f(roll*1.88,roll-t*1.1));
 let arc=uv+vec2f(.127*roll+.041*surge,.217*roll+.096*surge);
 let stream=odSoftField(arc*vec2f(18.9,6.3)+vec2f(.0,2.52*t));
 // Keep the highlights narrow across the current and stretched downhill.
 // A gentler warp holds each filament together between successive frames.
 let silk=uv+vec2f(.018*(roll-.5)+.005*(surge-.5),.05*(roll-.5)+.023*(surge-.5));
 let lace=odSoftField(silk*vec2f(57.,7.)+vec2f(.38*stream,5.73*t));
 var glint=.5;
 if(dist<10.){
  glint=mix(odSoftField(silk*vec2f(112.,9.)+vec2f(.33*stream,.2*lace-t*2.1)),.5,smoothstep(6.2,10.,dist));
 }
 let bank=launch*(1.-smoothstep(.06,.39,abs(side-.74+.23*(roll-.5)+.063*(stream-.5))));
 let front=roll*.47+surge*.35+stream*.18+.105*bank;
 let bubbles=smoothstep(.49,.80,front+(.14*(stream-.5)+.18*(lace-.5))*close);
 let fringe=1.-smoothstep(.018,.083,abs(front+.115*(lace-.5)-.61));
 let fleck=smoothstep(.459,.842,.47*lace+.53*glint);
 let froth=clamp((bubbles*(.35+1.04*fleck)+.51*fringe*fleck)*(.37+.63*close),0.,1.);
 let rim=1.-clamp(mix(abs(dot(n,v)),abs(v.y),.67),0.,1.);
 let slope=clamp(.71*(stream-.5)+.34*(surge-.5)+.27*(lace-.5)*close,-.47,.47);
 let streak=1.-smoothstep(.006,.098,abs(slope-.15));
 let beam=streak*streak*(.14+.96*fleck)*vein;
 let sun=1.-.52*shade;
 let white=vec3f(1.24,1.16,1.09);
 let orange=vec3f(1.43,.202,.011);
 let sky=mix(vec3f(.16,.48,.62),vec3f(.18,.184,.23),warm);
 var floor=mix(vec3f(.002,.421,.613),orange,warm);
 if(clearSill){
  // In the glass span, see the dark sea and the steel hoop reflections
  // through the running film. Wavelets stretch a hoop into a broken arc.
  // Convert polar travel to the seventeen equally spaced collars. The
  // position term corrects the changing radius through the outboard bend.
  let q=p.xz-vec2f(13.,56.);
  let phase=1.55828+.27106*23.*atan2(q.x,q.y)+dot(q,vec2f(.036304,-.061134))+.14*(roll-.5)+.05*(stream-.5);
  let seam=abs(fract(phase)-.5);
  let mullion=1.-smoothstep(.015,.062,seam);
  let trim=1.-smoothstep(.004,.019,abs(seam-.055));
  let deep=mix(vec3f(.004,.082,.156),vec3f(.005,.49,.57),smoothstep(.13,.86,roll));
  floor=deep*(.92-.53*mullion)+vec3f(.56,.74,.88)*trim*(.29+.55*surge);
 }
 let caustic=.61+.75*roll+.32*(surge-.5)+.38*(stream-.5)*close;
 let shadowBank=.32*launch*smoothstep(-.12,.87,x);
 let tint=floor*caustic*(1.-.24*bank-shadowBank);
 let reflectance=.012+.27*rim*rim*rim+.09*stream*close;
 let surface=mix(tint,mix(sky,env,.49),reflectance)+white*beam*.77;
 let aerated=mix(vec3f(.62,.70,.79),white,clamp(.59+.42*slope+.69*fleck,0.,1.));
 return sun*(mix(surface,aerated,froth)+white*fleck*fleck*bubbles*vein*.79);
}
// The foam on the slides' runs.
fn odChuteFoam(p:vec3f,base:vec3f,colour:vec3f,shade:f32,t:f32)->vec3f{
 if(base.r>.46&&base.g>.46){return colour;}
 let cap=odSoftField(p.xz*vec2f(33.2,14.68)+vec2f(.0,t*17.18));
 let water=base*.89+vec3f(.026,.045,.041);
 return mix(water,vec3f(1.18,1.15,1.09),smoothstep(.12,.79,cap))*(.89-.21*shade);
}
`;
