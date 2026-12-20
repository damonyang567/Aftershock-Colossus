// All distances are world metres. Parts in the solver use integer 1/80 m spans.
// Editing Part runs via Solver.edit updates the standing grid, column seats,
// collision broad phase AND the mesh export. No overlay or extra render surface.
import { U, S, merge, resized } from '../../aftershock-src/solid/runs.js';
import {solePressure} from './imprint.mjs';
import {tileNoise,basinCut,BASIN_PITCH} from './basin.mjs';

export const BEDROCK = -18;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));

export function terrainIndex(s,state) {
  // Quay, sidewalks, lane markings and some stone aprons are separate road parts.
  const parts=s.nodes.filter(n => n.kind === 'road' && n.bounds[1] < .55*U);
  // Editing a fixed road can shrink its horizontal footprint or extend
  // columns down, never add material outside the original XZ bounds.
  const blocks=new Map(),props=new Map();
  function each(a,b,c,d,fn){
    for(let i=Math.floor(a/(U*16));i<=Math.floor(b/(U*16));i++){
      for(let j=Math.floor(c/(U*16));j<=Math.floor(d/(U*16));j++)fn(i+j*1024);
    }
  }
  for(const n of parts){
    const q=n.bounds;
    each(q[0],q[3],q[2],q[5],k=>{
      if(!blocks.has(k))blocks.set(k,[]);
      blocks.get(k).push(n);
    });
  }
  // Only low, freestanding objects rely on this check. Loads on the
  // building frames and on the elevated rail have their own solver.
  for(const n of s.nodes){
    const b=n.bounds;
    if(!n.extended||n.frame||n.pinned||n.loose||b[1]>.29*U||
      (n.kind!=='tree'&&n.kind!=='fixture'&&n.kind!=='prop'))continue;
    each(b[0],b[3],b[2],b[5],k=>{
      if(!props.has(k))props.set(k,[]);
      props.get(k).push(n);
    });
  }
  const mains=(s.water?.sources||[]).filter(n=>n.pipe);
  parts.release=(a,b,c,d,x,z)=>{
    // The original hydrant solver assumes a flat street and resets a
    // sheared main to y=.16. Re-seat the discharge at the newly exposed
    // pipe, even on the second or third cut. Preserve all water already
    // in flight, the remaining reservoir and the pressure decay.
    for(const n of mains){
      const p=n.pipe,u=p.x*U,v=p.z*U;
      if(u<a||u>b||v<c||v>d||p.litres<=0)continue;
      const level=roadLevel(parts,p.x,p.z);
      if(!Number.isFinite(level))continue;
      if(!n.loose&&level<n.bounds[1]*S-.14){
        const runs=n.runs;
        s.unpin(n);
        s.cast(runs,[p.x,level,p.z],1.87,Math.imul(n.id+1,6011)^s.f);
        if(state)state.stats.streetDrops++;
      }
      if(n.loose&&p.open)p.y=Math.min(.16,level+.16);
    }
    const seen=new Set();
    each(a,b,c,d,k=>{
      for(const n of props.get(k)||[]){
        if(n.loose||seen.has(n))continue;
        const m=n.bounds;
        if(m[3]<=a||m[0]>=b||m[5]<=c||m[2]>=d)continue;
        seen.add(n);
        let touched=false,stable=false;
        // Sample the actual posts, wheels or trunk at the bottom of
        // the object. A bench is not suspended from its centre point.
        for(const r of n.runs){
          if(r[1]>m[1]+1)continue;
          const u=(r[0]+r[3])*.5,v=(r[2]+r[5])*.5;
          // A different foot may already have lost support in an earlier
          // impact. Include it even when it lies outside this stamp.
          if(u>=a&&u<=b&&v>=c&&v<=d)touched=true;
          const h=s.field.ray(u*S,(r[1]-.51)*S,v*S,0,-1,0,.135);
          if(h&&h.owner!==n){stable=true;break;}
        }
        if(!touched||stable)continue;
        const stock=n.runs,y=m[1]*S;
        s.unpin(n);
        if(n.parked){
          const body=s.add([{runs:stock,kind:'rubble',seat:0,bay:-1}]);
          if(body&&state){state.thrownCars.add(body);state.stats.carsThrown++;}
        }else s.cast(stock,[x,y,z],1.62,Math.imul(n.id+1,28271)^s.f);
        if(state)state.stats.streetDrops++;
      }
    });
  };
  parts.near=(a,b,c,d)=>{
    const unique=new Set();
    each(a,b,c,d,k=>{for(const n of blocks.get(k)||[])unique.add(n)});
    // Preserve the order in which adjacent slabs were originally processed.
    return [...unique].sort((u,v)=>u.id-v.id);
  };
  return parts;
}

