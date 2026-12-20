// R6 detail-1 icosahedron. Retain both directed edges and both transparent
// sides. The original one-pixel lines use the street camera and depth.
export const local=true;
export const pointerEvents="none";
export const schema={copies:"u32",cx:"f32",cy:"f32",cz:"f32",reach:"f32",fade:"f32"};
export const detailRange=[1,1];
export const vertexCount=6;
export const instances="fieldPulse_copies";
export const pipeline={cullMode:"none",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
export const shader=`
fn fieldSample(index:u32)->vec2f{
 let pattern=array<vec2f,4>(vec2f(3.,7.),vec2f(7.,5.),vec2f(1.,3.),vec2f(5.,1.));
 return (pattern[index]-4.)*.125;
}
fn fieldColor(t:vec3f)->vec3f{
 return select(pow((t+.055)/1.055,vec3f(2.4)),t/12.92,t<=vec3f(.04045));
}
struct VertexOutput {at:vec3f, opacity:f32, edge:vec4f}
const pulseNodes=array<vec3f,42>(
vec3f(-0.80901700258255,0.5,0.30901700258255005),
vec3f(-0.30901700258255005,0.80901700258255,0.5),
vec3f(-0.525731086730957,0.8506507873535156,0.0),
vec3f(-0.5,0.30901700258255005,0.80901700258255),
vec3f(-0.8506507873535156,0.0,0.525731086730957),
vec3f(0.0,0.525731086730957,0.8506507873535156),
vec3f(0.0,1.0,0.0),
vec3f(0.30901700258255005,0.80901700258255,0.5),
vec3f(0.525731086730957,0.8506507873535156,0.0),
vec3f(-0.30901700258255005,0.80901700258255,-0.5),
vec3f(0.30901700258255005,0.80901700258255,-0.5),
vec3f(0.0,0.525731086730957,-0.8506507873535156),
vec3f(-0.80901700258255,0.5,-0.30901700258255005),
vec3f(-0.5,0.30901700258255005,-0.80901700258255),
vec3f(-0.8506507873535156,0.0,-0.525731086730957),
vec3f(-1.0,0.0,0.0),
vec3f(0.80901700258255,0.5,0.30901700258255005),
vec3f(0.5,0.30901700258255005,0.80901700258255),
vec3f(0.8506507873535156,0.0,0.525731086730957),
vec3f(0.0,0.0,1.0),
vec3f(-0.5,-0.30901700258255005,0.80901700258255),
vec3f(0.0,-0.525731086730957,0.8506507873535156),
vec3f(-0.80901700258255,-0.5,0.30901700258255005),
vec3f(-0.80901700258255,-0.5,-0.30901700258255005),
vec3f(-0.525731086730957,-0.8506507873535156,0.0),
vec3f(-0.5,-0.30901700258255005,-0.80901700258255),
vec3f(0.0,0.0,-1.0),
vec3f(0.0,-0.525731086730957,-0.8506507873535156),
vec3f(0.5,0.30901700258255005,-0.80901700258255),
vec3f(0.80901700258255,0.5,-0.30901700258255005),
vec3f(0.8506507873535156,0.0,-0.525731086730957),
vec3f(0.80901700258255,-0.5,0.30901700258255005),
vec3f(0.30901700258255005,-0.80901700258255,0.5),
vec3f(0.525731086730957,-0.8506507873535156,0.0),
vec3f(0.5,-0.30901700258255005,0.80901700258255),
vec3f(0.0,-1.0,0.0),
vec3f(-0.30901700258255005,-0.80901700258255,0.5),
vec3f(0.30901700258255005,-0.80901700258255,-0.5),
vec3f(-0.30901700258255005,-0.80901700258255,-0.5),
vec3f(0.80901700258255,-0.5,-0.30901700258255005),
vec3f(0.5,-0.30901700258255005,-0.80901700258255),
vec3f(1.0,0.0,0.0));
const pulseSegments=array<vec2u,240>(
vec2u(0u,1u),
vec2u(1u,2u),
vec2u(2u,0u),
vec2u(0u,3u),
vec2u(3u,1u),
vec2u(1u,0u),
vec2u(4u,3u),
vec2u(3u,0u),
vec2u(0u,4u),
vec2u(3u,5u),
vec2u(5u,1u),
vec2u(1u,3u),
vec2u(1u,6u),
vec2u(6u,2u),
vec2u(2u,1u),
vec2u(1u,7u),
vec2u(7u,6u),
vec2u(6u,1u),
vec2u(5u,7u),
vec2u(7u,1u),
vec2u(1u,5u),
vec2u(7u,8u),
vec2u(8u,6u),
vec2u(6u,7u),
vec2u(6u,9u),
vec2u(9u,2u),
vec2u(2u,6u),
vec2u(6u,10u),
vec2u(10u,9u),
vec2u(9u,6u),
vec2u(8u,10u),
vec2u(10u,6u),
vec2u(6u,8u),
vec2u(10u,11u),
vec2u(11u,9u),
vec2u(9u,10u),
vec2u(9u,12u),
vec2u(12u,2u),
vec2u(2u,9u),
vec2u(9u,13u),
vec2u(13u,12u),
vec2u(12u,9u),
vec2u(11u,13u),
vec2u(13u,9u),
vec2u(9u,11u),
vec2u(13u,14u),
vec2u(14u,12u),
vec2u(12u,13u),
vec2u(12u,0u),
vec2u(0u,2u),
vec2u(2u,12u),
vec2u(12u,15u),
vec2u(15u,0u),
vec2u(0u,12u),
vec2u(14u,15u),
vec2u(15u,12u),
vec2u(12u,14u),
vec2u(15u,4u),
vec2u(4u,0u),
vec2u(0u,15u),
vec2u(7u,16u),
vec2u(16u,8u),
vec2u(8u,7u),
vec2u(7u,17u),
vec2u(17u,16u),
vec2u(16u,7u),
vec2u(5u,17u),
vec2u(17u,7u),
vec2u(7u,5u),
vec2u(17u,18u),
vec2u(18u,16u),
vec2u(16u,17u),
vec2u(3u,19u),
vec2u(19u,5u),
vec2u(5u,3u),
vec2u(3u,20u),
vec2u(20u,19u),
vec2u(19u,3u),
vec2u(4u,20u),
vec2u(20u,3u),
vec2u(3u,4u),
vec2u(20u,21u),
vec2u(21u,19u),
vec2u(19u,20u),
vec2u(15u,22u),
vec2u(22u,4u),
vec2u(4u,15u),
vec2u(15u,23u),
vec2u(23u,22u),
vec2u(22u,15u),
vec2u(14u,23u),
vec2u(23u,15u),
vec2u(15u,14u),
vec2u(23u,24u),
vec2u(24u,22u),
vec2u(22u,23u),
vec2u(13u,25u),
vec2u(25u,14u),
vec2u(14u,13u),
vec2u(13u,26u),
vec2u(26u,25u),
vec2u(25u,13u),
vec2u(11u,26u),
vec2u(26u,13u),
vec2u(13u,11u),
vec2u(26u,27u),
vec2u(27u,25u),
vec2u(25u,26u),
vec2u(10u,28u),
vec2u(28u,11u),
vec2u(11u,10u),
vec2u(10u,29u),
vec2u(29u,28u),
vec2u(28u,10u),
vec2u(8u,29u),
vec2u(29u,10u),
vec2u(10u,8u),
vec2u(29u,30u),
vec2u(30u,28u),
vec2u(28u,29u),
vec2u(31u,32u),
vec2u(32u,33u),
vec2u(33u,31u),
vec2u(31u,34u),
vec2u(34u,32u),
vec2u(32u,31u),
vec2u(18u,34u),
vec2u(34u,31u),
vec2u(31u,18u),
vec2u(34u,21u),
vec2u(21u,32u),
vec2u(32u,34u),
vec2u(32u,35u),
vec2u(35u,33u),
vec2u(33u,32u),
vec2u(32u,36u),
vec2u(36u,35u),
vec2u(35u,32u),
vec2u(21u,36u),
vec2u(36u,32u),
vec2u(32u,21u),
vec2u(36u,24u),
vec2u(24u,35u),
vec2u(35u,36u),
vec2u(35u,37u),
vec2u(37u,33u),
vec2u(33u,35u),
vec2u(35u,38u),
vec2u(38u,37u),
vec2u(37u,35u),
vec2u(24u,38u),
vec2u(38u,35u),
vec2u(35u,24u),
vec2u(38u,27u),
vec2u(27u,37u),
vec2u(37u,38u),
vec2u(37u,39u),
vec2u(39u,33u),
vec2u(33u,37u),
vec2u(37u,40u),
vec2u(40u,39u),
vec2u(39u,37u),
vec2u(27u,40u),
vec2u(40u,37u),
vec2u(37u,27u),
vec2u(40u,30u),
vec2u(30u,39u),
vec2u(39u,40u),
vec2u(39u,31u),
vec2u(31u,33u),
vec2u(33u,39u),
vec2u(39u,41u),
vec2u(41u,31u),
vec2u(31u,39u),
vec2u(30u,41u),
vec2u(41u,39u),
vec2u(39u,30u),
vec2u(41u,18u),
vec2u(18u,31u),
vec2u(31u,41u),
vec2u(34u,19u),
vec2u(19u,21u),
vec2u(21u,34u),
vec2u(34u,17u),
vec2u(17u,19u),
vec2u(19u,34u),
vec2u(18u,17u),
vec2u(17u,34u),
vec2u(34u,18u),
vec2u(17u,5u),
vec2u(5u,19u),
vec2u(19u,17u),
vec2u(36u,22u),
vec2u(22u,24u),
vec2u(24u,36u),
vec2u(36u,20u),
vec2u(20u,22u),
vec2u(22u,36u),
vec2u(21u,20u),
vec2u(20u,36u),
vec2u(36u,21u),
vec2u(20u,4u),
vec2u(4u,22u),
vec2u(22u,20u),
vec2u(38u,25u),
vec2u(25u,27u),
vec2u(27u,38u),
vec2u(38u,23u),
vec2u(23u,25u),
vec2u(25u,38u),
vec2u(24u,23u),
vec2u(23u,38u),
vec2u(38u,24u),
vec2u(23u,14u),
vec2u(14u,25u),
vec2u(25u,23u),
vec2u(40u,28u),
vec2u(28u,30u),
vec2u(30u,40u),
vec2u(40u,26u),
vec2u(26u,28u),
vec2u(28u,40u),
vec2u(27u,26u),
vec2u(26u,40u),
vec2u(40u,27u),
vec2u(26u,11u),
vec2u(11u,28u),
vec2u(28u,26u),
vec2u(41u,16u),
vec2u(16u,18u),
vec2u(18u,41u),
vec2u(41u,29u),
vec2u(29u,16u),
vec2u(16u,41u),
vec2u(30u,29u),
vec2u(29u,41u),
vec2u(41u,30u),
vec2u(29u,8u),
vec2u(8u,16u),
vec2u(16u,29u));
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 if(!isMainCamera){c.at=camera.at-camera.forward;return c;}
 let e=pulseSegments[i%240u];
 let midpoint=vec3f(fieldPulse_cx(k),fieldPulse_cy(k),fieldPulse_cz(k));
 let radius=fieldPulse_reach(k);
 let p0=midpoint+pulseNodes[e.x]*radius;
 let p1=midpoint+pulseNodes[e.y]*radius;
 let a=p0-camera.at;let b=p1-camera.at;
 let z0=dot(a,camera.forward);let z1=dot(b,camera.forward);
 if(max(z0,z1)<=0.||camera.fov<=0.){return c;}
 // Unnormalized projected derivative, also valid at near-plane crossings.
 let tangent=z0*b-z1*a;
 let perp=vec2f(-dot(tangent,camera.up),dot(tangent,camera.right));
 let norm2=dot(perp,perp);
 if(norm2<1.e-16){return c;}
 let side=perp*inverseSqrt(norm2);
 let j=v.vertexIndex;
 let second=j==1u||j==2u||j==4u;
 let positive=j==2u||j==4u||j==5u;
 // The one-pixel diameter plus the four sample offsets fits inside
 // a conservative two-pixel strip. Only covered samples contribute.
 let z=select(z0,z1,second);
 let width=2.*tan(.5*camera.fov)*z/max(1.,camera.resolution.y);
 // The ratio interpolates linearly in screen space, even in perspective.
 c.edge=vec4f(select(-z,z,positive),z,side.x,-side.y);
 c.at=select(p0,p1,second)+select(-width,width,positive)*(camera.right*side.x+camera.up*side.y);
 c.opacity=fieldPulse_fade(k);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let dist=c.edge.x/max(1.e-7,c.edge.y);
 var hits=0.;
 for(var i=0u;i<4u;i++){
  let r=dist+dot(c.edge.zw,fieldSample(i));
  hits+=select(0.,1.,abs(r)<.5);
 }
 if(hits==0.){discard;}
 // Two directed copies and two transparent sides hit the same samples.
 // Resolve their combined opacity once, then split it between four draws.
 let b=1.-c.opacity;
 let ink=1.-sqrt(sqrt(mix(1.,b*b*b*b,hits*.25)));
 return vec4f(fieldColor(vec3f(119.,250.,255.)/255.)*ink,ink);
}
`;
