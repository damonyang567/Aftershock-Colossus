// Longshot. A pilot owns one free steering channel. Shots belong to
// the world and continue when their owner stops sending commands.
import {trace} from '../solid/tools.js';
import {transparent,plant,length,limit} from '../solid/matter.js';
import {norm} from '../solid/scalar.js';
const dt=1/60,range=730;
function direct(d,x,y,z){
 const r=norm(x,y,z);
 if(!(r>1e-6&&r<520))return false;
 d.dx=x/r;d.dy=y/r;d.dz=z/r;
 return true;
}
function launch(w,a){
 if(!Number.isFinite(a.x+a.y+a.z))return;
 const miami=w.game?.id===102;
 const gx=miami?limit(a.x,-399,279):limit(a.x,-58,58);
 const gz=miami?limit(a.z,-394,367):limit(a.z,-152,98);
 const gy=miami?limit(a.y,-.84,116):limit(a.y,.4,67);
 // Approach from open water on a diagonal that keeps the target
 // inside the flyable district for the entire last leg.
 const north=gz<-51,street=!north&&gz<3&&gz>-26&&gx<15;
 let x=north?103.15:97.24,z=north?-46.8:street?15.75:gz< -26? -6.2:26.34;
 let y=north?10.05:6.43;
 // A lifting entry over the quay feeds a diving terminal leg.
 // The yard has a separate approach along the shipping channel.
 let hx=street?11.74:Math.max(27,gx+21);
 let hy=street?Math.min(58,Math.max(15.21,gy*1.45+5)):Math.min(88,Math.max(29.1,gy*1.36+7.36));
 let hz=north?gz+20.19:street?3.17:gz< -26?gz+11:gz+3.18;
 // Each island has a different approach. Keep the start over open
 // water, outside the static skyline and within one fuel load.
 if(miami){
  x=gx< -167?-261.5:gx< -89?-147:gx<12?-74:159.5;
  z=gz+(gz<0?38:-38);
  y=x>0?15.3:51;
  // The old approach is now a furnished block when targeting one of
  // the new islands. Clear the crown before banking down to the target.
  if(gx< -246||gz< -223||gz>148||gx>146){
   x=gx+(gx< -280?52:gx>207?-52:gx<0?-52:52);
   z=gz+(gz<0?44:-44);y=109;
  }
  hx=x*.26+gx*.74;hz=z*.26+gz*.74;
  hy=Math.max(gy+15,Math.min(122,gy*1.36+47),x<0?97:62);
 }
 const q={id:a.seed>>>0,owner:a.owner,x,y,z,gx,gy,gz,sx:x,sy:y,sz:z,hx,hy,hz,curve:0,dx:0,dy:0,dz:0,
  age:0,speed:11.8,bank:0,span:0,heat:0,gas:0,link:0,locked:true,
  cuts:0,glass:0,tap:-64,loss:0,depth:0,kick:0,hit:0,spent:0,
  end:0,command:0,manual:false,alt:false,brake:false,first:null};
 if(miami)q.miami=true;
 if(!direct(q,hx-x,hy-y,hz-z))return;
 const list=w.state.longshots||(w.state.longshots=new Map());
 if(list.size>=32&&!list.has(a.owner))return;
 const prior=list.get(a.owner);
 if(prior&&(!prior.end||prior.end<30))return;
 list.set(a.owner,q);
}
export function radioShot(w,a){
 if(!a.owner)return;
 if(a.tool===30){launch(w,a);return;}
 guideShot(w.state.longshots?.get(a.owner),a);
}
export function guideShot(d,a){
 if(!d||d.end||(d.id&65535)!==a.ox)return;
 if(a.tool===32){d.command=1;return;}
 if(a.tool!==31||!Number.isFinite(a.dx+a.dy+a.dz))return;
 const n=length(a.dx,a.dy,a.dz);
 if(n>.95&&n<1.05&&Math.abs(a.dy/n)<.9997){
  d.ux=a.dx/n;d.uy=a.dy/n;d.uz=a.dz/n;
  d.manual=true;d.locked=false;
 }
 d.alt=!!a.alt;d.brake=!!a.mat;d.link=d.age;
}
function steer(d){
 if(d.age-d.link>38)d.alt=d.brake=false;
 let x=d.dx,y=d.dy,z=d.dz;
 if(d.manual){x=d.ux;y=d.uy;z=d.uz;}
 else if(d.locked){
  // Follow an arc by metres, independent of throttle. Once the
  // pilot moves a control this path is abandoned for good.
  const t=d.curve,p=1-t;
  const rate=2*norm(p*(d.hx-d.sx)+t*(d.gx-d.hx),p*(d.hy-d.sy)+t*(d.gy-d.hy),p*(d.hz-d.sz)+t*(d.gz-d.hz));
  d.curve=Math.min(1,t+d.speed*dt/Math.max(1,rate));
  const b=Math.min(1,d.curve+3.21/Math.max(1,rate)),a=1-b;
  const u=a*a*d.sx+2*a*b*d.hx+b*b*d.gx-d.x;
  const v=a*a*d.sy+2*a*b*d.hy+b*b*d.gy-d.y;
  const w=a*a*d.sz+2*a*b*d.hz+b*b*d.gz-d.z;
  const r=norm(u,v,w);
  if(b===1&&(r<.35||u*d.dx+v*d.dy+w*d.dz<0))d.locked=false;
  else if(r>.001){x=u/r;y=v/r;z=w/r;}
 }
 const side=d.dz*x-d.dx*z;
 const speed=d.depth?d.speed:d.brake?11.5:d.alt?41:19.6;
 const q=d.alt?1:0;
 d.gas+=.15*(q-d.gas);
 d.heat=Math.max(0,d.heat-.09);d.kick*=.69;
 d.bank+=.138*(limit(side*2.8,-1.03,1.03)-d.bank);
 if(!d.depth){
  d.speed+=limit((speed-d.speed)*.113,-.68,.5);
  // Limit the change in heading per metre. A fast turn has to
  // describe an arc, even if a control packet reverses instantly.
  const turn=Math.min(.239,dt*limit(47/d.speed,1.09,2.71)/Math.max(.0001,norm(x-d.dx,y-d.dy,z-d.dz)));
  if(d.dx*x+d.dy*y+d.dz*z< -.91){
   const yaw=side<0?-1:1;
   direct(d,d.dx+yaw*d.dz*turn*2,d.dy+(y-d.dy)*turn,d.dz-yaw*d.dx*turn*2);
  }else direct(d,d.dx+(x-d.dx)*turn,d.dy+(y-d.dy)*turn,d.dz+(z-d.dz)*turn);
 }
}
function advance(d,t){
 d.x+=d.dx*t;d.y+=d.dy*t;d.z+=d.dz*t;
 d.span+=t;if(d.depth)d.spent+=t;
}
function impact(w,d,burst=true){
 if(d.end)return;
 d.end=1;
 if(!burst){d.lost=true;return;}
 const s=w.solver;
 const {x,y,z,dx,dy,dz}=d;
 const before=s.total,loose=s.detachedKg;
 const size=d.depth?4.22:3.64;
 s.blast(x,y,z,size,0,d.id,null,[dx,dy,dz]);
 s.ignite(x,y,z,size*1.078,d.id);
 d.loss+=s.total-before;d.loose=Math.max(0,s.detachedKg-loose);
}
// A thin partition is a genuine bore. Probe again along the same
// segment after cutting so an unbroken second face can still stop it.
function puncture(w,d,h){
 const s=w.solver,m=h.m;
 if(h.bed||m===1||m===2||m===4||d.cuts>=5||d.speed<5.2)return false;
 const thin=transparent(m)||plant(m);
 const tough=m===6||m===11||m===29||m===54;
 const origin=[d.x-d.dx*.12,d.y-d.dy*.12,d.z-d.dz*.12];
 const dir=[d.dx,d.dy,d.dz],seed=(d.id+Math.imul(d.cuts+1,1337))>>>0;
 const before=s.total,loose=s.detachedKg;
 s.blast(d.x,d.y,d.z,thin?.34:.275,1,seed,{origin,dir,depth:thin?.64:tough?.59:.97});
 d.loss+=s.total-before;
 const changed=s.total>before||s.detachedKg>loose||h.body;
 if(!changed)return false;
 if(!plant(m)&&(!d.first||d.age-d.tap>29))d.first=[d.x,d.y,d.z];
 d.tap=d.age;d.hit=m;d.cuts++;d.locked=false;
 d.heat=1;d.kick=thin?.37:1;
 if(thin){if(transparent(m))d.glass++;d.speed*=.94;}
 else{
  if(!d.depth){d.depth=1;d.fuse=d.age+13;}
  d.speed*=tough?.55:.78;
 }
 return true;
}
function outside(d){
 if(d.miami)return d.x< -430||d.x>319||d.z< -424||d.z>397||d.y< -3.8||d.y>139;
 return d.x< -72||d.x>121||d.z< -164||d.z>104||d.y< -1.195||d.y>91;
}
// Trial on a private copy. The caller must verify the entire swept
// segment before committing it. Contacts always belong to tick().
export function coastShot(d){
 if(d.end||d.command||d.depth||++d.age>=range)return 0;
 steer(d);
 const run=d.speed*dt;
 advance(d,run);
 return outside(d)?0:run;
}
function tick(w,d){
 if(d.end){d.end++;return;}
 d.age++;
 if(d.command||d.age>=range||d.depth&&(d.age>=d.fuse||d.spent>2.27)){impact(w,d);return;}
 steer(d);
 let remain=d.speed*dt,bridges=0;
 const s=w.solver,start=d.span;
 while(remain>1e-7){
  const h=trace(s,d.x,d.y,d.z,d.dx,d.dy,d.dz,remain);
  if(!h){advance(d,remain);break;}
  const run=limit(h.d,0,remain);advance(d,run);remain-=run;
  if(++bridges>2||!puncture(w,d,h)){impact(w,d);break;}
  remain=Math.min(remain,d.speed*dt);
 }
 if(d.end)return;
 if(outside(d)){impact(w,d,false);return;}
 const jet=s.emit(15,d.x-1.81*d.dx,d.y-1.81*d.dy,d.z-1.81*d.dz,d.span-start,d.age,d.dx,d.dy,d.dz);
 if(jet){jet.owner=d.owner;jet.seed=d.id;jet.remote=true;}
}
export function stepShots(w){
 const list=w.state.longshots;
 if(!list)return;
 for(const [owner,d] of list){
  tick(w,d);
  w.solver.recordPilot?.(d);
  if(d.end>188)list.delete(owner);
 }
 if(!list.size)w.state.longshots=null;
 else w.solver.recordGuidance?.(list);
}
export const shotStatus=w=>Array.from(w.state.longshots.values(),d=>({...d,first:d.first?.slice()||null}));
