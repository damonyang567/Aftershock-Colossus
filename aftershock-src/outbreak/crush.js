import {state} from '../state.js';
import {S,U,decodeRun} from '../solid/runs.js';
import {bucket} from '../solid/space.js';
import {plant,transparent} from '../solid/matter.js';
import {levelFor,scaleOf} from './combat/anatomy.js';
import {collapseShooter,crushSpeed,crushStride} from './cover.js';
import {income,payout} from './windfalls.js';
import {payment} from './scoreInk.js';
import {guardDamage} from './guard.js';

const present=p=>p&&p.hp>0&&!p.away&&!p.flightOwner;
function beneficiary(w,e,alive,cut){
 if(alive.length===1)return present(alive[0])?alive[0]:null;
 const shooter=collapseShooter(w,cut);
 let best=null,nearest=Infinity,last=null;
 for(const p of alive){
  if(!present(p))continue;
  if(shooter&&p.id===shooter)return p;
  if(e.lastOwner&&e.lastOwner===p.id)last=p;
  const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z,d2=dx*dx+dy*dy+dz*dz;
  if(d2<nearest||d2===nearest&&p.id<best?.id){nearest=d2;best=p;}
 }
 return last||best;
}

// Opposite walls can be interleaved in the same packet. A single box
// around consecutive runs then includes the entire empty room. Instead,
// mark the spans starting before and ending after each of eight slices
// per axis. Intersect their masks before doing exact contact tests.
// Key by immutable rest geometry so a recycled body ID gets fresh masks.
// Each group of 32 spans uses four bytes per span, six for taller pieces.
const spanMasks=new WeakMap(),slices=8;
const slice=(v,lo,scale)=>Math.max(0,Math.min(slices-1,(v-lo)*scale))|0;
function fillMasks(index,start,q,runs,raw){
 const {bits,x,y,z,sx,sy,sz,count,words}=index;
 const end=Math.min(start+32,count);
 for(let i=start;i<end;i++){
  let u,v,w,X,Y,Z;
  if(runs){
   const a=runs[i];
   u=a[0];v=a[1];w=a[2];X=a[3];Y=a[4];Z=a[5];
  }else{
   const t=i*4,a=raw[t],b=raw[t+1],c=raw[t+2];
   if(b<1073741824){
    u=((a&524287)-262144)*.125;v=((b&131071)-65536)*.125;w=((c&524287)-262144)*.125;
    X=u+((a>>>19)+1)*.125;Y=v+((b>>>17)+1)*.125;Z=w+((c>>>19)+1)*.125;
   }else{
    u=(a&65535)-32768;v=(b&65535)-32768;w=(c&65535)-32768;
    X=(a>>>16)-32768;Y=(b>>>16)-32768;Z=(c>>>16)-32768;
   }
  }
  const bit=1<<(i-start);
  bits[q+slice(u,x,sx)]|=bit;bits[q+slices+slice(X,x,sx)]|=bit;
  bits[q+2*slices+slice(w,z,sz)]|=bit;bits[q+3*slices+slice(Z,z,sz)]|=bit;
  if(sy){
   bits[q+4*slices+slice(v,y,sy)]|=bit;bits[q+5*slices+slice(Y,y,sy)]|=bit;
  }
 }
 for(let axis=q;axis<q+words;axis+=2*slices){
  const last=axis+2*slices-1;
  for(let i=1;i<slices;i++){
   bits[axis+i]|=bits[axis+i-1];bits[last-i]|=bits[last-i+1];
  }
 }
 index.built=end;
}
// Reject near misses inside the same slice before decoding a packed
// span or testing a corner, including on the direct path for small cuts.
function inBounds(a,L,R,D,T,N,F){
 return a[0]<=R&&a[3]>=L&&a[2]<=F&&a[5]>=N&&a[1]<=T&&a[4]>=D;
}
function packedInBounds(raw,t,L,R,D,T,N,F){
 const a=raw[t],b=raw[t+1],c=raw[t+2];
 if(b<1073741824){
  const x=(a&524287)-262144,y=(b&131071)-65536,z=(c&524287)-262144;
  return x<=R*8&&x+(a>>>19)+1>=L*8&&z<=F*8&&z+(c>>>19)+1>=N*8&&y<=T*8&&y+(b>>>17)+1>=D*8;
 }
 return (a&65535)<=R+32768&&a>>>16>=L+32768&&(c&65535)<=F+32768&&c>>>16>=N+32768&&
  (b&65535)<=T+32768&&b>>>16>=D+32768;
}
function maskedHit(runs,raw,count,m,j,L,R,D,T,N,F,solid){
 const shape=runs||raw;
 let index=spanMasks.get(shape);
 if(!index||index.count!==count){
  const hx=m[j+23],hy=m[j+24],hz=m[j+25];
  // A walker's sweep often straddles the full depth of a thin floor.
  // Skip its vertical index. The bounds check still uses all three axes.
  const sy=hy>.5?slices/(2*hy*U):0,words=(sy?6:4)*slices;
  index={count,words,built:0,bits:new Uint32Array(Math.ceil(count/32)*words),
   x:(m[j+11]-hx)*U,y:(m[j+12]-hy)*U,z:(m[j+13]-hz)*U,
   sx:slices/(2*hx*U),sy,sz:slices/(2*hz*U)};
  spanMasks.set(shape,index);
 }
 const {bits,x,y,z,sx,sy,sz,words}=index;
 // Both ends are inclusive, even on a slice boundary.
 const xStart=slice(R,x,sx),xEnd=slices+slice(L,x,sx);
 const zStart=2*slices+slice(F,z,sz),zEnd=3*slices+slice(N,z,sz);
 const yStart=4*slices+slice(T,y,sy),yEnd=5*slices+slice(D,y,sy);
 for(let i=0,q=0;i<count;i+=32,q+=words){
  // An early hit need never index the rest of a freshly fractured wall.
  if(i>=index.built)fillMasks(index,i,q,runs,raw);
  let mask=bits[q+xStart]&bits[q+xEnd]&bits[q+zStart]&bits[q+zEnd];
  if(sy)mask&=bits[q+yStart]&bits[q+yEnd];
  while(mask){
   const n=i+31-Math.clz32(mask&-mask);mask&=mask-1;
   if(runs){
    if(inBounds(runs[n],L,R,D,T,N,F)&&solid(runs[n]))return true;
   }else if(packedInBounds(raw,n*4,L,R,D,T,N,F)&&solid(decodeRun(raw,n*4)))return true;
  }
 }
 return false;
}

