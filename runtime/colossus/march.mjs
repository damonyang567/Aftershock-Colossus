// Worker-side contacts for the formation. One command switches all ranks,
// one pose drives all skeletons, one footfall carries the exact sole heading.
// No replicated input objects or extra network/clock streams.
import {COUNT,SLOTS,place} from './formation.mjs';
import {clamp,makeRig,middle} from './rig.mjs';

function elevation(s,u,x,z){
  const hit=s.field.ray(x*u,.52*u,z*u,0,-1,0,21*u);
  return hit&&Number.isFinite(hit.d)?clamp(.52-hit.d/u,-17.7,.52):0;
}

// Each link contributes contact points along the actual leg, arm or torso.
// The full player sweep is still used for the leader. For the ranks, share
// the rig on level ground and interpolate only links that moved far enough.
function samples(links,dx,dz,dy,run){
  const out=[];
  for(const link of links){
    const {a,b,r}=link;
    const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/(1.63*r)));
    for(let i=0;i<=n;i++){
      const p=middle(a,b,i/n);
      p[0]+=dx;p[1]+=dy;p[2]+=dz;
      out.push({p,r:r*(run?1.17:1.02)});
    }
  }
  return out;
}

export class March {
  constructor(w,q,pose){
    this.s=w.solver;this.q=q;this.plan=this.s.site.gridPlan;
    this.slots=SLOTS.map(slot=>({slot,old:null}));
    this.next=0;this.left=0;this.steps=[];
    if(pose)this.pose(pose);
  }
  pose(g){
    this.g=g;
    this.si=Math.sin(g.yaw);this.co=Math.cos(g.yaw);
    this.flat=makeRig({...g,y:0,feet:[0,0],tilts:null});
    this.left=COUNT;
  }
  foot(a){
    const yaw=a.ox??this.g?.yaw??a.dx;
    this.steps.push({a,si:Math.sin(yaw),co:Math.cos(yaw),next:0});
  }
  // A stride is sampled at the leader's impact, even when a subsequent
  // turn arrives before the last footprints have been written.
  step(w,cut,land){
    const {s,q,plan}=this,st=q.stats;
    for(let j=0;j<10&&this.steps.length;j++){
      const f=this.steps[0],a=f.a;
      const {x,z}=place(SLOTS[f.next++],a.x,a.z,f.si,f.co);
      if(f.next===COUNT)this.steps.shift();
      if(!plan.contains(x,z))continue;
      const y=elevation(s,q.unit,x,z);
      land(w,q,{...a,x,y,z,rank:true});
    }
    // Rotate through the ranks in a co-prime order. When a new pose is
    // already available, go straight to it from each slot's last contact.
    // No long backlog of stale poses on a busy street.
    for(let j=0;j<8&&this.left>0;j++,this.left--){
      const m=this.slots[this.next];
      this.next=(this.next+17)%COUNT;
      const g=this.g,{x,z}=place(m.slot,g.x,g.z,this.si,this.co);
      if(!plan.contains(x,z)){m.old=null;continue;}
      const dx=x-g.x,dz=z-g.z;
      const levels=this.flat.feet.map(({center:p})=>elevation(s,q.unit,p[0]+dx,p[2]+dz));
      const y=.5*(levels[0]+levels[1]);
      const p={...g,x,y,z,feet:[levels[0]-y,levels[1]-y],tilts:null,rank:true};
      const onSlope=Math.abs(levels[0]-levels[1])>.16;
      const current=onSlope?samples(makeRig(p).contacts,0,0,0,g.run):samples(this.flat.contacts,dx,dz,y,g.run);
      const old=m.old;
      m.old={x,y,z,points:current};
      const move=old?[x-old.x,y-old.y,z-old.z]:null;
      const sweep=[];
      for(let i=0;i<current.length;i++){
        const b=current[i],a=old?.points[i];
        if(a&&a.r===b.r&&old.points.length===current.length){
          const d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2]);
          if(d<.09)continue;
          const n=Math.min(5,Math.ceil(d/(b.r*1.65)));
          // A discontinuous move is a fresh contact, never a cut across
          // the whole map. A normal stride samples the path in between.
          if(d<32)for(let k=1;k<n;k++)sweep.push({p:middle(a.p,b.p,k/n),r:b.r});
        }
        sweep.push(b);
      }
      st.rankPoses++;
      if(!sweep.length)continue;
      q.crowd.sweep(sweep,p);
      const before=st.bodyStructure;
      cut(s,q,sweep,'body',p,move);
      st.rankBody+=st.bodyStructure-before;
    }
  }
}
