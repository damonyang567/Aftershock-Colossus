// The finished city in the picture: cityPaint.js has painted it.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const vertexCount=3;
export const pipeline={topology:"triangle-list"};
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f}
struct Painted{@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{return VertexOutput(fullscreen(v.vertexIndex));}
fn fragment(c:VertexOutput)->Painted{
 let px=vec2i(c.to.xy);
 let light=textureLoad(paintedCity,px,0);
 if(light.a==0.){discard;}
 return Painted(vec4f(light.rgb,select(fixedWallCoverage(),1.,light.a<0.)),textureLoad(cityKeyDepth,px,0));
}
`;
