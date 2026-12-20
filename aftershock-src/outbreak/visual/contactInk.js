// Last Ride Out actorMarks.strike/attach on the twelve-joint cut.
// The room sends a victim ID and a world-space point, never a draw index.
// Bind that point to the nearest surface on the struck body part once.
// Each mark then follows the same transform as the cloth, even in a fall.
import {bodyCount} from './wardrobe.js';
import {surfaceNormal,buffers,instances} from './strikeSurface.js';
import {placement} from './placement.js';
import {state as game} from '../../state.js';
import {xr} from '../../games/headset.js';
let suit,runs;
export const suited=()=>!!runs;
export function contactSuit(plate){
 suit=plate;
 runs=[];
 // Bound eight vertices at a time on each joint. Include the two
 // previous vertices for triangles crossing a block boundary.
 const limit=Math.min(bodyCount*8,plate.length),step=8*8;
 for(let first=0;first<limit;){
  const bone=plate[first+3];
  let end=first+8;
  while(end<limit&&plate[end+3]===bone)end+=8;
  const strip=runs[bone]??=[];
  for(let i=first;i<end;i+=step){
   const start=Math.max(first,i-16),stop=Math.min(end,i+step);
   let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
   for(let k=start;k<stop;k+=8){
    x=Math.min(x,plate[k]);X=Math.max(X,plate[k]);
    y=Math.min(y,plate[k+1]);Y=Math.max(Y,plate[k+1]);
    z=Math.min(z,plate[k+2]);Z=Math.max(Z,plate[k+2]);
   }
   strip.push({first:start,end:stop,x:(x+X)*.5,y:(y+Y)*.5,z:(z+Z)*.5,
    w:(X-x)*.5,h:(Y-y)*.5,d:(Z-z)*.5});
  }
  first=end;
 }
}
// Lower bound on the world-space distance, including a stretched sleeve
// or a shoulder mid-blend. Only cull blocks that cannot improve the pin.
function gap(m,k,b,x){
 return Math.max(0,Math.abs(m[k]*b.x+m[k+4]*b.y+m[k+8]*b.z+m[k+12]-x)
  -Math.abs(m[k])*b.w-Math.abs(m[k+4])*b.h-Math.abs(m[k+8])*b.d);
}
function anchor(m,j,point){
 const side=point.limb||0,head=point.kind&1;
 const lo=head?1:!side?0:Math.abs(side)===1?side<0?8:10:side<0?2:5;
 const hi=lo+(head||!side?0:lo>=8?1:2);
 let best=.27*.27,key=-1,x=0,y=0,z=0,nx=0,ny=0,nz=0;
 for(let bone=lo;bone<=hi;bone++){
  const strip=runs[bone];
  if(!strip)continue;
  const k=j+16*bone;
  for(const block of strip){
   const {first,end}=block;
   const dx=gap(m,k,block,point.x),dy=gap(m,k+1,block,point.y),dz=gap(m,k+2,block,point.z);
   if(dx*dx+dy*dy+dz*dz>best+1e-12)continue;
   let ax,ay,az,bx,by,bz;
   for(let i=first;i<end;i+=8){
    const X=suit[i],Y=suit[i+1],Z=suit[i+2];
    const cx=m[k]*X+m[k+4]*Y+m[k+8]*Z+m[k+12]-point.x;
    const cy=m[k+1]*X+m[k+5]*Y+m[k+9]*Z+m[k+13]-point.y;
    const cz=m[k+2]*X+m[k+6]*Y+m[k+10]*Z+m[k+14]-point.z;
    const d=cx*cx+cy*cy+cz*cz;
    if(d<best){best=d;key=bone;x=X;y=Y;z=Z;nx=ny=nz=0;}
    if(i>=first+16){
     // Project onto the triangle interior, not the strip's degenerate
     // join or an interpolated point between two different joints.
     const u=ax-cx,v=ay-cy,w=az-cz,r=bx-cx,s=by-cy,t=bz-cz;
     const aa=u*u+v*v+w*w,bb=r*r+s*s+t*t,ab=u*r+v*s+w*t;
     const det=aa*bb-ab*ab;
     if(det>1e-15){
      const ac=u*cx+v*cy+w*cz,bc=r*cx+s*cy+t*cz;
      const a=(bc*ab-ac*bb)/det,b=(ac*ab-bc*aa)/det;
      if(a>=0&&b>=0&&a+b<=1){
       const h=d+a*ac+b*bc;
       if(h<best){
        best=h;key=bone;
        // Flip the world-space triangle normal against the incoming round.
        nx=v*t-w*s;ny=w*r-u*t;nz=u*s-v*r;
        x=X+a*(suit[i-16]-X)+b*(suit[i-8]-X);
        y=Y+a*(suit[i-15]-Y)+b*(suit[i-7]-Y);
        z=Z+a*(suit[i-14]-Z)+b*(suit[i-6]-Z);
       }
      }
     }
    }
    ax=bx;ay=by;az=bz;bx=cx;by=cy;bz=cz;
   }
  }
 }
 if(key>=0&&point.mat){
  const length=Math.hypot(nx,ny,nz);
  if(length>1e-9){
   const d=point.mat;
   const dot=((d&255)-127)*nx+((d>>>8&255)-127)*ny+((d>>>16&255)-127)*nz;
   const f=dot>0?-1/length:1/length;
   surfaceNormal.set(point,{x:nx*f,y:ny*f,z:nz*f});
  }
 }
 return key>=0?{key,x,y,z,at:point.at}:null;
}
// actorMarks.strike keeps the last four wounds on the actor. Distinct
// contacts on the same shirt panel must survive another shot to that panel.
function pin(m,j,g,world,p){
 const age=world.time-p.at,w=p.weapon;
 if(!(p.kind>=102&&p.kind<=105&&p.victim===g.id&&age>=-.001&&age<=.25001&&
    Math.round(p.at*20)>=(world.eventFloor||0)))return;
 // Broad cuts and blasts have an origin for flecks but no pierced triangle.
 if(!(w===0||w===1||w>=3&&w<=10||w===13||w===14||w===16))return;
 // The death visitor may already have scattered the suit. Pin to the
 // last intact pose, then let the mark travel with its own fragment.
 const r=g.dead&&g.lastStance?anchor(g.lastStance,0,p):anchor(m,j,p);
 if(!r)return;
 const slots=g.contacts??=[];
 // A coalesced bank can redraw the very same puncture. Refresh its
 // colour without wasting a second slot on an identical surface point.
 for(let i=slots.length-1;i>=0;i--){
  const a=slots[i];
  if(a.key===r.key&&(a.x-r.x)**2+(a.y-r.y)**2+(a.z-r.z)**2<.000004){slots.splice(i,1);break;}
 }
 if(slots.length===4)slots.shift();
 slots.push(r);
}
// A single pin retains the full precision of the old path. Only a joint
// carrying several marks packs all four into its existing three float
// words. Each 18-bit mark has 6/6/5 position bits and one freshness bit.
// The x code starts at one, reserving an empty record.
function compact(r,t){
 const k=r.key;
 const x=1+Math.max(0,Math.min(62,Math.round((r.x+.31)*100)));
 const y=Math.max(0,Math.min(63,Math.round((r.y+(k===0?.14:k===1?.16:.52))*(k===0?70:k===1?150:100))));
 const z=Math.max(0,Math.min(31,Math.round((r.z+.208)*64)));
 return x|(y<<6)|(z<<12)|((t-r.at<.09?1:0)<<17);
}
export function stampContact(m,j,g,world){
 const p=g.fallActor?.impact?.point,prior=g.contactPoint;
 if(suit&&p&&p!==prior&&p.victim===g.id&&p.kind>=102&&p.kind<=105){
  g.contactPoint=p;
  // A guest can first see several distinct hits in one complete bank.
  // Collect only the intervening events for this exact victim. Do not
  // replay a predecessor after a handoff or advance live simulation.
  const events=world.events;
  if(events&&p.seq>0&&p.seq!==(prior?.seq||0)+1){
   for(const e of events)if(e.victim===g.id&&e.seq>(prior?.seq||0)&&e.seq<p.seq)pin(m,j,g,world,e);
  }
  if(!prior||p.seq!==prior.seq||Math.abs(p.at-prior.at)>.001)pin(m,j,g,world,p);
 }
 const slots=g.contacts;
 if(!slots)return;
 // Torso +3 belongs to the emergence floor. Use negative values
 // in the dormant palette attack channel for that joint only.
 if(g.dead){
  if(m[j+206]<0)m[j+206]=0;
  for(let k=j+19;k<j+192;k+=16)m[k]=0;
 }
 let used=0;
 for(let i=slots.length-1;i>=0;i--){
  const r=slots[i],bit=1<<r.key;
  if(used&bit)continue;
  used|=bit;
  const k=j+16*r.key;
  let token=r.x+(world.time-r.at<.09?2:1),y=r.y,z=r.z,n=0,b=0,c=0,d=0;
  for(let h=i-1;h>=0;h--){
   const a=slots[h];
   if(a.key!==r.key)continue;
   const code=compact(a,world.time);
   if(!n)b=code;
   else if(n===1)c=code;
   else d=code;
   n++;
  }
  if(n){
   token=compact(r,world.time)|((b&63)<<18);
   y=(b>>>6)|((c&4095)<<12);z=(c>>>12)|(d<<6);
  }
  if(r.key)m[k+3]=token;
  else m[j+206]=-token;
  m[k+7]=y;m[k+11]=z;
 }
}