// Broad bounds can enclose an entire empty room. Bring the walker's
// vertical centre line and its motion relative to the wall into the
// original lattice. Test a swept strip against only the surviving spans.
function contact(m,j,e,height,radius,parts,last){
 const land=m[j+27];
 if(land&&last?.frame>=land)return 0;
 const x=e.x-m[j+8],y=e.y+height*.5-m[j+9],z=e.z-m[j+10];
 const a=m[j+14],b=m[j+15],c=m[j+16],d=m[j+17],f=m[j+18],g=m[j+19],
  h=m[j+20],k=m[j+21],l=m[j+22];
 const hx=m[j+23],hy=m[j+24],hz=m[j+25];
 // A falling floor carrying this actor is not a ceiling falling onto it.
 const feet=y-height*.5+.05;
 if(feet>=Math.abs(b)*hx+Math.abs(f)*hy+Math.abs(k)*hz)return 0;
 // v + omega cross r at the actor. The heavy edge of a rotating beam
 // can kill while its pivot and the far, rising side are both safe.
 const wx=m[j+5],wy=m[j+6],wz=m[j+7];
 const vx=m[j+2]+wy*z-wz*y,vy=m[j+3]+wz*x-wx*z,vz=m[j+4]+wx*y-wy*x;
 const speed=crushSpeed(m[j+1],vx,vy,vz);
 if(!speed)return 0;
 const half=Math.max(0,(height-.06)*.5-radius);
 const dt=m[j+26]*.5;
 const u=(vx*a+vy*b+vz*c)*dt,v=(vx*d+vy*f+vz*g)*dt,w=(vx*h+vy*k+vz*l)*dt;
 const X=x*a+(y+.03)*b+z*c+u,Y=x*d+(y+.03)*f+z*g+v,Z=x*h+(y+.03)*k+z*l+w;
 const A=b*half,B=f*half,C=k*half;
 const rx=radius+Math.abs(A)+Math.abs(u),ry=radius+Math.abs(B)+Math.abs(v),rz=radius+Math.abs(C)+Math.abs(w);
 if(Math.abs(X)>hx+rx||Math.abs(Y)>hy+ry||Math.abs(Z)>hz+rz)return 0;
 // As in Terrain.openSteel, separate on the face normals and on the
 // normals between edge pairs. A diagonal sweep cannot hit both corners
 // of the much larger rectangle containing its start and end.
 function overlap(x,y,z,p,q,r){
  const dx=X-x,dy=Y-y,dz=Z-z;
  if(Math.abs(dx)>p+rx||Math.abs(dy)>q+ry||Math.abs(dz)>r+rz)return false;
  if(feet>=b*x+f*y+k*z+Math.abs(b)*p+Math.abs(f)*q+Math.abs(k)*r)return false;
  if(Math.abs(dx)<=p&&Math.abs(dy)<=q&&Math.abs(dz)<=r)return true;
  function axis(i,j,k){
   const gap=Math.abs(dx*i+dy*j+dz*k)-p*Math.abs(i)-q*Math.abs(j)-r*Math.abs(k)-
    Math.abs(i*A+j*B+k*C)-Math.abs(i*u+j*v+k*w);
   return gap<=0||gap*gap<=radius*radius*(i*i+j*j+k*k)+1e-10;
  }
  if(!axis(0,-C,B)||!axis(C,0,-A)||!axis(-B,A,0)||!axis(0,-w,v)||!axis(w,0,-u)||
     !axis(-v,u,0)||!axis(B*w-C*v,C*u-A*w,A*v-B*u))return false;
  // Test the round shoulder and crown at a grazing corner. Project the
  // closest offset back along the height and sweep. The offset itself
  // supplies a separating direction if a gap remains.
  const aa=A*A+B*B+C*C,uu=u*u+v*v+w*w,au=A*u+B*v+C*w;
  let s=0,t=0;
  for(let step=0;step<10;step++){
   const x=dx-s*A-t*u,y=dy-s*B-t*v,z=dz-s*C-t*w;
   const i=x-Math.max(-p,Math.min(p,x)),j=y-Math.max(-q,Math.min(q,y)),k=z-Math.max(-r,Math.min(r,z));
   if(i*i+j*j+k*k<=radius*radius+1e-8)return true;
   if(!axis(i,j,k))return false;
   const old=s;
   if(aa>1e-10)s=Math.max(-1,Math.min(1,s+(i*A+j*B+k*C)/aa));
   if(uu>1e-10)t=Math.max(-1,Math.min(1,t+(i*u+j*v+k*w-(s-old)*au)/uu));
  }
  return true;
 }
 const id=m[j];
 let part=id&&parts?.get(id);
 if(land&&id&&parts){
  // This ID may already point at a shard. Only use the previous shape
  // if its original centre and dimensions match the fractured body.
  part=null;
  const old=last?.motion;
  if(old)for(let t=0;t<old.length;t+=crushStride){
   if(old[t]===id&&old[t+11]===m[j+11]&&old[t+12]===m[j+12]&&old[t+13]===m[j+13]&&
      old[t+23]===hx&&old[t+24]===hy&&old[t+25]===hz){
    part=last.shapes[t/crushStride];break;
   }
  }
 }
 if(id&&parts&&!part)return 0;
 if(!part)return overlap(0,0,0,hx,hy,hz)?speed:0;
 const ox=m[j+11],oy=m[j+12],oz=m[j+13];
 function solid(span){
  if(plant(span[6])||transparent(span[6]))return false;
  const x=(span[0]+span[3])*(S*.5)-ox,y=(span[1]+span[4])*(S*.5)-oy,z=(span[2]+span[5])*(S*.5)-oz;
  return overlap(x,y,z,(span[3]-span[0])*(S*.5),(span[4]-span[1])*(S*.5),(span[5]-span[2])*(S*.5));
 }
 // Stage already holds these immutable cuts for movement and reticle
 // tests. Use its index if present, without building a second mesh.
 const table=part.index?.table;
 const x0=X+ox-rx,y0=Y+oy-ry,z0=Z+oz-rz,x1=X+ox+rx,y1=Y+oy+ry,z1=Z+oz+rz;
 if(table&&(rx+1)*(ry+1)*(rz+1)<64){
  for(let i=Math.ceil(x0)-1;i<=x1;i++)for(let j=Math.ceil(y0)-1;j<=y1;j++)
   for(let k=Math.ceil(z0)-1;k<=z1;k++){
    const list=table.get(bucket(i,j,k));
    if(list)for(const item of list)if(solid(item.a))return speed;
   }
 }else{
  const {runs,raw}=part,count=runs?runs.length:(raw?.length>>>2);
  // Include exact tangencies on lattice seams. Scan fragments smaller
  // than a mask word directly, without allocating a spatial index.
  const L=x0*U-1e-8,R=x1*U+1e-8,D=y0*U-1e-8,T=y1*U+1e-8,N=z0*U-1e-8,F=z1*U+1e-8;
  if(count>=32)return maskedHit(runs,raw,count,m,j,L,R,D,T,N,F,solid)?speed:0;
  if(runs){
   for(const a of runs)if(inBounds(a,L,R,D,T,N,F)&&solid(a))return speed;
  }else for(let t=0;t<count*4;t+=4)
   if(packedInBounds(raw,t,L,R,D,T,N,F)&&solid(decodeRun(raw,t)))return speed;
 }
 return 0;
}

