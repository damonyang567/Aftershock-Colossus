// Ship-space finishes stay fixed to the machinery as the player walks past.
// Only the engine-room lighting branch evaluates this code.
export const engineWGSL = `
fn odMillSeed(k:vec2f)->f32{
 let a=fract(k.xyx*vec3f(.11369,.13787,.09987));
 let b=a+dot(a,a.yzx+19.19);
 return fract((b.x+b.y)*b.z);
}
fn odMillNoise(uv:vec2f)->f32{
 let k=floor(uv);
 let f=fract(uv);
 let w=f*f*(3.-2.*f);
 let a=mix(odMillSeed(k),odMillSeed(k+vec2f(1.,0.)),w.x);
 let b=mix(odMillSeed(k+vec2f(0.,1.)),odMillSeed(k+vec2f(1.,1.)),w.x);
 return mix(a,b,w.y);
}
// Closest approach of a clipped eye ray to a slightly inclined louvre beam.
// Falling light is blue in the steam above the cylinder heads. The interval
// ends at the actual opaque surface, so a pipe crossing the light masks it.
fn odMillBeam(p:vec3f,v:vec3f,d:f32,centre:vec2f)->f32{
 let slant=vec2f(.29,-.17);
 let a=p.xz+(p.y-4.)*slant-centre;
 let b=v.xz+v.y*slant;
 let k=clamp(-dot(a,b)/(.002+dot(b,b)),0.,d);
 let q=a+b*k;
 let y=p.y+v.y*k;
 let depth=clamp(4.-y,0.,6.);
 let width=.82+.19*depth;
 let plume=exp2(-dot(q,q)/(width*width));
 let mask=smoothstep(-1.3,1.1,y)*(1.-smoothstep(3.81,4.35,y));
 let shaft=.73+.27*sin(6.8*(q.x+.78*q.y)-.11*camera.time);
 return plume*mask*shaft*smoothstep(.0,1.3,k)*smoothstep(.0,1.2,d-k);
}
fn odMillHalo(centre:vec3f,p:vec3f,v:vec3f,d:f32,radius:f32)->f32{
 let delta=centre-p;
 let k=clamp(dot(delta,v),0.,d);
 let q=(delta-v*k)/radius;
 let core=1./(1.+dot(q,q));
 return core*(.39+.61*core)*smoothstep(.0,.32,d-k);
}
// Average a .148-pitch strip over the pixel, including the next strip
// across the cell boundary. A full pitch converges to its area fraction.
fn odMillBars(phase:f32,span:f32)->f32{
 let x=abs(fract(phase+.5)-.5);
 let w=clamp(span,.02,1.);
 let extent=.074+.5*w;
 let nearBar=clamp(extent-x,0.,min(.148,w));
 let nextBar=max(0.,extent+x-1.);
 return (nearBar+nextBar)/w;
}
// Project a pixel onto the horizontal tread. Looking along the platform
// foreshortens the crossbars long before the lengthwise rails disappear.
fn odMillGrate(p:vec3f,v:vec3f)->f32{
 let pitch=vec2f(14.3,15.8);
 let phase=(p.xz-vec2f(-13.68,57.9))*pitch;
 let depth=dot(p-camera.at,camera.forward);
 let pixel=depth*2.*tan(.5*camera.fov)/camera.resolution.y;
 let slope=v.xz/max(.001,v.y);
 let dx=camera.right.xz-slope*camera.right.y;
 let dy=camera.up.xz-slope*camera.up.y;
 let span=pitch*pixel*sqrt(dx*dx+dy*dy);
 let a=odMillBars(phase.x,span.x);
 let b=odMillBars(phase.y,span.y);
 return a+b-a*b;
}
fn odEngineWear(p:vec3f,n:vec3f,m:u32,colour:vec3f,row:f32,ceiling:vec4f)->vec3f{
 if(m==5u||m==1u){return colour;}
 let eye=camera.at-p;
 let d=max(length(eye),.001);
 if(d>43.){return colour;}
 let v=eye/d;
 let r=reflect(-v,n);
 let proximity=1.-smoothstep(3.,15.,d);
 let ax=abs(p.x);
 let uv=select(select(p.xy,p.zy,abs(n.x)>.58),p.xz,abs(n.y)>.66);
 let amber=vec3f(1.,.491,.155);
 let frost=vec3f(.238,.585,1.);
 let fixture=vec3f(-14.16,-.533,61.745);
 let eyeLamp=fixture-p;
 let pool=1./(1.+.39*dot(eyeLamp,eyeLamp));
 let lampDot=max(0.,dot(n,eyeLamp)*inverseSqrt(.01+dot(eyeLamp,eyeLamp)));
 let hot=1./(1.+.29*row*row);
 let top=clamp(n.y*.56+.54,.05,1.);
 let side=clamp(.24+.76*abs(n.x),0.,1.);
 var rgb=colour*(.69+.32*hot)+colour*vec3f(.88,.38,.13)*(hot*(.14+.78*side)+pool*(.76+1.9*lampDot));
 let bank=abs(ax-5.5);
 let machine=bank<2.65&&p.y<1.12&&p.z>35.1&&p.z<60.49;
 let onDeck=p.y< -4.943&&n.y>.64;
 // Reflected overhead louvres, the warm work lights and the longitudinal
 // rails wrap around every rocker cover, polished elbow and painted drum.
 if(!onDeck&&(m==2u||m==9u)){
  let width=.009+.014*smoothstep(3.,19.,d);
  let fleck=.007*proximity*(odMillSeed(floor(uv*82.))-.5);
  let polar=r.y+.22*r.z+fleck+.018*p.y+.047*sin(p.z*1.14);
  let hotLine=1.-smoothstep(.002,width+.018,abs(polar-.31));
  let strip=1.-smoothstep(.003,width+.051,abs(r.x*.48+r.z*.83-.23));
  let band=1.-smoothstep(.035,.26,abs(polar-.65));
  let edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
  let metal=select(.135,.59,m==2u);
  let gold=vec3f(1.,.63,.31);
  let blue=vec3f(.43,.71,1.);
  let lobes=gold*(hotLine*1.61+.38*strip*side)*(.43+hot)+blue*(band*.53+strip*strip*.86+edge*.27)*(.46+top);
  rgb+=lobes*metal*(.54+.46*top);
  if(machine){
   let rowZ=abs(fract((p.z-37.85)/2.59+.5)-.5)*2.59;
   let joint=smoothstep(.91,1.17,rowZ)*smoothstep(-3.92,-1.47,p.y);
   let head=smoothstep(-1.33,-.68,p.y);
   let rim=1.-smoothstep(.011,.077,abs(rowZ-.98));
   rgb*=1.-.62*joint;
   rgb+=head*(vec3f(.98,.604,.294)*(.149*hot+.55*rim)*side+frost*.073*top);
   // Crimp rings, hose braiding and the stamped fasteners of each cover.
   if(p.z<57.75){
    // Oil at the foot of the chrome lift tube and a rubbed outer bend.
    if(m==2u&&proximity>0.&&rowZ<.13&&bank>.43&&bank<.97&&p.y> -.129&&p.y<.68){
     let heel=1.-smoothstep(.0,.082,p.y+.13);
     let elbow=vec2f(bank-.889,p.y-.39);
     let rub=max(0.,1.-dot(elbow,elbow)*54.)*(1.-smoothstep(.02,.118,rowZ));
     rgb*=1.-proximity*(.44*heel+.18*rub);
     rgb+=gold*proximity*(.068*heel+.19*rub*strip);
    }
    if(p.y> -.01&&bank<.44){
     let phase=abs(fract((p.z+.32)*6.4)-.5);
     let clampRing=smoothstep(.30,.47,phase);
     rgb*=.68+.37*clampRing;
     rgb+=vec3f(.69,.51,.31)*(1.-smoothstep(.017,.041,abs(rowZ-.18)));
    }
    if(p.y< -1.56&&p.y> -2.51&&bank>1.96){
     let face=vec2f(rowZ-.797,abs(p.y+2.06)-.217);
     let stud=length(face);
     let seal=min(abs(rowZ-.867),abs(abs(p.y+2.06)-.269));
     rgb*=.62+.38*smoothstep(.014,.037,seal);
     rgb+=vec3f(.98,.74,.47)*(1.-smoothstep(.028,.056,stud));
    }
    if(p.y> -1.42&&p.y< -.18&&bank>1.16){
     let crease=abs(rowZ-.876);
     let slit=1.-smoothstep(.016,.043,crease);
     let edgeLine=1.-smoothstep(.016,.039,abs(rowZ-.825));
     let rivet=1.-smoothstep(.036,.058,length(vec2f(rowZ-.72,p.y+.972)));
     rgb=rgb*(1.-.74*slit-.6*rivet)+vec3f(.68,.49,.37)*edgeLine;
     // Resolve the zinc catches in the inclined shoulder frame. The dark
     // inset stands 3 mm higher. Only the corner reflection trembles.
     if(m==2u&&proximity>0.&&abs(rowZ-.825)<.1021&&p.y< -.64&&p.y> -.77){
      let offset=vec2f(bank-1.512727,p.y+.51);
      let raised=dot(offset,vec2f(.843661,.536875));
      let catchUV=vec2f(rowZ-.825,dot(offset,vec2f(-.536875,.843661))+.281);
      if(abs(raised-.086)<.0015&&abs(catchUV.y)<.0641){
       let margin=vec2f(.102,.064)-abs(catchUV);
       let rolled=1.-smoothstep(.002,.019,min(margin.x,margin.y));
       let bayID=floor((p.z-37.85)/2.59+.5);
       let patina=fract(.381*bayID+.17*floor(ax));
       let score=abs(catchUV.y+.28*catchUV.x-.032);
       let nick=(1.-smoothstep(.001,.005,score))*(1.-smoothstep(.016,.048,abs(catchUV.x+.042)));
       let beat=abs(fract(camera.time*6.+patina)-.5)-.25;
       let tip=vec2f(catchUV.x-.091+.012*r.z,catchUV.y-.054+.024*beat);
       let spark=max(0.,1.-dot(tip,tip)*820.);
       rgb*=1.-proximity*(.18*(1.-rolled)*patina+.29*nick*(1.-smoothstep(3.,7.,d)));
       rgb+=proximity*(blue*.13*rolled+gold*spark*spark*(.49+.38*hot));
      }
     }
     // Shallow stamped access recess on the sloping rocker cover. Keep
     // its rolled lip and countersunk screws off the feed pipe and straps.
     if(rowZ<.77&&p.y> -.93&&p.y< -.27&&abs(n.z)<.3&&abs(bank-1.78+.63636*(p.y+.93))<.023){
      let h=(p.y+.51)*1.185;
      let corner=vec2f(rowZ-.48,abs(h)-.088);
      let stamp=length(max(corner,vec2f(0.)))+min(max(corner.x,corner.y),0.)-.076;
      let seat=1.-smoothstep(-.022,.019,stamp);
      let recess=1.-smoothstep(.007,.032,abs(stamp));
      let lip=1.-smoothstep(.002,.026,abs(stamp-.036));
      let screw=length(vec2f(rowZ-.462,h));
      let socket=1.-smoothstep(.047,.063,screw);
      let fastener=1.-smoothstep(.022,.037,screw);
      rgb*=.81-.22*seat-.36*recess-.43*socket;
      rgb+=vec3f(.42,.43,.44)*lip*(.6-.86*h)+gold*.38*fastener;
     }
    }
   }
   // Perfectly concentric casting seams and countersunk studs on the bell.
   if(p.z>57.65&&p.z<60.36){
    let q=vec2f(ax-5.5,p.y+2.72);
    let rad=length(q);
    let dtheta=abs(fract(3.819719*atan2(q.y,q.x+.00001)+.5)-.5);
    let stud=length(vec2f(rad-1.317,dtheta*.34));
    let guard=1.-smoothstep(.004,.016,abs(p.z-60.34));
    let bolt=(1.-smoothstep(.025,.044,stud))*guard;
    let inset=(1.-smoothstep(.036,.064,stud))*guard;
    let seam=1.-smoothstep(.011,.028,abs(rad-1.441));
    let line=length(vec2f(rad-1.722,dtheta*.45));
    let ring=(1.-smoothstep(.031,.047,line))*(1.-smoothstep(.009,.024,abs(p.z-59.36)));
    let collar=abs(p.z-58.62);
    let weld=1.-smoothstep(.012,.036,abs(collar-.116));
    let shoulder=smoothstep(1.6,2.,rad);
    let cap=1.-smoothstep(.011,.038,abs(rad-1.824));
    let mill=mix(.5,odMillSeed(floor(vec2f(rad*173.,p.z*179.))),proximity);
    rgb=rgb*(1.-.64*inset-.43*seam-.51*weld*shoulder-.37*cap)+bolt*vec3f(.48,.385,.23)+ring*vec3f(.44,.39,.31);
    rgb+=vec3f(.024,.082,.11)*shoulder*(.1+.47*top)*(.38+.64*mill)*smoothstep(-4.58,-3.92,p.y);
    // Cooling slots fall between the flange studs on the sloping casting.
    if(m==9u&&p.y> -4.30&&p.z>58.81&&p.z<59.31&&abs(rad-2.06+.327586*(p.z-58.78))<.032){
     let slot=length(vec2f((.5-dtheta)*.51,max(abs(p.z-59.06)-.126,0.)));
     let aperture=1.-smoothstep(.042,.061,slot);
     let lip=1.-smoothstep(.004,.019,abs(slot-.069));
     let strength=1.-smoothstep(15.,31.,d);
     rgb=rgb*(1.-.81*strength*aperture)+vec3f(.036,.071,.085)*lip*strength;
    }
   }
  }
 }
 // Inspection plates, worn rivet heads and the return of the lifting beam.
 if(abs(p.z-53.325)<1.34&&p.y>2.42&&p.y<3.18&&ax<12.21){
  let trim=abs(abs(p.y-2.81)-.211);
  let axis=abs(fract(p.x*.821+.5)-.5);
  let bolt=1.-smoothstep(.023,.045,length(vec2f(trim,axis)));
  let streak=mix(.5,odMillSeed(floor(vec2f(p.x*44.,p.y*28.))),proximity);
  let hem=1.-smoothstep(.022,.083,trim);
  rgb*=vec3f(1.42,1.32,.91)*(.81+.25*streak)*(1.-.68*hem);
  rgb+=vec3f(.181,.093,.01)*(.42+.34*hot)+vec3f(.475,.371,.234)*bolt;
 }
 if(abs(ax-8.44)<.416&&abs(p.z-56.883)<.041&&p.y> -4.96&&p.y< -2.99){
  let q=vec2f(ax-8.44,p.y+3.997);
  let screw=length(abs(q)-vec2f(.347,.937));
  let split=abs(abs(q.x)-.358);
  rgb*=.61+.39*smoothstep(.004,.014,split);
  rgb+=vec3f(.63,.48,.29)*(1.-smoothstep(.012,.023,screw));
  if(abs(q.x)<.19&&abs(q.y-.165)<.043){
   let ticks=smoothstep(.15,.35,abs(fract(q.x*21.1+.5)-.5));
   rgb=mix(vec3f(.084,.07,.04),vec3f(.97,.53,.026),ticks);
  }
 }
 if(p.y< -4.943&&n.y>.64){
  // Oily patches interrupt the reflections. Darken the recessed gasket
  // and pick up a steel fastener just inside each corner of a floor plate.
  let scale=vec2f(4.14,3.87);
  let grid=(p.xz-vec2f(0.,26.315))/scale;
  let edge=abs(fract(grid+.5)-.5)*scale;
  let seal=smoothstep(.012,.065,min(edge.x,edge.y));
  let bolt=1.-smoothstep(.026,.044,length(edge-.106));
  let wet=odMillNoise(p.xz*vec2f(.62,1.06)+odMillNoise(p.xz*2.11)*.45);
  let oil=smoothstep(.31,.82,wet);
  let occlusion=smoothstep(2.42,3.49,bank)+smoothstep(11.97,13.26,ax);
  let under=1.-smoothstep(12.4,13.5,abs(p.z-47.55));
  rgb*=mix(.77,1.09,oil)*mix(.45,1.,seal)*mix(1.,.62+.38*min(1.,occlusion),under);
  rgb+=vec3f(.25,.28,.28)*bolt;
  // The lower lamp hit is closer to the plate. Once it clears the
  // room by this margin the louvres also miss, even with oil distortion.
  let overhead=abs(ceiling.z)<16.&&abs(ceiling.w-51.4)<26.;
  let fans=p.z>59.25&&p.z<63.95&&ax<10.36;
  var erosion=.0;
  if(overhead||fans){erosion=odMillNoise(p.xz*vec2f(8.6,11.2));}
  if(overhead){
   let ripple=vec2f(.51,.24)*(erosion-.49);
   let hit=ceiling+ripple.xyxy;
   let hatch=1.-smoothstep(1.39,2.88,abs(abs(hit.x)-6.45));
   let slab=hatch*(1.-smoothstep(1.15,2.52,odMillGap(hit.y)));
   let gridLine=smoothstep(.12,.25,abs(fract((abs(hit.x)-6.45)/.36+.5)-.5));
   let rz=odMillGap(hit.w);
   let rx=abs(hit.z)-10.8;
   let streak=exp2(-.48*rx*rx-5.*rz*rz);
   let gloss=.11+.68*oil+.26*erosion;
   rgb+=gloss*(frost*slab*(.17+.29*gridLine)+amber*streak*1.4);
  }
  // The nickel lips under the fan banks catch the louvres. Reflect those
  // low strips in the wet plates, where a thin film trembles with the motors.
  if(fans){
   let sheen=p.xz+.34*r.xz/max(.16,r.y);
   let rip=odMillNoise(p.xz*vec2f(3.7,27.1)+vec2f(.31*camera.time,.47*camera.time));
   let wave=odMillNoise(p.xz*vec2f(1.21,8.23)+vec2f(rip,-.28*camera.time));
   let z=sheen.y-60.39+.21*(rip-.5)+.31*(wave-.5)+.059*(erosion-.5);
   let glint=exp2(-96.*z*z)+.59*exp2(-271.*(z-.46)*(z-.46));
   let soft=exp2(-5.6*z*z);
   let wetFilm=smoothstep(.18,.71,sheen.x*.018+wave*.61+erosion*.29+.20*oil);
   let filmEdge=smoothstep(.23,.48,.62*wet+.38*wave);
   let shine=(.055+.87*wetFilm)*(.11+.89*filmEdge)*seal*(1.-smoothstep(7.87,10.28,ax));
   rgb+=shine*(vec3f(.33,.76,1.23)*soft*.26+vec3f(.79,1.62,2.34)*glint*(.48+.52*rip));
  }
  rgb*=1.-.51*(1.-smoothstep(2.41,2.92,bank))*under;
 }
 if(bank>1.984&&bank<2.24&&p.z>36.5&&p.z<57.38&&p.y< -2.55&&p.y> -4.08){
  // Recessed annulus and a ring of six steel inspection-port fasteners.
  let q=vec2f(p.y+3.33,(fract((p.z-37.85)/2.59+.5)-.5)*2.59);
  let radius=length(q);
  let u=q.x/max(.0001,radius);
  let lobe=abs(u*(4.*u*u-3.));
  let seal=1.-smoothstep(.007,.023,abs(radius-.469));
  let bolt=smoothstep(.961,.989,lobe)*(1.-smoothstep(.028,.049,abs(radius-.53)));
  rgb=rgb*(1.-.68*seal)+vec3f(.32,.335,.34)*bolt;
 }
 var grateGrain=.5;
 if(proximity>.001){
  let stain=odMillNoise(uv*vec2f(9.3,2.7));
  let fine=1.-smoothstep(1.85,6.9,d);
  let grain=odMillSeed(floor(uv*308.));
  grateGrain=mix(.5,grain,fine);
  rgb*=1.+proximity*(stain-.52)*.24+fine*(grain-.5)*.215;
  // Teal service transfers on the steel coolant mains and the straight
  // header runs between collars. Read from either aisle, clear of elbows.
  if(m==2u&&abs(n.x)>.76&&abs(n.z)<.05){
   let mainPipe=abs(ax-15.73)<.47&&abs(p.y+3.95)<.156;
   let header=abs(bank-.31)<.037&&abs(p.y-.56)<.156;
   if(mainPipe||header){
    let centre=select(select(44.325,54.685,p.z>49.),47.65+15.*round((p.z-47.65)/15.),mainPipe);
    let facing=select(-1.,1.,n.x<0.);
    let q=vec2f((p.z-centre)*facing,p.y-select(.56,-3.95,mainPipe));
    if(abs(q.x)<.781){
     let border=min(.755-abs(q.x),.13-abs(q.y));
     // Keep the broad colour band readable from the landing after the
     // fine stencil has faded. Soften its perimeter with distance.
     let blur=.008+.017*(1.-proximity);
     let transfer=smoothstep(-blur,blur,border)*(1.-smoothstep(10.,15.,d));
     let trim=1.-smoothstep(.013,.025,border);
     let arrow=1.-smoothstep(.009,.024,abs(q.x*facing-.627+abs(q.y)*.82));
     var ink=0.;
     // COOLANT, five columns per stencil plus one blank. Fade the
     // lettering before foreshortening makes the strokes subpixel.
     let textUV=vec2f((q.x+.5125+.1175*facing)*40.,(.081-q.y)*37.);
     let aspect=max(.05,abs(v.x));
     let legible=1.-smoothstep(4.*aspect,10.*aspect,d);
     if(legible>0.&&all(textUV>=vec2f(0.))&&all(textUV<vec2f(41.,6.))){
      let glyphs=array<u32,7>(0x1d10862eu,0x1d18c62eu,0x1d18c62eu,0x3e108421u,0x231fc62eu,0x239ad671u,0x0842109fu);
      let cell=vec2u(textUV);
      let col=cell.x%6u;
      let bit=(glyphs[cell.x/6u]>>(5u*cell.y+col))&1u;
      ink=select(0.,legible*f32(bit),col<5u);
     }
     let paint=mix(vec3f(.012,.135,.148),vec3f(.76,.79,.67),max(ink,max(.63*trim,arrow)*proximity));
     rgb=mix(rgb,paint*(.57+.38*top+.17*stain),transfer*.86);
    }
   }
  }
  if(p.x< -14.42&&abs(p.z-61.57)<.39){
   let local=vec2f(p.x+14.78,p.z-61.57);
   let a=atan2(local.y,local.x);
   let edge=abs(abs(p.y+1.11)-.5);
   let join=1.-smoothstep(.003,.013,abs(edge-.044));
   let hole=length(vec2f(1.59*(fract(a*1.91+.5)-.5),edge-.104));
   let head=1.-smoothstep(.017,.034,hole);
   rgb=rgb*(1.-.75*join)*(.87+.21*grain)+vec3f(.42,.31,.18)*head;
  }
  if(m==9u){
   let rim=length(p.xz-vec2f(-14.09,62.72));
   let wheel=rim<.474&&abs(p.y+1.925)<.054;
   let rail=(abs(ax-12.47)<.091&&p.y> -2.93&&p.y< -1.77)||
     (abs(abs(p.z-61.34)-1.18)<.071&&p.x> -12.59&&p.x< -8.81&&p.y< -1.77);
   if(wheel||rail){
    // A rubbed handwheel and rail expose small islands of grey primer.
    let scuff=odMillNoise(uv*55.+p.y*2.1);
    let scrape=scuff+.16*(grain-.5)+.19*(stain-.5);
    let chip=smoothstep(.841,.936,scrape)*fine*select(1.,.79,rail);
    let line=1.-smoothstep(.009,.085,abs(r.y-.43+r.x*.13));
    rgb=mix(rgb,vec3f(.179,.166,.144)*(.54+grain*.8),chip);
    rgb=rgb*vec3f(1.55,1.33,1.14)+vec3f(1.17,.71,.36)*line*proximity*(1.-chip);
   }
  }
 }
 // The grate outlives the fine wear pass. Stop at the last exposed
 // tread so the wet plates and drain covers below keep their finish.
 if(m==2u&&n.y>.89){
  let stair=p.x> -12.47&&p.x< -8.92&&abs(p.z-61.34)<1.18&&p.y< -3.1&&p.y> -4.9;
  let walk=abs(ax-13.68)<1.143&&abs(p.y+2.96)<.01&&abs(p.z-47.5)<17.;
  if(walk||stair){
   let light=odMillGrate(p,v);
   let polish=select(.21,.26,stair);
   let cavity=mix(.026,.116,smoothstep(3.8,6.45,d));
   let grate=rgb*(cavity+.78*light)+polish*vec3f(.87,.81,.68)*light*(.52+.48*grateGrain);
   rgb=mix(grate,rgb,smoothstep(35.,43.,d));
  }
 }
 var gas=.0;
 var vapour=.0;
 if(max(camera.at.y,p.y)> -1.26&&d>1.3){
  gas=odMillBeam(p,v,d,vec2f(-6.45,43.9))+odMillBeam(p,v,d,vec2f(-6.45,51.4))+
      odMillBeam(p,v,d,vec2f(6.45,43.9))+odMillBeam(p,v,d,vec2f(6.45,58.9));
  // The relief branch vents a narrow jet that expands and lifts. Evaluate
  // only the portion between the viewer and the first visible surface.
  let nozzle=vec3f(-8.96,2.96,48.23);
  let jet=vec3f(-.962,.257,.096);
  let rel=p-nozzle;
  let b=v-jet*dot(v,jet);
  let s=clamp(-dot(rel,b)/(.001+dot(b,b)),0.,d);
  let sampleP=rel+v*s;
  let travel=dot(sampleP,jet);
  if(travel>0.&&travel<3.2){
   let q=sampleP-jet*travel;
   let w=.081+.337*travel;
   let taper=exp2(-2.24*dot(q,q)/(w*w));
   if(taper>.005){
    let uv0=vec2f(travel-camera.time*1.34,q.y+q.z*.58);
    let air=odMillNoise(uv0*3.93);
    let swirls=odMillNoise(uv0*8.26+vec2f(.37*camera.time,air));
    vapour=taper*(1.-smoothstep(.16,3.12,travel))*(.42+.65*air+.59*swirls)*smoothstep(.0,.38,s);
   }
  }
 }
 let lamp=odMillHalo(fixture,p,v,d,.169);
 let beacon=odMillHalo(vec3f(-5.48,3.37,54.14),p,v,d,.26);
 let hatch=odMillHalo(vec3f(-10.4,-1.02,26.59),p,v,d,.84);
 let haze=.00162*d;
 rgb=mix(rgb,vec3f(.104,.195,.31),haze)+frost*(gas*.26);
 rgb=mix(rgb,vec3f(.79,.89,1.),min(.74,vapour*.59));
 rgb+=amber*(lamp*.85+hatch*.93)+vec3f(1.,.042,.008)*beacon*1.78;
 let gray=dot(rgb,vec3f(.235,.679,.086));
 rgb=mix(vec3f(gray),rgb,1.235);
 // White porcelain dial under a slightly convex lens, with a fine shaded
 // edge under the bezel. Preserve the black engraving and red pressure arc.
 if(abs(p.z-61.797)<.013&&abs(p.x+14.16)<.154&&abs(p.y+1.18)<.154){
  let q=(p.xy-vec2f(-14.16,-1.18))/.15;
  let rr=dot(q,q);
  if(rr<1.){
   let paper=smoothstep(.169,.37,gray)*(1.-smoothstep(.37,.66,rgb.r-rgb.g)*smoothstep(.7,.81,rr));
   let dial=vec3f(.825,.741,.603)*(.75+.13*q.y-.39*smoothstep(.62,1.,rr));
   let glint=exp2(-161.*abs(q.x+.48*q.y-.51))*.07;
   rgb=mix(rgb,dial,paper*.91)+glint;
  }
 }
 rgb*=.865+.118*smoothstep(.055,.83,gray);
 return max(vec3f(0.),rgb);
}
`
