import {instrument} from "./vector.js";
import {fitPacks,packPaint} from './games/limpet.js';
import {writeJets} from './games/falcon.js';
import {jetPaint} from './games/jetPaint.js';
import {aircrew,flightRows,writePilot} from './games/flightGear.js';
import {outlets} from './games/bell.js';
import {poses} from './stage.js';
import {presentHand} from './gauntlet.js';
import {windlass} from './winch.js';
import {handle} from './valve.js';
import {pump} from './runner.js';
import {shoulder} from './launcher.js';
import {state as s} from './state.js';
import {modelVertices,hardware} from './games/stock.js';
import {flyers} from './shapes.js';
import {rockets} from './games/ownShot.js';
export const schema={count:"u32"};
export const local=true;
export const pointerEvents="none";
export const vertexCount=modelVertices;
import {rigSound} from './audio.js';
import {standby,aside} from './standby.js';
export const instances="ordnance_count";
const supply=standby(spawn({ordnance:{count:0},at:[aside,0,0,0]}),t=>t.ordnance.count);
const flights=new Float32Array(12*512);
export const buffers={armedFlight:flights,rocketProfile:flyers};
const rack={packs:0,end:0,rounds:null,charges:null};
// Additional displays follow the same rocket order as the room. A
// casing retired at impact has no row, but its final exhaust still does.
const shellSlots=new Int8Array(32);
s.refit=(frames,air,nr,rounds)=>{
 if(nr&&rounds===rack.rounds){
  let count=0;
  for(let i=0;i<nr;i++){
   const j=i*7,row=shellSlots[i];
   if(row<0)continue;
   count++;
   if(air[j+3]<0)continue;
   for(let k=0;k<7;k++)flights[row*12+k]=air[j+k];
  }
  if(count)gpu.writeBuffer(flights,0,count*12);
 }
 if(rack.charges!==s.charges)return;
 const attachmentStart=rack.packs;
 if(!s.charges.length)return;
 const n=Math.min(rack.end,fitPacks(s.charges,frames,flights,attachmentStart,hardware));
 if(n>attachmentStart)gpu.writeBuffer(flights,attachmentStart*12,(n-attachmentStart)*12);
};
export function step(t,dt){
 instrument(dt);handle();pump();shoulder(dt);windlass(dt);presentHand(dt);rigSound(s,dt);
 let n=0,slot=0;
 const rounds=rockets(s);
 for(const b of rounds){
  if(b.kind!==0||slot>=32)continue;
  // A nearby launch and impact can arrive together. The smoke pass
  // sees the stop after this draw, so retire only its predicted casing.
  if(b.path&&b.seen===false&&b.owner===s.owner&&s.company&&!s.zombies&&(s.game===2||s.game===4||s.game===5)&&
     s.effects.some(e=>e.k===15&&e.impact&&e.stop&&e.owner===b.owner&&e.seed===b.seed)){
   shellSlots[slot++]=-1;continue;
  }
  shellSlots[slot++]=n;
  const i=12*n++;
  flights[i]=b.x;flights[i+1]=b.y;flights[i+2]=b.z;flights[i+3]=b.age;
  flights[i+4]=b.vx;flights[i+5]=b.vy;flights[i+6]=b.vz;flights[i+7]=0;
  flights[i+8]=0;flights[i+9]=-1;flights[i+10]=0;flights[i+11]=0;
 }
 // Preserve the original capacity decisions for every later model.
 // In particular, one freed row can admit an entire seven-row missile.
 const retired=slot-n;
 n=slot;
 const list=s.status?.guided;
 const display=s.scout?.rocket;
 if(list||display)for(const d of display?[...(list||[]),display]:list){
  if(d.end||n>249||s.guiding?.nose&&s.dash?.id===d.id)continue;
  const p=d!==display&&s.dash?.id===d.id?s.dash:d;
  for(let j=1;j<=7;j++){
   const i=n++*12;
   flights[i]=p.x;flights[i+1]=p.y;flights[i+2]=p.z;flights[i+3]=d.age;
   flights[i+4]=p.dx;flights[i+5]=p.dy;flights[i+6]=p.dz;flights[i+7]=p.bank;
   flights[i+8]=d.gas;flights[i+9]=d.heat;flights[i+10]=d.brake?1:0;flights[i+11]=j;
  }
 }
 if(n<=250&&(s.status?.road?.run||s.status?.road?.parked))outlets(s,poses,(x,y,z,u,v,w,heat)=>{
  for(let j=8;j<=10;j++){
   const i=n++*12;
   flights[i]=x;flights[i+1]=y;flights[i+2]=z;flights[i+3]=0;
   flights[i+4]=-u;flights[i+5]=-v;flights[i+6]=-w;flights[i+7]=0;
   flights[i+8]=heat;flights[i+9]=0;flights[i+10]=2;flights[i+11]=j;
  }
 });
 aircrew(s,p=>{n=writePilot(p,n,flights);});
 n=writeJets(s,n,flights,11+flightRows);
 rack.packs=n;rack.rounds=rounds;rack.charges=s.charges;
 if(s.charges.length)n=fitPacks(s.charges,poses,flights,n,hardware);
 if(retired){
  flights.copyWithin((slot-retired)*12,slot*12,n*12);
  rack.packs-=retired;n-=retired;
 }
 rack.end=n;
 t.ordnance.count=n;
 if(n)gpu.writeBuffer(flights,0,n*12);
}
export const shader=`
var<storage,read> armedFlight:array<vec4f>;
var<storage,read> rocketProfile:array<vec4f>;
struct VertexOutput{at:vec3f,n:vec3f,local:vec3f,gear:vec3f,drive:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let a=armedFlight[i*3u];let b=armedFlight[i*3u+1u];let g=armedFlight[i*3u+2u];
 let ix=(u32(g.w)*2016u+v.vertexIndex%2016u)*2u;
 let q=rocketProfile[ix];let h=rocketProfile[ix+1u];
 let section=floor(q.w/16.);let material=q.w-16.*section;
 var p=q.xyz;var n=h.xyz;
 if(g.z==5.){
  let u=normalize(vec3f(a.w,b.w,g.y));
  let w=normalize(b.xyz);
  let basis=mat3x3f(u,normalize(cross(w,u)),w);
  return VertexOutput(a.xyz+basis*p,basis*n,q.xyz,vec3f(material,h.w,0.),g.xyz);
 }
 if(g.z==4.){
  // Deflect the left and right ailerons in opposition into the bank.
  let a=abs(p.x);
  if(material==5.&&p.z<3.9&&a>1.74&&h.w>.5){
   let hinge=min(2.983,1.81+.225*a);
   let flap=clamp(p.z-hinge,0.,1.);
   p.y+=flap*.176*sign(p.x)*b.w;
   n.z-=n.y*.176*sign(p.x)*b.w;
  }
 }else if(g.z==3.){
  // Rotate the arm panels aft and draw the leg cells together.
  // Both sides of each stitch use the same continuous displacement.
  let tuck=clamp(1.-a.w,0.,1.);
  let w=smoothstep(.175,.88,abs(p.x));
  let hind=smoothstep(.16,.93,p.z);
  let x=p.x*(1.-tuck*(.522*w+.351*hind));
  let tip=smoothstep(.163,.631,abs(p.x))*(1.-hind);
  p.z+=tuck*(.463*w+.076*tip);
  p.y+=tuck*(.043*tip-.013*w)+h.w*.007*tip*sin(57.*p.x-22.*camera.time+p.z*63.)*min(1.,g.x*.033);
  p.x=x;
  n=normalize(n+vec3f(-tuck*sign(x)*tip*.47*n.z,.0,.0)+vec3f(.000001));
 }else if(section>.5){
  if(section<1.5){
   let angle=sign(p.x)*.908*(1.-smoothstep(4.,32.,a.w));
   let t=vec2f(sign(p.x)*.152,.843);
   let r=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
   let xz=t+r*(p.xz-t);let normal=r*n.xz;
   p=vec3f(xz.x,p.y,xz.y);n=vec3f(normal.x,n.y,normal.y);
  }else{
   let theta=(length(p.xy)-.121)*(.291*b.w+.218*sign(p.x*p.y)*g.z);
   let r=mat2x2f(cos(theta),sin(theta),-sin(theta),cos(theta));
   p=vec3f(r*p.xy,p.z);n=vec3f(r*n.xy,n.z);
  }
 }
 let f=normalize(b.xyz);
 let x=normalize(cross(f,vec3f(.0001,1.,0.)));let y=normalize(cross(x,f));
 let spinAngle=select(b.w,a.w*.212,g.w<.5);
 let spin=mat3x3f(x*cos(spinAngle)+y*sin(spinAngle),y*cos(spinAngle)-x*sin(spinAngle),-f);
 var o:VertexOutput;
 o.at=a.xyz+spin*p;o.n=spin*n;o.local=q.xyz;o.gear=vec3f(material,h.w,section);o.drive=g.xyz;
 return o;
}
fn flightSilk(c:VertexOutput)->vec3f{
 // The canopy, arm gussets, webbing, knuckles and pack use the same four
 // textile scans as the crew on foot. All cuts are made before the dive.
 let tag=u32(c.gear.x+.5);let p=c.local;
 let foil=c.gear.y>.5;let x=abs(p.x);
 let dx=dpdx(c.at);let dy=dpdy(c.at);
 let px=sqrt(max(.00000001,.5*(dot(dx,dx)+dot(dy,dy))));
 let near=1.-smoothstep(.0012,.0053,px);
 let visible=1.-smoothstep(.003,.014,px);
 let eye=normalize(camera.at-c.at);
 let dir=normalize(c.n);
 let normal=select(-dir,dir,dot(eye,dir)>0.);
 let grip=tag==12u;let boot=tag==6u;
 let shell=tag==13u;let glass=tag==8u;
 let steel=tag==7u;let coral=tag==3u||tag==4u;
 let web=tag==9u;
 let cloth=foil||tag==1u||coral||web||grip||boot||(tag==2u&&p.z>-.52&&p.y>.095);
 let idTab=tag==1u&&p.y>.274&&x<.073&&abs(p.z+.253)<.031;
 let cover=p.y>.171&&p.z>-.503;
 let helmet=p.z< -.518;
 let arm=x>.215&&p.z< -.131;
 let leg=p.z>.068&&!foil;
 let navy=vec3f(.018,.031,.045);let polyester=vec3f(.012,.016,.02);
 let carbon=vec3f(.028,.036,.041);let rubber=vec3f(.0077,.009,.01);
 let signal=vec3f(.396,.047,.024);let silver=vec3f(.248,.264,.249);
 var dye=array<vec3f,16>(rubber,navy,rubber,signal,signal,silver,vec3f(.034,.027,.022),vec3f(.078,.094,.107),
  rubber,polyester,vec3f(.089,.027,.012),vec3f(.006,.007,.009),vec3f(.022,.02,.017),carbon,polyester,rubber)[min(tag,15u)];
 let tape=select(0.,1.,tag==5u);
 var ao=1.;
 var track=vec2f(p.x+p.y*.38,p.z-p.y*.66);
 if(helmet){track=vec2f(p.x+p.z*.379,p.y+p.z*.76);}
 // The three channels of the crew's existing 256-square wear sheet are
 // grain, stitched fibres and broad wear. No additional asset is loaded.
 let wear=textureSampleLevel(crewDetail,repeatSampler,track*1.98,0.).rgb-.5;
 let grain=wear.r*near;
 let chalk=wear.g*visible;
 let oil=wear.b;
 var bump=.00011*grain;

 if(cloth&&!idTab){
  var uv=vec2f(p.x*2.13+.5,(p.z+.55)*2.087);
  var tile=select(select(select(1,0,web||cover),2,coral),3,grip||boot);
  var density=890.;
  var cut=0.;
  let flank=.039*(1.-smoothstep(-.129,.129,p.x));
  if(foil){
   let v=clamp((p.z+.403)/1.208,0.,1.);
   let u=(x-.159+.047*v)/(.709-.497*v);
   let battens=abs(fract(u*10.+.5)-.5);
   cut=(1.-smoothstep(.011,.031+px*8.,battens))*visible;
   // The trailing span is tensioned. Use the smoother part of the
   // fabric between longitudinal seams, leaving the padded edge free.
   uv=vec2f(u*.486+.113+flank,v*.983+.008);
   tile=select(1,2,coral);
   density=731.;
   let side=smoothstep(.134,.259,x);
   let shoulder=smoothstep(-.418,-.218,p.z-.201*x);
   let hip=smoothstep(.086,.148,abs(x-.082-.277*p.z));
   let middle=1.-smoothstep(.122,.256,p.z);
   ao=.46+.54*shoulder*mix(hip,side,middle);
   if(tag==11u){ao*=.83;}
  }else if(cover){
   // Webbing courses cross the front flap. Separate coordinates stop
   // the vertical keepers inheriting the transverse rows of loops.
   uv=vec2f(p.x*3.31+.498,(p.z+.44)*2.559+.127);
   if(web){uv=vec2f(.238+(x-.129)*1.13,(p.z+.479)*2.831);}
   if(tag==2u){uv=vec2f(p.x*2.56+.498+(p.y-.17)*1.59,(p.z+.508)*2.08);tile=0;}
   density=1160.;
   let spine=1.-smoothstep(.096,.158,x);
   let rim=1.-smoothstep(.161,.268,p.y);
   ao=1.-.54*spine*rim;
   let under=1.-smoothstep(.011,.029,abs(x-.131));
   if(!web){ao*=1.-under*.55;}
   if(p.z>-.19&&p.z< -.014){ao*=.7+.3*smoothstep(.06,.091,x);}
  }else if(grip){
   uv=vec2f(.51+(p.z+.316)*5.64+p.y*1.6,.095+(x-.79)*5.73);
   let joint=abs(fract((p.z+.347+.21*(x-.842))*40.+.5)-.5);
   ao=(.72+.28*smoothstep(.801,.836,x))*(1.-.36*smoothstep(.302,.462,joint)*smoothstep(.84,.865,x));
   density=2100.;
  }else if(arm){
   let line=p.z+.403-.212*(x-.32);
   uv=vec2f(.471+line*3.44+p.y*.938,flank+.096+(x-.18)*1.98);
   if(coral){uv=vec2f(.562+line*3.18+p.y*.911,(x-.098)*3.31);}
   if(web){uv=vec2f(.746+line*.39,(x-.15)*2.86);}
   ao=.54+.46*smoothstep(.159,.304,x);
   density=1230.;
  }else if(leg){
   let across=x-(.072+.284*p.z);
   uv=vec2f(.539+across*3.58+p.y*.692,flank+.082+(p.z-.074)*2.103);
   if(boot){uv=vec2f(.5+(x-.33)*4.18+p.y*1.07,(p.z-.799)*3.344-p.y*.47);}
   if(web){uv=vec2f(.268+across*.59,(p.z-.26)*3.4);}
   let belt=1.-smoothstep(.017,.034,abs(across));
   ao=1.-.43*belt*(1.-smoothstep(.115,.242,p.z));
   density=1300.;
  }else if(web&&p.y<0.){
   uv=vec2f(.251+(x-.109)*.53,(p.z+.54)*2.063);
   ao=.869;
  }else{
   let shoulder=1.-smoothstep(.018,.047,abs(x-.107));
   let buckle=1.-smoothstep(.012,.036,abs(p.z+.347));
   let strapShadow=(1.-.27*shoulder)*(1.-.37*buckle);
   ao=mix(.53+.47*smoothstep(.109,.235,x),strapShadow,smoothstep(.014,.079,-p.y));
  }
  uv=.022+.956*(1.-abs(fract(.5*uv)*2.-1.));
  if(tile==0){uv.x=.061+.878*uv.x;}
  let lod=clamp(log2(max(1.,px*density*.79)),0.,7.);
  let stock=textureSampleLevel(crewTextile,repeatSampler,uv,tile,lod).rgb;
  var pigment=vec3f(.86,.886,.905);
  if(coral){pigment=vec3f(1.,.92,.90);}
  if(grip||boot){pigment=vec3f(.69,.736,.77);}
  if(web||tag==2u){pigment=vec3f(.53,.593,.65);}
  var blend=select(.852,.692,web);
  if(foil){
   blend=select(.329,.896,coral);
   if(tag==11u||tag==2u||web||tag==5u){blend=.09;}
  }
  dye=mix(dye,stock*pigment,blend);
  dye*=max(.32,1.+.37*grain+.188*oil+.329*chalk-.42*cut);
  bump+=.00039*log2(.006+dot(dye,vec3f(.27,.61,.12)))-.00063*cut;
 }else if(shell){
  // Matte crown, two inset intake grilles and a stencilled number.
  let crown=smoothstep(.112,.167,p.y);
  let pin=abs(x-.073-.053*(p.z+.7));
  let welt=1.-smoothstep(.005,.006+px,pin);
  let taper=1.-smoothstep(.049,.063,abs(p.z+.66));
  dye=mix(dye,signal,.91*crown*welt*taper);
  let bezel=1.-smoothstep(.009,.011+px,pin);
  dye*=1.-.52*(bezel-welt)*crown*taper;
  if(p.z>-.681&&p.y>.041){
   let fin=abs(p.y-.087+.32*(p.z+.593));
   let slots=1.-smoothstep(.003,.004+px,abs(fract(fin*53.+.5)-.5)/53.);
   dye*=1.-.88*slots*(1.-smoothstep(.021,.026,fin))*smoothstep(.052,.08,x);
  }
  if(p.y>.14&&p.z< -.729){
   let h=(p.z+.796)*.71;
   let field=max(x-.032,abs(h)-.0123);
   let edge=1.-smoothstep(-px,px,field);
   let trim=1.-smoothstep(.0008,.0017+px,abs(field));
   dye=mix(dye,rubber,edge);
   dye=mix(dye,vec3f(.235,.206,.148),trim*visible*.73);
   // These are the same transfer numerals on the on-foot bump shells.
   if(field<.0&&px<.006){
    let q=vec2f(-p.x/.070,-h/.029);
    let dig=select(0.,6.,q.x>0.);
    let grid=vec2f((abs(q.x)-.164)*sign(q.x)/.312,q.y/.796)+.5;
    let page=vec2f(8.+dig*24.,204.)+clamp(grid,vec2f(.01),vec2f(.99))*vec2f(22.,40.);
    let mark=textureSampleLevel(crewDetail,repeatSampler,page/256.,0.).a;
    let valid=1.-smoothstep(.471,.524,max(abs(grid.x-.5),abs(grid.y-.5)));
    dye=mix(dye,vec3f(.539,.504,.419),mark*valid*(1.-smoothstep(.0022,.006,px)));
   }
  }
  let bracket=1.-smoothstep(.019,.039,x);
  ao=1.-.56*bracket*smoothstep(.185,.217,p.y);
  dye*=1.+.45*grain+.49*chalk+.173*oil;
  bump=.00016*grain+.00009*chalk;
 }else if(tag==14u){
  let slot=1.-smoothstep(.002,.0032+px,abs(fract((p.y+.014)*96.+.5)-.5)/96.);
  let grille=(1.-smoothstep(.03,.045,x))*(1.-smoothstep(-.884,-.847,p.z));
  dye=vec3f(.046,.052,.054)*(1.-.92*slot*grille);
  dye*=1.+.46*grain+.45*chalk;
 }else if(idTab){
  dye=vec3f(.009,.01,.011)*(1.+grain*.45+oil*.71);
  let z=p.z+.253;
  let border=max(x-.068,abs(z)-.026);
  let twine=1.-smoothstep(.0006,.0015+px,abs(border));
  dye=mix(dye,vec3f(.219,.187,.146),twine*visible*.73);
  // Curved stencil strokes for the SAR identification strip. Each
  // letter is 25 mm across, with a 5 mm gap between neighbouring cuts.
  if(px<.007){
   let i=clamp(round(p.x/.033),-1.,1.);
   let local=vec2f(p.x-i*.033,z)/.018;
   let pt=vec2f(local.x+local.y*.068,local.y);
   let side=abs(pt.x);let alt=abs(pt.y);
   var sd=1.;
   if(i< -.5){
    let q=select(-pt,pt,pt.y<0.);
    let top=abs(length(max(abs(q+vec2f(.009,.423))-vec2f(.279,.097),vec2f(0.)))-.317)-.163;
    let gap=min(q.x-.249,q.y+.502);
    let bridge=max(abs(pt.y)-.157,side-.306);
    sd=min(bridge,max(top,gap));
   }else if(i>.5){
    let arc=abs(length(max(abs(pt-vec2f(.031,-.412))-vec2f(.216,.082),vec2f(0.)))-.323)-.163;
    let leg=max(abs(pt.x-.486*pt.y-.065)-.201,abs(pt.y-.388)-.562);
    let stem=max(abs(pt.x+.455)-.178,alt-1.);
    sd=min(min(stem,leg),arc);
   }else{
    let edges=max(abs(side-(.371+.24*pt.y))-.177,alt-1.);
    let link=max(abs(pt.y-.328)-.157,side-.321);
    sd=min(edges,link);
   }
   let fade=px*29.;
   let coat=(1.-smoothstep(-fade,fade,sd))*(1.-smoothstep(.0037,.007,px));
   dye=mix(dye,vec3f(.533,.475,.373),coat*(.872+.185*chalk+.187*grain));
  }
 }else if(steel){
  let rub=clamp(.62*chalk+.47*grain+.24*oil-.063,0.,.59);
  dye=mix(dye,vec3f(.309,.287,.256),rub*visible);
  if(helmet&&x>.147){dye*=1.-.78*(1.-smoothstep(.001,.002+px,abs(p.y-.06+(p.z+.709)*.51)));}
 }else if(tape>0.){
  dye*=.88+.32*grain+.42*chalk+.21*oil;
 }
 // Two derivatives recover surface relief from the photographed folds.
 // Bounded slopes keep subpixel seams stable during a steep bank.
 let ax=cross(dy,normal);let ay=cross(normal,dx);let det=dot(dx,ax);
 let slope=sign(det)*(dpdx(bump)*ax+dpdy(bump)*ay)/max(.00000001,abs(det));
 let n=normalize(normal-clamp(slope,vec3f(-.188),vec3f(.188))*visible*select(1.,0.,glass));
 let nv=clamp(dot(n,eye),.001,1.);
 let eve=nightfall();
 let key=mix(vec3f(1.69,1.505,1.306)*sunlightPower(),vec3f(.089,.144,.228),eve)*sunlit(c.at+n*.039,n);
 let warm=vec3f(.084,.076,.072)*(1.-n.y);
 let sky=daylightIrradiance(n)*(.82-.57*eve)+warm+vec3f(.061,.084,.139)*eve;
 let hemi=sky*ao;let lit=key*mix(.26,1.,ao);
 let sun=max(0.,dot(cityFxSun.xyz,n));
 let halfAngle=cityFxSun.xyz+eye;
 let h=halfAngle*inverseSqrt(max(.00001,dot(halfAngle,halfAngle)));
 let nh=clamp(dot(h,n),0.,1.);let vh=clamp(dot(eye,h),0.,1.);
 let rim=(1.-nv)*(1.-nv)*(1.-nv);
 let wrap=select(.036,.131,cloth);
 let diffuse=max(0.,(dot(n,cityFxSun.xyz)+wrap)/(1.+wrap));
 var rgb=dye*(hemi+diffuse*lit+firelight(c.at,n));
 var rough=select(.59,.81,cloth);
 if(grip||boot||shell){rough=.552;}
 if(steel){rough=.405;}
 if(glass){rough=.205;}
 rough=clamp(rough+.146*grain+.11*oil,.19,.927);
 let a=rough*rough;let aa=a*a;let d=1.+nh*nh*(aa-1.);
 let k=(rough+1.)*(rough+1.)*.125;
 let geom=1./max(.003,4.*mix(nv,1.,k)*mix(sun,1.,k));
 let base=select(select(.033,.014,cloth),.07,glass);
 let f0=select(vec3f(base),dye*.77+.054,steel);
 let fres=mix(f0,vec3f(1.),pow(1.-vh,5.));
 let gloss=min(2.65,sun*.31831*aa*geom/max(.00001,d*d));
 rgb+=lit*fres*gloss+hemi*(f0*(.17+.38*(1.-rough))+.064*rim)*(1.-.53*rough);
 if(cloth){rgb+=vec3f(.55,.661,.779)*rim*(.013+.036*sun)*ao*(.3+.62*sky.y+.31*key.y);}
 if(tape>0.){rgb+=vec3f(.14,.146,.131)*pow(nv,7.)*(.63+.4*grain+.15*oil)*ao;}
 if(glass){
  // Laminated smoke shield with a brighter grazing reflection, a sealed
  // dark edge and narrow horizon. The sky rolls as the pilot banks.
  let r=reflect(-eye,n);
  let glaze=skyWash(r);
  let horizon=1.-smoothstep(.009,.046+px,abs(r.y-.017+.002*chalk));
  let tint=mix(vec3f(.338,.225,.102),vec3f(.115,.327,.448),smoothstep(.476,.941,nv));
  let ground=vec3f(.034,.048,.071)*(1.-.68*eve);
  let reflectance=mix(ground,glaze,smoothstep(-.163,.084,r.y));
  let edge=1.-smoothstep(.045,.064,abs(p.y-.083)+.099*x);
  let haze=textureSampleLevel(crewDetail,repeatSampler,vec2f(p.x*2.74+.5,.416-p.y*1.6),0.).a;
  rgb+=vec3f(.028,.032,.035)*haze*visible * (1.-.89*eve);
  rgb+=tint*reflectance*(.36+.078*edge+1.37*rim)+vec3f(.069,.081,.095)*horizon*(1.-.89*eve);
 }
 if(tag==10u){rgb=vec3f(1.42,.204,.021);}
 return max(vec3f(0.),rgb);
}
${jetPaint}
${packPaint}
fn fragment(c:VertexOutput)->vec4f{
 if(c.drive.z>4.5){return vec4f(aerial(caseFinish(c),c.at),1.);}
 if(c.drive.z>3.5){return vec4f(aerial(jetSurface(c),c.at),1.);}
 if(c.drive.z>2.5){return vec4f(aerial(flightSilk(c),c.at),1.);}
 let p=c.local;
 let heat=smoothstep(1.67,2.04,p.z)*(.14+.18*c.drive.x);
 var rgb=tubeMaterial(p,c.n,c.at,c.gear,select(.024+heat,.086,c.drive.y<0.));
 // A porcelain identification stripe and black stencils are printed
 // into the wing finish. Use derivatives to retire ink smaller than a pixel.
 let x=abs(p.x);
 let aa=max(.0005,fwidth(x)+fwidth(p.z));
 let d=vec2f(x-.434,p.z-.296-.666*x-.535);
 let dash=abs(fract((p.z-x*.641)*36.)-.5);
 let small=(1.-smoothstep(.002,.009,aa))*(1.-smoothstep(.17,.22,dash));
 if(c.gear.z>.5&&c.gear.z<1.5&&c.gear.x==4.){
  let band=tubeInk(max(abs(d.x)-.094,abs(d.y)-.032),aa);
  let mark=tubeInk(max(abs(x-.367)-.067,abs(p.z-x*.641-.815)-.037),aa);
  rgb*=1.-.71*band-.72*mark*small;
 }
 if(c.drive.z>1.5){
  let radial=length(p.xy);
  let phi=atan2(p.y,p.x+.00001);
  let seam=(1.-smoothstep(.015,.029,aa))*smoothstep(.916,.999,cos(20.*phi));
  let warm=c.drive.x;
  let mouth=1.-smoothstep(.078,.171,radial);
  if(c.gear.x==8.){
   rgb=vec3f(.026,.028,.033)+vec3f(12.6,3.36,.39)*warm*(.77+.23*cos(phi*18.));
  }else{
   let inner=mouth*(1.-seam);
   rgb*=mix(vec3f(.72,.808,.96),vec3f(.482,.277,.21),smoothstep(.325,.438,p.z))*(1.-.48*seam);
   rgb+=vec3f(2.63,.425,.059)*warm*(inner+.62*mouth);
  }
 }else if(c.gear.x==8.&&c.drive.y<0.&&c.drive.y>-.5){
  rgb=vec3f(.057,.041,.037);
 }else if(c.gear.x==8.&&c.drive.y>=0.){
  let r=length(p.xy);
  let ring=smoothstep(.076,.079,r)*(1.-smoothstep(.088,.095,r));
  let cells=.829+.171*cos(16.*atan2(p.y,p.x+.0001));
  rgb=mix(vec3f(10.,6.39,2.22),vec3f(1.21,.093,.014),smoothstep(.023,.14,r));
  rgb*=(.652+.63*c.drive.x)*(1.-ring*.537)*cells;
 }
 return vec4f(aerial(rgb,c.at),1.);
}
fn throughFold(c:VertexOutput)->vec4f{if(!beyondFold(c.at)){discard;}return fragment(c);}
`;
