import {sine,cosine,azimuth} from './scalar.js';
// A supported cistern has two load paths. The tower can buckle under
// the payload without breaking a single stave. Once the hoops open,
// the wood and iron travel on with their own part of the momentum.
import {S,cell} from './runs.js';
import {world,local} from './motion.js';
import {recoil} from './breakup.js';

function divide(a,i,at,lo,hi){
 if(a[i]>=at){hi(a);return;}
 if(a[i+3]<=at){lo(a);return;}
 const u=a.slice(),v=a.slice();u[i+3]=at;v[i]=at;lo(u);hi(v);
}
function collect(){
 const bins=new Map();
 return {add(id,run){
  let group=bins.get(id);
  if(!group)bins.set(id,group=[]);
  group.push(run);
 },groups:bins};
}
function trestle(runs,a){
 const legs=collect(),shell=[];
 const x=cell(a.x),z=cell(a.z),level=cell(a.y-.12);
 for(const r of runs){
  divide(r,1,level,p=>{
   const i=(p[2]+p[5])*.5>z?2:0;
   divide(p,0,x,t=>legs.add(i,t),t=>legs.add(i+1,t));
  },p=>shell.push(p));
 }
 return {legs:legs.groups,shell};
}
// Rows are chords of the circular cross section. Split where each
// radial seam crosses a row, so the crown and base never leave a
// chord across the entire empty barrel. Cuts retain their gauge.
export function sectors(runs,a,angle){
 const out=collect(),cx=cell(a.x),cz=cell(a.z);
 const seam=angle-Math.PI/16;
 const rays=[];
 for(let i=0;i<10;i++){
  const v=seam+i*Math.PI*.2;
  rays.push([cosine(v),sine(v)]);
 }
 for(const r of runs){
  const material=r[6];
  if(material===11||material===54){
   out.add(43,r);continue;
  }
  const dz=.5*(r[2]+r[5])-cz;
  const floor=r[4]<=cell(a.y+.006);
  const cap=material===43;
  if(floor){
   divide(r,0,cx-42,x=>out.add(31,x),x=>divide(x,0,cx+38,p=>out.add(32,p),p=>out.add(33,p)));
   continue;
  }
  // The metal tears at fewer connections than the wood.
  const pitch=material===29||cap?2:1;
  const cuts=[];
  for(let j=0;j<10;j+=pitch){
   const ray=rays[j];if(dz*ray[1]<0||Math.abs(ray[1])<1e-7)continue;
   const x=Math.round(cx+dz*ray[0]/ray[1]);
   if(x>r[0]&&x<r[3])cuts.push(x);
  }
  cuts.sort((u,v)=>u-v);cuts.push(r[3]);
  let left=r[0];
  for(const right of cuts){
   if(right<=left)continue;
   const q=cuts.length===1?r:r.slice();
   if(q!==r){q[0]=left;q[3]=right;}
   const t=azimuth(dz,(left+right)*.5-cx)-seam;
   const sector=Math.floor((t/(2*Math.PI)+2)%1*10/pitch);
   // Each pair of neighbouring stave panels carries the iron over
   // their shared seam. It stays with one side as the seam pulls out.
   out.add(cap?20+sector:material===29?2*sector:sector,q);
   left=right;
  }
 }
 return out.groups;
}
export function tankImpact(s,b,h){
 const n=b.units[0],a=n.vessel;
 if(!a||a.broken)return false;
 const p=local(b,h.x,h.y,h.z),bottom=b.bounds[1]*S<a.y-.39;
 const rack=bottom&&p[1]<a.y+.2;
 const effective=b.kg/(1+b.kg/h.other);
 // Include work accumulated over several blows. High contact speed
 // alone (for instance, a pebble hitting a band) cannot burst a drum.
 const normal=Math.min(h.pressure||0,effective*h.speed);
 const work=Math.max(b.kg*b.work,.5*normal*h.speed);
 const hard=work>(rack?22400:43300);
 if(!hard)return false;
 const {legs,shell}=trestle(n.runs,a);
 const torn=!rack||!shell.length;
 const children=[];
 const split=(g,kind,vessel=null)=>{
  if(!g.length)return;
  const q=s.add([{runs:g,kind,bay:n.bay,seat:n.seat,vessel}],b);
  if(q)children.push(q);
 };
 s.moves.remove(b);s.fractures++;
 for(const g of legs.values())split(g,'brace');
 if(torn){
  const t=azimuth(p[2]-a.z,p[0]-a.x);
  for(const [id,g] of sectors(shell,a,t))split(g,id<10?'stave':id<30?'crown':id<40?'plank':'ladder');
  s.water.rupture(a);
 }else{
  split(shell,'tank',a);
 }
 recoil(children,b,{speed:Math.min(h.speed,Math.sqrt(2*work/b.kg))});
 const at=world(b,a.x,a.y,a.z);
 s.emit(19,...at,Math.min(2.2,.34+Math.sqrt(work/130000)),torn?8:11);
 return true;
}