export function roadLevel(roads,x,z){
  const u=x*U,v=z*U;
  let top=-Infinity;
  for(const n of (roads.near?roads.near(u,u,v,v):roads)){
    const b=n.bounds;
    if(n.loose||b[4]<=top||u<b[0]||v<b[2]||b[3]<=u||b[5]<=v)continue;
    for(const r of n.runs){
      if(r[4]>top&&r[0]<=u&&r[2]<=v&&r[3]>u&&r[5]>v)top=r[4];
    }
  }
  return top*S;
}

function boundaries(a,b,lo,hi,tile) {
  const v=[a];
  for(let n=Math.max(Math.floor(a/tile)+1,Math.floor(lo/tile));n*tile<b&&n<=Math.ceil(hi/tile);n++)v.push(n*tile);
  v.push(b);
  return v;
}

// A swept ellipsoidal stamp. Bedrock is extended ONLY directly below
// excavated columns, with bounded depth. Accounting is exact in cells.
export function excavate(s, roads, {x,z,rx,rz=rx,yaw=0,depth,level=0,foot=false,heavy=false,side=1,blast=false,rank=false}) {
  if (![x,z,rx,rz,yaw,depth,level].every(Number.isFinite) || rx<.08 || rz<.08 || depth<=0) return 0;
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const wx=(Math.abs(co)*rx+Math.abs(si)*rz)*1.12, wz=(Math.abs(si)*rx+Math.abs(co)*rz)*1.12;
  const X0=(x-wx)*U,X1=(x+wx)*U,Z0=(z-wz)*U,Z1=(z+wz)*U;
  const unit=s?.site?.gridPlan?.unit||1;
  // The controller, relief view and walking probes all use a -17.7 m
  // deepest surface, including when physical units are half metres.
  const bottom=BEDROCK*unit*U,limit=bottom+24*unit;
  // Fifty simultaneous prints use a coarser, world-aligned grid. Subsequent
  // ranks share the cuts. The player's high-resolution toe marks stay intact.
  const tile=Math.max(3,Math.round(unit*(blast?BASIN_PITCH:rank?120:stampPitch(rx/unit,rz/unit,foot||heavy))));
  const overlaps=a=>a[3]>X0 && a[0]<X1 && a[5]>Z0 && a[2]<Z1 && a[1]<.66*U;
  const height=(xs,zs)=>{
    const dx=xs*S-x,dz=zs*S-z,u=(dx*co-dz*si)/rx,v=(dx*si+dz*co)/rz;
    const noise=tileNoise(Math.floor(xs/tile),Math.floor(zs/tile));
    const grade=(s?.site?.grade?.(xs*S/unit,zs*S/unit)||0)*unit;
    const floor=unit===1?Math.min(.12,level):Math.min(level,grade);
    if(blast){
      const cut=basinCut(u,v,xs*S/unit,zs*S/unit,noise);
      if(!cut)return Infinity;
      return Math.max(limit,Math.round((floor-depth*cut)*U));
    }
    const q=(u*u+v*v)*(1+noise*.115);
    if(!foot&&q>=1)return Infinity;
    let falloff=foot?0:Math.pow(1-q,1.42);
    if(foot||heavy){
      const sole=solePressure(side,u*rx/unit,v*rz/unit,noise);
      falloff=Math.max(sole,heavy?.745*falloff:0);
      if(falloff<=0)return Infinity;
    }
    return Math.max(limit,Math.round((floor-depth*falloff*(1+noise*.065))*U));
  };
  let cells=0;
  for (const n of (roads.near?roads.near(X0,X1,Z0,Z1):roads)) {
    if(n.loose || !overlaps(n.bounds))continue;
    const keep=[];
    let altered=false,extension=0;
    for(const a of n.runs){
      if(!overlaps(a) || a[4] < limit){keep.push(a);continue;}
      const xx=boundaries(a[0],a[3],X0,X1,tile),zz=boundaries(a[2],a[5],Z0,Z1,tile);
      const rock=a[6]===1 && a[1]<=-U;
      const start=keep.length;
      let touched=false;
      for(let i=1;i<xx.length;i++)for(let j=1;j<zz.length;j++){
        const l=xx[i-1],r=xx[i],b=zz[j-1],t=zz[j];
        const h=height((l+r)/2,(b+t)/2);
        let lo=a[1],hi=Math.min(a[4],h);
        if(h<a[4]){
          altered=touched=true;
          if(rock){
            extension+=(lo-bottom)*(r-l)*(t-b);
            lo=bottom;
            if(hi<0)roads.relief?.record(l/unit,r/unit,b/unit,t/unit,hi/unit);
          }
        }
        if(hi>lo)keep.push(resized(a,l,lo,b,r,hi,t));
      }
      if(!touched){keep.length=start;keep.push(a);}
    }
    if(!altered)continue;
    const old=n.data.cells;
    s.edit(n,merge(keep));
    const lost=old+extension-n.data.cells;
    // Substrate extension and excavation are separate mass terms. Pulverized
    // soil leaves through the same removed-volume channel as fine dust.
    s.built+=extension;
    s.burnt+=lost;
    s.total+=lost;
    cells+=lost;
  }
  if(cells)roads.release?.(X0,X1,Z0,Z1,x,z);
  return cells;
}

