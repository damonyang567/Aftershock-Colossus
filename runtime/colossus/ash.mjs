import {FIRE} from './timing.mjs';
import {sampleFront} from './pressureFront.mjs';
import {groundBounce} from './afterglow.mjs';
import {ease} from './rig.mjs';
import {PRINTS,imprintRows,pressureMarks} from './imprint.mjs';
import {CIRCUIT_FLOATS,powerAt} from './circuits.mjs';
import {CRATER_RADIUS,CRATER_DEPTH} from './basin.mjs';
export const CITY_LIGHT_FLOATS=60+PRINTS*8+CIRCUIT_FLOATS;
// Room light is premultiplied, like the glazing pass. Anchor the shutters
// and room divisions to intact bays. No cards survive a shattered pane.
export const offices=/* wgsl */`
  let baseOffice=shopLite(c,streetImage,n,nv,reflected,px,v,sun,sh,dirt,smudge,coat);
  let evening=smoothstep(.27,.91,nightfall());
  if(camera.space==0u||evening<.005||c.lite.x<2.28||c.lite.y<1.48||abs(n.y)>.047
     ||c.at.y<.75||(c.mat>>16u)!=0u||autoGlass){return baseOffice;}
  let floorCentre=c.at.y+(.5-c.shape.y)*c.lite.y;
  let alongX=abs(n.z)>.5;
  let wall=select(c.at.x,c.at.z,alongX);
  let centre=select(c.at.z,c.at.x,alongX)+(.5-c.shape.x)*c.lite.x;
  let floorKey=round(vec2f(wall*2.5+centre*.13,floorCentre*1.65));
  let bays=max(1.,floor(c.lite.x/select(4.10,3.4,c.lite.y>2.21)));
  let at=c.shape.x*bays;
  let key=floorKey+vec2f(floor(at)*13.,0.);
  let band=cityFxHash(floorKey);
  let brightness=cityFxHash(key+vec2f(1.33,3.47));
  let vacant=select(.51,.26,c.at.y<4.6);
  let occupancy=smoothstep(vacant-.08,vacant+.03,.66*brightness+.34*band);
  if(occupancy<.01){return baseOffice;}
  ${powerAt}
  if(interruption>.997){return baseOffice;}
  let tone=cityFxHash(key+vec2f(-5.31,4.66));
  let uv=vec2f(fract(at),c.shape.y);
  let ray=vec2f(select(v.z,v.x,alongX),v.y);
  let back=uv-ray*(.37/max(.35,nv));
  let soft=clamp(px*.33,.006,.12);
  let shutter=1.-.72*smoothstep(.88-.49*brightness-soft,.88-.49*brightness+soft,uv.y)*step(.61,tone);
  let reveal=smoothstep(.01,.05+soft,min(uv.x,1.-uv.x))*smoothstep(.008,.078+soft,min(uv.y,1.-uv.y));
  let table=1.-.65*(1.-smoothstep(.216,.27+soft,back.y))*smoothstep(.09,.21,back.x)*(1.-smoothstep(.69,.83,back.x));
  let lamp=(1.-smoothstep(.04,.13+soft,abs(back.y-.86)))*(1.-smoothstep(.24,.3+soft,abs(back.x-.46)));
  let warm=mix(vec3f(.93,.68,.367),vec3f(.985,.86,.657),tone);
  let bulb=mix(warm,vec3f(.56,.817,.98),smoothstep(.75,.88,band));
  let emission=bulb*(.18+.8*brightness)*(.57+.6*uv.y+lamp*.63)*table*shutter;
  let power=evening*occupancy*reveal*smoothstep(.07,.62,nv)*(1.-interruption);
  let haze=1.-.61*smoothstep(101.,431.,distance(c.at,camera.at));
  let a=power*.67;
  return vec4f(baseOffice.rgb*(1.-a*.48)+emission*a*haze,baseOffice.a+(1.-baseOffice.a)*a);
`;
// Extra fields follow the ordinary city's 24-light array. The original
// renderer and the car/weapon pipelines continue to read the same prefix.
export function cityLighting(giant,fx,plan,front=sampleFront(giant,fx),circuits=null){
  if(!fx||!plan)return null;
  const a=new Float32Array(CITY_LIGHT_FLOATS);
  const g=giant.g,age=giant.elapsed-FIRE;
  if(g&&giant.origin&&age>=0&&(age<=5.4||front)){
    a.set(giant.origin,0);
    a[3]=age;
    a[4]=front?.radius||0;
    a[5]=front?.strength||0;
    a[6]=(1-ease((age-.29)/2.75))*(giant.first?.37:1);
  }
  if(g&&giant.growth>.82&&giant.rig){
    a[7]=ease((giant.growth-.82)/.18);
    for(const [i,f] of giant.rig.feet.entries()){
      a.set(f.center,8+4*i);a[11+4*i]=f.yaw;
    }
  }
  const count=Math.min(8,fx.scars.length);
  for(let i=0;i<count;i++){
    const {x,z,r,t}=fx.scars[i];
    a.set([x,z,r,Math.max(0,(fx.tick-t)/60)],16+4*i);
  }
  a.set([plan.w,plan.h,plan.id,count],48);
  a.set([g?.x||0,g?.y||0,g?.z||0,giant.glow||0],52);
  imprintRows(a,fx);
  if(circuits){
    a[57]=1;
    a.set(circuits,60+PRINTS*8);
  }
  return a;
}

