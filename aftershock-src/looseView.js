// What lies loose and what grows, as the eye sees it: the grains, the
// bank of rubble and the leaves are drawn as numbers into the picture of
// faces (coverage.js), and each pixel of them is lit once here. A heap of
// them lies several deep, and most of their faces are smaller than the
// four pixels that a face is shaded for. A number names a face, its three
// corners and the ray through the pixel say the rest. What each is made of
// and how it takes the light stands in its own file: grainLook, bedLook and
// sprayLook, grainLight, bedLight and sprayLight. What falls on it, the sun,
// the sky, a fire and the air before it, is asked for once and here: with a
// copy of all that in each kind a Pixel 10 took 35 seconds to refuse it.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
spawn({looseView:true,at:[1,0,9,0]});
export const shader=`
// A pixel's ray from the eye, one meter deep, and how it turns from one
// pixel to the next. 'far' is how deep the picture of faces has it.
struct Lens{ray:vec3f,rx:vec3f,ry:vec3f,far:f32}
// Where the ray meets a face, how that point moves over one pixel to the
// right and one down, and the same of the weights of the three corners.
struct Hit{at:vec3f,dx:vec3f,dy:vec3f,w:vec3f,wx:vec3f,wy:vec3f,n:vec3f}
// One pixel of it: where, the way it faces, its own colour, and up to three
// numbers more that its kind keeps for its light.
struct Loose{at:vec3f,n:vec3f,base:vec3f,more:vec3f}
fn hitFace(l:Lens,a:vec3f,b:vec3f,c:vec3f)->Hit{
 let u=b-a;let v=c-a;let plane=cross(u,v);
 let wide=1./max(1e-24,dot(plane,plane));
 let slope=dot(l.ray,plane);
 // A face seen edge on has no one point: take the picture's depth.
 let flat=slope*slope*wide<1e-6*dot(l.ray,l.ray);
 let turn=select(1./slope,0.,flat);
 let far=select(dot(a-camera.at,plane)*turn,l.far,flat);
 var h:Hit;
 h.n=plane*sqrt(wide);
 let at=camera.at+l.ray*far;
 h.dx=(l.rx-l.ray*(dot(l.rx,plane)*turn))*far;
 h.dy=(l.ry-l.ray*(dot(l.ry,plane)*turn))*far;
 let q=at-a;
 let s=clamp(dot(cross(q,v),plane)*wide,0.,1.);
 let t=clamp(dot(cross(u,q),plane)*wide,0.,1.-s);
 h.w=vec3f(1.-s-t,s,t);
 h.at=a+u*s+v*t;
 let x=vec2f(dot(cross(h.dx,v),plane),dot(cross(u,h.dx),plane))*wide;
 let y=vec2f(dot(cross(h.dy,v),plane),dot(cross(u,h.dy),plane))*wide;
 h.wx=vec3f(-x.x-x.y,x);h.wy=vec3f(-y.x-y.y,y);
 return h;
}
struct VertexOutput{@builtin(position) to:vec4f}
struct Painted{@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{return VertexOutput(fullscreen(v.vertexIndex));}
fn fragment(c:VertexOutput)->Painted{
 let px=vec2i(c.to.xy);
 let seen=textureLoad(cityKeys,px,0).x;
 if(seen<0x10000000u||seen>=0x80000000u){discard;return Painted();}
 let tall=2.*tan(camera.fov*.5)/eyePixels().y;
 let lens=Lens(pixelRay(c.to.xy),camera.right*tall,-camera.up*tall,keptRange(px));
 let grain=(seen&0x40000000u)!=0u;let bed=(seen&0x20000000u)!=0u;
 var of:Loose;
 if(grain){of=grainLook(seen&0x3fffffffu,lens);}
 else if(bed){of=bedLook(seen&0x1fffffffu,lens);}
 else{of=sprayLook(seen&0xfffffffu,lens);}
 let sun=sunlit(of.at,of.n);let fire=firelight(of.at,of.n);
 var color:vec3f;
 if(grain||bed){
  let sh=sun*airborneShade(of.at);let field=gatheredSky(of.at,of.n);let around=bouncedLight(field,of.n);
  if(grain){color=grainLight(of,sh,field,around)+.27*fire;}else{color=bedLight(of,sh,around)+.24*fire;}
 }else{color=sprayLight(of,sun)+of.base*fire;}
 let clip=camera.matrix*vec4f(of.at,1.);
 return Painted(vec4f(aerial(color,of.at),1.),clip.z/clip.w);
}
`;
