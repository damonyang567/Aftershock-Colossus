// A short-lived local effect. The action clock is in the same bank as
// the body, so a guest never replays the burst on a late packet or join.
import {placement} from './placement.js';
export function clearRubble(g){
 if(placement(g.rubble))destroy(g.rubble);
 g.rubble=null;
}
export function scatter(g){
 const q=g.excavation;
 if(!q||q.age>=1.15){clearRubble(g);return;}
 // A concealed retreat reverses when a survivor rounds the corner.
 // Use the same phase and scatter pattern on either side of that turn.
 const at=placement(g.rubble),clock=Math.min(1,(q.action===11?q.time:q.age)/1.15);
 if(at){
  // A shot can shove the body. The split in the deck stays behind.
  if(at.space!==1)at.space=1;
  g.rubble.color.l=clock;
  return;
 }
 const key=(g.id%44)*8+(q.deck?1:0)+(g.scale>1.2?2:0);
 g.rubble=spawn({'outbreak/visual/rubble':true,at:[1,q.x,q.y,q.z],size:[3,2,3],color:[clock,.1,key]});
}
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const bounds=[4,3,4];
export const vertexCount=24;
export const instances=44;
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const shader=`
struct VertexOutput{at:vec3f,ink:vec4f,uv:vec2f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let seed=u32(round(color_h(k)));
 let deck=(seed&1u)!=0u;
 let big=select(1.,1.32,(seed&2u)!=0u);
 let age=color_l(k)*1.15;
 let r=hash(i,seed+4571u);
 let lip=i<=11u;
 let angle=6.283185*select(r.x,(f32(i)+r.x*.81)/11.,lip);
 let lateral=vec3f(cos(angle),0.,sin(angle));
 let crosswise=vec3f(-lateral.z,0.,lateral.x);
 let up=vec3f(0.,1.,0.);
 let origin=vec3f(at_x(k),at_y(k),at_z(k));
 let n=v.vertexIndex;
 let grit=select(vec3f(.27,.19,.115),vec3f(.24,.29,.325),deck);
 let base=mix(grit,select(vec3f(.47,.392,.285),vec3f(.58,.55,.415),deck),r.w*r.w);
 let group=select(0.,.235,i%3u==1u)+select(0.,.39,i%3u==2u);
 let start=group+.067*r.z;
 let t=max(0.,age-start);
 let vanish=1.-smoothstep(.76+.14*r.z,1.14,age);
 if(i>=34u){
  if(n>=6u||age<=start){o.at=camera.at-camera.forward;return o;}
  let uv=vec2f(select(-1.,1.,n==1u||n==4u||n==5u),select(-1.,1.,n==2u||n==3u||n==5u));
  let centre=origin+big*(lateral*(.13+t*(.43+.56*r.z))+up*(.052+t*(.22+.27*r.y)));
  let radius=big*(.075+.168*r.y+.21*t);
  o.at=centre+radius*(camera.right*uv.x+camera.up*uv.y*.52);
  o.uv=uv;
  let opacity=.29*vanish*smoothstep(0.,.09,t)*(1.-smoothstep(.16,.71,t));
  o.ink=vec4f(mix(base,vec3f(.71,.64,.51),.49),opacity);
  return o;
 }
 // A dark torn edge under the loose chips helps seat the body in the
 // surface. It shares this draw call and tests against scene depth.
 if(i==0u){
  let a=.7853982*f32(n/3u+select(0u,1u,n%3u==2u))+r.x;
  let ray=vec2f(cos(a),sin(a))*select(1.,0.,n%3u==0u);
  let spread=big*(.62+.16*ray.x*ray.y)*smoothstep(0.,.063,age);
  o.at=origin+vec3f(spread*ray.x,.004,spread*ray.y);
  o.uv=ray;
  o.ink=vec4f(.009,.007,.005,.96*vanish);
  return o;
 }
 // Small chips leap from the hand and shoulder strikes, spin in
 // flight, bounce once and skid to rest.
 let phase=select(t,age,lip);
 let begin=smoothstep(0.,.047,phase);
 let speed=select(1.43+1.77*r.w,.24+.37*r.z,lip);
 let land=speed/4.905;
 let jump=min(phase,land);
 let after=max(0.,phase-land);
 let bounce=min(after,.24*land);
 let altitude=jump*(speed-4.905*jump)+bounce*(speed*.24-4.905*bounce);
 let run=select(.18+.084*r.z+(.47+.83*r.y)*(jump+.52*bounce),.271+.15*r.z,lip);
 let radius=select(.022+.044*r.y,.079+.060*r.y,lip)*begin*vanish;
 let centre=origin+big*(lateral*run+up*(altitude+radius*.27));
 let q=n/3u;
 let m=n%3u;
 // A peeled surface has a broad face and a thin exposed edge. Smaller
 // moving fragments tumble, the torn lip hinges outward on impact.
 let spin=select(angle+(jump+bounce)*(6.+12.*r.z),-(.21+.65*r.w)*begin,lip);
 let sinA=sin(spin);let cosA=cos(spin);
 let u=cosA*lateral+sinA*up;
 let w=cosA*up-sinA*lateral;
 if(lip||deck){
  // Eight triangles form a broken plate, including its three cut edges.
  let rim=q>=2u;
  let half=(q&1u)==1u;
  let side=select(half,select(m==2u,m!=1u,half),rim);
  let corner=select(m,((q/2u+2u)+select(0u,1u,m==1u||(half&&m==2u)))%3u,rim);
  let wedge=select(select(vec2f(-.87,-.69),vec2f(1.14,-.36),corner==1u),vec2f(.49-r.z,1.07),corner==2u);
  let thick=select(.235,.112+.088*r.x,deck);
  let board=deck&&r.z<.675;
  var form=u*wedge.x+crosswise*wedge.y*(.65+.59*r.w)+w*select(thick,-thick,side);
  if(board&&lip){
   let end=select(-1.,1.,side);
   let taper=select(1.16,.96,corner==1u);
   let beam=select(taper+(r.x-.66)*end,-1.09+end*.18,corner==2u);
   form=u*beam*(1.23+.37*r.y)+crosswise*end*(.35+.42*r.w)+w*select(.12,-.22,corner==1u);
  }
  o.at=centre+big*radius*form;
  o.at.y=max(origin.y+.007,o.at.y);

  let tint=select(base*.67,mix(vec3f(.185,.074,.026),vec3f(.47,.248,.104),r.y),board);
  let face=select(!rim,q>=6u,board&&lip);
  let shade=select(1.,select(.62,1.06,side),lip);
  let lum=shade*select(select(.38,.60,half),.6+.4*max(.0,w.y),face);
  o.ink=vec4f(tint*(.44+.58*r.y)*lum,1.);
  o.uv=vec2f(0.);
  return o;
 }
 let axis=select(1.,-1.,q>=4u);
 let side=select(-1.,1.,(q&1u)==1u);
 let fore=select(-1.,1.,(q&2u)==2u);
 let a=w*axis*.71;
 let b=u*side*(.78+.36*r.z);
 let c=crosswise*fore*(.47+.51*r.w);
 let offset=select(select(a,b,m==1u),c,m==2u);
 o.at=centre+big*radius*offset;
 o.at.y=max(origin.y+.003,o.at.y);
 let norm=normalize(a+b+c);
 let light=.48+.38*norm.y+.19*norm.x+.19*norm.z;
 o.ink=vec4f(base*(.54+.84*r.y)*max(.16,light),1.);
 o.uv=vec2f(0.);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let alpha=c.ink.w*(1.-smoothstep(.12,1.,dot(c.uv,c.uv)));
 return vec4f(aerial(c.ink.rgb,c.at)*alpha,alpha);
}
`;
