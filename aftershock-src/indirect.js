// Radiance around the district. Rasterise live geometry, including
// detached pieces, into cells, then integrate incoming light. The
// cache is attached to the world, so moving the eye cannot reveal a
// screen-edge gap and opening a wall changes the light behind it.
import {state as s} from './state.js';
import {fireball} from './fireball.js';
const w=128,size=[w,48,w];
let cells=w*size[1]*w;
let phoneField=false,fieldTier=0;
function fit(phone){
 if(phone)phoneField=true;
 const tier=s.vrSmallVolumes?2:phoneField?1:0;
 if(tier===fieldTier)return;
 size[0]=size[2]=tier===2?64:w;size[1]=tier?32:48;
 cells=size[0]*size[1]*size[2];
 // Complete a new field before reusing a quarter from the previous size.
 stage=asked=n=0;pending=true;started=false;startAt(0);
 fieldTier=tier;
}
// The field is made over six frames and stands whole between two of
// them: the blockers, then what they radiate, then the gathered light a
// quarter of the district at a time. A change of place is made in one
// so a walk across the boundary never samples the previous district.
const quarters=4,turn=new Uint32Array(4);
// Two small tables ahead of the cells in the same buffer hold the top of
// each 4 x 4 column and the safe height of a whole light cone.
export const buffers={litMatter:()=>4*(1296+1024+cells),probeTurn:turn};
export const textures={
 diffuseField:{size,format:"rgba16float"},
 lightSources:{size,format:"rgba16float"}
};
let lastShade=0;
let stage=0,n=0,age=0,pending=true,hot=0,night=false,started=false,originZ=null,clouds=true;
// 0: at rest. 1: the blockers. 2: their light. From 3: a quarter each.
const whole=7,last=2+quarters;
// Steps can outnumber pictures or vice versa. Keep a stage queued until
// requested, then issue each of its passes only once before the next step.
// In particular, lightProbe replaces the bottom geometry words with light.
let asked=0;
function dispatch(pass,count){
 if(!count||asked&pass)return 0;
 asked|=pass;return count;
}
function startAt(offset){
 if(turn[0]===offset)return;
 turn[0]=offset;gpu.writeBuffer(turn,0,1);
}
// Cancel queued passes when leaving a room. Keep the old region so a
// replacement world, even in the same region, overwrites the whole field.
export function resetField(){
 stage=n=age=hot=asked=0;started=false;pending=true;clouds=-1;
}
// The street lighting worker may answer several frames after the
// player changes districts. Build around the origin the shaders read,
// exactly when it is published. Using the camera here could project
// freight containers from the pier onto an empty road downtown.
export function refreshField(dt,spans,geometry,awake,relit,lightZ){
 const phone=pointer.touch||!!s.vrSmallVolumes,first=originZ===null;
 fit(pointer.touch);age+=dt;
 if(lightZ!==originZ){
  // Retire the old region before advancing its slice or uploading an
  // offset. An empty step must not consume the first phone view.
  if(spans)originZ=lightZ;
  stage=n=asked=0;pending=true;started=false;
 }else if(asked){
  asked=n=0;
  stage=stage&&stage<last?stage+1:0;
  if(stage>2)startAt((stage-3)*cells/quarters);
 }
 if(geometry||awake||phone&&relit)pending=true;
 if(lastShade!==(s.roundShade||0)){lastShade=s.roundShade||0;pending=true;}
 const cover=s.storm?3:s.brokenSky?2:+s.overcast;
 if(geometry||night!==s.night||clouds!==cover){
  night=s.night;clouds=cover;hot=1.65;
  if(phone)pending=true;
 }
 // Keep a final sample after the sky settles. On phones only the
 // speculative repeats wait longer. Edits, motion, sky changes and the
 // surface worker's actual visibility update keep their normal cadence.
 if(phone&&hot>0&&hot<=dt)pending=true;
 hot=Math.max(0,hot-dt);
 // A queued voxelisation must use the latest span count and poses.
 if(n&&(geometry||awake||n!==spans)){
  n=spans;
  if(!n){
   // A cancelled region change still owes the next nonempty view a
   // complete field, even if it arrives inside the refresh interval.
   if(stage===whole)started=false;
   stage=0;pending=true;return;
  }
  return true;
 }
 if(!spans||(stage||age<.093)&&started)return;
 if(!pending&&(hot<=0||phone&&age<.45))return;
 // The first phone view has no old field to replace. Spread its
 // initial work over the same six pictures as a live refresh.
 stage=started||phone&&first?1:whole;
 if(stage===whole)startAt(0);
 started=true;n=spans;age=0;pending=false;return true;
}
// The headlight profiles sample this exact volume including its
// alpha. A new set of light blockers alone has not changed it yet.
export function emitting(){return stage===2||stage===whole;}
export const passes=[
 {label:"Clear indirect light geometry",shader:"emptyProbe",ahead:true,count:()=>dispatch(1,stage===1||stage===whole?cells:0)},
 {label:"Voxelise light blockers",shader:"fillProbe",ahead:true,count:()=>dispatch(2,n)},
 {label:"Light emitting surfaces",shader:"radiatingCell",ahead:true,target:"lightSources",count:()=>dispatch(4,emitting()?cells:0)},
 {label:"Diffuse interreflection",shader:"integrateProbe",ahead:true,target:"diffuseField",count:()=>dispatch(8,stage===whole?cells:stage>2?cells/quarters:0)}
];
export const shader=`
var<storage,read_write> litMatter:array<atomic<u32>>;
var<storage,read> probeTurn:array<u32>;
${fireball}
// A device with no room for the two volumes holds them at half their
// width and height, or a quarter: a cell is as long as their count says.
fn probeSize(n:vec3u)->vec3f{return probeSpan()/vec3f(n);}
fn probeCorner()->vec3f{return vec3f(-48.,0.,-48.)+cityLightOrigin();}
fn probeSpan()->vec3f{return vec3f(96.,32.+36.*cityFxWeather[0].w,96.);}
fn probeIndex(i:u32,n:vec3u)->vec3u{
 let row=i/n.x;let layer=row/n.y;
 return vec3u(i-row*n.x,row-layer*n.y,layer);
}
fn probeSlot(v:vec3u,n:vec3u)->u32{return firstCell+v.x+n.x*(v.y+n.y*v.z);}
// Include an apron outside the texture. A lobe can leave the grid
// and still find a real overhang in the neighbouring district.
const canopyTile=0u;
const openHeight=1296u;
const firstCell=2320u;
fn emptyProbe(i:u32){
 atomicStore(&litMatter[firstCell+i],0u);
 if(i>=1296u){return;}
 let base=(vec2f(vec2u(i%36u,i/36u))-2.)*3.;
 var skyline=vec4u(0u);
 for(var j=0;j<16;j++){
  let xz=base+(vec2f(f32(j%4),f32(j/4))+.5)*.75;
  let p=probeCorner()+vec3f(xz.x,0.,xz.y);
  skyline|=blockColumn(p);
 }
 let lanes=vec4u(32u,64u,96u,128u);
 let top=select(vec4u(0u),lanes-countLeadingZeros(skyline),skyline!=vec4u(0u));
 let limit=max(max(top.x,top.y),max(top.z,top.w));
 let north=probeCorner().z+base.y+.375< -48.;
 let step=probeSize(textureDimensions(lightSources)).y*select(4.,2.,north);
 atomicStore(&litMatter[canopyTile+i],u32(ceil(f32(limit)/step)));
}
// Conditions match the clear-day key in streetSurface. The old path stays
// available for night, storm light, and the other worlds.
fn streetReturn()->f32{
 let day=clamp(1.5-2.*nightfall(),0.,1.);
 return select(0.,day*(1.-cloudCover()*cloudCover()),(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.)&&!zombieNight());
}
// Fixed island footprints from miami/land.js and miami/card.js.
// Only an empty ground cell needs this test. Real surviving sand,
// turf, masonry and bridge decks always take precedence.
fn coastLand(p:vec2f)->bool{
 if(all(abs(p-vec2f(15.5,-10.))<=vec2f(69.5,156.))){return true;}
 if(all(abs(p-vec2f(-205.,-9.))<=vec2f(41.,157.))){return true;}
 if(all(abs(p-vec2f(-111.,0.))<=vec2f(17.,126.))){return true;}
 let key=clamp(round((p.x+121.)/45.),0.,4.);
 return abs(p.x+121.-45.*key)<=17.&&abs(p.y+204.)<=18.;
}
fn fillProbe(i:u32){
 let word=blockerSpan(i);let m=word.w&127u;
 if(m==0u||m>63u||m==10u||m==47u||m==14u||m==42u){return;}
 let ends=gridEnds(word.xyz);let lo=ends[0];let hi=ends[1];
 let id=(word.w>>8u)&8191u;
 let b=(hi-lo)*.5;var extent=b;var mid=(lo+hi)*.5;
 var localFrame=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
 let dims=textureDimensions(lightSources);let grain=probeSize(dims);
 var projected=grain;var incidence=cityFxSun.xyz;
 if(id>0u){
  let mat=cityFxFrames[id];
  // Bound the work by the enclosing box. Test coverage in the
  // coordinates of the moving member, where its real thickness and
  // both exposed ends are known. A leaning floor does not block all
  // of the air between its highest and lowest corners.
  localFrame=transpose(mat3x3f(mat[0].xyz,mat[1].xyz,mat[2].xyz));
  incidence=localFrame*incidence;
  projected=vec3f(dot(abs(mat[0].xyz),grain),dot(abs(mat[1].xyz),grain),dot(abs(mat[2].xyz),grain));
  mid=(mat*vec4f(mid,1.)).xyz;
  extent=abs(mat[0].xyz)*b.x+abs(mat[1].xyz)*b.y+abs(mat[2].xyz)*b.z;
 }
 // Thin rods barely obstruct a hemisphere. A large but paper thin
 // sheet, on the other hand, is an effective light baffle.
 let area=4.*max(max(b.x*b.z,b.y*b.z),b.x*b.y);
 let lamp=id==0u&&(m==18u||m==50u||m==52u||m==53u)&&linePower(mid);
 if(area<.014&&!lamp){return;}
 // The low byte records the sun's projected area. Keep coverage,
 // lamp and material in their original order above it, including
 // the empty-cell pavement marker below the weakest real blocker.
 let corner=probeCorner();
 let a=(mid-extent-corner)/grain;
 let z=(mid+extent-corner)/grain;
 if(any(z.xz<=vec2f(0.))||any(a>=vec3f(dims))){return;}
 if(mid.y+extent.y<=.18){
  if(id!=0u||corner.y>0.){return;}
  let coast=cityFxPaint[196].x==102.;
  let stone=m>=20u&&m<=23u&&hi.y>=.012;
  // The sea is at -.84. The sloping sand is still a reflector
  // on its dry side. Asphalt ends exactly at the grid boundary.
  let beach=m==44u&&hi.y>-.84;
  let park=m==3u&&hi.y>=.012;
  let street=m==4u&&hi.y>=-.0001;
  if(!(stone||coast&&(beach||park||street))||streetReturn()<=0.){return;}
  // Island streets already have the default asphalt return. Mark
  // only the decks that have water under them when a span comes down.
  if(street&&coastLand(mid.xz)){return;}
  let stock=select(select(m,16u,beach&&hi.y<-.38),21u,stone);
  let marker=(128u|stock)<<8u;
  // Test fixed centres. Splitting one intact footway into many runs
  // during a nearby cut must not reduce its measured reflectance.
  let lower=vec2u(max(vec2f(0.),ceil(a.xz-.5)));
  let upper=vec2u(clamp(ceil(z.xz-.5),vec2f(0.),vec2f(dims.xz)));
  for(var k=lower.y;k<upper.y;k++){
   let row=firstCell+dims.x*dims.y*k;
   for(var j=lower.x;j<upper.x;j++){atomicMax(&litMatter[row+j],marker);}
  }
  return;
 }
 if(z.y<=0.){return;}
 let start=vec3u(max(floor(a),vec3f(0.)));
 let stop=vec3u(min(ceil(z),vec3f(dims)));
 // Cover the full transformed bounds before the fine coverage test.
 let fromTile=start.xz*32u/dims.xz;
 let toTile=(stop.xz*32u+dims.xz-1u)/dims.xz;
 for(var zz=fromTile.y;zz<toTile.y;zz++){
  for(var xx=fromTile.x;xx<toTile.x;xx++){
   atomicMax(&litMatter[canopyTile+74u+xx+36u*zz],stop.y);
  }
 }
 let areaScale=area*5.23;
 // One estimate per solid, including a detached, rotating slab.
 // Its broad face is normal to the shortest local half-extent.
 let cosine=select(select(incidence.z,incidence.x,b.x<b.z),incidence.y,b.y<=min(b.x,b.z));
 let lampBit=((m|select(0u,65536u,lamp))<<8u)|min(255u,u32(abs(cosine)*255.+.5));
 for(var k=start.z;k<stop.z;k++){
  let fk=f32(k);let ez=clamp(min(fk+1.,z.z)-max(fk,a.z),0.,1.);
  for(var j=start.y;j<stop.y;j++){
   let fj=f32(j);let ey=clamp(min(fj+1.,z.y)-max(fj,a.y),0.,1.);
   let eyz=ey*ez;let rowSlot=firstCell+dims.x*(j+dims.y*k);
   for(var x=start.x;x<stop.x;x++){
    let fx=f32(x);let ex=clamp(min(fx+1.,z.x)-max(fx,a.x),0.,1.);
    var cover=clamp(1.65*max(ex*ez,max(eyz,ex*ey)),0.,1.);
    if(id>0u){
     let d=abs(localFrame*(corner+(vec3f(fx,fj,fk)+.5)*grain-mid));
     let reach=(b-d)/projected+.5;
     if(any(reach<=vec3f(0.))){continue;}
     let f=min(min(2.*b/projected,reach),vec3f(1.));
     let wt=smoothstep(vec3f(0.),vec3f(.42),reach);
     let obstruction=max(f.x*f.z*wt.y,max(f.y*f.z*wt.x,f.x*f.y*wt.z));
     cover=min(cover,clamp(obstruction*2.31,0.,1.));
    }
    let alpha=u32(255.*min(cover,areaScale));
    atomicMax(&litMatter[rowSlot+x],(alpha<<16u)|lampBit);
   }
  }
 }
}
fn lightProbe(i:u32){
 let n=textureDimensions(lightSources_next_);let c=probeIndex(i,n);
 if(c.z>=n.z){return;}
 let record=atomicLoad(&litMatter[firstCell+i]);
 let packedBlock=record>>8u;
 // Each cell belongs to one invocation. After the geometry read, reuse
 // its bottom word for the radiance leaving the ground. Four downward
 // cones at each height now share one shadow query per pavement cell.
 let paving=(packedBlock&128u)!=0u;
 if(c.y==0u&&streetReturn()>0.){
  let coast=cityFxPaint[196].x==102.;
  if(coast&&probeCorner().y>0.){
   // The grid follows a player upstairs in 16 m steps. Its bottom
   // is now open air, not another street directly beneath the terrace.
   // Give escaping cones the same distant return as gatheredSky.
   atomicStore(&litMatter[firstCell+i],pack4x8unorm(vec4f(.026,.025,.021,1.)));
  }else{
   let foot=probeCorner()+(vec3f(c)+.5)*probeSize(n);
   let q=project(vec3f(foot.x,.19,foot.z),cityFxDepth_camera);
   let beam=sunTap(q-vec3f(0.,0.,.001));
   let sky=exposedToSky(vec3f(foot.x,.38,foot.z));
   // The weathered aggregate and cut stone use the same linear albedo
   // range as the street materials. The sun term includes its elevation.
   var rho=vec3f(.071,.072,.073);
   if(paving){
    let stock=packedBlock&63u;
    rho=cityFxPaint[stock].rgb*select(.84,.65,stock==44u);
   }else if(coast&&packedBlock==0u&&!coastLand(foot.xz)){
    rho=vec3f(.018,.058,.069);
   }
   let irradiance=daylightIrradiance(vec3f(0.,1.,0.))*(.22+.78*sky)
                   +vec3f(1.2265,1.0969,.9331)*(sunlightPower()*beam);
   let old=vec3f(.114,.105,.098)*(.24+.71*beam)*(1.-nightfall()*.912);
   let ground=mix(old,rho*irradiance,streetReturn());
   atomicStore(&litMatter[firstCell+i],pack4x8unorm(vec4f(ground,.502+.498*sky)));
  }
 }
 if(packedBlock==0u||paving){
  textureStore(lightSources_next_,c,vec4f(0.));return;
 }
 let p=probeCorner()+(vec3f(c)+.5)*probeSize(n);
 let m=packedBlock&255u;
 let glow=(packedBlock&65536u)>0u;
 let base=cityFxPaint[m].rgb;
 if(glow){
  // Emission already replaces all incident light on a working lamp.
  textureStore(lightSources_next_,c,vec4f(base*mix(.22,1.85,nightfall()),.693));return;
 }
 let q=project(p+cityFxSun.xyz*.486,cityFxDepth_camera);
 let sky=exposedToSky(p+vec3f(0.,.55,0.));
 let sun=sunTap(q-vec3f(0.,0.,.00043));
 var beam=vec3f(.74,.61,.44);
 if(cityFxPaint[196].x==102.){
  // A cache cell radiates into both half-spaces. Average the
  // projected coastal key across the two faces. The small diffuse
  // component covers the return around exposed ends and corners.
  let cosine=f32(record&255u)/255.;
  let key=vec3f(3.118,2.033,1.167)+vec3f(.339,-.36,-.475)*coastGold();
  beam=mix(beam,key*(.5*cosine)+vec3f(.041,.049,.064),streetReturn());
 }
 var light=base*(vec3f(.018,.024,.036)+sky*mix(vec3f(.148,.192,.252),vec3f(.264,.271,.289),cloudCover())+sun*sunlightPower()*beam);
 light*=mix(vec3f(1.),vec3f(.035,.057,.116),nightfall());
 let alpha=f32((packedBlock>>8u)&255u)/255.;
 textureStore(lightSources_next_,c,vec4f(light,alpha));
}

fn recordCanopy(i:u32){
 // A cone travels at most seven cells sideways and four down.
 if(i<1024u){
  let at=i%32u+36u*(i/32u);
  var reach=0u;
  for(var a=0u;a<25u;a++){
   let k=at+a%5u+36u*(a/5u);
   reach=max(reach,atomicLoad(&litMatter[canopyTile+k]));
  }
  atomicStore(&litMatter[openHeight+i],reach+4u);
 }
}
fn radiatingCell(i:u32){
 lightProbe(i);recordCanopy(i);
}
// Integrate the unoccluded fraction of a lobe plus light scattered
// from the first surfaces it sees. A partial cell transmits the rest
// of the ray. The last sky test reaches beyond the local sample set.
// Steps are three quarters of a metre long, however many cells that is.
fn probeLobe(c:vec3i,dir:vec3f,n:vec3i,scale:vec3f,corner:vec3f,grain:vec3f,indoor:bool)->vec4f{
 let stride=dir*scale;
 var weight=1.;var rgb=vec3f(0.);
 var last=c;
 for(var i=1;i<7;i++){
  // In rooms, a double step can jump clear over a solid partition.
  let step=select(f32(i),f32(i*2-4),i>4&&!indoor);
  let k=c+vec3i(round(stride*step));
  if(all(k==last)){continue;}
  last=k;
  // A negative coordinate has its high bit set, beyond any dimension.
  if(any(bitcast<vec3u>(k)>=vec3u(n))){break;}
  let incoming=textureLoad(lightSources,k,0);
  let a=weight*incoming.a;
  rgb+=incoming.rgb*a;
  weight-=a;
  if(weight<.017){break;}
 }
 if(weight==0.){return vec4f(rgb,0.);}
 // A downward lobe can still see the street when its last step ends
 // just above it. Fade its footprint over four cells at the limit of
 // the cone, instead of suddenly substituting the blue sky overhead.
 if(dir.y<0.&&last.y<4&&all(bitcast<vec2u>(last.xz)<vec2u(n.xz))){
  let street=streetReturn();
  if(street>0.){
   let floorSlot=firstCell+u32(last.x+n.x*n.y*last.z);
   let ground=unpack4x8unorm(atomicLoad(&litMatter[floorSlot]));
   // A lighting transition can fall between the two stages. Only
   // cached light has the high bit. A bare geometry word falls through.
   if(ground.a>=.5){
    let reach=select(1.,street*(4.-f32(last.y))*.2,last.y>=0);
    return vec4f(rgb+weight*ground.rgb*reach,weight*(1.-reach)*select(.079,1.,ground.a>.75));
   }
  }
 }
 let p=corner+(vec3f(last)+.5)*grain;
 var escape=weight;
 if(last.y<0){
  let q=project(vec3f(p.x,.19,p.z),cityFxDepth_camera);
  let day=sunTap(q-vec3f(0.,0.,.001));
  rgb+=weight*vec3f(.114,.105,.098)*(.24+.71*day)*(1.-nightfall()*.912);escape=0.;
 }else if(weight>.04&&last.y<n.y){
  escape*=.079+.921*exposedToSky(p);
 }
 return vec4f(rgb,escape);
}
fn integrateProbe(i:u32){
 let n=textureDimensions(diffuseField_next_);let k=probeIndex(i+probeTurn[0],n);let c=vec3i(k);
 if(k.z>=n.z){return;}
 let tile=k.x*32u/n.x+32u*(k.z*32u/n.z);
 if(k.y>=atomicLoad(&litMatter[openHeight+tile])){
  // Every sample is empty, the ground is out of reach and every
  // surviving endpoint has a clear sky. Nine open lobes sum to one.
  textureStore(diffuseField_next_,k,vec4f(0.));return;
 }
 let srcDims=textureDimensions(lightSources);
 let srcI=vec3i(srcDims);
 let scale=vec3f(srcDims)/vec3f(128.,48.,128.);
 let corner=probeCorner();
 let grain=probeSize(srcDims);
 // The existing zenith lobe tells us when a close, opaque surface
 // has closed the sky. Under a ceiling the high cones used to sample
 // that same ceiling four more times and miss the windows. Move their
 // centres down to the clerestory and aim the lower set into the floor.
 // A breach restores the open hemisphere on the next cache refresh.
 let overhead=probeLobe(c,vec3f(0.,1.,0.),srcI,scale,corner,grain,false);
 let sheltered=cityFxPaint[196].x==102.&&overhead.a<.017;
 let pitch=select(vec4f(.678,-.454,.707,.832),vec4f(.267,-1.,.5,.848),sheltered);
 var g=vec4f(0.);
 for(var j=0;j<4;j++){
  let v=array<vec2f,4>(vec2f(1.,.257),vec2f(-.257,1.),vec2f(-1.,-.257),vec2f(.257,-1.))[j];
  g+=.172*probeLobe(c,vec3f(pitch.w*v.x,pitch.x,pitch.w*v.y),srcI,scale,corner,grain,sheltered);
  let d=(v+vec2f(-v.y,v.x))*pitch.z;
  g+=.078*probeLobe(c,vec3f(d.x,pitch.y,d.y),srcI,scale,corner,grain,sheltered);
 }
 g=g*.837+overhead*.163;
 if(sheltered){
  // A side opening subtends less of the hemisphere than the same
  // number of clear high cones. Of the measured wall and floor return,
  // scatter a second, softer share onto nearby surfaces. The effective
  // reflectance includes the uncovered fraction of the room. An unlit
  // cavity with no incoming radiance remains black.
  let opening=g.a*(1.-.648*g.a);
  let exchange=g.rgb*vec3f(.29,.254,.219)+opening*vec3f(.063,.068,.073);
  g=vec4f(g.rgb+exchange*((1.-opening)*(1.-nightfall())),opening);
 }
 textureStore(diffuseField_next_,k,vec4f(g.rgb,1.-g.a));
}
fn gatheredSky(p:vec3f,n:vec3f)->vec4f{
 let uvw=(p+n*.576+vec3f(0.,.085,0.)-probeCorner())/probeSpan();
 let v=textureSampleLevel(diffuseField,linearSampler,uvw,0.);
 let uv=(p+n*.304-probeCorner())/probeSpan();
 let a=textureSampleLevel(lightSources,linearSampler,uv,0.).a;
 let edge=max(abs(uvw.x-.5),max(abs(uvw.z-.5),uvw.y-.5));
 let sky=1.-smoothstep(.457,.497,edge);
 return mix(vec4f(.026,.025,.021,.681),vec4f(v.rgb*(1.-.4*a),(1.-v.a)*(1.-.368*a)),sky);
}
fn bouncedLight(field:vec4f,n:vec3f)->vec3f{
 let ambient=daylightIrradiance(n);
 let cavity=.35+.65*field.a;
 let dim=(vec3f(.009,.014,.021)+vec3f(.034,.027,.021)*max(0.,.58-n.y*.524))*cavity;
 let ground=mix(vec3f(.195,.152,.106),vec3f(.145,.142,.138),cloudCover())*max(0.,.48-.52*n.y);
 let diffuse=(ambient+ground)*min(1.,field.a*1.255)+dim;
 return diffuse*mix(vec3f(1.),vec3f(.039,.075,.128),nightfall())+field.rgb*1.18;
}
`;
