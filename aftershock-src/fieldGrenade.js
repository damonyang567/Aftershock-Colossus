// A local steel body with an amber fuze, swept by the shared hand.
// Its flight is visual only. The contact is part of the same bank as
// the cooldown, and the actual burst comes from the world solver.
export const local=true;
export const pointerEvents='none';
export const schema={age:'f32'};
export const bounds=[.23,.23,.23];
export const vertexCount=10*9*6;
export const pipeline={cullMode:'none'};
export const shader=`
struct VertexOutput{at:vec3f,n:vec3f,tint:vec3f,light:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let index=v.vertexIndex;
 let band=index/60u;
 let corner=index%6u;
 let around=index/6u%10u+select(0u,1u,corner==1u||corner==2u||corner==4u);
 let h=band+select(0u,1u,corner==2u||corner>=4u);
 let profile=array<vec2f,10>(vec2f(.0,-.076),vec2f(.044,-.073),vec2f(.061,-.042),
  vec2f(.062,.027),vec2f(.06,.043),vec2f(.048,.054),vec2f(.025,.060),
  vec2f(.023,.084),vec2f(.021,.088),vec2f(.0,.089));
 let age=fieldGrenade_age(k);
 let angle=f32(around)*.628318531+age*4.;
 let sinX=sin(age*11.2);let cosX=cos(age*11.2);
 let p=profile[h];
 let ring=vec3f(cos(angle)*p.x,p.y,sin(angle)*p.x);
 let local=vec3f(ring.x,cosX*ring.y-sinX*ring.z,sinX*ring.y+cosX*ring.z);
 o.at=toWorld(local,k);o.n=normalize(local);
 let metal=band>=5u;
 o.tint=select(vec3f(.058,.083,.043),vec3f(.25,.235,.18),metal);
 o.light=select(.0,1.,band==3u||band==7u);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let n=normalize(c.n);
 let l=max(.0,dot(n,vec3f(-.394,.811,-.433)));
 let v=normalize(camera.at-c.at);
 let rim=pow(1.-abs(dot(v,n)),3.);
 let glint=pow(max(.0,dot(n,normalize(v+vec3f(-.394,.811,-.433)))),28.);
 let result=c.tint*(.52+1.4*l)+vec3f(.3,.37,.4)*rim+vec3f(.71,.59,.41)*glint;
 return vec4f(mix(result,vec3f(2.1,.57,.023),c.light),1.);
}
`;