// Resolve the victim against the local cast, which keeps a falling actor
// after the bank has removed it. The fitted and street visitors supply
// the same IDs. Never infer a strain from the weapon or a nearby body.
let cast=null,fitted=false;
export function stageStrikes(actors,full=false){
 cast=actors;fitted=full;
 if(!actors){clearStrikes();return;}
 // The headset skips eye.attackResponse. Keep its world hits on the
 // same clock without introducing a second camera or a frame hook.
 if(xr.active&&game.outbreak){
  const q=game.outbreak;
  drawStrikes(game,q,time.now,q.phase!=='lost'&&!game.zExit&&!game.hidden&&!game.loading&&
   !game.syncing&&!game.pendingReset&&!game.cinema&&!game.playing&&!game.entering&&!game.lobby?.waiting);
 }
}
function actor(id){
 if(id&&cast)for(const a of cast)if(a.id===id)return a;
}
function enemy(q,id){
 if(id&&q.enemies)for(const e of q.enemies)if(e.id===id)return e;
}
function rupture(q,p){
 if(!p.victim||p.kind<104)return;
 // A late entrant may get a complete kill before its first pose. The
 // matching rupture is the only reliable strain record in that bank.
 for(const e of q.events)if(e.kind===121&&e.mat===p.victim&&Math.abs(e.at-p.at)<.001)return e;
}

