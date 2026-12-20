// Static balance for a connected frame. The load can come from a tilted
// support, a pin, or rubble carried on the other side of the frame.
// Sum external impulses and their moments about the world origin first.
// Shift the resultant to the actual centre of mass only once all members
// have passed the support and speed tests.
function clear(q,t){
 q.frame=t;q.fx=q.fy=q.fz=q.mx=q.my=q.mz=q.reserve=0;
}
function add(q,x,y,z,fx,fy,fz){
 q.fx+=fx;q.fy+=fy;q.fz+=fz;
 q.mx+=y*fz-z*fy;q.my+=z*fx-x*fz;q.mz+=x*fy-y*fx;
}
export function balancedLoad(q,r,weight){
 if(!(q.reserve>=.0001*weight&&q.fy>=.78*weight&&q.fy<=1.23*weight&&r.mass>0))return false;
 if(!(q.fx*q.fx+q.fz*q.fz<.05*.05*weight*weight))return false;
 const inv=1/r.mass;
 const x=q.mx-(r.my*q.fz-r.mz*q.fy)*inv;
 const y=q.my-(r.mz*q.fx-r.mx*q.fz)*inv;
 const z=q.mz-(r.mx*q.fy-r.my*q.fx)*inv;
 return x*x+y*y+z*z<.065*.065*q.fy*q.fy;
}
// Grain impulses arrive after the rigid solve. Remember their actual
// reaction for the next balance test. The pose history owns the six
// totals directly. Its last pose and last impulse can be different ticks.
export function carried(b,x,y,z,fx,fy,fz){
 const h=b.history;if(!h)return;
 if(h.frame!==h.last)clear(h,h.last);
 add(h,b.x+x,b.y+y,b.z+z,fx,fy,fz);
}
// Separation can change a pose without changing its measured velocity.
// Also test travel over 0.3 seconds at 60 Hz, including rotational drift.
export function travelled(b,frame){
 let h=b.history;
 if(!h)b.history=h={last:0,count:0,q:new Float64Array(18*7),
  frame:-1,fx:0,fy:0,fz:0,mx:0,my:0,mz:0,reserve:0};
 if(h.last!==frame-1)h.count=0;
 h.last=frame;
 const o=frame%18*7,q=h.q;
 let moving=h.count<18;
 if(!moving){
  const x=q[o]-b.x,y=q[o+1]-b.y,z=q[o+2]-b.z;
  const dot=Math.abs(q[o+3]*b.qx+q[o+4]*b.qy+q[o+5]*b.qz+q[o+6]*b.qw);
  moving=!(x*x+y*y+z*z+8*Math.max(0,1-dot)*b.gyration*b.gyration<=(.3*.119)**2);
 }
 q[o]=b.x;q[o+1]=b.y;q[o+2]=b.z;
 q[o+3]=b.qx;q[o+4]=b.qy;q[o+5]=b.qz;q[o+6]=b.qw;
 h.count++;return moving;
}
function start(m,members){
 for(const b of members){
  if(!b.refine)continue;
  const r=b.part?.root;if(!r)continue;
  const q=r.balance||(r.balance={});
  if(q.frame!==m.frame)clear(q,m.frame);
  const a=b.history;
  if(a?.frame===m.frame-1){
   q.fx+=a.fx;q.fy+=a.fy;q.fz+=a.fz;
   q.mx+=a.mx;q.my+=a.my;q.mz+=a.mz;
   a.frame=-1;
  }
 }
}
function reaction(a,b,x,y,z,u,v,w){
 if(a.part?.root===b?.part?.root)return;
 if(a.refine&&a.part?.root)add(a.part.root.balance,x,y,z,u,v,w);
 if(b?.refine&&b.part?.root)add(b.part.root.balance,x,y,z,-u,-v,-w);
}
function bearings(m,ties){
 if(ties)for(const j of ties){
  const a=j.a.body,b=j.b?.body||j.base;
  if(a.part?.root===b?.part?.root)continue;
  reaction(a,b,a.x+j.ax,a.y+j.ay,a.z+j.az,j.fx,j.fy,j.fz);
  if(j.post&&a.refine&&a.part?.root&&j.ny>.28){
   const n=j.fx*j.nx+j.fy*j.ny+j.fz*j.nz;
   const shear=Math.sqrt(Math.max(0,j.fx*j.fx+j.fy*j.fy+j.fz*j.fz-n*n));
   a.part.root.balance.reserve+=Math.max(0,Math.min(j.mu*n,j.shear)-shear);
  }
 }
 if(m.steel)for(const q of m.steel.stressed){
  const a=q.a;
  if(a.refine||q.b.refine)reaction(a,q.b,a.x+q.ax,a.y+q.ay,a.z+q.az,q.nx*q.paid,q.ny*q.paid,q.nz*q.paid);
 }
 if(m.fasteners)for(const j of m.fasteners)if(j.live&&(j.a.refine||j.other?.refine)){
  const a=j.a;
  reaction(a,j.other,a.x+j.ax,a.y+j.ay,a.z+j.az,j.fx,j.fy,j.fz);
 }
}
export function rebalance(m,members,solve){
 start(m,members);
 // A mid-step carries only the bearings, before contact generation.
 if(!solve){bearings(m,m.joints);return;}
 // Reuse the two ordered subsets within this world. Overwrite in place
 // so a steady pile keeps the backing arrays across both substeps.
 const patch=m.balanceContacts||(m.balanceContacts=[]);
 const ties=m.balanceJoints||(m.balanceJoints=[]);
 let nc=0,nt=0;
 for(const c of m.contacts)if(c.a.refine||c.b?.refine)patch[nc++]=c;
 let pier=false;
 if(m.joints)for(const j of m.joints){
  if(!j.a.body.refine&&!j.b?.body?.refine&&!j.base?.refine)continue;
  ties[nt++]=j;
  if(j.axis===1&&j.b)pier=true;
 }
 if(patch.length!==nc)patch.length=nc;
 if(ties.length!==nt)ties.length=nt;
 // Loads converge much more slowly through stacked column caps than
 // across one diaphragm. Revisit only the selected contacts and ties,
 // retaining the original contact, shear, friction and damage limits.
 if(nc)for(let k=0;k<(pier?96:16);k++){
  solve(patch,k&1);
  if(nt&&m.couple)m.couple(ties);
 }
 // A frame may fall asleep after this pass. Release references to the
 // contact pool and broken members without discarding the scratch space.
 for(let i=0;i<nc;i++){
  const c=patch[i];patch[i]=null;
  if(!c.normal)continue;
  const a=c.a,b=c.other;
  if(a.part?.root===b?.part?.root)continue;
  const x=a.x+c.ax,y=a.y+c.ay,z=a.z+c.az;
  reaction(a,b,x,y,z,c.nx*c.normal+c.tx,c.ny*c.normal+c.ty,c.nz*c.normal+c.tz);
  const seat=c.ny>.28?a:c.ny<-.28?b:null;
  if(seat?.refine&&seat.part?.root)
   seat.part.root.balance.reserve+=Math.max(0,c.mu*c.normal-Math.sqrt(c.tx*c.tx+c.ty*c.ty+c.tz*c.tz));
 }
 bearings(m,ties);
 if(nt)ties.fill(null);
}
