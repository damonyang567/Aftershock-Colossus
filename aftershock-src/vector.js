import {supportGrip} from './games/rescueGrip.js';
// Field instruments share a pressure cell and a sprung rear sight.
// The portal head is a coaxial pair of counter-rotating ceramic collars.
// The tractor's four separate fork assemblies open under load.
import {lathe,rounded} from './games/tube.js';
import {onFoot} from './games/loadout.js';
import {xr} from './games/headset.js';
import {state as s} from './state.js';
import {lens} from './eye.js';
import {standby,aside} from './standby.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const attributes={fieldNormal:"float32x3",fieldFinish:"float32x3"};
const gun=standby(spawn({vector:false,at:[aside,0,0,0],size:[2,2,2]}),t=>t.vector);
const motion=new Float32Array(16);
const cutter=.956,torch=.972;
export const pilotY=.076;
export const buffers={fieldAction:motion};
export function mesh(m){
 const {turn}=lathe(m,true),{pad}=rounded(m);
 supportGrip(m,11);
 function ring(z,r,w,paint,part=0,inner=r-.014){
  turn(0,0,[[z,inner],[z,r-.004],[z+.003,r],[z+w-.003,r],[z+w,r-.004],[z+w,inner],[z,inner]],paint,part>=7?16:32,2,part);
 }
 // Forged shoe, overmoulded shock mount, sockets and ceramic leads.
 pad(0,-.081,.432,.111,.125,.226,.016,1);
 pad(0,-.063,.553,.142,.049,.251,.01,3);
 turn(0,0,[[.282,0],[.282,.062],[.294,.076],[.363,.083],[.402,.098],[.432,.098],[.45,.071],[.625,.071],[.657,.088],[.738,.088],[.746,.068],[.746,.046],[.501,.042]],1,32);
 for(let i=0;i<6;i++)ring(.305+i*.011,.085,.008,2,0,.072);
 ring(.377,.093,.016,3,0,.082);ring(.396,.102,.024,2);
 ring(.424,.102,.014,4);ring(.45,.085,.012,5);
 for(let i=0;i<9;i++)ring(.472+i*.016,.079,.011,i%3===0?4:3);
 ring(.623,.094,.023,2);ring(.655,.093,.021,4);
 // A recessed rear circular power meter and a polarized glass centre.
 turn(0,0,[[.277,0],[.277,.028,5],[.28,.032,2],[.28,.037,3],[.275,.041,4],[.275,.049,1],[.282,.057]],2,40);
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;
  pad(.056*Math.cos(a),.056*Math.sin(a),.28,.006,.006,.006,.001,i%4===0?5:3);
 }
 for(const j of [-1,1]){
  pad(j*.079,0,.418,.036,.097,.204,.009,2);
  pad(j*.096,.006,.405,.011,.068,.165,.005,6);
  pad(j*.103,.018,.409,.004,.009,.112,.001,5);
  for(let i=0;i<5;i++)pad(j*.103,-.004,.376+i*.018,.004,.018,.007,.001,1);
  for(const z of [.344,.471])turn(.026,z,[[j*.098,.008],[j*.105,.007],[j*.105,0]],3,8,0,0,true);
  turn(j*.067,.063,[[.414,.016],[.443,.018],[.477,.011],[.613,.011],[.635,.018],[.671,.018]],3,12);
  turn(j*.067,.063,[[.502,.012],[.597,.012]],5,12);
 }
 pad(0,.089,.409,.059,.025,.114,.006,1);
 for(let j=0;j<5;j++)pad(0,.102,.367+j*.018,.039,.004,.009,.001,5);
 ring(.687,.118,.028,6,1,.083);ring(.716,.119,.011,7,1,.084);
 ring(.736,.127,.033,6,2,.081);ring(.774,.117,.009,8,2,.078);
 ring(.786,.111,.017,3,2,.074);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
  pad(.114*x,.114*y,.702,.012,.012,.021,.003,1,1);
  pad(.12*x,.12*y,.757,.014,.014,.042,.003,2,2);
  pad(.116*x,.116*y,.735,.011,.011,.012,.002,i%2?8:7,2);
 }
 // Fork geometry is authored upright once and indexed around the bore.
 for(let j=3;j<7;j++){
  pad(0,.096,.654,.055,.058,.122,.009,2,j);
  pad(0,.119,.721,.043,.045,.135,.007,6,j);
  pad(0,.134,.809,.029,.028,.137,.005,3,j);
  pad(0,.115,.88,.046,.063,.058,.008,1,j);
  pad(0,.084,.883,.028,.022,.045,.006,5,j);
  pad(0,.142,.739,.018,.005,.084,.002,5,j);
  for(let i=0;i<4;i++)pad(0,.148,.79+.015*i,.022,.006,.006,.001,2,j);
  turn(.116,.65,[[-.032,0],[-.032,.011],[.032,.011],[.032,0]],3,10,0,j);
 }
 // The same grip takes a shielded cutting lens or a vented burner.
 turn(0,0,[[.695,.087],[.708,.099,6],[.779,.099],[.79,.076,3],[.842,.064],[.858,.043],[.938,.043,3],[cutter,.036],[cutter,.022,5],[.938,.022]],2,24,2,7);
 ring(.762,.103,.014,5,7,.094);
 ring(.906,.05,.015,5,7,.042);
 for(const side of [-1,1]){
  pad(side*.066,.064,.788,.029,.044,.202,.007,3,7);
  pad(side*.066,.087,.784,.017,.004,.134,.001,5,7);
 }
 // Tesla / Boring Company-style pressurized flamethrower carbine (part 8).
 // Matte-white upper shell, charcoal forend & receiver, top propane canister,
 // brushed gunmetal barrel shroud, copper igniter nozzle and piezo pilot tip.
 pad(0,-.068,.44,.088,.086,.34,.012,1,8);
 pad(0,-.062,.595,.092,.054,.21,.011,1,8);
 for(let i=0;i<6;i++)pad(0,-.092,.52+i*.026,.042,.01,.012,.002,2,8);
 // Keep this internal plate forward of the depth compression transition
 // even at full recoil. A long face crossing it pokes through the shell.
 pad(0,.005,.52,.094,.096,.36,.012,2,8);
 // Sleek matte-white tactical carbine shell & angled cheek fairings.
 pad(0,.018,.31,.112,.116,.16,.018,9,8);
 pad(0,.024,.47,.122,.106,.24,.018,9,8);
 pad(0,.016,.635,.108,.086,.15,.016,9,8);
 pad(0,.076,.31,.086,.034,.11,.009,9,8);
 for(const j of [-1,1]){
  pad(j*.062,.012,.49,.018,.074,.29,.007,9,8);
  pad(j*.071,.014,.48,.005,.042,.21,.002,1,8);
  for(let i=0;i<5;i++)pad(j*.073,.014,.41+i*.034,.005,.032,.009,.001,9,8);
  pad(j*.072,.046,.48,.004,.006,.14,.001,5,8);
 }
 // Rear pressure/heat status LED bar facing the operator.
 pad(0,.032,.232,.062,.034,.012,.004,1,8);
 for(let i=0;i<5;i++)pad(-.02+i*.01,.032,.225,.006,.018,.004,.001,5,8);
 // Top-mounted pressurized propane/fuel canister, clamps, valve & gas line.
 // Turn the rubber seats, bevels and steel straps with the bottle so
 // that the long cylinder face cannot cut across them under recoil.
 const bottle=[[.355,0],[.362,.032],[.378,.044]];
 for(const cz of [.425,.555]){
  bottle.push([cz-.013,.044,1],[cz-.011,.046,1],[cz-.009,.046,3],
   [cz-.007,.049,3],[cz+.007,.049,3],[cz+.009,.046,1],[cz+.011,.046,1],[cz+.013,.044]);
  pad(0,.068,cz,.052,.032,.018,.004,3,8);
 }
 bottle.push([.595,.044],[.625,.034],[.645,.016,4],[.668,.016,4],[.668,0]);
 turn(0,.104,bottle,2,24,2,8);
 turn(0,.104,[[.349,0],[.349,.017,5],[.351,.022,3],[.355,.026,1]],3,18,2,8);
 pad(0,.084,.662,.022,.046,.022,.005,4,8);
 turn(0,.078,[[.652,0],[.66,.01,4],[.775,.01,4],[.785,.007,4],[.785,0]],4,12,2,8);
 // Brushed gunmetal fluted barrel shroud & cooling fins.
 turn(0,0,[[.685,.062,2],[.702,.076,3],[.885,.068,3],[.895,.052,2],[.895,.036,1],[.71,.036,1]],3,24,2,8);
 for(let i=0;i<5;i++)ring(.725+i*.032,.078-i*.0015,.012,i%2===0?3:2,8,.062);
 for(const j of [-1,1])for(let i=0;i<3;i++)pad(j*.068,0,.74+i*.045,.01,.016,.024,.002,1,8);
 // Machined copper/brass venturi igniter nozzle, stabilizer prongs & pilot tip.
 turn(0,0,[[.888,.054,4],[.908,.062,4],[.948,.056,4],[torch,.064,4],[torch,.048,1],[.925,.036,1]],4,24,2,8);
 ring(.902,.066,.014,4,8,.055);
 for(const j of [-1,1])pad(j*.046,-.01,.958,.01,.012,.042,.002,4,8);
 turn(0,pilotY,[[.77,0],[.778,.008,3],[.942,.008,3],[.962,.006,4],[.962,0]],3,12,2,8);
 pad(0,pilotY-.01,.964,.014,.026,.016,.004,4,8);
 pad(0,pilotY,torch+.002,.011,.011,.014,.004,7,8);
}
let equip=0,draw=0,kick=0,hold=0,spin=0,turn=0,tilt=0,sx=0,sy=0,heat=0,fire=0;
export function torchInHand(){return equip===2;}
export function workBeam(){
 const shot=s.workShot;
 return shot&&shot.tool===equip&&equip===s.tool&&shot.at===s.lastShot&&shot.at>=draw?shot:null;
}
export function instrument(dt){
 const tool=s.ready&&!s.scout&&!s.loading&&!s.playing&&!s.syncing&&!s.onboard&&!s.driving&&s.game!==3&&!s.blockView&&!s.racing&&!s.wing?s.tool:0;
 const work=(tool===1||tool===2)&&onFoot(s)&&!s.hidden&&!s.armory&&!xr.active?tool:0;
 if(!work&&tool!==11&&tool!==12){
  if(equip){gun.vector=false;equip=0;}
  return;
 }
 const p=lens.at,q=gun.at,look=lens.eye.look,now=time.now;
 q.x=p.x;q.y=p.y;q.z=p.z;
 if(tool!==equip){equip=tool;gun.vector=true;draw=now;turn=look.turn;tilt=look.tilt;sx=sy=hold=heat=fire=0;}
 const g=tool===12,hand=g&&s.status?.hands?.find(h=>h.owner===s.owner&&h.gravity);
 const reduce=me?.reduceMotion?0:1;
 const decay=Math.exp(-dt*18);
 const bound=a=>Math.min(.035,Math.max(-.035,a));
 sx=bound(sx*decay+.137*bound(look.turn-turn));sy=bound(sy*decay+.15*bound(look.tilt-tilt));turn=look.turn;tilt=look.tilt;
 hold+=((hand?1:0)-hold)*(1-Math.exp(-dt*12));
 if(work===2){
  const age=now-(workBeam()?.at??-9),firing=age>=0&&age<.15;
  fire+=((firing?1:0)-fire)*(1-Math.exp(-dt*(firing?24:11)));
  heat+=((firing?1:0)-heat)*(1-Math.exp(-dt*(firing?2.2:.72)));
  kick=firing?.28+.14*(1-age/.15):fire*.16;
 }else if(work){
  const age=now-(workBeam()?.at??-9);
  fire=heat=0;
  kick=age>=0&&age<.16?.15*(1-age/.16):0;
 }else{
  fire=heat=0;
  const age=now-(s.fieldPulse?.t??-9),heavy=s.fieldPulse?.kind==="throw"||s.fieldPulse?.kind==="push";
  kick=age>=0&&age<.5?(heavy?1:.61)*Math.sin(Math.min(1.57,age*49))*Math.exp(-age*10):0;
 }
 spin=(spin+(1.7+5.1*hold+kick*28)*dt)%6.283185;
 const equipDrop=1-Math.min(1,Math.max(0,(now-draw)/.218));
 const bob=s.bob||0,step=s.step||0;
 const rumbleX=work===2?fire*(.0023*Math.sin(now*53)+.0014*Math.cos(now*89)):0;
 const rumbleY=work===2?fire*(.0021*Math.cos(now*61)+.0012*Math.sin(now*97))+.0026*Math.sin(now*1.85):0;
 motion.set([(work?.248:.211)*Math.min(1,canvas.width/canvas.height*.86)+reduce*(sx+.006*step*Math.cos(bob)+rumbleX),
 (work?-.251:-.218)+reduce*(.005*step*Math.sin(2*bob)+.002*Math.cos(now*2.7)-sy-.32*equipDrop*equipDrop+rumbleY),-.079*kick*reduce,
 Math.min(1.35,Math.tan((lens.camera||1.014)*.5)/.556),+g,spin,hold,kick,work?+(tool===2):s.lastGate||0,reduce,.08+.13*kick*reduce,.059*hold,
 work,work===1?cutter:torch,heat,fire]);
 gpu.writeBuffer(motion);
}
export const shader=`
var<uniform> fieldAction:array<vec4f,4>;
// Share the complete pose with the first-person beam, including the
// equip animation, roll, recoil and the equipment lens at narrow FOVs.
fn fieldPoint(p:vec3f)->vec3f{
 let a=fieldAction[0];let angle=fieldAction[2].z;
 let y=a.y+cos(angle)*p.y+sin(angle)*(p.z-.4);
 let z=.4+a.z-sin(angle)*p.y+cos(angle)*(p.z-.4);
 let side=camera.right*(a.x+p.x)+camera.up*y;
 return equipmentPoint(camera.forward*z+side*a.w,.5);
}
struct VertexOutput{at:vec3f,n:vec3f,local:vec3f,metal:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;let b=fieldAction[1];let c=fieldAction[2];
 let part=v.fieldFinish.z;let fork=part>2.5&&part<6.5;
 let work=fieldAction[3].x;
 let isTorch=work>1.5;
 let isHand=v.fieldFinish.x>=19.5;
 let head=select(select((part<2.5),fork,b.x>.5),part==6.+work,work>.5);
 let skipTorchBase=isTorch&&part<.5&&!isHand;
 if(!isMainCamera||skipTorchBase||(part>.5&&!head)){o.at=camera.at-camera.forward;return o;}
 var p=v.at+vec3f(0.,0.,.5);var n=v.fieldNormal;
 o.local=p;o.metal=vec3f(v.fieldFinish.xy,-v.fieldFinish.z);
 if(part>.5&&work<.5){
  let theta=select(b.y*select(1.,-1.,part>1.5),.71+1.5707963*(part-3.),fork);
  if(fork){
   let swing=.16-.265*b.z+.32*b.w;
   let pivot=vec2f(.116,.65);
   let hinge=mat2x2f(cos(swing),-sin(swing),sin(swing),cos(swing));
   p=vec3f(p.x,pivot+hinge*(p.yz-pivot));n=vec3f(n.x,hinge*n.yz);
  }
  let rot=mat2x2f(cos(theta),sin(theta),-sin(theta),cos(theta));
  p=vec3f(rot*p.xy,p.z-.044*b.w);n=vec3f(rot*n.xy,n.z);
 }
 let forward=camera.forward*cos(c.z)+camera.up*sin(c.z);
 let lift=camera.up*cos(c.z)-camera.forward*sin(c.z);
 let right=camera.right;
 o.n=right*n.x+lift*n.y+forward*n.z;
 o.at=fieldPoint(p);return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let id=u32(c.metal.x+.5);let p=c.local;let b=fieldAction[1];
 let isTorch=fieldAction[3].x>1.5;
 let torchHeat=fieldAction[3].z;let torchFire=fieldAction[3].w;
 let footprint=length(fwidth(c.metal.yz))*.57;
 if(id>=20u){
  let bank=select(select(vec3f(.013,.824,1.88),vec3f(1.93,.166,.054),fieldAction[2].x>.5),vec3f(.32,1.59,.45),b.x>.5);
  let glow=select(bank*(.055+.245*b.w+.149*b.z),vec3f(2.6,.82,.14)*(.05+torchFire*1.35)+vec3f(.06,.38,.92)*.14,isTorch);
  return kitSurface(c.at,c.n,p,id,c.metal.yz,footprint,glow);
 }
 let n=normalize(c.n);let eye=normalize(camera.at-c.at);
 let rim=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
 let isWhite=id==9u;
 let metal=select(select(.24,.34,isWhite),.84,id==3u||id==4u);
 let dark=vec3f(.013,.018,.024);
 var coat=array<vec3f,10>(dark,dark,vec3f(.051,.066,.082),vec3f(.334,.383,.441),vec3f(.68,.29,.095),dark,
 select(vec3f(.39,.52,.58),vec3f(.72,.246,.031),b.x>.5),dark,dark,vec3f(.82,.84,.87))[min(id,9u)];
 let uv=vec2f(p.z+.4*p.y,p.x+.83*p.y-.12*p.z);
 let grain=cloudN(uv*973.)-.5;let scuff=cloudN(uv*vec2f(92.,524.))-.5;
 let edge=clamp(c.metal.y*(.57+grain)+.13*scuff,0.,1.);
 coat=mix(coat,select(vec3f(.478,.442,.38),vec3f(.95,.96,.98),isWhite),edge*select(.69,.32,isWhite));
 let sun=max(0.,dot(n,cityFxSun.xyz));
 let sky=mix(vec3f(.388,.472,.563),vec3f(.066,.098,.16),nightfall())*(.89+.43*n.y);
 let key=vec3f(1.98,1.71,1.39)*sunlightPower()*sunlit(c.at,n);
 let glint=pow(max(0.,dot(n,normalize(eye+cityFxSun.xyz))),mix(31.,188.,metal));
 let cool=vec3f(.013,.824,1.88);let warm=vec3f(1.93,.166,.054);
 var dye=select(select(cool,warm,fieldAction[2].x>.5),vec3f(.32,1.59,.45),b.x>.5);
 if(isTorch){dye=mix(vec3f(.08,1.35,2.6),vec3f(2.8,.72,.06),torchHeat);}
 if(id==7u){dye=select(cool,vec3f(.35,2.6,6.2),isTorch);}
 if(id==8u){dye=warm;}
 let light=.87+.125*sin(camera.time*5.+p.z*45.)+.78*b.z+b.w*3.;
 if(id==5u||id==7u||id==8u){
  if(isTorch&&id==7u){
   let flicker=1.+.22*sin(camera.time*29.)+.14*cos(camera.time*47.)+torchFire*2.2;
   return vec4f(dye*flicker+vec3f(.45,.75,1.)*torchFire,1.);
  }
  return vec4f(dye*light+vec3f(.33)*b.w,1.);
 }
 let spec=skyWash(reflect(-eye,n))*(.047+.31*rim)*metal+key*glint*(.18+metal);
 let wear=select(.103*grain+.13*scuff,.03*grain+.02*scuff,isWhite);
 let spill=firelight(c.at,n);
 // Successive close hits share the same white housing and muzzle glow.
 let diffuse=coat*(sky+key*sun+spill*select(.54,.3/(1.+.24*spill.r),isTorch))*(1.+wear);
 var rgb=diffuse+spec;
 if(isTorch){
  // The pressure vessel is unlit metal. Occlude its two seats and
  // the white fairing beneath it, leaving the straps reflective.
  let saddle=smoothstep(.34,.39,p.z)*(1.-smoothstep(.59,.65,p.z));
  let gap=length(p.xy-vec2f(0.,.104));
  let seat=min(abs(p.z-.425),abs(p.z-.555));
  let contact=select(.38*(1.-smoothstep(.011,.024,seat)),.51,isWhite);
  let shade=saddle*contact*(1.-smoothstep(.043,.074,gap));
  rgb*=select(1.,1.-shade,id==2u||isWhite);
  let facing=max(0.,dot(n,normalize(camera.forward+camera.up*.14)));
  let flameBounce=torchFire*smoothstep(.38,.97,p.z)*(.21+.79*facing);
  let pilotBounce=(.16+.35*torchFire)*smoothstep(.84,.98,p.z)*(.3+.7*facing);
  rgb+=coat*vec3f(2.4,.82,.14)*flameBounce*1.25+coat*vec3f(.12,.68,1.8)*pilotBounce;
  let lip=smoothstep(.88,.974,p.z)*(1.-smoothstep(.063,.076,p.y));
  rgb+=vec3f(2.4,.42,.035)*torchHeat*torchHeat*lip;
 }else{
  let bleed=(.13+.35*b.w)*exp(-abs(p.z-.472)*37.)+.061*b.z;
  rgb+=dye*bleed*light;
 }
 return vec4f(rgb,1.);
}
`;
