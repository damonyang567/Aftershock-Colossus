// Curtain strips leave the lip horizontally. Their vertical spacing
// increases with fall time so foam and entrained air accelerate with
// the sheet. The spray uses separate paths from the plunge pool.
import {state as s} from './state.js';
export const schema={count:'u32',age:'f32'};
export const instances='tideFalls_count';
// A strip covers 32 vertically adjacent cells. The same 66 slots
// can hold 11 separate spray quads with degenerate connectors.
export const vertexCount=66;
export const bounds=[80,80,84];
export const local=true;
export const pointerEvents='none';
export const pipeline={topology:'triangle-strip',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
export function step(t,dt){
 const age=Math.fround(s.status?.tide?.age??-1);
 // The small outlets fade beneath the flood at 1.6 seconds.
 const count=s.game!==4?0:age<0?29:age<1.6?274:245;
 if(t.tideFalls.count!==count)t.tideFalls.count=count;
 if(t.tideFalls.age!==age)t.tideFalls.age=age;
}
export const shader=`
struct VertexOutput{at:vec3f,st:vec2f,crown:vec4f}
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
 var o:VertexOutput;
 let age=tideFalls_age(k);
 let t=camera.time;
 let j=v.vertexIndex%66u;
 let row=instance+select(0u,29u,age>=1.6);
 let small=row<29u;
 let strip=select(row-29u,row,small);
 let mist=select(strip>=192u,strip>=20u,small);
 let full=smoothstep(.0,1.6,age);
 let yPool=-1.2+4.82*smoothstep(.62,1.64,age);
 // Once the leading surge passes, less head remains over the sill.
 let settled=smoothstep(6.,20.,age);
 o.at=camera.at-camera.forward;
 if(mist){
  // Repeat the endpoints to make both triangles between quads flat.
  let quadId=(strip-select(192u,20u,small))*11u+j/6u;
  if(quadId>=select(576u,96u,small)){return o;}
  let corner=clamp(j%6u,1u,4u)-1u;
  let uv=vec2f(f32(corner&1u),f32(corner>>1u));
  let sheet=quadId+select(6144u,480u,small);
  let i=sheet+select(576u,0u,small);
  let left=select(-1.,1.,(sheet&1u)!=0u);
  // An expanding broken collar of foam follows each outlet current.
  // Give the near side a little more travel than the upstream side.
  if(small && sheet>=564u){
   let phase=fract(t*.45+f32((sheet-564u)/2u)/6.);
   let local=uv*2.-1.;
   let radius=1.44+3.34*phase;
   o.at=vec3f(left*3.25+local.x*radius,-1.11+.083*(1.-phase),-90.74+phase*3.6+local.y*radius*1.35);
   o.st=local;
   o.crown=vec4f(3.,(1.-full)*(1.-phase)*smoothstep(0.,.19,phase),phase,left);
   return o;
  }
  let dice=rainDice(i+4173u);
  let drift=rainDice(i+97511u);
  let life=fract(t*(.57+.34*dice.x)+dice.y);
  let peeling=!small && drift.w>.35;
  let launch=drift.x*.62+.22;
  let q=launch+life*(1.-launch);
  let arrival=select(1.54,1.95*q,peeling);
  if(!small && age<=arrival){return o;}
  let a=dice.z*6.2831853;
  let size=select(1.16-.18*settled,.53,small);
  let origin=select(vec3f((drift.z-.5)*26.,yPool,-82.+7.*(dice.w-.5)),vec3f(left*3.25,yPool,-90.6),small);
  let offset=vec3f(cos(a)*life*8.,life*(1.-life)*(10.+dice.w*16.),sin(a)*life*8.+life*3.);
  let bead=dice.x>.32;
  let radius=select((1.26+3.48*life)*(.71+dice.z),.046+.14*dice.z,bead)*size;
  let local=uv*2.-1.;
  // Separate filaments lift away from the falling sheet, striking
  // the air on either bank before curling back into the plunge pool.
  let bank=left*(4.35+drift.z*3.65+q*q*8.1+life*(1.-life)*(10.2-3.*settled));
  let gust=cloudN(vec2f(left*2.1+q*3.6,t*.72-q*2.))-.5;
  let arc=vec3f(bank+offset.x*.51+gust*3.1,mix(41.9,yPool,q*q)+offset.y*.27,-103.+q*(21.+dice.y*6.));
  let spread=select(origin+offset*size,arc,peeling);
  let trail=select(1.,1.2+1.25*q,bead && peeling);
  let face=camera.right*(local.x-local.y*left*(trail-1.)*.28)+camera.up*local.y*trail;
  o.at=spread+face*radius;
  o.st=local;
  let fade=select(smoothstep(arrival,arrival+.29,age),1.-full,small)*smoothstep(0.,.14,life);
  let alpha=fade*(1.-life)*select(.34,.91,bead);
  o.crown=vec4f(2.,alpha,dice.y,life);
  return o;
 }
 // Three overlapping lobes have different exit speeds and widths.
 let band=select(strip/64u,strip/10u,small);

 let column=select(strip%32u,strip%10u,small);
 let base=select(((strip/32u)&1u)*32u,0u,small);
 let sampleIndex=select(j,min(49u,j),small);
 let u=f32(column+(sampleIndex&1u))*select(.0625,.2,small)-1.;
 let path=f32(base+(sampleIndex>>1u))/select(64.,24.,small);
 let layer=select(2.-f32(band),f32(band),small);
 let high=select(42.32-10.1*layer-layer*u*(2.1+u),7.96-.44*u*u,small);
 let startZ=select(-102.7,-97.45,small);
 let reachZ=select(23.6-3.2*layer-2.1*settled,7.54,small);
 let head=select(0.,select(-3.25,3.25,band>0u),small);
 let speed=select(1.95-layer*.24,1.1,small);
 let q=path*select(clamp((age-layer*.11)/speed,0.,1.),1.,small);
 let flowTime=q*speed-t;
 let width=select(7.9-layer*(.24+1.38*(1.-smoothstep(.0,.47,q))),1.15,small);
 // The cracked shoulders feed two sweeping fans into the throat.
 // A narrower waist flares again over the rubble at the base.
 let waist=4.*q*(1.-q);
 let spread=select(q*q*(7.36+layer*2.1-1.36*settled)-1.16*waist,q*q*1.05,small);
 let phase=u*select(7.9-layer*.24,1.15,small)+layer*17.7;
 // The broad eddies carry smaller streamers with them. Phase is
 // attached to the accelerating water, so no texture slides uphill.
 let roll=cloudN(vec2f(phase*.32,flowTime*2.3+phase*.13))-.5;
 let rough=vec2f(cloudN(vec2f(phase*.78+roll,flowTime*4.)),cloudN(vec2f(phase*1.21+12.,flowTime*5.4+roll)))-.5;
 let fringe=smoothstep(.58,1.,abs(u));
 let f=select(1.,.22,small);
 let curl=mix(.26,1.,q);
 let crossFlow=select((layer-1.)*waist*2.75,0.,small);
 let x=head+crossFlow+u*(width+spread)+f*curl*(roll*(3.8+fringe*3.8)+rough.x*(1.9+fringe*2.9));
 let z=startZ+q*reachZ+f*curl*(rough.y*3.5+roll*7.1-fringe*1.73);
 let y=mix(high,yPool-1.8,q*q)+f*(rough.x+roll)*(.56+2.45*q);
 o.at=vec3f(x,y,z);
 o.st=vec2f(phase,flowTime*13.);
 o.crown=vec4f(q,abs(u),select(1.,full-1.,small),rough.y*.35+roll*.65+.5);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.st;
 let a=c.crown;
 let light=mix(vec3f(1.,1.02,1.015),vec3f(.12,.22,.32),nightfall());
 if(a.x>2.5){
  if(dot(p,p)<.065){return vec4f(0.);}
  let rake=cloudN(p*4.7+vec2f(2.3*a.z,6.1*a.w));
  let flake=cloudN(p*14.3+vec2f(rake*2.1,12.*a.z));
  let radial=length(p)+.24*(rake-.5)+.09*(flake-.5);
  let ring=1.-smoothstep(.04,.27,abs(radial-.71));
  let alpha=ring*a.y*smoothstep(.23,.67,.63*rake+.37*flake);
  return vec4f(light*vec3f(.77,1.08,1.13)*alpha,alpha);
 }
 if(a.x>1.5){
  let r2=dot(p,p);
  if(r2>1.251){return vec4f(0.);}
  let noise=cloudN(p*3.91+a.z*26.+a.w);
  let radial=r2+.41*(noise-.34);
  if(radial>1.111){return vec4f(0.);}
  let wisp=cloudN(p*8.2+vec2f(a.z*41.+1.6*noise,-a.w*2.1));
  let mask=1.-smoothstep(.04,1.,radial+.27*(wisp-.41));
  let opacity=mask*a.y*(.36+.65*noise+.38*wisp);
  return vec4f(light*vec3f(.86,.978,1.1)*opacity,opacity);
 }
 let eddy=cloudN(p*vec2f(.37,.31)+vec2f(.6*a.w,p.x*.12));
 let seam=cloudN(p*vec2f(.91,.66)+vec2f(eddy*1.7,-eddy*.71));
 let folded=p+vec2f(eddy+seam*.44,eddy*.93-seam);
 let veins=cloudN(folded*vec2f(2.7,1.13));
 let detail=cloudN(folded*vec2f(6.47,2.82)+veins*1.38);
 let ripple=cloudN(folded*vec2f(13.21,7.3)+detail*1.07);
 // Air pockets spread perpendicular to the fall. The warped,
 // rotated coordinates avoid repeating stripes on long drops.
 let boil=cloudN(vec2f(p.x*2.83+p.y*2.31,p.x*3.64-p.y*2.94)+vec2f(veins,eddy)*2.3);
 // Coherent ridges survive at distance while the smaller entrained
 // bubbles break them apart as the player approaches the dam.
 let rope=cloudN(vec2f(p.x*1.17+eddy*1.8+boil*.21,p.y*.19+seam*.45));
 let froth=seam*.18+veins*.19+detail*.14+ripple*.12+a.w*.1+boil*.13+rope*.14;
 let twin=select(0.,1.,a.z<0.);
 let air=smoothstep(.36,.73,froth+.084*a.x+.105*a.y+.072*twin);
 let shade=.37+.42*eddy+.36*a.w+.23*rope+.134*twin;
 let blue=mix(vec3f(.016,.12,.16),vec3f(.22,.52,.58),seam);
 let foam=mix(vec3f(.49,.71,.77),vec3f(1.56,1.53,1.4),detail*.62+ripple*.38);
 let flecks=smoothstep(.67,.92,.45*boil+.27*ripple+.28*detail);
 let rim=smoothstep(.59,.84,rope*.46+boil*.27+veins*.27);
 let color=(mix(blue,foam,air)*shade+vec3f(.91,.91,.83)*flecks+vec3f(.57,.51,.39)*rim)*light;
 let edge=a.y+.47*(.53-froth)+.19*(.5-eddy);
 let alpha=abs(a.z)*(1.-smoothstep(.72,1.,edge))*(.89+.1*air);
 return vec4f(color*alpha,alpha);
}
`;
