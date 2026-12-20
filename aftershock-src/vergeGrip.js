// The hand is lit independently of world shadows. Geometry and the pulse
// on the ember use the same origin, so no depth or timing correction is needed.
import {breath,cut} from './outbreak/camera/vergePose.js';
import {bikeDFG} from './outbreak/camera/vergeTable.js';
export const detailRange=[1,1];
export const schema={groups:"u32"};
export const local=true;
export const pointerEvents="none";
export const instances="vergeGrip_groups";
export const vertexCount=96;
export const buffers={bwVergeCut:cut,bwVergePose:breath,bikeDFG};
export const pipeline={cullMode:"back"};
export const shader=`
var<storage,read> bwVergeCut:array<u32>;
var<uniform> bwVergePose:array<vec4f,52>;
// Through the source's independent 57-degree lens. As with tableau, map
// camera depth into the near field and restore the material coordinates
// after interpolation. Nothing is rendered by secondary cameras.
fn bwVergeProject(p:vec3f)->vec3f{
 let scale=tan(.5*camera.fov)/tan(.4974188368);
 return camera.at+camera.right*p.x*scale+camera.up*p.y*scale-camera.forward*p.z;
}
fn bwVergeWeight(p:vec3f)->f32{return 1./(168.+6.*max(0.,-p.z));}
struct VertexOutput {at:vec3f, axis:vec3f, paint:vec3f, part:f32, source:vec3f, weight:f32}
fn bwVergeXYZ(i:u32)->vec3f{
 return bitcast<vec3f>(vec3u(bwVergeCut[i],bwVergeCut[i+1u],bwVergeCut[i+2u]));
}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 let index=96u*i+v.vertexIndex;
 if(!isMainCamera||camera.fov<=0.||index>=u32(bwVergePose[6].y)){c.at=camera.at-camera.forward;return c;}
 let pair=bwVergeCut[u32(bwVergePose[6].x)+(index>>1u)];
 let j=10u*((pair>>(16u*(index&1u)))&65535u);
 c.part=bitcast<f32>(bwVergeCut[j+9u]);
 let localP=bwVergeXYZ(j)+select(vec3f(0.),vec3f(-71.,34.,-76.),c.part>.5);
 let axes=mat3x3f(bwVergePose[1].xyz,bwVergePose[2].xyz,bwVergePose[3].xyz);
 let p=axes*localP+bwVergePose[4].xyz;
 c.weight=bwVergeWeight(p);c.source=p*c.weight;
 c.at=bwVergeProject(c.source);
 c.axis=(axes*bwVergeXYZ(j+3u))*c.weight;
 c.paint=bwVergeXYZ(j+6u)*c.weight;
 return c;
}
var<uniform> bikeDFG:array<vec4f,128>;
fn bwScatterPair(x:u32,y:u32)->vec2f{
 let row=bikeDFG[(x>>1u)+8u*y];
 return select(row.xy,row.zw,(x&1u)!=0u);
}
fn bikeLookup(gloss:f32,angle:f32)->vec2f{
 let point=clamp(vec2f(gloss,angle)*16.-.5,vec2f(0.),vec2f(15.));
 // The original RG16F sampler uses eight fractional bits for each weight.
 let f=floor(fract(point)*256.+.5)/256.;let lo=vec2u(point);let hi=min(lo+1u,vec2u(15u));
 let a=mix(bwScatterPair(lo.x,lo.y),bwScatterPair(hi.x,lo.y),f.x);
 let b=mix(bwScatterPair(lo.x,hi.y),bwScatterPair(hi.x,hi.y),f.x);
 return quantizeToF16(mix(a,b,f.y));
}
fn fragment(c:VertexOutput)->vec4f{
 let n=normalize(c.axis);
 let paint=c.paint/max(c.weight,1.e-8);
 let normalView=normalize(-c.source);
 let slope=max(abs(dpdx(n)),abs(dpdy(n)));
 let rough=min(1.,.84+max(slope.x,max(slope.y,slope.z)));
 if(c.part>.5){return vec4f(bwVergePose[5].rgb,1.);}
 let direction=normalize(vec3f(-1.,2.,1.));
 let cosV=clamp(dot(n,normalView),0.,1.);
 let fab=bikeLookup(rough,cosV);
 let ess=fab.x+fab.y;
 let single=.04*fab.x+fab.y;let avg=.04+.96*.047619;
 let multi=single*avg/(1.-(1.-ess)*avg)*(1.-ess);
 let lambert=.3183098862*paint;
 let sky=mix(vec3f(.300543794,.20863687,.141263291),vec3f(.879622397,1.,1.),n.y*.5+.5)*1.33;
 let fill=sky*lambert*(1.-single-multi);
 let direct=vec3f(1.,.737910409,.49102085)*2.4;
 let nl=clamp(dot(n,direction),0.,1.);
 let h=normalize(direction+normalView);
 let nh=clamp(dot(n,h),0.,1.);let vh=clamp(dot(normalView,h),0.,1.);
 let alpha=rough*rough;let a2=alpha*alpha;
 let v=.5/max(1.e-6,nl*sqrt(a2+(1.-a2)*cosV*cosV)+cosV*sqrt(a2+(1.-a2)*nl*nl));
 let t=nh*nh*(a2-1.)+1.;let d=.3183098862*a2/(t*t);
 let compensate=1.+.04*(1./ess-1.);
 let q=exp2((-5.55473*vh-6.98316)*vh);
 let f=.04*(1.-q)+q;
 let light=fill+nl*direct*(lambert*(.96*(1.-q))+f*(v*d)*compensate);
 return vec4f(light,1.);
}
`;
