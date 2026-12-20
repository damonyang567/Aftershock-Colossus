// Last Ride Out 2 raceBloom.js, additive lantern halos with the six
// original radial stops. No image surface is required for these beads.
export const schema='bool',local=true,pointerEvents='none';
export const vertexCount=6,instances=150,detailRange=[1,1];
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'src-alpha',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}
}};
export const motes=new Float32Array(150*8);
export const buffers={obParadeGlow:motes};
export const shader=`
var<storage,read> obParadeGlow:array<vec4f>;
struct VertexOutput {at:vec3f,uv:vec2f,dye:vec4f}
fn vertex(v:VertexInput,k:Thing,id:u32)->VertexOutput{
 var c:VertexOutput;
 let loc=obParadeGlow[2u*id];
 if(loc.w<=0.){c.at=camera.at-camera.forward;return c;}
 let i=v.vertexIndex;
 let f=vec2f(select(-.5,.5,i==1u||i==3u||i==4u),select(-.5,.5,i==2u||i>=4u));
 c.at=loc.xyz+loc.w*tan(.5*camera.fov)*(camera.right*f.x+camera.up*f.y);
 c.uv=f*2.;c.dye=obParadeGlow[2u*id+1u];return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn obParadeAura(r:f32)->f32{
 if(r<.04){return mix(1.,.86,r/.04);}
 if(r<.12){return mix(.86,.44,(r-.04)/.08);}
 if(r<.28){return mix(.44,.18,(r-.12)/.16);}
 if(r<.56){return mix(.18,.05,(r-.28)/.28);}
 return .05*max(0.,(1.-r)/.44);
}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.dye.rgb,c.dye.a*obParadeAura(length(c.uv)));}
`;
