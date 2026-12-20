import {guideGarageAmmo} from '../garageAmmo.js';
import {vergeDisplay} from '../verge.js';
import {placement} from './placement.js';
import {showParcel,clearParcel,hasParcel} from './parcel/live.js';
import {showReceiver,clearReceiver} from './receiver.js';
import {showRain,clearRain} from './rainFixture.js';
import {showLamps,clearLamps} from './afterglowPost.js';
import {showBreaker,clearBreaker} from './breaker.js';
import {clearPress,showPress} from './press/machine.js';
import {showAmber,clearAmber} from './amber.js';
import {showFinale,clearFinale} from './firstLight.js';
import {showParade,clearParade} from './paradeShow.js';
import {showFieldCases,clearFieldCases,fieldCase} from './travelCase.js';
import {showCases,clearCases} from './wallCase.js';
import {badgeOffer,wallSites,mounted} from '../wall.js';
import {wallOffer} from '../combat/arsenal.js';
import {postLabel} from '../gale.js';
import {streetSites,stockedSite,supplyWait,magPrice} from '../supplies.js';
import {commas} from '../../games/rounds.js';
// Service stops, active drops and short-lived revive markers. These are
// all local decorations of the current room snapshot, never collision data.
import {remaining} from '../survival.js';
import {showMedals,clearMedals} from './dropMotion.js';
import {keepsakes,rewards} from './rewards.js';
import {lathe,rounded} from '../../games/tube.js';
export const schema={kind:'u8'};
export const local=true;
export const pointerEvents='none';
export const bounds=[2.4,3.8,2.4];
export const attributes={postNormal:'float32x3',postTrim:'float32x3'};
const codes={gale:0,vesper:1,ammo:2,armor:3};
const colors=['#7affc5','#efafff','#ffce79','#86cdfd','#ffce79','#ff866f','#ffdc76','#ff866f',
 '#ffc76d','#a2bad0','#95f5a0','#ffac8f','#83edff','#ffce79','#ff9889','#ffe2ac','#74ffc2'];