// Piecewise-linear scalar field over a skew grid. A crossing follows a
// different plane on each side of a break in the rock.
export const faults=/*wgsl*/`
fn strataNoise(p:vec2f)->f32{
  let pos=vec2f(p.x+.38*p.y,p.y-.19*p.x);
  let k=floor(pos);let f=fract(pos);
  let first=cityFxHash(k);
  let along=select(vec2f(0.,1.),vec2f(1.,0.),f.x>f.y);
  let t=max(f.x,f.y);let b=min(f.x,f.y);
  return first*(1.-t)+cityFxHash(k+along)*(t-b)+cityFxHash(k+vec2f(1.))*b;
}
`;
// Keep the scorch in the street material, including the new vertical
// sides of excavated cells. No coplanar disc, decal or extra collider.
export const cityMaterial=/* wgsl */`
  var ashBlend=0.;
  var basinBlend=0.;
  if(dynLights.district.x>0.&&o.at.y<.38&&mat<64u){
    let floorInk=mat==1u||mat==2u||mat==4u||mat==16u||mat==20u||mat==21u||mat==3u||mat==22u||mat==23u;
    if(floorInk||mat==28u){
      var radius=2.;
      var metres=72.;
      var hit=vec2f(0.);
      var age=80.;
      let holes=min(8u,u32(dynLights.district.w));
      for(var i=0u;i<holes;i++){
        let s=dynLights.scars[i];
        let d=o.at.xz-s.xy;
        let r2=dot(d,d)/(s.z*s.z);
        if(r2<radius){radius=r2;hit=d;age=s.w;metres=s.z;}
      }
      if(radius<1.45||(o.at.y<-.05&&(dynLights.district.z!=103.||mat==1u||mat==2u))){
        // Sample oblique sections of the same rock volume. Including Y in
        // both sections prevents an ember from stretching down a cut wall.
        let r=sqrt(radius);
        let factor=metres/${CRATER_RADIUS}.;
        let nominal=-${CRATER_DEPTH}*factor*factor*pow(max(0.,1.-radius),1.42);
        // Distinguish the long slope from a foot stamp's steep exposed
        // sides. Stabilise the shading coordinates across small risers,
        // leaving all depth tests and collisions on the excavated faces.
        let smoothFace=(1.-smoothstep(.48,1.19,abs(o.at.y-nominal)))*
           (1.-smoothstep(.89,1.,r))*smoothstep(.0,.62,-o.at.y);
        basinBlend=select(0.,smoothFace,mat==1u&&nGeo.y>-.01);
        let contour=hit/metres;
        let wrap=contour*((o.at.y-nominal)*basinBlend*.705);
        let earth=vec3f(o.at.x+wrap.x,mix(o.at.y,nominal,basinBlend*.34),o.at.z+wrap.y);
        let depth=max(0.,-earth.y);
        let wall=(1.-abs(nGeo.y))*(1.-.79*basinBlend);
        let viewCos=max(.09,abs(dot(nGeo,toEye))/max(.02,dist));
        let metresPerPx=dist*2.*tan(.5*camera.fov)/max(1.,camera.resolution.y);
        let pxSize=metresPerPx*inverseSqrt(viewCos);
        let large=earth.xz+earth.y*vec2f(.53,-.715);
        let crossCut=earth.xz+earth.y*vec2f(-.928,-.404);
        let bed=cloudN(large*.089);
        let seam=cloudN(crossCut*.38+vec2f(bed*.58,-bed*.91));
        let grain=cloudN(large*.628+vec2f(seam*.47,bed*.83));
        let ash=1.-smoothstep(.69,1.12,r+.087*(grain+seam-1.));
        let pressed=smoothstep(.045,1.08,depth)*(1.-ash);
        let exposed=min(1.,ash+pressed);
        ashBlend=ash*smoothstep(.02,.89,depth);
        let deep=smoothstep(.65,8.6,depth+.71*(bed-.5));
        let soot=smoothstep(.49,.906,.42*grain+.58*bed+.14*seam);
        let warm=(1.-smoothstep(.9,14.,age))*ash;
        // Work in the surface plane for aggregate. Suppress detail below a
        // pixel so distant rubble stays stable while the camera is moving.
        let fine=1.-smoothstep(.034,.155,pxSize);
        var rubble=.49;
        var cutN=n;
        var glint=0.;
        if(fine>.001){
          let stoneUV=select(select(o.at.xy,o.at.zy,abs(nGeo.x)>.61),earth.xz,abs(nGeo.y)>.61);
          let a=stoneUV*vec2f(.283,.36)+vec2f(seam,grain)*.073;
          let lod=max(0.,log2(max(.71,pxSize*190.)));
          let crag=textureSampleLevel(patinaMap,repeatSampler,a,7,lod).rgb;
          let shade=textureSampleLevel(reliefMap,repeatSampler,a,7,lod).rg-.5;
          let grit=textureSampleLevel(patinaMap,repeatSampler,a*2.415,2,lod+1.26).rgb;
          rubble=mix(.49,.58*crag.g+.31*crag.b+.11*grit.g,fine);
          glint=smoothstep(.62,.708,grit.g)*fine;
          cutN=normalize(nGeo+fine*(.88*(shade.x*tAxis+shade.y*bAxis)+.39*(n-nGeo)));
        }
        // Thin strata only show on exposed cross sections. Project the
        // low-frequency dip of the bedding into world space on both sides.
        let dip=earth.y+.049*earth.x-.062*earth.z+1.52*bed+.37*seam+.11*grain;
        let line=abs(fract(dip*1.457+.24*cloudN(crossCut*.56))-.5);
        let stratum=(1.-abs(nGeo.y))*(1.-smoothstep(.032,.097+pxSize,line))*(1.-smoothstep(.05,.33,pxSize));
        let ochre=clamp(.38*seam+.36*bed+.24*grain+.22*(rubble-.47),0.,1.);
        let loam=mix(vec3f(.062,.037,.023),vec3f(.243,.145,.077),ochre);
        let basalt=mix(vec3f(.027,.032,.042),vec3f(.142,.111,.09),ochre);
        let shale=mix(loam,basalt,.71*deep+.20*ash);
        let dross=mix(shale,vec3f(.021,.018,.02),soot*(.18+.731*ash));
        let intrusion=smoothstep(.52,.9,.63*seam+.37*grain+.27*(rubble-.45));
        let fleck=1.+1.91*(rubble-.49)+.84*glint+.24*intrusion-.31*stratum;
        let soil=dross*max(.39,fleck)*mix(1.,.69,wall);
        let burn=clamp(.93*ash+.845*pressed,0.,.979);
        let slope=-.58*factor*(hit/metres)*pow(max(.001,1.-radius),.42);
        let bowl=normalize(vec3f(slope.x,.98,slope.y));
        let smoothN=normalize(cutN+(.33+.48*(1.-fine))*(bowl-nGeo));
        if(nGeo.y>-.02){
          // Keep vertical scarps steep when seen up close. Distant small
          // risers take the broader slope so a wide view reads as a basin.
          let amount=ashBlend*mix(1.,mix(.16,.69,1.-fine),wall);
          let gentle=normalize(bowl+.14*vec3f(seam-.5,0.,grain-.5)+(cutN-nGeo)*.94);
          let stoneN=mix(cutN,smoothN,amount);
          n=normalize(mix(n,mix(stoneN,gentle,basinBlend*.958),exposed));
        }
        col=mix(col,soil,burn);
        rough=mix(rough,.96,exposed);
        metal*=1.-exposed;
        // Dark fissures remain in the ash after the exposed cores cool.
        // Widen the filter for distant cracks and preserve their energy.
        if(ash>.002){
          let plate=strataNoise(crossCut*.317+vec2f(bed*.54,seam*.37));
          let splinter=strataNoise(large*1.39);
          let fracture=abs(.61*plate+.17*grain+.14*seam+.08*splinter-.471+.118*(rubble-.49));
          let softness=min(.128,.152*pxSize);
          let region=1.-smoothstep(.795,1.,r);
          let cracks=(1.-smoothstep(.002,.012+softness,fracture))*.014/(.014+softness);
          let shadowLine=1.-smoothstep(.007,.038+softness,fracture);
          col*=1.-ash*shadowLine*(.19+.29*fine)*(.57+.43*region);
          if(warm>.002){
            let vent=region*smoothstep(.032,.36,r+.15*(bed-.5));
            let open=smoothstep(.352,.685,.53*seam+.32*bed+.15*splinter+.22*(grain-.5));
            let core=smoothstep(.36,.957,open)*(.36+.64*warm);
            let hot=vent*open*cracks;
            let embers=mix(vec3f(.82,.055,.004),vec3f(1.47,.281,.031),core*warm);
            emit+=warm*(embers*hot*(1.13+.41*wall)+vec3f(.364,.068,.008)*
               (.013+.069*open+.252*vent*shadowLine*open));
          }
        }
      }
      ${pressureMarks}
      if(dynLights.front.w>.001){
        var shade=1.;
        for(var k=0u;k<2u;k++){
          let sole=dynLights.soles[k];
          let v=o.at.xz-sole.xz;
          let co=cos(sole.w);
          let si=sin(sole.w);
          let q=vec2f(dot(v,vec2f(co,-si))*.239,dot(v,vec2f(si,co))*.151);
          let gap=abs(o.at.y-sole.y);
          let shape=1.-smoothstep(.276,1.69,dot(q,q));
          shade=min(shade,1.-.79*shape*(1.-smoothstep(.48,4.4,gap)));
        }
        col*=mix(1.,shade,dynLights.front.w);
      }
    }
  }
`;
export const wetAsh=/* wgsl */`
 if(!jet&&dynLights.district.w>.5&&pos.y<-.1){
   let m=min(8u,u32(dynLights.district.w));
   for(var i=0u;i<m;i++){
     let d=dynLights.scars[i];
     if(distance(pos.xz,d.xy)<d.z){
       let hot=1.-smoothstep(2.,16.,d.w);
       rgb=mix(rgb,rgb*vec3f(.42,.317,.24)+vec3f(.076,.019,.006)*hot,.86);
       alpha*=.71-.49*hot;
       break;
     }
   }
 }
`;
export const pressureLighting=/* wgsl */`
  ${groundBounce('dynLights.scars','o.at','n')}
  dyn+=vec3f(.379,.087,.019)*rebound;
  if(dynLights.front.y>0.||dynLights.front.z>0.){
    let diff=o.at-dynLights.epicentre.xyz;
    let span=length(diff);
    let toward=clamp(.33-.68*dot(n,diff/max(.01,span)),.12,1.);
    let width=8.+.069*dynLights.front.x;
    let shock=1.-smoothstep(.1*width,width,abs(span-dynLights.front.x));
    let spill=13000./(13300.+dot(diff,diff));
    let flash=dynLights.front.z*spill*(1.55+3.*spill);
    let pressure=dynLights.front.y*shock*mix(1.57,4.2,spill);
    let heat=vec3f(1.,.406,.084)*flash+vec3f(1.,.62,.243)*pressure;
    dyn+=heat*toward;
  }
`;
