import {swellGeometry} from './games/groundSwell.js';
import {basinBuffers,basinTextures,basinPasses,basinCode,updateBasin} from './games/basin.js';
export const buffers=basinBuffers;
export const textures=basinTextures;
export const passes=basinPasses;
import {state as s} from './state.js';
import {reefCode} from './riptideSeaReef.js';
import {swellCode} from './riptideSeaSwell.js';
import {wakeCode} from './riptideSeaWake.js';
export const schema={count:'u32',anchor:'u32',hullX:'f32',hullZ:'f32',heading:'f32',level:'f32',speed:'f32'};
export const local=true;
export const pointerEvents='none';
export const instances='riptideSea_count';
export const pipeline={topology:'triangle-strip'};
export const vertexCount=192;
export function step(t,dt){
 updateBasin(s,dt);
 const w=t.riptideSea,b=s.game===4?s.marinaRide:null;
 const afloat=b&&!b.flying&&Number.isFinite(b.x+b.z+b.y+b.yaw+b.speed);
 const speed=afloat?Math.fround(b.speed):0;
 // Under headset load keep the original metre grid around the player.
 // Both eyes use one centre. Snap it to the widest spacing, so samples
 // never slide sideways when we walk. Keep the full mesh by a remote boat.
 const z=s.viewerZ;
 const near=s.game===4&&s.vrDirect&&Number.isFinite(z)&&(!afloat||Math.abs(b.z-z)<22);
 const anchor=near?1+Math.max(0,Math.min(64,Math.round((z+102)/4))):0;
 if(w.anchor!==anchor)w.anchor=anchor;
 const n=s.game===4?(speed>2?274:261)-(anchor?128:0):0;
 if(w.count!==n)w.count=n;
 if(w.speed!==speed)w.speed=speed;
 // The pressure wave outlasts the throttle. Track a resting hull too,
 // and retire its waterline below the basin on exit or takeoff.
 if(!afloat){if(w.level!==-100)w.level=-100;return;}
 w.hullX=b.x;w.hullZ=b.z;w.heading=b.yaw;w.level=b.y;
}
export const shader=`
${basinCode}
${swellGeometry}
${reefCode}
${swellCode}
${wakeCode}
struct VertexOutput {at:vec3f,boat:vec4f,spray:vec4f}
// Keep rows 256 through 260, the lake and all droplet strips intact.
// Of the first 256 metres, draw 64 at 1 m, 64 at 2 m and 128 at 4 m.
fn ripSeaRow(index:u32,anchor:u32)->u32{
 if(anchor==0u){return index;}
 if(index>=128u){return index+128u;}
 let c=i32(anchor)-1;
 let start=clamp(c-16,0,32);
 let core=start+clamp(2*(c-start-8),0,32);
 let lane=i32(index);
 return u32(4*lane-2*clamp(lane-start,0,96)-clamp(lane-core,0,64));
}
fn vertex(v:VertexInput,k:Thing,strip:u32)->VertexOutput {
 let anchor=riptideSea_anchor(k);
 let i=strip+select(0u,128u,anchor!=0u&&strip>=132u);
 var o:VertexOutput;
 let vtx=v.vertexIndex%192u;
 let yaw=riptideSea_heading(k);
 let speed=riptideSea_speed(k);
 let dir=vec2f(-sin(yaw),-cos(yaw));
 o.boat=vec4f(riptideSea_hullX(k),riptideSea_hullZ(k),dir);
 o.spray=vec4f(0.,0.,0.,speed);
 if(i<260u){
  // The navigation channel gets one vertex per metre. The rows
  // continue past the sea walls and fan out to a flat horizon.
  let lane=f32(vtx>>1u)-47.5;
  let d=abs(lane);
  var x=min(d,32.5)+max(d-32.5,0.)*2.625;
  if(d>44.5){x=select(select(92.,165.,d>45.5),1000.,d>46.5);}
  x*=sign(lane);
  let row=ripSeaRow(i+(vtx&1u),anchor);
  let z=select(f32(row)-102.,select(190.,998.,row==260u),row>=259u);
  o.at=vec3f(x,-1.2,z);
  if(row<259u&&abs(x)<=92.&&dot(o.at-camera.at,camera.forward)>-4.){
   let shape=ripGround(o.at.xz,ripDrive[3].w);
   let pressure=ripField(o.at.xz);
   var h=shape.x+pressure.z;
   // The pressure grid can lift a crest through the cockpit, especially
   // when reversing over a wake. Fit the surface to the moving waterline
   // under the 1.78 x 3.91 m deck, feathering across the metre-wide mesh.
   let level=riptideSea_level(k);
   let delta=o.at.xz-o.boat.xy;
   if(abs(level-o.at.y)<1.5&&dot(delta,delta)<36.){
    let local=vec2f(dot(delta,vec2f(-dir.y,dir.x)),dot(delta,dir)-.52);
    let edge=abs(local)-vec2f(.89,1.955);
    let outside=smoothstep(.55,1.72,max(edge.x,edge.y));
    h=mix(min(h,level-o.at.y+.025),h,outside);
   }
   o.at.y+=h;
   o.spray=vec4f(shape.yz,0.,speed);
  }
  return o;
 }
 if(i==260u){
  let y=f32(vtx&1u);
  o.at=vec3f((.5-f32(vtx>>1u)/95.)*(132.+y*56.),42.,-102.-y*540.);
  return o;
 }
 // Each strip packs 32 isolated quads. Repeating the two endpoints
 // prevents a triangle stretching from one droplet to the next.
 let j=array<u32,6>(0u,0u,1u,2u,3u,3u)[vtx%6u];
 let q=vec2f(f32(j%2u),f32(j/2u));
 let drop=(i-261u)*32u+vtx/6u;
 let id=f32(drop+2u);
 let seed=fract(vec4f(id)*vec4f(.75487766,.56984029,.41421356,.17320508));
 let power=smoothstep(2.,23.,speed);
 let life=fract(camera.time*(1.89+seed.z*1.16)+seed.x);
 let side=vec2f(-dir.y,dir.x)*select(-1.,1.,(drop&1u)==0u);
 let jet=life*(1.-life)*4.;
 let height=.035+jet*(.16+.87*seed.y*seed.y)*power;
 let xz=o.boat.xy+dir*(3.16-.42*seed.z-life*(.94+seed.w*1.95))
                     +side*(.84+.46*seed.z+life*(.53+1.72*seed.y)*power);
 let uv=vec2f(q.x-q.y,q.x+q.y-1.);
 let size=(.0025+.026*seed.w*seed.w)*power*(1.-life*.55);
 o.at=vec3f(xz.x,riptideSea_level(k)+height,xz.y)+size*(camera.right*uv.x+camera.up*uv.y*1.45);
 o.spray=vec4f(uv,.54+.58*seed.z,speed);
 return o;
}
// Seven stone aprons on each river wall. Their scatter ranges follow
// the wet edge of the masonry rather than the elevated promenade.
fn ripApron(x:f32,z:f32)->f32{
 let east=x>0.;
 let a=select(vec4f(-84.,-53.,-32.,-6.),vec4f(-88.,-62.,-39.,4.),east);
 let b=select(vec3f(24.,50.,78.),vec3f(22.,55.,73.),east);
 let az=(z-a)/select(vec4f(4.8,4.6,4.6,3.8),vec4f(4.3,5.,4.35,4.81),east);
 let bz=(z-b)/select(vec3f(4.7,3.9,3.9),vec3f(3.65,4.24,4.46),east);
 let u=min(abs(az.xyz),abs(bz));
 let dy=min(min(u.x,u.y),min(u.z,abs(az.w)));
 let dx=18.-abs(x);
 let point=length(vec2f(dx-.42,2.03*dy))-2.03;
 let v=abs(z-vec4f(-74.2,-22.2,15.8,64.8));
 let stepZ=min(min(v.x,v.y),min(v.z,v.w));
 let steps=length(max(vec2f(dx-2.18,stepZ-1.8),vec2f(0.)));
 return min(point+.46*(ripNoise(vec2f(x,z)*1.4)-.5),steps);
}
fn ripCoast(p:vec2f)->vec2f{
 let x=abs(p.x);
 let quay=length(max(vec2f(max(18.-x,x-64.),p.y-88.),vec2f(0.)));
 let pier=length(max(abs(vec2f(x-12.,abs(p.y-36.)-4.35))-.84,vec2f(0.)));
 var bank=min(quay,abs(p.y+98.46));
 if(x>3.&&x<18.&&p.y<88.){bank=mix(bank,min(bank,ripApron(p.x,p.y)),smoothstep(3.,9.,x));}
 if(p.x> -13.&&p.x<110.&&p.y>88.&&p.y<184.){
  let h=max(0.,p.y-118.);
  let radius=length(vec2f(max(0.,p.x-43.),h));
  let rubble=smoothstep(3.5,6.5,h)*smoothstep(18.,20.,radius);
  let arc=abs(radius-18.)-2.25-rubble*(1.08+1.06*ripNoise(p*.91));
  let delta=p-vec2f(34.,136.);
  let seawards=smoothstep(-.5,1.6,dot(delta,vec2f(-.59,.81)));
  let tip=length(delta)-4.-seawards*(1.17+1.02*ripNoise(p*1.57));
  bank=min(bank,min(tip,length(max(vec2f(34.-p.x,arc),vec2f(0.)))));
 }
 // The two sandy coves end in separate reefs. Continue the contour
 // under the harbour wall at each end to avoid a seam in deep water.
 if(x>30.&&x<226.&&p.y>54.&&p.y<146.){
  let beach=1.-smoothstep(.77,1.14,abs((x-select(80.,95.,p.x>0.))/select(14.,19.,p.x>0.)));
  let ledge=ripNoise(vec2f(.28*x,p.x*.061));
  let surf=82.+beach*select(8.,6.,p.x>0.)+(1.-beach)*5.4*ledge+1.8*(ripNoise(p*.37)-.5);
  let coast=length(max(vec2f(max(64.-x,x-182.),p.y-surf),vec2f(0.)));
  bank=min(bank,coast+max(0.,65.-p.y));
 }
 return vec2f(max(0.,bank),max(0.,min(pier,bank)));
}
// Oblique bars of lighter limestone split the dark central current.
// Keep their boundaries entirely below the surface, with no false foam.
fn ripShelf(p:vec2f,shore:f32,high:bool)->f32{
 if(shore>43.){return 0.;}
 let contour=ripNoise(p*.097)-.5;
 if(high){return 1.-smoothstep(.1,9.,shore+4.1*contour);}
 let crossbank=ripNoise(vec2f(.073*p.x-.037*p.y,.024*p.y+.019*p.x));
 let outfall=smoothstep(61.,105.,p.y);
 let reach=20.+outfall*6.5+12.*(crossbank-.5);
 let depth=shore+5.9*contour;
 let bank=1.-smoothstep(.1,reach,depth);
 let run=p.x+4.8*sin(.061*p.y+.51)+3.2*contour;
 let channel=smoothstep(.2,10.,abs(run));
 let island=smoothstep(.28,.85,crossbank)*smoothstep(2.,9.,shore)*(1.-smoothstep(22.,42.,shore));
 let shoal=.81*channel*island*(.73+.27*outfall);
 return bank+(1.-bank)*shoal;
}
// A reflected building already supplies all radiance at an opaque
// texel. Compute the weather panorama only where some sky is visible.
fn ripMirror(p:vec3f,eye:vec3f,reflected:vec3f,high:bool,dusk:f32)->vec3f{
 var layer=vec4f(0.);
 let flat=reflect(-eye,vec3f(0.,1.,0.));
 let facing=min(dot(flat,stillPool_camera.forward),dot(reflected,stillPool_camera.forward));
 if(!high&&stillPool_camera.space==1u&&facing>.001){
  let r=project(beyondMirror(p,vec3f(1.,-1.,1.)),stillPool_camera);
  let clip=project(stillPool_camera.at+reflected*88.,stillPool_camera);
  let front=project(stillPool_camera.at+flat*88.,stillPool_camera);
  // Conserve the vertical colour of reflected towers while the water
  // breaks their silhouette into narrow horizontal facets.
  let uv=r.xy+clamp((clip.xy-front.xy)*vec2f(.145,.26),vec2f(-.048),vec2f(.048));
  let margin=min(uv,1.-uv);
  let valid=smoothstep(.002,.036,min(margin.x,margin.y))*smoothstep(.001,.08,facing);
  if(valid>0.){
   // The clear target already weights RGB by coverage along cables
   // and rooflines. Fade all four channels together at the lens edge.
   layer=textureSampleLevel(stillPool,linearSampler,uv,0.)*valid;
   if(layer.a>=1.){return layer.rgb;}
  }
 }
 let sky=panorama(vec3f(reflected.x,abs(reflected.y),reflected.z),1.);
 let fog=sky*mix(vec3f(.54,.74,.84),vec3f(.022,.039,.073),dusk);
 return layer.rgb+fog*(1.-layer.a);
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;
 let t=camera.time;
 let dusk=nightfall();
 if(c.spray.z>.0){
  return vec4f(mix(vec3f(.83,1.03,1.09),vec3f(.049,.082,.134),dusk)*c.spray.z,1.);
 }
 let delta=camera.at-p;
 let dist=max(.001,length(delta));
 let eye=delta/dist;
 let high=p.y>10.;
 var shore=vec2f(abs(p.z+102.));
 if(!high){
  shore=vec2f(44.);
  if(p.z<184.&&abs(p.x)<226.){shore=ripCoast(p.xz);}
 }
 // At the waterline even a nearby pixel can span several ripples.
 // Reuse the swell's frequency fades along these grazing sightlines.
 // Keep the metre-scale pressure field, hull and wake at full detail.
 let footprint=dist*camera.fov/(camera.resolution.y*max(.01,abs(eye.y)));
 let wave=ripSwell(p.xz,t,max(dist,min(146.,footprint*240.)),shore.y);
 var n=wave.xyz;
 var bubbles=wave.w;
 if(!high){
  let press=ripField(p.xz);
  let large=c.spray.xy+press.xy*1.36;
  n=normalize(n+vec3f(large.x,0.,large.y));
  if(press.w>.004){
   let eddy=p.xz+press.xy*.35;
   let film=ripNoise(eddy*2.84-t*vec2f(.17,.49));
   let cells=ripNoise(eddy*7.15+film*1.23-t*vec2f(-.31,.71));
   let lace=1.-smoothstep(.027,.145,abs(cells-.51+.37*(film-.5)));
   bubbles+=press.w*(.14+.72*lace+.64*smoothstep(.34,.87,film+.36*(cells-.5)));
  }
 }
 if(abs(c.spray.w)>.18&&!high){
  let wake=ripWake(p.xz,t,c.boat,c.spray.w);
  n=normalize(n+vec3f(wake.x,0.,wake.y));
  bubbles+=wake.z;
 }
 let reflected=reflect(-eye,n);
 let mirror=ripMirror(p,eye,reflected,high,dusk);
 let v=clamp(dot(eye,n),.021,1.);
 let nl=clamp(dot(n,cityFxSun.xyz),0.,1.);
 let fresnel=seaSchlick(v)*.86+.06*(1.-v);
 let shallow=ripShelf(p.xz,shore.x,high);
 var sun=.73;
 // Bound both orthographic shadow volumes before projecting into them.
 // A camera without a field of view stands where its view begins.
 let district=p-districtDepth_camera.at-districtDepth_camera.forward*295.;
 if(dot(district,district)<179776.){
  let local=p-cityFxDepth_camera.at-cityFxDepth_camera.forward*82.;
  if(dot(local,local)>11664.){sun=districtSun(p,vec3f(0.,1.,0.));}
  else{sun=sunlit(p,vec3f(0.,1.,0.));}
 }
 // Thin surface ripples bend the visible seabed, particularly beside
 // a quay where one can look through to the limestone underneath.
 let bedPoint=p.xz+n.xz*(.31+1.12*(1.-shallow));
 let reefCol=ripReef(bedPoint,t,shallow);
 // Beer-Lambert coastal absorption + backlit translucent turquoise crest SSS.
 let pathM=mix(10.5,.42,shallow)/max(.42,v);
 let trans=seaTransmission(pathM);
 let abyss=vec3f(.0015,.038,.062);
 let tilt2=dot(n.xz,n.xz);
 let back=clamp(dot(-eye,cityFxSun.xyz),0.,1.);
 let sss=vec3f(.006,.185,.148)*smoothstep(.002,.038,tilt2)*back*back*sunlightPower()*sun*(1.-dusk);
 let deep=(mix(abyss,reefCol,mix(trans,vec3f(1.),shallow*.55))*(.42+.58*sun)+sss)*mix(vec3f(1.),vec3f(.055,.085,.15),dusk);
 // Keep coloured reflections in the blue channel. Geometry in the
 // mirror has already passed through the atmospheric lighting model.
 let luma=dot(mirror,vec3f(.2126,.7152,.0722));
 let chroma=max(vec3f(0.),mirror+(mirror-luma)*.21);
 let colour=chroma*vec3f(.62,.81,.87)/(1.+luma*.26);
 let body=mix(deep,aerial(deep,p),mix(.26,.97,smoothstep(94.,390.,dist)));
 let wash=mix(body,colour,fresnel*(.78-.12*shallow));
 // Physically-based GGX sun-glitter with distance-filtered roughness.
 let alpha=mix(.038,.135,smoothstep(18.,160.,dist));
 let ggx=seaGGX(n,eye,cityFxSun.xyz,v,nl,alpha);
 // Only steep, close crests carry the secondary glint. Fade before
 // individual ripples shrink below the width of a pixel.
 var crest=0.;
 if(tilt2>.00624&&dist<98.){
  let shimmer=smoothstep(.079,.147,sqrt(tilt2))*(1.-smoothstep(32.,98.,dist));
  crest=shimmer*smoothstep(.635,.955,ripNoise(p.xz*vec2f(3.37,7.85)-t*vec2f(.74,2.13)));
 }
 let glitter=(ggx*vec3f(1.,.90,.72)*2.8+crest*vec3f(.23,.31,.35))*sunlightPower()*sun*(1.-dusk);
 // Two-tone aerated foam: warm sunlit crests vs cool cerulean sky-lit shadow creases.
 let foamCrown=clamp(.42*nl+.40*clamp(bubbles,0.,1.)+.18*smoothstep(.002,.04,tilt2),0.,1.);
 let foamDay=vec3f(.34,.51,.62)*(.70+.38*foamCrown)+vec3f(.78,.69,.56)*clamp(nl+.95*foamCrown-.52,0.,1.)*sunlightPower()*sun;
 let foam=mix(foamDay,vec3f(.013,.024,.028),dusk);
 // Both the wake and the channel are opaque in the reflection pass.
 let surface=mix(wash+glitter,foam,clamp(bubbles,0.,.96));
 return vec4f(surface,1.);
}
`;
