// Three small flights follow the harbour breeze, the upstream bend and
// the thermal over the bridge. Their paths stay in the open channel.
import {state as s} from './state.js';
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const instances=8;
export const attributes={plumage:'float32x3'};
export function step(t){
 const flying=s.game===4;
 if(t.riptideGulls!==flying)t.riptideGulls=flying;
}
export function mesh(m){
 const milk=[.93,.94,.93],grey=[.47,.52,.58],ink=[.021,.025,.032],bill=[.97,.48,.037];
 const v=(p,c)=>m.vertex(p[0]*.5,p[1]*.5,p[2]*.5,...c);
 const tri=(a,b,c,t)=>{v(a,t);v(b,t);v(c,t);};
 const quad=(a,b,c,d,t)=>{tri(a,b,c,t);tri(a,c,d,t);};
 // Longitudinal sections run from the rump to the crown and hooked bill.
 let prev;
 for(const [z,y,r,h] of [[-.2,.018,.028,.024],[-.05,0,.074,.069],[.1,-.004,.067,.077],[.18,.029,.047,.044],[.222,.038,.053,.053],[.263,.032,.027,.023],[.324,.022,.009,.015],[.332,.009,.003,.005]]){
  const row=[];
  for(let i=0;i<8;i++){
   const a=i*Math.PI*.25;
   row.push([r*Math.sin(a),y+h*Math.cos(a),z]);
  }
  if(prev)for(let i=0;i<8;i++){
   const j=(i+1)%8;
   quad(prev[i],prev[j],row[j],row[i],z>.27?bill:z<.11&&(i===0||i===7)?grey:milk);
  }
  prev=row;
 }
 for(const sign of [-1,1]){
  quad([0,.026,-.118],[sign*.053,.024,-.111],[sign*.117,.042,-.282],[0,.046,-.309],milk);
  // Flight feathers taper aft beyond the wrist. The camber ridge
  // separates the shaded trailing vane from the sunlit leading edge.
  let last;
  for(const [x,y,front,back] of [[.035,.038,.105,-.129],[.21,.062,.096,-.098],[.36,.086,.137,-.057],[.49,.061,.087,-.088],[.594,.035,.012,-.12],[.687,.016,-.082,-.154],[.756,.012,-.176,-.18]]){
   const q=[[x*sign,y,front],[x*sign,y+.019,front*.62+back*.38],[x*sign,y-.008,back*.83+front*.17],[x*sign,y-.013,back]];
   if(last)for(let j=0;j<3;j++)quad(last[j],last[j+1],q[j+1],q[j],x>.6?ink:j===2?milk:grey);
   last=q;
  }
  for(let j=0;j<4;j++){
   const x=.57+.036*j,y=.028-.007*j,z=-.079-.019*j;
   tri([sign*x,y,z],[sign*(x+.052),y-.008,z-.012],[sign*(x+.068),y-.026,z-.079],ink);
  }
 }
}
export const shader=`
struct VertexOutput{at:vec3f,feather:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let t=camera.time;
 let seed=hash(i,7813u);
 let bay=i<3u;
 let span=i>=6u;
 let seq=f32(i%3u);
 let freq=select(select(.33,.395,span),-.365,bay);
 let angle=t*freq+select(select(.82,4.6,span),1.65,bay)+seq*.38+seed.x*.16;
 let a=sin(angle);let b=cos(angle);
 let rx=select(select(10.,11.,span),19.,bay)+seq*1.38;
 let rz=select(select(29.,20.,span),16.,bay)+seq*.89;
 let lift=sin(t*.61+seed.z*6.28);
 let center=vec3f(rx*a,select(select(13.,28.,span),9.,bay)+seq*1.89+lift*1.25,select(select(-37.,27.,span),110.,bay)+rz*b);
 let velocity=vec3f(rx*b*freq,.7625*cos(t*.61+seed.z*6.28),-rz*a*freq);
 let forward=normalize(velocity);
 let side=normalize(vec3f(forward.z,0.,-forward.x));
 let level=cross(forward,side);
 // Roll into turns in proportion to centripetal acceleration.
 let bank=atan(freq*freq*freq*rx*rz/(9.81*length(velocity)));
 let right=side*cos(bank)-level*sin(bank);
 let up=level*cos(bank)+side*sin(bank);
 let burst=smoothstep(.19,.73,sin(t*(.986+.19*seed.z)+seed.y*6.28)+.21*lift);
 let beat=t*(19.4+1.18*seed.x)+seed.w*6.28;
 let p=v.at*2.;
 let inner=min(.314,max(0.,abs(p.x)-.046));
 let outer=max(0.,abs(p.x)-.36);
 let shoulder=.077+.67*burst*sin(beat);
 let wrist=-.092+.9*burst*sin(beat-.76);
 let lateral=sign(p.x)*(min(.046,abs(p.x))+inner*cos(shoulder)+outer*cos(wrist));
 let rise=p.y+inner*sin(shoulder)+outer*sin(wrist)-.013*burst*sin(beat);
 var o:VertexOutput;
 o.at=center+(right*lateral+up*rise+forward*(p.z-.061*outer*burst))*(.91+.12*seed.w);
 o.feather=v.plumage;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let key=max(0.,dot(c.normal,cityFxSun.xyz))*sunlightPower();
 let light=mix(vec3f(.39,.46,.54)+key*vec3f(1.15,.98,.78),vec3f(.042,.055,.082),nightfall());
 return vec4f(aerial(c.feather*light,c.at),1.);
}
`;
