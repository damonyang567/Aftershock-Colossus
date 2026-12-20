// The launcher's first three steps belong to the local display only.
// Real rounds remain in the writer's eight flight slots. Nothing here
// adds a flight, strike, blast, change of ammo or impact decision.
import {state as s} from '../../state.js';
import {thrust} from '../../solid/rocket.js';
import {rocketBore} from './flight.js';

let motor;
export function clearRocketLead(){motor=null;}
export function beginRocket(world,p,gun,ray,serial,scene){
 const g=p?.gear,nav=s.outbreakNav;
 if(!world||gun?.id!==2||!g||!nav?.trace||!scene?.trace||!scene.enemies||
    !Number.isInteger(ray?.seed)||g.flights===255||g.serial>=serial||
    !Number.isInteger(serial)||serial<1||g['g'+g.slot]!==2||g.cycle)return false;
 // Match sight() before testing the tube. Rounding after contact can
 // put a long diagonal sight on the other side of a narrow opening.
 const ox=Math.fround(ray.ox),oy=Math.fround(ray.oy),oz=Math.fround(ray.oz);
 const dx=Math.fround(ray.dx),dy=Math.fround(ray.dy),dz=Math.fround(ray.dz),seed=ray.seed>>>0;
 if(!Number.isFinite(ox+oy+oz+dx+dy+dz)||Math.abs(dx*dx+dy*dy+dz*dz-1)>.00001)return false;
 if(motor?.serial===serial&&motor.born===time.now&&motor.shot.owner===p.id&&
    motor.shot.seed===seed&&motor.nav===nav)return false;
 const shot=rocketBore(scene,[ox,oy,oz],[dx,dy,dz],g.ads,true);
 if(!shot)return false;
 shot.x=Math.fround(shot.x);shot.y=Math.fround(shot.y);shot.z=Math.fround(shot.z);
 shot.dx=Math.fround(shot.dx);shot.dy=Math.fround(shot.dy);shot.dz=Math.fround(shot.dz);
 Object.assign(shot,{kind:0,age:0,owner:p.id,local:true,tier:gun.tier,seed,key:-1,range:0});
 thrust(shot);
 motor={shot,serial,seat:p.seat,life:p.respawn,round:world.seed,born:time.now,
   nav,revision:nav.grid?.revision,bed:nav.deposits?.last};
 return shot;
}
export function rocketLead(q,localId){
 if(!motor)return null;
 if(!q?.players)return motor=null;
 const a=motor,b=a.shot,p=q.players.find(p=>p.id===localId),g=p?.gear,t=time.now-a.born;
 if(t<0||t>1.85||q.seed!==a.round||q.phase==='lost'||b.owner!==localId||!(p?.hp>0)||p.away||
    p.respawn!==a.life||p.seat!==a.seat||!g||g['g'+g.slot]!==2||g.cycle||g.serial>a.serial||
    (g.serial===a.serial&&g.flights===0)||
    s.hidden||s.loading||s.syncing||s.zExit||s.pendingReset||s.outbreakNav!==a.nav||
    a.revision!==a.nav.grid?.revision||a.bed!==a.nav.deposits?.last)return motor=null;
 // Let the motor curve supply the acceleration. Half a tick shows the
 // nose clearing the tube on the press. Never project past one bank.
 a.lead=Math.min(.05,t+1/120);
 a.pending=t<=.2&&g.serial<a.serial;
 return a;
}
