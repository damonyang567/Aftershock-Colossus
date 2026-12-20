import {S} from '../../aftershock-src/solid/runs.js';
import {TAU,ease,clamp} from './rig.mjs';

// A release event can contain many upper storeys. Use the lowest surviving
// structural panel of the body, avoiding the empty area of an open frame.
export function brokenEdge(body){
  if(!body)return;
  let base=null,area=0;
  function inspect(b){
    if(!b||b.kg<2500)return;
    for(const u of b.units){
      if(u.kind!=='slab'&&u.kind!=='beam'&&u.kind!=='roof'&&u.kind!=='viaduct')continue;
      for(const a of u.runs){
        if(base&&a[1]>base[1])continue;
        const m=(a[3]-a[0])*(a[5]-a[2])*S*S;
        if(m<4||base&&a[1]===base[1]&&m<=area)continue;
        base=a;area=m;
      }
    }
  }
  if(body.part)for(const p of body.part.group.parts)inspect(p?.body);
  else inspect(body);
  if(!base)return;
  const [l,h,t,r,,b]=base;
  const rx=(r-l)*S*.5,rz=(b-t)*S*.5;
  return {x:(l+r)*S*.5,y:h*S,z:(t+b)*S*.5,rx,rz,strength:clamp(Math.sqrt(area)/11,.42,1.28)};
}
export const DUST_TICKS=222;
export function addDust(field,t,edge,landing){
  if(!edge||!Number.isFinite(t+edge.x+edge.y+edge.z+edge.rx+edge.rz+edge.strength))return;
  const {x,y,z}=edge;
  for(let j=field.dust.length-1;j>=0;j--){
    const p=field.dust[j];
    if(t-p.t>18)break;
    if(landing===p.landing&&Math.abs(y-p.y)<3.8&&(x-p.x)**2+(z-p.z)**2<36){
      p.strength=Math.max(edge.strength,p.strength);return;
    }
  }
  field.hits[landing?'floorHit':'release']++;
  field.dust.push({...edge,t,id:++field.dustId,landing});
  if(field.dust.length>32)field.dust.shift();
}
const airborne=[.674,.656,.632],ground=[.63,.558,.469];
export function collapseDust(fx,cam,randoms,emit){
  if(!fx?.dust?.length)return;
  const live=[];
  for(const e of fx.dust){
    const age=(fx.tick-e.t)/60;if(age<=0||age>=DUST_TICKS/60)continue;
    const x=e.x-cam.at[0],y=e.y-cam.at[1],z=e.z-cam.at[2];
    const d=x*x+y*y+z*z,depth=x*cam.forward[0]+y*cam.forward[1]+z*cam.forward[2];
    if(d>260*260||depth< -Math.max(9,e.rx,e.rz))continue;
    live.push({e,age,rank:(d+190)*(1+age*.55)/(e.strength+.3)});
  }
  live.sort((a,b)=>a.rank-b.rank);
  for(let n=0;n<Math.min(9,live.length);n++){
    const {e,age}=live[n],k=e.strength,hit=e.landing;
    const count=hit?7:12;
    for(let j=0;j<count;j++){
      const [a,b,c,h]=randoms[(e.id*23+j*31)%randoms.length];
      const t=age-.181*c;
      if(t<=0)continue;
      const f=t/(2.57+.91*h);
      if(f>=1)continue;
      const angle=(j+.08+.87*a)*TAU/count,s=Math.sin(angle),co=Math.cos(angle);
      // A panel vents at its rectangular perimeter. Only an actual
      // secondary contact emits a low spreading puff at one small point.
      const scale=hit?1:1/Math.max(Math.abs(s),Math.abs(co));
      const spread=(1-Math.exp(-t*1.86))*(1.79+2.25*b)*k*(hit?1.64:1);
      const x=e.x+s*(e.rx*scale+spread)+t*(.71+.19*c);
      const z=e.z+co*(e.rz*scale+spread)+t*.43;
      const y=e.y+(hit?.29:-.174)+(hit?.86:1.59)*t*(.65+.69*a)-(hit?0:Math.min(1.72,.72*t*t));
      const radius=(.64+2.45*ease(f*1.82)+.86*t)*(.67+.56*h)*k;
      const fade=ease(t/.16)*(1-ease((f-.13)/.87));
      const alpha=(hit?.37:.335)*fade*(.71+.29*b);
      emit(x,y,z,radius,hit?ground:airborne,alpha,t,1.398,(hit?.58:.78)+c*.41,31*b);
    }
  }
}
