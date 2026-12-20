// Worker-only. Same detonation and ignition as solid/tools.flight. The
// authority sweeps actors too, so an airburst need not touch terrain.
import {reclaimBores} from '../hull.js';
import {ignite} from '../../solid/tools.js';
import {credit} from '../../games/rounds.js';

export function rocketStrike(world,a) {
  if (a?.tool!==71 || !world?.solver) return false;
  const {x,y,z,dx,dy,dz,ox,oy,oz,seed}=a;
  if (!Number.isInteger(seed) || seed!==(seed>>>0) ||
      !Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||
      !Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(dz)||
      !Number.isFinite(ox)||!Number.isFinite(oy)||!Number.isFinite(oz)||
      Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>500) return false;
  // 58.6 m/s cruise plus gravity at 5.4 seconds is under 1.23 m
  // per sweep. Validate the wire segment once, including a zero-length
  // hit on a flush face. An airburst needs no second terrain query.
  const u=x-ox,v=y-oy,w=z-oz,n2=dx*dx+dy*dy+dz*dz;
  if (n2<.998*.998 || n2>1.002*1.002 || u*u+v*v+w*w>1.23*1.23) return false;
  const distance=u*dx+v*dy+w*dz;
  const rx=u-dx*distance,ry=v-dy*distance,rz=w-dz*distance;
  if (distance<-.0001 || rx*rx+ry*ry+rz*rz>1e-6) return false;
  const s=world.solver, before=s.total;
  const bx=x+.18*dx,by=y+.18*dy,bz=z+.18*dz;
  s.blast(bx,by,bz,3.025,0,seed,null,[dx,dy,dz]);
  if(s.total>before)reclaimBores(world.state?.ship?.hits,bx,by,bz);
  ignite(s,x,y,z,3.36,seed);
  credit(s,a.owner,before);
  return true;
}
