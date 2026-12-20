// Send the remaining normal load through layers already supported by
// the foundations. An unsupported island cannot generate a reaction.
// The ordinary dynamic solve has already transmitted equal and opposite
// impulses at each contact, including every off-centre collision.
import {displace} from './projection.js';
import {Refill} from './refill.js';
function relax(b,c,impulse,rhs){
 const high=c.a===b,a=high?c.b:c.a;
 if(a&&(!a.level||a.level>b.level||a.level===b.level&&a.y>=b.y))return;
 const x=high?c.ax:c.bx,y=high?c.ay:c.by,z=high?c.az:c.bz;
 const s=high?1:-1,nx=c.nx*s,ny=c.ny*s,nz=c.nz*s;
 const vx=b.vx+b.wy*z-b.wz*y,vy=b.vy+b.wz*x-b.wx*z,vz=b.vz+b.wx*y-b.wy*x;
 const v=-(vx*nx+vy*ny+vz*nz);
 let dx=b.dx+b.dv*z-b.dw*y,dy=b.dy+b.dw*x-b.du*z,dz=b.dz+b.du*y-b.dv*x;
 let stop=v,rx=0,ry=0,rz=0;
 if(a){
  const u=high?c.bx:c.ax,h=high?c.by:c.ay,w=high?c.bz:c.az;
  rx=a.vx+a.wy*w-a.wz*h;ry=a.vy+a.wz*u-a.wx*w;rz=a.vz+a.wx*h-a.wy*u;
  const base=nx*rx+ny*ry+nz*rz;
  stop+=Math.min(0,base);
  dx-=a.dx+a.dv*w-a.dw*h;dy-=a.dy+a.dw*u-a.du*w;dz-=a.dz+a.du*h-a.dv*u;
 }
 const d=(c.quiet&&!c.crossing?Math.min(.024,(c.depth-.0015)*.53):.934*Math.min(.162,c.depth-.0015))-(dx*nx+dy*ny+dz*nz);
 if(stop<=.0002&&d<=.0001)return;
 const f=1/rhs(b,x,y,z,nx,ny,nz);
 // Never increase kinetic energy. The upper body's closing speed
 // and the pressure a supporting surface can carry bound this load.
 if(stop>.0002){
  const j=Math.min(c.cap-c.normal-c.shock,stop*f);
  if(j>0){
   c.shock+=j;impulse(b,x,y,z,nx*j,ny*j,nz*j);
   // Only damp slip relative to the material underneath. Limit both
   // relative work and the work done on the upper body by this pass.
   const u=b.vx+b.wy*z-b.wz*y,h=b.vy+b.wz*x-b.wx*z,w=b.vz+b.wx*y-b.wy*x;
   const q=u-rx,r=h-ry,t=w-rz,dot=q*nx+r*ny+t*nz;
   const U=q-dot*nx,V=r-dot*ny,W=t-dot*nz;
   const speed=Math.sqrt(U*U+V*V+W*W);
   if(speed>.0001){
    const A=U/speed,B=V/speed,C=W/speed,brake=Math.min(speed,u*A+h*B+w*C);
    const g=Math.min(c.mu*j*.52,brake/rhs(b,x,y,z,A,B,C));
    if(g>0)impulse(b,x,y,z,-A*g,-B*g,-C*g);
   }
  }
 }
 if(d>.0001&&c.normal>0&&c.normal+c.shock<c.cap)displace(b,x,y,z,nx,ny,nz,Math.min(d,.08)*f);
}
const order=new Refill();
export function settleStack(m,impulse,rhs){
 order.clear();
 for(let i=0,{all}=m;i<all.length;i++){const a=all[i];
  if(a.base.n)a.base.clear();
  if(a.above.n)a.above.clear();
  a.level=0;
 }
 for(let i=0,list=m.contacts;i<list.length;i++){
  const c=list[i];
  if(Math.abs(c.ny)<.55||c.normal>=c.cap)continue;
  const b=c.ny>0?c.a:c.b,base=c.ny>0?c.b:c.a;
  if(!b||b.stack||!b.parts||b.sleep)continue;
  b.base.push(c);
  if(base)base.above.push(b);
  else if(!b.level){b.level=1;order.push(b);}
 }
 for(let i=0;i<order.n;i++){
  const b=order.at[i],{at:rows,n}=b.base,{above}=b;
  for(let j=0;j<above.n;j++){const a=above.at[j];if(!a.level){a.level=b.level+1;order.push(a);}}
  for(let j=0;j<n;j++)relax(b,rows[j],impulse,rhs);
  for(let j=n-1;j>=0;j--)relax(b,rows[j],impulse,rhs);
  // Exclude the blocked fraction of the gravitating displacement
  // from the next step. The reference is the fastest upward bearing
  // still taking load. A departing support cannot pin a falling slab.
  if(b.dy>0&&b.vy<0&&b.grounded){
   let support=-Infinity;
   for(let j=0;j<n;j++){
    const c=rows[j];
    if(!(c.normal+c.shock>0))continue;
    const base=c.a===b?c.b:c.a;
    if(!base){support=0;break;}
    if(!base.level||base.level>=b.level)continue;
    support=Math.max(support,base.vy);
   }
   const removal=Math.min(0,support)-b.vy;
   if(removal>0)b.vy+=Math.min(removal,.83*b.dy/b.dt);
  }
 }
 order.clear();
}