// One local receipt per impact, one upload per display. Compact survivors
// before admitting a bank, so a spent headshot never blocks a fresh hit.
const rows=buffers.obStrikeBurst;
const active=Array.from({length:instances},()=>({}));
let cloud=null,count=0,uploaded=instances,seed,owner,last=-1,serial=0;
function clearStrikes(){
 count=0;
 if(placement(cloud))destroy(cloud);
 cloud=null;
}
function seat(rank,seq,age,now,q){
 let i=count;
 if(count===instances){
  i=0;
  for(let n=1;n<count;n++){
   const a=active[n],b=active[i];
   if(a.rank<b.rank||a.rank===b.rank&&a.seq<b.seq)i=n;
  }
  if(active[i].rank>rank)return null;
 }else count++;
 const a=active[i];a.rank=rank;a.seq=seq;
 a.age=Math.max(0,age);a.born=now-a.age;a.start=q.time-a.age;
 a.probeAt=-1;
 return a;
}
// A rupture can cut away the deck. Wait until the first spray reaches
// it, then trace once, and never float a flat stain on loose rubble.
function floorDistance(s,a){
 const h=s.outbreakNav?.trace?.(a.x,a.y,a.z,0,-1,0,1.55);
 const d=h?.distance??h?.d;
 return h?.ny>.98&&!h.dynamic&&!h.body&&!h.bed&&d>.05&&d<=1.55?d:0;
}
// A chain detonation reports its Bloaters but no gun hit for bystanders.
// A newly fallen street Runner sheds coals once. The complete suit already
// supplies these. Never add a journal event, muzzle flash or knife mark.
function collateral(q,p,age,now){
 if(fitted||!cast)return;
 for(const body of cast){
  const g=body.source;
  if(g.kind!==5||!g.dead||g.dead>.105||g.sink||body.entry||!body.impact?.kill||
     body.impact.point?.kind||q.time-(body.coalsAt??-1)<.25)continue;
  const x=g.x-p.x,z=g.z-p.z;
  if(p.kind===124 ? g.crushSeq!==p.seq : !(x*x+z*z+(g.y+.95-p.y)**2<4.2*4.2))continue;
  const a=seat(1,p.seq,age,now,q);
  if(!a)return;
  body.coalsAt=q.time;
  a.x=g.x;a.y=g.y+.57;a.z=g.z;a.life=.69;
  a.code=256;a.seed=1+((g.id*37+p.seq)&1023);
  const d=Math.hypot(x,.46,z);
  a.nx=x/d;a.ny=.46/d;a.nz=z/d;
  a.ix=a.iy=a.iz=0;
 }
}
function strike(s,q,p,now){
 const kind=p.kind,blast=kind===121,crush=kind===124;
 // deadline.announce also uses 124 for player instructions (mat 1..5).
 // A surviving Guard has no owner or payout. A kill carries a chain tier.
 if(crush ? !(p.tier>0||!p.owner&&p.mat===0) : !blast&&!(kind>=102&&kind<=105))return;
 let age=q.time-p.at;
 if(!(age>=-.001&&age<.251&&Math.round(p.at*20)>=(q.eventFloor||0)&&
    Number.isFinite(p.x+p.y+p.z)&&Number.isFinite(Math.fround(p.x))&&
    Number.isFinite(Math.fround(p.y))&&Number.isFinite(Math.fround(p.z))))return;
 const area=blast||crush,head=kind===103||kind===105,kill=kind>=104;
 const mark=kill?s.zContact?.finish:s.zContact;
 if(!area&&mark&&mark.owner===p.owner&&mark.seed===q.seed&&mark.kind===kind&&Math.abs(mark.at-p.at)<.001)
  age=Math.max(0,now-mark.shown,q.time-mark.start);
 if(!(age<.251))return;
 const body=crush?null:actor(blast?p.mat:p.victim);
 const target=area?null:(body?.source??enemy(q,p.victim));
 const burst=!area&&(!target||target.kind===4)&&rupture(q,p);
 const fire=target?.kind===5,acid=target?.kind===4||!!burst;
 const native=fitted&&body?.dead&&!body.source.sink&&(blast||fire&&kill);
 const rank=blast||kind===105 ? 4 : crush||fire&&kill ? 3 : head||kill ? 2 : fire||acid ? 1 : 0;
 const a=seat(rank,p.seq,age,now,q);
 if(!a)return;
 a.x=p.x;a.y=p.y+(blast ? .18 : 0);a.z=p.z;
 a.life=blast ? .76 : crush ? .68 : fire ? .69 : head||kill ? .5 : .32;
 // Low byte = journal kind. High bits select cinders, bile, blade and
 // the fitted costume's own cloud. All words remain exact float32s.
 a.code=kind|(fire?256:acid?512:0)|(p.weapon===12||p.weapon===17?1024:0)|
  (native?2048:0);
 a.seed=1+((blast?p.mat:p.seq)&1023);
 if(area){
  a.probeAt=blast ? .10 : 0;
  // Area events reuse the incident vector for floor distance and force.
  a.iy=blast ? 1 : p.tier>0 ? 1+.06*Math.min(3,p.tier-1) : .65;
  a.ix=a.iz=a.nx=a.nz=0;a.ny=1;
  collateral(q,p,age,now);
  return;
 }
 // A contact at a seam or a fitted mesh may have no pierced triangle.
 // Keep the original bullet vector for the exit spray in either case.
 const d=p.mat,n=surfaceNormal.get(p);
 const x=(d&255)-127,y=(d>>>8&255)-127,z=(d>>>16&255)-127;
 const len=d?Math.hypot(x,y,z):0;
 const length=n&&Math.hypot(n.x,n.y,n.z);
 if(length>1e-6&&Number.isFinite(length)){
  a.nx=n.x/length;a.ny=n.y/length;a.nz=n.z/length;
 }else{
  a.nx=len?-x/len:0;a.ny=len?-y/len:1;a.nz=len?-z/len:0;
 }
 if(fire||acid&&kill){
  // These bursts have a second origin. Reuse the incident vector to
  // link the hit to the Runner's shoulders or the exact rupture point.
  let x=p.x,y=p.y,z=p.z;
  if(fire){
   const yaw=target.yaw||0;
   x=target.x+.22*Math.sin(yaw);y=target.y+.57;z=target.z+.22*Math.cos(yaw);
  }else if(burst){
   x=burst.x;y=burst.y+.18;z=burst.z;
  }
  x-=p.x;y-=p.y;z-=p.z;
  if(x*x+y*y+z*z<2.25){a.ix=x;a.iy=y;a.iz=z;}
  else a.ix=a.iy=a.iz=0;
 }else{
  a.ix=len?x/len:-a.nx;a.iy=len?y/len:-a.ny;a.iz=len?z/len:-a.nz;
 }
}
export function drawStrikes(s,q,now,visible=true){
 if(!q||q.seed!==seed||q.localId!==owner||now<last){
  seed=q?.seed;owner=q?.localId;serial=0;
  clearStrikes();
 }
 if(!q){cast=null;fitted=false;return;}
 last=now;
 if(!visible||!Number.isFinite(now)||!Number.isFinite(q.time)){
  count=0;serial=Math.max(serial,q.event||0);
  visible=false;
 }
 for(let i=count-1;i>=0;i--){
  const a=active[i];
  a.age=Math.max(a.age,now-a.born,q.time-a.start);
  if(!(a.age<a.life)){active[i]=active[--count];active[count]=a;}
 }
 // A held 20 Hz bank, a retransmission and a co-op handoff can all
 // deliver the same contact. Only a fresh event may start a burst.
 const previous=serial;
 if(q.events)for(const p of q.events){
  if(!(p.seq>serial&&Number.isFinite(p.seq))||p.at>q.time+.001)continue;
  serial=p.seq;
  if(visible)strike(s,q,p,now);
 }
 if(!count){
  if(placement(cloud)&&cloud['outbreak/visual/strikeSurface'])cloud['outbreak/visual/strikeSurface']=false;
  return;
 }
 if(typeof gpu==='undefined'||typeof spawn!=='function')return;
 if(!placement(cloud))cloud=spawn({at:[1,0,0,0],'outbreak/visual/strikeSurface':true});
 else if(!cloud['outbreak/visual/strikeSurface'])cloud['outbreak/visual/strikeSurface']=true;
 const sign=typeof me!=='undefined'&&me?.reduceFlashing?-1:1;
 let pressure=false;
 for(let i=0;i<count;i++){
  const j=i*12,a=active[i];
  // A chain has one leading pressure wave. Fix each burst's density
  // at birth so clearing a crowded bank cannot pop particles back in.
  const blast=(a.code&255)===121;
  if(a.seq>previous&&(blast ? pressure : i&&count>5)){
   a.code|=4096;
   if(i>=4&&count>=10)a.code|=8192;
  }
  if(blast&&a.age<.25)pressure=true;
  if(a.probeAt>=0&&a.age>=a.probeAt){
   a.ix=floorDistance(s,a);
   a.probeAt=-1;
  }
  rows[j]=a.x;rows[j+1]=a.y;rows[j+2]=a.z;rows[j+3]=a.age;
  rows[j+4]=a.nx;rows[j+5]=a.ny;rows[j+6]=a.nz;rows[j+7]=a.code;
  rows[j+8]=a.ix;rows[j+9]=a.iy;rows[j+10]=a.iz;rows[j+11]=sign*a.seed;
 }
 for(let i=count;i<uploaded;i++)rows[12*i+7]=0;
 gpu.writeBuffer(rows,0,12*Math.max(uploaded,count));
 uploaded=count;
}