// Aligned horizontal pitches bound the number of thin slivers left by
// repeated impacts. Vertical coordinates retain 1/80 m precision.
export function stampPitch(rx,rz,foot=false){
  const r=Math.min(rx,rz);
  if(foot)return 20;
  if(r>45)return 120;
  return r>=11?80:r>=3.3?40:r>=1.6?20:r>=.72?10:5;
}

// Apply a terrain stamp once per physical event, never per rendered frame.
export function installGround(w, state) {
  const s=w.solver, roads=state.roads=terrainIndex(s,state);
  roads.relief=state.atlas?.relief;
  const stockBlast=s.blast.bind(s);
  s.blast=(x,y,z,r,mode=0,...rest)=>{
    const result=stockBlast(x,y,z,r,mode,...rest);
    const u=state.unit||1;
    state.crowd?.explosion(x/u,y/u,z/u,r/u);
    if(mode===0&&r>.89)state.fx?.burst(w.tick,'explosion',x,y,z,r);
    if (Math.abs(y)<r*1.3+.35*u || (y<0 && y>BEDROCK*u)) {
      const spread=clamp(r*(1-Math.max(0,y-.3*u)/Math.max(.01,r*1.6)),.18*u,15*u);
      state.stats.groundCells+=excavate(s,roads,{x,z,rx:spread,depth:clamp(spread*.54,.1*u,5.6*u),level:Math.min(y,0)});
    }
    return result;
  };
  // Only heavy debris actually striking a road can deform the road. Defer
  // the cut until after Mechanics.step has finished iterating live contacts.
  const stockImpact=s.onImpact;
  s.onImpact=b=>{
    state.crowd?.collision(state.bodyMetres?state.bodyMetres(b):b);
    state.fx?.settle(w.tick,b);
    const h=b.hit;
    // A thrown sedan often breaks on a facade before it can touch a
    // roadway. Preserve that separate event, never dig through empty air.
    if(h&&h.speed>4&&!h.fatigue&&h.owner?.kind!=='road'&&state.thrownCars.has(b)){
      state.stats.carCrashes++;
      state.fx?.burst(w.tick,'metal',h.x,h.y,h.z,clamp(h.speed*.085,.83,2.85),b.mat);
    }
    const u=state.unit||1;
    if(h?.owner?.kind==='road' && h.speed>4*u && b.kg>1200*u**3 && h.y<.7*u && state.impacts.length<4){
      const e=Math.sqrt(b.kg/(u**3))*h.speed/u;
      const key=Math.round(h.x/(2*u))+','+Math.round(h.z/(2*u));
      if (e>270 && (state.impactCells.get(key)??-100)+25<s.f){
        state.impactCells.set(key,s.f);
        const r=clamp(e/1350,.52,3.8)*u;
        state.impacts.push({x:h.x,z:h.z,rx:r,depth:r*.32,level:Math.min(h.y,0),car:state.thrownCars.has(b)});
      }
    }
    stockImpact(b);
  };
}
export function drainImpacts(w,state) {
  for (const p of state.impacts){
    const lost=excavate(w.solver,state.roads,p);
    state.stats.groundCells+=lost;
    if(lost>0)state.fx?.burst(w.tick,p.car?'vehicle':'landing',p.x,p.level,p.z,1.21*p.rx);
    if(p.car&&lost>0)state.stats.carImpacts++;
  }
  state.impacts.length=0;
}
