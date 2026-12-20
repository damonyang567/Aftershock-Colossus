// A single extra row in the flying hardware atlas. The two steel bands
// sit proud of the fabric case. The glass eye and the nut on its socket
// are turned on the face normal, which moves with the piece underneath.
import {lathe,rounded} from './tube.js';
export function modelPack(stock,start){
 let i=start;
 const m={vertex(x,y,z,nx,ny,nz,paint,edge){
  stock[i++]=x;stock[i++]=y;stock[i++]=z+.5;stock[i++]=paint;
  stock[i++]=nx;stock[i++]=ny;stock[i++]=nz;stock[i++]=edge;
 }};
 const {turn,block}=lathe(m,true),{pad}=rounded(m);
 pad(0,0,-.028,.243,.154,.022,.005,1);
 pad(0,0,.006,.249,.157,.061,.011,2);
 for(const side of [-1,1]){
  const x=.089*side;
  pad(x,0,.006,.022,.162,.067,.003,3);
  pad(x,.013,.043,.031,.042,.011,.0026,4);
  block(x,.013,.049,.018,.026,.004,1);
  block(x,.014,.052,.023,.004,.0028,4);
 }
 pad(.003,0,.041,.133,.107,.018,.006,1);
 pad(.003,0,.051,.121,.095,.009,.003,5);
 turn(.033,.002,[[.055,.022],[.06,.022],[.063,.019],[.063,.014]],4,12,2,0,true);
 turn(.033,.002,[[.063,.014],[.067,.013],[.07,.009],[.071,0]],6,12);
 for(const x of [-.049,.055])for(const y of [-.039,.039])
  turn(x,y,[[.055,.0041],[.058,.0041],[.058,0]],4,6,2,0,true);
 for(let j=0;j<3;j++)block(-.019,.013-.013*j,.056,.036,.007,.003,7);
 // The remainder of a row is a collapsed triangle, never a piece of
 // the next aircraft. The hard limit is verified by the profile test.
 return (i-start)/8;
}
// Build the long axis in the original modelling space. Looking straight
// down the normal must not make a turning car's hardware spin in place.
export function attachPose(c,poses,v){
 const o=c.id*16,body=c.id&&poses[o+15]>.5;
 const x=body?c.i:c.nx,y=body?c.j:c.ny,z=body?c.k:c.nz;
 const a=Math.hypot(x,z);
 const u=a>1e-5?z/a:1,w=a>1e-5?-x/a:0;
 if(body){
  for(let k=0;k<3;k++){
   const m=poses[o+k],n=poses[o+4+k],p=poses[o+8+k];
   const t=x*m+y*n+z*p;
   v[k]=poses[o+12+k]+m*c.lx+n*c.ly+p*c.lz+t*.039;
   v[k+3]=t;v[k+6]=u*m+w*p;
  }
 }else{
  v[0]=c.x;v[1]=c.y;v[2]=c.z;
  v[3]=x;v[4]=y;v[5]=z;
  v[6]=u;v[7]=0;v[8]=w;
 }
}
const axis=new Float64Array(9);
export function fitPacks(list,poses,rows,n,index){
 for(const c of list){
  if(c.nx==null||n*12+12>rows.length)continue;
  attachPose(c,poses,axis);
  const j=n++*12;
  rows[j]=axis[0];rows[j+1]=axis[1];rows[j+2]=axis[2];rows[j+3]=axis[6];
  rows[j+4]=axis[3];rows[j+5]=axis[4];rows[j+6]=axis[5];rows[j+7]=axis[7];
  rows[j+8]=c.fuse;rows[j+9]=axis[8];rows[j+10]=5;rows[j+11]=index;
 }
 return n;
}
export const packPaint=`
fn caseFinish(c:VertexOutput)->vec3f{
 let tag=u32(c.gear.x+.5);
 let p=c.local;let n=normalize(c.n);
 let view=normalize(camera.at-c.at);
 let eye=max(0.,dot(view,n));
 let metal=tag==4u;
 let cloth=tag==3u;
 let uv=p.xy+p.z*vec2f(.421,-.681);
 let px=max(.00001,length(fwidth(uv)));
 let scratch=cloudN(uv*185.+vec2f(24.,-76.))-.5;
 let grime=cloudN(uv*39.+vec2f(-1.7,3.26));
 let fade=1.-smoothstep(.0005,.0035,px);
 let woven=sin(1778.*uv.x)*sin(2591.*uv.y)*fade;
 let hardware=vec3f(.041,.047,.044);
 let textile=vec3f(.225,.231,.139);
 var dye=select(hardware,textile,tag==2u);
 if(cloth){dye=vec3f(.043,.036,.024)*(1.+.197*woven);}
 if(metal){dye=vec3f(.385,.35,.276);}
 if(tag==5u){
  dye=vec3f(.111,.118,.114);
  let band=smoothstep(.023,.024+px,abs(p.y))*(1.-smoothstep(.031,.032+px,abs(p.y)));
  let segment=fract(61.*p.x-p.y*58.);
  let ink=1.-smoothstep(.194,.246+px*16.,abs(segment-.5));
  dye=mix(dye,vec3f(.96,.437,.031),band*ink*(1.-smoothstep(.004,.019,px)));
 }
 if(tag==7u){dye=vec3f(.688,.654,.523);}
 let sun=cityFxSun.xyz;let sh=sunlit(c.at+n*.021,n)*sunlightPower();
 let spec=pow(max(.001,dot(n,normalize(sun+view))),select(35.,187.,metal));
 let fresnel=pow(1.-min(eye,1.),4.);
 let bevel=c.gear.y;
 let ambient=daylightIrradiance(n)+mix(vec3f(.127),vec3f(.014,.016,.026),nightfall());
 let key=vec3f(1.73,1.51,1.16)*sh;
 let dirt=.76+.37*grime+scratch*(.09+.217*fade);
 let lit=ambient+key*max(0.,dot(n,sun))+firelight(c.at,n);
 let wear=bevel*max(.0,scratch+.09)*select(.64,.045,cloth);
 var rgb=lit*(dye*dirt+wear)*(.68+.32*smoothstep(-.031,.028,p.z));
 rgb+=key*spec*select(.066,.735,metal)+ambient*(fresnel*.23+bevel*.059);
 if(tag==6u){
  let quick=c.drive.x>1.5;
  let glow=select(vec3f(6.3,.09,.015),vec3f(8.9,.451,.006),c.drive.x>0.);
  let t=fract(camera.time*select(1.41,6.,quick));
  rgb+=glow*(.171+.829*(1.-smoothstep(.018,.186,t)));
 }
 return rgb;
}
`;
