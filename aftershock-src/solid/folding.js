// Resolve a collapse in the material coordinates of a moving bay.
// An impact at the top of a stack cannot demolish its bottom storey
// simply because both belong to one body. Each diaphragm keeps its
// own fracture work. Losing one separates its upper and lower spans.
import {S,dims,mass} from './runs.js';
import {throat} from './frame.js';
import {limit} from './matter.js';

export function flexWork(kg,girder,beam=false){
 return kg*(beam?3.41:6.48)*Math.max(.56,(girder||.44)/.44);
}
export function floorsOf(b){
 const levels=new Map();
 for(const n of b.units){
  if(n.kind!=='post'&&n.kind!=='slab'&&n.kind!=='beam')continue;
  const a=dims(n.runs);
  let q=levels.get(n.seat);
  if(!q){
   q={seat:n.seat,low:1e4,slab:-1e4,high:-1e4,axial:0,flex:0,capacity:0,
     crush:0,work:0,absorbed:0,peak:0,ratio:0,x:0,y:0,z:0,speed:0,vy:0,reaction:0,owner:null};
   levels.set(n.seat,q);
  }
  q.low=Math.min(q.low,a[1]*S);q.high=Math.max(q.high,a[4]*S);
  if(n.kind==='post'){
   const height=(a[4]-a[1])*S;
   const strength=n.strength||6.75e6;
   const area=throat(n.runs,a[1]*S,a[4]*S).area;
   // Each leg can absorb work over its own crush zone. Losing half
   // the neck also shortens that zone. A stout neighbouring column
   // cannot give a sliver its full travel or its bending resistance.
   const width=Math.sqrt(area);
   const stroke=Math.min(.214,height*(strength<4e6?.037:.052),width*(strength<4e6?.33:.206));
   q.axial+=area*strength;
   q.crush+=stroke*area*strength;
  }else{
   q.slab=Math.max(q.slab,a[4]*S);
   let m=0;for(const r of n.runs)m+=mass(r);
   // Fracture work is the sum of a flexural term for the floor
   // and plastic shortening under the remaining column force.
   q.flex+=flexWork(m,n.girder,n.kind==='beam');
  }
 }
 const rows=Array.from(levels.values()).sort((a,b)=>a.seat-b.seat);
 if(!rows.length||!rows.some(q=>q.axial>0||q.flex>0))return null;
 for(const q of rows)q.capacity=Math.max(1300,q.flex+q.crush);
 return rows;
}
export function spend(b,c,work,x,y,z){
 const section=b.section,rows=section.rows,r=b.r;
 const h=b.cy+x*r[3]+y*r[4]+z*r[5];
 let i=rows.length-1;
 while(i>0&&h<rows[i].low-.043)i--;
 const row=rows[i];
 const localX=b.cx+x*r[0]+y*r[1]+z*r[2];
 const localZ=b.cz+x*r[6]+y*r[7]+z*r[8];
 const ecc=Math.abs(localX-b.cx)/(b.hx+.22)+Math.abs(localZ-b.cz)/(b.hz+.22);
 // A shallow blow at an exposed edge can pry it open with less
 // work than punching the same section in pure compression.
 const action=work*(.92+.39*ecc+.41*(1.-Math.abs(c.ny)));
 row.work+=action;row.absorbed+=work;
 if(action>row.peak){
  row.x=localX;row.y=h;row.z=localZ;row.peak=action;
  row.speed=c.impact;row.vy=b.incoming;row.reaction=c.normal;row.owner=c.owner||null;
 }
 row.ratio=row.work/(row.capacity*Math.max(.41,1.-.48*section.fault));
 if(!section.weak||section.weak.ratio<row.ratio)section.weak=row;
}
export function passingLoad(b,parent){
 const c=b.section,p=parent.section;
 if(!c?.rows||!p?.rows)return;
 for(const r of c.rows){
  const old=p.rows.find(a=>a.seat===r.seat);
  if(!old||!old.work)continue;
  r.work=old.work;r.absorbed=old.absorbed;r.peak=old.peak;r.ratio=r.work/(r.capacity*Math.max(.41,1.-.48*c.fault));
  r.x=old.x;r.y=old.y;r.z=old.z;r.speed=old.speed;r.vy=old.vy;r.reaction=old.reaction;r.owner=old.owner;
  if(!c.weak||c.weak.ratio<r.ratio)c.weak=r;
 }
 if(c.low===p.low){c.damage=p.damage;c.live=p.live;c.liveX=p.liveX;c.liveZ=p.liveZ;}
}
// A bent leg does not recover its original length after unloading.
// Work on the crushing branch is dissipated. As the face opens the
// permanent set is carried to the next approach, including lift-off.
export function columnResponse(j,closing,drift,span){
 const stroke=Math.max(.08,Math.min(.56,span*.142));
 j.compression=Math.max(j.compression,closing);
 const end=j.compression/stroke,side=drift/j.reach;
 j.set=Math.max(j.set||0,j.compression-.0075-Math.min(.018,.24*j.compression));
 if(end>=1||side>=1)return 0;
 const crush=1.-.78*limit((end-.051)/.69,0,1);
 const buckle=1.-.8*side*side;
 return crush*buckle;
}
