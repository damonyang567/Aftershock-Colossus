import {environment} from './conditions.js';
// The high eleven bits travelling with a run are surface condition.
// A kerf or fracture slices them along with the material. They cost no
// extra draw and stay in the rest frame as a broken member tumbles.
import {distance2,S,U} from './runs.js';
import {limit} from './matter.js';
// The helper can evaluate the same surface condition on private rows.
// Coordinates and radius are already in lattice units at this point.
export function burn(a,x,y,z,r,fuel,fittings=false){
  if(a[6]===1)return;
  const dist=distance2(a,x,y,z);
  if(dist>r*r)return;
  const reach=Math.max(a[3]-a[0],a[4]-a[1],a[5]-a[2]);
  // Intact wall-sized faces receive the local smoke decal in the
  // lighting pass. A broad timber must not blacken along its whole span.
  const f=(1-dist/(r*r))*Math.min(1,r*1.04/reach);
  // The white paint on metal street fittings shares a swatch with
  // timber. A passing blast deposits soot on the enamel but does not
  // char the substrate. Sustained fire still uses the full range.
  const enamel=fittings&&a[9]>=24&&a[9]<=26;
  const dark=Math.round(f*(enamel?23:fuel[a[6]]?62:41));
  const prev=a[7]|0;
  if((prev&63)>=dark)return;
  return (prev&~63)|dark;
}
export function scorch(runs,x,y,z,r,fittings=false){
 x*=U;y*=U;z*=U;r*=U;
 let changed=false;
 for(const a of runs){
  // A number is stock that is chips already.
  if(typeof a==='number')continue;
  const next=burn(a,x,y,z,r,environment.book.combustible,fittings);
  if(next!==undefined){a[7]=next;changed=true;}
 }
 return changed;
}
export function warn(s,n,wear){
 const level=limit(Math.ceil(wear*4),1,4);
 if(level<=(n.alert||0)||n.loose)return;
 n.alert=level;
 const f=6*level+7;
 for(const a of n.runs)a[7]=((a[7]|0)&63)|(f<<6);
 s.changes.add(n.id);
 const p=n.data;let x=p.x,y=p.y,z=p.z;
 if(n.kind==='post'){
  y=Math.max(n.low+.15,Math.min(n.high-.1,n.notch??(n.high-.21)));
  x+=Math.sqrt(n.initial)*.49;
 }else y=n.bounds[1]*S;
 s.emit(19,x,y,z,.39+.19*level,p.mat);
}
