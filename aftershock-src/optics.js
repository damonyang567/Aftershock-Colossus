import {lensWords} from './games/soleContact.js';
import {state as city} from './state.js';
import {xr} from './games/headset.js';
// The eye samples at a different point within the pixel each frame.
// Reconstruct in the camera's unshifted coordinates so a fine railing
// keeps its coverage even if it fits between every other pair of rays.
// Resolve ownership at the actual covered sample. For example a thin
// aluminium mullion and the spandrel behind it can cross the same
// ray, but only the first one supplies the motion of that edge.
// What a pixel shows says which body moved it. The picture of faces
// (coverage.js) has that for the city, its pieces and the skins of its cuts.
// A loose pane is in no such picture: the nearest one writes its own word
// into each pixel, 18 bits of distance, one of glass, 13 of its body.
// Its picture is half as wide and high: what a tumbling pane was drawn from
// is found to a pixel, and no more is asked of it.
const image={format:'rgba16float',size:1};
export const textures={
 developed:image,negative:image,imageOwners:{format:'rgba8unorm',size:.5},travelSheet:{format:'depth24plus',size:.5}
};
// A storage write in the material shader would light every pane behind a
// wall. The panes have a short pass of their own. It sees exactly the same
// lens, including this display's subpixel shift and near-plane clipping.
function trace(view,out){
 out.at.space=2;out.at.x=view.at.x;out.at.y=view.at.y;out.at.z=view.at.z;
 out.rotation.x=view.rotation.x;out.rotation.y=view.rotation.y;out.rotation.z=view.rotation.z;
 out.fov=view.fov;
}
// The previous image describes one camera, independent of pixel count.
export const buffers={filmGlass:()=>9*16};
export const passes=[
 {label:'Read the last exposure',shader:'readExposure',count:()=>city.vrDirect?0:1},
 {label:'Follow surfaces',shader:'developImage',target:'developed',times:()=>city.vrDirect?0:1},
 {label:'Film memory',shader:'saveImage',target:'negative',times:()=>xr.active?0:1},
 {label:'Motion of the panes',shader:'markTravel',ahead:true,target:['imageOwners','travelSheet'],camera:trace,
  // On desktop, prepare the glass motion targets once as Miami
  // first appears. The first falling wall should only fill them.
  times:()=>!xr.active&&(city.tracking||city.playing||
    city.game===102&&city.found&&!passes[3].ran&&!pointer.touch)?1:0}
];
export const shader=`
var<storage,read> rayShift:array<vec4f>;
fn ownedPixel(at:vec3f,body:u32)->vec4f{
 let d=length(at-mainCamera.at);
 if(body==0u||d>=500.){return vec4f(0.);}
 let rank=262143u-u32(d*512.+.5);
 return unpack4x8unorm((rank<<14u)|8192u|body);
}
fn exposureTag(px:vec2i,d:f32)->u32{
 if(rayShift[1].x<.5){return 0u;}
 let threshold=.004+d*.000095;
 let bodies=u32(cityFxShutter[0].z);
 // Glass does not write opaque depth. It can own a ray ahead of
 // the nearest wall, and none behind it.
 let panes=vec2i(textureDimensions(imageOwners));let glass=vec2i(eyePixels());
 // Usually exactly half size. Keep the proportional lookup when
 // either dimension rounds, or the two images resize a frame apart.
 var tap=px>>vec2u(1u);
 if(any(panes*2!=glass)){tap=px*panes/glass;}
 let pane=pack4x8unorm(textureLoad(imageOwners,tap,0));
 if((pane&8191u)!=0u&&(pane&8191u)<bodies&&f32(262143u-(pane>>14u))/512.<=d+threshold){return pane;}
 let seen=textureLoad(cityKeys,px,0).x;
 if(!ofCity(seen)){return 0u;}
 // As in carryPaint, a standing face has no motion. Its row would
 // be fetched only to have every body bit masked away in keptSpan.
 let body=faceBody(seen);
 if(body==0u||body>=bodies){return 0u;}
 // Whatever was drawn over the city since does not move with it.
 let measured=keptRange(px)*length(pixelRay(vec2f(px)+.5));
 if(abs(measured-d)>threshold){return 0u;}
 return (max(0u,262143u-u32(measured*512.+.5))<<14u)|body;
}
fn surfaceOffset(body:u32,position:vec3f,stamp:f32)->vec3f{
 if(body==0u){return vec3f(0.);}
 let clock=cityFxShutter[0];
 if(stamp==clock.x){return vec3f(0.);}
 // Several physics samples can arrive between two displayed frames.
 // Validate each intervening identity, including across stamp wrap.
 let current=u32(clock.x);
 let steps=(current-u32(stamp))&1048575u;
 if(steps==0u||steps>4u){return vec3f(0.);}
 var base=0u;
 for(var i=1u;i<=steps;i++){
  let tick=(current-i)&1048575u;
  base=(2u+(tick&3u))*8192u;
  let stampRow=cityFxFrames[base][0];
  if(body>=u32(stampRow.x)||tick!=u32(stampRow.y)||cityFxFrames[base+body][3].w<.5){return vec3f(0.);}
 }
 let frame=cityFxFrames[body];
 let previous=cityFxFrames[base+body];
 let relative=position-frame[3].xyz;
 let local=vec3f(dot(frame[0].xyz,relative),dot(frame[1].xyz,relative),dot(frame[2].xyz,relative));
 let old=(previous*vec4f(local,1.)).xyz;
 let delta=old-position;
 let allowance=.2+1.62*clock.w*f32(steps);
 return select(vec3f(0.),delta,previous[3].w>.5&&dot(delta,delta)<allowance*allowance);
}
struct Optic{at:vec3f,forward:vec3f,right:vec3f,up:vec3f,aperture:f32,aspect:f32}
fn lensAxis(v:vec3f,h:vec3f)->vec3f{
 // Undo the pitch and yaw offsets without disturbing head roll.
 let q=v-cross(h,v)*rayShift[0].x;
 return q-vec3f(q.z,0.,-q.x)*rayShift[0].y;
}
fn steadyOptic()->Optic{
 let v=mainCamera.forward;
 let h=vec3f(-v.z,0.,v.x)*inverseSqrt(max(.000001,dot(v.xz,v.xz)));
 var lens:Optic;
 lens.at=mainCamera.at;
 lens.forward=lensAxis(v,h);
 lens.right=lensAxis(mainCamera.right,h);
 lens.up=lensAxis(mainCamera.up,h);
 lens.aperture=tan(mainCamera.fov*.5);
 lens.aspect=mainCamera.resolution.x/mainCamera.resolution.y;
 return lens;
}
fn previousSamples()->f32{
 let saved=textureLoad(negative,vec2i(8,0),0);
 let same=all(saved.yz==rayShift[3].xy)&&saved.w==quantizeToF16(mainCamera.fov);
 return select(0.,saved.x,same);
}
fn lensWord(i:u32)->vec4f{
 let lens=steadyOptic();
 // Count only pictures that were actually drawn. A turn can be over before a
 // single picture lands. Its first sample must not outweigh the next
 // seven subpixel views. Cap the exposure at 80 pictures as before.
 if(i==8u){return vec4f(min(79.,previousSamples()+1.),rayShift[3].xy,quantizeToF16(mainCamera.fov));}
 if(i==9u){
  let tick=cityFxShutter[0].x;
  let integer=floor(tick/1024.);
  // Keep both halves of the exact 20-bit shutter stamp in one tap.
  return vec4f(integer,tick-integer*1024.,0.,0.);
 }
 var v=vec4f(lens.at,lens.aperture);
 if(i%4u==1u){v=vec4f(lens.forward,lens.aspect);}
 if(i%4u==2u){v=vec4f(lens.right,rayShift[0].z);}
 if(i%4u==3u){v=vec4f(lens.up,rayShift[0].w);}
 // A half by itself loses several centimetres at the long lens.
 // Store the remainder, so a static image has no reprojection drift.
 let high=quantizeToF16(v);
 return select(high,v-high,i>=4u);
}
fn priorAxis(i:i32)->vec4f{
 return textureLoad(negative,vec2i(i,0),0)+textureLoad(negative,vec2i(i+4,0),0);
}
var<storage,read_write> filmGlass:array<vec4f>;
fn readExposure(i:u32){
 let lens=steadyOptic();
 let old=priorAxis(0);let dir=priorAxis(1);
 let horizontal=priorAxis(2);let vertical=priorAxis(3);
 filmGlass[0]=old;filmGlass[1]=dir;filmGlass[2]=horizontal;filmGlass[3]=vertical;
 // Keep the unquantized rays. The residuals in the older picture
 // are added in precisely the same order as in the original lookup.
 filmGlass[4]=vec4f(lens.at,lens.aperture);
 filmGlass[5]=vec4f(lens.forward,lens.aspect);
 filmGlass[6]=vec4f(lens.right,0.);filmGlass[7]=vec4f(lens.up,0.);
 let movement=distance(old.xyz,lens.at);
 let cut=old.w<.001||dir.w<=.01||abs(horizontal.w-rayShift[0].z)>.12||
    dot(dir.xyz,lens.forward)<.864||movement>4.5;
 let stamp=dot(textureLoad(negative,vec2i(9,0),0).xy,vec2f(1024.,1.));
 filmGlass[8]=vec4f(previousSamples(),movement,stamp,select(1.,0.,cut));
}
fn emulsion(p:vec2i)->vec3f{
 // Compress high lights before resolving. A single pixel of glare
 // should not keep a white streak alive across the entire window.
 return sqrt(clamp(textureLoad(scene,p,0).rgb,vec3f(0.),vec3f(26.)));
}
// Reconstruct a subpixel camera turn with a five-location cubic cross.
// Its negative lobes restore the line contrast lost by repeatedly
// moving a narrow mullion between two pixels. The local colour range
// below constrains overshoot before this sample reaches the picture.
fn turnSample(pixel:vec2f,dimensions:vec2f)->vec3f{
 let anchor=floor(pixel-.5)+.5;
 let t=pixel-anchor;
 let t2=t*t;
 let m=-.5*t*(1.-t)*(1.-t);
 let p=-.5*t2*(1.-t);
 let mid=1.-m-p;
 let q=anchor+(.5*t+2.*t2-1.5*t2*t)/mid;
 let x=vec2f(m.x,p.x)*mid.y;
 let y=vec2f(m.y,p.y)*mid.x;
 let z=mid.x*mid.y;
 let h=1./dimensions;
 let a=textureSampleLevel(negative,linearSampler,q*h,0.).rgb*z;
 let b=textureSampleLevel(negative,linearSampler,vec2f(anchor.x-1.,q.y)*h,0.).rgb*x.x;
 let c=textureSampleLevel(negative,linearSampler,vec2f(anchor.x+2.,q.y)*h,0.).rgb*x.y;
 let d=textureSampleLevel(negative,linearSampler,vec2f(q.x,anchor.y-1.)*h,0.).rgb*y.x;
 let e=textureSampleLevel(negative,linearSampler,vec2f(q.x,anchor.y+2.)*h,0.).rgb*y.y;
 return (a+b+c+d+e)/(z+x.x+x.y+y.x+y.y);
}
// Last Ride Out blocks.js, projected brass resolve. Aftershock has
// one scene, so reconstruct only covered texels from the non-brass
// samples of the same short exposure. No colour history or new pass.
fn obShellExposure(uv:vec2f,range:f32,base:vec4f)->vec4f{
 let flight=rayShift[${lensWords/4}];
 if(flight.z<=12.){return base;}
 let size=vec2f(textureDimensions(scene));
 let delta=(uv-flight.xy)*vec2f(size.x/size.y,1.);
 if(dot(delta,delta)>=flight.w*flight.w){return base;}
 // depth() reports distance along a normalized world ray, but
 // tableau's compressed positions are expressed along the lens axis.
 let scale=vec2f(mainCamera.resolution.x/mainCamera.resolution.y,1.)*(2.*tan(.5*mainCamera.fov));
 let centre=(uv-.5)*scale;
 let nearHand=range*inverseSqrt(1.+dot(centre,centre))<.165;
 let brass=abs(base.a-.875)<.004&&nearHand;
 if(!brass&&nearHand){return base;}
 let velocity=rayShift[${lensWords/4+1}].xy;
 let noise=cityFxHash(floor(uv*size));
 var streak=vec4f(0.);
 var behind=vec4f(0.);
 for(var j=0u;j<13u;j++){
  let sampleUV=uv+velocity*((f32(j)+noise)/13.-.5);
  let px=clamp(vec2i(sampleUV*size),vec2i(0),vec2i(size)-1);
  let hit=textureLoad(scene,px,0);
  if(abs(hit.a-.875)<.025){
   let tap=(vec2f(px)+.5)/size;
   let slope=(tap-.5)*scale;
   let d=depth(tap)*inverseSqrt(1.+dot(slope,slope));
   // Invert tableau.obOpticWeight, restoring the source millimetres.
   let mm=168.*d/max(.00001,1.-6.*d);
   if(abs(mm-flight.z)<37.){streak+=vec4f(hit.rgb,1.);continue;}
  }
  if(brass){behind+=vec4f(hit.rgb,1.);}
 }
 if(streak.a<=0.){return base;}
 var bg=base.rgb;
 if(behind.a>0.){bg=behind.rgb/behind.a;}
 return vec4f((bg*(13.-streak.a)+streak.rgb)/13.,1.);
}
fn developImage(p:Pixel)->vec4f{
 let size=vec2i(textureDimensions(scene));
 let px=clamp(vec2i(p.uv*vec2f(size)),vec2i(0),size-1);
 // Reconstruct the hit at the centre of the texel that supplied its
 // depth. The resolve and depth targets may resize a frame apart.
 let depthSize=vec2f(textureDimensions(depth));
 let sampleUV0=(floor(p.uv*depthSize)+.5)/depthSize;
 let range=clamp(depth(sampleUV0),.01,1800.);
 var light=textureLoad(scene,px,0);
 if(rayShift[1].w>.5){light=obShellExposure(sampleUV0,range,light);}
 let shadow=contactExposure(sampleUV0,range);
 let contact=shadow.x;
 // Moving contact cannot stay written into the pavement's history.
 // A sky ray can land on the other side of the same roof edge on
 // consecutive samples. The backdrop has no actor to track. Keep
 // both halves of that pixel while the lens is still. The live depth
 // and ownership paths below still exclude a passing body or a hand.
 let openSky=range>=500.&&rayShift[0].w>0.&&(cityFxPaint[196].x==2.||cityFxPaint[196].x==102.)&&!zombieNight();
 let supported=(light.a<.9999||openSky)&&shadow.y<=0.;
 var raw=sqrt(clamp(light.rgb,vec3f(0.),vec3f(26.)))*pow(contact,.695);
 // There is no flat-camera history for a headset eye. Use that eye's
 // current light and contact shadows, including when the player is still.
 if(rayShift[0].w<0.){return vec4f(raw,range);}
 let tag=exposureTag(px,range);
 // Write the lens in the same draw that produces the colour.
 // Forty unused depth values in the guard row keep the full RGB
 // image intact. The next draw packs them into ten history texels.
 if(px.y==0&&px.x<40){
  let index=u32(px.x);
  let word=lensWord(index>>2u);
  return vec4f(raw,word[index&3u]);
 }
 // An untracked actor leaves its distance below zero. The ray it
 // covered starts afresh when it has walked past, so its silhouette
 // cannot stay on the wall.
 let face=select(-1.,1.,supported);
 let here=vec4f(raw,range*face);
 if(shadow.y>0.){return here;}
 // The sight rides the player's shoulder, not the block behind it.
 // Never accumulate a second sight as it sways or kicks into view.
 if(rayShift[1].w>.5&&range<.624){return here;}
 if(any(px<vec2i(1))||any(px>=size-1)){return here;}
 // The parked eye has exactly the same ray as the last frame. No
 // camera solve, moving pose or filtered history lookup is necessary.
 // The ticket must belong to the picture that was actually drawn.
 // A turn or a resize can finish entirely between two GPU frames.
 if(supported&&tag==0u&&rayShift[0].w>0.){
  let still=textureLoad(negative,px,0);
  if(still.w<0.){return here;}
  let count=filmGlass[8].x;
  if(count>0.&&still.w>.002&&(rayShift[1].w<.5||still.w>=.624)){
   // A change of illumination applies across the neighbourhood. A
   // thin reveal behind a sill can flip only the centre sample.
   let diff=raw-still.rgb;
   let amount=dot(diff,diff);
   var fresh=1./(1.+count);
   // A stationary wire can fall between every sample of this cross
   // as the lens shifts. Preserve its coverage on a depth change,
   // but respond immediately during simulation, replay or relighting.
   if(amount>.014&&(rayShift[1].x>.5||abs(still.w-range)<=max(.039,range*.0067))){
    let ax=vec2i(1,0);let ay=vec2i(0,1);
    let da=dot(emulsion(px-ax)-still.rgb,diff);
    let db=dot(emulsion(px+ax)-still.rgb,diff);
    let dc=dot(emulsion(px-ay)-still.rgb,diff);
    let dd=dot(emulsion(px+ay)-still.rgb,diff);
    let agreement=min(min(da,db),min(dc,dd));
    fresh=max(fresh,.72*smoothstep(.022,.205,agreement));
   }
   return vec4f(quantizeToF16(mix(still.rgb,raw,fresh)),range);
  }
 }
 // If this pipeline finishes compiling before the one above, a
 // zero-initialized ticket also correctly asks for a fresh exposure.
 let ticket=filmGlass[8];
 if(ticket.w<.5){return here;}
 let old=filmGlass[0];let dir=filmGlass[1];
 let horizontal=filmGlass[2];let vertical=filmGlass[3];
 let lens=Optic(filmGlass[4].xyz,filmGlass[5].xyz,filmGlass[6].xyz,filmGlass[7].xyz,filmGlass[4].w,filmGlass[5].w);
 let q=(p.uv-.5)*vec2f(2.*lens.aspect,-2.);
 let ray=normalize(lens.forward+(lens.right*q.x+lens.up*q.y)*lens.aperture);
 let owner=tag&8191u;
 let sampleDepth=select(range,f32(262143u-(tag>>14u))/512.,owner>0u);
 var stamp=0.;var offset=vec3f(0.);
 if(owner>0u){
  stamp=ticket.z;
  offset=surfaceOffset(owner,lens.at+ray*sampleDepth,stamp);
 }
 // Integrate over a short exposure of the moving surface. The image
 // motion below excludes the player's aiming motion. Bound its support
 // and stop at nearer geometry to avoid bleeding over a foreground post.
 if(owner>0u&&rayShift[1].y>.5&&dot(offset,offset)>1e-9){
  let parallax=dot(offset,lens.forward);
  let across=vec2f(dot(offset,lens.right),dot(offset,lens.up))-parallax*q*lens.aperture;
  let span=across*vec2f(1.,-1.)*f32(size.y)/max(.005,2.*lens.aperture*dot(ray,lens.forward)*sampleDepth);
  let count=max(1.,f32((u32(cityFxShutter[0].x)-u32(stamp))&1048575u));
  let open=rayShift[1].z/count;
  let path=span*open;
  let travel=length(path);
  if(travel>.45){
   let radius=clamp(f32(size.y)*.009,4.2,10.);
   let stepUV=path*min(1.,radius/travel)/vec2f(size);
   var sum=raw*raw;var norm=1.;
   let through=.179+.008*sampleDepth;
   for(var j=0;j<4;j++){
    let phase=array<f32,4>(-.411,-.203,.203,.411)[j];
    let sampleUV=p.uv+phase*stepUV;
    let gap=sampleDepth-depth(sampleUV);
    let coverage=1.-smoothstep(through*.45,through,gap);
    let weight=coverage*(1.-.64*abs(phase));
    let light=textureSampleLevel(scene,linearSampler,sampleUV,0.).rgb;
    sum+=min(light,vec3f(26.))*weight*pow(contact,1.39);
    norm+=weight;
   }
   raw=mix(raw,sqrt(max(vec3f(0.),sum/norm)),.81*smoothstep(.45,1.74,travel));
  }
 }
 let point=ray*sampleDepth+(lens.at-old.xyz)+offset;
 let f=dot(point,dir.xyz);
 if(f<=.008){return here;}
 let prior=vec2f(.5)+vec2f(dot(point,horizontal.xyz),-dot(point,vertical.xyz)*dir.w)*(.5/(old.w*f*dir.w));
 if(any(prior<vec2f(.001))||any(prior>vec2f(.999))){return here;}
 let priorPixel=prior*vec2f(size);
 if(priorPixel.x<40.51&&priorPixel.y<1.51){return here;}
 let shift=(prior-p.uv)*vec2f(size);
 let speed=length(shift);
 var previous=textureSampleLevel(negative,linearSampler,prior,0.);
 if(rayShift[1].w>.5&&abs(previous.w)<.624){return here;}
 previous.w*=face;
 let motion=smoothstep(.018,2.9,speed);
 let reach=length(point);
 let error=abs(previous.w-reach)/max(.039,reach*.0067);
 // During a turn around the eye, both sides of a window frame have
 // exactly the same reprojection. A difference in depth is not a
 // disocclusion until it can move the history outside that pixel.
 let parallax=ticket.y*f32(size.y)*abs(previous.w-reach)/
              max(.01,2.*lens.aperture*abs(previous.w)*reach);
 let rigid=supported&&owner==0u&&range>=.624;
 let trust=select(0.,1.-smoothstep(.11,.81,parallax),rigid);
 let split=smoothstep(.58,2.11,error);
 let occluded=split*(1.-trust);
 var priorColor=previous.rgb;
 if(trust>.02&&speed>.04&&priorPixel.y>2.51){
  priorColor=mix(priorColor,turnSample(priorPixel,vec2f(size)),trust);
 }
 let crossed=smoothstep(.62,2.7,speed);
 let ex=vec2i(1,0);let ey=vec2i(0,1);
 let a=emulsion(px-ex);let b=emulsion(px+ex);
 let c=emulsion(px-ey);let d=emulsion(px+ey);
 let crossSum=a+b+c+d;
 let mean=(raw+crossSum)*.2;
 let moment=(raw*raw+a*a+b*b+c*c+d*d)*.2;
 let sigma=sqrt(abs(moment-mean*mean));
 // At rest an edge can alternate between background and foreground.
 // During a move, reject missing depths and pull older colour back
 // into the distribution of this frame's visible neighbourhood.
 let k=mix(mix(1.48,select(1.06,1.31,owner>0u),motion),1.82,trust);
 let radius=sigma*k+vec3f(.0048);
 let delta=priorColor-mean;
 let rel=abs(delta)/radius;
 let span=max(1.,max(max(rel.x,rel.y),rel.z));
 // During a pure turn the two sides of a still rail reproject
 // together. One ray can miss the entire rail. Keep some of its
 // previous coverage while the depth alternates, never on a mover.
 let carry=select(0.,.86*split*clamp(10.*trust-9.,0.,1.),previous.w>0.&&rayShift[1].x<.5);
 let safe=mean+delta*mix(1./span,1.,carry);
 let mismatch=length(priorColor-raw);
 let flicker=length(sigma);
 let unrelated=smoothstep(.047,.32,mismatch-flicker*1.73)*(1.-carry);
 let freshness=mix(mix(.855,select(.683,.745,owner>0u),motion),.864,trust);
 let confidence=freshness*(1.-occluded*(.267+.733*crossed))*(1.-.84*unrelated);
 let clean=mix(raw,safe,confidence);
 return vec4f(quantizeToF16(max(clean,vec3f(0.))),sampleDepth*face);
}
fn saveImage(p:Pixel)->vec4f{
 // Copy the lens that generated the stored image. A pass that
 // computes a fresh lens here can run before the next scene and
 // pair the next camera with the older picture.
 if(u32(p.px.x)<10u&&u32(p.px.y)==0u){
  let k=i32(p.px.x)*4;
  return vec4f(textureLoad(developed,vec2i(k,0),0).w,
   textureLoad(developed,vec2i(k+1,0),0).w,
   textureLoad(developed,vec2i(k+2,0),0).w,
   textureLoad(developed,vec2i(k+3,0),0).w);
 }
 return textureLoad(developed,vec2i(p.px.xy),0);
}
`;
