import {clearBraid,drawBraid} from './powerBraid.js';
// Last Ride Out's 116 feeder sits low to the ground. Keep the original
// mechanical lever, glass and warning lamp, with a nautical service flange
// on the ship and a countersunk municipal cover on the sidewalk.
import {powerSite,powerNear} from '../power.js';
import {placement} from './placement.js';
import {decode,expandInto} from './cases/model.js';
import {breakerParts,pilotWash,distantGlass} from './breakerParts.js';
import {legend,dial,printBreaker} from './breakerInk.js';
import {lathe,rounded} from '../../games/tube.js';
export const local=true,pointerEvents='none',schema={shape:'u8'};
export const bounds=[1.5,1.5,1.5];
export const attributes={obSupplyAxis:'float32x3',obSupplyDye:'float32x3',obSupplyFace:'float32x4'};
const motion=new Float32Array(8);
export const buffers={obSupply:motion};
export const textures={
 obSupplyPaint:{source:'cdn/value.836d7e772890d03068fd2951f4d2bec6a5fee3790870df6fe1d60b7f929fec90.jpg'},
 obSupplySign:{source:legend},obSupplyDial:{source:dial}
};
function samePoint(v,a,b){
 return v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2];
}
function feeder(m,far){
 // One pair of workspaces for all three streams. Only mesh construction
 // touches the packed data, including when the detail level changes.
 const [countWest,stride]=breakerParts.west,shell=far?9324:countWest;
 const bytes=new Uint8Array(shell*stride),scratch=new Uint8Array(countWest*stride);
 const v=new Float32Array(bytes.buffer);
 for(const stream of [breakerParts.west,breakerParts.westLever,breakerParts.westGlass]){
  const [count,step,data]=stream;
  const end=stream===breakerParts.west?shell:count;
  expandInto(count,decode(data),step,bytes,0,scratch,end);
  const glass=stream===breakerParts.westGlass,lever=stream===breakerParts.westLever;
  function emit(i){
   const j=i*12;
   // The integer part selects the hinge. The fractional part holds the
   // bounce on the casting or a hot stripe on each raised grip rib.
   const face=glass?2:lever?1+(v[j+11]===1?.018:v[j+6]<.42?.19:.055):
    pilotWash(v[j],v[j+1],v[j+2],v[j+4]);
   m.vertex(v[j]/8,v[j+1]/8,v[j+2]/8,v[j+3],v[j+4],v[j+5],v[j+6],v[j+7],v[j+8],v[j+9],v[j+10],v[j+11],face);
  }
  if(glass&&far){distantGlass(emit);continue;}
  // Rounded corners and lathe poles include collapsed triangle pairs.
  // Skip only exact duplicate positions, including on the moving grip.
  for(let i=0;i<end;i+=3){
   const j=i*12;
   if(samePoint(v,j,j+12)||samePoint(v,j,j+24)||samePoint(v,j+12,j+24))continue;
   emit(i);emit(i+1);emit(i+2);
  }
 }
}
function fitting(m,ship,far){
 const color=[[.026,.043,.058],[.084,.133,.146],[.51,.39,.20],ship?[.027,.32,.57]:[.78,.39,.035],[.63,.72,.79]];
 const to={vertex(x,y,z,nx,ny,nz,ink){
  const q=color[ink];
  // The flange inlay and chequered rails pick up the pilot colour.
  m.vertex(x/8,y/8,(z+.5)/8,nx,ny,nz,q[0],q[1],q[2],0,0,0,ink===3?3.22:3);
 }};
 const {turn,block}=lathe(to,true),{pad}=rounded(to);
 if(ship){
  turn(0,0,[[.001,.355],[.015,.352],[.025,.344],[.025,.308],[.032,.301],[.032,0]],1,32,1);
  turn(0,0,[[.026,.306],[.033,.304],[.033,.274]],3,32,1);
  if(!far)for(let j=0;j<12;j++){
   const a=Math.PI/6*j;
   turn(.324*Math.cos(a),.324*Math.sin(a),[[.024,.013],[.033,.013],[.036,.011],[.036,0]],4,6,1,0,true);
  }
 }else{
  pad(0,.012,0,.53,.024,.64,.009,0);
  pad(0,.027,0,.51,.016,.62,.006,1);
  for(const s of [-1,1]){
   block(s*.227,.036,0,.028,.005,.572,3);
   if(!far)for(let j=-5;j<=5;j++)block(s*.227,.039,j*.05,.028,.003,.022,0);
   for(const v of [-1,1])turn(s*.173,v*.269,[[.034,.013],[.04,.012],[.04,0]],2,8,1);
  }
 }
}
export function mesh(m,lod,t){
 const shape=t['outbreak/visual/breaker'].shape,far=!!(shape&1);
 feeder(m,far);
 fitting(m,!!(shape&2),far);
}
const smooth=(x,start,end)=>{
 const f=Math.min(1,Math.max(0,(x-start)/(end-start)));
 return f*f*(3-2*f);
};
let box=null,sign=null,base=null,lit=false,session,activeAt=-Infinity,raisedAt=-Infinity,reading=false;
function hide(){
 clearBraid();
 if(placement(box))destroy(box);
 if(placement(sign))destroy(sign);
 box=sign=base=null;raisedAt=-Infinity;reading=false;
}
export function clearBreaker(){
 hide();session=null;lit=false;activeAt=-Infinity;
}
export function showBreaker(nav,w,p,eye){
 const a=powerSite(nav,w);
 const on=!!w.powerOn,ship=nav?.map===5;
 if(session!==nav||!on){
  activeAt=-Infinity;
  if(nav)nav.powerNotice=0;
 }else if(!lit){
  activeAt=w.time;nav.powerNotice=w.time+3.3;
 }
 lit=on;session=nav;
 if(!a||!p||w.phase==='lost'){if(box||sign)hide();return;}
 const camera=eye||p,d=Math.hypot(camera.x-a.x,camera.y-a.y,camera.z-a.z);
 if(d>=56){if(box||sign)hide();return;}
 if(base&&(base.x!==a.x||base.y!==a.y||base.z!==a.z)||box&&!placement(box))hide();
 const shape=(ship?2:0)+(d>8?1:0);
 printBreaker(on,ship,w.lastCall?.stage);
 if(!box){
  base=a;box=spawn({at:[1,a.x,a.y,a.z],size:[8,8,8],rotation:[0,a.yaw,0],'outbreak/visual/breaker':{shape}});
 }else if(box['outbreak/visual/breaker'].shape!==shape)box['outbreak/visual/breaker'].shape=shape;
 // A single location-specific tag yields to the close interaction.
 // Once lit, the dial and map carry the state. No permanent light board.
 const label=!on&&d>2.73&&d<14;
 if(label&&(!sign||!placement(sign))){
  const ink=ship?'#9beeff':'#ffce79';
  const zone=a.backup?'BACKUP':ship?'PUMP FEED':'YARD FEED';
  sign=spawn({at:[1,a.x,a.y+.96,a.z],text:'⚡ '+zone+'  ·  FREE',
   style:'pointer-events:none;white-space:nowrap;text-align:center;font:900 11px/1.1 sans-serif;letter-spacing:.6px;color:'+ink+';padding:3px 6px;background:#07101bd1;border-bottom:2px solid '+ink+';border-radius:2px;text-shadow:0 1px 2px #000;'});
 }else if(!label&&sign){if(placement(sign))destroy(sign);sign=null;}
 const now=w.time,close=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
 const ready=!on&&close<2.5&&!!powerNear(nav,w,p);
 if(ready&&!reading)raisedAt=now;
 reading=ready;
 const dt=now-raisedAt,age=now-activeAt;
 const rise=ready?1.14*smooth(dt,0,.14)-.14*smooth(dt,.14,.25):0;
 const lever=on?.56-1.52*smooth(age,0,.15)+.14*smooth(age,.15,.25):.82-.26*rise;
 const warm=on?0:1-smooth(close,2.7,5.8);
 const soft=typeof me!=='undefined'&&(me?.reduceFlashing||me?.reduceMotion);
 const light=ready?soft?1:1+.52*(1-smooth(dt,.04,.32))+.12*Math.sin(dt*5):0;
 motion[0]=Math.cos(lever);motion[1]=Math.sin(lever);motion[2]=.162*(rise+1-smooth(age,0,.36));motion[3]=light;
 // Last Light powerReply.js ignition envelope. Reuse the phase word for
 // the glass glint, with a fresh attack at contact and at switch closure.
 const beat=on?age:ready?dt%1.86:now%3.72;
 const spark=soft?0:smooth(beat,0,.075)*(1-smooth(beat,.08,.63));
 const scale=(1+.32*warm+.57*light)*(soft?1:1+.09*Math.sin(now*4)+.12*spark);
 motion[4]=scale*(on?.088:1);motion[5]=scale*(on?.847:ready?.799:.328);motion[6]=scale*(on?.491:ready?.25:.011);motion[7]=spark;
 if(typeof gpu!=='undefined'){gpu.writeBuffer(motion);drawBraid(nav,w,p,a,ready,age,motion[2]);}
}
export const shader=`
var<storage,read> obSupply:array<vec4f>;
struct VertexOutput{at:vec3f,axis:vec3f,dye:vec3f,face:vec4f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 var p=v.at*8.;var n=v.obSupplyAxis;
 var face=v.obSupplyFace;
 let a=obSupply[0];
 if(face.w>.5&&face.w<1.5){
  p=vec3f(p.x,a.x*p.y-a.y*p.z,a.x*p.z+a.y*p.y)+vec3f(.08,.1992256395,.0173703375);
  n=vec3f(n.x,a.x*n.y-a.y*n.z,a.x*n.z+a.y*n.y);
  face.w-=1.;
 }
 if(face.w>1.5&&face.w<2.5&&face.z>1.5){p.y+=a.z;}
 c.at=toWorld(p*.125,k);c.axis=worldNormal(n,k);c.dye=v.obSupplyDye;c.face=face;
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let eye=camera.at-c.at;let view=normalize(eye);let raw=normalize(c.axis);
 let n=select(-raw,raw,dot(raw,view)>0.);
 let st=c.face.xy;let uv=vec2f(st.x,1.-st.y);
 let du=dpdx(uv);let dv=dpdy(uv);let mark=c.face.z;
 let r=reflect(-view,n);let facing=abs(dot(view,n));let edgeOn=1.-facing;
 let rim=edgeOn*edgeOn*edgeOn;
 let sky=mix(vec3f(.053,.043,.03),vec3f(.44,.52,.62),smoothstep(-.27,.61,r.y));
 let glow=obSupply[1].rgb;
 var rgb=c.dye;
 if(c.face.w>1.5&&c.face.w<2.5){
  let ready=obSupply[0].w;
  if(mark<.5){
   let edge=min(st,1.-st)*vec2f(3.7,1.);let border=smoothstep(.008,.024,min(edge.x,edge.y));
   let signInk=textureSampleGrad(obSupplySign,linearSampler,uv,du,dv).rgb;
   let backlight=.77+.32*smoothstep(0.,.31,1.-st.y)+.36*min(1.,ready);
   rgb=mix(glow*.32,signInk*backlight,border)+sky*(.021+.14*rim);
  }else if(mark<1.5){
   let cells=st*vec2f(124.,60.);
   let span=(abs(du)+abs(dv))*vec2f(124.,60.);
   let sharp=1.-smoothstep(.0324,.36,dot(span,span));
   let dotUV=fract(cells)-.5;
   let pix=1.-.42*smoothstep(.068,.292,dot(dotUV,dotUV));
   let dialInk=textureSampleGrad(obSupplyDial,linearSampler,uv,du,dv).rgb;
   rgb=dialInk*mix(1.,pix,sharp)*(1.14+.23*ready)+sky*(.034+.18*rim);
  }else if(mark>2.5){
   rgb=mix(sky*.26+vec3f(.019,.022,.02),glow,smoothstep(.22,.48,cos(15.708*(st.y-.88))));
  }else{
   let center=facing*facing*facing*facing;
   let rib=abs(fract(st.x*32.)*2.-1.);
   // Two opposing facets catch a four-point glint on the rising lens.
   let q=abs(vec2f(fract(st.x*2.+.38)-.5,st.y-.81));
   let star=max(0.,1.-4.6*max(q.x,q.y)-25.*min(q.x,q.y))*obSupply[1].w;
   let sheen=max(0.,dot(r,vec3f(-.466,.476,.745)));
   let h4=sheen*sheen*sheen*sheen;let h8=h4*h4;
   rgb=glow*(.68+.88*center+.2*rib)+sky*(.21+.63*rim)+.69*h8*h8+.18*center*center+star*(glow+2.);
  }
 }else{
  if(c.face.w<1.5){rgb*=textureSampleGrad(obSupplyPaint,linearSampler,uv,du,dv).rgb;}
  // The survival clock reaches full night. Do not filter both sun shadow
  // maps for a term that is zero, or for the back of the casting.
  var light=daylightIrradiance(n)*.57+.17;
  let sun=dot(cityFxSun.xyz,n)*(1.-nightfall());
  if(sun>0.){light+=sun*sunlit(c.at,n)*sunlightPower();}
  rgb*=light;
  rgb+=sky*(.014+.09*rim+mark*(.08+.15*rim));
  rgb+=glow*select(c.face.w,c.face.w-3.,c.face.w>2.5);
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
