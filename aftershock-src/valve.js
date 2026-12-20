// The yoke and crank rotate on the pin atop the real cuttable valve.
import {lathe,rounded} from './games/tube.js';
import {state as s} from './state.js';
import {poses} from './stage.js';
import {standby,aside} from './standby.js';
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const attributes={facet:'float32x3',stock:'float32x3'};
const group=standby(spawn({valve:false,at:[aside,0,10,0],size:[2.12,2.16,2.16]}),t=>t.valve);
const arm=new Float32Array(16);
export const buffers={brakeAxis:arm};
const location=[-33.725,13.28,-28.3625];
export function mesh(m){
 const pen={vertex(x,y,z,nx,ny,nz,code,w,j){
  m.vertex(x,y,z+.5,nx,ny,nz,code,w,j);
 }};
 const {turn}=lathe(pen,true),{pad}=rounded(pen);
 // A steel fork, pivot bolt and lock nuts.
 for(const side of [-1,1]){
  const u=.079*side;
  pad(0,-.012,u,.159,.095,.038,.009,1);
  turn(0,0,[[u-.019,.073],[u+.019,.073],[u+.019,0]],1,24);
 }
 turn(0,0,[[-.132,0],[-.132,.032],[-.129,.042],[-.103,.042],[-.103,.031],[.105,.031],[.105,.041],[.128,.041],[.134,.032],[.134,0]],3,8,2,0,true);
 turn(0,0,[[-.058,0],[-.058,.059],[.058,.059],[.058,0]],3,24,2,1);
 // The bar has a taper and machined flats. Each cap has an edge,
 // flat return, retaining clip and a replaceable rubber handgrip.
 turn(0,0,[[.042,.041],[.076,.037],[.291,.026],[.335,.033],[.34,.03],[.389,.031]],3,14,1,1,true);
 turn(0,.382,[[-.265,0],[-.265,.036],[-.259,.044],[-.238,.044],[-.232,.039],[-.221,.038],[-.215,.045],
  [-.074,.045],[-.066,.036,1],[-.05,.038,2],[-.045,.055],[.051,.055],[.055,.036,1],[.07,.036],
  [.073,.045,2],[.213,.045],[.219,.039],[.231,.039],[.238,.044],[.258,.044],[.265,.035],[.265,0]],2,24,2,1);
 for(const d of [-1,1]){
  const z=d*.066;
  turn(0,.382,[[z-.004,.041],[z-.003,.047],[z+.003,.047],[z+.004,.041]],3,20,2,1);
  const key=d*.266;
  turn(0,.382,[[key-.002,.019],[key+.002,.019],[key+.002,0]],1,16,2,1);
 }
}
function pivot(id,j,p,y,z){
 return id?poses[j]*p+poses[j+4]*y+poses[j+8]*z+poses[j+12]:0;
}
export function handle(){
 const stock=s.status?.rail;
 const id=stock?.handle;
 const ready=id>=0&&s.ready&&!s.loading&&!s.syncing&&s.game!==3&&(!id||poses[id*16+15]>.5);
 if(group.valve!==ready)group.valve=ready;
 if(!ready)return;
 const t=stock.express?.brake??-1;
 const travel=Math.min(1,Math.max(0,(t-7)/10));
 const turn=-.374+1.37*travel*travel*(3-2*travel);
 const a=Math.cos(turn),b=Math.sin(turn);
 const j=id*16,at=group.at;
 const [x,y,z]=location;
 at.x=arm[0]=id?pivot(id,j,x,y,z):x;
 at.y=arm[1]=id?pivot(id,j+1,x,y,z):y;
 at.z=arm[2]=id?pivot(id,j+2,x,y,z):z;
 for(let k=0;k<3;k++)for(let l=0;l<3;l++)arm[4+k*4+l]=id?poses[j+k*4+l]:+(k===l);
 arm[3]=a;arm[7]=b;arm[11]=+(t>=0);
 gpu.writeBuffer(arm);
 if(s.runaway){
  const r=s.runaway,p=r.handle??=[0,0,0];
  for(let k=0;k<3;k++)p[k]=arm[k]+.382*(arm[k+8]*a-arm[k+4]*b)-arm[k+12]*.132;
 }
}
export const shader=`
var<storage,read> brakeAxis:array<vec4f>;
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,@interpolate(flat) mat:u32,edge:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 let a=brakeAxis[0].w;let b=brakeAxis[1].w;
 let turn=mat3x3f(vec3f(a,b,0.),vec3f(-b,a,0.),vec3f(0.,0.,1.));
 let car=mat3x3f(brakeAxis[1].xyz,brakeAxis[2].xyz,brakeAxis[3].xyz);
 var out:VertexOutput;let pivot=v.stock.z>.5;
 out.at=brakeAxis[0].xyz+car*select(v.at,turn*v.at,pivot);
 out.n=car*select(v.facet,turn*v.facet,pivot);
 out.mat=u32(v.stock.x);out.edge=v.stock.y;out.q=v.at;return out;
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{
 let n=normalize(c.n);
 let ray=normalize(camera.at-c.at);
 let panel=c.mat==2u;
 let steel=c.mat==3u;
 let p=c.q;let g=p.xy+p.z*vec2f(.64,.393);
 let coarse=cloudN(g*28.);
 let scuff=cityFxHash(floor(g*625.))-.5;
 let paint=select(select(vec3f(.068,.074,.083),vec3f(.835,.033,.012),panel),vec3f(.497,.441,.354),steel);
 let band=smoothstep(.076,.08,abs(p.z))*(1.-smoothstep(.207,.212,abs(p.z)));
 let grip=1.-select(0.,.29*band*smoothstep(.57,.87,sin(p.z*716.)),panel);
 let patina=mix(.736,1.12,coarse)+.248*scuff;
 let sun=cityFxSun.xyz;
 let u=sunlit(c.at,n)*sunlightPower();
 let spec=pow(max(.0001,dot(n,normalize(ray+sun))),select(31.,139.,steel));
 let rim=pow(1.-abs(clamp(dot(n,ray),-1.,1.)),4.);
 let sky=daylightIrradiance(n);
 let diffuse=paint*patina*grip*(sky+.166+vec3f(1.5,1.29,.91)*max(0.,dot(n,sun))*u);
 let light=diffuse+vec3f(u*spec*select(.196,1.5,steel))+sky*(.177*rim+.036*c.edge);
 return vec4f(light*mix(vec3f(1.),vec3f(.177,.239,.43),nightfall())+paint*firelight(c.at,n),1.);
}`;
