// Coordinates are in metres on the ship. Use a projected pixel footprint here
// so filtered fibres and mineral detail can run inside a material branch.
export const softWGSL = `
fn odSoftField(st:vec2f)->f32{
 let c=floor(st);
 let q=fract(st);
 let w=q*q*(3.-2.*q);
 let h=fract(vec4f(0.,.1031,.11369,.21679)+dot(c,vec2f(.1031,.11369)));
 let j=fract(vec4f(0.,.09737,.18315,.28052)+dot(c,vec2f(.09737,.18315)));
 let a=(h+19.19)*(j+3.1);
 let b=fract(a*(j+h+1.13));
 return mix(mix(b.x,b.y,w.x),mix(b.z,b.w,w.x),w.y);
}
// Fold the paired lounge groups onto one side of the salon. The geometry
// has a single 44 m floor, so the corner light bake cannot resolve the bases
// of the banquettes, ceramic tubs or the piano dais in its centre.
fn odSoftSalon(q:vec2f)->vec3f{
 let px=abs(q.x);
 let row=select(vec2f(10.,-102.),vec2f(11.6,-114.),q.y< -108.);
 let seat=abs(vec2f(px,q.y)-row);
 let r=length(seat);
 let lounge=max(abs(r-2.05)-.49,.59*seat.y-.805*seat.x);
 let stone=select(vec2f(12.4,-108.),vec2f(8.4,-120.),q.y< -114.);
 let tub=length(vec2f(px,q.y)-stone)-1.28;
 let palm=length(vec2f(px-7.16,q.y+92.6))-.67;
 let dais=length(q+vec2f(0.,117.))-3.8;
 let nearSide=min(min(lounge,r-.31),min(min(tub,palm),dais));
 return vec3f(nearSide,lounge,px-row.x);
}
// Reflect the forward salon in the stone, including the bronze window
// frames and the piano, without a second scene draw. The reflected ray
// intersects the same 22 x 26 m elliptical bow as the glazing.
fn odSoftMirror(p:vec3f,v:vec3f,env:vec3f,blur:f32,grain:f32)->vec3f{
 let ray=-v.xz/max(.08,v.y);
 let q=(p.xz+vec2f(0.,104.))/vec2f(22.,26.);
 let d=ray/vec2f(22.,26.);
 let a=max(.00001,dot(d,d));
 let b=dot(d,q);
 let rise=clamp((sqrt(max(0.,b*b-a*(dot(q,q)-1.)))-b)/a,0.,42.);
 let hit=q+d*rise;
 let h=p.y+rise+.15*grain;
 var reflected=env;
 if(hit.y<0.&&h<48.7){
  let angle=atan2(-hit.y,hit.x);
  let col=abs(fract(angle*5.092958+.5)-.5)*4.61;
  let row=min(abs(h-39.55),abs(h-43.84));
  let width=.084+.027*rise+blur;
  let grid=1.-smoothstep(.032,width+.03,min(col,row));
  let front=smoothstep(34.56,34.9+width,h)*(1.-smoothstep(47.49,48.49,h));
  let marine=mix(vec3f(.058,.255,.374),env,smoothstep(34.8,41.9,h));
  let frame=mix(marine,vec3f(.112,.074,.052),grid*(.93-.31*blur));
  let rim=1.-smoothstep(.01,.092+width,abs(h-34.67));
  reflected=mix(env,frame+vec3f(1.88,1.09,.424)*rim,front);
 }
 // The top of the piano is higher at the raised end of its lid.
 let piano=p.xz+(35.6-p.y)*ray+vec2f(-13.*odFrames[3].x,117.);
 let local=vec2f(dot(piano,vec2f(.406737,.913545)),dot(piano,vec2f(-.913545,.406737)));
 let taper=smoothstep(.07,1.85,-local.y);
 let body=max(abs(local.x+.28*taper)-1.05+.51*taper,abs(local.y+.129)-1.73);
 let lid=1.-smoothstep(-.13,.24+blur,body);
 let brass=1.-smoothstep(.01,.12+blur,abs(body-.095));
 let furniture=odSoftSalon(p.xz+.54*ray);
 let upholstery=mix(vec3f(.77,.56,.39),vec3f(.67,.082,.025),smoothstep(-.38,.38,furniture.z));
 let pigment=mix(upholstery,vec3f(.18,.097,.048),smoothstep(.02,.28,furniture.y));
 let polish=1.-smoothstep(-.23,.41+blur,furniture.x);
 let reflection=mix(reflected,pigment,polish*.88);
 if((u32(odFrames[44].y)&32u)!=0u){return reflection;}
 return mix(reflection,vec3f(.016,.015,.019),lid*.93)+vec3f(.44,.27,.1)*brass;
}
fn odSoft(p:vec3f,n:vec3f,v:vec3f,m:u32,base:vec3f,colour:vec3f,env:vec3f,shade:f32,t:f32)->vec3f{
 let face=clamp(dot(n,v),0.,1.);
 let edge=1.-face;
 let rim=edge*edge*edge;
 let footprint=length(camera.at-p)*.00145/max(.19,face);
 let uv=select(select(p.xy,p.zy,abs(n.x)>abs(n.z)),p.xz,abs(n.y)>max(abs(n.x),abs(n.z)));
 if(m==8u){
  // Successive limestone cuts alternate direction at the bookmatched
  // joints. Gently displaced strata keep the vein width independent of
  // slab scale. The high frequencies vanish before the joints shimmer.
  let atrium=p.z< -72.&&p.z> -130.1&&abs(p.x)<22.1&&p.y>33.75;
  let hall=atrium&&p.y<34.2;
  let size=select(vec2f(1.48,.92),vec2f(2.2,2.24),hall);
  let slab=(uv+select(vec2f(0.),vec2f(0.,74.),hall))/size;
  let tile=floor(slab);
  let seed=fract(dot(tile,vec2f(.72389,.39467)));
  let dist=(.5-abs(fract(slab)-.5))*size;
  let aa=clamp(footprint,.002,.53);
  let joint=(1.-smoothstep(0.,.006+aa,min(dist.x,dist.y)))*(.006/(.006+aa))*smoothstep(.86,.98,n.y);
  let pair=vec2f(abs(fract(slab.x*.5)-.5)*2.,fract(slab.y))*size;
  let stone=fract(dot(vec2f(floor(tile.x*.5),tile.y),vec2f(.31783,.5721)));
  let st=vec2f(pair.x-.39*pair.y,pair.y+.39*pair.x)+stone*12.3;
  let cloud=odSoftField(st*vec2f(.79,2.57));
  let fine=1.-smoothstep(.019,.114,footprint);
  var bed=.5;
  if(fine>0.){bed=odSoftField(st*vec2f(3.48,12.57)+cloud*1.54);}
  let fissure=abs(cloud-.44+.31*(bed-.5));
  let vein=(1.-smoothstep(.002,.042+aa*.17,fissure))*fine*smoothstep(.17,.53,bed);
  var grain=0.;
  if(footprint<.022){grain=odSoftField(st*vec2f(19.,67.)+bed*2.9)-.5;}
  let minerals=(cloud-.5)*.229+(bed-.5)*.246*fine+grain*.253*(1.-smoothstep(.003,.022,footprint));
  let albedo=colour*(1.+minerals+(seed-.5)*.091-.68*joint-vec3f(.174,.235,.267)*vein);
  let gloss=select(.058+.246*rim,.093+.375*rim,atrium)*(1.-.66*joint-.29*vein);
  var local=env;
  var contact=1.;
  if(atrium&&n.y>.98&&p.y<34.35){
   let amb=odSoftSalon(p.xz).x;
   contact=select(1.,.29+.4*smoothstep(-.09,.37,amb)+.31*smoothstep(-.06,1.43,amb),hall);
   local=odSoftMirror(p,v,env,aa,.58*(cloud-.5)+.42*(bed-.5));
   // Low-angle shadowed bays pick up a cool cast from the water outside.
   let subsurface=mix(vec3f(.955,.965,1.054),vec3f(1.036,.974,.945),1.-shade);
   return mix(albedo*contact*subsurface,local,gloss)+local*(1.-shade)*.041;
  }
  if(atrium&&n.y>.99&&abs(p.x)<6.1&&p.z> -97.5&&p.z< -81.){
   // The descending stair catches a warm sliver from the illuminated
   // riser above it, broadening and fading across each polished tread.
   let overhang=fract((-p.z-81.)/.41);
   let nose=1.-smoothstep(.035,.59,overhang);
   let slit=1.-smoothstep(.025,.22,abs(overhang-.71));
   let flare=.36+.64*cloud;
   local+=vec3f(2.09,1.23,.36)*flare*(.62*nose+.52*slit);
   contact=.94-.2*nose;
  }
  return mix(albedo*contact,local,gloss)+local*(1.-shade)*.014;
 }
 let micro=1.-smoothstep(.0012,.006,footprint);
 let soft=1.-smoothstep(.009,.037,footprint);
 var pile=0.;
 if(soft>0.){pile=(odSoftField(uv*vec2f(64.,42.))-.5)*soft;}
 if(m==10u){
  // Woven linen has a faint irregular slub between the much finer
  // interlocking yarns. Fade the weave long before distant fabrics alias.
  let f=abs(fract(uv*vec2f(144.,167.)+vec2f(.27,-.43)*pile)-.5);
  let warp=((f.x-.25)*(f.y-.25)*2.41+(f.y-.25)*.19)*micro;
  let nap=(.011+.135*rim)*(.75+.25*n.y);
  var textile=colour;
  var relief=.19;
  var fuzz=1.;
  let high=p.y>49.8&&p.x< -10.&&p.z>0.&&p.z<33.;
  let garden=abs(p.x)>5.&&abs(p.x)<14.3&&p.z> -65.&&p.z< -29.;
  let sail=garden&&p.y>46.45&&abs(n.y)>.58;
  let hibiscus=(p.y>45.03&&p.y<45.74&&abs(p.x)>17.&&p.z> -19.&&p.z<41.4)||
   (garden&&p.y>45.27&&p.y<46.32&&abs(p.x)<8.1);
  if(hibiscus&&base.r>.724&&base.g>.013&&base.g<.56&&base.b<.033){
   // Light passes through the translucent petal margins. The denser
   // crimson throat is a separate material and stays cool in shade.
   let angle=abs(dot(n,vec3f(.563,.747,-.349)));
   let petal=mix(base,vec3f(1.,.36,.018),.21);
   let patina=odSoftField(uv*vec2f(18.2,36.8)+.31*pile);
   let veins=abs(fract(dot(uv,vec2f(57.48,17.31))+.93*patina)-.5);
   let flute=1.-smoothstep(.026,.109,veins);
   let thickness=(.55+.34*angle+.34*edge)*(.86+.26*patina+.19*flute*soft);
   let transmitted=petal*vec3f(1.35,1.05,.67)*thickness;
   let gold=vec3f(.27,.081,.008)*edge*edge;
   return .68*colour+transmitted*(.97-.31*shade)+gold;
  }
  if(garden&&p.y>44.&&p.y<49.56){
   relief=.105;
   let center=round((p.z+47.)/13.)*13.-47.;
   let loc=vec2f(abs(p.x)-9.75,p.z-center);
   let row=abs(loc.y)-1.65;
   if(p.y<44.02){
    // The woven mat sits just off the planks. Bed plinths cast a wide
    // penumbra, narrowing to a sharp occlusion at the table pedestal.
    let foot=length(max(vec2f(0.),abs(vec2f(loc.x,row))-vec2f(1.026,.658)));
    let table=length(loc);
    let shadeBed=1.-smoothstep(.006,.495,foot);
    let shadeTable=1.-smoothstep(.121,.338,table);
    let braid=abs(fract((p.x+.54*p.z)*38.)-.5);
    let rope=(1.-smoothstep(.18,.44,braid))-.56;
    textile*=(1.-.58*shadeBed-.66*shadeTable)*(1.+.126*rope*soft);
   }else if(p.y<45.20&&abs(loc.x)<1.32&&abs(row)<.91){
    // Two raised pillows meet at the centre of each backrest. Light
    // drops away under their lower lip and in the cushion-to-seat seam.
    let seat=1.-smoothstep(44.574,44.681,p.y);
    let weight=1.-smoothstep(.12,.37,length(vec2f(loc.x+.536,abs(row)-.34)));
    let crease=1.-smoothstep(.012,.171,abs(loc.x+.641));
    let sink=1.-smoothstep(.012,.18,abs(p.y-44.583));
    let contact=1.-.37*weight*seat-.31*crease*sink;
    let skylight=(.075+.104*max(0.,n.y))*(.4+.6*shade);
    textile=(textile+base*vec3f(1.03,.72,.446)*skylight)*contact;
   }
  }
  if(high||sail){
   // Backside transmission varies with the angle to the sun. Warp from
   // the four high corners of the garden tents, or the two bar masts.
   let outside=select(-n,n,n.y>0.);
   let incidence=max(0.,dot(outside,vec3f(.563,.747,-.349)));
   let sunlit=base*(vec3f(.529,.403,.305)+vec3f(1.56,1.33,1.12)*incidence);
   var mast=select(vec3f(-13.95,60.83,7.12),vec3f(-12.11,57.59,31.45),p.z>20.24);
   var tension=1.;
   if(sail){
    let center=clamp(round((p.z+47.)/13.),-1.,1.)*13.-47.;
    let side=select(-1.,1.,abs(p.x)>9.75);
    let back=select(-1.,1.,p.z>center);
    let top=47.54+select(1.36,1.87,center== -47.)*(.5+.5*side*back);
    mast=vec3f(sign(p.x)*(9.75+4.02*side),top,center+4.51*back);
    tension=1.-smoothstep(2.42,3.84,min(4.02-abs(abs(p.x)-9.75),4.51-abs(p.z-center)));
   }
   let delta=p-mast;
   let reach=max(.23,length(delta));
   let phase=dot(delta,vec3f(.917,-.31,.278))/reach;
   let pull=(1.-smoothstep(1.2,select(12.8,5.62,sail),reach))*smoothstep(.07,.44,reach)*tension;
   let fold=.175*sin(phase*40.+.22*reach)+.064*sin(phase*91.-.15*reach);
   let crease=1.+fold*pull-.21*(1.-smoothstep(.01,.74,reach));
   let through=.47+.41*smoothstep(-.12,.29,-n.y);
   textile=mix(colour,sunlit,through)*crease;
  }else if(garden&&p.y>44.07&&base.b>.31&&abs(abs(p.x)-9.75)>2.92){
   // Soft sailcloth gathers and darkens behind the brass tie.
   let light=abs(dot(n,vec3f(.563,.747,-.349)));
   let tie=1.-smoothstep(.04,.56,abs(p.y-45.26));
   let full=.56+.51*light;
   textile=mix(colour,base*vec3f(1.08,.91,.72)*full,.42+.19*light)*(1.-.32*tie);
  }else if(p.x>12.14&&p.x<14.06&&p.z< -17.67&&p.z> -18.81&&p.y<45.17&&p.y>44.08){
   // Hero chaise. Follow the axis of the terry roll, press it down
   // into the cushion and shade the curved shadow running under the hem.
   let d=p.xz-vec2f(13.50,-18.055);
   let a=dot(d,vec2f(-.9863,.165));
   let b=dot(d,vec2f(-.165,-.9863));
   let h=p.y-44.622;
   let dist=length(vec2f(max(0.,abs(a)-.291),b));
   let towel=abs(a)<.334&&abs(b)<.12&&h>-.1046&&h<.12&&length(vec2f(b,h))<.121;
   if(towel){
    // Loop pile has pronounced tufts that break up the grazing highlight.
    let fuzzUV=vec2f(a+.52*h,b+.72*h);
    let tuft=odSoftField(fuzzUV*vec2f(95.,136.)+pile*.71)-.5;
    let fleck=odSoftField(fuzzUV.yx*vec2f(205.,178.)+tuft)-.5;
    let lift=1.-smoothstep(.004,.017,footprint);
    let roll=smoothstep(-.106,.004,h);
    let faceRoll=.39+.61*roll;
    let thread=1.+(.67*tuft+.54*fleck)*lift;
    textile*=thread*faceRoll;
    relief=.58;fuzz=1.37;
   }else if(p.y>44.365&&p.y<44.558){
    let crush=1.-smoothstep(.03,.183,dist);
    let shadow=1.-smoothstep(.027,.166,length(vec2f(max(0.,abs(a-.056)-.297),b-.044)));
    let pinch=sin(87.*a+6.*sin(4.1*a)+39.*dist)*(1.-smoothstep(.08,.31,dist));
    textile*=1.-.49*crush-.25*shadow+.044*pinch;
   }else if(p.y<44.35&&abs(n.y)<.83){
    // Curved horizontal canes slide beneath upright bindings on alternate rows.
    let st=vec2f(select(p.x,p.z,abs(n.x)>.61)*22.,(p.y-44.102)*40.);
    let reed=abs(fract(st)-.5);
    let pair=fract((floor(st.x)+floor(st.y))*.5);
    let surface=select(reed.y,reed.x,pair>.2);
    let fold=.91+.23*(1.-smoothstep(.05,.49,surface))-.27*smoothstep(.33,.5,surface);
    textile*=mix(1.,fold,1.-smoothstep(.008,.038,footprint));
   }
  }else if(p.y>36.99&&p.y<38.36&&p.z< -44.&&p.z> -54.&&p.x>9.96&&p.x<20.04){
   let loc=p.xz-vec2f(15.,-49.);
   let radius=length(loc);
   let seat=radius>2.72&&radius<4.32&&(p.y>37.19)&&loc.y<.22;
   if(seat){
    let theta=atan2(loc.y,loc.x);
    let start=select(-3.14,-1.89,theta> -1.914);
    let arc=(theta-start)/.241;
    let nearest=clamp(2.*round(.5*(arc-.5)),0.,4.);
    let along=(arc-nearest-.5)*.863;
    // A soft shadow under each pillow, and a pinched line between
    // successive pads, even when the bulk of the settee is in shadow.
    let fold=abs(fract(arc+.5)-.5)*.81;
    let dr=radius-3.55;
    let contact=1.-smoothstep(.223,.54,length(vec2f(along,dr*1.32)));
    let under=1.-smoothstep(37.566,37.637,p.y);
    let seam=1.-smoothstep(.002,.044+footprint,fold);
    let crease=1.-smoothstep(.021,.143,abs(radius-3.786));
    textile*=1.-under*(.36*contact+.19*seam+.21*crease);
    if(p.y>37.54&&radius<3.79&&base.r<.78&&abs(along)<.534&&p.y>37.61){
     // Two sea-green cushions carry the same small ivory diamond motif
     // as the pool runner. The sewn piping is a separate edge material.
     let iv=vec2f(along,p.y-37.9);
     let pos=iv*vec2f(7.94,6.86);
     let cell=abs(fract(pos+.5)-.5);
     let diamond=abs(cell.x+cell.y-.311);
     let pattern=(1.-smoothstep(.012,.038+footprint*2.3,diamond))*(1.-smoothstep(.006,.024,footprint));
     let embroidered=select(.009,.31,base.b>base.r*1.15);
     textile+=vec3f(.89,.696,.43)*pattern*embroidered*(.59+.41*max(n.y,0.));
     textile*=.73+.27*smoothstep(37.56,37.81,p.y);
    }
   }else if(abs(p.y-37.02)<.017&&radius<5.){
    let comb=odSoftField(p.xz*vec2f(17.6,39.14))-.5;
    textile*=1.+.26*comb*soft+.089*cos(radius*66.)*(1.-smoothstep(.014,.07,footprint));
    relief=.46;
   }
  }
  return textile*(1.+warp+pile*relief)+sqrt(max(base,vec3f(0.)))*nap*fuzz;
 }
 var pore=0.;
 if(micro>0.){pore=odSoftField(uv*221.)-.5;}
 let textureAmt=pile*.19+pore*.29*micro;
 if(m==11u){
  // Tumbled hide has a warm, broader reflection than polished joinery.
  let sheen=mix(vec3f(.63,.385,.23),env,.59)*(.012+.184*rim)*(1.+pile*.61);
  return colour*(1.+textureAmt)+sheen;
 }
 return colour*(1.+textureAmt*.65)+env*(.005+.053*rim);
}
`;