const names=['GALE POST','VESPER','AMMO','ARMOR','AMMO','HEALTH','+150 PTS','REVIVE'];
const marks=new Map();
const signs=new Map();
let epoch=0,displayNav=null,shelves=null,told=-1,paid=null;
// Let the HUD take over inside use range. Otherwise an eye-height
// price sign can fill the screen as the player walks past its post.
function visibility(a,y,eye,near=1.5){
 if(!eye)return 16;
 const d2=(eye.x-a.x)**2+(eye.y-a.y-y)**2+(eye.z-a.z)**2;
 if(!(d2<(near+1)**2))return 16;
 if(d2<=near*near)return 0;
 const t=Math.sqrt(d2)-near;
 return Math.round(16*t*t*(3-2*t));
}
function faded(style,n){
 return n===16?style:n?style+'opacity:'+n/16+';':'display:none;pointer-events:none;';
}
function signStyle(ink,size){
 return 'pointer-events:none;white-space:nowrap;text-align:center;font:900 '+size+
  'px/1.12 sans-serif;letter-spacing:.6px;color:'+ink+';padding:3px 6px;background:#07121be0;border-bottom:2px solid '+
  ink+';border-radius:3px;text-shadow:0 1px 2px #000;';
}
const signSize=d=>Math.min(16,11+Math.max(0,Math.floor((d-2)/4)));
// The press and switch own their signs and remove them inside use range.
// Size those same local boxes. Never put a duplicate over the price or
// change the compact machine's distance or its animation clock.
function fitSign(w,a,eye,h,prefix,ink,limit){
 if(!a||!eye||typeof near!=='function')return;
 const y=a.y+h,d=Math.hypot(a.x-eye.x,y-eye.y,a.z-eye.z);
 if(d<2.35||d>limit)return;
 let q=signs.get(prefix);
 if(!q||!placement(q.label)){
  if(q?.checked===w.frame)return;
  q={checked:w.frame};signs.set(prefix,q);
  for(const t of near([1,a.x,y,a.z],.05,'text')){
   if(t.style&&t.text?.startsWith(prefix)){q.label=t;break;}
  }
 }
 const size=signSize(d);
 if(q.label&&size!==q.size){q.label.style=signStyle(ink,size);q.size=size;}
}
function mark(k,a,kind,text,eye){
 if(!Number.isFinite(a.x+a.y+a.z))return;
 let t=marks.get(k);
 if(t&&kind===0&&!!t.body===hasParcel()){erase(t,k);t=null;}
 if(t&&(!t.style||!placement(t.label)||t.body&&!placement(t.body))){erase(t,k);t=null;}
 const y=kind===15?a.height+.66:kind===16?.76:kind===14?2.08:kind===13?1.14:
  kind>=11?1.72:kind>=7?1.38:kind>=4?.84:kind===1?1.97:1.54;
 // Keep the hovering label off the open box and its prize, and only
 // reveal station signs as the player actually approaches them.
 const store=kind<4||kind>=11;
 const d=eye&&store?Math.hypot(eye.x-a.x,eye.y-a.y-y,eye.z-a.z):0;
 const maxRange=kind<4?13:text.includes('POWER OFF')?8:10;
 let fade=d>maxRange?0:visibility(a,y,eye,kind===0&&hasParcel()?3.55:store?2:1.5);
 if(store&&fade>0&&d>maxRange-3){
  const u=Math.max(0,Math.min(1,(maxRange-d)/3));
  fade=Math.round(fade*u*u*(3-2*u));
 }
 // One CSS pixel is one centimetre. Only update at distance bands, so
 // the card stays readable from the far curb without layout every frame.
 const size=store?signSize(d):10;
 const ink=a.costInk||colors[kind];
 if(!t){
  const style=signStyle(ink,size);
  const label=spawn({at:[1,a.x,a.y+y,a.z],style:faded(style,fade),text});
  const labelOnly=kind>=15||kind>=7&&kind<10&&k!=='garageAmmo'||kind===0&&hasParcel();
  let body=null;
  if(!labelOnly){
   const pose={'outbreak/visual/station':{kind},at:[1,a.x,a.y,a.z],size:[4,4,4]};
   // Face Velvet Verge toward its checked approach on the promenade.
   if(kind===10&&Number.isFinite(a.yaw))pose.rotation=[0,a.yaw,0];
   body=spawn(pose);
  }
  t={label,body,text,style,fade,size,x:a.x,y:a.y,z:a.z};marks.set(k,t);
 }else if(fade!==t.fade||size!==t.size){
  if(size!==t.size){t.style=signStyle(ink,size);t.size=size;}
  t.label.style=faded(t.style,fade);t.fade=fade;
 }
 if(text!==t.text){t.label.text=text;t.text=text;}
 if(t.x!==a.x||t.y!==a.y||t.z!==a.z){
  t.x=a.x;t.y=a.y;t.z=a.z;
  const p=t.label.at;
  p.x=a.x;p.y=a.y+y;p.z=a.z;
  if(t.body){const b=t.body.at;b.x=a.x;b.y=a.y;b.z=a.z;}
 }
 t.epoch=epoch;
}
function erase(t,key){
 if(placement(t.label))destroy(t.label);
 if(placement(t.body))destroy(t.body);
 marks.delete(key);
}
export function clearMarks(){
 shelves=null;signs.clear();
 if(displayNav){displayNav.vergeSite=displayNav.lightGoal=displayNav.garageAmmo=null;displayNav.garageAmmoFrame=undefined;displayNav.rivetLocked=false;displayNav=null;}
 marks.forEach(erase);
 clearMedals();clearCases();clearFieldCases();clearAmber();clearBreaker();
 clearParcel();clearPress();clearReceiver();clearRain();clearFinale();
 clearLamps();clearParade();
}
function showStreet(w,nav,p,eye){
 if(!p?.gear||nav?.map!==2&&nav?.map!==101||w.phase==='lost')return;
 const from=eye||p;
 if(!shelves||shelves.rev!==nav.grid?.revision||w.frame<shelves.frame||w.frame-shelves.frame>=10){
  shelves={rev:nav.grid?.revision,frame:w.frame,sites:streetSites(nav).filter(a=>stockedSite(nav,a)),
   walls:wallSites(nav).filter(a=>mounted(nav,a))};
 }
 for(const a of shelves.sites){
  if((a.x-from.x)**2+(a.z-from.z)**2>14**2)continue;
  const kind=a.kind==='shell'?11:a.kind==='relay'?12:a.kind==='ammo'?13:14;
  const text=a.door?(kind===13?'AMMO  ·  100':'HEALTH  ·  150'):badgeOffer(w,p,a.kind).label;
  mark('street'+kind,a,kind,text,eye);
 }
 for(const a of shelves.walls){
  const dx=from.x-a.x,dz=from.z-a.z;
  if(dx*a.side<.05||dx*dx+dz*dz>12**2)continue;
  const q=wallOffer(p.gear,a.kind);
  const price=a.kind==='rivet'&&nav.rivetLocked?'LOCKED':q.full?'FULL':
   q.owned&&!q.refill?'OWNED':(q.refill?'AMMO ':'')+commas(q.price);
  mark('rack'+a.i,a,15,q.name+'  ·  '+price,eye);
 }
 const wait=supplyWait(w,p);
 for(const a of nav.streetAmmo||[]){
  if((a.x-from.x)**2+(a.z-from.z)**2>12**2)continue;
  mark('field'+a.id,a,16,wait?'RESTOCK  ·  '+wait+'s':'+1 MAG  ·  '+magPrice,eye);
 }
}
export function markWorld(w,nav){
 if(displayNav&&displayNav!==nav)clearMarks();
 const eye=typeof mainCamera==='undefined'?null:mainCamera?.at;
 const meHere=w.players.find(p=>p.id===w.localId);
 // The prizes turn and the parade flies on every beat. The signs, lamps
 // and cabinets stand still, so they are told thirty times a second.
 const stamped=showMedals(w,eye),now=time.now;
 showParade(w,nav,meHere);
 if(displayNav&&stamped===paid&&now>=told&&now-told<.03)return;
 displayNav=nav;told=now;paid=stamped;
 epoch++;
 if(nav)nav.breakOnlyStock=true;
 const joint=vergeDisplay(w,meHere,nav);
 if(joint&&meHere&&Math.abs(joint.y-meHere.y)<4&&(meHere.x-joint.x)**2+(meHere.z-joint.z)**2<38*38)
  mark('verge',joint,10,'VELVET VERGE  ·  '+joint.price,eye);
 const stand=nav?.solo&&nav.lastStandSite;
 if(stand&&w.phase!=='lost'&&meHere?.hp>0&&Math.abs(meHere.y-stand.y)<2.4&&(meHere.x-stand.x)**2+(meHere.z-stand.z)**2<24*24)
  mark('lastStand',stand,8,w.lastStand?.armed?'◆ HOLD HERE':'◆ LAST STAND',eye);
 const gear=meHere?.gear;
 const crate=guideGarageAmmo(nav,w,meHere);
 if(crate&&(!eye||(eye.x-crate.x)**2+(eye.y-crate.y)**2+(eye.z-crate.z)**2<2304))
  mark('garageAmmo',crate,8,crate.locked?'AMMO CRATE  ·  LOCKED':'AMMO CRATE  ·  '+crate.price,eye);
 showCases(nav,gear,eye);
 showParcel(w,meHere,eye);
 showFieldCases(nav,w,meHere,eye);
 showStreet(w,nav,meHere,eye);
 showPress(w,nav,meHere,eye);
 showBreaker(nav,w,meHere,eye);
 if(nav?.map===2||nav?.map===101){
  fitSign(w,w.stations.find(a=>a.kind==='vesper'),eye,1.55,'VESPER  ·',colors[1],13);
  if(!w.powerOn)fitSign(w,nav.powerSite,eye,.96,'⚡ ',colors[2],14);
 }
 showReceiver(nav,w,meHere,eye);
 showRain(nav,w,meHere,eye);
 showLamps(nav,w,meHere,eye);
 showAmber(nav,w,meHere,eye);
 showFinale(w,nav,meHere,eye);
 for(const a of w.stations){
  const kind=codes[a.kind];
  // Vesper supplies its own cabinet, price sign and processing state.
  if(kind===undefined||kind===1)continue;
  if(!Number.isFinite(a.x+a.y+a.z))continue;
  const label=kind===0?postLabel(meHere):kind===2?'AMMO  ·  100'+(w.phase==='break'?'':' AT BREAK'):
   !gear?.armor?'ARMOR  ·  1,750':nav?.map===2||nav?.map===101?badgeOffer(w,meHere,'shell').label:
   'SHELL  ·  '+['1,500','4,000','8,000','MAX'][gear.shell];
  mark(a.kind,a,kind,label,eye);
 }
 for(const a of w.pickups){
  if(a.kind>=1&&a.kind<=3)mark('p'+a.id,a,a.kind+3,names[a.kind+3]);
  else if(!stamped&&rewards[a.kind]&&a.until>w.time){
   // On a graphic reset, keep the prize discoverable until its
   // original tile can be repainted. Never leave an invisible pickup.
   mark('p'+a.id,a,6,keepsakes[rewards[a.kind]].name,eye);
  }
 }
 if(w.phase!=='lost')for(const a of w.players){
  if(a.id===w.localId||a.away||a.hp>0)continue;
  const left=remaining(a.downUntil,w.time);
  if(left>0)mark('d'+a.id,a,7,'✚  REVIVE  ·  '+Math.ceil(left)+'s');
 }
 for(const [key,t] of marks)if(t.epoch!==epoch)erase(t,key);
}
export function mesh(m,lod,t){
 const kind=t['outbreak/visual/station'].kind;
 const small=kind>=4,vesper=kind===1;
 const tool={vertex(x,y,z,nx,ny,nz,paint,edge,part){
  m.vertex(x*.25,y*.25,(z+.5)*.25,nx,ny,nz,paint,kind,part);
 }};
 const {turn,block}=lathe(tool,true),{pad}=rounded(tool);
 function badge(u,v,z,s){
  // Gale's folded wings and Vesper's bolt use the donor map symbols.
  function polygon(points,paint=3,offset=0){
   for(let k=2;k<points.length;k++)for(const a of [points[0],points[k-1],points[k]]){
    m.vertex((u+s*a[0])*.25,(v+s*a[1])*.25,(z+Math.sign(z)*offset)*.25,0,0,Math.sign(z)||1,paint,kind,1);
   }
  }
  if(kind===0){
   polygon([[0,6],[3,0],[0,-6],[-3,0]]);
   for(const dir of [-1,1])for(let i=0;i<3;i++){
    const x=10-i*1.64,y=5-i*2.8;
    polygon([[dir*x,y],[dir*(x-5),y-1.48],[dir*(x-4.4),y-3.37],[dir*(x-.67),y-2.16]]);
   }
  }else if(vesper){
   polygon([[2,10],[-7,-2],[-1,-2],[1,3]]);
   polygon([[-1,-2],[-3,-10],[7,3],[1,3]]);
  }else if(kind===3){
   polygon([[0,7],[7,5],[6,-2],[0,-8],[-6,-2],[-7,5]]);
  }else if(kind===11){
   // shopCase.js emblem, printed in three passes on the enamel dial.
   polygon([[0,8.4],[7.8,5.2],[6.5,-2.6],[0,-9.1],[-6.5,-2.6],[-7.8,5.2]],6);
   polygon([[0,6],[5.4,3.8],[4.4,-1.5],[0,-6.1],[-4.4,-1.5],[-5.4,3.8]],1,.002);
   polygon([[0,4.3],[3.7,2.9],[3,-.8],[0,-4],[-3,-.8],[-3.7,2.9]],3,.004);
  }else if(kind===12){
   for(const x of [-6.4,.6])for(const dir of [-1,1])
    polygon([[x-1,dir*6.1],[x+2.9,dir*6.1],[x+7.8,0],[x+3.4,0]],6);
   for(let i=-1;i<=1;i++)block(u-6.2*s,v+i*1.9*s,z,i===0?4.4*s:2.7*s,.8*s,.007,3);
  }else if(kind===5||kind===14){
   block(u,v,z,13*s,4*s,.012,3,0,1);block(u,v,z,4*s,13*s,.013,3,0,1);
  }else if(kind===6){
   polygon([[0,7],[6,0],[0,-7],[-6,0]]);
  }else{
   for(let i=-1;i<=1;i++){
    const a=i*5;
    polygon([[a-1.55,-6],[a+1.55,-6],[a+1.55,2],[a,6],[a-1.55,2]]);
   }
  }
 }
 if(kind>=11&&kind<=14){
  // A pair of low boxes leaves the doorway visible. Both faces of the
  // taller badge dispensers carry the same brass dial and lit emblem.
  const door=kind>=13,w=door?.69:.76,h=door?.94:1.33,depth=door?.42:.55;
  pad(0,.055,0,w+.066,.109,depth+.075,.027,2);
  pad(0,h/2+.035,0,w,h-.08,depth,.052,0);
  pad(0,h,0,w+.032,.075,depth+.034,.025,4);
  for(const dir of [-1,1]){
   const face=depth/2*dir,cy=h*.64;
   pad(0,cy,face,w*.83,h*.57,.034,.013,1);
   if(!door){
    turn(0,cy,[[face+dir*.016,.279],[face+dir*.034,.264,4],[face+dir*.036,.234,3],
      [face+dir*.037,.217,1],[face+dir*.038,0]],4,32);
    badge(0,cy,face+dir*.042,.019);
   }else badge(0,cy,face+dir*.026,.022);
   block(0,h*.235,face+dir*.007,w*.6,.091,.023,2);
   block(0,h*.235,face+dir*.02,w*.52,.047,.015,5);
   for(let i=-1;i<=1;i++)block(i*.102,h*.316,face+dir*.012,.061,.014,.018,3);
   for(const side of [-1,1])block(side*w*.452,h*.54,face,.022,h*.78,.022,4);
  }
  return;
 }
 if(kind===10){
  // Single-point service stall, with the mint tint from Last Ride Out.
  pad(0,.067,0,.83,.13,.68,.034,2);
  pad(0,.55,0,.73,.92,.54,.044,0);
  pad(0,1.02,0,.84,.105,.67,.038,2);
  for(const side of [-1,1]){
   pad(0,.57,side*.28,.59,.68,.032,.012,1);
   for(const k of [-1,1])for(let i=0;i<8;i++)
    block(k*(.018+.022*i),.42+.041*i,side*.302,.054,.06,.012,3);
   block(0,.83,side*.302,.43,.035,.014,3);
  }
  turn(0,0,[[1.07,.157],[1.09,.168,3],[1.13,.151,2],[1.15,.14,3]],3,24);
  return;
 }
 if(kind===8||kind===9){fieldCase(pad,block);return;}
 if(small){
  pad(0,.32,0,.37,.294,.25,.034,1,1);
  for(const side of [-1,1]){
   pad(side*.151,.32,0,.038,.306,.264,.009,2,1);
   badge(0,.32,side*.131,.014);
  }
  turn(0,0,[[.019,.189],[.023,.202],[.026,.157]],3,22,1);
  return;
 }
 const w=vesper?.88:1.16,h=vesper?1.18:.91;
 pad(0,.077,0,w+.055,.137,.72,.042,2);
 pad(0,h*.5+.046,0,w,h-.058,.653,.052,0);
 pad(0,h,0,w+.042,.109,.694,.034,2);
 for(const dir of [-1,1]){
  const z=dir*.333;
  pad(0,h*.56,z,w*.77,h*.51,.031,.007,1);
  badge(0,h*.56,z+dir*.02,vesper?.022:.026);
  for(const x of [-1,1]){
   pad(x*(w*.5-.06),h*.52,z,.073,h*.92,.074,.015,2);
   pad(x*(w*.5-.06),h*.69,z+dir*.04,.036,h*.34,.014,.004,3);
   for(const y of [h*.158,h*.88])turn(x*(w*.5-.06),y,[[z+dir*.038,.016],[z+dir*.052,.013],[z+dir*.052,0]],4,8);
  }
  for(let j=0;j<5;j++)block(0,h*.164+j*.019,z+dir*.004,.41,.009,.014,2);
  pad(0,h-.055,z,w*.77,.032,.038,.009,3);
 }
 if(vesper){
  for(const dir of [-1,1]){
   const x=dir*.263;
   turn(x,0,[[h,.114],[h+.09,.114,4],[h+.128,.049,3],[h+.48,.049,2],[h+.52,.076],[h+.58,.041],[h+.59,0]],2,14,1);
   for(let i=0;i<5;i++){
    const y=h+.144+i*.064;
    turn(x,0,[[y,.051],[y+.01,.091],[y+.024,.091],[y+.034,.051]],4,12,1);
   }
  }
  badge(0,h+.296,.01,.021);
 }else{
  for(let i=-1;i<=1;i++)pad(i*.36,h+.072,0,.073,.047,.611,.011,4);
  pad(0,h+.175,0,.33,.055,.067,.014,2);
  for(const side of [-1,1])pad(side*.14,h+.123,0,.051,.147,.074,.013,2);
  if(kind===0)badge(0,h+.351,.012,.024);
 }
}
export const shader=`
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,@interpolate(flat) mark:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;var p=v.at;var n=v.postNormal;
 let kind=v.postTrim.y;
 if(kind>=4.&&kind<=6.&&v.postTrim.z>.5){
  let a=camera.time*1.7+kind;
  let r=mat2x2f(cos(a),sin(a),-sin(a),cos(a));
  let q=r*p.xz;let d=r*n.xz;
  p=vec3f(q.x,p.y+.013*sin(a*1.4),q.y);n=vec3f(d.x,n.y,d.y);
 }
 o.at=toWorld(p,k);o.n=worldNormal(n,k);o.mark=v.postTrim.xy;o.q=p;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let id=c.mark.y;let paint=c.mark.x;
 var ink=vec3f(.087,1.,.53);
 if(id==1.){ink=vec3f(.84,.16,1.);}
 if(id==2.||id==4.||id==6.){ink=vec3f(1.,.58,.113);}
 if(id==3.){ink=vec3f(.19,.62,1.);}
 if(id==5.){ink=vec3f(1.,.105,.047);}
 if(id==8.){ink=vec3f(.178,1.,.571);}
 if(id==9.){ink=vec3f(.227,.366,.328);}
 if(id==10.){ink=vec3f(.301,.913,.352);}
 if(id==11.){ink=vec3f(1.,.28,.14);}
 if(id==12.){ink=vec3f(.047,.817,1.);}
 if(id==13.){ink=vec3f(1.,.58,.113);}
 if(id==14.){ink=vec3f(1.,.105,.047);}
 let eye=normalize(camera.at-c.at);
 let normal=normalize(c.n);let n=select(-normal,normal,dot(eye,normal)>=0.);
 var dye=.14*ink+vec3f(.029,.038,.047);
 if(paint==1.){dye=vec3f(.026,.039,.05);}
 if(paint==2.){dye=vec3f(.131,.142,.155);}
 if(paint==4.){dye=vec3f(.55,.29,.119);}
 let grain=cityFxHash(floor(760.*(c.q.xy+.62*c.q.z)));
 var light=daylightIrradiance(n)*.58+.19+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower();
 if(zombieNight()){
  // Emissive symbols keep their chroma. The cabinet picks up a small
  // amount of their light instead of throwing a midday shadow at night.
  let glow=obGlow();
  light=light*mix(vec3f(.14,.201,.326),vec3f(.536,.322,.283),glow)+.096*ink;
 }
 let rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
 var rgb=dye*light*(.89+.22*grain)+rim*select(.18,.085,zombieNight());
 if(paint==3.){rgb=ink*(1.7+.29*sin(camera.time*3.8+id));}
 if(id>=8.&&paint==3.){rgb=ink*select(1.16,.52,id==9.);}
 if(paint==5.){rgb=vec3f(.003,.0176,.0194);}
 if(paint==6.){rgb=vec3f(1.,.89,.69);}
 return vec4f(aerial(rgb,c.at),1.);
}
`;
