// Trust only this survivor's confirmed call. Cover, shields, stasis and
// cancellation are decided by the host and can differ between players.
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
const amber='#ffd188',blue='#8decff',mint='#97ffe1',red='#ff9670';
const ambush=[null,['FOOTSTEPS','BOTH SIDES'],['TWO FRONTS','BREAK OUT'],['RUNNERS','FIND THE GAP'],['RUNNERS','TWO APPROACHES']];
const results=['','','CAUGHT','BLOCKED','5s','7s'];
const one=x=>(Math.ceil(Math.max(0,x)*10-.0001)/10).toFixed(1);

// Alarm receipts identify the short street lure even if the ordinary
// twelve-second Porch Radio subsequently takes over the same beacon.
export const alarmKind=149,alarmTicks=120;
export function alarmReceipt(w){
 const g=w.gifts;
 if(!(g?.radio>0&&g.radio<=alarmTicks))return;
 const start=w.frame+g.radio-alarmTicks;
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i],frame=Math.round(e.at*20);
  if(frame<start)break;
  if(e.kind===alarmKind&&frame===start&&e.x===g.x&&e.y===g.y&&e.z===g.z)return e;
 }
}

// Pole, facing and optional outstretched arm, from solid/street.js
// and solid/streetLife.js. A pole and its head share one switch.
const crossings=[
 [8.08,-5.91,0,1],[19.53,5.89,0,-1],[19.58,-5.93,-1,0],[8.12,6.17,1,0],
 [-38.15,-6.1,0,1,6.9],[49.3,6.1,0,-1,7.1],[67.75,-6.0625,0,1,6],
 [-67.75,6.0625,0,-1,6],[67.75,24.975,-1,0,7.25],[-67.75,35.275,1,0,7.25]
];
// Bodywork, tyres, glass, lenses and mast fittings in solid/matter.js.
// The plates and tail lights share paints 22 and 23 with road stripes.
const alarmMaterials=new Set([10,11,17,18,22,23,29,31,32,33,34,35,36,37,41,46,47,50,52,53,54,56,63]);
function pavement(nav,x,z,code){
 x=Math.fround(x);z=Math.fround(z);
 if(!Number.isFinite(x+z))return;
 const y=nav.floor(x,.15,z,true);
 if(Number.isFinite(y)&&Math.abs(y)<.46)return {x,y:Math.fround(y),z,code};
}
// The bodywork table shared by Meridian and Sweet Hollow contains
// each car's centre, forward vector, half-width, bumpers and roof.
// Put the sound on the struck side, never inside the collision hull.
export function carAlarmSite(nav,fit,slot,hit){
 const j=slot*16;
 if(!Number.isInteger(slot)||slot<0||slot>=32||!(j+7<fit?.length))return;
 const x=fit[j],z=fit[j+1],u=fit[j+2],v=fit[j+3],width=fit[j+4],nose=fit[j+5],tail=fit[j+6];
 if(!(width>0&&nose>0&&tail<0&&u*u+v*v===1&&Number.isFinite(x+z+width+nose+tail+fit[j+7])))return;
 const dx=hit?hit.x-x:0,dz=hit?hit.z-z:0;
 const along=dx*u+dz*v,across=dz*u-dx*v;
 if(hit&&!(hit.y<=fit[j+7]+.21&&along>=tail-.12&&along<=nose+.12&&Math.abs(across)<=width+.16))return;
 const side=(across<0?-1:1)*(width+.8),end=along<0?tail-.8:nose+.8;
 const code=slot+1,bumper=along<tail+.5||along>nose-.5;
 const sx=x-v*side,sz=z+u*side,ex=x+u*end,ez=z+v*end;
 return pavement(nav,bumper?ex:sx,bumper?ez:sz,code)||
  pavement(nav,bumper?sx:ex,bumper?sz:ez,code)||pavement(nav,x+v*side,z-u*side,code);
}
export function struckAlarmSite(nav,fit,e,ready,frame){
 // Only a confirmed surface contact. A pulse hitting flesh has no
 // material tag, and a muzzle report alone says nothing about the hit.
 if(e.kind!==106&&e.kind!==114||!(e.y>.1&&e.y<6&&Number.isFinite(e.x+e.z)))return;
 const m=e.kind===114?(e.mat-1)>>>17:e.mat;
 if(!alarmMaterials.has(m)||(m===22||m===23)&&e.y<.3)return;
 if(nav.map===2&&e.y>.21)for(let i=0;i<crossings.length;i++){
  if(ready?.[33+i]>frame)continue;
  const [x,z,dx,dz,arm]=crossings[i],u=e.x-x,v=e.z-z;
  if(u*u+v*v<(!arm&&e.y>=2.14&&e.y<4?.74:.24)**2)
   return pavement(nav,x+dx*1.25,z+dz*1.25,33+i);
  if(!arm||e.y<4.04)continue;
  const along=u*dz-v*dx,front=u*dx+v*dz;
  if(e.y<5.51&&Math.abs(along-arm)<.26&&front>-.17&&front<.42||
     e.y>5.42&&e.y<5.64&&along>0&&along<arm+.46&&Math.abs(front)<.1)
   return pavement(nav,x+dz*arm,z-dx*arm,33+i)||pavement(nav,x+dx*1.25,z+dz*1.25,33+i);
 }
 if(e.y<2.6&&fit)for(let i=0;i<fit.length&&i<512;i+=16){
  if(Math.abs(e.x-fit[i])>3||Math.abs(e.z-fit[i+1])>3||ready?.[i/16+1]>frame)continue;
  const a=carAlarmSite(nav,fit,i/16,e);
  if(a)return a;
 }
}

