// Owner-scoped bullet cover. Terrain and nearer players already won
// the live or replayed sight test before a prop is considered here.
// This path never sets a terrain mark or affects a swept flight.
import {galeHit} from './galeHit.js';
import {vesperHit} from './vesperHit.js';
export function serviceCover(w,p,nav,ox,oy,oz,dx,dy,dz,range){
 if(!w?.stations||!p?.gear||!(range>.035)||w.phase==='lost')return null;
 const n=dx*dx+dy*dy+dz*dz;
 if(!(n>0&&Number.isFinite(n)))return null;
 if(Math.abs(n-1)>1e-12){
  const k=Math.sqrt(n);dx/=k;dy/=k;dz/=k;
 }
 let pick=null;
 for(const a of w.stations){
  if(a.kind!=='gale'&&a.kind!=='vesper')continue;
  const x=a.x-ox,y=a.y+1-oy,z=a.z-oz;
  const u=Math.min(range,Math.max(0,dx*x+dy*y+dz*z));
  const sx=x-dx*u,sy=y-dy*u,sz=z-dz*u;
  if(sx*sx+sy*sy+sz*sz>6.76)continue;
  const test=a.kind==='gale'?galeHit:vesperHit;
  const h=test(w,p,a,ox,oy,oz,dx,dy,dz,range,nav);
  if(!h||!(h.distance<range-.00001))continue;
  h.mat=a.kind==='gale'?8:11;range=h.distance;pick=h;
 }
 if(pick){
  pick.x=ox+range*dx;pick.y=oy+range*dy;pick.z=oz+range*dz;
  pick.dx=dx;pick.dy=dy;pick.dz=dz;
 }
 return pick;
}