// A writer transfer keeps the event ring but not local cooldown fields.
// There is only one Guard. Tier zero marks its surviving impact.
function previous(w,id,tick,window){
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i],age=tick-Math.round(e.at*20);
  if(age>window)break;
  if(age>=0&&e.kind===124&&e.owner===id&&(id?e.mat>0:e.tier===0))return e;
 }
}
function award(w,p,tick){
 // Outbreak run.score keeps a finish chain for 2.4 s, inclusive of
 // the last tick. Give each survivor their own collapsing-storey chain.
 let count=0;
 if(p.crushAt!=null){
  const age=tick-Math.round(p.crushAt*20);
  if(age>=0&&age<=48&&p.crushWave===w.wave&&p.crushLife===p.respawn)count=p.crushCount||0;
 }else count=previous(w,p.id,tick,48)?.tier||0;
 const combo=p.crushCount=Math.min(511,count+1);
 p.crushAt=w.time;p.crushWave=w.wave;p.crushLife=p.respawn;
 const pts=payout(w,p,combo>1?200:150);
 income(p,pts);
 p.helpTicks=Math.max(p.helpTicks||0,80);
 p.awardKind=1;
 // A fourfold boost can exceed the ledger's 560-point limit. In that
 // case let a guest read the true gross difference instead of a split.
 p.awardAmount=pts<=560?pts:0;
 p.awardSerial=((p.awardSerial||0)+1)&15;
 return pts;
}
function impact(w,e,height,owner,tier,pts){
 const events=w.events??=[];
 w.event=(w.event||0)+1;
 events.push({kind:124,owner,weapon:0,tier,x:e.x,y:e.y+height*.55,z:e.z,
  mat:pts,seq:w.event,at:w.time});
 if(events.length>32)events.shift();
}
const consumed=new WeakMap();
export function crushZombies(w,nav,alive,onKill){
 if(!w?.enemies||w.phase&&w.phase!=='playing')return 0;
 const rows=nav?.falling?.();
 if(!rows||rows.length<7){consumed.delete(w);return 0;}
 // Consume even an empty roster's sweep. A later spawn can see another
 // copy of the same solver frame after a catch-up or a worker handoff.
 const live=rows===state.status?.outbreakFalling;
 const {motion,sources,frame}=live&&state.status.outbreakCrush||rows;
 const last=motion&&consumed.get(w);
 if(last&&(last.rows===rows||frame!=null&&last.frame===frame))return 0;
 // Bind a gun's surface cue while the masonry is still in the air.
 // A busy crew can replace all 32 cues before the roof comes down.
 if(sources&&w.players?.length>1){
  let prior;
  for(const cut of sources)if(cut&&cut!==prior){
   collapseShooter(w,cut);prior=cut;
  }
 }
 const parts=live?state.parts:rows.parts;
 const survivors=alive||w.players||[];
 // All lethal contacts do the same damage. Compare momentum only when
 // two different shooters could receive credit for this same victim.
 const contest=sources&&survivors.length>1;
 const now=w.time||0,tick=Math.round(now*20);
 let crushed=0,receipts;
 for(const e of w.enemies){
  if(!(e?.hp>0)||e.dead||e.falling===2||!Number.isFinite(e.x+e.y+e.z))continue;
  const scale=scaleOf(e),height=levelFor(e,1.64,now)-e.y+.2*scale;
  if(!(height>.08&&Number.isFinite(height)))continue;
  const radius=Math.min(.32*scale,(height-.06)*.5);
  const xMin=e.x-radius,xMax=e.x+radius,zMin=e.z-radius,zMax=e.z+radius;
  const head=e.y+height,feet=e.y+.05;
  let best=0,index=-1;
  for(let i=0;i+6<rows.length;i+=7){
   if(xMax<rows[i]||xMin>rows[i+3]||zMax<rows[i+2]||zMin>rows[i+5]||
      head<rows[i+1]||feet>rows[i+4])continue;
   const j=i/7*crushStride;
   let force=rows[i+6];
   if(motion){
    force=contact(motion,j,e,height,radius,parts,last)*motion[j+1];
   }else if(!(force>=2&&rows[i+3]>rows[i]&&rows[i+4]>rows[i+1]&&rows[i+5]>rows[i+2]&&
     Number.isFinite(rows[i]+rows[i+1]+rows[i+2]+rows[i+3]+rows[i+4]+rows[i+5]+force)))continue;
   if(force>best){best=force;index=i/7;if(!contest)break;}
  }
  if(index<0)continue;
  const guard=e.kind===6;
  if(guard){
   if(e.crushAt!=null?tick-Math.round(e.crushAt*20)<9:previous(w,0,tick,8))continue;
   let damage=Math.max((e.maxHp||400)*.25,180);
   if(w.wave>=6&&e.maxHp>0)damage=guardDamage(w,e,damage);
   if(!(damage>0))continue;
   e.crushAt=now;
   e.hp=Math.max(0,Math.fround(e.hp-damage));
  }else e.hp=0;
  const owner=beneficiary(w,e,survivors,sources?.[index]);
  e.hitAt=now;
  if(owner)e.lastOwner=owner.id;
  if(e.hp>0){impact(w,e,height,0,0,0);continue;}
  crushed++;
  if(owner){
   const pts=award(w,owner,tick);
   // The HUD has four slots. Keep the first crush visible and combine
   // simultaneous follow-ups per survivor, at their actual paid rates.
   // Kills, drops, event positions and the ledger still advance one by one.
   if(owner.crushCount===1)payment(w,owner,pts,'CRUSHED');
   else if(w.localId==null||w.localId===owner.id){
    receipts??=new Map();
    receipts.set(owner,(receipts.get(owner)||0)+pts);
   }
   onKill?.(owner,e);
   impact(w,e,height,owner.id,owner.crushCount,pts);
  }else impact(w,e,height,0,1,0);
 }
 if(receipts)for(const [p,pts] of receipts)payment(w,p,pts,'COLLAPSE x'+p.crushCount);
 if(motion){
  const sample=last||{shapes:[]};
  sample.rows=rows;sample.motion=motion;sample.frame=frame;
  // Keep one step of references, never a duplicate of the geometry.
  sample.shapes.length=0;
  if(parts)for(let j=0;j<motion.length;j+=crushStride)
   if(motion[j]&&!motion[j+27])sample.shapes[j/crushStride]=parts.get(motion[j]);
  if(!last)consumed.set(w,sample);
 }
 return crushed;
}
