import {decodeRun} from './solid/runs.js';
import {wiringLength} from './games/exchange.js';
// The same sheet that draws the reflector bowl powers the beam. Keep
// only complete, unburnt lenses attached to a substantial bit of car.
// The display can be midway between two snapshots, so use the interpolated
// rigid transform, including pitch and roll, never the driving command.
export const beamStart=788+wiringLength;
// A dipped-beam profile reads the published lens poses, static
// light blockers and the moving light volume. Keep it across pictures
// which use those same three inputs. The camera never enters the ray.
// Write both sides of a texture swap and count actual draw requests,
// not simulation ticks: a busy room can take several steps per draw.
let active=0,owed=0,asked=false;
export function lampRays(ran){
 if(!active||!owed&&ran)return 0;
 asked=true;
 return active;
}
export function illuminate(lamps,enabled,changed){
 const rays=enabled&&lamps.visible?lamps.limit*2*56*12:0;
 if(changed||rays!==active)owed=2;
 else if(asked&&owed)owed--;
 active=rays;asked=false;
}
const across=48,planes=32,tiles=planes*12;
export const beamLength=tiles+2*across*across;
export class Headlamps{
 constructor(){
  this.cover=new Uint32Array(planes);this.warm=false;
  this.entries=new Map();this.changed=true;this.visible=false;
  this.table=new Float32Array(beamLength);
  this.index=new Uint32Array(across*across);
  this.prev=new Float32Array(tiles);this.sources=new Array(planes);
 }
 reset(){
  this.warm=false;this.entries.clear();this.changed=true;
 }
 update(id,raw,fits){
  if(this.entries.delete(id))this.changed=true;
  if(!fits||!raw||raw.length<128*4||id===999999)return;
  let idx=-1,L=0,R=0;
  for(let at=3;at<raw.length;at+=4){
   const tag=raw[at];
   if((tag&0x83e000ff)!==0x00e000b2)continue;
   const k=(tag>>>26)&31,i=k*16;
   if(i>=fits.length||fits[i+5]<2||fits[i+5]>2.6)continue;
   if(idx>=0&&idx!==k)continue;
   const row=decodeRun(raw,at-3);
   const x=(row[0]+row[3])/160-fits[i],z=(row[2]+row[5])/160-fits[i+1];
   if(x*fits[i+2]+z*fits[i+3]<fits[i+5]-.24)continue;
   idx=k;
   if(z*fits[i+2]-x*fits[i+3]<0)L++;else R++;
  }
  if(idx<0||L<8&&R<8)return;
  // A torn-off section of bumper is no longer wired to the chassis.
  // Require car stock extending behind its front axle on the same body.
  const i=idx*16;
  let frame=false;
  for(let j=3;j<raw.length;j+=4){
   const t=raw[j],sheet=(t>>>21)&31;
   if(!(t&128)||((t>>>26)&31)!==idx||sheet!==1&&sheet!==5&&sheet!==26)continue;
   const r=decodeRun(raw,j-3);
   if(((r[0]+r[3])/160-fits[i])*fits[i+2]+((r[2]+r[5])/160-fits[i+1])*fits[i+3]<.35){frame=true;break;}
  }
  if(!frame)return;
  this.entries.set(id,{idx,body:Math.max(0,id-1000000),L,R});
  this.changed=true;
 }
 publish(poses,fits){
  const list=this.sources,tab=this.table;
  list.fill(null);tab.fill(0,0,tiles);
  if(fits)for(const e of this.entries.values()){
   const b=e.body*16;
   if(b&&!poses[b+15])continue;
   const prev=list[e.idx];
   if(!prev||prev.L+prev.R<e.L+e.R)list[e.idx]=e;
  }
  let count=0;this.limit=0;
  for(let k=0;k<planes;k++){
   const e=list[k];if(!e)continue;
   const i=k*16,j=k*12,b=e.body*16;
   const u=fits[i+2],v=fits[i+3],nose=fits[i+5]+.091;
   const x=fits[i]+nose*u,z=fits[i+1]+nose*v,y=nose>2.55?.653:.630;
   if(b){
    for(let l=0;l<3;l++){
     tab[j+l]=poses[b+l]*x+poses[b+4+l]*y+poses[b+8+l]*z+poses[b+12+l];
     tab[j+4+l]=poses[b+l]*u+poses[b+8+l]*v;
     tab[j+8+l]=poses[b+8+l]*u-poses[b+l]*v;
    }
   }else{
    tab[j]=x;tab[j+1]=y;tab[j+2]=z;
    tab[j+4]=u;tab[j+6]=v;tab[j+8]=-v;tab[j+10]=u;
   }
   tab[j+3]=fits[i+4]-.341;
   tab[j+7]=e.L>=8?Math.min(1,e.L/18):0;
   tab[j+11]=e.R>=8?Math.min(1,e.R/18):0;
   count++;this.limit=k+1;
  }
  this.visible=count>0;this.changed=false;
  let head=tiles,tail=0;
  for(let i=0;i<tiles;i++)if(tab[i]!==this.prev[i]){
   if(i<head)head=i;
   tail=i+1;this.prev[i]=tab[i];
  }
  if(head===tiles&&this.warm)return false;
  // A drifting lens changes a few coordinates. Its footprint usually
  // remains in the very same four-metre cells. Track each lamp pair's
  // previous rectangle, including cars lifted off the ground, broken
  // off their bumper or restored by a rewind.
  this.first=this.index.length;this.last=0;
  for(let k=0;k<planes;k++){
   let next=0;
   if(list[k]){
    const j=k*12,x=tab[j],z=tab[j+2],u=tab[j+4],v=tab[j+6];
    const x0=Math.max(0,24+Math.floor(Math.min(x-1.5,x+17*u-8.4)*.25));
    const z0=Math.max(0,24+Math.floor(Math.min(z-1.5,z+17*v-8.4)*.25));
    const x1=Math.min(across-1,24+Math.floor(Math.max(x+1.5,x+17*u+8.4)*.25));
    const z1=Math.min(across-1,24+Math.floor(Math.max(z+1.5,z+17*v+8.4)*.25));
    if(x1>=x0&&z1>=z0)next=1+x0+(z0<<6)+(x1<<12)+(z1<<18);
   }
   const old=this.cover[k];
   if(next===old)continue;
   if(old)this.paint(old-1,k,false);
   if(next)this.paint(next-1,k,true);
   this.cover[k]=next;
  }
  this.begin=this.warm?head:0;this.end=this.warm?tail:beamLength;
  this.range=this.warm&&this.last>this.first;
  this.warm=true;
  return true;
 }
 paint(rect,k,on){
  const a=rect&63,b=(rect>>6)&63,c=(rect>>12)&63,d=rect>>18;
  const mask=1<<k,word=tiles+(k>>4);
  this.first=Math.min(this.first,b*across+a);this.last=Math.max(this.last,d*across+c+1);
  // Two numerical halves keep the high bit intact across devices
  // that flush subnormal floating point values on upload.
  for(let z=b;z<=d;z++)for(let i=z*across+a;i<=z*across+c;i++){
   const bits=this.index[i]=on?this.index[i]|mask:this.index[i]&~mask;
   this.table[word+2*i]=k<16?bits&65535:bits>>>16;
  }
 }
 upload(dst,writer){
  const lo=beamStart+this.begin,hi=beamStart+this.end;
  dst.set(this.table.subarray(this.begin,this.end),lo);
  writer.writeBuffer(dst,lo,hi-lo);
  if(this.range){
   const a=tiles+2*this.first,b=tiles+2*this.last;
   dst.set(this.table.subarray(a,b),beamStart+a);
   writer.writeBuffer(dst,beamStart+a,b-a);
  }
 }
}
// Four-metre cells select candidate vehicles. Each eye keeps its own
// beam, cutoff, falloff and image in a wet surface. Only points inside
// the asymmetric optical pattern test the intervening street.
export const headlights=`
// Use the actual amber lens and paired rear filament.
// The same light reaches the virtual cameras on glass and wet roads.
// Separate exact 16-bit banks in the unused lanes of the patrol record.
fn stopPower(index:u32)->f32{
 let switches=vec2u(cityFxPaint[196].zw);
 return f32((switches[index>>4u]>>(index&15u))&1u);
}
fn alarmPower(index:u32)->f32{
 let signals=cityFxPaint[${(beamStart+beamLength)/4}u];
 let k=f32(index+1u);
 return select(.0,signals.y,signals.x==k)+select(.0,signals.w,signals.z==k);
}
fn parkedLight(sheet:u32,index:u32)->vec3f{
 let power=alarmPower(index);
 if(sheet==8u){return vec3f(3.81,.435,.003)*power;}
 if(sheet==11u){return vec3f(2.65,.024,.006)*power;}
 return vec3f(0.);
}
// A narrow light has a simple angular domain. Build one small depth
// profile per surviving lens. Store several crossings so a curb, a
// fence and a sheet of masonry each cast a different penumbra.
fn lampProfile(i:u32){
 let layer=i/672u;
 let pixel=vec2u(i%56u,(i/56u)%12u);
 let b=${beamStart/4}u+3u*(layer>>1u);
 let nose=cityFxPaint[b];let f=cityFxPaint[b+1u];let axle=cityFxPaint[b+2u];
 let right=(layer&1u)!=0u;
 if(select(f.w,axle.w,right)<=.0){return;}
 let origin=nose.xyz+axle.xyz*select(-nose.w,nose.w,right);
 let a=((vec2f(pixel)+.5)/vec2f(56.,12.))*vec2f(1.,.45)-vec2f(.5,.32);
 let slope=f.xyz+axle.xyz*a.x+cross(axle.xyz,f.xyz)*a.y;
 var stops=vec4f(19.);
 var density=.0;
 for(var j=0u;j<47u;j++){
  let z=.52+f32(j)*.354;
  let p=origin+slope*z;
  if(p.y<-.17&&slope.y<0.){break;}
  let fixed=coverAt(vec3f(p.x,max(.268,p.y),p.z));
  let uv=(p-probeCorner())/probeSpan();
  var moving=.0;
  if(all(uv>vec3f(0.))&&all(uv<vec3f(1.))){
   moving=max(.0,textureSampleLevel(lightSources,linearSampler,uv,0.).a-.415);
  }
  density+=max(fixed,moving*1.03);
  stops=min(stops,select(vec4f(19.),vec4f(z),vec4f(density)>=vec4f(.154,.35,.663,1.1)));
  if(density>1.1){break;}
 }
 textureStore(dipped_next_,vec3u(pixel,layer),stops);
}
fn beamReach(slopes:vec2f,d:f32,eye:u32)->f32{
 let uv=(slopes+vec2f(.5,.32))/vec2f(1.,.45);
 let stops=textureSampleLevel(dipped,linearSampler,vec3f(uv,(f32(eye)+.5)/64.),0.);
 let gap=d-.485;
 let softness=.218+.037*d;
 return .025+.975*dot(smoothstep(vec4f(gap-softness),vec4f(gap+softness),stops),vec4f(.37,.296,.235,.099));
}
fn passingLight(p:vec3f,n:vec3f,viewRay:vec3f,base:vec3f,gloss:f32,water:f32,air:bool)->vec3f{
 let cell=vec2i(floor(p.xz*.25))+vec2i(24);
 if(any(cell<vec2i(0))||any(cell>=vec2i(48))){return vec3f(0.);}
 let idx=u32(cell.y*48+cell.x);
 let lanes=cityFxPaint[${(beamStart+tiles)/4}u+(idx>>1u)];
 let pair=vec2u(select(lanes.xy,lanes.zw,(idx&1u)!=0u));
 var mask=pair.x|(pair.y<<16u);
 var sum=vec3f(0.);
 for(var v=0u;v<32u&&mask!=0u;v++){
  let car=firstTrailingBit(mask);mask=mask&(mask-1u);
  let b=${beamStart/4}u+car*3u;
  let nose=cityFxPaint[b];let f=cityFxPaint[b+1u];let axle=cityFxPaint[b+2u];
  let delta=p-nose.xyz;
  let depth=dot(delta,f.xyz);
  if(depth<=.025||depth>=17.){continue;}
  let y=dot(delta,cross(axle.xyz,f.xyz));
  let x=dot(delta,axle.xyz);
  let width=.206+.371*depth;
  if(abs(x)>width+nose.w||y<-.154-.228*depth||y>.187+.082*depth){continue;}
  let cutoff=.059-.014*depth+.064*clamp(x,-.62,.62);
  let top=1.-smoothstep(cutoff-.021,cutoff+.112+depth*.015,y);
  let low=smoothstep(-.154-.228*depth,-.05-.106*depth,y);
  let weight=top*low*(1.-smoothstep(11.,17.,depth));
  if(weight<.0001){continue;}
  let flash=alarmPower(car);
  for(var eye=0u;eye<2u;eye++){
   let polarity=select(-1.,1.,eye==1u);
   let along=polarity*nose.w;
   let horizontal=abs(x-along-polarity*.021*depth);
   let side=1.-smoothstep(.081*depth,width,horizontal);
   let strength=select(f.w,axle.w,eye==1u)*weight*side;
   if(strength<.001){continue;}
   let lamp=nose.xyz+axle.xyz*along;
   let ray=lamp-p;
   let r2=max(dot(ray,ray),.0001);let inv=inverseSqrt(r2);let dir=ray*inv;
   let inc=select(max(0.,dot(n,dir)),1.,air);
   if(inc<.001){continue;}
   let h=horizontal/(.146+.162*depth);
   let beam=exp2(-2.44*h*h);
   let incoming=(base+.017)*(inc+.039)*(13.1+26.7*beam)/(2.12+r2);
   let err=max(.0,2.-2.*dot(viewRay,dir));
   let pencil=.00081+.016/r2+.011*gloss*gloss;
   let factor=pencil/(pencil+err);
   let strip=water*factor*factor*3.12*min(1.,.012/pencil);
   let glare=.071*(1.-gloss)/max(.04,1.+err*127.);
   let phase=.021+.092*pow(clamp(dot(viewRay,dir),0.,1.),5.);
   let haze=vec3f(phase*(8.+13.5*beam)/(1.2+r2));
   let radiance=select(incoming+vec3f(strip+glare),haze,air)*strength;
   let slopes=vec2f(x-along,y)/max(.14,depth);
   let reach=beamReach(slopes,depth,car*2u+eye);
   sum+=radiance*reach;
   if(flash>0.){
    // The turn signal sits outboard of the projector, under the same
    // cover. Use the same occlusion and a much broader amber filament.
    let outboard=ray+axle.xyz*(polarity*.209);
    let ref=outboard*inverseSqrt(max(.0001,dot(outboard,outboard)));
    let off=max(0.,2.-2.*dot(viewRay,ref));
    let lens=pencil+.0024;
    let ribbon=lens/(lens+off);
    let spill=(base+.035)*inc*4.8/(2.5+r2);
    let streak=water*ribbon*ribbon*1.89*min(1.,.014/lens);
    sum+=vec3f(1.,.203,.013)*(flash*strength*reach)*select(spill+streak,.203*haze,air);
   }
  }
 }
 return sum*vec3f(1.075,1.,.862)*(1.-smoothstep(92.,96.,max(abs(p.x),abs(p.z))));
}
`;
