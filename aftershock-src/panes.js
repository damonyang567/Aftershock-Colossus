import {crystal,paneCount} from './stage.js';
import {lengthOf} from './coverage.js';
import {standby,aside,citySpan} from './standby.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=4;
// Those in sight, in the order of their rows (coverage.js), then in face order.
export const instances=lengthOf('panes');
export const buffers={cityFxPanes:crystal};
export const pipeline={topology:"triangle-strip",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
standby(citySpan(spawn({panes:true,at:[aside,0,12,0],size:[352,184,380]})),paneCount);
// Space two only renders in the motion pass. Leaving storage writes
// out of the main fragment allows early depth rejection for all the
// panes behind opaque walls. The two draws use the very same vertices.
citySpan(spawn({panes:true,at:[2,0,12,0],size:[352,184,380]}));
export const shader=`
var<storage,read> cityFxPanes:array<vec4u>;
struct VertexOutput{at:vec3f,nx:vec3f,uv:vec2f,shape:vec4f,@interpolate(flat) mat:u32,@interpolate(flat) lite:vec2f,@interpolate(flat) suite:vec4f}
// A three-light sash and its two meeting rails share one room. Read
// the live lamp list at its centre once per vertex. The illuminated
// side of the corner room is seen through both elevations. Damage and
// outages retire the corresponding bulb from this same list.
fn suiteGlass(mid:vec3f,n:vec3f)->vec4f{
 let origin=vec3f(-10.6,.15,-21.05);
 let size=vec3f(4.2,3.46,4.2);
 let cell=floor((mid-n*.25-origin)/size);
 if(cell.y<1.||cell.y>5.||any(cell.xz<vec2f(0.))||any(cell.xz>vec2f(3.,2.))){return vec4f(0.);}
 let street=n.z>.999&&abs(mid.z+8.45)<.003;
 let avenue=n.x>.999&&abs(mid.x-6.2)<.003;
 if(!street&&!avenue){return vec4f(0.);}
 let lo=origin+cell*size;
 let finish=.01+.99*cityFxHash(vec2f(cell.x+4.*cell.z+.72,cell.y+5.46));
 let scale=vec3f(.5,mix(.5,.25,cityFxWeather[0].w),.5);
 let k=vec3i(floor((lo+size*.5-cityLightOrigin())*scale))+vec3i(24,0,24);
 if(all(k>=vec3i(0))&&all(k<vec3i(48,16,48))){
  let start=u32(k.x+48*k.z+2304*k.y)*6u;
  for(var j=0u;j<6u;j++){
   let lamp=cityLights[start+j];
   if(lamp.w==0.){break;}
   let q=lamp.xyz-lo;
   if(lamp.w>.5&&all(q>vec3f(.128))&&all(q<size-.128)){return vec4f(lamp.xyz,finish);}
  }
 }
 return vec4f(0.,0.,0.,finish);
}
// Derivatives of the pressed screen in panePoint. Across the screen
// the crown tightens as the sides taper. At the header the profile
// rolls under the roof. Adjacent cuttable rows share the same normal.
fn saloonGlass(q:vec3f,p:vec3f,sheet:u32,fit:vec4f,ends:vec4f,rim:vec4f)->Glaze{
 let sill=round(rim.x*80.)*.0125;
 let span=rim.y-sill;
 let t=clamp((q.y-sill)/span,0.,1.);
 let taper=.12+.092*t;
 if(sheet==18u){
  // A slight longitudinal crown turns the reflected building around
  // the edge of each independent pane instead of flattening its image.
  let divider=-.151-.049*t;
  let u=select((q.x-rim.z)/(divider-rim.z),(q.x-divider)/(rim.w-divider),q.x>divider);
  let side=vec3f(.052*clamp(2.*u-1.,-1.,1.),taper/span,sign(q.z));
  return Glaze(normalize(side),vec2f((q.x-rim.z)/(rim.w-rim.z),t));
 }
 let front=sheet==17u;
 let hand=select(-1.,1.,front);
 let width=fit.x-.096-t*(.12+.046*t);
 let u=q.z/width;
 let bend=(.112+select(.0,.127*u*u,front))*u/width;
 let rake=select(ends.w-rim.z-.076*(1.-2.*t),rim.w-ends.z-.051*(1.-2.*t),front);
 let roll=clamp((t-.849)/.151,0.,1.);
 let sweep=rake+.096*roll/.151+bend*u*taper;
 var rise=span;var sideLift=0.;
 if(t>.85){
  let cap=coachRoof(p.x,q.z,fit,ends)-.014-rim.y;
  let v=(t-.85)/.15;
  rise+=clamp(cap,0.,.024)*v*(1.-v)*40.;
  if(cap>0.&&cap<.024){
   let grad=coachRoofNormal(p,fit,ends)*smoothstep(.85,1.,t);
   rise+=grad.x*hand*sweep;
   sideLift=grad.x*hand*bend-grad.z;
  }
 }
 let slope=sweep/max(.15,rise);
 return Glaze(normalize(vec3f(hand,slope,bend-slope*sideLift)),vec2f(.5+.5*u,t));
}
// Architectural plates share the same shallow roll in the glass. Keep
// the normal in the original sheet coordinates through a cut or release.
fn sheetRoll(plane:f32,stockAt:vec2f)->vec2f{
 let bed=abs(fract(plane*vec2f(.073,.049))-.5)-.25;
 return bed*(vec2f(.0028,.0032)+stockAt*vec2f(.000007,.000019));
}
// The two curved window banks turn in opposite directions at the sign.
// Approximate the tangent of the shallow glass rebate, not the deeper
// plaster brow. Derive it from the original stock even on a moving chip.
fn bowedReturn(x:f32,z:f32)->f32{
 var centre=select(-24.,-3.,z> -14.);
 if(z>14.){
  centre=select(34.,55.,z>45.);
  if(z>78.){centre=select(114.,109.,x< -200.);}
 }else if(z< -80.){centre=select(-115.5,-143.,z< -129.);}
 let along=z-centre;
 let hand=select(sign(along),-sign(along),x< -18.&&x> -21.);
 return hand*clamp((abs(along)-4.68)*.0106,-.038,.038);
}
// Where an unobstructed ray in a vertical curtain wall reaches sea level.
// Use the island and channel widths in miami/land. The soft transition
// covers low quays, surf and the small islands north of Palm Cut. Evaluate
// once per corner. A real mirrored wall or light cell still takes priority.
fn curtainSea(p:vec3f,axis:u32)->f32{
 let d=camera.at-p;
 let horizontal=select(vec2f(d.x,-d.z),vec2f(-d.x,d.z),axis==2u);
 let q=p.xz+horizontal*((p.y+.84)/max(.125,d.y));
 let offshore=max(max(q.x-92.,-246.-q.x),abs(q.y+10.)-156.);
 let channel=max(20.-abs(q.x+74.),18.-abs(q.x+146.));
 var sea=max(channel,offshore);
 if(sea> -9.&&(q.x< -258.||q.y< -238.||q.y>196.)){
  let dx=abs(vec4f(q.x)-vec4f(-334.,-84.5,-113.5,195.))-vec4f(65.,185.5,188.5,84.);
  let dz=abs(vec4f(q.y)-vec4f(-16.,-321.5,290.5,287.))-vec4f(214.,72.5,76.5,80.);
  let b=max(dx,dz);
  sea=min(sea,min(min(b.x,b.y),min(b.z,b.w)));
 }
 return smoothstep(-9.,11.,sea);
}
// Unformed shop and tower glass is always a rectangular blank. Read its
// extents once, even for a released panel. The strip visits the same four
// endpoints as faceAt, in the same order, without the metal and wood dies.
fn oceanPlate(words:vec4u,axis:u32,j:u32,stock:u32,marks:u32)->VertexOutput{
 let ends=gridEnds(words.xyz);let lo=ends[0];let hi=ends[1];
 let mid=(lo+hi)*.5;
 let body=(words.w>>8u)&8191u;
 var n=vec3f(0.);n[axis]=1.;
 var centre=mid;
 var basis:mat4x4f;
 if(body!=0u){
  basis=cityFxFrames[body];
  centre=(basis*vec4f(mid,1.)).xyz;
  n=basis[axis].xyz;
 }
 let facing=dot(select(camera.at-centre,-camera.forward,camera.fov==0.),n)>0.;
 let pick=vec3<bool>(facing,(j&1u)!=0u,j>1u);
 let corner=select(select(pick,pick.zxy,axis==1u),pick.yzx,axis==2u);
 let p=select(lo,hi,corner);
 let side=select(-1.,1.,facing);
 let norm=n*side;
 var o:VertexOutput;
 o.mat=stock|(body<<16u);
 o.at=p;o.nx=norm;o.uv=tileCoord(p,axis);
 if(body!=0u){o.at=(basis*vec4f(p,1.)).xyz;}
 var a=tileCoord(lo,axis);
 var b=tileCoord(hi,axis);
 var bowed=false;
 var terrace=false;
 let level=floor((mid.y-.15)/3.6);
 let run=hi[axis]-lo[axis];
 if(axis!=1u&&abs(run-.025)<.001&&b.x-a.x>.19){
  // A cut can leave dozens of horizontal runs on the two sides of
  // one hole. A new run is not a new sill. Find the original head
  // and sill from the surviving edge, in the facade's 80 cells/m.
  let floorAt=level*288.+12.;
  let edge=round(vec2f(a.y,b.y)*80.)-floorAt;
  var bounds=edge;
  if(edge.x==12.||edge.y==250.){
   bounds=vec2f(12.,250.);
   terrace=stock==10u&&level>0.;
  // The 25 mm casements have the same gauge as clock tower, stair
  // and cabin windows. Only the five bowed facade lines have curved cuts.
  }else if(axis==0u&&stock==10u&&level>0.&&level<=5.&&
           ((edge.x>=58.&&edge.y<=190.)||(edge.x>=192.&&edge.y<=221.))&&
           (any(abs(mid.x-vec4f(35.3625,34.3625,3.4625,-20.45))<vec4f(.063))||
            abs(mid.x+206.75)<.063)){
   // Lower light and transom share a tangent across the meeting rail.
   bowed=true;
   bounds=select(vec2f(58.,190.),vec2f(192.,221.),edge.x>=192.);
  }else if(edge.x==59.||edge.y==186.){
   bounds=vec2f(select(59.,22.,floorAt==12.),186.);
  }else if(edge.x==66.||edge.y==192.){
   bounds=vec2f(select(66.,22.,floorAt==12.),192.);
  }else if(b.y-a.y<.19){
   // Both ends interrupted. These narrow strips sit inside the
   // reveal. Give them no false horizontal gasket on the cut.
   bounds=vec2f(0.,270.);
  }
  if(any(bounds!=edge)){
   a.y=min(a.y,(bounds.x+floorAt)*.0125);
   b.y=max(b.y,(bounds.y+floorAt)*.0125);
  }
 }
 let span=b-a;
 // A blast can repartition twelve adjoining pool panels into one long
 // strip and many tiny pieces. Identify the bonded faces in the original
 // bath, including chips thinner than the ordinary window cutoff.
 var bath=false;
 var sole=false;
 if(stock==10u&&mid.y>41.736&&mid.y<43.351){
  let offset=abs(mid.xz-vec2f(44.,-65.8));
  sole=mid.y<41.95&&offset.x<5.501&&offset.y<1.901;
  if(sole&&axis==1u){
   // The bonded floor spans two 5.5 m lights joined by one steel tee.
   // Keep the joint on the tee when the shell is cut or falls away.
   o.lite=vec2f(5.5,3.8);
   // Cuts split the laminate into stacked slices. Each slice gets
   // only its share of the return, including smoke and reflected sun.
   let share=min(1.,(hi.y-lo.y)*(1./.2125));
   o.shape=vec4f((o.uv-vec2f(38.5,-67.7))/o.lite,share,.5);
   let clear=.944-.0037*f32(marks&63u);
   o.suite=vec4f(mix(clear,.961,nightfall()),-.2125,max(0.,dot(norm,cityFxSun.xyz)),-24.*.051/(1.-.051));
   return o;
  }
  bath=(axis==2u&&offset.x<8.3&&abs(offset.y-2.023)<.06)||
       (axis==0u&&abs(offset.x-8.35625)<.057&&offset.y<2.113);
 }
 if(!bath&&(sole||axis==1u||min(span.x,span.y)<=.19)){
  // A narrow return or exposed cut is not a pressed or raked sheet.
  if(max(max(span.x,span.y),run)>.19||marks!=0u||sole||words.y<1073741824u){
   let absorption=clamp((run-.038)*1.27,0.,1.);
   let open=select(.917,.679,stock==47u)-.389*absorption;
   o.lite=vec2f(span.x,-span.y);
   o.shape.w=cityFxHash(a);
   o.shape.z=1.;
   if(sole){o.shape.z=min(1.,run*(1./.2125));}
   o.suite=vec4f(open,-max(run,.0125),max(0.,dot(norm,cityFxSun.xyz)),-24.*.076/(1.-.076));
  }else{
   // Tiny table and bar glass still has the hand-pressed finish.
   o.shape=vec4f((o.uv-a)/max(span,vec2f(.0125)),b.y-o.uv.y,cityFxHash(a));
  }
  return o;
 }
 o.shape=vec4f((o.uv-a)/span,0.,cityFxHash(a));
 o.lite=span;
 let coated=stock==47u;
 if(coated){
  let floorKey=vec2f(mid[axis]*2.79+f32(axis)*13.,level);
  o.shape.w=.57*cityFxHash(floorKey)+.43*o.shape.w;
 }
 var slope=sheetRoll(mid[axis],o.uv);
 if(bowed){
  slope.x=bowedReturn(mid.x,o.uv.x);
  o.shape.z=-1.;
 }
 var sheet=select(vec3f(slope,1.),vec3f(1.,slope.yx),axis==0u);
 if(body!=0u){sheet=(basis*vec4f(sheet,0.)).xyz;}
 o.nx=sheet*side;
 // A negative gauge in metres identifies Miami's glass. The other
 // fields hold transmission, face lighting and negative reflection odds.
 // No extra material lookup or varying, even on moving fragments.
 let batch=o.shape.w;
 var gauge=.025;
 var clear=select(.812-.219*batch,.611-.218*batch,coated);
 var normal=select(.081+.035*batch,.148+.064*batch,coated);
 let club=mid.y>=43.34&&mid.y<46.73&&abs(mid.x-44.)<=23.51&&abs(mid.z+65.)<=10.76;
 if(bath){
  // The jambs of the real tank are at 35.7 and 52.3 m. Recover the
  // continuous coordinates even after the physics rebuilds the shell.
  let end=axis==0u;
  o.lite=vec2f(select(16.6/12.,4.1875,end),1.4);
  let origin=vec2f(select(35.7,-67.9125,end),41.95);
  o.shape=vec4f((o.uv-origin)/o.lite,43.35-o.uv.y,.48);
  gauge=.1125;clear=.969;normal=.046;
 }else if(!coated&&span.y<1.15&&(run>.031||(club&&abs(mid.z+61.6625)<.04))){
  // Frameless balustrades, including the pool walk and terrace rails.
  gauge=max(.03125,run);clear=.946-.032*batch;normal=.069+.009*batch;
 }else if(bowed){
  clear=.739-.121*batch;normal=.121+.024*batch;
 }else if(club||(mid.y>.12&&mid.y<3.54&&!coated)){
  clear=.939-.047*batch;normal=.066+.013*batch;
 }else if(terrace&&body==0u){
  // Oblique rays already have their own Fresnel lift. Measure the
  // perpendicular setback, so a view from inside a flat stays clear.
  // Beyond the street, fold the unresolved lining at the head of the
  // balcony into the through-light. Actual furnishings remain behind it.
  let far=smoothstep(22.,84.,abs(camera.at[axis]-mid[axis]));
  normal=mix(normal,.118+.021*batch,far);
  clear*=1.-far*(.142+.257*batch+.228*o.shape.y);
 }else if(coated&&span.y>2.90&&run<.031&&body==0u&&abs(mid.x+74.)>20.){
  // Keep the view from the Sail rooms clear. The outside face carries
  // the stronger solar coating, including the lights on the ocean side.
  let sail=abs(mid.x-44.)<23.51&&abs(mid.z+65.)<10.76;
  let core=vec3f(select(28.,60.,mid.x>44.),mid.y,-65.);
  if(!sail||dot(mid-core,norm)>0.){
   normal=select(.244,.316,sail)+.071*batch;
   clear=.641-.159*batch;
   // At a distance, a row of insulated units reads as a single floor.
   // Preserve the coherent sky image, and resolve the different film
   // batches and the falloff below the soffit at the existing corners.
   let far=smoothstep(22.,84.,abs(camera.at[axis]-mid[axis]));
   normal+=far*(.143*batch-select(.063,.087,sail));
   clear*=1.-far*(.061+.313*batch+.267*o.shape.y);
   // Only full-height solar glass uses this channel above 1.5.
   // Zero and negative values still identify the lobby and curved sashes.
   o.shape.z=2.;
   if(camera.at.y>lo.y){o.shape.z+=curtainSea(p,axis);}
  }
 }
 if(marks!=0u){clear*=1.-.0037*f32(marks&63u);}
 // Stock with a normal return of at least .148 carries the tower coating.
 // A whole suite has one night transmission. Only the viewing angle
 // and reveal vary across the pane.
 let night=max(clear,select(.961,.864,normal>=.148));
 o.suite=vec4f(mix(clear,night,nightfall()),-gauge,max(0.,dot(norm,cityFxSun.xyz)),-24.*normal/(1.-normal));
 return o;
}
fn vertex(v:VertexInput,k:Thing,ticket:u32)->VertexOutput{
 if(ticket>=paneSeen[0]){return VertexOutput(camera.at-camera.forward,vec3f(0.),vec2f(0.),vec4f(0.),0u,vec2f(0.),vec4f(0.));}
 let i=paneSeen[1u+ticket];
 let words=cityFxPanes[i/3u];
 // Only one side of a laminated car window is visible. Skip the
 // two collapsed faces before applying any body or pane transforms.
 let formed=(words.w&128u)!=0u;
 let marks=words.w>>21u;
 let tag=marks&31u;
 let j=v.vertexIndex%4u;
 let vi=(i%3u)*6u+select(j,5u,j==3u);
 var o:VertexOutput;
 if(words.w==0u||(!isMainCamera&&((words.w>>8u)&8191u)==0u)){
  o.at=camera.at-camera.forward;
  return o;
 }
 // A burn or fracture leaves the stock intact. Reserved profile 63
 // and the vans' raked stock have their own optical model below.
 if(cityFxPaint[196].x==102.&&!formed&&(marks==0u||((marks&255u)!=0u&&(marks&63u)!=63u))){
  let material=words.w&127u;
  if(material==10u||material==47u){return oceanPlate(words,i%3u,j,material,marks);}
 }
 // Whole Winter Garden stock. Burn 63 marks the single optical face.
 // Both corners at a pitch change use the same half-station triangle,
 // irrespective of the viewing side or which piece was freed first.
 if((words.w&0xe7e000ffu)==0xe7e0000au){
  if(i%3u!=0u){o.at=camera.at-camera.forward;return o;}
  let limits=gridEnds(words.xyz);let lo=limits[0];let hi=limits[1];
  let right=(j&1u)!=0u;let top=j>1u;
  let fan=hi.z-lo.z<.1;let riser=hi.x-lo.x<.05;
  let edge=select(lo.x,hi.x,right||riser)+11.;
  let joint=(marks&select(64u,128u,right))!=0u;
  let side=select(-1.,1.,right);
  let mid=edge+select(select(0.,-.125*side,joint),.125*side,riser);
  let rise=select(mid,edge,fan)/9.;
  let q=normalize(vec2f(edge/9.,sqrt(max(0.,1.-rise*rise))));
  let radii=vec2f(8.94,5.7525);
  let arch=vec2f(-11.,5.7)+radii*q;
  var local=vec3f(arch,select(lo.z,hi.z,top));
  var normal=normalize(vec3f(q/radii,0.));
  if(fan){
   local=vec3f(arch.x,select(lo.y,arch.y,top),.5*(lo.z+hi.z));
   normal=vec3f(0.,0.,1.);
  }
  let body=(words.w>>8u)&8191u;
  o.at=local;
  if(body!=0u){o.at=(cityFxFrames[body]*vec4f(local,1.)).xyz;}
  let n=flightNormal(normal,body);
  o.nx=n*select(-1.,1.,dot(n,camera.at-o.at)>0.);
  o.mat=10u|(body<<16u);o.shape=vec4f(.5,.5,.5,.36);
  // Each curved section and the vertical fan have one glass sheet
  // with two air interfaces. No additional image at the station seams.
  o.lite.y=1./13.;
  o.uv=select(vec2f(local.x+.38*local.y,local.z),local.xy,fan);
  return o;
 }
 // Keep the early rejection for passenger glass. Decode this corner once.
 let passengerSheet=formed&&tag<30u;
 let paneKey=((marks>>5u)&31u)*4u;
 var paneFrame:vec4f;
 if(passengerSheet){
  paneFrame=cityFxForms[paneKey];
  let plane=select(2u,0u,(paneFrame.z!=0.)!=(tag==18u));
  if(vi/6u!=plane){o.at=camera.at-camera.forward;return o;}
 }
 let paneOwner=(words.w>>8u)&8191u;
 var panePose:mat4x4f;
 if(paneOwner!=0u){panePose=cityFxFrames[paneOwner];}
 let c=faceAt(words,vi,panePose,paneOwner!=0u);
 if(passengerSheet){
  let key=paneKey;
  let frame=paneFrame;
  let q=patternPoint(c.local,frame);
  let fit=cityFxForms[key+1u];let ends=cityFxForms[key+2u];let rim=cityFxForms[key+3u];
  let pane=panePoint(q,tag,fit,ends,rim);
  let gl=saloonGlass(q,pane,tag,fit,ends,rim);
  let body=(words.w>>8u)&8191u;
  var local=formVector(pane,frame)+vec3f(frame.x,0.,frame.y);
  if(body!=0u){local=(cityFxFrames[body]*vec4f(local,1.)).xyz;}
  o.at=local;
  // Preserve the outside of the sheet. A far-side pane seen through
  // the cabin reflects the cabin, not another view of the street.
  o.nx=surfaceVector(gl.n,frame,body);
  o.mat=c.mat|512u|(tag<<10u)|(body<<16u);o.uv=gl.uv;
  o.shape=vec4f(gl.uv,1.-gl.uv.y,.47);
  if(tag==17u){
   // The cuttable glass stops 28 mm inside the full cross section.
   // Carry its true distance from the post, including on a loose row.
   let t=gl.uv.y;
   let width=fit.x-.096-t*(.12+.046*t);
   o.shape.x=width-.028-abs(q.z);
   // The laminate turns in sharply at the posts. Roll the reflected
   // image around them, keeping the shallow central arc. The extra
   // optical slope cannot turn a visible face into the cabin side.
   let u=q.z/width;
   let u2=u*u;
   let turn=gl.n.x*(.012+.092*t+.389*u2*u2)*u2*u/width;
   let warp=surfaceVector(vec3f(0.,0.,turn),frame,body);
   let eye=camera.at-o.at;
   let limit=clamp(.82*dot(o.nx,eye)/max(.0001,abs(dot(warp,eye))),0.,1.);
   o.nx=normalize(o.nx+warp*limit);
  }
  // Negative widths identify glazing. Keep the formed passenger
  // sheets distinct from the truck's flat laminated windscreen (-1).
  // Cab stock carries its inspection pair on the inside surface.
  // Keep that identity even after the pane has left the frame.
  o.lite=vec2f(select(-2.,-3.,fit.y>2.46),select(0.,1.,body!=0u&&(marks&1024u)==0u));
  if(tag==17u&&miamiOpen(fit,rim)){o.lite.x=-1.75;}
  return o;
 }
 // The pool has an optical model of its own. Do not composite a second
 // grey city window over the intact, breakable pane. Keep flying shards.
 if(cityFxPaint[196].x==5.&&((words.w>>8u)&8191u)==0u&&abs(c.at.x-13.)<.12&&abs(c.at.z+10.5)<3.6&&abs(c.at.y-44.66)<.75){
  o.at=camera.at-camera.forward;return o;
 }
 let rake=words.w>>29u;
 // The box van uses unformed tinted stock. Its sixteen 50 mm courses
 // describe one laminated screen. Project only the broad face onto
 // the 1:4 rake so neither the thin returns nor per-row tints show.
 if(!formed&&c.mat==47u&&rake>0u&&rake!=6u&&(marks&255u)==0u){
  let front=rake<5u;
  let alongZ=select(rake==7u,(rake&1u)==0u,front);
  let axis=select(0u,2u,alongZ);
  if(c.axis!=axis){o.at=camera.at-camera.forward;return o;}
  let extent=gridEnds(words.xyz);let centre=(extent[0]+extent[1])*.5;
  let across=2u-axis;let body=(words.w>>8u)&8191u;
  let hand=select(-1.,1.,rake==1u||rake==4u);
  var point=c.local;var n=c.n;
  var sheet=18u;
  var along=(point[across]-centre[across])/1.45;
  if(front){
   // Shared endpoints round to the same eighth-cell coordinate from
   // either side of a weld. Respect the depth of any remaining shard.
   let station=1.525+.05*floor((centre.y-1.5)*20.);
   let plane=round((centre[axis]-hand*.25*(point.y-station))*640.)*.0015625;
   point[axis]=clamp(plane,extent[0][axis],extent[1][axis]);
   along=(point[across]-centre[across])*select(hand,-hand,alongZ)/1.775;
   let outward=select(vec3f(hand,.25,0.),vec3f(0.,.25,hand),alongZ);
   n=flightNormal(outward,body);
   // A cut narrowing the sheet cannot sprout a new pair of wipers.
   sheet=select(19u,17u,extent[1][across]-extent[0][across]>1.756);
  }else{point[axis]=centre[axis];}
  o.at=point;
  if(body!=0u){o.at=(cityFxFrames[body]*vec4f(point,1.)).xyz;}
  o.nx=n*select(-1.,1.,front||dot(n,camera.at-o.at)>0.);
  o.mat=c.mat|512u|(sheet<<10u)|(body<<16u);
  o.uv=vec2f(.5+along,(point.y-1.5)*1.25);
  o.shape=vec4f(o.uv,1.-o.uv.y,.47);
  // Truck windshields are laminated safety glass. Use the measured
  // street ray and neutral external return of the other windshields.
  // A shard keeps its original outside and never restarts the wipers.
  o.lite=vec2f(select(0.,-1.,front),0.);
  return o;
 }
 var norm=c.n;
 if(!formed&&rake>0u&&rake<5u){
  let u=array<vec3f,4>(vec3f(1.,1.23,0.),vec3f(0.,1.23,-1.),vec3f(-1.,1.23,0.),vec3f(0.,1.23,1.))[rake-1u];
  let id=(words.w>>8u)&8191u;
  norm=u;
  if(id>0u){norm=(cityFxFrames[id]*vec4f(u,0.)).xyz;}
  norm*=select(-1.,1.,dot(norm,camera.at-c.at)>0.);
 }
 o.at=c.at;o.nx=norm;o.mat=c.mat|select(0u,256u,rake==6u);o.uv=tileCoord(c.local,c.axis);
 let ends=gridEnds(words.xyz);let lo=ends[0];let hi=ends[1];
 let a=tileCoord(lo,c.axis);
 let b=tileCoord(hi,c.axis);
 // The sash fixes all four edges of each pane. Its coating and
 // local coordinates travel with it after the bay breaks away.
 o.shape=vec4f((o.uv-a)/max(b-a,vec2f(.0125)),b.y-o.uv.y,cityFxHash(a));
 // A release changes only the pose bits, never the optical stock.
 // Classify the opening in the same rest frame before and after the
 // handoff. Cut edges, vehicle sheets and raked panes stay separate.
 let span=b-a;
 let stock=words.w&0xffe000ffu;
 let mid=(lo+hi)*.5;
 // Identify the four original planes, including the small transoms.
 // An edge cut normal to a sheet cannot be on a neighbouring plane.
 let fromCentre=abs(mid.xz-vec2f(27.25,-14.45));
 let survey=stock==47u&&cityFxPaint[196].x==2.&&mid.y>3.65&&mid.y<17.65&&
  all(fromCentre<=vec2f(6.013))&&select(fromCentre.y,fromCentre.x,c.axis==0u)>5.987;
 // Signwritten street glass. Only the broad faces take the coating.
 // The short return of the produce pavilion faces along X.
 var display=false;
 if(stock==0xe000000au){
  // Wear on another window can have the same upper three bits.
  let king=abs(mid.z+37.1875)<.013&&mid.x> -26.31&&mid.x< -18.59&&mid.y<2.48;
  let market=abs(mid.z-55.55)<.026&&mid.x> -4.97&&mid.x<2.97&&mid.y<3.17;
  let avenue=abs(mid.x-3.175)<.013&&mid.z>55.82&&mid.z<61.28&&mid.y<3.17;
  display=(c.axis==2u&&(king||market))||(c.axis==0u&&avenue);
 }
 let plain=stock==10u||stock==47u||display;
 if((stock==0xa7e0000au&&c.axis==0u)||(stock==0xc7e0000au&&c.axis==2u)){
  // Low-reflection counter glass in the booth and refrigerated case.
  // Its near-normal return and absorption stay on each shard.
  o.lite=span;
  o.suite=vec4f(.881,.024,max(0.,dot(norm,cityFxSun.xyz)),-.033);
 }else if((plain||(!formed&&rake==6u))&&c.axis!=1u&&(min(span.x,span.y)>.19||survey||display)){
  let poseIndex=(words.w>>8u)&8191u;
  // Keep the original coordinates before the suite and office openings
  // rebase them. A plate rolls with its frame, never with a new cut edge.
  let stockAt=o.uv;
  var plane=mid[c.axis];
  var face=norm;
  var basis:mat4x4f;
  if(poseIndex!=0u){
   basis=cityFxFrames[poseIndex];
   face=(vec4f(norm,0.)*basis).xyz;
  }
  if(plain){o.lite=span;}
  if(stock==10u){o.suite=suiteGlass(mid,face);}
  if(display){
   // Recover the complete glazier's blank from the original shop bays.
   // A drill can leave a sliver only one cell wide. Neither a mullion
   // nor a new edge should recenter the lettering on that fragment.
   let deli=mid.z<0.;let along=c.axis==0u;
   let transom=deli&&mid.y>2.22;
   plane=select(select(55.55,3.175,along),-37.1875,deli);
   var centre=select(-3.66875,1.66875,mid.x>0.);
   var sill=1.1125;
   o.lite=vec2f(2.5875,2.05);
   o.mat|=16384u;
   if(deli){
    let wide=mid.x< -22.;
    centre=select(select(-20.2625,-19.1375,mid.x> -19.7),
                  select(-25.4375,-23.6625,mid.x> -24.55),wide);
    o.lite=vec2f(select(1.075,1.725,wide),select(1.575,.2375,transom));
    sill=select(.625,2.2375,transom);
    if(!transom&&centre== -23.6625){o.mat|=1024u;}
   }else if(along){
    o.mat|=4096u;
    let index=round((mid.z-58.55)/1.1);
    centre=58.55+1.1*index;
    o.lite=vec2f(1.05,1.85);sill=1.3125;
    if(index== -1.){o.mat|=2048u;}
   }
   let lot=cityFxHash(vec2f(centre,plane));
   let place=stockAt-vec2f(centre-.5*o.lite.x,sill);
   o.shape=vec4f(place/o.lite,o.lite.y-place.y,lot);
   // Keep the outside mark on each shard. The produce shop receives
   // its actual overhang per pixel in shopLite, only while installed.
   let streetSide=select((face.z>0.)==deli,face.x>0.,along);
   // Bit 13 belongs to the outside of a signed display. Leave the
   // back of the same pane clear for a customer looking out.
   if(streetSide){o.mat|=8192u;}
   let aisle=select(.717,.681,deli)-.048*lot;
   let shaded=select(.463,.397,deli)-.097*lot;
   let clear=select(aisle,shaded,streetSide&&deli);
   let normal=select(.244,.289,deli)+.043*lot;
   o.suite=vec4f(clear,0.,max(0.,dot(norm,cityFxSun.xyz)),-normal);
  }
  if(stock==47u&&!survey){
   // Coatings are installed by elevation and floor, with a smaller
   // difference between adjacent sheets. Use the centre of the stock
   // so the two sides of a window carry the same finish.
   let floorKey=vec2f(mid[c.axis]*2.79+f32(c.axis)*13.,floor(a.y/3.5));
   o.shape.w=.57*cityFxHash(floorKey)+.43*o.shape.w;
  }
  // Locate the entire opening. One stone head shades all its lites.
  if(o.suite.w>0.||survey){
   let base=select(vec2f(-10.6,-21.05),vec2f(21.25,-20.45),survey);
   let pitch=select(vec2f(4.2,3.46),vec2f(4.,3.5),survey);
   let start=vec2f(select(base.x,base.y,c.axis==0u),.15);
   let index=floor(((a+b)*.5-start)/pitch);
   let centre=select(vec2f(2.1,1.78),vec2f(2.,1.8375),survey);
   o.uv-=start+index*pitch+centre;
   if(survey){
    // Recover the sash in the original 12.5 mm grid. A cut moves
    // neither the gasket nor the coating. Both sides see the same
    // stock, including after the part is released into a new pose.
    let room=clamp(floor((mid.xz-base)*.25),vec2f(0.),vec2f(2.));
    let run=vec2f(room.x+3.*room.y,index.y);
    // The 269-cell run between jamb centres divides at 90 and 179.
    // Classify slivers against the middle of the five-cell transom
    // bar, which starts 217 cells above the floor (envelope.js).
    let leaf=round(((a.x+b.x)*.5-start.x-4.*index.x-2.)/1.11875);
    let upper=mid.y-start.y-3.5*index.y>2.74375;
    o.lite=vec2f(select(1.05,1.0625,leaf!=0.),select(2.1,.2875,upper));
    let place=o.uv-vec2f(leaf*1.11875-.5*o.lite.x,select(-1.225,.9375,upper));
    // A tenant replaces a run of low-reflection glass together. One
    // replacement leaf can differ from its neighbours. Keep the band
    // above the meeting rail on the same order as the pane below.
    let tenant=cityFxHash(run+vec2f(11.63,8.27));
    let paneBatch=cityFxHash(run*4.+vec2f(leaf,f32(c.axis)+.326));
    let lot=smoothstep(.14,.88,.67*tenant+.33*paneBatch);
    o.shape=vec4f(place/o.lite,o.lite.y-place.y,lot);
    o.suite=vec4f(.683-.456*lot,-.0001,max(0.,dot(norm,cityFxSun.xyz)),-.043-.151*lot);
    plane=round(20.*mid[c.axis])*.05;
   }
  }
  // Coatings vary by pane, but the glazier sets a whole elevation to
  // one datum. Its shallow bow is affine in metres, so adjoining pieces
  // agree at a seam and subdividing a plate preserves its reflected ray.
  var slope=sheetRoll(plane,stockAt);
  // The two faces of a sealed glazing unit deflect slightly under
  // pressure. Tilt the reflection by the slope of a shallow parabola.
  // Each corner is evaluated in the original sash. Linear interpolation
  // gives the same slope before and after a hole subdivides that sash.
  let guestUnit=o.suite.w>0.;
  if(survey||display||guestUnit){
   let temper=select(o.shape.w,o.suite.w,guestUnit);
   let centre=select((o.shape.xy-.5)*o.lite,o.uv,guestUnit);
   let lean=vec2f(temper-.5,fract(temper*7.431)-.5);
   let curve=mix(-.0039,.0045,fract(temper*4.138+.738));
   slope+=lean*vec2f(.0031,.0023)+curve*centre*vec2f(1.,.719);
  }
  var sheet=select(vec3f(slope,1.),vec3f(1.,slope.yx),c.axis==0u);
  if(poseIndex!=0u){sheet=(basis*vec4f(sheet,0.)).xyz;}
  o.nx=sheet*face[c.axis];
  // Smoked ribbons retain their own recessed roller screens below.
  if(!plain){o.mat|=poseIndex<<16u;return o;}
  // Guest rooms use xyz for a lamp and w for a positive finish.
  // Other windows carry transmission, low-level gain, solar incidence
  // and negative normal reflectance. A shaded pane still reflects.
  if(o.suite.w==0.){
   let coated=stock==47u;let batch=o.shape.w;
   var clear=select(vec2f(.577-.226*batch,.177),vec2f(.573-.183*batch,.123),coated);
   let meridian=(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.);
   var normal=select(.04,select(.077+.018*batch,.111+.049*batch,coated),meridian);
   // Replacement double-hung sashes above King Street and the south
   // gardens. Both rails and all fragments share one opening's finish.
   if(meridian&&!coated&&c.axis==2u&&mid.y>4.15){
    let king=abs(plane+37.15)<.039&&face.z>0.;
    let garden=abs(plane-64.3375)<.039&&face.z<0.;
    if(king||garden){
     let bay=floor((mid.x+select(28.75,26.68,king))/select(2.25,2.1,king));
     let level=floor((mid.y-select(1.2,.15,king))/select(3.45,3.39,king));
     let fit=fract((.153*bay+.371*level+.221)*bay+.731*level);
     normal=.082+.172*smoothstep(.16,.92,fit);
    }
   }
   if(meridian&&lo.y<2.49&&hi.y>1.68&&hi.y<6.){
    clear=vec2f(select(.694-.168*batch,.552-.134*batch,coated),0.);
    normal=select(.122+.056*batch,.152+.052*batch,coated);
   }
   // The produce doors stand open at right angles to the display.
   // Seen from the street, the rear cabinet is behind one of these
   // leaves. Recover the eye in the door's frame, including after a cut.
   if(meridian&&!coated&&c.axis==0u&&abs(abs(plane+1.)-1.35)<.013&&
      abs(mid.z-56.2375)<.526&&mid.y<2.32){
    var eyeZ=camera.at.z;
    if(poseIndex!=0u){eyeZ=stockAt.x+dot(camera.at-o.at,basis[2].xyz);}
    let awning=1.-smoothstep(54.05,55.55,eyeZ);
    clear=mix(clear,vec2f(.182,0.),awning);
    normal=mix(normal,.369,awning);
   }
   o.suite=vec4f(clear,max(0.,dot(norm,cityFxSun.xyz)),-normal);
  }
 }
 if(formed){
  let q=c.local-airframePad;
  let body=(words.w>>8u)&8191u;
  // The thin inner return and the four edges between neighbouring
  // rows are one optical interface, even at the nose of the cabin.
  if(tag==30u||(c.axis!=2u&&!(c.axis==0u&&q.x>2.738))){
   o.at=camera.at-camera.forward;
   return o;
  }
  let n=flightNormal(hullTangent(q),body);
  let windshield=q.x>.781;
  let bottom=select(-.039,-.343+(q.x-1.22)*.056,windshield);
  let top=select(.599,.684-(q.x-1.13)*.076,windshield);
  let along=select((q.x+.976)/1.716,(q.x-.82)/1.937,windshield);
  o.nx=n*select(-1.,1.,dot(n,camera.at-c.at)>0.);
  o.mat=c.mat|512u|(18u<<10u)|32768u|(body<<16u);
  o.uv=clamp(vec2f(along,(q.y-bottom)/(top-bottom)),vec2f(0.),vec2f(1.));
  o.shape=vec4f(o.uv,1.-o.uv.y,.22);
  return o;
 }
 o.mat|=((words.w>>8u)&8191u)<<16u;
 return o;
}
// The two planar views share world coordinates with the main camera, and
// coverage.js keeps where the glass of each stood.
// Off-axis sheets and shards sample the live light field along the ray.
fn reflectedStreet(p:vec3f,n:vec3f,r:vec3f,wobble:vec2f,finish:f32)->vec3f{
 // The lighter headset path has no planar window views. Use the
 // same local radiance as loose glass so each eye reflects its own ray.
 let localGlass=rayShift[0].w< -1.5;
 let sideX=watcher[7].w;
 let sideZ=watcher[8].w;
 var mirror=vec4f(0.);var used=false;
 if(!localGlass&&abs(n.x)>.999&&abs(p.x-sideX)<.119&&abs(camera.at.x-sideX)>.104){
  let a=project(p+r*30.,westGlass_camera);
  var q=a.xy+wobble;
  if(finish< -.5&&any(abs(q-.5)>vec2f(.46))){
   // The fitted mirror covers the flat rebate. Ease back to that ray
   // only at the crop, before reading the same single street sample.
   let flat=normalize(p-camera.at)*vec3f(-30.,30.,30.);
   let home=project(p+flat,westGlass_camera).xy;
   if(all(abs(home-.5)<vec2f(.497))){
    let edge=max(abs(q.x-.5),abs(q.y-.5));
    q=mix(q,home,smoothstep(.46,.496,edge));
   }
  }
  if(all(q>vec2f(.003))&&all(q<vec2f(.997))){
   mirror=textureSampleLevel(westGlass,linearSampler,q,0.);used=true;
  }
 }else if(!localGlass&&abs(n.z)>.999&&abs(p.z-sideZ)<.119&&abs(camera.at.z-sideZ)>.104){
  let a=project(p+r*30.,southGlass_camera);
  let q=a.xy+wobble;
  if(all(q>vec2f(.003))&&all(q<vec2f(.997))){
   mirror=textureSampleLevel(southGlass,linearSampler,q,0.);used=true;
  }
 }
 if(mirror.a>=1.){return mirror.rgb;}
 // Both paths see pavement below the horizon, including at a gap in
 // the reflected street. Empty samples there used to return bright sky.
 let dark=nightfall();
 var road=vec3f(.057,.06,.066)*(1.-.91*dark);
 if(finish>1.5&&r.y<.014){
  // Long, downward rays can reach the bay. Match the sea shader's
  // deep water and grazing haze without sampling the waves or sky again.
  let bed=mix(road,vec3f(.013,.079,.143),finish-2.);
  let haze=1./(1.03142-11.345*min(0.,r.y));
  let veil=vec3f(.558,.779,1.025)+vec3f(.588,.003,-.101)*coastGold();
  road=mix(road,mix(bed,veil,haze*haze),1.-dark);
 }
 var light=mirror.rgb;var remains=1.-mirror.a;
 if(!used){
  // Light cells contain colour only where occupied. Trilinear filtering
  // already fades it into black at an empty neighbour. Attenuating that
  // signal a second time drew a sooty outline around each silhouette.
  let corner=probeCorner();let scale=1./probeSpan();
  let edgeGain=mix(1.64,1.,dark);
  let first=(p+n*.37-corner)*scale;let step=r*scale;
  for(var i=0;i<18;i++){
   // Six taps retain the first and last sample of the full ray.
   if(localGlass&&i>=6){break;}
   let u=select(f32(i),f32(i)*(17./5.),localGlass);
   let t=.894+u*(.503+.081*u);
   let st=first+t*step;
   if(st.y<=.03*scale.y){return light+remains*road;}
   if(any(st<=vec3f(0.))||any(st>=vec3f(1.))){break;}
   let hit=textureSampleLevel(lightSources,linearSampler,st,0.);
   let alpha=min(.985,hit.a*1.64);
   // Bound the correction by the existing coverage gain. An opaque
   // cell, a lamp and the full night exposure retain their old radiance.
   light+=remains*min(alpha*edgeGain,.985)*hit.rgb;
   remains*=1.-alpha;
   if(remains<.03){return light;}
  }
 }
 if(r.y<=-.055){return light+remains*road;}
 return light+remains*mix(road,cityFxAir(r),smoothstep(-.055,.014,r.y));
}
// A single air-to-glass boundary. The absorption of the stock is
// accounted for only on the transmitted path.
fn paneFresnel(nv:f32)->f32{
 const F0=0.04;
 let m=1.-nv;
 let m2=m*m;
 return F0+(1.-F0)*m2*m2*m;
}
// Incoherent parallel surfaces add R/(1-R), giving 2R/(1+R) for
// a sheet and 4R/(1+3R) for an insulated pair. Infer the equivalent
// stack from the installed normal return. At F0=.04 the odds are 1:24.
// Use the same one reflected direction throughout, including grazing
// views. Keep the night exposure calibrated for the room lights.
fn installedReturn(face:f32,normal:f32,evening:f32)->f32{
 let full=24.*normal*face;
 let glass=full/(full+(1.-normal)*(1.-face));
 return mix(glass,face,evening);
}
// Resolve the solar disk on the same ray as the skyline. The broader
// skirt is light scattered by the surface film, not a second image.
fn paneGlint(sun:f32,smudge:f32)->f32{
 let skirt=max(0.,1.-(1.-sun)*400.);
 return 56.*smoothstep(.99991,.999987,sun)+skirt*skirt*(1.4+2.6*smudge);
}
// Two reverse-painted shop marks. The master dimensions are in metres.
// Rounded bowls, separate crossbars and the dark keyline are evaluated
// only over the small marked part of the original sheet.
fn counterMark(p:vec2f,local:bool)->f32{
 let unit=select(.211,.18,local);
 let span=select(6.,5.,local);
 let x=p.x/unit;
 let k=floor(x/.94+.5*span);
 let u=x-.94*(k+.5-.5*span);
 let y=p.y/unit+select(.041,.026,local)*x*x-.13;
 // C O F E L A
 let code=select(select(select(2,3,k>3.),1,k==1.),0,k==0.);
 var g=code;
 if(local){g=select(select(select(4,1,k==1.),0,k==2.),5,k==3.);}
 var d=1.;
 if(k>=0.&&k<span){
  if(g<2){
   d=abs(length(vec2f(1.36*u,y))-.436)-.087;
   if(g==0){d=max(d,min(u-.086,.218-abs(y)));}
  }else if(g==5){
   let leg=max(abs(abs(u)-(.187-.321*y))-.079,abs(y)-.516);
   d=min(leg,max(abs(u)-.223,abs(y+.13)-.072));
  }else{
   let stem=max(abs(u+.239)-.082,abs(y)-.51);
   let bar=abs(y)-.434;
   var end=abs(bar)-.076;
   if(g==2){end=abs(y-.434)-.076;}
   if(g==4){end=abs(y+.434)-.076;}
   d=min(stem,max(abs(u)-.323,end));
   if(g!=4){d=min(d,max(abs(u+.035)-.269,abs(y-.015)-.071));}
  }
 }
 // Twin hairlines with a lozenge break, below the bowed baseline.
 let z=abs(x);
 let base=abs(p.y/unit+.86);
 let rule=max(max(z-.424*span,.31-z),abs(base-.064)-.031);
 d=min(d,min(rule,.48*z+base-.104));
 if(local){
  // Leaf and two lobes of an apple, with an inset unpainted centre.
  let apple=vec2f(x,p.y/unit-1.27);
  let bowl=length(vec2f(abs(apple.x)-.152,apple.y))-.326;
  let leaf=apple-vec2f(.185,.464);
  let blade=length(vec2f(leaf.x+.52*leaf.y,2.8*leaf.y-1.4*leaf.x))-.235;
  d=min(d,min(abs(bowl)-.067,blade));
 }
 return d*unit;
}
// Composite against the actual room, including its lamps and live fires.
// Powder from a blast obscures both paths. Preserve premultiplied alpha.
fn paneExposure(p:vec3f,n:vec3f,r:vec3f,light:vec3f,reflection:vec3f,trans:f32,
                coat:f32,sh:f32,evening:f32)->vec4f{
 var rgb=light+firelight(p,n)*.06;
 rgb+=burstLight(p,n,r,vec3f(.019),reflection,.141,.0);
 let opacity=mix(1.-trans,.95,coat);
 rgb=mix(rgb,vec3f(.318,.287,.251)*(.37+.89*sh)*(1.-.81*evening),coat);
 return vec4f(aerial(rgb/max(.01,opacity),p)*opacity,opacity);
}
// Miami's solar-control glazing has a neutral outer reflection and a
// coloured inner return. Both see the same live street. The front face
// takes over at grazing angles and the real room takes over after dusk.
fn oceanLite(c:VertexOutput,street:vec3f,n:vec3f,nv:f32,r:vec3f,px:f32,eye:vec3f,
             sun:f32,sh:f32,coat:f32)->vec4f{
 let gauge=-c.suite.y;
 let frameless=gauge>.03;
 let bath=gauge>.1;
 // The angular response of this stack depends only on the view and
 // the installed film's odds. Its normal-incidence ratio is constant
 // over the sheet, so the vertex already evaluated 24 R / (1 - R).
 let coated=c.suite.w<= -4.;
 let evening=nightfall();
 let daylight=(1.-evening)*sunlightPower();
 let batch=c.shape.w;
 let face=paneFresnel(nv);
 let full=-c.suite.w*face;
 let stack=mix(full/(full+(1.-face)),face,evening);
 if(c.lite.y<0.){
  // A long path through the exposed edge absorbs red first. The cut
  // remains translucent, with no painted-on sash or new room behind it.
  let trans=(1.-stack)*mix(c.suite.x,.908,evening);
  let edge=(1.-c.suite.x)*(1.-stack)*(.063+.116*c.suite.z)*daylight;
  var rgb=street*stack+vec3f(.076,.733,.649)*edge;
  if(sun>.9975){rgb+=vec3f(1.,.838,.623)*(paneGlint(sun,batch)*face*sh*daylight);}
  return paneExposure(c.at,n,r,rgb,vec3f(stack),trans,coat,sh,evening)*c.shape.z;
 }
 let curtain=c.shape.z>1.5;
 let film=select(vec3f(.161,.874,1.),vec3f(.082,1.043,.986),curtain);
 let spectrum=select(vec3f(.54,.886,.98),film,coated);
 let reflection=vec3f(face)+(stack-face)*select(spectrum,vec3f(.88,.982,1.),frameless);
 var through=-eye;var front=n;
 let frameId=c.mat>>16u;
 if(frameId!=0u){
  let basis=cityFxFrames[frameId];
  through=(vec4f(through,0.)*basis).xyz;
  front=(vec4f(n,0.)*basis).xyz;
 }
 let side=abs(front.x)>.5;
 let sole=gauge>.2;
 let sight=vec2f(select(through.x,through.z,side),select(through.y,through.z,sole));
 // Snell's law in the sheet. Project the true back edge with n=1.52
 // instead of displacing a screen-space copy of the world behind it.
 let path=gauge*inverseSqrt(1.3104+nv*nv);
 let dim=c.lite;
 let place=dim*vec2f(select(c.shape.x,fract(c.shape.x),bath),c.shape.y);
 let rim=min(place,dim-place);
 let back=place+sight*path;
 let farRim=min(back,dim-back);
 let gap=min(farRim.x,farRim.y);
 let depth=min(rim.x,rim.y);
 let w=max(.0016,px*.56);
 var open=c.suite.x;
 var aperture=1.;
 var scatter=vec3f(0.);
 if(curtain){
  // The continuous clamped curtain wall has a thin metal cap and gasket,
  // no deep painted reveal or timber sill behind its full-height lights.
  let gasket=smoothstep(.002-w,.023+w,depth);
  aperture=(.28+.72*smoothstep(-.014-w,.024+w,gap))*(.155+.845*gasket);
  open*=.18+.82*gasket;
 }else if(frameless){
  // The optical path becomes much longer through a polished edge. A
  // transparent green joint follows the rear silhouette as you move.
  let edge=1.-smoothstep(.002-w,.012+w,min(depth,gap));
  let joint=1.-smoothstep(.001-w,.009+w,depth);
  let glimmer=(.067+.109*c.suite.z)*daylight+.012;
  scatter=vec3f(.092,.58,.57)*(edge*.43+joint)*glimmer;
  open*=1.-.31*edge-.185*joint;
  if(sole){
   // Faint jade in the thick interlayer. Water and its moving underside
   // stay behind this sheet and leave the tank when the basin is cut.
   let absorb=.047+.068*(1.-nv);
   scatter+=vec3f(.018,.444,.379)*(absorb*daylight);
   open*=1.-absorb;
  }
 }else{
  // The recessed sash clips the reflected sky. Past the rear surface
  // the sight line resumes its air angle into the linen and oak reveal.
  let air=sight/max(.14,nv);
  let reach=back+air*.052;
  let inset=min(reach,dim-reach);
  let shadow=min(inset.x,inset.y);
  let seal=smoothstep(.002-w,.023+w,depth);
  aperture=(.124+.876*smoothstep(-.025-w,.037+w,shadow))*(.155+.845*seal);
  let inner=back+air*.123;
  let head=dim.y-inner.y;
  let reveal=min(min(inner.x,dim.x-inner.x),head);
  let recess=smoothstep(-.04-w,.155+w,reveal);
  open*=(.18+.82*seal)*(.66+.34*recess);
  let sill=clamp(1.-2.77*inner.y,0.,1.);
  let bounce=(.003+.021*sill*sill)*daylight*c.suite.z*aperture;
  scatter=vec3f(1.,.646,.337)*bounce;
 }
 let trans=(1.-stack)*open;
 let reflected=reflection*aperture;
 var rgb=street*reflected+scatter*trans;
 // Filter the solar image against the footprint. Resolve the bright
 // polished arris only at the edge, without a second environment ray.
 if(sun>.9975){
  let blur=smoothstep(.009,.076,px);
  let glint=paneGlint(sun,batch)*face*(1.-.66*blur)+.162*blur*smoothstep(.998,.99991,sun);
  rgb+=vec3f(1.,.838,.623)*(glint*daylight*sh*aperture);
 }
 if(rim.x<.019+w&&daylight>.002&&px<.112){
  let hand=select(1.,-1.,place.x>.5*dim.x);
  var across=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),side);
  if(frameId!=0u){across=cityFxFrames[frameId][select(0u,2u,side)].xyz;}
  let bevel=normalize(n+hand*across*(.326+.069*batch));
  let spec=dot(eye,reflect(-cityFxSun.xyz,bevel));
  if(spec>.989){
   let lip=smoothstep(.002-w,.002+w,rim.x)-smoothstep(.014-w,.014+w,rim.x);
   let lobe=max(0.,1.-(1.-spec)*92.);
   let core=lobe*lobe*lobe*lobe;
   var light=sh;
   if(sun<=.9975&&coat<=0.){light=sunlit(c.at,n);}
   rgb+=vec3f(1.,.862,.648)*(.23*lobe*lobe+3.61*core*core)*(lip*light*daylight);
  }
 }
 let exposed=paneExposure(c.at,n,r,rgb,reflected,trans,coat,sh,evening);
 if(sole){return exposed*c.shape.z;}
 return exposed;
}
// Reflections from a recessed plate lose the sky as their path crosses
// the sash. The aperture remains transmissive. Lamps and curtains are
// actual room geometry, so a broken sill opens directly into the room.
fn shopLite(c:VertexOutput,sceneLight:vec3f,n:vec3f,nv:f32,r:vec3f,px:f32,eye:vec3f,
            sun:f32,sh:f32,dirt:f32,smudge:f32,coat:f32)->vec4f{
 let dim=c.lite;let place=dim*c.shape.xy;
 let rim=min(place,dim-place);
 let depth=min(rim.x,rim.y);
 let batch=c.shape.w;
 // The aperture travels with the glass. Sun and reflected directions
 // arrive in world space, while the inset, frame and fabric are local.
 var through=-eye;var front=n;var source=cityFxSun.xyz;
 let frameId=c.mat>>16u;
 if(frameId!=0u){
  let basis=cityFxFrames[frameId];
  through=(vec4f(through,0.)*basis).xyz;
  front=(vec4f(n,0.)*basis).xyz;
  source=(vec4f(cityFxSun.xyz,0.)*basis).xyz;
 }
 // A tilted reflection must not move a blind behind the glass. Use the
 // geometric face for parallax and the optical normal for Fresnel.
 let side=abs(front.x)>.5;
 let sight=vec2f(select(through.x,through.z,side),through.y);
 let cosine=abs(select(through.z,through.x,side));
 let stepOut=sight/max(.14,cosine);
 let sunPlane=vec2f(select(source.x,source.z,side),source.y);
 let reach=place+stepOut*.074;
 let inset=min(reach,dim-reach);
 var gap=min(inset.x,inset.y);
 let guest=c.suite.w>0.;
 let office=c.suite.y<0.;
 var cover=1.;
 if(guest||office){
  // Clip the reflected ray at the actual outer stone return as well
  // as the shallow metal sash. The return is deeper on the avenue.
  let halfBay=select(vec2f(1.7125,1.2875),vec2f(1.5625,1.23),guest);
  let recess=select(.1275,select(.3125,.35,side),guest);
  let lip=halfBay-abs(c.uv+stepOut*recess);
  gap=min(gap,min(lip.x,lip.y));
  let reveal=min(halfBay.x-abs(c.uv.x),.71*(halfBay.y-c.uv.y));
  cover=.49+.51*smoothstep(.028,recess+.052,reveal);
 }
 // Attenuate over a full pixel at distance. Keep the bevel and
 // narrow meniscus visible only while they are optically resolved.
 let w=clamp(px*.61,.0016,.053);
 let aperture=mix(.077,1.,smoothstep(-.018-w,.021+w,gap));
 let seal=mix(.063,1.,smoothstep(.011-w,.042+w,depth));
 let fall=1.-smoothstep(.003-w,.009+w,depth);
 let wet=fall*.54+(1.-smoothstep(.011,.127,depth))*.109;
 let evening=nightfall();
 let daylight=(1.-evening)*sunlightPower();
 let shade=cover*(.58+.42*smoothstep(.001,.177+w,c.shape.z));
 let surface=paneFresnel(nv);
 let retrofit=.83*c.suite.w+.17*batch;
 let normal=select(-c.suite.w,.077+.063*smoothstep(.27,.87,retrofit),guest);
 let fresnel=installedReturn(surface,normal,evening);
 // The two market blanks are 1.85 and 2.05 m high. The deli's
 // signed panes are shorter. A released shard keeps only its coating.
 let market=(c.mat&24576u)==24576u&&dim.y>1.8;
 var fly=0.;var obscured=0.;
 if(market&&frameId==0u&&evening<.75&&!zombieNight()){
  fly=produceCover(c.at,(c.mat&4096u)!=0u)*clamp(1.5-2.*evening,0.,1.);
  // A reflection looking up runs into the lining before the sky.
  // Reflections of the opposite pavement remain visible below it.
  obscured=fly*smoothstep(-.09,.24,r.y*1.49-(3.04-c.at.y)*max(.08,dot(n,r)));
 }
 let reflectance=fresnel*aperture*seal*(1.-.47*obscured);
 var tint=0.;var lining=vec3f(0.);
 if(!guest){
  let coated=(c.mat&255u)==47u;
  let low=1.-smoothstep(3.16,4.53,c.at.y);
  let open=c.suite.x+c.suite.y*low-(.254+.049*batch)*fly;
  let nightOpen=select(.915,.789,coated);
  tint=mix(open,nightOpen,evening)*shade;
  // Project 120 mm into the reveal, then back out past the 74 mm
  // sash. Daylight warms the sill and falls off into the room.
  let liningAt=place+stepOut*.12;
  let facing=c.suite.z;
  let sunAt=liningAt+sunPlane*(select(.194,.2475,office)/max(.08,facing));
  let margin=min(sunAt,dim-sunAt);
  let sunlitArea=smoothstep(-.06-w,.08+w,min(margin.x,margin.y));
  let sill=clamp(1.-1.8*liningAt.y,0.,1.);
  let bounce=daylight*facing*sunlitArea*(.007+.009*batch+.036*sill*sill);
  lining=vec3f(1.,.684,.387)*bounce;
 }else{
  // This pixel's first opaque surface is already in the city depth
  // image. Convert axial range to setback perpendicular to the pane.
  // The exposed faces of the real blades and tapes sit 100–150 mm
  // back. Woven valances and drapes begin at 187.5 mm. Gaps between
  // slats and cuts in the assembly expose whatever lies behind.
  let pixel=vec2i(project(c.at,mainCamera).xy*eyePixels());
  let axial=keptRange(pixel)-dot(c.at-camera.at,camera.forward);
  let path=clamp(axial/max(.04,dot(-eye,camera.forward)),0.,12.);
  let behind=cosine*path;
  let blind=1.-smoothstep(.032,.044,abs(behind-.125));
  let pleats=1.-smoothstep(.066,.079,abs(behind-.25));
  let cloth=blind+pleats;
  // Reproject the real cloth, desk or ceiling through the opening
  // towards daylight. Shadows follow the surface when the viewer
  // moves. Beyond the back of the room a breach admits daylight.
  let room=smoothstep(.31,1.16,behind)*(1.-smoothstep(4.04,4.74,behind));
  let facing=max(0.,dot(front,source));
  let litAt=c.uv+sight*path+sunPlane*((behind+select(.3125,.35,side))/max(.04,facing));
  let sunGap=vec2f(1.5625,1.23)-abs(litAt);
  let clearSun=facing*smoothstep(-.054-w,.052+w,min(sunGap.x,sunGap.y));
  let clearRoom=.648-.193*retrofit;
  let diffuse=mix(.613,.447,blind)*(.644+.363*c.suite.w);
  let opening=mix(clearRoom*(1.-.53*room),diffuse,cloth)*(1.-.406*max(room,cloth)*(1.-clearSun));
  tint=mix(opening,.919-.089*retrofit,evening)*shade;
  lining=vec3f(1.,.708,.405)*daylight*clearSun*(.196*blind+.115*pleats+.043*room);
  if(c.suite.y>0.){
   // Scatter through the real cloth, and return a much weaker pool
   // from the wall behind it. The lamp stays in the room as the
   // viewer moves and a different surface comes into view.
   let delta=c.at-eye*path-c.suite.xyz;
   let d2=dot(delta,delta);
   // A directly visible silk shade remains bright through clear glass.
   tint=mix(tint,.91*shade,(1.-cloth)*(1.-smoothstep(.051,.151,d2)));
   let pool=(1.-smoothstep(4.,11.,d2))/(1.+1.94*d2);
   let light=mix(.164,.451,evening)*pool;
   lining+=vec3f(1.,.547,.226)*light*(.94*pleats+.143*blind+room*.31);
  }
 }
 var trans=(1.-fresnel)*max(0.,tint-dirt-wet)*seal;
 let wear=(.34+.66*smudge)*wet*(1.-evening);
 var rgb=sceneLight*reflectance+lining*trans;
 if((c.mat&16384u)!=0u){
  // A faint blue-green return from the coated side, strongest at the
  // iron-rich cut edge. Keep the existing clear response after dusk.
  let film=(1.-evening)*(1.-fresnel)*(.055+.183*(1.-smoothstep(.01,.064+w,depth)));
  rgb+=sceneLight*reflectance*vec3f(-1.,.143,.57)*film;
  // The lettering is on the plate. Merchandise sits farther back
  // under the awning. Some light lost on that longer path returns
  // from the street instead, using the reflection already in hand.
  let inkLight=trans;
  if((c.mat&8192u)!=0u){
   let loss=(1.-evening)*(.498+.174*batch+.129*(1.-cosine));
   let screened=trans*loss*select(1.,fly,market);
   rgb+=(sceneLight*(.74*aperture*(1.-.57*obscured))-lining)*screened;
   trans-=screened;
  }
  let mark=(c.mat>>10u)&3u;
  if(mark!=0u&&px<.119){
   let local=mark==2u;
   let p=vec2f((place.x-.5*dim.x)*select(1.,-1.,local),
               place.y-select(1.119,.658,local));
   if(abs(p.x)<.69&&abs(p.y)<.4){
    let d=counterMark(p,local);
    let aa=max(.0022,px*.56);
    let ink=1.-smoothstep(-aa,aa,d);
    let key=(1.-smoothstep(.008-aa,.008+aa,d))*(1.-smoothstep(.062,.119,px));
    let enamel=select(vec3f(.918,.548,.19),vec3f(.874,.828,.661),local);
    let pigment=mix(vec3f(.036,.019,.012),enamel,ink);
    let light=(.384+.314*daylight+.143*c.suite.z*daylight)*(1.-.77*evening);
    // The paint is on the inner face. It only occludes the transmitted
    // path. Street reflections slide over both ink and clear glass.
    rgb+=pigment*light*(inkLight*key);
    trans*=1.-key;
   }
  }
 }
 rgb+=vec3f(.034,.048,.049)*dirt+vec3f(.093,.073,.054)*wear;
 // The live sky already contains the solar disk. Keep this narrow
 // highlight on the exposed surface instead of stacking it again.
 let glint=paneGlint(sun,smudge)*daylight*sh*surface*aperture*seal;
 rgb+=glint*vec3f(1.,.838,.623);
 // An exposed chamfer catches a narrow image of the sun even
 // when the face of the plate is reflecting a shaded street.
 let hand=select(1.,-1.,c.shape.x>.5);
 let across=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(n.x)>.5);
 let bevel=normalize(n+hand*across*(.326+.069*batch));
 let spec=max(0.,dot(eye,reflect(-cityFxSun.xyz,bevel)));
 if(rim.x<.023+w&&spec>.977&&evening<.98){
  let lip=smoothstep(.005-w,.005+w,rim.x)-smoothstep(.019-w,.019+w,rim.x);
  let beam=pow(spec,692.)*3.61+pow(spec,248.)*.223;
  let light=sunlit(c.at+n*.064,n)*daylight;
  rgb+=beam*lip*light*vec3f(1.,.682,.329);
 }
 return paneExposure(c.at,n,r,rgb,vec3f(reflectance),trans,coat,sh,evening);
}
fn markTravel(c:VertexOutput)->vec4f{return ownedPixel(c.at,c.mat>>16u);}
// The twin pivot arms share the glass's local coordinates, so neither
// the rubber nor the cleared arcs float across a broken windscreen.
fn wiperPair(uv:vec2f,px:f32,live:f32)->vec3f{
 let p=vec2f(uv.x*1.55,uv.y*.83);
 let wet=downpour()*live;
 var angle=.128;
 if(wet>.014){
  let cycle=.5-.5*cos(5.473*stormTime());
  angle+=1.319*cycle*smoothstep(.08,.37,wet);
 }
 let blade=vec2f(cos(angle),sin(angle));
 let aa=max(.00043,px*.656);
 var result=vec3f(0.);
 for(var j=0;j<2;j++){
  let rel=p-vec2f(.044+.711*f32(j),.018);
  let l=dot(rel,blade);let d=dot(rel,vec2f(-blade.y,blade.x));
  let rubber=max(abs(l-.451)-.274,abs(d-.012)-.0077);
  let arm=max(abs(l-.226)-.223,abs(d+.009-.041*l)-.0061);
  let hub=length(vec2f(l-.439,d-.007))-.015;
  let silhouette=min(rubber,min(arm,hub));
  let edge=abs(d-.0168)+max(.0,abs(l-.451)-.269);
  let coverage=1.-smoothstep(-aa,aa,silhouette);
  let lip=1.-smoothstep(.0006,.0024+aa,edge);
  let radius=length(rel);
  let track=smoothstep(.17,.18,radius)*(1.-smoothstep(.715,.731,radius));
  let inside=smoothstep(.028,.046,rel.x)*smoothstep(.109,.142,rel.y/max(.01,radius));
  result=max(result,vec3f(coverage,lip,track*inside*smoothstep(.046,.416,wet)));
 }
 return result;
}
// The silver survey is centred over one car. Another car can see the
// same facade from well outside its radius. Find the actual crossing
// on the live skyline and project that point into the survey. Reject
// samples hidden behind a different building from the survey's eye.
fn saloonStreet(p:vec3f,n:vec3f,r:vec3f,passenger:bool)->vec3f{
 // Low rays use the same survey, with the same radius and confidence.
 // When range < 12 the response is either absent or exactly one.
 if(!passenger||r.y<.015){return localReflection(p,n,r,select(.063,.053,passenger));}
 let probe=cityFxPaint[192];
 let delta=p-probe.xyz;
 let range=dot(delta,delta);
 let mask=u32(probe.w);
 if(range<12.&&mask!=0u){
  let view=silverTrace(p,r,.053);
  if(view.a>.99){return view.rgb;}
 }
 let wall=skylineRay(p,n,r);
 if(wall.a<=0.){return cityFxAir(r);}
 let fallback=wall.rgb*(1.-.922*nightfall());
 if(mask==0u||range>625.){return fallback;}
 let reach=wall.a/max(.16,length(r.xz));
 let towardWall=delta+n*.54+r*reach;
 let d=length(towardWall);
 if(d<2.78){return fallback;}
 let view=silverLookup(towardWall,mask);
 if(view.a<2.3){return fallback;}
 let miss=abs(view.a-d);
 let trust=(1.-smoothstep(.41,1.57+.026*d,miss))*(1.-smoothstep(361.,625.,range));
 if(trust<=0.){return fallback;}
 // The skyline locates the block to within a fraction of a metre.
 // Use the measured facade plane to remove those steps as the eye
 // pans across the glass. A hole or an occluder can veto the refinement.
 let axis=select(0u,2u,abs(r.z)>abs(r.x));
 if(abs(r[axis])>.18){
  let crossing=(towardWall[axis]*(view.a/d)-delta[axis])/r[axis];
  if(crossing>0.&&abs(crossing-reach)<3.5){
   let path=delta+r*crossing;
   let dist=length(path);
   if(dist>2.78){
    let next=silverLookup(path,mask);
    let valid=1.-smoothstep(.26,1.75,abs(next.a-dist));
    return mix(fallback,mix(view.rgb,next.rgb,valid),trust);
   }
  }
 }
 return mix(fallback,view.rgb,trust);
}
// A registration slip beside a smaller foil inspection seal. The
// coordinates run over the whole curved screen, even on broken rows.
// Print sits behind the glass, its reflections and the rubber blades.
fn cabPermits(uv:vec2f,px:f32,inside:bool)->vec4f{
 let q=vec2f(uv.x-.161,(uv.y-.223)*.538);
 let other=q.x>.004;
 let h=select(vec2f(.035,.022),vec2f(.028,.019),other);
 let local=q-select(vec2f(-.035,.001),vec2f(.036,.0),other);
 let p=local+local.yx*select(vec2f(.036,-.036),vec2f(-.027,.027),other);
 let d=abs(p)-h;
 let edge=max(d.x,d.y);
 let aa=max(.00028,px*.496);
 let cover=(1.-smoothstep(-aa,aa,edge))*(1.-smoothstep(.009,.023,px));
 let trim=smoothstep(-.0034-aa,-.0034+aa,edge);
 let stock=select(vec3f(.637,.752,.673),vec3f(.752,.687,.423),other);
 let border=select(vec3f(.013,.104,.137),vec3f(.28,.073,.032),other);
 let band=smoothstep(.007-aa,.007+aa,p.y);
 let mark=1.-smoothstep(.006-aa,.006+aa,length(p-vec2f(-.014,-.005)));
 let line=max(abs(p.y+.005)-.005,abs(p.x-.009)-.011);
 let bars=.58+.42*(1.-smoothstep(.001,.0027,px))*cos((p.x-.009)*1752.);
 let dark=max(trim,max(mark,max(.77*band,bars*(1.-smoothstep(-aa,aa,line)))));
 let paper=select(mix(stock,border,dark),vec3f(.146,.139,.126),inside);
 return vec4f(paper*(.494-.449*nightfall())*cover,cover);
}
// Laminated vehicle glass retains the returns from both interfaces.
fn sheetReturn(nv:f32,amount:f32)->f32{
 let eta=1.52;
 let thru=sqrt(1.-(1.-nv*nv)/(eta*eta));
 let s=(nv-eta*thru)/(nv+eta*thru);
 let p=(eta*nv-thru)/(eta*nv+thru);
 let f=.5*(s*s+p*p);
 // Sum the two interfaces separately for each polarization before
 // weighting them. The same return sets opacity and reflected colour.
 let plain=(2.*f)/(1.+f);
 // Fold the inner reflection through the laminate. It mixes the
 // two polarizations, especially near Brewster's angle. Retain the
 // bright curve of the skyline on top of the transmitted interior.
 let filtered=.57*s*s/(1.+s*s)+1.43*p*p/(1.+p*p);
 return mix(plain,filtered,amount);
}
fn fragment(c:VertexOutput)->vec4f{
 let v=normalize(camera.at-c.at);
 let passenger=c.lite.x<0.;
 let formedGlass=c.lite.x< -1.5;
 let inside=passenger&&dot(c.nx,v)<0.;
 let n=normalize(c.nx)*select(1.,-1.,inside);
 let autoGlass=(c.mat&512u)!=0u;
 let grad=fwidth(c.uv);let px=max(grad.x,grad.y);
 let panel=c.shape.w;
 // The vertex normal already carries the crown of architectural
 // sheets. Keep the larger ripples for loose, pressed or sloped stock.
 var optical=n;
 var ripple=vec3f(0.);
 if(!passenger&&c.lite.x==0.&&(autoGlass||(c.mat>>16u)!=0u||abs(n.y)>.008)){
  ripple=vec3f(cloudN(c.uv*.986),cloudN(c.uv*1.21+5.),cloudN(c.uv*1.73+12.))-.5;
  let u=c.shape.xy*2.-1.;
  let curve=u*(vec2f(1.)-u.yx*u.yx)*(.009+.026*panel);
  let horizontal=cross(n,vec3f(0.,1.,0.));
  let bend=horizontal*curve.x+cross(horizontal,n)*curve.y;
  optical=normalize(n+ripple*.009+bend);
 }
 if(!autoGlass&&(c.mat&16384u)!=0u&&wetFilm()>.004&&px<.027){
  // Under a canopy only sparse beads reach the lower glass. Trace the
  // same street ray through their curved faces. The tracks are attached
  // to the stock, fade below a pixel and require no new texture sample.
  let col=floor(c.uv.x*23.);
  let seed=cityFxHash(vec2f(col,17.81));
  let uv=c.uv*vec2f(23.,7.5)+vec2f(0.,stormTime()*(.31+1.4*seed*seed));
  let bead=cityFxHash(floor(uv));
  let q=fract(uv)-vec2f(.24+.52*bead,.5);
  let t=vec2f(q.x,q.y*select(2.5,1.12,q.y>0.));
  let width=.062+.141*seed;
  let dome=1.-smoothstep(.28*width,width,length(t));
  let wash=wetFilm()*(.13+.87*downpour())*smoothstep(.014,.5,c.shape.z);
  let slope=wash*dome*(1.-smoothstep(.008,.027,px))*smoothstep(.31,.67,bead);
  var bend=select(vec3f(t,0.),vec3f(0.,t.yx),(c.mat&4096u)!=0u);
  let id=c.mat>>16u;
  if(id!=0u){bend=(cityFxFrames[id]*vec4f(bend,0.)).xyz;}
  optical=normalize(n+bend*slope);
 }
 let reflected=reflect(-v,optical);
 let nv=clamp(dot(select(optical,n,autoGlass),v),0.,1.);
 let canopy=(c.mat&32768u)!=0u;
 let tint=(c.mat&255u)==47u;
 let smoked=(c.mat&256u)!=0u;
 // Use coordinates on the actual sheet so a mark cannot swim over
 // released glass. Where the room is the origin, offset the pattern
 // by its finish so adjacent bays do not repeat the same stain.
 let coastal=c.suite.y< -.01;
 var smudge=panel;
 if(!coastal){
  let lot=select(select(0.,panel,c.suite.y<0.),c.suite.w,c.suite.w>0.);
  let grainUV=c.uv+vec2f(19.,31.)*lot;
  smudge=cloudN(grainUV*vec2f(7.92,.456));
 }
 let dirt=.017+.031*smudge+.009*panel;
 let sun=select(clamp(dot(cityFxSun.xyz,reflected),0.,1.),0.,inside);
 let powder=powderAt(c.at);
 var streetImage=vec3f(0.);
 if(autoGlass){
  // Laminated sides carry a second broad reflection at the inner
  // interface. Keep it inside the aperture and follow the actual sky.
  let sheet=(c.mat>>10u)&31u;
  let side=sheet==18u;
  let upper=smoothstep(.13,.957,c.uv.y);
  // The street survey already includes the sky. Clear car glass has
  // no second diffuse sky in daylight. Retain the night scatter.
  var sky=vec3f(0.);
  if(!inside&&(!formedGlass||nightfall()>0.)){sky=skyWash(reflected);}
  let horizon=smoothstep(.051,.38,reflected.y);
  if(inside){
   streetImage=vec3f(.035,.038,.044)*(1.-.86*nightfall());
  }else{
   let street=saloonStreet(c.at,n,reflected,passenger);
   if(passenger){
   // The outside survey is already in scene light. Keep its colour
   // and compress only the bright return over the dark cabin. A
   // shallow view retains more sky, including the real cloud contours.
   let value=dot(street,vec3f(.2126,.7152,.0722));
   let day=1.-nightfall();
   let haze=select(.032+.087*horizon,0.,formedGlass);
   let veil=mix(.164+.362*horizon,haze,day)*(.55+.45*upper);
   let daylight=select(1.28+1.086*smoothstep(.092,.918,value),1.,formedGlass);
   let radiance=street*mix(1.54,daylight,day)+sky*veil;
   let soft=.187*dot(radiance,vec3f(.2126,.7152,.0722));
   // The open sky above the roofline can be several stops brighter
   // than the windows below. Let it roll across the same curved glass
   // without lifting the building or adding a second image.
   let topLight=smoothstep(.836,.975,reflected.y);
   let rolloff=(.463+.248*nv)*(1.-.782*topLight);
   let shoulder=select(.083*max(0.,value-1.84),rolloff*max(0.,value-.107),formedGlass);
   streetImage=radiance/(1.+mix(soft,shoulder,day));
   }else{
    let hemi=(.051+.164*horizon)*(.616+.38*upper);
    streetImage=street+sky*hemi*(1.-.862*nightfall())*select(.61,1.,side);
   }
  }
  // A laminated windshield has a narrow ceramic frit and a shaded
  // upper strip. The back light also carries the heater traces.
  let shade=smoothstep(.759,.98,c.uv.y)*select(.361,.18,side);
  let edge=min(c.uv.y,1.-c.uv.y);
  let film=smoothstep(.013,.052,edge);
  streetImage*=mix(.164,1.,film)*(1.-shade*select(1.,.32,passenger));
  if(sheet==16u){
   let trace=1.-smoothstep(.004,.027,abs(fract(c.uv.y*13.1)-.5));
   streetImage=mix(streetImage,vec3f(.213,.108,.04),.337*trace*(1.-nightfall()));
  }
 }
 else{
  streetImage=reflectedStreet(c.at,n,reflected,ripple.xy*vec2f(.004,.006),select(0.,c.shape.z,coastal));
 }
 if(lightningFlash()>0.){streetImage+=stormMirror(reflected)*(.66+.24*ripple.y);}
 // When the glass is clean, only the specular lobe needs a shadow.
 var sh=0.;
 if(powder>0.||sun>select(.9975,.894,autoGlass)){sh=sunlit(c.at,n);}
 if(c.lite.x>0.){
  let coat=powder*clamp(.57+.29*smudge+.13*ripple.x,0.,1.);
  if(coastal){return oceanLite(c,streetImage,n,nv,reflected,px,v,sun,sh,coat);}
  return shopLite(c,streetImage,n,nv,reflected,px,v,sun,sh,dirt,smudge,coat);
 }
 // Smoked strips are absorptive, inset shadows shade the reflected
 // hemisphere. A shallow view still picks up the sky at grazing angles.
 let lip=.455*max(0.,reflected.y)/max(.13,nv);
 let ledge=select(1.,.18+.82*smoothstep(lip-.099,lip+.16,c.shape.z),smoked);
 // Coating variation affects transmission behind the outer interface.
 let batch=cityFxHash(vec2f(panel*41.9,71.1));
 let worn=smoothstep(.61,.96,panel)*(.39+.61*batch);
 var transmission=clamp((.072+.065*batch+.24*worn)*(.66+.46*nv)-dirt,.02,.31);
 // Perforated sun screens in the radio studios, one pull per suite.
 // Work from the slab datum so cutting a pane cannot stretch the shade
 // across its smaller opening. Loose glass keeps only its own coating.
 var screenLight=vec3f(0.);
 if(cityFxPaint[196].x!=102.&&tint&&smoked&&(c.mat>>16u)==0u&&c.at.x> -2.78&&c.at.x<29.28&&c.at.z< -90.8&&c.at.z> -115.31&&c.at.y>5.3&&c.at.y<55.4){
  let group=studioGroup(c.at);let bank=lightBank(group);
  let floorKey=f32(group.y);
  let suite=cityFxHash(vec2f(f32(group.x+4u*group.z)+.613,7.43+floorKey));
  let night=nightfall();
  let view=smoothstep(.035,.32,nv);
  let open=clamp(.216+.246*suite+.083*batch+.163*night+.085*bank.a-.13*dirt,.19,.76);
  // Project back to the cassette, 44 mm inside the glazing. At
  // street distances only the fabric density and bottom rail survive.
  let outward=select(-1.,1.,dot(c.at.xz-vec2f(13.25,-103.15),n.xz)>0.);
  let y=c.at.y-5.3-floorKey*4.175-.044*outward*v.y/max(.22,nv);
  let aa=clamp(.52*grad.y,.0008,.33);
  let drop=smoothstep(.37,.81,.747*suite+.253*batch);
  let hem=y-(3.07-drop*1.975);
  let cover=smoothstep(-aa,aa,hem);
  let rail=min(1.,.016/aa)*(1.-smoothstep(abs(.016-aa),.016+aa,abs(hem-.016)));
  let slat=1.-smoothstep(.22,.39,abs(fract(y*19.7)-.5));
  let weave=mix(.64,slat,1.-smoothstep(.006,.023,aa));
  let screen=cover*(.572+.162*weave+.18*rail)*view*(1.-abs(n.y));
  let sunward=max(0.,dot(n*outward,cityFxSun.xyz))*sunlightPower();
  let room=mix(vec3f(.071,.08,.094),vec3f(.126,.105,.079),batch);
  let cloth=(room+vec3f(.318,.217,.117)*sunward)*(1.-night)+bank.rgb*(.046+.176*night);
  screenLight=cloth*(open*screen*(1.-.78*rail));
  transmission=mix(transmission,open,view)-open*screen;
 }
 // Glass clears toward the normal. Keep the bright rim at grazing
 // angles without laying a solid reflection across a driver's face.
 let sideWindow=((c.mat>>10u)&31u)==18u;
 var spec=paneFresnel(nv);
 var optic=vec3f(ledge);
 var glint=paneGlint(sun,smudge)*spec*ledge;
 if(!autoGlass&&c.lite.y>0.){spec=installedReturn(spec,c.lite.y,nightfall());}
 if(passenger){
  let amount=coachAxis(n,v,nv)*select(1.-nightfall(),0.,inside);
  spec=min(.96,sheetReturn(nv,amount)*select(1.,.31,inside));
  optic=mix(vec3f(.914,.985,1.014),vec3f(.992,1.,1.),1.-nv);
 }else if(autoGlass){
  let normalSpec=select(select(.123,.149,sideWindow),.275,canopy);
  spec=normalSpec+(.95-normalSpec)*pow(1.-nv,4.);
  if(!canopy){spec*=1.-.82*(1.-nightfall())*coachGlare(n,v,nv);}
  optic=select(vec3f(.614,.911,1.017),vec3f(.488,.823,1.019),canopy);
 }
 let tintDepth=select(.332,.401,sideWindow)+.188*(1.-nv)+.125*smoothstep(.817,.966,c.uv.y);
 var absorption=select(tintDepth,.772,canopy);
 if(passenger){
  // Most of the green in safety glass is seen in transmission. Leave
  // the sky neutral on the outside and the seating visible beneath.
  let band=smoothstep(.789,.979,c.uv.y);
  let depth=select(.127,.224,sideWindow)+.068*(1.-nv)+.161*band;
  // Heat-absorbing side and rear stock. A ray through the far side
  // of a parked car encounters the film there as well. The front
  // screen keeps its low absorption and a clear driving sightline.
  let front=((c.mat>>10u)&31u)==17u;
  let film=select(.143,.031,front);
  let absorptionTint=select(select(.142,.198,sideWindow),film,formedGlass)*(1.-nightfall());
  absorption=select(depth+absorptionTint,.72*depth+select(.0,.079*(1.-nightfall()),formedGlass&&!front),inside);
  // The roof cuts off most of the sky seen by the upholstery. Reduce
  // only reflected cabin light arriving from behind the outer sheet.
  // Keep the driver's view and full night calibration unchanged.
  if(formedGlass&&!inside){
   // The laminate already returns both interfaces. Keep that one
   // polarized image on the screen. Only the darker side and rear
   // film retains a small extra grazing return. The roof and dash
   // shade the upholstery independently of the exterior reflection.
   let day=1.-nightfall();
   var cabin=0.;
   if(c.lite.x> -2.){
    // An open car has no roof shadow on the seats. Let daylight
    // through the laminate and cool only its exterior sky return.
    cabin=.043+.079*(1.-nv)+.062*band;
    optic*=mix(vec3f(1.),vec3f(.912,1.012,1.062),day);
   }else{
    let flank=1.-smoothstep(.23,.89,nv);
    if(!front){spec=min(.96,spec+.326*day*flank*spec*(1.-spec));}
    cabin=select(.251,.323,front)+.217*(1.-nv)+.102*band+.334*flank;
   }
   absorption+=max(0.,1.-absorption-dirt)*(day*cabin);
  }
 }
 // View-dependent absorption through the double glazing. Blinds
 // stay bright at night and clear room apertures read darker by day.
 let clearGlass=mix(.312+.154*batch,.103,nightfall());
 let alpha=spec+(1.-spec)*(select(select(select(clearGlass,.511,tint),1.-transmission-dirt,smoked),absorption,autoGlass)+dirt);
 var rgb=streetImage*optic*spec+vec3f(.028,.045,.061)*dirt+screenLight*(1.-spec);
 if(autoGlass){glint=pow(sun,2109.)*8.26+pow(sun,206.)*(.092+.223*smudge);}
 rgb+=glint*sunlightPower()*sh*vec3f(1.,.838,.623)*(1.-nightfall());
 rgb+=firelight(c.at,n)*.06;
 rgb+=burstLight(c.at,n,reflected,vec3f(.013),vec3f(spec),.123,.0);
 let coat=powder*clamp(.57+.29*smudge+.29*max(0.,n.y)+.13*ripple.x,0.,1.);
 rgb=mix(rgb,vec3f(.318,.287,.251)*(.37+.89*sh)*(1.-.81*nightfall()),coat);
 var opacity=mix(alpha,.95,coat);
 if(autoGlass&&!canopy&&px<.067){
  let sheet=(c.mat>>10u)&31u;
  let front=sheet==17u;
  if(front&&c.lite.x< -2.5&&px<.023&&c.uv.x<.263&&c.uv.y<.349){
   let print=cabPermits(c.uv,px,inside);
   rgb+=print.rgb*(1.-opacity);
   opacity+=print.a*(1.-opacity);
  }
  let fade=1.-smoothstep(.024,.067,px);
  var mask=vec3f(0.);
  if(front&&(c.uv.y<.188||downpour()*c.lite.y>.014)){
   mask=wiperPair(c.uv,px,c.lite.y);
  }
  let film=wetFilm()*fade;
  if(film>.008&&px<.016){
   // Beads cling to the actual glass and are scarce in the cleaned
   // sectors. Each has a darker rim and a small sky-facing glint.
   let grid=c.uv*select(vec2f(163.,46.),vec2f(117.,62.),sheet!=18u);
   let id=floor(grid);let seed=cityFxHash(id);
   let shift=vec2f(fract(seed*23.),fract(seed*113.));
   let q=fract(grid)-.23-.54*shift;
   let r=.042+.151*seed*seed;
   let aa=max(.032,px*33.);
   let inside=1.-smoothstep(r-aa,r+aa,length(q));
   let rim=1.-smoothstep(.012,.059+aa,length(q-vec2f(.43,-.38)*r));
   let amount=film*(1.-.945*mask.z)*(1.-smoothstep(.004,.016,px));
   rgb+=amount*inside*(rim*vec3f(.216,.238,.263)*(1.-.828*nightfall())-.264*rgb);
  }
  if(front){
   let header=1.-c.uv.y;
   var rim=min(header,2.46*min(c.uv.x,1.-c.uv.x));
   if(formedGlass){
    let side=1.44*c.shape.x;
    rim=min(header,side)-.316*max(0.,.116-header-side);
   }
   let seal=select(0.,1.-smoothstep(.013,.031+px*.46,rim),passenger);
   let frit=max(seal,1.-smoothstep(.049,.066+px,c.uv.y));
   let pigment=vec3f(.008,.010,.013)+vec3f(.027,.032,.039)*mask.y;
   // The fired ceramic band sits *behind* the outer surface. A
   // passing reflection continues across it, below the rubber blades.
   if(formedGlass){
    let ink=frit*fade*(1.-opacity);
    rgb+=vec3f(.003,.004,.005)*ink*(1.-.77*nightfall());
    opacity+=ink;
   }
   let blade=max(select(frit,0.,formedGlass),mask.x)*fade;
   opacity=mix(opacity,.998,blade);
   rgb=mix(rgb,pigment*(1.-.77*nightfall())+coat*.098,blade);
  }
 }
 return vec4f(aerial(rgb/max(.01,opacity),c.at)*opacity,opacity);
}
`;