export function activeLine(w,p){
 const a=p?.line;
 if(!a||w.phase!=='playing'||!(p.hp>0)||p.away||p.flightOwner)return null;
 // A final shared hand gets the same 230 ms allowance as the host.
 // During that interval keep the exit visible without inventing time.
 const grace=a.mode===1&&w.players?.length>1?.23:0;
 return a.mode>=1&&a.mode<=6&&a.until+grace>w.time&&
  Number.isFinite(a.x+a.y+a.z+a.dir+a.until)?a:null;
}
export function dialRadius(w,a){
 return a.mode===1?1.8+.3*Math.min(1,Math.max(0,(w.wave-7)/16)):a.mode===2?4.8:7;
}
export function dialSpan(w,a){
 return a.mode===1?3.5-.75*Math.min(1,Math.max(0,(w.wave-7)/16)):
  a.mode===3?4.1:a.mode>=5?2.9:3.2;
}
// A float32 deadline can lie just beyond a tenth after a long run.
// Use the same millisecond on the HUD and on the three relay contacts.
export function dialLeft(w,a){
 return Math.round((a.until-w.time)*1000)/1000;
}
// Do not use eventFloor for captions. It is the audio freshness limit,
// much shorter than the original 1.5s flank warning.
export function lineNotice(w,p){
 if(w.wave<7&&w.wave!==5||w.phase!=='playing'||!p||!(p.hp>0)||p.away||p.flightOwner)return null;
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i],age=w.time-e.at;
  if(age>1.5)break;
  // A split can be audio-only during an objective. Respect the same
  // notice bit on the second and later runner rounds as on the first.
  if(age<-.001||e.kind===123&&e.mat===4&&e.tier)continue;
  if(w.wave===5&&!(e.kind===123&&e.mat===4))continue;
  if(e.kind===124&&e.owner===p.id&&age<.65)return e.mat>=1&&e.mat<=5?e:null;
  if(e.kind===123&&ambush[e.mat])return e;
 }
 return null;
}
export function lineWarning(w,p,small){
 const a=activeLine(w,p);
 if(!a){
  const e=lineNotice(w,p);
  if(!e)return null;
  if(e.kind===123){
   const [title,info]=ambush[e.mat];
   return small?{title,text:info,info:'',hue:amber}:{title,info,hue:amber};
  }
  const paid=e.mat>=4;
  return {hue:e.mat===2?red:mint,title:paid?'2× POINTS':e.mat===1?'LINE BROKEN':'DEAD LINE',
   info:results[e.mat]};
 }
 const mode=a.mode;
 // The 2.9 s lure clock is not the lifetime of the earned multiplier.
 if(mode===6)return {title:'2× EXTENDED',info:Math.ceil((w.gifts?.fare??140)/20)+'s',
  text:a.caught+' ON HOLD',hue:mint};
 const left=dialLeft(w,a),rad=dialRadius(w,a);
 const dx=a.x-p.x,dz=a.z-p.z,d2=dx*dx+dz*dz,angle=a.dir*Math.PI/128;
 const h={title:'DEAD LINE',info:left<=0?'NOW':one(left)+'s',hue:left<=1?red:amber,
  ratio:Math.min(1,Math.max(0,left/dialSpan(w,a)))};
 if(mode===5){
  h.hue=mint;h.title='2× POINTS';
  if(d2<rad*rad)h.text=small?'GET OUTSIDE':'STEP BACK OUT OF THE RING';
  else if(a.caught>=2){
   // The first point outside the rim is quantized to a bearing on the
   // wire, so show a whole-metre estimate. Only mode 6 confirms a win.
   const moved=Math.hypot(dx+Math.cos(angle)*rad,dz+Math.sin(angle)*rad);
   h.text='GO '+Math.max(1,Math.ceil(7-moved))+' M FOR 7s';
  }else h.text=a.caught?'1/2 HELD · STAY OUT':small?'STAY OUT · 0/2':'STAY OUT TO LURE TWO';
  return h;
 }
 if(mode===2){h.hue=left<=1?red:blue;h.title='BLUE RUNNER';}
 if(mode===3)h.title='WIDE LINE';
 if(mode===4){h.title='LINE BROKEN';h.hue=mint;}
 if(d2>=rad*rad){h.text='CROSSING RIM…';return h;}
 // Aim at the host's tested rim point. If that arrow would pull a
 // survivor back towards the centre on their last half of the escape,
 // show the nearest rim distance without prescribing an unchecked lane.
 const endX=dx+Math.cos(angle)*rad,endZ=dz+Math.sin(angle)*rad;
 const retreat=d2>rad*rad*.25&&dx*endX+dz*endZ>0;
 const arrow=retreat?'':arrows[Math.round((Math.atan2(endX,-endZ)+(w.yaw||0))*4/Math.PI)&7]+' ';
 const metres=retreat?rad-Math.sqrt(d2):Math.sqrt(endX*endX+endZ*endZ);
 const move=arrow+(mode===4?'RUN ':small&&mode===2&&arrow?'':'MOVE ')+one(metres)+' M';
 h.text=mode===2?move+(small?' OR STOP IT':'  ·  OR STOP THE RUNNER'):
  mode===4?move+(small?' FOR 2×':' FOR 2× POINTS'):move;
 return h;
}
