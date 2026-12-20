// Last Ride Out 2 signalGlow.js, just the mode 4 depth-tested bulbs.
// At most four garland links, 15 launch bulbs, 128 signal lamps and 18 echoes.
export const local=true,schema='bool',pointerEvents='none';
export const vertexCount=6,instances=224;
export const bounds=[128,128,128];
export const buffers={obPowerSprites:new Float32Array(8*instances)};
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const shader=`
var<storage,read> obPowerSprites:array<vec4f>;
struct VertexOutput{at:vec3f,st:vec2f,ink:vec2f}
fn vertex(v:VertexInput,k:Thing,id:u32)->VertexOutput{
 let a=obPowerSprites[2u*id];let b=obPowerSprites[2u*id+1u];
 var c:VertexOutput;
 if(a.w<=0.){c.at=camera.at-camera.forward;return c;}
 let z=dot(camera.forward,a.xyz-camera.at);
 let size=min(a.w,max(0.,z*.59));
 let p=array<vec2f,6>(vec2f(-.5,.5),vec2f(-.5,-.5),vec2f(.5,.5),vec2f(-.5,-.5),vec2f(.5,-.5),vec2f(.5,.5))[v.vertexIndex];
 c.at=a.xyz+size*p.x*camera.right+size*p.y*camera.up;
 c.st=vec2f(.5+p.x,.5-p.y);
 c.ink=vec2f(b.x,b.y*smoothstep(.18,.85,z)*(1.-smoothstep(44.,65.,z)));
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let disc=c.st*2.-1.;let r=length(disc);if(r>1.){discard;}
 let dye=mix(vec3f(1.,.42,.074),vec3f(.043,.85,1.),c.ink.x);
 let core=1.-smoothstep(.056,.136,r);
 let glint=max(0.,1.-abs(disc.y)*25.)*max(0.,1.-abs(disc.x)*1.53);
 let glow=pow(1.-r,3.)*(.28+.36*nightfall())+.24*glint;
 return vec4f(mix(dye,vec3f(1.),.52*core)*(core+glow),core)*c.ink.y;
}
`;
