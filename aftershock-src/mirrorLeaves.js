import {lengthOf} from './coverage.js';
// The sprays that coverage.js has found for a mirror, or for the cube of the
// street, in a plain light.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=4;
export const instances=lengthOf('mirrorSprays');
spawn({mirrorLeaves:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{at:vec3f,uv:vec2f,@interpolate(flat) colour:vec3f,@interpolate(flat) choice:f32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 let list=mirrorHere()*4u-16u;
 if(index>=seenTotal[list+3u]){return VertexOutput(camera.at-camera.forward,vec2f(0.),vec3f(0.),0.);}
 let found=mirrorSprays[seenTotal[list+2u]+index];let spray=found&0xfffffu;
 let pack=cityFxGreen[spray/10u];
 let scale=sqrt(f32(shootCount(pack.w))/f32(found>>20u));
 let s=sprayCorner(pack,spray/10u,spray%10u,v.vertexIndex%4u,scale);
 return VertexOutput(s.at,s.uv,s.baseG,s.gradeG.x);
}
fn intoSilver(c:VertexOutput)->vec4f{
 let d=length(camera.at-c.at);
 if(d<2.78||blade(c.uv,c.choice).x>1.){discard;}
 let gain=.43+.72*sunlightPower()*sunlit(c.at,vec3f(0.,1.,0.));
 return vec4f(c.colour*gain*(1.-.87*nightfall()),d);
}
fn inWindow(c:VertexOutput)->vec4f{
 if(blade(c.uv,c.choice).x>1.){discard;}
 return vec4f(c.colour*(.42+.86*sunlit(c.at,vec3f(0.,1.,0.)))*(1.-.87*nightfall()),1.);
}
fn inPool(c:VertexOutput)->vec4f{return inWindow(c);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
